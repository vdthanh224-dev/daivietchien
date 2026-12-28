// Trùng tu chỉ số lớn 10 tướng đầu (2026-12-28): máu lớn + Võ/Trí/Chính/Thống
// đúng bảng lịch sử, không cân bằng chỉ số. Chạy: node server/test_trung_tu_chi_so_lon.mjs
import assert from "node:assert";
import { initGame, applyDamageToPlayer, getHandLimit, handleEndTurn, handleRespondAction, thongSoaiSoldierCount, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";
import { HEROES } from "./functions/game-engine/src/heroes.js";
import { HERO_UNFINISHED_MODES } from "./hero_catalog.js";

const TABLE = {
  HERO_1: [500,52,88,72,45], HERO_2: [470,78,42,55,68], HERO_3: [430,82,48,62,58],
  HERO_4: [430,76,58,70,72], HERO_5: [460,84,52,66,64], HERO_6: [450,80,55,68,60],
  HERO_7: [440,66,82,58,42], HERO_8: [470,85,50,64,78], HERO_9: [406,90,45,60,82],
  HERO_10: [458,68,72,88,80],
};
let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log("PASS", name); };

ok("bảng chỉ số 10 tướng đúng lịch sử", () => {
  for (const [id, [hp, vo, tri, chinh, thong]] of Object.entries(TABLE)) {
    assert.deepEqual(HEROES[id].stats, { hp, vo, tri, chinh, thong }, id);
  }
});

const mk = (ids) => initGame("tt-test", ids.map((heroId, i) => ({ seat: i + 1, heroId, isAI: true })), "2v2");

ok("trận toàn tướng 1-10 bật máu lớn + 4 chỉ số", () => {
  const s = mk(["HERO_1", "HERO_2", "HERO_9", "HERO_10"]);
  assert.equal(s.bigStats, true);
  const p = s.players[0];
  assert.deepEqual([p.maxHp, p.voLuc, p.triLuc, p.chinhTri, p.thongSoai], TABLE.HERO_1);
  assert.equal(p.hp, 500);
  assert.ok(getHandLimit(p) <= 8, "giới hạn trữ bài không phình theo máu lớn");
});

ok("Thi Sách vào trận nửa máu theo startingHp cũ", () => {
  const s = mk(["HERO_3", "HERO_2", "HERO_9", "HERO_10"]);
  assert.equal(s.players[0].hp, 215);
  assert.equal(s.players[0].maxHp, 430);
});

ok("Trảm thường = Võ Lực, Trí giảm theo Trí/(Trí+100)", () => {
  const s = mk(["HERO_9", "HERO_1", "HERO_2", "HERO_10"]); // Trinh Võ90 đánh Cao Lỗ Trí88
  s.phase = "PLAY"; s.turnSeat = 1;
  const before = s.players[1].hp;
  const orig = Math.random; Math.random = () => 0.99; // Chính không rút
  try {
    applyDamageToPlayer(s, 2, 1, "Trảm", "NORMAL", true, { attackerSeat: 1 });
  } finally { Math.random = orig; }
  const expected = Math.max(30, Math.floor(90 * 100 / (88 + 100))); // 47
  assert.equal(before - s.players[1].hp, expected);
});

ok("sát thương skill 1 điểm quy đổi 70 rồi qua giảm Trí", () => {
  const s = mk(["HERO_9", "HERO_2", "HERO_1", "HERO_10"]); // Đào Hãn Trí42
  const before = s.players[1].hp;
  applyDamageToPlayer(s, 2, 1, "Skill", "NORMAL", false, { attackerSeat: 1, c1NoHook: true, c35NoHook: true });
  assert.equal(before - s.players[1].hp, Math.floor(70 * 100 / 142));
});

ok("Chính cao hơn có tỉ lệ chênh lệch rút 1 lá", () => {
  const s = mk(["HERO_10", "HERO_7", "HERO_2", "HERO_9"]); // Lý Bí Chính88 vs Nàng Nội 58, chênh 30
  s.phase = "PLAY"; s.turnSeat = 1;
  const handBefore = s.players[0].hand.length;
  const orig = Math.random; Math.random = () => 0.01; // 1 < 30 => rút
  try {
    applyDamageToPlayer(s, 2, 1, "Trảm", "NORMAL", true, { attackerSeat: 1 });
  } finally { Math.random = orig; }
  assert.equal(s.players[0].hand.length, handBefore + 1);
});

ok("trận trộn ngoài bộ 1 vẫn máu lớn đủ tướng", () => {
  const s = mk(["HERO_1", "HERO_11", "HERO_12", "HERO_13"]);
  assert.ok(s.bigStats);
  assert.ok(s.players[0].maxHp > 300);
  assert.ok(s.players.every((p) => p.voLuc > 0 && p.thongSoai > 0));
});


ok("Miếng Trầu cộng 35 sát thương Trảm (damage 2 = Võ + 35)", () => {
  const s = mk(["HERO_9", "HERO_1", "HERO_2", "HERO_10"]); // Võ90+35=125, Trí88 -> floor(125*100/188)=66
  s.phase = "PLAY"; s.turnSeat = 1;
  const before = s.players[1].hp;
  const orig = Math.random; Math.random = () => 0.99;
  try { applyDamageToPlayer(s, 2, 2, "Trảm", "NORMAL", true, { attackerSeat: 1 }); }
  finally { Math.random = orig; }
  assert.equal(before - s.players[1].hp, Math.floor(125 * 100 / 188));
});

ok("Thống Soái cuối lượt: 10% binh lính tối thiểu 5, mỗi lính Võ 3", () => {
  const s = mk(["HERO_10", "HERO_2", "HERO_9", "HERO_1"]); // Lý Bí Thống80 -> 8 lính = 24 gốc
  s.phase = "PLAY"; s.turnSeat = 1;
  s.players[0].hand = [];
  const foeHp = s.players[1].hp + s.players[2].hp;
  const orig = Math.random; Math.random = () => 0; // chọn địch đầu tiên, Chính không rút
  try { handleEndTurn(s, 1); } finally { Math.random = orig; }
  const dealt = foeHp - (s.players[1].hp + s.players[2].hp);
  assert.ok(dealt > 0 && dealt <= 24, `sát thương binh lính sau giảm Trí: ${dealt}`);
  assert.ok(s.actionHistory.some((a) => a.type === "THONG_SOAI_SOLDIERS"));
});

ok("10 tướng đầu ẩn cả 4 mode tới nghiệm thu", () => {
  for (let i = 1; i <= 10; i++)
    assert.deepEqual([...HERO_UNFINISHED_MODES[i]].sort(), ["1v1", "goc", "quoc_chien", "vuong_trieu"], `HERO_${i}`);
});

ok("binh hao ceil: ceil(Thống/10) tối thiểu 5", () => {
  assert.equal(thongSoaiSoldierCount({ thongSoai: 42 }), 5);
  assert.equal(thongSoaiSoldierCount({ thongSoai: 45 }), 5);
  assert.equal(thongSoaiSoldierCount({ thongSoai: 58 }), 6);
  assert.equal(thongSoaiSoldierCount({ thongSoai: 82 }), 9);
  assert.equal(thongSoaiSoldierCount({ thongSoai: 80 }), 8);
});

ok("Vương Triều: pha chọn mục tiêu Thống Soái, chọn mọi người còn sống, không lọc vai", () => {
  const ids = ["HERO_1","HERO_2","HERO_3","HERO_4","HERO_5"];
  const s = initGame("tt-dynasty", ids.map((heroId, i) => ({ seat: i + 1, heroId, isAI: i > 0 })), "dynasty_5");
  assert.equal(s.bigStats, true);
  s.phase = "PLAY"; s.turnSeat = 1; s.players[0].hand = [];
  const r = handleEndTurn(s, 1);
  assert.equal(r.success, true);
  assert.equal(s.phase, "AWAIT_THONG_SOAI_TARGET");
  assert.deepEqual(s.pendingThongSoai.options, [2, 3, 4, 5]); // gồm cả đồng minh theo vai, không lộ vai
  assert.equal(s.pendingThongSoai.soldiers, 5); // Cao Lỗ Thống45 -> ceil 5
  assert.ok(sanitizeGameStateForClient(s, 1).pendingThongSoai);
  assert.equal(sanitizeGameStateForClient(s, 2).pendingThongSoai, null);
  const before = s.players[3].hp;
  const r2 = handleRespondAction(s, 1, true, null, null, null, 4);
  assert.equal(r2.success, true);
  assert.ok(s.players[3].hp < before, "mục tiêu người chơi chọn chịu sát thương binh lính");
  assert.ok(s.actionHistory.some((a) => a.type === "THONG_SOAI_SOLDIERS" && a.targetSeat === 4));
});

console.log(`\n${passed} tests PASS`);
