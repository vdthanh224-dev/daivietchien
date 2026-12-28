// Bác nhiệm vụ b0e9c62: chuẩn hóa không xóa tài sản (2026-12-28).
// Chạy: node server/test_nhiem_vu_tai_san.mjs
import assert from "node:assert/strict";
import { normalizeQuestMember } from "./checkin_store.js";
const m = normalizeQuestMember({ silver: "1234.9", gold: 7.9, tickets: "3", skinTickets: 2.5, accountExp: "999.9" });
assert.equal(m.silver, 1234); assert.equal(m.gold, 7); assert.equal(m.tickets, 3);
assert.equal(m.skinTickets, 2); assert.equal(m.accountExp, 999);
console.log("PASS nhiem vu tai san: thap phan/chuoi giu phan nguyen");
