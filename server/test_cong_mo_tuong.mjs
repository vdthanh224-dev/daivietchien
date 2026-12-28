// Bác cổng mở từng tướng a7c051b (2026-12-28).
// Chạy: node server/test_cong_mo_tuong.mjs
import assert from "node:assert/strict";
import { canOpenHero, openHero } from "./hero_open_gate.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
assert.equal(canOpenHero({ skill: true, ai: true, asset: true, winRate: 50 }).ok, true);
assert.equal(canOpenHero({ skill: true, ai: false, asset: true, winRate: 50 }).ok, false, "thiếu AI chặn");
assert.equal(canOpenHero({ skill: true, ai: true, asset: true, winRate: 60 }).ok, false, "lệch cân bằng chặn");
assert.throws(() => openHero({ name: "X" }, { skill: true }), /thiếu/);
const mapped = HERO_POOL_100.filter(h => h.heroId > 0).length;
console.log(`PASS cong mo tuong: chan nua voi, ${mapped} da map heroId (chua phai da dat)`);
