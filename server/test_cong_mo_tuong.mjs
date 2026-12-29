// Bác cổng mở từng tướng a7c051b (2026-12-28).
// Chạy: node server/test_cong_mo_tuong.mjs
import assert from "node:assert/strict";
import { canOpenHero, openHero } from "./hero_open_gate.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
assert.equal(canOpenHero({ skill: true, ai: true, asset: true, winRate: 50.22, evidence:{matches:12600,seeds:[42,2026],commit:"443fcc7"} },101).ok, true);
assert.equal(canOpenHero({ skill: true, ai: false, asset: true, winRate: 50 },999).ok, false, "tướng bịa chặn");
assert.equal(canOpenHero({ skill: true, ai: true, asset: true, winRate: 60 }).ok, false, "lệch cân bằng chặn");
await assert.rejects(() => openHero({ name: "X" }, { skill: true }), /thiếu heroId/);
await assert.rejects(() => openHero({ heroId: 999, name: "X" }, { skill: true }), /tên không khớp/);
await assert.rejects(() => openHero({ heroId: 101, name: "Lạc Long Quân" }, { winRate: 50.22, evidence:{matches:12600,seeds:[42,2026],commit:"443fcc7"} }), /đã mở/);
const mapped = HERO_POOL_100.filter(h => h.heroId > 0).length;
console.log(`PASS cong mo tuong: chan nua voi, ${mapped} da map heroId (chua phai da dat)`);
