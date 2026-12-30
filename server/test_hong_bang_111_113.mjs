// Đợt Hồng Bàng 3 thẻ #3: nối danh tính 111-113, mở cả 100, engine 6 skill.
// Chạy: node server/test_hong_bang_111_113.mjs
import assert from "node:assert/strict";
import { pool100HeroIds, availableHeroIds, candidateIdsForSlot, unfinishedModesForHero, MAX_HERO_ID } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { heroStatsById } from "./hero_stats_100.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { ENGINE_SKILL_IDS } from "./engine_skill_ids.js";
import { normalizeGachaMember, gachaDrawHero } from "./gacha_store.js";
import { initGame, handleUseSkill, applyDamageToPlayer, hbSlashBonus } from "./functions/game-engine/src/gameEngine.js";

assert.equal(MAX_HERO_ID, 148);
assert.equal(pool100HeroIds().length, 100, "catalog sau Can Dai 3/3 100");
assert.equal(availableHeroIds("2v2").length, 100, "khả dụng Gốc mở cả 100 (48-52)");
for (const [poolIndex, heroId, name] of [[12,111,"Mỵ Châu"],[13,112,"Trưng Trắc"],[14,113,"Trưng Nhị"]]) {
  const e = HERO_POOL_100.find(x => x.poolIndex === poolIndex);
  assert.equal(e.heroId, heroId); assert.equal(e.name, name);
  assert.deepEqual(unfinishedModesForHero(heroId), []);
  const st = heroStatsById(heroId);
  assert.deepEqual([st.hp,st.vo,st.tri,st.chinh,st.thong], [e.hp,e.vo,e.tri,e.chinh,e.thong], name+" stats khớp pool");
  assert.deepEqual(HEROES[`HERO_${heroId}`].stats, {hp:e.hp,vo:e.vo,tri:e.tri,chinh:e.chinh,thong:e.thong});
  for (const sk of HEROES[`HERO_${heroId}`].skills) {
    assert.ok(SKILLS[sk]?.name && SKILLS[sk]?.description, sk);
    assert.ok(ENGINE_SKILL_IDS.has(sk), sk+" có engine");
  }
}
const cand = [111,112,113,101];
assert.deepEqual(candidateIdsForSlot({isAdmin:true,candidateHeroIds:cand},"2v2"), cand, "admin candidate có 111-113");
assert.deepEqual(candidateIdsForSlot({isAdmin:false,candidateHeroIds:cand},"2v2"), cand, "người thường candidate qua cả (mở 100)");

// Di trú mảnh ngân hàng đợt này + chạy lại không đôi.
const m = { tickets:0, shards:{1012:5,1013:10,1014:3,111:2}, shardLocks:{}, ownedHeroes:[] };
normalizeGachaMember(m);
assert.deepEqual([m.shards[111],m.shards[112],m.shards[113]], [7,10,3]);
assert.equal(m.shards[1012]+m.shards[1013]+m.shards[1014] || 0, 0);
const snap = JSON.stringify(m.shards); normalizeGachaMember(m);
assert.equal(JSON.stringify(m.shards), snap, "di trú chạy lại không đôi");
let bank = 0; for (let i=0;i<100;i++) if (gachaDrawHero(()=>(i+0.5)/100) > 1000) bank++;
assert.equal(bank, 0, "ô ngân hàng sau Can Dai 3/3 0");

// Engine: trận thật initGame 2v2 (ghế1+4 một đội, ghế2+3 một đội).
function game() {
  const s = initGame("hb3-"+Math.random(), [111,112,113,101].map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; }
  return s;
}
const P = (s,seat) => s.players.find(p=>p.seat===seat);
const card = (id) => ({id,name:"Trảm",subType:0,suit:"Spade",rank:7,category:0});
{ // Mất Nỏ: token đầu trận, bắn 70 trực tiếp, trữ bài -1, dùng lại bị chặn
  const s = game(); assert.equal(P(s,1).hb.matNoToken, true);
  const hp4 = P(s,4).hp;
  const r = handleUseSkill(s, 1, "Mất Nỏ", 4);
  assert.ok(!r.error, JSON.stringify(r));
  assert.equal(P(s,4).hp, hp4-Math.floor(70*100/(100+P(s,4).triLuc)), "Mất Nỏ gốc70 qua giảm Trí (phán 06:18)"); assert.equal(P(s,1).hb.matNoHandPenalty, true);
  assert.ok(handleUseSkill(s, 1, "Mất Nỏ", 4).error, "hết token chặn");
}
{ // Lông Ngỗng: bị Trảm trúng đánh dấu, người khác Trảm kẻ dấu +30
  const s = game();
  applyDamageToPlayer(s, 1, 50, "Trảm", "NORMAL", true, {attackerSeat:2, bigScaled:true});
  assert.equal(P(s,2).hb.longNgongFrom, 1);
  assert.equal(hbSlashBonus(s, P(s,4), P(s,2), {}, null), 30);
  assert.equal(hbSlashBonus(s, P(s,1), P(s,2), {}, null), 0, "chính Mỵ Châu không hưởng dấu");
}
{ // Hát Môn: chặn chí tử đồng đội, bỏ 2 lá, cả hai 80 máu, bỏ trang bị
  const s = game(); P(s,2).hand = [card("a"),card("b"),card("c")];
  P(s,3).hp = 50; P(s,3).equipments = [{id:"eq1",name:"Giáp",subType:7,category:1}];
  applyDamageToPlayer(s, 3, 200, "Trảm", "NORMAL", true, {attackerSeat:1, bigScaled:true, skipTriReduction:true});
  assert.equal(P(s,3).hp, 80); assert.equal(P(s,2).hp, 80);
  assert.equal(P(s,2).hand.length, 1); assert.equal(P(s,3).equipments.length, 0);
}
{ // Trưng Vương + Cẩm Khê chủ động; Song Trưng đánh bồi
  const s = game(); s.turnSeat = 2; P(s,2).hb.lastAttackerSeat = 3;
  assert.ok(!handleUseSkill(s, 2, "Trưng Vương", 0).error);
  assert.equal(P(s,3).hb.khoiNghiaFrom, 2);
  s.turnSeat = 3; assert.ok(!handleUseSkill(s, 3, "Cẩm Khê", 0).error);
  assert.equal(P(s,3).hb.camKhe, true);
  // Địch không lá Trảm vào Cẩm Khê: sát thương mất tác dụng (Hát Môn không cứu vì không chí tử)
  const hp3 = P(s,3).hp;
  applyDamageToPlayer(s, 3, 50, "Trảm", "NORMAL", true, {attackerSeat:1, bigScaled:true, skipTriReduction:true});
  assert.equal(P(s,3).hp, hp3, "Cẩm Khê chặn khi kẻ Trảm không lá");
  // Song Trưng: ghế2 Trảm ghế4 (địch của Trưng Nhị ghế3), bà bỏ 1 lá +40
  const s2 = game(); P(s2,3).hand = [card("x")]; const hp4 = P(s2,4).hp;
  applyDamageToPlayer(s2, 4, 50, "Trảm", "NORMAL", true, {attackerSeat:2, bigScaled:true, skipTriReduction:true});
  assert.equal(P(s2,4).hp, hp4-50-Math.floor(40*100/(100+P(s2,4).triLuc)), "50 Trảm (fixture skipTri) + Song Trưng gốc40 qua giảm Trí (phán 06:18)");
  assert.equal(P(s2,3).hand.length, 0);
}
console.log("PASS hong bang 111-113: catalog 100, kha dung 100, o ngan hang 0, engine 6 skill");
