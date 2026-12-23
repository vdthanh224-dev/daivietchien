import assert from 'node:assert/strict';
import { initGame, handleUseSkill, handleRespondAction, hydrateGameState } from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';

const card = (id, subType = S.DODGE, category = C.BASIC) => ({ id, name: id, subType, category, suit: 'Heart', rank: 7 });
const saved = state => hydrateGameState(JSON.parse(JSON.stringify(state)));
function game() {
  const state = initGame('chuyen-che-resolution', [1, 2, 3, 4].map(seat => ({ seat, heroId: seat === 1 ? 'HERO_49' : 'SOLDIER' })));
  for (const p of state.players) Object.assign(p, { hand: [], equipments: [], judgements: [], usedSkills: {}, hp: 4, maxHp: 4, isAI: false });
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, status: 'PLAYING', _deck: Array.from({ length: 30 }, (_, i) => card(`draw-${i}`)), _discard: [] });
  state.players[0].hand = [card('cost')];
  state.players[1].equipments = [card('eq', S.WEAPON, C.EQUIPMENT)];
  return state;
}
const activate = state => assert.ok(handleUseSkill(state, 1, 'Chuyên Chế', 2, 'cost').success);
const checks = [
  ['Chuyên Chế survives persistence and bypasses Nghĩa Tử', () => {
    let state = game();
    state.players[2].heroId = 'HERO_20';
    state.players[2].hand = [card('redirect-cost')];
    activate(state);
    state = saved(state);
    assert.ok(handleRespondAction(state, 2, false).success);
    assert.equal(state.players[1].hp, 3);
    assert.equal(state.players[2].hp, 4);
    assert.equal(state.players[2].hand.length, 1);
    assert.equal(state.phase, 'PLAY');
  }],
  ['Chuyên Chế resumes after Hịch Nghĩa revival through persistence', () => {
    let state = game();
    state.players[2].heroId = 'HERO_3';
    state.players[2].hp = 1;
    activate(state);
    state = saved(state);
    assert.ok(handleRespondAction(state, 2, false).success);
    assert.equal(state.players[1].hp, 3);
    assert.equal(state.players[2].hp, 0);
    assert.equal(state.phase, 'AWAIT_HICH_NGHIA_REVIVE');
    state = saved(state);
    assert.ok(handleRespondAction(state, 3, true).success);
    assert.equal(state.players[2].hp, 4);
    assert.equal(state.players[2].hand.length, 3);
    assert.equal(state.phase, 'PLAY');
  }],
  ['Chuyên Chế rejects wrong response card without HP loss', () => {
    let state = game();
    state.players[1].hand = [card('wrong'), card('slash', S.ATTACK_NORMAL)];
    activate(state);
    state = saved(state);
    for (const id of ['wrong', 'missing', null]) {
      const before = JSON.stringify(state.players);
      assert.ok(handleRespondAction(state, 2, true, id).error);
      assert.equal(JSON.stringify(state.players), before);
      assert.equal(state.phase, 'AWAIT_CHUYEN_CHE_RESPOND');
    }
    assert.ok(handleRespondAction(state, 2, true, 'slash').success);
    assert.equal(state.players[1].hp, 4);
    assert.equal(state.phase, 'PLAY');
    assert.equal(state.chuyenCheSourceSeat, null);
  }],
  ['Chuyên Chế resumes rescue after both target and Hịch Nghĩa owner reach zero HP', () => {
    let state = game();
    state.players[0].hand.push(card('peach', S.PEACH));
    state.players[1].hp = 1;
    state.players[2].heroId = 'HERO_3';
    state.players[2].hp = 1;
    activate(state);
    state = saved(state);
    assert.ok(handleRespondAction(state, 2, false).success);
    assert.equal(state.phase, 'AWAIT_HICH_NGHIA_REVIVE');
    assert.equal(state.players[1].hp, 0);
    state = saved(state);
    assert.ok(handleRespondAction(state, 3, true).success);
    assert.equal(state.phase, 'AWAIT_NEAR_DEATH');
    state = saved(state);
    assert.ok(handleRespondAction(state, 1, true, 'peach').success);
    assert.equal(state.players[1].hp, 1);
    assert.equal(state.players[2].hp, 4);
    assert.equal(state.phase, 'PLAY');
  }],
  ['Chuyên Chế rejects a stale equipment choice before paying its cost', () => {
    const state = game();
    const before = JSON.stringify(state.players);
    assert.ok(handleUseSkill(state, 1, 'Chuyên Chế', 2, 'cost', { targetEquipId: 'EQUIPMENT:missing' }).error);
    assert.equal(JSON.stringify(state.players), before);
    assert.equal(state.phase, 'PLAY');
  }],
];
let failures = 0;
for (const [name, check] of checks) {
  try { check(); console.log(`PASS ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}\n${error.stack}`); }
}
assert.equal(failures, 0, `${failures}/${checks.length} Chuyên Chế resolution checks failed`);
console.log(`PASS Chuyên Chế resolution: ${checks.length} checks`);
