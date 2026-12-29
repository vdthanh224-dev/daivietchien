// Trần heroId 148: tướng 111/148 không bị lọc sở hữu/cấp/skin/xếp hạng.
// Chạy: node server/test_tran_148.mjs
import assert from "node:assert/strict";
import { accountLevelView } from "./account_level_store.js";
import { normalizeHeroLevels, normalizeEquippedSkins } from "./hero_level_store.js";
import { collectionPoints } from "./leaderboard_store.js";

const member = {
  accountExp: 0,
  ownedHeroes: [111, 148, 149, 0],
  skins: ["skin_hero_111", "skin_hero_148", "skin_hero_149"],
  equippedSkins: { 111: "skin_hero_111", 148: "skin_hero_148", 149: "skin_hero_149" },
  heroLevels: { 111: 2, 148: 2, 149: 2 },
};
const view = accountLevelView(member);
assert.deepEqual(view.ownedHeroes, [111, 148], "sở hữu giữ 111/148, lọc 149");
assert.deepEqual(view.skins, ["skin_hero_111", "skin_hero_148"], "skin giữ 111/148");
assert.deepEqual(view.equippedSkins, { 111: "skin_hero_111", 148: "skin_hero_148" });
assert.deepEqual(view.heroLevels, { 111: 2, 148: 2 });
assert.deepEqual(normalizeHeroLevels({ 111: 2, 148: 2, 149: 2 }), { 111: 2, 148: 2 });
assert.deepEqual(
  normalizeEquippedSkins({ 148: "skin_hero_148" }, ["skin_hero_148"], [148]),
  { 148: "skin_hero_148" });
// Bảng xếp hạng: 2 tướng x4 + 2 skin thường x3 = 14; 149 không tính.
assert.equal(collectionPoints(member), 14, "collectionPoints tính 111/148");
console.log("PASS tran 148: so huu/cap/skin/xep hang giu 111 va 148, loc 149");
