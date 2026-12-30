// Test G09 lan02 tang-toc21: cong ra so cung Dong A DD31/DD37
// (staging, co tat, allowlist rong, khong doi can bang chua phan).
// Chay tu server/: node test_g09_dong_a_so_cung.mjs
import assert from "node:assert/strict";
import {
  raSoCungDongAG09, configureDongASoCungG09, kiemDeXuatDoiSoDongAG09,
  MA_BAM_SO_CUNG_DONG_A_G09,
} from "./functions/game-engine/src/g09DongASoCungGate.js";

let nhom = 0;
const ok = (ten) => { nhom += 1; console.log(`PASS ${nhom}. ${ten}`); };

// 1. Du 25 tuong / 50 ky nang / 2 slot, khong slot 3 (DD31 12+DD37 13)
const ra = raSoCungDongAG09();
assert.equal(ra.tuong, 25); assert.equal(ra.kyNang, 50);
assert.equal(ra.khoaDuyNhat, 50);
assert.equal(ra.slot1, 25); assert.equal(ra.slot2, 25); assert.equal(ra.slot3, 0);
assert.equal(ra.thiHanhHieuUng, 0);
ok("25 tuong/50 ky nang/slot3=0, thi hanh 0");

// 2. Phan loai song lon phe3 tren cay CT0023: 30 san sang ke hoach kho,
//    20 chan fail-closed (CO_LO 10, cho chot thang TAN_CONG 14, chong 4)
assert.equal(ra.sanSangKeHoachKho, 30);
assert.equal(ra.chanFailClosed, 20);
assert.deepEqual(ra.chanTheoMa, { CO_LO: 10, THANG_TAN_CONG_CHO_CHOT_H13: 14 });
assert.equal(ra.khoaCoLo.length, 10);
assert.equal(ra.khoaChoChotThang.length, 14);
assert.ok(ra.khoaCoLo.includes("DD47_SUNG_THAN_CO"),
  "Sung Than Co mau thuan tan suat phai con CO_LO (DD37)");
ok("30 san sang / 20 chan (CO_LO 10 + cho chot thang 14)");

// 3. So cung phan 06:17: 90 muc so; 0 muc dich = goc x2,5,
//    23 muc giu nguyen dich = goc; con lai goc moc 0 (cong thuc song)
assert.equal(ra.soMucSo, 90);
assert.deepEqual(ra.theoLoai,
  { TAN_CONG: 16, KHAC: 53, HOI: 8, TU_THANG: 6, GIAM: 7 });
assert.equal(ra.soNhanThang25, 0);
assert.equal(ra.soGiuNguyen, 29);
ok("90 muc so, 0 nhan thang x2,5 / 29 giu nguyen tren moc (phan 06:17)");

// 4. Ma bam so cung khoa cung: doi so/lo ma khong phan thang -> do test
assert.equal(MA_BAM_SO_CUNG_DONG_A_G09, "2c77ea0a");
assert.equal(ra.maBamSoCung, "2c77ea0a");
ok("ma bam so cung 2c77ea0a sau phan 06:17 dich=goc");

// 5. Mac dinh tat + allowlist rong; khoa chan bi tu choi tuong minh
let cfg = configureDongASoCungG09();
assert.equal(cfg.enabled, false); assert.deepEqual(cfg.allowlist, []);
cfg = configureDongASoCungG09({
  enabled: true,
  skills: ["DD47_SUNG_THAN_CO", "CT0010_KHANG_NGUYEN_HAI", "KHOA_LA"],
});
assert.deepEqual(cfg.allowlist, []);
assert.deepEqual(cfg.tuChoi.sort(),
  ["CT0010_KHANG_NGUYEN_HAI", "DD47_SUNG_THAN_CO", "KHOA_LA"]);
ok("co tat/allowlist rong; khoa chan+la bi tu choi");

// 6. Nhan thang x2,5 khi chua phan thang -> CHO_PHAN_CAN_BANG,
//    ke ca phanThang dang chuoi "true" (strict boolean)
for (const phanThang of [undefined, false, "true", 1]) {
  const kq = kiemDeXuatDoiSoDongAG09({
    skillId: "CT0010_KHANG_NGUYEN_HAI", heSoThang: 2.5, phanThang,
  });
  assert.equal(kq.quyetDinh, "CHAN_FAIL_CLOSED");
  assert.equal(kq.code, "CHO_PHAN_CAN_BANG");
  assert.equal(kq.thiHanhHieuUng, false); assert.equal(kq.dotBien, false);
}
ok("x2,5 chua phan thang bi chan CHO_PHAN_CAN_BANG (strict)");

// 7. Co phan thang nhung con lo nguyen van -> van chan CON_LO_NGUYEN_VAN
const lo = kiemDeXuatDoiSoDongAG09({
  skillId: "DD47_SUNG_THAN_CO", heSoThang: 2.5, phanThang: true,
});
assert.equal(lo.code, "CON_LO_NGUYEN_VAN");
ok("Sung Than Co co phan thang van chan vi con lo tan suat");

// 8. He so 1 (giu nguyen van) -> ke hoach kho, khong thi hanh/dot bien;
//    co phan thang + het lo -> ke hoach kho van khong thi hanh
for (const input of [
  { skillId: "CT0010_KHANG_NGUYEN_HAI", heSoThang: 1 },
  { skillId: "CT0010_KHANG_NGUYEN_HAI", heSoThang: 2.5, phanThang: true },
]) {
  const kq = kiemDeXuatDoiSoDongAG09(input);
  assert.equal(kq.quyetDinh, "KE_HOACH_KHO");
  assert.equal(kq.thiHanhHieuUng, false); assert.equal(kq.dotBien, false);
}
ok("giu nguyen van / da phan thang: ke hoach kho, thi hanh 0");

// 9. Truong la client tiem so/context, khoa ngoai Dong A, he so rac
assert.equal(kiemDeXuatDoiSoDongAG09({
  skillId: "CT0010_KHANG_NGUYEN_HAI", heSoThang: 1, soClientTiem: 999,
}).code, "DE_XUAT_TRUONG_LA");
assert.equal(kiemDeXuatDoiSoDongAG09({ skillId: "NGOAI_PHE", heSoThang: 1 }).code,
  "NGOAI_DONG_A");
for (const heSoThang of [0, -1, NaN, Infinity, "2.5"]) {
  assert.equal(kiemDeXuatDoiSoDongAG09({
    skillId: "CT0010_KHANG_NGUYEN_HAI", heSoThang, phanThang: true,
  }).code, "HE_SO_RAC");
}
assert.equal(kiemDeXuatDoiSoDongAG09(null).code, "DE_XUAT_RAC");
ok("truong la/ngoai phe/he so rac fail-closed co ma");

console.log(`PASS test_g09_dong_a_so_cung: ${nhom} nhom, `
  + "DD31/DD37 so cung Dong A khoa cong, thi hanh 0, allowlist rong");
