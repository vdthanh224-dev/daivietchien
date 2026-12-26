import assert from "node:assert";
import { masteryAction } from "./mastery_store.js";
const rows=new Map();
const db={transaction:async fn=>fn({get:async(c,id)=>rows.get(c+"/"+id)||null,
  put:async(c,id,v)=>rows.set(c+"/"+id,JSON.parse(JSON.stringify(v)))})};
const user={$id:"u1",name:"T",prefs:{heroMastery:{"5":{x:40000,c:[2]}}}};
let v=await masteryAction(db,user,{action:"mastery_view"});
assert.equal(v.mastery.heroes["5"].xp,0);
await assert.rejects(()=>masteryAction(db,user,{action:"mastery_claim",heroId:5,tier:10}),/Chưa đạt/);
for(let i=0;i<3;i++) v=await masteryAction(db,user,{action:"mastery_match_xp",matchId:"m1",heroId:5,won:true});
assert.equal(v.mastery.heroes["5"].xp,35);
console.log("PASS mastery");
