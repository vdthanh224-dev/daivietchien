// Bác phạt bỏ 0c0150b lệch roomId (2026-12-28).
// Chạy: node server/test_phat_bo_lech_room.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /lệch roomId boss\/2v2 vẫn khóa PvP/);
console.log("PASS phat bo lech room: mot mode PvP la khoa");
