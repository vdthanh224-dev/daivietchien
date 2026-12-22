import assert from 'node:assert/strict';
import {createCard,createDeck80} from './functions/game-engine/src/deck.js';
import {initGame,handlePlayCard,handleRespondAction,handleAIReaction,hydrateGameState,applyDamageToPlayer,
  sanitizeGameStateForClient,executeFallbackReactionForSeat,applyCampaignFatigue} from './functions/game-engine/src/gameEngine.js';
const weapon = createDeck80().find(c=>c.id==='D80_VK_C5_HoaMai');
assert.equal(weapon.name,'Thủy Kích Bạch Đằng');
assert(weapon.desc.includes('Trảm Thủy') && !weapon.desc.includes('Trảm Hỏa'));
function fresh() {
 const s=initGame('water-weapon',[1,2,3,4].map(seat=>({seat,userId:'p'+seat,heroId:'HERO_1'})));
 for(const p of s.players)Object.assign(p,{hand:[],equipments:[],judgements:[],hp:4,maxHp:4,isAlive:true,usedSkills:{},skills:[],isAI:false});
 Object.assign(s,{phase:'PLAY',turnSeat:1,activeCard:null});
 s.players[0].equipments=[structuredClone(weapon)];
 s.players[0].hand=[createCard('D80_TN_S2','Trảm','Spade',1,0,0,'')];
 return s;
}
for(const accepted of [false,true]) {
 let s=fresh();
 s.players[1].equipments=[createCard('armor','Giáp Đồng Sơn Vi','Heart',2,1,7,'')];
 assert(handlePlayCard(s,1,'D80_TN_S2',2).success);
 assert.equal(s.phase,'AWAIT_WATER_WEAPON');assert.equal(s.waitingTargetSeat,1);
 assert.equal(s.slashesUsedThisTurn,0);assert.equal(s.players[1].hp,4);
 assert(sanitizeGameStateForClient(s,1).tableCards[0].pending);
 assert(handleRespondAction(s,2,true,null).error);
 s=hydrateGameState(JSON.parse(JSON.stringify(s)));
 assert(handleRespondAction(s,1,accepted,null).success);
 assert.equal(s.slashesUsedThisTurn,1);
 if(accepted) {
  assert.equal(s.phase,'AWAIT_SLASH_DEFENSE');assert.equal(s.activeCard.damageElement,'WATER');
  assert.equal(s.actionHistory.findLast(a=>a.type==='PLAY_SLASH').cardName,'Trảm Thủy');
  assert.equal(s.tableCards[0].card.name,'Trảm Thủy');
  const physical=s._discard.find(c=>c.id==='D80_TN_S2');
  assert.equal(physical.subType,0);assert(!physical.waterWeaponResolved && !physical.waterWeaponConvert);
  assert(handleRespondAction(s,2,false,null).success);
  assert.equal(s.players[1].hp,3);assert.equal(s.damageEvents.at(-1).element,'WATER');
 } else {assert.equal(s.phase,'PLAY');assert.equal(s.players[1].hp,4);}
 assert.equal(s.pendingWaterSlash,null);
}
// Forced Trảm prompts its real user, not the player who used Mượn Gươm.
{
 const s=fresh();s.players[1].equipments=s.players[0].equipments;s.players[0].equipments=[];
 s.players[1].hand=s.players[0].hand;s.players[0].hand=[createCard('borrow','Mượn Gươm Diệt Địch','Heart',2,2,24,'')];
 assert(handlePlayCard(s,1,'borrow',2,{targetSeat2:3}).success);
 assert(handleRespondAction(s,2,true,'D80_TN_S2').success);
 assert.equal(s.phase,'AWAIT_WATER_WEAPON');assert.equal(s.waitingTargetSeat,2);
 assert(handleRespondAction(s,2,true,null).success);
 assert.equal(s.waitingTargetSeat,3);assert.equal(s.activeCard.damageElement,'WATER');
 assert(handleRespondAction(s,3,false,null).success);
 assert.equal(s.damageEvents.at(-1).targetSeat,3);assert.equal(s.damageEvents.at(-1).element,'WATER');
}
// Fire/Water slashes and unarmed normal slashes never prompt.
for(const [name,sub,element] of [['Trảm Hỏa',1,'FIRE'],['Trảm Thủy',2,'WATER'],['Trảm',0,'NORMAL']]) {
 const s=fresh();if(sub===0)s.players[0].equipments=[];
 s.players[0].hand=[createCard('slash',name,'Heart',2,0,sub,'')];
 assert(handlePlayCard(s,1,'slash',2).success);assert.equal(s.phase,'AWAIT_SLASH_DEFENSE');
 assert.equal(s.activeCard.damageElement,element);
}
// Timeout declines; AI can accept. The weapon never changes the printed fire slash.
for(const ai of [false,true]) {
 const s=fresh();assert(handlePlayCard(s,1,'D80_TN_S2',2).success);
 const r=ai?handleAIReaction(s,1):executeFallbackReactionForSeat(s,1,s.players[0]);
 assert(r.success);assert.equal(s.phase,'AWAIT_SLASH_DEFENSE');
 assert.equal(s.activeCard.damageElement,ai?'WATER':'NORMAL');
}
// Both Liên Châu targets retain one decision and one Slash use.
for(const accepted of [false,true]) {
 const s=fresh();s.players[0].heroId='HERO_53'; // Vạn Kiếp selects two victims with one slash.
 const r=handlePlayCard(s,1,'D80_TN_S2',2,{targetSeats:[2,3],vanKiepTargetSeat:3});
 assert(r.success);assert.equal(s.phase,'AWAIT_WATER_WEAPON');
 assert(handleRespondAction(s,1,accepted,null).success);
 assert(handleRespondAction(s,2,false,null).success);
 assert.equal(s.phase,'AWAIT_SLASH_DEFENSE');assert.equal(s.waitingTargetSeat,3);
 assert.equal(s.activeCard.damageElement,accepted?'WATER':'NORMAL');
 assert.equal(s.slashesUsedThisTurn,1);
}
// Each actual hit carries its own element, including lethal and fully prevented damage.
for(const element of ['NORMAL','FIRE','WATER']) {
 const s=fresh();s.players[0].equipments=[];s.players[1].hp=1;
 applyDamageToPlayer(s,2,2,'test',element);
 const event=sanitizeGameStateForClient(s,1).damageEvents.at(-1);
 assert.equal(event.element,element);assert.equal(event.damage,2);assert.equal(event.targetSeat,2);
}
{
 const s=fresh();applyDamageToPlayer(s,2,1,'water','WATER');applyDamageToPlayer(s,2,1,'normal');applyDamageToPlayer(s,2,1,'fire','FIRE');
 assert.deepEqual(s.damageEvents.map(e=>e.element),['WATER','NORMAL','FIRE']);
 assert.deepEqual(s.damageEvents.map(e=>e.seq),[1,2,3]);
 const n=s.damageEvents.length;applyDamageToPlayer(s,3,0,'blocked','WATER');assert.equal(s.damageEvents.length,n);
}
{
 const s=fresh();s.players[1].isChained=true;s.players[3].isChained=true;
 applyDamageToPlayer(s,2,1,'chain','FIRE');
 assert(s.damageEvents.some(e=>e.targetSeat===4 && e.element==='FIRE'));
 s.modeId="campaign_1v1";s.campaignFatigueSeats=[3];applyCampaignFatigue(s);
 assert.equal(s.damageEvents.at(-1).element,'NORMAL');
}
console.log('PASS optional water weapon: accept/decline, armor, reconnect, timeout/AI, multi-target; exact ordinary/fire/water/lethal/chain damage feedback');
