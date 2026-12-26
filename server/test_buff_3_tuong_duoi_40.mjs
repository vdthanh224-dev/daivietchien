import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction, handleEndTurn, handleAIReaction, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";
import { SKILLS } from "./functions/game-engine/src/heroes.js";
import { CARD_CATEGORIES, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";

assert.match(SKILLS.VAN_SACH.description, /Tối đa 2 lần trong lượt.*thứ nhất và thứ ba.*rút 3 lá và giữ lại 2 lá tốt nhất/);
assert.match(SKILLS.HOA_DAN.description, /của bạn hoặc đồng minh để hồi 1 máu và rút 3 lá/);
assert.match(SKILLS.NO_DINH.description, /Trảm đầu tiên.*không tính vào giới hạn/);
const card=(id,name,subType,category=CARD_CATEGORIES.BASIC,suit="Spade")=>({id,name,subType,category,suit,rank:7});
function fresh(heroes){const s=initGame("buff3",heroes.map((heroId,i)=>({seat:i+1,heroId,generalName:`P${i+1}`,isAI:false})),"2v2");for(const p of s.players){p.hand=[];p.equipments=[];p.judgements=[];p.usedSkills={};p.hp=p.maxHp;}s.phase="PLAY";s.turnSeat=1;s._discard=[];return s;}

// Văn Sách: bỏ 1, rút 3, chọn bỏ lá kém nhất, giữ 2 lá tốt nhất.
{
 const s=fresh(["HERO_12","HERO_2","HERO_3","HERO_4"]);
 const fodder=card("fodder","Trảm",CARD_SUBTYPES.ATTACK_NORMAL);
 const keep=card("keep","Bánh Chưng",CARD_SUBTYPES.PEACH,CARD_CATEGORIES.BASIC,"Heart");
 const bad=card("bad","Đỡ",CARD_SUBTYPES.DODGE);
 const mid=card("mid","Trảm",CARD_SUBTYPES.ATTACK_NORMAL);
 s.players[0].hand=[fodder,card("old","Đỡ",CARD_SUBTYPES.DODGE)];
 s._deck=[bad,mid,keep]; // drawCards pop: keep, mid, bad
 s.phase="AWAIT_VAN_SACH";s.waitingTargetSeat=1;s.pendingVanSach={seat:1,lastScroll:{card:card("scroll","Dụng Binh Như Thần",CARD_SUBTYPES.EX_NIHILO,CARD_CATEGORIES.INSTANT_SCROLL),targetSeat:0}};
 let r=handleRespondAction(s,1,true,"fodder","DRAW",[],0,{choice:"DRAW"});
 assert.equal(r.success,true,r.error);assert.equal(s.phase,"AWAIT_TARGET_CARD");
 assert.equal(s.targetCardSelection.effectType,"VAN_SACH_KEEP");
 assert.deepEqual(s.targetCardSelection.options.map(o=>o.card.id).sort(),["bad","keep","mid"]);
 const client=sanitizeGameStateForClient(s,1);
 assert.deepEqual(client.targetCardSelection.options.map(o=>o.card?.name).sort(),["Bánh Chưng","Trảm","Đỡ"],"chooser thấy 3 lá vừa rút");
 const badToken=s.targetCardSelection.options.find(o=>o.card.id==="bad").token;
 r=handleRespondAction(s,1,true,null,badToken);
 assert.equal(r.success,true,r.error);assert.equal(s.phase,"PLAY");
 assert.ok(s.players[0].hand.some(c=>c.id==="keep"));assert.ok(s.players[0].hand.some(c=>c.id==="mid"));assert.ok(!s.players[0].hand.some(c=>c.id==="bad"));
 assert.ok(s._discard.some(c=>c.id==="bad"));assert.equal(s.players[0].hand.length,3);
 console.log("✅ Văn Sách giữ 2 lá tốt nhất");
}
// AI Văn Sách tự bỏ lá kém nhất trong 3 lá.
{
 const s=fresh(["HERO_12","HERO_2","HERO_3","HERO_4"]);s.players[0].isAI=true;
 const keep=card("keep2","Bánh Chưng",CARD_SUBTYPES.PEACH,CARD_CATEGORIES.BASIC,"Heart");
 const bad=card("bad2","Trảm",CARD_SUBTYPES.ATTACK_NORMAL);
 const mid=card("mid2","Đỡ",CARD_SUBTYPES.DODGE);
 s.players[0].hand=[keep,mid,bad];s.phase="AWAIT_TARGET_CARD";s.waitingTargetSeat=1;
 s.targetCardSelection={chooserSeat:1,targetSeat:1,operation:"DESTROY",effectType:"VAN_SACH_KEEP",options:[
  {token:"HAND:0",zone:"HAND",label:"LÁ VỪA RÚT",card:keep,ownerSeat:1,targetSeat:1},
  {token:"HAND:1",zone:"HAND",label:"LÁ VỪA RÚT",card:mid,ownerSeat:1,targetSeat:1},
  {token:"HAND:2",zone:"HAND",label:"LÁ VỪA RÚT",card:bad,ownerSeat:1,targetSeat:1}]};
 const r=handleAIReaction(s,1);assert.equal(r.success,true,r.error);
 assert.ok(s.players[0].hand.some(c=>c.id==="keep2"));assert.ok(s.players[0].hand.some(c=>c.id==="mid2"));assert.ok(!s.players[0].hand.some(c=>c.id==="bad2"));
 console.log("✅ AI Văn Sách giữ 2 lá tốt nhất");
}
// Hóa Dân: hồi 1 + rút 3, bảo toàn bài.
{
 const s=fresh(["HERO_13","HERO_5","HERO_6","HERO_7"]);
 const eq=card("eq","Vũ Khí",CARD_SUBTYPES.WEAPON,CARD_CATEGORIES.EQUIPMENT);eq.range=2;
 s.players[0].equipments=[eq];s.players[0].hp=2;s._deck=[card("pad0","Đỡ",CARD_SUBTYPES.DODGE),card("pad1","Đỡ",CARD_SUBTYPES.DODGE),card("pad2","Đỡ",CARD_SUBTYPES.DODGE),card("extra2","Đỡ",CARD_SUBTYPES.DODGE),card("drawn","Đỡ",CARD_SUBTYPES.DODGE)];
 let r=handleEndTurn(s,1);assert.ok(!r.error,r.error);assert.equal(s.phase,"AWAIT_HOA_DAN");
 r=handleRespondAction(s,1,true,null);assert.ok(!r.error,r.error);
 const token=s.targetCardSelection.options[0].token;
 r=handleRespondAction(s,1,true,token);assert.ok(!r.error,r.error);
 assert.equal(s.players[0].hp,3);assert.equal(s.players[0].equipments.length,0);
 assert.ok(s.players[0].hand.some(c=>c.id==="drawn"));assert.ok(s.players[0].hand.some(c=>c.id==="extra2"));assert.equal(s.players[0].hand.length,3);assert.ok(s._discard.some(c=>c.id==="eq"));
 console.log("✅ Hóa Dân hồi 1 rút 3");
}
// Nỏ Đỉnh hp3: Trảm 1 miễn giới hạn, Trảm 2 tính giới hạn, Trảm 3 bị chặn; hp4 chỉ 1.
for(const hp of [3,4]){
 const s=fresh(["HERO_14","HERO_1","HERO_4","HERO_7"]);s.players[0].hp=hp;
 s.players[0].hand=[1,2,3].map(i=>card(`slash${hp}-${i}`,"Trảm Thường",CARD_SUBTYPES.ATTACK_NORMAL));
 s.players[1].hp=4;s.players[1].maxHp=4;
 let r=handlePlayCard(s,1,`slash${hp}-1`,2);assert.equal(r.success,true,r.error);
 if(s.phase==="AWAIT_TARGET_CARD")assert.equal(handleRespondAction(s,1,false,null).success,true);
 if(s.phase==="AWAIT_SLASH_DEFENSE")assert.equal(handleRespondAction(s,2,false,null).success,true);
 r=handlePlayCard(s,1,`slash${hp}-2`,2);
 if(hp===3){assert.equal(r.success,true,r.error);assert.equal(s.slashesUsedThisTurn,1);
  if(s.phase==="AWAIT_TARGET_CARD")assert.equal(handleRespondAction(s,1,false,null).success,true);
  if(s.phase==="AWAIT_SLASH_DEFENSE")assert.equal(handleRespondAction(s,2,false,null).success,true);
  r=handlePlayCard(s,1,`slash${hp}-3`,2);assert.ok(r.error,"Trảm thứ ba phải bị chặn");
 }else assert.ok(r.error,"hp4 Trảm thứ hai phải bị chặn");
 console.log(`✅ Nỏ Đỉnh hp=${hp} giới hạn Trảm`);
}

// Văn Sách kích sau Cẩm Nang thứ 1 và thứ 3, không kích thêm ở thứ 5.
{
 const s=fresh(["HERO_12","HERO_2","HERO_3","HERO_4"]);
 s.players[0].hand=[card("f1","Đỡ",CARD_SUBTYPES.DODGE),card("f2","Đỡ",CARD_SUBTYPES.DODGE)];
 s._deck=[card("d1","Đỡ",CARD_SUBTYPES.DODGE),card("d2","Đỡ",CARD_SUBTYPES.DODGE),card("d3","Đỡ",CARD_SUBTYPES.DODGE),card("d4","Đỡ",CARD_SUBTYPES.DODGE),card("d5","Đỡ",CARD_SUBTYPES.DODGE),card("d6","Đỡ",CARD_SUBTYPES.DODGE)];
 const scroll=(id)=>card(id,"Dụng Binh Như Thần",CARD_SUBTYPES.EX_NIHILO,CARD_CATEGORIES.INSTANT_SCROLL,"Heart");
 // Dùng trực tiếp execute qua handlePlayCard cần bài trên tay; thay bằng đếm qua 4 lá cẩm nang thật.
 s.players[0].hand=[scroll("s1"),scroll("s2"),scroll("s3"),scroll("s4"),scroll("s5"),scroll("s6"),card("cost1","Đỡ",CARD_SUBTYPES.DODGE),card("cost2","Đỡ",CARD_SUBTYPES.DODGE)];
 let prompts=0;
 for(let i=1;i<=6;i++){
   let r=handlePlayCard(s,1,`s${i}`,1); assert.ok(!r.error,`scroll ${i}: ${r.error}`);
   if(s.phase==="AWAIT_HAN_LAM"){ r=handleRespondAction(s,1,true,null); assert.ok(!r.error,r.error); }
   if(s.phase==="AWAIT_VAN_SACH"){ prompts++; r=handleRespondAction(s,1,false,null); assert.ok(!r.error,r.error); }
   assert.equal(s.phase,"PLAY",`sau scroll ${i} phase=${s.phase}`);
 }
 assert.equal(prompts,2,"Văn Sách đúng 2 lần/lượt");
 console.log("✅ Văn Sách 2 lần/lượt");
}
// Hóa Dân bỏ trang bị đồng minh (ghế 4 cùng đội ghế 1), không lấy trang bị địch.
{
 const s=fresh(["HERO_13","HERO_5","HERO_6","HERO_7"]);
 const allyEq=card("ally-eq","Ngựa Đồng Minh",CARD_SUBTYPES.DEFENSIVE_HORSE,CARD_CATEGORIES.EQUIPMENT);
 const enemyEq=card("enemy-eq","Ngựa Địch",CARD_SUBTYPES.DEFENSIVE_HORSE,CARD_CATEGORIES.EQUIPMENT);
 s.players[3].equipments=[allyEq]; s.players[1].equipments=[enemyEq];
 s.players[0].hp=2; s._deck=[card("pad0","Đỡ",CARD_SUBTYPES.DODGE),card("pad1","Đỡ",CARD_SUBTYPES.DODGE),card("pad2","Đỡ",CARD_SUBTYPES.DODGE),card("x2","Đỡ",CARD_SUBTYPES.DODGE),card("x1","Đỡ",CARD_SUBTYPES.DODGE)];
 let r=handleEndTurn(s,1); assert.ok(!r.error,r.error); assert.equal(s.phase,"AWAIT_HOA_DAN","chỉ đồng minh có trang bị vẫn hỏi Hóa Dân");
 r=handleRespondAction(s,1,true,null); assert.ok(!r.error,r.error);
 assert.deepEqual(s.targetCardSelection.options.map(o=>o.card.id),["ally-eq"],"options chỉ trang bị mình/đồng minh");
 const token=s.targetCardSelection.options[0].token;
 r=handleRespondAction(s,1,true,token); assert.ok(!r.error,r.error);
 assert.equal(s.players[0].hp,3); assert.equal(s.players[3].equipments.length,0); assert.equal(s.players[1].equipments.length,1);
 assert.ok(s._discard.some(c=>c.id==="ally-eq")); assert.equal(s.players[0].hand.length,3);
 console.log("✅ Hóa Dân bỏ trang bị đồng minh");
}
console.log("test_buff_3_tuong_duoi_40 PASS");
