// Bộ 144 bigStats đúng bảng (2026-12-28).
// Chạy: node server/test_bo_144.mjs
import assert from "node:assert/strict";
import { createDeck, createDeck144 } from "./functions/game-engine/src/deck.js";
import { getModeRules } from "./functions/game-engine/src/modeRegistry.js";

const deck = createDeck144();
assert.equal(deck.length, 144);
assert.equal(new Set(deck.map(c => c.id)).size, 144, "id duy nhất");
const count = (pred) => deck.filter(pred).length;
assert.equal(count(c => [0, 1, 2].includes(c.subType)), 46, "Trảm 46");
assert.equal(count(c => c.subType === 3), 34, "Đỡ 34");
assert.equal(count(c => c.subType === 4), 6, "Bánh Chưng 6");
assert.equal(count(c => c.subType === 5), 6, "Miếng Trầu 6");
assert.equal(count(c => c.category === 2 || c.category === 3), 29, "Cẩm Nang 29");
assert.equal(count(c => c.category === 1), 23, "Trang bị 23");
assert.equal(createDeck(144).length, 144);
assert.equal(getModeRules("2v2").deckSize, 144);
assert.ok(deck.filter(c => c.rank === 7).length >= 8, "lá số 7 đủ Thất Trảm");
console.log("PASS bo 144: Tram46 Do34 Banh6 Trau6 Cam29 Trang23");
