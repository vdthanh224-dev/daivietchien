import assert from "node:assert/strict";
import {fixture,user} from "./test_campaign.mjs";
import {campaignAction,playerId,historicalOwners,FACTION_TRAITS,provinceBuildGain,rollSoldierKind,travelSeconds,refreshGarrison,regenMs} from "./campaign_store.js";

const owners=historicalOwners();
const regions=Object.keys(owners).filter(n=>!n.startsWith("Trạm "));
const count=side=>regions.filter(n=>owners[n]===side).length;
assert.equal(count("trinh"),1);assert.equal(count("nguyen"),1);assert.equal(count("tayson"),1); // đầu mùa chỉ giữ thủ đô
assert.equal(Object.keys(owners).filter(n=>n.startsWith("Trạm ")).length,46);
assert.equal(owners["Bố Chính"],"","xứ ngoài thủ đô trung lập, tự chiếm");
assert.equal(owners["Quảng Trị"],"");assert.equal(owners["Đông Kinh"],"trinh");assert.equal(owners["Thuận Hóa"],"nguyen");
assert.equal(owners["Quy Nhơn"],"tayson");
assert.equal(owners["Trạm Đông Kinh"],"","trạm trung lập đầu mùa");
assert.equal(owners["Trạm Lũy Thầy"],"");
assert.ok(FACTION_TRAITS.tayson.eliteBonus>FACTION_TRAITS.nguyen.eliteBonus);
assert.ok(FACTION_TRAITS.trinh.buildFactor<FACTION_TRAITS.nguyen.buildFactor);
assert.ok(provinceBuildGain(1,1000,"nguyen")>provinceBuildGain(1,1000,"trinh"));
assert.equal(rollSoldierKind(1,()=>0.20,"tayson"),"elite"); // 15+10=25% tinh anh
assert.equal(rollSoldierKind(1,()=>0.20,"trinh"),"soldier"); // 15-5=10% tinh anh

const f=fixture(),{db,rows}=f;
let now=Date.parse("2026-12-25T10:00:00+07:00");
const run=(id,input)=>campaignAction(db,user(id),input,now,()=>0.99);
let reply=await run("ts",{action:"campaign_join",side:"tayson"});
assert.equal(reply.player.province,"Quy Nhơn","Tây Sơn đóng quân ở Quy Nhơn");
assert.equal(reply.provinces["Trạm Quy Nhơn"].soldiers,8,"Trạm đồn đúng 8 lính thường");
assert.equal(reply.provinces["Trạm Quy Nhơn"].station,true);
assert.equal(reply.provinces["Quy Nhơn"].level,6);
assert.equal(reply.provinces["Thuận Hóa"].level,4);
rows.get("guilds/"+await playerId("ts")).foodKg=100000;
reply=await run("ts",{action:"campaign_move",target:"Trạm Quy Nhơn"});
const base=travelSeconds("Quy Nhơn","Trạm Quy Nhơn");
assert.equal(reply.player.travel.foodCost,Math.ceil(base*0.8),"Tây Sơn hành quân thần tốc -20% lúa");
assert.equal(reply.player.travel.arriveAt-reply.player.travel.departAt,Math.ceil(base*0.8)*1000);
// Bonus: 3.000 Bạc phe ít người nhất + 250 Bạc mỗi nút đất thiếu so với phe nhiều đất nhất
// Đầu mùa mỗi phe chỉ giữ thủ đô nên không còn bù thiếu đất, chỉ còn 3.000 phe ít người nhất
await run("t1",{action:"campaign_join",side:"trinh"});
await run("t2",{action:"campaign_join",side:"trinh"});
reply=await run("n1",{action:"campaign_join",side:"nguyen"});
assert.equal(reply.bonus,3000);
assert.equal(reply.player.province,"Thuận Hóa","Nguyễn đóng quân ở Phú Xuân");
await assert.rejects(run("n1",{action:"campaign_build_province",province:"Trạm Hải Vân",amount:100}),/Trạm là cứ điểm/);
// Trạm Tây Sơn hồi quân 10 phút/lính, trạm phe khác 15 phút/lính
assert.equal(regenMs("tayson","Trạm Quy Nhơn"),10*60*1000);
assert.equal(regenMs("nguyen","Trạm Lũy Thầy"),15*60*1000);
assert.equal(regenMs("tayson","Quy Nhơn"),15*60*1000);
const tsStation={soldiers:Array.from({length:7},(_,i)=>({number:i+1,kind:"soldier"})),nextNumber:8,lastRegenAt:0,engaged:{}};
assert(refreshGarrison(tsStation,10*60*1000,()=>0.99,1,"tayson","Trạm Quy Nhơn"));
assert.equal(tsStation.soldiers.length,8);
const ngStation={soldiers:Array.from({length:7},(_,i)=>({number:i+1,kind:"soldier"})),nextNumber:8,lastRegenAt:0,engaged:{}};
assert(!refreshGarrison(ngStation,10*60*1000,()=>0.99,1,"nguyen","Trạm Lũy Thầy"));
assert(refreshGarrison(ngStation,15*60*1000,()=>0.99,1,"nguyen","Trạm Lũy Thầy"));
assert.equal(ngStation.soldiers.length,8);
console.log("three factions: PASS");
