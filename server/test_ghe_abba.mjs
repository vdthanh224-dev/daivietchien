import assert from "node:assert/strict";
import { initGame, applyDamageToPlayer, handleRespondAction, hydrateGameState, getDistance } from "./functions/game-engine/src/gameEngine.js";

const mk = (extra = {}) => [1, 2, 3, 4].map((seat) => ({
  seat, userId: `u${seat}`, generalName: `T${seat}`, heroId: `HERO_${seat + 14}`, maxHp: 4, isAI: true, ...extra[seat],
}));

// 1) Pattern A-B-B-A + starting hands, both named-team flips pinned.
for (const firstTeamId of ["dragon", "phoenix"]) {
  const s = initGame("abba", mk(), "2v2", { firstTeamId });
  const team = Object.fromEntries(s.players.map((p) => [p.seat, p.teamId]));
  assert.equal(team[1], firstTeamId);
  assert.equal(team[4], firstTeamId, "seat 4 is seat 1's teammate");
  assert.equal(team[2], team[3]);
  assert.notEqual(team[1], team[2]);
  assert.equal(s.players.find((p) => p.seat === 4).hand.length, 5, "last player starts with 5");
  for (const seat of [2, 3]) assert.equal(s.players.find((p) => p.seat === seat).hand.length, 4);
  // Seat 1: 4 dealt + opening draw (>=1) — opening draw rule unchanged.
  assert.ok(s.players.find((p) => p.seat === 1).hand.length >= 5);
  assert.match(s.actionHistory[0].description, /Ghế 4 được chia 5 lá/);
  // Distance follows the seat ring: 1-4 adjacent, 1-3 opposite.
  assert.equal(getDistance(s, 1, 4), 1);
  assert.equal(getDistance(s, 1, 3), 2);
}

// 2) Random distribution: first team is dragon about half the time, pattern always A-B-B-A.
let dragonFirst = 0;
for (let i = 0; i < 400; i++) {
  const s = initGame("abba-rand", mk(), "2v2");
  const team = Object.fromEntries(s.players.map((p) => [p.seat, p.teamId]));
  assert.equal(team[1], team[4]); assert.equal(team[2], team[3]); assert.notEqual(team[1], team[2]);
  if (team[1] === "dragon") dragonFirst++;
}
assert.ok(dragonFirst > 140 && dragonFirst < 260, `dragon first ${dragonFirst}/400`);

// 3) Draft-assigned valid pattern is preserved; legacy alternating input is re-patterned.
{
  const draft = mk({ 1: { isAlly: false }, 2: { isAlly: true }, 3: { isAlly: true }, 4: { isAlly: false } });
  const s = initGame("abba-draft", draft, "2v2");
  assert.equal(s.players.find((p) => p.seat === 1).teamId, "phoenix");
  const legacy = mk({ 1: { isAlly: true }, 2: { isAlly: false }, 3: { isAlly: true }, 4: { isAlly: false } });
  const s2 = initGame("abba-legacy", legacy, "2v2", { firstTeamId: "dragon" });
  assert.deepEqual(s2.players.map((p) => p.teamId), ["dragon", "phoenix", "phoenix", "dragon"]);
}

// 4) Hydrate/reconnect keeps seats and teams (no re-randomize).
{
  const s = initGame("abba-hyd", mk(), "2v2", { firstTeamId: "phoenix" });
  const snap = JSON.parse(JSON.stringify({ ...s, _deck: s._deck, _discard: s._discard }));
  const h = hydrateGameState(snap, "abba-hyd");
  assert.deepEqual(h.players.map((p) => [p.seat, p.teamId]), s.players.map((p) => [p.seat, p.teamId]));
}

// 5) Death: living teammate draws exactly 1, log recorded.
{
  const s = initGame("abba-death", mk(), "2v2", { firstTeamId: "dragon" });
  for (const p of s.players) { p.hand = []; p.hp = 4; p.isAlive = true; }
  s.phase = "PLAY"; s.turnSeat = 2;
  const victim = s.players.find((p) => p.seat === 1); victim.hp = 1;
  const ally = s.players.find((p) => p.seat === 4);
  applyDamageToPlayer(s, 1, 1, "test lethal");
  while (s.phase === "AWAIT_NEAR_DEATH") handleRespondAction(s, s.waitingTargetSeat, false, null);
  assert.equal(victim.isAlive, false);
  assert.equal(ally.hand.length, 1, "teammate draws 1 on death");
  assert.ok(s.actionHistory.some((a) => a.type === "ALLY_DEATH_DRAW"));
  for (const seat of [2, 3]) assert.equal(s.players.find((p) => p.seat === seat).hand.length, 0);
}

// 6) Death with teammate already dead: no draw, no crash.
{
  const s = initGame("abba-death2", mk(), "2v2", { firstTeamId: "dragon" });
  for (const p of s.players) { p.hand = []; p.hp = 4; p.isAlive = true; }
  s.phase = "PLAY"; s.turnSeat = 2;
  const ally = s.players.find((p) => p.seat === 4); ally.hp = 0; ally.isAlive = false;
  const victim = s.players.find((p) => p.seat === 1); victim.hp = 1;
  applyDamageToPlayer(s, 1, 1, "test lethal");
  while (s.phase === "AWAIT_NEAR_DEATH") handleRespondAction(s, s.waitingTargetSeat, false, null);
  assert.equal(ally.hand.length, 0);
  assert.ok(!s.actionHistory.some((a) => a.type === "ALLY_DEATH_DRAW"));
}

// 7) Other modes untouched: boss seat 4, campaign 1v1.
{
  const boss = initGame("abba-boss", mk(), "boss_coop");
  assert.equal(boss.players.find((p) => p.seat === 4).teamId, "boss");
  const camp = initGame("abba-camp", mk().slice(0, 2), "campaign_1v1");
  assert.deepEqual(camp.players.map((p) => p.teamId), ["attacker", "garrison"]);
}

console.log("test_ghe_abba PASS");
