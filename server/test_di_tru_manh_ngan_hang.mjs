// Di trú mảnh ngân hàng 1000+poolIndex -> heroId thật (Binh Bộ thẻ #3).
// Chạy: node server/test_di_tru_manh_ngan_hang.mjs
import assert from "node:assert/strict";
import { normalizeGachaMember, migrateShardBank, bankToHeroId, gachaDrawHero } from "./gacha_store.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { availableHeroIds, pool100HeroIds } from "./hero_catalog.js";

const total = (m) => Object.values(m.shards).reduce((a, b) => a + b, 0);

// Khóa lạc của tướng đã nối (1001 -> Lạc Long Quân 101) + alias + mảnh sẵn có.
const m = { tickets: 2, shards: { "01001": 5, 1001: 5, 101: 3, 1076: 10, 1000: 7, 1101: 7, 999: 7 }, shardLocks: {}, ownedHeroes: [] };
const before = total(m);
normalizeGachaMember(m);
assert.equal(m.shards[101], 13, "1001 cộng sang 101, alias gộp");
assert.equal(m.shards[124], 10, "1076 di trú sang Nguyễn Hữu Cảnh 124"); assert.equal(m.shards[1076], undefined);
assert.equal(m.shards[1000], undefined); assert.equal(m.shards[1101], undefined); assert.equal(m.shards[999], undefined);
assert.equal(total(m), before - 21, "chỉ mất khóa lạ 1000/1101/999, di trú bảo toàn tổng");
assert.equal(m.shardMigrationV1[1], 10, "audit poolIndex 1");
// Chạy lại nhiều lần không cấp đôi.
const snap = JSON.stringify(m.shards);
normalizeGachaMember(m); migrateShardBank(m); normalizeGachaMember(m);
assert.equal(JSON.stringify(m.shards), snap, "chạy lại không đổi");
assert.equal(m.shardMigrationV1[1], 10, "audit không cộng đôi");

// Khóa trên bankKey (nếu phát sinh sau này) chuyển nguyên count/until khi gọi migrate trực tiếp.
const until = Date.now() + 86400000;
const m2 = { shards: { 1002: 5 }, shardLocks: { 1002: [{ count: 2, until }] } };
migrateShardBank(m2);
assert.equal(m2.shards[102], 5); assert.deepEqual(m2.shardLocks[102], [{ count: 2, until }]);
assert.equal(m2.shards[1002], undefined);

// Biên lai quay cũ ánh xạ heroId thật; tướng chưa nối giữ nguyên khóa ngân hàng.
assert.equal(bankToHeroId(1001), 101);
assert.equal(bankToHeroId(1012), 111);
assert.equal(bankToHeroId(1076), 124);
assert.equal(bankToHeroId(101), 101);

// Quét xác định 100 ô Thần Điện: ô ngân hàng = số tướng chưa nối.
let bank = 0; const seen = new Set();
for (let i = 0; i < 100; i++) { const id = gachaDrawHero(() => (i + 0.5) / 100); seen.add(id); if (id > 1000) bank++; }
assert.equal(seen.size, 100, "100 ô phân biệt");
assert.equal(bank, HERO_POOL_100.filter(e => !e.heroId).length, "ô ngân hàng khớp số chưa nối");
console.log(`PASS di tru manh ngan hang: catalog ${pool100HeroIds().length}, kha dung Goc ${availableHeroIds("2v2").length}, o ngan hang ${bank}`);
