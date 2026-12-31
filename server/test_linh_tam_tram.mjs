// Phán 2027-01-01: tầm lính = tầm Trảm; không địch trong tầm qua luôn;
// có địch trong tầm luôn hỏi người chơi kể cả còn 1; bỏ qua/hết giờ
// = 0 sát thương, không đánh ngẫu nhiên.
// Chạy: node server/test_linh_tam_tram.mjs
import assert from "node:assert";
import { initGame, handleEndTurn, handleRespondAction,
  sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";

let passed = 0;
const ok = (n, f) => { f(); passed++; console.log("PASS", n); };
const mk2v2 = (humanSeat1 = true) => {
  const s = initGame("linh-tam", ["HERO_10", "HERO_2", "HERO_9", "HERO_1"].map(
    (heroId, i) => ({ seat: i + 1, heroId, isAI: !(humanSeat1 && i === 0) })), "2v2");
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  return s;
};

ok("người thật còn 1 địch trong tầm vẫn được hỏi chọn", () => {
  const s = mk2v2();
  s.players[2].hp = 0; s.players[2].isAlive = false; // địch ghế 3 đã chết, còn địch ghế 2
  handleEndTurn(s, 1);
  assert.equal(s.phase, "AWAIT_THONG_SOAI_TARGET");
  assert.deepEqual(s.pendingThongSoai.options, [2]);
  const before = s.players[1].hp;
  const r = handleRespondAction(s, 1, true, null, null, null, 2);
  assert.equal(r.success, true);
  assert.ok(s.players[1].hp < before, "lính đánh đúng địch đã chọn");
});

ok("bỏ qua = 0 sát thương, không sự kiện lính đánh", () => {
  const s = mk2v2();
  handleEndTurn(s, 1);
  assert.equal(s.phase, "AWAIT_THONG_SOAI_TARGET");
  const hp = s.players.map((p) => p.hp);
  const r = handleRespondAction(s, 1, false, null);
  assert.equal(r.success, true);
  assert.deepEqual(s.players.map((p) => p.hp), hp);
  assert.equal(s.actionHistory.some((a) => a.type === "THONG_SOAI_SOLDIERS"), false);
});

ok("hết giờ (respond false như tick) = bỏ qua, không ngẫu nhiên", () => {
  const s = mk2v2();
  handleEndTurn(s, 1);
  const hp = s.players.map((p) => p.hp);
  handleRespondAction(s, 1, false, null);
  assert.deepEqual(s.players.map((p) => p.hp), hp);
  assert.notEqual(s.phase, "AWAIT_THONG_SOAI_TARGET");
});

ok("chọn ghế ngoài danh sách hợp lệ = 0 sát thương", () => {
  const s = mk2v2();
  handleEndTurn(s, 1);
  const hp = s.players.map((p) => p.hp);
  handleRespondAction(s, 1, true, null, null, null, 4); // ghế 4 đồng minh
  assert.deepEqual(s.players.map((p) => p.hp), hp);
  assert.equal(s.actionHistory.some((a) => a.type === "THONG_SOAI_SOLDIERS"), false);
});

ok("không địch trong tầm Trảm: qua luôn, không prompt, không trừ lính", () => {
  const s = mk2v2();
  // Ngựa phòng thủ + khoảng cách: ghế 2,4 kề ghế 1 (KC1), cho cả hai
  // trang bị tăng khoảng cách +2 để ra ngoài tầm vũ khí 1.
  for (const i of [1, 3]) {
    s.players[i].equipments = [...(s.players[i].equipments || []),
      { id: `defhorse${i}`, name: "Ngựa thủ test", subType: 9, distMod: 2 }];
  }
  const soldiersBefore = s.players[0].soldiersRemaining;
  const hp = s.players.map((p) => p.hp);
  handleEndTurn(s, 1);
  assert.notEqual(s.phase, "AWAIT_THONG_SOAI_TARGET");
  assert.equal(s.pendingThongSoai, null);
  assert.deepEqual(s.players.map((p) => p.hp), hp);
  assert.equal(s.players[0].soldiersRemaining, soldiersBefore, "không trừ lính khi qua luôn");
});

ok("vũ khí tầm dài mở rộng tầm lính như Trảm", () => {
  const s = mk2v2();
  s.players[2].hp = 0; s.players[2].isAlive = false; // địch ghế 3 chết, còn địch ghế 2
  s.players[1].equipments = [...(s.players[1].equipments || []),
    { id: "defhorse", name: "Ngựa thủ test", subType: 9, distMod: 2 }];
  handleEndTurn(s, 1);
  assert.notEqual(s.phase, "AWAIT_THONG_SOAI_TARGET", "tầm 1 không với tới KC3");
  const s2 = mk2v2();
  s2.players[2].hp = 0; s2.players[2].isAlive = false;
  s2.players[1].equipments = [...(s2.players[1].equipments || []),
    { id: "defhorse", name: "Ngựa thủ test", subType: 9, distMod: 2 }];
  s2.players[0].equipments = [...(s2.players[0].equipments || []).filter(
    (e) => e.subType !== 6),
    { id: "weapon3", name: "Vũ khí tầm 3 test", subType: 6, range: 3 }];
  handleEndTurn(s2, 1);
  assert.equal(s2.phase, "AWAIT_THONG_SOAI_TARGET", "vũ khí tầm 3 với tới KC3");
  assert.deepEqual(s2.pendingThongSoai.options, [2]);
});

ok("Vương Triều: options chỉ người trong tầm Trảm", () => {
  const ids = ["HERO_1", "HERO_2", "HERO_3", "HERO_4", "HERO_5"];
  const s = initGame("linh-tam-dynasty", ids.map((heroId, i) =>
    ({ seat: i + 1, heroId, isAI: i > 0 })), "dynasty_5");
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  handleEndTurn(s, 1);
  assert.equal(s.phase, "AWAIT_THONG_SOAI_TARGET");
  // Ghế 1 kề ghế 2 và 5 (KC1); ghế 3,4 cách 2 ngoài tầm vũ khí 1.
  assert.deepEqual([...s.pendingThongSoai.options].sort(), [2, 5]);
});

ok("sanitize: chỉ ghế đang chờ thấy pendingThongSoai", () => {
  const s = mk2v2();
  handleEndTurn(s, 1);
  assert.ok(sanitizeGameStateForClient(s, 1).pendingThongSoai);
  assert.equal(sanitizeGameStateForClient(s, 2).pendingThongSoai, null);
});

console.log(`\n${passed} tests PASS`);
