// Đợt Cận Đại 2/3 thẻ #3: nối danh tính 132-139, mở cả 100, engine 16 skill.
// Chạy: node server/test_can_dai_132_139.mjs
import assert from "node:assert/strict";
import { pool100HeroIds, availableHeroIds, candidateIdsForSlot, unfinishedModesForHero, MAX_HERO_ID } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { heroStatsById } from "./hero_stats_100.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { ENGINE_SKILL_IDS } from "./engine_skill_ids.js";
import { normalizeGachaMember, gachaDrawHero } from "./gacha_store.js";
import { initGame, applyDamageToPlayer, hbSlashBonus, handleEndTurn, handleUseSkill, tickGameState } from "./functions/game-engine/src/gameEngine.js";

assert.equal(MAX_HERO_ID, 148);
assert.equal(pool100HeroIds().length, 100, "catalog sau Can Dai 3/3 100");
assert.equal(availableHeroIds("2v2").length, 100, "khả dụng Gốc mở cả 100 (48-52)");
const batch = [[84,132],[85,133],[86,134],[87,135],[88,136],[89,137],[90,138],[91,139]];
const names = ["Ngô Văn Sở","Nguyễn Ánh","Nguyễn Du","Nguyễn Công Trứ","Cao Bá Quát","Trương Định","Nguyễn Trung Trực","Nguyễn Tri Phương"];
const skillNames = ["Giữ Thăng Long","Lui Binh","Gia Long Đế","Thống Nhất","Truyện Kiều","Đoạn Trường","Kim Sơn","Ngất Ngưởng","Mỹ Lương","Chữ Thánh","Bình Tây","Gò Công","Đốt Tàu","Nhật Tảo","Giữ Đà Nẵng","Thành Hà Nội"];
batch.forEach(([poolIndex, heroId], i) => {
  const e = HERO_POOL_100.find(x => x.poolIndex === poolIndex);
  assert.equal(e.heroId, heroId, e.name); assert.equal(e.name, names[i]);
  assert.deepEqual(unfinishedModesForHero(heroId), [], e.name);
  const st = heroStatsById(heroId);
  assert.deepEqual([st.hp,st.vo,st.tri,st.chinh,st.thong], [e.hp,e.vo,e.tri,e.chinh,e.thong], e.name+" stats");
  assert.deepEqual(HEROES[`HERO_${heroId}`].stats, {hp:e.hp,vo:e.vo,tri:e.tri,chinh:e.chinh,thong:e.thong}, e.name+" heroes stats");
  assert.equal(HEROES[`HERO_${heroId}`].skills.length, 2, e.name+" đủ 2 skill");
  HEROES[`HERO_${heroId}`].skills.forEach((sk, j) => {
    assert.equal(SKILLS[sk]?.name, skillNames[i*2+j], sk+" đúng tên tài liệu");
    assert.ok(SKILLS[sk]?.description?.length > 20, sk+" có mô tả");
    assert.ok(ENGINE_SKILL_IDS.has(sk), sk+" có engine");
  });
});
const cand = [132,136,139,101];
assert.deepEqual(candidateIdsForSlot({isAdmin:true,candidateHeroIds:cand},"2v2"), cand, "admin candidate có 132-139");
assert.deepEqual(candidateIdsForSlot({isAdmin:false,candidateHeroIds:cand},"2v2"), cand, "người thường candidate qua cả (mở 100)");

// Di trú mảnh 1084-1091 -> 132-139 bảo toàn, chạy lại không đôi.
const shards = { 132: 1 }; for (const [pi] of batch) shards[1000+pi] = 2;
const m = { tickets:0, shards, shardLocks:{}, ownedHeroes:[] };
const totalBefore = Object.values(shards).reduce((a,b)=>a+b,0);
normalizeGachaMember(m);
assert.equal(Object.values(m.shards).reduce((a,b)=>a+b,0), totalBefore, "bảo toàn tổng");
assert.equal(m.shards[132], 3); assert.equal(m.shards[139], 2);
const snap = JSON.stringify(m.shards); normalizeGachaMember(m);
assert.equal(JSON.stringify(m.shards), snap, "chạy lại không đôi");
let bank = 0; for (let i=0;i<100;i++) if (gachaDrawHero(()=>(i+0.5)/100) > 1000) bank++;
assert.equal(bank, 0, "ô ngân hàng sau Can Dai 3/3 0");

// Engine trận thật 2v2 (ghế1+4 một đội, ghế2+3 một đội).
function game(ids) {
  const s = initGame("cd2-"+Math.random(), ids.map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; }
  return s;
}
const P = (s,seat) => s.players.find(p=>p.seat===seat);
const card = (id,suit="Spade") => ({id,name:"Trảm",subType:0,suit,rank:7,category:0});
const weapon = (id) => ({id,name:"Kiếm",subType:6,suit:"Spade",rank:7,category:2});
{ // Giữ Thăng Long: Thành đầu trận giảm 20; Lui Binh chí tử bỏ Thành hồi 80 rút 2, 1 lần/trận
  const s = game([132,101,102,103]);
  assert.equal(P(s,1).hb.thanh, true, "Thành đầu trận");
  const hp1 = P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1-80, "Thành giảm 20");
  P(s,1).hp = 50;
  applyDamageToPlayer(s,1,200,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hb.thanh, false, "Lui Binh bỏ Thành");
  assert.equal(P(s,1).hp, 130, "hủy chí tử + hồi 80, không trần hồi/vòng");
  assert.equal(P(s,1).hand.length, 2, "rút 2 lá");
  assert.ok(s.actionHistory.some(a=>a.type==="HB_LUI_BINH"));
}
{ // Gia Long Đế đầu lượt (init): người có vũ khí rút1 bỏ1, +10 lính/người; Thống Nhất địch chết hồi 50 +15 lính
  const s0 = initGame("cd2-gld",[133,101,102,103].map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  assert.ok(s0.actionHistory.some(a=>a.type==="HB_GIA_LONG_DE") || P(s0,1).soldiersTemp>=0, "Gia Long Đế kiểm ở lượt sau nếu init chưa có vũ khí");
  const s = game([133,101,102,103]);
  P(s,2).equipments=[weapon("w2")]; P(s,3).equipments=[weapon("w3")];
  P(s,2).hand=[card("a")]; P(s,3).hand=[card("b")];
  s.turnSeat = 4; handleEndTurn(s,4); // chuyển lượt về ghế1 -> đầu lượt Nguyễn Ánh
  assert.ok(s.actionHistory.some(a=>a.type==="HB_GIA_LONG_DE"), "Gia Long Đế đầu lượt");
  assert.ok(P(s,1).soldiersTemp >= 20, "+10 lính mỗi người có vũ khí");
  const s2 = game([133,101,102,103]); P(s2,1).hp = 300; P(s2,2).hp = 50;
  const tempBefore = P(s2,1).soldiersTemp || 0;
  applyDamageToPlayer(s2,2,200,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_THONG_NHAT"), "Thống Nhất khi địch bị hạ");
  assert.equal(P(s2,1).hp, 350, "hồi 50");
  assert.equal((P(s2,1).soldiersTemp||0), tempBefore+15, "+15 binh lính");
}
{ // Truyện Kiều đầu lượt lấy 1/3 lá; Đoạn Trường bỏ 2 hồi 60 cho người vừa gây sát thương sắp chết
  const s0 = initGame("cd2-tk",[134,101,102,103].map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  assert.ok(s0.actionHistory.some(a=>a.type==="HB_TRUYEN_KIEU"), "Truyện Kiều đầu lượt");
  const s = game([134,101,102,103]);
  P(s,1).hand=[card("a"),card("b"),card("c")];
  applyDamageToPlayer(s,3,50,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true}); // ghế2 vừa gây sát thương
  P(s,2).hp = 100;
  applyDamageToPlayer(s,2,130,"Trảm","NORMAL",true,{attackerSeat:4,bigScaled:true,skipTriReduction:true});
  assert.ok(s.actionHistory.some(a=>a.type==="HB_DOAN_TRUONG"), "Đoạn Trường kích hoạt");
  assert.equal(P(s,2).hp, 30, "100+60-130 sống sót");
  assert.equal(P(s,1).hand.length, 1, "bỏ 2 lá");
}
{ // Kim Sơn đặt Ruộng Mới cùng màu phán xét, cuối lượt rút 1; Ngất Ngưởng bị bỏ bài ngoài lượt rút 1
  const s = game([135,101,102,103]);
  s.hbLastJudgementColor = "BLACK";
  P(s,2).hand=[card("a","Spade")]; P(s,3).hand=[card("b","Heart")]; P(s,4).hand=[card("c","Spade")];
  s.turnSeat = 4; handleEndTurn(s,4); // đầu lượt ghế1 đặt Ruộng Mới
  assert.equal(P(s,2).hb.ruongMoiFrom, 1, "Ruộng Mới người cùng màu Đen");
  assert.ok(!P(s,3).hb.ruongMoiFrom, "khác màu không đặt");
  const hand2 = P(s,2).hand.length;
  s.phase="PLAY"; s.turnSeat=1; handleEndTurn(s,1);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_KIM_SON_HARVEST"), "Kim Sơn cuối lượt");
  assert.ok(P(s,2).hand.length >= hand2+1, "chủ Ruộng Mới rút 1 (cộng rút đầu lượt của ghế2)");
  assert.ok(!P(s,2).hb.ruongMoiFrom, "bỏ hiệu ứng");
  const s2 = game([135,101,102,103]);
  P(s2,1).hand=[card("x"),card("y")]; P(s2,1).hb.ngatSeen = 2; s2.turnSeat = 2;
  P(s2,1).hand.splice(0,1); // bị bỏ 1 lá ngoài lượt
  tickGameState(s2);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_NGAT_NGUONG"), "Ngất Ngưởng rút khi bị bỏ bài");
  assert.equal(P(s2,1).hand.length, 2, "rút bù 1 lá");
}
{ // Mỹ Lương bỏ 1 ép địch bỏ 1/mất 30; Chữ Thánh có handler thêm mục tiêu
  const s = game([136,101,102,103]);
  P(s,1).hand=[card("a"),card("b")]; P(s,2).hand=[card("c")];
  const r = handleUseSkill(s,1,"my_luong",2);
  assert.ok(!r.error, JSON.stringify(r.error||""));
  assert.equal(P(s,2).hand.length, 0, "địch bỏ 1 lá");
  const s2 = game([136,101,102,103]);
  P(s2,1).hand=[card("a")]; const hp2=P(s2,2).hp;
  handleUseSkill(s2,1,"Mỹ Lương",2);
  assert.ok(P(s2,2).hp < hp2, "địch không bài mất 30 máu");
  assert.ok(SKILLS.CHU_THANH.description.includes("thêm một mục tiêu"));
}
{ // Bình Tây +30 vào địch có trang bị, trúng bỏ trang bị; Gò Công dưới nửa máu lính đánh 2 địch
  const s = game([137,101,102,103]);
  P(s,2).equipments=[weapon("w")];
  assert.equal(hbSlashBonus(s,P(s,1),P(s,2),{},null), 30, "Bình Tây +30");
  applyDamageToPlayer(s,2,50,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,2).equipments.length, 0, "địch bỏ 1 trang bị");
  const s2 = game([137,101,102,103]);
  P(s2,1).hp = 200; P(s2,2).hp=400; P(s2,3).hp=400;
  handleEndTurn(s2,1);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_GO_CONG"), "Gò Công kích hoạt");
  assert.ok(P(s2,2).hp < 400 && P(s2,3).hp < 400, "lính đánh cả hai địch");
}
{ // Đốt Tàu bỏ lá Đỏ 60 + hủy trang bị; Nhật Tảo trúng khóa trang bị lượt sau
  const s = game([138,101,102,103]);
  P(s,1).hand=[card("r","Heart"),card("b")]; P(s,2).equipments=[weapon("w")];
  const hp2=P(s,2).hp;
  const r = handleUseSkill(s,1,"dot_tau",2);
  assert.ok(!r.error, JSON.stringify(r.error||""));
  assert.equal(P(s,2).hp, hp2-Math.floor(60*100/(100+P(s,2).triLuc)), "Đốt Tàu gốc60 qua giảm Trí (phán 06:18)");
  assert.equal(P(s,2).equipments.length, 0, "hủy 1 trang bị");
  assert.ok(!P(s,1).hand.some(c=>c.id==="r"), "bỏ lá Đỏ");
  const s2 = game([138,101,102,103]);
  applyDamageToPlayer(s2,2,50,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s2,2).hb.nhatTaoFrom, 1, "Nhật Tảo khóa trang bị");
}
{ // Giữ Đà Nẵng địch bỏ thêm 1/không bỏ Trảm mất tác dụng; Thành Hà Nội chí tử phản 80, 1 lần/trận
  const s = game([139,101,102,103]);
  const hp1=P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1, "không bỏ thêm lá Trảm mất tác dụng");
  P(s,2).hand=[card("x")];
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1-100, "bỏ thêm 1 lá Trảm trúng");
  assert.ok(!P(s,2).hand.some(c=>c.id==="x"), "kẻ Trảm đã bỏ lá x");
  const s2 = game([139,101,102,103]);
  P(s2,1).hp=50; P(s2,2).hand=[card("x")]; const hp2=P(s2,2).hp;
  applyDamageToPlayer(s2,1,200,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_THANH_HA_NOI"), "Thành Hà Nội phản kích");
  assert.equal(P(s2,2).hp, hp2-Math.floor(80*100/(100+P(s2,2).triLuc)), "Thành Hà Nội gốc80 qua giảm Trí (phán 06:18)");
}
console.log("PASS can dai 132-139: catalog 100, kha dung 100, o ngan hang 0, engine 16 skill");
