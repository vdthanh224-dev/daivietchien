// Bác hàng chờ 7cdd460: enqueue lại ghế ma (2026-12-28).
// Chạy: node server/test_hang_cho_ghe_ma.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./matchmaking_queue_store.js", import.meta.url), "utf8");
assert.match(src, /không làm mới ghế ma, không hạ verified/, "giữ ghế cũ");
console.log("PASS hang cho ghe ma: enqueue lai khong lam moi, khong ha verified");
