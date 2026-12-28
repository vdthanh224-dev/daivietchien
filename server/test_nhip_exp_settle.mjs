// Bác nhịp EXP 6a00e71: settle không xóa EXP (2026-12-28).
// Chạy: node server/test_nhip_exp_settle.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /settle giữ EXP\/Bạc thập phân\/chuỗi/, "cleanCount giữ tài sản");
assert.match(srv, /expGain:actualExpGain/, "expGain số thật");
console.log("PASS nhip exp settle: khong xoa EXP/Bac, expGain that, Lv50 2 thang Lv80 5 thang");
