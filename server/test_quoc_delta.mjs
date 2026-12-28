// Quốc Chiến delta Mật Lệnh (2026-12-28).
// Chạy: node server/test_quoc_delta.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildMatchRewards } from "./functions/game-engine/src/rewardRegistry.js";

const stats = { cardsPlayed: 8, damageDealt: 4, kills: 1, healingDone: 0, dodgesPlayed: 0, scrollsPlayed: 0, turnsSurvived: 5, equipmentsPlayed: 0, roleDamage: 0 };
const bounty = { id: "BOUNTY_MVP", label: "MVP", target: 1 };
const qc = buildMatchRewards({ matchId: "m1", seat: 1, modeId: "quoc_chien", stats, bounty, isWinner: true, isAlive: true, isDisconnected: false, isMvp: true });
assert.equal(qc.bountyResult.rewardSilver, 400, "Mật Lệnh MVP 200 x hệ số Quốc Chiến 2");
assert.equal(qc.bountyResult.rewardItem.count, 2);
const normal = buildMatchRewards({ matchId: "m1", seat: 1, modeId: "2v2", stats, bounty, isWinner: true, isAlive: true, isDisconnected: false, isMvp: true });
assert.equal(normal.bountyResult.rewardSilver, 200);
const guild = readFileSync(new URL("./guild_store.js", import.meta.url), "utf8");
assert.match(guild, /pvpRankDelta = m\.pvpRank - rankBefore/, "delta thật sàn");
assert.match(guild, /duplicate: true/, "settle trùng delta 0");
const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(server, /bountyReceipts/, "Mật Lệnh ghi sổ biên lai");
assert.match(server, /_farmSilver/, "Bạc phanh farm");
console.log("PASS quoc delta: Mat Lenh x2 ghi so, delta that, Bac phanh farm");
