// Đợt Cận Đại 3/3 thẻ #3: nối danh tính 140-148, mở cả 100, engine 18 skill.
// Chạy: node server/test_can_dai_140_148.mjs
import assert from "node:assert/strict";
import { pool100HeroIds, availableHeroIds, candidateIdsForSlot, unfinishedModesForHero, MAX_HERO_ID } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { heroStatsById } from "./hero_stats_100.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { ENGINE_SKILL_IDS } from "./engine_skill_ids.js";
import { normalizeGachaMember, gachaDrawHero } from "./gacha_store.js";
import { initGame, applyDamageToPlayer, hbSlashBonus, handleEndTurn, handleUseSkill, handlePlayCard } from "./functions/game-engine/src/gameEngine.js";

assert.equal(MAX_HERO_ID, 148);
assert.equal(pool100HeroIds().length, 100, "catalog 91->100");
assert.equal(availableHeroIds("2v2").length, 100, "khả dụng Gốc mở cả 100 (48-52)");
assert.equal(HERO_POOL_100.filter(e => !e.heroId).length, 0, "pool không còn heroId 0");
const batch = [[92,140],[93,141],[94,142],[95,143],[96,144],[97,145],[98,146],[99,147],[100,148]];
const names = ["Hoàng Diệu","Nguyễn Đình Chiểu","Đinh Công Tráng","Phạm Bành","Trịnh Tráng","Trịnh Sâm","Hoàng Ngũ Phúc","Nguyễn Trường Tộ","Phan Thanh Giản"];
const skillNames = ["Tổng Đốc","Tuẫn Thành","Lục Vân Tiên","Văn Tế","Ba Đình","Lũy Tre","Văn Thân","Cần Vương","Phân Tranh","Thanh Đô","Phá Phú Xuân","Tĩnh Đô","Vào Phú Xuân","Đàng Ngoài","Điều Trần","Canh Tân","Kinh Lược","Vĩnh Long"];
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
const cand = [140,144,148,101];
assert.deepEqual(candidateIdsForSlot({isAdmin:true,candidateHeroIds:cand},"2v2"), cand, "admin candidate có 140-148");
assert.deepEqual(candidateIdsForSlot({isAdmin:false,candidateHeroIds:cand},"2v2"), cand, "người thường candidate qua cả (mở 100)");

// Di trú mảnh 1092-1100 -> 140-148 bảo toàn, chạy lại không đôi.
const shards = { 140: 1 }; for (const [pi] of batch) shards[1000+pi] = 2;
const m = { tickets:0, shards, shardLocks:{}, ownedHeroes:[] };
const totalBefore = Object.values(shards).reduce((a,b)=>a+b,0);
normalizeGachaMember(m);
assert.equal(Object.values(m.shards).reduce((a,b)=>a+b,0), totalBefore, "bảo toàn tổng");
assert.equal(m.shards[140], 3); assert.equal(m.shards[148], 2);
const snap = JSON.stringify(m.shards); normalizeGachaMember(m);
assert.equal(JSON.stringify(m.shards), snap, "chạy lại không đôi");
// Quét Thần Điện 100 ô: ô ngân hàng 0, mọi ô là heroId thật trong pool.
let bank = 0; const seen = new Set(); const poolIds = new Set(pool100HeroIds());
for (let i=0;i<100;i++) { const id = gachaDrawHero(()=>(i+0.5)/100); seen.add(id); if (id > 1000) bank++; }
assert.equal(bank, 0, "ô ngân hàng 9->0 (quét Thần Điện)");
assert.equal(seen.size, 100, "100 ô đều khác nhau");
assert.ok([...seen].every(id => poolIds.has(id)), "100 ô đều heroId thật");

// Engine trận thật 2v2 (ghế1+4 một đội, ghế2+3 một đội).
function game(ids) {
  const s = initGame("cd3-"+Math.random(), ids.map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; }
  return s;
}
const P = (s,seat) => s.players.find(p=>p.seat===seat);
const card = (id,suit="Spade") => ({id,name:"Trảm",subType:0,suit,rank:7,category:0});
const weapon = (id) => ({id,name:"Kiếm",subType:6,suit:"Spade",rank:7,category:2});
const toSeat1 = (s) => { s.turnSeat = 4; handleEndTurn(s,4); }; // chuyển lượt về ghế1 -> đầu lượt
const dmg = (s,seat,amt,attackerSeat,slash=true) =>
  applyDamageToPlayer(s,seat,amt,"Trảm","NORMAL",slash,{attackerSeat,bigScaled:true,skipTriReduction:true});

{ // Tổng Đốc: địch xa nhất giảm 30 lần đầu bị đánh, +10 lính; Tuẫn Thành: ít lính nhất hồi 70 rút 2
  const s = game([140,101,102,103]); toSeat1(s);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_TONG_DOC"), "Tổng Đốc đầu lượt");
  assert.equal(P(s,3).hb.tongDocFrom, 1, "địch xa nhất ghế3 được chọn");
  assert.ok((P(s,1).soldiersTemp||0) >= 10, "+10 binh lính");
  const hp3 = P(s,3).hp;
  dmg(s,3,100,1); assert.equal(P(s,3).hp, hp3-70, "giảm 30 lần đầu bị đánh");
  dmg(s,3,100,1); assert.equal(P(s,3).hp, hp3-170, "lần hai không giảm nữa");
  for (const [seat,n] of [[2,5],[3,5],[4,50]]) { P(s,seat).soldiersRemaining = n; P(s,seat).soldiersTemp = 0; }
  P(s,2).hp = 300; P(s,3).hp = 300; P(s,2).hand = []; P(s,3).hand = [];
  P(s,1).hp = 50; dmg(s,1,200,2);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_TUAN_THANH"), "Tuẫn Thành khi bị hạ");
  assert.equal(P(s,2).hp, 370, "ít lính nhất hồi 70"); assert.equal(P(s,3).hp, 370);
  assert.equal(P(s,2).hand.length, 2, "rút 2 lá"); assert.equal(P(s,3).hand.length, 2);
}
{ // Lục Vân Tiên: nhiều lính nhất Trảm +30; Văn Tế: người bị hạ rút 3, gây 50 kẻ hạ gục
  const s = game([141,101,102,103]);
  P(s,4).soldiersRemaining = 90; P(s,4).soldiersTemp = 0; toSeat1(s);
  assert.equal(P(s,4).hb.lucVanTienFrom, 1, "người nhiều lính nhất được chọn");
  assert.equal(hbSlashBonus(s,P(s,4),P(s,2),{},null), 30, "Trảm +30 trong lượt của họ");
  P(s,1).hand = []; P(s,3).hp = 50; const hp2 = P(s,2).hp;
  dmg(s,3,200,2);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_VAN_TE"), "Văn Tế kích hoạt");
  assert.ok(P(s,1).hand.length >= 3, "rút 3 lá");
  assert.equal(P(s,2).hp, hp2-Math.floor(50*100/(100+P(s,2).triLuc)), "Văn Tế gốc50 qua giảm Trí (phán 06:18)");
}
{ // Ba Đình: 3 Đồn đầu trận, mỗi Đồn giảm 15 mất 1; Lũy Tre: địch Trảm còn Đồn mất 30
  const s = game([142,101,102,103]);
  assert.equal(P(s,1).hb.don, 3, "3 hiệu ứng Đồn đầu trận");
  const hp1 = P(s,1).hp, hp2 = P(s,2).hp;
  dmg(s,1,100,2);
  assert.equal(P(s,1).hp, hp1-85, "Đồn giảm 15");
  assert.equal(P(s,1).hb.don, 2, "mất 1 hiệu ứng Đồn");
  assert.equal(P(s,2).hp, hp2-Math.floor(30*100/(100+P(s,2).triLuc)), "Lũy Tre gốc30 qua giảm Trí (phán 06:18)");
}
{ // Văn Thân: bỏ 1/người, đồng minh rút 1; Cần Vương: bỏ 1 cho người bị Trảm rút lá Đỡ từ chồng
  const s = game([143,101,102,103]);
  P(s,1).hand = [card("a"),card("b"),card("c")]; P(s,4).hand = [];
  toSeat1(s);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_VAN_THAN"), "Văn Thân đầu lượt");
  assert.ok(P(s,4).hand.length >= 1, "đồng minh rút 1 lá");
  const s2 = game([143,101,102,103]);
  P(s2,1).hand = [card("a"),card("b")]; P(s2,4).hand = [];
  s2._deck.push({id:"do1",name:"Đỡ",subType:3,suit:"Heart",rank:2,category:0});
  dmg(s2,4,50,2);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_CAN_VUONG"), "Cần Vương kích hoạt");
  assert.ok(P(s2,4).hand.some(c=>c.subType===3), "người bị Trảm rút lá Đỡ từ chồng bài");
  assert.equal(P(s2,1).hand.length, 1, "Phạm Bành bỏ 1 lá");
}
{ // Phân Tranh: địch Trảm -30, +10 lính; Thanh Đô: địch khác chịu nửa sát thương lính cuối lượt
  const s = game([144,101,102,103]); toSeat1(s);
  const foe = [P(s,2),P(s,3)].find(p=>p.hb.phanTranhFrom===1);
  assert.ok(foe, "Phân Tranh chọn một địch");
  assert.equal(hbSlashBonus(s,foe,P(s,1),{},null), -30, "địch Trảm gây giảm 30");
  assert.ok((P(s,1).soldiersTemp||0) >= 10, "+10 binh lính");
  const s2 = game([144,101,102,103]);
  P(s2,2).hp = 400; P(s2,3).hp = 400;
  handleEndTurn(s2,1);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_THANH_DO"), "Thanh Đô cuối lượt");
  assert.ok(P(s2,2).hp < 400 && P(s2,3).hp < 400, "cả hai địch chịu sát thương lính");
}
{ // Phá Phú Xuân: +40 vào địch đầy máu, trúng bỏ trang bị; Tĩnh Đô: nhiều lính nhất rút 2
  const s = game([145,101,102,103]);
  assert.equal(P(s,2).hp, P(s,2).maxHp, "địch đầy máu");
  assert.equal(hbSlashBonus(s,P(s,1),P(s,2),{},null), 40, "Phá Phú Xuân +40");
  P(s,2).equipments = [weapon("w")];
  dmg(s,2,50,1);
  assert.equal(P(s,2).equipments.length, 0, "địch bị trúng bỏ 1 trang bị");
  assert.equal(hbSlashBonus(s,P(s,1),P(s,2),{},null), 0, "không đầy máu không +40");
  const s2 = game([145,101,102,103]);
  P(s2,1).soldiersRemaining = 200; P(s2,1).soldiersTemp = 0; toSeat1(s2);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_TINH_DO"), "Tĩnh Đô nhiều lính nhất rút 2");
}
{ // Vào Phú Xuân: Trảm bỏ qua khoảng cách + giáp phòng thủ mất tác dụng; Đàng Ngoài: hạ địch +20 lính hồi 40
  const s = game([146,101,102,103]);
  P(s,1).hand = [card("slash1")];
  P(s,3).equipments = [{id:"gd",name:"Giáp Đồng Sơn Vi",subType:7,suit:"Spade",rank:7,category:2}];
  const r = handlePlayCard(s,1,"slash1",3);
  assert.ok(!r.error, "Trảm ghế3 xa 2 không lỗi khoảng cách: "+JSON.stringify(r.error||""));
  assert.ok(!s.actionHistory.some(a=>a.type==="SLASH_BLOCKED_BY_ARMOR"), "giáp phòng thủ mất tác dụng");
  const s2 = game([146,101,102,103]);
  P(s2,1).hp = 300; P(s2,2).hp = 50; const temp = P(s2,1).soldiersTemp||0;
  dmg(s2,2,200,1);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_DANG_NGOAI"), "Đàng Ngoài khi hạ gục địch");
  assert.equal(P(s2,1).hp, 340, "hồi 40 máu");
  assert.equal((P(s2,1).soldiersTemp||0), temp+20, "+20 binh lính");
}
{ // Điều Trần: đổi 1 lá với người nhiều bài; Canh Tân: bỏ trang bị rút 2 hồi 40, 1 lần/lượt
  const s = game([147,101,102,103]);
  P(s,1).hand = [card("mine")]; P(s,2).hand = [card("x"),card("y")]; P(s,3).hand = []; P(s,4).hand = [];
  toSeat1(s);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_DIEU_TRAN"), "Điều Trần đầu lượt");
  assert.ok(P(s,2).hand.some(c=>c.id==="mine"), "họ nhận lá của Nguyễn Trường Tộ");
  assert.ok(P(s,1).hand.some(c=>c.id==="x"||c.id==="y"), "ông nhận 1 lá của họ");
  const s2 = game([147,101,102,103]);
  P(s2,1).equipments = [weapon("w")]; P(s2,1).hp = 300;
  const r = handleUseSkill(s2,1,"canh_tan");
  assert.ok(!r.error, JSON.stringify(r.error||""));
  assert.equal(P(s2,1).equipments.length, 0, "bỏ 1 trang bị");
  assert.equal(P(s2,1).hand.length, 2, "rút 2 lá");
  assert.equal(P(s2,1).hp, 340, "hồi 40 máu");
  P(s2,1).equipments = [weapon("w2")];
  assert.ok(handleUseSkill(s2,1,"Canh Tân").error, "mỗi lượt một lần");
}
{ // Kinh Lược: địch đưa 1 lá hoặc mất 30; Vĩnh Long: đồng minh nhận toàn bộ tay + trang bị
  const s = game([148,101,102,103]);
  P(s,2).hand = [card("x"),card("y")]; P(s,3).hand = [];
  toSeat1(s);
  assert.ok(s.actionHistory.some(a=>a.type==="HB_KINH_LUOC"), "Kinh Lược đầu lượt");
  assert.equal(P(s,2).hand.length, 1, "địch đưa 1 lá");
  assert.ok(P(s,1).hand.some(c=>c.id==="x"||c.id==="y"), "Phan Thanh Giản nhận lá");
  const s2 = game([148,101,102,103]);
  P(s2,2).hand = []; P(s2,3).hand = []; const hp2 = P(s2,2).hp, hp3 = P(s2,3).hp;
  toSeat1(s2);
  assert.ok(s2.actionHistory.some(a=>a.type==="HB_KINH_LUOC" && a.description.includes("mất 30 máu")), "Kinh Lược địch không bài mất 30");
  assert.ok(P(s2,2).hp <= hp2-30 || P(s2,3).hp <= hp3-30, "địch không bài mất ít nhất 30 máu");
  const s3 = game([148,101,102,103]);
  P(s3,1).hand = [card("a"),card("b")]; P(s3,1).equipments = [weapon("w")]; P(s3,4).hand = [];
  P(s3,1).hp = 50; dmg(s3,1,200,2);
  assert.ok(s3.actionHistory.some(a=>a.type==="HB_VINH_LONG"), "Vĩnh Long khi bị hạ");
  assert.ok(P(s3,4).hand.some(c=>c.id==="a") && P(s3,4).hand.some(c=>c.id==="b"), "đồng minh nhận bài trên tay");
  assert.ok(P(s3,4).equipments.some(c=>c.id==="w"), "đồng minh nhận trang bị");
  assert.equal(P(s3,1).hand.length, 0); assert.equal(P(s3,1).equipments.length, 0);
}
console.log("PASS can dai 140-148: catalog 100, kha dung 100, o ngan hang 0, engine 18 skill");
