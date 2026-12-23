import assert from 'node:assert/strict';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, hydrateGameState } from './functions/game-engine/src/gameEngine.js';

const card = (id, subType = S.DODGE, category = C.BASIC, name = id) => ({ id, name, subType, category, suit: 'Heart', rank: 8 });
function game() {
  const state = initGame('dien-hong-resolution', [1, 2, 3, 4].map(seat => ({ seat, heroId: 'SOLDIER', team: seat % 2 ? 1 : 2 })));
  for (const player of state.players) Object.assign(player, { hp: 5, maxHp: 5, hand: [], equipments: [], judgements: [], usedSkills: {}, isAI: false });
  state.players[0].dienHongBuff = 2;
  state.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, 'Trảm')];
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, status: 'PLAYING', slashesUsedThisTurn: 0, _discard: [], _deck: Array.from({ length: 30 }, (_, i) => card(`draw-${i}`)) });
  return state;
}
const saved = state => hydrateGameState(JSON.parse(JSON.stringify(state)));
const checks = [];
for (const redirect of [false, true]) for (const guard of [false, true]) checks.push([`Diên Hồng survives Nghịch Ý ${redirect ? 'redirect' : 'decline'} and Cận Vệ ${guard ? 'accept' : 'decline'}`, () => {
  let state = game();
  state.players[1].heroId = 'HERO_21';
  state.players[1].hand = [card('cost')];
  state.players[3].heroId = 'HERO_32';
  assert.ok(handlePlayCard(state, 1, 'slash', 2).success);
  assert.equal(state.players[0].dienHongBuff, 0, 'the next Slash must consume the buff on use');
  assert.equal(state.phase, 'AWAIT_NGHICH_Y');
  state = saved(state);
  assert.ok((redirect ? handleUseSkill(state, 2, 'Nghịch Ý', 3, 'cost') : handleRespondAction(state, 2, false)).success);
  assert.equal(state.phase, 'AWAIT_CAN_VE');
  state = saved(state);
  const guardSeat = state.waitingTargetSeat;
  const originalTarget = state.activeCard.targetSeat;
  assert.ok(handleRespondAction(state, guardSeat, guard).success);
  const victimSeat = guard ? guardSeat : originalTarget;
  assert.equal(state.phase, 'AWAIT_SLASH_DEFENSE');
  assert.equal(state.activeCard.damage, 3);
  state = saved(state);
  assert.ok(handleRespondAction(state, victimSeat, false).success);
  assert.equal(state.players[victimSeat - 1].hp, 2);
  assert.equal(state.players[0].dienHongBuff, 0);
  assert.equal(state.slashesUsedThisTurn, 1);
  assert.equal(state.phase, 'PLAY');
}]);
for (const first of ['hit', 'dodge', 'armor']) checks.push([`Diên Hồng applies to both Vạn Kiếp targets after first target ${first}`, () => {
  let state = game();
  state.players[0].heroId = 'HERO_53';
  state.players[0].equipments = [{ ...card('range', S.WEAPON, C.EQUIPMENT), range: 3 }];
  if (first === 'dodge') state.players[1].hand = [card('dodge')];
  if (first === 'armor') state.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT, 'Giáp Đồng Sơn Vi')];
  assert.ok(handlePlayCard(state, 1, 'slash', 2, { vanKiepTargetSeat: 4 }).success);
  assert.equal(state.players[0].dienHongBuff, 0);
  if (first !== 'armor') {
    assert.equal(state.waitingTargetSeat, 2);
    state = saved(state);
    assert.ok(handleRespondAction(state, 2, first === 'dodge', first === 'dodge' ? 'dodge' : null).success);
  }
  assert.equal(state.players[1].hp, first === 'hit' ? 2 : 5);
  assert.equal(state.waitingTargetSeat, 4);
  assert.equal(state.activeCard.damage, 3);
  state = saved(state);
  assert.ok(handleRespondAction(state, 4, false).success);
  assert.equal(state.players[3].hp, 2);
  assert.equal(state.players[0].dienHongBuff, 0);
  assert.equal(state.slashesUsedThisTurn, 1);
  assert.equal(state.phase, 'PLAY');
}]);
checks.push(['Diên Hồng survives Cận Vệ armor block before the second Vạn Kiếp target', () => {
  let state = game();
  state.players[0].heroId = 'HERO_53';
  state.players[0].equipments = [{ ...card('range', S.WEAPON, C.EQUIPMENT), range: 3 }];
  state.players[2].heroId = 'HERO_32';
  state.players[2].equipments = [card('armor', S.ARMOR, C.EQUIPMENT, 'Giáp Đồng Sơn Vi')];
  assert.ok(handlePlayCard(state, 1, 'slash', 2, { vanKiepTargetSeat: 4 }).success);
  assert.equal(state.phase, 'AWAIT_CAN_VE');
  state = saved(state);
  assert.ok(handleRespondAction(state, 3, true).success);
  assert.equal(state.players[1].hp, 5);
  assert.equal(state.players[2].hp, 5);
  assert.equal(state.phase, 'AWAIT_CAN_VE');
  assert.equal(state.activeCard.targetSeat, 4);
  assert.equal(state.activeCard.damage, 3);
  state = saved(state);
  assert.ok(handleRespondAction(state, 3, false).success);
  assert.ok(handleRespondAction(state, 4, false).success);
  assert.equal(state.players[3].hp, 2);
  assert.equal(state.slashesUsedThisTurn, 1);
  assert.equal(state.phase, 'PLAY');
}]);

let failures = 0;
for (const [name, check] of checks) {
  try { check(); console.log(`PASS ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}\n${error.stack}`); }
}
assert.equal(failures, 0, `${failures}/${checks.length} Diên Hồng resolution checks failed`);
console.log(`PASS Diên Hồng resolution: ${checks.length} checks`);
