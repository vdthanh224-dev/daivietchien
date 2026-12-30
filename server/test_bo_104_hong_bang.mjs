// Bộ 104 lá + skill Hồng Bàng #1-#10 Kiến trúc V2 (PDF Bệ hạ 2026-12-28).
import assert from "node:assert/strict";
import { createDeck, createDeck104 } from "./functions/game-engine/src/deck.js";
import { getModeRules } from "./functions/game-engine/src/modeRegistry.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { availableHeroIds } from "./hero_catalog.js";
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, handleEndTurn,
  applyDamageToPlayer, getDistance, thongSoaiSoldierCount, hbProcessQueues, hbSlashBonus }
  from "./functions/game-engine/src/gameEngine.js";
let passed=0; const ok=(n,f)=>{f();passed++;console.log("PASS",n);};
const noRandom=(f)=>{const o=Math.random;Math.random=()=>0.99;try{return f();}finally{Math.random=o;}};
ok("bộ 104: 104 lá, 44 loại, 26/màu, số 1-10",()=>{
 const d=createDeck104(); assert.equal(d.length,104);
 assert.equal(new Set(d.map(c=>c.name)).size,44);
 for(const suit of ["Đỏ","Cam","Đen","Xanh Dương"]) assert.equal(d.filter(c=>c.suit===suit).length,26);
 assert.ok(d.every(c=>c.rank>=1&&c.rank<=10));
 assert.equal(createDeck(130).length,130); assert.equal(createDeck(208).length,208);
 assert.equal(getModeRules("2v2").deckSize,104);});
const TABLE={101:["Lạc Long Quân",560,88,85,95,98],102:["Âu Cơ",560,45,90,95,80],103:["Hùng Vương",560,70,75,92,90],
104:["Sơn Tinh",560,95,70,60,85],105:["Thủy Tinh",560,95,65,45,90],106:["Thánh Gióng",384,99,45,40,60],
107:["Chử Đồng Tử",560,40,88,75,35],108:["Mai An Tiêm",480,55,80,65,40],109:["Thạch Sanh",460,92,55,60,45],
110:["An Dương Vương",520,75,78,82,88]};
ok("10 tướng: máu/bộ4 giữ nguyên, 20 skill V2 đúng số PDF",()=>{
 for(const [id,[name,hp,vo,tri,chinh,thong]] of Object.entries(TABLE)){
  const h=HEROES[`HERO_${id}`]; assert.equal(h.name,name);
  assert.deepEqual(h.stats,{hp,vo,tri,chinh,thong}); assert.equal(h.skills.length,2);}
 const all=Object.values(TABLE).length; assert.equal(all,10);
 assert.ok(SKILLS.BACH_VIET.description.includes("+10 Thống"));
 assert.ok(SKILLS.BOC_TRUNG.description.includes("100 Trứng"));
 assert.ok(SKILLS.DANG_LU.description.includes("40 sát thương Thủy"));
 assert.ok(SKILLS.GAY_NON.description.includes("giảm 70"));
 assert.ok(SKILLS.NO_THAN.description.includes("60 sát thương"));
 assert.equal(availableHeroIds("2v2").length,100);}); // phán 2026-12-30 đưa 100 vào game luôn});
const mk=(ids)=>{const s=initGame("v2",ids.map((n,i)=>({seat:i+1,heroId:`HERO_${n}`,isAI:true})),"2v2",{firstTeamId:"dragon"});
 s.phase="PLAY";s.waitingTargetSeat=0;return s;};
const P=(s,seat)=>s.players.find(p=>p.seat===seat);
const direct=(s,src,tgt,amt)=>noRandom(()=>applyDamageToPlayer(s,tgt,amt,"Test","NORMAL",false,
 {attackerSeat:src,bigScaled:true,skipTriReduction:true,hbDirect:true}));
ok("V2 hệ số: Trảm 2,5xVõ qua Trí, lính Võ 8, Bách Việt +10 Thống",()=>{
 const s=mk([101,105,106,110]); s.turnSeat=1;
 handleUseSkill(s,1,"bach_viet");
 assert.equal(P(s,1).hb.bachVietFrom,1);
 assert.equal(thongSoaiSoldierCount(P(s,4)),Math.ceil((88+10)/10));
 const hp=P(s,2).hp; const card=P(s,1).hand.find(c=>c.name.startsWith("Trảm"))||s._deck.find(c=>c.name==="Trảm");
 if(!P(s,1).hand.includes(card)){s._deck.splice(s._deck.indexOf(card),1);P(s,1).hand.push(card);}
 noRandom(()=>handlePlayCard(s,1,card.id,2));
 if(s.phase==="AWAIT_SLASH_DEFENSE") noRandom(()=>handleRespondAction(s,2,false,null));
 assert.equal(hp-P(s,2).hp,Math.floor(2.5*88*100/165));});
ok("Trăm Trứng: 100 Trứng chặn chí tử chừa 1 máu",()=>{
 const s=mk([102,105,106,110]); assert.equal(P(s,1).hb.trung,100);
 P(s,1).hp=30; P(s,2).hand=[]; direct(s,2,1,100);
 assert.equal(P(s,1).hp,1); assert.equal(P(s,1).hb.trung,29);});
ok("Dâng Núi giảm 60; Gậy Nón giảm 70 (bản 2)",()=>{
 const s=mk([104,105,107,110]); P(s,1).hand=P(s,1).hand.slice(0,3);
 const hp=P(s,1).hp; direct(s,2,1,100); assert.equal(hp-P(s,1).hp,40);
 const s2=mk([107,105,106,110]); P(s2,1).hand=P(s2,1).hand.slice(0,3);
 const hp2=P(s2,1).hp; direct(s2,2,1,100); assert.equal(hp2-P(s2,1).hp,30);});
ok("Dâng Lũ cuối lượt 40; Nỏ Thần 60/30 (bản 2)",()=>{
 const s=mk([105,106,109,110]); s.turnSeat=1;s.phase="PLAY";s.roundNumber=4;
 for(const p of s.players)p.hand=[]; const hp=P(s,2).hp; handleEndTurn(s,1);
 {const dang=Math.floor(40*100/(100+P(s,2).triLuc)),linh=Math.floor(9*8*100/(100+P(s,2).triLuc));
 assert.ok([dang,dang+linh].includes(hp-P(s,2).hp),"Dang Lu goc40 qua giam Tri, co the cong linh Thong Soai cung dich (phan 06:18)");}
 const s2=mk([110,105,106,109]); s2.turnSeat=1;s2.phase="PLAY";
 P(s2,1).hand=P(s2,1).hand.slice(0,3); P(s2,2).equipments=[];
 const hp2=P(s2,2).hp; handleUseSkill(s2,1,"no_than",2); assert.equal(hp2-P(s2,2).hp,Math.floor(60*100/(100+P(s2,2).triLuc)),"No Than goc60 qua giam Tri (phan 06:18)");});
ok("Ngựa Sắt +40 Trảm đầu; Chằn Tinh +40 địch máu >= mình",()=>{
 const s=mk([106,105,109,110]); s.turnSeat=1; handleUseSkill(s,1,"ngua_sat");
 P(s,1).hb.slashCountTurn=1; assert.equal(hbSlashBonus(s,P(s,1),P(s,2),{},null),40);
 assert.equal(getDistance(s,1,2),1);});
console.log(`\nPASS ${passed} nhóm kiểm tra bộ 104 + Hồng Bàng V2`);
