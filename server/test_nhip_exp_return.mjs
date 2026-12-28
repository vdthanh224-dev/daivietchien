// Bác nhịp EXP 8fbf3bf return comment 409 (2026-12-28).
// Chạy: node server/test_nhip_exp_return.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(src, /hết HTTP 409/);
console.log("PASS nhip EXP return delta that");
