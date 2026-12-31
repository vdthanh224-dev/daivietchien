import assert from "node:assert/strict";
import {
  initGame,
  hydrateGameState,
  sanitizeGameStateForClient,
  handlePlayCard,
  handleRespondAction,
  handleEndTurn,
  handleDiscardCards,
  applyDamageToPlayer,
  getHandLimit
} from "./functions/game-engine/src/gameEngine.js";
import {
  RULES_VERSION_400,
  RULES_VERSION_LEGACY,
  MIENG_TRAU_SLASH_BONUS,
  HEAL_AMOUNT_400,
  AO_BAO_MAX_BLOCK_400,
  GIAP_DONG_WATER_TRUE_DAMAGE,
  calcBaseDamage,
  applyIntelligenceAndFloor,
  applyAoBaoBlock,
  applySoldierLoss,
  calcSoldiersToDeploy,
  calcHandLimit400,
  calcPoliticsDraw,
  calcAntiStallDamage,
  getHeroStats400ByName
} from "./functions/game-engine/src/rules400.js";
import { CARD_CATEGORIES, CARD_SUBTYPES, createCard } from "./functions/game-engine/src/deck.js";

function makeBasePlayers(heroes = ["HERO_1", "HERO_53", "HERO_37", "HERO_47"]) {
  // HERO_1 Cao Lỗ, HERO_53 Trần Quốc Tuấn, HERO_37 Lê Long Đĩnh, HERO_47 Lý Thường Kiệt
  return heroes.map((heroId, i) => ({
    seat: i + 1,
    userId: `u${i + 1}`,
    heroId,
    isAI: false,
    teamId: i === 0 || i === 3 ? "DRAGON" : "PHOENIX"
  }));
}

function make400Match(players = makeBasePlayers(), opts = {}) {
  const s = initGame("test-400", players, "2v2", opts);
  assert.equal(s.rulesVersion, RULES_VERSION_400);
  // Keep deterministic tests free of surprise politics draws unless explicitly tested.
  s._rng = () => 0.999;
  for (const p of s.players) {
    p.hand = [];
    p.equipments = [];
    p.judgements = [];
    p.isChained = false;
  }
  s.turnSeat = 1;
  s.phase = "PLAY";
  s.waitingTargetSeat = 0;
  s.waitingReactionType = "NONE";
  s.slashesUsedThisTurn = 0;
  return s;
}

// 1. Hero stats & Lê Long Đĩnh 334/408
{
  const lld = getHeroStats400ByName("Lê Long Đĩnh");
  assert.equal(lld.tuoiTho, 24);
  assert.equal(lld.maxHp, 408);
  assert.equal(lld.startingHp, 334);
  assert.equal(lld.voLuc, 72);
  assert.equal(lld.triLuc, 58);
  assert.equal(lld.chinhTri, 35);
  assert.equal(lld.thongSoai, 68);

  const thd = getHeroStats400ByName("Trần Hưng Đạo");
  const tqt = getHeroStats400ByName("Trần Quốc Tuấn");
  assert.deepEqual(thd, tqt);

  const s = make400Match();
  const p3 = s.players.find((p) => p.seat === 3);
  assert.equal(p3.maxHp, 408);
  assert.equal(p3.hp, 334);
  assert.equal(p3.soldiers, 68);
  assert.equal(p3.tempSoldiers, 0);
  assert.equal(p3.soldierLossRemainder, 0);
  assert.equal(p3.aoBaoCharges, AO_BAO_MAX_BLOCK_400);
  console.log("PASS 1: Hero stats & Le Long Dinh 334/408");
}

// 2. Pure formula checks
{
  assert.equal(calcBaseDamage("SLASH", 80), 200);
  assert.equal(calcBaseDamage("SLASH", undefined), 175); // fallback Vo = 70
  assert.equal(calcBaseDamage("AOE", 80), 200);
  assert.equal(calcBaseDamage("DUEL", 80), 200);
  assert.equal(calcBaseDamage("THUY_TRIEU_RUT", 80), 200);
  assert.equal(calcBaseDamage("BAI_COC", 80), 200);
  assert.equal(calcBaseDamage("DAI_HONG_THUY", 80), 600);
  assert.equal(Math.round(calcBaseDamage("KHO_NHUC_KE", 120)), 175);
  assert.equal(calcBaseDamage("SKILL", 100, { flatDamage: 40 }), 40);
  assert.equal(calcBaseDamage("SOLDIER", 100, { soldiersSent: 10, bonus: 15 }), 95);

  // Intelligence reduction + floors (10 slash, 1 other non-zero)
  assert.equal(applyIntelligenceAndFloor(200, 100, true), 100);
  assert.equal(applyIntelligenceAndFloor(15, 200, true), 10);
  assert.equal(applyIntelligenceAndFloor(5, 900, false), 1);
  assert.equal(applyIntelligenceAndFloor(0, 50, true), 0);

  // Ao Bao cumulative 100 block
  const b1 = applyAoBaoBlock(60, 100);
  assert.deepEqual(b1, { damageToHp: 0, blocked: 60, remaining: 40, expired: false });
  const b2 = applyAoBaoBlock(70, b1.remaining);
  assert.deepEqual(b2, { damageToHp: 30, blocked: 40, remaining: 0, expired: true });

  // Soldier loss: every 30 dmg -> 1 soldier, real before temp, keep remainder
  const pl = { soldiers: 2, tempSoldiers: 3, soldierLossRemainder: 0 };
  const l1 = applySoldierLoss(pl, 55); // loses 1 real, rem 25
  assert.deepEqual(l1, { soldiersLost: 1, realLost: 1, tempLost: 0, remainder: 25 });
  assert.equal(pl.soldiers, 1);
  assert.equal(pl.tempSoldiers, 3);
  const l2 = applySoldierLoss(pl, 40); // total 65 -> loses 1 real + 1 temp, rem 5
  assert.deepEqual(l2, { soldiersLost: 2, realLost: 1, tempLost: 1, remainder: 5 });
  assert.equal(pl.soldiers, 0);
  assert.equal(pl.tempSoldiers, 2);

  // Deploy formula: min(T, max(5, ceil(T * 0.1)))
  assert.deepEqual(calcSoldiersToDeploy(3, 1), { total: 4, deploy: 4, realUsed: 3, tempUsed: 1 });
  assert.deepEqual(calcSoldiersToDeploy(30, 10), { total: 40, deploy: 5, realUsed: 5, tempUsed: 0 });
  assert.deepEqual(calcSoldiersToDeploy(2, 60), { total: 62, deploy: 7, realUsed: 2, tempUsed: 5 });

  // Hand limit NO floor at 1
  assert.equal(calcHandLimit400(408, 0), 5);
  assert.equal(calcHandLimit400(99, 0), 1);
  assert.equal(calcHandLimit400(150, -3), -1);

  // Politics
  assert.deepEqual(calcPoliticsDraw(60, 60, () => 0), { winner: "NONE", diff: 0, chance: 0, drew: false });
  assert.equal(calcPoliticsDraw(90, 50, () => 0.39).drew, true);
  assert.equal(calcPoliticsDraw(90, 50, () => 0.40).drew, false);

  // Anti-stall
  assert.equal(calcAntiStallDamage(12, 0), 0);
  assert.equal(calcAntiStallDamage(13, 13), 20);
  assert.equal(calcAntiStallDamage(14, 13), 30);
  assert.equal(calcAntiStallDamage(15, 13), 40);
  console.log("PASS 2: Pure 400-HP math formulas");
}

// 3. Slash + Miếng Trầu (+87.5) + Trí + Áo Bào 100 cumulative + soldier loss
{
  const s = make400Match();
  const attacker = s.players[0]; // Cao Lỗ Vo=75
  const victim = s.players[1];   // Trần Quốc Tuấn Tri=92, soldiers=98
  victim.equipments.push(createCard("D80_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 1, CARD_CATEGORIES.EQUIPMENT, CARD_SUBTYPES.ARMOR, ""));
  victim.aoBaoCharges = 100;
  victim.hp = 492;
  attacker.hand.push(createCard("HR1", "Hủ Rượu", "Club", 5, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.WINE, ""));
  attacker.hand.push(createCard("TN1", "Trảm", "Spade", 5, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""));

  let r = handlePlayCard(s, 1, "HR1", 0);
  assert.equal(r.success, true);
  assert.equal(attacker.isWineBuffActive, true);

  r = handlePlayCard(s, 1, "TN1", 2);
  assert.equal(r.success, true);
  assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
  r = handleRespondAction(s, 2, false, null);
  assert.equal(r.success, true);
  // preInt = 2.5*75 + 87.5 = 275; floor(275 * 100 / 192) = 143; Ao Bao blocks 100 & breaks -> 43 to HP!
  assert.equal(victim.aoBaoCharges, 0);
  assert.equal(victim.equipments.length, 0);
  assert.equal(victim.hp, 492 - 43);
  assert.equal(victim.soldiers, 97); // 43 dmg -> 1 soldier lost, 13 remainder
  assert.equal(victim.soldierLossRemainder, 13);
  console.log("PASS 3: Tram + Mieng Trau (+87.5) + Tri + Ao Bao 100 + Soldier loss");
}

// 4. Giáp Đồng Sơn Ngự Chúng: +90 true Water damage & blocks AOE
{
  const s = make400Match();
  const caster = s.players[0]; // Vo=75
  const victim = s.players[1]; // Tri=92
  victim.equipments.push(createCard("D80_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Club", 9, CARD_CATEGORIES.EQUIPMENT, CARD_SUBTYPES.ARMOR, ""));
  victim.hp = 400;
  victim.soldiers = 50;
  victim.soldierLossRemainder = 0;

  // Test Water damage directly: preInt=100 -> Tri floor(10000/192)=52 -> HP -52 (1 soldier lost, rem 22) -> +90 true dmg (NO soldier loss!) -> 258
  const res = applyDamageToPlayer(s, 2, 100, "Trảm - Thủy", "WATER", true, { attackerSeat: 1 });
  assert.equal(res.finalDamage, 52);
  assert.equal(res.giapDongWaterPenalty, GIAP_DONG_WATER_TRUE_DAMAGE);
  assert.equal(victim.hp, 400 - 52 - 90);
  assert.equal(victim.soldiers, 49);
  assert.equal(victim.soldierLossRemainder, 22);

  // Test Giáp Đồng blocks AOE
  s.players[2].hp = 400;
  caster.hand.push(createCard("AOE1", "Mưa Tên Liên Châu", "Heart", 5, CARD_CATEGORIES.INSTANT_SCROLL, CARD_SUBTYPES.ARROW_RAIN, ""));
  handlePlayCard(s, 1, "AOE1", 0);
  // Victim seat 2 has Giáp Đồng so queue skips straight to seat 3!
  assert.equal(s.waitingTargetSeat, 3);
  console.log("PASS 4: Giap Dong +90 true Water dmg & blocks AOE");
}

// 5. Negative HP rescue (-120 + 70 = -50 still dying, -50 + 70 = +20 alive)
{
  const s = make400Match();
  const victim = s.players[1];
  victim.hp = 10;
  victim.hand.push(createCard("BC1", "Bánh Chưng", "Heart", 5, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.PEACH, ""));
  victim.hand.push(createCard("HR1", "Hủ Rượu", "Club", 5, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.WINE, ""));

  applyDamageToPlayer(s, 2, 130, "test", "NORMAL", false, { isTrueDamage: true, attackerSeat: 1 });
  assert.equal(victim.hp, -120);
  assert.equal(s.phase, "AWAIT_NEAR_DEATH");

  // Seat 1 passes
  handleRespondAction(s, 1, false, null);
  assert.equal(s.waitingTargetSeat, 2);

  // First rescue (+70): -120 -> -50, STILL dying!
  let r = handleRespondAction(s, 2, true, "BC1");
  assert.equal(r.success, true);
  assert.equal(victim.hp, -50);
  assert.equal(s.phase, "AWAIT_NEAR_DEATH");
  assert.equal(s.waitingTargetSeat, 2);

  // Second rescue (+70): -50 -> +20, exits near-death!
  r = handleRespondAction(s, 2, true, "HR1");
  assert.equal(r.success, true);
  assert.equal(victim.hp, 20);
  assert.equal(s.phase, "PLAY");
  console.log("PASS 5: Negative HP rescue (-120 + 70 = -50 -> +20)");
}

// 6. Xích Tâm Tỏa: CCW, independent Trí per victim, rescue-before-next, death doesn't stop chain
{
  const s = make400Match();
  // Seat 1 -> Seat 2 (Tri=92, chained, hp=10) -> Seat 3 (Tri=58, chained, hp=300) -> Seat 4 (Tri=88, unchained)
  // Order CCW from seat 2: seat 3 next.
  const p2 = s.players[1];
  const p3 = s.players[2];
  const p4 = s.players[3];
  p2.isChained = true; p2.hp = 50; p2.triLuc = 100;
  p3.isChained = true; p3.hp = 300; p3.triLuc = 0; // Tri=0 takes full preInt!
  p4.isChained = false; p4.hp = 300;
  // Deal 200 pre-Int Fire dmg to p2: p2 takes floor(200*100/200)=100 -> hp -50 -> near-death!
  applyDamageToPlayer(s, 2, 200, "Trảm - Hỏa", "FIRE", true, { attackerSeat: 1 });
  assert.equal(p2.hp, -50);
  assert.equal(s.phase, "AWAIT_NEAR_DEATH");
  // p3 MUST NOT have taken damage yet until p2's rescue loop finishes!
  assert.equal(p3.hp, 300);

  // Pass rescue around all 4 seats so p2 dies; chain MUST still hit p3 for full 200 (preInt, NOT p2's 100)!
  while (s.phase === "AWAIT_NEAR_DEATH") {
    handleRespondAction(s, s.waitingTargetSeat, false, null);
  }
  assert.equal(p2.isAlive, false);
  assert.equal(p3.hp, 100); // 300 - 200 = 100 (proves preIntDamage propagated, NOT post-Tri 100!)
  assert.equal(p3.isChained, false);
  console.log("PASS 6: Xich Tam Toa CCW, independent Tri, rescue-before-next, death continues chain");
}

// 7. Politics draw: single check on card play, no double check on Trảm damage, multi-target per pair
{
  const s = make400Match();
  const c = s.players[0]; // Cao Lỗ Chinh=50
  const v = s.players[1]; // Trần Quốc Tuấn Chinh=72 (diff 22)
  c.chinhTri = 90;
  v.chinhTri = 30;
  s._rng = () => 0.1; // Always passes when chance > 0.1
  // Put cards in deck so draw succeeds
  s._deck = [
    createCard("D1", "Trảm", "Spade", 5, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""),
    createCard("D2", "Trảm", "Spade", 6, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""),
    createCard("D3", "Trảm", "Spade", 7, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""),
    createCard("D4", "Trảm", "Spade", 8, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, "")
  ];
  c.hand.push(createCard("SL1", "Trảm", "Spade", 4, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""));
  handlePlayCard(s, 1, "SL1", 2);
  // Checked ONCE on card play (caster draws 1)
  assert.equal(c.hand.length, 1);
  // Resolving hit must NOT check politics again!
  handleRespondAction(s, 2, false, null);
  assert.equal(c.hand.length, 1);

  // Multi-target AOE checks every pair (seat1 vs 2,3,4 where caster Chinh=90 > all others -> draws 3!)
  c.hand = [createCard("MT1", "Mưa Tên Liên Châu", "Heart", 5, CARD_CATEGORIES.INSTANT_SCROLL, CARD_SUBTYPES.ARROW_RAIN, "")];
  s.players[2].chinhTri = 20;
  s.players[3].chinhTri = 20;
  handlePlayCard(s, 1, "MT1", 0);
  assert.equal(c.hand.length, 3);
  console.log("PASS 7: Politics single check on Tram & multi-target per pair");
}

// 8. Hand limit below 1 (no soft-lock!) + End-of-turn soldier attack range & skip
{
  const s = make400Match();
  const p1 = s.players[0]; // soldiers = 76 (Cao Lỗ) -> deploy max(5, ceil(7.6)) = 8
  const p2 = s.players[1]; // dist 1, Tri = 92
  const p3 = s.players[2]; // dist 2 (out of range 1!)
  p1.hp = 99; // base hand limit = 1 + floor(99/100) = 1
  p1.handLimitModifier = -3; // final limit = -2 (< 1!)
  assert.equal(getHandLimit(p1, s), -2);
  p1.hand.push(createCard("H1", "Trảm", "Spade", 5, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""));
  p1.hand.push(createCard("H2", "Trảm", "Spade", 6, CARD_CATEGORIES.BASIC, CARD_SUBTYPES.ATTACK_NORMAL, ""));
  let r = handleEndTurn(s, 1);
  assert.equal(r.success, true);
  assert.equal(s.phase, "DISCARD");
  r = handleDiscardCards(s, 1, ["H1", "H2"]);
  assert.equal(r.success, true);
  // Immediately enters AWAIT_SOLDIER_TARGET (no soft-lock when limit < 0!)
  assert.equal(s.phase, "AWAIT_SOLDIER_TARGET");
  assert.equal(s.soldierPending.deployed, 8);
  assert.ok(s.soldierPending.validTargets.includes(2));
  assert.ok(!s.soldierPending.validTargets.includes(3)); // dist 2 out of range!

  // Reject out-of-range enemy
  const bad = handleRespondAction(s, 1, true, null, null, null, 3);
  assert.ok(bad.error);

  // Skip soldier attack: soldiers STILL consumed, 0 damage!
  const beforeSoldiers = p1.soldiers;
  const beforeP2Hp = p2.hp;
  r = handleRespondAction(s, 1, false, null);
  assert.equal(r.success, true);
  assert.equal(p1.soldiers, beforeSoldiers - 8);
  assert.equal(p2.hp, beforeP2Hp);
  console.log("PASS 8: Hand limit < 1 + soldier attack range & skip consumption");
}

// 9. Anti-stall valve: 2nd shuffle & round 13, sequential true damage, NO ties
{
  const s = make400Match();
  s.players[0].hp = 15; // Dragon
  s.players[1].hp = 15; // Phoenix
  s.players[2].hp = 15; // Phoenix
  s.players[3].hp = 15; // Dragon
  // Put all seats to 0 soldiers so end turn advances cleanly
  for (const p of s.players) p.soldiers = 0;
  s.roundNumber = 13;
  s.turnSeat = 4; // ending seat 4 wraps to seat 1 -> triggers anti-stall!
  let r = handleEndTurn(s, 4);
  assert.equal(r.success, true);
  assert.equal(s.stallStartRound, 13);
  // Seat 1 is first CCW victim and took 20 true damage -> hp -5 -> near-death!
  assert.equal(s.players[0].hp, -5);
  assert.equal(s.phase, "AWAIT_NEAR_DEATH");
  // Seat 2 has NOT been damaged yet!
  assert.equal(s.players[1].hp, 15);
  // Kill remaining sequentially; game MUST finish with a single winning team (NO tie!)
  while (s.status !== "FINISHED") {
    handleRespondAction(s, s.waitingTargetSeat, false, null);
  }
  assert.equal(s.status, "FINISHED");
  assert.ok(["DRAGON", "PHOENIX"].includes(s.winningTeamId));
  console.log("PASS 9: Anti-stall valve sequential true damage, no tie -> winner:", s.winningTeamId);
}

// 10. Hydrate legacy 4-HP snapshot stays legacy-4hp, and sanitizeGameStateForClient exposes 400-HP fields
{
  const legacyState = initGame("leg-1", makeBasePlayers(), "2v2", { rulesVersion: RULES_VERSION_LEGACY });
  assert.equal(legacyState.rulesVersion, RULES_VERSION_LEGACY);
  assert.ok(legacyState.players[0].maxHp <= 5);
  const rawLegacy = JSON.parse(JSON.stringify(legacyState));
  delete rawLegacy.rulesVersion;
  const hydratedLegacy = hydrateGameState(rawLegacy, "leg-1");
  assert.equal(hydratedLegacy.rulesVersion, RULES_VERSION_LEGACY);

  const s400 = make400Match();
  s400.players[0].aoBaoCharges = 75;
  const clientView = sanitizeGameStateForClient(s400, 1);
  assert.equal(clientView.rulesVersion, RULES_VERSION_400);
  assert.equal(clientView.players[0].aoBaoCharges, 75);
  assert.equal(clientView.players[0].soldiers, s400.players[0].soldiers);
  assert.equal(clientView.players[0].voLuc, s400.players[0].voLuc);
  assert.equal(clientView.players[0].triLuc, s400.players[0].triLuc);
  assert.equal(clientView.players[0].chinhTri, s400.players[0].chinhTri);
  assert.equal(clientView.players[0].thongSoai, s400.players[0].thongSoai);
  console.log("PASS 10: Legacy hydration & sanitizeGameStateForClient 400-HP fields");
}

console.log("ALL_RULES_400_TESTS_PASS");
