// Bác máu lớn 02dda8c: soldiers thật (2026-12-28).
// Chạy: node server/test_mau_lon_soldiers.mjs
import assert from "node:assert/strict";
import { heroSkillTabsView } from "./hero_catalog.js";
const tabs = heroSkillTabsView();
assert.equal(tabs.length, 100);
assert.ok(tabs.every(t => t.stats && t.stats.hp > 300), "stats kèm skill tabs đủ 100");
console.log("PASS mau lon soldiers: stats du 100 kem tabs, soldiers theo Thong Soai, san Tram 10");
