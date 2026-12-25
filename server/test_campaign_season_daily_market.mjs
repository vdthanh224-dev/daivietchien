import assert from "node:assert/strict";
import {campaignAction,playerId,SEASON_MS,marketPrices} from "./campaign_store.js";
import {fixture,user} from "./test_campaign.mjs";

const f=fixture(),{rows,db}=f;
let now=SEASON_MS*10+1000;
const run=(id,input)=>campaignAction(db,user(id),input,now,()=>.99);

let reply=await run("a",{action:"campaign_join",side:"trinh"});
assert(reply.season);assert.equal(reply.season.index,10);
assert(reply.season.scores.trinh>0);
assert.equal(reply.daily.quests.length,4);
assert(reply.market.ricePer100>0&&reply.market.timberPer100>0);
await run("a",{action:"campaign_claim_starter"});
const pid=await playerId("a");
rows.get("guilds/"+pid).timber=1000;rows.get("guilds/"+pid).foodKg=5000;

// Hành quân -> nhiệm vụ move, nhận thưởng
reply=await run("a",{action:"campaign_move",target:"Trạm Đông Kinh"});
assert.equal(reply.daily.quests.find(q=>q.id==="move").progress,1);
const foodBefore=rows.get("guilds/"+pid).foodKg;
reply=await run("a",{action:"campaign_claim_daily",questId:"move"});
assert.equal(rows.get("guilds/"+pid).foodKg,foodBefore+150);
await assert.rejects(run("a",{action:"campaign_claim_daily",questId:"move"}),/Đã nhận/);
await assert.rejects(run("a",{action:"campaign_claim_daily",questId:"win"}),/Chưa hoàn thành/);

// Chợ phiên: bán lúa lấy bạc, mua mộc bằng bạc, không âm kho
const prices=marketPrices(now);
const silverBefore=rows.get("guild_members/a").silver;
reply=await run("a",{action:"campaign_market_trade",sell:"rice",amount:1000});
assert.equal(rows.get("guild_members/a").silver,silverBefore+Math.floor(1000*prices.ricePer100/100));
const timberBefore=rows.get("guilds/"+pid).timber;
reply=await run("a",{action:"campaign_market_trade",buy:"timber",amount:100});
assert.equal(rows.get("guilds/"+pid).timber,timberBefore+100);
await assert.rejects(run("a",{action:"campaign_market_trade",sell:"rice",amount:5000}),/Không đủ hàng|quá nhỏ/);
await assert.rejects(run("a",{action:"campaign_market_trade",buy:"rice",amount:5}),/10 đến 5.000/);

// Báo cáo chiến sự: sự kiện chiếm đất khi vắng mặt
const world=rows.get("guilds/campaign_world");
world.events=[{at:now+10*60*1000,type:"capture",province:"Sơn Nam",from:"trinh",to:"nguyen"}];
now+=20*60*1000;
reply=await run("a",{action:"campaign_view"});
assert.equal(reply.report.length,1);
assert.equal(reply.report[0].province,"Sơn Nam");
reply=await run("a",{action:"campaign_view"});
assert.equal(reply.report.length,0); // đã xem, không lặp

// Chốt mùa: sang mùa mới, nhận thưởng theo hạng phe một lần
now=SEASON_MS*11+1000;
reply=await run("a",{action:"campaign_view"});
assert.equal(reply.season.index,11);
assert(reply.season.lastSeason);assert.equal(reply.season.lastSeason.index,10);
assert.equal(reply.season.canClaimSeason,true);
const rank=reply.season.lastSeason.standings.indexOf("trinh")+1;
const silver2=rows.get("guild_members/a").silver;
reply=await run("a",{action:"campaign_claim_season"});
assert(rows.get("guild_members/a").silver>silver2);
assert.equal(reply.season.canClaimSeason,false);
await assert.rejects(run("a",{action:"campaign_claim_season"}),/Đã nhận thưởng mùa/);
console.log("campaign season/daily/market/report OK, rank",rank);
