// Rà đơn vị skill giảm/hồi log số thật (2026-12-28), trước mô phỏng.
// Thang: 1 đơn vị cũ = 70 máu lớn; cộng Trảm +35; Áo Bào 140 sau Trí.
// Chạy: node server/test_don_vi_skill.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.ok(!src.includes("damage = Math.max(0, damage - 1)"), "không giảm 1 tuyệt đối");
assert.match(src, /Giữ Làng\] giảm \$\{bigUnit\(state\) \* \(state\.bigStats \? 3 : 1\)\}/, "Giữ Làng log 210");
assert.match(src, /Mở Đất\] chắc chắn giảm \$\{bigUnit\(state\) \* \(state\.bigStats \? 2 : 1\)\}/, "Mở Đất log 140");
assert.match(src, /Hộ Quốc\] giảm \$\{bigUnit\(state\) \* \(state\.bigStats \? 2 : 1\)\}/, "Hộ Quốc log 140");
assert.match(src, /Nam Đế\] chỉ hồi \$\{state\.bigStats \? 140 : 1\} máu/, "Nam Đế hồi log 140");
assert.match(src, /TRAN_TAY[\s\S]{0,400}state\.bigStats \? 35 : 1/, "Trấn Tây giảm 35");
console.log("PASS don vi skill: giam/hoi log so that, khong giam 1 tuyet doi");
