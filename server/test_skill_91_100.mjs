import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, handleEndTurn, handleDiscardCards, sanitizeGameStateForClient, hydrateGameState, applyDamageToPlayer, getDistance, getHandLimit } from "./functions/game-engine/src/gameEngine.js";
let pass=0; const ok=n=>{pass++;console.log("✅",n);};
const card=(id,name,subType,suit="Spade",rank=7,category=0,extra={})=>({id,name,subType,suit,rank,category,...extra});
const slash=(id,suit="Spade")=>card(id,"Trảm",0,suit);
const dodge=id=>card(id,"Đỡ",3,"Heart");
const weapon=(id="w1")=>card(id,"Trường Đao",6,"Spade",7,1,{range:3});
function game(heroes){const s=initGame("t91100-"+Math.random(),heroes.map((h,i)=>({seat:i+1,heroId:h,isAI:false})));s.phase="PLAY";s.turnSeat=1;s.slashesUsedThisTurn=0;for(const p of s.players){p.hand=[];p.equipments=[];p.judgements=[];}return s;}
const P=(s,seat)=>s.players.find(p=>p.seat===seat);
// 91 Đinh Liệt (chữa skill đợt 4): Tiên Phong + Đoạt Cờ
{const s=game(["HERO_91","HERO_10","HERO_11","HERO_15"]);
 P(s,1).chua35={tienPhongActive:true};
 P(s,2).equipments=[card("ar2","Giáp Da",7,"Spade",7,1)];
 applyDamageToPlayer(s,2,1,"Trảm","NORMAL",true,{attackerSeat:1});
 assert.equal(P(s,2).equipments.length,0);
 assert.ok(P(s,4).equipments.some(c=>c.id==="ar2"),"Đoạt Cờ đưa trang bị đồng minh");
 ok("91 Tiên Phong + Đoạt Cờ");}
{const s=game(["HERO_91","HERO_10","HERO_11","HERO_15"]);
 P(s,1).chua35={tienPhongActive:true};P(s,1).hand=[slash("a1")];P(s,3).hand=[];
 let r=handlePlayCard(s,1,"a1",3);assert.equal(r.success,true,r.error);
 ok("91 Tiên Phong Trảm không giới hạn khoảng cách");}
// 92 Phạm Văn Xảo (chữa skill đợt 5): Vây Thành + Tuyệt Lương
{const s=game(["HERO_92","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Vây Thành",2);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).chua35.vaySeat,2);ok("92 Vây Thành chọn địch không nhận bài");}
{const s=game(["HERO_92","HERO_10","HERO_11","HERO_15"]);
 P(s,2).chua35={noScroll35:true};s.turnSeat=2;
 P(s,2).hand=[card("dm","Phá Bài",11,"Spade",7,2)];P(s,1).hand=[dodge("x1")];
 assert.ok(handlePlayCard(s,2,"dm",1).error);
 ok("92 Tuyệt Lương lượt này không dùng Cẩm Nang");}
// 93 Lê Sát (chữa skill đợt 5): Dũng Tướng + Quyết Chiến
{const s=game(["HERO_93","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Quyết Chiến",3);assert.equal(r.success,true,r.error);
 P(s,1).hand=[slash("s1")];
 assert.ok(handlePlayCard(s,1,"s1",2).error,"Quyết Chiến chỉ Trảm địch đã chọn");
 ok("93 Quyết Chiến chỉ Trảm nhau");}
{const s=game(["HERO_93","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("b1","Miếng Trầu",5,"Spade")];P(s,3).hand=[];
 const hp3=P(s,3).hp;
 let r=handleUseSkill(s,1,"Dũng Tướng",3,"b1");assert.equal(r.success,true,r.error);
 handleRespondAction(s,3,false,null);
 assert.equal(P(s,3).hp,hp3-1);
 ok("93 Dũng Tướng lá Đen như Trảm không giới hạn khoảng cách");}
// 94 Lê Ngân (chữa skill đợt 5): Mật Vũ + Ẩn Thân
{const s=game(["HERO_94","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[card("mv","Miếng Trầu",5,"Diamond"),dodge("x1"),slash("x2")];
 let r=handleUseSkill(s,1,"Mật Vũ",0,"mv");assert.equal(r.success,true,r.error);
 const hp=P(s,1).hp;
 applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
 assert.equal(P(s,1).hp,hp,"Mật Vũ lật như Đỡ");
 ok("94 Mật Vũ đặt úp lật như Đỡ");}
{const s=game(["HERO_94","HERO_10","HERO_11","HERO_15"]);
 P(s,1).chua35={matVuCard:card("mv2","Miếng Trầu",5,"Diamond")};
 applyDamageToPlayer(s,1,1,"test","NORMAL",false,{attackerSeat:2});
 assert.ok(P(s,1).hand.some(c=>c.id==="mv2"),"Ẩn Thân nhận lại lá");
 assert.ok(getDistance(s,2,1)>=2);
 ok("94 Ẩn Thân nhận lại lá + khoảng cách");}
// 95 Nguyễn Xí (chữa skill đợt 6): Khuyển Đội + Săn Mồi
{const s=game(["HERO_95","HERO_10","HERO_11","HERO_15"]);
 P(s,3).hp=1;P(s,2).hp=4;
 assert.equal(getDistance(s,1,3),1,"Săn Mồi địch máu thấp nhất khoảng cách 1");
 ok("95 Săn Mồi khoảng cách luôn 1");}
{const s=game(["HERO_95","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hand=[slash("a1")];P(s,2).hand=[dodge("e1")];
 handlePlayCard(s,1,"a1",2);
 handleRespondAction(s,2,false,null);
 assert.ok(P(s,1).hand.some(c=>c.id==="e1"));ok("95 Khuyển Đội Trảm trúng lấy 1 bài tay");}
// 96 Trịnh Khả (chữa skill đợt 6): Lão Tướng + Trấn Quân
{const s=game(["HERO_96","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hp=P(s,1).maxHp-2;
 assert.equal(getHandLimit(P(s,1)),P(s,1).hp+2);
 ok("96 Lão Tướng máu mất trữ bài +1 mỗi máu");}
{const s=game(["HERO_96","HERO_10","HERO_11","HERO_15"]);
 P(s,4).hp=2;P(s,1).hand=[card("tq","Miếng Trầu",5,"Diamond"),card("tq2","Miếng Trầu",5,"Diamond")];
 let r=handleUseSkill(s,1,"Trấn Quân",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).hp,3);
 ok("96 Trấn Quân bỏ lá hồi đồng minh");}
// 97 Nguyễn Chích (chữa skill đợt 6): Du Kích + Rút Lui
{const s=game(["HERO_97","HERO_10","HERO_11","HERO_15"]);
 applyDamageToPlayer(s,2,1,"test","NORMAL",false,{attackerSeat:1});
 assert.ok(getDistance(s,2,1)>=2,"Du Kích địch tới bạn +1");
 ok("97 Du Kích gây sát thương + khoảng cách");}
{const s=game(["HERO_97","HERO_10","HERO_11","HERO_15"]);
 P(s,1).hp=2;P(s,1).hand=[card("rl","Miếng Trầu",5,"Diamond"),card("rl2","Miếng Trầu",5,"Diamond")];
 applyDamageToPlayer(s,1,2,"test","NORMAL",false,{attackerSeat:2});
 assert.equal(P(s,1).hp,2,"Rút Lui hủy sát thương");
 assert.equal(P(s,1).chua35.pendingNoSlash,true);
 ok("97 Rút Lui hủy sát thương, lượt sau không Trảm");}
// 98 Bùi Bị (chữa skill đợt 3): Giữ Thành + Tuẫn Tiết
{const s=game(["HERO_98","HERO_10","HERO_11","HERO_15"]);
 P(s,2).hand=[card("pay","Miếng Trầu",5,"Diamond")];
 const hp=P(s,1).hp;
 applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
 assert.equal(P(s,1).hp,hp-1);assert.equal(P(s,2).hand.length,0,"Giữ Thành kẻ tấn công bỏ lá");
 ok("98 Giữ Thành thuế lá Trảm");}
{const s=game(["HERO_98","HERO_10","HERO_11","HERO_15"]);
 P(s,2).equipments=[weapon("w2"),card("ar2","Giáp Da",7,"Spade",7,1)];
 P(s,1).hp=1;
 applyDamageToPlayer(s,1,5,"test","NORMAL",false,{attackerSeat:2});
 for(let i=0;i<12 && s.waitingTargetSeat;i++)handleRespondAction(s,s.waitingTargetSeat,false,null);
 assert.equal(P(s,2).equipments.length,0,"Tuẫn Tiết địch bỏ toàn bộ trang bị");
 ok("98 Tuẫn Tiết bỏ toàn bộ trang bị địch");}
// 99 Lê Khôi (chữa skill đợt 6): Nghĩa Binh + Phá Vây
{const s=game(["HERO_99","HERO_10","HERO_11","HERO_15"]);
 applyDamageToPlayer(s,2,1,"test","NORMAL",false,{attackerSeat:4});
 assert.equal(P(s,1).chua35.nghia,1);
 ok("99 Nghĩa Binh đồng minh gây sát thương nhận Nghĩa");}
{const s=game(["HERO_99","HERO_10","HERO_11","HERO_15"]);
 P(s,1).chua35={nghia:2};
 let r=handleUseSkill(s,1,"Phá Vây",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,4).extraSlashLimit,1);
 assert.equal(P(s,4).chua35.phaVayUnlimited,true);
 ok("99 Phá Vây đồng minh thêm Trảm xa");}
// 100 Nguyễn Nhữ Lãm (chữa skill đợt 6): Hộ Tống + Mở Đường
{const s=game(["HERO_100","HERO_10","HERO_11","HERO_15"]);
 let r=handleUseSkill(s,1,"Hộ Tống",4);assert.equal(r.success,true,r.error);
 assert.equal(P(s,1).chua35.hoTongSeat,4);
 const view=sanitizeGameStateForClient(s,2);
 assert.equal(view.players.find(p=>p.seat===1).chua35Public.hoTongSeat,4);
 ok("100 Hộ Tống chọn đồng minh");}
{const s=game(["HERO_100","HERO_10","HERO_11","HERO_15"]);
 handleUseSkill(s,1,"Hộ Tống",4);
 s.turnSeat=3;P(s,3).hand=[slash("s3")];
 assert.ok(handlePlayCard(s,3,"s3",4).error,"địch Trảm người được hộ tống phải bỏ lá");
 ok("100 Hộ Tống thuế Trảm + Mở Đường");}
// hydrate giữ chua35
{const s=game(["HERO_94","HERO_10","HERO_11","HERO_15"]);
 P(s,1).chua35={matVuCard:dodge("hidden1"),nghia:2};
 const h=hydrateGameState(JSON.parse(JSON.stringify(s)),s.roomId);
 assert.equal(h.players.find(p=>p.seat===1).chua35.matVuCard.id,"hidden1");
 ok("hydrate giữ bài úp chua35 qua reconnect");}
console.log(`\nPASS ${pass}/${pass}`);
