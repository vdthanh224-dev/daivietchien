// Xong tướng nào đưa game tướng đó (Bệ hạ chốt 2026-12-28).
// Cổng mở từng tướng: heroId>0 = đã nối skill/AI, chơi được ngay;
// heroId=0 = chưa đạt, ẩn chọn, không chờ trọn bộ mới mở tướng đã đạt.
// Chạy: node server/test_mo_tung_tuong.mjs
import assert from "node:assert/strict";
import { HERO_POOL_100 } from "./hero_pool_100.js";
assert.equal(HERO_POOL_100.length, 100);
const playable = HERO_POOL_100.filter((h) => h.heroId > 0);
const pending = HERO_POOL_100.filter((h) => !h.heroId);
assert.equal(playable.length + pending.length, 100);
assert.ok(playable.length >= 52, "52 tướng đã đạt đang trong game");
for (const f of ["HONG_BANG", "THANG_LONG", "DONG_A", "CAN_DAI"]) {
  assert.equal(HERO_POOL_100.filter((h) => h.faction === f).length, 25, f);
}
console.log(`PASS mo tung tuong: ${playable.length} trong game, ${pending.length} cho dat`);
