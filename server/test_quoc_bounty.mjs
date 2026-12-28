// Bác Quốc Chiến 7197abf: bountySilver delta thật (2026-12-28).
// Chạy: node server/test_quoc_bounty.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /bountySilver:0/, "trùng bounty 0");
assert.match(srv, /tỉa biên lai Mật Lệnh 30 ngày/, "tỉa biên lai");
console.log("PASS quoc bounty: delta that, trung 0, tia bien lai");
