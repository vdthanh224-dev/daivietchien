import assert from "node:assert/strict";
import { CARD_CATEGORIES, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";
import { handlePlayCard, handleRespondAction, handleEndTurn, handleUseSkill, initGame } from "./functions/game-engine/src/gameEngine.js";
import { SKILLS } from "./functions/game-engine/src/heroes.js";

console.log("=== Cân bằng Thánh Thiên (Dũng Nữ) + Bà Triệu (Oai Nhược) ===");
assert.match(SKILLS.DUNG_NU.description, /luôn khiến mục tiêu phải đánh ra 2 lá Đỡ/);
assert.match(SKILLS.OAI_NHUOC.description, /Trảm đầu tiên bạn đánh ra trong mỗi lượt/);
assert.match(SKILLS.THU_MUC.description, /bỏ 1 lá bài Đỏ hoặc bài Trắng/, "Thủ Mục giữ nguyên");

const card = (id, subType, suit = "Spade") => ({ id, name: "Trảm", suit, rank: 7, category: CARD_CATEGORIES.BASIC, subType });
function stateWith(hero1) {
  const st = initGame("can-bang-test", [
    { seat: 1, heroId: hero1, isAI: false },
    { seat: 2, heroId: "HERO_2", isAI: true },
    { seat: 3, heroId: "HERO_1", isAI: true },
    { seat: 4, heroId: "HERO_4", isAI: true },
  ]);
  st.phase = "PLAY"; st.turnSeat = 1; st.slashesUsedThisTurn = 0;
  for (const p of st.players) { p.equipments = []; p.judgements = []; }
  return st;
}

// Dũng Nữ: LUÔN 2 Đỡ bất kể máu mục tiêu kém/bằng/nhiều hơn
for (const [casterHp, targetHp, want] of [[4, 4, 2], [4, 3, 2], [3, 4, 2], [2, 2, 2], [3, 2, 2], [4, 1, 2]]) {
  const st = stateWith("HERO_5");
  st.players[0].hp = casterHp; st.players[1].hp = targetHp;
  st.players[0].hand = [card("s1", CARD_SUBTYPES.ATTACK_NORMAL)];
  st.players[1].hand = [];
  assert.equal(handlePlayCard(st, 1, "s1", 2).success, true);
  assert.equal(st.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(st.activeCard.requiredDodgeCount, want, `Dũng Nữ caster=${casterHp} target=${targetHp}`);
}
console.log("✅ Dũng Nữ: luôn cần 2 Đỡ bất kể máu");

// Oai Nhược: Trảm THƯỜNG đầu tiên kích; đối phương hết bài chọn chịu sát thương không treo
{
  const st = stateWith("HERO_9");
  st.players[0].hand = [card("s1", CARD_SUBTYPES.ATTACK_NORMAL), card("s2", CARD_SUBTYPES.ATTACK_FIRE, "Heart")];
  st.players[1].hand = []; st.players[1].hp = 4;
  assert.equal(handlePlayCard(st, 1, "s1", 2).success, true);
  assert.equal(st.phase, "AWAIT_OAI_NHUOC", "Trảm thường đầu tiên phải kích Oai Nhược");
  assert.equal(handleRespondAction(st, 2, false, null).success, true);
  assert.equal(st.players[1].hp, 2, "Hết bài: chịu 2 sát thương (Chiến Tượng luôn +1), không treo");
  // Trảm thứ hai trong lượt (dù Hỏa) không kích nữa
  st.phase = "PLAY"; st.turnSeat = 1; st.slashesUsedThisTurn = 0;
  assert.equal(handlePlayCard(st, 1, "s2", 2).success, true);
  assert.equal(st.phase, "AWAIT_SLASH_DEFENSE", "Trảm thứ hai trong lượt không kích Oai Nhược");
  assert.equal(handleRespondAction(st, 2, false, null).success, true);
  console.log("✅ Oai Nhược: Trảm đầu tiên mọi loại kích, Trảm thứ hai không, hết bài không treo");
}

// Oai Nhược: bỏ 1 lá + 1 Đỡ hóa giải; qua vòng lượt kích lại
{
  const st = stateWith("HERO_9");
  for (const p of st.players) p.isAI = true;
  st.players[0].hand = [card("s1", CARD_SUBTYPES.ATTACK_NORMAL)];
  st.players[1].hand = [
    { id: "cost", name: "Trảm", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "dodge", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
  ];
  st.players[1].hp = 4;
  assert.equal(handlePlayCard(st, 1, "s1", 2).success, true);
  assert.equal(st.phase, "AWAIT_OAI_NHUOC");
  assert.equal(handleRespondAction(st, 2, true, null, null, ["cost", "dodge"]).success, true);
  assert.equal(st.players[1].hp, 4, "Bỏ 1 lá + Đỡ thì không mất máu");
  assert.equal(st.players[1].hand.length, 0);
  // Kết thúc lượt vòng quanh 4 ghế tới khi quay lại lượt ghế 1
  for (const p of st.players) { p.hand = []; p.hp = p.maxHp; }
  st.players[1].hp = 4;
  for (const seat of [1, 2, 3, 4]) {
    st.phase = "PLAY"; st.turnSeat = seat;
    assert.equal(handleEndTurn(st, seat).success, true);
  }
  assert.equal(st.turnSeat, 1, "Phải quay lại lượt Bà Triệu");
  st.phase = "PLAY";
  assert.equal(st.players[0].oaiNhuocUsedThisTurn, false, "Cờ Oai Nhược reset đầu lượt mới");
  st.players[0].hand = [card("s3", CARD_SUBTYPES.ATTACK_NORMAL)];
  st.players[1].hand = []; const hpBefore = st.players[1].hp;
  assert.equal(handlePlayCard(st, 1, "s3", 2).success, true);
  assert.equal(st.phase, "AWAIT_OAI_NHUOC", "Lượt mới Trảm đầu tiên kích lại");
  assert.equal(handleRespondAction(st, 2, false, null).success, true);
  assert.equal(st.players[1].hp, hpBefore - 2); // Chiến Tượng luôn +1
  console.log("✅ Oai Nhược: bỏ 1 + Đỡ hóa giải; qua lượt mới kích lại");
}
console.log("Thánh Thiên + Bà Triệu cân bằng OK");

// Khởi Binh: tối đa 1 lần trong lượt của mỗi người chơi
{
  const st = initGame("khoi-binh-limit", [
    { seat: 1, heroId: "HERO_1", isAI: false },
    { seat: 2, heroId: "HERO_2", isAI: true },
    { seat: 3, heroId: "HERO_8", isAI: false },
    { seat: 4, heroId: "HERO_4", isAI: true },
  ]);
  st.phase = "PLAY"; st.turnSeat = 1; st.slashesUsedThisTurn = 0;
  for (const p of st.players) { p.equipments = []; p.judgements = []; p.hp = 4; }
  st.players[0].hand = [card("kb1", CARD_SUBTYPES.ATTACK_NORMAL), card("kb2", CARD_SUBTYPES.ATTACK_NORMAL)];
  st.players[1].hand = [];
  assert.equal(handlePlayCard(st, 1, "kb1", 2).success, true);
  assert.equal(handleRespondAction(st, 2, false, null).success, true); // chịu sát thương
  assert.equal(st.phase, "AWAIT_KHOI_BINH", "Khởi Binh prompt lần 1");
  assert.equal(handleRespondAction(st, 3, true, null).success, true);
  assert.equal(st.players[2].khoiBinhUsedThisTurn, true);
  // Sát thương Trảm lần 2 trong CÙNG lượt ghế 1: không prompt nữa
  st.phase = "PLAY"; st.turnSeat = 1; st.slashesUsedThisTurn = 0;
  st.players[1].hand = [];
  assert.equal(handlePlayCard(st, 1, "kb2", 2).success, true);
  assert.equal(handleRespondAction(st, 2, false, null).success, true);
  assert.notEqual(st.phase, "AWAIT_KHOI_BINH", "Cùng lượt không kích Khởi Binh lần 2");
  // Sang lượt người chơi khác: kích lại được
  st.phase = "PLAY"; st.turnSeat = 1;
  assert.equal(handleEndTurn(st, 1).success, true);
  assert.equal(st.players[2].khoiBinhUsedThisTurn, false, "Sang lượt mới cờ reset");
  console.log("✅ Khởi Binh: tối đa 1 lần/lượt mỗi người chơi, lượt sau kích lại");
}

// Tiên Phong Hạn Định Kỹ: rút 4, Trảm không giới hạn, 1 lần/trận
{
  const st = stateWith("HERO_7");
  st.players[0].hand = [card("tp1", CARD_SUBTYPES.ATTACK_NORMAL), card("tp2", CARD_SUBTYPES.ATTACK_NORMAL)];
  st.players[1].hand = []; st.players[1].hp = 10;
  const before = st.players[0].hand.length;
  assert.equal(handleUseSkill(st, 1, "Tiên Phong", 0).success, true);
  assert.equal(st.players[0].hand.length, before + 4, "Tiên Phong rút thêm 4");
  assert.equal(handleUseSkill(st, 1, "Tiên Phong", 0).error !== undefined, true, "Kích lần 2 bị từ chối");
  assert.equal(handlePlayCard(st, 1, "tp1", 2).success, true);
  assert.equal(handleRespondAction(st, 2, false, null).success, true);
  st.phase = "PLAY"; st.turnSeat = 1;
  assert.equal(handlePlayCard(st, 1, "tp2", 2).success, true, "Trảm thứ hai cùng lượt không bị giới hạn");
  console.log("✅ Tiên Phong Hạn Định: rút 4, Trảm không giới hạn, 1 lần/trận");
}
