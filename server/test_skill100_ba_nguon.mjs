// Nguồn chốt 2026-12-30: skill bản (2) thông số cuối + luật V2 S0 79972b88; bỏ 48-52.
import assert from "node:assert/strict";
import { SKILL100_HEROES } from "./skill100_data.js";
import { availableHeroIds, heroSkillTabsView, heroAvailabilityView, isHeroAvailableInMode } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { initGame, applyDamageToPlayer, healCapRemaining } from "./functions/game-engine/src/gameEngine.js";

assert.equal(SKILL100_HEROES.length, 100);
assert.equal(SKILL100_HEROES.reduce((n,h)=>n+h.skills.length,0), 200);
assert.equal(new Set(SKILL100_HEROES.flatMap(h=>h.skills.map(s=>s.name))).size, 200);
assert.ok(SKILL100_HEROES.every(h=>!("delta" in h)), "không dùng delta 48-52");
// Mở 100 mọi mode, ngoài pool ẩn kể cả admin candidate (catalog lọc)
for (const mode of ["2v2","1v1","dynasty_5","quoc_chien"]) assert.equal(availableHeroIds(mode).length, 100, mode);
assert.equal(isHeroAvailableInMode(2,"2v2"), false); // Đào Hãn ngoài pool
const tabs = heroSkillTabsView();
assert.equal(tabs.length, 100);
for (const t of tabs) {
  assert.equal(t.tabs.length, 4);
  assert.equal(t.tabs[0].tone, "cold", "tab Gốc lạnh");
  assert.ok(t.tabs[0].text.includes(": "), "desc Gốc có skill");
  for (const tab of t.tabs.slice(1)) assert.equal(tab.tone, tab.text==="Không đổi" ? "cold" : "hot");
  const pool = HERO_POOL_100.find(e=>e.heroId===t.heroId);
  assert.equal(t.heroName, pool.name);
  assert.deepEqual(t.stats, {hp:pool.hp,vo:pool.vo,tri:pool.tri,chinh:pool.chinh,thong:pool.thong});
}
assert.ok(heroAvailabilityView().every(v=>v.unfinishedModes.length===0 && v.statusText===""));
// S0 giảm 1 rút: ghế đầu rút cơ bản 1 ở lượt đầu; heal không trần; hao lính /30
const s = initGame("skill100-"+Math.random(), [101,102,103,104].map((n,i)=>({seat:i+1,heroId:`HERO_${n}`,userId:"u"+i,isAI:true})), "2v2", {firstTeamId:"dragon"});
assert.equal(healCapRemaining(s, s.players[0]), Infinity);
const p2 = s.players[1]; p2.hp = 500; p2.maxHp = 560; p2.triLuc = 0; p2.soldiersRemaining = 50; p2.soldiersTemp = 0; p2._soldierDmgRemainder = 0;
applyDamageToPlayer(s, 2, 65, "Trảm", "NORMAL", true, {attackerSeat:1, bigScaled:true, skipTriReduction:true});
assert.equal(p2.soldiersRemaining, 48, "65 ST thật mất 2 lính");
assert.equal(p2._soldierDmgRemainder, 5);
console.log("test_skill100_ba_nguon PASS");
