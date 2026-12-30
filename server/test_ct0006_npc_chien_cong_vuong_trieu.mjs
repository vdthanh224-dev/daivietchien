// CT0006: DD65/DD75/DD78/DD241/DD242 + DD206/DD211/DD239/DD243.
// Chien Cong tuan Top100 nguoi that suat A 14.050, NPC khong hang/suat;
// Vuong Trieu A 10->30/35 an han 60 bo tran; NPC ten/lai lich/huy hieu,
// tu lap khong hoi, bang chi nguoi that.
// Chay: node server/test_ct0006_npc_chien_cong_vuong_trieu.mjs
import assert from "node:assert/strict";
import { NPC_POOL, NPC_BADGE, pickNpcs, assignNpcIdentities, actorKind } from "./npc_pool.js";
import { dynastyRewardPreview, dynastyPayout, countDynastyHumans,
  dynastyGraceDeadline, DYNASTY_GRACE_SEC } from "./dynasty_reward.js";
import { meritReward, meritWeekKey, meritPrevWeekKey, buildMeritLadder,
  meritBoardView, meritAction, MERIT_TOTAL_MAX_SILVER } from "./war_merit_store.js";
import { buildLeaderboard, leaderboardPage } from "./leaderboard_store.js";
import { createMatchmakingQueue, MM_VERIFIED_SEAT_TTL_MS } from "./matchmaking_queue_store.js";
import { buildMatchHistoryEntry } from "./match_history_store.js";

let n = 0; const ok = (name, fn) => { fn(); n++; console.log("PASS", name); };

// --- NPC pool DD239 ---
ok("pool 24 ten rieng/lai lich 1 cau/huy hieu khong tren bang", () => {
  assert.equal(NPC_POOL.length, 24);
  assert.equal(new Set(NPC_POOL.map((x) => x.id)).size, 24);
  assert.equal(new Set(NPC_POOL.map((x) => x.ten_rieng)).size, 24);
  for (const x of NPC_POOL) {
    assert.ok(!/[0-9_@#]/.test(x.ten_rieng), x.ten_rieng);
    assert.ok(x.lai_lich.length >= 30 && x.lai_lich.length <= 110, x.id);
    assert.equal((x.lai_lich.match(/\./g) || []).length, 1, x.id);
    assert.deepEqual(Object.keys(x).sort(), ["chuc_vai", "id", "lai_lich", "ten_rieng"]);
  }
  assert.equal(NPC_BADGE.text, "NPC");
  assert.ok(!NPC_BADGE.places.includes("bang-xep-hang"));
});
ok("pickNpcs tat dinh khong trung, vuot pool dung thang", () => {
  assert.deepEqual(pickNpcs("room1", 5).map((x) => x.id), pickNpcs("room1", 5).map((x) => x.id));
  assert.equal(new Set(pickNpcs("room1", 8).map((x) => x.id)).size, 8);
  assert.throws(() => pickNpcs("room1", 25), /npc_pool_exhausted/);
});
ok("assignNpcIdentities: NPC · ten + huy hieu/lai lich/social null, boss giu ten", () => {
  const slots = assignNpcIdentities([
    { userId: "u1", userName: "Minh", isAI: false },
    { userId: "bot_2", userName: "Than_Kiem_888", isAI: true },
    { userId: "bot_3", isAI: true },
    { userId: "bot_boss", userName: "Boss Quân Đoàn", isAI: true, bossId: "X" },
  ], "roomX");
  assert.equal(slots[0].userName, "Minh");
  for (const s of [slots[1], slots[2]]) {
    assert.match(s.userName, /^NPC · /); assert.equal(s.badge, "NPC");
    assert.equal(s.actor_kind, "npc"); assert.equal(s.social, null);
    assert.ok(s.lai_lich && s.chuc_vai && s.disclaimer.includes("không phải người chơi thật"));
    assert.equal(s.nhanSuatHuman, false);
  }
  assert.notEqual(slots[1].npc_id, slots[2].npc_id);
  assert.equal(slots[3].userName, "Boss Quân Đoàn");
  assert.equal(actorKind({ userName: "[NPC] Khong Phai Bot", actor_kind: "human" }), "human");
  assert.equal(actorKind({ actor_kind: "human", isAI: true }), "npc"); // may thang, fail-closed
});

// --- Chien Cong DD206/DD243 ---
ok("suat A bien + tong 14050 + ngoai Top100 = 0", () => {
  const exp = [[1,1000],[2,700],[3,500],[4,300],[10,300],[11,150],[50,150],[51,75],[100,75],[101,0],[0,0]];
  for (const [r, s] of exp) assert.equal(meritReward(r).silver, s, `rank ${r}`);
  let total = 0; for (let r = 1; r <= 100; r++) total += meritReward(r).silver;
  assert.equal(total, 14050); assert.equal(MERIT_TOTAL_MAX_SILVER, 14050);
});
ok("ky tuan ISO gio VN", () => {
  assert.equal(meritWeekKey(Date.UTC(2026, 11, 30, 5)), "2026-W53"); // 30/12/2026 VN
  assert.equal(meritPrevWeekKey(Date.UTC(2026, 11, 30, 5)), "2026-W52");
  // Chu Nhat 03/01/2027 VN van tuan cu, thu Hai 04/01 sang tuan moi
  assert.notEqual(meritWeekKey(Date.UTC(2027, 0, 3, 5)), meritWeekKey(Date.UTC(2027, 0, 4, 5)));
});
ok("bang Chien Cong: NPC diem cao khong chen hang/suat, bat bien truoc NPC", () => {
  const humans = Object.fromEntries(Array.from({ length: 120 }, (_, i) =>
    [`u${i}`, { points: 1000 - i, wins: 1, reachedAt: i, actor_kind: "human" }]));
  const a = buildMeritLadder(humans);
  const b = buildMeritLadder({ ...humans,
    bot_npc_top: { points: 999999, actor_kind: "npc" },
    ai_x: { points: 888888 } });
  assert.deepEqual(b.ladder.map((e) => [e.userId, e.human_rank, e.rewardSilver]),
    a.ladder.map((e) => [e.userId, e.human_rank, e.rewardSilver]));
  assert.equal(b.npc_filtered_count, 2);
  assert.equal(b.ladder[0].human_rank, 1); assert.equal(b.ladder[0].rewardSilver, 1000);
  assert.equal(b.ladder[100].rewardSilver, 0);
  assert.equal(b.ladder.reduce((s, e) => s + e.rewardSilver, 0), 14050);
  const view = meritBoardView({ entries: { ...humans, bot_npc_top: { points: 9e9 } } }, "u5", "2026-W53");
  assert.equal(view.leaderboard_human_only, true); assert.equal(view.bot_ladder_enabled, false);
  assert.equal(view.total_human, 120); assert.equal(view.entries.length, 100);
  assert.ok(view.entries.every((e) => e.actor_kind === "human" && !e.badge));
  assert.equal(view.self.human_rank, 6); assert.equal(view.self.gap_to_above, 1);
});
{
  const store = new Map();
  const db = { transaction: async (fn) => fn({
    get: async (c, id) => store.get(`${c}:${id}`) ?? null,
    put: async (c, id, v) => store.set(`${c}:${id}`, v),
  }) };
  const now = Date.UTC(2026, 11, 30, 5); // tuan 2026-W53
  const prevWeek = meritPrevWeekKey(now);
  store.set(`guilds:merit_board_${prevWeek}`, { entries: {
    bot_npc_top: { points: 999999, actor_kind: "npc" },
    accA: { points: 500, wins: 5, actor_kind: "human" },
    accB: { points: 900, wins: 9, actor_kind: "human" },
  } });
  store.set("guild_members:accA", { silver: 10, receipts: {} });
  const claim = await meritAction(db, { $id: "accA", name: "A" }, { action: "merit_claim" }, now);
  assert.equal(claim.human_rank, 2); // NPC khong chiem hang 1
  assert.equal(claim.reward.silver, 700);
  assert.equal(store.get("guild_members:accA").silver, 710);
  const dup = await meritAction(db, { $id: "accA", name: "A" }, { action: "merit_claim" }, now);
  assert.equal(dup.duplicate, true);
  assert.equal(store.get("guild_members:accA").silver, 710);
  const npc = await meritAction(db, { $id: "bot_npc_x" },
    { action: "merit_match", matchId: "m1", won: true, kind: "pvp" }, now);
  assert.equal(npc.npc, true); assert.equal(npc.human_rank, null);
  const view = await meritAction(db, { $id: "accA", name: "A" }, { action: "merit_view" }, now);
  assert.equal(view.board.week, "2026-W53"); assert.equal(view.board.total_max_silver, 14050);
  n++; console.log("PASS meritAction claim/view/npc");
}

// --- Bang Vang chi nguoi that ---
ok("leaderboard: bot loc, nguoi ten [NPC] van hang nguoi, envelope", () => {
  const e = buildLeaderboard([
    { userId: "bot_npc_x", member: { pvpRank: 9999 } },
    { userId: "u1", member: { pvpRank: 10, displayName: "[NPC] Không Phải Bot" } },
    { userId: "u2", member: { pvpRank: 20 } },
  ], [{ userId: "bot_y", online: true, isAI: true }], { userId: "u1", name: "x" }, {}, Date.now(), []);
  assert.deepEqual(e.map((x) => x.userId), ["u2", "u1"]);
  assert.deepEqual(e.map((x) => x.human_rank), [1, 2]);
  const page = leaderboardPage(e, "u1");
  assert.equal(page.leaderboard_human_only, true); assert.equal(page.total_human, 2);
  assert.ok(page.entries.every((x) => x.actor_kind === "human" && x.is_npc === false));
});

// --- Vuong Trieu DD211 ---
ok("bang A mode5 10->30 mode8 10->35, preview khong truong cat tran", () => {
  assert.deepEqual(dynastyRewardPreview({ required: 5 }).tiers.map((t) => t.amount), [10,15,20,25,30]);
  assert.deepEqual(dynastyRewardPreview({ required: 8 }).tiers.map((t) => t.amount), [10,12,15,18,21,24,27,35]);
  const p = dynastyRewardPreview({ required: 8, humanWaiting: 0 });
  assert.equal(p.amountIfJoinNow, 10); assert.equal(p.amountFull, 35);
  assert.equal(p.capPolicy, "no_cap_free_earn");
  for (const k of ["payableIfJoinNow","capReasons","isCapped","cutAmount","capSnapshot"])
    assert.ok(!(k in p), k);
});
ok("payout thang/thua/AFK du, roi tran fail-closed, NPC khong nang bac", () => {
  for (const oc of ["win", "lose", "afk"]) {
    assert.equal(dynastyPayout({ required: 5, humans: 5, outcome: oc }).amount, 30);
    assert.equal(dynastyPayout({ required: 8, humans: 8, outcome: oc }).amount, 35);
    assert.equal(dynastyPayout({ required: 5, humans: 1, outcome: oc }).amount, 10);
  }
  assert.equal(dynastyPayout({ required: 5, humans: 5, outcome: "abandoned" }).ok, false);
  assert.equal(countDynastyHumans([
    { accountId: "a" }, { accountId: "b" },
    { userId: "bot_npc_x", isAI: true }, { userId: "bot_npc_y", isAI: true },
    { userId: "bot_npc_z", isAI: true },
  ]), 2);
  assert.equal(dynastyPayout({ required: 5, humans: 2, outcome: "win" }).amount, 15);
});
ok("an han 60 deadline server cap", () => {
  assert.equal(DYNASTY_GRACE_SEC, 60); assert.equal(MM_VERIFIED_SEAT_TTL_MS, 60000);
  const g = dynastyGraceDeadline(1_000_000, "dynasty_queue");
  assert.equal(g.reconnectDeadlineAt, 1_060_000); assert.equal(g.graceSec, 60);
});

// --- Hang cho: tu lap khong hoi ---
ok("queue dynasty: preview/grace/npcFill + STARTED tu lap ghe trong", () => {
  const q = createMatchmakingQueue({ requiredHumans: () => 5 });
  const A = { $id: "accA" }, ctx = { name: "A", rank: 0 };
  const r = q.action(A, { action: "mm_enqueue", room: { roomId: "room_dyn1",
    modeId: "dynasty_5", hostUserId: "accA",
    slots: [{ userId: "accA" }, { userId: "bot_2", isAI: true, userName: "Than_Kiem_888" }] } }, ctx);
  assert.equal(r.room.npcFill.prompt, null); assert.equal(r.room.npcFill.hoiChoThem, false);
  assert.equal(r.room.graceSec, 60);
  assert.equal(r.room.rewardPreview.amountFull, 30);
  assert.equal(r.room.rewardPreview.amountCurrent, 10); // 1 nguoi that, NPC khong nang bac
  const npcSeat = r.room.slots[1];
  assert.match(npcSeat.userName, /^NPC · /); assert.equal(npcSeat.badge, "NPC");
  assert.ok(npcSeat.lai_lich); assert.equal(npcSeat.social, null);
  const started = q.action(A, { action: "mm_update",
    room: { roomId: "room_dyn1", status: "STARTED" } }, ctx);
  assert.equal(started.room.status, "STARTED");
  assert.ok(started.room.slots.every((s) => !s.isEmpty));
  const npcs = started.room.slots.filter((s) => s.isAI);
  assert.equal(npcs.length, 4);
  assert.equal(new Set(npcs.map((s) => s.npc_id)).size, 4);
  assert.ok(npcs.every((s) => s.badge === "NPC" && s.actor_kind === "npc"));
});

// --- Lich su giu danh tinh NPC ---
ok("history lineup giu npc_id/huy hieu/lai lich", () => {
  const entry = buildMatchHistoryEntry({ matchId: "m9", mode: "dynasty_5", seat: 1,
    state: { players: [
      { seat: 1, userName: "Minh", heroId: "HERO_1", generalName: "X", isAI: false },
      { seat: 2, userName: "NPC · Tạ Vân Khê", heroId: "HERO_2", generalName: "Y",
        isAI: true, actor_kind: "npc", npc_id: "npc_ta_van_khe", badge: "NPC",
        chuc_vai: "Vệ úy giữ ải", lai_lich: "Giữ ải Vân Khê.", disclaimer: "NPC hư cấu." },
    ] },
    result: { isWinner: true, winningSeats: [1], statsBySeat: {} }, at: 1 });
  const npc = entry.lineup.find((p) => p.seat === 2);
  assert.equal(npc.npc_id, "npc_ta_van_khe"); assert.equal(npc.badge, "NPC");
  assert.equal(npc.actor_kind, "npc"); assert.ok(npc.lai_lich);
  assert.equal(entry.lineup[0].badge, null);
});

// --- CT0007 fail-closed claim ---
{
  const now = Date.UTC(2026, 11, 30, 5);
  const prevWeek = meritPrevWeekKey(now);
  const mkDb = (store, failKeys = new Set()) => ({ transaction: async (fn) => fn({
    get: async (c, id) => { if (failKeys.has(`${c}:${id}`)) throw new Error("db_down");
      return store.get(`${c}:${id}`) ?? null; },
    put: async (c, id, v) => store.set(`${c}:${id}`, v),
  }) });
  // unknown/thieu co/diem rac khong vao thang
  const lad = buildMeritLadder({
    u_ok: { points: 100, actor_kind: "human" },
    u_unknown: { points: 9999 },
    u_flag: { points: 9998, actor_kind: "unknown" },
    u_nan: { points: NaN, actor_kind: "human" },
    u_str: { points: "9997", actor_kind: "human" },
    u_neg: { points: -5, actor_kind: "human" },
    bot_npc_a: { points: 9996, actor_kind: "human" },
  });
  assert.deepEqual(lad.ladder.map((e) => e.userId), ["u_ok"]);
  // bang mat + dau vet choi: treo, khong Bac, khong bien lai, khong fallback hang cu
  let store = new Map([["guild_members:accA",
    { silver: 10, receipts: {}, meritPrev: { week: prevWeek, points: 500, rank: 1 } }]]);
  let r = await meritAction(mkDb(store), { $id: "accA" }, { action: "merit_claim" }, now);
  assert.equal(r.ok, false); assert.equal(r.code, "merit_board_unavailable");
  assert.equal(store.get("guild_members:accA").silver, 10);
  assert.ok(!store.get("guild_members:accA").receipts[`merit:${prevWeek}`]);
  // loi kho throw: khong bien lai; kho lanh goi lai nhan dung
  store.set(`guilds:merit_board_${prevWeek}`, { entries: {
    accA: { points: 500, actor_kind: "human" } } });
  await assert.rejects(meritAction(mkDb(store, new Set([`guilds:merit_board_${prevWeek}`])),
    { $id: "accA" }, { action: "merit_claim" }, now), /db_down/);
  assert.ok(!store.get("guild_members:accA").receipts[`merit:${prevWeek}`]);
  r = await meritAction(mkDb(store), { $id: "accA" }, { action: "merit_claim" }, now);
  assert.equal(r.reward.silver, 1000); assert.equal(store.get("guild_members:accA").silver, 1010);
  // bot_npc claim: 0, npc, khong bien lai phat
  store = new Map([["guild_members:bot_npc_x",
    { silver: 0, receipts: {}, meritPrev: { week: prevWeek, points: 999, rank: 1 } }]]);
  r = await meritAction(mkDb(store), { $id: "bot_npc_x" }, { action: "merit_claim" }, now);
  assert.equal(r.npc, true); assert.equal(r.reward.silver, 0); assert.equal(r.human_rank, null);
  assert.ok(!store.get("guild_members:bot_npc_x").receipts?.[`merit:${prevWeek}`]);
  // bang 404 khong dau vet: thuong 0 + bien lai, duplicate sau
  store = new Map([["guild_members:accZ", { silver: 3, receipts: {} }]]);
  r = await meritAction(mkDb(store), { $id: "accZ" }, { action: "merit_claim" }, now);
  assert.equal(r.reward.silver, 0);
  r = await meritAction(mkDb(store), { $id: "accZ" }, { action: "merit_claim" }, now);
  assert.equal(r.duplicate, true); assert.equal(store.get("guild_members:accZ").silver, 3);
  // match/view loi kho: throw, khong ghi de bang
  store = new Map([[`guilds:merit_board_${meritWeekKey(now)}`,
    { entries: { u1: { points: 10, actor_kind: "human" } } }]]);
  const failBoard = new Set([`guilds:merit_board_${meritWeekKey(now)}`]);
  await assert.rejects(meritAction(mkDb(store, failBoard), { $id: "accA" },
    { action: "merit_match", matchId: "mx", won: true, kind: "pvp" }, now), /db_down/);
  await assert.rejects(meritAction(mkDb(store, failBoard), { $id: "accA" },
    { action: "merit_view" }, now), /db_down/);
  assert.deepEqual(Object.keys(store.get(`guilds:merit_board_${meritWeekKey(now)}`).entries), ["u1"]);
  n++; console.log("PASS CT0007 fail-closed claim unknown/rac/fallback/bien-lai/bot_npc");
}

console.log(`\nCT0006+CT0007 PASS ${n}/${n}`);
