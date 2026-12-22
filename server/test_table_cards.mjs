import assert from 'node:assert/strict';
import {initGame,handlePlayCard,handleRespondAction,handleUseSkill,hydrateGameState,sanitizeGameStateForClient} from './functions/game-engine/src/gameEngine.js';
import {createDeck80,createDeck150,createFullDeck104,createCard} from './functions/game-engine/src/deck.js';
import {cardTableTargets} from './functions/game-engine/src/tableCards.js';
const slash=id=>createCard(id,'Trảm','Heart',2,0,0,''),nullify=id=>createCard(id,'Diệu Kế Phá Mưu','Heart',2,2,10,'');
function fresh() {
 const s=initGame('table-test',[1,2,3,4].map(seat=>({seat,userId:'p'+seat,maxHp:4})));
 for(const p of s.players)Object.assign(p,{hand:[],equipments:[],judgements:[],hp:3,maxHp:4,isAlive:true,isAI:false});
 Object.assign(s,{phase:'PLAY',turnSeat:1,activeCard:null,tableCards:[],tableCardSeq:0,nullifyChain:null});
 return s;
}
const publicTable=s=>sanitizeGameStateForClient(s,0).tableCards;
// Every physical card name in all standard decks reaches the public table with correct destinations.
const cards=[...new Map([...createDeck80(),...createDeck150(),...createFullDeck104()].map(c=>[c.name,c])).values()];
const self=new Set([4,5,6,7,8,9,13,19,27,28,29]),aoe=new Set([16,17,18,25]);
for(const original of cards) {
 const s=fresh(),card=structuredClone(original),sub=card.subType;
 if([3,10].includes(sub))continue; // responses are exercised below through their actual prompt.
 s.players[0].hand=[card];s.players[1].hand=[slash('target-hand')];
 const weapon=createCard('weapon','Kiếm Thuận Thiên','Spade',2,1,6,'',2);
 s.players[1].equipments=[weapon];s.players[0].equipments=[{...weapon,id:'own-weapon'}];
 const payload=sub===15?{targetSeats:[2,3]}:sub===24?{targetSeat2:3}:{};
 const result=handlePlayCard(s,1,card.id,2,payload);
 assert(!result.error,card.name+': '+result.error);
 const row=publicTable(s).find(e=>e.card.id===card.id);
 assert(row,card.name+' missing from public table');assert.equal(row.casterSeat,1);
 const expected=self.has(sub)?[1]:aoe.has(sub)?(sub===17||sub===18?[2,3,4]:[1,2,3,4]):sub===15||sub===24?[2,3]:sub===26?[1,2]:[2];
 assert.deepEqual([...row.targetSeats].sort(),expected,card.name+' destinations');
 assert.equal(row.card.name,card.name);
 if(s.phase==='PLAY')assert.equal(row.pending,false,card.name+' should already be settled');
 else assert.equal(row.pending,true,card.name+' disappeared before response');
}
// Recast and self cards do not invent enemy targets, even when request carries a seat.
for(const sub of [15,26])assert.deepEqual(cardTableTargets(fresh(),{subType:sub,recast:true},1,2),[]);
// Trảm/Đỡ: ray goes back to attacker; normal Đỡ fully resolves both cards.
{
 const s=fresh();s.players[0].hand=[slash('attack')];
 s.players[1].hand=[createCard('dodge','Đỡ','Heart',2,0,3,'')];
 assert(handlePlayCard(s,1,'attack',2).success);assert.equal(publicTable(s)[0].pending,true);
 assert(handleRespondAction(s,2,true,'dodge').success);
 const table=publicTable(s);assert.equal(table.length,2);assert(table.every(e=>!e.pending));assert.deepEqual(table[1].targetSeats,[1]);
}
// Giặc Tới remains unresolved while response Trảm is settled and next victim is prompted.
{
 const s=fresh();s.players[0].hand=[createCard('invasion','Giặc Tới','Spade',2,2,17,'')];s.players[1].hand=[slash('reply')];
 assert(handlePlayCard(s,1,'invasion').success);assert.equal(s.phase,'AWAIT_AOE');
 assert(handleRespondAction(s,2,true,'reply').success);
 const table=publicTable(s);assert.equal(table[0].pending,true);assert.equal(table[1].pending,false);assert.deepEqual(table[1].targetSeats,[1]);
 assert(handleRespondAction(s,3,false).success);assert.equal(publicTable(s)[0].pending,true);
 assert(handleRespondAction(s,4,false).success);assert(publicTable(s).every(e=>!e.pending));
}
// Duel responses keep the original Huyết Chiến, and target the opposing duellist.
{
 const s=fresh();s.players[0].hand=[createCard('duel','Huyết Chiến','Spade',2,2,14,'')];s.players[1].hand=[slash('duel-reply')];
 assert(handlePlayCard(s,1,'duel',2).success);assert(handleRespondAction(s,2,true,'duel-reply').success);
 const table=publicTable(s);assert.equal(table[0].pending,true);assert.deepEqual(table[1].targetSeats,[1]);
 assert(handleRespondAction(s,1,false).success);assert(publicTable(s).every(e=>!e.pending));
}
// Arbitrarily long counter-nullify chains: parity controls root; each response names the card it counters.
{
 const s=fresh();s.players[0].hand=[createCard('borrow','Mượn Gươm Diệt Địch','Heart',2,2,24,'')];
 s.players[1].equipments=[createCard('weapon','Kiếm Thuận Thiên','Spade',2,1,6,'',2)];
 s.players[1].hand=[slash('forced-slash')];
 assert(handlePlayCard(s,1,'borrow',2,{targetSeat2:3}).success);
 assert(handleRespondAction(s,2,true,'forced-slash').success);
 const row=publicTable(s).find(e=>e.card.id==='forced-slash');
 assert(row.pending);assert.equal(row.casterSeat,2);assert.deepEqual(row.targetSeats,[3]);
 assert.equal(publicTable(s).length,2);
 assert(handleRespondAction(s,3,false).success);assert(publicTable(s).every(e=>!e.pending));
}
{
 const s=fresh();s.players[0].hand=[slash('redirected')];s.players[1].heroId='HERO_21';
 s.players[1].hand=[slash('redirect-cost')];
 assert(handlePlayCard(s,1,'redirected',2).success);assert.equal(s.phase,'AWAIT_NGHICH_Y');
 assert(handleUseSkill(s,2,'Nghịch Ý',3,'redirect-cost').success);
 assert.deepEqual(publicTable(s).find(e=>e.card.id==='redirected').targetSeats,[3]);
}
for(const count of [1,2,3,4,9]) {
 let s=fresh();s.players[0].hand=[createCard('root','Dụng Binh Như Thần','Heart',2,2,13,'')];
 for(let i=0;i<count;i++)s.players[i%2===0?1:2].hand.push(nullify('null-'+i));
 assert(handlePlayCard(s,1,'root').success);
 const handBefore=s.players[0].hand.length;
 for(let i=0;i<count;i++) {
   const seat=i%2===0?2:3;
   while(s.waitingTargetSeat!==seat)assert(handleRespondAction(s,s.waitingTargetSeat,false).success);
   const previousKey=publicTable(s).at(-1).key;
   assert(handleRespondAction(s,seat,true,'null-'+i).success);
   const row=publicTable(s).at(-1);
   assert.deepEqual(row.targetSeats,[i===0?1:i%2===0?3:2]);
   assert.equal(row.counteredCardId,i===0?'root':'null-'+(i-1));
   assert.equal(row.counteredTableKey,previousKey);
   if(s.phase==='AWAIT_NULLIFY') {
     assert(publicTable(s).filter(e=>e.pending).length>=2);
     s=hydrateGameState(JSON.parse(JSON.stringify(s))); // reconnect / persisted match
   }
 }
 while(s.phase==='AWAIT_NULLIFY')assert(handleRespondAction(s,s.waitingTargetSeat,false).success);
 assert(publicTable(s).every(e=>!e.pending));
 assert.equal(s.players[0].hand.length,handBefore+(count%2===0?2:0));
 assert.equal(publicTable(s).length,count+1);
}
// Invalid cards and out-of-turn responses cannot pollute the table or expose a hand.
{
 const s=fresh();s.players[0].hand=[slash('secret')];
 assert(handlePlayCard(s,2,'missing',1).error);assert.equal(publicTable(s).length,0);
 assert(!JSON.stringify(publicTable(s)).includes('secret'));
}
console.log(`PASS ${cards.length} card names: destinations, self/area/multiple targets, response lifetime, duel and 1/2/3/4/9 counter-nullify parity`);
