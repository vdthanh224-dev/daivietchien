// Skill đợt2 Leo Thành/Bán Than/Khai Triều/Oán Hận (2026-12-28).
// Chạy: node server/test_skill_dot2_leo.mjs
import assert from "node:assert/strict";
import { initGame, handleUseSkill, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";

const card = (id, name, subType, suit = "Đen", rank = 7, category = 0, extra = {}) =>
  ({ id, name, subType, suit, rank, category, ...extra });
const slash = (id) => card(id, "Trảm", 0);
const dodge = (id) => card(id, "Đỡ", 3, "Đỏ");
const weapon = (id) => card(id, "Trường Đao", 6, "Đen", 7, 1, { range: 3 });
function game(heroes) {
  const s = initGame("leo-" + Math.random(), heroes.map((h, i) => ({ seat: i + 1, heroId: h, isAI: false })));
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 0;
  for (const p of s.players) {
    p.hand = []; p.equipments = []; p.judgements = []; p.chua1 = {}; p.chua2 = {};
    p.hp = p.maxHp; p.dead = false; p.isAlive = true;
  }
  return s;
}
const P = (s, seat) => s.players.find((p) => p.seat === seat);

// Leo Thành 3 Trảm: Thành cầm 3 Đỡ thì Đỡ từng lá, không mất máu.
{
  const s = game(["HERO_44", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { bao: [1, 2, 3].map((i) => ({ card: slash("b" + i), targetSeat: 2 })) };
  P(s, 2).hand = [dodge("e1"), dodge("e2"), dodge("e3")];
  const hp = P(s, 2).hp;
  assert.equal(handleUseSkill(s, 1, "Leo Thành", 0).success, true);
  for (const id of ["e1", "e2", "e3"]) {
    assert.equal(s.waitingTargetSeat, 2, "chờ Thành Đỡ từng Trảm");
    assert.equal(handleRespondAction(s, 2, true, id).success, true);
  }
  assert.equal(P(s, 2).hp, hp, "3 Đỡ chặn 3 Trảm Leo Thành");
  assert.equal(P(s, 2).hand.length, 0);
}
// Leo Thành lá khác: mặc định bỏ lá tay trước trang bị, choice EQUIP bỏ trang bị.
{
  const s = game(["HERO_44", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { bao: [1, 2, 3].map((i) => ({ card: dodge("x" + i), targetSeat: 2 })) };
  P(s, 2).hand = [slash("h1"), slash("h2"), slash("h3")];
  P(s, 2).equipments = [weapon("w1")];
  assert.equal(handleUseSkill(s, 1, "Leo Thành", 0).success, true);
  assert.equal(s.phase, "AWAIT_LEO_THANH_CHOICE", "Thành tự chọn, người Leo không chọn thay");
  assert.equal(handleRespondAction(s, 2, false, null, null, null, null, { choice: "HAND" }).success, true);
  assert.equal(P(s, 2).hand.length, 0);
  assert.equal(P(s, 2).equipments.length, 1, "không tự ép bỏ trang bị đầu tiên");
}
// Bán Than chủ không bấm tay đặt thêm; người khác mua vẫn được.
{
  const s = game(["HERO_58", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { than: [slash("t1")] };
  P(s, 1).hand = [slash("x1"), slash("x2")];
  assert.ok(handleUseSkill(s, 1, "Bán Than", 0).error);
  assert.equal(P(s, 1).chua2.than.length, 1);
  s.turnSeat = 4;
  P(s, 4).hand = [slash("m1"), slash("m2")];
  assert.equal(handleUseSkill(s, 4, "Bán Than", 0).success, true);
}
// Khai Triều 1 lần/lượt, sau Nhường Ngôi không chuyển.
{
  const s = game(["HERO_48", "HERO_11", "HERO_12", "HERO_15"]);
  assert.equal(handleUseSkill(s, 1, "Khai Triều", 4, null, { seal: "VAN" }).success, true);
  assert.ok(handleUseSkill(s, 1, "Khai Triều", 4, null, { seal: "VO" }).error, "chuyển Quan lặp trong lượt");
  P(s, 1).chua2.nhuong = true;
  P(s, 1).chua2.khaiTrieuSeq = -1;
  assert.ok(handleUseSkill(s, 1, "Khai Triều", 4, null, { seal: "VO" }).error, "sau Nhường Ngôi");
}
// Oán Hận cardId rác không tiêu Oán.
{
  const s = game(["HERO_11", "HERO_50", "HERO_12", "HERO_15"]);
  s.turnSeat = 2;
  P(s, 2).chua2 = { oan: 2, oanFrom: 1 };
  P(s, 2).hand = [slash("o1")];
  assert.ok(handleUseSkill(s, 2, "Oán Hận", 0, "khong_co").error);
  assert.equal(P(s, 2).chua2.oan, 2);
  assert.equal(P(s, 2).hand.length, 1);
}
console.log("PASS skill dot2: Leo tung Tram Do duoc, Ban Than khong bam tay, Khai Trieu/Oan Han dung luat");
