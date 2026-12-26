import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, handleEndTurn, handleDiscardCards, sanitizeGameStateForClient, hydrateGameState } from "./functions/game-engine/src/gameEngine.js";
let pass=0; const ok=n=>{pass++;console.log("✅",n);};
const card=(id,name,subType,suit="Spade",rank=7,category=0,extra={})=>({id,name,subType,suit,rank,category,...extra});
const slash=(id,suit="Spade")=>card(id,"Trảm",0,suit);
const dodge=id=>card(id,"Đỡ",3,"Heart");
const weapon=(id="w1")=>card(id,"Trường Đao",6,"Spade",7,1,{range:3});
function game(heroes){const s=initGame("t91100-"+Math.random(),heroes.map((h,i)=>({seat:i+1,heroId:h,isAI:false})));s.phase="PLAY";s.turnSeat=1;s.slashesUsedThisTurn=0;for(const p of s.players){p.hand=[];p.equipments=[];p.judgements=[];}return s;}
const P=(s,seat)=>s.players.find(p=>p.seat===seat);
// 91 Đỗ Gia + Thiết Kỵ
{const s=game(["HERO_91","HERO_10","HERO_11","HERO_15"]); // 1,4 vs 2,3
 P(s,4).hand=[slash("a1")];P(s,4).equipments=[weapon()];P(s,2).hand=[dodge("d1")];P(s,1).hand=[slash("g1")];
 s.turnSeat=4;let r=handlePlayCard(s,4,"a1",2);assert.equal(r.success,true,r.error);
 r=handleRespondAction(s,2,true,"d1");assert.equal(r.success,true,r.error);
 assert.equal(s.phase,"AWAIT_SKILL_6170");assert.equal(s.pendingSkill6170.skill,"DO_GIA");
 const hp=P(s,2).hp;r=handleRespondAction(s,1,true,"g1");assert.equal(r.success,true,r.error);
 assert.equal(s.phase,"AWAIT_SLASH_DEFENSE");
 r=handleRespondAction(s,2,false,null);assert.equal(P(s,2).hp,hp-1);
 ok("91 Đỗ Gia tập hậu ép Đỡ thêm/không Đỡ mất 1 máu");}
{const s=game(["HERO_91","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[slash("a1")];P(s,2).equipments=[card("h1","Ngựa Thủ",9,"Heart",7,1,{distMod:1})];
 let r=handlePlayCard(s,1,"a1",2);assert.equal(r.success,true,r.error);ok("91 Thiết Kỵ bỏ qua ngựa thủ");}
// 92 Án Binh + Trấn Tây
{const s=game(["HERO_92","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[dodge("x1")];let r=handleEndTurn(s,1);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).s91100.theMarks,1);ok("92 Án Binh cuối lượt không Trảm +1 dấu Thế");}
{const s=game(["HERO_92","HERO_10","HERO_11","HERO_15"]);
 P(s,1).s91100={theMarks:2};P(s,1).hand=[slash("a1")];P(s,2).hand=[dodge("d1")];
 const hp=P(s,2).hp;let r=handlePlayCard(s,1,"a1",2);assert.equal(r.success,true,r.error);
 assert.equal(P(s,2).hp,hp-1);assert.equal(P(s,1).s91100.theMarks,0);ok("92 Án Binh 2 dấu Trảm không thể Đỡ");}
{const s=game(["HERO_10","HERO_92","HERO_11","HERO_15"]);
 P(s,1).hand=[slash("a1")];const hp=P(s,2).hp;handlePlayCard(s,1,"a1",2);
 assert.equal(P(s,2).hp,hp);ok("92 Trấn Tây trống trang bị giảm 1 sát thương Trảm thường");}
// 93 Nghiêm Hình + Dũng Tướng
{const s=game(["HERO_93","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("b1","Đỡ",3,"Spade")];P(s,2).hand=[slash("e1"),card("e2","Dụng Binh Như Thần",13,"Heart",7,2)];
 let r=handleUseSkill(s,1,"Nghiêm Hình",2,"b1");assert.equal(r.success,true,r.error);
 assert.equal(s.phase,"AWAIT_SKILL_6170");
 const view=sanitizeGameStateForClient(s,3);assert.deepEqual(view.skill6170Prompt.options,[]);
 r=handleRespondAction(s,1,true,"SEAL_SCROLL");assert.equal(r.success,true,r.error);
 s.turnSeat=2;s.phase="PLAY";r=handlePlayCard(s,2,"e2",0);assert.ok(r.error);ok("93 Nghiêm Hình niêm phong Cẩm Nang, không lộ tay cho người khác");}
{const s=game(["HERO_93","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("b1","Đỡ",3,"Spade")];let r=handlePlayCard(s,1,"b1",2,{useSkill:"DUNG_TUONG"});
 assert.ok(!r.error,r.error);ok("93 Dũng Tướng Đen như Huyết Chiến");}
// 94 Dụ Hàng + Mật Vũ
{const s=game(["HERO_94","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Dụ Hàng",2);assert.equal(r.success,true,r.error);
 assert.equal(P(s,2).s91100.hangMarks,1);ok("94 Dụ Hàng đặt dấu Hàng");}
{const s=game(["HERO_94","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[dodge("m1"),slash("x1")];let r=handleEndTurn(s,1);assert.equal(r.success,true,r.error);
 assert.equal(s.pendingSkill6170?.skill,"MAT_VU_PLACE");
 r=handleRespondAction(s,1,true,"m1");assert.ok(P(s,1).s91100.matVu);
 s.turnSeat=2;s.phase="PLAY";P(s,2).hand=[slash("a1")];const hp=P(s,1).hp;
 r=handlePlayCard(s,2,"a1",1);assert.equal(s.phase,"AWAIT_SLASH_DEFENSE");
 r=handleRespondAction(s,1,true,"MAT_VU");assert.equal(P(s,1).hp,hp);ok("94 Mật Vũ úp cuối lượt lật như Đỡ");}
// 95 Dạ Vũ + Khuyển Đội
{const s=game(["HERO_10","HERO_95","HERO_11","HERO_15"]);
 P(s,1).hand=[slash("a1")];P(s,2).hand=[dodge("x1")];P(s,2).equipments=[weapon("w2")];
 const hp=P(s,2).hp;let r=handlePlayCard(s,1,"a1",2);assert.equal(s.pendingSkill6170?.skill,"DA_VU");
 r=handleRespondAction(s,2,true,"x1");assert.equal(P(s,2).hp,hp);assert.equal(P(s,2).equipments.length,0);
 ok("95 Dạ Vũ bỏ 1 + trang bị vô hiệu Trảm");}
{const s=game(["HERO_95","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[slash("a1")];P(s,2).hand=[dodge("e1")];
 handlePlayCard(s,1,"a1",2); // Dạ Vũ không có (seat2 không phải 95) -> defense
 handleRespondAction(s,2,false,null);
 assert.ok(P(s,1).hand.some(c=>c.id==="e1"));ok("95 Khuyển Đội Trảm trúng lấy 1 bài tay");}
// 96 Ai Lao + Bình Định
{const s=game(["HERO_96","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[dodge("c1")];
 s._deck=[slash("k1"),dodge("k2"),card("k3","Dụng Binh Như Thần",13,"Heart",7,2)];
 let r=handleUseSkill(s,1,"Ai Lao",0,"c1");assert.equal(r.success,true,r.error);
 assert.equal(s.pendingSkill6170?.skill,"AI_LAO_CHOICE");
 r=handleRespondAction(s,1,true,"k3");assert.ok(P(s,1).hand.some(c=>c.id==="k3"));
 ok("96 Ai Lao lật 3 chọn Cẩm Nang");}
{const s=game(["HERO_96","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("dm","Vườn Không Nhà Trống",11,"Spade",7,2)];
 P(s,2).hand=[slash("e1")];P(s,2).equipments=[weapon("w2")];
 let r=handlePlayCard(s,1,"dm",2);assert.equal(r.success,true,r.error);
 assert.equal(P(s,2).hand.length,0);assert.equal(P(s,2).equipments.length,0);assert.ok(P(s,1).hand.length>=1);
 ok("96 Bình Định ép bỏ tay + phá trang bị, rút 1");}
// 97 Nghệ An + Bồ Câu
{const s=game(["HERO_97","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[dodge("b1"),dodge("b2"),dodge("b3")];
 for(const id of ["b1","b2","b3"]){let r=handleUseSkill(s,1,"Nghệ An",0,id);assert.equal(r.success,true,r.error);}
 assert.equal(P(s,1).s91100.bases.length,3);
 const allyBefore=P(s,4).hand.length;
 let r=handleUseSkill(s,1,"Nghệ An",4,null,{ngheAnExpand:true});assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).hand.length,2);assert.equal(P(s,4).hand.length,allyBefore+2);
 ok("97 Nghệ An 3 Căn Cứ mở rộng mình + đồng minh rút 2");}
{const s=game(["HERO_97","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("sn","Thuận Thủ Khiên Dương",12,"Heart",7,2)];P(s,3).hand=[slash("e1")];
 let r=handlePlayCard(s,1,"sn",3);assert.ok(!r.error,r.error);ok("97 Bồ Câu Cẩm Nang không giới hạn khoảng cách");}
// 98 Cấp Tập + Dũng Hãn
{const s=game(["HERO_98","HERO_10","HERO_11","HERO_15"]);
 P(s,1).equipments=[weapon()];P(s,1).hand=[slash("a1"),slash("a2"),dodge("c1")];
 let r=handlePlayCard(s,1,"a1",2);handleRespondAction(s,2,false,null);
 assert.equal(s.pendingSkill6170?.skill,"CAP_TAP");
 const hp3=P(s,3).hp;r=handleRespondAction(s,1,true,"c1",null,{targetSeat:3});
 assert.equal(r.success,true,r.error);handleRespondAction(s,3,false,null);
 assert.equal(P(s,3).hp,hp3-1);ok("98 Cấp Tập Trảm thêm người khác không tính giới hạn");}
{const s=game(["HERO_98","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hp=2;P(s,2).hp=4;P(s,1).hand=[slash("a1")];P(s,2).hand=[dodge("d1")];
 const hp=P(s,2).hp;handlePlayCard(s,1,"a1",2);assert.equal(P(s,2).hp,hp-1);
 ok("98 Dũng Hãn Trảm mục tiêu nhiều máu hơn không thể Đỡ");}
// 99 Thuận Hóa + Khai Biên
{const s=game(["HERO_99","HERO_10","HERO_11","HERO_15"]);
 P(s,1).s91100={danMarks:3};P(s,4).hp=2;const max=P(s,4).maxHp;
 let r=handleUseSkill(s,1,"Thuận Hóa",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).hp,Math.min(max,3));ok("99 Thuận Hóa tiêu 3 dấu Dân hồi đồng minh");}
{const s=game(["HERO_99","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hp=3;P(s,1).hand=[slash("a1")];P(s,2).hp=1;
 handlePlayCard(s,1,"a1",2);handleRespondAction(s,2,false,null);
 // near death queue may prompt; decline all
 for(let i=0;i<6 && s.phase==="AWAIT_NEAR_DEATH";i++) handleRespondAction(s,s.waitingTargetSeat,false,null);
 assert.ok(P(s,1).hp>=3);ok("99 Khai Biên hạ gục hồi/rút (không lỗi)");}
// 100 Tiếp Lương + Trấn Ải
{const s=game(["HERO_100","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[dodge("boat1")];P(s,4).hp=1;
 let r=handleUseSkill(s,1,"Tiếp Lương",4,"boat1");assert.equal(r.success,true,r.error);
 assert.ok(P(s,1).s91100.boat);
 const view=sanitizeGameStateForClient(s,2);
 assert.equal(view.players.find(p=>p.seat===1).s6170Public.boatAllySeat,4);
 ok("100 Tiếp Lương đặt thuyền, public chỉ hiện đích");}
{const s=game(["HERO_10","HERO_100","HERO_11","HERO_15"]);
 P(s,1).hand=[card("dl","Cắt Đường Lương",20,"Spade",7,3)];
 let r=handlePlayCard(s,1,"dl",2);assert.ok(r.error);ok("100 Trấn Ải miễn Cẩm Nang trì hoãn");}
// hydrate giữ s91100
{const s=game(["HERO_97","HERO_10","HERO_11","HERO_15"]);
 P(s,1).s91100={bases:[dodge("base1")],danMarks:2};
 const h=hydrateGameState(JSON.parse(JSON.stringify(s)),s.roomId);
 assert.equal(h.players.find(p=>p.seat===1).s91100.bases[0].id,"base1");
 ok("hydrate giữ Căn Cứ/dấu qua reconnect");}
console.log(`\nPASS ${pass}/${pass}`);
