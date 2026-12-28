// Bác phạt bỏ b0ae100: khai mode lách khóa draft (2026-12-28).
// Chạy: node server/test_phat_bo_mode.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(src, /serverRoom\?\.modeId/, "mm_join gate mode từ phòng server");
assert.match(src, /serverDraftMode = room\?\.draft\?\.modeId/, "JOIN_DRAFT gate mode từ draft server");
assert.match(src, /startedRoster\(roomId\)\?\.modeId/, "JOIN_DRAFT xét roster server");
assert.match(src, /penalty_write_failed/, "ghi phạt lỗi không nuốt im lặng");
assert.ok(!src.includes('accountGate(draftAccount, "join_draft", payload.modeId'), "không tin mode client JOIN_DRAFT");
console.log("PASS phat bo mode: gate server mode, penalty error hien");
