import assert from "node:assert/strict";
import { eventAction, vuongPeriod, SEAL_DAILY } from "./event_store.js";
const DAY=86400000;
function fakeDb(seed={}){const rows=new Map(Object.entries(seed));let q=Promise.resolve();
 return {rows,transaction(work){const run=q.then(()=>work({
  get:async(c,id)=>rows.get(c+"/"+id)?structuredClone(rows.get(c+"/"+id)):null,
  put:async(c,id,v)=>rows.set(c+"/"+id,structuredClone(v)),
  remove:async(c,id)=>rows.delete(c+"/"+id)}));q=run.catch(()=>{});return run;}};}
const user={$id:"u1",name:"Một",$createdAt:"2026-12-01T00:00:00Z",prefs:{gold:100,silver:100000}};
const vp=vuongPeriod(Date.UTC(2026,11,26,1)); // kỳ đầu
const db=fakeDb({"guild_members/u1":{name:"Một",guild:"g_ABC",silver:0,gold:0,tickets:0},
 "guilds/g_ABC":{name:"Đoàn",leader:"u1",members:["u1","u2"],level:1,fund:0}});
// Trước 22:00 ngày cuối tính điểm; sau 22:00 không tính
let r=await eventAction(db,user,{action:"event_spend",resource:"diamond",amount:10,eventId:"e1"},vp.closeAt-1000);
assert.ok(r.gained>0);
r=await eventAction(db,user,{action:"event_spend",resource:"diamond",amount:10,eventId:"e2"},vp.closeAt+1000);
assert.equal(r.gained,0);
// Chốt: thư thưởng cá nhân top1 + bang chủ + quỹ CHQĐ 1000
r=await eventAction(db,user,{action:"event_view"},vp.closeAt+2000);
assert.ok(r.mail.some(m=>m.kind==="vuong-ca-nhan"&&m.rank===1&&m.reward.gold===60));
assert.ok(r.mail.some(m=>m.kind==="vuong-quan-doan"&&m.reward.gold===100));
assert.equal(db.rows.get("guilds/g_ABC").fund,1000);
assert.equal(r.mySeals.length,2);
assert.equal(r.mySeals.reduce((a,s)=>a+s.dailyGold,0),13); // 5+8 khác loại cộng
// Nhận thư trùng không nhân đôi
const mailId=r.mail[0].id;
let c=await eventAction(db,user,{action:"event_mail_claim",mailId},vp.closeAt+3000);
const goldAfter=db.rows.get("guild_members/u1").gold;
c=await eventAction(db,user,{action:"event_mail_claim",mailId},vp.closeAt+4000);
assert.equal(c.claimedMail.duplicate,true);
assert.equal(db.rows.get("guild_members/u1").gold,goldAfter);
// Ấn tích tối đa 3 ngày, hết 30 ngày ngừng
c=await eventAction(db,user,{action:"event_seal_claim"},vp.closeAt+10*DAY);
assert.equal(c.sealClaimedGold,3*13);
c=await eventAction(db,user,{action:"event_seal_claim"},vp.closeAt+31*DAY);
assert.equal(c.sealClaimedGold,0);
r=await eventAction(db,user,{action:"event_view"},vp.closeAt+31*DAY);
assert.ok(r.mySeals.every(s=>!s.active&&s.daysLeft===0)); // kỷ niệm giữ, ngừng thưởng
assert.deepEqual(SEAL_DAILY,{"vuong-ca-nhan":5,"vuong-quan-doan":8,khanh:15,"hoang-de":30});
// Gian lận: amount lớn hơn số dư server -> lỗi, không điểm không trừ
const db2=fakeDb({"guild_members/u9":{name:"Gian",silver:0,gold:0,tickets:0,tokens:0,
 walletBase:{seeded:true,silver:0,gold:5}}});
const cheat={$id:"u9",name:"Gian",$createdAt:"2026-12-01T00:00:00Z",prefs:{gold:999999}};
await assert.rejects(()=>eventAction(db2,cheat,{action:"event_spend",resource:"diamond",amount:10000,eventId:"cheat1"},vp.closeAt-5000));
assert.equal(db2.rows.get("guild_members/u9").gold,0);
// Tiêu thật trừ đúng, gửi đôi không trừ/điểm hai lần
let sp=await eventAction(db2,cheat,{action:"event_spend",resource:"diamond",amount:5,eventId:"real1"},vp.closeAt-4000);
assert.equal(sp.gained,500); assert.equal(db2.rows.get("guild_members/u9").gold,-5);
sp=await eventAction(db2,cheat,{action:"event_spend",resource:"diamond",amount:5,eventId:"real1"},vp.closeAt-3000);
assert.equal(sp.gained,0); assert.equal(db2.rows.get("guild_members/u9").gold,-5);
console.log("PASS event-rewards");
