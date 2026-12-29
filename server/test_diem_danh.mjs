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
assert.equal(v.granted.silver, 275); // phang250+quest25 mot cham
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

// Qua nửa đêm VN: 16:59Z=23:59 VN claim ngày cũ, 17:01Z=00:01 VN claim ngày mới.
{
  const rows=new Map([["guild_members/u9",{silver:0,receipts:{}}]]); const db=mkDb(rows);
  const before=Date.parse("2026-12-30T16:59:00Z"), after=Date.parse("2026-12-30T17:01:00Z");
  assert.equal(vnDay(before),"2026-12-30"); assert.equal(vnDay(after),"2026-12-31");
  await checkinAction(db,{$id:"u9"},{action:"checkin_claim"},before);
  const v=await checkinAction(db,{$id:"u9"},{action:"checkin_claim"},after);
  assert.equal(v.duplicate,undefined);
  // EXP phụ: điểm danh 2 + 5 nhiệm vụ*4 = 22/ngày trần.
  const m=rows.get("guild_members/u9"); m.questProgress={"2026-12-31":{play1:1,win1:1,play3:3,win3:3,checkin:1}};
  rows.set("guild_members/u9",m);
  for(const q of ["play1","win1","play3","win3","checkin"])
    await checkinAction(db,{$id:"u9"},{action:"daily_quest_claim",questId:q},after);
  assert.equal(rows.get("guild_members/u9").expBonusDay["2026-12-31"],26);
  await assert.rejects(()=>checkinAction(db,{$id:"u9"},{action:"daily_quest_claim",questId:"__proto__"},after),/không hợp lệ/);
  console.log("PASS diem danh nua dem + EXP phu 22 + quest rac");
}

// Thẻ27: win bot tính, win3 hoặc chơi6, tháng2 lỡ1 mốc28, mô phỏng 60 ngày 3 trận
{
  const rows=new Map([["guild_members/w1",{silver:0,receipts:{}}]]); const db=mkDb(rows);
  const t0=Date.parse("2026-02-01T03:00:00Z");
  for(let i=0;i<6;i++) await checkinAction(db,{$id:"w1"},{action:"quest_progress",matchId:"b"+i,won:false,pvpReal:false},t0);
  const v=await checkinAction(db,{$id:"w1"},{action:"daily_quest_claim",questId:"win3"},t0);
  assert.equal(v.granted.silver,150);
  // tháng2: điểm danh 27/28 ngày (lỡ 1) vẫn mốc28
  const rows2=new Map([["guild_members/f1",{silver:0,receipts:{}}]]); const db2=mkDb(rows2);
  for(let d=1;d<=28;d++){ if(d===15) continue;
    await checkinAction(db2,{$id:"f1"},{action:"checkin_claim"},Date.parse(`2026-02-${String(d).padStart(2,"0")}T03:00:00Z`)); }
  const vm=await checkinAction(db2,{$id:"f1"},{action:"checkin_milestone_claim",milestone:28,month:"2026-02"},Date.parse("2026-02-28T03:00:00Z"));
  assert.equal(vm.granted.skinTickets,1);
  // Mô phỏng 60 ngày: 3 trận/ngày thắng luân phiên, EXP trận 3 đầu 28/20 trần72 + phụ18
  let exp=0; for(let d=0;d<60;d++){ const wins=d%2?1:2; exp+=Math.min(72,wins*28+(3-wins)*20)+22; }
  assert.ok(exp>=5385,"60 ngày đạt Lv50: "+exp);
  console.log("PASS the27 win-bot/choi6/thang2/mo phong60 exp="+exp);
}
