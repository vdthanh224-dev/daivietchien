import assert from 'node:assert/strict';
import { createDeck80 } from './functions/game-engine/src/deck.js';
import { initGame, handleUseSkill, handleRespondAction, handlePlayCard } from './functions/game-engine/src/gameEngine.js';

function fresh() {
  const state = initGame('phuc-kich', [59, 1, 1, 1].map((hero, i) => ({ seat:i+1, team:i%2, heroId:`HERO_${hero}` })));
  Object.assign(state, { phase:'PLAY', turnSeat:1 });
  for (const p of state.players) Object.assign(p, { hand:[], equipments:[], judgements:[] });
  const sword = { ...createDeck80().find(c => c.name === 'Kiếm Thuận Thiên'), suit: 'Spade' };
  state.players[0].hand = [sword];
  state.players[1].hand = [{ id:'loot', name:'Đỡ', suit:'Heart', category:0, subType:3 }];
  return { state, sword, caster:state.players[0] };
}
{
  const { state, sword, caster } = fresh();
  const result = handleUseSkill(state, 1, 'Phục Kích', 2, sword.id);
  assert.equal(result.success, true, result.error);
  assert.equal(state.targetCardSelection.operation, 'STEAL');
  assert.equal(caster.equipments.length, 0);
  assert.equal(handleRespondAction(state, 1, true, '', 'HAND:0').success, true);
  assert(caster.hand.some(c => c.id === 'loot'));
  caster.hand.push({ ...sword, id:'second' });
  assert(handleUseSkill(state, 1, 'Phục Kích', 2, 'second').error);
  assert(caster.hand.some(c => c.id === 'second'));
}
for (const failure of ['white', 'equipped', 'distance', 'empty', 'immune', 'outside-turn']) {
  const { state, sword, caster } = fresh();
  if (failure === 'white') sword.suit = 'Diamond';
  if (failure === 'equipped') { caster.hand = []; caster.equipments = [sword]; }
  if (failure === 'empty') state.players[1].hand = [];
  if (failure === 'immune') state.players[1].heroId = 'HERO_46';
  if (failure === 'outside-turn') state.turnSeat = 2;
  const target = failure === 'distance' ? 3 : 2;
  const before = JSON.stringify([caster.hand, caster.equipments]);
  assert(handleUseSkill(state, 1, 'Phục Kích', target, sword.id).error, failure);
  assert.equal(JSON.stringify([caster.hand, caster.equipments]), before, failure);
  assert(!caster.usedSkills?.PhucKichUsed, failure);
}
// Ordinary play must still equip the sword when the conversion was not chosen.
{
  const { state, sword, caster } = fresh();
  assert.equal(handlePlayCard(state, 1, sword.id).success, true);
  assert(caster.equipments.some(c => c.id === sword.id));
}
console.log('PASS Phục Kích: black sword, steal, once/turn, invalid costs/targets and ordinary equipment');
