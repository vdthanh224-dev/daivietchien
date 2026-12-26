import assert from "node:assert/strict";
import { seasonAction, seasonId } from "./season_store.js";
function fakeDb(){const rows=new Map();let q=Promise.resolve();return{rows,
 get:async(c,id)=>rows.get(c+"/"+id)?structuredClone(rows.get(c+"/"+id)):null,
 put:async(c,id,v)=>rows.set(c+"/"+id,structuredClone(v)),
 transaction(w){const run=q.then(()=>w({get:this.get,put:this.put}));q=run.catch(()=>{});return run;}};}
const db=fakeDb(), now=Date.now();
// Giả XP prefs đầy: không claim được
const faker={$id:"u1",name:"Giả",prefs:{seasonPassData:{seasonId:seasonId(now),seasonXp:14000,claimedTiers:[]}}};
let v=await seasonAction(db,faker,{action:"season_view"},now);
assert.equal(v.season.xp,0);
await assert.rejects(()=>seasonAction(db,faker,{action:"season_claim",tier:41},now),/Chưa đạt/);
// XP thật từ trận: 2 thắng =100 XP mốc1, gửi đôi trận không cộng lại
await seasonAction(db,faker,{action:"season_match_xp",matchId:"m1:1",won:true},now);
await seasonAction(db,faker,{action:"season_match_xp",matchId:"m1:1",won:true},now);
v=await seasonAction(db,faker,{action:"season_match_xp",matchId:"m2:1",won:true},now);
assert.equal(v.season.xp,100); assert.equal(v.season.level,1);
let c=await seasonAction(db,faker,{action:"season_claim",tier:1},now);
assert.equal(c.granted.silver,300); assert.equal(c.wallet.silver,300);
// Đăng nhập lại/nhận trùng mốc 41-140 họ lỗi: claimed giữ nguyên
c=await seasonAction(db,faker,{action:"season_claim",tier:1},now);
assert.equal(c.duplicate,true); assert.equal(c.wallet.silver,300);
// Claimed cũ prefs khóa, không nhận lại
const old={$id:"u2",name:"Cũ",prefs:{seasonPassData:{seasonId:seasonId(now),seasonXp:14000,claimedTiers:[41,100,140]}}};
v=await seasonAction(db,old,{action:"season_view"},now);
assert.deepEqual(v.season.claimedTiers,[41,100,140]); assert.equal(v.season.xp,0);
console.log("PASS season");
