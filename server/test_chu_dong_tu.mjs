import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handleRespondAction,
  handleUseSkill,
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

function make4(ids = ['HERO_107', 'HERO_108', 'HERO_109', 'HERO_110'], aiFlags = [false, false, false, false]) {
  return ids.map((heroId, i) => ({
    seat: i + 1,
    userId: `u_${i + 1}`,
    heroId,
    isAI: aiFlags[i],
  }));
}

function card(id, name, subType, category, suit = 'Đen', rank = 5) {
  return { id, name, subType, category, suit, rank, range: 1, distMod: 0 };
}

try {
  // 1. Metadata
  test('Chu Dong Tu metadata wired to V11 skills', () => {
    const s = initGame('cdt_meta', make4(), '2v2');
    const cdt = s.players[0];
    assert.equal(heroHasSkill(cdt, 'TIEN_DUNG'), true);
    assert.equal(heroHasSkill(cdt, 'GAY_NON'), true);
    assert.ok(HEROES.HERO_107.skills.includes('TIEN_DUNG') && HEROES.HERO_107.skills.includes('GAY_NON'));
  });

  // 2. Tiên Dung: discard 2 same-color cards -> heal 214 HP on chosen living player, 1/turn
  test('Tien Dung discards 2 same-color cards, heals +214, rejects mixed colors, 1/turn', () => {
    const s = initGame('cdt_td', make4(), '2v2');
    const cdt = s.players[0];
    const ally4 = s.players[3];
    ally4.hp = 200;
    cdt.hand = [
      card('c_b1', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đen', 3),
      card('c_b2', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đen', 4),
      card('c_r1', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 5),
      card('c_r2', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 6),
    ];
    s.phase = 'PLAY'; s.turnSeat = 1;
    assert.ok(handleUseSkill(s, 1, 'Tiên Dung', 4, 'c_b1|c_r1').error, 'Mixed colors must be rejected');
    const okRes = handleUseSkill(s, 1, 'Tiên Dung', 4, 'c_b1|c_b2');
    assert.equal(okRes.success, true);
    assert.equal(ally4.hp, 414, 'Must heal exactly 214 HP');
    assert.equal(cdt.hand.length, 2);
    assert.ok(handleUseSkill(s, 1, 'Tiên Dung', 4, 'c_r1|c_r2').error, 'Tien Dung must be 1/turn');
  });

  // 3. Gậy Nón human prompt: reject same-color discard, accept different-color discard (-147), capped 2/round
  test('Gay Non human prompt enforces different-color discard, reduces -147, capped 2/round', () => {
    const s = initGame('cdt_gn', make4(), '2v2');
    const cdt = s.players[0]; // tri 88
    cdt.hand = [
      card('c_same', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đen', 2),
      card('c_diff1', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 3),
      card('c_diff2', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Cam', 4),
      card('c_diff3', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Xanh Dương', 5),
    ];
    s.activeCard = { suit: 'Đen' };
    s.phase = 'PLAY'; s.turnSeat = 2;
    const hp0 = cdt.hp;
    // Hit 1: raw 400 -> afterTri = floor(400 * 100 / 188) = 212; -147 = 65
    const r1 = applyDamageToPlayer(s, 1, 400, 'Trảm', 'NORMAL', true, { attackerSeat: 2, bigScaled: true });
    assert.equal(r1.pendingGayNon, true);
    assert.equal(s.phase, 'AWAIT_GAY_NON');
    assert.ok(handleRespondAction(s, 1, true, 'c_same').error, 'Same-color card must be rejected');
    assert.equal(handleRespondAction(s, 1, true, 'c_diff1').success, true);
    assert.equal(cdt.hp, hp0 - 65, '212 after Trí - 147 = 65');
    assert.equal(cdt.cdtGayNonCountThisRound, 1);
    // Hit 2:
    const hp1 = cdt.hp;
    applyDamageToPlayer(s, 1, 400, 'Trảm', 'NORMAL', true, { attackerSeat: 2, bigScaled: true });
    assert.equal(s.phase, 'AWAIT_GAY_NON');
    assert.equal(handleRespondAction(s, 1, true, 'c_diff2').success, true);
    assert.equal(cdt.hp, hp1 - 65);
    assert.equal(cdt.cdtGayNonCountThisRound, 2);
    // Hit 3 in same round: capped at 2/round -> no prompt, full 212!
    const hp2 = cdt.hp;
    applyDamageToPlayer(s, 1, 400, 'Trảm', 'NORMAL', true, { attackerSeat: 2, bigScaled: true });
    assert.equal(s.phase, 'PLAY');
    assert.equal(cdt.hp, hp2 - 212, 'Hit 3 must NOT trigger Gay Non');
  });

  // 4. Gậy Nón AI auto-triggers with different-color card
  test('Gay Non AI automatically discards different-color card and reduces -147', () => {
    const s = initGame('cdt_gn_ai', make4(['HERO_107', 'HERO_108', 'HERO_109', 'HERO_110'], [true, false, false, false]), '2v2');
    const cdt = s.players[0]; // tri 88
    cdt.hand = [card('c_red', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 4)];
    s.activeCard = { suit: 'Đen' };
    const hp0 = cdt.hp;
    applyDamageToPlayer(s, 1, 400, 'Trảm', 'NORMAL', true, { attackerSeat: 2, bigScaled: true });
    assert.equal(cdt.hp, hp0 - 65);
    assert.equal(cdt.hand.length, 0);
  });

  // 5. Hydration & client sanitize
  test('Chu Dong Tu state persists through hydrateGameState and sanitizeGameStateForClient', () => {
    const s = initGame('cdt_ser', make4(), '2v2');
    s.players[0].cdtTienDungTurnKey = '2:1:1';
    s.players[0].cdtGayNonRound = 2;
    s.players[0].cdtGayNonCountThisRound = 1;
    const h = hydrateGameState(JSON.parse(JSON.stringify(s)), 'cdt_ser');
    assert.equal(h.players[0].cdtTienDungTurnKey, '2:1:1');
    assert.equal(h.players[0].cdtGayNonCountThisRound, 1);
    const snap = sanitizeGameStateForClient(h, 1);
    assert.equal(snap.players[0].cdtTienDungTurnKey, '2:1:1');
    assert.equal(snap.players[0].cdtGayNonCountThisRound, 1);
  });

  console.log(`\nALL_CHU_DONG_TU_TESTS_PASS (${passed}/${passed})`);
} finally {
  Math.random = origRandom;
}
