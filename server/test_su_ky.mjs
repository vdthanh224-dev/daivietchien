// Sử Ký view/record/claim một chuẩn hóa (2026-12-28).
// Chạy: node server/test_su_ky.mjs
import assert from "node:assert/strict";
import { normalizeChronicleProgress, normalizeChronicleGold } from "./chronicle_store.js";

// Gold thắng silver mọi thứ tự alias.
assert.deepEqual(normalizeChronicleProgress({ "01": "silver", 1: "gold" }), { 1: "gold" });
assert.deepEqual(normalizeChronicleProgress({ 1: "gold", "01": "silver" }), { 1: "gold" });
assert.deepEqual(normalizeChronicleProgress({ "1.0": "silver", "01": "gold" }), { 1: "gold" });
// Giá trị rác/chương rác bị bỏ, mảng giữ dấu theo chỉ số chương.
assert.deepEqual(normalizeChronicleProgress({ 1: "x", 2: true, 9: "gold", 3: "silver" }), { 3: "silver" });
assert.deepEqual(normalizeChronicleProgress([null, "gold", "silver"]), { 1: "gold", 2: "silver" });
assert.deepEqual(normalizeChronicleProgress("gold"), {});
// Mốc claim sớm nhất thắng, rác không khóa vĩnh viễn.
assert.deepEqual(normalizeChronicleGold({ "01": 2000, 1: 1000 }), { 1: 1000 });
assert.deepEqual(normalizeChronicleGold({ 1: 1000, "01": 2000 }), { 1: 1000 });
assert.deepEqual(normalizeChronicleGold({ 1: "x", 2: -5, 3: null, 4: 500 }), { 4: 500 });
assert.deepEqual(normalizeChronicleGold([null, 700, "x"]), { 1: 700 });
console.log("PASS su ky: gold thang alias, moc som nhat, rac bi bo, view/record/claim mot chuan");
