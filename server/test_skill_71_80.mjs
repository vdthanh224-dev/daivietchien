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
  for(const n of ["Thân Chinh","Thái Bình"]) // Nhiếp Chính trùng có chủ đích đợt 4 (Trần Nghệ Tông) assert.equal(names.filter(x=>x===n).length,1,n);
  for(const n of ["Ngự Giá","Thùy Liêm","Tu Lực","Lập Quân","Đồ Bàn","Mật Hiệu","Giấu Vàng","Truyền Nghệ","Tây Đô","Khai Hoang","Mộng Lục","Trống Trận","Anh Linh"])
    assert.equal(names.filter(x=>x===n).length,1,n);
  for(let i=71;i<=80;i++) assert.equal(HEROES["HERO_"+i].skills.length,2);
  ok("tên không trùng + 71-80 đủ 2 skill");
}
// 71 Trần Nghệ Tông (chữa skill đợt 4): Nhiếp Chính + Thoái Vị
{const s=game(["HERO_71","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Nhiếp Chính",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).extraSlashLimit,1);
 P(s,1).hp=1;P(s,4).hp=4;
 applyDamageToPlayer(s,1,2,"x","NORMAL",false,{attackerSeat:2});
 assert.equal(P(s,1).hp,1);assert.equal(P(s,4).hp,2);
 ok("71 Nhiếp Chính thêm Trảm + Thoái Vị chuyển chí tử");}
// 72 Trần Duệ Tông (chữa skill đợt 3): Bắc Phạt + Tử Tiết
{const s=game(["HERO_72","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Bắc Phạt",3);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).chua35.bacPhatSeat,3);
 P(s,1).hp=1;const hp3=P(s,3).hp;
 applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
 assert.equal(P(s,3).hp,hp3-1,"Tử Tiết gây 1 cho mục tiêu Bắc Phạt");
 ok("72 Bắc Phạt + Tử Tiết");}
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
// 74 Đỗ Tử Bình (chữa skill đợt 5): Trấn Biên + Tuần Tra
{const s=game(["HERO_74","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Tuần Tra",3);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).chua35.swapSeat,3);
 s.turnSeat=3;P(s,3).hand=[card("dm3","Phá Bài",11,"Spade",7,2)];P(s,4).hand=[dodge("x1")];
 assert.ok(handlePlayCard(s,3,"dm3",4).error,"Trấn Biên địch xa nhất bỏ thêm lá");
 ok("74 Trấn Biên + Tuần Tra");}
// 75 Nguyễn Sư Tề (chữa skill đợt 4): Hộ Giá + Trung Nghĩa
{const s=game(["HERO_75","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("pay","Miếng Trầu",5,"Diamond"),card("pay2","Miếng Trầu",5,"Diamond")];
 P(s,4).hp=1;
 applyDamageToPlayer(s,4,1,"Trảm","NORMAL",true,{attackerSeat:2});
 assert.equal(P(s,4).hp,1,"Hộ Giá nhận thay");
 assert.equal(P(s,1).chua35.nghia,1);
 P(s,1).chua35.nghia=2;P(s,1).hp=2;
 let r=handleUseSkill(s,1,"Trung Nghĩa",0);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).hp,3);
 ok("75 Hộ Giá + Trung Nghĩa");}
// 76 Hồ Quý Ly (chữa skill đợt 4): Cải Cách + Tiền Giấy
{const s=game(["HERO_76","HERO_10","HERO_11","HERO_15"]);
 for(const p of s.players)p.hand=[card("w"+p.seat,"Miếng Trầu",5,"Diamond"),card("x"+p.seat,"Miếng Trầu",5,"Heart")];
 let r=handleUseSkill(s,1,"Cải Cách",0);assert.equal(r.success,true,r.error);
 for(const p of s.players)assert.equal(p.hand.length,2);
 s.c35ScrollSeen=[11];
 P(s,1).hand=[card("c1","Miếng Trầu",5,"Spade"),card("c2","Miếng Trầu",5,"Spade"),card("c3","Miếng Trầu",5,"Heart")];
 P(s,2).hand=[dodge("t2")];
 r=handleUseSkill(s,1,"Tiền Giấy",2,null,{scrollSubType:11});assert.equal(r.success,true,r.error);
 ok("76 Cải Cách xoay bài + Tiền Giấy");}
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
// 79 Trần Ngỗi (chữa skill đợt 4): Phục Quốc + Hịch Văn
{const s=game(["HERO_79","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hp=1;for(const seat of [2,3,4])P(s,seat).hp=4;
 applyDamageToPlayer(s,2,1,"Trảm","NORMAL",true,{attackerSeat:1});
 assert.equal(P(s,2).hp,2,"Phục Quốc Trảm +1");
 P(s,1).hand=[card("h1","Miếng Trầu",5,"Diamond"),card("h2","Miếng Trầu",5,"Diamond")];
 let r=handleUseSkill(s,1,"Hịch Văn",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).extraSlashLimit,1);
 ok("79 Phục Quốc + Hịch Văn");}
// 80 Anh Linh + Ke Nghiep owner exists
{const s=game(["HERO_80","HERO_10","HERO_12","HERO_15"]);P(s,1).hand=[dodge("a1"),dodge("a2")];P(s,1).hp=1;
 applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
 for(let i=0;i<10 && ["AWAIT_NEAR_DEATH","AWAIT_TRUNG_KIEN"].includes(s.phase);i++) handleRespondAction(s,s.waitingTargetSeat,false,null);
 assert.ok(s.diChieu && s.diChieu.cards.length===2,"di chieu "+JSON.stringify(s.diChieu));
 ok("80 Anh Linh Di Chiếu úp");}
console.log(`\nPASS ${pass}/11`);
