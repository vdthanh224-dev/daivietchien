import { campaignAction, applyBattleAction } from "./campaign_store.js";
import { hydrateGameState, sanitizeGameStateForClient, tickGameState, ensureMutationVersion } from "./functions/game-engine/src/gameEngine.js";

const CHECKPOINT_MS = 60000;
const IDLE_MS = 10000;

// Like 2v2, live turns stay on Render. Appwrite holds the start, periodic
// checkpoints, disconnects and settled results, never the one-second clock.
// ponytail: a process crash can roll back up to 60s of an unfinished fight;
// use a shared live-state store when running multiple Render instances.
export function createCampaignRuntime(db, { clock = Date.now, onError = console.error } = {}) {
  const sessions = new Map(), queues = new Map();
  function serial(uid, work) {
    const next = (queues.get(uid) || Promise.resolve()).catch(() => {}).then(work);
    queues.set(uid, next);
    next.finally(() => { if (queues.get(uid) === next) queues.delete(uid); }).catch(() => {});
    return next;
  }
  function view(session) {
    const { provinces, sides, wallet, bossPoints, ...reply } = session.reply;
    return { ...reply, serverTime: clock(),
      battleState: session.state?.status === "FINISHED" ? session.reply.battleState : session.state ? sanitizeGameStateForClient(session.state, 1) : null };
  }
  function publish(session) {
    const reply = view(session);
    for (const listener of session.listeners) {
      try { listener(reply); }
      catch (error) { session.listeners.delete(listener); onError("[Campaign send]", error.message); }
    }
    session.lastSentAt = clock();
  }
  function adopt(user, reply, previous) {
    const { _battle, ...publicReply } = reply;
    if (!_battle) {
      if (previous) {
        previous.state = null;
        previous.reply = publicReply;
        previous.dirty = false;
      }
      return previous;
    }
    const state = hydrateGameState(_battle.state);
    if (!state) throw Error("Không khôi phục được trận xuất chinh.");
    const session = previous || { user, listeners: new Set(), lastSentAt: 0 };
    Object.assign(session, { state, reply: publicReply, lastSeenAt: clock(), savedAt: clock(), dirty: false, retryAt: 0 });
    sessions.set(user.$id, session);
    return session;
  }
  async function save(session, force = false) {
    if (!session.state || (!force && !session.dirty)) return;
    session.dirty = true;
    let reply;
    try {
      reply = await campaignAction(db, session.user, { action: "campaign_view", activeBattle: true }, clock(), Math.random, { state: session.state });
    } catch (error) {
      session.retryAt = clock() + 5000;
      throw error;
    }
    const lastSeenAt = session.lastSeenAt;
    adopt(session.user, reply, session);
    session.lastSeenAt = lastSeenAt;
  }
  async function load(user) {
    let session = sessions.get(user.$id);
    if (session?.state) return session;
    const reply = await campaignAction(db, user, { action: "campaign_view" }, clock(), Math.random, {});
    session = adopt(user, reply, session);
    if (!session?.state) throw Error("Chưa có trận lính để tiếp tục.");
    // Offline time never consumes a player's response window.
    session.state.timerStartAt = clock();
    return session;
  }
  async function action(user, input) {
    return serial(user.$id, async () => {
      let session = sessions.get(user.$id);
      if (input.action === "campaign_act" || (input.action === "campaign_view" && input.activeBattle === true)) {
        session = await load(user);
        if (!session.listeners.size && clock() - session.lastSeenAt > IDLE_MS) session.state.timerStartAt = clock();
        session.lastSeenAt = clock();
        if (input.action === "campaign_act") {
          if (session.state.status !== "PLAYING") throw Error("Trận đã kết thúc, đang lưu kết quả.");
          const next = structuredClone(session.state);
          applyBattleAction(next, input);
          session.state = next;
          session.dirty = true;
          if (next.status === "FINISHED") await save(session, true);
          publish(session);
        }
        return view(session);
      }
      // Map, retreat and hero changes first checkpoint the live board so a
      // second tab cannot restore an older snapshot or settle a soldier twice.
      if (session?.state) await save(session);
      const reply = await campaignAction(db, user, input, clock(), Math.random, {});
      session = adopt(user, reply, session);
      if (session && !session.listeners.size && input.action === "campaign_view") session.lastSeenAt = clock() - IDLE_MS - 1;
      if (session) publish(session);
      const { _battle, ...publicReply } = reply;
      return publicReply;
    });
  }
  async function subscribe(user, listener) {
    return serial(user.$id, async () => {
      const session = await load(user);
      if (!session.listeners.size && clock() - session.lastSeenAt > IDLE_MS) session.state.timerStartAt = clock();
      session.lastSeenAt = clock();
      session.listeners.add(listener);
      listener(view(session));
    });
  }
  async function unsubscribe(uid, listener) {
    return serial(uid, async () => {
      const session = sessions.get(uid);
      if (!session) return;
      session.listeners.delete(listener);
      if (!session.listeners.size) {
        session.lastSeenAt = clock() - IDLE_MS - 1;
        await save(session, true);
      }
    });
  }
  async function tick() {
    const tasks = [];
    for (const [uid, session] of sessions) {
      if (queues.has(uid)) continue;
      tasks.push(serial(uid, async () => {
        if (!session.state) {
          if (!session.listeners.size) sessions.delete(uid);
          return;
        }
        const active = session.listeners.size > 0 || clock() - session.lastSeenAt <= IDLE_MS;
        if (!active) {
          if (clock() >= session.retryAt) await save(session);
          if (clock() - session.savedAt > 120000) sessions.delete(uid);
          return;
        }
        const next = session.state, version = next.version;
        const result = tickGameState(next, [1]);
        if (result.changed) {
          if (next.version !== version || next.status === "FINISHED") {
            ensureMutationVersion(next, version);
            session.dirty = true;
          }
          session.state = next;
        }
        if (clock() >= session.retryAt && (next.status === "FINISHED" || (session.dirty && clock() - session.savedAt >= CHECKPOINT_MS))) await save(session, true);
        if (session.state?.status !== "FINISHED" && (next.version !== version || clock() - session.lastSentAt >= 1000 || !session.state)) publish(session);
      }).catch(error => {
        session.retryAt = clock() + 5000;
        onError("[Campaign runtime]", error.message);
      }));
    }
    await Promise.all(tasks);
  }
  async function flush() {
    await Promise.all([...sessions].map(([uid, session]) => serial(uid, () => save(session))));
  }
  return { action, subscribe, unsubscribe, tick, flush };
}
