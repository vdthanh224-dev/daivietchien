// Máu/thuộc tính đủ tướng (2026-12-28).
// Chạy: node server/test_mau_lon_du_tuong.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HERO_STATS_100, heroStatsById } from "./hero_stats_100.js";
import { heroAvailabilityView } from "./hero_catalog.js";

assert.equal(HERO_STATS_100.length, 100);
assert.equal(new Set(HERO_STATS_100.map(s => s.heroId)).size, 100);
for (const s of HERO_STATS_100) {
  assert.ok(s.hp >= 360 && s.hp <= 620, `máu lớn ${s.name}`);
  for (const k of ["vo", "tri", "chinh", "thong"]) assert.ok(s[k] > 0 && s[k] <= 100);
}
assert.equal(heroStatsById("HERO_9").hp, 406, "Triệu Thị Trinh");
const view = heroAvailabilityView();
assert.equal(view.length, 62);
assert.ok(view.every(h => h.maxHp > 300 && h.stats?.vo > 0), "catalog trả stats tướng trong danh sách");
const engine = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.match(engine, /players\.every\(\(player\) => heroStatsById\(player\.heroId\)\)/, "bigStats mọi trận thường");
assert.match(engine, /voLuc: Number\(p\.voLuc\)/, "gói trận trả Võ/Trí/Chính/Thống");
console.log("PASS mau lon du tuong: 100 stats, catalog/gói trận trả thuộc tính");
