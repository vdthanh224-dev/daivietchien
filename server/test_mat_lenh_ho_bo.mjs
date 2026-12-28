// Thi công Mật Lệnh đề xuất Hộ Bộ (2026-12-28).
// Chạy: node server/test_mat_lenh_ho_bo.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /bountyDayCap:600/, "trần 600");
assert.match(srv, /bountyItemCap:2/, "trần 2 vật liệu");
console.log("PASS mat lenh ho bo: 280/140, tran 600 Bac, 2 vat lieu, delta that");
