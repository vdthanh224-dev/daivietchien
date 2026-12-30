// DD04/CT0008: around (tren2-minh-duoi2 theo vi tri) + isSelf boolean
// tuong minh, decorate object moi per-request (khong lo cache dung chung),
// kill-switch options.aroundEnabled, trim viewerId, guard entries.
// Chay: node server/test_dd04_around_is_self.mjs
import assert from "node:assert/strict";
import { buildLeaderboard, leaderboardPage, withViewer } from "./leaderboard_store.js";

let passed = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); passed++; };
const eq = (a, b, msg) => { assert.deepEqual(a, b, msg); passed++; };

// Bang gia n nguoi, hang = vi tri, kem khoa rac user_id/email de khoa strip.
const makeEntries = (n) => Array.from({ length: n }, (_, i) => ({
  userId: `uid_${i + 1}`, user_id: `uid_${i + 1}`, email: `u${i + 1}@x.invalid`,
  name: `Nguoi ${i + 1}`, nameCode: `NC${i + 1}`,
  actor_kind: "human", is_npc: false, isAI: false,
  eligible_for_human_ladder: true, eligible_for_human_rewards: true,
  militaryPoints: (n - i) * 10, rank: i + 1, human_rank: i + 1,
}));
const board = makeEntries(120);
const humanRanks = (rows) => rows.map((e) => e.human_rank);
const selfCount = (rows) => rows.filter((e) => e.isSelf === true).length;

// Ca 9+17 (dung chung): rieng tu + shape/envelope nguyen trang.
const checkShape = (res, msg) => {
  for (const k of ["ok", "total", "page", "pageSize", "selfRank", "selfHumanRank", "entries", "around",
    "leaderboard_human_only", "npc_fill_enabled", "bot_ladder_enabled", "phu_de", "total_human"])
    ok(k in res, `${msg}: thieu khoa ${k}`);
  eq([res.leaderboard_human_only, res.npc_fill_enabled, res.bot_ladder_enabled], [true, true, false],
    `${msg}: envelope CT0006/DD243`);
  ok(typeof res.phu_de === "string" && res.phu_de.length > 0, `${msg}: phu_de`);
  eq(res.total_human, res.total, `${msg}: total_human = total`);
  for (const row of [...res.entries, ...res.around]) {
    ok(!("userId" in row) && !("user_id" in row) && !("email" in row), `${msg}: lo dinh danh`);
    ok(typeof row.isSelf === "boolean", `${msg}: isSelf boolean tuong minh`);
    eq(row.actor_kind, "human", `${msg}: actor_kind human moi hang`);
  }
  if (res.entries.length && res.around.length)
    eq(Object.keys(res.around[0]).sort(), Object.keys(res.entries[0]).sort(),
      `${msg}: tap khoa around = tap khoa entries`);
};

// Ca 1: giua bang ngoai trang dau, viewer hang 57, page 0.
{
  const res = leaderboardPage(board, "uid_57", 0, 30);
  eq(humanRanks(res.around), [55, 56, 57, 58, 59], "ca1 around 55..59");
  eq(selfCount(res.around), 1, "ca1 dung 1 isSelf trong around");
  eq(res.around.find((e) => e.isSelf).human_rank, 57, "ca1 isSelf dung hang 57");
  eq(selfCount(res.entries), 0, "ca1 trang 0 khong isSelf");
  eq([res.selfRank, res.selfHumanRank], [57, 57], "ca1 selfRank/selfHumanRank");
  checkShape(res, "ca1");
}
// Ca 2: around doc lap trang, ke ca trang vuot cuoi.
{
  eq(humanRanks(leaderboardPage(board, "uid_57", 3, 30).around), [55, 56, 57, 58, 59], "ca2 page3");
  const res = leaderboardPage(board, "uid_57", 99, 30);
  eq(humanRanks(res.around), [55, 56, 57, 58, 59], "ca2 page99 around van du");
  eq(res.entries, [], "ca2 page99 entries rong");
}
// Ca 3: dau bang hang 1/2, cua so co, khong bu vong.
{
  const r1 = leaderboardPage(board, "uid_1", 0, 30);
  eq(humanRanks(r1.around), [1, 2, 3], "ca3 hang1 around 3 hang");
  eq(r1.around[0].isSelf, true, "ca3 minh o dau");
  const r2 = leaderboardPage(board, "uid_2", 0, 30);
  eq(humanRanks(r2.around), [1, 2, 3, 4], "ca3 hang2 around 4 hang");
  eq(r2.around[1].isSelf, true, "ca3 minh thu 2");
}
// Ca 4: cuoi bang hang 119/120.
{
  eq(humanRanks(leaderboardPage(board, "uid_119", 3, 30).around), [117, 118, 119, 120], "ca4 hang119");
  const res = leaderboardPage(board, "uid_120", 3, 30);
  eq(humanRanks(res.around), [118, 119, 120], "ca4 hang120 around 3 hang");
  eq(res.around.at(-1).isSelf, true, "ca4 minh o cuoi around");
  eq(res.entries.at(-1).isSelf, true, "ca4 hang cuoi entries isSelf");
  eq(selfCount(res.entries), 1, "ca4 dung 1 isSelf trong entries");
}
// Ca 5: bang nho 3 nguoi / 1 nguoi, around = ca bang.
{
  const small = makeEntries(3);
  const res = leaderboardPage(small, "uid_2", 0, 30);
  eq(humanRanks(res.around), [1, 2, 3], "ca5 bang 3 around ca bang");
  eq(selfCount(res.around), 1, "ca5 dung 1 isSelf");
  const solo = leaderboardPage(makeEntries(1), "uid_1", 0, 30);
  eq(humanRanks(solo.around), [1], "ca5 bang 1");
  eq(solo.around[0].isSelf, true, "ca5 solo isSelf");
}
// Ca 6: hoa diem dong hang, vi tri 11 dong hang 10, cua so theo vi tri.
{
  const tied = makeEntries(20);
  tied.forEach((e, i) => { e.rank = i < 9 ? i + 1 : i <= 10 ? 10 : i + 1; });
  const res = leaderboardPage(tied, "uid_11", 0, 30);
  eq([res.selfRank, res.selfHumanRank], [10, 11], "ca6 selfRank dong hang, human_rank vi tri");
  eq(humanRanks(res.around), [9, 10, 11, 12, 13], "ca6 around theo vi tri");
  const ranks = res.around.map((e) => e.rank);
  ok(ranks.every((r, i) => i === 0 || r >= ranks[i - 1]), "ca6 rank khong giam");
}
// Ca 7: minh khong co trong bang.
{
  const res = leaderboardPage(board, "uid_la", 0, 30);
  eq(res.around, [], "ca7 around rong");
  eq([res.selfRank, res.selfHumanRank], [null, null], "ca7 selfRank null");
  eq(selfCount(res.entries), 0, "ca7 khong isSelf true");
}
// Ca 8: bang rong / entries null / viewerId null-rong, khong nem loi.
{
  for (const [entries, viewer] of [[[], "uid_1"], [null, "uid_1"], [undefined, "uid_1"],
      [board, null], [board, ""], [board, "   "]]) {
    const res = leaderboardPage(entries, viewer, 0, 30);
    eq(res.around, [], "ca8 around rong");
    eq(selfCount(res.entries), 0, "ca8 khong isSelf true");
    if (!Array.isArray(entries)) eq([res.total, res.entries], [0, []], "ca8 total 0 entries rong");
  }
}
// Ca 10: chong ro cache, 2 viewer lien tiep tren cung mang.
{
  const before = JSON.stringify(board);
  const a = leaderboardPage(board, "uid_5", 0, 30);
  const b = leaderboardPage(board, "uid_6", 0, 30);
  eq(a.entries.find((e) => e.isSelf).human_rank, 5, "ca10 viewer5 dung nguoi");
  eq(b.entries.find((e) => e.isSelf).human_rank, 6, "ca10 viewer6 dung nguoi, khong dinh viewer5");
  eq([selfCount(a.entries), selfCount(b.entries), selfCount(a.around), selfCount(b.around)],
    [1, 1, 1, 1], "ca10 moi response dung 1 isSelf");
  eq(JSON.stringify(board), before, "ca10 mang dau vao khong doi");
  ok(board.every((e) => !("isSelf" in e)), "ca10 hang dau vao khong moc isSelf");
  ok(a.entries[4] !== board[4] && a.around[2] !== board[4], "ca10 hang output la object moi");
}
// Ca 11: kill-switch tat, giu shape/selfRank/envelope.
{
  const res = leaderboardPage(board, "uid_57", 1, 30, { aroundEnabled: false });
  eq(res.around, [], "ca11 around rong khi tat");
  eq(selfCount(res.entries), 0, "ca11 moi isSelf false");
  eq(res.selfRank, 57, "ca11 selfRank nguyen trang");
  checkShape(res, "ca11");
}
// Ca 12: viewerId thua khoang trang van tim thay minh.
eq(leaderboardPage(board, " uid_57 ", 0, 30).selfRank, 57, "ca12 trim viewerId");
// Ca 13: trung userId ngoai pipeline van dung 1 isSelf (decorate theo vi tri).
{
  const dup = makeEntries(120);
  dup[57] = { ...dup[57], userId: "uid_57" };
  const res = leaderboardPage(dup, "uid_57", 1, 30);
  eq(selfCount(res.entries), 1, "ca13 dung 1 isSelf trong entries");
  eq(selfCount(res.around), 1, "ca13 dung 1 isSelf trong around");
  eq(res.around.find((e) => e.isSelf).human_rank, 57, "ca13 isSelf o vi tri dau tien");
}
// Ca 14: luat trang cu khong doi.
{
  eq(leaderboardPage(board, "uid_57", 0, 999).pageSize, 30, "ca14 pageSize kep 30");
  eq(leaderboardPage(board, "uid_57", 0, 0).pageSize, 30, "ca14 pageSize 0 ve 30");
  eq(leaderboardPage(board, "uid_57", -3, 30).page, 0, "ca14 page san 0");
}
// Ca 15: tich hop pipeline that buildLeaderboard -> withViewer -> leaderboardPage.
{
  const rows = [
    { userId: "top1", member: { displayName: "Nhat", pvpRank: 500 } },
    { userId: "top2", member: { displayName: "Nhi", pvpRank: 400 } },
    { userId: "tieA", member: { displayName: "Hoa A", pvpRank: 300 } },
    { userId: "tieB", member: { displayName: "Hoa B", pvpRank: 300 } },
    { userId: "gone", member: { displayName: "Da Xoa", pvpRank: 9999, deletedAt: 1 } },
    { userId: "bot_1", member: { displayName: "NPC", pvpRank: 9998 } },
  ];
  const cache = buildLeaderboard(rows, [], null, {}, Date.now());
  const entries = withViewer(cache, { userId: "newbie", name: "Tan Thu" });
  const res = leaderboardPage(entries, "newbie", 0, 30);
  eq(res.around.at(-1).name, "Tan Thu", "ca15 viewer moi co mat cuoi around (diem 0)");
  eq(res.around.at(-1).isSelf, true, "ca15 viewer moi isSelf");
  eq(selfCount(res.around), 1, "ca15 dung 1 isSelf");
  const names = [...res.entries, ...res.around].map((e) => e.name);
  ok(!names.includes("Da Xoa") && !names.includes("NPC"), "ca15 xoa/NPC khong xuat hien");
  eq(res.total, 5, "ca15 total chi nguoi that + viewer");
  checkShape(res, "ca15");
}
// Ca 16: viewer da xoa/cho xoa qua hiddenIds khong duoc hoi sinh.
{
  const cache = buildLeaderboard(
    [{ userId: "top1", member: { displayName: "Nhat", pvpRank: 500 } }], [], null, {}, Date.now());
  const entries = withViewer(cache, { userId: "gone", name: "Da Xoa" }, ["gone"]);
  const res = leaderboardPage(entries, "gone", 0, 30);
  eq(res.around, [], "ca16 around rong");
  eq(res.selfRank, null, "ca16 selfRank null");
  eq(res.total, 1, "ca16 khong them viewer an vao bang");
}

console.log(`test_dd04_around_is_self: ${passed} assert PASS`);
