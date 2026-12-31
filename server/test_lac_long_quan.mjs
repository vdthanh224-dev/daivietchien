import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  getHandLimit,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
  handleEndTurn,
  handleDiscardCards,
  applyDamageToPlayer,
  sanitizeGameStateForClient,
  handleAIReaction,
  executeFallbackReactionForSeat,
  continueTurnStart,
} from './functions/game-engine/src/gameEngine.js';
import { HEROES, HERO_ROSTER_100, heroHasSkill } from './functions/game-engine/src/heroes.js';
import { CARD_CATEGORIES, CARD_SUBTYPES } from './functions/game-engine/src/deck.js';
import { RULES_VERSION_400, GIAP_DONG_WATER_TRUE_DAMAGE, applyIntelligenceAndFloor, calcBaseDamage } from './functions/game-engine/src/rules400.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${name}`);
}

function card(id, name, subType, category = CARD_CATEGORIES.BASIC, suit = 'Spade', rank = 7, extra = {}) {
  return { id, name, subType, category, suit, rank, desc: name, ...extra };
}

function make2v2Players(seat1Hero = 'HERO_101', seat2Hero = 'HERO_106', seat3Hero = 'HERO_107', seat4Hero = 'HERO_105') {
  return [
    { seat: 1, userId: 'u1', heroId: seat1Hero, generalName: HEROES[seat1Hero].name, isAI: false },
    { seat: 2, userId: 'u2', heroId: seat2Hero, generalName: HEROES[seat2Hero].name, isAI: true },
    { seat: 3, userId: 'u3', heroId: seat3Hero, generalName: HEROES[seat3Hero].name, isAI: true },
    { seat: 4, userId: 'u4', heroId: seat4Hero, generalName: HEROES[seat4Hero].name, isAI: true },
  ];
}

// 1. Roster check: ONLY HERO_101 has runtime skills wired.
test('HERO_101..104 skills wired; other 96 remain empty', () => {
  assert.equal(HERO_ROSTER_100.length, 100);
  assert.deepEqual(HEROES.HERO_101.skills, ['BACH_VIET', 'DIET_YEU']);
  assert.deepEqual(HEROES.HERO_102.skills, ['TRAM_TRUNG', 'LEN_NUI']);
  assert.deepEqual(HEROES.HERO_103.skills, ['VAN_LANG', 'TRONG_DONG']);
  assert.deepEqual(HEROES.HERO_104.skills, ['DANG_NUI', 'TAN_VIEN']);
  for (const h of HERO_ROSTER_100) {
    if (!['HERO_101', 'HERO_102', 'HERO_103', 'HERO_104'].includes(h.heroId)) {
      assert.deepEqual(HEROES[h.heroId].skills, [], `${h.heroId} should still be deferred`);
    }
  }
});

// 2. Đặc tính: starting hand -1, draw -1 every 2 rounds, hand limit -2 (no floor at 1).
test('Đặc tính: starting hand -1 and R1 draw -1 (S1 starts with 3, S4 gets 4)', () => {
  const s = initGame('r_trait_1', make2v2Players('HERO_101', 'HERO_104', 'HERO_103', 'HERO_105'), '2v2', { rulesVersion: RULES_VERSION_400 });
  const p1 = s.players.find(p => p.seat === 1);
  const p2 = s.players.find(p => p.seat === 2);
  const p3 = s.players.find(p => p.seat === 3);
  const p4 = s.players.find(p => p.seat === 4);
  assert.equal(p1.hand.length, 3, 'LLQ S1: 4-1 opening + max(0, 1-1) R1 draw = 3');
  assert.equal(p2.hand.length, 4);
  assert.equal(p3.hand.length, 4);
  assert.equal(p4.hand.length, 5);
  assert.equal(p1.llqLastDrawPenaltyRound, 1);

  const s4 = initGame('r_trait_4', make2v2Players('HERO_103', 'HERO_104', 'HERO_105', 'HERO_101'), '2v2', { rulesVersion: RULES_VERSION_400 });
  assert.equal(s4.players.find(p => p.seat === 4).hand.length, 4, 'LLQ S4: 5-1 opening = 4');
});

test('Đặc tính: hand limit -2 with NO floor at 1', () => {
  const s = initGame('r_hl', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  llq.hp = 560;
  assert.equal(getHandLimit(llq, s), 4, '560 HP => 1 + 5 - 2 = 4');
  llq.hp = 350;
  assert.equal(getHandLimit(llq, s), 2, '350 HP => 1 + 3 - 2 = 2');
  llq.hp = 90;
  assert.equal(getHandLimit(llq, s), -1, '90 HP => 1 + 0 - 2 = -1 (no floor)');
  // Discard all when hand limit is negative
  llq.hand = [card('d1', 'Đỡ', CARD_SUBTYPES.DODGE), card('d2', 'Đỡ', CARD_SUBTYPES.DODGE)];
  s.phase = 'DISCARD';
  s.turnSeat = 1;
  s.waitingTargetSeat = 1;
  const res = handleDiscardCards(s, 1, ['d1', 'd2']);
  assert.equal(res.error, undefined);
  assert.equal(llq.hand.length, 0);
});

test('Đặc tính: every 2 rounds draw -1 (R1: -1, R2: 0, R3: -1, R4: 0)', () => {
  const s = initGame('r_draw2', make2v2Players('HERO_103', 'HERO_101', 'HERO_105', 'HERO_104'), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 2);
  assert.equal(llq.hand.length, 3);
  // Advance to S2 turn in R1 (draw 2 - 1 = 1)
  s.turnSeat = 1;
  s.phase = 'PLAY';
  s.players[0].hand = [];
  s.players[0].soldiers = 0;
  handleEndTurn(s, 1);
  assert.equal(s.roundNumber, 1);
  assert.equal(s.turnSeat, 2);
  assert.equal(llq.hand.length, 4, 'R1 draw: 2-1 = 1 => 3+1=4');

  // Skip to R2 S2 (full draw 2)
  for (const p of s.players) { p.hand = []; p.soldiers = 0; }
  s.roundNumber = 2;
  s.turnSeat = 1;
  s.phase = 'PLAY';
  handleEndTurn(s, 1);
  assert.equal(s.turnSeat, 2);
  assert.equal(llq.hand.length, 2, 'R2 draw: full 2');

  // Skip to R3 S2 (draw 2 - 1 = 1)
  for (const p of s.players) { p.hand = []; p.soldiers = 0; }
  s.roundNumber = 3;
  s.turnSeat = 1;
  s.phase = 'PLAY';
  handleEndTurn(s, 1);
  assert.equal(llq.hand.length, 1, 'R3 draw: 2-1 = 1');

  // Skip to R4 S2 (full draw 2)
  for (const p of s.players) { p.hand = []; p.soldiers = 0; }
  s.roundNumber = 4;
  s.turnSeat = 1;
  s.phase = 'PLAY';
  handleEndTurn(s, 1);
  assert.equal(llq.hand.length, 2, 'R4 draw: full 2');
});

// 3. Bách Việt passive: Water immunity (incl. Giáp Đồng +90 Water penalty).
test('Bách Việt passive: immune to ALL Water damage incl. Giáp Đồng, vulnerable to Fire/Normal', () => {
  const s = initGame('r_water', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  llq.equipments = [card('gd1', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
  const hp0 = llq.hp;
  const sol0 = llq.soldiers;
  const rem0 = llq.soldierLossRemainder;
  const r1 = applyDamageToPlayer(s, 1, 220, 'đòn Trảm Thủy', 'WATER', true, { attackerSeat: 2 });
  assert.equal(r1.finalDamage, 0);
  assert.equal(r1.immuneWater, true);
  assert.equal(llq.hp, hp0);
  assert.equal(llq.soldiers, sol0);
  assert.equal(llq.soldierLossRemainder, rem0);
  assert.equal(llq.llqLastDamagerSeat, 0, 'Immune damage must NOT record lastDamagerSeat');

  // True Water penalty blocked too
  const r2 = applyDamageToPlayer(s, 1, GIAP_DONG_WATER_TRUE_DAMAGE, 'phạt Thủy', 'WATER', false, { isTrueDamage: true, attackerSeat: 2 });
  assert.equal(r2.finalDamage, 0);
  assert.equal(llq.hp, hp0);

  // Fire damage still lands
  const r3 = applyDamageToPlayer(s, 1, 100, 'đòn Trảm Hỏa', 'FIRE', true, { attackerSeat: 2 });
  assert.ok(r3.finalDamage > 0);
  assert.equal(llq.hp, hp0 - r3.finalDamage);
  assert.equal(llq.llqLastDamagerSeat, 2, 'Non-water damage records llqLastDamagerSeat');
});

// 4. Bách Việt active: cost, cooldown, team & rawDist <= 2, +1 tempSoldier, expiry at next turn start.
test('Bách Việt active: marks allies in rawDist <= 2 even with +1 horse, cooldown 2r, expires next turn', () => {
  const s = initGame('r_bv_2v2', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  const enemy = s.players.find(p => p.seat === 2);
  ally.equipments = [card('h1', 'Chiến Mã +1', CARD_SUBTYPES.DEFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT, 'Heart', 5, { distMod: 1 })];
  llq.hand = [card('c1', 'Đỡ', CARD_SUBTYPES.DODGE), card('c2', 'Đỡ', CARD_SUBTYPES.DODGE)];

  const res = handleUseSkill(s, 1, 'Bách Việt', 0, 'c1');
  assert.equal(res.error, undefined);
  assert.equal(llq.hand.length, 1);
  assert.equal(llq.bachVietActive, true);
  assert.equal(llq.tempSoldiers, 1);
  assert.equal(ally.bachVietActive, true, 'Ally at rawDist 2 marked despite +1 horse');
  assert.equal(ally.tempSoldiers, 1);
  assert.equal(enemy.bachVietActive, false, 'Enemy must NOT be marked');

  // Cannot reuse in same round or next round
  assert.ok(handleUseSkill(s, 1, 'Bách Việt', 0, 'c2').error);
  s.roundNumber = 2;
  assert.ok(handleUseSkill(s, 1, 'Bách Việt', 0, 'c2').error);

  // Expiry at LLQ next turn start clears marks & unused temp soldiers
  for (const p of s.players) { p.hand = []; p.soldiers = 0; }
  s.roundNumber = 1;
  s.turnSeat = 4;
  s.phase = 'PLAY';
  handleEndTurn(s, 4);
  assert.equal(s.turnSeat, 1);
  assert.equal(llq.bachVietActive, false);
  assert.equal(llq.tempSoldiers, 0, 'Unused +1 temp soldier cleared at start of LLQ next turn');
  assert.equal(ally.bachVietActive, false);
  assert.equal(ally.tempSoldiers, 0);

  // Can reuse in Round 3
  llq.hand = [card('c3', 'Đỡ', CARD_SUBTYPES.DODGE)];
  s.phase = 'PLAY';
  assert.equal(s.roundNumber, 2);
  s.roundNumber = 3;
  const res3 = handleUseSkill(s, 1, 'Bách Việt', 0, 'c3');
  assert.equal(res3.error, undefined);
  assert.equal(llq.bachVietActive, true);
});

// 5. Bách Việt in 8-player / rawDist > 2 exclusion.
test('Bách Việt respects rawDist <= 2 in 5-player / dynasty mode', () => {
  const players = [
    { seat: 1, userId: 'u1', heroId: 'HERO_101', generalName: 'Lạc Long Quân', role: 'KING', isAI: false },
    { seat: 2, userId: 'u2', heroId: 'HERO_102', generalName: 'Âu Cơ', role: 'LOYALIST', isAI: true },
    { seat: 3, userId: 'u3', heroId: 'HERO_103', generalName: 'Hùng Vương', role: 'REBEL', isAI: true },
    { seat: 4, userId: 'u4', heroId: 'HERO_104', generalName: 'Sơn Tinh', role: 'LOYALIST', isAI: true },
    { seat: 5, userId: 'u5', heroId: 'HERO_105', generalName: 'Thủy Tinh', role: 'SPY', isAI: true },
    { seat: 6, userId: 'u6', heroId: 'HERO_106', generalName: 'Thánh Gióng', role: 'REBEL', isAI: true },
    { seat: 7, userId: 'u7', heroId: 'HERO_107', generalName: 'Chử Đồng Tử', role: 'REBEL', isAI: true },
    { seat: 8, userId: 'u8', heroId: 'HERO_108', generalName: 'Mai An Tiêm', role: 'LOYALIST', isAI: true },
  ];
  const s = initGame('r_bv_8p', players, 'dynasty_8', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  llq.hand = [card('c8', 'Đỡ', CARD_SUBTYPES.DODGE)];
  // Wait: S2 dist 1 (LOYALIST), S4 dist 3 (LOYALIST -> excluded!), S8 dist 1 (LOYALIST)
  const res = handleUseSkill(s, 1, 'Bách Việt', 0, 'c8');
  assert.equal(res.error, undefined);
  assert.equal(s.players.find(p => p.seat === 1).bachVietActive, true);
  assert.equal(s.players.find(p => p.seat === 2).bachVietActive, true);
  assert.equal(s.players.find(p => p.seat === 8).bachVietActive, true);
  assert.equal(s.players.find(p => p.seat === 4).bachVietActive, false, 'Ally at rawDist 3 must NOT be marked');
  assert.equal(s.players.find(p => p.seat === 3).bachVietActive, false, 'Rebel at rawDist 2 must NOT be marked');
});

// 6. Bách Việt +74 soldier damage against llqLastDamagerSeat only.
test('Bách Việt soldier attack adds +74 before Trí ONLY against llqLastDamagerSeat', () => {
  const s = initGame('r_sol_bv', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const enemy2 = s.players.find(p => p.seat === 2);
  const ally = s.players.find(p => p.seat === 3);
  const enemy4 = s.players.find(p => p.seat === 4);
  llq.hand = [card('bv1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  handleUseSkill(s, 1, 'Bách Việt', 0, 'bv1');
  // enemy2 damages LLQ
  applyDamageToPlayer(s, 1, 100, 'đòn Trảm', 'NORMAL', true, { attackerSeat: 2 });
  assert.equal(llq.llqLastDamagerSeat, 2);

  // Give ally range to reach both seat 2 and seat 4
  ally.equipments = [card('w1', 'Giáo', CARD_SUBTYPES.WEAPON, CARD_CATEGORIES.EQUIPMENT, 'Spade', 5, { range: 3 })];
  ally.hand = [];
  ally.soldiers = 10; // deploy = max(5, ceil(11*0.1)) = 5 (real 5)
  s.turnSeat = 3;
  s.phase = 'PLAY';
  const hp2Before = enemy2.hp;
  handleEndTurn(s, 3);
  assert.equal(s.phase, 'AWAIT_SOLDIER_TARGET');
  assert.equal(s.soldierPending.llqBonusTargetSeat, 2);
  assert.equal(s.soldierPending.llqBonusDamage, 74);
  // Attack enemy2 (last damager of LLQ)
  handleRespondAction(s, 3, true, null, null, null, 2);
  const expectedRaw = calcBaseDamage('SOLDIER', 0, { soldiersSent: 5, bonus: 74 }); // 40 + 74 = 114
  const expectedFinal = applyIntelligenceAndFloor(expectedRaw, enemy2.triLuc, false);
  assert.equal(enemy2.hp, hp2Before - expectedFinal, 'Expected +74 before Trí reduction');

  // Repeat targeting enemy4 (NOT last damager): +0 bonus
  s.phase = 'PLAY';
  s.turnSeat = 3;
  ally.bachVietActive = true;
  ally.bachVietSourceSeat = 1;
  ally.soldiers = 10;
  const hp4Before = enemy4.hp;
  handleEndTurn(s, 3);
  assert.equal(s.soldierPending.llqBonusTargetSeat, 2, 'Seat 2 is still LLQ last damager in range');
  handleRespondAction(s, 3, true, null, null, null, 4);
  const expectedRaw4 = calcBaseDamage('SOLDIER', 0, { soldiersSent: 5, bonus: 0 });
  const expectedFinal4 = applyIntelligenceAndFloor(expectedRaw4, enemy4.triLuc, false);
  assert.equal(enemy4.hp, hp4Before - expectedFinal4, 'Non-last-damager must receive +0');
});

// 7. Diệt Yêu: trigger on ally or self damaged, decline preserves cd, accept ignores range +69 no slash limit no Bãi Cọc, cooldown 2r, resumes ADVANCE_TURN.
test('Diệt Yêu: decline preserves CD; accept discards, ignores range, +69 dmg, no slash limit, no Bãi Cọc, resumes turn', () => {
  const s = initGame('r_dy', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const enemy2 = s.players.find(p => p.seat === 2);
  const ally = s.players.find(p => p.seat === 3);
  llq.hand = [card('bv1', 'Đỡ', CARD_SUBTYPES.DODGE), card('dy1', 'Đỡ', CARD_SUBTYPES.DODGE), card('dy2', 'Đỡ', CARD_SUBTYPES.DODGE)];
  // Pin Bãi Cọc Bạch Đằng on LLQ — Diệt Yêu MUST NOT trigger it!
  llq.judgements = [card('bc1', 'Bãi Cọc Bạch Đằng', CARD_SUBTYPES.BAI_COC_BACH_DANG, CARD_CATEGORIES.DELAYED_SCROLL)];
  handleUseSkill(s, 1, 'Bách Việt', 0, 'bv1');
  // Put +1 horse on enemy2 so dist > 1 with no weapon
  enemy2.equipments = [card('h2', 'Ngựa +1', CARD_SUBTYPES.DEFENSIVE_HORSE, CARD_CATEGORIES.EQUIPMENT, 'Heart', 4, { distMod: 1 })];
  enemy2.hand = [card('s2', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL)];
  s.turnSeat = 2;
  s.phase = 'PLAY';

  // Enemy2 slashes ally (marked Bách Việt)
  handlePlayCard(s, 2, 's2', 3);
  assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
  ally.hand = [];
  handleRespondAction(s, 3, false, null);
  assert.equal(s.phase, 'AWAIT_DIET_YEU', 'Diệt Yêu prompts when Bách Việt ally takes dmg');
  assert.equal(s.waitingTargetSeat, 1);

  // Decline preserves cooldown and card
  handleRespondAction(s, 1, false, null);
  assert.equal(llq.llqLastDietYeuRound, 0);
  assert.equal(llq.hand.length, 2);
  assert.equal(s.phase, 'PLAY');

  // Trigger again via enemy2 soldier attack (so pendingAfterUatKhi = ADVANCE_TURN!)
  enemy2.soldiers = 10;
  enemy2.hand = [];
  const hp2Before = enemy2.hp;
  handleEndTurn(s, 2);
  assert.equal(s.phase, 'AWAIT_SOLDIER_TARGET');
  handleRespondAction(s, 2, true, null, null, null, 3);
  assert.equal(s.phase, 'AWAIT_DIET_YEU', 'Diệt Yêu triggers from soldier dmg');

  // Accept discarding dy1 — ignores range, no slash limit consumed, +69 dmg, Bãi Cọc skipped!
  const slashesBefore = s.slashesUsedThisTurn;
  handleRespondAction(s, 1, true, 'dy1');
  assert.equal(llq.llqLastDietYeuRound, 1);
  assert.equal(llq.hand.some(c => c.id === 'dy1'), false, 'dy1 discarded');
  // Politics check (LLQ 95 vs ST 60 = 35% draw) may add 1 card on skill slash per Section 10.
  assert.ok(llq.hand.length === 1 || llq.hand.length === 2, `unexpected hand length ${llq.hand.length}`);
  assert.equal(s.slashesUsedThisTurn, slashesBefore, 'Diệt Yêu does not spend slash limit');
  assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
  assert.equal(s.waitingTargetSeat, 2);
  assert.equal(llq.judgements.length, 1, 'Bãi Cọc untouched (not triggered)');

  // Enemy2 takes the Diệt Yêu slash
  handleRespondAction(s, 2, false, null);
  const expectedDyDmg = applyIntelligenceAndFloor(2.5 * llq.voLuc + 69, enemy2.triLuc, true);
  assert.equal(enemy2.hp, hp2Before - expectedDyDmg, `Diệt Yêu should deal ${expectedDyDmg} (got ${hp2Before - enemy2.hp})`);
  assert.equal(s.turnSeat, 3, 'Must resume ADVANCE_TURN to seat 3 after soldier-triggered Diệt Yêu!');

  // Cooldown: in Round 1 or 2, Diệt Yêu must NOT trigger again
  s.roundNumber = 2;
  llq.bachVietActive = true;
  llq.bachVietSourceSeat = 1;
  applyDamageToPlayer(s, 1, 50, 'đòn test', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(s.phase, 'PLAY', 'Diệt Yêu on cooldown in round 2');

  // Round 3: ready again; AI fallback declines cleanly
  s.roundNumber = 3;
  llq.isAI = true;
  s.phase = 'PLAY';
  s.dietYeuQueue = [{ llqSeat: 1, attackerSeat: 2, victimSeat: 1 }];
  assert.equal(applyDamageToPlayer(s, 1, 50, 'đòn test R3', 'NORMAL', false, { attackerSeat: 2 }).finalDamage > 0, true);
  assert.equal(s.phase, 'AWAIT_DIET_YEU');
  const aiRes = handleAIReaction(s, 1);
  assert.equal(aiRes.error, undefined);
  assert.equal(llq.llqLastDietYeuRound, 3);
});

// 8. Serialization & hydration round-trip.
test('Sanitize, delta, and hydrate preserve all Lạc Long Quân fields', () => {
  const s = initGame('r_ser', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  llq.hand = [card('s1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  handleUseSkill(s, 1, 'Bách Việt', 0, 's1');
  llq.llqLastDamagerSeat = 2;
  llq.llqLastDietYeuRound = 1;

  const clientView = sanitizeGameStateForClient(s, 1);
  const p1View = clientView.players.find(p => p.seat === 1);
  assert.deepEqual(p1View.skills, ['BACH_VIET', 'DIET_YEU']);
  assert.equal(p1View.bachVietActive, true);
  assert.equal(p1View.bachVietSourceSeat, 1);
  assert.equal(p1View.llqLastDamagerSeat, 2);
  assert.equal(p1View.llqLastBachVietRound, 1);
  assert.equal(p1View.llqLastDietYeuRound, 1);
  assert.equal(p1View.effectiveHandLimit, 4);

  const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), 'r_ser');
  const hp1 = hydrated.players.find(p => p.seat === 1);
  assert.equal(hp1.bachVietActive, true);
  assert.equal(hp1.llqLastDamagerSeat, 2);
  assert.equal(hp1.llqLastBachVietRound, 1);
  assert.equal(hp1.llqLastDietYeuRound, 1);
  assert.equal(heroHasSkill(hp1, 'BACH_VIET'), true);
});

// 9. Fallback timeout declines AWAIT_DIET_YEU cleanly.
test('executeFallbackReactionForSeat declines AWAIT_DIET_YEU cleanly', () => {
  const s = initGame('r_fb', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  llq.hand = [card('fb1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  s.pendingDietYeu = { llqSeat: 1, attackerSeat: 2, victimSeat: 1 };
  s.phase = 'AWAIT_DIET_YEU';
  s.waitingTargetSeat = 1;
  s.waitingReactionType = 'DIET_YEU';
  const r = executeFallbackReactionForSeat(s, 1, llq);
  assert.equal(r.error, undefined);
  assert.equal(s.phase, 'PLAY');
  assert.equal(llq.llqLastDietYeuRound, 0);
});

// 12. Death of LLQ clears Bách Việt marks on teammates (after near-death rescue fails).
test('LLQ death clears Bách Việt marks and unused temp soldiers', () => {
  const s = initGame('r_death', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  for (const p of s.players) p.hand = [];
  llq.hand = [card('d1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  handleUseSkill(s, 1, 'Bách Việt', 0, 'd1');
  assert.equal(ally.bachVietActive, true);
  assert.equal(ally.tempSoldiers, 1);
  applyDamageToPlayer(s, 1, 9999, 'chết', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  let guard = 0;
  while (s.phase === 'AWAIT_NEAR_DEATH' && guard++ < 10) {
    handleRespondAction(s, s.waitingTargetSeat, false, null);
  }
  assert.equal(llq.isAlive, false);
  assert.equal(ally.bachVietActive, false);
  assert.equal(ally.tempSoldiers, 0);
});

// 13. Diệt Yêu blocked by Giáp Đồng still resumes ADVANCE_TURN cleanly.
test('Diệt Yêu blocked by Giáp Đồng resumes ADVANCE_TURN and sets 2r cooldown', () => {
  const s = initGame('r_dy_gd', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const enemy2 = s.players.find(p => p.seat === 2);
  llq.hand = [card('bv1', 'Đỡ', CARD_SUBTYPES.DODGE), card('dy1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  enemy2.equipments = [card('gd2', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
  handleUseSkill(s, 1, 'Bách Việt', 0, 'bv1');
  enemy2.soldiers = 10;
  enemy2.hand = [];
  s.turnSeat = 2;
  s.phase = 'PLAY';
  handleEndTurn(s, 2);
  assert.equal(s.phase, 'AWAIT_SOLDIER_TARGET');
  handleRespondAction(s, 2, true, null, null, null, 1);
  assert.equal(s.phase, 'AWAIT_DIET_YEU');
  handleRespondAction(s, 1, true, 'dy1');
  assert.equal(llq.llqLastDietYeuRound, 1);
  assert.equal(s.turnSeat, 3, 'Must resume ADVANCE_TURN after Giáp Đồng blocks Diệt Yêu');
});

// 14. Diệt Yêu triggers when LLQ self is marked and damaged, and respects 0-card guard.
test('Diệt Yêu triggers when marked LLQ himself is damaged; skipped cleanly if 0 cards', () => {
  const s = initGame('r_dy_self', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const enemy2 = s.players.find(p => p.seat === 2);
  llq.hand = [card('bv1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  handleUseSkill(s, 1, 'Bách Việt', 0, 'bv1');
  // 0 cards left -> no prompt
  applyDamageToPlayer(s, 1, 50, 'đòn test', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(s.phase, 'PLAY');
  // Give 1 card -> triggers prompt
  llq.hand = [card('dy_self', 'Đỡ', CARD_SUBTYPES.DODGE)];
  applyDamageToPlayer(s, 1, 50, 'đòn test 2', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(s.phase, 'AWAIT_DIET_YEU');
  assert.equal(s.pendingDietYeu.victimSeat, 1);
  assert.equal(s.pendingDietYeu.attackerSeat, 2);
});

// 15. Xích Tâm Tỏa Water damage does NOT hurt or propagate through LLQ.
test('Bách Việt passive: immune to Water chain spread & no HP/soldier loss', () => {
  const s = initGame('r_chain_water', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const enemy2 = s.players.find(p => p.seat === 2);
  llq.isChained = true;
  enemy2.isChained = true;
  const hp1 = llq.hp;
  const r = applyDamageToPlayer(s, 1, 150, 'Thủy Triều Rút', 'WATER', false, { attackerSeat: 4 });
  assert.equal(r.finalDamage, 0);
  assert.equal(llq.hp, hp1);
  assert.equal(llq.soldierLossRemainder, 0);
  assert.equal(llq.isChained, true, 'Immune Water hit does not unchain or spread');
});

// 16. Full Trảm - Thủy flow via handlePlayCard + handleRespondAction(false) exits AWAIT_SLASH_DEFENSE cleanly.
test('Bách Việt passive: Trảm - Thủy declined exits AWAIT_SLASH_DEFENSE cleanly with 0 damage', () => {
  const s = initGame('r_tram_thuy_flow', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const llq = s.players.find(p => p.seat === 1);
  const enemy4 = s.players.find(p => p.seat === 4);
  const hp1 = llq.hp;
  const sol1 = llq.soldiers;
  enemy4.hand = [card('tt_4', 'Trảm Thủy', CARD_SUBTYPES.ATTACK_WATER, CARD_CATEGORIES.BASIC, 'Spade', 6, { element: 'WATER' })];
  s.turnSeat = 4;
  s.phase = 'PLAY';
  const playRes = handlePlayCard(s, 4, 'tt_4', 1);
  assert.equal(playRes.error, undefined);
  assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
  assert.equal(s.waitingTargetSeat, 1);
  const respRes = handleRespondAction(s, 1, false, null);
  assert.equal(respRes.error, undefined);
  assert.equal(s.phase, 'PLAY', 'Must exit AWAIT_SLASH_DEFENSE after immune Trảm Thủy!');
  assert.equal(s.waitingTargetSeat, 0);
  assert.equal(llq.hp, hp1);
  assert.equal(llq.soldiers, sol1);
  assert.equal(llq.llqLastDamagerSeat, 0);
});

console.log(`\nALL_LAC_LONG_QUAN_TESTS_PASS (${passed}/${passed})`);
