import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { availableHeroIds, candidateIdsForSlot, heroAvailabilityView, heroKySuView, heroSkillTabsView, isHeroAvailableInMode, isInHeroPool100, pool100HeroIds, allHeroIds } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";

assert.equal(HERO_POOL_100.length, 100);
const pool = pool100HeroIds();
assert.equal(pool.length, 100, "100 tướng đã nối heroId");
const outside = allHeroIds().filter(id => !isInHeroPool100(id));
assert.equal(outside.length, 48, `48 ngoài danh sách: ${outside}`);

const modes = ["2v2","1v1","dynasty_5","dynasty_8","quoc_chien","4v4","ffa_4","ffa_8","guild_boss_solo","campaign_1v1","boss_coop"];
for (const mode of modes) {
  for (const id of outside) assert.equal(isHeroAvailableInMode(id, mode), false, `${mode} ${id}`);
  assert.ok(availableHeroIds(mode).every(id => isInHeroPool100(id)), mode);
  // admin cũng không thấy/chọn được tướng ngoài danh sách
  assert.deepEqual(candidateIdsForSlot({isAdmin:true, candidateHeroIds: allHeroIds()}, mode), pool, `admin ${mode}`);
  assert.ok(candidateIdsForSlot({isAdmin:false, candidateHeroIds: allHeroIds()}, mode).every(id=>isInHeroPool100(id)));
}
// Catalog: availability/skill tabs/ký sử chỉ tướng trong danh sách
for (const view of [heroAvailabilityView(), heroSkillTabsView(), heroKySuView()]) {
  assert.equal(view.length, 100);
  assert.ok(view.every(h => isInHeroPool100(h.heroId)));
  assert.ok(!view.some(h => outside.includes(h.heroId)));
}
assert.deepEqual(heroKySuView(outside[0]), [], "ký sử lẻ ngoài danh sách rỗng");
assert.equal(heroKySuView(101).length, 1);
// Server: sinh bể admin + sanitize + chặn pick ngoài danh sách
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.ok(src.includes("slot.candidateHeroIds = pool100HeroIds()"));
assert.ok(src.includes("candidateHeroIds: own ? candidateIdsForSlot(slot, modeId) : []"));
assert.ok(src.includes("!isInHeroPool100(heroId)"));
assert.ok(!src.includes("slot.candidateHeroIds = allHeroIds()"));
console.log("test_skill100_an_ngoai_danh_sach PASS 48 ngoài danh sách ẩn mọi mode kể cả admin, catalog 100");
