// Bể tướng 100 bốn phe 25 (2026-12-28): đúng thiết kế, catalog trả faction.
// Chạy: node server/test_be_tuong_100.mjs
import assert from "node:assert/strict";
import { HERO_POOL_100, heroPoolView, heroPoolCounts, poolEntryForHero } from "./hero_pool_100.js";
import { heroAvailabilityView, heroSkillTabsView } from "./hero_catalog.js";

assert.equal(HERO_POOL_100.length, 100);
assert.deepEqual(heroPoolCounts().map(c => [c.faction, c.total, c.playable]), [
  ["HONG_BANG", 25, 25], ["THANG_LONG", 25, 25], ["DONG_A", 25, 25], ["CAN_DAI", 25, 25],
]);
assert.equal(new Set(HERO_POOL_100.map(e => e.name)).size, 100, "không trùng tên");
for (const e of HERO_POOL_100) {
  assert.equal(e.hp, 360 + e.lifespan * 2, e.name + " máu tuổi thọ");
  for (const k of ["vo", "tri", "chinh", "thong"]) assert.ok(e[k] >= 0 && e[k] <= 100, e.name + " " + k);
}
// Alias cùng nhân vật gộp một tướng.
assert.equal(poolEntryForHero(9).name, "Triệu Thị Trinh");
assert.equal(poolEntryForHero(10).name, "Lý Bí");
assert.equal(poolEntryForHero(51).name, "Trần Thánh Tông");
assert.equal(poolEntryForHero(52).name, "Trần Nhân Tông");
// Catalog trả faction; tướng ngoài bể inPool=false.
const avail = heroAvailabilityView();
assert.equal(avail.find(a => a.heroId === 9).faction, "HONG_BANG");
assert.equal(avail.length, 100); assert.equal(avail.filter(a => a.inPool).length, 100);
assert.ok(avail.every(a => a.inPool), "tướng cũ ngoài danh sách ẩn khỏi catalog");
const tabs = heroSkillTabsView();
assert.equal(tabs.find(t => t.heroId === 51).factionName, "Đông A");
// Tướng mới chưa nối: heroId=0, không playable.
const view = heroPoolView();
assert.equal(view.filter(e => !e.playable).length, 0);
assert.equal(view.filter(e => e.faction === "CAN_DAI" && e.heroId === 0).length, 0);
console.log("PASS be tuong 100: 4 phe x25, catalog faction, alias gop, 0 chua noi, catalog du 100");
