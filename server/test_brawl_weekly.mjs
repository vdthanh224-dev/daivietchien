import assert from "node:assert/strict";
import { initGame, tickGameState, getMatchResult, hydrateGameState, sanitizeGameStateForClient, handlePlayCard, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";
import { WEEKLY_MUTATORS, createBrawlDeck, getActiveWeeklyMutator, beginBrawlTurn, brawlSlash } from "./functions/game-engine/src/weeklyBrawl.js";

const laws = Object.keys(WEEKLY_MUTATORS);
const base = createBrawlDeck("");
const boosted = createBrawlDeck("MUA_CAM_NANG");
assert.equal(boosted.length, base.length);
assert.equal(new Set(boosted.map(c => c.id)).size, base.length);
for (const subtype of [11, 13, 15, 23, 24]) {
  const count = deck => deck.filter(c => c.subType === subtype).length;
  assert.equal(count(boosted), 2 * count(base));
}
const jan4 = Date.parse("2027-01-04T00:00:00+07:00");
assert.equal(getActiveWeeklyMutator(jan4 - 1), laws[2]); // ISO week 53
for (let i = 0; i < 5; i++) assert.equal(getActiveWeeklyMutator(jan4 + 604800000 * i), laws[i]);

const players = [1,2,3,4].map(seat => ({seat, heroId: "HERO_1"}));
const game = law => initGame("test-brawl", players, "brawl_weekly", {mutatorId:law});
assert.equal(initGame("normal", players, "2v2", {mutatorId:laws[0]}).mutatorId, "");
for (const law of laws) {
  const state = game(law);
  const resumed = hydrateGameState(JSON.parse(JSON.stringify(state)));
  assert.equal(resumed.mutatorId, law);
  assert.deepEqual(resumed._deck.map(c=>[c.id,c.suit]), state._deck.map(c=>[c.id,c.suit]));
  if (law === "KHO_BAU_HOANG_THANH") {
    const small = initGame("low-hp", players.map(p=>({...p,maxHp:3})), "brawl_weekly", {mutatorId:law});
    assert.equal(hydrateGameState(small).players[0].maxHp, 2);
  }
  assert.equal(sanitizeGameStateForClient(state, 2).mutatorId, law);
  { const teams = state.players.map(p => p.teamId); assert.equal(teams[0], teams[3]); assert.equal(teams[1], teams[2]); assert.notEqual(teams[0], teams[1]); } // A-B-B-A
  const cards = [...state._deck, ...state.players.flatMap(p => [...p.hand, ...p.equipments])];
  assert.equal(new Set(cards.map(c => c.id)).size, base.length);
  assert.equal(cards.length, base.length);
  assert.equal(state.deckCount, state._deck.length);
  if (law === "HUYET_CHIEN") {
    for (const p of state.players) {
      assert.equal(p.maxHp, 3);
      assert.equal(p.hp, 3);
      assert(p.hand.some(c=>c.subType===1) && p.hand.some(c=>c.subType===5));
      assert.equal(p.hand.length, p.seat === 4 || p.seat === 1 ? 7 : 6);
    }
    const low = initGame("huyet-low", players.map(p => ({ ...p, maxHp: 3, hp: 2 })), "brawl_weekly", { mutatorId: law });
    assert.equal(low.players[0].maxHp, 2);
    assert.equal(low.players[0].hp, 1);
  }
  if (law === "KHO_BAU_HOANG_THANH") for (const p of state.players) {
    assert.equal(p.maxHp, initGame("normal",players).players[0].maxHp - 1);
    assert.deepEqual(p.equipments.map(c=>c.subType===6 ? "weapon" : [7,8,9].includes(c.subType) ? "defense" : "unknown"), ["weapon","defense"]);
  }
  if (law === "LIEN_HOAN_NGU_HANH") {
    assert.equal(state.players.filter(p=>p.isChained).length, 2);
    for (const p of state.players) { p.isChained = true; p.isAlive = p.seat <= 2; }
    beginBrawlTurn(state);
    assert.deepEqual(state.players.map(p=>p.isChained), [true,true,false,false]);
    for (const seat of [1,2]) assert.equal(brawlSlash(state,base[0],seat).element, seat===1 ? "WATER" : "FIRE");
  }
  if (law === "VAN_TIEN") {
    const vtDeck = createBrawlDeck("VAN_TIEN");
    assert.equal(vtDeck.length, base.length);
    assert.equal(vtDeck.filter(c => c.subType === 18).length, 4);
    assert.equal(state.players[0].hand.length, 6);
    state.players[0].hand = base.filter(c=>c.subType===0).slice(0, 3);
    assert.equal(handlePlayCard(state, 1, state.players[0].hand[0].id, 2).success, true);
    if (state.phase === "AWAIT_SLASH_DEFENSE") handleRespondAction(state, 2, false, null);
    assert.ok(handlePlayCard(state, 1, state.players[0].hand[0].id, 2).error);
    const openingView = sanitizeGameStateForClient(state, 1);
    assert.equal(openingView.players[0].turnsTaken, 1);
    assert.equal(openingView.maxSlashesAllowed, 1);
    state.players[0].turnsTaken = 2;
    const resumedView = sanitizeGameStateForClient(hydrateGameState(JSON.parse(JSON.stringify(state))), 1);
    assert.equal(resumedView.players[0].turnsTaken, 2);
    assert.equal(resumedView.maxSlashesAllowed, 2);
    state.players[0].extraSlashLimit = 1;
    assert.equal(sanitizeGameStateForClient(state, 1).maxSlashesAllowed, 3);
    assert.equal(sanitizeGameStateForClient(state, 1).players[0].extraSlashLimit, 1);
    state.players[0].extraSlashLimit = 0;
    state.slashesUsedThisTurn = 0;
    for (let k = 0; k < 2; k++) {
      assert.equal(handlePlayCard(state, 1, state.players[0].hand[0].id, 2).success, true);
      if (state.phase === "AWAIT_SLASH_DEFENSE") handleRespondAction(state, 2, false, null);
    }
    assert.equal(state.slashesUsedThisTurn, 2);
    const arrow = vtDeck.find(c=>c.id.endsWith(":vt3"));
    const cardState = game(law);
    cardState.players[0].hand = [arrow];
    for (const p of cardState.players.slice(1)) p.hand = [];
    assert.equal(handlePlayCard(cardState, 1, arrow.id).success, true);
    assert(cardState._discard.some(c=>c.id === arrow.id && c.suit === "White"));
  }
}

const originalNow = Date.now, originalRandom = Math.random;
let now = jan4, seed = 1, matches = 0;
Date.now = () => now;
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
try {
  for (const [index, law] of laws.entries()) {
    for (let hero = 1; hero <= 50; hero++) {
      seed = 17 * hero + 71 * index + 1;
      const slots = players.map((p,i) => ({...p, heroId:"HERO_" + (1 + (hero - 1 + 13*i) % 50), isAI:i !== 0}));
      const state = initGame("brawl-ai-" + hero, slots, "brawl_weekly", {mutatorId:law});
      state.players[0].isAiTakeover = true;
      for (let step = 0; step < 6000 && state.status !== "FINISHED"; step++) {
        now += 3000;
        state.timerStartAt = now - 2600;
        tickGameState(state, []);
      }
      assert.equal(state.status, "FINISHED", law + " hero " + hero);
      assert.equal(getMatchResult(state, 1).rewardStats.cardsPlayed, state.matchStatsBySeat[1].cardsPlayed);
      matches++;
    }
  }
} finally { Date.now = originalNow; Math.random = originalRandom; }
console.log("PASS weekly brawl, ISO rollover, 5 rules and " + matches + " complete AI matches");
