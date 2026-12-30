import assert from "node:assert/strict";
import {
  KHOA_CON_LAI_DONG_A_G09, KHOA_KY_THUAT_THU_HEP_G09,
  tongKetDongAConLaiG09, configureDongAConLaiG09,
  dongAConLaiConfigSummaryG09, kiemDanhSachNguoiRutDongAG09,
} from "./functions/game-engine/src/g09DongAConLaiGate.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 1. Kiem ke: 50 = 40 sach + 10 con lai, tat ca CO_LO, 2 ky thuat + 8 cho chot.
const t = tongKetDongAConLaiG09();
ok(t.kyNangPhe3 === 50 && t.sachKeHoachKho === 40 && t.conLai === 10, "50=40+10");
ok(t.theoNghen.KY_THUAT_THU_HEP === 2 && t.theoNghen.CHO_CHOT === 8, "2+8");
ok(KHOA_CON_LAI_DONG_A_G09.every((r) => r.chan.includes("CO_LO") && r.lo.length >= 1), "CO_LO+lo");
ok(KHOA_CON_LAI_DONG_A_G09.some((r) => r.key === "DD47_SUNG_THAN_CO"
  && r.loaiNghen === "CHO_CHOT"), "Sung Than Co cho chot");
console.log("maBam", t.maBam);

// 2. Mac dinh tat, allowlist rong; configure tu choi ca 10 + khoa la/sach.
ok(dongAConLaiConfigSummaryG09().enabled === false
  && dongAConLaiConfigSummaryG09().allowlist.length === 0, "mac dinh tat/rong");
const c = configureDongAConLaiG09({
  enabled: true,
  allowlist: [...KHOA_CON_LAI_DONG_A_G09.map((r) => r.key), "KHOA_LA", "DD47_NHUONG_NGOI_SOM"],
});
ok(c.enabled === false && c.allowlist.length === 0 && c.tuChoi.length === 12, "tu choi 12");
ok(c.tuChoi.filter((x) => x.ma === "CHO_CHOT_CA").length === 8, "8 cho chot");
ok(c.tuChoi.filter((x) => x.ma === "CON_NGHEN_KY_THUAT_CHUA_WIRING").length === 2, "2 ky thuat");
ok(c.thiHanhHieuUng === 0 && c.dotBien === false, "thi hanh 0");

// 3. Validator thu hep 2 khoa ky thuat.
for (const key of KHOA_KY_THUAT_THU_HEP_G09) {
  ok(kiemDanhSachNguoiRutDongAG09({ key, actorId: "a", nguoiRutIds: ["b"] }).dat, key + " 1 nguoi");
  ok(kiemDanhSachNguoiRutDongAG09({ key, actorId: "a", nguoiRutIds: ["b", "c"] }).dat, key + " 2 nguoi");
  for (const [ids, ma] of [[[], "SO_NGUOI_RUT_NGOAI_1_2"],
    [["b", "c", "d"], "SO_NGUOI_RUT_NGOAI_1_2"], [["a"], "NGUOI_RUT_LA_ACTOR"],
    [["b", "b"], "NGUOI_RUT_TRUNG"], [[1], "ID_KHAC_KIEU"], [[""], "ID_RONG"]]) {
    const r = kiemDanhSachNguoiRutDongAG09({ key, actorId: "a", nguoiRutIds: ids });
    ok(!r.dat && r.ma === ma && r.thiHanhHieuUng === 0, key + " chan " + ma);
  }
}
ok(kiemDanhSachNguoiRutDongAG09({ key: "DD47_SUNG_THAN_CO", actorId: "a", nguoiRutIds: ["b"] }).ma === "CHO_CHOT_CA", "ca cho chot khong qua validator");
ok(kiemDanhSachNguoiRutDongAG09({ key: "DD47_LAM_SON_NGHIA", actorId: "a", nguoiRutIds: ["b"], tiem: 1 }).ma === "TRUONG_LA", "truong la");
ok(kiemDanhSachNguoiRutDongAG09({}).dat === false, "rong fail-closed");

console.log(`PASS ${n} assert, con lai 10 (2 ky thuat/8 cho chot), thi hanh 0`);
