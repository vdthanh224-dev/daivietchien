import assert from 'node:assert/strict';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S, createDeck150 } from './functions/game-engine/src/deck.js';
import { applyDamageToPlayer, executeFallbackReactionForSeat, handlePlayCard, handleRespondAction, handleUseSkill, hydrateGameState, initGame, sanitizeGameStateForClient } from './functions/game-engine/src/gameEngine.js';

const card = (id, subType = S.DODGE, category = C.BASIC, suit = 'Heart', name = id) => ({ id, name, subType, category, suit, rank: 8 });
function game() {
  const state = initGame('hero-60-audit', [1, 2, 3, 4].map(seat => ({ seat, heroId: seat === 1 ? 'HERO_60' : 'SOLDIER' })));
  for (const player of state.players) Object.assign(player, { hp: 4, maxHp: 4, hand: [], equipments: [], judgements: [], isAI: false, usedSkills: {} });
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, slashesUsedThisTurn: 0, status: 'PLAYING', activeCard: null, _deck: Array.from({ length: 40 }, (_, i) => card(`draw-${i}`)), _discard: [] });
  return state;
}
function hit(state) {
  state.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, 'Spade', 'Trảm')];
  assert.ok(handleUseSkill(state, 1, 'Thấu Thủy', 2, 'slash').success);
  assert.equal(state.activeCard.damageElement, 'WATER');
  assert.ok(handleRespondAction(state, 2, false).success);
}
const checks = [];
for (const convert of [false, true]) checks.push([`Thấu Thủy ${convert ? 'converts' : 'preserves'} fire Slash and restores the physical card`, () => {
  const state = game();
  const fire = createDeck150().find(value => value.subType === S.ATTACK_FIRE);
  state.players[0].hand = [{ ...fire }];
  const result = convert ? handleUseSkill(state, 1, 'Thấu Thủy', 2, fire.id) : handlePlayCard(state, 1, fire.id, 2, { thauThuyConvert: false });
  assert.ok(result.success);
  assert.equal(state.activeCard.damageElement, convert ? 'WATER' : 'FIRE');
  assert.ok(handleRespondAction(state, 2, false).success);
  const discarded = state._discard.find(value => value.id === fire.id);
  for (const key of ['name', 'suit', 'rank', 'category', 'subType']) assert.equal(discarded[key], fire[key]);
}]);
checks.push(['Thấu Thủy rejects invalid costs and Slash limit without consuming the card', () => {
  const state = game();
  state.players[0].hand = [card('dodge'), card('slash', S.ATTACK_NORMAL)];
  const before = JSON.stringify(state.players);
  for (const id of ['dodge', 'missing']) assert.ok(handleUseSkill(state, 1, 'Thấu Thủy', 2, id).error);
  assert.equal(JSON.stringify(state.players), before);
  state.slashesUsedThisTurn = 1;
  assert.ok(handleUseSkill(state, 1, 'Thấu Thủy', 2, 'slash').error);
  assert.equal(JSON.stringify(state.players), before);
  state.players[0].equipments = [card('crossbow', S.WEAPON, C.EQUIPMENT, 'Club', 'Nỏ Thần Kim Quy')];
  assert.ok(handleUseSkill(state, 1, 'Thấu Thủy', 2, 'slash').success);
}]);
checks.push(['Thấu Thủy prevents Bãi Cọc damage but keeps its failed judgement and other damage', () => {
  const state = game();
  state.players[0].judgements = [card('trap', S.BAI_COC_BACH_DANG, C.DELAYED_SCROLL, 'Spade', 'Bãi Cọc Bạch Đằng')];
  state._deck = [card('bad-judge', S.DODGE, C.BASIC, 'Spade')];
  state.players[0].hand = [card('slash', S.ATTACK_NORMAL)];
  assert.ok(handleUseSkill(state, 1, 'Thấu Thủy', 2, 'slash').success);
  assert.equal(state.players[0].hp, 4);
  assert.equal(state.players[0].hand.length, 0);
  assert.equal(state.players[0].judgements.length, 0);
  assert.equal(state.players[1].hp, 4);
  assert.equal(state.phase, 'PLAY');
  assert.equal(state.slashesUsedThisTurn, 0);
  applyDamageToPlayer(state, 1, 1, 'đòn Trảm', 'WATER');
  assert.equal(state.players[0].hp, 3);
}]);
for (const token of ['SKIP', 'EQUIPMENT:armor']) checks.push([`Trực Thuyền ${token} survives persistence and completes once`, () => {
  let state = game();
  state.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT), card('horse', S.DEFENSIVE_HORSE, C.EQUIPMENT)];
  state.players[0].equipments = [card('range', S.WEAPON, C.EQUIPMENT, 'Heart', 'Vũ khí')];
  state.players[0].equipments[0].range = 3;
  hit(state);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.targetCardSelection.effectType, 'TRUC_THUYEN');
  assert.equal(sanitizeGameStateForClient(state, 1).targetCardSelection.options.length, 3);
  state = hydrateGameState(JSON.parse(JSON.stringify(state)));
  const before = JSON.stringify(state.players);
  assert.ok(handleRespondAction(state, 2, true, null, token).error);
  assert.ok(handleRespondAction(state, 1, true, null, 'HAND:0').error);
  assert.equal(JSON.stringify(state.players), before);
  assert.ok(handleRespondAction(state, 1, true, null, token).success);
  assert.equal(state.players[1].equipments.length, token === 'SKIP' ? 2 : 1);
  assert.equal(state.players[1].hp, 3);
  assert.equal(state.phase, 'PLAY');
  assert.equal(state.targetCardSelection, null);
  assert.equal(state.actionHistory.filter(action => action.type === 'TRUC_THUYEN_DESTROY').length, token === 'SKIP' ? 0 : 1);
  assert.ok(handleRespondAction(state, 1, true, null, token).error);
}]);
checks.push(['Trực Thuyền does not trigger after Dodge or a non-water Slash', () => {
  for (const dodge of [false, true]) {
    const state = game();
    state.players[0].hand = [card('slash', S.ATTACK_FIRE, C.BASIC, 'Heart', 'Trảm Hỏa')];
    state.players[1].hand = [card('dodge')];
    state.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT)];
    assert.ok(handlePlayCard(state, 1, 'slash', 2, { thauThuyConvert: dodge }).success);
    assert.ok(handleRespondAction(state, 2, dodge, dodge ? 'dodge' : null).success);
    assert.equal(state.phase, 'PLAY');
    assert.equal(state.targetCardSelection, null);
    assert.equal(state.players[1].equipments.length, 1);
    assert.equal(state.players[1].hp, dodge ? 4 : 3);
  }
}]);
checks.push(['Trực Thuyền resumes after a dying victim is rescued', () => {
  let state = game();
  state.players[1].hp = 1;
  state.players[1].hand = [card('peach', S.PEACH, C.BASIC, 'Heart', 'Bánh Chưng')];
  state.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT)];
  hit(state);
  assert.equal(state.phase, 'AWAIT_NEAR_DEATH');
  while (state.waitingTargetSeat !== 2) assert.ok(handleRespondAction(state, state.waitingTargetSeat, false).success);
  assert.equal(state.waitingTargetSeat, 2);
  state = hydrateGameState(JSON.parse(JSON.stringify(state)));
  assert.ok(handleRespondAction(state, 2, true, 'peach').success);
  assert.equal(state.players[1].hp, 1);
  assert.equal(state.targetCardSelection?.effectType, 'TRUC_THUYEN');
  assert.ok(handleRespondAction(state, 1, true, null, 'EQUIPMENT:armor').success);
  assert.equal(state.players[1].equipments.length, 0);
  assert.equal(state.phase, 'PLAY');
}]);
checks.push(['Trực Thuyền timeout completes the pending attack', () => {
  const state = game();
  state.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT)];
  hit(state);
  assert.ok(executeFallbackReactionForSeat(state, 1, state.players[0]).success);
  assert.equal(state.phase, 'PLAY');
  assert.equal(state.targetCardSelection, null);
  assert.equal(state.players[1].hp, 3);
}]);

let failures = 0;
for (const [name, check] of checks) {
  try { check(); console.log(`PASS ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}\n${error.stack}`); }
}
assert.equal(failures, 0, `${failures}/${checks.length} hero 60 checks failed`);
console.log(`PASS Hero 60 audit: ${checks.length} checks`);
