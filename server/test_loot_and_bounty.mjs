import assert from "node:assert/strict";
import { BOUNTIES, buildMatchRewards, createBounty, evaluateBounty } from "./functions/game-engine/src/rewardRegistry.js";
import { initGame, tickGameState, handleEndTurn, handlePlayCard, handleRespondAction, getMatchResult, hydrateGameState, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";

const matchId = "Đại Việt";
const stats = { damageDealt: 5, cardsPlayed: 8, healingDone: 1 };
const example = { matchId, seat: 1, modeId: "2v2", stats, bounty: { id: "BOUNTY_DMG_4" }, isWinner: true, isAlive: true, isMvp: true };
const rewards = buildMatchRewards(example);
assert.equal(createBounty(matchId, 1, "2v2").id, "BOUNTY_SCROLL_2");
assert.deepEqual(rewards.lootDrops.map(d => [d.itemId, d.count]), [["dong_do",4],["sat_lam_son",2],["tram_huong",2],["ngoc_ty",1]]);
assert.deepEqual(buildMatchRewards(example), rewards);
assert.equal(rewards.bountyResult.rewardSilver, 100);
assert.deepEqual(rewards.bountyResult.rewardItem, {itemId:"tram_huong",count:1});
for (const override of [{stats:{}}, {isDisconnected:true}, {modeId:"tutorial"}, {modeId:"practice_2v2"}]) {
  const blocked = buildMatchRewards({...example,...override});
  assert.deepEqual(blocked.lootDrops, []);
  assert.equal(blocked.lootEligible, false);
  assert.equal(blocked.bountyResult.rewardSilver, 0);
  assert.equal(blocked.bountyResult.rewardItem, null);
  assert.ok(blocked.lootReason);
}
for (const criteria of [{cardsPlayed:2}, {damageDealt:1}, {turnsSurvived:2}]) assert.ok(buildMatchRewards({...example,stats:criteria}).lootEligible);
const ids = new Set();
for (let seed = 0; seed < 500; seed++) {
  ids.add(createBounty(String(seed),1,"dynasty_8").id);
  assert.notEqual(createBounty(String(seed),1,"2v2").id,"BOUNTY_REBEL_KING");
}
assert.equal(ids.size,10);
for (const def of BOUNTIES) {
  const completed = evaluateBounty(def,{[def.stat]:def.target},{finished:true,isWinner:true,isAlive:true,isMvp:true});
  assert.ok(completed.completed, def.id);
  assert.equal(completed.progress,def.target);
  assert.equal(evaluateBounty(def,{},{}).completed,false);
}
assert.equal(evaluateBounty({id:"BOUNTY_REBEL_KING"},{roleDamage:2},{}).progress,0);

const seats = [1,2,3,4].map(seat=>({seat,heroId:"HERO_1"}));
const state = initGame("bounty-test", seats, "2v2");
for (const viewer of [0,1,2,3,4]) {
  const snap = sanitizeGameStateForClient(state,viewer);
  assert.deepEqual(snap.players.filter(p=>p.bounty).map(p=>p.seat),viewer ? [viewer] : []);
}
const old = structuredClone(state);
delete old.matchStatsBySeat;
for (const p of old.players) delete p.bounty;
assert.ok(hydrateGameState(old));
assert.doesNotThrow(()=>sanitizeGameStateForClient(old,1));
for (const p of state.players) {p.hand=[];p.equipments=[];p.judgements=[];}
state.turnSeat=1;
state.phase="PLAY";
const one=state.players[0];
one.hp=one.maxHp-2;
let sequence=0;
function play(name,category,subType,target=1) {
  const id=String(++sequence);
  one.hand.push({id,name,category,subType,suit:"Heart",rank:4});
  assert.ok(handlePlayCard(state,1,id,target).success, name);
}
play("Bánh Chưng",0,4);
play("Bánh Chưng",0,4);
play("Chiến Mã",1,8);
play("Chiến Mã",1,8);
play("Vô Trung Sinh Hữu",2,13);
assert.equal(state.matchStatsBySeat[1].healingDone,2);
assert.equal(state.matchStatsBySeat[1].equipmentsPlayed,2);
assert.equal(state.matchStatsBySeat[1].scrollsPlayed,1);
assert.equal(state.matchStatsBySeat[1].cardsPlayed,5);
const scrollState = initGame("scrolls",seats,"2v2");
for (const p of scrollState.players) {p.hand=[];p.equipments=[];p.judgements=[];}
scrollState.turnSeat=1;scrollState.phase="PLAY";
scrollState.players[0].hand=[{id:"draw",name:"Vô Trung Sinh Hữu",category:2,subType:13,suit:"Heart",rank:7}];
scrollState.players[1].hand=[{id:"null",name:"Diệu Kế Phá Mưu",category:2,subType:10,suit:"Heart",rank:7}];
assert.ok(handlePlayCard(scrollState,1,"draw",1).success);
assert.equal(scrollState.phase,"AWAIT_NULLIFY");
assert.ok(handleRespondAction(scrollState,2,true,"null").success);
assert.equal(scrollState.matchStatsBySeat[2].scrollsPlayed,1);
for (const p of scrollState.players) p.hand=[];
scrollState.phase="PLAY";scrollState.turnSeat=1;scrollState.turnStart=null;
assert.ok(handleEndTurn(scrollState,1).success);
assert.equal(scrollState.matchStatsBySeat[1].turnsSurvived,1);
const target=state.players[1];
target.hand=[{id:"defense",name:"Đỡ",category:0,subType:3,suit:"Heart",rank:3}];
state.phase="PLAY";
play("Trảm",0,0,2);
assert.ok(handleRespondAction(state,2,true,"defense").success);
assert.equal(state.matchStatsBySeat[2].dodgesPlayed,1);
state.slashesUsedThisTurn=0;
state.phase="PLAY";
target.hp=1;
play("Trảm",0,0,2);
if (state.phase==="AWAIT_SLASH_DEFENSE") handleRespondAction(state,2,false,null);
while (state.phase==="AWAIT_NEAR_DEATH") handleRespondAction(state,state.waitingTargetSeat,false,null);
assert.equal(state.matchStatsBySeat[1].kills,1);
assert.ok(state.matchStatsBySeat[1].damageDealt >= 1);
for (const p of state.players) if(p.teamId!==one.teamId) {p.hp=0;p.isAlive=false;}
one.isDisconnected=true;
tickGameState(state);
const before=getMatchResult(state,1);
assert.ok(before && !before.lootEligible);
one.isDisconnected=false;
assert.deepEqual(getMatchResult(hydrateGameState(structuredClone(state)),1),before);
console.log("PASS loot, 10 private bounties, card actions, AFK and reconnect");

