// Durable battle-room persistence.
//
// Rooms live in RAM for speed; this module mirrors the FULL authoritative
// room (draft + unsanitized game state, including secret deck/hands) into the
// same private Appwrite TablesDB table campaign/estate already use
// ("guilds", mediumtext `data` column, no public permissions, server API key
// only). The full state must never be sent to clients: broadcasts still go
// through sanitizeGameStateForClient / sanitizeDraftMessageForClient.
// A Render restart therefore loses only sockets, not progression: the next
// JOIN/RECONNECT restores the room from the durable copy.

export const BATTLE_SCHEMA_VERSION = 1;
export const BATTLE_TTL_MS = 2 * 60 * 60 * 1000; // unfinished room, from last activity
export const BATTLE_FINISHED_TTL_MS = 30 * 60 * 1000; // finished room (result + reward settle)
export const BATTLE_MAX_BYTES = 2 * 1024 * 1024; // mediumtext holds far more; cap runaway state
const TABLE = "guilds";

// Row ids in "guilds" are already namespaced (g_ guild, p… player, e… estate,
// a… arena, r… receipt, campaign_*); "battle_" cannot collide with any of them.
// The roomId itself is hashed so a guessed room code cannot be turned into a
// row id without going through this server.
// CRITICAL: Appwrite row ids are capped at 36 chars. "battle_" + 32 hex = 39
// made every production save fail silently (room lost on every restart), so
// keep 24 hex chars (96 bits, collision-proof for room counts): 31 total.
export async function battleRowId(roomId) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("battle|" + roomId));
  return "battle_" + Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Volatile countdown fields change every second/tick; they are rebuilt on
// restore, so they must not trigger (or be needed by) a durable write.
function stripVolatile(value) {
  if (Array.isArray(value)) return value.map(stripVolatile);
  if (!value || typeof value !== "object") return value;
  const out = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "timerStartAt" || key === "turnTimer" || key === "waitingTimer"
      || key === "timer" || key === "lastBroadcastTimer" || key === "leader") continue;
    out[key] = stripVolatile(entry);
  }
  return out;
}

// JSON round-trip drops sockets/functions/undefined exactly like the wire
// format the engine already survives via cluster sync.
export function serializeRoom(roomId, room, now = Date.now()) {
  if (!roomId || !room || (!room.state && !room.draft)) return null;
  const record = {
    schema: BATTLE_SCHEMA_VERSION,
    roomId,
    savedAt: now,
    lastActivity: Number(room.lastActivity) || now,
    guildSettled: room.guildSettled === true,
    draft: room.draft ? JSON.parse(JSON.stringify(room.draft)) : null,
    state: room.state ? JSON.parse(JSON.stringify(room.state)) : null,
  };
  if (JSON.stringify(record).length > BATTLE_MAX_BYTES) return null;
  return record;
}

export function roomFingerprint(record) {
  if (!record) return "";
  const { savedAt, lastActivity, ...stable } = record;
  return JSON.stringify(stripVolatile(stable));
}

export function recordExpired(record, now = Date.now()) {
  if (!record || record.schema !== BATTLE_SCHEMA_VERSION || typeof record.roomId !== "string" || !record.roomId) return true;
  if (!record.state && !record.draft) return true;
  const last = Number(record.lastActivity) || Number(record.savedAt) || 0;
  if (!last || last > now + 5 * 60 * 1000) return true; // missing or implausibly future-dated
  const ttl = record.state?.status === "FINISHED" ? BATTLE_FINISHED_TTL_MS : BATTLE_TTL_MS;
  return now - last > ttl;
}

// Rebuild a RAM room from a durable record. Sockets start empty, every human
// is marked disconnected (the existing pause rule then holds the battle until
// they reconnect), and all countdowns restart from a full window instead of
// expiring during the outage. `hydrate` (engine hydrateGameState) validates
// and normalizes the state; a record it rejects is treated as absent.
export function deserializeRoom(record, { now = Date.now(), leaderId = "", hydrate = null } = {}) {
  if (recordExpired(record, now)) return null;
  let state = record.state || null;
  if (state) {
    if (!Array.isArray(state.players) || typeof state.status !== "string") return null;
    if (hydrate) {
      state = hydrate(state, record.roomId);
      if (!state) return null;
    }
    state.timerStartAt = now;
    if (state.status === "PLAYING") {
      state.turnTimer = 40;
      if (state.waitingTargetSeat > 0) state.waitingTimer = 40;
      for (const player of state.players) {
        if (!player.isAI) {
          // Lịch sử ngắt/AFK/bậc cảnh báo trước restart giữ nguyên. Đợt ngắt
          // đang dở đóng băng phần vắng trước lúc lưu vào
          // disconnectEpisodeMs; thời gian server chết không tính vào ân
          // hạn từng đợt, restart lần hai không cộng vắng oan hay xóa ân
          // hạn. Ngắt mới do restart bắt đầu một đợt ân hạn 120 giây.
          const wasDisconnected = !!player.isDisconnected || !!player.disconnectedAt;
          // Bản ghi cũ chưa có disconnectExcessMs: gieo từ lịch sử đã khép
          // trước đợt đang dở, tránh tổng lịch sử cộng dồn thành phạt oan.
          if (player.disconnectExcessMs === undefined) {
            player.disconnectExcessMs = (Number(player.disconnectedMs) || 0) > 120000
              ? Number(player.disconnectedMs) : 0;
          }
          if (wasDisconnected && player.disconnectedAt) {
            const beforeSaveMs = Math.max(0, (Number(record.savedAt) || now) - player.disconnectedAt);
            player.disconnectEpisodeMs = (Number(player.disconnectEpisodeMs) || 0) + beforeSaveMs;
            player.disconnectedMs = (Number(player.disconnectedMs) || 0) + beforeSaveMs;
            player.everDisconnected = true;
          } else if (!wasDisconnected) {
            player.disconnectEpisodeMs = 0;
          }
          if (player.afkTakeover) player.afkTakeoverEver = true;
          if (player.isAiTakeover || player.afkTakeover) player.takeoverEver = true;
          player.isDisconnected = true;
          player.isAiTakeover = !!player.abandoned || !!player.afkTakeover;
          player.restartDisconnected = !wasDisconnected || !!player.restartDisconnected;
          player.disconnectedAt = now; // downtime excluded; episode continues
        }
      }
    }
  }
  let draft = record.draft || null;
  if (draft) {
    if (!Array.isArray(draft.slots)) return null;
    draft.leader = leaderId;
    draft.timer = 40;
    draft.timerStartAt = now;
    draft.lastBroadcastTimer = 40;
    for (const slot of draft.slots) if (!slot.isAI) slot.isDisconnected = true;
  }
  return {
    roomId: record.roomId,
    state,
    draft,
    sockets: new Map(),
    lastActivity: now,
    nextTickAt: now,
    lastLeaderHeartbeat: now,
    guildSettled: record.guildSettled === true,
    restoredAt: now,
  };
}

// Adapter over the existing guildDb (private Appwrite tables, API key).
export function appwriteBattleAdapter(db) {
  if (!db) return null;
  return {
    get: (id) => db.get(TABLE, id),
    put: (id, value) => db.put(TABLE, id, value),
    remove: (id) => db.remove(TABLE, id),
  };
}

// Local-file fallback for environments without the Appwrite key (dev/tests).
// NOT restart-proof on Render (ephemeral disk); production uses Appwrite.
export function fileBattleAdapter(path) {
  let cache = null;
  let queue = Promise.resolve();
  const serial = (work) => { const run = queue.then(work); queue = run.catch(() => {}); return run; };
  async function load() {
    if (cache) return cache;
    try {
      const fs = await import("node:fs/promises");
      cache = JSON.parse(await fs.readFile(path, "utf8"));
      if (!cache || typeof cache !== "object") cache = {};
    } catch { cache = {}; }
    return cache;
  }
  async function persist() {
    const fs = await import("node:fs/promises");
    const tmp = path + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(cache));
    await fs.rename(tmp, path);
  }
  return {
    get: (id) => serial(async () => (await load())[id] || null),
    put: (id, value) => serial(async () => { (await load())[id] = value; await persist(); }),
    remove: (id) => serial(async () => { delete (await load())[id]; await persist(); }),
  };
}

export function createBattleStore({ adapter = null, debounceMs = 1000, leaderId = "", hydrate = null,
  now = () => Date.now(), onError = (error) => console.error("[BattleStore]", error.message) } = {}) {
  const pending = new Map(); // roomId -> {room, timer, fingerprint}
  const chains = new Map(); // roomId -> promise serializing writes for that room
  let warnedDisabled = false;
  // Observable health: a silent save failure once made every restart lose the
  // room while the health endpoint still claimed persistence was on.
  const stats = { saves: 0, loads: 0, failures: 0, lastSaveAt: 0, lastLoadAt: 0, lastError: "" };
  const noteError = (error) => {
    stats.failures += 1;
    stats.lastError = String(error?.message || error || "").slice(0, 200);
    onError(error);
  };

  const chain = (roomId, work) => {
    const run = (chains.get(roomId) || Promise.resolve()).then(work);
    chains.set(roomId, run.catch(() => {}));
    return run;
  };

  async function write(roomId, room) {
    const entry = pending.get(roomId);
    // So version trước serialize: timer-only không serialize/fingerprint toàn state.
    const versionKey = (room.state?.version ?? "") + "|" + (room.draft?.revision ?? "")
      + "|" + (room.guildSettled ? 1 : 0) + "|" + (room.state?.status || "")
      + "|" + (room.state?.phase || "") + "|" + (room.state?.turnSeat ?? "")
      + "|" + (room.state?.actionHistory?.length || 0)
      + "|" + (room.state?.players || []).map(x => x.hp + ":" + (x.hand?.length || 0)).join(",")
      + "|" + (room.draft?.slots || []).map(x => x.heroId || 0).join(",");
    if (entry && entry.versionKey === versionKey && entry.fingerprint) return true;
    const record = serializeRoom(roomId, room, now());
    if (!record) return false;
    const fingerprint = roomFingerprint(record);
    if (entry && entry.fingerprint === fingerprint) { entry.versionKey = versionKey; return true; }
    // Ghi nén gzip+base64 (~35KB -> ~8KB); load giải nén, record cũ đọc như cũ.
    let stored = record;
    try {
      const text = JSON.stringify(record);
      const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
      stored = { schema: record.schema, roomId, savedAt: record.savedAt,
        lastActivity: record.lastActivity, gz: btoa(bin) };
    } catch { stored = record; }
    await adapter.put(await battleRowId(roomId), stored);
    if (entry) entry.versionKey = versionKey;
    stats.saves += 1;
    stats.lastSaveAt = now();
    if (entry) entry.fingerprint = fingerprint;
    return true;
  }

  return {
    enabled: !!adapter,
    stats: () => ({ ...stats }),
    // Debounced, coalesced: rapid actions collapse into one write of the
    // latest state; a failed write keeps the room dirty for the next change
    // or flush instead of breaking gameplay.
    schedule(roomId, room) {
      if (!adapter) {
        if (!warnedDisabled) { warnedDisabled = true; onError(new Error("Battle persistence disabled: no durable adapter (APPWRITE_GUILD_KEY unset)")); }
        return;
      }
      if (!roomId || !room) return;
      let entry = pending.get(roomId);
      if (!entry) { entry = { room, timer: null, fingerprint: "" }; pending.set(roomId, entry); }
      entry.room = room;
      if (entry.timer) return;
      entry.timer = setTimeout(() => {
        entry.timer = null;
        chain(roomId, () => write(roomId, entry.room)).catch(noteError);
      }, debounceMs);
      entry.timer.unref?.();
    },
    async flush(roomId = null) {
      if (!adapter) return;
      const ids = roomId ? [roomId] : [...pending.keys()];
      await Promise.all(ids.map((id) => {
        const entry = pending.get(id);
        if (!entry) return chains.get(id);
        if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
        return chain(id, () => write(id, entry.room)).catch(noteError);
      }));
    },
    async load(roomId) {
      if (!adapter || !roomId) return null;
      try {
        const id = await battleRowId(roomId);
        let record = await adapter.get(id);
        if (record?.gz) {
          try {
            const bin = atob(record.gz);
            const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
            const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
            record = JSON.parse(await new Response(stream).text());
          } catch { record = null; }
        }
        if (!record) return null;
        if (record.roomId !== roomId || recordExpired(record, now())) {
          await adapter.remove(id).catch(() => {});
          return null;
        }
        const room = deserializeRoom(record, { now: now(), leaderId, hydrate });
        if (room) { stats.loads += 1; stats.lastLoadAt = now(); }
        return room;
      } catch (error) {
        noteError(error);
        return null; // durable-store outage must not block a fresh room
      }
    },
    cancel(roomId){const e=pending.get(roomId);if(e?.timer)clearTimeout(e.timer);pending.delete(roomId);},
    async remove(roomId) {
      if (!adapter || !roomId) return;
      const entry = pending.get(roomId);
      if (entry?.timer) clearTimeout(entry.timer);
      pending.delete(roomId);
      await chain(roomId, async () => adapter.remove(await battleRowId(roomId))).catch(noteError);
    },
  };
}
