// Hồi quy sổ nghi ngờ AI Vương Triều (Gián Quan 2026-12-31, làn15 staging).
// Chạy: node test/test_ai_suspicion_ledger.mjs
import assert from "node:assert/strict";
import { aiSuspicionTestHooks, recordAction } from "./functions/game-engine/src/gameEngine.js";

const { aiSuspicionScore, aiSuspicionEvidence, skillKnownAlly, noteAiSuspicionAction } = aiSuspicionTestHooks;
let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log(`PASS ${name}`); }
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

// Thang cũ (quét actionHistory 50, đếm đôi, không phai) để đối chiếu.
function legacyScore(state, ai, target) {
  const king = state.players.find((p) => p.role === "KING");
  let score = 0;
  for (const action of state.actionHistory || []) {
    const actorSeat = Number(action.casterSeat || action.seat || 0);
    const targetSeat = Number(action.targetSeat || 0);
    if (actorSeat !== target.seat) continue;
    const type = String(action.type || "");
    const hostile = /DAMAGE|SLASH|DUEL|AOE|DISMANTLE|SNATCH/.test(type);
    const helpful = /HEAL|PEACH|GIFT|DRAW.*ALLY|TRAO|THUY_LIEM/.test(type);
    if (king && targetSeat === king.seat && hostile) score += 260;
    if (king && targetSeat === king.seat && helpful) score -= 220;
    if (targetSeat === ai.seat && hostile) score += 150;
    if (targetSeat === ai.seat && helpful) score -= 140;
  }
  return Math.max(-420, Math.min(720, score));
}

function mkState(roles, roundNumber = 1) {
  return {
    modeId: roles.length === 5 ? "dynasty_5" : "dynasty_8",
    roundNumber,
    actionHistory: [],
    aiSuspicionLedger: {},
    players: roles.map((role, i) => ({
      seat: i + 1, role, isAlive: true, hp: 4, maxHp: 4,
      hand: [], equipments: [], judgements: [], generalName: `Ghế ${i + 1}`
    }))
  };
}
const VT5 = ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"];
const VT8 = ["KING", "LOYALIST", "REBEL", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"];
const P = (s, seat) => s.players[seat - 1];
function feed(state, actions) {
  for (const a of actions) { state.actionHistory.push(a); noteAiSuspicionAction(state, a); }
}

check("1 đòn Trảm trúng Vua: cũ +520, mới +260 (gộp PLAY_SLASH+DAMAGE_TAKEN)", () => {
  const s = mkState(VT8);
  feed(s, [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }
  ]);
  assert.equal(legacyScore(s, P(s, 2), P(s, 3)), 520);
  near(aiSuspicionScore(s, P(s, 2), P(s, 3)), 260);
  assert.equal(aiSuspicionEvidence(s, P(s, 2), P(s, 3)).hostileEvents, 1);
});

check("Trảm bị Đỡ = Trảm trúng (+260), ý đồ như nhau", () => {
  const hit = mkState(VT8); feed(hit, [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }]);
  const dodged = mkState(VT8); feed(dodged, [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DODGE_SUCCESS", casterSeat: 1, targetSeat: 1 }]);
  near(aiSuspicionScore(hit, P(hit, 2), P(hit, 3)), aiSuspicionScore(dodged, P(dodged, 2), P(dodged, 3)));
});

check("2 đòn trúng Vua = +520, đủ 2 sự kiện thành đồng minh trong mắt Phản Tặc", () => {
  const s = mkState(VT8);
  feed(s, [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 },
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }]);
  near(aiSuspicionScore(s, P(s, 4), P(s, 3)), 520);
  assert.equal(skillKnownAlly(s, P(s, 4), P(s, 3)), true);
});

check("1 đòn vào Vua chưa thành đồng minh Phản Tặc (cần >=2 sự kiện)", () => {
  const s = mkState(VT8);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  assert.ok(aiSuspicionScore(s, P(s, 4), P(s, 3)) >= 150);
  assert.equal(skillKnownAlly(s, P(s, 4), P(s, 3)), false);
});

check("Nội Gián giúp Vua 1 lần: điểm -220 nhưng chưa là đồng minh skill; 2 lần thì có", () => {
  const s = mkState(VT8);
  feed(s, [{ type: "NHIEP_CHINH_GIFT", casterSeat: 5, targetSeat: 1 }]);
  near(aiSuspicionScore(s, P(s, 2), P(s, 5)), -220);
  assert.equal(skillKnownAlly(s, P(s, 2), P(s, 5)), false);
  feed(s, [{ type: "BON_PHAN_GIFT", casterSeat: 5, targetSeat: 1 }]);
  assert.equal(skillKnownAlly(s, P(s, 2), P(s, 5)), true);
});

check("Giúp chính AI 1 lần (-140) / đánh AI 1 lần (+150) đều chưa qua cổng đồng minh", () => {
  const s = mkState(VT5);
  feed(s, [{ type: "BON_PHAN_GIFT", casterSeat: 5, targetSeat: 2 }]);
  near(aiSuspicionScore(s, P(s, 2), P(s, 5)), -140);
  assert.equal(skillKnownAlly(s, P(s, 2), P(s, 5)), false);
  const s2 = mkState(VT5);
  feed(s2, [{ type: "PLAY_SLASH", casterSeat: 2, targetSeat: 3 }]);
  near(aiSuspicionScore(s2, P(s2, 3), P(s2, 2)), 150);
  assert.equal(skillKnownAlly(s2, P(s2, 4), P(s2, 2)), false); // ghế4 nhìn ghế2: +150? không, vào ghế3 không phải Vua/ghế4
  assert.equal(skillKnownAlly(s2, P(s2, 3), P(s2, 2)), false); // chính AI bị đánh 1 lần
});

check("TRAO_BAO offered+resolved chỉ đếm 1 lần giúp", () => {
  const s = mkState(VT8);
  feed(s, [
    { type: "TRAO_BAO_OFFERED", casterSeat: 5, targetSeat: 1 },
    { type: "TRAO_BAO_RESOLVED", casterSeat: 5, targetSeat: 1 }]);
  assert.equal(legacyScore(s, P(s, 2), P(s, 5)), -420); // cũ: -440 kẹp -420
  near(aiSuspicionScore(s, P(s, 2), P(s, 5)), -220);
  assert.equal(skillKnownAlly(s, P(s, 2), P(s, 5)), false);
});

check("AI là Vua không đếm đôi thang Vua+chính AI (cũ +410, mới +260)", () => {
  const s = mkState(VT5);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  assert.equal(legacyScore(s, P(s, 1), P(s, 3)), 410);
  near(aiSuspicionScore(s, P(s, 1), P(s, 3)), 260);
});

check("Phai theo vòng x0,8: +260 vòng1 -> vòng4 còn 133,12; 2 lần giúp hết đồng minh sau phai", () => {
  const s = mkState(VT8);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  s.roundNumber = 4;
  near(aiSuspicionScore(s, P(s, 2), P(s, 3)), 260 * 0.8 ** 3, 1e-9);
  const s2 = mkState(VT8);
  feed(s2, [
    { type: "NHIEP_CHINH_GIFT", casterSeat: 5, targetSeat: 1 },
    { type: "BON_PHAN_GIFT", casterSeat: 5, targetSeat: 1 }]);
  assert.equal(skillKnownAlly(s2, P(s2, 2), P(s2, 5)), true);
  s2.roundNumber = 9; // -440*0,8^8 = -73,8 > -100
  assert.equal(skillKnownAlly(s2, P(s2, 2), P(s2, 5)), false);
});

check("Sổ bền qua trần history 50: 80 hành động đệm không xóa dấu hiệu đầu trận", () => {
  const s = mkState(VT8);
  feed(s, [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }]);
  for (let i = 0; i < 80; i++) {
    const a = { type: "DRAW_CARDS", casterSeat: 2, targetSeat: 2 };
    s.actionHistory.push(a); noteAiSuspicionAction(s, a);
    if (s.actionHistory.length > 50) s.actionHistory.shift();
  }
  assert.equal(legacyScore(s, P(s, 2), P(s, 3)), 0); // cũ quên sạch
  near(aiSuspicionScore(s, P(s, 2), P(s, 3)), 260);
});

check("Sát thương không ý đồ trước (skill) vẫn đếm; ý đồ vòng trước không nuốt sát thương vòng sau", () => {
  const s = mkState(VT8);
  feed(s, [{ type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }]);
  near(aiSuspicionScore(s, P(s, 2), P(s, 3)), 260);
  const s2 = mkState(VT8);
  feed(s2, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]); // bị Đỡ vòng1
  s2.roundNumber = 2;
  feed(s2, [{ type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }]); // skill vòng2
  near(aiSuspicionScore(s2, P(s2, 2), P(s2, 3)), 260 * 0.8 + 260);
  assert.equal(aiSuspicionEvidence(s2, P(s2, 2), P(s2, 3)).hostileEvents, 2);
});

check("State cũ chưa có sổ: dựng từ actionHistory, vẫn gộp đếm đôi", () => {
  const s = mkState(VT8);
  delete s.aiSuspicionLedger;
  s.actionHistory = [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 },
    { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 }];
  near(aiSuspicionScore(s, P(s, 2), P(s, 3)), 260);
});

check("Ngoài Vương Triều sổ không ghi, điểm 0", () => {
  const s = mkState(VT5); s.modeId = "2v2";
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  assert.deepEqual(s.aiSuspicionLedger, {});
  assert.equal(aiSuspicionScore(s, P(s, 2), P(s, 3)), 0);
});

check("recordAction thật ghi sổ + cắt history 50 vẫn giữ sổ", () => {
  const s = mkState(VT8);
  s.version = 1; s.actionSeq = 1; s.phase = "PLAY"; s.turnSeat = 3;
  recordAction(s, { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1, description: "x" });
  recordAction(s, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1, description: "y" });
  for (let i = 0; i < 60; i++) recordAction(s, { type: "DRAW_CARDS", casterSeat: 2, targetSeat: 2, description: "z" });
  assert.equal(s.actionHistory.length, 50);
  near(aiSuspicionScore(s, P(s, 2), P(s, 3)), 260);
  // Sổ serialize được (plain JSON) và khôi phục nguyên điểm.
  const restored = JSON.parse(JSON.stringify(s));
  near(aiSuspicionScore(restored, P(restored, 2), P(restored, 3)), 260);
});

console.log(`\nALL ${passed} CHECKS PASS`);
