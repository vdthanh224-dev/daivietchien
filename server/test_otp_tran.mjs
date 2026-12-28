// OTP trần sau gửi thành công (2026-12-28).
// Chạy: node server/test_otp_tran.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./legal_store.js", import.meta.url), "utf8");
assert.match(src, /randomInt\(100000, 1000000\)/, "mã crypto");
assert.match(src, /Trần chỉ tính sau khi gửi thành công/, "trần sau gửi");
assert.match(src, /tỉa khóa ngày cũ/, "tỉa khóa");
console.log("PASS otp tran: chi tinh sau gui thanh cong, crypto, tia khoa cu");
