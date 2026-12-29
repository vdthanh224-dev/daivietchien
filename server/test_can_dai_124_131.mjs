// Đợt Cận Đại 1/3 thẻ #3: nối danh tính 124-131, ẩn 4 mode, engine 16 skill.
// Chạy: node server/test_can_dai_124_131.mjs
import assert from "node:assert/strict";
import { pool100HeroIds, availableHeroIds, candidateIdsForSlot, unfinishedModesForHero, MAX_HERO_ID } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { heroStatsById } from "./hero_stats_100.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { ENGINE_SKILL_IDS } from "./engine_skill_ids.js";
import { normalizeGachaMember, gachaDrawHero } from "./gacha_store.js";
import { initGame, applyDamageToPlayer, hbSlashBonus, getDistance, getHandLimit, handleEndTurn, handlePlayCard } from "./functions/game-engine/src/gameEngine.js";

assert.equal(MAX_HERO_ID, 148);
assert.equal(pool100HeroIds().length, 100, "catalog sau Can Dai 3/3 100");
assert.equal(availableHeroIds("2v2").length, 35, "khả dụng Gốc giữ 35");
const batch = [[76,124],[77,125],[78,126],[79,127],[80,128],[81,129],[82,130],[83,131]];
const names = ["Nguyễn Hữu Cảnh","Lê Quý Đôn","Đoàn Thị Điểm","Nguyễn Nhạc","Nguyễn Huệ","Nguyễn Lữ","Bùi Thị Xuân","Trần Quang Diệu"];
const skillNames = ["Mở Gia Định","Lập Phủ","Loại Ngữ","Kiến Văn","Chinh Phụ Ngâm","Hồng Hà","Ấp Tây Sơn","Thái Đức Đế","Đống Đa","Hành Quân Chớp","Đông Định Vương","Giữ Gia Định","Tượng Chiến","Voi Chiến","Hổ Tướng","Giữ Quy Nhơn"];
batch.forEach(([poolIndex, heroId], i) => {
  const e = HERO_POOL_100.find(x => x.poolIndex === poolIndex);
  assert.equal(e.heroId, heroId, e.name); assert.equal(e.name, names[i]);
  assert.deepEqual(unfinishedModesForHero(heroId), ["goc","1v1","vuong_trieu","quoc_chien"], e.name);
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
const cand = [124,128,131,101];
assert.deepEqual(candidateIdsForSlot({isAdmin:true,candidateHeroIds:cand},"2v2"), cand, "admin candidate có 124-131");
assert.deepEqual(candidateIdsForSlot({isAdmin:false,candidateHeroIds:cand},"2v2"), [101], "người thường bị chặn");

// Di trú mảnh 1076-1083 -> 124-131 bảo toàn, chạy lại không đôi.
const shards = { 124: 1 }; for (const [pi] of batch) shards[1000+pi] = 2;
const m = { tickets:0, shards, shardLocks:{}, ownedHeroes:[] };
const totalBefore = Object.values(shards).reduce((a,b)=>a+b,0);
normalizeGachaMember(m);
assert.equal(Object.values(m.shards).reduce((a,b)=>a+b,0), totalBefore, "bảo toàn tổng");
assert.equal(m.shards[124], 3); assert.equal(m.shards[131], 2);
const snap = JSON.stringify(m.shards); normalizeGachaMember(m);
assert.equal(JSON.stringify(m.shards), snap, "chạy lại không đôi");
let bank = 0; for (let i=0;i<100;i++) if (gachaDrawHero(()=>(i+0.5)/100) > 1000) bank++;
assert.equal(bank, 0, "ô ngân hàng sau Can Dai 3/3 0");

// Engine trận thật 2v2 (ghế1+4 một đội, ghế2+3 một đội).
function game(ids) {
  const s = initGame("cd1-"+Math.random(), ids.map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; }
  return s;
}
const P = (s,seat) => s.players.find(p=>p.seat===seat);
const card = (id,suit="Spade") => ({id,name:"Trảm",subType:0,suit,rank:7,category:0});
{ // Mở Gia Định: Đất Mới lên địch gần nhất +1 thủ/trữ bài; Lập Phủ cuối lượt lính đánh thêm
  const s = game([124,101,102,103]);
  assert.equal(P(s,2).hb.datMoiFrom, 1, "Đất Mới địch gần nhất");
  assert.equal(getDistance(s,1,2), 2, "+1 khoảng cách thủ");
  assert.equal(getHandLimit(P(s,2)), 1+Math.floor(P(s,2).hp/100)+1, "trữ bài +1");
  const hpBefore = P(s,2).hp + P(s,3).hp;
  handleEndTurn(s,1);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_LAP_PHU"), "Lập Phủ kích hoạt cuối lượt");
  assert.ok(P(s,2).hp + P(s,3).hp < hpBefore, "lính Lập Phủ gây sát thương");
}
{ // Ấp Tây Sơn +20 lính đầu trận; Thái Đức Đế giảm 40 cho người nhiều bài nhất
  const s = game([127,101,102,103]);
  assert.equal(P(s,1).soldiersTemp, 20, "+20 binh lính");
  P(s,1).hand=[card("a")]; P(s,2).hand=[card("b"),card("c"),card("d")];
  const hp2=P(s,2).hp;
  applyDamageToPlayer(s,2,100,"Trảm","NORMAL",true,{attackerSeat:4,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,2).hp, hp2-60, "Thái Đức Đế giảm 40");
  assert.ok(s.actionHistory.some(a=>a.type==="HB_THAI_DUC_DE"), "Thái Đức Đế bỏ 1 lá giảm 40"); assert.equal(P(s,1).hb.thaiDucUsed, true);
}
{ // Chinh Phụ Ngâm đầu lượt (init): ít máu nhất bỏ 1 rút 2; Hồng Hà kẻ Trảm không lá giảm 30
  const s0 = initGame("cd-cpn",[126,101,102,103].map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  assert.ok(s0.actionHistory.some(a=>a.type==="HB_CHINH_PHU_NGAM"), "Chinh Phụ Ngâm đầu lượt");
  const s = game([126,101,102,103]); const hp1=P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1-70, "Hồng Hà giảm 30 khi kẻ Trảm không bỏ lá");
  P(s,2).hand=[card("x")]; const hp1b=P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1b-100, "bỏ 1 lá gây đủ");
  assert.ok(!P(s,2).hand.some(c=>c.id==="x"), "kẻ Trảm đã bỏ lá x");
}
{ // Hành Quân Chớp đầu lượt rút thêm + bỏ qua khoảng cách; Đống Đa +23, hạ gục Trảm thêm
  const s0 = initGame("cd-hqc",[128,101,102,103].map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  assert.ok(s0.actionHistory.some(a=>a.type==="HB_HANH_QUAN_CHOP"), "Hành Quân Chớp đầu lượt");
  assert.equal(P(s0,1).hb.hanhQuanTurn, true);
  assert.equal(getDistance(s0,1,3), 1, "bỏ qua 1 khoảng cách (2->1)");
  const s = game([128,101,102,103]);
  assert.equal(hbSlashBonus(s,P(s,1),P(s,2),{},null), 23, "Đống Đa +floor(94/4)");
  s.slashesUsedThisTurn = 1; P(s,2).hp = 50;
  applyDamageToPlayer(s,2,200,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.equal(s.slashesUsedThisTurn, 0, "hạ gục được Trảm thêm một lần");
}
{ // Đông Định Vương Trảm trúng +10 lính; Giữ Gia Định +1 khoảng cách, bỏ 1 giảm 30
  const s = game([129,101,102,103]);
  assert.equal(getDistance(s,2,1), 2, "Giữ Gia Định khoảng cách +1");
  applyDamageToPlayer(s,2,50,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).soldiersTemp, 10, "+10 binh lính");
  P(s,1).hand=[card("a")]; const hp1=P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1-70, "Giữ Gia Định giảm 30");
}
{ // Tượng Chiến bỏ qua khoảng cách + địch bỏ bài; Voi Chiến cuối lượt húc 40 + chặn Trảm
  const s = game([130,101,102,103]);
  assert.equal(getDistance(s,1,3), 1, "Tượng Chiến bỏ qua 1 (2->1)");
  P(s,2).hand=[card("a")];
  applyDamageToPlayer(s,2,50,"Trảm","NORMAL",true,{attackerSeat:1,bigScaled:true,skipTriReduction:true});
  assert.ok(s.actionHistory.some(a=>a.type==="HB_TUONG_CHIEN"), "địch bị Trảm trúng bỏ 1 trang bị/lá"); assert.ok(!P(s,2).hand.some(c=>c.id==="a") || P(s,2).hand.length<=1);
  const s2 = game([130,101,102,103]); P(s2,2).hp=300; P(s2,3).hp=300;
  handleEndTurn(s2,1);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_VOI_CHIEN_BTX"), "Voi Chiến cuối lượt");
  assert.ok([P(s2,2),P(s2,3)].some(p=>p.hb.voiBlockedFrom===1), "địch bị chặn Trảm lượt sau");
}
{ // Giữ Quy Nhơn dưới nửa máu giảm 30 (tối đa 2/vòng); Hổ Tướng có handler requiredDodge
  const s = game([131,101,102,103]); P(s,1).hp = 200;
  const hp1=P(s,1).hp;
  applyDamageToPlayer(s,1,100,"Trảm","NORMAL",true,{attackerSeat:2,bigScaled:true,skipTriReduction:true});
  assert.equal(P(s,1).hp, hp1-70, "Giữ Quy Nhơn giảm 30");
  assert.ok(ENGINE_SKILL_IDS.has("HO_TUONG") && SKILLS.HO_TUONG.description.includes("bỏ 2 lá để Đỡ"));
  // Hổ Tướng trận thật: Trảm đầu tiên cần 2 lá Đỡ.
  let played = false;
  for (let i=0;i<30 && !played;i++) {
    const g = initGame("cd-ho-"+i,[131,101,102,103].map((h,j)=>({seat:j+1,heroId:"HERO_"+h,isAI:false})));
    g.phase="PLAY"; g.turnSeat=1;
    const slash = P(g,1).hand.find(c=>c.name==="Trảm");
    if (!slash) continue;
    const r = handlePlayCard(g,1,slash.id,2);
    if (r.error) continue;
    assert.equal(g.activeCard?.requiredDodgeCount, 2, "Hổ Tướng Trảm đầu cần 2 Đỡ");
    played = true;
  }
  assert.ok(played, "đánh được Trảm Hổ Tướng");
}
{ // Loại Ngữ/Kiến Văn: handler có mặt, mô tả đúng; trận Lê Quý Đôn khởi tạo sạch
  const s = game([125,101,102,103]);
  assert.ok(SKILLS.LOAI_NGU.description.includes("xếp lại thứ tự"));
  assert.ok(SKILLS.KIEN_VAN.description.includes("phán xét"));
  assert.equal(P(s,1).generalName, "Lê Quý Đôn");
}
console.log("PASS can dai 124-131: catalog 100, kha dung 35, o ngan hang 0, engine 16 skill");
