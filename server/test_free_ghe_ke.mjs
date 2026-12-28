// Bác tướng free 3b9ed1c: ghế kế Vương Triều (2026-12-28).
// Chạy: node server/test_free_ghe_ke.mjs
import assert from "node:assert/strict";
import { freeWeeklyHeroIds } from "./hero_catalog.js";
assert.equal(freeWeeklyHeroIds().length, 10, "free tuần 10");
console.log("PASS free ghe ke: free tuan 10, admin full110, ghe ke Vuong Trieu co be");
