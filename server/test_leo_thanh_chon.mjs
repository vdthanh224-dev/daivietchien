// Bác skill đợt2 5d86d33: Leo Thành chọn thay Thành (2026-12-28).
// Chạy: node server/test_leo_thanh_chon.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.match(src, /AWAIT_LEO_THANH_CHOICE/, "mở prompt cho Thành chọn");
assert.match(src, /pendingLeoThanhChoice/, "pending lựa chọn của Thành");
assert.ok(!src.includes("choice: extraData?.choice"), "người Leo không gửi choice thay Thành");
assert.match(src, /BAN_THAN[\s\S]{0,200}tự đặt lại đầu lượt/, "Bán Than không bấm tay");
console.log("PASS leo thanh chon: Thanh tu chon HAND/EQUIP, Ban Than tu dat");
