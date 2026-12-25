import assert from "node:assert/strict";
import geography from "./map_geography.json" with {type:"json"};
import {campaignAction,travelSeconds,arenaKey,insertDefender,chainProbability,campaignHeroHealth,canOccupy,refreshGarrison,playerId} from "./campaign_store.js";
import {hydrateGameState,tickGameState,initGame,applyCampaignFatigue,sanitizeGameStateForClient} from "./functions/game-engine/src/gameEngine.js";
import {createCard} from "./functions/game-engine/src/deck.js";
export const json=value=>JSON.parse(JSON.stringify(value));
export function fixture(){
 const rows=new Map();let tail=Promise.resolve(),transactions=0,writes=0,reads=0,failWrite=false;
 const db={get:async(c,id)=>{reads++;return json(rows.get(c+"/"+id)||null);},transaction(work){const next=tail.then(async()=>{transactions++;const copy=new Map([...rows].map(([k,v])=>[k,json(v)]));
 const reply=await work({get:async(c,id)=>{reads++;return json(copy.get(c+"/"+id)||null);},put:async(c,id,v)=>{if(failWrite)throw Error("write unavailable");writes++;copy.set(c+"/"+id,json(v));},remove:async(c,id)=>copy.delete(c+"/"+id)});
 rows.clear();for(const[k,v]of copy)rows.set(k,v);return reply;});tail=next.catch(()=>{});return next;}};
 return {db,rows,get transactions(){return transactions;},get writes(){return writes;},get reads(){return reads;},set failWrite(v){failWrite=v;}};
}
export const user=id=>({$id:id,name:id,prefs:{level:8,heroLevels:{1:2}}});
export function playerRow(rows,uid){return [...rows.values()].find(p=>p.testUid===uid);}
export function finishArena(rows,province,winner){
 const arena=rows.get("guilds/"+arenaKey(province));
 const state=hydrateGameState(arena.state),loser=state.players.find(p=>p.seat!==(winner));
 loser.hp=0;loser.isAlive=false;state.matchStatsBySeat[winner].kills=1;tickGameState(state,[1,2]);assert.equal(state.status,"FINISHED");arena.state=state;
 return state;
}
if(import.meta.url.endsWith(process.argv[1]?.replaceAll("\\","/"))){
 let now=1000000;const realNow=Date.now;Date.now=()=>now;
 try{
 const f=fixture(),{rows,db}=f;const run=async(id,input,random=()=>.99)=>{
   const r=await campaignAction(db,user(id),input,now,random);
   if(input.action==="campaign_join")rows.get("guilds/"+await playerId(id)).foodKg=100000;
   return r;
 };
 const returnToFront=async id=>{const trip=await run(id,{action:"campaign_move",target});now=trip.player.travel.arriveAt;await run(id,{action:"campaign_view"});};
 const names=Object.keys(geography.centers);assert.equal(names.length,69); // 30 xứ/trấn + 39 Trạm, vùng trắng không chiếm được
 for(const name of names)for(const n of geography.neighbors[name])assert(geography.neighbors[n].includes(name));
 let reply=await run("a",{action:"campaign_view"});
 assert(names.every(n=>reply.provinces[n].soldiers===reply.provinces[n].garrisonCap));
 const regions=names.filter(n=>!reply.provinces[n].station);
 assert.equal(regions.filter(n=>reply.provinces[n].owner==="trinh").length,1);
 assert.equal(regions.filter(n=>reply.provinces[n].owner==="nguyen").length,1);
 assert.equal(regions.filter(n=>reply.provinces[n].owner==="tayson").length,1);
 assert.equal(names.filter(n=>reply.provinces[n].station).length,39);
 assert.equal(reply.provinces["Trạm Đông Kinh"].soldiers,8);
 assert.equal(reply.provinces["Trạm Lũy Thầy"].owner,"");
 assert.equal(reply.provinces["Bố Chính"].owner,"");assert.equal(reply.provinces["Quảng Trị"].owner,"");assert.equal(reply.provinces["Đông Kinh"].owner,"trinh");
 assert.equal(reply.provinces["Quy Nhơn"].level,6);assert.equal(reply.provinces["Quy Nhơn"].soldiers,31); // cấp 6 trần 25 + lợi thế Tây Sơn +6
 await run("a",{action:"campaign_join",side:"trinh"});
 reply=await run("b",{action:"campaign_join",side:"nguyen"});assert.equal(reply.bonus,3000);
 assert.equal((await run("b",{action:"campaign_view"})).bonus,0);
 await assert.rejects(run("a",{action:"campaign_join",side:"nguyen"}));
 for(let i=0;i<3;i++)assert.equal((await run("a",{action:"campaign_view"})).player.side,"trinh");
 const world=rows.get("guilds/campaign_world");
 const first=geography.neighbors["Đông Kinh"][0];
 const second=geography.neighbors[first].find(n=>n!=="Đông Kinh"&&!geography.neighbors["Đông Kinh"].includes(n));
 world.owners[first]="nguyen";world.owners[second]="nguyen"; // giả lập biên giới địch cạnh thủ đô
 assert(second);assert(canOccupy(world,"trinh",first));assert(canOccupy(world,"trinh",second));assert(!canOccupy(world,"trinh","Long Hồ"));
 const target=first;
 reply=await run("a",{action:"campaign_move",target});assert(reply.player.travel);now=reply.player.travel.arriveAt;
 reply=await run("a",{action:"campaign_view"});assert.equal(reply.player.province,target);assert.equal(reply.player.assault.target,target);
 reply=await run("a",{action:"campaign_begin",heroId:1,heroLevel:99});assert.equal(reply.seat,1);assert.equal(reply.remaining,8); // Trạm đồn 8 lính thườngassert.equal(reply.battleState.turnSeat,1);
 assert.equal(reply.battleState.players[0].heroLevel,2);assert.equal(reply.battleState.players[1].heroId,"SOLDIER");assert.equal(reply.battleState.players[1].maxHp,3);
 assert.equal(reply.player.battle.state,undefined);assert.equal(reply.attackQueue.length,1);assert(reply.provinces[target].burning);
 const aKey=[...rows.keys()].find(k=>k.startsWith("guilds/p")&&rows.get(k).side==="trinh");rows.get(aKey).testUid="a";
 await run("c",{action:"campaign_join",side:"trinh"});reply=await run("c",{action:"campaign_move",target});now=reply.player.travel.arriveAt;
 await run("c",{action:"campaign_view"});
 const together=await Promise.all([run("c",{action:"campaign_begin",heroId:47}),run("a",{action:"campaign_begin",heroId:1})]);
 assert(together.every(r=>r.battleState.roomId===reply.battleState?.roomId||r.battleState.roomId===together[0].battleState.roomId));
 const cView=together[0];assert.equal(cView.seat,0);assert.equal(cView.fightsUntilTurn,1);assert.equal(cView.attackQueue.length,2);
 await assert.rejects(run("c",{action:"campaign_act",battleAction:"END_TURN",seat:1,expectedVersion:cView.battleState.version}),/đang chờ/);
 const spectator=await run("watcher",{action:"campaign_watch",province:target});
 assert(spectator.battleState.players.every(p=>p.hand.every(c=>c.id==="HIDDEN")));assert.equal(spectator.seat,0);assert.equal(spectator.player.healReceipts,undefined);
 const arena=rows.get("guilds/"+arenaKey(target));const originalRoom=arena.state.roomId;
 arena.state.players[0].hp=2;const hand=arena.state.players[0].hand.length;
 arena.state.players[0].equipments=[createCard("keep-equip","Giáp Đồng Sơn Vi","Spade",1,1,8,"")];
 finishArena(rows,target,1);reply=await run("a",{action:"campaign_view"});
 assert.deepEqual(reply.attackQueue.map(e=>e.userId),["c","a"]);assert.equal(reply.seat,0);assert.equal(reply.attackQueue[1].kills,1);
 assert.equal(reply.remaining,7);assert.equal(reply.currentSoldier.number,2);assert.notEqual(reply.battleState.roomId,originalRoom);
 let carry=rows.get("guilds/"+arenaKey(target)).attackers[1].carry;
 assert.equal(carry.hp,2);assert.equal(carry.hand.length,hand+3);assert.equal(carry.equipments[0].id,"keep-equip");
 await assert.rejects(run("a",{action:"campaign_act",battleAction:"END_TURN",roomId:originalRoom,expectedVersion:reply.battleState.version}),/đang chờ/);
 finishArena(rows,target,2);reply=await run("a",{action:"campaign_view"});assert.equal(reply.seat,1);assert.equal(reply.attackQueue[0].userId,"a");
 assert.equal(reply.battleState.players[0].hp,2);assert.equal(reply.battleState.players[0].handCount,hand+3);assert.equal(reply.battleState.players[0].equipments[0].id,"keep-equip");
 const rewardHand=reply.battleState.players[0].handCount;
 assert.equal((await run("a",{action:"campaign_view"})).battleState.players[0].handCount,rewardHand,"Reload duplicated the reward");
 reply=await run("c",{action:"campaign_view"});assert(reply.needsHero);assert.equal(reply.player.defeat.role,"attack");assert.equal(reply.seat,0);
 assert.equal(reply.player.province,"Đông Kinh");await returnToFront("c");
 reply=await run("c",{action:"campaign_begin",heroId:1});assert(!reply.needsHero);assert.equal(reply.seat,0);assert.deepEqual(reply.attackQueue.map(e=>e.userId),["a","c"]);
 await assert.rejects(run("a",{action:"campaign_act",battleAction:"END_TURN",roomId:originalRoom,expectedVersion:reply.battleState.version}),/Đối thủ đã thay đổi/);
 finishArena(rows,target,2);reply=await run("a",{action:"campaign_view"});assert(reply.needsHero);assert.equal(reply.player.province,"Đông Kinh");assert.equal(rows.get("guilds/"+arenaKey(target)).attackers[0].uid,"c");
 const a=rows.get(aKey);assert.equal(a.heroes[1].hp,0);a.foodKg=1000;
 const heal={action:"campaign_heal",heroId:1,amount:1,requestId:"once_heal_1"};
 const results=await Promise.allSettled([run("a",heal),run("a",heal)]);assert.equal(results.filter(r=>r.status==="fulfilled").length,1);assert.equal(rows.get(aKey).foodKg,900);
 assert.equal(rows.get(aKey).heroes[1].hp,1);
 rows.get(aKey).heroes[3]={hp:2,maxHp:4,hichNghiaRevived:false};await assert.rejects(run("a",{...heal,heroId:3,requestId:"natural_hp_1"}),/không hợp lệ/);
 rows.get(aKey).heroes[3]={hp:1,maxHp:4,hichNghiaRevived:true};reply=await run("a",{...heal,heroId:3,amount:3,requestId:"revived_hp_1"});assert.equal(reply.player.heroes[3].hp,4);assert(reply.player.heroes[3].hichNghiaRevived);
 await run("c",{action:"campaign_retreat"});assert.equal(rows.get("guilds/"+arenaKey(target)).attackers.length,0);
 // Migration caps existing garrisons without resetting owners or hero wounds.
 const g=rows.get("guilds/campaign_world").garrisons[target];g.soldiers=Array.from({length:30},(_,i)=>({number:i+1,elite:false}));
 reply=await run("a",{action:"campaign_view"});assert.equal(reply.provinces[target].soldiers,8); // target là Trạm, trần 8 línhassert.equal(reply.player.heroes[1].hp,1);
 const regen={soldiers:[{number:1}],nextNumber:2,lastRegenAt:now};assert(refreshGarrison(regen,now+15*60000,()=>.1));assert.equal(regen.soldiers.length,2);assert(regen.soldiers[1].elite);refreshGarrison(regen,now+99999999,()=>.99);assert.equal(regen.soldiers.length,15);
 // Defender placement never jumps an existing human.
 const q=Array.from({length:15},(_,i)=>({number:i+1}));insertDefender(q,{uid:"d1"});insertDefender(q,{uid:"d2"});assert.deepEqual(q.slice(0,6).map(e=>e.uid||e.number),[1,2,3,"d1","d2",4]);
 assert.equal(chainProbability(1),.25);assert.equal(chainProbability(3),.5);
 const fatigued=initGame("fatigue",[{seat:1,userId:"a",heroId:"HERO_47"},{seat:2,userId:"bot",heroId:"SOLDIER",isAI:true,maxHp:3,hp:3}],"campaign_1v1");
 fatigued.campaignFatigueSeats=[1];const hp=fatigued.players[0].hp;applyCampaignFatigue(fatigued);assert.equal(fatigued.players[0].hp,hp-1);applyCampaignFatigue(fatigued);assert.equal(fatigued.players[0].hp,hp-1);
 // One fatigue roll loses HP and up to two distinct cards from the combined hand/equipment pool.
 for(const [handCount,equipCount,roll,expected] of [
   [3,2,0,["hand-0","hand-1"]], [3,2,.999,["equip-1","equip-0"]],
   [1,2,0,["hand-0","equip-0"]], [0,3,.5,["equip-1","equip-2"]],
   [1,0,.5,["hand-0"]], [0,1,.5,["equip-0"]], [0,0,.5,[]]
 ]) {
   const s=initGame("fatigue-cards",[{seat:1,userId:"a",heroId:"HERO_47"},{seat:2,userId:"bot",heroId:"SOLDIER",isAI:true,hp:3,maxHp:3}],"campaign_1v1");
   const p=s.players[0];p.hand=Array.from({length:handCount},(_,i)=>createCard("hand-"+i,"Đỡ","Heart",2,0,3,""));
   p.equipments=Array.from({length:equipCount},(_,i)=>createCard("equip-"+i,"Kiếm Thuận Thiên","Spade",2,1,6,""));
   p.judgements=[createCard("keep-trap","Bãi Cọc Bạch Đằng","Spade",2,3,22,"")];
   s.campaignFatigueSeats=[1];s._discard=[];const before=p.hp,random=Math.random;
   try{Math.random=()=>roll;applyCampaignFatigue(s);}finally{Math.random=random;}
   assert.equal(p.hp,before-1);assert.equal(p.hand.length+p.equipments.length,handCount+equipCount-expected.length);
   assert.deepEqual(s._discard.map(c=>c.id),expected);assert.deepEqual(p.judgements.map(c=>c.id),["keep-trap"]);
   const event=s.actionHistory.find(a=>a.type==="CAMPAIGN_FATIGUE");assert.equal(event.discardedCount,expected.length);
   assert.deepEqual(event.cards.map(c=>c.id),expected);assert.match(event.description,/mất 1 máu và mất ngẫu nhiên/);
   const publicEvent=sanitizeGameStateForClient(s,2).actionHistory.find(a=>a.type==="CAMPAIGN_FATIGUE");assert.deepEqual(publicEvent.cards.map(c=>c.id),expected);
   const restored=hydrateGameState(json(s));applyCampaignFatigue(restored);
   assert.equal(restored.players[0].hp,p.hp);assert.deepEqual(restored._discard.map(c=>c.id),expected);
 }
 // Losing yellow cards still triggers Cam Lac, after the two-card penalty is complete.
 const cam=initGame("fatigue-cam-lac",[{seat:1,userId:"a",heroId:"HERO_56"},{seat:2,userId:"bot",heroId:"SOLDIER",isAI:true,hp:3,maxHp:3}],"campaign_1v1");
 cam.players[0].hand=[createCard("yellow-hand","Đỡ","Club",2,0,3,"")];
 cam.players[0].equipments=[createCard("yellow-equip","Kiếm Thuận Thiên","Club",2,1,6,"")];
 cam._deck=[createCard("cam-extra","Đỡ","Heart",2,0,3,""),createCard("cam-equip","Kiếm Thuận Thiên","Heart",2,1,6,""),createCard("cam-first","Đỡ","Heart",2,0,3,"")];
 cam.campaignFatigueSeats=[1];applyCampaignFatigue(cam);
 assert.deepEqual(cam.players[0].hand.map(c=>c.id),["cam-first","cam-equip","cam-extra"]);assert.equal(cam.players[0].equipments.length,0);
 assert.equal(cam.actionHistory.filter(a=>a.type==="CAM_LAC_DRAW").length,2);
 // Human defenders enter fourth; repeated joins are idempotent and preserve humans.
 // Refresh the committed world reference after transactions.
 rows.get("guilds/campaign_world").owners[target]="nguyen";
 rows.get("guilds/campaign_world").owners[geography.neighbors[target][0]]="trinh";
 for(const defender of ["b","d"]) {
   if(defender==="d")await run(defender,{action:"campaign_join",side:"nguyen"});
   let moved=await run(defender,{action:"campaign_move",target});now=moved.player.travel.arriveAt;await run(defender,{action:"campaign_view"});
   await run(defender,{action:"campaign_begin",heroId:3});
 }
 await returnToFront("a");reply=await run("a",{action:"campaign_begin",heroId:47});
 assert.deepEqual(reply.defenseQueue.slice(0,6).map(e=>e.userId||e.number),[2,3,4,"b","d",5]);
 assert.equal(reply.attackQueue[0].userId,"a");
 await run("b",{action:"campaign_begin",heroId:47});
 assert.equal(rows.get("guilds/"+arenaKey(target)).defenders.filter(e=>e.uid==="b").length,1);
 for(let i=0;i<3;i++){finishArena(rows,target,1);await run("a",{action:"campaign_view"});}
 reply=await run("b",{action:"campaign_view"});assert.equal(reply.seat,2);assert.equal(reply.battleState.players[1].heroId,"HERO_3");
 assert.equal(reply.battleState.players[1].hp,2);assert.equal(reply.battleState.players[1].isAI,false);
 assert(reply.battleState.players[1].hand.every(c=>c.id!=="HIDDEN"));assert(reply.battleState.players[0].hand.every(c=>c.id==="HIDDEN"));
 const live=rows.get("guilds/"+arenaKey(target));live.state.phase="PLAY";live.state.turnSeat=2;live.state.waitingTargetSeat=0;live.state.players[1].hand=[];
 reply=await run("b",{action:"campaign_act",battleAction:"END_TURN",seat:1,expectedVersion:live.state.version});assert.equal(reply.battleState.turnSeat,1);
 finishArena(rows,target,2);reply=await run("b",{action:"campaign_view"});assert.equal(reply.defenseQueue[1].kills,1);
 assert.deepEqual(reply.defenseQueue.slice(0,3).map(e=>e.userId||e.number),["d","b",5]);
 await run("d",{action:"campaign_retreat"});
 // Defeated defenders return to their capital, then march back into the normal fourth slot.
 const replacement=fixture();const rr=async(id,input)=>{const r=await campaignAction(replacement.db,user(id),input,now,()=>.99);if(input.action==="campaign_join")replacement.rows.get("guilds/"+await playerId(id)).foodKg=100000;return r;};
 for(const [id,side] of [["ra","trinh"],["rd","nguyen"],["re","nguyen"],["rf","nguyen"]])await rr(id,{action:"campaign_join",side});
 replacement.rows.get("guilds/campaign_world").owners[target]="nguyen";
 for(const id of ["ra","rd","re","rf"]) {
   let travel=await rr(id,{action:"campaign_move",target});now=travel.player.travel.arriveAt;
   await rr(id,{action:"campaign_view"});await rr(id,{action:"campaign_begin",heroId:47});
 }
 for(let i=0;i<4;i++){finishArena(replacement.rows,target,1);await rr("ra",{action:"campaign_view"});}
 let lost=await rr("rd",{action:"campaign_view"});assert(lost.needsHero);assert.equal(lost.player.defeat.role,"defend");
 assert.equal(lost.player.province,"Thuận Hóa");assert.equal(lost.player.heroes[47].hp,0);
 const activeRoom=replacement.rows.get("guilds/"+arenaKey(target)).state.roomId;
 let back=await rr("rd",{action:"campaign_move",target});now=back.player.travel.arriveAt;await rr("rd",{action:"campaign_view"});
 lost=await rr("rd",{action:"campaign_begin",heroId:1});assert(!lost.needsHero);assert.equal(lost.seat,0);assert.equal(lost.battleState.roomId,activeRoom);
 assert.deepEqual(lost.defenseQueue.slice(0,4).map(e=>e.userId||e.number),["re","rf",4,"rd"]);
 finishArena(replacement.rows,target,2);lost=await rr("re",{action:"campaign_view"});
 assert.deepEqual(lost.defenseQueue.slice(0,4).map(e=>e.userId||e.number),["rf","rd","re",4]);
 await rr("ra",{action:"campaign_retreat"});assert(!(await rr("ra",{action:"campaign_view"})).needsHero);
 // A fresh attacker triggers the survivor's fatigue once, even across reconnect.
 await run("e",{action:"campaign_join",side:"trinh"});reply=await run("e",{action:"campaign_move",target});now=reply.player.travel.arriveAt;await run("e",{action:"campaign_view"});
 const defense=rows.get("guilds/"+arenaKey(target)).defenders[0];defense.carry.hp=3;defense.health.hp=3;
 reply=await run("e",{action:"campaign_begin",heroId:1},()=>0);
 assert.equal(reply.battleState.players[1].hp,1,"Thi Sach fatigue loses one HP plus one Hich Nghia HP");
 const fatigueEvent=reply.battleState.actionHistory.find(a=>a.type==="CAMPAIGN_FATIGUE");assert.equal(fatigueEvent.discardedCount,2);assert.equal(fatigueEvent.cards.length,2);
 const afterFatigue=reply.battleState.players[1].hp,afterFatigueHand=reply.battleState.players[1].handCount;
 reply=await run("b",{action:"campaign_view"},()=>0);assert.equal(reply.battleState.players[1].hp,afterFatigue);assert.equal(reply.battleState.players[1].handCount,afterFatigueHand);
 // Preserve resurrection when a defender survives and chains to the next attacker.
 const activeDefense=rows.get("guilds/"+arenaKey(target)).state.players[1];activeDefense.hichNghiaRevived=activeDefense.hichNghiaLost=true;activeDefense.hp=1;
 await run("f",{action:"campaign_join",side:"trinh"});reply=await run("f",{action:"campaign_move",target});now=reply.player.travel.arriveAt;await run("f",{action:"campaign_view"});await run("f",{action:"campaign_begin",heroId:47});
 finishArena(rows,target,2);reply=await run("b",{action:"campaign_view"});assert(reply.player.heroes[3].hichNghiaRevived);assert.equal(reply.battleState.players[1].hp,1);assert(reply.battleState.players[1].hichNghiaLost);
 // Fatigue bypasses armor and lethal loss uses normal resurrection/rescue.
 const exhausted=initGame("lethal-fatigue",[{seat:1,userId:"human",heroId:"HERO_3"},{seat:2,userId:"bot",heroId:"SOLDIER",isAI:true,maxHp:3,hp:3}],"campaign_1v1");
 exhausted.players[0].hp=1;exhausted.campaignFatigueSeats=[1];applyCampaignFatigue(exhausted);assert.equal(exhausted.phase,"AWAIT_HICH_NGHIA_REVIVE");
 assert.deepEqual(campaignHeroHealth(3),{hp:2,maxHp:4,healthyHp:2,hichNghiaRevived:false,commandBonus:0});
 // Legacy independent battles retain both survivors and monotonic counters.
 const migrated=fixture(), legacyUser=user("legacy");
 await campaignAction(migrated.db,legacyUser,{action:"campaign_join",side:"trinh"},now,()=>.99);
 const legacyPid="guilds/"+await playerId("legacy"),lp=migrated.rows.get(legacyPid);
 lp.province=target;lp.assault={origin:"Đông Kinh",target};
 const oldState=initGame("campaign:old:99",[{seat:1,userId:"legacy",heroId:"HERO_1"},{seat:2,userId:"bot",heroId:"SOLDIER",isAI:true,hp:3,maxHp:3}],"campaign_1v1");
 oldState.version=800;oldState.actionSeq=900;oldState.players[0].hp=2;oldState.players[1].hp=1;
 oldState.players[1].hand=[createCard("legacy-defense","Đỡ","Heart",3,0,1,"")];
 lp.battle={province:target,soldierNumber:7,heroId:1,state:json(oldState)};
 let mr=await campaignAction(migrated.db,legacyUser,{action:"campaign_view"},now,()=>.99);
 assert(mr.battleState.version>800);assert(migrated.rows.get("guilds/"+arenaKey(target)).state.actionSeq>900);
 assert.equal(mr.currentSoldier.number,7);assert.equal(mr.battleState.players[0].hp,2);assert.equal(mr.battleState.players[1].hp,1);
 assert.equal(migrated.rows.get("guilds/"+arenaKey(target)).state.players[1].hand[0].id,"legacy-defense");
 // Another legacy player joins the existing arena without regressing its counters.
 await campaignAction(migrated.db,user("legacy2"),{action:"campaign_join",side:"trinh"},now,()=>.99);
 const lp2=migrated.rows.get("guilds/"+await playerId("legacy2"));
 lp2.province=target;lp2.assault={origin:"Đông Kinh",target};
 const old2=json(oldState);old2.version=1800;old2.actionSeq=1900;old2.players[0].userId="legacy2";
 lp2.battle={province:target,soldierNumber:8,heroId:1,state:old2};
 const sharedRoom=mr.battleState.roomId;
 mr=await campaignAction(migrated.db,user("legacy2"),{action:"campaign_view"},now,()=>.99);
 assert.equal(mr.battleState.roomId,sharedRoom);assert(mr.battleState.version>1800);
 assert(migrated.rows.get("guilds/"+arenaKey(target)).state.actionSeq>=1900);
 assert.equal(mr.seat,0);assert.equal(mr.attackQueue.length,2);
 // Last soldier capture transfers allies to defense against the opposing queue.
 const captured=fixture();const cr=async(id,input)=>{const r=await campaignAction(captured.db,user(id),input,now,()=>.99);if(input.action==="campaign_join")captured.rows.get("guilds/"+await playerId(id)).foodKg=100000;return r;};
 for(const [id,side] of [["red","trinh"],["ally","trinh"],["blue","nguyen"]])await cr(id,{action:"campaign_join",side});
 const cw=captured.rows.get("guilds/campaign_world");cw.garrisons[target].soldiers=[{number:8,elite:false}];cw.garrisons[target].lastRegenAt=now+86400000;
 cw.owners[target]="tayson";cw.owners[geography.neighbors[target][0]]="nguyen"; // Trịnh và Nguyễn cùng đánh tỉnh Tây Sơn
 for(const id of ["red","blue","ally"]) {
   let travel=await cr(id,{action:"campaign_move",target});now=travel.player.travel.arriveAt;
   await cr(id,{action:"campaign_view"});await cr(id,{action:"campaign_begin",heroId:47});
 }
 finishArena(captured.rows,target,1);let cap=await cr("red",{action:"campaign_view"});
 assert.equal(cap.provinces[target].owner,"trinh");assert.equal(cap.seat,0);
 assert.deepEqual(cap.defenseQueue.map(e=>e.userId),["ally","red"]);assert.deepEqual(cap.attackQueue.map(e=>e.userId),["blue"]);
 assert.equal(cap.player.assault,null);assert.equal(cap.defenseQueue[1].kills,1);
 finishArena(captured.rows,target,2);cap=await cr("red",{action:"campaign_view"});
 assert.equal(cap.battleState,null);assert(!cap.provinces[target].burning);assert.equal(cap.player.queueProvince,target);
 await cr("red",{action:"campaign_retreat"});assert.equal((await cr("red",{action:"campaign_view"})).player.queueProvince,null);
 cap=await cr("blue",{action:"campaign_view"});assert.equal(cap.player.heroes[47].hp,0);
 const garrison=captured.rows.get("guilds/campaign_world").garrisons[target];
 assert(!refreshGarrison(garrison,garrison.lastRegenAt+15*60000-1,()=>.1));assert(refreshGarrison(garrison,garrison.lastRegenAt+15*60000,()=>.1));
 assert.equal(garrison.soldiers.length,1);
 // Reset keeps wallets and cannot pay the faction reward twice.
 delete captured.rows.get("guilds/campaign_world").resetVersion;
 const walletBefore=json(captured.rows.get("guild_members/blue"));
 for(const [key,value]of captured.rows)if(key.startsWith("guilds/p"))delete value.resetVersion;
 cap=await cr("red",{action:"campaign_view"});assert(names.every(n=>cap.provinces[n].soldiers===cap.provinces[n].garrisonCap));assert.equal(cap.player.side,"");
 await cr("red",{action:"campaign_join",side:"trinh"});cap=await cr("blue",{action:"campaign_join",side:"nguyen"});
 assert.equal(cap.bonus,0);assert.deepEqual(captured.rows.get("guild_members/blue"),walletBefore);
 // Supplies are authoritative, claimable once, and atomic with the wallet.
 const supplies=fixture(),sr=(id,input)=>campaignAction(supplies.db,user(id),input,now,()=>.99);
 await assert.rejects(sr("new",{action:"campaign_claim_starter"}),/chọn phe/);
 let fresh=await sr("new",{action:"campaign_join",side:"trinh"});
 assert.equal(fresh.player.starterGiftClaimed,false);assert.equal(fresh.player.foodKg,0);
 const np="guilds/"+await playerId("new");
 supplies.rows.set("guild_members/new",{silver:7,shards:{1:9},bossPoints:13});
 const claims=await Promise.all([sr("new",{action:"campaign_claim_starter",activeBattle:true}),sr("new",{action:"campaign_claim_starter"})]);
 assert.equal(claims.filter(r=>r.starterGranted).length,1);
 assert.equal(supplies.rows.get(np).foodKg,500);assert.equal(supplies.rows.get("guild_members/new").silver,10007);
 assert.deepEqual(supplies.rows.get("guild_members/new").shards,{1:9});assert.equal(supplies.rows.get("guild_members/new").bossPoints,13);
 assert.equal((await sr("new",{action:"campaign_view"})).player.starterGiftClaimed,true);
 fresh=await sr("blue",{action:"campaign_join",side:"nguyen"});assert.equal(fresh.wallet.silver,3000);
 fresh=await sr("blue",{action:"campaign_claim_starter"});assert.equal(fresh.wallet.silver,13000);assert.equal(fresh.player.foodKg,500);
 await sr("rollback",{action:"campaign_join",side:"trinh"});const rp=await playerId("rollback");
 const beforeRollback=json([...supplies.rows]);
 const failing={transaction:work=>supplies.db.transaction(tx=>work({...tx,put:async(c,id,value)=>{
   if(c==="guilds"&&id===rp)throw Error("player write failed");return tx.put(c,id,value);
 }}))};
 await assert.rejects(campaignAction(failing,user("rollback"),{action:"campaign_claim_starter"},now),/player write failed/);
 assert.deepEqual([...supplies.rows],beforeRollback,"Partial gift survived a failed player save");
 await sr("builder",{action:"campaign_join",side:"nguyen"});
 supplies.rows.set("guild_members/builder",{silver:-5000,shards:{},bossPoints:0});
 fresh=await sr("builder",{action:"campaign_claim_starter"});assert.equal(fresh.wallet.silver,5000);
 assert.equal(fresh.player.foodKg,500);
 supplies.rows.get("guilds/campaign_world").owners[target]="nguyen";
 // The fee is based on fixed map coordinates, regardless of client-supplied cost.
 const fee=Math.ceil(travelSeconds("Đông Kinh",target)*1.05),balance=supplies.rows.get(np).foodKg; // Trịnh tốn +5% lúa hành quân
 supplies.rows.get(np).foodKg=fee-1;
 const beforeRejected=json([...supplies.rows]);
 await assert.rejects(sr("new",{action:"campaign_move",target,foodCost:0}),/Không đủ lương thảo/);
 assert.deepEqual([...supplies.rows],beforeRejected);
 supplies.rows.get(np).foodKg=balance;
 fresh=await sr("new",{action:"campaign_move",target,foodCost:0});
 assert.equal(fresh.player.foodKg,balance-fee);assert.equal(fresh.player.travel.foodCost,fee);
 assert.equal(fresh.player.travel.arriveAt-fresh.player.travel.departAt,travelSeconds("Đông Kinh",target)*1000);
 await assert.rejects(sr("new",{action:"campaign_move",target}),/hoàn tất/);
 assert.equal(supplies.rows.get(np).foodKg,balance-fee);
 now=fresh.player.travel.arriveAt;await sr("new",{action:"campaign_view"});
 await sr("new",{action:"campaign_begin",heroId:47});finishArena(supplies.rows,target,2);
 fresh=await sr("new",{action:"campaign_view"});
 assert.equal(fresh.player.province,"Đông Kinh");assert.equal(fresh.player.heroes[47].hp,0);
 assert.equal(fresh.player.travel,null);assert.equal(fresh.player.assault,null);assert.equal(fresh.player.queueProvince,null);
 assert.equal(fresh.player.foodKg,balance-fee);assert(fresh.needsHero);
 assert.equal(fresh.provinces[target].players,0);assert.equal(fresh.provinces["Đông Kinh"].players,2);
 const writesBefore=supplies.writes;await sr("new",{action:"campaign_view"});
 assert.equal(supplies.writes,writesBefore,"Idle defeated player rewrote world/player state");
 fresh=await sr("new",{action:"campaign_watch",province:target});assert(!fresh.needsHero);
 assert.equal(fresh.player.province,"Đông Kinh");assert.equal(fresh.player.heroes[47].hp,0);
 supplies.rows.get("guilds/campaign_world").owners[target]="trinh";
 fresh=await sr("new",{action:"campaign_move",target});assert.equal(fresh.player.foodKg,balance-fee*2);
 assert.equal(fresh.player.travel.occupation,false);assert.equal(fresh.player.defeat,undefined);
 // A map reset preserves the one-time gift marker and wallet.
 delete supplies.rows.get("guilds/campaign_world").resetVersion;delete supplies.rows.get(np).resetVersion;
 fresh=await sr("new",{action:"campaign_view"});assert.equal(fresh.player.starterGiftClaimed,true);
 await sr("new",{action:"campaign_join",side:"trinh"});
 fresh=await sr("new",{action:"campaign_claim_starter"});assert.equal(fresh.starterGranted,false);
 assert.equal(supplies.rows.get("guild_members/new").silver,10007);
 console.log("PASS campaign starter gift, concurrent claims, rollback, exact movement fees and capital return");
 console.log("PASS campaign shared queues, hidden hands, two-hop reach, chaining, migration, capture, healing, regeneration and fatigue");
 } finally{Date.now=realNow;}
}
