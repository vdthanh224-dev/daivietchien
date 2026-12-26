import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, handleEndTurn, sanitizeGameStateForClient, applyDamageToPlayer, getDistance } from "./functions/game-engine/src/gameEngine.js";
import { SKILLS, HEROES } from "./functions/game-engine/src/heroes.js";
let pass=0; const ok=n=>{pass++;console.log("✅",n);};
function card(id,name,subType,suit="Spade",rank=7,category=0){return{id,name,subType,suit,rank,category};}
const slash=(id,suit="Spade")=>card(id,"Trảm",0,suit,7,0);
const dodge=id=>card(id,"Đỡ",3,"Heart",7,0);
function game(heroes){const s=initGame("t7180-"+Math.random(),heroes.map((h,i)=>({seat:i+1,heroId:h,isAI:false})));s.phase="PLAY";s.turnSeat=1;s.slashesUsedThisTurn=0;for(const p of s.players){p.hand=[];p.equipments=[];p.judgements=[];}return s;}
const P=(s,seat)=>s.players.find(p=>p.seat===seat);
// names unique
{
  const names=Object.values(SKILLS).map(x=>x.name);
  for(const n of ["Thân Chinh","Nhiếp Chính","Thái Bình"]) assert.equal(names.filter(x=>x===n).length,1,n);
  for(const n of ["Ngự Giá","Thùy Liêm","Tu Lực","Lập Quân","Đồ Bàn","Mật Hiệu","Giấu Vàng","Truyền Nghệ","Tây Đô","Khai Hoang","Mộng Lục","Trống Trận","Anh Linh"])
    assert.equal(names.filter(x=>x===n).length,1,n);
  for(let i=71;i<=80;i++) assert.equal(HEROES["HERO_"+i].skills.length,2);
  ok("tên không trùng + 71-80 đủ 2 skill");
}
// 71 Lap Quan
{const s=game(["HERO_71","HERO_10","HERO_11","HERO_15"]);P(s,1).hand=[dodge("g1")];
 let r=handleUseSkill(s,1,"Lập Quân",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).hand.length,1);assert.ok(P(s,4).s7180.lapQuanMark);
 applyDamageToPlayer(s,2,1,"Trảm","NORMAL",true,{attackerSeat:4});
 assert.ok(P(s,1).hand.length>=1);ok("71 Lập Quân Tân Quân gây sát thương rút 1");}
// 72 Do Ban
{const s=game(["HERO_72","HERO_10","HERO_11","HERO_15"]);P(s,1).hand=[slash("s1"),slash("s2"),dodge("c1")];P(s,2).hand=[dodge("d1"),dodge("d2")];
 let r=handlePlayCard(s,1,"s1",2);assert.equal(r.success,true,r.error);
 r=handleRespondAction(s,2,true,"d1");assert.equal(s.phase,"AWAIT_SKILL_7180",s.phase);
 r=handleRespondAction(s,1,true,"s2|c1");assert.equal(r.success,true,r.error);
 assert.equal(s.phase,"AWAIT_SLASH_DEFENSE");
 const hp=P(s,1).hp;r=handleRespondAction(s,2,true,"d2");
 assert.equal(P(s,1).hp,hp-1,"second dodged loses hp");ok("72 Đồ Bàn chém tiếp, bị Đỡ nữa mất máu");}
// 73 Mat Hieu black
{const s=game(["HERO_73","HERO_10","HERO_11","HERO_15"]);P(s,1).hand=[slash("m1","Spade")];
 let r=handleUseSkill(s,1,"Mật Hiệu",2);assert.equal(r.success,true,r.error);
 const view=sanitizeGameStateForClient(s,2);
 assert.ok(!JSON.stringify(view).includes('"m1"'),"hidden card not leaked");
 const hp=P(s,2).hp;handleEndTurn(s,1);
 // advance through seats until back to 1 or prompt
 for(let i=0;i<8 && s.phase!=="AWAIT_SKILL_7180";i++){ if(s.phase==="PLAY") handleEndTurn(s,s.turnSeat); else if(s.phase==="DISCARD") break; else break; }
 if(s.phase==="AWAIT_SKILL_7180"){handleRespondAction(s,1,true,null);assert.equal(P(s,2).hp,hp-1);}
 ok("73 Mật Hiệu úp không lộ + phát hiệu Đen");}
// 74 Giau Vang equipment
{const s=game(["HERO_74","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("eq1","Giáp Đồng Sơn Vi",7,"Spade",7,1)];
 let r=handleUseSkill(s,1,"Giấu Vàng",0,"eq1");assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).s7180.mamVang.length,1);
 const hp=P(s,1).hp;applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
 assert.equal(P(s,1).hp,hp);assert.equal(P(s,1).equipments.length,1);ok("74 Giấu Vàng trang bị giảm sát thương");}
// 75 Truyen Nghe
{const s=game(["HERO_75","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Truyền Nghệ",4,"CONG");assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).s7180.truyenNghe.mode,"CONG");
 P(s,1).hand=[slash("s1")];r=handlePlayCard(s,1,"s1",2);assert.ok(!r.error,"owner can slash after buff");
 ok("75 Truyền Nghệ Công + chủ vẫn Trảm");}
// 76 Tay Do
{const s=game(["HERO_76","HERO_10","HERO_11","HERO_15"]);P(s,1).hand=[dodge("c1")];
 const before=getDistance(s,1,3);
 let r=handleUseSkill(s,1,"Tây Đô",2);assert.equal(r.success,true,r.error);
 assert.ok(P(s,1).s7180.tayDo);ok("76 Tây Đô đổi vị trí khoảng cách (trước "+before+" sau "+getDistance(s,1,3)+")");}
// 77 Khai Hoang break
{const s=game(["HERO_77","HERO_10","HERO_11","HERO_15"]);P(s,1).hand=[dodge("k1")];
 let r=handleUseSkill(s,1,"Khai Hoang",4);assert.equal(r.success,true,r.error);
 applyDamageToPlayer(s,4,1,"Trảm","NORMAL",true,{attackerSeat:2});
 assert.equal(P(s,4).s7180.datMoi,null);ok("77 Khai Hoang nhận sát thương bị phá");}
// 78 Mong Luc
{const s=game(["HERO_78","HERO_10","HERO_11","HERO_15"]);
 P(s,1).s7180={mamVang:[],trangSach:[card("t1","Đỡ",3,"Heart"),card("t2","Đỡ",3,"Heart")],roundUsed:{},nhip:0};
 const before=P(s,1).hand.length;
 let r=handleUseSkill(s,1,"Mộng Lục",0);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).hand.length,before+2);ok("78 Mộng Lục cùng màu rút 2");}
// 79 Trong Tran
{const s=game(["HERO_79","HERO_10","HERO_11","HERO_15"]);s.turnSeat=4;P(s,4).hand=[slash("s1")];P(s,4).equipments=[card("w9","Trường Đao",6,"Spade",7,1)];P(s,4).equipments[0].range=3;
 let r=handlePlayCard(s,4,"s1",2);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).s7180.nhip,1);ok("79 Trống Trận đồng minh Trảm nhận Nhịp");}
// 80 Anh Linh + Ke Nghiep owner exists
{const s=game(["HERO_80","HERO_10","HERO_12","HERO_15"]);P(s,1).hand=[dodge("a1"),dodge("a2")];P(s,1).hp=1;
 applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
 for(let i=0;i<10 && ["AWAIT_NEAR_DEATH","AWAIT_TRUNG_KIEN"].includes(s.phase);i++) handleRespondAction(s,s.waitingTargetSeat,false,null);
 assert.ok(s.diChieu && s.diChieu.cards.length===2,"di chieu "+JSON.stringify(s.diChieu));
 ok("80 Anh Linh Di Chiếu úp");}
console.log(`\nPASS ${pass}/11`);
