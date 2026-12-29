// Phạm Bành 143: Cần Vương không tặng lá Đỡ cho địch bị Trảm; Văn Thân gồm bản thân.
import assert from "node:assert/strict";
import { initGame, applyDamageToPlayer } from "./functions/game-engine/src/gameEngine.js";
const game=heroes=>initGame("pb143-"+Math.random(),heroes.map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
const P=(s,seat)=>s.players.find(p=>p.seat===seat);
const card=id=>({id,name:"Trảm",subType:0,suit:"Spade",rank:7,category:0});
{ // Địch ghế2 bị đồng minh ghế4 Trảm: Phạm Bành không bỏ lá, địch không nhận Đỡ
  const s=game([143,101,102,103]);
  P(s,1).hand=[card("a"),card("b")]; P(s,2).hand=[];
  s._deck.push({id:"do1",name:"Đỡ",subType:3,suit:"Heart",rank:2,category:0});
  applyDamageToPlayer(s,2,50,"Trảm","NORMAL",true,{attackerSeat:4,bigScaled:true});
  assert.ok(!s.actionHistory.some(a=>a.type==="HB_CAN_VUONG"),"không Cần Vương cho địch");
  assert.equal(P(s,1).hand.length,2,"Phạm Bành không bỏ lá vì địch");
  assert.ok(s._deck.some(c=>c.id==="do1"),"lá Đỡ Cần Vương còn trong chồng, không trao địch");
}
{ // Đồng minh ghế4 bị Trảm: Cần Vương vẫn cứu
  const s=game([143,101,102,103]);
  P(s,1).hand=[card("a"),card("b")]; P(s,4).hand=[];
  s._deck.push({id:"do2",name:"Đỡ",subType:3,suit:"Heart",rank:2,category:0});
  applyDamageToPlayer(s,4,50,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true});
  assert.ok(s.actionHistory.some(a=>a.type==="HB_CAN_VUONG"),"Cần Vương cứu đồng minh");
  assert.ok(P(s,4).hand.some(c=>c.subType===3),"đồng minh nhận lá Đỡ");
}
console.log("PASS Pham Banh Can Vuong khong tang Do cho dich");
