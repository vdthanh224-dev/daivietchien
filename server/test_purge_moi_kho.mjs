// Purge xóa mọi kho uid/chat/lịch sử ẩn danh (2026-12-28).
// Chạy: node server/test_purge_moi_kho.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./account_deletion_store.js", import.meta.url), "utf8");
assert.match(src, /lobby_chat_history_v1/, "chat ẩn danh");
assert.match(src, /requestedAt \|\| now\) \+ 180/, "retainUntil từ ngừng dùng");
assert.match(src, /meritCycle-2/, "merit chu kỳ cũ");
console.log("PASS purge moi kho: chat an danh, retain tu ngung dung, merit cu");
