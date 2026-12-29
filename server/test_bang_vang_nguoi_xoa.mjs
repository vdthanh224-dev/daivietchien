// Bảng Vàng: hồ sơ cũ không hồi sinh người đã xóa/chờ xóa.
// Chạy: node server/test_bang_vang_nguoi_xoa.mjs
import assert from "node:assert/strict";
import { buildLeaderboard, withViewer } from "./leaderboard_store.js";
import { sweepDeletions } from "./account_deletion_store.js";

const alive = { userId: "alive", member: { displayName: "Còn Sống", pvpRank: 100 } };
const goneRow = { userId: "gone", member: { displayName: "Đã Xóa", pvpRank: 9999, deletedAt: 1 } };
const lockedRow = { userId: "locked", member: { displayName: "Chờ Xóa", pvpRank: 9998, deletion: { locked: true, hidden: true } } };
const names = (entries) => entries.map((e) => e.name);

// Hồ sơ RAM online/socket cũ của người đã xóa/chờ xóa không hồi sinh họ.
assert.deepEqual(names(buildLeaderboard([alive, goneRow, lockedRow], [
  { userId: "gone", userName: "Đã Xóa", online: true },
  { userId: "locked", userName: "Chờ Xóa", socket: { readyState: 1 } },
])), ["Còn Sống"]);
// Hàng trùng một sống một xóa: dấu xóa thắng, bất kể thứ tự.
assert.deepEqual(names(buildLeaderboard([
  { userId: "gone", member: { displayName: "Hồ Sơ Cũ", pvpRank: 5000 } }, goneRow, alive,
])), ["Còn Sống"]);
assert.deepEqual(names(buildLeaderboard([goneRow,
  { userId: "gone", member: { displayName: "Hồ Sơ Cũ", pvpRank: 5000 } }, alive,
])), ["Còn Sống"]);
// Viewer đã xóa/chờ xóa không tự thêm mình; viewer sống chưa có sổ vẫn thấy mình.
assert.deepEqual(names(buildLeaderboard([alive, goneRow], [], { userId: "gone", name: "Đã Xóa" })), ["Còn Sống"]);
assert.deepEqual(names(buildLeaderboard([alive], [], { userId: "newbie", name: "Tân Thủ" })).sort(),
  ["Còn Sống", "Tân Thủ"].sort());
assert.deepEqual(names(withViewer(buildLeaderboard([alive]), { userId: "gone", name: "Đã Xóa" }, ["gone"])),
  ["Còn Sống"]);
assert.deepEqual(names(withViewer(buildLeaderboard([alive]), { userId: "gone", name: "Đã Xóa", deletedAt: 1 })),
  ["Còn Sống"]);
// Người đã purge không còn hàng sổ: tombstone chặn hồ sơ cũ online.
assert.deepEqual(names(buildLeaderboard([alive],
  [{ userId: "purged", userName: "Hồ Sơ Cũ", online: true }], null, {}, Date.now(),
  { purged: { deletedAt: 1 } })), ["Còn Sống"]);
// Hồ sơ mang dấu xóa cũng bị loại và kéo theo hàng sống cùng uid.
assert.deepEqual(names(buildLeaderboard([alive,
  { userId: "sneaky", member: { displayName: "Lén", pvpRank: 9000 } }],
  [{ userId: "sneaky", userName: "Lén", online: true, deletion: { locked: true } }])), ["Còn Sống"]);

// Purge quét cả chỉ mục Bảng Vàng/cosmetic cũ, giữ người khác nguyên.
{
  const records = new Map([
    ["guild_members/u_del", { name: "Xóa", deletion: { requestedAt: 1, deleteAt: 2, locked: true, hidden: true } }],
    ["guilds/account_deletions_v1", { u_del: 2 }],
    ["guilds/leaderboard_index_v1", { u_del: { name: "Xóa" }, u_keep: { name: "Giữ" } }],
    ["guilds/cosmetic_index_v1", { u_del: { avatar_frame: "gold" }, u_keep: { avatar_frame: "silver" } }],
  ]);
  const db = { transaction: async (work) => work({
    get: async (c, id) => structuredClone(records.get(c + "/" + id) ?? null),
    put: async (c, id, v) => records.set(c + "/" + id, structuredClone(v)),
    remove: async (c, id) => records.delete(c + "/" + id),
  }) };
  assert.equal(await sweepDeletions(db, 1000), 1);
  assert.deepEqual(Object.keys(records.get("guilds/leaderboard_index_v1")), ["u_keep"]);
  assert.deepEqual(Object.keys(records.get("guilds/cosmetic_index_v1")), ["u_keep"]);
  assert.ok(!records.has("guild_members/u_del"), "hàng thành viên đã purge bị gỡ");
  assert.ok(records.get("guilds/deletion_retention_v1")?.u_del?.deletedAt, "tombstone còn để chặn hồi sinh");
}
console.log("PASS bang vang nguoi xoa: ho so cu/viewer/trung hang/tombstone khong hoi sinh, purge quet chi muc cu");
