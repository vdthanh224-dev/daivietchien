// DD26: sự kiện lính tấn công server -> client DD01 (troopAttack).
// Chạy: node server/test_dd26_troop_event.mjs
import assert from "node:assert";
import { initGame, handleEndTurn, handleRespondAction,
  sanitizeGameStateForClient, refreshLastDelta } from "./functions/game-engine/src/gameEngine.js";

let passed = 0;
const ok = (n, f) => { f(); passed++; console.log("PASS", n); };
const mk = (ids) => initGame("dd26", ids.map((heroId, i) =>
  ({ seat: i + 1, heroId, isAI: true })), "2v2");

// Mô phỏng đúng điều kiện bắt của client DD01 (_is_troop_attack_delta)
const clientCatches = (d) => !!d && (d.troopAttack && typeof d.troopAttack === "object"
  || /TROOP|SOLDIER_ATTACK|LINH_TAN_CONG/.test(String(d.type || "").toUpperCase()));

ok("trước patch sự kiện thật THONG_SOAI_SOLDIERS không khớp mẫu client", () => {
  assert.equal(clientCatches({ type: "THONG_SOAI_SOLDIERS" }), false);
});

ok("2v2 cuối lượt: troopAttack đủ trường, damage = máu thật mất", () => {
  const s = mk(["HERO_10", "HERO_2", "HERO_9", "HERO_1"]); // Lý Bí Thống80 -> 8 lính
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  const hpBefore = s.players.map((p) => p.hp);
  const orig = Math.random; Math.random = () => 0;
  try { handleEndTurn(s, 1); } finally { Math.random = orig; }
  const ev = s.actionHistory.find((a) => a.type === "THONG_SOAI_SOLDIERS");
  assert.ok(ev, "có sự kiện THONG_SOAI_SOLDIERS");
  assert.ok(clientCatches(ev), "client DD01 bắt được qua troopAttack");
  const t = ev.troopAttack;
  assert.equal(t.attackerSeat, 1);
  assert.equal(ev.attackerSeat, 1);
  assert.equal(ev.casterSeat, 1);
  assert.ok([2, 4].includes(t.targetSeat) || t.targetSeat === ev.targetSeat);
  assert.equal(t.targetSeat, ev.targetSeat);
  assert.equal(t.soldiersSent, 8);
  assert.equal(ev.soldiersSent, 8);
  assert.equal(t.rawDamage, 64); // 8 lính x Võ 8, không đổi sát thương
  const foe = s.players[t.targetSeat - 1];
  assert.equal(t.targetHpAfter, foe.hp);
  assert.equal(t.damage, hpBefore[t.targetSeat - 1] - foe.hp,
    "damage = finalDamage thật sau giảm Trí");
  assert.equal(ev.damage, t.damage);
  assert.equal(t.soldiersRemainingAfter, 72); // 80 - 8 đã ra trận
  assert.ok(ev.seq > 0, "có seq chống diễn trùng phía client");
});

ok("sanitize cho client: history + delta giữ troopAttack", () => {
  const s = mk(["HERO_10", "HERO_2", "HERO_9", "HERO_1"]);
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  const orig = Math.random; Math.random = () => 0;
  try { handleEndTurn(s, 1); } finally { Math.random = orig; }
  const view = sanitizeGameStateForClient(s, 2);
  const ev = view.actionHistory.find((a) => a.type === "THONG_SOAI_SOLDIERS");
  assert.ok(ev?.troopAttack, "actionHistory sanitize giữ troopAttack");
  assert.equal(ev.troopAttack.soldiersSent, 8);
  assert.ok(clientCatches(ev));
  // delta hiện tại có thể là hành động sau lính; nếu là lính thì phải đủ trường
  if (view.delta?.type === "THONG_SOAI_SOLDIERS") {
    assert.ok(view.delta.troopAttack);
    assert.equal(view.delta.damage, view.delta.troopAttack.damage);
  }
  const p1 = view.players[0];
  assert.equal(p1.soldiersRemaining, 72);
  assert.equal(p1.soldiersReal + p1.soldiersTemp, 72);
});

ok("Vương Triều chọn mục tiêu: sự kiện mang đúng ghế đã chọn", () => {
  const ids = ["HERO_1", "HERO_2", "HERO_3", "HERO_4", "HERO_5"];
  const s = initGame("dd26-dynasty", ids.map((heroId, i) =>
    ({ seat: i + 1, heroId, isAI: i > 0 })), "dynasty_5");
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  handleEndTurn(s, 1);
  assert.equal(s.phase, "AWAIT_THONG_SOAI_TARGET");
  const before = s.players[1].hp; // ghế 2 kề, trong tầm Trảm (phán 2027-01-01)
  const r = handleRespondAction(s, 1, true, null, null, null, 2);
  assert.equal(r.success, true);
  const ev = s.actionHistory.find((a) => a.type === "THONG_SOAI_SOLDIERS");
  assert.ok(ev?.troopAttack);
  assert.equal(ev.troopAttack.attackerSeat, 1);
  assert.equal(ev.troopAttack.targetSeat, 2);
  assert.equal(ev.troopAttack.soldiersSent, 5); // Cao Lỗ Thống45 -> 5
  assert.equal(ev.troopAttack.damage, before - s.players[1].hp);
});

ok("hết lính: không phát sự kiện lính", () => {
  const s = mk(["HERO_10", "HERO_2", "HERO_9", "HERO_1"]);
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  s.players[0].soldiersRemaining = 0; s.players[0].soldiersTemp = 0;
  const orig = Math.random; Math.random = () => 0;
  try { handleEndTurn(s, 1); } finally { Math.random = orig; }
  assert.equal(s.actionHistory.some((a) => a.type === "THONG_SOAI_SOLDIERS"), false);
});


ok("delta sanitize: troopAttack/attackerSeat/soldiersSent qua whitelist", () => {
  const s = mk(["HERO_10", "HERO_2", "HERO_9", "HERO_1"]);
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  const orig = Math.random; Math.random = () => 0;
  try { handleEndTurn(s, 1); } finally { Math.random = orig; }
  const ev = s.actionHistory.find((a) => a.type === "THONG_SOAI_SOLDIERS");
  s.lastAction = ev; refreshLastDelta(s);
  const view = sanitizeGameStateForClient(s, 2);
  assert.equal(view.delta.type, "THONG_SOAI_SOLDIERS");
  assert.equal(view.delta.attackerSeat, 1);
  assert.equal(view.delta.soldiersSent, 8);
  assert.equal(view.delta.troopAttack.soldiersSent, 8);
  assert.equal(view.delta.damage, view.delta.troopAttack.damage);
  const hist = s.lastDelta.actionHistory.find((a) => a.type === "THONG_SOAI_SOLDIERS");
  assert.equal(hist.troopAttack.soldiersSent, 8);
  assert.equal(hist.attackerSeat, 1);
});

console.log(`\n${passed} tests PASS`);
