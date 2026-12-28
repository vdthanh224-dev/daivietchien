// Bác tướng free catalog cache (2026-12-28).
// Chạy: node server/test_free_catalog_cache.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(src, /heroKySuView\(\),freeWeeklyHeroIds\(\)/);
console.log("PASS free catalog cache version");
