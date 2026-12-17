import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import {
  hydrateGameState,
  initGame,
  normalizeHeroSkinId,
  sanitizeGameStateForClient,
} from "./functions/game-engine/src/gameEngine.js";

// 1. Unit assertions for gameEngine skinId preservation & sanitization
assert.equal(normalizeHeroSkinId("skin_cao_lo"), "skin_cao_lo");
assert.equal(normalizeHeroSkinId(""), "default");
assert.equal(normalizeHeroSkinId("DEFAULT"), "default");
assert.equal(normalizeHeroSkinId("bad skin/../../etc"), "default");

const rawPlayers = [
  { seat: 1, userId: "u1", userName: "P1", heroId: "HERO_1", heroLevel: 2, skinId: "skin_cao_lo", isAlly: true, isAI: false },
  { seat: 2, userId: "u2", userName: "P2", heroId: "HERO_47", heroLevel: 1, skinId: "skin_ly_thuong_kiet", isAlly: false, isAI: false },
  { seat: 3, userId: "bot_3", userName: "Bot 3", heroId: "HERO_2", isAlly: true, isAI: true },
  { seat: 4, userId: "u4", userName: "P4", heroId: "HERO_3", skinId: "", isAlly: false, isAI: false },
];
const gameState = initGame("room_skin_unit", rawPlayers, "2v2");
assert.equal(gameState.players[0].skinId, "skin_cao_lo");
assert.equal(gameState.players[1].skinId, "skin_ly_thuong_kiet");
assert.equal(gameState.players[2].skinId, "default");
assert.equal(gameState.players[3].skinId, "default");

const hydrated = hydrateGameState(JSON.parse(JSON.stringify(gameState)));
assert.ok(hydrated);
assert.equal(hydrated.players[0].skinId, "skin_cao_lo");
assert.equal(hydrated.players[1].skinId, "skin_ly_thuong_kiet");

for (const viewerSeat of [1, 2, 3, 4]) {
  const view = sanitizeGameStateForClient(hydrated, viewerSeat);
  assert.equal(view.players.find((p) => p.seat === 1).skinId, "skin_cao_lo", `Viewer ${viewerSeat} sees seat 1 skin`);
  assert.equal(view.players.find((p) => p.seat === 2).skinId, "skin_ly_thuong_kiet", `Viewer ${viewerSeat} sees seat 2 skin`);
  assert.equal(view.players.find((p) => p.seat === 3).skinId, "default", `Viewer ${viewerSeat} sees seat 3 default skin`);
}

// 2. End-to-end server WebSocket draft + battle + chat test
const modules = [];
let source = await readFile(new URL("./server.js", import.meta.url), "utf8");
const imports = [...source.matchAll(/^import\s+\{([\s\S]*?)\}\s+from\s+"([^"]+)";/gm)];
for (const [statement, names, path] of imports) {
  const index = modules.push(await import(new URL(path, import.meta.url))) - 1;
  source = source.replace(statement, `const {${names}} = modules[${index}];`);
}
let handler;
const errors = [];
let randomSeed = 0x1337;
const seededMath = Object.create(Math);
seededMath.random = () => {
  randomSeed = (Math.imul(1664525, randomSeed) + 1013904223) >>> 0;
  return randomSeed / 0x100000000;
};
const sandbox = {
  modules, URL, Response, TextEncoder, structuredClone, crypto, Math: seededMath,
  console: { log() {}, warn() {}, error: (...args) => errors.push(args.join(" ")) },
  WebSocket: { OPEN: 1, CLOSED: 3 },
  setInterval() {}, setTimeout() {}, clearInterval() {}, clearTimeout() {},
  async fetch() { return new Response(JSON.stringify({ documents: [] }), { status: 200 }); },
  Deno: {
    env: { get() { return undefined; } },
    serve(_options, callback) { handler = callback; },
    upgradeWebSocket(request) { return { socket: request.socket, response: {} }; },
  },
};
source += "\nglobalThis.skinTests = { rooms, tickDraftRoom };";
vm.runInNewContext(source, sandbox, { filename: "server.js" });
const { rooms, tickDraftRoom } = sandbox.skinTests;

async function connectSocket(payload) {
  const socket = {
    readyState: 1,
    messages: [],
    send(message) { this.messages.push(JSON.parse(message)); },
    close() { this.readyState = 3; },
  };
  await handler({ headers: new Headers({ upgrade: "websocket" }), socket });
  socket.sendAction = async (action) => {
    socket.onmessage({ data: JSON.stringify(action) });
    await new Promise((resolve) => setImmediate(resolve));
  };
  if (payload) {
    await socket.sendAction(payload);
    socket.assignedSeat = socket.messages.find((m) => m.type === "DRAFT_JOINED")?.assignedSeat;
  }
  return socket;
}

function latest(socket, type = "DRAFT_STATE_UPDATE") {
  const msg = socket.messages.findLast((m) => m.type === type);
  assert(msg, `Expected ${type} in socket messages`);
  return msg;
}

// 2a. 2v2 draft: Player 1 & Player 2 equip different skins, Player 3 uses timeout auto-pick from equippedSkins, Player 4 uses default
for (const modeId of ["2v2", "brawl_weekly"]) {
  const roomId = "skin_room_" + modeId;
  const slots = [
    { seatNumber: 1, userId: "u1", userName: "P1", isDragon: true, isAI: false },
    { seatNumber: 2, userId: "u2", userName: "P2", isDragon: false, isAI: false },
    { seatNumber: 3, userId: "u3", userName: "P3", isDragon: true, isAI: false },
    { seatNumber: 4, userId: "u4", userName: "P4", isDragon: false, isAI: false },
  ];
  const avail = Array.from({ length: 40 }, (_, i) => i + 1);
  const c1 = await connectSocket({
    action: "JOIN_DRAFT", roomId, modeId, seat: 1, userId: "u1", userName: "P1",
    slots, availableHeroIds: avail, isAdmin: true, equippedSkins: { "1": "skin_cao_lo", "47": "skin_ly_thuong_kiet" },
  });
  const c2 = await connectSocket({
    action: "JOIN_DRAFT", roomId, modeId, seat: 2, userId: "u2", userName: "P2",
    slots, availableHeroIds: avail, isAdmin: true, equippedSkins: { "2": "skin_dao_han" },
  });
  const c3 = await connectSocket({
    action: "JOIN_DRAFT", roomId, modeId, seat: 3, userId: "u3", userName: "P3",
    slots, availableHeroIds: avail, isAdmin: true,
    equippedSkins: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [String(i + 1), `skin_hero_${i + 1}`])),
  });
  const c4 = await connectSocket({
    action: "JOIN_DRAFT", roomId, modeId, seat: 4, userId: "u4", userName: "P4",
    slots, availableHeroIds: avail, isAdmin: false,
  });

  // Verify equippedSkins is never exposed to other players during draft
  for (const viewer of [c1, c2, c3, c4]) {
    for (const s of latest(viewer).slots) {
      assert.equal(s.equippedSkins, undefined, "equippedSkins map must not be leaked in public draft slots");
    }
  }

  // Pick in server activeSeats turn order (with timeout auto-pick on whichever human has seat 3)
  const room = rooms.get(roomId);
  const bySeat = new Map([c1, c2, c3, c4].map((c) => [c.assignedSeat, c]));
  const explicitSkinBySeat = new Map([
    [c1.assignedSeat, "skin_cao_lo"],
    [c2.assignedSeat, "skin_dao_han"],
    [c4.assignedSeat, undefined],
  ]);
  const seat3HeroBySeat = {};

  for (let step = 0; step < 4; step++) {
    let activeSeat = room.draft.activeSeats[0];
    if (room.draft.slots.find((s) => s.seat === activeSeat)?.isLocked) {
      await tickDraftRoom(roomId, room);
      activeSeat = room.draft.activeSeats[0];
    }
    assert.ok(activeSeat >= 1 && activeSeat <= 4, `Valid activeSeat at step ${step}`);
    if (activeSeat === c3.assignedSeat) {
      room.draft.timerStartAt = Date.now() - 41000;
      await tickDraftRoom(roomId, room);
      if (!room.draft.isCompleted) {
        await tickDraftRoom(roomId, room);
      }
      const pickedSeat3Hero = room.draft.slots.find((s) => s.seat === activeSeat).heroId;
      assert.ok(pickedSeat3Hero > 0);
      seat3HeroBySeat.id = pickedSeat3Hero;
      assert.equal(
        room.draft.slots.find((s) => s.seat === activeSeat).skinId,
        `skin_hero_${pickedSeat3Hero}`,
        "Draft timeout auto-pick uses player's equippedSkins for chosen hero"
      );
      continue;
    }
    const picker = bySeat.get(activeSeat);
    const pool = latest(picker).slots.find((s) => s.seat === activeSeat).candidateHeroIds;
    assert.ok(pool.length > 0, `Candidate pool exists for seat ${activeSeat}`);
    const heroId = pool[0];
    const skinId = explicitSkinBySeat.get(activeSeat);
    const pickMsg = { action: "PICK_HERO", roomId, seat: activeSeat, heroId };
    if (skinId) pickMsg.skinId = skinId;
    await picker.sendAction(pickMsg);

    if (step < 3) {
      const otherViewer = [c1, c2, c3, c4].find((c) => c !== picker);
      const hiddenSlot = latest(otherViewer).slots.find((s) => s.seat === activeSeat);
      assert.equal(hiddenSlot.heroId, 0);
      assert.equal(hiddenSlot.skinId, undefined, "Skin ID stays hidden until draft completes");
      assert.equal(
        latest(picker).slots.find((s) => s.seat === activeSeat).skinId,
        skinId || "default"
      );
    }
  }

  // Verify every client receives everyone's skinId on DRAFT_COMPLETED
  for (const viewer of [c1, c2, c3, c4]) {
    const completed = latest(viewer, "DRAFT_COMPLETED");
    assert.equal(completed.slots.find((s) => s.seat === c1.assignedSeat).skinId, "skin_cao_lo");
    assert.equal(completed.slots.find((s) => s.seat === c2.assignedSeat).skinId, "skin_dao_han");
    assert.equal(completed.slots.find((s) => s.seat === c3.assignedSeat).skinId, `skin_hero_${seat3HeroBySeat.id}`);
    assert.equal(completed.slots.find((s) => s.seat === c4.assignedSeat).skinId, "default");

    assert.equal(completed.battlePlayers.find((p) => p.seat === c1.assignedSeat).skinId, "skin_cao_lo");
    assert.equal(completed.battlePlayers.find((p) => p.seat === c2.assignedSeat).skinId, "skin_dao_han");
  }

  // Enter battle via JOIN_ROOM -> STATE_SNAPSHOT must carry all players' skinIds to every player
  for (const viewer of [c1, c2, c3, c4]) {
    const battleSocket = await connectSocket();
    await battleSocket.sendAction({ action: "JOIN_ROOM", roomId, seat: viewer.assignedSeat });
    const snap = latest(battleSocket, "STATE_SNAPSHOT");
    assert.equal(snap.state.modeId, modeId);
    assert.equal(Boolean(snap.state.mutatorId), modeId === "brawl_weekly");
    assert.equal(snap.state.players.find((p) => p.seat === c1.assignedSeat).skinId, "skin_cao_lo");
    assert.equal(snap.state.players.find((p) => p.seat === c2.assignedSeat).skinId, "skin_dao_han");
    assert.equal(snap.state.players.find((p) => p.seat === c3.assignedSeat).skinId, `skin_hero_${seat3HeroBySeat.id}`);
    assert.equal(snap.state.players.find((p) => p.seat === c4.assignedSeat).skinId, "default");
  }
}

// 2b. Dynasty-5: public KING skinId revealed when KING locks, non-King skinIds stay private until completion
{
  const roomId = "skin_dynasty_room";
  const slots = Array.from({ length: 5 }, (_, i) => ({
    seatNumber: i + 1, userId: `dyn-u-${i + 1}`, userName: `D${i + 1}`, isAI: false,
  }));
  const clients = [];
  for (let i = 0; i < 5; i++) {
    clients.push(await connectSocket({
      action: "JOIN_DRAFT", roomId, modeId: "dynasty_5", seat: i + 1,
      ...slots[i], slots, availableHeroIds: Array.from({ length: 40 }, (_, k) => k + 1),
      equippedSkins: { [String(i + 1)]: `skin_dyn_${i + 1}` },
    }));
  }
  const king = clients.find((c) => c.assignedSeat === 1);
  const nonKings = clients.filter((c) => c !== king);
  await king.sendAction({ action: "PICK_HERO", roomId, heroId: 1, skinId: "skin_cao_lo" });
  for (const viewer of nonKings) {
    const kSlot = latest(viewer).slots.find((s) => s.seat === 1);
    assert.equal(kSlot.heroId, 1);
    assert.equal(kSlot.skinId, "skin_cao_lo", "Public VUA skin is visible to everyone once VUA locks");
  }
  await nonKings[0].sendAction({ action: "PICK_HERO", roomId, heroId: 2, skinId: "skin_dao_han" });
  const seenByOther = latest(nonKings[1]).slots.find((s) => s.seat === nonKings[0].assignedSeat);
  assert.equal(seenByOther.heroId, 0);
  assert.equal(seenByOther.skinId, undefined, "Non-King picked skin stays secret during draft");
}

// 2c. Social & chat profileBgSkinId sync
{
  const s1 = await connectSocket();
  const s2 = await connectSocket();
  await s1.sendAction({
    action: "SOCIAL_REGISTER", userId: "chat_u1", userName: "Chiến Thần",
    profileBg: 1, profileBgSkinId: "skin_cao_lo",
  });
  await s2.sendAction({
    action: "SOCIAL_REGISTER", userId: "chat_u2", userName: "Người Xem",
    profileBg: 2,
  });
  await s1.sendAction({ action: "CHAT_SUBSCRIBE", channel: "lobby" });
  await s2.sendAction({ action: "CHAT_SUBSCRIBE", channel: "lobby" });
  await s1.sendAction({
    action: "CHAT_SEND", channel: "lobby", userId: "chat_u1", userName: "Chiến Thần",
    profileBg: 1, profileBgSkinId: "skin_cao_lo", text: "Xin chào!",
  });
  const chatMsg = latest(s2, "CHAT_MESSAGE");
  assert.equal(chatMsg.profileBg, 1);
  assert.equal(chatMsg.profileBgSkinId, "skin_cao_lo");
}

assert.deepEqual(errors, [], "Server handlers must not record errors");
console.log("Hero skins draft, battle state, privacy, and social sync: PASS");
