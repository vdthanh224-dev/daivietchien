// Vĩnh Long: chỉ trao đồng minh đã biết, không fallback trao địch.
// Chạy: node server/test_vinh_long.mjs
import assert from "node:assert/strict";
import { initGame, applyDamageToPlayer } from "./functions/game-engine/src/gameEngine.js";
function game(ids) {
  const s = initGame("vl-" + Math.random(), ids.map((h, i) => ({ seat: i + 1, heroId: "HERO_" + h, isAI: false })));
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; }
  return s;
}
const P = (s, seat) => s.players.find(p => p.seat === seat);
const card = (id) => ({ id, name: "Trảm", subType: 0, suit: "Spade", rank: 7, category: 0 });
const dmg = (s, seat, amt, attackerSeat) =>
  applyDamageToPlayer(s, seat, amt, "Trảm", "NORMAL", true, { attackerSeat, bigScaled: true, skipTriReduction: true });

{ // Đồng minh ghế4 còn sống: nhận bài + trang bị của Phan Thanh Giản ghế1.
  const s = game([148, 101, 102, 103]);
  P(s, 1).hand = [card("a"), card("b")];
  P(s, 1).equipments = [{ id: "w", name: "Kiếm", subType: 6, suit: "Spade", rank: 7, category: 2 }];
  P(s, 1).hp = 50; dmg(s, 1, 200, 2);
  assert.ok(s.actionHistory.some(a => a.type === "HB_VINH_LONG" && a.targetSeat === 4), "trao đồng minh ghế4");
  assert.equal(P(s, 4).hand.length, 2); assert.equal(P(s, 4).equipments.length, 1);
  assert.equal(P(s, 2).hand.length, 0); assert.equal(P(s, 3).hand.length, 0);
}
{ // Đồng minh ghế4 đã chết trước: không trao địch ghế2/3, bài giữ nguyên.
  const s = game([148, 101, 102, 103]);
  P(s, 4).hp = 50; dmg(s, 4, 200, 2);
  P(s, 1).hand = [card("a"), card("b")];
  P(s, 1).equipments = [{ id: "w", name: "Kiếm", subType: 6, suit: "Spade", rank: 7, category: 2 }];
  P(s, 1).hp = 50; dmg(s, 1, 200, 2);
  assert.ok(!s.actionHistory.some(a => a.type === "HB_VINH_LONG"), "không kích hoạt khi hết đồng minh");
  assert.equal(P(s, 2).hand.length, 0, "địch ghế2 không nhận bài");
  assert.equal(P(s, 3).hand.length, 0, "địch ghế3 không nhận bài");
  assert.equal(P(s, 2).equipments.length, 0); assert.equal(P(s, 3).equipments.length, 0);
  assert.equal(P(s, 1).hand.length, 2, "bài giữ nguyên");
}
console.log("PASS Vinh Long chi trao dong minh da biet, khong trao dich");
