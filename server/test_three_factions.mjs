import assert from "node:assert/strict";
import {fixture,user} from "./test_campaign.mjs";
import {campaignAction,playerId,historicalOwners,FACTION_TRAITS,provinceBuildGain,rollSoldierKind,travelSeconds} from "./campaign_store.js";

const owners=historicalOwners();
const count=side=>Object.values(owners).filter(o=>o===side).length;
assert.equal(count("trinh"),29);assert.equal(count("nguyen"),28);assert.equal(count("tayson"),6);
assert.equal(owners["Quảng Bình"],"trinh","bắc sông Gianh thuộc Trịnh");
assert.equal(owners["Quảng Trị"],"nguyen","nam sông Gianh thuộc Nguyễn");
assert.equal(owners["Bình Định"],"tayson");
assert.ok(FACTION_TRAITS.tayson.eliteBonus>FACTION_TRAITS.nguyen.eliteBonus);
assert.ok(FACTION_TRAITS.trinh.buildFactor<FACTION_TRAITS.nguyen.buildFactor);
assert.ok(provinceBuildGain(1,1000,"nguyen")>provinceBuildGain(1,1000,"trinh"));
assert.equal(rollSoldierKind(1,()=>0.20,"tayson"),"elite"); // 15+10=25% tinh anh
assert.equal(rollSoldierKind(1,()=>0.20,"trinh"),"soldier"); // 15-5=10% tinh anh

const f=fixture(),{db,rows}=f;
let now=Date.parse("2026-12-25T10:00:00+07:00");
const run=(id,input)=>campaignAction(db,user(id),input,now,()=>0.99);
let reply=await run("ts",{action:"campaign_join",side:"tayson"});
assert.equal(reply.player.province,"Bình Định","Tây Sơn đóng quân ở Quy Nhơn");
assert.equal(reply.provinces["Bình Định"].level,5);
assert.equal(reply.provinces["Huế"].level,4);
rows.get("guilds/"+await playerId("ts")).foodKg=100000;
reply=await run("ts",{action:"campaign_move",target:"Phú Yên"});
const base=travelSeconds("Bình Định","Phú Yên");
assert.equal(reply.player.travel.foodCost,Math.ceil(base*0.8),"Tây Sơn hành quân thần tốc -20% lúa");
assert.equal(reply.player.travel.arriveAt-reply.player.travel.departAt,Math.ceil(base*0.8)*1000);
// Bonus 3.000 Bạc cho người vào phe ít người nhất
await run("t1",{action:"campaign_join",side:"trinh"});
await run("t2",{action:"campaign_join",side:"trinh"});
reply=await run("n1",{action:"campaign_join",side:"nguyen"});
assert.equal(reply.bonus,3000);
assert.equal(reply.player.province,"Huế","Nguyễn đóng quân ở Phú Xuân");
console.log("three factions: PASS");
