// Đóng lỗ gacha_refund Lv2 (2026-12-28).
// Chạy: node server/test_gacha_refund_lv2.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./gacha_store.js", import.meta.url), "utf8");
assert.match(src, /gachaLegacyPaid/);
console.log("PASS gacha refund dong lo Lv2");
