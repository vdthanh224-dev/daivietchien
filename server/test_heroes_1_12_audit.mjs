import assert from 'node:assert/strict';
import { initGame, handlePlayCard, handleRespondAction, handleAIReaction, tickGameState } from './functions/game-engine/src/gameEngine.js';

function uatKhi(isAI = false) {
  const state = initGame('uat-khi-two-targets', [1, 3, 1, 1].map((hero, index) => ({
    seat: index + 1, heroId: `HERO_${hero}`, isAI: index === 1 && isAI,
  })));
  for (const player of state.players) {
    player.hand = [];
    player.equipments = [];
    player.judgements = [];
    player.hp = player.maxHp - 1;
    player.usedSkills = {};
  }
  state.players[1].lostSkills = ['HICH_NGHIA'];
  state.players[1].hp = 1;
  state.players[0].hand = [{ id: 'fatal', name: 'Trảm', suit: 'Spade', rank: 7, category: 0, subType: 0 }];
  state._deck = Array.from({ length: 10 }, (_, index) => ({
    id: `draw-${index}`, name: 'Đỡ', suit: 'Heart', rank: 3, category: 0, subType: 1,
  }));
  state._discard = [];
  state.phase = 'PLAY';
  state.turnSeat = 1;
  state.slashesUsedThisTurn = 0;
  state.activeCard = null;
  assert.equal(handlePlayCard(state, 1, 'fatal', 2).success, true);
  assert.equal(handleRespondAction(state, 2, false, null).success, true);
  for (let attempts = 0; state.phase === 'AWAIT_NEAR_DEATH' && attempts < 8; attempts++) {
    assert.equal(handleRespondAction(state, state.waitingTargetSeat, false, null).success, true);
  }
  assert.equal(state.phase, 'AWAIT_UAT_KHI_TARGET');
  return state;
}

// A human may choose any two living people, including an enemy after their ally.
{
  const state = uatKhi();
  assert.equal(handleRespondAction(state, 2, true, '4').success, true);
  assert.equal(state.phase, 'AWAIT_UAT_KHI_TARGET', 'Uất Khí must offer the human a second target after choosing their only ally');
  assert.equal(handleRespondAction(state, 2, true, '1').success, true);
  assert.equal(state.phase, 'PLAY');
  for (const seat of [1, 4]) {
    const player = state.players[seat - 1];
    assert.equal(player.hp, player.maxHp);
    assert.equal(player.hand.length, 2);
  }
}

// The AI may still finish once all allies have benefited.
{
  const state = uatKhi(true);
  assert.equal(handleAIReaction(state, 2).success, true);
  assert.equal(state.phase, 'PLAY');
  assert.equal(state.players[3].hand.length, 2);
  assert.equal(state.players[0].hand.length, 0);
}

// Timeout assistance must finish after helping the ally, without another 40s wait.
{
  const state = uatKhi();
  state.timerStartAt = Date.now() - 41_000;
  assert.equal(tickGameState(state).changed, true);
  assert.equal(state.phase, 'PLAY');
  assert.equal(state.players[3].hand.length, 2);
  assert.equal(state.players[0].hand.length, 0);
}

console.log('[TEST PASS] Hero 1-12 audit: Uất Khí human second target, AI and timeout ally choice');
