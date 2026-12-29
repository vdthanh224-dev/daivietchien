// Khu Đổi Quân Đoàn: giá nhân đôi Hộ Bộ, không trần, mảnh khóa danh
// tính 100 mới, delta thật + biên lai chống gửi đôi.
// Chạy: node server/test_khu_doi_gia.mjs
import assert from "node:assert/strict";
import { guildAction, GUILD_ECONOMY, GUILD_SHOP_HERO_SHARD_KEYS } from "./guild_store.js";

assert.deepEqual(GUILD_ECONOMY.shop.map((s) => [s.id, s.price]), [
  ["material_common", 160], ["material_rare", 400], ["hero_shards", 600],
  ["command_token", 800], ["ngoc_ty", 1200], ["hero_ticket", 1600], ["skin_ticket", 2400],
]);
assert.equal(GUILD_SHOP_HERO_SHARD_KEYS.length, 100);
assert.ok(GUILD_SHOP_HERO_SHARD_KEYS.includes(101) && GUILD_SHOP_HERO_SHARD_KEYS.includes(110),
  "Hồng Bàng 101-110 có khóa mảnh");
assert.ok(GUILD_SHOP_HERO_SHARD_KEYS.includes(1100), "tướng chưa nối có khóa ngân hàng 1000+poolIndex");

const records = new Map();
let queue = Promise.resolve();
const db = { records, transaction(work) {
  const next = queue.then(async () => {
    const staged = new Map([...records].map(([k, v]) => [k, structuredClone(v)]));
    const out = await work({
      get: async (c, id) => structuredClone(staged.get(c + "/" + id) || null),
      put: async (c, id, v) => staged.set(c + "/" + id, structuredClone(v)),
      remove: async (c, id) => staged.delete(c + "/" + id),
    });
    records.clear(); for (const [k, v] of staged) records.set(k, v); return out;
  });
  queue = next.catch(() => {}); return next;
} };
const now = Date.parse("2026-12-29T10:00:00+07:00");
records.set("guilds/g_TEST", { name: "Test", tag: "TEST", leader: "u1", deputies: [], members: ["u1"],
  level: 3, fund: 0, boss: null, log: [], migratedV2: true, joinMode: "open", memberActive: { u1: now } });
records.set("guild_members/u1", { name: "U1", guild: "g_TEST", role: "LEADER", joinedAt: now - 86400000,
  silver: 0, gold: 0, tickets: 0, skinTickets: 0, tokens: 0, shards: {}, materials: {},
  contrib: { g_TEST: 10000 }, receipts: {}, migratedV2: true });
const user = { $id: "u1", name: "U1", prefs: {} };
const run = (input) => guildAction(db, user, input, null, now);

// View: giá mới, không trần, danh sách chọn mảnh đúng 100 khóa mới.
let out = await run({ action: "view" });
assert.deepEqual(out.shop.map((s) => s.price), [160, 400, 600, 800, 1200, 1600, 2400]);
assert.ok(out.shop.every((s) => s.limit === null && s.unlimited === true), "không khôi phục trần");
const heroChoices = out.shop.find((s) => s.id === "hero_shards").heroChoices;
assert.equal(heroChoices.length, 100);
assert.ok(heroChoices.some((h) => h.key === 101 && h.name === "Lạc Long Quân" && h.playable));
assert.ok(heroChoices.some((h) => h.key === 1100 && h.playable === false));

// Đổi vật liệu: delta đủ giá đã trừ, số dư sau, vật thật đã cộng, biên lai.
out = await run({ action: "guild_shop_buy", itemId: "material_common", choice: "dong_do", requestId: "kd-1" });
assert.equal(out.contrib, 10000 - 160);
assert.deepEqual(
  [out.shopDelta.price, out.shopDelta.contribBefore, out.shopDelta.contribAfter, out.shopDelta.receiptId],
  [160, 10000, 9840, "kd-1"]);
assert.deepEqual(out.shopDelta.granted, { materials: { dong_do: 5 } });
assert.equal(out.wallet.materials.dong_do, 5);
// Gửi đôi cùng requestId không trừ/cộng lần hai.
out = await run({ action: "guild_shop_buy", itemId: "material_common", choice: "dong_do", requestId: "kd-1" });
assert.equal(out.duplicate, true); assert.equal(out.contrib, 9840);
assert.equal(out.wallet.materials.dong_do, 5);

// Mảnh Hồng Bàng 101 và tướng chưa nối khóa 1100 đều đổi được, delta rõ.
out = await run({ action: "guild_shop_buy", itemId: "hero_shards", choice: 101, requestId: "kd-2" });
assert.equal(out.contrib, 9840 - 600);
assert.deepEqual(out.shopDelta.granted, { shards: { 101: 5 } });
assert.equal(out.shopDelta.heroName, "Lạc Long Quân"); assert.equal(out.shopDelta.playable, true);
out = await run({ action: "guild_shop_buy", itemId: "hero_shards", choice: 1100, requestId: "kd-3" });
assert.deepEqual(out.shopDelta.granted, { shards: { 1100: 5 } });
assert.equal(out.shopDelta.playable, false); assert.equal(out.shopDelta.poolIndex, 100);
// Mã cũ ngoài danh sách 100 mới bị chặn trước khi trừ.
const before = out.contrib;
for (const bad of [2, 100, 111, 1000, 1101, "abc", null]) {
  await assert.rejects(run({ action: "guild_shop_buy", itemId: "hero_shards", choice: bad }),
    /danh sách 100 mới/);
}
out = await run({ action: "view" });
assert.equal(out.contrib, before, "mã sai không trừ cống hiến");

// Vé giá mới + không trần: đổi Vé Skin hai lần liên tiếp khi đủ cống hiến.
out = await run({ action: "guild_shop_buy", itemId: "skin_ticket", requestId: "kd-4" });
assert.equal(out.shopDelta.price, 2400); assert.deepEqual(out.shopDelta.granted, { skinTickets: 1 });
out = await run({ action: "guild_shop_buy", itemId: "skin_ticket", requestId: "kd-5" });
assert.equal(out.wallet.skinTickets, 2, "không trần số lượng");
// Thiếu cống hiến không trừ gì.
const m = records.get("guild_members/u1"); m.contrib.g_TEST = 100; records.set("guild_members/u1", m);
await assert.rejects(run({ action: "guild_shop_buy", itemId: "material_common", choice: "dong_do" }),
  /Không đủ cống hiến/);
out = await run({ action: "view" }); assert.equal(out.contrib, 100);
console.log("PASS khu doi gia: nhan doi 160..2400, khong tran, manh khoa 100 moi, delta+bien lai");
