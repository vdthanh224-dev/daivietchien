import assert from "node:assert/strict";
import { getMatchResult, hydrateGameState, initGame, masteryDisplay, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";
import { buildMatchRewards } from "./functions/game-engine/src/rewardRegistry.js";

const full = { matchId: "mastery", seat: 1, modeId: "2v2", stats: { damageDealt: 4, kills: 1 }, bounty: { id: "BOUNTY_DMG_4" }, isWinner: true };
for (const [change, xp] of [
  [{}, 65], [{ modeId: "practice_2v2" }, 0], [{ isDisconnected: true }, 0],
  [{ stats: {} }, 0], [{ modeId: "tutorial" }, 0], [{ stats: { cardsPlayed: 2 }, isWinner: false }, 15],
  [{ modeId: "boss_coop" }, 65],
]) assert.equal(buildMatchRewards({ ...full, ...change }).masteryXP, xp);

assert.deepEqual(masteryDisplay({ masteryTier: 99, frameId: "mastery_dragon" }), { masteryTier: 10, frameId: "mastery_dragon" });
for (const frameId of ["mastery_dragon", "unknown", "constructor"]) assert.equal(masteryDisplay({ masteryTier: 5, frameId }).frameId, "default");
const players = [47,56,53,1].map((id, i) => ({ seat: i+1, heroId: "HERO_"+id }));
const plain = initGame("plain", players, "2v2");
Object.assign(players[0], { masteryTier: 8, frameId: "mastery_gold_aura" });
const state = hydrateGameState(initGame("mastery", players, "2v2"));
assert.equal(state.players[0].maxHp, plain.players[0].maxHp);
const view = sanitizeGameStateForClient(state, 2);
assert.equal(view.players[0].frameId, "mastery_gold_aura");
assert.equal(view.players[0].masteryTier, 8);
state.status = "FINISHED";
state.result = { matchId: "mastery", finishedAt: 100, winningSeats: [1] };
Object.assign(state.matchStatsBySeat[1], full.stats);
state.players[0].bounty = full.bounty;
assert.equal(getMatchResult(state, 1).heroId, "HERO_47");
assert.equal(getMatchResult(state, 1).masteryXP, 65);
assert.equal(getMatchResult(state, 2).heroId, "HERO_56");
assert.equal(getMatchResult(state, 2).masteryXP, 0);
console.log("PASS mastery XP, seat attribution, opponent cosmetics and hydration");
