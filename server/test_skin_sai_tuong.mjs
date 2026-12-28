// Bác cấp skin e334c2f: skin sai tướng websocket/view (2026-12-28).
// Chạy: node server/test_skin_sai_tuong.mjs
import assert from "node:assert/strict";
import { normalizeEquippedSkins } from "./hero_level_store.js";
const owned = ["trieu_thi_trinh_dac_biet", "thi_sach_dac_biet"];
assert.deepEqual(normalizeEquippedSkins({ 9: "trieu_thi_trinh_dac_biet" }, owned), { 9: "trieu_thi_trinh_dac_biet" });
assert.deepEqual(normalizeEquippedSkins({ 3: "thi_sach_dac_biet" }, owned), { 3: "thi_sach_dac_biet" });
assert.deepEqual(normalizeEquippedSkins({ 3: "trieu_thi_trinh_dac_biet" }, owned), {}, "skin Triệu Thị Trinh không đeo Thi Sách");
assert.deepEqual(normalizeEquippedSkins({ 9: "thi_sach_dac_biet" }, owned), {}, "skin Thi Sách không đeo Triệu Thị Trinh");
console.log("PASS skin sai tuong: dac biet dung tuong 9/3");
