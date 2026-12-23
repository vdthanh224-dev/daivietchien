import assert from 'node:assert/strict';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';
import { getDistance, handleEndTurn, handlePlayCard, handleRespondAction, handleUseSkill, hydrateGameState, initGame } from './functions/game-engine/src/gameEngine.js';

const card = (id, subType = S.DODGE, category = C.BASIC, suit = 'Heart') => ({ id, name: id, suit, rank: 5, category, subType });
function game(heroId, seat = 1) {
  const state = initGame('heroes-25-35-audit', [1, 2, 3, 4].map(seat => ({ seat, heroId: 'SOLDIER' })));
  for (const player of state.players) Object.assign(player, { hand: [], equipments: [], judgements: [], hp: 4, maxHp: 4, usedSkills: {}, isAI: false });
  state.players[seat - 1].heroId = heroId;
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, activeCard: null, status: 'PLAYING', slashesUsedThisTurn: 0 });
  state._deck = Array.from({ length: 60 }, (_, index) => card(`draw-${index}`));
  state._discard = [];
  return state;
}

const checks = [
  ['Nam Tấn draws exactly once when using Trảm', () => {
    const state = game('HERO_25');
    state.players[0].hand = [card('slash', S.ATTACK_NORMAL)];
    assert.ok(handlePlayCard(state, 1, 'slash', 2).success);
    assert.equal(state.players[0].hand.length, 1);
    assert.equal(state.actionHistory.filter(action => action.type === 'NAM_TAN_DRAW').length, 1);
    assert.ok(handleRespondAction(state, 2, false).success);
    assert.equal(state.players[0].hand.length, 1);
  }],
  ['Bình Sạn rejects invalid costs without mutation and draws after destruction', () => {
    const state = game('HERO_25');
    state.players[0].hand = [card('invalid'), card('cost', S.WEAPON, C.EQUIPMENT)];
    state.players[1].hand = [card('victim')];
    const before = JSON.stringify(state.players);
    assert.ok(handleUseSkill(state, 1, 'Bình Sạn', 2, 'invalid').error);
    assert.equal(JSON.stringify(state.players), before);
    assert.ok(handleUseSkill(state, 1, 'Bình Sạn', 2, 'cost').success);
    assert.ok(handleRespondAction(state, 1, true, '', 'HAND:0').success);
    assert.equal(state.players[0].hand.length, 2);
    assert.ok(state._discard.some(value => value.id === 'victim'));
  }],
  ['Cố Thủ adds defensive distance only while wearing armor', () => {
    const state = game('HERO_26', 2);
    assert.equal(getDistance(state, 1, 2), 1);
    state.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT)];
    assert.equal(getDistance(state, 1, 2), 2);
    assert.equal(getDistance(state, 2, 1), 1);
  }],
  ['Tây Phu enters the normal Diệu Kế Phá Mưu chain', () => {
    const state = game('HERO_28');
    state.players[0].hand = [card('cost-a'), card('cost-b')];
    state.players[1].hand = [card('nullify', S.FLAWLESS_DEFENSE, C.INSTANT_SCROLL)];
    assert.ok(handleUseSkill(state, 1, 'Tây Phu', 2, 'cost-a|cost-b').success);
    assert.equal(state.phase, 'AWAIT_NULLIFY');
    assert.equal(state.waitingTargetSeat, 2);
    assert.ok(handleRespondAction(state, 2, true, 'nullify').success);
    assert.equal(state.phase, 'PLAY');
    assert.equal(state.players[1].hp, 4);
    assert.equal(state.players[0].hand.length, 0);
  }],
  ['Định Quốc creates a correctly classified instant Huyết Chiến', () => {
    const state = game('HERO_33');
    state.players[0].hand = [card('black', S.WEAPON, C.EQUIPMENT, 'Spade')];
    state.players[1].hand = [card('nullify', S.FLAWLESS_DEFENSE, C.INSTANT_SCROLL)];
    assert.ok(handleUseSkill(state, 1, 'Định Quốc', 2, 'black').success);
    assert.equal(state.phase, 'AWAIT_NULLIFY');
    assert.equal(state.nullifyChain.rootCard.category, C.INSTANT_SCROLL);
  }],
  ['Tận Trung resets its two-use cap for every player turn', () => {
    const state = game('HERO_33', 2);
    const caster = state.players[0];
    const owner = state.players[1];
    for (let index = 0; index < 3; index++) {
      const duel = card(`duel-${index}`, S.BLOOD_BATTLE, C.INSTANT_SCROLL);
      caster.hand.push(duel);
      assert.ok(handlePlayCard(state, 1, duel.id, 2).success);
      assert.ok(handleRespondAction(state, 2, false).success);
    }
    assert.equal(owner.usedSkills.tanTrungCount, 2);
    assert.equal(owner.hand.length, 2);
    assert.ok(handleEndTurn(state, 1).success);
    assert.equal(state.turnSeat, 2);
    assert.equal(owner.usedSkills.tanTrungCount || 0, 0);
    const before = owner.hand.length;
    owner.hand.push(card('new-turn-duel', S.BLOOD_BATTLE, C.INSTANT_SCROLL));
    assert.ok(handlePlayCard(state, 2, 'new-turn-duel', 1).success);
    assert.ok(handleRespondAction(state, 1, false).success);
    assert.equal(owner.hand.length, before + 1);
  }],
];

for (const attacker of ['HERO_13', 'HERO_7', 'HERO_35']) for (const nghichY of [false, true]) for (const accepts of [false, true]) {
  checks.push([`${attacker} unavoidable Slash survives Cận Vệ ${accepts ? 'accept' : 'decline'}${nghichY ? ' after Nghịch Ý' : ''}`, () => {
    let state = game(attacker);
    state.players[0].turnsTaken = 1;
    state.players[0].hand = [{ ...card('slash', S.ATTACK_NORMAL, C.BASIC, 'Spade'), rank: 9 }, { ...card('low'), rank: 1 }];
    state.players[1].heroId = nghichY ? 'HERO_21' : 'SOLDIER';
    state.players[1].hand = [card('cost')];
    state.players[3].heroId = 'HERO_32';
    assert.ok(handlePlayCard(state, 1, 'slash', 2, attacker === 'HERO_35' ? { phaTongCardId: 'low' } : {}).success);
    if (nghichY) {
      assert.equal(state.phase, 'AWAIT_NGHICH_Y');
      state = hydrateGameState(JSON.parse(JSON.stringify(state)));
      assert.ok(handleRespondAction(state, 2, false).success);
    }
    assert.equal(state.phase, 'AWAIT_CAN_VE');
    state = hydrateGameState(JSON.parse(JSON.stringify(state)));
    const victim = state.players[accepts ? 3 : 1];
    const beforeHp = victim.hp;
    assert.ok(handleRespondAction(state, 4, accepts).success);
    assert.equal(victim.hp, beforeHp - 1);
    assert.notEqual(state.phase, 'AWAIT_SLASH_DEFENSE');
    assert.equal(state.slashesUsedThisTurn, 1);
  }]);
}
for (const accepts of [false, true]) checks.push([`Dũng Nữ preserves two Dodges after Cận Vệ ${accepts ? 'accept' : 'decline'}`, () => {
  const state = game('HERO_5');
  state.players[0].hp = 1;
  state.players[0].hand = [card('slash', S.ATTACK_NORMAL)];
  state.players[1].heroId = 'HERO_21';
  state.players[1].hand = [card('cost')];
  state.players[3].heroId = 'HERO_32';
  assert.ok(handlePlayCard(state, 1, 'slash', 2).success);
  assert.ok(handleRespondAction(state, 2, false).success);
  assert.ok(handleRespondAction(state, 4, accepts).success);
  assert.equal(state.phase, 'AWAIT_SLASH_DEFENSE');
  assert.equal(state.activeCard.requiredDodgeCount, 2);
}]);
checks.push(['Cận Vệ still checks the new target armor before unavoidable damage', () => {
  const state = game('HERO_13');
  state.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, 'Spade')];
  state.players[1].heroId = 'HERO_21';
  state.players[1].hand = [card('cost')];
  state.players[3].heroId = 'HERO_32';
  state.players[3].equipments = [{ ...card('armor', S.ARMOR, C.EQUIPMENT), name: 'Giáp Đồng Sơn Vi' }];
  assert.ok(handlePlayCard(state, 1, 'slash', 2).success);
  assert.ok(handleRespondAction(state, 2, false).success);
  assert.ok(handleRespondAction(state, 4, true).success);
  assert.equal(state.players[3].hp, 4);
  assert.equal(state.phase, 'PLAY');
  assert.equal(state.lastAction.type, 'SLASH_BLOCKED_BY_ARMOR');
}]);

let failures = 0;
for (const [name, check] of checks) {
  try { check(); console.log(`PASS ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
}
assert.equal(failures, 0, `${failures} hero audit checks failed`);
