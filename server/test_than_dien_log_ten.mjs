// Bác Thần Điện cd7090f tên mới log (2026-12-28).
// Chạy: node server/test_than_dien_log_ten.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
for (const n of ["Trao Quyền","Tản Tài","Lam Sơn","Siết Vây","Mật Dấu"]) assert.ok(src.includes(n), n);
assert.ok(src.includes("[Nhiếp Chính]"), "Dương Vân Nga Nhiếp Chính");
assert.match(src, /Thất Trảm xong tắt tầm vô hạn/);
console.log("PASS than dien log ten moi, tat co tam");
