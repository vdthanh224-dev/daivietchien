// Chiếu Chỉ mốc/view/claim (2026-12-28).
// Chạy: node server/test_chieu_chi_moc.mjs
import assert from "node:assert/strict";
import { seasonAction, seasonId } from "./season_store.js";

const uid = "u1";
const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("season-pass|" + uid));
const stateId = "sp_" + Array.from(new Uint8Array(digest).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
// Thứ Hai 2026-12-28 10:00 giờ Việt Nam; tuần cũ 2026-12-21.
const now = Date.parse("2026-12-28T10:00:00+07:00");
function fakeDb(store) {
  return { transaction: async (fn) => fn({
    get: async (t, id) => store[t + ":" + id],
    put: async (t, id, v) => { store[t + ":" + id] = v; },
  }) };
}
const store = {
  ["guilds:" + stateId]: { seasonId: seasonId(now), xp: 0, claimed: [], receipts: {},
    weekly: { week: "2026-12-21", plays: "9", wins: 3, brawlWins: 1 },
    prevSeason: { seasonId: seasonId(now) - 1, xp: -500, claimed: [], until: now + 86400000 } },
  ["guild_members:" + uid]: { silver: 0, gold: 0, tickets: 0 },
};
const user = { $id: uid, name: "Alpha" };
// View đầu tuần mới hiện mốc cũ, số hỏng chuẩn hóa.
let view = await seasonAction(fakeDb(store), user, { action: "season_view" }, now);
assert.equal(view.season.prevWeekly?.week, "2026-12-21");
assert.equal(view.season.prevWeekly.plays, 0, "plays chuỗi về 0");
assert.ok(view.season.brawlClaimUntil, "hạn nhận bù hiện");
assert.equal(view.season.prevSeason.xp, 0, "xp âm kẹp 0");
// Thắng Loạn Đấu tuần mới trước, claim vẫn nhận mốc cũ trước rồi mốc mới.
await seasonAction(fakeDb(store), user, { action: "season_match_xp", matchId: "m1", mode: "brawl_weekly", won: true }, now);
let claim1 = await seasonAction(fakeDb(store), user, { action: "season_brawl_claim", wins: 1 }, now);
assert.equal(claim1.granted.silver, 500);
let claim2 = await seasonAction(fakeDb(store), user, { action: "season_brawl_claim", wins: 1 }, now);
assert.equal(claim2.granted.silver, 500, "mốc tuần mới nhận riêng");
let claim3 = await seasonAction(fakeDb(store), user, { action: "season_brawl_claim", wins: 1 }, now);
assert.equal(claim3.duplicate, true);
console.log("PASS chieu chi: view prev, claim hai tuan rieng, so hong sach");
