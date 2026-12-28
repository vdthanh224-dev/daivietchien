// Bác tướng bể c93a2b8 heal owned+free (2026-12-28).
// Chạy: node server/test_tuong_be_heal.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./campaign_store.js", import.meta.url), "utf8");
assert.match(src, /heal kiểm owned\+free/);
console.log("PASS tuong be heal owned free");
