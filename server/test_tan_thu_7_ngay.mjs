import assert from "node:assert/strict";
import { newbie7Action, NEWBIE7_REWARDS } from "./newbie7_store.js";
const mkDb=rows=>({transaction:async fn=>fn({
  get:async(c,id)=>rows.get(c+"/"+id)||null,
  put:async(c,id,v)=>rows.set(c+"/"+id,structuredClone(v))})});
// Trần: tutorial 5.000 + bảng ngày = 9.750/6/1/30/20
const tot={silver:5000,gold:0,tickets:0,skinTickets:0,pendingShards:0};
for(const r of Object.values(NEWBIE7_REWARDS)) for(const k of Object.keys(tot)) tot[k]+=r[k]||0;
assert.deepEqual(tot,{silver:9750,gold:30,tickets:6,skinTickets:1,pendingShards:20});
const day1=Date.parse("2026-12-30T03:00:00Z");
const rows=new Map([["guild_members/u1",{accountCreatedAt:day1,silver:0,tutorialParts:{1:1,2:1,3:1}}]]);
const db=mkDb(rows),user={$id:"u1"};
await newbie7Action(db,user,{action:"newbie7_event",eventId:"m1",kind:"match",mode:"2v2",heroId:101},day1);
await newbie7Action(db,user,{action:"newbie7_event",eventId:"q1",kind:"quests"},day1);
let v=await newbie7Action(db,user,{action:"newbie7_claim",day:1},day1);
assert.deepEqual(v.granted,{silver:500,gold:5});
v=await newbie7Action(db,user,{action:"newbie7_claim",day:1},day1);
assert.equal(v.duplicate,true);
await assert.rejects(()=>newbie7Action(db,user,{action:"newbie7_claim",day:2},day1),/chưa mở/);
// Ngày 6 vé thứ 6: gieo tiến độ, nhảy tuổi ngày 6
const m=rows.get("guild_members/u1");
m.newbie7.progress={matches:3,matches2v2:1,quests:1,onlineMinutes:15,chronicleBronze:1,
  chronicleSilver:1,heroesPlayed:{101:1,102:1},guildTasks:2,guildActivity:1,chronicleSeal:1};
rows.set("guild_members/u1",m);
const day6=day1+5*86400000;
v=await newbie7Action(db,user,{action:"newbie7_claim",day:6},day6);
assert.deepEqual(v.granted,{silver:750,tickets:1,skinTickets:1,pendingShards:5});
// Hết ân hạn ngày 1 ở tuổi 5
const rows2=new Map([["guild_members/u2",{accountCreatedAt:day1,tutorialClaimed:day1}]]);
await assert.rejects(()=>newbie7Action(mkDb(rows2),{$id:"u2"},
  {action:"newbie7_claim",day:1},day1+4*86400000),/hết ân hạn/);
// Chống phụ: ngày 3 cùng bộ đối thủ trận 3 không tính
const rows3=new Map([["guild_members/u3",{accountCreatedAt:day1}]]);
const db3=mkDb(rows3);
for(let i=1;i<=3;i++) v=await newbie7Action(db3,{$id:"u3"},
  {action:"newbie7_event",eventId:"mm"+i,kind:"match",mode:"2v2",opponentKey:"alt"},day1+2*86400000);
assert.equal(v.newbie7.progress.matches,2);
console.log("PASS tan thu 7 ngay tran/ve6/an han/chong phu");

// Tài khoản cũ hoãn chạm: accountCreatedAt 20 ngày trước -> hết ân hạn dù chưa tutorial.
{
  const rows=new Map([["guild_members/old",{accountCreatedAt:day1-20*86400000}]]);
  await assert.rejects(()=>newbie7Action(mkDb(rows),{$id:"old"},
    {action:"newbie7_claim",day:1},day1),/hết ân hạn/);
  const rowsB=new Map([["guild_members/old2",{accountExp:5000}]]);
  const v=await newbie7Action(mkDb(rowsB),{$id:"old2"},{action:"newbie7_view"},day1);
  assert.equal(v.newbie7.days[0].expired,true);
  // Event suy từ sổ thật: quest receipt + guild tasks + chronicle + online prefs.
  const rowsC=new Map([["guild_members/n1",{accountCreatedAt:day1,tutorialClaimed:day1,
    receipts:{"dailyquest:2026-12-30:play1":1},weekly:{tasksDoneCount:2},contrib:{g1:10},
    chronicleProgress:{"1":"silver"},chronicleGold:{"1":day1}}]]);
  const userC={$id:"n1",prefs:{onlineClaimedMinutes:[15]}};
  const dbC=mkDb(rowsC);
  await newbie7Action(dbC,userC,{action:"newbie7_event",eventId:"a1",kind:"match",mode:"2v2",heroId:101},day1);
  await newbie7Action(dbC,userC,{action:"newbie7_event",eventId:"a2",kind:"match",mode:"2v2",heroId:102},day1);
  await newbie7Action(dbC,userC,{action:"newbie7_event",eventId:"a3",kind:"match",mode:"1v1",heroId:101},day1);
  const vC=await newbie7Action(dbC,userC,{action:"newbie7_view"},day1+6*86400000);
  assert.deepEqual(vC.newbie7.days.map(d=>d.ready),[false,false,false,true,true,true,true]); // ngay1-3 het an han tuoi7
  console.log("PASS tan thu tuoi that + event so that");
}
