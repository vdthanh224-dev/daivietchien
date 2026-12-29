import assert from "node:assert/strict";
import {initGame,hydrateGameState,sanitizeGameStateForClient,applyDamageToPlayer,handlePlayCard,handleRespondAction,handleEndTurn,getHandLimit,getDistance,tickGameState,getMatchResult} from "./functions/game-engine/src/gameEngine.js";
import {BOSSES,bossPhaseTwo,bossSlash,selectRelics,activeBoss} from "./functions/game-engine/src/bossRegistry.js";
import {createDeck} from "./functions/game-engine/src/deck.js";
const inputs=[1,2,3,4].map(seat=>({seat,userId:"u"+seat,heroId:"HERO_1",pveRelics:["drum","book"]}));
const make=(id,extra={})=>initGame("boss",inputs,"boss_coop",{bossId:id,bossPointsByUser:{u1:400,u2:400,u3:400,u4:400},...extra});
assert.deepEqual(selectRelics(["bad","seal","book","book","drum"],400),["seal","book"]);
assert.equal(activeBoss(Date.UTC(2026,11,6,17)), "TO_DINH");
const cards=createDeck(80), slash=cards.find(c=>c.subType===0), peach=cards.find(c=>c.subType===4), scroll=cards.find(c=>c.subType===13), acedia=cards.find(c=>c.subType===21), shortage=cards.find(c=>c.subType===20);
for(const id of Object.keys(BOSSES)) {
  const state=make(id), boss=state.players[3];
  assert.equal(boss.hp,BOSSES[id].hp);
  assert.equal(boss.isAI,true); assert.equal(boss.heroId,"BOSS_"+id);
  assert.deepEqual(state.players.map(p=>p.teamId),["defenders","defenders","defenders","boss"]);
  assert(state.players[0].hand.length>=5);
  assert.equal(state.bigStats,true);assert.equal(state.scaleVersion,2);assert.equal(boss.voLuc,BOSSES[id].vo);assert.equal(boss.soldiersRemaining,BOSSES[id].thong);assert.equal(getHandLimit(state.players[0]),1+Math.floor(state.players[0].hp/100)+1);assert.equal(sanitizeGameStateForClient(state,1).players[3].soldiersRemaining,BOSSES[id].thong);
  const restored=hydrateGameState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.players[3].generalName,BOSSES[id].name);
  assert.deepEqual(restored.players[0].pveRelics,["drum","book"]);
  assert.equal(sanitizeGameStateForClient(state,1).bossId,id);
  boss.hp=boss.maxHp/2; assert(bossPhaseTwo(state));
}
const pvp=initGame("pvp",inputs,"2v2",{bossId:"TO_DINH",bossPointsByUser:{u1:999}});
assert(!pvp.bossId && pvp.players.every(p=>!p.pveRelics));
assert.equal(getHandLimit(pvp.players[0]),1+Math.floor(pvp.players[0].hp/100));
let state=make("THOAT_HOAN");
applyDamageToPlayer(state,4,4,"Trảm","NORMAL",true,{attackerSeat:1});
assert.equal(state.players[3].hp,2260); // Thoát Hoan kẹp 140 non-Hỏa
applyDamageToPlayer(state,4,4,"Trảm Hỏa","FIRE",true,{attackerSeat:1});
assert.equal(state.players[3].hp,2030);
state=make("TO_DINH");
applyDamageToPlayer(state,4,1,"Trảm","NORMAL",true,{attackerSeat:1});
assert.equal(state.players[3].hp,1675);
applyDamageToPlayer(state,4,1,"Trảm","NORMAL",true,{attackerSeat:1});
assert.equal(state.players[3].hp,1594);
state.players[3].hp=900;
const total=state.players.slice(0,3).reduce((s,p)=>s+p.hand.length,0);
applyDamageToPlayer(state,4,1,"Trảm","NORMAL",true,{attackerSeat:1});
assert.equal(state.players.slice(0,3).reduce((s,p)=>s+p.hand.length,0),total-1);
// Empty hands cost HP even through armor. A tax at 1 HP opens the usual rescue.
for (const defender of state.players.slice(0,3)) {
  defender.hand=[];
  defender.hp=70;
  defender.equipments=[cards.find(c=>c.name.includes("Áo Bào"))];
  defender.aoBaoCharges=2;
}
applyDamageToPlayer(state,4,1,"Trảm","NORMAL",true,{attackerSeat:1});
assert.equal(state.phase,"AWAIT_NEAR_DEATH");
const taxed=state.players.find(p=>p.seat===state.nearDeathVictimSeat);
assert.equal(taxed.hp,0);
assert.equal(taxed.aoBaoCharges,2);
assert.equal(state.matchStatsBySeat[4]?.damageDealt || 0,0);
state=make("O_MA_NHI");
assert.equal(bossSlash(state,slash,4).element,"WATER");
state.players[0].equipments=[cards.find(c=>c.subType===9)];
assert.equal(getDistance(state,4,1),1);
state.turnSeat=3;state.players[2].hand=[];state.players[3].hp=1050;
handleEndTurn(state,3);
assert.equal(state.phase,"AWAIT_AOE");
const equipment=cards.find(c=>c.category===1);
state.players[0].hand=[equipment];
assert(handleRespondAction(state,1,true,"KHIEN_MAY").error);
assert.equal(state.waitingTargetSeat,1);
assert.equal(handleRespondAction(state,1,true,equipment.id).success,true);
assert.equal(state.waitingTargetSeat,2);
const hp=state.players[1].hp;
handleRespondAction(state,2,false);
assert(state.players[1].hp<hp);
handleRespondAction(state,3,false);
assert.equal(state.phase,"PLAY");
assert.equal(state.turnSeat,4);
state=make("THOAT_HOAN");state.players[3].hp=1200;
const hand=state.players[3].hand.length;
state.players[0].hp--;state.players[0].hand=[peach];
assert(handlePlayCard(state,1,peach.id).success);
assert.equal(state.players[3].hand.length,hand+1);
state=make("TO_DINH");state.players[0].pveRelics=["herb"];state.players[1].hp=70;
state.players[0].hand=[scroll,{...scroll,id:scroll.id+":weekly"},{...scroll,id:scroll.id+":weekly2"}];
for(const p of state.players.slice(1)) p.hand=[];
assert(handlePlayCard(state,1,scroll.id).success);
assert(handlePlayCard(state,1,scroll.id+":weekly").success);
assert(handlePlayCard(state,1,scroll.id+":weekly2").success);
assert.equal(state.players[1].hp,140); // herb hồi 70
// Delayed scrolls weaken a boss without removing its whole turn.
for(const [delayed,expectedDraw,weakened] of [[acedia,3,true],[shortage,2,false]]) {
 const g=make("TO_DINH");g.turnSeat=3;g.players[2].hand=[];
 for (const player of g.players) player.hand=[];
 g.players[3].judgements=[delayed];
 g._deck.push({...slash,suit:"Spade",id:slash.id});
 handleEndTurn(g,3);
 g.timerStartAt=Date.now()-4000;
 tickGameState(g,[]);
 assert.equal(g.turnSeat,4);
 assert.equal(g.players[3].hand.length,expectedDraw);
 assert.equal(!!g.players[3].weakenNextHit,weakened);
}
state=make("TO_DINH");state.players[0].pveRelics=["armor"];
const originalHp=state.players[0].hp;
applyDamageToPlayer(state,1,1,"đòn diện rộng","NORMAL",false,{attackerSeat:4});
assert(state.players[0].hp<originalHp && state.players[0].hp>originalHp-70);const afterArmor=state.players[0].hp;
applyDamageToPlayer(state,1,1,"đòn diện rộng","NORMAL",false,{attackerSeat:4});
assert(state.players[0].hp<afterArmor-50);
state=make("TO_DINH");state.players[0].pveRelics=["arrow"];
state.players[0].hand=[slash];state.players[3].hand=[cards.find(c=>c.subType===3)];
handlePlayCard(state,1,slash.id,4);
assert(handleRespondAction(state,4,true,state.players[3].hand[0].id).success);
assert.equal(state.players[0].hand.length,1);
state=initGame("untrusted",inputs.map(p=>({...p,bossPoints:999,pveRelics:["seal","armor"]})),"boss_coop",{bossId:"TO_DINH"});
assert.deepEqual(state.players[0].pveRelics,["armor"]);
state=make("THOAT_HOAN");
state.players[0].isAlive=false;state.players[0].hp=0;
state.players[1].isAlive=false;state.players[1].hp=0;
state.players[3].isAlive=false;state.players[3].hp=0;
state.matchStatsBySeat[1].damageDealt=1;state.turnSeat=3;state.players[2].hand=[];
handleEndTurn(state,3);
assert.equal(state.status,"FINISHED");
assert.equal(getMatchResult(state,1).isWinner,true);
assert.equal(getMatchResult(state,1).bossPoints,50);
state=make("TO_DINH");
for(const p of state.players.slice(0,3)) {p.isAlive=false;p.hp=0;}
state.turnSeat=4;state.players[3].hand=[];
handleEndTurn(state,4);
assert.equal(state.result.winningTeamId,"boss");
{const legacy=make("TO_DINH");delete legacy.scaleVersion;legacy.bigStats=true;const r=hydrateGameState(JSON.parse(JSON.stringify(legacy)));assert.equal(r.bigStats,false);assert.equal(r.scaleVersion,1);}
const originalNow=Date.now, originalRandom=Math.random;
let now=Date.UTC(2026,11,9), seed=1, count=0;
Date.now=()=>now;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
try{
 for(const id of Object.keys(BOSSES)) for(let hero=1;hero<=50;hero++) {
  seed=hero*37+count;
  const players=inputs.map((p,i)=>({...p,heroId:"HERO_"+(1+(hero-1+13*i)%50),isAI:i!==0}));
  const game=initGame("boss-"+id+"-"+hero,players,"boss_coop",{bossId:id});
  game.players[0].isAiTakeover=true;
  for(let step=0;step<8000 && game.status!=="FINISHED";step++) {now+=3000;game.timerStartAt=now-2600;tickGameState(game,[]);}
  assert.equal(game.status,"FINISHED",id+" hero "+hero);
  const result=getMatchResult(game,1);
  assert.equal(result.isWinner,game.result.winningTeamId==="defenders");
  assert(result.bossPoints>=0);
  count++;
 }
} finally {Date.now=originalNow;Math.random=originalRandom;}
console.log("PASS bosses, phase 2, relics, PvP isolation, hydration and "+count+" AI matches");
