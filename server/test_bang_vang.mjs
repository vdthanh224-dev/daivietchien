// Bảng Vàng chỉ mục bậc (2026-12-28): nguồn toàn bộ guild_members,
// lọc xóa/ẩn, bậc quân hàm sưu tập + tên, wins/losses PvP thật,
// hòa đồng hạng, số hỏng về 0, listMembers phân trang.
// Chạy: node server/test_bang_vang.mjs
import assert from "node:assert/strict";
import { buildLeaderboard, leaderboardPage, withViewer, rankTierFor, collectionPoints } from "./leaderboard_store.js";
import { guildAction, appwriteGuildDb } from "./guild_store.js";

const hist = (mode, results) => ({
  [mode]: results.map((result, i) => ({ id: `m${mode}${i}:1`, at: i + 1, mode, result })),
});

// Bậc quân hàm theo thang client + tên bậc.
assert.deepEqual(rankTierFor(0), { rankTier: 1, rankTierName: "Tân Binh", nextTierPoints: 50 });
assert.equal(rankTierFor(49).rankTier, 1);
assert.equal(rankTierFor(50).rankTierName, "Binh Nhì");
assert.equal(rankTierFor(2750).rankTierName, "Đại Nguyên Soái");
assert.equal(rankTierFor(2750).nextTierPoints, null);
assert.equal(collectionPoints({ ownedHeroes: [101, 101, 102, 999, "3"], skins: ["skin_hero_101", "trieu_thi_trinh_dac_biet", "skin_hero_101", "default"] }), 2 * 4 + 3 + 25);

const rows = [
  { userId: "old", member: { displayName: "Người Cũ", pvpRank: 250, accountExp: 5385,
      ownedHeroes: Array.from({ length: 20 }, (_, i) => i + 1), skins: [],
      matchHistory: { ...hist("2v2", ["win", "win", "loss"]), ...hist("campaign_1v1", ["win"]) } } },
  { userId: "tie", member: { displayName: "Đồng Hạng", pvpRank: 250, accountExp: 0,
      pvpRecordSeeded: true, pvpWins: 5, pvpLosses: 1 } },
  { userId: "gone", member: { displayName: "Đã Xóa", pvpRank: 9999, deletedAt: 1 } },
  { userId: "locked", member: { displayName: "Chờ Xóa", pvpRank: 9998, deletion: { locked: true, hidden: true } } },
  { userId: "junk", member: { displayName: "Số Hỏng", pvpRank: "9999", accountExp: Infinity,
      militaryPoints: 7777, masteryTotal: 6666, wins: 55, losses: 44 } },
  { userId: "old", member: { displayName: "Trùng", pvpRank: 1 } },
  { userId: "", member: { displayName: "Ma", pvpRank: 5000 } },
  { userId: "bad", member: [1, 2, 3] },
];
const profiles = [
  { userId: "ghost", userName: "Ma Chỉ Mục", isAdmin: false },
  { userId: "online", userName: "Đang Online", online: true, isAdmin: true },
  { userId: "old", userName: "Tên RAM Cũ", isAdmin: false },
];
const entries = buildLeaderboard(rows, profiles, null, {}, Date.now());
const byName = Object.fromEntries(entries.map((e) => [e.name, e]));
assert.ok(byName["Người Cũ"], "tài khoản cũ trong sổ phải có mặt");
assert.ok(!byName["Đã Xóa"] && !byName["Chờ Xóa"], "xóa/chờ xóa không ở lại bảng");
assert.ok(!byName["Ma Chỉ Mục"] && !byName["Ma"] && !byName["Trùng"], "ma/trùng không sinh người");
assert.ok(byName["Đang Online"]?.isAdmin, "online chưa có sổ vẫn có mặt");
assert.equal(byName["Người Cũ"].level, 50, "5385 EXP = Lv50");
assert.equal(byName["Người Cũ"].collectionPoints, 314); // 10 tướng pool*4 + Lv50*5-5 + 2 thắng*2 + pvpRank250/10
assert.equal(byName["Người Cũ"].rankTierName, "Thập Trưởng");
assert.deepEqual([byName["Người Cũ"].wins, byName["Người Cũ"].losses], [2, 1],
  "wins/losses PvP từ lịch sử, không tính Chiến Dịch");
assert.equal(byName["Số Hỏng"].militaryPoints, 0, "pvpRank chuỗi + fallback chết không tính");
assert.equal(byName["Số Hỏng"].level, 1);
assert.deepEqual([byName["Số Hỏng"].wins, byName["Số Hỏng"].losses], [0, 0]);
// Hòa 250 điểm: đồng hạng 1 cả hai, hạng kế tiếp nhảy đúng.
assert.equal(byName["Đồng Hạng"].rank, 1);
assert.equal(byName["Người Cũ"].rank, 1);
assert.equal(entries.find((e) => e.militaryPoints === 0).rank, 3);

// Người xem chưa có sổ thấy mình + selfRank, cache gốc không bị ghi thêm.
const withSelf = withViewer(entries, { userId: "newbie", name: "Tân Thủ" });
assert.equal(withSelf.length, entries.length + 1);
const page = leaderboardPage(withSelf, "newbie", 0, 30);
assert.equal(page.selfRank, 3);
assert.ok(page.entries.some((e) => e.name === "Tân Thủ"));
assert.ok(!("userId" in page.entries[0]), "không lộ userId thô");

// Settle PvP ghi bộ đếm trọn đời, seed từ lịch sử, biên lai chặn cộng đôi.
{
  const records = new Map();
  let queue = Promise.resolve();
  const db = { transaction(work) {
    const next = queue.then(async () => {
      const staged = new Map([...records].map(([k, v]) => [k, structuredClone(v)]));
      const out = await work({
        get: async (c, id) => structuredClone(staged.get(c + "/" + id) || null),
        put: async (c, id, v) => staged.set(c + "/" + id, structuredClone(v)),
        remove: async (c, id) => staged.delete(c + "/" + id),
      });
      records.clear(); for (const [k, v] of staged) records.set(k, v);
      return out;
    });
    queue = next.catch(() => {}); return next;
  } };
  records.set("guild_members/u1", { name: "U1", matchHistory: hist("1v1", ["win", "loss", "loss"]) });
  const user = { $id: "u1", name: "U1" };
  const match = { matchId: "bv1", finishedAt: Date.now(), won: true, bossPoints: 0, pvpRankEligible: true, modeId: "1v1" };
  await guildAction(db, user, { action: "match" }, match);
  await guildAction(db, user, { action: "match" }, match); // trùng biên lai
  const m = records.get("guild_members/u1");
  assert.deepEqual([m.pvpWins, m.pvpLosses, m.pvpRank], [2, 2, 25]);
  await guildAction(db, user, { action: "match" }, { ...match, matchId: "bv2", won: false });
  const m2 = records.get("guild_members/u1");
  assert.deepEqual([m2.pvpWins, m2.pvpLosses, m2.pvpRank], [2, 3, 15]);
}

// listMembers phân trang toàn bộ guild_members, hàng hỏng JSON bị bỏ.
{
  const all = Array.from({ length: 205 }, (_, i) => ({
    $id: "u" + String(i).padStart(3, "0"),
    data: i === 7 ? "{hỏng" : JSON.stringify({ name: "U" + i, pvpRank: i }),
  }));
  const request = async (path) => {
    const url = new URL("https://appwrite.test" + path);
    const queries = url.searchParams.getAll("queries[]").map(JSON.parse);
    assert.ok(queries.some((q) => q.method === "orderAsc" && q.attribute === "$id"));
    const cursor = queries.find((q) => q.method === "greaterThan")?.values[0] || "";
    const limit = queries.find((q) => q.method === "limit").values[0];
    const rowsPage = all.filter((r) => r.$id > cursor).slice(0, limit);
    return new Response(JSON.stringify({ rows: rowsPage }), { status: 200 });
  };
  const db = appwriteGuildDb(request, "test-key");
  const listed = await db.listMembers();
  assert.equal(listed.length, 204);
  assert.equal(listed.at(-1).userId, "u204");
  assert.equal(listed.at(-1).member.pvpRank, 204);
}
console.log("PASS bang vang: nguon toan bo so, loc xoa/an, bac+ten, wins/losses PvP, hoa dong hang, phan trang");

// Breakdown đủ nguồn, tổng khớp collectionPoints, suKyPoints chết không tính.
{
  const [e] = buildLeaderboard([{ userId: "bd", member: { name: "BD", masteryRankPoints: 120,
    suKyPoints: 200, congHuanXp: 600, accountExp: 5385, pvpRank: 250,
    heroLevels: { "101": 2, "999": 5 }, ownedHeroes: [101], skins: [] } }], [], null, {}, Date.now(), []);
  assert.equal(e.congHuanPoints, 120);
  assert.equal(Object.values(e.rankBreakdown).reduce((a, b) => a + b, 0), e.collectionPoints);
  assert.equal(e.rankBreakdown.heroLevels, 3);
  console.log("PASS bang vang breakdown + bo truong chet suKyPoints");
}

{
  const [e]=buildLeaderboard([{userId:"pool",member:{name:"P",ownedHeroes:[101,999,2],
    heroLevels:{"101":2,"999":5,"2":5},pvpRank:100,pvpRankCaoNhat:2000,skins:[]}}],[],null,{},Date.now(),[]);
  assert.equal(e.rankBreakdown.collection,4,"ngoài pool không điểm sưu tập");
  assert.equal(e.rankBreakdown.heroLevels,3,"heroLevels chỉ pool");
  assert.equal(e.rankBreakdown.pvpRank,200,"không tụt hàm theo pvpRankCaoNhat");
  console.log("PASS bang vang pool100/cao nhat");
}
