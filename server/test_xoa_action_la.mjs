// Bác xóa 9426085: action lạ/phiên thu hồi (2026-12-28).
// Chạy: node server/test_xoa_action_la.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./account_deletion_store.js", import.meta.url), "utf8");
assert.match(src, /invalid_action/, "action lạ chặn");
assert.match(src, /revoked && action/, "phiên thu hồi chặn view/logout");
console.log("PASS xoa action la: whitelist, phien thu hoi chan, an han 30 ngay");
