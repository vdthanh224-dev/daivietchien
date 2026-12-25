import assert from "node:assert/strict";
import {fixture,user,finishArena} from "./test_campaign.mjs";
import {campaignAction,playerId,arenaKey,campaignHeroHealth,accrueEstateRice} from "./campaign_store.js";
import {campaignAttributes} from "./campaign_rules.js";
import {RENOWN_ID,renownCycle,renownDeadline,renownBoard,payRenownPrizes,campaignRenownView} from "./campaign_renown.js";
import {createCampaignRuntime} from "./campaign_runtime.js";
import {initGame,handleEndTurn} from "./functions/game-engine/src/gameEngine.js";
import {estateAction} from "./estate_store.js";

let now=Date.parse("2026-12-22T12:00:00+07:00");
const realNow=Date.now;Date.now=()=>now;
try {
 const f=fixture(),{db,rows}=f;
 const run=(uid,input)=>campaignAction(db,user(uid),input,now,()=>.99);
 const pid=await playerId("a"),person=()=>rows.get("guilds/"+pid);
 await run("a",{action:"campaign_join",side:"trinh",attributes:{force:999,intellect:999,command:999}});
 assert.deepEqual(campaignAttributes(person()),{force:75,intellect:75,politics:75,command:75});
 assert.equal(campaignAttributes({attributes:{force:-1,intellect:75.5,politics:"100",command:10001}}).command,75);
 person().foodKg=100000;
 const target=(await run("a",{action:"campaign_view"})).provinces["Đông Kinh"].neighbors[0];
rows.get("guilds/campaign_world").owners[target]="nguyen";
 let r=await run("a",{action:"campaign_move",target});now=r.player.travel.arriveAt;
 await run("a",{action:"campaign_view"});
 await run("a",{action:"campaign_begin",heroId:47});
 const arena=()=>rows.get("guilds/"+arenaKey(target));
 const wallet=()=>rows.get("guild_members/a")||{silver:0};
 const before=wallet().silver;
 finishArena(rows,target,1);
 await Promise.all([run("a",{action:"campaign_view"}),run("a",{action:"campaign_view"})]);
 assert.equal(wallet().silver,before+50);assert.equal(person().renownTotal,47);
 assert.equal(rows.get("guilds/"+RENOWN_ID).entries.a.points,47);
 assert.equal(person().lastCampaignReward.renown,47);
 await run("a",{action:"campaign_view"});assert.equal(wallet().silver,before+50);
 assert.equal(arena().state.players[0].campaignAttributes.intellect,75);
 // A pre-upgrade queue entry picks up server-owned default attributes next match.
 delete arena().attackers[0].attributes;
 // Atomic retry includes wallet, board, victim and next opponent.
 finishArena(rows,target,1);const snapshot=structuredClone([...rows]);
 const flaky={transaction:work=>db.transaction(tx=>work({...tx,put:async(c,id,value)=>{
   await tx.put(c,id,value);if(c==="guild_members")throw Error("reward write failed");
 }}))};
 await assert.rejects(campaignAction(flaky,user("a"),{action:"campaign_view"},now),/reward write failed/);
 assert.deepEqual([...rows],snapshot);
 await run("a",{action:"campaign_view"});assert.equal(wallet().silver,before+100);assert.equal(person().renownTotal,94);
 assert.equal(arena().state.players[0].campaignAttributes.intellect,75);
 // Elite soldiers have the same reward. Forfeit never grants one.
 arena().defenders[0].elite=true;finishArena(rows,target,1);
 await run("a",{action:"campaign_view"});assert.equal(person().renownTotal,141);
 finishArena(rows,target,1);arena().state.campaignForfeit=true;
 await run("a",{action:"campaign_view"});assert.equal(person().renownTotal,141);
 // Real opposing players: both attack and defense wins use the human reward.
 await run("d",{action:"campaign_join",side:"nguyen"});
 const defenderSilver=rows.get("guild_members/d")?.silver||0;
 const dpid=await playerId("d");rows.get("guilds/"+dpid).foodKg=100000;
 rows.get("guilds/campaign_world").owners[target]="nguyen";
 r=await run("d",{action:"campaign_move",target});now=r.player.travel.arriveAt;
 await run("d",{action:"campaign_view"});await run("d",{action:"campaign_begin",heroId:47});
 // Advance the soldier queue to the existing human defender.
 const dIndex=arena().defenders.findIndex(e=>e.uid==="d");arena().defenders.splice(0,dIndex);
 arena().state=null;
 r=await run("a",{action:"campaign_view"});assert.equal(r.battleState.players[1].isAI,false);
 finishArena(rows,target,2);await run("d",{action:"campaign_view"});
 assert.equal(rows.get("guild_members/d").silver,defenderSilver+144); // Nguyễn +25% Bạc chiến côngassert.equal(rows.get("guilds/"+dpid).renownTotal,108);
 r=await run("a",{action:"campaign_move",target});now=r.player.travel.arriveAt;
 await run("a",{action:"campaign_view"});await run("a",{action:"campaign_begin",heroId:1});
 finishArena(rows,target,1);await run("a",{action:"campaign_view"});
 assert.equal(person().renownTotal,249);assert.equal(wallet().silver,before+275);
 // Baseline / thresholds / wounds / Thi Sach / repeated health normalization.
 const base=campaignHeroHealth(47),attrs=command=>({command});
 assert.equal(campaignHeroHealth(47,null,attrs(99)).maxHp,base.maxHp);
 const boosted=campaignHeroHealth(47,{...base,hp:1},attrs(100));
 assert.equal(boosted.hp,2);assert.equal(boosted.maxHp,base.maxHp+1);
 assert.deepEqual(campaignHeroHealth(47,boosted,attrs(100)),boosted);
 assert.equal(campaignHeroHealth(47,{...base,hp:0},attrs(125)).hp,0);
 const thi=campaignHeroHealth(3,null,attrs(125));assert.equal(thi.hp,4);assert.equal(thi.maxHp,6);assert.equal(thi.healthyHp,4);
 assert.equal(campaignHeroHealth(3,{...thi,hichNghiaRevived:true},attrs(125)).healthyHp,6);
 const slots=[{seat:1,userId:"a",heroId:"HERO_47"},{seat:2,userId:"d",heroId:"HERO_47"}];
 const fight=(intellect,force=75,otherForce=75,mode="campaign_1v1")=>initGame("attributes",mode==="2v2"?[...slots,{seat:3,userId:"c",heroId:"HERO_47"},{seat:4,userId:"e",heroId:"HERO_47"}]:slots,mode,{campaignAttributesBySeat:{1:{force,intellect,command:75},2:{force:otherForce,intellect:0,command:75}}});
 const baseline=fight(0).players[0].hand.length;
 for(const [value,extra] of [[49,0],[50,1],[75,1],[99,1],[100,2]]) {
   const s=fight(value);assert.equal(s.players[0].hand.length,baseline+extra);
   s.players[0].hand=[];s.players[1].hand=[];
   assert(!handleEndTurn(s,1)?.error);s.players[1].hand=[];
   assert(!handleEndTurn(s,2)?.error);assert.equal(s.players[0].hand.length,2+extra);
 }
 assert.equal(fight(75,75,100).turnSeat,2);assert.equal(fight(75,100,100).turnSeat,1);
 const boostedFight=initGame("command-hp",slots,"campaign_1v1",{campaignHealthBySeat:{1:boosted}});
 assert.equal(boostedFight.players[0].hp,2);assert.equal(boostedFight.players[0].maxHp,base.maxHp+1);
 assert.equal(boostedFight.players[0].campaignCommandBonus,1);
 assert.equal(fight(100,100,75,"2v2").players[0].hand.length,fight(0,100,75,"2v2").players[0].hand.length);
 // Exact rational production, legacy remainder and offline upgrade boundary.
 const farm=()=>({fields:[{level:1,riceAt:now}]});
 let e=farm();accrueEstateRice(e,now+3600000,75);assert.equal(e.fields[0].storedKg,25);
 e=farm();accrueEstateRice(e,now+3600000,100);assert.equal(e.fields[0].storedKg,33);
 accrueEstateRice(e,now+3*3600000,100);assert.equal(e.fields[0].storedKg,100);assert.equal(e.fields[0].riceRemainder75,0);
 e=farm();e.fields[0].riceRemainder=1800000;accrueEstateRice(e,now+3600000,75);
 assert.equal(e.fields[0].riceRemainder75,135000000);assert.equal(e.fields[0].riceRemainder,undefined);
 e=farm();e.fields[0].job={level:2,finishAt:now+3600000};accrueEstateRice(e,now+7200000,100);
 assert.equal(e.fields[0].storedKg,70);assert.equal(e.fields[0].riceRemainder75,180000000);
 person().attributes={force:75,intellect:75,command:75,politics:100};
 const estateId="e"+pid.slice(1);rows.set("guilds/"+estateId,{villa:{level:1},fields:farm().fields});
 const savedNow=now;now+=10800000;
 r=await estateAction(db,user("a"),{action:"estate_harvest",fieldIndex:-1,requestId:"politics_harvest"},now);
 assert.equal(r.harvestedKg,100);assert.equal(r.attributes.politics,100);now=savedNow;
 // Rank, ties, four-day boundary, offline payouts and concurrency.
 const end=renownDeadline(now),cycle=renownCycle(now);
 assert.equal(renownCycle(end-1),cycle);assert.equal(renownCycle(end),cycle+1);
 r=await campaignRenownView(db,user("a"),pid,now);assert.equal(r.renown.rank,1);assert.equal(r.renown.points,249);
 rows.get("guilds/"+RENOWN_ID).entries.d.points=249;
 rows.get("guilds/"+RENOWN_ID).entries.d.scoredAt=now-1;
 r=await campaignRenownView(db,user("a"),pid,now);assert.equal(r.renown.rank,2);
 const silverBefore=wallet().silver,foodBefore=person().foodKg;
 await Promise.all([payRenownPrizes(db,end),payRenownPrizes(db,end)]);
 assert.equal(wallet().silver,silverBefore+15000);assert.equal(person().foodKg,foodBefore+1500);
 assert.equal(person().lastRenownReward.rank,2);assert.equal(person().renownTotal,249);
 r=await campaignRenownView(db,user("a"),pid,end);assert.equal(r.renown.points,0);assert.equal(r.renown.rank,null);
 await payRenownPrizes(db,end+12*86400000);assert.equal(wallet().silver,silverBefore+15000);
 // More than one payout batch, failure rollback and restart retry.
 const big=fixture();const board={cycle:renownCycle(now),entries:{},pending:[]};
 for(let i=0;i<105;i++) {
   const uid="rank"+i,p=await playerId(uid);
   big.rows.set("guilds/"+p,{foodKg:0});
   board.entries[uid]={uid,pid:p,name:uid,points:1000-i,scoredAt:now};
 }
 big.rows.set("guilds/"+RENOWN_ID,board);big.failWrite=true;
 await assert.rejects(payRenownPrizes(big.db,end),/write unavailable/);big.failWrite=false;
 const awards=await payRenownPrizes(big.db,end);assert.equal(awards.length,100);
 assert.equal(big.rows.get("guild_members/rank0").silver,20000);
 assert.equal(big.rows.get("guild_members/rank99").silver,2000);assert(!big.rows.has("guild_members/rank100"));
 assert.equal((await payRenownPrizes(big.db,end)).length,0);
 // Runtime pays on startup / deadline, keeps RAM balances fresh and idle ticks cheap.
 now=end+16*86400000;
 const runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>{throw Error(e.join(" "));}});
 const received=[];await runtime.subscribe(user("a"),reply=>received.push(reply),target);
 await db.transaction(async tx=>{
   const b=await renownBoard(tx,now);b.entries.a={uid:"a",pid,name:"a",points:1,scoredAt:now};await tx.put("guilds",RENOWN_ID,b);
 });
 const priorFood=person().foodKg;now=renownDeadline(now);await runtime.tick();
 assert.equal(person().foodKg,priorFood+2000);assert.equal(received.at(-1).player.lastRenownReward.rank,1);
 assert.equal(received.at(-1).player.foodKg,person().foodKg);
 const txCount=f.transactions;now+=250;await runtime.tick();assert.equal(f.transactions,txCount);
 // A returning client must see wallet changes made outside the battle session.
 const liveWallet=wallet().silver+123;rows.get("guild_members/a").silver=liveWallet;
 // Reconnect under a fresh spectator client in a second runtime instance.
 const reconnect=createCampaignRuntime(db,{clock:()=>now});const restored=[];
 await reconnect.subscribe(user("a"),reply=>restored.push(reply),target);
 assert.equal(restored.at(-1).wallet.silver,liveWallet);
 console.log("PASS campaign kill rewards, atomic retry, PvP, attribute thresholds, exact politics production, four-day ranking/payout and RAM synchronization");
} finally {Date.now=realNow;}
