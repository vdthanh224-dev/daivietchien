// Bộ 144 làm lại lá bài (2026-12-28): bảng tường minh hệ máu lớn.
// Chạy: node server/test_bo_144.mjs
import assert from "node:assert/strict";
import { createDeck, createDeck144 } from "./functions/game-engine/src/deck.js";
import { getModeRules } from "./functions/game-engine/src/modeRegistry.js";

const deck = createDeck144();
assert.equal(deck.length, 144);
assert.equal(new Set(deck.map(c => c.id)).size, 144, "id duy nhất");
const count = (pred) => deck.filter(pred).length;
assert.equal(count(c => [0, 1, 2].includes(c.subType)), 46, "Trảm 46");
assert.equal(count(c => c.subType === 0), 34, "Trảm thường 34");
assert.equal(count(c => c.subType === 1), 6, "Trảm Hỏa 6");
assert.equal(count(c => c.subType === 2), 6, "Trảm Thủy 6");
assert.equal(count(c => c.subType === 3), 34, "Đỡ 34");
assert.equal(count(c => c.subType === 4), 6, "Bánh Chưng 6");
assert.equal(count(c => c.subType === 5), 6, "Miếng Trầu 6");
assert.equal(count(c => c.category === 2 || c.category === 3), 29, "Cẩm Nang 29");
assert.equal(count(c => c.category === 1), 23, "Trang bị 23");
assert.equal(count(c => c.subType === 6), 9, "Vũ khí 9");
assert.equal(count(c => c.subType === 7), 6, "Giáp 6");
assert.equal(count(c => c.subType === 8), 4, "Ngựa công 4");
assert.equal(count(c => c.subType === 9), 4, "Ngựa thủ 4");
for (const suit of ["Đỏ", "Cam", "Đen", "Xanh Dương"])
  assert.equal(count(c => c.suit === suit), 36, `màu ${suit} 36`);
assert.equal(count(c => c.rank === 7), 10, "lá số 7 đúng 10 cho Thất Trảm");
for (let r = 0; r <= 10; r++) {
  const n = count(c => c.rank === r);
  assert.ok(n >= 10 && n <= 14, `số ${r} gần đều: ${n}`);
}
// Mô tả số thật hệ máu lớn, không còn thang 1 máu cũ trong bộ 144.
for (const c of deck) {
  assert.ok(!/gây 1 sát thương|hồi phục 1|hồi 1 Máu|\+1 Sát|chịu 1 sát thương|nhận 1 sát thương/.test(c.desc),
    `mô tả cũ còn sót: ${c.name} — ${c.desc}`);
}
assert.ok(deck.find(c => c.name === "Áo Bào Hoàng Tộc").desc.includes("140 máu sau giảm Trí"));
assert.ok(deck.find(c => c.name === "Bánh Chưng").desc.includes("70 máu"));
assert.ok(deck.find(c => c.name === "Miếng Trầu").desc.includes("87,5 sát thương"));
assert.notEqual(createDeck(144).length, 144, "thẻ #18: legacy 144 khóa khỏi bề mặt chế độ");
assert.equal(getModeRules("2v2").deckSize, 104); // Bệ hạ chốt bộ 104 cho 2v2 (2026-12-28)
console.log("PASS bo 144 lam lai: Tram46 Do34 Banh6 Trau6 Cam29 Trang23, 4 mau x36, so7=10");
