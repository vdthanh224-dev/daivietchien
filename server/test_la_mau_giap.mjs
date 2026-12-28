// Lá màu Giáp Tây Sơn / Trấn Nam / Đào Cam Mộc (2026-12-28):
// cặp đúng Đen/Xanh Dương khớp engine+AI+mô tả+log; bốn màu
// Đỏ/Cam/Đen/Xanh Dương; tên tướng không đổi theo màu bài.
// Chạy: node server/test_la_mau_giap.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDeck, createDeck80, createDeck150, createDeck168, CARD_SUBTYPES } from "./functions/game-engine/src/deck.js";
import { firstEquipmentHook } from "./functions/game-engine/src/cardRegistry.js";
import { HEROES } from "./functions/game-engine/src/heroes.js";

const armor = { id: "GTS", name: "Giáp Tây Sơn", suit: "Xanh Dương", rank: 4, category: 1, subType: CARD_SUBTYPES.ARMOR };
const wearer = { equipments: [armor] };
for (const [suit, blocked] of [["Đen", true], ["Xanh Dương", true], ["Cam", false], ["Đỏ", false]]) {
  const slash = { id: "S", name: "Trảm", suit, rank: 5, category: 0, subType: CARD_SUBTYPES.ATTACK_NORMAL };
  assert.equal(Boolean(firstEquipmentHook(wearer, "blockSlash", { slash })), blocked,
    `Giáp Tây Sơn với Trảm ${suit}`);
}

// Mô tả lá trong bộ bài khớp cặp engine chạy.
const giap = createDeck80().find((c) => c.name === "Giáp Tây Sơn");
assert.ok(giap.desc.includes("Đen hoặc bài Xanh Dương"), giap.desc);
assert.ok(!giap.desc.includes("Cam"), giap.desc);

// Log engine không còn cặp Đen/Cam cho Giáp/Trấn Nam.
const engine = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.ok(engine.includes("[Giáp Tây Sơn] vô hiệu hóa Trảm bài Đen/Xanh Dương"));
assert.ok(engine.includes("Trảm thường Đen/Xanh Dương kích hoạt [Trấn Nam]"));
assert.ok(!engine.includes("Đen/Cam của") && !engine.includes("Đen/Cam kích hoạt"));

// Bốn màu duy nhất trong bộ theo chế độ, số lá đúng recipe.
for (const size of [104, 130, 208]) {
  const deck = createDeck(size);
  assert.equal(deck.length, size);
  assert.deepEqual([...new Set(deck.map((c) => c.suit))].sort(),
    ["Cam", "Xanh Dương", "Đen", "Đỏ"].sort());
}
// Bộ catalog mở rộng tên đúng số lá, alias cũ vẫn chạy.
assert.equal(createDeck168().length, 168);
assert.equal(createDeck150().length, 168);

// Tên tướng không bị đổi theo màu bài.
assert.equal(HEROES.HERO_38.name, "Đào Cam Mộc");
console.log("PASS la mau giap: Den/Xanh Duong khop engine/mo ta/log, 4 mau, deck 104/130/208/168, Dao Cam Moc");
