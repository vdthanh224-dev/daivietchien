// Lan02 tang-toc24 — G09 descriptor song46 sau phan 2026-12-31 06:17:
// sat thuong ky nang giu nguyen so goc (khong nhan thang), giam giu nguyen.
// 33 san sang + 5 khoa TAN_CONG trong 13 nghen -> DA_THANG_GIU_NGUYEN;
// 13 nghen giu nguyen nhom (nhan/side/pham vi), thi hanh 0, co tat/rong.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DESCRIPTOR46_G09, THANG_GIU_NGUYEN_G09, summarySong46G09,
  kiemDescriptor46G09, song46ConfigSummaryG09,
} from "./functions/game-engine/src/policySong46G09.js";
import { descriptorSummaryG09 } from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200Summary } from "./functions/game-engine/src/handler200.js";

assert.equal(THANG_GIU_NGUYEN_G09, "DA_THANG_GIU_NGUYEN");
const s = summarySong46G09();
assert.equal(s.tong, 46); assert.equal(s.sanSangChuanHoa, 33);
assert.equal(s.nghenPhan, 13); assert.equal(s.thiHanhHieuUng, 0);
assert.deepEqual({ ...s.theoThang }, {
  DA_THANG_GIU_NGUYEN: 38, CHUA_CHOT_H13_KHONG_TU_NHAN: 6, DA_THANG_THEO_LOAI: 2,
});
const ready = DESCRIPTOR46_G09.filter((d) => d.sanSangChuanHoa);
const nghen = DESCRIPTOR46_G09.filter((d) => d.nghenPhan);
assert.equal(ready.length, 33); assert.equal(nghen.length, 13);
for (const d of ready) assert.equal(d.thangTrangThai, "DA_THANG_GIU_NGUYEN", d.key);
// 5 khoa TAN_CONG trong 13 nghen: chi go nghen thang, nhom giu nguyen
const nghenGiu = nghen.filter((d) => d.thangTrangThai === "DA_THANG_GIU_NGUYEN");
assert.deepEqual(nghenGiu.map((d) => d.key).sort(), [
  "CT0010_BO_CAI", "CT0010_CHAN_TINH", "CT0010_LE_NHAC_TRIEU",
  "CT0010_LONG_NGONG", "CT0010_TRUNG_VUONG",
]);
assert.deepEqual(Object.fromEntries(nghenGiu.map((d) => [d.key, d.nhom])), {
  CT0010_BO_CAI: "SIDE_CHUA_RO_CHO_PHAN",
  CT0010_CHAN_TINH: "LECH_NHAN_CHO_PHAN",
  CT0010_LE_NHAC_TRIEU: "PHE2_PHAM_VI_CHUA_CHOT",
  CT0010_LONG_NGONG: "LECH_NHAN_CHO_PHAN",
  CT0010_TRUNG_VUONG: "SIDE_CHUA_RO_CHO_PHAN",
});
// 8 nghen con lai (khong so TAN_CONG) giu thang goc + nhom goc
const nghenCon = nghen.filter((d) => d.thangTrangThai !== "DA_THANG_GIU_NGUYEN");
assert.deepEqual(nghenCon.map((d) => d.key).sort(), [
  "CT0010_BACH_VIET", "CT0010_CHUA_TRINH_DAU", "CT0010_CO_LOA",
  "CT0010_DAN_THAN", "CT0010_HAT_MON", "CT0010_NOI_NGHIEP",
  "CT0010_THAI_TONG_THINH", "CT0010_TRONG_DONG",
]);
assert.equal(nghen.filter((d) => d.nhom === "LECH_NHAN_CHO_PHAN").length, 5);
assert.equal(nghen.filter((d) => d.nhom === "SIDE_CHUA_RO_CHO_PHAN").length, 5);
assert.equal(nghen.filter((d) => d.nhom === "PHE2_PHAM_VI_CHUA_CHOT").length, 3);
for (const d of DESCRIPTOR46_G09) {
  assert.equal(d.thiHanhHieuUng, false, d.key);
  assert.equal(kiemDescriptor46G09({ ...d }).ok, true, d.key);
  for (const k of Object.keys(d))
    assert.ok(!/satThuong|damage|heSo|thangSo|multiplier/i.test(k), d.key + " truong so " + k);
  // mutation thangTrangThai phai chan
  const fake = { ...d, thangTrangThai: "CHUA_CHOT_H13_KHONG_TU_NHAN" };
  if (d.thangTrangThai !== fake.thangTrangThai)
    assert.equal(kiemDescriptor46G09(fake).ok, false, d.key + " mutation thang");
}
const st = song46ConfigSummaryG09();
assert.equal(st.enabled, false); assert.deepEqual([...st.allowlist], []);
const reg = handler200Summary();
assert.equal(reg.chuaPolicy, 46); assert.equal(reg.chuaHieuUngEngine, 150);
const ds = descriptorSummaryG09();
assert.equal(ds.sanSangTienKiem, 0); assert.equal(ds.thiHanhHieuUng, 0);
// Nguon descriptor khong chua he so thang so (TAN_CONG chi la nhan phan loai)
for (const f of ["policySong46G09.js", "descriptorPolicyG09.js"]) {
  const src = readFileSync(new URL("./functions/game-engine/src/" + f, import.meta.url), "utf8");
  assert.ok(!/2\.5|2,5/.test(src.replace(/\/\/.*/g, "")), f + " chua he so thang");
}
for (const f of ["gameEngine.js", "main.js"]) {
  const src = readFileSync(new URL("./functions/game-engine/src/" + f, import.meta.url), "utf8");
  assert.ok(!/policySong46|Song46G09/.test(src), f + " da noi wiring song46");
}
console.log("THANG " + JSON.stringify(s.theoThang));
console.log("PASS lan02-thang-giu-nguyen 38 DA_THANG_GIU_NGUYEN (33 san sang + 5 TAN_CONG nghen) / 13 nghen giu nhom / thi hanh 0 / co tat / allowlist rong");
console.log("NGHEN_TAN_CONG_GIU " + nghenGiu.map((d) => d.key).join(","));
console.log("NGHEN_CON_THANG_GOC " + nghenCon.map((d) => d.key + ":" + d.thangTrangThai).join(","));
