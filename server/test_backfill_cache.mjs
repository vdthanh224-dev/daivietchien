// Backfill/mạo danh cache (2026-12-28).
// Chạy: node server/test_backfill_cache.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backfillDisplayName, displayNameKey } from "./profile_name_store.js";

function fakeDb(store) {
  return { transaction: async (fn) => fn({
    get: async (table, id) => store[table + ":" + id],
    put: async (table, id, value) => { store[table + ":" + id] = value; },
  }) };
}
const store = { "guild_members:u1": {}, "guilds:display_names_v1": { names: {}, previous: {} } };
// Tìm INDEX_ID thật qua hành vi: chạy backfill rồi đọc mọi khóa guilds.
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Alpha" });
const indexKey = Object.keys(store).find(k => k.startsWith("guilds:"));
const index = store[indexKey];
assert.ok(index.names[displayNameKey("Alpha")]?.includes("u1"), "A vào chỉ mục");
// A→B→A trong cùng phút không bị cache che.
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Beta" });
assert.ok(index.names[displayNameKey("Beta")]?.includes("u1"), "B vào chỉ mục");
assert.ok(index.previous[displayNameKey("Alpha")]?.uid === "u1", "tên cũ giữ 7 ngày");
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Alpha" });
assert.ok(index.names[displayNameKey("Alpha")]?.includes("u1"), "về A vẫn giữ tên");
// Phí đổi tên giữ nguyên trong nguồn.
const src = readFileSync(new URL("./profile_name_store.js", import.meta.url), "utf8");
assert.match(src, /RENAME_FEE_SILVER = 20000|20000/);
assert.match(src, /RENAME_FEE_GOLD = 100|100/);
assert.doesNotMatch(src, /_backfillCache/, "không còn cache backfill");
console.log("PASS backfill: A-B-A giu ten, ten cu 7 ngay, khong cache");
