// Luat Chinh 2026-12-31: dung la co muc tieu -> so Chinh nguoi dung voi
// muc tieu, nguoi cao hon ti le chenh lech Chinh % rut 1 la; moi cap mot
// lan/lan dung, nhieu muc tieu xet tung cap, bang nhau 0%. Tram khong
// xet doi (da xet khi dung la thi duong Tram gay sat thuong bo qua).
import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";
import { createDeck104 } from "./functions/game-engine/src/deck.js";
function game(chinh) {
  const s = initGame("chinh", ["HERO_9","HERO_1","HERO_2","HERO_10"]
    .map((heroId,i)=>({seat:i+1,heroId,isAI:true})), "2v2");
  s.phase="PLAY"; s.turnSeat=1; s.waitingTargetSeat=0;
  for (const p of s.players) { p.hand=[]; p.equipments=[]; p.judgements=[]; p.hp=5000; p.maxHp=5000; }
  chinh.forEach((c,i)=>{ s.players[i].chinhTri=c; });
  return s;
}
function give(s, seat, name) {
  let i = s._deck.findIndex(c=>c.name===name);
  const card = i>=0 ? s._deck.splice(i,1)[0] : { ...createDeck104().find(c=>c.name===name) };
  assert.ok(card?.id, name);
  s.players[seat-1].hand.push(card); return card;
}
const chinhActions = (s)=>(s.actionHistory||[]).filter(a=>a.type==="CHINH_TRI_DRAW");
// 1. Don muc tieu, nguoi dung cao hon 100 -> rut 1 (random 0)
{ Math.random=()=>0; const s=game([100,0,0,0]);
  s.players[1].hand=[give(s,2,"Trảm")];
  const card=give(s,1,"Đột Kích Trộm Lương");
  const r=handlePlayCard(s,1,card.id,2);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.equal(chinhActions(s).length,1);
  assert.equal(s.players[0].hand.length,1,"choi -1, Chinh rut +1"); }
// 2. Bang nhau 0% du random 0
{ Math.random=()=>0; const s=game([50,50,0,0]);
  s.players[1].hand=[give(s,2,"Trảm")];
  const card=give(s,1,"Đột Kích Trộm Lương");
  handlePlayCard(s,1,card.id,2);
  assert.equal(chinhActions(s).length,0); }
// 3. Muc tieu cao hon -> muc tieu rut
{ Math.random=()=>0; const s=game([0,100,0,0]);
  const before=s.players[1].hand.length;
  s.players[1].hand=[give(s,2,"Trảm")];
  const card=give(s,1,"Đột Kích Trộm Lương");
  handlePlayCard(s,1,card.id,2);
  assert.equal(chinhActions(s).length,1);
  assert.equal(s.players[1].hand.length,before+2,"muc tieu rut 1 Chinh"); }
// 4. Dien rong Gioc Toi: 3 cap, nguoi dung cao hon tat ca -> 3 lan rut
{ Math.random=()=>0; const s=game([100,0,0,0]);
  const card=give(s,1,"Giặc Tới");
  const r=handlePlayCard(s,1,card.id,0);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.equal(chinhActions(s).length,3);
  assert.equal(s.players[0].hand.length,3); }
// 5. Tram: xet khi dung la, gay sat thuong khong xet doi
{ Math.random=()=>0; const s=game([100,0,0,0]);
  const card=give(s,1,"Trảm");
  const r=handlePlayCard(s,1,card.id,2);
  assert.ok(!r.error, JSON.stringify(r.error));
  assert.equal(chinhActions(s).length,1,"xet khi dung Tram");
  if (s.phase==="AWAIT_SLASH_DEFENSE") handleRespondAction(s,2,false,null);
  assert.ok(s.players[1].hp<5000,"Tram gay sat thuong");
  assert.equal(chinhActions(s).length,1,"khong xet doi cung cap/cung la"); }
// 6. Ti le: chenh 30, random 0.29 trung / 0.31 truot
for (const [rnd,want] of [[0.29,1],[0.31,0]]) {
  Math.random=()=>rnd; const s=game([80,50,0,0]);
  s.players[1].hand=[give(s,2,"Trảm")];
  const card=give(s,1,"Đột Kích Trộm Lương");
  handlePlayCard(s,1,card.id,2);
  assert.equal(chinhActions(s).length,want,`chenh30 random ${rnd}`);
}
console.log("PASS luat Chinh dung la co muc tieu, khong xet doi Tram");
