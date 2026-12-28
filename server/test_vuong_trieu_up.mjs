// Vương Triều bài úp/isAlly/role (2026-12-28).
// Chạy: node server/test_vuong_trieu_up.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initGame, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";

const players = [1, 2, 3, 4, 5].map((seat) => ({ seat, heroId: "HERO_" + seat, isAI: false }));
const s = initGame("dynasty-test-" + Math.random(), players, "dynasty_5");
for (const p of s.players) {
  p.chua2 = { ...(p.chua2 || {}), chung: 3,
    ruong: [{ id: "r" + p.seat, name: "Trảm", suit: "Đen", rank: 7 }],
    bao: [{ card: { id: "b" + p.seat, name: "Đỡ", suit: "Đỏ", rank: 8 }, targetSeat: p.seat }],
    khoRung: [{ id: "k" + p.seat, name: "Bánh Chưng", suit: "Cam", rank: 9 }],
    than: [{ id: "t" + p.seat, name: "Than", suit: "Đen", rank: 2 }] };
}
const view = sanitizeGameStateForClient(s, 1);
for (const p of view.players) {
  assert.equal(p.isAlly, null, "isAlly null");
  if (p.seat !== 1) {
    assert.deepEqual(p.chua2Public.ruongCards, [], "Ruộng úp ghế " + p.seat);
    assert.deepEqual(p.chua2Public.baoCards, [], "Bao úp ghế " + p.seat);
    assert.deepEqual(p.chua2Public.khoRungCards, [], "Kho Rừng úp ghế " + p.seat);
    assert.equal(p.chua2Public.chung, 0, "Chứng ẩn ghế " + p.seat);
    if (p.role && p.role !== "KING") assert.fail("lộ vai ghế " + p.seat + ": " + p.role);
  }
}
assert.equal(view.players[0].chua2Public.chung, 3, "chủ thấy Chứng của mình");
// CUSTOM_ROOM_STARTED chỉ Vua công khai, isDragon trung tính dynasty.
const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(server, /role: s\.role === "KING" \? "KING" : undefined/);
assert.match(server, /isDragon: String\(res\.matchRoom\.modeId \|\| ""\)\.startsWith\("dynasty_"\) \? null/);
console.log("PASS vuong trieu: bai up chi chu thay, isAlly null, custom chi KING");
