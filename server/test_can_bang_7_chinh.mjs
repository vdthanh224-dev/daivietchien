import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";
import { SKILLS } from "./functions/game-engine/src/heroes.js";
import { CARD_CATEGORIES, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";

// Descriptions carry the 7 approved numbers.
assert.match(SKILLS.CHE_NO.description, /tối đa rút thêm 2 lá/);
assert.match(SKILLS.THU_MUC.description, /sau đó bạn rút 1 lá bài/);
assert.match(SKILLS.LUC_DICH.description, /tối đa 2\)/);
assert.match(SKILLS.VAN_AN.description, /Mỗi lần sử dụng, rút 1 lá bài/);
assert.match(SKILLS.VAN_SACH.description, /bỏ 1 lá bài trên tay để rút 3 lá và giữ lại 2 lá tốt nhất/);
assert.match(SKILLS.NO_DINH.description, /bé hơn hoặc bằng 3/);
assert.doesNotMatch(SKILLS.HOA_DAN.description, /Áo Giáp/);

const card = (id, name, subType, suit = "Spade") => ({
  id, name, suit, rank: 7, category: CARD_CATEGORIES.BASIC, subType,
});
function fresh(heroIds) {
  const s = initGame("test-7-chinh", heroIds.map((heroId, i) => ({
    seat: i + 1, heroId, generalName: `P${i + 1}`, isAI: false,
  })), "2v2");
  for (const p of s.players) { p.hand = []; p.equipments = []; p.judgements = []; p.usedSkills = {}; p.hp = p.maxHp; }
  s.phase = "PLAY"; s.turnSeat = 1;
  return s;
}

// Thủ Mục: discard Red, damage -1, then draw 1 back.
{
  const s = fresh(["HERO_6", "HERO_5", "HERO_3", "HERO_4"]);
  s.players[0].hand = [card("SLASH1", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL)];
  s.players[1].hand = [card("RED1", "Bài Đỏ", CARD_SUBTYPES.PEACH, "Heart")];
  assert.equal(handlePlayCard(s, 1, "SLASH1", 2).success, true);
  if (s.phase === "AWAIT_SLASH_DEFENSE") assert.equal(handleRespondAction(s, 2, false, null).success, true);
  assert.equal(s.phase, "AWAIT_THU_MUC");
  const handBefore = s.players[1].hand.length;
  assert.equal(handleRespondAction(s, 2, true, "RED1").success, true);
  assert.equal(s.players[1].hp, s.players[1].maxHp, "Thủ Mục giảm 1 sát thương");
  assert.equal(s.players[1].hand.length, handBefore, "bỏ 1 rồi rút lại 1: tay không đổi");
  console.log("✅ Thủ Mục: giảm sát thương + rút lại 1");
}

// Nỏ Đỉnh: hp=3 unlimited range (seat1 -> seat3 distance 2, no weapon); hp=4 not.
{
  const s = fresh(["HERO_14", "HERO_6", "HERO_3", "HERO_4"]);
  s.players[0].hp = 3;
  s.players[0].hand = [card("SLASH_FAR", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL)];
  const r = handlePlayCard(s, 1, "SLASH_FAR", 3);
  assert.equal(r.success, true, `Nỏ Đỉnh hp=3 phải Trảm được ghế xa: ${r.error || ""}`);
  console.log("✅ Nỏ Đỉnh: hp=3 tầm không giới hạn");
}
{
  const s = fresh(["HERO_14", "HERO_6", "HERO_3", "HERO_4"]);
  s.players[0].hp = 4;
  s.players[0].hand = [card("SLASH_FAR2", "Trảm Thường", CARD_SUBTYPES.ATTACK_NORMAL)];
  const r = handlePlayCard(s, 1, "SLASH_FAR2", 3);
  assert.ok(r.error, "Nỏ Đỉnh hp=4 không được tầm không giới hạn");
  console.log("✅ Nỏ Đỉnh: hp=4 không kích hoạt");
}
console.log("test_can_bang_7_chinh PASS");
