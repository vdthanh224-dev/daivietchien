import assert from "node:assert/strict";
import { handleAIReaction, handleRespondAction, hydrateGameState, initGame, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";
import { CARD_CATEGORIES, CARD_SUBTYPES, createDeck80, createDeck150 } from "./functions/game-engine/src/deck.js";

const players = [1,2,3,4].map(seat => ({seat,userId:`km_${seat}`,generalName:`KM ${seat}`,maxHp:4}));
function fresh() {
  const s=initGame("room_km",players,"2v2");
  for(const p of s.players){p.hand=[];p.equipments=[];p.judgements=[];p.hp=4;p.isAlive=true;p.isChained=false;}
  s.turnSeat=1;s.phase="AWAIT_SLASH_DEFENSE";s.status="PLAYING";s.waitingTargetSeat=2;s.waitingReactionType="DODGE";
  s.activeCard={casterSeat:1,cardName:"Trảm",suit:"Spade",rank:7,requiredDodgeCount:1,dodgesUsed:0};
  s.players[1].equipments.push({id:"KM",name:"Khiên Mây Bện",suit:"Diamond",rank:9,category:CARD_CATEGORIES.EQUIPMENT,subType:CARD_SUBTYPES.ARMOR,desc:"test"});
  return s;
}
const judge=(rank,suit="Heart")=>({id:`J${rank}${suit}`,name:"Phán xét",suit,rank,category:0,subType:0});
const dodge=()=>({id:"DO_HAND",name:"Đỡ",suit:"Heart",rank:6,category:CARD_CATEGORIES.BASIC,subType:CARD_SUBTYPES.DODGE});

// Biên 4: đỏ vẫn thất bại, sau đó Đỡ tay được.
{
  const s=fresh(); s._deck=[judge(4,"Heart")]; s.players[1].hand=[dodge()];
  assert.equal(handleRespondAction(s,2,true,"KHIEN_MAY").success,true);
  assert.equal(s.lastAction.type,"KHIEN_MAY_FAILED");
  assert.equal(s.phase,"AWAIT_SLASH_DEFENSE");
  assert.deepEqual(s.activeCard.khienMayFailedSeats,[2]);
  assert.equal(handleRespondAction(s,2,true,"DO_HAND").success,true);
  assert.equal(s.phase,"PLAY");
}
// Biên 5: đen vẫn thành công, coi như một Đỡ.
{
  const s=fresh(); s._deck=[judge(5,"Spade")];
  assert.equal(handleRespondAction(s,2,true,"KHIEN_MAY").success,true);
  assert.equal(s.lastAction.type,"KHIEN_MAY_SUCCESS");
  assert.equal(s.phase,"PLAY");
}
// Cần 2 Đỡ: thành công lần đầu chỉ tính 1; lần hai được lật tiếp, 4 thất bại rồi Đỡ tay.
{
  const s=fresh(); s.activeCard.requiredDodgeCount=2; s._deck=[judge(4,"Heart"),judge(9,"Spade")]; s.players[1].hand=[dodge()];
  assert.equal(handleRespondAction(s,2,true,"KHIEN_MAY").success,true);
  assert.equal(s.phase,"AWAIT_SLASH_DEFENSE");
  assert.equal(s.activeCard.dodgesUsed,1);
  assert.equal(handleRespondAction(s,2,true,"KHIEN_MAY").success,true);
  assert.equal(s.lastAction.type,"KHIEN_MAY_FAILED");
  assert.equal(s.activeCard.dodgesUsed,1);
  assert.equal(handleRespondAction(s,2,true,"DO_HAND").success,true);
  assert.equal(s.phase,"PLAY");
}
// Mưa Tên thủ công: 5 thành công; 4 thất bại vẫn Đỡ tay.
for(const [rank,ok] of [[5,true],[4,false]]) {
  const s=fresh(); s.phase="AWAIT_AOE"; s.waitingReactionType="DODGE";
  s.activeCard={casterSeat:1,cardId:"MT",cardName:"Mưa Tên Liên Châu",reqType:"DODGE"};
  s.aoeVictimsQueue=[]; s._deck=[judge(rank,ok?"Club":"Heart")]; s.players[1].hand=[dodge()];
  assert.equal(handleRespondAction(s,2,true,"KHIEN_MAY").success,true);
  assert.equal(s.lastAction.type,ok?"KHIEN_MAY_SUCCESS":"KHIEN_MAY_FAILED");
  if(!ok){ assert.equal(s.phase,"AWAIT_AOE"); assert.equal(handleRespondAction(s,2,true,"DO_HAND").success,true); }
}
// AI tự lật ở cả Trảm và Mưa Tên; thất bại thì AI đánh Đỡ tay ở phản ứng kế.
{
  const s=fresh(); s.players[1].isAI=true; s._deck=[judge(4)]; s.players[1].hand=[dodge()];
  handleAIReaction(s,2); assert.equal(s.lastAction.type,"KHIEN_MAY_FAILED");
  handleAIReaction(s,2); assert.equal(s.phase,"PLAY");
  const a=fresh(); a.players[1].isAI=true; a.phase="AWAIT_AOE"; a.activeCard={casterSeat:1,cardId:"MT",cardName:"Mưa Tên Liên Châu",reqType:"DODGE"}; a.aoeVictimsQueue=[]; a._deck=[judge(5,"Club")];
  handleAIReaction(a,2); assert.equal(a.lastAction.type,"KHIEN_MAY_SUCCESS");
}
// Reconnect/hydrate: trạng thái thất bại + dodgesUsed còn nguyên, client view thấy failed seats.
{
  const s=fresh(); s.activeCard.requiredDodgeCount=2; s.activeCard.dodgesUsed=1; s.activeCard.khienMayFailedSeats=[2];
  const restored=hydrateGameState(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.activeCard.dodgesUsed,1);
  assert.deepEqual(restored.activeCard.khienMayFailedSeats,[2]);
  assert.deepEqual(sanitizeGameStateForClient(restored,2).activeCard.khienMayFailedSeats,[2]);
}
// Mô tả bộ bài đồng bộ luật mới.
for(const deck of [createDeck80(),createDeck150()]) {
  const cards=deck.filter(c=>c.name==="Khiên Mây Bện"); assert.ok(cards.length>0);
  for(const c of cards) assert.match(c.desc,/lớn hơn 4.*coi như.*Đỡ/);
}
console.log("test_khien_may_ben PASS");
