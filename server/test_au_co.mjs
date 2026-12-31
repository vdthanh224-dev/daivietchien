import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  getDistance,
  getHandLimit,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
  handleEndTurn,
  applyDamageToPlayer,
  sanitizeGameStateForClient,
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

function card(id, name, subType, category = CARD_CATEGORIES.BASIC, suit = 'Heart', rank = 7, extra = {}) {
  return { id, name, subType, category, suit, rank, desc: name, ...extra };
}

function make2v2Players(s1 = 'HERO_102', s2 = 'HERO_106', s3 = 'HERO_107', s4 = 'HERO_105') {
  return [
    { seat: 1, userId: 'u1', heroId: s1, generalName: HEROES[s1].name, isAI: false },
    { seat: 2, userId: 'u2', heroId: s2, generalName: HEROES[s2].name, isAI: true },
    { seat: 3, userId: 'u3', heroId: s3, generalName: HEROES[s3].name, isAI: true },
    { seat: 4, userId: 'u4', heroId: s4, generalName: HEROES[s4].name, isAI: true },
  ];
}

test('HERO_101..104 have runtime skills; other 96 remain empty', () => {
  assert.equal(HERO_ROSTER_100.length, 100);
  assert.deepEqual(HEROES.HERO_101.skills, ['BACH_VIET', 'DIET_YEU']);
  assert.deepEqual(HEROES.HERO_102.skills, ['TRAM_TRUNG', 'LEN_NUI']);
  assert.deepEqual(HEROES.HERO_103.skills, ['VAN_LANG', 'TRONG_DONG']);
  assert.deepEqual(HEROES.HERO_104.skills, ['DANG_NUI', 'TAN_VIEN']);
  for (const h of HERO_ROSTER_100) {
    if (!['HERO_101', 'HERO_102', 'HERO_103', 'HERO_104'].includes(h.heroId)) {
      assert.deepEqual(HEROES[h.heroId].skills, [], `${h.heroId} should stay empty`);
    }
  }
});

test('Đặc tính: opening hand +1 and starts with 29 Eggs, 0 Hatched, not Awakened', () => {
  const s = initGame('ac_init', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  assert.equal(ac.hand.length, 6, 'S1 Âu Cơ: 4+1 opening + 1 R1 draw = 6');
  assert.equal(ac.auCoEggs, 29);
  assert.equal(ac.auCoHatched, 0);
  assert.equal(ac.auCoAwakened, false);

  const s4 = initGame('ac_init_s4', make2v2Players('HERO_103', 'HERO_104', 'HERO_105', 'HERO_102'), '2v2', { rulesVersion: RULES_VERSION_400 });
  assert.equal(s4.players.find(p => p.seat === 4).hand.length, 6, 'S4 Âu Cơ: 5+1 opening = 6');
});

test('Trăm Trứng: hatches 9 eggs per round end, awakens at 0 (29 -> 20 -> 11 -> 2 -> 0), maxHp -100, hp capped', () => {
  const s = initGame('ac_hatch', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  for (const p of s.players) { p.hand = []; p.soldiers = 0; }

  const endRound = (expectedRoundAfter, expectedEggs, expectedHatched, expectedAwakened) => {
    s.turnSeat = 4;
    s.phase = 'PLAY';
    handleEndTurn(s, 4);
    assert.equal(s.roundNumber, expectedRoundAfter);
    assert.equal(ac.auCoEggs, expectedEggs);
    assert.equal(ac.auCoHatched, expectedHatched);
    assert.equal(ac.auCoAwakened, expectedAwakened);
  };

  endRound(2, 20, 9, false);
  endRound(3, 11, 18, false);
  endRound(4, 2, 27, false);
  assert.equal(ac.maxHp, 560);
  assert.equal(ac.hp, 560);
  endRound(5, 0, 29, true);
  assert.equal(ac.maxHp, 460, 'Awakening reduces maxHp by 100 (560 -> 460)');
  assert.equal(ac.hp, 460, 'HP exceeding new maxHp is lowered to 460');
});

test('Trăm Trứng: blocks fatal damage on self & lowest-HP teammate; spent eggs NOT counted as hatched; awakens immediately at 0', () => {
  const s = initGame('ac_block', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  ac.hp = 300;
  ally.hp = 20;

  // Non-fatal hit on ally does NOT spend eggs
  const r0 = applyDamageToPlayer(s, 3, 10, 'test', 'NORMAL', false, { attackerSeat: 2 });
  assert.ok(r0.finalDamage > 0 && r0.finalDamage < 20);
  assert.equal(ac.auCoEggs, 29);

  // Fatal hit on lowest-HP ally spends min(29, incoming) = 20 eggs and blocks ALL damage
  const allyHpBefore = ally.hp;
  const r1 = applyDamageToPlayer(s, 3, 20, 'test true', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  assert.equal(r1.finalDamage, 0);
  assert.equal(r1.blockedByAuCoEggs, true);
  assert.equal(ally.hp, allyHpBefore);
  assert.equal(ac.auCoEggs, 9, '29 - 20 = 9 eggs remaining');
  assert.equal(ac.auCoHatched, 0, 'Spent eggs do NOT count as hatched');
  assert.equal(ac.auCoAwakened, false);

  // Fatal hit on Âu Cơ herself (even while ally has lower HP!) spends remaining 9 eggs and awakens!
  const r2 = applyDamageToPlayer(s, 1, 500, 'fatal true', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  assert.equal(r2.finalDamage, 0);
  assert.equal(r2.blockedByAuCoEggs, true);
  assert.equal(ac.auCoEggs, 0);
  assert.equal(ac.auCoHatched, 0);
  assert.equal(ac.auCoAwakened, true);
  assert.equal(ac.maxHp, 460);
  assert.equal(ac.hp, 300, 'HP <= 460 stays 300');

  // After awakening (0 eggs), fatal damage lands normally
  const r3 = applyDamageToPlayer(s, 1, 100, 'after', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  assert.equal(r3.finalDamage, 100);
});

test('Trăm Trứng: fatal Trảm blocked exits AWAIT_SLASH_DEFENSE cleanly', () => {
  const s = initGame('ac_slash_block', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  const e2 = s.players.find(p => p.seat === 2);
  ac.hp = 50;
  e2.hand = [card('s2', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL)];
  s.turnSeat = 2;
  s.phase = 'PLAY';
  handlePlayCard(s, 2, 's2', 1);
  assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
  const res = handleRespondAction(s, 1, false, null);
  assert.equal(res.error, undefined);
  assert.equal(s.phase, 'PLAY', 'Must exit AWAIT_SLASH_DEFENSE after Trăm Trứng block!');
  assert.equal(s.waitingTargetSeat, 0);
  assert.equal(ac.hp, 50);
  assert.equal(ac.auCoAwakened, true);
});

test('Mẫu Nghi: heals min(16, hatched) at start of turn & adds floor(hatched * 0.15) soldier bonus', () => {
  const s = initGame('ac_mau_nghi', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  const e2 = s.players.find(p => p.seat === 2);
  ac.auCoEggs = 0;
  ac.auCoHatched = 29;
  ac.auCoAwakened = true;
  ac.maxHp = 460;
  ac.hp = 300;
  ac.soldiers = 10;
  for (const p of s.players) { p.hand = []; }
  s.turnSeat = 4;
  s.phase = 'PLAY';
  s.players.find(p => p.seat === 4).soldiers = 0;
  handleEndTurn(s, 4);
  assert.equal(s.turnSeat, 1);
  assert.equal(ac.hp, 316, 'Mẫu Nghi heals min(16, 29) = 16 at turn start');

  // Soldier attack bonus: floor(29 * 0.15) = 4
  const e2HpBefore = e2.hp;
  handleEndTurn(s, 1);
  assert.equal(s.phase, 'AWAIT_SOLDIER_TARGET');
  assert.equal(s.soldierPending.auCoBonusDamage, 4);
  handleRespondAction(s, 1, true, null, null, null, 2);
  const expectedRaw = calcBaseDamage('SOLDIER', 0, { soldiersSent: 5, bonus: 4 });
  const expectedFinal = applyIntelligenceAndFloor(expectedRaw, e2.triLuc, false);
  assert.equal(e2.hp, e2HpBefore - expectedFinal);
});

test('Lên Núi: active, 3-round cooldown, cost 1 card, +1 defense distance, +1 hand limit, clears at next turn start', () => {
  const s = initGame('ac_len_nui', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  ac.hand = [card('ln1', 'Đỡ', CARD_SUBTYPES.DODGE), card('ln2', 'Đỡ', CARD_SUBTYPES.DODGE)];
  const distBefore = getDistance(s, 2, 3);
  const hlBefore = getHandLimit(ally, s);

  const res = handleUseSkill(s, 1, 'Lên Núi', 3, 'ln1');
  assert.equal(res.error, undefined);
  assert.equal(ac.hand.length, 1);
  assert.equal(ally.lenNuiActive, true);
  assert.equal(getDistance(s, 2, 3), distBefore + 1, 'Defense distance from enemy +1');
  assert.equal(getDistance(s, 3, 2), distBefore, 'Attack distance NOT increased');
  assert.equal(getHandLimit(ally, s), hlBefore + 1, 'Hand limit +1');

  // Cannot reuse in R1, R2, R3
  assert.ok(handleUseSkill(s, 1, 'Lên Núi', 1, 'ln2').error);
  s.roundNumber = 2;
  assert.ok(handleUseSkill(s, 1, 'Lên Núi', 1, 'ln2').error);
  s.roundNumber = 3;
  assert.ok(handleUseSkill(s, 1, 'Lên Núi', 1, 'ln2').error);

  // Clears at Âu Cơ next turn start
  for (const p of s.players) { p.soldiers = 0; }
  ally.hand = [];
  s.roundNumber = 1;
  s.turnSeat = 4;
  s.phase = 'PLAY';
  handleEndTurn(s, 4);
  assert.equal(s.turnSeat, 1);
  assert.equal(ally.lenNuiActive, false);
  assert.equal(getDistance(s, 2, 3), distBefore);
  assert.equal(getHandLimit(ally, s), hlBefore);

  // Ready again in Round 4
  s.roundNumber = 4;
  ac.hand = [card('ln3', 'Đỡ', CARD_SUBTYPES.DODGE)];
  s.phase = 'PLAY';
  const res4 = handleUseSkill(s, 1, 'Lên Núi', 1, 'ln3');
  assert.equal(res4.error, undefined);
  assert.equal(ac.lenNuiActive, true, 'Self-target allowed for Lên Núi');
});

test('Lên Núi + Trăm Trứng sanitize, delta, hydrate & death cleanup', () => {
  const s = initGame('ac_ser', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const ac = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  ac.hand = [card('s1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  handleUseSkill(s, 1, 'Lên Núi', 3, 's1');

  const view = sanitizeGameStateForClient(s, 1);
  const p1v = view.players.find(p => p.seat === 1);
  const p3v = view.players.find(p => p.seat === 3);
  assert.deepEqual(p1v.skills, ['TRAM_TRUNG', 'LEN_NUI']);
  assert.equal(p1v.auCoEggs, 29);
  assert.equal(p1v.auCoLastLenNuiRound, 1);
  assert.equal(p3v.lenNuiActive, true);
  assert.equal(p3v.lenNuiSourceSeat, 1);

  const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), 'ac_ser');
  assert.equal(hydrated.players.find(p => p.seat === 1).auCoEggs, 29);
  assert.equal(hydrated.players.find(p => p.seat === 3).lenNuiActive, true);
  assert.equal(heroHasSkill(hydrated.players.find(p => p.seat === 1), 'TRAM_TRUNG'), true);

  // Death of Âu Cơ clears Lên Núi mark
  for (const p of s.players) p.hand = [];
  ac.auCoEggs = 0;
  ac.auCoAwakened = true;
  applyDamageToPlayer(s, 1, 9999, 'fatal', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  let guard = 0;
  while (s.phase === 'AWAIT_NEAR_DEATH' && guard++ < 10) {
    handleRespondAction(s, s.waitingTargetSeat, false, null);
  }
  assert.equal(ac.isAlive, false);
  assert.equal(ally.lenNuiActive, false);
});

console.log(`\nALL_AU_CO_TESTS_PASS (${passed}/${passed})`);
