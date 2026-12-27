import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, handleEndTurn, handleAIStep, handleAIReaction, sanitizeGameStateForClient, applyDamageToPlayer } from "./functions/game-engine/src/gameEngine.js";

let pass = 0;
const ok = (name) => { pass++; console.log("✅", name); };
// category: 0 BASIC, 1 INSTANT_SCROLL?, check via names below
function card(id, name, subType, suit="Spade", rank=7, category=0){ return {id,name,subType,suit,rank,category}; }
const slash=(id,suit="Spade")=>card(id,"Trảm",1,suit,7,0);
const dodge=(id)=>card(id,"Đỡ",2,"Heart",7,0);
function game(heroes){
  const s=initGame("t6170-"+Math.random(), heroes.map((h,i)=>({seat:i+1,heroId:h,isAI:false})));
  s.phase="PLAY"; s.turnSeat=1; s.slashesUsedThisTurn=0;
  for(const p of s.players){ p.hand=[]; p.equipments=[]; p.judgements=[]; }
  return s;
}
const P=(s,seat)=>s.players.find(p=>p.seat===seat);

// 61 Dã Tượng (chữa skill đợt 4): Voi Chiến + Giẫm Trận
{
  const s=game(["HERO_61","HERO_10","HERO_11","HERO_15"]);
  P(s,2).equipments=[{id:"ar2",name:"Giáp Da",subType:7,category:1,suit:"Spade",rank:7}];
  applyDamageToPlayer(s,2,1,"Trảm","NORMAL",true,{attackerSeat:1});
  assert.equal(P(s,2).equipments.length,0,"Voi Chiến mục tiêu bỏ trang bị");
  let r=handleUseSkill(s,1,"Giẫm Trận",0); assert.equal(r.success,true,r.error);
  s.turnSeat=2; P(s,2).hand=[slash("s2")];
  assert.ok(handlePlayCard(s,2,"s2",4).error,"Giẫm Trận chặn Trảm đồng minh");
  ok("61 Voi Chiến + Giẫm Trận");
}
// 62 Sát Thát + Thuyết Khách
{
  const s=game(["HERO_62","HERO_10","HERO_11","HERO_15"]);
  P(s,1).hand=[card("c1","Đỡ",2,"Heart")]; P(s,2).hand=[slash("e1"),dodge("e2")];
  let r=handleUseSkill(s,1,"Sát Thát",2,null,{}); assert.equal(r.success,true,r.error);
  // Khôi phục lựa chọn: người thật xem bài địch và tự chọn lá đánh dấu.
  assert.equal(s.phase,"AWAIT_SKILL_6170"); assert.equal(s.pendingSkill6170.skill,"SAT_THAT_MARK");
  assert.equal(s.skill6170Prompt.options.length,2);
  r=handleRespondAction(s,1,true,"e1"); assert.equal(r.success,true,r.error);
  assert.equal(s.phase,"PLAY");
  assert.ok(P(s,1).s6170.satThatMark);
  const mark=P(s,1).s6170.satThatMark.cardId;
  s.turnSeat=2; s.phase="PLAY";
  const before=P(s,1).hand.length;
  r=handlePlayCard(s,2,mark, mark==="e1"?1:0);
  // if marked slash -> ThuyetKhach prompt maybe; resolve decline
  if(s.phase==="AWAIT_SKILL_6170") handleRespondAction(s,1,false,null);
  assert.ok(P(s,1).hand.length>=before+2-0, "SatThat draw2");
  ok("62 Sát Thát đánh dấu rút 2");
}
{
  const s=game(["HERO_10","HERO_62","HERO_11","HERO_15"]);
  s.turnSeat=1; P(s,1).hand=[slash("s1")];
  P(s,2).hand=[card("cn1","Dụng Binh Như Thần",13,"Heart",7,2)];
  let r=handlePlayCard(s,1,"s1",2); assert.equal(r.success,true,r.error);
  if(s.phase==="AWAIT_SKILL_6170"){ r=handleRespondAction(s,2,true,"cn1"); assert.equal(r.success,true,r.error); assert.equal(s.phase,"PLAY"); ok("62 Thuyết Khách vô hiệu Trảm"); }
  else { console.log("phase",s.phase); assert.fail("no thuyet khach prompt"); }
}
// 63 Hà Đặc (chữa skill đợt 5): Giữ Ải + Chặn Đường
{
  const s=game(["HERO_63","HERO_10","HERO_11","HERO_15"]);
  s.turnSeat=2; P(s,2).hand=[slash("s2")];
  assert.ok(handlePlayCard(s,2,"s2",4).error,"Giữ Ải địch kề Trảm người khác phải bỏ lá");
  applyDamageToPlayer(s,1,1,"Trảm","NORMAL",true,{attackerSeat:2});
  assert.equal(P(s,2).chua35.pendingNoSlash,true,"Chặn Đường cấm Trảm lượt sau");
  ok("63 Giữ Ải + Chặn Đường");
}
// 64 Lẫn Trại + Thác Binh
{
  const s=game(["HERO_64","HERO_10","HERO_11","HERO_15"]);
  P(s,1).hand=[dodge("c1")];
  let r=handleUseSkill(s,1,"Lẫn Trại",2); assert.equal(r.success,true,r.error);
  assert.equal(P(s,1).s6170.lanTrai.targetSeat,2);
  ok("64 Lẫn Trại đặt hiệu ứng");
}
// 65 Hàm Tử
{
  const s=game(["HERO_65","HERO_10","HERO_11","HERO_15"]);
  P(s,1).hand=[slash("trap")];
  let r=handleUseSkill(s,1,"Hàm Tử",0); assert.equal(r.success,true,r.error);
  assert.ok(P(s,1).s6170.hamTu);
  s.turnSeat=2; P(s,2).hand=[card("ex1","Dụng Binh Như Thần",13,"Heart",7,2)];
  r=handlePlayCard(s,2,"ex1",0);
  if(s.phase==="AWAIT_SKILL_6170" && s.pendingSkill6170.skill==="HAM_TU"){
    r=handleRespondAction(s,1,true,null);
    assert.equal(s.phase,"AWAIT_SLASH_DEFENSE"); assert.equal(s.waitingTargetSeat,2);
    handleRespondAction(s,2,false,null);
    ok("65 Hàm Tử phục binh + tiếp tục lá gốc");
  } else { console.log("hamtu phase",s.phase,s.pendingSkill6170); assert.fail("no hamtu"); }
}
// 66 Trần Thì Kiến (chữa skill đợt 4): Giữ Sổ + Đối Chiếu
{
  const s=game(["HERO_66","HERO_10","HERO_11","HERO_15"]);
  P(s,2).hand=[slash("seen"),card("o1","Miếng Trầu",5,"Heart")];
  P(s,1).chua35={seenSeat:2,seenCardId:"seen"};
  s.turnSeat=2;
  assert.ok(handlePlayCard(s,2,"seen",1).error,"Đối Chiếu hủy lá đã ghi");
  assert.equal(P(s,2).hand.length,0,"địch bỏ thêm 1 lá");
  ok("66 Giữ Sổ + Đối Chiếu");
}
// 67 Truyền Đạo + Thất Trảm
{
  const s=game(["HERO_67","HERO_10","HERO_11","HERO_15"]);
  P(s,1).hand=[dodge("book1")];
  let r=handleUseSkill(s,1,"Truyền Đạo",4); assert.equal(r.success,true,r.error);
  assert.equal(P(s,1).s6170.truyenDaoBook.allySeat,4);
  s.turnSeat=2; P(s,2).hand=[slash("s1")]; P(s,2).equipments=[{id:"w1",name:"Trường Đao",subType:6,category:1,suit:"Spade",rank:7,range:3}];
  r=handlePlayCard(s,2,"s1",4);
  assert.equal(s.phase,"AWAIT_SLASH_DEFENSE");
  r=handleRespondAction(s,4,true,"TRUYEN_DAO"); assert.equal(r.success,true,r.error);
  assert.equal(s.phase,"PLAY");
  ok("67 Truyền Đạo Sách làm Đỡ");
}
// 68 Trương Hán Siêu (chữa skill đợt 5): Bạch Đằng + Thơ Phú
{
  const s=game(["HERO_68","HERO_10","HERO_11","HERO_15"]);
  P(s,1).hand=[card("t1","Miếng Trầu",5,"Heart"),card("t2","Miếng Trầu",5,"Diamond")];
  let r=handleUseSkill(s,1,"Thơ Phú",4); assert.equal(r.success,true,r.error);
  assert.equal(P(s,4).chua35.handBonus,1,"Thơ Phú trữ bài +1");
  s.turnSeat=2; P(s,2).hand=[{id:"h2",name:"Ngựa Chiến",subType:8,category:1,suit:"Spade",rank:7,distMod:-1}];
  r=handlePlayCard(s,2,"h2",0); assert.equal(r.success,true,r.error);
  assert.equal(P(s,2).equipments.length,0,"Bạch Đằng hủy ngựa địch");
  ok("68 Bạch Đằng + Thơ Phú");
}
// 69 Mạc Đĩnh Chi (chữa skill đợt 5): Sứ Bộ + Đối Đáp
{
  const s=game(["HERO_69","HERO_10","HERO_11","HERO_15"]);
  P(s,2).hand=[slash("seen2"),card("o2","Miếng Trầu",5,"Heart")];
  let r=handleUseSkill(s,1,"Sứ Bộ",2); assert.equal(r.success,true,r.error);
  assert.equal(P(s,1).chua35.seenSeat,2);
  const seenId=P(s,1).chua35.seenCardId;
  P(s,1).hand=[card("cost","Miếng Trầu",5,"Spade"),card("cost2","Miếng Trầu",5,"Spade")];
  s.turnSeat=2;
  assert.ok(handlePlayCard(s,2,seenId,1).error,"Đối Đáp hủy lá đã xem");
  ok("69 Sứ Bộ + Đối Đáp");
}
// 70 Chiêu Dụ + Sứ Giả
{
  const s=game(["HERO_70","HERO_10","HERO_11","HERO_15"]);
  P(s,1).hand=[dodge("c1")];
  let r=handleUseSkill(s,1,"Chiêu Dụ",2); assert.equal(r.success,true,r.error);
  assert.equal(P(s,1).s6170.chieuDu.targetSeat,2);
  ok("70 Chiêu Dụ đặt hiệu ứng");
}
// sanitize hides (Sứ Bộ lá đã xem chỉ chủ thấy)
{
  const s=game(["HERO_69","HERO_10","HERO_11","HERO_15"]);
  P(s,2).hand=[slash("seen3")];
  handleUseSkill(s,1,"Sứ Bộ",2);
  const view=sanitizeGameStateForClient(s,2);
  const p1=view.players.find(p=>p.seat===1);
  assert.equal(p1.chua35Public.seenCardId,"");
  ok("sanitize ẩn lá đã xem");
}
// AI no hang: full AI game 61-64
{
  const s=initGame("ai6170",[61,62,63,64].map((n,i)=>({seat:i+1,heroId:"HERO_"+n,isAI:true})));
  let steps=0;
  while(s.status!=="FINISHED" && steps<400){
    steps++;
    if(s.phase==="PLAY"){ const r=handleAIStep(s,s.turnSeat); if(r?.error){ handleEndTurn(s,s.turnSeat); } }
    else { const w=s.waitingTargetSeat; if(!w) break; const r=handleAIReaction(s,w); if(r?.error) break; }
  }
  console.log("AI steps",steps,"status",s.status,"phase",s.phase);
  ok("AI 61-64 không treo");
}
console.log(`PASS ${pass}`);
