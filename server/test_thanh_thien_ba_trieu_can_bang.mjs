import assert from "node:assert/strict";
import { CARD_CATEGORIES, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";
import { handlePlayCard, handleRespondAction, handleEndTurn, initGame } from "./functions/game-engine/src/gameEngine.js";
import { SKILLS } from "./functions/game-engine/src/heroes.js";

console.log("=== Cân bằng Thánh Thiên (Dũng Nữ) + Bà Triệu (Oai Nhược) ===");
assert.match(SKILLS.DUNG_NU.description, /bằng hoặc nhiều hơn bạn/);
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

// Dũng Nữ: máu bằng -> 2 Đỡ; mục tiêu kém máu hơn -> 1; nhiều hơn -> 2
for (const [casterHp, targetHp, want] of [[4, 4, 2], [4, 3, 1], [3, 4, 2], [2, 2, 2], [3, 2, 1]]) {
  const st = stateWith("HERO_5");
  st.players[0].hp = casterHp; st.players[1].hp = targetHp;
  st.players[0].hand = [card("s1", CARD_SUBTYPES.ATTACK_NORMAL)];
  st.players[1].hand = [];
  assert.equal(handlePlayCard(st, 1, "s1", 2).success, true);
  assert.equal(st.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(st.activeCard.requiredDodgeCount, want, `Dũng Nữ caster=${casterHp} target=${targetHp}`);
}
console.log("✅ Dũng Nữ: máu bằng/nhiều hơn cần 2 Đỡ, kém hơn cần 1");

// Oai Nhược: Trảm THƯỜNG đầu tiên kích; đối phương hết bài chọn chịu sát thương không treo
{
  const st = stateWith("HERO_9");
  st.players[0].hand = [card("s1", CARD_SUBTYPES.ATTACK_NORMAL), card("s2", CARD_SUBTYPES.ATTACK_FIRE, "Heart")];
  st.players[1].hand = []; st.players[1].hp = 4;
  assert.equal(handlePlayCard(st, 1, "s1", 2).success, true);
  assert.equal(st.phase, "AWAIT_OAI_NHUOC", "Trảm thường đầu tiên phải kích Oai Nhược");
  assert.equal(handleRespondAction(st, 2, false, null).success, true);
  assert.equal(st.players[1].hp, 3, "Hết bài: chịu 1 sát thương, không treo");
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
  assert.equal(st.players[1].hp, hpBefore - 1);
  console.log("✅ Oai Nhược: bỏ 1 + Đỡ hóa giải; qua lượt mới kích lại");
}
console.log("Thánh Thiên + Bà Triệu cân bằng OK");
