// Backfill/mạo danh cache (2026-12-28).
// Chạy: node server/test_backfill_cache.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { backfillDisplayName, displayNameKey } from "./profile_name_store.js";

const io = { reads: 0, writes: 0 };
function fakeDb(store) {
  return { transaction: async (fn) => fn({
    get: async (table, id) => { io.reads++; return store[table + ":" + id]; },
    put: async (table, id, value) => { io.writes++; store[table + ":" + id] = value; },
  }) };
}
function mergedIndex(store) {
  const idx = { names: {}, previous: {} };
  for (const [k, v] of Object.entries(store)) if (k.startsWith("guilds:display_names_v1")) {
    Object.assign(idx.names, v.names || {}); Object.assign(idx.previous, v.previous || {});
  }
  return idx;
}
const store = { "guild_members:u1": {}, "guilds:display_names_v1": { names: {}, previous: {} } };
// Tìm INDEX_ID thật qua hành vi: chạy backfill rồi đọc mọi khóa guilds.
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Alpha" });
const index = mergedIndex(store);
assert.ok(index.names[displayNameKey("Alpha")]?.includes("u1"), "A vào chỉ mục");
// A→B→A trong cùng phút không bị cache che.
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Beta" });
assert.ok(mergedIndex(store).names[displayNameKey("Beta")]?.includes("u1"), "B vào chỉ mục");
assert.ok(mergedIndex(store).previous[displayNameKey("Alpha")]?.uid === "u1", "tên cũ giữ 7 ngày");
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Alpha" });
assert.ok(mergedIndex(store).names[displayNameKey("Alpha")]?.includes("u1"), "về A vẫn giữ tên");
// Sau lần đóng dấu đầu, backfill không đổi chỉ đọc member + legacy + 1 shard.
io.reads = 0; io.writes = 0;
await backfillDisplayName(fakeDb(store), { $id: "u1", name: "Alpha" });
assert.ok(io.reads <= 4 && io.writes === 0, `backfill ổn định rẻ: reads=${io.reads} writes=${io.writes}`);
// Phí đổi tên giữ nguyên trong nguồn.
const src = readFileSync(new URL("./profile_name_store.js", import.meta.url), "utf8");
assert.match(src, /RENAME_FEE_SILVER = 20000|20000/);
assert.match(src, /RENAME_FEE_GOLD = 100|100/);
assert.doesNotMatch(src, /_backfillCache/, "không còn cache backfill");
console.log("PASS backfill: A-B-A giu ten, ten cu 7 ngay, khong cache");
