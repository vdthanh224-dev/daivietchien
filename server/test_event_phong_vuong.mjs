import assert from "node:assert";
import { eventAction, vuongPeriod, khanhPeriod, cohortOf, PERSONAL_TITLES, GUILD_TITLES, KHANH_TITLES } from "./event_store.js";

const rows = new Map();
const db = { transaction: async (work) => {
  const tx = { get: async (c, id) => structuredClone(rows.get(c + "/" + id) ?? null),
    put: async (c, id, v) => rows.set(c + "/" + id, structuredClone(v)),
    remove: async (c, id) => rows.delete(c + "/" + id) };
  return work(tx);
}};
const ICT = 7 * 3600000;
const t0 = Date.UTC(2026, 11, 26, 1) ; // trong kỳ Nhiếp Chính đầu
assert.equal(vuongPeriod(t0).name, "Nhiếp Chính Vương");
assert.equal(vuongPeriod(t0).guildName, "Thống Lĩnh Vương");
assert.equal(vuongPeriod(t0).congName, "Thống Lĩnh Công");
assert.equal(PERSONAL_TITLES.length, 12);
assert.equal(GUILD_TITLES.length, 12);
assert.ok(!PERSONAL_TITLES.concat(GUILD_TITLES).includes("Thái Sư Vương"));
assert.ok(!GUILD_TITLES.includes("Nhiếp Chính Vương"));
assert.equal(KHANH_TITLES.length, 8);
// Cohort: trước 01/02/2027; lớp 02-04/2027; gộp năm 2027 gồm 2026 từ 01/02/2028
assert.equal(cohortOf(Date.UTC(2026, 11, 1), t0).key, "truoc-2027-02");
assert.equal(cohortOf(Date.UTC(2027, 1, 15), Date.UTC(2027, 2, 1)).key, "lop-2027-0");
assert.equal(cohortOf(Date.UTC(2026, 11, 1), Date.UTC(2028, 1, 2)).key, "nam-2027");
assert.equal(cohortOf(Date.UTC(2027, 5, 1), Date.UTC(2028, 1, 2)).key, "nam-2027");
// Khanh: 01/03/2027 Sùng Đức 4 ngày; Văn Võ là kỳ thứ 8
assert.equal(khanhPeriod(Date.UTC(2027, 2, 1) - ICT + 1000).name, "Sùng Đức Khanh");
assert.equal(khanhPeriod(Date.UTC(2027, 2, 5) - ICT + 1000).active, false);
const vanVo = khanhPeriod(Date.UTC(2028, 11, 1) - ICT + 1000);
assert.equal(vanVo.name, "Văn Võ Khanh");

rows.set("guilds/g_ABC", { name: "Đoàn A", tag: "ABC", leader: "u1", members: ["u1", "u2"], createdAt: t0 });
rows.set("guild_members/u1", { guild: "g_ABC", role: "LEADER", name: "Một", silver: 100000, gold: 100, tickets: 10 });
rows.set("guild_members/u2", { guild: "g_ABC", role: "MEMBER", name: "Hai", silver: 100000, gold: 100, tickets: 10 });
const u1 = { $id: "u1", name: "Một", $createdAt: "2026-12-20T00:00:00Z", prefs: { gold: 100, silver: 100000, heroTickets: 10 } };
const u2 = { $id: "u2", name: "Hai", $createdAt: "2026-12-21T00:00:00Z", prefs: { gold: 100, silver: 100000, heroTickets: 10 } };
let v = await eventAction(db, u1, { action: "event_spend", resource: "diamond", amount: 10, act: "spend", eventId: "e1" }, t0);
assert.equal(v.gained, 1000);
assert.equal(v.vuong.personal[0].name, "Một");
assert.equal(v.vuong.guild[0].name, "Đoàn A");
// Idempotency: gửi lại không cộng đôi
v = await eventAction(db, u1, { action: "event_spend", resource: "diamond", amount: 10, act: "spend", eventId: "e1" }, t0);
assert.equal(v.gained, 0);
await eventAction(db, u2, { action: "event_spend", resource: "silver", amount: 1000, act: "spend", eventId: "e2" }, t0);
// Qua kỳ sau -> chốt: u1 Vương cá nhân + Vương quân đoàn, u2 Công; top khác không danh hiệu
const t1 = t0 + 2 * 86400000;
v = await eventAction(db, u1, { action: "event_view" }, t1);
assert.equal(v.vuong.name, "Bắc Bình Vương");
assert.ok(v.myTitles.some((t) => t.name === "Nhiếp Chính Vương" && t.kind === "vuong-ca-nhan"));
assert.ok(v.myTitles.some((t) => t.name === "Thống Lĩnh Vương" && t.kind === "vuong-quan-doan"));
assert.equal(v.emperor[0].points, 1);
assert.equal(v.emperor[0].nhiepScore, 1000);
v = await eventAction(db, u2, { action: "event_view" }, t1);
assert.deepEqual(v.myTitles.map((t) => t.name), ["Thống Lĩnh Công"]);
// Khanh Toàn Dân: mọi lớp chung một top, Văn Võ hiện Hoàng Đế cạnh bên
const tk = Date.UTC(2028, 11, 1) - ICT + 3600000;
v = await eventAction(db, u2, { action: "event_spend", resource: "ticket", amount: 2, act: "gacha", eventId: "e3" }, tk);
assert.equal(v.khanh.name, "Văn Võ Khanh");
assert.equal(v.khanh.showEmperorBeside, true);
assert.equal(v.khanh.board[0].name, "Hai");
v = await eventAction(db, u2, { action: "event_view" }, tk + 4 * 86400000);
assert.ok(v.myTitles.some((t) => t.name === "Văn Võ Khanh"));
assert.equal(v.emperor.find((e) => e.id === "u2").khanh, 1); // Khanh = 2 điểm, cộng Vương kỳ đó = 3
assert.equal(v.emperor.find((e) => e.id === "u2").points, 3);
console.log("test_event_phong_vuong PASS");
