// Hồi quy: AI takeover treo pha AWAIT_NGHIA_TU (mô phỏng 19-26, trận 51).
// Chuỗi lỗi: Dương Đình Nghệ (ghế người, AI đánh thay) từ chối Nghĩa Tử ->
// sát thương vào Thi Sách (AI) hp về 0 -> Hịch Nghĩa tự hồi sinh return sớm
// không reset phase -> kẹt AWAIT_NGHIA_TU với pendingNghiaTu=null vĩnh viễn.
import assert from "assert/strict";
import { initGame, applyDamageToPlayer, handleRespondAction, tickGameState } from "./functions/game-engine/src/gameEngine.js";

function fresh() {
  const players = [
    { seat: 1, userId: "bot_1", heroId: "HERO_3", generalName: "Thi Sách", maxHp: 4, isAI: true },
    { seat: 2, userId: "bot_2", heroId: "HERO_21", generalName: "Đỗ Cảnh Thạc", maxHp: 4, isAI: true },
    { seat: 3, userId: "human_51", heroId: "HERO_20", generalName: "Dương Đình Nghệ", maxHp: 4, isAI: false },
    { seat: 4, userId: "bot_4", heroId: "HERO_24", generalName: "Ngô Xương Ngập", maxHp: 3, isAI: true },
  ];
  const s = initGame("test_nghia_tu_treo", players, "2v2");
  for (const p of s.players) { p.hand = []; p.equipments = []; p.judgements = []; }
  s.players[0].hp = 1; // Thi Sách 1 máu, nhận 1 sát thương là về 0
  s.players[2].hp = 4;
  s.players[2].hand = [{ id: "c1", name: "Trảm", subType: 0, category: 0, suit: "Heart", rank: 7 }];
  s.status = "PLAYING"; s.phase = "PLAY"; s.turnSeat = 3;
  return s;
}

// Case 1: đúng chuỗi trận 51 — takeover từ chối Nghĩa Tử, Thi Sách AI hồi sinh.
{
  const s = fresh();
  applyDamageToPlayer(s, 1, 1, "Trảm", "NORMAL", true, { attackerSeat: 3 });
  assert.equal(s.phase, "AWAIT_NGHIA_TU");
  assert.equal(s.waitingTargetSeat, 3);
  // AI đánh thay ghế 3: tick sau thời gian nghĩ, địch nên từ chối.
  s.timerStartAt = Date.now() - 3000;
  const r = tickGameState(s, [1, 2, 4]);
  assert.equal(r.changed, true);
  assert.equal(s.players[0].hp, 4, "Thi Sách hồi sinh Hịch Nghĩa lên 4");
  assert.notEqual(s.phase, "AWAIT_NGHIA_TU", "không kẹt pha Nghĩa Tử");
  assert.equal(s.phase, "PLAY");
  assert.equal(s.waitingTargetSeat, 0);
  console.log("✅ Case 1: takeover từ chối Nghĩa Tử + Hịch Nghĩa AI hồi sinh không treo");
}

// Case 2: người thật từ chối Nghĩa Tử, Thi Sách AI hồi sinh — cùng đường.
{
  const s = fresh();
  applyDamageToPlayer(s, 1, 1, "Trảm", "NORMAL", true, { attackerSeat: 3 });
  assert.equal(s.phase, "AWAIT_NGHIA_TU");
  const res = handleRespondAction(s, 3, false, null);
  assert.equal(res.success, true);
  assert.equal(s.players[0].hp, 4);
  assert.equal(s.phase, "PLAY");
  assert.equal(s.waitingTargetSeat, 0);
  console.log("✅ Case 2: người thật từ chối Nghĩa Tử không treo");
}

// Case 3: cứu state đã kẹt từ trước bản sửa (phase chờ, pending null).
for (const phase of ["AWAIT_NGHIA_TU", "AWAIT_DOAN_MENH"]) {
  const s = fresh();
  s.phase = phase; s.waitingTargetSeat = 3; s.pendingNghiaTu = null; s.pendingDoanMenh = null;
  const r = tickGameState(s, [1, 2, 4]);
  assert.equal(r.changed, true);
  assert.equal(s.phase, "PLAY", `${phase} kẹt cũ được cứu về PLAY`);
  assert.equal(s.waitingTargetSeat, 0);
}
console.log("✅ Case 3: tick cứu pha kẹt cũ AWAIT_NGHIA_TU/AWAIT_DOAN_MENH");

// Case 4: pending còn thật thì tick không reset oan (chưa tới giờ AI nghĩ).
{
  const s = fresh();
  applyDamageToPlayer(s, 1, 1, "Trảm", "NORMAL", true, { attackerSeat: 3 });
  assert.equal(s.phase, "AWAIT_NGHIA_TU");
  assert.ok(s.pendingNghiaTu);
  s.timerStartAt = Date.now();
  tickGameState(s, [1, 2, 3, 4]);
  assert.equal(s.phase, "AWAIT_NGHIA_TU", "pending thật không bị reset oan");
  console.log("✅ Case 4: pending Nghĩa Tử thật không bị reset oan");
}

console.log("🎉 test_nghia_tu_hich_nghia_treo PASS");
