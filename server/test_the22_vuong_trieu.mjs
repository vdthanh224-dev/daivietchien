// Thẻ #22 hệ 1: Vương Triều không lộ vai qua isDragon/skill đồng minh.
// Chạy: node server/test_the22_vuong_trieu.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initGame, sanitizeGameStateForClient, getDistance } from "./functions/game-engine/src/gameEngine.js";
import { createMatchmakingQueue } from "./matchmaking_queue_store.js";
import { mergeAppwriteMatchmakingRooms } from "./custom_room_store.js";

// Hàng chờ dynasty 5/8: isDragon null mọi ghế.
for (const [mode, n] of [["dynasty_5", 5], ["dynasty_8", 8]]) {
  const q = createMatchmakingQueue();
  const acc = { $id: "u1" };
  const slots = Array.from({ length: n }, (_, i) => ({ userId: i === 0 ? "u1" : "empty", userName: "P" + (i + 1), isEmpty: i !== 0, isDragon: true }));
  const r = q.action(acc, { action: "mm_enqueue", room: { roomId: "room" + n, modeId: mode, hostUserId: "u1", slots } }, { name: "P1" });
  assert.equal(r.ok, true, mode + " enqueue");
  for (const s of r.room.slots) assert.equal(s.isDragon, null, mode + " queue isDragon null ghế " + s.seatNumber);
}
// Merge phòng dynasty: isDragon null dù nguồn khai boolean.
const merged = mergeAppwriteMatchmakingRooms(
  { roomId: "a", modeId: "dynasty_5", slots: [{ seatNumber: 1, userId: "u1", userName: "A", isDragon: true }] },
  { roomId: "b", modeId: "dynasty_5", slots: [{ seatNumber: 2, userId: "u2", userName: "B", isDragon: false }] });
for (const s of merged.slots || []) assert.equal(s.isDragon ?? null, null, "merge dynasty isDragon null");

// Mọi ghế xem: chỉ vai mình + KING, isAlly null, bài úp người khác ẩn.
for (const [mode, n] of [["dynasty_5", 5], ["dynasty_8", 8]]) {
  const players = Array.from({ length: n }, (_, i) => ({ seat: i + 1, heroId: "HERO_" + (i + 1), isAI: false }));
  const s = initGame("the22-" + mode, players, mode);
  for (let viewer = 1; viewer <= n; viewer++) {
    const view = sanitizeGameStateForClient(s, viewer);
    for (const p of view.players) {
      assert.equal(p.isAlly, null, mode + " viewer " + viewer + " isAlly null ghế " + p.seat);
      if (p.seat !== viewer && p.role) assert.equal(p.role, "KING", mode + " chỉ KING công khai");
      if (p.seat !== viewer) assert.ok((p.hand || []).every((c) => c.id === "HIDDEN"), mode + " bài úp ẩn ghế " + p.seat);
    }
  }
  // Hoán vị vai ẩn (không KING): khoảng cách + payload viewer không đổi.
  const hidden = s.players.filter((p) => p.role !== "KING");
  const before = JSON.stringify(sanitizeGameStateForClient(s, 1).players.map((p) => [p.seat, p.isAlly, p.role === "KING" ? "KING" : null]));
  const distBefore = hidden.map((p) => getDistance(s, 1, p.seat));
  const roles = hidden.map((p) => p.role).reverse();
  hidden.forEach((p, i) => { p.role = roles[i]; });
  const after = JSON.stringify(sanitizeGameStateForClient(s, 1).players.map((p) => [p.seat, p.isAlly, p.role === "KING" ? "KING" : null]));
  assert.equal(after, before, mode + " hoán vị vai ẩn payload không đổi");
  assert.deepEqual(hidden.map((p) => getDistance(s, 1, p.seat)), distBefore, mode + " khoảng cách không đổi theo vai ẩn");
}
// CUSTOM_ROOM_STARTED + client không suy phe dynasty (kiểm nguồn).
const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(server, /isDragon: String\(res\.matchRoom\.modeId \|\| ""\)\.startsWith\("dynasty_"\) \? null/);
const client = readFileSync(new URL("../godot_client/scenes/battle_2v2.gd", import.meta.url), "utf8");
assert.match(client, /\(Người chơi\)" if battle_mode_id\.begins_with\("dynasty_"\)/);
assert.match(client, /p\.has\("isAlly"\) and not battle_mode_id\.begins_with\("dynasty_"\)/);
// Engine: validate đồng minh/địch qua helper tự chọn, không còn areTeammates
// ngoài định nghĩa/known/chosen/sanitize đội thật.
const engine = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.match(engine, /function chosenAllyOk/);
assert.match(engine, /function chosenEnemyOk/);
const lines = engine.split("\n");
const stray = lines.filter((l, i) => l.includes("areTeammatesInState")
  && !/function areTeammates|return areTeammates|chosenAllyOk|chosenEnemyOk|isDynastyMode|sameTeam|dynasty|2v2|hoaDan/.test(l + (lines[i - 1] || "")));
assert.deepEqual(stray, [], "areTeammates còn sót: " + stray.join(" | "));
console.log("PASS the22 vuong trieu: isDragon/isAlly null 5/8, hoan vi vai an khong doi, client khong suy phe");
