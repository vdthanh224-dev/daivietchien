// DD94 test dry-run: node test_thu_hoi_dry_run.mjs — số mẫu, không kinh tế thật.
import assert from 'node:assert';
import {
  micro, nguongVung, phanVung, vungSauCongDon, congThuTuc,
  phuongAnDaTieu, SoTruMau, mulberry32,
} from './thu-hoi-dry-run.mjs';

let pass = 0;
const t = (ten, fn) => { fn(); pass++; console.log(`PASS ${ten}`); };

// Ngưỡng neo trần đề xuất DD21 + DD85 §4.1
t('ngưỡng Bạc: bụi HOẶC 6 / VÀ 0,01, nhỏ 60, đáng kể 600', () => {
  assert.equal(nguongVung('BAC', 'hoac').bui, micro(6));
  assert.equal(nguongVung('BAC', 'va').bui, micro(0.01));
  assert.equal(nguongVung('BAC').nho, micro(60));
  assert.equal(nguongVung('BAC').dangKe, micro(600));
});
t('ngưỡng KC 0,05/0,5/5; mảnh 0,03/0,3/3; Vé B bụi 0,01 nhỏ 0,03 đáng kể 0,3', () => {
  assert.equal(nguongVung('KC').bui, micro(0.05));
  assert.equal(nguongVung('KC').nho, micro(0.5));
  assert.equal(nguongVung('KC').dangKe, micro(5));
  assert.equal(nguongVung('MANH').nho, micro(0.3));
  assert.equal(nguongVung('VE_B').bui, micro(0.01));
  assert.equal(nguongVung('VE_B').nho, micro(0.03));
  assert.equal(nguongVung('VE_B').dangKe, micro(0.3));
});
t('biên vùng gồm đầu mút: =ngưỡng thuộc vùng thấp hơn', () => {
  assert.equal(phanVung(micro(6), 'BAC'), 'BUI');
  assert.equal(phanVung(micro(6) + 1, 'BAC'), 'NHO');
  assert.equal(phanVung(micro(60), 'BAC'), 'NHO');
  assert.equal(phanVung(micro(600), 'BAC'), 'DANG_KE');
  assert.equal(phanVung(micro(600) + 1, 'BAC'), 'LON');
  assert.equal(phanVung(0, 'BAC'), 'KHONG_LECH');
});
t('CHCN chưa trần số: ≤0,01 bụi, trên là CHUA_PHAN_VUNG (không bịa trần)', () => {
  assert.equal(phanVung(micro(0.01), 'CHCN'), 'BUI');
  assert.equal(phanVung(micro(16.8), 'CHCN'), 'CHUA_PHAN_VUNG');
});
t('ví dụ DD52 thừa 0,4: Bạc bụi(HOẶC)/nhỏ(VÀ), KC nhỏ, mảnh đáng kể', () => {
  assert.equal(phanVung(micro(0.4), 'BAC', 'hoac'), 'BUI');
  assert.equal(phanVung(micro(0.4), 'BAC', 'va'), 'NHO');
  assert.equal(phanVung(micro(0.4), 'KC'), 'NHO');
  assert.equal(phanVung(micro(0.4), 'MANH'), 'DANG_KE');
});

// Cộng dồn 30 ngày chống chia nhỏ, không hồi tố
t('chia nhỏ 6 Bạc/ngày: vụ 1 bụi, vụ 2 tổng 12 → nhỏ (kích hoạt), vụ 1 không hồi tố', () => {
  const v1 = vungSauCongDon([], { ngay: 0, lechMicro: micro(6) }, 'BAC');
  assert.equal(v1.vungCongDon, 'BUI');
  const v2 = vungSauCongDon([{ ngay: 0, lechMicro: micro(6) }],
    { ngay: 1, lechMicro: micro(6) }, 'BAC');
  assert.equal(v2.tong30Micro, micro(12));
  assert.equal(v2.vungCongDon, 'NHO');
});
t('cửa sổ trượt: vụ cách 30 ngày không cộng; cách 29 ngày có cộng', () => {
  const cu = [{ ngay: 0, lechMicro: micro(6) }];
  assert.equal(vungSauCongDon(cu, { ngay: 30, lechMicro: micro(6) }, 'BAC').tong30Micro, micro(6));
  assert.equal(vungSauCongDon(cu, { ngay: 29, lechMicro: micro(6) }, 'BAC').tong30Micro, micro(12));
});

// Cổng cấm trừ lén
const duChuoi = { daThongBao: true, dangKhangNghi: false,
  hetHanHoacDaQuyetKhangNghi: true, quyetDinhCuoiThuHoi: true, nguonNapTienThat: false };
t('thiếu từng mắt xích đều chặn trừ', () => {
  assert.equal(congThuTuc({ ...duChuoi, daThongBao: false }).duocTru, false);
  assert.equal(congThuTuc({ ...duChuoi, dangKhangNghi: true }).lyDo, 'DANG_KHANG_NGHI');
  assert.equal(congThuTuc({ ...duChuoi, hetHanHoacDaQuyetKhangNghi: false }).duocTru, false);
  assert.equal(congThuTuc({ ...duChuoi, quyetDinhCuoiThuHoi: false }).duocTru, false);
  assert.equal(congThuTuc({ ...duChuoi, nguonNapTienThat: true }).duocTru, false);
  assert.equal(congThuTuc(duChuoi).duocTru, true);
});
t('sổ trừ mẫu: chưa thông báo không trừ, daTru=0, số dư nguyên', () => {
  const s = new SoTruMau(); s.dangKy('v1', micro(0.4), micro(100));
  const r = s.tru('v1', 'lech-thua:v1#thu-hoi', micro(0.4), { ...duChuoi, daThongBao: false });
  assert.equal(r.ok, false); assert.equal(r.daTruMicro, 0);
  assert.equal(s.vu.get('v1').soDuMicro, micro(100));
});
t('trừ đúng micro không làm tròn lên; replay biên lai không trừ đôi', () => {
  const s = new SoTruMau(); s.dangKy('v2', micro(0.4), micro(100));
  const r1 = s.tru('v2', 'lech-thua:v2#thu-hoi', micro(0.4), duChuoi);
  assert.equal(r1.daTruMicro, 4000); // 0,4 = 4.000 micro, không tròn thành 1
  const r2 = s.tru('v2', 'lech-thua:v2#thu-hoi', micro(0.4), duChuoi);
  assert.equal(r2.lyDo, 'REPLAY_IDEMPOTENT'); assert.equal(r2.daTruMicro, 4000);
});
t('không trừ vượt lệch, không trừ vượt số dư (không âm ví)', () => {
  const s = new SoTruMau(); s.dangKy('v3', micro(10), micro(3));
  assert.equal(s.tru('v3', 'b1', micro(11), duChuoi).lyDo, 'VUOT_LECH');
  assert.equal(s.tru('v3', 'b2', micro(10), duChuoi).lyDo, 'VUOT_SO_DU_KHONG_AM_VI');
  assert.equal(s.vu.get('v3').soDuMicro, micro(3));
});

// A/B/C đã tiêu
t('A chỉ phần còn trong ví; B cấn ≤10%/tuần; C thu đủ; không âm ví', () => {
  const pa = phuongAnDaTieu(
    { lechMicro: micro(600), soDuLucThongBaoMicro: 0 },
    { thuNhapTuongLaiMicroMoiTuan: micro(6000) });
  assert.equal(pa.A.thuHoiMicro, 0); assert.equal(pa.A.boQuaMicro, micro(600));
  assert.equal(pa.B.thuHoiMicro, micro(600)); // 600/tuần cấn → 1 tuần
  assert.equal(pa.B.ngayXong, 7);
  assert.equal(pa.C.thuHoiMicro, micro(600));
  for (const k of ['A', 'B', 'C']) assert.equal(pa[k].amVi, false);
});
t('B hết hạn 90 ngày phần còn lại bỏ qua; C vẫn thu đủ nhưng lâu hơn', () => {
  const pa = phuongAnDaTieu(
    { lechMicro: micro(6000), soDuLucThongBaoMicro: micro(500) },
    { thuNhapTuongLaiMicroMoiTuan: micro(1000) });
  assert.equal(pa.A.thuHoiMicro, micro(500));
  // B: 500 ngay + 100/tuần × 13 tuần (91>90 dừng ở tuần 13? vòng while tuan*7<90 → 13 đợt)
  assert.equal(pa.B.thuHoiMicro, micro(500) + 13 * micro(100));
  assert.ok(pa.B.boQuaMicro > 0);
  assert.equal(pa.C.thuHoiMicro, micro(6000));
  assert.equal(pa.C.ngayXong, 42); // chờ 5.500 với thu nhập 1.000/tuần = 6 tuần, không âm ví
});
t('chưa tiêu gì: A=B=C=toàn bộ lệch, xong ngay', () => {
  const pa = phuongAnDaTieu(
    { lechMicro: micro(60), soDuLucThongBaoMicro: micro(1000) },
    { thuNhapTuongLaiMicroMoiTuan: micro(6000) });
  for (const k of ['A', 'B', 'C']) assert.equal(pa[k].thuHoiMicro, micro(60));
});
t('căng thẳng mẫu 5.000 vụ: thu ≤ lệch, A≤B≤C, không âm ví', () => {
  const rng = mulberry32(94);
  for (let i = 0; i < 5000; i++) {
    const lech = 1 + Math.floor(rng() * micro(12000));
    const pa = phuongAnDaTieu(
      { lechMicro: lech, soDuLucThongBaoMicro: Math.floor(lech * rng()) },
      { thuNhapTuongLaiMicroMoiTuan: Math.floor(rng() * micro(6000)) });
    assert.ok(pa.A.thuHoiMicro <= pa.B.thuHoiMicro);
    assert.ok(pa.B.thuHoiMicro <= pa.C.thuHoiMicro);
    assert.ok(pa.C.thuHoiMicro <= lech);
    for (const k of ['A', 'B', 'C']) {
      assert.equal(pa[k].thuHoiMicro + pa[k].boQuaMicro, lech);
      assert.equal(pa[k].amVi, false);
    }
  }
});

console.log(`\n${pass} PASS, 0 FAIL`);
