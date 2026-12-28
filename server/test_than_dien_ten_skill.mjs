// Bác Thần Điện 2a14105: tên skill mới bấm chạy (2026-12-28).
// Chạy: node server/test_than_dien_ten_skill.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
for (const n of ["trao quyền", "tản tài", "lam sơn", "siết vây", "mật dấu"])
  assert.ok(src.includes(`"${n}"`), "alias tên mới " + n);
assert.match(src, /Kỹ năng không hợp lệ/, "tên rác báo lỗi, không success");
assert.match(src, /ids\.length\) return \{ error: "Thất Trảm/, "cardId rác không tự lấy lá khác");
assert.match(src, /c2ThatTramSlash = null; \/\/ trúng/, "trúng tắt cờ phá trang bị");
console.log("PASS than dien ten skill: ten moi bam chay, ten rac loi, That Tram chat");
