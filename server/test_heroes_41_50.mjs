import assert from 'node:assert/strict';
import { CARD_CATEGORIES, CARD_SUBTYPES } from './functions/game-engine/src/deck.js';
import {
  initGame,
  handlePlayCard,
  handleUseSkill,
  handleRespondAction,
  handleEndTurn,
  handleDiscardCards,
  continueTurnStart,
  applyDamageToPlayer,
  sanitizeGameStateForClient,
  handleAIStep,
  handleAIReaction,
  executeFallbackReactionForSeat,
  tickGameState
} from './functions/game-engine/src/gameEngine.js';
import {
  getHeroById,
  normalizeHeroId,
  heroHasSkill
} from './functions/game-engine/src/heroes.js';

console.log("=== Testing Heroes 41-50 Skills ===");

function createTestState(heroIds = ["HERO_41", "HERO_42", "HERO_43", "HERO_44"]) {
  return initGame("TEST_ROOM_41_50", [
    { seat: 1, team: 1, heroId: heroIds[0] },
    { seat: 2, team: 2, heroId: heroIds[1] },
    { seat: 3, team: 1, heroId: heroIds[2] },
    { seat: 4, team: 2, heroId: heroIds[3] }
  ]);
}

// -------------------------------------------------------------
// Test Hero 41: Lý Nhật Tôn (Đại Việt & Thủ Pháp)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_41", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(p1.heroId, "HERO_41");
  assert.equal(heroHasSkill(p1, "DAI_VIET"), true);
  assert.equal(heroHasSkill(p1, "THU_PHAP"), true);

  // Turn start prompt for Đại Việt
  state.phase = "PLAY";
  state.turnSeat = 1;
  p1.daiVietColor = "RED";
  p1.turnPlayedColors = [];
  p1.hand = [
    { id: "CARD_RED_1", name: "Trảm", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "CARD_BLACK_1", name: "Trảm", suit: "Spade", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "CARD_YELLOW_1", name: "Trảm", suit: "Club", rank: 10, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.players[1].hand = [];
  state._deck = [
    { id: "DRAW_1", name: "Đỡ", suit: "Diamond", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DRAW_2", name: "Đỡ", suit: "Diamond", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DRAW_3", name: "Đỡ", suit: "Diamond", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DRAW_4", name: "Đỡ", suit: "Diamond", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];

  // Play RED card -> triggers Đại Việt draw!
  const playRes1 = handlePlayCard(state, 1, "CARD_RED_1", 2);
  assert.equal(playRes1.success, true);
  // P1 played 1 card, but drew 1 card from Đại Việt
  assert.equal(p1.hand.some(c => c.id === "DRAW_4"), true);

  // Clean attack phase
  state.phase = "PLAY";
  state.activeCard = null;
  state.slashesUsedThisTurn = 0;

  // Play Black card
  const playRes2 = handlePlayCard(state, 1, "CARD_BLACK_1", 2);
  assert.equal(playRes2.success, true);

  state.phase = "PLAY";
  state.activeCard = null;
  state.slashesUsedThisTurn = 0;

  // Play Yellow card
  const playRes3 = handlePlayCard(state, 1, "CARD_YELLOW_1", 2);
  assert.equal(playRes3.success, true);

  // Now p1 has played 3 colors (RED, BLACK, YELLOW)
  assert.equal(p1.turnPlayedColors.length >= 3, true);

  // End turn -> triggers Thủ Pháp (draws 3, discard 1)
  state.phase = "PLAY";
  const endRes = handleEndTurn(state, 1);
  assert.equal(endRes.success, true);
  assert.equal(state.phase, "AWAIT_THU_PHAP_DISCARD");
  assert.equal(state.waitingTargetSeat, 1);

  // Respond discard 1 card
  const discCardId = p1.hand[0].id;
  const respRes = handleRespondAction(state, 1, true, discCardId);
  assert.equal(respRes.success, true);
  console.log("✅ Hero 41: Lý Nhật Tôn (Đại Việt & Thủ Pháp) OK");
}

// -------------------------------------------------------------
// Test Hero 42: Lý Đạo Thành (Can Gián & Định Triều)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_42", "HERO_3", "HERO_4"]);
  const p1 = state.players[0]; // seat 1, team 1
  const p2 = state.players[1]; // seat 2, team 2 (Lý Đạo Thành)
  const p3 = state.players[2]; // seat 3, team 1
  const p4 = state.players[3]; // seat 4, team 2
  assert.equal(heroHasSkill(p2, "CAN_GIAN"), true);
  assert.equal(heroHasSkill(p2, "DINH_TRIEU"), true);

  // 1. Prompting & Client State
  p1.hand = [{ id: "DELAY_1", name: "Trầm Ảo Sa Bẫy", suit: "Heart", rank: 13, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.ACEDIA }];
  p2.hand = [
    { id: "RED_CARD_P2", name: "Đỡ", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BLACK_CARD_P2", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;

  const playRes1 = handlePlayCard(state, 1, "DELAY_1", 3);
  assert.equal(playRes1.success, true);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");
  assert.equal(state.waitingTargetSeat, 2);

  // Check client sanitation preserves AWAIT_CAN_GIAN and provides pendingCanGian
  const clientView = sanitizeGameStateForClient(state, 2);
  assert.equal(clientView.phase, "AWAIT_CAN_GIAN");
  assert.equal(clientView.pendingCanGian?.targetSeat, 3);
  assert.equal(clientView.pendingCanGian?.card?.id, "DELAY_1");

  // 2. Error cases: Accepting without card or with non-red card
  const errNoCard = handleRespondAction(state, 2, true, null);
  assert.equal(!!errNoCard.error, true);
  assert.equal(state.phase, "AWAIT_CAN_GIAN"); // Phase must not be cleared on error
  assert.equal(!!state.pendingCanGian, true);

  const errBlackCard = handleRespondAction(state, 2, true, "BLACK_CARD_P2");
  assert.equal(!!errBlackCard.error, true);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");
  assert.equal(!!state.pendingCanGian, true);

  // 3. Declining Can Gián attaches the delayed scroll
  const declineRes = handleRespondAction(state, 2, false, null);
  assert.equal(declineRes.success, true);
  assert.equal(p3.judgements.length, 1);
  assert.equal(p3.judgements[0].id, "DELAY_1");
  assert.equal(p2.hand.length, 2); // Hand untouched

  // 4. Accepting Can Gián with RED card cancels the delayed scroll
  p3.judgements = [];
  p1.hand = [{ id: "DELAY_2", name: "Trầm Ảo Sa Bẫy", suit: "Heart", rank: 6, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.ACEDIA }];
  state.phase = "PLAY";
  state.turnSeat = 1;

  const playRes2 = handlePlayCard(state, 1, "DELAY_2", 3);
  assert.equal(playRes2.success, true);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");
  const acceptRes = handleRespondAction(state, 2, true, "RED_CARD_P2");
  assert.equal(acceptRes.success, true);
  assert.equal(p3.judgements.length, 0); // Cancelled!
  assert.equal(p2.hand.some(c => c.id === "RED_CARD_P2"), false); // Discarded!

  // 5. Using Can Gián via handleUseSkill
  p2.hand.push({ id: "RED_CARD_P2_2", name: "Đỡ", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE });
  p1.hand = [{ id: "DELAY_3", name: "Trầm Ảo Sa Bẫy", suit: "Diamond", rank: 1, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.ACEDIA }];
  state.phase = "PLAY";
  state.turnSeat = 1;

  const playRes3 = handlePlayCard(state, 1, "DELAY_3", 3);
  assert.equal(playRes3.success, true);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");
  const skillRes = handleUseSkill(state, 2, "Can Gián", 0, "RED_CARD_P2_2");
  assert.equal(skillRes.success, true);
  assert.equal(p3.judgements.length, 0); // Cancelled!

  // 6. AI Bot logic: AI does NOT save enemies, only allies/self
  p2.isAI = true;
  p2.hand.push({ id: "RED_AI_CARD", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE });
  p1.hand = [{ id: "DELAY_ENEMY", name: "Trầm Ảo Sa Bẫy", suit: "Heart", rank: 13, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.ACEDIA }];
  state.phase = "PLAY";
  state.turnSeat = 1;

  // Targeting P3 (enemy of P2)
  handlePlayCard(state, 1, "DELAY_ENEMY", 3);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");
  const aiEnemyReaction = handleAIReaction(state, 2);
  assert.equal(aiEnemyReaction.success, true);
  assert.equal(p3.judgements.length, 1); // Not saved! Enemy gets delayed scroll!
  assert.equal(p2.hand.some(c => c.id === "RED_AI_CARD"), true); // Card kept!

  // Targeting P4 (ally of P2)
  p1.hand = [{ id: "DELAY_ALLY", name: "Cắt Đường Lương", suit: "Club", rank: 4, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.SUPPLY_SHORTAGE }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  handlePlayCard(state, 1, "DELAY_ALLY", 4);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");
  const aiAllyReaction = handleAIReaction(state, 2);
  assert.equal(aiAllyReaction.success, true);
  assert.equal(p4.judgements.length, 0); // Saved! Cancelled!
  assert.equal(p2.hand.some(c => c.id === "RED_AI_CARD"), false); // Discarded to save ally!

  // 7. Human timeout fallback declines instead of auto-discarding
  p2.isAI = false;
  p3.judgements = [];
  p2.hand.push({ id: "RED_HUMAN_CARD", name: "Đỡ", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE });
  p1.hand = [{ id: "DELAY_TIMEOUT", name: "Trầm Ảo Sa Bẫy", suit: "Heart", rank: 13, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.ACEDIA }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const playResTimeout = handlePlayCard(state, 1, "DELAY_TIMEOUT", 3);
  assert.equal(playResTimeout.success, true);
  assert.equal(state.phase, "AWAIT_CAN_GIAN");

  // Fallback reaction on timeout
  const fallbackRes = executeFallbackReactionForSeat(state, 2, p2);
  assert.equal(fallbackRes.success, true);
  assert.equal(p2.hand.some(c => c.id === "RED_HUMAN_CARD"), true); // Human red card NOT discarded!
  assert.equal(p3.judgements.length, 1); // Scroll attached to target

  // Test Định Triều: P2 gives scroll to P3, draws 1
  state.phase = "PLAY";
  state.turnSeat = 2;
  p2.hand = [{ id: "SCROLL_P2", name: "Vườn Không Nhà Trống", suit: "Spade", rank: 3, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.SNATCH }];
  state._deck = [{ id: "DRAW_P2", name: "Trảm", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.players[2].hand = [];

  const useRes = handleUseSkill(state, 2, "Định Triều", 3, "SCROLL_P2");
  assert.equal(useRes.success, true);
  assert.equal(p2.hand.some(c => c.id === "DRAW_P2"), true);
  assert.equal(state.players[2].hand.some(c => c.id === "SCROLL_P2"), true);

  // AI Bot test: P2 (as AI) uses Định Triều to give scroll to ally (P4)
  p2.isAI = true;
  delete p2.usedSkills?.DinhTrieu;
  p2.hand = [{ id: "AI_SCROLL", name: "Trầm Ảo Sa Bẫy", suit: "Heart", rank: 13, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.ACEDIA }];
  state.players[3].hand = [];
  state._deck = [{ id: "AI_DRAW", name: "Trảm", suit: "Heart", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.phase = "PLAY";
  state.turnSeat = 2;
  const aiTurnRes = handleAIStep(state, 2);
  assert.equal(aiTurnRes.success, true);
  assert.equal(state.players[3].hand.some(c => c.id === "AI_SCROLL"), true);
  assert.equal(p2.hand.some(c => c.id === "AI_DRAW"), true);
  assert.equal(p2.usedSkills?.DinhTrieu, true);

  console.log("✅ Hero 42: Lý Đạo Thành (Can Gián & Định Triều) OK");
}

// -------------------------------------------------------------
// Test Hero 43: Ỷ Lan (Nhiếp Chính & Khuyến Nông)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_43", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "NHIEP_CHINH_Y_LAN"), true);
  assert.equal(heroHasSkill(p1, "KHUYEN_NONG"), true);

  // Nhiếp Chính gift card
  state.phase = "PLAY";
  state.turnSeat = 1;
  p1.hand = [{ id: "GIFT_CARD", name: "Đỡ", suit: "Diamond", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state.players[2].hand = [];

  const giftRes = handleUseSkill(state, 1, "Nhiếp Chính", 3, "GIFT_CARD");
  assert.equal(giftRes.success, true);
  assert.equal(p1.hand.length, 0);
  assert.equal(state.players[2].hand.length, 1);

  // Khuyến Nông heal trigger: someone heals -> Ỷ Lan & healed each draw 1
  state.players[1].hp = 2;
  state.players[1].maxHp = 4;
  p1.hand = [];
  state.players[1].hand = [{ id: "PEACH_1", name: "Bánh Chưng", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH }];
  state._deck = [
    { id: "HEAL_DRAW_1", name: "Trảm", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "HEAL_DRAW_2", name: "Trảm", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.phase = "PLAY";
  state.turnSeat = 2;
  const peachRes = handlePlayCard(state, 2, "PEACH_1", 2);
  assert.equal(peachRes.success, true);
  assert.equal(state.players[1].hp, 3);
  // Khuyến Nông now asks Ỷ Lan before drawing for both players.
  assert.equal(state.phase, "AWAIT_KHUYEN_NONG");
  assert.equal(state.waitingTargetSeat, 1);
  const khuyenNongRes = handleRespondAction(state, 1, true, null);
  assert.equal(khuyenNongRes.success, true);
  assert.equal(p1.hand.length, 1);
  console.log("✅ Hero 43: Ỷ Lan (Nhiếp Chính & Khuyến Nông) OK");
}

// -------------------------------------------------------------
// Test Hero 44: Tông Đản (Thổ Binh & Sơn Chiến)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_44", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "THO_BINH"), true);
  assert.equal(heroHasSkill(p1, "SON_CHIEN"), true);

  // Sơn Chiến: any Equipment card (weapon/armor/horse, hand OR equipped) as Fire Slash
  p1.hand = [
    { id: "WEAPON_HAND", name: "Kiếm Thuận Thiên", suit: "Heart", rank: 5, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON, range: 2 },
    { id: "ARMOR_HAND", name: "Giáp Đồng Sơn Vi", suit: "Spade", rank: 6, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }
  ];
  p1.equipments = [
    { id: "EQUIPPED_HORSE", name: "Voi Chiến Đại Việt", suit: "Diamond", rank: 8, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.DEFENSIVE_HORSE, distMod: 1 },
    { id: "EQUIPPED_DUEL_ARMOR", name: "Khiên Mây Bện", suit: "Club", rank: 4, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }
  ];
  state.players[1].hand = [
    { id: "DODGE_ZERO", name: "Đỡ", suit: "Diamond", rank: 0, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DODGE_LOW", name: "Đỡ", suit: "Diamond", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DODGE_HIGH", name: "Đỡ", suit: "Diamond", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;

  // Hand Weapon as Fire Slash
  const playRes = handlePlayCard(state, 1, "WEAPON_HAND", 2);
  assert.equal(playRes.success, true, `Expected hand weapon Fire Slash, got ${playRes.error}`);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.activeCard.damageElement, "FIRE");
  assert.equal(state.activeCard.thoBinhActive, true);

  // Check skill activations and action log description for Thổ Binh notification
  const lastAct = state.actionHistory[state.actionHistory.length - 1];
  assert.ok(lastAct.skillActivations.some(s => s.name === "Thổ Binh"));
  assert.match(lastAct.description, /Thổ Binh/);

  // Thổ Binh: Distance <= 2, Dodge rank 0..5 is rejected
  const dodgeZeroRes = handleRespondAction(state, 2, true, "DODGE_ZERO");
  assert.equal(dodgeZeroRes.error !== undefined, true, "Rank 0 Dodge must be blocked by Thổ Binh");
  assert.match(dodgeZeroRes.error, /Thổ Binh/);

  const dodgeLowRes = handleRespondAction(state, 2, true, "DODGE_LOW");
  assert.equal(dodgeLowRes.error !== undefined, true, "Rank 5 Dodge must be blocked by Thổ Binh");
  assert.match(dodgeLowRes.error, /Thổ Binh/);

  // Dodge rank 6 is accepted
  const dodgeHighRes = handleRespondAction(state, 2, true, "DODGE_HIGH");
  assert.equal(dodgeHighRes.success, true, "Rank 6 Dodge must be allowed against Thổ Binh");

  // Equipped Equipment card via Sơn Chiến skill as Fire Slash (even after clearing hand)
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.slashesUsedThisTurn = 0;
  p1.hand = [];
  const equippedSlashRes = handleUseSkill(state, 1, "Sơn Chiến", 2, "EQUIPPED_HORSE");
  assert.equal(equippedSlashRes.success, true, `Expected equipped Sơn Chiến Slash to succeed, got ${equippedSlashRes.error}`);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.activeCard.damageElement, "FIRE");
  assert.equal(p1.equipments.some(c => c.id === "EQUIPPED_HORSE"), false, "Used equipped card must be removed from equipments");
  handleRespondAction(state, 2, false);

  // Duel reaction using equipped Equipment via Sơn Chiến
  state.phase = "PLAY";
  state.turnSeat = 2;
  for (const p of state.players) {
    if (p.seat !== 1 && p.seat !== 2) p.hand = [];
  }
  state.players[1].hand = [{ id: "DUEL_VS_TD", name: "Huyết Chiến", suit: "Spade", rank: 1, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE }];
  handlePlayCard(state, 2, "DUEL_VS_TD", 1);
  assert.equal(state.phase, "AWAIT_DUEL");
  const duelEquipRes = handleRespondAction(state, 1, true, "EQUIPPED_DUEL_ARMOR");
  assert.equal(duelEquipRes.success, true, "Sơn Chiến can use equipped card as Slash in Huyết Chiến");
  assert.equal(p1.equipments.length, 0);
  console.log("✅ Hero 44: Tông Đản (Thổ Binh 0->5 & Sơn Chiến Trang Bị tay/đeo) OK");
}

// -------------------------------------------------------------
// Test Hero 45: Thân Cảnh Phúc (Động Phục & Phò Vương)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_45", "HERO_3", "HERO_4"]);
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p2, "DONG_PHUC"), true);
  assert.equal(heroHasSkill(p2, "PHO_VUONG"), true);

  // Case 1: Động Phục on Scroll damage with NO Basic card in the 2 drawn cards -> draw 2 + 1 bonus = 3
  for (const p of state.players) p.hand = [];
  p2.hp = 4;
  p2.hand = [];
  state._deck = [
    { id: "DP_EXTRA_3", name: "Đỡ", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "DP_SCROLL_2", name: "Huyết Chiến", suit: "Spade", rank: 3, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE },
    { id: "DP_EQ_1", name: "Kiếm Thuận Thiên", suit: "Spade", rank: 2, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON, range: 2 }
  ];
  state.players[0].hand = [{ id: "DUEL_1", name: "Huyết Chiến", suit: "Spade", rank: 1, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const duelRes = handlePlayCard(state, 1, "DUEL_1", 2);
  assert.equal(duelRes.success, true);
  assert.equal(state.phase, "AWAIT_DUEL");

  const respRes = handleRespondAction(state, 2, false, null);
  assert.equal(respRes.success, true);
  assert.equal(p2.hp, 3);
  assert.equal(p2.hand.length, 3, "No Basic card in first 2 drawn cards -> draw 1 extra card (total 3)");

  // Case 2: Động Phục on SLASH damage when a Basic card IS among the 2 drawn cards -> draw 2 only
  p2.hand = [];
  state._deck = [
    { id: "DP_UNUSED", name: "Vườn Không Nhà Trống", suit: "Club", rank: 4, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.DISMANTLE },
    { id: "DP_MIX_2", name: "Kiếm Thuận Thiên", suit: "Heart", rank: 6, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON, range: 2 },
    { id: "DP_MIX_1", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.slashesUsedThisTurn = 0;
  state.players[0].equipments = [{ id: "DP_RANGE", name: "Kiếm Thuận Thiên", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON, range: 2 }];
  state.players[0].hand = [{ id: "SLASH_DP", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  const sPlay = handlePlayCard(state, 1, "SLASH_DP", 2);
  assert.equal(sPlay.success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  const sPass = handleRespondAction(state, 2, false, null);
  assert.equal(sPass.success, true);
  assert.equal(p2.hp, 2);
  assert.equal(p2.hand.length, 2, "Slash damage also triggers Động Phục; Basic card present so draw 2 only");

  // Phò Vương: when equip count is highest
  p2.equipments = [
    { id: "EQ1", name: "Vũ khí", subType: CARD_SUBTYPES.WEAPON },
    { id: "EQ2", name: "Áo giáp", subType: CARD_SUBTYPES.ARMOR }
  ];
  assert.equal(heroHasSkill(p2, "PHO_VUONG"), true);
  console.log("✅ Hero 45: Thân Cảnh Phúc (Động Phục mọi sát thương 2+1 & Phò Vương) OK");
}

// -------------------------------------------------------------
// Test Hero 46: Tô Hiến Thành (Thiết Diện, Thang Mộc, Giải Ách)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_46", "HERO_3", "HERO_4"]);
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p2, "THIET_DIEN"), true);
  assert.equal(heroHasSkill(p2, "THANG_MOC"), true);
  assert.equal(heroHasSkill(p2, "GIAI_ACH"), true);

  // Thiết Diện: P1 cannot target P2 with Vườn Không or Đột Kích
  state.players[0].hand = [{ id: "SNATCH_1", name: "Vườn Không Nhà Trống", suit: "Spade", rank: 3, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.SNATCH }];
  p2.hand = [{ id: "P2_H1", name: "Trảm", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  const snatchRes = handlePlayCard(state, 1, "SNATCH_1", 2);
  assert.equal(snatchRes.error !== undefined, true);
  assert.match(snatchRes.error, /Thiết Diện/);

  // Thang Mộc: at end of P3's turn, P2 is asked if they want to activate Thang Mộc
  state.turnSeat = 3;
  state.phase = "PLAY";
  state.players[2].hand = [];
  p2.isAI = false;
  p2.hand = [];
  const endRes = handleEndTurn(state, 3);
  assert.equal(endRes.success, true);
  assert.equal(state.phase, "AWAIT_THANG_MOC");
  assert.equal(state.waitingTargetSeat, 2);

  // Client view exposes pendingThangMoc with 4 candidate scrolls
  const clientView = sanitizeGameStateForClient(state, 2);
  assert.ok(clientView.pendingThangMoc);
  assert.equal(clientView.pendingThangMoc.targetSeat, 2);
  assert.equal(clientView.pendingThangMoc.casterSeat, 3);
  assert.equal(clientView.pendingThangMoc.availableScrolls.length, 4);

  // AI bot logic does not auto-play for human player
  const aiRes = handleAIReaction(state, 2);
  assert.ok(aiRes.error);
  assert.match(aiRes.error, /Chờ người chơi/);

  // Fallback reaction on timeout declines Thang Mộc cleanly without taking scroll
  // Advances turn to P4 without drawing cards for P2
  const fallbackRes = executeFallbackReactionForSeat(state, 2, p2);
  assert.equal(fallbackRes.success, true);
  assert.equal(p2.hand.length, 0);
  assert.equal((p2.judgements || []).length, 0);
  assert.notEqual(state.phase, "AWAIT_THANG_MOC");

  // At end of P4's turn, trigger Thang Mộc again and accept with specific scroll
  state.turnSeat = 4;
  state.turnDamageDealt = true;
  state.phase = "PLAY";
  state.players[3].hand = [];
  delete p2.usedSkills?.ThangMocTurnResolved;
  state._deck = [
    { id: "TM_DRAW_1", name: "Trảm", suit: "Spade", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "TM_DRAW_2", name: "Trảm", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "P1_DRAW_1", name: "Đỡ", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "P1_DRAW_2", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  const endRes4 = handleEndTurn(state, 4);
  assert.equal(endRes4.success, true);
  assert.equal(state.phase, "AWAIT_THANG_MOC");
  assert.equal(state.waitingTargetSeat, 2);

  const tmResp = handleUseSkill(state, 2, "thang_moc", 0, CARD_SUBTYPES.SUPPLY_SHORTAGE);
  assert.equal(tmResp.success, true);
  assert.equal(p2.hand.length, 2);
  assert.equal((p2.judgements || []).length, 1);
  assert.equal(p2.judgements[0].subType, CARD_SUBTYPES.SUPPLY_SHORTAGE);

  // Giải Ách tests:
  // 1. Escaping Cắt Đường Lương at turn start
  for (const player of state.players) player.hand = [];
  p2.judgements = [{
    id: "TEST_SUPPLY",
    name: "Cắt Đường Lương",
    suit: "Spade",
    rank: 10,
    category: CARD_CATEGORIES.DELAYED_SCROLL,
    subType: CARD_SUBTYPES.SUPPLY_SHORTAGE,
    attachedBySeat: 1
  }];
  state._deck = [
    { id: "D3", name: "Trảm", suit: "Heart", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D2", name: "Trảm", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D1", name: "Trảm", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "JUDGE_CLUB", name: "Đỡ", suit: "Club", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.turnSeat = 1;
  state.phase = "PLAY";
  p2.usedSkills = { ThangMocTurnResolved: true };
  handleEndTurn(state, 1);
  assert.equal(state.phase, "AWAIT_JUDGEMENT");
  assert.equal(state.pendingJudgement?.actionType, "SUPPLY_SHORTAGE_PASSED");
  state.timerStartAt = Date.now() - 4000;
  tickGameState(state);
  // P2 drew 1 from Giải Ách + 2 from turn start = 3 cards
  assert.equal(p2.hand.length, 3);
  assert.equal((p2.judgements || []).length, 0);
  assert.equal(state.actionHistory.some(a => a.type === "GIAI_ACH_DRAW" && a.casterSeat === 2), true);

  // 2. Escaping Đại Hồng Thủy at turn start
  p2.hand = [];
  p2.judgements = [{
    id: "TEST_FLOOD",
    name: "Đại Hồng Thủy",
    suit: "Spade",
    rank: 1,
    category: CARD_CATEGORIES.DELAYED_SCROLL,
    subType: CARD_SUBTYPES.DAI_HONG_THUY,
    attachedBySeat: 2
  }];
  state._deck = [
    { id: "D6", name: "Trảm", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D5", name: "Trảm", suit: "Heart", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "D4", name: "Trảm", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "JUDGE_HEART", name: "Đỡ", suit: "Heart", rank: 10, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.turnSeat = 1;
  state.phase = "PLAY";
  p2.usedSkills = { ThangMocTurnResolved: true };
  handleEndTurn(state, 1);
  assert.equal(state.phase, "AWAIT_JUDGEMENT");
  assert.equal(state.pendingJudgement?.actionType, "DAI_HONG_THUY_PASSED");
  state.timerStartAt = Date.now() - 4000;
  tickGameState(state);
  // P2 drew 1 from Giải Ách + 2 from turn start = 3 cards
  assert.equal(p2.hand.length, 3);
  assert.equal(state.actionHistory.some(a => a.type === "GIAI_ACH_DRAW" && a.description?.includes("Đại Hồng Thủy")), true);

  // 3. Escaping Bãi Cọc Bạch Đằng via Safe Judgement
  p2.judgements = [{
    id: "TEST_BAI_COC_SAFE",
    name: "Bãi Cọc Bạch Đằng",
    suit: "Spade",
    rank: 9,
    category: CARD_CATEGORIES.DELAYED_SCROLL,
    subType: CARD_SUBTYPES.BAI_COC_BACH_DANG,
    attachedBySeat: 1
  }];
  p2.hand = [{ id: "SLASH_SAFE", name: "Trảm", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.players[0].hand = [];
  state.players[2].hand = [];
  state.players[3].hand = [];
  state._deck = [
    { id: "BC_DRAW_CARD", name: "Trảm", suit: "Club", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "JUDGE_SAFE", name: "Đỡ", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  state.phase = "PLAY";
  state.turnSeat = 2;
  state.slashesUsedThisTurn = 0;
  const bcPlayRes = handlePlayCard(state, 2, "SLASH_SAFE", 1);
  assert.equal(bcPlayRes.success, true);
  // P2 played 1 card, but drew 1 card from Giải Ách! Hand length is 1 (the drawn card)
  assert.equal(p2.hand.length, 1);
  assert.equal((p2.judgements || []).length, 0);
  assert.equal(state.actionHistory.some(a => a.type === "GIAI_ACH_DRAW" && a.description?.includes("Bãi Cọc Bạch Đằng")), true);

  // 4. Escaping Bãi Cọc Bạch Đằng via Diệu Kế Phá Mưu nullification
  p2.judgements = [{
    id: "TEST_BAI_COC_NULL",
    name: "Bãi Cọc Bạch Đằng",
    suit: "Spade",
    rank: 9,
    category: CARD_CATEGORIES.DELAYED_SCROLL,
    subType: CARD_SUBTYPES.BAI_COC_BACH_DANG,
    attachedBySeat: 1
  }];
  p2.hand = [{ id: "SLASH_NULL", name: "Trảm", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.players[3].hand = [{ id: "DK_P4", name: "Diệu Kế Phá Mưu", suit: "Club", rank: 11, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.FLAWLESS_DEFENSE }];
  state.players[0].hand = [];
  state.players[2].hand = [];
  state._deck = [
    { id: "DK_DRAW_CARD", name: "Trảm", suit: "Heart", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.phase = "PLAY";
  state.turnSeat = 2;
  state.slashesUsedThisTurn = 0;
  handlePlayCard(state, 2, "SLASH_NULL", 1);
  assert.equal(state.phase, "AWAIT_NULLIFY");
  // P4 plays Diệu Kế to nullify Bãi Cọc
  const nullResp = handleRespondAction(state, 4, true, "DK_P4");
  assert.equal(nullResp.success, true);
  // Nobody else has Diệu Kế, so nullify chain concludes
  // P2 drew 1 card from Giải Ách!
  assert.equal(p2.hand.length, 1);
  assert.equal((p2.judgements || []).length, 0);

  // 5. Escaping delayed scroll via An Dân
  p2.judgements = [{
    id: "TEST_AN_DAN_DELAY",
    name: "Trầm Ảo Sa Bẫy",
    suit: "Heart",
    rank: 12,
    category: CARD_CATEGORIES.DELAYED_SCROLL,
    subType: CARD_SUBTYPES.ACEDIA,
    attachedBySeat: 1
  }];
  p2.hand = [];
  state._deck = [
    { id: "AN_DAN_DRAW_CARD", name: "Trảm", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  state.targetCardSelection = {
    chooserSeat: 1,
    targetSeat: 2,
    operation: "MOVE",
    cardId: "AN_DAN",
    cardName: "An Dân",
    effectType: "AN_DAN",
    options: [{
      token: `AN_DAN|2|TEST_AN_DAN_DELAY|3`,
      zone: "JUDGEMENT",
      label: "P2 -> P3",
      card: p2.judgements[0]
    }]
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = 1;
  state.waitingReactionType = "TARGET_CARD";
  const anDanRes = handleRespondAction(state, 1, true, `AN_DAN|2|TEST_AN_DAN_DELAY|3`);
  assert.equal(anDanRes.success, true);
  assert.equal((p2.judgements || []).length, 0);
  assert.equal(state.players[2].judgements.some(c => c.id === "TEST_AN_DAN_DELAY"), true);
  // P2 drew 1 card from Giải Ách
  assert.equal(p2.hand.length, 1);
  assert.equal(state.actionHistory.some(a => a.type === "GIAI_ACH_DRAW" && a.casterSeat === 2), true);

  // 6. Thang Mộc + Can Gián interaction:
  // When Lý Đạo Thành (HERO_42 with Can Gián and a RED card) is present,
  // Thang Mộc prompts Lý Đạo Thành with AWAIT_CAN_GIAN to discard 1 Red card to cancel the delayed scroll!
  {
    const tmState = createTestState(["HERO_1", "HERO_46", "HERO_42", "HERO_4"]);
    const toHienThanh = tmState.players[1]; // seat 2
    const lyDaoThanh = tmState.players[2];  // seat 3
    toHienThanh.isAI = false;
    lyDaoThanh.isAI = false;
    toHienThanh.hand = [];
    lyDaoThanh.hand = [
      { id: "RED_CARD_CG", name: "Đào", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH },
      { id: "BLACK_CARD_CG", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
    ];

    tmState._deck = [
      { id: "TM_D1", name: "Trảm", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
      { id: "TM_D2", name: "Trảm", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
    ];

    tmState.phase = "PLAY";
    tmState.turnSeat = 1;
    tmState.players[0].hand = [];
    const endTurnRes = handleEndTurn(tmState, 1);
    assert.equal(endTurnRes.success, true);
    assert.equal(tmState.phase, "AWAIT_THANG_MOC");
    assert.equal(tmState.waitingTargetSeat, 2);

    // Tô Hiến Thành activates Thang Mộc with Trầm Ảo Sa Bẫy
    const tmActivate = handleRespondAction(tmState, 2, true, CARD_SUBTYPES.ACEDIA);
    assert.equal(tmActivate.success, true);
    // Tô Hiến Thành drew 2 cards
    assert.equal(toHienThanh.hand.length, 2);
    // Because Lý Đạo Thành has CAN_GIAN and a Red card, phase is now AWAIT_CAN_GIAN for Lý Đạo Thành (seat 3)!
    assert.equal(tmState.phase, "AWAIT_CAN_GIAN");
    assert.equal(tmState.waitingTargetSeat, 3);
    assert.equal(tmState.pendingCanGian?.sourceType, "THANG_MOC");
    assert.equal(tmState.pendingCanGian?.targetSeat, 2);
    assert.equal(tmState.pendingCanGian?.card?.subType, CARD_SUBTYPES.ACEDIA);

    // Subcase 6A: Lý Đạo Thành accepts Can Gián using red card -> scroll canceled and discarded!
    const cgAccept = handleRespondAction(tmState, 3, true, "RED_CARD_CG");
    assert.equal(cgAccept.success, true);
    // Lý Đạo Thành discarded the red card
    assert.equal(lyDaoThanh.hand.some(c => c.id === "RED_CARD_CG"), false);
    // Tô Hiến Thành's judgement zone has 0 cards (the scroll was canceled!)
    assert.equal((toHienThanh.judgements || []).length, 0);
    // Tô Hiến Thành drew 2 cards from Thang Mộc + 2 cards from turn start = 4 cards
    assert.equal(toHienThanh.hand.length, 4);
    assert.equal(tmState.turnSeat, 2);
    // Turn successfully resumed/advanced
    assert.notEqual(tmState.phase, "AWAIT_CAN_GIAN");
  }

  // Subcase 6B: Lý Đạo Thành declines Can Gián -> scroll attached to Tô Hiến Thành!
  {
    const tmState = createTestState(["HERO_1", "HERO_46", "HERO_42", "HERO_4"]);
    const toHienThanh = tmState.players[1]; // seat 2
    const lyDaoThanh = tmState.players[2];  // seat 3
    toHienThanh.isAI = false;
    lyDaoThanh.isAI = false;
    toHienThanh.hand = [];
    lyDaoThanh.hand = [
      { id: "RED_CARD_CG2", name: "Đào", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH }
    ];

    tmState._deck = [
      { id: "TM_D3", name: "Trảm", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
      { id: "TM_D4", name: "Trảm", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
    ];

    tmState.phase = "PLAY";
    tmState.turnSeat = 1;
    tmState.players[0].hand = [];
    handleEndTurn(tmState, 1);
    assert.equal(tmState.phase, "AWAIT_THANG_MOC");

    handleRespondAction(tmState, 2, true, CARD_SUBTYPES.SUPPLY_SHORTAGE);
    assert.equal(tmState.phase, "AWAIT_CAN_GIAN");
    assert.equal(tmState.waitingTargetSeat, 3);

    // Lý Đạo Thành declines Can Gián
    const cgDecline = handleRespondAction(tmState, 3, false, null);
    assert.equal(cgDecline.success, true);
    // Lý Đạo Thành kept his red card
    assert.equal(lyDaoThanh.hand.length, 1);
    // Tô Hiến Thành's judgement zone has the scroll attached!
    assert.equal((toHienThanh.judgements || []).length, 1);
    assert.equal(toHienThanh.judgements[0].subType, CARD_SUBTYPES.SUPPLY_SHORTAGE);
    // Turn advanced
    assert.notEqual(tmState.phase, "AWAIT_CAN_GIAN");
  }

  // Subcase 6C: Lý Đạo Thành has NO red card -> Thang Mộc attaches directly without prompting Can Gián
  {
    const tmState = createTestState(["HERO_1", "HERO_46", "HERO_42", "HERO_4"]);
    const toHienThanh = tmState.players[1]; // seat 2
    const lyDaoThanh = tmState.players[2];  // seat 3
    toHienThanh.isAI = false;
    lyDaoThanh.isAI = false;
    toHienThanh.hand = [];
    lyDaoThanh.hand = [
      { id: "BLACK_CARD_ONLY", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
    ];

    tmState._deck = [
      { id: "TM_D5", name: "Trảm", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
      { id: "TM_D6", name: "Trảm", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
    ];

    tmState.phase = "PLAY";
    tmState.turnSeat = 1;
    tmState.players[0].hand = [];
    handleEndTurn(tmState, 1);
    assert.equal(tmState.phase, "AWAIT_THANG_MOC");

    // Tô Hiến Thành chooses scroll, Can Gián not triggered because Ly Dao Thanh has no Red card
    handleRespondAction(tmState, 2, true, CARD_SUBTYPES.ACEDIA);
    assert.notEqual(tmState.phase, "AWAIT_CAN_GIAN");
    assert.equal((toHienThanh.judgements || []).length, 1);
    assert.equal(toHienThanh.judgements[0].subType, CARD_SUBTYPES.ACEDIA);
  }

  console.log("✅ Hero 46: Tô Hiến Thành (Thiết Diện, Thang Mộc, Giải Ách) OK");
}

// -------------------------------------------------------------
// Test Hero 47: Lý Thường Kiệt (Tiến Thoái & Nam Quốc Sơn Hà)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_47", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "TIEN_THOAI"), true);
  assert.equal(heroHasSkill(p1, "NAM_QUOC_SON_HA"), true);

  // Tiến Thoái: Play Dodge as Slash!
  p1.hand = [{ id: "DODGE_AS_SLASH", name: "Đỡ", suit: "Heart", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state.players[1].hand = [];
  state.players[1].hp = 4;
  state.phase = "PLAY";
  state.turnSeat = 1;

  const playRes = handlePlayCard(state, 1, "DODGE_AS_SLASH", 2);
  assert.equal(playRes.success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.deepEqual(state.lastDelta.tienThoaiConvert, { from: "Đỡ", to: "Trảm" });

  // P2 cannot dodge -> takes damage from Slash
  const respRes = handleRespondAction(state, 2, false, null);
  assert.equal(respRes.success, true);
  assert.equal(state.players[1].hp, 3);
  // Nam Quốc Sơn Hà prompt triggered for human player P1!
  assert.equal(state.phase, "AWAIT_NAM_QUOC_SON_HA");
  assert.equal(state.waitingTargetSeat, 1);
  const nqRes = handleRespondAction(state, 1, true, "1");
  assert.equal(nqRes.success, true);
  assert.equal(p1.namQuocSonHaRangeBuff >= 1, true);

  // Tiến Thoái reverse: P2 slashes P1 (Lý Thường Kiệt), P1 dodges using a Slash card!
  state.phase = "PLAY";
  state.turnSeat = 2;
  state.slashesUsedThisTurn = 0;
  state.players[1].hand = [{ id: "SLASH_FROM_P2", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  p1.hand = [{ id: "SLASH_AS_DODGE", name: "Trảm", suit: "Diamond", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  const slashRes = handlePlayCard(state, 2, "SLASH_FROM_P2", 1);
  assert.equal(slashRes.success, true);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.waitingTargetSeat, 1);

  // P1 responds with Slash card as Dodge
  const dodgeRes = handleRespondAction(state, 1, true, "SLASH_AS_DODGE");
  assert.equal(dodgeRes.success, true);
  assert.deepEqual(state.lastDelta.tienThoaiConvert, { from: "Trảm", to: "Đỡ" });
  assert.equal(p1.hp, 4); // Not damaged
  assert.equal(p1.hand.length, 0); // Card was discarded

  // Nam Quốc Sơn Hà on non-Slash damage (Huyết Chiến / Duel)
  const nqState = createTestState(["HERO_47", "HERO_1", "HERO_3", "HERO_4"]);
  const np1 = nqState.players[0];
  nqState.phase = "PLAY";
  nqState.turnSeat = 1;
  for (const p of nqState.players) p.hand = [];
  np1.namQuocSonHaRangeBuff = 0;
  nqState.players[2].namQuocSonHaRangeBuff = 0;
  np1.hand = [{ id: "DUEL_NQSH", name: "Huyết Chiến", suit: "Spade", rank: 1, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE }];
  nqState.players[1].hp = 3;
  const duelNq = handlePlayCard(nqState, 1, "DUEL_NQSH", 2);
  assert.equal(duelNq.success, true);
  assert.equal(nqState.phase, "AWAIT_DUEL");
  const duelLoss = handleRespondAction(nqState, 2, false, null);
  assert.equal(duelLoss.success, true);
  assert.equal(nqState.players[1].hp, 2);
  assert.equal(nqState.phase, "AWAIT_NAM_QUOC_SON_HA", "Non-Slash damage by Lý Thường Kiệt must trigger Nam Quốc Sơn Hà");
  const nqAfterDuel = handleRespondAction(nqState, 1, true, "1,3");
  assert.equal(nqAfterDuel.success, true);
  assert.equal(nqState.phase, "PLAY");
  assert.equal(np1.namQuocSonHaRangeBuff >= 1, true);
  assert.equal(nqState.players[2].namQuocSonHaRangeBuff >= 1, true);

  console.log("✅ Hero 47: Lý Thường Kiệt (Tiến Thoái & Nam Quốc Sơn Hà mọi sát thương) OK");
}

// -------------------------------------------------------------
// Test Hero 48: Trần Cảnh (Khai Sáng & Cương Kỷ)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_48", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  assert.equal(heroHasSkill(p1, "KHAI_SANG"), true);
  assert.equal(heroHasSkill(p1, "CUONG_KY"), true);

  // Khai Sáng: equip weapon heals 1 HP (1/turn)
  p1.hp = 3;
  p1.maxHp = 4;
  p1.hand = [{ id: "WEAPON_1", name: "Trường Đao", suit: "Spade", rank: 5, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON, range: 3 }];
  state.phase = "PLAY";
  state.turnSeat = 1;

  const equipRes = handlePlayCard(state, 1, "WEAPON_1", 1);
  assert.equal(equipRes.success, true);
  assert.equal(p1.hp, 4); // Healed 1 HP!
  assert.equal(p1.equipments.length, 1);

  // Cương Kỷ (new): Turn start draws 1 card; if rank 0-5 draws +1 during Draw Phase; if 6-9 does not.
  p1.hand = [];
  p1.usedSkills = {};
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.turnStart = {
    seat: 1,
    judgementCards: [],
    judgementIndex: 0,
    skipDraw: false,
    skipPlay: false,
    drawCount: 2,
    chinhThongResolved: false,
    anDanResolved: false,
    dungNuocResolved: false,
    daiVietResolved: false,
    cuongKyResolved: false,
    cuongKyExtraDraw: 0
  };
  state._deck = [
    { id: "CK_D3", name: "Hủ Rượu", suit: "Club", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.WINE },
    { id: "CK_D2", name: "Đỡ", suit: "Diamond", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "CK_D1", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "CK_LOW", name: "Đỡ Thấp", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  continueTurnStart(state);
  // 1 (CK turn start rank 3) + 2 (base draw) + 1 (CK 0-5 bonus) = 4 cards!
  assert.equal(p1.hand.length, 4);
  assert.equal(p1.hand[0].id, "CK_LOW");

  // Repeat with turn start card rank 7 (> 5) -> 1 (turn start) + 2 (base) = 3 cards
  p1.hand = [];
  state.turnStart = {
    seat: 1,
    judgementCards: [],
    judgementIndex: 0,
    skipDraw: false,
    skipPlay: false,
    drawCount: 2,
    chinhThongResolved: false,
    anDanResolved: false,
    dungNuocResolved: false,
    daiVietResolved: false,
    cuongKyResolved: false,
    cuongKyExtraDraw: 0
  };
  state._deck = [
    { id: "CK2_D2", name: "Đỡ", suit: "Diamond", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "CK2_D1", name: "Trảm", suit: "Spade", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "CK2_HIGH", name: "Đỡ Cao", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  continueTurnStart(state);
  assert.equal(p1.hand.length, 3);
  assert.equal(p1.hand[0].id, "CK2_HIGH");

  // Cương Kỷ end of turn: Weapon only -> no draw; Weapon + Armor -> draw 1
  p1.hand = [];
  p1.usedSkills = {};
  p1.equipments = [{ id: "WEAPON_1", name: "Trường Đao", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON }];
  state._deck = [{ id: "CK_END_SKIP", name: "Bỏ Qua", suit: "Spade", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  state.phase = "PLAY";
  state.turnSeat = 1;
  handleEndTurn(state, 1);
  assert.equal(p1.hand.length, 0);

  p1.usedSkills = {};
  p1.hand = [];
  p1.equipments = [
    { id: "WEAPON_1", name: "Trường Đao", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON },
    { id: "ARMOR_1", name: "Lân Tâm Giáp", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }
  ];
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.turnStart = null;
  state._deck = [{ id: "CK_END_DRAW", name: "Rút Cuối Lượt", suit: "Heart", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  handleEndTurn(state, 1);
  assert.equal(p1.hand.some(c => c.id === "CK_END_DRAW"), true);
  console.log("✅ Hero 48: Trần Cảnh (Khai Sáng & Cương Kỷ) OK");
}

// -------------------------------------------------------------
// Test Hero 49: Trần Thủ Độ (Chuyên Chế & Đoạt Quyền)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_49", "HERO_2", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(p1.maxHp, 3); // 3 HP!
  assert.equal(heroHasSkill(p1, "CHUYEN_CHE"), true);
  assert.equal(heroHasSkill(p1, "DOAT_QUYEN"), true);

  // Chuyên Chế: P1 discards 1 card to destroy P2's equipment, P2 must play Slash or lose 1 HP
  p1.hand = [{ id: "COST_1", name: "Trảm", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  p2.equipments = [{ id: "P2_ARMOR", name: "Áo Giáp", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }];
  p2.hand = [{ id: "P2_SLASH", name: "Trảm", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.phase = "PLAY";
  state.turnSeat = 1;

  const useRes = handleUseSkill(state, 1, "Chuyên Chế", 2, "COST_1");
  assert.equal(useRes.success, true);
  assert.equal(state.phase, "AWAIT_CHUYEN_CHE_RESPOND");
  assert.equal(state.waitingTargetSeat, 2);
  assert.equal(p2.equipments.length, 0); // Destroyed!

  // P2 responds with Slash
  const respRes = handleRespondAction(state, 2, true, "P2_SLASH");
  assert.equal(respRes.success, true);
  assert.equal(state.phase, "PLAY");

  // Specific equipment destruction test: P2 has weapon and horse, P1 targets horse specifically
  p1.hand = [{ id: "COST_2", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  p2.equipments = [
    { id: "P2_WEAPON", name: "Thanh Long Đao", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON },
    { id: "P2_HORSE", name: "Xích Thố", category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.OFFENSIVE_HORSE }
  ];
  p2.hand = [];
  const useRes2 = handleUseSkill(state, 1, "Chuyên Chế", 2, "COST_2", { targetEquipId: "EQUIPMENT:P2_HORSE" });
  assert.equal(useRes2.success, true);
  assert.equal(p2.equipments.length, 1);
  assert.equal(p2.equipments[0].id, "P2_WEAPON"); // Horse was destroyed, Weapon remains!
  console.log("✅ Hero 49: Trần Thủ Độ (Chuyên Chế & Đoạt Quyền) OK");
}

// -------------------------------------------------------------
// Test Hero 50: Trần Liễu (Ấp Phụ & Bổn Phận)
// -------------------------------------------------------------
{
  const state = createTestState(["HERO_1", "HERO_50", "HERO_3", "HERO_4"]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  assert.equal(heroHasSkill(p2, "AP_PHU"), true);
  assert.equal(heroHasSkill(p2, "BON_PHAN"), true);

  // Ấp Phụ: P2 loses HP from P1 -> draws 1 and retrieves 1 Slash from discard
  state._discard = [{ id: "DISCARD_SLASH", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state._deck = [{ id: "AP_DRAW", name: "Đỡ", suit: "Heart", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  p2.hand = [];
  p2.hp = 4;
  p1.hand = [{ id: "P1_SLASH", name: "Trảm", suit: "Spade", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.phase = "PLAY";
  state.turnSeat = 1;

  const playRes = handlePlayCard(state, 1, "P1_SLASH", 2);
  assert.equal(playRes.success, true);
  // P2 declines to dodge -> takes damage
  const respRes = handleRespondAction(state, 2, false, null);
  assert.equal(respRes.success, true);
  assert.equal(p2.hp, 3);
  // P2 drew 1 from deck and retrieved 1 Slash from discard -> hand has 2 cards!
  assert.equal(p2.hand.length, 2);
  assert.equal(p2.hand.some(c => c.id === "DISCARD_SLASH"), true);

  // Bổn Phận: At end of P2's turn, give 1 hand card to P1, then flip top card:
  // 1) Flip rank > 5 (rank 8) -> draw 3 cards
  state.phase = "PLAY";
  state.turnSeat = 2;
  p1.hand = [];
  p2.usedSkills = {};
  p2.hand = [{ id: "BP_HAND_1", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state._deck = [
    { id: "BP_EXTRA_2", name: "Nền 2", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_EXTRA_1", name: "Nền 1", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_D3", name: "Rút 3", suit: "Club", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_D2", name: "Rút 2", suit: "Club", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_D1", name: "Rút 1", suit: "Club", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_FLIP_HIGH", name: "Bánh Chưng", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH }
  ];
  const endRes = handleEndTurn(state, 2);
  assert.equal(endRes.success, true);
  assert.equal(state.phase, "AWAIT_BON_PHAN");
  assert.equal(state.waitingTargetSeat, 2);

  const bpResp = handleRespondAction(state, 2, true, "BP_HAND_1", 1);
  assert.equal(bpResp.success, true);
  assert.equal(p1.hand.some(c => c.id === "BP_HAND_1"), true);
  assert.equal(state._discard.some(c => c.id === "BP_FLIP_HIGH"), true);
  assert.equal(p2.hand.length, 3); // Drew 3 cards because flipped rank 8 > 5!

  // 2) Give equipped card ("EQUIPMENT:...") with flipped rank < 3 (rank 1) -> heal 1 HP
  state.phase = "PLAY";
  state.turnSeat = 2;
  p1.hand = [];
  p2.hand = [];
  p2.hp = 2;
  p2.maxHp = 4;
  p2.usedSkills = {};
  p2.equipments = [{ id: "BP_ARMOR_EQ", name: "Lân Tâm Giáp", suit: "Club", rank: 4, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }];
  state._deck = [
    { id: "BP_LOW_EX2", name: "Nền 2", suit: "Spade", rank: 2, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_LOW_EX1", name: "Nền 1", suit: "Spade", rank: 3, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE },
    { id: "BP_FLIP_LOW", name: "Đỡ", suit: "Diamond", rank: 1, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  const endResEq = handleEndTurn(state, 2);
  assert.equal(endResEq.success, true);
  assert.equal(state.phase, "AWAIT_BON_PHAN");
  const bpRespEq = handleRespondAction(state, 2, true, "EQUIPMENT:BP_ARMOR_EQ", 1);
  assert.equal(bpRespEq.success, true);
  assert.equal(p2.equipments.length, 0);
  assert.equal(p1.hand.some(c => c.id === "BP_ARMOR_EQ"), true);
  assert.equal(state._discard.some(c => c.id === "BP_FLIP_LOW"), true);
  assert.equal(p2.hp, 3); // Healed 1 HP because flipped rank 1 < 3!

  // 3) Flip rank 4 (between 3 and 5 inclusive) -> neither draws 3 nor heals 1
  state.phase = "PLAY";
  state.turnSeat = 2;
  p1.hand = [];
  p2.hand = [{ id: "BP_HAND_MID", name: "Đỡ", suit: "Heart", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  p2.hp = 2;
  p2.usedSkills = {};
  state._deck = [{ id: "BP_FLIP_MID", name: "Đỡ", suit: "Spade", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  handleEndTurn(state, 2);
  assert.equal(state.phase, "AWAIT_BON_PHAN");
  handleRespondAction(state, 2, true, "BP_HAND_MID", 1);
  assert.equal(p2.hp, 2);
  assert.equal(p2.hand.length, 0);
  console.log("✅ Hero 50: Trần Liễu (Ấp Phụ & Bổn Phận) OK");
}

for (const id of [45, 50]) {
  const state = createTestState(["HERO_1", "HERO_" + id, "HERO_1", "HERO_1"]);
  state.turnSeat = 1;
  state.phase = "PLAY";
  for (const p of state.players) p.hand = [];
  const victim = state.players[1];
  victim.hp = 1;
  const peach = { id: "rescue", name: "Bánh Chưng", suit: "Heart", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH };
  const slash = { id: "slash", name: "Trảm", suit: "Spade", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL };
  state._deck = [slash, peach];
  state._discard = id === 50 ? [state._deck.shift()] : [];
  applyDamageToPlayer(state, victim.seat, 1, "Huyết Chiến", "NORMAL", false, { attackerSeat: 1 });
  assert.equal(state.phase, "AWAIT_NEAR_DEATH");
  assert.deepEqual(victim.hand.map(card => card.id), ["rescue", "slash"]);
  for (let i = 0; state.waitingTargetSeat !== victim.seat && i < state.players.length; i++) {
    assert.equal(handleRespondAction(state, state.waitingTargetSeat, false, null).success, true);
  }
  assert.equal(handleRespondAction(state, victim.seat, true, "rescue").success, true);
  assert.equal(victim.hp, 1);
  assert.equal(victim.isAlive, true);
}
console.log("🎉 All heroes 41-50 skill unit tests passed!");
