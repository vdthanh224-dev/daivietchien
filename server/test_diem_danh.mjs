import assert from "node:assert/strict";
import { checkinAction, vnDay } from "./checkin_store.js";
const mkDb = rows => ({ transaction: async fn => fn({
  get: async (c, id) => rows.get(c + "/" + id) || null,
  put: async (c, id, v) => rows.set(c + "/" + id, structuredClone(v)) }) });
const now = Date.parse("2026-12-30T03:00:00Z"); // 10:00 VN 30/12
assert.equal(vnDay(now), "2026-12-30");
const rows = new Map([["guild_members/u1", { silver: 0, gold: 0, tickets: 0, skinTickets: 0, receipts: {} }]]);
const db = mkDb(rows), user = { $id: "u1" };
let v = await checkinAction(db, user, { action: "checkin_claim" }, now);
assert.equal(v.granted.silver, 400); // 100 + 30*10
v = await checkinAction(db, user, { action: "checkin_claim" }, now);
assert.equal(v.duplicate, true); assert.deepEqual(v.granted, {});
v = await checkinAction(db, user, { action: "checkin_view" }, now);
assert.equal(v.checkedToday, true); assert.equal(v.monthDays, 1);
// Biên lai bẩn/tương lai không tính ngày điểm danh.
const m = rows.get("guild_members/u1");
m.receipts["checkin:2026-12-29"] = "x";
m.receipts["checkin:2026-12-28"] = now + 86400000;
rows.set("guild_members/u1", m);
v = await checkinAction(db, user, { action: "checkin_view" }, now);
assert.equal(v.monthDays, 1);
// Mốc 7 ngày tháng trước nhận hồi tố một lần.
const m2 = rows.get("guild_members/u1");
for (let d = 1; d <= 7; d++) {
  const day = `2026-11-0${d}`;
  m2.receipts["checkin:" + day] = Date.parse(day + "T03:00:00Z");
}
rows.set("guild_members/u1", m2);
v = await checkinAction(db, user, { action: "checkin_milestone_claim", month: "2026-11", milestone: 7 }, now);
assert.deepEqual(v.granted, { silver: 500, gold: 2 });
v = await checkinAction(db, user, { action: "checkin_milestone_claim", month: "2026-11", milestone: 7 }, now);
assert.equal(v.duplicate, true);
await assert.rejects(() => checkinAction(db, user,
  { action: "checkin_milestone_claim", month: "2026-12", milestone: 28 }, now), /Chưa đạt/);
console.log("PASS diem danh: claim trung, bien lai ban, moc hoi to mot lan");
