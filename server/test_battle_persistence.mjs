import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initGame, hydrateGameState, handleEndTurn } from "./functions/game-engine/src/gameEngine.js";
import {
  createBattleStore, fileBattleAdapter, appwriteBattleAdapter, serializeRoom,
  deserializeRoom, recordExpired, battleRowId, BATTLE_TTL_MS, BATTLE_FINISHED_TTL_MS,
} from "./battle_store.js";
import { appwriteGuildDb } from "./guild_store.js";

console.log("=== Battle persistence: restart must not lose progression ===");
const dir = mkdtempSync(join(tmpdir(), "dvc-battle-"));
const file = join(dir, "rooms.json");
const roomId = "room_restart_test_1";

// --- Process A: create a battle, make real progression, persist it. ---
const state = initGame(roomId, [
  { seat: 1, userId: "u1", userName: "Một", heroId: "HERO_1" },
  { seat: 2, userId: "u2", userName: "Hai", heroId: "HERO_2" },
  { seat: 3, userId: "u3", userName: "Ba", heroId: "HERO_3" },
  { seat: 4, userId: "bot_4", userName: "Bot", heroId: "HERO_4", isAI: true },
], "2v2");
state.players[1].hp = 2;                       // damage taken
state.players[0].hand = state.players[0].hand.slice(0, 2);
handleEndTurn(state, state.turnSeat);          // advance the match
const handIds = state.players[0].hand.map((c) => c.id);
const deckIds = state._deck.map((c) => c.id);
const progressed = {
  version: state.version, turnSeat: state.turnSeat, phase: state.phase,
  hp2: state.players[1].hp, handIds, deckIds, actionSeq: state.actionSeq,
};
assert.ok(progressed.version > 1 || progressed.actionSeq > 0, "match actually progressed");

const room = {
  roomId, state,
  draft: { roomId, modeId: "2v2", isCompleted: true, revision: 9, leader: "old-process",
    slots: [{ seat: 1, userId: "u1", heroId: 1, isLocked: true, accountId: "acc1", accountUserId: "u1" }] },
  sockets: new Map([[1, { readyState: 1, send() {} }]]), // must never persist
  lastActivity: Date.now(), nextTickAt: Date.now(), guildSettled: false,
};
const storeA = createBattleStore({ adapter: fileBattleAdapter(file), debounceMs: 5, hydrate: hydrateGameState, leaderId: "procA" });
storeA.schedule(roomId, room);
await storeA.flush(roomId);
console.log("✅ process A persisted full room (state+draft) via debounced schedule+flush");

// Serialization hygiene: no sockets/functions, schema versioned, row id namespaced.
const record = serializeRoom(roomId, room);
assert.equal(record.schema, 1);
assert.ok(!JSON.stringify(record).includes("readyState"));
assert.match(await battleRowId(roomId), /^battle_[0-9a-f]{24}$/);
assert.ok((await battleRowId(roomId)).length <= 36, "Appwrite row id cap is 36 chars; 39-char ids made every prod save fail");
console.log("✅ record is versioned, socket/function-free, row id is battle_<hash>");

// --- Process B: a brand-new node process (simulated Render restart) reloads. ---
const child = join(dir, "child.mjs");
writeFileSync(child, `
import { createBattleStore, fileBattleAdapter } from ${JSON.stringify(new URL("./battle_store.js", import.meta.url).href)};
import { hydrateGameState } from ${JSON.stringify(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url).href)};
const store = createBattleStore({ adapter: fileBattleAdapter(process.argv[2]), hydrate: hydrateGameState, leaderId: "procB" });
const room = await store.load(process.argv[3]);
console.log(JSON.stringify(room && {
  version: room.state.version, turnSeat: room.state.turnSeat, phase: room.state.phase,
  hp2: room.state.players[1].hp, handIds: room.state.players[0].hand.map(c => c.id),
  deckIds: room.state._deck.map(c => c.id), actionSeq: room.state.actionSeq,
  draftRevision: room.draft.revision, draftLeader: room.draft.leader,
  accountId: room.draft.slots[0].accountId,
  disconnected: room.state.players.map(p => !!p.isDisconnected),
  sockets: room.sockets.size, turnTimer: room.state.turnTimer,
}));
`);
const out = JSON.parse(execFileSync(process.execPath, [child, file, roomId], { encoding: "utf8" }).trim());
assert.equal(out.version, progressed.version);
assert.equal(out.turnSeat, progressed.turnSeat);
assert.equal(out.phase, progressed.phase);
assert.equal(out.hp2, progressed.hp2);
assert.deepEqual(out.handIds, progressed.handIds);
assert.deepEqual(out.deckIds, progressed.deckIds); // secret deck order preserved server-side
assert.equal(out.actionSeq, progressed.actionSeq);
assert.equal(out.draftRevision, 9);
assert.equal(out.draftLeader, "procB");            // leadership moves to the new process
assert.equal(out.accountId, "acc1");               // reward-settle identity survives
assert.deepEqual(out.disconnected, [true, true, true, false]); // humans paused, AI untouched
assert.equal(out.sockets, 0);
assert.equal(out.turnTimer, 40);                   // countdown restarts, never expires in outage
console.log("✅ new process restored exact progression (version/turn/hp/hands/deck/draft), paused for reconnect");

// --- Debounce + fingerprint: countdown-only changes do not rewrite. ---
let puts = 0;
const mem = new Map();
const counting = { get: async (id) => mem.get(id) || null, put: async (id, v) => { puts++; mem.set(id, v); }, remove: async (id) => mem.delete(id) };
const storeC = createBattleStore({ adapter: counting, debounceMs: 5, hydrate: hydrateGameState });
storeC.schedule(roomId, room); storeC.schedule(roomId, room); storeC.schedule(roomId, room);
await storeC.flush(roomId);
assert.equal(puts, 1, "rapid schedules coalesce into one write");
room.state.timerStartAt = Date.now() + 9999; room.draft.timer = 3; // volatile only
storeC.schedule(roomId, room); await storeC.flush(roomId);
assert.equal(puts, 1, "countdown-only change is not rewritten");
room.state.players[2].hp -= 1;                  // real progression
storeC.schedule(roomId, room); await storeC.flush(roomId);
assert.equal(puts, 2);
const reloaded = await storeC.load(roomId);
assert.equal(reloaded.state.players[2].hp, room.state.players[2].hp);
await storeC.remove(roomId);
assert.equal(await storeC.load(roomId), null);
console.log("✅ debounce coalesces, volatile fields skipped, remove deletes the durable copy");

// --- Expiry / schema guards. ---
const now = Date.now();
assert.equal(recordExpired({ ...record, lastActivity: now - BATTLE_TTL_MS - 1 }, now), true);
assert.equal(recordExpired({ ...record, lastActivity: now - 1000 }, now), false);
const finished = { ...record, lastActivity: now - BATTLE_FINISHED_TTL_MS - 1, state: { ...record.state, status: "FINISHED" } };
assert.equal(recordExpired(finished, now), true);
assert.equal(deserializeRoom({ ...record, schema: 99 }, { now }), null);
assert.equal(deserializeRoom({ ...record, state: { status: "PLAYING", players: "nope" } }, { now }), null);
console.log("✅ old/finished/schema-mismatched records expire instead of resurrecting");

// --- Appwrite adapter path (fake guildDb + fake REST for guild_store put/remove). ---
const rows = new Map();
const fakeDb = {
  get: async (c, id) => rows.get(c + "/" + id) || null,
  put: async (c, id, v) => rows.set(c + "/" + id, v),
  remove: async (c, id) => rows.delete(c + "/" + id),
};
const storeD = createBattleStore({ adapter: appwriteBattleAdapter(fakeDb), debounceMs: 5, hydrate: hydrateGameState });
storeD.schedule(roomId, room); await storeD.flush(roomId);
assert.ok([...rows.keys()].every((k) => k.startsWith("guilds/battle_")), "stored in private guilds table, battle_ namespace");
assert.equal((await storeD.load(roomId)).state.version, room.state.version);

const calls = [];
const rest = async (path, options = {}) => {
  calls.push([options.method || "GET", path]);
  const exists = rows.has("rest");
  if ((options.method || "GET") === "PATCH" && !exists) return { ok: false, status: 404, json: async () => ({}) };
  if (options.method === "POST") rows.set("rest", true);
  if (options.method === "DELETE") rows.delete("rest");
  return { ok: true, status: 200, json: async () => ({}) };
};
const db = appwriteGuildDb(rest, "test-key");
await db.put("guilds", "battle_x", { a: 1 });   // PATCH 404 -> POST create
await db.put("guilds", "battle_x", { a: 2 });   // PATCH existing
await db.remove("guilds", "battle_x");
await db.remove("guilds", "battle_x");          // already gone: PATCH-style 404 tolerated on DELETE? fake returns ok
assert.deepEqual(calls.map((c) => c[0]), ["PATCH", "POST", "PATCH", "DELETE", "DELETE"]);
console.log("✅ Appwrite adapter uses guilds/battle_* rows; guildDb put/remove upsert correctly");

console.log("ALL BATTLE PERSISTENCE TESTS PASSED");
