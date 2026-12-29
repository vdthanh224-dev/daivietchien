import assert from "node:assert";
import { masteryAction, MASTERY_MATCHES, MASTERY_XP, masteryTier } from "./mastery_store.js";
assert.deepEqual(MASTERY_MATCHES,[0,25,100,250,550,1050,1800,2750,3850,5000]);
assert.deepEqual(MASTERY_XP,[0,625,2500,6250,13750,26250,45000,68750,96250,125000]);
assert.equal(masteryTier(124999),9); assert.equal(masteryTier(125000),10);
const rows=new Map();
const db={transaction:async fn=>fn({get:async(c,id)=>rows.get(c+"/"+id)||null,
  put:async(c,id,v)=>rows.set(c+"/"+id,JSON.parse(JSON.stringify(v)))})};
const user={$id:"u1",name:"T",prefs:{}};
const now=Date.parse("2026-12-29T10:00:00Z");
// thua cùng tướng: 15,15,15,7,7,7,0,0
const got=[];
for(let i=1;i<=8;i++){ const v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"L"+i,heroId:5,won:false,masteryXP:15},now); got.push(v.grantedXP); }
assert.deepEqual(got,[15,15,15,7,7,7,0,0]);
// tướng khác không bị phanh; thắng vẫn đủ; trùng matchId không cộng/đếm lại
let v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"L9",heroId:6,won:false,masteryXP:15},now);
assert.equal(v.grantedXP,15);
v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"W1",heroId:5,won:true,masteryXP:35},now);
assert.equal(v.grantedXP,35);
const xp5=v.mastery.heroes["5"].xp;
v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"W1",heroId:5,won:true,masteryXP:35},now);
assert.equal(v.mastery.heroes["5"].xp,xp5);
// ngày VN mới reset phanh
v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"L10",heroId:5,won:false,masteryXP:15},now+86400000);
assert.equal(v.grantedXP,15); assert.equal(v.lossCountToday,1);
// view trả ngưỡng trận + XP
assert.deepEqual(v.mastery.matchThresholds,MASTERY_MATCHES);
assert.deepEqual(v.mastery.thresholds,MASTERY_XP);
console.log("PASS cong huan 5000 tran + phanh farm thua");
