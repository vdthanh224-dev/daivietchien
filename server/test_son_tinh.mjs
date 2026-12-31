import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handlePlayCard,
  handleRespondAction,
  handleEndTurn,
  applyDamageToPlayer,
  sanitizeGameStateForClient,
  handleAIReaction,
  executeFallbackReactionForSeat,
} from './functions/game-engine/src/gameEngine.js';
import { HEROES, HERO_ROSTER_100, heroHasSkill } from './functions/game-engine/src/heroes.js';
import { CARD_CATEGORIES, CARD_SUBTYPES } from './functions/game-engine/src/deck.js';
import { RULES_VERSION_400, applyIntelligenceAndFloor } from './functions/game-engine/src/rules400.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}] ${name}`);
}

function card(id, name, subType, category = CARD_CATEGORIES.BASIC, suit = 'Heart', rank = 7, extra = {}) {
  return { id, name, subType, category, suit, rank, desc: name, ...extra };
}

function make2v2Players(s1 = 'HERO_104', s2 = 'HERO_105', s3 = 'HERO_106', s4 = 'HERO_107') {
  return [
    { seat: 1, userId: 'u1', heroId: s1, generalName: HEROES[s1].name, isAI: false },
    { seat: 2, userId: 'u2', heroId: s2, generalName: HEROES[s2].name, isAI: true },
    { seat: 3, userId: 'u3', heroId: s3, generalName: HEROES[s3].name, isAI: true },
    { seat: 4, userId: 'u4', heroId: s4, generalName: HEROES[s4].name, isAI: true },
  ];
}

test('HERO_101..104 wired; other 96 remain empty', () => {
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

test('Tản Viên: immune to ALL Fire damage (incl. Trảm Hỏa exiting AWAIT_SLASH_DEFENSE), vulnerable to Water/Normal', () => {
  const s = initGame('st_fire', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const st = s.players.find(p => p.seat === 1);
  const e2 = s.players.find(p => p.seat === 2);
  const hp0 = st.hp;
  const sol0 = st.soldiers;
  e2.hand = [card('th2', 'Trảm Hỏa', CARD_SUBTYPES.ATTACK_FIRE, CARD_CATEGORIES.BASIC, 'Heart', 7, { element: 'FIRE' })];
  s.turnSeat = 2;
  s.phase = 'PLAY';
  handlePlayCard(s, 2, 'th2', 1);
  assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
  handleRespondAction(s, 1, false, null);
  assert.equal(s.phase, 'PLAY', 'Must exit AWAIT_SLASH_DEFENSE after immune Trảm Hỏa');
  assert.equal(st.hp, hp0);
  assert.equal(st.soldiers, sol0);

  // Fire chain spread blocked too
  st.isChained = true;
  const r1 = applyDamageToPlayer(s, 1, 150, 'Hỏa công', 'FIRE', false, { attackerSeat: 2 });
  assert.equal(r1.finalDamage, 0);
  assert.equal(r1.immuneFire, true);
  assert.equal(st.isChained, true);

  // Water damage still lands (after declining Dâng Núi)
  st.hand = [];
  const rW = applyDamageToPlayer(s, 1, 100, 'Thủy kích', 'WATER', false, { attackerSeat: 2 });
  assert.ok(rW.finalDamage > 0);
  assert.equal(st.hp, hp0 - rW.finalDamage);
});

test('Dâng Núi (human): 1/round, decline preserves CD & full dmg; accept discards 1 card, -17 ST, resumes ADVANCE_TURN', () => {
  const s = initGame('st_dn', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const st = s.players.find(p => p.seat === 1);
  const e2 = s.players.find(p => p.seat === 2);
  const ally = s.players.find(p => p.seat === 3);
  st.hand = [card('d1', 'Đỡ', CARD_SUBTYPES.DODGE), card('d2', 'Đỡ', CARD_SUBTYPES.DODGE)];

  // 1) Self hit -> prompt -> decline -> full damage, CD NOT consumed
  const hp1Before = st.hp;
  const expectedFull1 = applyIntelligenceAndFloor(100, st.triLuc, false);
  applyDamageToPlayer(s, 1, 100, 'test 1', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(s.phase, 'AWAIT_DANG_NUI');
  assert.equal(s.waitingTargetSeat, 1);
  handleRespondAction(s, 1, false, null);
  assert.equal(st.hp, hp1Before - expectedFull1);
  assert.equal(st.stLastDangNuiRound, 0);
  assert.equal(st.hand.length, 2);
  assert.equal(s.phase, 'PLAY');

  // 2) Ally hit via end-of-turn soldier attack -> accept -> -17 ST and resumes ADVANCE_TURN!
  e2.soldiers = 10;
  e2.hand = [];
  s.turnSeat = 2;
  s.phase = 'PLAY';
  const allyHpBefore = ally.hp;
  handleEndTurn(s, 2);
  assert.equal(s.phase, 'AWAIT_SOLDIER_TARGET');
  handleRespondAction(s, 2, true, null, null, null, 3);
  assert.equal(s.phase, 'AWAIT_DANG_NUI');
  const rawSol = 5 * 8; // 40
  const postTriSol = applyIntelligenceAndFloor(rawSol, ally.triLuc, false);
  handleRespondAction(s, 1, true, 'd1');
  assert.equal(st.hand.length, 1);
  assert.equal(st.stLastDangNuiRound, 1);
  assert.equal(ally.hp, allyHpBefore - Math.max(0, postTriSol - 17));
  assert.equal(s.turnSeat, 3, 'Must resume ADVANCE_TURN to seat 3!');

  // 3) Same round -> already used -> no prompt
  const allyHp2 = ally.hp;
  const rSame = applyDamageToPlayer(s, 3, 100, 'test same round', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(s.phase, 'PLAY');
  assert.equal(rSame.finalDamage, applyIntelligenceAndFloor(100, ally.triLuc, false));
  assert.equal(ally.hp, allyHp2 - rSame.finalDamage);

  // 4) Next round -> ready again (also test true damage bypasses Dâng Núi!)
  s.roundNumber = 2;
  const trueRes = applyDamageToPlayer(s, 3, 25, 'true dmg', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  assert.equal(s.phase, 'PLAY', 'True damage bypasses Dâng Núi');
  assert.equal(trueRes.finalDamage, 25);

  applyDamageToPlayer(s, 2, 100, 'enemy hit in R2', 'NORMAL', false, { attackerSeat: 3 });
  assert.equal(s.phase, 'AWAIT_DANG_NUI', 'Human Sơn Tinh can even choose to shield any player');
  assert.equal(s.pendingDangNui.targetSeat, 2);
});

test('Dâng Núi (AI): auto-protects teammate only, ignores enemy', () => {
  const s = initGame('st_ai', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const st = s.players.find(p => p.seat === 1);
  const e2 = s.players.find(p => p.seat === 2);
  const ally = s.players.find(p => p.seat === 3);
  st.isAI = true;
  st.hand = [card('a1', 'Đỡ', CARD_SUBTYPES.DODGE)];

  // Enemy hit -> AI does NOT spend Dâng Núi
  const e2Res = applyDamageToPlayer(s, 2, 100, 'enemy', 'NORMAL', false, { attackerSeat: 3 });
  assert.equal(e2Res.finalDamage, applyIntelligenceAndFloor(100, e2.triLuc, false));
  assert.equal(st.stLastDangNuiRound, 0);
  assert.equal(st.hand.length, 1);

  // Ally hit -> AI auto-activates Dâng Núi (-17)
  const allyRes = applyDamageToPlayer(s, 3, 100, 'ally', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(allyRes.finalDamage, Math.max(0, applyIntelligenceAndFloor(100, ally.triLuc, false) - 17));
  assert.equal(st.stLastDangNuiRound, 1);
  assert.equal(st.hand.length, 0);
});

test('Sanitize, hydrate, AI reaction & timeout fallback for Sơn Tinh', () => {
  const s = initGame('st_ser', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const st = s.players.find(p => p.seat === 1);
  st.stLastDangNuiRound = 1;
  st.hand = [card('fb1', 'Đỡ', CARD_SUBTYPES.DODGE)];

  const view = sanitizeGameStateForClient(s, 1);
  assert.deepEqual(view.players.find(p => p.seat === 1).skills, ['DANG_NUI', 'TAN_VIEN']);
  assert.equal(view.players.find(p => p.seat === 1).stLastDangNuiRound, 1);

  const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), 'st_ser');
  assert.equal(hydrated.players.find(p => p.seat === 1).stLastDangNuiRound, 1);
  assert.equal(heroHasSkill(hydrated.players.find(p => p.seat === 1), 'TAN_VIEN'), true);

  s.roundNumber = 2;
  s.pendingDangNui = { stSeat: 1, targetSeat: 3, attackerSeat: 2, damage: 50, preIntDamage: 50, sourceDescription: 'test', damageElement: 'NORMAL', isDirectSlashDamage: false, options: { skipIntelligence: true, skipDangNui: true, skipFlatReductionsAlreadyApplied: true } };
  s.phase = 'AWAIT_DANG_NUI';
  s.waitingTargetSeat = 1;
  const allyHp = s.players.find(p => p.seat === 3).hp;
  const fb = executeFallbackReactionForSeat(s, 1, st);
  assert.equal(fb.error, undefined);
  assert.equal(s.players.find(p => p.seat === 3).hp, allyHp - 50);

  st.isAI = true;
  s.pendingDangNui = { stSeat: 1, targetSeat: 3, attackerSeat: 2, damage: 50, preIntDamage: 50, sourceDescription: 'test', damageElement: 'NORMAL', isDirectSlashDamage: false, options: { skipIntelligence: true, skipDangNui: true, skipFlatReductionsAlreadyApplied: true } };
  s.phase = 'AWAIT_DANG_NUI';
  s.waitingTargetSeat = 1;
  const allyHp2 = s.players.find(p => p.seat === 3).hp;
  const aiR = handleAIReaction(s, 1);
  assert.equal(aiR.error, undefined);
  assert.equal(s.players.find(p => p.seat === 3).hp, allyHp2 - 33);
});

console.log(`\nALL_SON_TINH_TESTS_PASS (${passed}/${passed})`);
