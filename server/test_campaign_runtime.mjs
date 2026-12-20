import assert from "node:assert/strict";
import {createCampaignRuntime} from "./campaign_runtime.js";
import {arenaKey,playerId} from "./campaign_store.js";
import {fixture,user,finishArena} from "./test_campaign.mjs";
import {createCard} from "./functions/game-engine/src/deck.js";
const f=fixture(),{db,rows}=f;let now=1000000;const actualNow=Date.now;Date.now=()=>now;
try{
 const errors=[];let runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 const run=(id,input)=>runtime.action(user(id),input);
 let r=await run("a",{action:"campaign_join",side:"trinh"});
 const target=r.provinces["Hà Nội"].neighbors[0];
 r=await run("a",{action:"campaign_move",target});now=r.player.travel.arriveAt;await run("a",{action:"campaign_view"});
 r=await run("a",{action:"campaign_begin",heroId:1});
 const key="guilds/"+arenaKey(target);
 rows.get(key).state.players[0].hand=[];
 rows.get(key).state.players[1].hand=[createCard("soldier-armor","Giáp Đồng Sơn Vi","Spade",1,1,8,""),createCard("soldier-slash","Trảm","Heart",2,0,0,"")];
 rows.get(key).state.players[1].turnPlayedColors={};
 runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 const a=[],watch=[],listener=r=>a.push(r),spectator=r=>watch.push(r);
 await runtime.subscribe(user("a"),listener,target);
 let tx=f.transactions;await runtime.subscribe(user("a"),()=>{},target);assert.equal(f.transactions,tx);
 r=await run("a",{action:"campaign_act",battleAction:"END_TURN",roomId:a.at(-1).battleState.roomId,expectedVersion:a.at(-1).battleState.version});
 assert.equal(r.battleState.turnSeat,2);assert.equal(f.transactions,tx);
 let v=r.battleState.version;
 for(let i=0;i<30;i++){now+=250;await runtime.tick();}
 assert(a.at(-1).battleState.version>v+1,"AI did not continue after JSON load");assert.equal(f.transactions,tx,"AI ticks hit Appwrite");
 // Joining a spectator reads one board; never restores a stale saved match.
 await runtime.subscribe(user("watcher"),spectator,target);assert.equal(f.transactions,tx);
 assert.equal(watch.at(-1).battleState.version,a.at(-1).battleState.version);
 assert(watch.at(-1).battleState.players.every(p=>p.hand.every(c=>c.id==="HIDDEN")));
 assert.equal(watch.at(-1).provinces,undefined);
 await assert.rejects(run("watcher",{action:"campaign_act",battleAction:"END_TURN",seat:1,expectedVersion:r.battleState.version}),/đang chờ/);
 for(let i=0;i<8;i++){now+=250;await runtime.tick();}assert.equal(f.transactions,tx);
 // Queue join preserves the live version and adds one shared attacker.
 await run("c",{action:"campaign_join",side:"trinh"});r=await run("c",{action:"campaign_move",target});now=r.player.travel.arriveAt;await run("c",{action:"campaign_view"});
 r=await run("c",{action:"campaign_begin",heroId:47});assert.equal(r.seat,0);assert.equal(r.attackQueue.length,2);assert.equal(r.fightsUntilTurn,1);
 assert.equal(r.battleState.version,a.at(-1).battleState.version);
 assert.equal(r.battleState.roomId,watch.at(-1).battleState.roomId);
 // Returning map requests must checkpoint a live destination before adopting DB data.
 await run("returning",{action:"campaign_join",side:"trinh"});
 r=await run("returning",{action:"campaign_move",target});
 const returning=rows.get("guilds/"+await playerId("returning"));
 const trip=returning.travel;returning.province=target;returning.travel=null;returning.assault={origin:trip.origin,target};
 delete rows.get("guilds/campaign_world").moves.returning;
 r=await run("a",{action:"campaign_view",activeBattle:true,province:target});
 const beforeMap=r.battleState.version;
 await run("returning",{action:"campaign_view"});
 assert.equal(a.at(-1).battleState.version,beforeMap,"Returning map request restored a stale board");
 // Explicitly switch boards, then return to the same live room.
 const home=await run("a",{action:"campaign_watch",province:"Hà Nội"});assert.equal(home.province,"Hà Nội");
 r=await run("a",{action:"campaign_view",activeBattle:true,province:target});assert.equal(r.battleState.version,beforeMap);
 // Checkpointing happens once a minute for the province, never per spectator.
 tx=f.transactions;
 for(let i=0;i<245;i++){now+=250;await runtime.tick();}
 assert.equal(f.transactions,tx+1);
 await runtime.flush();
 const durableVersion=rows.get(key).state.version;
 runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await runtime.subscribe(user("a"),listener,target);assert.equal(a.at(-1).battleState.version,durableVersion);
 // A failed settlement cannot publish a result or a new opponent.
 await runtime.flush();finishArena(rows,target,1);
 runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 f.failWrite=true;await assert.rejects(runtime.subscribe(user("a"),listener,target),/write unavailable/);
 f.failWrite=false;await runtime.subscribe(user("a"),listener,target);
 assert.equal(a.at(-1).currentSoldier.number,2);assert.equal(a.at(-1).remaining,14);
 assert.equal(a.at(-1).attackQueue[0].kills,1);
 tx=f.transactions;now+=250;await runtime.tick();assert.equal(f.transactions,tx);
 await runtime.flush();assert.equal(rows.get(key).defenders[0].number,2);
 const second=r=>{};await runtime.subscribe(user("a"),second,target);tx=f.transactions;await runtime.unsubscribe("a",second);
 // Closing one tab must not checkpoint while another is still subscribed.
 assert.equal(f.transactions,tx);
 f.failWrite=true;await assert.rejects(runtime.unsubscribe("a",listener),/write unavailable/);
 f.failWrite=false;now+=5001;await runtime.tick();
 // Reconnecting after eviction uses the province explicitly supplied by the client.
 const isolated=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await isolated.action(user("watch-home"),{action:"campaign_join",side:"trinh"});
 await isolated.action(user("watch-home"),{action:"campaign_watch",province:target});
 await isolated.action(user("another-home"),{action:"campaign_join",side:"trinh"});
 now+=130000;await isolated.tick();
 let watchedProvince="";
 await isolated.subscribe(user("watch-home"),reply=>{watchedProvince=reply.province;},target);
 assert.equal(watchedProvince,target);
 assert.equal(errors.length,0);
 console.log("PASS shared province RAM ticks/actions, hidden spectator view, checkpoints, queue joins, restart and failed save");
}finally{Date.now=actualNow;}
