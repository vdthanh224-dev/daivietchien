import assert from 'node:assert/strict';
import { initGame, handlePlayCard, handleUseSkill, handleRespondAction, handleEndTurn, applyDamageToPlayer, sanitizeGameStateForClient } from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';

const card = (id, subType = S.ATTACK_NORMAL, category = C.BASIC, suit = 'Heart', name = 'Trảm') => ({ id, subType, category, suit, name, rank: 7 });
function game(ids) {
  const state = initGame('heroes-13-24-audit', ids.map((heroId, index) => ({ seat: index + 1, heroId, generalName: `P${index + 1}` })));
  for (const player of state.players) Object.assign(player, { hand: [], equipments: [], judgements: [], usedSkills: {}, hp: player.maxHp });
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, activeCard: null, slashesUsedThisTurn: 0, _deck: Array.from({ length: 40 }, (_, i) => card(`draw-${i}`)), _discard: [], turnDamageDealt: false });
  return state;
}
let failures = 0;
function check(name, run) {
  try { run(); console.log(`PASS ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
}
for (const redirect of [false, true]) {
  for (const attacker of ['HERO_13', 'HERO_7']) check(`${attacker} unavoidable Slash survives Nghịch Ý ${redirect ? 'redirect' : 'decline'}`, () => {
    const state = game([attacker, 'HERO_21', 'SOLDIER', 'SOLDIER']);
    state.players[0].turnsTaken = 1;
    state.players[0].hand = [card('attack', S.ATTACK_NORMAL, C.BASIC, 'Spade')];
    state.players[1].hand = [card('cost')];
    assert.equal(handlePlayCard(state, 1, 'attack', 2).success, true);
    assert.equal(state.phase, 'AWAIT_NGHICH_Y');
    const result = redirect ? handleUseSkill(state, 2, 'Nghịch Ý', 3, 'cost') : handleRespondAction(state, 2, false, null);
    assert.equal(result.success, true, result.error);
    assert.equal(state.players[redirect ? 2 : 1].hp, state.players[redirect ? 2 : 1].maxHp - 1);
    assert.notEqual(state.phase, 'AWAIT_SLASH_DEFENSE', 'Unavoidable Slash must not offer Dodge');
    assert.equal(state.slashesUsedThisTurn, 1, 'Resuming must not count a second Slash');
  });
}
check('Nghịch Ý rejects empty-handed Dạ Trạch before charging its cost', () => {
  const state = game(['HERO_1', 'HERO_21', 'HERO_14', 'SOLDIER']);
  state.players[0].hand = [card('attack')];
  state.players[1].hand = [card('cost')];
  state.players[1].equipments = [{ ...card('weapon', S.WEAPON, C.EQUIPMENT), range: 2 }];
  handlePlayCard(state, 1, 'attack', 2);
  assert.match(handleUseSkill(state, 2, 'Nghịch Ý', 3, 'cost').error, /Dạ Trạch/);
  assert.equal(state.players[1].hand[0].id, 'cost');
  assert.equal(state.activeCard.targetSeat, 2);
});
check('Nghịch Ý reevaluates armor on the new target', () => {
  const state = game(['HERO_1', 'HERO_21', 'SOLDIER', 'SOLDIER']);
  state.players[0].hand = [card('attack')];
  state.players[1].hand = [card('cost')];
  state.players[2].equipments = [card('armor', S.ARMOR, C.EQUIPMENT, 'Club', 'Giáp Đồng Sơn Vi')];
  handlePlayCard(state, 1, 'attack', 2);
  assert.equal(handleUseSkill(state, 2, 'Nghịch Ý', 3, 'cost').success, true);
  assert.equal(state.players[2].hp, state.players[2].maxHp);
  assert.equal(state.lastAction.type, 'SLASH_BLOCKED_BY_ARMOR');
});
check('Dũng Nữ still requires two Dodges after Nghịch Ý declines', () => {
  const state = game(['HERO_5', 'HERO_21', 'SOLDIER', 'SOLDIER']);
  state.players[0].hp = 1;
  state.players[0].hand = [card('attack')];
  state.players[1].hand = [card('dodge-1', S.DODGE), card('dodge-2', S.DODGE)];
  handlePlayCard(state, 1, 'attack', 2);
  handleRespondAction(state, 2, false, null);
  assert.equal(state.activeCard.requiredDodgeCount, 2);
  assert.equal(handleRespondAction(state, 2, true, 'dodge-1').success, true);
  assert.equal(state.phase, 'AWAIT_SLASH_DEFENSE');
  assert.equal(handleRespondAction(state, 2, true, 'dodge-2').success, true);
});
check('Dẫn Cầu allows refusal then takes two selected cards', () => {
  const state = game(['HERO_21', 'SOLDIER', 'SOLDIER', 'SOLDIER']);
  state.players[0].hand = [card('gift')];
  state.players[1].hand = [card('victim-card')];
  assert.equal(handleUseSkill(state, 1, 'Dẫn Cầu', 2, 'gift|3').success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  while (state.phase === 'AWAIT_TARGET_CARD') assert.equal(handleRespondAction(state, 1, true, null, state.targetCardSelection.options[0].token).success, true);
  assert.equal(state.players[0].hand.length, 2);
  assert.equal(state.players[1].hand.length, 0);
  assert.match(handleUseSkill(state, 1, 'Dẫn Cầu', 2, 'gift|3').error, /1 lần/);
});
check('Thủy Chiến converts both accepted colors and blocks Bãi Cọc on Ngô Quyền', () => {
  for (const suit of ['Diamond', 'Club']) {
    const state = game(['HERO_22', 'SOLDIER', 'SOLDIER', 'SOLDIER']);
    state.players[0].hand = [card('cost', S.WEAPON, C.EQUIPMENT, suit)];
    assert.equal(handleUseSkill(state, 1, 'Thủy Chiến', 2, 'cost').success, true);
    assert.equal(state.players[1].judgements[0].subType, S.BAI_COC_BACH_DANG);
  }
  const state = game(['HERO_17', 'HERO_22', 'SOLDIER', 'SOLDIER']);
  state.players[0].hand = [card('a'), card('b')];
  assert.match(handleUseSkill(state, 1, 'Vạn An', 2, 'a|b').error, /Thủy Chiến/);
  assert.equal(state.players[0].hand.length, 2);
});
check('Đoạt Vị collects hand and equipment after a death', () => {
  const state = game(['HERO_23', 'SOLDIER', 'SOLDIER', 'SOLDIER']);
  state.players[1].hp = 1;
  state.players[1].hand = [card('loot-hand')];
  state.players[1].equipments = [card('loot-equip', S.WEAPON, C.EQUIPMENT)];
  applyDamageToPlayer(state, 2, 1, 'test', 'NORMAL', false, { skipNghiaTu: true });
  while (state.phase === 'AWAIT_NEAR_DEATH') assert.equal(handleRespondAction(state, state.waitingTargetSeat, false, null).success, true);
  assert.equal(state.players[1].isAlive, false);
  assert.deepEqual(state.players[0].hand.map(c => c.id).sort(), ['loot-equip', 'loot-hand']);
});
check('Thiên Cảm recasts delayed cards and clears them at 1 HP', () => {
  const state = game(['HERO_24', 'SOLDIER', 'SOLDIER', 'SOLDIER']);
  state.players[0].hand = [card('cost', S.ACEDIA, C.DELAYED_SCROLL)];
  assert.equal(handleUseSkill(state, 1, 'Thiên Cảm', 0, 'cost').success, true);
  assert.equal(state.players[0].hand.length, 2);
  state.players[0].judgements = [card('attached', S.ACEDIA, C.DELAYED_SCROLL)];
  state.players[0].hp = 2;
  applyDamageToPlayer(state, 1, 1, 'test', 'NORMAL', false, { skipNghiaTu: true });
  assert.equal(state.players[0].judgements.length, 0);
  state.phase = 'PLAY'; state.turnSeat = 2;
  state.players[1].hand = [card('blocked', S.ACEDIA, C.DELAYED_SCROLL)];
  assert.equal(handlePlayCard(state, 2, 'blocked', 1).blocked, true);
  assert.equal(state.players[1].hand.length, 1);
});
check('Ẩn Tích stores one hidden card, keeps it private, and spends it as Dodge', () => {
  const state = game(['HERO_24', 'SOLDIER', 'SOLDIER', 'SOLDIER']);
  state.players[0].hand = [card('hidden')];
  assert.equal(handleEndTurn(state, 1).success, true);
  assert.equal(state.phase, 'AWAIT_AN_TICH');
  assert.equal(handleRespondAction(state, 1, true, 'hidden').success, true);
  assert.equal(sanitizeGameStateForClient(state, 2).players[0].anTichCards.length, 0);
  assert.equal(sanitizeGameStateForClient(state, 1).players[0].anTichCards[0].id, 'hidden');
  state.players[1].hand = [card('attack')];
  assert.equal(handlePlayCard(state, 2, 'attack', 1).success, true);
  assert.equal(handleRespondAction(state, 1, true, 'AN_TICH').success, true);
  assert.equal(state.players[0].anTichCards.length, 0);
  assert.equal(state.players[0].hp, state.players[0].maxHp);
});
assert.equal(failures, 0, `${failures} audit checks failed`);
