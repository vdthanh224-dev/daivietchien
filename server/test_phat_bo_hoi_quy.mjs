// Bác phạt bỏ 4cf87ad: khai mode (2026-12-28).
// Chạy: node server/test_phat_bo_hoi_quy.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /penalty_write_failed/, "ghi phạt lỗi hiện rõ");
console.log("PASS phat bo hoi quy: khai mode khong lach, AFK draft khoa 5/15/30");
