import assert from 'node:assert';
import {initGame,handleRespondAction,handleAIReaction,tickGameState,sanitizeGameStateForClient,hydrateGameState} from './functions/game-engine/src/gameEngine.js';
const mk=(ai=false)=>initGame('r',[
 {seat:1,heroId:'HERO_1',teamId:'dragon',isAlly:true},
 {seat:2,heroId:'SOLDIER',teamId:'phoenix',isAlly:false},
 {seat:3,heroId:'SOLDIER',teamId:'phoenix',isAlly:false},
 {seat:4,heroId:'HERO_3',teamId:'dragon',isAlly:true,isAI:ai}],'2v2',{firstTeamId:'dragon'});
let s=mk(); assert.equal(s.phase,'AWAIT_UAT_KHI_PRESELECT'); assert.equal(s.waitingTargetSeat,4); assert.equal(s.waitingTimer,40);
s.players[0].hp=1; let r=handleRespondAction(s,4,true,'1'); assert(!r.error,r.error); assert.equal(s.phase,'PLAY'); assert.equal(s.uatKhiPreselectedTargets['4'],1);
// timeout -> ally lowest hp (seat1 hp set 1, Thi Sach seat4)
s=mk(); s.players[0].hp=1; s.timerStartAt=Date.now()-41000; tickGameState(s,[1,2,3,4]); assert.equal(s.uatKhiPreselectedTargets['4'],1); assert.equal(s.phase,'PLAY');
// AI
s=mk(true); r=handleAIReaction(s,4); assert(!r.error,r.error); assert.equal(s.phase,'PLAY'); assert(s.uatKhiPreselectedTargets['4']);
// reconnect sanitize/hydrate
s=mk(); let view=sanitizeGameStateForClient(s,4); assert.equal(view.phase,'AWAIT_UAT_KHI_PRESELECT'); assert.deepEqual(view.uatKhiPreselectQueue,[4]);
let h=hydrateGameState(structuredClone({...s,_deck:s._deck,_discard:s._discard})); assert.equal(h.phase,'AWAIT_UAT_KHI_PRESELECT');
// death applies preselected: simulate via preselect then kill Thi Sach through respond? direct state + trigger not exported; use hp and tick? At least verify target stored.
console.log('PASS thi sach uat khi chon truoc');
// Death applies to preselected ally without a second prompt.
import {handlePlayCard} from './functions/game-engine/src/gameEngine.js';
s=mk(); handleRespondAction(s,4,true,'1');
for(const p of s.players){p.hand=[];p.equipments=[];p.judgements=[];p.usedSkills={};}
s.players[3].lostSkills=['HICH_NGHIA']; s.players[3].hp=1; s.players[0].hp=2;
s.players[2].hand=[{id:'fatal',name:'Trảm',suit:'Spade',rank:7,category:0,subType:0}];
s._deck=Array.from({length:10},(_,i)=>({id:'d'+i,name:'Đỡ',suit:'Heart',rank:3,category:0,subType:1})); s._discard=[];
s.phase='PLAY'; s.turnSeat=3; s.slashesUsedThisTurn=0; s.activeCard=null;
assert.equal(handlePlayCard(s,3,'fatal',4).success,true);
assert.equal(handleRespondAction(s,4,false,null).success,true);
for(let i=0;s.phase==='AWAIT_NEAR_DEATH'&&i<8;i++) handleRespondAction(s,s.waitingTargetSeat,false,null);
assert.notEqual(s.phase,'AWAIT_UAT_KHI_TARGET');
assert.equal(s.players[0].hp,3); assert.equal(s.players[0].hand.length,3);
console.log('PASS death preselected');
