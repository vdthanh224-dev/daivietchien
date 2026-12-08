import assert from 'node:assert/strict';
import { CARD_CATEGORIES, CARD_SUBTYPES, createDeck80, createDeck150 } from './functions/game-engine/src/deck.js';
import {
  initGame,
  handlePlayCard,
  handleUseSkill,
  handleRespondAction,
  handleEndTurn,
  handleDiscardCards,
  sanitizeGameStateForClient,
  applyDamageToPlayer
} from './functions/game-engine/src/gameEngine.js';
import {
  getHeroById,
  normalizeHeroId,
  heroHasSkill
} from './functions/game-engine/src/heroes.js';

console.log("=== Testing Heroes 51-60 Skills ===");

function createTestState(heroIds = ["HERO_51", "HERO_52", "HERO_53", "HERO_54"]) {
  const state = initGame("TEST_ROOM_51_60", [
    { seat: 1, team: 1, heroId: heroIds[0] },
    { seat: 2, team: 2, heroId: heroIds[1] },
    { seat: 3, team: 1, heroId: heroIds[2] },
    { seat: 4, team: 2, heroId: heroIds[3] }
  ]);
  for (const p of state.players) p.hand = [];
  return state;
}

// -------------------------------------------------------------
// Test Hero 51: Trần Hoảng (Hội Nghị & Diên Hồng)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_51", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p1, "HOI_NGHI"), true);
  assert.equal(heroHasSkill(p1, "DIEN_HONG"), true);

  // Test Hội Nghị: Harvest played -> P1 and ally draw 1
  state._deck = [
    { id: "D1", name: "Lá 1", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D2", name: "Lá 2", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D3", name: "Lá 3", suit: "Heart", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D4", name: "Lá 4", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D5", name: "Lá 5", suit: "Heart", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D6", name: "Lá 6", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D7", name: "Lá 7", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D8", name: "Lá 8", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  p2.hand = [{ id: "HARVEST_1", name: "Mở Kho Cứu Tế", suit: "Heart", rank: 4, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.HARVEST }];
  state.phase = "PLAY";
  state.turnSeat = 2;
  const harvestRes = handlePlayCard(state, 2, "HARVEST_1");
  assert.equal(harvestRes.success, true);
  assert.equal(state.targetCardSelection?.effectType, "HOI_NGHI");
  assert.equal(handleRespondAction(state, 1, true, null, "GENERAL:2").success, true);
  assert.ok(handleRespondAction(state, 1, true, null, "GENERAL:2").error);
  assert.equal(handleRespondAction(state, 1, true, null, "DONE").success, true);
  assert.equal(p2.hand.length, 1);
  assert.equal(state.players[2].hand.length, 0);
  // Owner draws even when choosing someone on the opposite team.
  assert.equal(p1.hand.length >= 1, true);

  // Test Diên Hồng: P1 discards scroll, buffs P3's next Slash damage AND triggers virtual Mở Kho Cứu Tế (+ Hội Nghị)
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.usedSkills = {};
  p1.hand = [{ id: "SCROLL_1", name: "Vườn Không Nhà Trống", suit: "Spade", rank: 3, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.SNATCH }];
  state.players[2].hand = [];
  p2.hand = [];
  state.players[3].hand = [];
  state._deck = [
    { id: "DH_PICK4", name: "Đỡ", suit: "Diamond", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH_PICK3", name: "Bánh Chưng", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH },
    { id: "DH_PICK2", name: "Trảm", suit: "Spade", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "DH_PICK1", name: "Hủ Rượu", suit: "Club", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.WINE },
    { id: "DH_HN2", name: "Hội Nghị P3", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH_HN1", name: "Hội Nghị P1", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH_H4", name: "Kho 4", suit: "Club", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH_H3", name: "Kho 3", suit: "Club", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH_H2", name: "Kho 2", suit: "Club", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH_H1", name: "Kho 1", suit: "Club", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  const p1HandBeforeDh = p1.hand.length;
  const p3HandBeforeDh = state.players[2].hand.length;
  const useRes = handleUseSkill(state, 1, "Diên Hồng", 3, "SCROLL_1");
  assert.equal(useRes.success, true);
  assert.equal(handleRespondAction(state, 1, true, null, "GENERAL:3").success, true);
  assert.equal(handleRespondAction(state, 1, true, null, "DONE").success, true);
  assert.equal(state.players[2].dienHongBuff, 1);
  assert.equal(state.phase, "AWAIT_HARVEST");
  // Hội Nghị triggered from virtual Harvest: P1 (net -1 cost +1 HN = 1) and P3 (+1 HN = 1) already drew 1!
  assert.equal(p1.hand.length, p1HandBeforeDh - 1 + 1);
  assert.equal(state.players[2].hand.length, p3HandBeforeDh + 1);

  // All 4 living players pick from virtual Harvest pool
  while (state.phase === "AWAIT_HARVEST") {
    const pickerSeat = state.waitingTargetSeat;
    const pickCard = state.harvestPool[0];
    const hRes = handleRespondAction(state, pickerSeat, true, pickCard.id);
    assert.equal(hRes.success, true);
  }
  assert.equal(state.phase, "PLAY");
  assert.equal(state.turnSeat, 1);

  // Uncapped per turn: can activate Diên Hồng again in same PLAY phase if another Scroll is present
  p1.hand = [{ id: "SCROLL_2", name: "Mưa Tên", suit: "Heart", rank: 2, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.ARROW_RAIN }];
  state._deck = [
    { id: "DH2_HN2", name: "HN 2", suit: "Diamond", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH2_HN1", name: "HN 1", suit: "Diamond", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH2_H4", name: "K2 4", suit: "Spade", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH2_H3", name: "K2 3", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH2_H2", name: "K2 2", suit: "Spade", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DH2_H1", name: "K2 1", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  p2.hand = []; // ensure no Flawless interrupts
  const useRes2 = handleUseSkill(state, 1, "Diên Hồng", 3, "SCROLL_2");
  assert.equal(useRes2.success, true);
  assert.equal(handleRespondAction(state, 1, true, null, "DONE").success, true);
  assert.equal(state.players[2].dienHongBuff, 2);
  while (state.phase === "AWAIT_HARVEST") {
    const pickerSeat = state.waitingTargetSeat;
    handleRespondAction(state, pickerSeat, true, state.harvestPool[0].id);
  }
  assert.equal(state.phase, "PLAY");

  // P3 uses Slash on P2 -> deals 1 base + 2 Diên Hồng buff = 3 damage!
  assert.equal(state.players[2].dienHongBuff, 2);
  state.turnSeat = 3;
  state.players[2].hand = [{ id: "P3_SLASH", name: "Trảm", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  p2.hand = [];
  p2.hp = 4;
  const slashRes = handlePlayCard(state, 3, "P3_SLASH", 2);
  assert.equal(slashRes.success, true);
  // P2 declines to dodge
  const dodgeRes = handleRespondAction(state, 2, false, null);
  assert.equal(dodgeRes.success, true);
  assert.equal(p2.hp, 1); // Took 1 + 2 = 3 damage!
  assert.equal(state.players[2].dienHongBuff, 0); // Consumed
  console.log("✅ Hero 51: Trần Hoảng (Hội Nghị & Diên Hồng) OK");
}

// -------------------------------------------------------------
// Test Hero 52: Trần Khâm (Thiền Tâm & Trúc Lâm)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_52", "HERO_3", "HERO_4"]);
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p2, "THIEN_TAM"), true);
  assert.equal(heroHasSkill(p2, "TRUC_LAM"), true);

  // Test Thiền Tâm: Near death, P2 discards 2 cards to self-rescue
  p2.hp = 1;
  p2.hand = [
    { id: "CARD_A", name: "Đỡ", suit: "Diamond", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "CARD_B", name: "Chiến Mã", suit: "Heart", rank: 5, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.DEFENSIVE_HORSE }
  ];
  // Apply 1 lethal damage
  state.turnSeat = 2;
  applyDamageToPlayer(state, 2, 1, "Đòn đánh", "NORMAL");
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  assert.equal(state.waitingTargetSeat, 2);

  // P2 responds with Thiền Tâm
  for (const ids of [["CARD_A", "CARD_A"], ["CARD_A", "MISSING"], ["CARD_A"]]) {
    assert.ok(handleRespondAction(state, 2, true, "THIEN_TAM", null, ids).error);
    assert.deepEqual(p2.hand.map(card => card.id), ["CARD_A", "CARD_B"]);
    assert.equal(p2.hp, 0);
  }
  const respRes = handleRespondAction(state, 2, true, "THIEN_TAM", null, ["CARD_B", "CARD_A"]);
  assert.equal(respRes.success, true);
  assert.equal(p2.hp, 1); // Healed to 1 HP!
  assert.equal(p2.hand.length, 0); // Discarded 2 cards

  // Trúc Lâm Case 1: All 3 conditions met (least hand cards, no damage cards, no weapon/horse even with Armor) -> draw 3
  state.phase = "PLAY";
  state.turnSeat = 2;
  state.players[0].hand = [{ id: "P1_H1", name: "Đỡ", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state.players[2].hand = [{ id: "P3_H1", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state.players[3].hand = [{ id: "P4_H1", name: "Đỡ", suit: "Heart", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  p2.hp = 3;
  p2.usedSkills = {};
  p2.equipments = [{ id: "P2_ARMOR", name: "Bạch Ngân Sư Tử", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }];
  p2.hand = [{ id: "NON_DMG", name: "Đỡ", suit: "Diamond", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state._deck = [
    { id: "TL_1", name: "Đỡ 1", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "TL_2", name: "Đỡ 2", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "TL_3", name: "Bánh Chưng", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH }
  ];
  const endRes = handleEndTurn(state, 2);
  assert.equal(endRes.success, true);
  assert.equal(p2.hand.length, 4); // 1 initial + 3 from Trúc Lâm

  // Trúc Lâm Case 2: Only 2 conditions met (fewest hand + no weapon/horse, HAS a Slash damage card) -> draw 2
  state.phase = "PLAY";
  state.turnSeat = 2;
  p2.hp = 4;
  p2.usedSkills = {};
  p2.equipments = [];
  p2.hand = [{ id: "HAS_SLASH", name: "Trảm", suit: "Spade", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.players[0].hand = [{ id: "P1_A", name: "Đỡ", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }, { id: "P1_B", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state._deck = [
    { id: "TL2_A", name: "Lá A", suit: "Club", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "TL2_B", name: "Lá B", suit: "Club", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "TL2_C", name: "Lá C", suit: "Club", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  const endRes2 = handleEndTurn(state, 2);
  assert.equal(endRes2.success, true);
  assert.equal(p2.hand.length, 3); // 1 initial + 2 drawn

  // Trúc Lâm Case 3: Wearing weapon + has damage card + not fewest hand cards -> draw 0
  state.phase = "PLAY";
  state.turnSeat = 2;
  p2.usedSkills = {};
  p2.equipments = [{ id: "P2_WPN", name: "Thanh Long Đao", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON }];
  p2.hand = [
    { id: "HAS_DUEL", name: "Huyết Chiến", suit: "Spade", rank: 5, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE },
    { id: "EXTRA_SAFE", name: "Đỡ", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.players[0].hand = [];
  state.players[2].hand = [];
  state.players[3].hand = [];
  state._deck = [{ id: "NO_DRAW", name: "Không Rút", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  const endRes3 = handleEndTurn(state, 2);
  assert.equal(endRes3.success, true);
  assert.equal(p2.hand.length, 2);
  console.log("✅ Hero 52: Trần Khâm (Thiền Tâm & Trúc Lâm) OK");
}

// -------------------------------------------------------------
// Test Hero 53: Trần Quốc Tuấn (Hịch Tướng & Vạn Kiếp)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_53", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "HICH_TUONG"), true);
  assert.equal(heroHasSkill(p1, "VAN_KIEP"), true);

  // Test Hịch Tướng: P1 discards 2 Slashes, draws 2 cards
  p1.hand = [
    { id: "S1", name: "Trảm", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "S2", name: "Trảm", suit: "Club", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state._deck = [
    { id: "HD1", name: "Đỡ", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "HD2", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const useRes = handleUseSkill(state, 1, "Hịch Tướng", 0, "S1,S2");
  assert.equal(useRes.success, true);
  assert.equal(p1.hand.length, 2);
  assert.equal(p1.hand.some(c => c.id === "HD1"), true);

  // Test Hịch Tướng interactive prompt: other player draws 1 per elemental Slash discarded (not for normal Slash or caster's own elemental Slash)
  p1.usedSkills = {};
  p1.hand = [{ id: "CASTER_FIRE", name: "Trảm - Hỏa", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_FIRE }];
  state.players[1].hand = [];
  state.players[2].hand = [
    { id: "P3_WATER", name: "Trảm - Thủy", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_WATER },
    { id: "P3_NORM", name: "Trảm", suit: "Club", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.players[3].hand = [];
  state._deck = [
    { id: "HT_EXTRA_1", name: "Đỡ", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "HT_EXTRA_2", name: "Đỡ", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "HT_EXTRA_3", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "HT_EXTRA_4", name: "Đỡ", suit: "Heart", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const startHt = handleUseSkill(state, 1, "Hịch Tướng", 0, "CASTER_FIRE");
  assert.equal(startHt.success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.waitingTargetSeat, 3);
  assert.equal(handleRespondAction(state, 3, true, null, "HAND:0").success, true); // P3 discards ATTACK_WATER
  assert.equal(handleRespondAction(state, 3, true, null, "HAND:0").success, true); // P3 discards ATTACK_NORMAL
  assert.equal(state.phase, "PLAY");
  assert.equal(p1.hand.length, 3); // P1 only gets total discarded (CASTER_FIRE + P3_WATER + P3_NORM), no self elemental bonus
  assert.equal(state.players[2].hand.length, 1); // P3 gets 1 draw for P3_WATER only!

  // Test Vạn Kiếp: Equipped with Weapon -> Slash targets 2 players
  p1.equipments = [{ id: "WEAPON_1", name: "Trường Thương", subType: CARD_SUBTYPES.WEAPON, range: 3 }];
  p1.hand = [{ id: "SLASH_VK", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  for (const targetSeats of [[2, 2], [2, 1], [2, 4, 3], [4, 2]]) {
    assert.ok(handlePlayCard(state, 1, "SLASH_VK", 2, { targetSeats }).error);
    assert.deepEqual(p1.hand.map(card => card.id), ["SLASH_VK"]);
  }
  const playRes = handlePlayCard(state, 1, "SLASH_VK", 2, { vanKiepTargetSeat: 4 });
  assert.equal(playRes.success, true);
  assert.equal(playRes.state.activeCard?.lienChauTargets?.[0], 4);
  console.log("✅ Hero 53: Trần Quốc Tuấn (Hịch Tướng & Vạn Kiếp) OK");
}

// -------------------------------------------------------------
// Test Hero 54: Trần Quang Khải (Thái Bình & Thượng Tướng)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_54", "HERO_2", "HERO_1", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "THAI_BINH_TRAN_QUANG_KHAI"), true);
  assert.equal(heroHasSkill(p1, "THUONG_TUONG"), true);

  // Test Thái Bình: End of turn without using Slash -> equips Armor from discard
  state._discard = [
    { id: "DISCARD_ARMOR", name: "Bát Quái Trận", suit: "Club", rank: 2, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const endRes = handleEndTurn(state, 1);
  assert.equal(endRes.success, true);
  assert.equal(state.targetCardSelection?.effectType, "THAI_BINH_EQUIP");
  assert.equal(p1.equipments.length, 0);
  assert.equal(handleRespondAction(state, 1, true, null, "DISCARD:DISCARD_ARMOR").success, true);
  assert.equal((p1.equipments || []).some(e => e.id === "DISCARD_ARMOR"), true);

  // Test Thượng Tướng: Equipped with both Offensive & Defensive Horse -> infinite range
  p1.equipments = [
    { id: "H_OFF", name: "Ngựa Công", subType: CARD_SUBTYPES.OFFENSIVE_HORSE, distMod: -1 },
    { id: "H_DEF", name: "Ngựa Thủ", subType: CARD_SUBTYPES.DEFENSIVE_HORSE, distMod: 1 }
  ];
  p1.hand = [{ id: "SLASH_INF", name: "Trảm", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.players[2].hp = 4;
  state.players[2].hand = [{ id: "HOLD_DODGE", name: "Đỡ", subType: CARD_SUBTYPES.DODGE }];
  const slashRes = handlePlayCard(state, 1, "SLASH_INF", 3);
  assert.equal(slashRes.success, true);
  assert.equal(state.players[2].hp, 3);
  assert.notEqual(state.phase, "AWAIT_SLASH_DEFENSE");

  // Single horse only -> Slash is still dodgeable
  p1.equipments = [{ id: "H_OFF", name: "Ngựa Công", subType: CARD_SUBTYPES.OFFENSIVE_HORSE, distMod: -1 }];
  state.slashesUsedThisTurn = 0;
  p1.hand = [{ id: "SLASH_ONE_HORSE", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.players[1].hand = [{ id: "P2_DODGE", name: "Đỡ", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  const oneHorseRes = handlePlayCard(state, 1, "SLASH_ONE_HORSE", 2);
  assert.equal(oneHorseRes.success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  handleRespondAction(state, 2, false, null);
  console.log("✅ Hero 54: Trần Quang Khải (Thái Bình & Thượng Tướng) OK");
}

// -------------------------------------------------------------
// Test Hero 55: Trần Nhật Duật (Đồng Hóa & Bổn Tộc)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_55", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p2, "DONG_HOA"), true);
  assert.equal(heroHasSkill(p2, "BON_TOC"), true);

  // Test Đồng Hóa: Targeted by Duel -> swaps hand card with P1, draws 1
  p1.hand = [
    { id: "DUEL_CARD", name: "Huyết Chiến", suit: "Spade", rank: 1, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE },
    { id: "P1_EXTRA", name: "Trảm", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  p2.hand = [{ id: "P2_SECRET", name: "Lá Bí Mật", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state._deck = [{ id: "DH_DRAW", name: "Đỡ", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const playRes = handlePlayCard(state, 1, "DUEL_CARD", 2);
  assert.equal(playRes.success, true);
  assert.equal(state.targetCardSelection.effectType, "DONG_HOA");
  assert.equal(p2.hand[0].id, "P2_SECRET");
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.equal(p2.hand.some(c => c.id === "DH_DRAW"), true);
  assert.equal(p2.hand.some(c => c.id === "P1_EXTRA"), true);
  assert.equal(p1.hand.some(c => c.id === "P2_SECRET"), true);

  // Test Bổn Tộc: In Play phase, view target's hand within distance 1
  state.phase = "PLAY";
  state.turnSeat = 2;
  p1.hand = [{ id: "P1_CARD", name: "Trảm", suit: "Spade", rank: 10, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  const useRes = handleUseSkill(state, 2, "Bổn Tộc", 1);
  assert.equal(useRes.success, true);
  assert.equal(state.targetCardSelection.effectType, "BON_TOC");
  assert.equal(sanitizeGameStateForClient(state, 2).targetCardSelection.options[0].card.id, "P1_CARD");
  assert.equal(sanitizeGameStateForClient(state, 3).targetCardSelection, null);
  assert.ok(handleRespondAction(state, 2, true, null, "HAND:9").error);
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.equal(p2.hand.at(-1).id, "P1_CARD");
  p1.hand.push({ ...p2.hand.at(-1), id: "SECOND" });
  assert.ok(handleUseSkill(state, 2, "Bổn Tộc", 1).error);
  state.players[2].hand = [{ ...p2.hand[0], id: "PEACH", subType: CARD_SUBTYPES.PEACH, name: "Bánh Chưng" }];
  p2.hand = [{ ...p2.hand[0], id: "PAYMENT" }];
  assert.equal(handleUseSkill(state, 2, "Bổn Tộc", 3).success, true);
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.deepEqual(p2.hand, []);
  assert.deepEqual(state.players[2].hand.map(c => c.id), ["PAYMENT", "PEACH"]);

  // Bổn Tộc: stealing Bánh Chưng when caster has >= 4 hand cards afterward requires choosing 3 cards to return
  p2.usedSkills = {};
  state.phase = "PLAY";
  state.turnSeat = 2;
  p2.hand = [
    { id: "KEEP_A", name: "Đỡ", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "KEEP_B", name: "Trảm", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "KEEP_C", name: "Đỡ", suit: "Diamond", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.players[2].hand = [{ id: "P3_PEACH", name: "Bánh Chưng", suit: "Heart", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH }];
  assert.equal(handleUseSkill(state, 2, "Bổn Tộc", 3).success, true);
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.equal(state.phase, "AWAIT_TARGET_CARD");
  assert.equal(state.targetCardSelection?.effectType, "BON_TOC_RETURN");
  assert.equal(state.targetCardSelection?.remainingCount, 3);
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.equal(state.targetCardSelection?.remainingCount, 2);
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.equal(state.targetCardSelection?.remainingCount, 1);
  assert.equal(handleRespondAction(state, 2, true, null, "HAND:0").success, true);
  assert.equal(state.phase, "PLAY");
  assert.deepEqual(p2.hand.map(c => c.id), ["P3_PEACH"]);
  assert.equal(state.players[2].hand.length, 3);

  // Verify Ngựa (+) / Ngựa (-) descriptions across Deck 80 and Deck 150
  const expectedPlus = "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.";
  const expectedMinus = "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.";
  const expectedThuyen = "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách.";
  for (const deckCards of [createDeck80(), createDeck150()]) {
    for (const c of deckCards) {
      if (c.name === "Voi Chiến Đại Việt") assert.equal(c.desc, expectedPlus);
      if (c.name === "Ngựa Trắng Thuần Nông") assert.equal(c.desc, expectedMinus);
      if (c.name === "Thuyền Bạch Đằng") assert.equal(c.desc, expectedThuyen);
    }
  }
  console.log("✅ Hero 55: Trần Nhật Duật (Đồng Hóa & Bổn Tộc) OK");
}

// -------------------------------------------------------------
// Test Hero 56: Trần Quốc Toản (Phá Cường Địch & Cam Lạc)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_56", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p1, "PHA_CUONG_DICH"), true);
  assert.equal(heroHasSkill(p1, "CAM_LAC"), true);

  // Test Phá Cường Địch: Without weapon, first Slash hits for +1 damage
  p1.equipments = [];
  p1.hand = [{ id: "P1_SLASH", name: "Trảm", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  p2.hp = 4;
  state.phase = "PLAY";
  state.turnSeat = 1;
  const slashRes = handlePlayCard(state, 1, "P1_SLASH", 2);
  assert.equal(slashRes.success, true);
  const dodgeRes = handleRespondAction(state, 2, false, null);
  assert.equal(dodgeRes.success, true);
  assert.equal(p2.hp, 2); // 1 base + 1 Phá Cường Địch = 2 damage!

  // Test Cam Lạc: P1's hand card is destroyed by P2's Dismantle -> P1 draws 1
  for (const p of state.players) p.hand = [];
  p1.hand = [{ id: "P1_TARGET_CARD", name: "Đỡ", suit: "Club", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  p2.hand = [{ id: "DISMANTLE_1", name: "Đột Kích Trộm Lương", suit: "Spade", rank: 3, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.DISMANTLE }];
  state._deck = [{ id: "CL_DRAW", name: "Trảm", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }, { id: "CL_ARMOR", name: "Giáp", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR, suit: "Club" }];
  state.phase = "PLAY";
  state.turnSeat = 2;
  const disRes = handlePlayCard(state, 2, "DISMANTLE_1", 1);
  assert.equal(disRes.success, true);
  // P2 selects P1's hand card to destroy
  const selRes = handleRespondAction(state, 2, true, null, 1, { targetCardId: "HAND:0" });
  assert.equal(selRes.success, true);
  // P1 should have drawn 1 card from Cam Lạc!
  assert.equal(p1.hand.some(c => c.id === "CL_DRAW"), true);
  assert.equal(p1.hand.some(c => c.id === "CL_ARMOR"), true);
  console.log("✅ Hero 56: Trần Quốc Toản (Phá Cường Địch & Cam Lạc) OK");
}

// -------------------------------------------------------------
// Test Hero 57: Trần Bình Trọng (Bảo Quốc & Quỷ Nam)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_57", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p2, "BAO_QUOC"), true);
  assert.equal(heroHasSkill(p2, "QUY_NAM"), true);

  // The dead owner chooses the player who discards all three zones, without healing.
  p1.equipments = [{ id: "P1_ARMOR", name: "Áo Giáp", subType: CARD_SUBTYPES.ARMOR }];
  p1.hand = [
    { id: "H1", name: "Lá 1", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "H2", name: "Lá 2", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  p2.hp = 1;
  p2.hand = [];
  // P1 deals lethal damage to P2
  state.turnSeat = 1;
  applyDamageToPlayer(state, 2, 1, "Đòn đánh", "NORMAL");
  // Near death declined by all players
  while (state.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(state, state.waitingTargetSeat, false, null);
  }
  assert.equal(state.targetCardSelection.effectType, "BAO_QUOC");
  p1.hp = 1;
  p1.judgements = [{ id: "DELAY", subType: CARD_SUBTYPES.SUPPLY_SHORTAGE }];
  assert.ok(handleRespondAction(state, 2, false, null).error);
  assert.equal(handleRespondAction(state, 2, true, null, "GENERAL:1").success, true);
  assert.equal(p1.hp, 1);
  assert.deepEqual(p1.judgements, []);
  assert.equal(p1.equipments.length, 0);
  assert.equal(p1.hand.length, 0);

  // Test Quỷ Nam: Slash damage ignores armor
  const state2 = createTestState(["HERO_57", "HERO_2", "HERO_3", "HERO_4"]);
  const pTrọng = state2.players[0];
  const pTarget = state2.players[1];
  pTarget.skills = ["THU_MUC"];
  pTarget.hand = [{ id: "THU_MUC_COST", suit: "Heart" }];
  pTarget.hp = 4;
  pTarget.equipments = [{ id: "AO_BAO", name: "Áo Bào Hoàng Tộc", subType: CARD_SUBTYPES.ARMOR }];
  pTarget.aoBaoCharges = 2;
  // PTrọng slashes pTarget
  pTrọng.hand = [{ id: "QN_SLASH", name: "Trảm", suit: "Spade", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state2.phase = "PLAY";
  state2.turnSeat = 1;
  const playRes = handlePlayCard(state2, 1, "QN_SLASH", 2);
  assert.equal(playRes.success, true);
  handleRespondAction(state2, 2, false, null);
  assert.equal(pTarget.hp, 3); // Armor was ignored!
  console.log("✅ Hero 57: Trần Bình Trọng (Bảo Quốc & Quỷ Nam) OK");
}

// -------------------------------------------------------------
// Test Hero 58: Trần Khánh Dư (Đoạt Lương & Vân Đồn)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_58", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "DOAT_LUONG"), true);
  assert.equal(heroHasSkill(p1, "VAN_DON"), true);

  // Test Vân Đồn & Đoạt Lương: Uses Equipment as Supply Shortage, draws 2 on attach
  p1.hand = [{ id: "HORSE_EQ", name: "Chiến Mã", suit: "Club", rank: 5, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.DEFENSIVE_HORSE }];
  state._deck = [
    { id: "VD1", name: "Đỡ", suit: "Heart", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DL1", name: "Lá 1", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "DL2", name: "Lá 2", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const playRes = handlePlayCard(state, 1, "HORSE_EQ", 2);
  assert.equal(playRes.success, true);
  assert.equal((state.players[1].judgements || []).some(j => j.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE), true);
  assert.equal(p1.hand.length, 3);
  const worn = { id: "WORN", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR, name: "Giáp", suit: "Spade" };
  p1.equipments = [worn];
  assert.ok(handleUseSkill(state, 1, "Vân Đồn", 2, worn.id).error);
  assert.equal(p1.usedSkills.VanDonThisTurn, 1);
  assert.equal(handleUseSkill(state, 1, "Vân Đồn", 4, worn.id).success, true);
  assert.deepEqual(p1.equipments, []);
  p1.hand.push({ ...worn, id: "THIRD" });
  assert.ok(handleUseSkill(state, 1, "Vân Đồn", 2, "THIRD").error);
  assert.equal(p1.usedSkills.VanDonThisTurn, 2);
  assert.equal(p1.hand.at(-1).id, "THIRD");
  console.log("✅ Hero 58: Trần Khánh Dư (Đoạt Lương & Vân Đồn) OK");
}

// -------------------------------------------------------------
// Test Hero 59: Phạm Ngũ Lão (Phục Kích & Đan Phụ)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_59", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p1, "PHUC_KICH"), true);
  assert.equal(heroHasSkill(p1, "DAN_PHU"), true);

  // Phục Kích steals a card using a black hand card once per turn.
  p1.hand = [
    { id: "BLACK_CARD", name: "Đỡ", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "SLASH_DP", name: "Trảm", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  p2.equipments = [{ id: "P2_EQ", name: "Áo Giáp", subType: CARD_SUBTYPES.ARMOR }];
  p2.hp = 4;
  state.phase = "PLAY";
  state.turnSeat = 1;
  assert.ok(handleUseSkill(state, 1, "Phục Kích", 1, "BLACK_CARD").error);
  assert.ok(!p1.usedSkills?.PhucKichUsed);
  const disRes = handleUseSkill(state, 1, "Phục Kích", 2, "BLACK_CARD");
  assert.equal(disRes.success, true);
  assert.equal(state.targetCardSelection.operation, "STEAL");
  assert.equal(handleRespondAction(state, 1, true, null, "EQUIPMENT:P2_EQ").success, true);
  assert.ok(p1.hand.some(card => card.id === "P2_EQ"));
  assert.equal(p2.equipments.length, 0);

  // Test Đan Phụ: Slash in same turn deals +1 damage
  const slashRes = handlePlayCard(state, 1, "SLASH_DP", 2);
  assert.equal(slashRes.success, true);
  handleRespondAction(state, 2, false, null);
  assert.equal(p2.hp, 2);
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(p1.usedDismantleThisTurn, false);
  console.log("✅ Hero 59: Phạm Ngũ Lão (Phục Kích & Đan Phụ) OK");
}

// -------------------------------------------------------------
// Test Hero 60: Yết Kiêu (Thấu Thủy & Trực Thuyền)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_60", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p1, "THAU_THUY"), true);
  assert.equal(heroHasSkill(p1, "TRUC_THUYEN"), true);

  // Test Thấu Thủy: Immune to Bãi Cọc Bạch Đằng damage
  p1.hp = 4;
  applyDamageToPlayer(state, 1, 1, "Bãi Cọc Bạch Đằng", "NORMAL");
  assert.equal(p1.hp, 4); // No damage taken!

  // Test Trực Thuyền: Slash converted to Water Slash, hits -> destroys P2 equipment
  p1.hand = [{ id: "YK_SLASH", name: "Trảm", suit: "Spade", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  p2.equipments = [{ id: "P2_ARMOR", name: "Áo Giáp", subType: CARD_SUBTYPES.ARMOR }];
  p2.hp = 4;
  state.phase = "PLAY";
  state.turnSeat = 1;
  const slashRes = handlePlayCard(state, 1, "YK_SLASH", 2);
  assert.equal(slashRes.success, true);
  assert.equal(state.activeCard?.damageElement, "WATER");

  handleRespondAction(state, 2, false, null);
  assert.equal(p2.hp, 3);
  assert.equal(state.targetCardSelection?.effectType, "TRUC_THUYEN");
  assert.equal(p2.equipments.length, 1);
  assert.equal(handleRespondAction(state, 1, true, null, "EQUIPMENT:P2_ARMOR").success, true);
  assert.equal(p2.equipments.length, 0);
  console.log("✅ Hero 60: Yết Kiêu (Thấu Thủy & Trực Thuyền) OK");
}

{
  const state = createTestState(["HERO_53", "HERO_54", "HERO_1", "HERO_1"]);
  const [caster, participant, bystander] = state.players;
  const card = (id, subType) => ({ id, name: "Trảm", subType, suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC });
  participant.hand = [card("fire", CARD_SUBTYPES.ATTACK_FIRE), card("plain", CARD_SUBTYPES.ATTACK_NORMAL)];
  bystander.hand = [card("water", CARD_SUBTYPES.ATTACK_WATER)];
  state._deck = Array.from({ length: 5 }, (_, i) => card("reward" + i, CARD_SUBTYPES.DODGE));
  assert.equal(handleUseSkill(state, caster.seat, "Hịch Tướng").success, true);
  assert.equal(state.waitingTargetSeat, participant.seat);
  assert.ok(handleRespondAction(state, caster.seat, true, null, "HAND:0").error);
  assert.equal(handleRespondAction(state, participant.seat, true, null, "HAND:0").success, true);
  assert.equal(handleRespondAction(state, participant.seat, true, null, "HAND:0").success, true);
  assert.equal(handleRespondAction(state, bystander.seat, false, null).success, true);
  assert.equal(caster.hand.length, 2);
  assert.equal(participant.hand.length, 1);
  assert.deepEqual(bystander.hand.map(c => c.id), ["water"]);
}
{
  const state = createTestState(["HERO_57", "HERO_1", "HERO_1", "HERO_1"]);
  const [owner, victim, chosen] = state.players;
  chosen.hp = 2;
  victim.hp = 1;
  chosen.hand = [{ id: "hand" }];
  chosen.equipments = [{ id: "armor", subType: CARD_SUBTYPES.ARMOR }];
  chosen.judgements = [{ id: "delay", subType: CARD_SUBTYPES.SUPPLY_SHORTAGE }];
  applyDamageToPlayer(state, victim.seat, 1, "Trảm", "NORMAL");
  while (state.phase === "AWAIT_NEAR_DEATH") {
    assert.equal(handleRespondAction(state, state.waitingTargetSeat, false, null).success, true);
  }
  assert.equal(state.targetCardSelection?.effectType, "BAO_QUOC");
  assert.equal(handleRespondAction(state, owner.seat, true, null, "GENERAL:" + chosen.seat).success, true);
  assert.equal(chosen.hp, 3);
  assert.equal(chosen.hand.length + chosen.equipments.length + chosen.judgements.length, 0);
}
{
  const state = createTestState(["HERO_56", "HERO_1", "HERO_1", "HERO_1"]);
  const owner = state.players[0];
  const card = (id, suit) => ({ id, suit, name: "Đỡ", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE });
  owner.hp = 2;
  owner.hand = [card("yellow", "Club"), card("red", "Heart"), card("black", "Spade")];
  state._deck = [card("draw", "Heart")];
  state.phase = "DISCARD";
  state.waitingTargetSeat = state.turnSeat = owner.seat;
  assert.equal(handleDiscardCards(state, owner.seat, ["yellow"]).success, true);
  assert.equal(state.phase, "DISCARD");
  assert.deepEqual(owner.hand.map(c => c.id), ["red", "black", "draw"]);
  assert.equal(handleDiscardCards(state, owner.seat, ["red"]).success, true);
  assert.equal(owner.hand.length, 2);
  assert.notEqual(state.turnSeat, owner.seat);
}

// A choice of a printed slash or a water slash must preserve the physical card.
for (const convert of [false, true]) {
  const state = createTestState(["HERO_60", "HERO_1", "HERO_1", "HERO_1"]);
  state.turnSeat = 1;
  state.phase = "PLAY";
  state.players[0].hand = [{ id: "fire", name: "Trảm Hỏa", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_FIRE }];
  const result = convert ? handleUseSkill(state, 1, "Thấu Thủy", 2, "fire") : handlePlayCard(state, 1, "fire", 2, { thauThuyConvert: false });
  assert.equal(result.success, true);
  assert.equal(state.activeCard.damageElement, convert ? "WATER" : "FIRE");
}

{
  // Both owners must choose before the King's death ends a Dynasty match.
  const roles = ["REBEL", "KING", "LOYALIST", "SPY", "REBEL"];
  const state = initGame("bao-quoc-king", roles.map((role, i) => ({ seat: i + 1, heroId: i < 2 ? "HERO_57" : "HERO_1", role })), "dynasty_5");
  state.players.forEach((p, i) => { p.role = roles[i]; p.hand = []; });
  const [owner, king, chosen] = state.players;
  state.phase = "PLAY";
  state.turnSeat = owner.seat;
  chosen.hp = 1;
  king.hp = 1;
  applyDamageToPlayer(state, king.seat, 1);
  for (let i = 0; state.phase === "AWAIT_NEAR_DEATH" && i < roles.length; i++) {
    assert.equal(handleRespondAction(state, state.waitingTargetSeat, false, null).success, true);
  }
  for (const chooser of [owner, king]) {
    assert.notEqual(state.status, "FINISHED");
    assert.equal(state.targetCardSelection?.effectType, "BAO_QUOC");
    assert.equal(state.waitingTargetSeat, chooser.seat);
    assert.equal(handleRespondAction(state, chooser.seat, true, null, "GENERAL:" + chosen.seat).success, true);
  }
  assert.equal(chosen.hp, 2);
  assert.equal(state.status, "FINISHED");
}

{
  // One discarded yellow card from each zone. Only the first draw of each reward may give a bonus.
  const state = createTestState(["HERO_57", "HERO_1", "HERO_56", "HERO_1"]);
  const [owner, victim, chosen, chained] = state.players;
  const yellow = (id, category, subType) => ({ id, name: id, category, subType, suit: "Club", rank: 4 });
  const reward = (i, category) => ({ id: "reward" + i, name: "reward", suit: "Heart", rank: 3, category, subType: category === 1 ? CARD_SUBTYPES.ARMOR : CARD_SUBTYPES.DODGE });
  chosen.hand = [yellow("hand", 0, CARD_SUBTYPES.DODGE)];
  chosen.equipments = [yellow("equip", 1, CARD_SUBTYPES.WEAPON)];
  chosen.judgements = [yellow("delay", 3, CARD_SUBTYPES.SUPPLY_SHORTAGE)];
  state._deck = [reward(4, 0), reward(3, 0), reward(2, 1), reward(1, 1)];
  state.phase = "PLAY";
  state.turnSeat = owner.seat;
  victim.hp = 1;
  const originalHp = chained.hp;
  victim.isChained = chained.isChained = true;
  applyDamageToPlayer(state, victim.seat, 1, "Trảm Thủy", "WATER");
  for (let i = 0; state.phase === "AWAIT_NEAR_DEATH" && i < state.players.length; i++) handleRespondAction(state, state.waitingTargetSeat, false, null);
  assert.equal(state.targetCardSelection?.effectType, "BAO_QUOC");
  assert.equal(handleRespondAction(state, owner.seat, true, null, "GENERAL:" + chosen.seat).success, true);
  assert.deepEqual(chosen.hand.map(card => card.id), ["reward1", "reward2", "reward3", "reward4"]);
  assert.equal(chained.hp, originalHp - 1);
}

console.log("🎉 All heroes 51-60 skill unit tests passed!");
