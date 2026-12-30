// Đợt Thăng Long 10 thẻ #3: nối danh tính 114-123, mở cả 100, engine 20 skill.
// Chạy: node server/test_thang_long_114_123.mjs
import assert from "node:assert/strict";
import { pool100HeroIds, availableHeroIds, candidateIdsForSlot, unfinishedModesForHero, MAX_HERO_ID } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { heroStatsById } from "./hero_stats_100.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { ENGINE_SKILL_IDS } from "./engine_skill_ids.js";
import { normalizeGachaMember, gachaDrawHero } from "./gacha_store.js";
import { initGame, handleUseSkill, applyDamageToPlayer, hbSlashBonus, drawCards } from "./functions/game-engine/src/gameEngine.js";

assert.equal(MAX_HERO_ID, 148);
assert.equal(pool100HeroIds().length, 100, "catalog sau Can Dai 3/3 100");
assert.equal(availableHeroIds("2v2").length, 100, "khả dụng Gốc mở cả 100 (48-52)");
const batch = [[35,114],[36,115],[37,116],[38,117],[39,118],[40,119],[41,120],[42,121],[43,122],[44,123]];
for (const [poolIndex, heroId] of batch) {
  const e = HERO_POOL_100.find(x => x.poolIndex === poolIndex);
  assert.equal(e.heroId, heroId, e.name);
  assert.deepEqual(unfinishedModesForHero(heroId), [], e.name);
  const st = heroStatsById(heroId);
  assert.deepEqual([st.hp,st.vo,st.tri,st.chinh,st.thong], [e.hp,e.vo,e.tri,e.chinh,e.thong], e.name+" stats");
  assert.equal(HEROES[`HERO_${heroId}`].skills.length, 2, e.name+" đủ 2 skill");
  for (const sk of HEROES[`HERO_${heroId}`].skills) {
    assert.ok(SKILLS[sk]?.name && SKILLS[sk]?.description, sk);
    assert.ok(ENGINE_SKILL_IDS.has(sk), sk+" có engine");
  }
}
const cand = [114,118,123,101];
assert.deepEqual(candidateIdsForSlot({isAdmin:true,candidateHeroIds:cand},"2v2"), cand, "admin candidate có 114-123");
assert.deepEqual(candidateIdsForSlot({isAdmin:false,candidateHeroIds:cand},"2v2"), cand, "người thường candidate qua cả (mở 100)");

// Di trú mảnh 1035-1044 -> 114-123 bảo toàn, chạy lại không đôi.
const shards = { 114: 1 }; for (const [pi] of batch) shards[1000+pi] = 2;
const m = { tickets:0, shards, shardLocks:{}, ownedHeroes:[] };
const totalBefore = Object.values(shards).reduce((a,b)=>a+b,0);
normalizeGachaMember(m);
assert.equal(Object.values(m.shards).reduce((a,b)=>a+b,0), totalBefore, "bảo toàn tổng");
assert.equal(m.shards[114], 3); assert.equal(m.shards[123], 2);
const snap = JSON.stringify(m.shards); normalizeGachaMember(m);
assert.equal(JSON.stringify(m.shards), snap, "chạy lại không đôi");
let bank = 0; for (let i=0;i<100;i++) if (gachaDrawHero(()=>(i+0.5)/100) > 1000) bank++;
assert.equal(bank, 0, "ô ngân hàng sau Can Dai 3/3 0");

// Engine trận thật 2v2 (ghế1+4 một đội, ghế2+3 một đội).
function game(ids) {
  const s = initGame("tl10-"+Math.random(), ids.map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; }
  return s;
}
const P = (s,seat) => s.players.find(p=>p.seat===seat);
const card = (id,suit="Spade") => ({id,name:"Trảm",subType:0,suit,rank:7,category:0});
{ // Hồng Đức Luật + Tao Đàn Thi chủ động
  const s = game([114,101,102,103]); P(s,1).hand=[card("a"),card("b")];
  assert.ok(!handleUseSkill(s,1,"Hồng Đức Luật",2).error);
  assert.equal(P(s,2).hb.hongDucFrom, 1);
  const handBefore = P(s,1).hand.length;
  assert.ok(!handleUseSkill(s,1,"Tao Đàn Thi",0).error);
  assert.equal(P(s,1).hand.length, handBefore, "bỏ 1 lấy 1");
}
{ // Đồ Sơn Chài tránh Trảm bằng lá Xanh Dương; Dương Kinh phản kích
  const s = game([118,123,101,102]); P(s,1).hand=[card("blue","Club")];
  const hp1 = P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:3,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1, "Đồ Sơn Chài tránh toàn bộ");
  const hp3 = P(s,3).hp;
  applyDamageToPlayer(s,2,50,"Trảm","NORMAL",true,{attackerSeat:3,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,3).hp, hp3-Math.floor(30*100/(100+P(s,3).triLuc)), "Dương Kinh Giữ phản gốc30 qua giảm Trí (phán 06:18)");
}
{ // Thanh Hóa Căn +60 maxHp đầu trận; Khôi Phục Lê cứu địch gần nhất
  const s = game([120,101,102,103]);
  assert.ok(P(s,2).hb.thanhHoaFrom === 1 || P(s,4).hb.thanhHoaFrom === 1, "căn cứ trong khoảng cách 2");
  P(s,1).hand=[card("a"),card("b")]; P(s,2).hp=50;
  applyDamageToPlayer(s,2,200,"Trảm","NORMAL",true,{attackerSeat:4,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,2).hp, 80, "Khôi Phục Lê còn 80");
}
{ // Chúa Trịnh Đầu +5 lính; Sầm Sơn/Lễ Nhạc cộng Trảm; Thái Tông rút bài
  const s = game([121,123,101,102]); P(s,3).hp=100;
  assert.ok(!handleUseSkill(s,1,"Chúa Trịnh Đầu",3).error);
  assert.equal(P(s,3).hb.chuaTrinhFrom, 1);
  assert.ok(hbSlashBonus(s,P(s,1),P(s,2),{},null) >= 30, "Sầm Sơn Thế cách 1 +30");
  s.turnSeat=2; const h2=P(s,2).hand.length;
  assert.ok(!handleUseSkill(s,2,"Thái Tông Thịnh",3).error);
  assert.equal(P(s,2).hand.length, h2+1);
}
{ // Trạng Lường Tính rút thêm rồi bỏ; Toàn Thư Sử; Thoái Vị Truyền
  const s = game([117,116,118,101]);
  drawCards(s,1,2,true);
  assert.equal(P(s,1).hand.length, 2, "rút 2 +1 -1");
  s.turnSeat=2; P(s,2).hand=[card("x")];
  assert.ok(!handleUseSkill(s,2,"Toàn Thư Sử",0).error);
  assert.equal(P(s,2).hand.length, 1, "bỏ 1 rút 1 trong 3 lá đầu");
  s.turnSeat=3; P(s,3).hand=[card("y"),card("z")]; const hp3=P(s,3).hp; P(s,3).hp=hp3-200;
  assert.ok(!handleUseSkill(s,3,"Thoái Vị Truyền",4).error);
  assert.equal(P(s,3).hand.length, 0); assert.equal(P(s,3).hp, hp3-100, "hồi 100, không trần hồi/vòng");
  assert.ok(handleUseSkill(s,3,"Thoái Vị Truyền",4).error, "1 lần/trận");
}
{ // Đông Kinh Phục chí tử; Chép Sử Thẳng Chính -20
  const s = game([122,116,101,102]); P(s,3).hp=50; const hp1=P(s,1).hp; P(s,1).hp=hp1-200;
  applyDamageToPlayer(s,3,200,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1-120, "Đông Kinh hồi 80, không trần hồi/vòng");
  const s2 = game([116,101,102,103]); P(s2,4).hp=50; const chinh2=P(s2,2).chinhTri;
  applyDamageToPlayer(s2,4,200,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s2,2).chinhTri, chinh2-20, "Chép Sử Thẳng Chính -20");
}
console.log("PASS thang long 114-123: catalog 100, kha dung 100, o ngan hang 0, engine 20 skill");
