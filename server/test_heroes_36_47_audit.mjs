import assert from 'node:assert/strict';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';
import { initGame, getDistance, handlePlayCard, handleUseSkill, handleRespondAction } from './functions/game-engine/src/gameEngine.js';

function game(heroes) {
  const state = initGame('audit-36-47', heroes.map((id, i) => ({ seat: i + 1, heroId: `HERO_${id}` })));
  for (const p of state.players) Object.assign(p, { hand: [], equipments: [], judgements: [], hp: p.maxHp, usedSkills: {} });
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, _deck: [], _discard: [] });
  return state;
}
const equipment = (id, name, subType = S.WEAPON, suit = 'Spade') => ({ id, name, category: C.EQUIPMENT, subType, suit, rank: 7, range: 2 });
const drawnCard = id => ({ id, name: 'Đỡ', category: C.BASIC, subType: S.DODGE, suit: 'Diamond', rank: 2 });

for (const [name, subType, payload] of [
  ['Phủ Để Trừu Tân', S.PHU_DE_TRUU_TAN, {}],
  ['Hịch Tướng Sĩ', S.HICH_TUONG_SI, { targetSeats: [2] }],
  ['Xích Tâm Tỏa', S.IRON_CHAIN, { targetSeats: [3, 2] }],
]) {
  const state = game([1, 37, 1, 1]);
  state.players[1].hp = 1;
  state.players[1].equipments = [equipment('target-equip', 'Kiếm Thuận Thiên')];
  state.players[0].hand = [{ ...drawnCard('scroll'), name, category: C.INSTANT_SCROLL, subType }];
  const result = handlePlayCard(state, 1, 'scroll', subType === S.IRON_CHAIN ? 3 : 2, payload);
  assert.equal(result.code, 'NGOA_TRIEU_BLOCKED', `Ngọa Triều must block targeted non-damaging ${name}`);
  assert.equal(state.players[0].hand[0].id, 'scroll', 'A rejected scroll stays in hand');
  assert.equal(Boolean(state.players[1].isChained), false);
}

for (const subType of [S.IRON_CHAIN, S.HICH_TUONG_SI]) {
  const state = game([37, 1, 1, 1]);
  state.players[0].hp = 1;
  state.players[0].hand = [{ ...drawnCard('recast'), category: C.INSTANT_SCROLL, subType }];
  state._deck = [drawnCard('replacement')];
  assert.ok(handlePlayCard(state, 1, 'recast', 0, { recast: true }).success, 'Ngọa Triều permits recasting without a target');
  assert.equal(state.players[0].hand[0].id, 'replacement');
}

{
  const state = game([37, 1, 1, 1]);
  const p = state.players[0];
  p.hp = 2;
  const yellow = equipment('yellow', 'Kiếm Thuận Thiên', S.WEAPON, 'Club');
  const black = equipment('black', 'Kiếm Thuận Thiên');
  p.hand = [yellow, black];
  assert.ok(handleUseSkill(state, 1, 'Trác Lạc', 0, yellow.id).error, 'Trác Lạc must reject Vàng and preserve the selected hand');
  assert.deepEqual(p.hand.map(c => c.id), ['yellow', 'black']);
  assert.ok(handleUseSkill(state, 1, 'Trác Lạc', 0, 'missing').error, 'Trác Lạc must not silently consume a different card');
  assert.equal(p.hand.length, 2);
  assert.ok(handleUseSkill(state, 1, 'Trác Lạc', 0, black.id).success, 'A black equipment card in hand is valid wine');
  assert.equal(p.wineBonusDamage, 1);
  Object.assign(state, { phase: 'AWAIT_NEAR_DEATH', nearDeathVictimSeat: 1, waitingTargetSeat: 1 });
  p.hp = 0;
  assert.ok(handleRespondAction(state, 1, true, yellow.id).error, 'Trác Lạc self rescue must reject Vàng');
  assert.equal(p.hp, 0);
  assert.equal(p.hand[0].id, yellow.id);
  p.hand.push(black);
  assert.ok(handleRespondAction(state, 1, true, black.id).success, 'Trác Lạc self rescue accepts black equipment');
  assert.equal(p.hp, 1);
}

{
  const state = game([38, 1, 1, 1]);
  state._deck = [drawnCard('last-deck-card')];
  state._discard = [drawnCard('reshuffled-card')];
  assert.ok(handleUseSkill(state, 1, 'Mưu Định').success);
  assert.deepEqual(state.pendingMuuDinh.cards.map(c => c.id), ['last-deck-card', 'reshuffled-card'], 'Mưu Định refills after revealing the last deck card');
  assert.ok(handleRespondAction(state, 1, true, 'reshuffled-card', null, null, 2).success);
  assert.equal(state.players[1].hand[0].id, 'reshuffled-card');
  assert.equal(state._deck.at(-1).id, 'last-deck-card', 'The unchosen revealed card returns to the top');
}

{
  const state = game([45, 1, 1, 1]);
  assert.equal(getDistance(state, 2, 1), 2, 'Phò Vương grants its defensive horse when everyone has zero equipment');
  assert.equal(getDistance(state, 1, 3), 1, 'Phò Vương grants its offensive horse when everyone has zero equipment');
  state.players[1].equipments = [equipment('other', 'Kiếm Thuận Thiên')];
  assert.equal(getDistance(state, 2, 1), 1, 'Phò Vương switches off below the maximum equipment count');
  assert.equal(getDistance(state, 1, 3), 2);
  state.players[0].equipments = [equipment('own', 'Kiếm Thuận Thiên')];
  assert.equal(getDistance(state, 2, 1), 2, 'Tied maximum equipment still grants Phò Vương');
}

for (const hero of [16, 1, 48]) {
  const state = game([36, hero, 1, 1]);
  const [giver, receiver] = state.players;
  state._deck = [drawnCard('draw-1'), drawnCard('draw-2')];
  receiver.hp = 1;
  receiver.aoBaoCharges = 0;
  const incoming = hero === 1 ? equipment('armor', 'Áo Bào Hoàng Tộc', S.ARMOR)
    : equipment('new', 'Kiếm Thuận Thiên');
  giver.hand = [incoming];
  if (hero === 16) receiver.equipments = [equipment('old', 'Song Cung Mường Nhạ')];
  assert.ok(handleUseSkill(state, 1, 'Trao Bào', 2, incoming.id).success);
  assert.ok(handleRespondAction(state, 2, true).success);
  if (hero === 16) assert.deepEqual(receiver.equipments.map(c => c.id), ['old', 'new'], 'Trao Bào must preserve the first Lực Địch weapon');
  if (hero === 1) assert.equal(receiver.aoBaoCharges, 2, 'Trao Bào must charge newly equipped Áo Bào');
  if (hero === 48) {
    assert.equal(receiver.hp, 3, 'Khai Sáng heals in addition to the Trao Bào heal');
    assert.equal(receiver.usedSkills.KhaiSang, true);
  }
}

{
  const state = game([36, 1, 1, 1]);
  state._deck = [drawnCard('giver-draw'), drawnCard('receiver-draw')];
  state.players[0].hand = [equipment('NoThan-gift', 'Nỏ Thần Kim Quy')];
  handleUseSkill(state, 1, 'Trao Bào', 2, 'NoThan-gift');
  handleRespondAction(state, 2, true);
  assert.equal(state.players[1].hand.length, 1, 'Chế Nỏ triggers when Trao Bào equips Nỏ');
}

console.log('PASS heroes 36-47 audit: Ngọa Triều, Trác Lạc, Mưu Định, Phò Vương, Trao Bào equipment effects');
