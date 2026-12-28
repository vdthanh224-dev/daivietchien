// Bác cấp skin 85aa246 merge sở hữu (2026-12-28).
// Chạy: node server/test_skin_merge_so_huu.mjs
import assert from "node:assert/strict";
import { normalizeEquippedSkins } from "./hero_level_store.js";
assert.deepEqual(normalizeEquippedSkins({"09":"trieu_thi_trinh_dac_biet"}, ["trieu_thi_trinh_dac_biet"], [9]), {9:"trieu_thi_trinh_dac_biet"});
assert.deepEqual(normalizeEquippedSkins({9:"trieu_thi_trinh_dac_biet"}, ["trieu_thi_trinh_dac_biet"], []), {}, "chưa sở hữu tướng bỏ");
assert.deepEqual(normalizeEquippedSkins({1:"bat_ky_dac_biet"}, ["bat_ky_dac_biet"], [true]), {}, "true không thành 1");
console.log("PASS skin merge so huu: alias 09, chua so huu bo, rac bo");
