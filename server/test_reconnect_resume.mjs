// Reconnect/resume regression: exit mid-battle, server restart, rejoin must
// restore the exact state (never silently start over), AI takeover must hand
// control back on reconnect, and resuming a missing room must error plainly.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DENO = process.env.DENO_BIN || "deno";
const PORT = 18741;
const url = `ws://127.0.0.1:${PORT}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const storeDir = process.env.BATTLE_TEST_DIR || tmpdir();
const storeFile = join(mkdtempSync(join(storeDir, "dvc-resume-")), "rooms.json");

function startServer() {
  const proc = spawn(DENO, ["run", "--no-lock", "--allow-net", "--allow-env", "--allow-read", "--allow-write", "main.ts"], {
    cwd: new URL(".", import.meta.url).pathname,
    env: { ...process.env, PORT: String(PORT), BATTLE_STORE_FILE: storeFile, APPWRITE_GUILD_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  proc.stderr.on("data", d => process.stderr.write("[server] " + d));
  return proc;
}
async function waitHealth() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/`); if (r.ok) return await r.json(); } catch {}
    await sleep(500);
  }
  throw new Error("server did not start");
}
async function connect() {
  const socket = new WebSocket(url); const packets = [];
  socket.addEventListener("message", e => { try { packets.push(JSON.parse(e.data)); } catch {} });
  await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("ws timeout")), 15000);
    socket.addEventListener("open", () => { clearTimeout(t); res(); }, { once: true });
    socket.addEventListener("error", () => { clearTimeout(t); rej(new Error("ws error")); }, { once: true }); });
  const ping = setInterval(() => { try { socket.send(JSON.stringify({ action: "PING" })); } catch {} }, 3000);
  return { socket, packets, send: d => socket.send(JSON.stringify(d)),
    close: () => { clearInterval(ping); socket.close(); },
    wait: async (pred, start = 0, ms = 15000) => { const dl = Date.now() + ms;
      while (Date.now() < dl) { const m = packets.slice(start).find(pred); if (m) return m; await sleep(40); }
      throw new Error("wait timeout: " + JSON.stringify(packets.slice(start).map(p => p.type + (p.error ? ":" + p.error : "")))); } };
}

const roomId = "resume_test_" + Date.now().toString(36);
const players = [1,2,3,4].map(seat => ({ seat, userId: "u_resume_" + seat, userName: "P" + seat,
  heroId: seat, generalName: "Tướng " + seat, isAI: seat > 1 }));

let server = startServer();
let health = await waitHealth();
assert.equal(health.battlePersistence, "local-file-fallback");
console.log("✅ server A up, persistence:", health.battlePersistence);

const c1 = await connect();
c1.send({ action: "INIT_GAME", roomId, seat: 1, modeId: "2v2", players });
let snap = await c1.wait(m => m.type === "STATE_SNAPSHOT");
let cur = snap.state;
await sleep(2500); // let opening phases/AI settle, capture latest state
for (const m of c1.packets) if (m.state) cur = m.state;
if (cur.turnSeat === 1 && (cur.phase === "PLAY" || cur.phase === "DISCARD")) {
  const start = c1.packets.length;
  if (cur.phase === "DISCARD") {
    const me = cur.players.find(p => p.seat === 1);
    const need = Math.max(0, (me.hand?.length || 0) - me.hp);
    c1.send({ action: "DISCARD_CARDS", roomId, seat: 1, cardIds: (me.hand || []).slice(0, need).map(c => c.id) });
  } else c1.send({ action: "END_TURN", roomId, seat: 1 });
  try { cur = (await c1.wait(m => m.state && m.state.version > cur.version, start, 8000)).state; } catch {}
  await sleep(1500);
  for (const m of c1.packets) if (m.state && m.state.version >= cur.version) cur = m.state;
}
const before = { version: cur.version, turnSeat: cur.turnSeat, phase: cur.phase,
  hp: cur.players.map(p => p.hp), hand1: (cur.players.find(p => p.seat === 1).hand || []).map(c => c.id) };
assert.ok(before.version > 1, "battle progressed");
console.log("✅ progressed", JSON.stringify(before));

// Exit mid-battle, then kill the server (deploy/restart) and start a fresh one.
c1.close();
await sleep(1500); // disconnect flush to durable store
server.kill("SIGKILL");
await sleep(1000);
server = startServer();
health = await waitHealth();
console.log("✅ server B up after restart, store stats:", JSON.stringify(health.battleStore));

// Rejoin exactly like the client popup path: CHECK, then JOIN_ROOM resume.
const c2 = await connect();
c2.send({ action: "CHECK_ACTIVE_MATCH", roomId, seat: 1, userId: "u_resume_1", modeId: "2v2" });
const chk = await c2.wait(m => m.type === "ACTIVE_MATCH_STATUS");
assert.equal(chk.active, true, "CHECK after restart must find the durable room");
assert.equal(chk.phase, "battle");
console.log("✅ CHECK active=true phase=battle after restart");

c2.send({ action: "JOIN_ROOM", roomId, seat: 1, modeId: "2v2", players, resume: true });
snap = await c2.wait(m => m.type === "STATE_SNAPSHOT");
const after = { version: snap.state.version, turnSeat: snap.state.turnSeat, phase: snap.state.phase,
  hp: snap.state.players.map(p => p.hp), hand1: (snap.state.players.find(p => p.seat === 1).hand || []).map(c => c.id) };
assert.ok(after.version >= before.version, `version must not reset (${before.version} -> ${after.version})`);
assert.deepEqual(after.hand1, before.hand1, "hand must be identical after rejoin");
assert.deepEqual(after.hp, before.hp, "hp must be identical after rejoin");
const me2 = snap.state.players.find(p => p.seat === 1);
assert.equal(me2.isDisconnected, false, "reconnect clears disconnected");
assert.equal(me2.isAiTakeover, false, "reconnect clears AI takeover (control returned)");
assert.equal(me2.isAI, false);
console.log("✅ rejoined exact state, control returned", JSON.stringify(after));

// Resuming a room that does not exist must error, never silently start fresh.
const c3 = await connect();
c3.send({ action: "JOIN_ROOM", roomId: "resume_ghost_" + Date.now().toString(36), seat: 1, modeId: "2v2", players, resume: true });
const err = await c3.wait(m => m.type === "ERROR");
assert.equal(err.code, "RESUME_NOT_FOUND");
console.log("✅ resume of missing room errors RESUME_NOT_FOUND instead of resetting");

// Disconnect again (no restart): battle pauses, rejoin returns control.
c2.close();
await sleep(1500);
const c4 = await connect();
c4.send({ action: "JOIN_ROOM", roomId, seat: 1, modeId: "2v2", players, resume: true });
snap = await c4.wait(m => m.type === "STATE_SNAPSHOT");
const me4 = snap.state.players.find(p => p.seat === 1);
assert.equal(me4.isDisconnected, false);
assert.equal(me4.isAiTakeover, false);
assert.deepEqual((me4.hand || []).map(c => c.id), before.hand1);
console.log("✅ disconnect/reconnect without restart keeps state + control");

c3.close(); c4.close();
server.kill("SIGKILL");
console.log("ALL RECONNECT RESUME TESTS PASSED");
process.exit(0);

// Production restart-resume proof run: 2026-12-26 (room created before this deploy must resume after it).
