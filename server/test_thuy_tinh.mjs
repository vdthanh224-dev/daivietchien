import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handlePlayCard,
  handleRespondAction,
  handleEndTurn,
  getHandLimit,
  applyDamageToPlayer,
  sanitizeGameStateForClient,
} from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES, CARD_SUBTYPES } from './functions/game-engine/src/deck.js';
import { HEROES, heroHasSkill } from './functions/game-engine/src/heroes.js';

const origRandom = Math.random;
Math.random = () => 0.99;

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}]: ${name}`);
}

function make4(ids = ['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108'], aiFlags = [false, false, false, false]) {
  return ids.map((heroId, i) => ({
    seat: i + 1,
    userId: `u_${i + 1}`,
    heroId,
    teamId: i < 2 ? 'A' : 'B',
    isAlly: i < 2,
    isAI: aiFlags[i],
  }));
}

function card(id, name, subType, category, suit = 'Đen', rank = 5) {
  return { id, name, subType, category, suit, rank, range: 1, distMod: 0 };
}

try {
  // 1. Metadata & traits
  test('Thuy Tinh metadata, hand limit -2, and round 1 draw penalty (-1 every 7 rounds)', () => {
    const s = initGame('tt_trait', make4(), '2v2');
    const tt = s.players[0];
    assert.equal(heroHasSkill(tt, 'DANG_LU'), true);
    assert.equal(heroHasSkill(tt, 'TRANH_HON'), true);
    assert.ok(HEROES.HERO_105.skills.includes('DANG_LU') && HEROES.HERO_105.skills.includes('TRANH_HON'));
    assert.equal(tt.hand.length, 4, 'Seat 1 starts with 4 + (1 - 1 draw penalty) = 4 cards');
    assert.equal(tt.ttLastDrawPenaltyRound, 1);
    tt.hp = 250;
    assert.equal(getHandLimit(tt), 1, '1 + floor(250/100) - 2 = 1');
    tt.hp = 150;
    assert.equal(getHandLimit(tt), 0, '1 + floor(150/100) - 2 = 0');
  });

  // 2. Water immunity including Giáp Đồng +90 penalty
  test('Thuy Tinh is immune to ALL Water damage including Giáp Đồng +90 penalty', () => {
    const s = initGame('tt_water', make4(), '2v2');
    const tt = s.players[0];
    tt.equipments = [card('eq_gd', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    const hpBefore = tt.hp;
    s.phase = 'AWAIT_SLASH_DEFENSE'; s.waitingTargetSeat = 1;
    const res = applyDamageToPlayer(s, 1, 200, 'Trảm Thủy', 'WATER', true, { attackerSeat: 3, bigScaled: true });
    assert.equal(res.finalDamage, 0);
    assert.equal(res.immuneWater, true);
    assert.equal(tt.hp, hpBefore);
    assert.equal(s.phase, 'PLAY', 'Must reset phase to PLAY');
    // True Water damage also blocked
    const res2 = applyDamageToPlayer(s, 1, 90, 'phạt Thủy', 'WATER', false, { attackerSeat: 3, isTrueDamage: true });
    assert.equal(res2.finalDamage, 0);
    assert.equal(tt.hp, hpBefore);
  });

  // 3. Dâng Lũ human end-of-turn prompt + 28 normal Water damage + Giáp Đồng +90 + 2-round cooldown
  test('Dâng Lũ deals 28 normal Water dmg through Trí and triggers Giáp Đồng +90, respects 2r cooldown', () => {
    const s = initGame('tt_dl2', make4(), '2v2');
    const tt = s.players[0];
    const p2 = s.players[1]; // Trí 45
    const p3 = s.players[2];
    p2.equipments = [card('eq_gd', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    tt.hand = [card('tt_c1', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    const hpBefore = p2.hp;
    handleEndTurn(s, 1);
    // Human in 2v2 with 2 living enemies gets AWAIT_THONG_SOAI_TARGET first!
    assert.equal(s.phase, 'AWAIT_THONG_SOAI_TARGET');
    assert.deepEqual(s.pendingThongSoai.options.sort(), [2]); // tầm lính = tầm Trảm: ghế 3 cách 2 ngoài tầm
    handleRespondAction(s, 1, true, null, null, null, 2);
    assert.ok(s.actionHistory.some((a) => a.type === 'THONG_SOAI_SOLDIERS' && a.targetSeat === 2), 'Soldier attack must target chosen seat 2');
    const hpBeforeDangLu = p2.hp; // lính đã đánh ghế 2 trong tầm, tách mốc máu cho Dâng Lũ
    // Then Dâng Lũ prompts cleanly!
    assert.equal(s.phase, 'AWAIT_DANG_LU');
    assert.deepEqual(s.pendingDangLu.validTargets.sort(), [2, 3, 4]);
    const r = handleRespondAction(s, 1, true, 'tt_c1', null, null, 2);
    assert.equal(r.success, true);
    const afterTri = Math.floor(28 * 100 / (100 + p2.triLuc)); // 19
    assert.equal(p2.hp, hpBeforeDangLu - afterTri - 90, '28 Water through Trí (19) + Giáp Đồng +90 true Water');
    assert.equal(tt.ttLastDangLuRound, 1);
    assert.equal(s.turnSeat, 2, 'Turn must advance cleanly after Dâng Lũ');
    // Round 2 cooldown: must NOT trigger again on round 2
    s.roundNumber = 2; s.turnSeat = 1; s.phase = 'PLAY'; s.c35TurnSeq = (s.c35TurnSeq || 0) + 1;
    tt.soldiersRemaining = 0; tt.soldiersTemp = 0;
    tt.hand = [card('tt_c2', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    handleEndTurn(s, 1);
    assert.notEqual(s.phase, 'AWAIT_DANG_LU', 'Must be on cooldown in round 2');
  });

  // 4. Dâng Lũ AI auto-triggers against lowest-HP enemy (2v2 A-B-B-A: seats 1&4 vs 2&3)
  test('Dâng Lũ AI automatically targets lowest-HP enemy within distance 2', () => {
    const s = initGame('tt_dl_ai', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108'], [true, true, true, true]), '2v2');
    const tt = s.players[0]; // Team A (seat 1)
    tt.soldiersRemaining = 0; tt.soldiersTemp = 0; // isolate Dâng Lũ damage
    const enemy2 = s.players[1]; // Team B (seat 2)
    const enemy3 = s.players[2]; // Team B (seat 3)
    const ally4 = s.players[3];  // Team A (seat 4)
    enemy2.hp = 200; enemy3.hp = 150; ally4.hp = 50; // ally lowest -> AI must skip ally4 and hit enemy3!
    tt.hand = [card('tt_ai_c', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    s.phase = 'PLAY'; s.turnSeat = 1;
    handleEndTurn(s, 1);
    const expectedDmg = Math.floor(28 * 100 / (100 + enemy3.triLuc));
    assert.equal(enemy3.hp, 150 - expectedDmg, 'AI Dâng Lũ must hit lowest-HP enemy (seat 3)');
    assert.equal(ally4.hp, 50, 'AI Dâng Lũ must NOT hit teammate (seat 4)');
    assert.equal(tt.ttLastDangLuRound, 1);
  });

  // 5. Tranh Hôn human prompt: 1/round, discards 1 from healer, heals TT 26 HP
  test('Tranh Hôn human prompt on heal, forces healer discard 1, heals TT +26 HP, 1/round', () => {
    const s = initGame('tt_th', make4(), '2v2');
    const tt = s.players[0];
    const p3 = s.players[2];
    tt.hp = 400;
    p3.hp = 300;
    tt.hand = [card('tt_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    const peach = card('bc_1', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 5);
    const p3Extra = card('p3_extra', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC);
    p3.hand = [peach, p3Extra];
    s.phase = 'PLAY'; s.turnSeat = 3;
    const playRes = handlePlayCard(s, 3, peach.id, 3);
    assert.equal(playRes.success, true);
    assert.equal(s.phase, 'AWAIT_TRANH_HON');
    assert.equal(s.waitingTargetSeat, 1);
    const thRes = handleRespondAction(s, 1, true, 'tt_cost');
    assert.equal(thRes.success, true);
    assert.equal(tt.hp, 426, 'Thủy Tinh must heal exactly 26 HP');
    assert.equal(p3.hand.length, 0, 'Healer must discard 1 hand card');
    assert.equal(tt.ttLastTranhHonRound, 1);
    assert.equal(s.phase, 'PLAY');
    // Same round second heal must NOT re-prompt Tranh Hôn
    tt.hand = [card('tt_cost2', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    const peach2 = card('bc_2', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 6);
    p3.hand = [peach2];
    handlePlayCard(s, 3, peach2.id, 3);
    assert.notEqual(s.phase, 'AWAIT_TRANH_HON', 'Tranh Hôn must be 1/round');
  });

  // 6. Tranh Hôn AI: skips teammate (seat 4 in A-B-B-A), triggers on enemy (seat 3)
  test('Tranh Hôn AI triggers on enemy heal and skips teammate heal', () => {
    const s = initGame('tt_th_ai', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108'], [true, false, false, false]), '2v2');
    const tt = s.players[0]; // Team A (seat 1)
    const ally4 = s.players[3]; // Team A (seat 4)
    const enemy3 = s.players[2]; // Team B (seat 3)
    tt.hp = 400; ally4.hp = 200; enemy3.hp = 200;
    tt.hand = [card('tt_ai_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    ally4.hand = [card('a_bc', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 5), card('a_ex', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    s.turnSeat = 4; s.phase = 'PLAY';
    handlePlayCard(s, 4, 'a_bc', 4);
    assert.equal(tt.hp, 400, 'AI must NOT trigger Tranh Hôn on teammate (seat 4)');
    assert.equal(ally4.hand.length, 1, 'Teammate must keep extra card');
    // Enemy heals -> AI triggers
    enemy3.hand = [card('e_bc', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 6), card('e_ex', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    s.turnSeat = 3; s.phase = 'PLAY';
    handlePlayCard(s, 3, 'e_bc', 3);
    assert.equal(tt.hp, 426, 'AI must trigger Tranh Hôn on enemy heal (seat 3)');
    assert.equal(enemy3.hand.length, 0, 'Enemy must lose 1 hand card');
  });

  // 7. Hydration & client sanitize
  test('Thuy Tinh state persists cleanly through hydrateGameState and sanitizeGameStateForClient', () => {
    const s = initGame('tt_ser', make4(), '2v2');
    s.players[0].ttLastDangLuRound = 3;
    s.players[0].ttLastTranhHonRound = 2;
    s.players[0].ttLastDrawPenaltyRound = 1;
    const h = hydrateGameState(JSON.parse(JSON.stringify(s)), 'tt_ser');
    assert.equal(h.players[0].ttLastDangLuRound, 3);
    assert.equal(h.players[0].ttLastTranhHonRound, 2);
    assert.equal(h.players[0].ttLastDrawPenaltyRound, 1);
    const snap = sanitizeGameStateForClient(h, 1);
    assert.equal(snap.players[0].ttLastDangLuRound, 3);
    assert.equal(snap.players[0].ttLastTranhHonRound, 2);
    assert.equal(snap.players[0].ttLastDrawPenaltyRound, 1);
  });

  console.log(`\nALL_THUY_TINH_TESTS_PASS (${passed}/${passed})`);
} finally {
  Math.random = origRandom;
}
