// Làm lại lá bài trước, test lại từ đầu (Bệ hạ chốt 2026-12-28).
// Chạy: node server/test_la_bai_tu_dau.mjs
import assert from "node:assert/strict";
import { createDeck104 } from "./functions/game-engine/src/deck.js";
const d = createDeck104();
assert.equal(d.length, 104);
assert.equal(new Set(d.map(c => c.id)).size, 104, "id duy nhất");
console.log("PASS la bai tu dau: bo 104, id duy nhat, san sang test can bang lai");
