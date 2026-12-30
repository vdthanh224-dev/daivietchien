import assert from "node:assert";
import { masteryAction } from "./mastery_store.js";
const rows=new Map();
const db={transaction:async fn=>fn({get:async(c,id)=>rows.get(c+"/"+id)||null,
  put:async(c,id,v)=>rows.set(c+"/"+id,JSON.parse(JSON.stringify(v)))})};
const user={$id:"u1",name:"T",prefs:{heroMastery:{"101":{x:40000,c:[2]}}}};
let v=await masteryAction(db,user,{action:"mastery_view"});
assert.equal(v.mastery.heroes["101"].matches,0); // prefs không seed tiến độ
await assert.rejects(()=>masteryAction(db,user,{action:"mastery_claim",heroId:101,tier:10}),/Chưa đạt/);
for(let i=0;i<3;i++) v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"m1",heroId:101,won:true},undefined,{internal:true});
assert.equal(v.mastery.heroes["101"].matches,1); // trùng matchId chỉ cộng một trận
assert.equal(v.mastery.heroes["101"].xp,25);
console.log("PASS mastery");
