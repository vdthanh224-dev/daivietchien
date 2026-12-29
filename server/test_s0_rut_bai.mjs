// V2 dòng10: S0 mọi vòng giai đoạn rút bài rút 1 thay 2 (xung đột dòng45: S0 vòng1 rút1).
// Chạy: node server/test_s0_rut_bai.mjs
import assert from "node:assert/strict";
import { initGame, handleEndTurn } from "./functions/game-engine/src/gameEngine.js";
// Tướng không skill rút bài đầu lượt để đếm thuần rút cơ bản.
const heroes = [101, 102, 103, 104];
const s = initGame("s0-" + Math.random(), heroes.map((h, i) => ({ seat: i + 1, heroId: "HERO_" + h, isAI: false })));
const P = (seat) => s.players.find((p) => p.seat === seat);
// Vòng 1: S0 (ghế 1) khởi đầu 4 lá + rút 1 = 5; ghế 4 khởi đầu 5.
assert.equal(s.turnSeat, 1, "S0 ghế 1 đi đầu");
assert.equal(P(1).hand.length, 5, "S0 vòng1 rút 1 (4+1)");
assert.equal(P(4).hand.length, 5, "ghế cuối khởi đầu 5");
// Dọn tay, đi hết vòng 1: ghế 2,3,4 mỗi ghế rút 2.
for (const p of s.players) { p.hand = []; p.equipments = []; p.judgements = []; }
s.phase = "PLAY"; s.turnSeat = 1;
for (const seat of [2, 3, 4]) {
  handleEndTurn(s, s.turnSeat);
  assert.equal(s.turnSeat, seat, `tới lượt ghế ${seat}`);
  assert.equal(P(seat).hand.length, 2, `ghế ${seat} rút 2`);
  P(seat).hand = [];
}
// Vòng 2: S0 rút 1 (không phải 2).
handleEndTurn(s, s.turnSeat);
assert.equal(s.turnSeat, 1, "vòng2 về S0");
assert.equal(P(1).hand.length, 1, "S0 vòng2 rút 1");
console.log("PASS s0 rut bai: S0 vong1+vong2 rut1, ghe khac rut2");
