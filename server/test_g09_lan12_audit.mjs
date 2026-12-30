// Lan12 tang-toc23 — audit G09 DD13/DD24/DD31/DD37/DD139, fail-closed.
// Khong doi thang TAN_CONG: descriptor khong mang so sat thuong/thang so,
// thangTrangThai giu CHUA_CHOT/null, thi hanh 0, co tat, allowlist rong.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DESCRIPTOR46_G09, summarySong46G09, song46ConfigSummaryG09 } from "./functions/game-engine/src/policySong46G09.js";
import { descriptorSummaryG09 } from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200Summary } from "./functions/game-engine/src/handler200.js";

const s = summarySong46G09();
assert.equal(s.tong, 46); assert.equal(s.sanSangChuanHoa, 33);
assert.equal(s.nghenPhan, 13); assert.equal(s.thiHanhHieuUng, 0);
assert.deepEqual(s.theoPhe, { HB: 43, TL: 3 });
const nghen = DESCRIPTOR46_G09.filter(d => d.nghenPhan);
assert.equal(nghen.length, 13);
assert.equal(nghen.filter(d=>d.nhom==="LECH_NHAN_CHO_PHAN").length, 5);
assert.equal(nghen.filter(d=>d.nhom==="SIDE_CHUA_RO_CHO_PHAN").length, 5);
assert.equal(nghen.filter(d=>d.nhom==="PHE2_PHAM_VI_CHUA_CHOT").length, 3);
for (const d of DESCRIPTOR46_G09) {
  assert.equal(d.thiHanhHieuUng, false);
  // 33 san sang: thang chua chot; DA_THANG_THEO_LOAI chi duoc o trong 13 nghen (thi hanh false)
  if (d.sanSangChuanHoa) assert.ok(/CHUA_CHOT|CHUA_THANG/.test(d.thangTrangThai ?? ""), d.key+" thang="+d.thangTrangThai);
  if (d.thangTrangThai === "DA_THANG_THEO_LOAI") assert.ok(d.nghenPhan && !d.thiHanhHieuUng, d.key);
  for (const k of Object.keys(d)) assert.ok(!/satThuong|damage|heSo|thangSo|multiplier/i.test(k), d.key+" truong so "+k);
}
const st = song46ConfigSummaryG09();
assert.equal(st.enabled, false); assert.deepEqual([...st.allowlist], []);
const reg = handler200Summary();
assert.equal(reg.chuaPolicy, 46); assert.equal(reg.chuaHieuUngEngine, 150);
assert.equal(reg.policyTheoTrangThai.CHUA_CO_POLICY_CHUAN, 46);
const ds = descriptorSummaryG09();
assert.equal(ds.sanSangTienKiem, 0); assert.equal(ds.thiHanhHieuUng, 0);
assert.equal(ds.chuaPolicy, 46); assert.equal(ds.chuaHieuUngEngine, 150);
// Nguon descriptor khong chua thang so TAN_CONG / 2.5
for (const f of ["policySong46G09.js","descriptorPolicyG09.js"]) {
  const src = readFileSync(new URL("./functions/game-engine/src/"+f, import.meta.url), "utf8");
  assert.ok(!/TAN_CONG|2\.5|2,5/.test(src.replace(/\/\/.*/g,"")), f+" chua thang so");
}
// Chua noi wiring: gameEngine/main khong tham chieu song46
for (const f of ["gameEngine.js","main.js"]) {
  const src = readFileSync(new URL("./functions/game-engine/src/"+f, import.meta.url), "utf8");
  assert.ok(!/policySong46|Song46G09/.test(src), f+" da noi wiring song46");
}
const thangCount = {};
for (const d of DESCRIPTOR46_G09) thangCount[d.thangTrangThai] = (thangCount[d.thangTrangThai] ?? 0) + 1;
console.log("THANG " + JSON.stringify(thangCount));
console.log("PASS lan12-audit 33 san sang / 13 nghen phan / thi hanh 0 / co tat / allowlist rong / thang TAN_CONG khong doi");
console.log("NGHEN13 " + nghen.map(d=>d.key).join(","));
