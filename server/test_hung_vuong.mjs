import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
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

function make2v2Players(s1 = 'HERO_103', s2 = 'HERO_107', s3 = 'HERO_105', s4 = 'HERO_106') {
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

test('Văn Lang active: 6-round cooldown, cost 1 card, marks lowest-HP player, clears next turn', () => {
  const s = initGame('hv_vl', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const hv = s.players.find(p => p.seat === 1);
  const p2 = s.players.find(p => p.seat === 2);
  const ally = s.players.find(p => p.seat === 3);
  hv.hp = 500;
  p2.hp = 400;
  ally.hp = 300; // lowest
  hv.hand = [card('v1', 'Đỡ', CARD_SUBTYPES.DODGE), card('v2', 'Đỡ', CARD_SUBTYPES.DODGE)];

  const res = handleUseSkill(s, 1, 'Văn Lang', 0, 'v1');
  assert.equal(res.error, undefined);
  assert.equal(hv.hand.length, 1);
  assert.equal(ally.vanLangActive, true);
  assert.equal(ally.vanLangSourceSeat, 1);
  assert.equal(p2.vanLangActive, false);
  assert.equal(hv.hvLastVanLangRound, 1);

  // Cooldown blocks R1..R6
  for (const r of [1, 2, 3, 4, 5, 6]) {
    s.roundNumber = r;
    assert.ok(handleUseSkill(s, 1, 'Văn Lang', 0, 'v2').error, `Must block in round ${r}`);
  }

  // Clears at HV next turn start
  for (const p of s.players) { p.soldiers = 0; p.hand = []; }
  s.roundNumber = 1;
  s.turnSeat = 4;
  s.phase = 'PLAY';
  handleEndTurn(s, 4);
  assert.equal(s.turnSeat, 1);
  assert.equal(ally.vanLangActive, false);

  // Ready again in round 7
  s.roundNumber = 7;
  hv.hand = [card('v3', 'Đỡ', CARD_SUBTYPES.DODGE)];
  s.phase = 'PLAY';
  const r7 = handleUseSkill(s, 1, 'Văn Lang', 0, 'v3');
  assert.equal(r7.error, undefined);
});

test('Văn Lang scroll expand: adds 1 valid extra target to Cẩm Nang (delayed, iron chain, instant)', () => {
  const s = initGame('hv_scroll', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const hv = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  const e2 = s.players.find(p => p.seat === 2);
  const e4 = s.players.find(p => p.seat === 4);
  hv.hand = [card('vl_c1', 'Đỡ', CARD_SUBTYPES.DODGE), card('vl_c2', 'Đỡ', CARD_SUBTYPES.DODGE)];
  ally.vanLangActive = true;
  ally.vanLangSourceSeat = 1;
  s.turnSeat = 3;
  s.phase = 'PLAY';

  // 1) Delayed scroll: Sa Bẫy on e2, expand to e4
  ally.hand = [card('ac1', 'Sa Bẫy', CARD_SUBTYPES.ACEDIA, CARD_CATEGORIES.DELAYED_SCROLL)];
  const pRes = handlePlayCard(s, 3, 'ac1', 2);
  assert.equal(pRes.error, undefined);
  assert.equal(s.phase, 'AWAIT_VAN_LANG_SCROLL');
  assert.equal(s.waitingTargetSeat, 1);
  assert.ok(s.pendingVanLangScroll.validExtraTargets.includes(4));
  const rRes = handleRespondAction(s, 1, true, 'vl_c1', null, null, 4);
  assert.equal(rRes.error, undefined);
  assert.equal(e2.judgements.some(j => j.subType === CARD_SUBTYPES.ACEDIA), true);
  assert.equal(e4.judgements.some(j => j.subType === CARD_SUBTYPES.ACEDIA), true);

  // 2) Instant scroll: Xích Tâm Tỏa on e2, expand to e4 (chains both!)
  e2.isChained = false;
  e4.isChained = false;
  ally.hand = [card('ic1', 'Xích Tâm Tỏa', CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL)];
  handlePlayCard(s, 3, 'ic1', 2);
  assert.equal(s.phase, 'AWAIT_VAN_LANG_SCROLL');
  handleRespondAction(s, 1, true, 'vl_c2', null, null, 4);
  assert.equal(e2.isChained, true);
  assert.equal(e4.isChained, true);

  // 3) Instant targeted scroll: Phá Bỏ (DISMANTLE) on e2, expand to e4 via pendingVanLangExtraTarget!
  e2.hand = [card('e2h', 'Đỡ', CARD_SUBTYPES.DODGE)];
  e4.hand = [card('e4h', 'Đỡ', CARD_SUBTYPES.DODGE)];
  hv.hand = [card('vl_c3', 'Đỡ', CARD_SUBTYPES.DODGE)];
  ally.hand = [card('dm1', 'Đập Phá', CARD_SUBTYPES.DISMANTLE, CARD_CATEGORIES.INSTANT_SCROLL)];
  handlePlayCard(s, 3, 'dm1', 2);
  assert.equal(s.phase, 'AWAIT_VAN_LANG_SCROLL');
  handleRespondAction(s, 1, true, 'vl_c3', null, null, 4);
  assert.equal(s.phase, 'AWAIT_TARGET_CARD');
  assert.equal(s.targetCardSelection.targetSeat, 2);
  handleRespondAction(s, 3, true, null, s.targetCardSelection.options[0].token);
  assert.equal(e2.hand.length, 0);
  assert.equal(s.phase, 'AWAIT_TARGET_CARD', 'Must flush extra Văn Lang target (seat 4) after primary finishes!');
  assert.equal(s.targetCardSelection.targetSeat, 4);
  handleRespondAction(s, 3, true, null, s.targetCardSelection.options[0].token);
  assert.equal(e4.hand.length, 0);
  assert.equal(s.phase, 'PLAY');
});

test('Trống Đồng: reduces Trảm damage to Dân Văn Lang by 5, 3-round cooldown, ignores non-Trảm', () => {
  const s = initGame('hv_td', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const hv = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  ally.vanLangActive = true;
  ally.vanLangSourceSeat = 1;

  // Non-Trảm does NOT trigger Trống Đồng
  const hp0 = ally.hp;
  const rNon = applyDamageToPlayer(s, 3, 100, 'sát thương Cẩm Nang', 'NORMAL', false, { attackerSeat: 2 });
  assert.equal(rNon.finalDamage, applyIntelligenceAndFloor(100, ally.triLuc, false));
  assert.equal(hv.hvLastTrongDongRound, 0);

  // Direct Trảm triggers Trống Đồng: -5 AFTER Trí reduction!
  const hp1 = ally.hp;
  const expectedPostTri = applyIntelligenceAndFloor(100, ally.triLuc, true);
  const rSlash = applyDamageToPlayer(s, 3, 100, 'đòn Trảm', 'NORMAL', true, { attackerSeat: 2 });
  assert.equal(rSlash.finalDamage, Math.max(0, expectedPostTri - 5));
  assert.equal(ally.hp, hp1 - rSlash.finalDamage);
  assert.equal(hv.hvLastTrongDongRound, 1);

  // Cooldown blocks R1, R2, R3
  s.roundNumber = 2;
  const r2 = applyDamageToPlayer(s, 3, 100, 'đòn Trảm 2', 'NORMAL', true, { attackerSeat: 2 });
  assert.equal(r2.finalDamage, expectedPostTri);
  s.roundNumber = 3;
  const r3 = applyDamageToPlayer(s, 3, 100, 'đòn Trảm 3', 'NORMAL', true, { attackerSeat: 2 });
  assert.equal(r3.finalDamage, expectedPostTri);

  // Ready again R4
  s.roundNumber = 4;
  const r4 = applyDamageToPlayer(s, 3, 100, 'đòn Trảm 4', 'NORMAL', true, { attackerSeat: 2 });
  assert.equal(r4.finalDamage, Math.max(0, expectedPostTri - 5));
});

test('Sanitize, hydrate, AI reaction, fallback & death cleanup for Hùng Vương', () => {
  const s = initGame('hv_ser', make2v2Players(), '2v2', { rulesVersion: RULES_VERSION_400 });
  const hv = s.players.find(p => p.seat === 1);
  const ally = s.players.find(p => p.seat === 3);
  ally.hp = 200;
  hv.hand = [card('h1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  handleUseSkill(s, 1, 'Văn Lang', 0, 'h1');

  const view = sanitizeGameStateForClient(s, 1);
  assert.deepEqual(view.players.find(p => p.seat === 1).skills, ['VAN_LANG', 'TRONG_DONG']);
  assert.equal(view.players.find(p => p.seat === 3).vanLangActive, true);
  assert.equal(view.players.find(p => p.seat === 1).hvLastVanLangRound, 1);

  const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), 'hv_ser');
  assert.equal(hydrated.players.find(p => p.seat === 3).vanLangActive, true);
  assert.equal(heroHasSkill(hydrated.players.find(p => p.seat === 1), 'TRONG_DONG'), true);

  // Decline fallback on AWAIT_VAN_LANG_SCROLL
  s.pendingVanLangScroll = { hvSeat: 1, casterSeat: 3, card: card('x1', 'Xích Tâm Tỏa', CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL), originalTargetSeat: 2, payload: { _vanLangResolved: true }, validExtraTargets: [4] };
  s.phase = 'AWAIT_VAN_LANG_SCROLL';
  s.waitingTargetSeat = 1;
  const fb = executeFallbackReactionForSeat(s, 1, hv);
  assert.equal(fb.error, undefined);
  assert.equal(s.phase, 'PLAY');

  // AI reaction accepts extra enemy target
  hv.isAI = true;
  hv.hand = [card('ai1', 'Đỡ', CARD_SUBTYPES.DODGE)];
  s.players.find(p => p.seat === 2).isChained = false;
  s.players.find(p => p.seat === 4).isChained = false;
  s.pendingVanLangScroll = { hvSeat: 1, casterSeat: 3, card: card('x2', 'Xích Tâm Tỏa', CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL), originalTargetSeat: 2, payload: { _vanLangResolved: true }, validExtraTargets: [4] };
  s.phase = 'AWAIT_VAN_LANG_SCROLL';
  s.waitingTargetSeat = 1;
  const aiR = handleAIReaction(s, 1);
  assert.equal(aiR.error, undefined);
  assert.equal(s.players.find(p => p.seat === 2).isChained, true);
  assert.equal(s.players.find(p => p.seat === 4).isChained, true);

  // Death of Hùng Vương clears Văn Lang mark
  for (const p of s.players) p.hand = [];
  applyDamageToPlayer(s, 1, 9999, 'fatal', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 2 });
  let guard = 0;
  while (s.phase === 'AWAIT_NEAR_DEATH' && guard++ < 10) handleRespondAction(s, s.waitingTargetSeat, false, null);
  assert.equal(hv.isAlive, false);
  assert.equal(ally.vanLangActive, false);
});

console.log(`\nALL_HUNG_VUONG_TESTS_PASS (${passed}/${passed})`);
