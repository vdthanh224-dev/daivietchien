// Trữ bài 1+1/100 máu; Thống là tổng lính hao dần (Bệ hạ chốt 2026-12-28).
import assert from "node:assert";
import { initGame, getHandLimit, thongSoaiSoldierCount, deployThongSoaiSoldiers,
  soldiersRemainingOf, handleEndTurn, hydrateGameState, sanitizeGameStateForClient }
  from "./functions/game-engine/src/gameEngine.js";
let passed = 0; const ok = (n, f) => { f(); passed++; console.log("PASS", n); };

ok("trữ bài: 1 + 1 lá mỗi 100 máu còn lại", () => {
  const p = (hp) => ({ hp, maxHp: 500, equipments: [], hand: [] });
  assert.equal(getHandLimit(p(80)), 1);
  assert.equal(getHandLimit(p(99)), 1);
  assert.equal(getHandLimit(p(100)), 2);
  assert.equal(getHandLimit(p(180)), 2);
  assert.equal(getHandLimit(p(199)), 2);
  assert.equal(getHandLimit(p(200)), 3);
  assert.equal(getHandLimit(p(500)), 6);
  assert.equal(getHandLimit(p(0)), 1);
});

ok("lính: Thống 120 ra 12, trừ dần theo lính còn lại", () => {
  const p = { thongSoai: 120 };
  assert.equal(deployThongSoaiSoldiers(p), 12);
  assert.equal(p.soldiersRemaining, 108);
  assert.equal(deployThongSoaiSoldiers(p), 11); // ceil(108/10)
  assert.equal(p.soldiersRemaining, 97);
  assert.equal(deployThongSoaiSoldiers(p), 10);
  assert.equal(p.soldiersRemaining, 87);
});

ok("lính: tối thiểu 5, còn dưới 5 ra hết, hết thì ngừng", () => {
  const p = { thongSoai: 42 };
  assert.equal(deployThongSoaiSoldiers(p), 5);
  assert.equal(p.soldiersRemaining, 37);
  const q = { soldiersRemaining: 4 };
  assert.equal(thongSoaiSoldierCount(q), 4);
  assert.equal(deployThongSoaiSoldiers(q), 4);
  assert.equal(q.soldiersRemaining, 0);
  assert.equal(thongSoaiSoldierCount(q), 0);
  assert.equal(deployThongSoaiSoldiers(q), 0);
  assert.equal(thongSoaiSoldierCount({ soldiersRemaining: 1 }), 1);
  assert.equal(thongSoaiSoldierCount({ soldiersRemaining: 50 }), 5);
  assert.equal(thongSoaiSoldierCount({ soldiersRemaining: 51 }), 6);
});

ok("vào trận kho lính = Thống, cuối lượt hao, sanitize hiện lính còn", () => {
  const s = initGame("tru-bai", ["HERO_10","HERO_2","HERO_9","HERO_1"]
    .map((heroId, i) => ({ seat: i + 1, heroId, isAI: true })), "2v2");
  const p = s.players[0]; // Lý Bí Thống 80
  assert.equal(p.soldiersRemaining, 80);
  s.phase = "PLAY"; s.turnSeat = 1; p.hand = [];
  const orig = Math.random; Math.random = () => 0;
  try { handleEndTurn(s, 1); } finally { Math.random = orig; }
  assert.equal(p.soldiersRemaining, 72); // ra 8
  const view = sanitizeGameStateForClient(s, 1);
  assert.equal(view.players[0].soldiersRemaining, 72);
  assert.equal(view.players[0].soldiers, 72);
});

ok("kho lính giữ qua hydrate/reconnect, không hồi đầy", () => {
  const s = initGame("tru-bai2", ["HERO_10","HERO_2","HERO_9","HERO_1"]
    .map((heroId, i) => ({ seat: i + 1, heroId, isAI: true })), "2v2");
  s.players[0].soldiersRemaining = 3;
  const h = hydrateGameState(JSON.parse(JSON.stringify(s)));
  assert.equal(h.players[0].soldiersRemaining, 3);
  assert.equal(soldiersRemainingOf(h.players[0]), 3);
  assert.equal(thongSoaiSoldierCount(h.players[0]), 3);
});

console.log(`\n${passed} tests PASS`);
