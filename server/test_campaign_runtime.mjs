import assert from "node:assert/strict";
import {createCampaignRuntime} from "./campaign_runtime.js";
import {arenaKey,playerId} from "./campaign_store.js";
import {fixture,user,finishArena} from "./test_campaign.mjs";
import {hydrateGameState,handlePlayCard} from "./functions/game-engine/src/gameEngine.js";
import {createCard} from "./functions/game-engine/src/deck.js";
const f=fixture(),{db,rows}=f;let now=1000000;const actualNow=Date.now;Date.now=()=>now;
try{
 const errors=[];let runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 const run=async(id,input)=>{const r=await runtime.action(user(id),input);if(input.action==="campaign_join")rows.get("guilds/"+await playerId(id)).foodKg=100000;return r;};
 let r=await run("a",{action:"campaign_join",side:"trinh"});
 const target=r.provinces["Đông Kinh"].neighbors[0];rows.get("guilds/campaign_world").owners[target]="nguyen";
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
 const home=await run("a",{action:"campaign_watch",province:"Đông Kinh"});assert.equal(home.province,"Đông Kinh");
 r=await run("a",{action:"campaign_view",activeBattle:true,province:target});assert.equal(r.battleState.version,beforeMap);
 // Checkpointing happens once a minute for the province, never per spectator.
 tx=f.transactions;
 for(let i=0;i<245;i++){now+=250;await runtime.tick();}
 assert.equal(f.transactions,tx+1);
 await runtime.flush();
 const durableVersion=rows.get(key).state.version;
 runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await runtime.subscribe(user("a"),listener,target);assert(a.at(-1).battleState.version>=durableVersion);assert(!a.at(-1).battleState.players[0].isAiTakeover);
 // A failed settlement cannot publish a result or a new opponent.
 await runtime.flush();finishArena(rows,target,1);
 runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 f.failWrite=true;await assert.rejects(runtime.subscribe(user("a"),listener,target),/write unavailable/);
 f.failWrite=false;await runtime.subscribe(user("a"),listener,target);
 assert.equal(a.at(-1).currentSoldier.number,2);assert.equal(a.at(-1).remaining,7); // Trạm còn 7/8 lính
 assert.equal(a.at(-1).attackQueue[1].kills,1);assert.deepEqual(a.at(-1).attackQueue.map(e=>e.userId),["c","a"]);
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
 // Cao Lo avoids unrelated random skill prompts in these takeover fixtures.
 // Unwatched matches keep taking paced AI steps in RAM, then return control immediately.
 const offline=fixture();let background=createCampaignRuntime(offline.db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 const br=async(id,input)=>{const r=await background.action(user(id),input);if(input.action==="campaign_join")offline.rows.get("guilds/"+await playerId(id)).foodKg=100000;return r;};
 let off=await br("away",{action:"campaign_join",side:"trinh"});
 assert.equal((await br("away",{action:"campaign_view"})).player.side,"trinh");
 const offlineTarget=off.provinces["Đông Kinh"].neighbors[0],offlineKey="guilds/"+arenaKey(offlineTarget);offline.rows.get("guilds/campaign_world").owners[offlineTarget]="nguyen";
 off=await br("away",{action:"campaign_move",target:offlineTarget});now=off.player.travel.arriveAt;
 await br("away",{action:"campaign_view"});await br("away",{action:"campaign_begin",heroId:1});
 const offState=offline.rows.get(offlineKey).state;
 offState.players[0].hand=[createCard("offline-armor","Giáp Đồng Sơn Vi","Spade",1,1,8,"")];
 offState.players[1].hand=[];offState.phase="PLAY";offState.turnSeat=1;offState.waitingTargetSeat=0;
 background=createCampaignRuntime(offline.db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 const received=[],back=reply=>received.push(reply);
 await background.subscribe(user("away"),back,offlineTarget);
 assert(!received.at(-1).battleState.players[0].isAiTakeover);
 await background.unsubscribe("away",back);
 assert(offline.rows.get(offlineKey).state.players[0].isAiTakeover);
 const reads=offline.reads,transactions=offline.transactions;
 for(let i=0;i<12;i++){now+=250;await background.tick();}
 assert.equal(offline.reads,reads);assert.equal(offline.transactions,transactions,"Unwatched AI wrote per tick");
 await background.subscribe(user("away"),back,offlineTarget);
 let resumed=received.at(-1).battleState;
 assert(resumed.players[0].equipments.some(c=>c.id==="offline-armor"),"AI did not play after everyone left");
 assert(!resumed.players[0].isAiTakeover && !resumed.players[0].isDisconnected);
 assert.equal(resumed.roomId,offState.roomId,"Unwatched AI fast-forwarded the whole fight");
 // More than one tab retains control until the final tab leaves.
 const tab=()=>{};await background.subscribe(user("away"),tab,offlineTarget);
 const tabWrites=offline.transactions;await background.unsubscribe("away",tab);
 assert.equal(offline.transactions,tabWrites);
 assert(!received.at(-1).battleState.players[0].isAiTakeover);
 await background.flush();
 const saved=offline.rows.get(offlineKey).state;
 saved.turnSeat=1;saved.phase="PLAY";saved.waitingTargetSeat=0;saved.timerStartAt=now;
 saved.players[0].hand=[createCard("human-only-armor","Giáp Đồng Sơn Vi","Spade",1,1,8,"")];saved.players[0].equipments=[];
 background=createCampaignRuntime(offline.db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await background.subscribe(user("away"),back,offlineTarget);
 for(let i=0;i<12;i++){now+=250;await background.tick();}
 resumed=received.at(-1).battleState;
 assert(resumed.players[0].hand.some(c=>c.id==="human-only-armor"),"AI kept controlling a returned player");
 // Background victory settles without a spectator and starts the next queued attacker.
 await br("next",{action:"campaign_join",side:"trinh"});
 off=await br("next",{action:"campaign_move",target:offlineTarget});now=off.player.travel.arriveAt;
 await br("next",{action:"campaign_view"});await br("next",{action:"campaign_begin",heroId:1});
 await background.flush();finishArena(offline.rows,offlineTarget,1);
 background=createCampaignRuntime(offline.db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await background.subscribe(user("away"),back,offlineTarget);
 assert.deepEqual(received.at(-1).attackQueue.map(e=>e.userId),["next","away"]);
 await background.unsubscribe("away",back);
 const beforeOfflineTick=offline.transactions;
 for(let i=0;i<12;i++){now+=250;await background.tick();}
 assert.equal(offline.transactions,beforeOfflineTick);
 await background.subscribe(user("away"),back,offlineTarget);
 assert(received.at(-1).battleState.players[0].isAiTakeover,"Offline next fighter did not receive AI control");
 assert.equal(received.at(-1).seat,0);
 // A player leaving during a reaction is also handled by AI, before the 40s timeout.
 await background.flush();
 const reaction=hydrateGameState(offline.rows.get(offlineKey).state);
 reaction.phase="PLAY";reaction.turnSeat=2;reaction.waitingTargetSeat=0;reaction.slashesUsedThisTurn=0;
 reaction.players[0].equipments=[];reaction.players[1].equipments=[];
 reaction.players[0].judgements=[];reaction.players[1].judgements=[];
 reaction.timerStartAt=now;reaction.players[0].hand=[createCard("offline-dodge","Đỡ","Heart",2,0,3,"")];
 reaction.players[1].hand=[createCard("offline-slash","Trảm","Heart",2,0,0,"")];
 assert(!handlePlayCard(reaction,2,"offline-slash",1)?.error);assert.equal(reaction.phase,"AWAIT_SLASH_DEFENSE");
 offline.rows.get(offlineKey).state=reaction;
 background=createCampaignRuntime(offline.db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await background.subscribe(user("next"),tab,offlineTarget);await background.unsubscribe("next",tab);
 for(let i=0;i<12;i++){now+=250;await background.tick();}
 await background.subscribe(user("next"),back,offlineTarget);
 assert.notEqual(received.at(-1).battleState.phase,"AWAIT_SLASH_DEFENSE","Offline AI did not answer a reaction");
 assert(!received.at(-1).battleState.players[0].isAiTakeover);
 // With no listeners, a lethal AI turn persists the win and rotates to the next human.
 await background.flush();
 const lethal=hydrateGameState(offline.rows.get(offlineKey).state);
 lethal.phase="PLAY";lethal.turnSeat=1;lethal.waitingTargetSeat=0;lethal.activeCard=null;lethal.slashesUsedThisTurn=0;lethal.timerStartAt=now;
 lethal.players[0].hand=[createCard("offline-win","Trảm","Heart",2,0,0,"")];
 lethal.players[1].hp=1;lethal.players[1].hand=[];lethal.players[1].equipments=[];
 offline.rows.get(offlineKey).state=lethal;
 background=createCampaignRuntime(offline.db,{clock:()=>now,onError:(...e)=>errors.push(e)});
 await background.subscribe(user("next"),back,offlineTarget);await background.unsubscribe("next",back);
 for(let i=0;i<48;i++){now+=250;await background.tick();}
 const afterWin=offline.rows.get(offlineKey);
 assert.notEqual(afterWin.state.roomId,lethal.roomId,"Unwatched AI did not settle its victory");
 assert.deepEqual(afterWin.attackers.map(e=>e.uid),["away","next"]);assert.equal(afterWin.attackers[1].kills,1);
 assert.equal(afterWin.attackers[1].carry.hand.length,3,"Unwatched winner did not receive exactly three reward cards");
 assert.equal(errors.length,0);
 console.log("PASS shared province RAM ticks/actions, hidden spectator view, checkpoints, queue joins, restart and failed save");
}finally{Date.now=actualNow;}
