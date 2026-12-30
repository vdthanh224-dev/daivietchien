// G04 regression: boss lich su khong bi ep NPC; NPC/human giu nguyen.
// Chay trong worktree server sau khi ap patch:
//   node server/test_g04_boss_khong_ep_npc.mjs
import assert from "node:assert";
import { sanitizeMatchHistoryEntry, buildMatchHistoryEntry, isBossSeat } from "./match_history_store.js";
import { isNpcLeaderboardId } from "./leaderboard_store.js";
import { countDynastyHumans } from "./dynasty_reward.js";

const entry = (lineup) => sanitizeMatchHistoryEntry({
  id: "m1:1", mode: "2v2", result: "win", lineup,
});
let n = 0; const ok = (name, fn) => { fn(); n++; console.log("PASS", n, name); };

ok("4 dang boss lich su giu ten, actor_kind=boss, badge/npc_id/lai_lich=null", () => {
  const rows = entry([
    { seat: 1, name: "Chu tuong dich", isAI: true, userId: "bot_boss", actor_kind: "boss", npc_id: "npc_x", lai_lich: "x" },
    { seat: 2, name: "Boss Quan Doan", isAI: true, userId: "bot_guild_boss" },
    { seat: 3, name: "Giao Long", isAI: true, bossId: "giao_long" },
    { seat: 4, name: "Chu tuong dich", actor_kind: "boss" },
  ]).lineup;
  for (const r of rows) {
    assert.equal(r.actor_kind, "boss");
    assert.equal(r.badge, null); assert.equal(r.npc_id, null); assert.equal(r.lai_lich, null);
  }
  assert.equal(rows[2].name, "Giao Long");
});

ok("NPC that van NPC + huy hieu; human ten giong NPC van human", () => {
  const rows = entry([
    { seat: 1, name: "Ta Van Khe", isAI: true, actor_kind: "npc", npc_id: "npc_ta_van_khe", lai_lich: "lai lich" },
    { seat: 2, name: "NPC - Nguoi That", isAI: false, actor_kind: "human" },
  ]).lineup;
  assert.equal(rows[0].actor_kind, "npc"); assert.equal(rows[0].badge, "NPC");
  assert.equal(rows[0].npc_id, "npc_ta_van_khe");
  assert.equal(rows[1].actor_kind, "human"); assert.equal(rows[1].badge, null);
});

ok("buildMatchHistoryEntry tu state boss khong ep NPC", () => {
  const e = buildMatchHistoryEntry({
    matchId: "m2", mode: "boss_coop", seat: 1,
    state: { players: [
      { seat: 1, userId: "u1", userName: "Nguoi That", heroId: 1, isAI: false },
      { seat: 4, userId: "bot_boss", userName: "Boss Quan Doan", heroId: "BOSS_X", isAI: true, actor_kind: "boss", bossId: "X", badge: null },
    ] },
    result: { isWinner: true, winningSeats: [1] },
  });
  const boss = e.lineup.find((p) => p.seat === 4);
  assert.equal(boss.actor_kind, "boss"); assert.equal(boss.badge, null);
});

ok("bang chi nguoi that: boss thieu isAI/bot_ van bi loc; human khong bi loc", () => {
  assert.equal(isNpcLeaderboardId("seat4", { actor_kind: "boss" }), true);
  assert.equal(isNpcLeaderboardId("seat4", { bossId: "giao_long" }), true);
  assert.equal(isNpcLeaderboardId("u1", { actor_kind: "human" }), false);
});

ok("Vuong Trieu: boss khong nang bac nguoi that", () => {
  assert.equal(countDynastyHumans([
    { accountId: "u1" }, { accountId: "u2" },
    { accountId: "seat4", actor_kind: "boss" },
    { accountId: "bot_npc_x", isAI: true, actor_kind: "npc" },
  ]), 2);
});

ok("isBossSeat rac/null fail-safe", () => {
  assert.equal(isBossSeat(null), false);
  assert.equal(isBossSeat({ bossId: "  " }), false);
  assert.equal(isBossSeat({ userId: "u1", actor_kind: "human" }), false);
});

console.log(`G04 BOSS TEST ${n}/${n} PASS`);
