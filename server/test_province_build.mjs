import assert from "node:assert/strict";
import {fixture,user,finishArena} from "./test_campaign.mjs";
import {campaignAction,playerId,rollSoldierKind,provinceLevelCost,provinceBuildGain,garrisonCap} from "./campaign_store.js";
import {initGame,handlePlayCard,handleRespondAction} from "./functions/game-engine/src/gameEngine.js";

// Tỉ lệ lính theo cấp tỉnh
assert.equal(rollSoldierKind(1,()=>0.5),"soldier");
assert.equal(rollSoldierKind(1,()=>0.1),"elite");
assert.equal(rollSoldierKind(5,()=>0.1),"pho");
assert.equal(rollSoldierKind(8,()=>0.05),"dai");
assert.equal(rollSoldierKind(8,()=>0.2),"pho");
assert.equal(provinceLevelCost(1),3000);
assert.equal(provinceLevelCost(7),9000);
assert.equal(provinceBuildGain(1,600),200);
assert.equal(provinceBuildGain(1,30),10);
assert.equal(garrisonCap(1),15);
assert.equal(garrisonCap(5),23);
assert.equal(garrisonCap(8),29);

// Skill Phó Tướng / Đại Tướng trong trận chiến dịch
function campaignBattle(defenderHero,hp){
  const state=initGame("test-province",[
    {seat:1,userId:"a",userName:"A",heroId:"HERO_47",isAI:false},
    {seat:2,userId:"bot",userName:"Lính",heroId:defenderHero,isAI:true,hp,maxHp:hp}
  ],"campaign_1v1",{});
  return state;
}
// Đại Tướng máu 4, nhận sát thương thì rút bài + đeo trang bị
let state=campaignBattle("DAI_TUONG",4);
assert.equal(state.players[1].maxHp,4);
let slash=state.players[0].hand.find(c=>c.name?.includes("Trảm"));
if(!slash){state.players[0].hand.push({id:"slash-test",name:"Trảm",category:0,subType:0,suit:"Red",rank:7});slash=state.players[0].hand.at(-1);}
state.turnSeat=1;state.phase="PLAY";state.players[1].hand=state.players[1].hand.filter(c=>!c.name?.includes("Đỡ"));
const daiHand=state.players[1].hand.length;
handlePlayCard(state,1,slash.id,2);
if(state.phase==="AWAIT_SLASH_DEFENSE")handleRespondAction(state,2,false,null);
assert.ok(state.actionHistory.some(a=>a.type==="DAI_TUONG_LUYEN_BINH"),"Đại Tướng phải kích hoạt Luyện Binh khi nhận sát thương");
assert.ok(state.players[1].equipments.length>=1,"Đại Tướng phải đeo trang bị từ chồng bài rút");
assert.ok(state.players[1].hand.length>=daiHand,"Đại Tướng phải rút thêm bài");
// Phó Tướng nhận sát thương thì đối thủ tự hủy 1 lá
state=campaignBattle("PHO_TUONG",3);
slash=state.players[0].hand.find(c=>c.name?.includes("Trảm"));
if(!slash){state.players[0].hand.push({id:"slash-test-2",name:"Trảm",category:0,subType:0,suit:"Red",rank:7});slash=state.players[0].hand.at(-1);}
state.turnSeat=1;state.phase="PLAY";state.players[1].hand=state.players[1].hand.filter(c=>!c.name?.includes("Đỡ"));
const atkHand=state.players[0].hand.length;
handlePlayCard(state,1,slash.id,2);
if(state.phase==="AWAIT_SLASH_DEFENSE")handleRespondAction(state,2,false,null);
assert.ok(state.actionHistory.some(a=>a.type==="PHO_TUONG_UY_AP"),"Phó Tướng phải kích hoạt Uy Áp");
assert.ok(state.players[0].hand.length<=atkHand-2,"Đối thủ mất lá Trảm đã đánh và 1 lá tự hủy");

// Xây tỉnh thành bằng Mộc Liệu
const f=fixture(),{db,rows}=f;
let now=Date.parse("2026-12-25T10:00:00+07:00");
const run=input=>campaignAction(db,user("a"),input,now,()=>0.99);
const pid=await playerId("a"),person=()=>rows.get("guilds/"+pid);
await run({action:"campaign_join",side:"trinh"});
await assert.rejects(run({action:"campaign_build_province",province:"Đông Kinh",amount:600}),/Mộc Liệu/);
await assert.rejects(run({action:"campaign_build_province",province:"Đông Kinh",amount:10}),/30 đến 1000/);
await assert.rejects(run({action:"campaign_build_province",province:"Đông Kinh",amount:1500}),/30 đến 1000/);
person().timber=100000;
// Đưa Hà Nội về cấp 1 để kiểm tra thang xây từ đầu (khởi đầu lịch sử là cấp 4)
rows.get("guilds/campaign_world").provinceLevels["Đông Kinh"]={level:1,progress:0,permille:true};
rows.get("guilds/campaign_world").garrisons["Đông Kinh"].soldiers.length=15;
let reply;
for(let i=0;i<6;i++) reply=await run({action:"campaign_build_province",province:"Đông Kinh",amount:600}); // Trịnh xây chậm 8%
assert.equal(reply.provinces["Đông Kinh"].level,2);
assert.equal(reply.provinces["Đông Kinh"].progress,10.4);
assert.equal(person().timber,100000-3600);
assert.equal(reply.provinces["Đông Kinh"].garrisonCap,19); // cấp 2 trần 17 + đông dân Trịnh +2
assert.equal(rows.get("guilds/campaign_world").garrisons["Đông Kinh"].soldiers.length,19,"lên cấp bổ sung lính tới trần mới");
for(let i=0;i<19;i++) reply=await run({action:"campaign_build_province",province:"Đông Kinh",amount:1000});
assert.equal(reply.provinces["Đông Kinh"].level,5);
const kinds=rows.get("guilds/campaign_world").garrisons["Đông Kinh"].soldiers.map(s=>s.kind);
assert.ok(kinds.filter(k=>k==="pho").length>=2,"cấp 5 phải thăng lính thành Phó Tướng");
await assert.rejects(run({action:"campaign_build_province",province:"Phiên Trấn",amount:100}),/đóng quân|phe mình/);
console.log("province build: PASS");
