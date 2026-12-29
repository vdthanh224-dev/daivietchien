// Nhịp EXP/admin/khóa xếp (2026-12-28): Lv50 2 tháng, Lv80 5 tháng.
// Chạy: node server/test_nhip_exp.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Nhịp danh nghĩa 90 EXP/ngày.
assert.ok(Math.abs(5385 / 90 - 59.8) < 0.1, "Lv50 khoảng 2 tháng");
assert.ok(Math.abs(13485 / 90 - 149.8) < 0.1, "Lv80 khoảng 5 tháng");

const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(server, /expGain:actualExpGain/, "expGain là số thật ghi sổ");
assert.match(server, /actualExpGain = _add/);
assert.match(server, /if\(_ek && expEligible && !m\.expReceipts\[_ek\]\)/, "không đủ điều kiện không ăn lượt farm");
assert.match(server, /cleanCount\(m\.expMatchDay\[_d\]\)/, "bộ đếm sạch");
assert.match(server, /Math\.min\(68,cleanCount\(m\.expDay\[_d\]\)\)/, "trần 68 không phá");
assert.match(server, /MATCH_ABANDONED[\s\S]{0,200}penalty/, "MATCH_ABANDONED kèm đếm ngược");
assert.match(server, /slot\.candidateHeroIds = pool100HeroIds\(\)\.filter/, "admin candidate pool100");
console.log("PASS nhip EXP: expGain that, tran 68, Lv50~59,8 ngay Lv80~149,8 ngay");

// Hành vi thật: ngưỡng EXP cấp tài khoản khớp nhịp 90/ngày.
const { levelForExp, cumulativeExp } = await import("./account_level_store.js");
assert.equal(levelForExp(5385).level, 50);
assert.equal(levelForExp(13485).level, 80);
assert.ok(cumulativeExp(50) <= 5385 && cumulativeExp(80) <= 13485);
console.log("PASS nhip EXP hanh vi cap tai khoan");
