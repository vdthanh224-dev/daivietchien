// Cấp tướng/skin (2026-12-28): một chuẩn Lv1|2 mọi view, alias gộp max,
// nâng cấp sổ hỏng sạch, equip cần sở hữu tướng.
// Chạy: node server/test_cap_skin.mjs
import assert from "node:assert/strict";
import { normalizeHeroLevels, heroLevelOf, normalizeEquippedSkins } from "./hero_level_store.js";
import { accountLevelView, accountLevelAction } from "./account_level_store.js";

assert.deepEqual(normalizeHeroLevels({ 9: 999 }), { 9: 2 }, "999 về Lv2, không Lv5");
assert.deepEqual(normalizeHeroLevels({ 9: 2, "09": 1 }), { 9: 2 }, "alias không hạ Lv2");
assert.deepEqual(normalizeHeroLevels({ 9: 1, "09": 2 }), { 9: 2 });
assert.deepEqual(normalizeHeroLevels([null, null, 2]), {}, "mảng rỗng");
assert.deepEqual(normalizeHeroLevels({ 9: "2", 3: true, 4: [2], 5: 1.9, 999: 2 }), { 9: 1, 3: 1, 4: 1, 5: 1 });
assert.equal(heroLevelOf([0, 0, 2], 2), 1, "profile mảng về Lv1");
assert.equal(heroLevelOf({ "09": 2 }, 9), 2);
assert.deepEqual(normalizeEquippedSkins({ 9: "trieu_thi_trinh_dac_biet", 3: "thi_sach_dac_biet" },
  ["trieu_thi_trinh_dac_biet"]), { 9: "trieu_thi_trinh_dac_biet" }, "chỉ skin sở hữu");

const view = accountLevelView({ accountExp: 0, heroLevels: { 9: 999, "09": 1 },
  skins: ["trieu_thi_trinh_dac_biet"], equippedSkins: { 9: "trieu_thi_trinh_dac_biet", 3: "thi_sach_dac_biet" },
  ownedHeroes: [9] });
assert.deepEqual(view.heroLevels, { 9: 2 });
assert.deepEqual(view.equippedSkins, { 9: "trieu_thi_trinh_dac_biet" });

function fakeDb(member) {
  return { transaction: async (fn) => fn({
    get: async () => member,
    put: async (_t, _id, value) => { Object.assign(member, value); },
  }) };
}
// Nâng cấp trên sổ 999: duplicate Lv2, không tiêu mảnh, sổ ghi sạch.
{
  const member = { accountExp: 0, ownedHeroes: [9], heroLevels: { 9: 999, "09": 1 }, shards: { 9: 50 }, skins: [] };
  const r = await accountLevelAction(fakeDb(member), { $id: "u1" }, { action: "hero_level_upgrade", heroId: 9 });
  assert.equal(r.duplicate, true);
  assert.equal(member.shards[9], 50);
  assert.deepEqual(member.heroLevels, { 9: 2 });
}
// Nâng cấp thật Lv1 -> Lv2 trừ 10 mảnh.
{
  const member = { accountExp: 0, ownedHeroes: [9], heroLevels: { 9: 1 }, shards: { 9: 12 }, skins: [] };
  const r = await accountLevelAction(fakeDb(member), { $id: "u1" }, { action: "hero_level_upgrade", heroId: 9 });
  assert.equal(r.upgraded.level, 2);
  assert.equal(member.shards[9], 2);
  assert.deepEqual(member.heroLevels, { 9: 2 });
}
// Equip skin Đặc Biệt khi chưa sở hữu tướng bị chặn; sở hữu rồi mới qua.
{
  const member = { accountExp: 0, ownedHeroes: [], heroLevels: {}, skins: ["trieu_thi_trinh_dac_biet"], equippedSkins: {} };
  const blocked = await accountLevelAction(fakeDb(member), { $id: "u1" },
    { action: "account_level_skin_equip", skinId: "trieu_thi_trinh_dac_biet" });
  assert.equal(blocked.code, "hero_not_owned");
  member.ownedHeroes = [9];
  const ok = await accountLevelAction(fakeDb(member), { $id: "u1" },
    { action: "account_level_skin_equip", skinId: "trieu_thi_trinh_dac_biet" });
  assert.equal(ok.equipped.heroId, 9);
}
console.log("PASS cap skin: Lv1|2 mot chuan, alias max, upgrade sach, equip can so huu tuong");
