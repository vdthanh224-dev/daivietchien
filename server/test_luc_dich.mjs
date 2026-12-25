import assert from "node:assert/strict";
import {
  continueTurnStart,
  initGame
} from "./functions/game-engine/src/gameEngine.js";
import { CARD_CATEGORIES, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";

function createTestState(casterHeroId = "HERO_16") {
  const state = initGame("test-luc-dich", [
    { seat: 1, heroId: casterHeroId, generalName: "P1" },
    { seat: 2, heroId: "HERO_1", generalName: "P2" },
    { seat: 3, heroId: "HERO_2", generalName: "P3" },
    { seat: 4, heroId: "HERO_3", generalName: "P4" }
  ]);
  state.phase = "START_TURN";
  state.turnSeat = 1;
  state.turnStart = { seat: 1, drawCount: 2 };
  for (const p of state.players) {
    p.hand = [];
    p.equipments = [];
    p.judgements = [];
    p.hp = p.maxHp - 1; // đã mất máu: điều kiện kích phần rút thêm của Lực Địch
    p.usedSkills = {};
  }
  // Fill deck with generic cards
  state._deck = Array.from({ length: 50 }, (_, i) => ({
    id: `card_${i}`,
    name: "Trảm",
    suit: "Spade",
    rank: 7,
    category: CARD_CATEGORIES.BASIC,
    subType: CARD_SUBTYPES.ATTACK_NORMAL
  }));
  state._discard = [];
  state.actionHistory = [];
  return state;
}

// 1. Phùng Hải with 0 equipments -> draws 2 base + 2 extra (cap 2) = 4 cards
{
  const state = createTestState("HERO_16");
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 4, "Phùng Hải 0 trang bị phải rút 4 lá (2 cơ bản + 2 Lực Địch tối đa)");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.ok(lucDichAction, "Phải ghi nhận action LUC_DICH_DRAW");
  assert.equal(lucDichAction.skillActivations[0].name, "Lực Địch");
  assert.ok(lucDichAction.description.includes("2 lá bài"));
  console.log("✅ Case 1: 0 equipments -> +2 extra cards capped (total 4)");
}

// 2. Phùng Hải with 1 equipment -> draws 2 base + 2 extra (cap 2) = 4 cards
{
  const state = createTestState("HERO_16");
  state.players[0].equipments.push({
    id: "WEAPON_1",
    name: "Kiếm Thuận Thiên",
    subType: CARD_SUBTYPES.WEAPON,
    category: CARD_CATEGORIES.EQUIPMENT
  });
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 4, "Phùng Hải 1 trang bị phải rút 4 lá (2 cơ bản + 2 Lực Địch tối đa)");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.ok(lucDichAction && lucDichAction.description.includes("2 lá bài"));
  console.log("✅ Case 2: 1 equipment -> +2 extra cards capped (total 4)");
}

// 3. Phùng Hải with 2 equipments -> draws 2 base + 2 extra = 4 cards
{
  const state = createTestState("HERO_16");
  state.players[0].equipments.push(
    { id: "WEAPON_1", name: "Vũ khí 1", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "WEAPON_2", name: "Vũ khí 2", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT }
  );
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 4, "Phùng Hải 2 trang bị phải rút 4 lá (2 cơ bản + 2 Lực Địch)");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.ok(lucDichAction && lucDichAction.description.includes("2 lá bài"));
  console.log("✅ Case 3: 2 equipments -> +2 extra cards (total 4)");
}

// 4. Phùng Hải with 3 equipments -> draws 2 base + 1 extra = 3 cards
{
  const state = createTestState("HERO_16");
  state.players[0].equipments.push(
    { id: "WEAPON_1", name: "Vũ khí 1", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "ARMOR_1", name: "Giáp", subType: CARD_SUBTYPES.ARMOR, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "HORSE_1", name: "Ngựa +", subType: CARD_SUBTYPES.DEFENSIVE_HORSE, category: CARD_CATEGORIES.EQUIPMENT }
  );
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 3, "Phùng Hải 3 trang bị phải rút 3 lá (2 cơ bản + 1 Lực Địch)");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.ok(lucDichAction && lucDichAction.description.includes("1 lá bài"));
  console.log("✅ Case 4: 3 equipments -> +1 extra card (total 3)");
}

// 5. Phùng Hải with 4 equipments -> draws 2 base + 0 extra = 2 cards (no action)
{
  const state = createTestState("HERO_16");
  state.players[0].equipments.push(
    { id: "WEAPON_1", name: "Vũ khí 1", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "WEAPON_2", name: "Vũ khí 2", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "ARMOR_1", name: "Giáp", subType: CARD_SUBTYPES.ARMOR, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "HORSE_1", name: "Ngựa +", subType: CARD_SUBTYPES.DEFENSIVE_HORSE, category: CARD_CATEGORIES.EQUIPMENT }
  );
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 2, "Phùng Hải 4 trang bị chỉ rút 2 lá cơ bản");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.equal(lucDichAction, undefined, "Không kích hoạt action khi không rút thêm");
  console.log("✅ Case 5: 4 equipments -> +0 extra cards (total 2)");
}

// 6. Phùng Hải with 5 equipments -> draws 2 base + 0 extra = 2 cards
{
  const state = createTestState("HERO_16");
  state.players[0].equipments.push(
    { id: "WEAPON_1", name: "Vũ khí 1", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "WEAPON_2", name: "Vũ khí 2", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "ARMOR_1", name: "Giáp", subType: CARD_SUBTYPES.ARMOR, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "HORSE_1", name: "Ngựa +", subType: CARD_SUBTYPES.DEFENSIVE_HORSE, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "HORSE_2", name: "Ngựa -", subType: CARD_SUBTYPES.OFFENSIVE_HORSE, category: CARD_CATEGORIES.EQUIPMENT }
  );
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 2, "Phùng Hải 5 trang bị chỉ rút 2 lá cơ bản");
  console.log("✅ Case 6: 5 equipments -> +0 extra cards (total 2)");
}

// 7. Non-Phùng-Hải hero with 0 equipments -> draws 2 base cards only
{
  const state = createTestState("HERO_1"); // Cao Lỗ
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 2, "Tướng khác không có Lực Địch chỉ rút 2 lá");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.equal(lucDichAction, undefined);
  console.log("✅ Case 7: Non-Phùng-Hải hero draws standard 2 cards");
}

// 8. 2v2 Turn 1: Phùng Hải đầy máu KHÔNG kích Lực Địch (rút 1 -> 5 lá), ghế 4 khởi đầu 5 lá
{
  const state = initGame("test-luc-dich-turn1-2v2", [
    { seat: 1, heroId: "HERO_16", generalName: "Phùng Hải" },
    { seat: 2, heroId: "HERO_1", generalName: "P2" },
    { seat: 3, heroId: "HERO_2", generalName: "P3" },
    { seat: 4, heroId: "HERO_3", generalName: "P4" }
  ], "2v2");
  assert.equal(state.players[0].hand.length, 5, "Phùng Hải đầy máu đi đầu trong 2v2 chỉ rút 1 lá (4 khởi đầu + 1 = 5)");
  assert.equal(state.players[0].turnsTaken, 1);
  assert.equal(state.players[3].hand.length, 5, "Người đi cuối trong 2v2 có 5 lá khởi đầu");
  const lucDichAction = state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW");
  assert.equal(lucDichAction, undefined, "Đầy máu không ghi nhận LUC_DICH_DRAW ở lượt 1");
  console.log("✅ Case 8: 2v2 Turn 1 full-HP Phùng Hải draws 1 card (5 total) & seat 4 starts with 5");
}

// 9. Đầy máu, 0 trang bị -> chỉ rút 2 cơ bản, không action
{
  const state = createTestState("HERO_16");
  state.players[0].hp = state.players[0].maxHp;
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 2, "Đầy máu chỉ rút 2 lá cơ bản");
  assert.equal(state.actionHistory.find((a) => a.type === "LUC_DICH_DRAW"), undefined);
  console.log("✅ Case 9: full HP -> no Lực Địch draw");
}
// 10. Mất đúng 1 máu, 3 trang bị -> +1 (cap theo ô trống vẫn đúng)
{
  const state = createTestState("HERO_16");
  state.players[0].hp = state.players[0].maxHp - 1;
  state.players[0].equipments.push(
    { id: "W1", name: "Vũ khí", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "A1", name: "Giáp", subType: CARD_SUBTYPES.ARMOR, category: CARD_CATEGORIES.EQUIPMENT },
    { id: "H1", name: "Ngựa", subType: CARD_SUBTYPES.DEFENSIVE_HORSE, category: CARD_CATEGORIES.EQUIPMENT }
  );
  continueTurnStart(state);
  assert.equal(state.players[0].hand.length, 3, "Mất 1 máu + 3 trang bị -> rút 3 lá");
  console.log("✅ Case 10: wounded by 1, 3 equipments -> +1 extra card");
}
console.log("🎉 All Lực Địch (Phùng Hải) unit tests passed!");
