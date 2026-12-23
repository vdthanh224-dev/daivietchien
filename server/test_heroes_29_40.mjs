import assert from "node:assert/strict";
import { CARD_CATEGORIES, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";
import { handleRespondAction, handleUseSkill, handlePlayCard, initGame, applyDamageToPlayer } from "./functions/game-engine/src/gameEngine.js";

console.log("=== Testing Heroes 29-40 Skills ===");

// 1. Test Định Quốc (Nguyễn Bặc - HERO_33)
{
  const state = initGame("test-dq", [
    { seat: 1, heroId: "HERO_33" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const p1 = state.players[0];
  p1.hand = [{ id: "c_black", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.SLASH }];
  const res = handleUseSkill(state, 1, "Định Quốc", 2, "c_black");
  assert.ok(res.success || res.state, "Định Quốc should succeed");
  console.log("✅ Định Quốc OK");
}

// 2. Test Trao Bào (Dương Vân Nga - HERO_36)
{
  const state = initGame("test-tb", [
    { seat: 1, heroId: "HERO_36" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const p1 = state.players[0];
  const p2 = state.players[1];
  p2.hp = 2; // injured
  p1.hand = [{ id: "eq_weapon", name: "Song Cung", suit: "Heart", rank: 5, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON }];

  // Step 1: Offer equip
  const resOffer = handleUseSkill(state, 1, "Trao Bào", 2, "eq_weapon");
  assert.ok(resOffer.success, "Trao Bào offer should succeed");
  assert.equal(state.phase, "AWAIT_TRAO_BAO_EQUIP", "Phase should be AWAIT_TRAO_BAO_EQUIP");
  assert.equal(state.waitingTargetSeat, 2, "Waiting target seat should be 2");

  // Step 2: Receiver accepts (equips immediately)
  const resEquip = handleRespondAction(state, 2, true, null);
  assert.ok(resEquip.success, "Receiver equip should succeed");
  assert.equal(state.phase, "PLAY", "Phase should return to PLAY");
  assert.equal(p2.hp, 3, "Trao Bào should heal target");
  assert.ok(p2.equipments.some(e => e.id === "eq_weapon"), "Target should have equipped weapon");
  assert.equal(p1.hand.length, 1, "Trao Bào should draw 1 card for caster");

  // Test Decline path (goes to hand instead of equip)
  p2.hp = 2; // injured again
  p1.hand = [{ id: "eq_armor", name: "Áo Giáp", suit: "Club", rank: 6, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }];
  handleUseSkill(state, 1, "Trao Bào", 2, "eq_armor");
  assert.equal(state.phase, "AWAIT_TRAO_BAO_EQUIP");
  handleRespondAction(state, 2, false, null);
  assert.equal(p2.hp, 3, "Target should heal even when declining to equip");
  assert.ok(p2.hand.some(c => c.id === "eq_armor"), "Target should have card in hand when declining to equip");
  assert.ok(!p2.equipments.some(e => e.id === "eq_armor"), "Target should NOT have armor equipped");

  // Test Trao Bào with equipped item (equipped on caster)
  p2.hp = 2;
  p1.equipments = [{ id: "eq_shield", name: "Bạch Ngân Giáp", suit: "Spade", rank: 2, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }];
  const resEquippedOffer = handleUseSkill(state, 1, "Trao Bào", 2, "eq_shield");
  assert.ok(resEquippedOffer.success, "Trao Bào should offer equipped item successfully");
  assert.equal(p1.equipments.length, 0, "Caster equipments should no longer contain offered item");
  handleRespondAction(state, 2, true, null);
  assert.ok(p2.equipments.some(e => e.id === "eq_shield"), "Target should receive and equip the equipped armor");
  assert.equal(p2.hp, 3, "Target should heal from receiving equipped armor");

  // Test Trao Bào with LOCAL_EQUIP_ fallback
  p2.hp = 2;
  p1.equipments = [{ id: "weapon_bow", name: "Cung", suit: "Heart", rank: 9, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.WEAPON }];
  const resFallbackOffer = handleUseSkill(state, 1, "Trao Bào", 2, "LOCAL_EQUIP_equipped_weapon");
  assert.ok(resFallbackOffer.success, "Trao Bào should offer equipped item by LOCAL_EQUIP_ fallback");
  assert.equal(p1.equipments.length, 0, "Caster equipments should be removed via fallback");
  handleRespondAction(state, 2, true, null);
  assert.ok(p2.equipments.some(e => e.id === "weapon_bow"), "Target should receive the fallback equipped weapon");

  console.log("✅ Trao Bào OK");
}

// 3. Test Nhiếp Chính (Dương Vân Nga - HERO_36)
{
  const state = initGame("test-nc", [
    { seat: 1, heroId: "HERO_1" },
    { seat: 2, heroId: "HERO_36" }, // DVN
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  const p1 = state.players[0];
  const p2 = state.players[1]; // DVN
  const p3 = state.players[2];
  const p4 = state.players[3];

  p2.hand = [{ id: "dvn_card", name: "Sách", suit: "Spade", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.SLASH }];
  p3.hand = [{ id: "opp_card", name: "Đao", suit: "Heart", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.SLASH }];
  p1.hp = 2; // p1 injured (2/4)
  p4.hp = 2; // p4 injured (2/4)

  // Player 1 takes damage -> triggers Nhiếp Chính prompt for DVN (seat 2)
  applyDamageToPlayer(state, 1, 1, "Test", "NORMAL", false);
  assert.equal(state.phase, "AWAIT_NHIEP_CHINH", "Should enter AWAIT_NHIEP_CHINH");
  assert.equal(state.waitingTargetSeat, 2, "DVN should be prompted");

  // DVN responds: picks her card (rank 9) and challenges seat 3
  const resDvn = handleRespondAction(state, 2, true, "dvn_card", null, null, 3);
  assert.ok(resDvn.success, "DVN challenge should succeed");
  assert.equal(state.phase, "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "Should enter AWAIT_NHIEP_CHINH_DUEL_OPPONENT");
  assert.equal(state.waitingTargetSeat, 3, "Seat 3 should be prompted for duel card");

  // Seat 3 reveals card (rank 8)
  const resOpp = handleRespondAction(state, 3, true, "opp_card");
  assert.ok(resOpp.success, "Opponent response should succeed");
  // Since both P1 and P4 are injured, DVN gets to choose who to heal!
  assert.equal(state.phase, "AWAIT_NHIEP_CHINH_HEAL", "Should enter AWAIT_NHIEP_CHINH_HEAL because >1 players injured");
  assert.equal(state.waitingTargetSeat, 2, "DVN should choose heal target");

  // DVN chooses P1 to heal
  const resHeal = handleRespondAction(state, 2, true, null, null, null, 1);
  assert.ok(resHeal.success, "Heal selection should succeed");
  assert.equal(p1.hp, 2, "P1 took 1 dmg (from 3 to 2) and healed 1 dmg back (was 1, now 2)");
  console.log("✅ Nhiếp Chính OK");
}

// 3b. Test Nhiếp Chính during AOE Giặc Tới (Regression test for activeCard preservation)
{
  const state = initGame("test-nc-aoe-decline", [
    { seat: 1, heroId: "HERO_36", generalName: "Dương Vân Nga" },
    { seat: 2, heroId: "HERO_1", generalName: "Tướng 2" },
    { seat: 3, heroId: "HERO_2", generalName: "Tướng 3" },
    { seat: 4, heroId: "HERO_3", generalName: "Tướng 4" }
  ]);
  const p1 = state.players[0];
  const p2 = state.players[1];
  const p3 = state.players[2];
  const p4 = state.players[3];
  // Hịch Nghĩa draws during damage. Keep this continuation fixture free of new nullification cards.
  state._deck = state._deck.filter(card=>card.subType !== CARD_SUBTYPES.FLAWLESS_DEFENSE);
  p1.hand = [
    { id: "c_gt", name: "Giặc Tới", category: CARD_CATEGORIES.TRICK, subType: CARD_SUBTYPES.BARBARIAN_INVASION, reqType: "SLASH", reqName: "Trảm" },
    { id: "c_dvn", name: "Bài DVN", rank: 9, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  p2.hand = [{ id: "c_slash2", name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  p3.hand = [{ id: "c_other3", name: "Đỡ", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }];
  p4.hand = [{ id: "c_slash4", name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }];
  state.turnSeat = 1;
  state.phase = "PLAY";

  // Seat 1 plays Giặc Tới
  handlePlayCard(state, 1, "c_gt");
  assert.equal(state.phase, "AWAIT_AOE");
  assert.equal(state.waitingTargetSeat, 2);

  // Seat 2 defends with Trảm
  const res2 = handleRespondAction(state, 2, true, "c_slash2");
  assert.ok(res2.success);
  assert.equal(state.phase, "AWAIT_AOE");
  assert.equal(state.waitingTargetSeat, 3);

  // Seat 3 does not defend (takes 1 dmg)
  const res3 = handleRespondAction(state, 3, false, null);
  assert.ok(res3.success);
  assert.equal(p3.hp, 3);
  // Nhiếp Chính prompt triggered for DVN (Seat 1)
  assert.equal(state.phase, "AWAIT_NHIEP_CHINH");
  assert.equal(state.waitingTargetSeat, 1);

  // DVN declines Nhiếp Chính
  const resDecline = handleRespondAction(state, 1, false, null);
  assert.ok(resDecline.success);

  // AOE must advance to Seat 4 with activeCard preserved!
  assert.equal(state.phase, "AWAIT_AOE", "Phase should resume to AWAIT_AOE");
  assert.equal(state.waitingTargetSeat, 4, "Next victim must be Seat 4");
  assert.equal(state.waitingReactionType, "SLASH", "Reaction must remain SLASH, not DODGE");
  assert.ok(state.activeCard, "activeCard must not be null");
  assert.equal(state.activeCard.cardName, "Giặc Tới");
  assert.equal(state.activeCard.casterSeat, 1, "casterSeat must be 1, not 0");
  assert.equal(state.activeCard.reqType, "SLASH");

  // Seat 4 defends with Trảm successfully
  const res4 = handleRespondAction(state, 4, true, "c_slash4");
  assert.ok(res4.success, "Seat 4 must be able to use Trảm");
  assert.equal(state.phase, "PLAY", "Turn returns to PLAY after AOE finishes");
  assert.equal(state.activeCard, null, "activeCard cleared after entire AOE finished");
  console.log("✅ Nhiếp Chính AOE Giặc Tới Regression OK");
}

// 4. Test Phá Tống (Lê Hoàn - HERO_35)
{
  const state = initGame("test-pt-slash", [
    { seat: 1, heroId: "HERO_35" }, // Lê Hoàn
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const p1 = state.players[0];
  const p2 = state.players[1];
  p2.hp = 4;
  p1.hand = [
    { id: "slash_card", name: "Trảm", suit: "Spade", rank: 10, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "cost_card", name: "Bánh Chưng", suit: "Heart", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH }
  ];

  const res = handlePlayCard(state, 1, "slash_card", 2, { phaTongCardId: "cost_card" });
  assert.ok(res.success, "Phá Tống slash should succeed");
  assert.equal(p1.hand.length, 0, "Both slash card and cost card should be consumed");
  // Target takes unavoidable damage directly, bypassing dodge phase
  assert.equal(p2.hp, 3, "P2 should take 1 damage directly");
  assert.notEqual(state.phase, "AWAIT_SLASH_DEFENSE", "Should NOT enter AWAIT_SLASH_DEFENSE");
  console.log("✅ Phá Tống OK");
}

// 5. Test Thu Phục (Đinh Bộ Lĩnh - HERO_30) via handleRespondAction
{
  const state = initGame("test-tp", [
    { seat: 1, heroId: "HERO_30" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "AWAIT_THU_PHUC";
  state.waitingTargetSeat = 1;
  state.pendingThuPhuc = {
    casterSeat: 1,
    targetSeat: 2,
    card: { id: "ex_nihilo", name: "Dụng Binh Như Thần", category: CARD_CATEGORIES.SCROLL, subType: CARD_SUBTYPES.EX_NIHILO },
    payload: {}
  };
  const p1 = state.players[0];
  const p2 = state.players[1];
  p1.hp = 2;
  p2.hp = 4;
  p2.hand = [{ id: "card_stolen", name: "Trảm", suit: "Club", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.SLASH }];
  const res = handleRespondAction(state, 1, true, null, null, null, 2);
  assert.ok(res.success, "Thu Phục should succeed");
  assert.ok(p1.hand.some(c => c.id === "card_stolen"), "P1 should have stolen card");
  assert.ok(!p2.hand.some(c => c.id === "card_stolen"), "P2 should have lost card");
  console.log("✅ Thu Phục OK");
}

// 6. Test Phò Tá (Đào Cam Mộc - HERO_38) via handleRespondAction
{
  const state = initGame("test-pt", [
    { seat: 1, heroId: "HERO_38" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "AWAIT_PHO_TA";
  state.waitingTargetSeat = 1;
  state.turnStart = { seat: 1 };
  const p1 = state.players[0];
  const p2 = state.players[1];
  p1.hand = [];
  p2.hand = [];
  const res = handleRespondAction(state, 1, true, null, null, null, 2);
  assert.ok(res.success, "Phò Tá should succeed");
  assert.equal(p2.hand.length, 2, "P2 should draw 2 cards");
  assert.equal(p1.hand.length, 1, "P1 should draw 1 card");
  console.log("✅ Phò Tá OK");
}

// 6.1. Test Mưu Định (Đào Cam Mộc - HERO_38) interactive flow
{
  const state = initGame("test-md", [
    { seat: 1, heroId: "HERO_38" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const card1 = { id: "test_c1", name: "Đào", suit: "Heart", rank: 12, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.PEACH };
  const card2 = { id: "test_c2", name: "Trảm", suit: "Spade", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL };
  state._deck = [card2, card1];

  const resPrompt = handleUseSkill(state, 1, "Mưu Định", 0);
  assert.ok(resPrompt.success, "Mưu Định trigger should succeed");
  assert.equal(state.phase, "AWAIT_MUU_DINH_CHOICE", "Phase should be AWAIT_MUU_DINH_CHOICE");
  assert.equal(state.waitingTargetSeat, 1, "Waiting target seat should be 1");
  assert.equal(state.pendingMuuDinh.cards.length, 2, "Should peek 2 cards");

  const p2HandBefore = state.players[1].hand.length;
  const resRespond = handleRespondAction(state, 1, true, "test_c1", null, null, 2);
  assert.ok(resRespond.success, "Mưu Định respond should succeed");
  assert.equal(state.phase, "PLAY", "Phase should return to PLAY");
  assert.equal(state.players[1].hand.length, p2HandBefore + 1, "Seat 2 should receive chosen card");
  assert.ok(state.players[1].hand.some(c => c.id === "test_c1"), "Seat 2 should receive Đào");
  assert.equal(state._deck[state._deck.length - 1].id, "test_c2", "Remaining card should be put back on top of deck");
  console.log("✅ Mưu Định OK");
}

// 7. Test Trấn Thủ (Phạm Hạp - HERO_34) via handleRespondAction
{
  const state = initGame("test-tt", [
    { seat: 1, heroId: "HERO_1" },
    { seat: 2, heroId: "HERO_34" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "AWAIT_SLASH_DEFENSE";
  state.waitingTargetSeat = 2;
  state.activeCard = { casterSeat: 1, targetSeat: 2, cardId: "slash_1", cardName: "Trảm" };
  const p2 = state.players[1];
  p2.equipments = [{ id: "armor_1", name: "Áo Giáp", suit: "Spade", rank: 2, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }];
  const res = handleRespondAction(state, 2, true, "armor_1");
  assert.ok(res.success, "Trấn Thủ should succeed");
  assert.equal(p2.equipments.length, 0, "Equipment should be discarded");
  console.log("✅ Trấn Thủ OK");
}

// 8. Test Thân Chinh (Lý Phật Mã - HERO_40): Trảm gây sát thương -> được Trảm lần 2
{
  const state = initGame("test-tc-lpm", [
    { seat: 1, heroId: "HERO_40" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const p1 = state.players[0];
  const p2 = state.players[1];
  p1.hand = [
    { id: "slash_1", name: "Trảm", suit: "Spade", rank: 5, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "slash_2", name: "Trảm", suit: "Heart", rank: 6, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL }
  ];
  p2.hp = 3;
  p2.hand = []; // no dodge

  // First Slash
  const play1 = handlePlayCard(state, 1, "slash_1", 2);
  assert.ok(play1.success, "First slash should succeed");
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE", "Waiting for dodge");
  
  // Target cannot dodge -> pass
  const pass1 = handleRespondAction(state, 2, false);
  assert.ok(pass1.success, "Dodge pass should succeed");
  assert.equal(p2.hp, 2, "Target took 1 damage");
  assert.equal(p1.extraSlashLimit, 1, "Lý Phật Mã should gain 1 extra slash limit from Thân Chinh");
  assert.equal(state.slashesUsedThisTurn, 1, "1 slash used this turn");

  // Second Slash (allowed because extraSlashLimit == 1)
  const play2 = handlePlayCard(state, 1, "slash_2", 2);
  assert.ok(play2.success, "Second slash must be allowed via Thân Chinh!");
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE", "Second slash waiting for dodge");
  console.log("✅ Thân Chinh (Lý Phật Mã - Trảm lần 2) OK");
}

// 8b. Test Thân Chinh (Lý Phật Mã - HERO_40): Bất kỳ lá bài nào trên tay dùng như Trảm thường + phản ứng Huyết Chiến / Giặc Tới
{
  const state = initGame("test-tc-lpm-convert", [
    { seat: 1, heroId: "HERO_40" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const p1 = state.players[0];
  const p2 = state.players[1];
  p1.hand = [
    { id: "scroll_tc", name: "Hủ Rượu", suit: "Heart", rank: 7, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.WINE },
    { id: "dodge_tc", name: "Đỡ", suit: "Diamond", rank: 4, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE }
  ];
  p1.equipments = [
    { id: "eq_tc", name: "Áo Bào Hoàng Tộc", suit: "Spade", rank: 2, category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR }
  ];
  p2.hp = 4;
  p2.hand = [];

  // Equipped card must NOT be allowed for Thân Chinh (only hand cards)
  const eqRes = handleUseSkill(state, 1, "Thân Chinh", 2, "eq_tc");
  assert.ok(eqRes.error, "Equipped card must not be usable as Slash via Thân Chinh");

  // Play non-Slash hand card via Thân Chinh skill -> NORMAL Slash
  const wineAsSlash = handleUseSkill(state, 1, "Thân Chinh", 2, "scroll_tc");
  assert.ok(wineAsSlash.success, `Expected Thân Chinh conversion to succeed, got ${wineAsSlash.error}`);
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  assert.equal(state.activeCard.damageElement, "NORMAL", "Converted Slash via Thân Chinh is NORMAL element");
  const resp = handleRespondAction(state, 2, false);
  assert.ok(resp.success);
  assert.equal(p2.hp, 3);
  assert.equal(p1.extraSlashLimit, 1, "Converted Slash damage also grants Thân Chinh bonus Slash");

  // Direct Đỡ card on hand via handlePlayCard also works as NORMAL Slash
  const dodgeAsSlash = handlePlayCard(state, 1, "dodge_tc", 2);
  assert.ok(dodgeAsSlash.success, "Playing Đỡ directly as Lý Phật Mã should convert via Thân Chinh");
  assert.equal(state.phase, "AWAIT_SLASH_DEFENSE");
  handleRespondAction(state, 2, false);
  assert.equal(p2.hp, 2);

  // Duel reaction with non-Slash hand card
  state.phase = "PLAY";
  state.turnSeat = 2;
  for (const p of state.players) p.hand = [];
  p1.hand = [{ id: "eq_hand_tc", name: "Vườn Không Nhà Trống", suit: "Club", rank: 6, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.DISMANTLE }];
  p2.hand = [{ id: "duel_p2", name: "Huyết Chiến", suit: "Spade", rank: 1, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE }];
  const dPlay = handlePlayCard(state, 2, "duel_p2", 1);
  assert.ok(dPlay.success);
  assert.equal(state.phase, "AWAIT_DUEL");
  const dResp = handleRespondAction(state, 1, true, "eq_hand_tc");
  assert.ok(dResp.success, "Lý Phật Mã can answer Duel using any hand card via Thân Chinh");
  assert.equal(state.waitingTargetSeat, 2);
  console.log("✅ Thân Chinh (Lý Phật Mã - mọi lá trên tay như Trảm thường) OK");
}

// 9. Test Trác Lạc (Lê Long Đĩnh - HERO_37)
{
  const state = initGame("test-tl-lld", [
    { seat: 1, heroId: "HERO_37" },
    { seat: 2, heroId: "HERO_1" },
    { seat: 3, heroId: "HERO_2" },
    { seat: 4, heroId: "HERO_3" }
  ]);
  state.phase = "PLAY";
  state.turnSeat = 1;
  const p1 = state.players[0];
  p1.hp = 2; // <= 2 Máu qualifies for Trác Lạc
  p1.hand = [
    { id: "black_c1", name: "Trảm Thường", suit: "Spade", rank: 8, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL },
    { id: "black_c2", name: "Huyết Chiến", suit: "Spade", rank: 1, category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE }
  ];

  // Test 9a: Dùng lá Đen làm Rượu khi HP <= 2
  const resWine = handleUseSkill(state, 1, "Trác Lạc", 0, "black_c1");
  assert.ok(resWine.success, "Trác Lạc wine use should succeed");
  assert.equal(p1.isWineBuffActive, true, "Wine buff should be active");
  assert.equal(p1.wineBonusDamage, 1, "Bạo Nộ bonus damage should be 1");

  // Test 9b: Cận tử dùng lá Đen làm Rượu tự cứu
  p1.hp = 0;
  state.phase = "AWAIT_NEAR_DEATH";
  state.nearDeathVictimSeat = 1;
  state.waitingTargetSeat = 1;
  const resRescue = handleRespondAction(state, 1, true, "black_c2");
  assert.ok(resRescue.success, "Trác Lạc self rescue with black card should succeed");
  assert.equal(p1.hp, 1, "Should be saved to 1 HP");
  console.log("✅ Trác Lạc (Lê Long Đĩnh) OK");
}


for (const firstHitIsSlash of [false, true]) {
  const state = initGame("phat-cham", [40, 1, 1, 1].map((id, i) => ({ seat: i + 1, heroId: "HERO_" + id })));
  const [caster, target] = state.players;
  caster.hp = 2;
  target.hp = target.maxHp = 8;
  state.turnSeat = target.seat;
  state.phase = "PLAY";
  applyDamageToPlayer(state, target.seat, 2, "Huyết Chiến", "NORMAL", false, { attackerSeat: caster.seat });
  assert.equal(caster.hp, 2);
  state.turnSeat = caster.seat;
  state.turnStart = { skipDraw: false };
  applyDamageToPlayer(state, target.seat, 1, "Đại Hồng Thủy", "WATER", false, { attackerSeat: caster.seat });
  assert.equal(caster.playPhaseDamageDealt || 0, 0);
  state.turnStart = null;
  applyDamageToPlayer(state, target.seat, 1, firstHitIsSlash ? "Trảm" : "Huyết Chiến", "NORMAL", firstHitIsSlash);
  assert.equal(caster.hp, 2);
  applyDamageToPlayer(state, target.seat, 1, "Giặc Tới");
  assert.equal(caster.hp, 3);
  applyDamageToPlayer(state, target.seat, 1, "Giặc Tới");
  assert.equal(caster.hp, 3);
}

for (const give of [true, false]) {
  const state = initGame("than-chinh-duel", [35, 1, 1, 1].map((id, i) => ({ seat: i + 1, heroId: "HERO_" + id })));
  const [caster, target] = state.players;
  for (const p of state.players) p.hand = [];
  state.turnSeat = caster.seat;
  state.phase = "PLAY";
  target.hp = 4;
  target.hand = [{ id: "gift", suit: "Heart", subType: CARD_SUBTYPES.DODGE }];
  caster.hand = [{ id: "duel", name: "Huyết Chiến", suit: "Spade", category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.BLOOD_BATTLE }];
  assert.equal(handlePlayCard(state, caster.seat, "duel", target.seat).success, true);
  assert.equal(state.phase, "AWAIT_DUEL");
  assert.equal(handleRespondAction(state, target.seat, false, null).success, true);
  assert.equal(state.phase, "AWAIT_THAN_CHINH_LE_HOAN");
  assert.ok(handleRespondAction(state, target.seat, true, "absent").error);
  assert.equal(handleRespondAction(state, target.seat, give, give ? "gift" : null).success, true);
  assert.equal(target.hp, give ? 3 : 2);
  assert.equal(caster.hand.some(card => card.id === "gift"), give);
  assert.equal(state.duelTargetSeat, 0);
  assert.equal(state.phase, "PLAY");
}
console.log("🎉 All heroes 29-40 skill unit tests passed!");
