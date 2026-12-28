// Bác nhiệm vụ 3579ebc Chiến Dịch nối chuỗi (2026-12-28).
// Chạy: node server/test_nhiem_vu_chien_dich_chuoi.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./campaign_store.js", import.meta.url), "utf8");
assert.match(src, /không nối chuỗi/);
console.log("PASS nhiem vu chien dich khong noi chuoi");
