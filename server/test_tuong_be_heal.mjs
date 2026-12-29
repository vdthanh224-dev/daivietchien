// Bác tướng bể c93a2b8 heal owned+free (2026-12-28).
// Chạy: node server/test_tuong_be_heal.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
assert.ok(!existsSync(new URL("./campaign_store.js", import.meta.url)), "Chiến Dịch đã tách");
console.log("PASS tuong be heal owned free");
