// DD94 — Hộ Bộ: mô phỏng KHÔ (dry-run) ngưỡng thu hồi lệch thừa DD85
// theo trần ĐỀ XUẤT DD21. Số mẫu tự đặt (ghi rõ ở bao-cao.md), KHÔNG phải
// dữ liệu thật, KHÔNG áp kinh tế thật, KHÔNG ghi server/máy, KHÔNG tự chốt
// ngưỡng. Module này không nối ví thật; "trừ" chỉ là số học trên bản ghi mẫu
// sau khi qua cổng thủ tục DD85 §1 (cấm trừ lén).
//
// Neo nguồn:
// - DD85 §4.1 bốn vùng: bụi ≤0,01 đơn vị HOẶC ≤0,1% trần tuần; nhỏ ≤1%;
//   đáng kể >1%–≤10%; lớn >10% trần tuần.
// - DD85 §4.2 cộng dồn cùng tài khoản+tiền tệ cửa sổ trượt 30 ngày,
//   không hồi tố vụ bụi đã giữ nguyên.
// - DD85 §4.3 KC nguồn nạp tiền thật không thu hồi; không tách được nguồn
//   thì coi là KC nạp (có lợi cho người chơi).
// - DD85 §5.3 đã tiêu thiện chí: A chỉ phần còn trong ví; B cấn tương lai
//   có trần (ví dụ ≤10% khoản nhận, số chờ chốt); C thu đủ chờ số dư tương lai.
// - DD21 trần tuần đề xuất: Bạc 6.000, KC 50, Vé B 3 (A 7), mảnh 30,
//   CHCN chưa trần số. SCALE=10000 (DD07 qua DD52/DD62).

export const SCALE = 10000;
export const micro = (donVi) => Math.round(donVi * SCALE);
export const donVi = (m) => m / SCALE;

// Trần tuần ĐỀ XUẤT DD21 (chưa chốt). CHCN null = chưa trần số.
export const TRAN_TUAN_DE_XUAT = Object.freeze({
  BAC: 6000, KC: 50, VE_B: 3, VE_A: 7, MANH: 30, CHCN: null,
});

// Ngưỡng vùng theo DD85 §4.1. cachDocBui: 'hoac' = nguyên văn DD85
// (≤0,01 HOẶC ≤0,1% trần → lấy max, có lợi người chơi);
// 'va' = cách đọc chặt (cả hai → lấy min) để so sánh, KHÔNG phải đề xuất chốt.
export function nguongVung(tienTe, cachDocBui = 'hoac') {
  const tran = TRAN_TUAN_DE_XUAT[tienTe];
  if (tran === undefined) throw new Error(`TIEN_TE_LA:${tienTe}`);
  const buiTuyetDoi = micro(0.01); // 100 micro
  if (tran === null) {
    return { tranTuan: null, bui: buiTuyetDoi, nho: null, dangKe: null };
  }
  const tranMicro = micro(tran);
  const buiPct = Math.floor(tranMicro * 0.001); // 0,1%
  return {
    tranTuan: tran,
    bui: cachDocBui === 'hoac' ? Math.max(buiTuyetDoi, buiPct)
                               : Math.min(buiTuyetDoi, buiPct),
    nho: Math.floor(tranMicro * 0.01),    // 1%
    dangKe: Math.floor(tranMicro * 0.10), // 10%
  };
}

export function phanVung(lechMicro, tienTe, cachDocBui = 'hoac') {
  if (!Number.isInteger(lechMicro) || lechMicro <= 0) return 'KHONG_LECH';
  const n = nguongVung(tienTe, cachDocBui);
  if (lechMicro <= n.bui) return 'BUI';
  if (n.nho === null) return 'CHUA_PHAN_VUNG'; // CHCN chưa trần số
  if (lechMicro <= n.nho) return 'NHO';
  if (lechMicro <= n.dangKe) return 'DANG_KE';
  return 'LON';
}

// Cộng dồn 30 ngày chống chia nhỏ (DD85 §4.2): xét vùng theo tổng cửa sổ
// trượt (ngày-29..ngày) gồm vụ hiện tại; vụ bụi đã giữ nguyên không hồi tố.
// lichSu: [{ngay, lechMicro}] các vụ trước cùng tài khoản+tiền tệ.
export function vungSauCongDon(lichSu, vuMoi, tienTe, cachDocBui = 'hoac') {
  // Dot12: lich su am/float/rac truoc day tru tong30, ne phan vung; chi
  // vu nguyen micro >=0, ngay nguyen moi vao cong don.
  const sach = (Array.isArray(lichSu) ? lichSu : []).filter((v) => v
    && Number.isInteger(v.ngay) && Number.isInteger(v.lechMicro) && v.lechMicro >= 0);
  const tong30 = sach
    .filter((v) => vuMoi.ngay - v.ngay >= 0 && vuMoi.ngay - v.ngay < 30)
    .reduce((s, v) => s + v.lechMicro, 0) + vuMoi.lechMicro;
  return {
    vungRieng: phanVung(vuMoi.lechMicro, tienTe, cachDocBui),
    tong30Micro: tong30,
    vungCongDon: phanVung(tong30, tienTe, cachDocBui),
  };
}

// Cổng thủ tục cấm trừ lén (DD85 §1.1, §5.1): chỉ "trừ" (số học mẫu) khi
// đã thông báo + hết hạn kháng nghị hoặc kháng nghị đã quyết cuối +
// quyết định thu hồi được duyệt. Thiếu một mắt xích → chặn, daTru giữ 0.
export function congThuTuc(vu) {
  if (!vu || typeof vu !== 'object') return { duocTru: false, lyDo: 'THIEU_HO_SO_VU' };
  if (!vu.daThongBao) return { duocTru: false, lyDo: 'CHUA_THONG_BAO' };
  if (vu.dangKhangNghi) return { duocTru: false, lyDo: 'DANG_KHANG_NGHI' };
  if (!vu.hetHanHoacDaQuyetKhangNghi) return { duocTru: false, lyDo: 'CHUA_HET_HAN_KHANG_NGHI' };
  if (!vu.quyetDinhCuoiThuHoi) return { duocTru: false, lyDo: 'CHUA_CO_QUYET_DINH_CUOI' };
  if (vu.nguonNapTienThat) return { duocTru: false, lyDo: 'NGUON_NAP_TIEN_THAT_DD85_4_3' };
  return { duocTru: true, lyDo: 'DU_CHUOI_THU_TUC' };
}

// Phương án đã-tiêu A/B/C (DD85 §5.3) trên một vụ mẫu.
// - soDuLucThongBaoMicro: số dư tiền tệ lúc thông báo (gồm phần thừa còn lại)
// - thuNhapTuongLaiMicroMoiTuan: khoản nhận cùng tiền tệ/tuần (số mẫu)
// - tranCanB: tỉ lệ cấn tối đa mỗi khoản nhận ở B (DD85 ví dụ ≤10%, chờ chốt)
// - hanCanNgayB: hạn chót cấn ở B, quá hạn phần còn lại bỏ qua (số mẫu)
// Bất biến mọi phương án: không trừ vượt lệch, không đẩy số dư âm.
export function phuongAnDaTieu(vu, {
  tranCanB = 0.10, hanCanNgayB = 90, thuNhapTuongLaiMicroMoiTuan = 0,
} = {}) {
  // Dot12: lech/soDu am/float, tranCanB ngoai [0,1] truoc day nem bat bien
  // hoac can vuot; chuan hoa fail-safe ve mien hop le.
  const lech = Number.isInteger(vu?.lechMicro) && vu.lechMicro > 0 ? vu.lechMicro : 0;
  tranCanB = Number.isFinite(tranCanB) ? Math.min(1, Math.max(0, tranCanB)) : 0;
  hanCanNgayB = Number.isInteger(hanCanNgayB) && hanCanNgayB >= 0 ? hanCanNgayB : 0;
  thuNhapTuongLaiMicroMoiTuan = Number.isInteger(thuNhapTuongLaiMicroMoiTuan)
    && thuNhapTuongLaiMicroMoiTuan > 0 ? thuNhapTuongLaiMicroMoiTuan : 0;
  const soDu = Number.isInteger(vu?.soDuLucThongBaoMicro) && vu.soDuLucThongBaoMicro > 0
    ? vu.soDuLucThongBaoMicro : 0;
  const conTrongVi = Math.max(0, Math.min(lech, soDu));
  const daTieu = lech - conTrongVi;
  const ket = {};
  // A: chỉ phần còn trong ví; đã tiêu thiện chí bỏ qua.
  ket.A = { thuHoiMicro: conTrongVi, boQuaMicro: daTieu, ngayXong: 0, amVi: false };
  // B: phần còn lại trừ ngay + cấn dần ≤tranCanB khoản nhận/tuần tới hạn.
  {
    let conNo = daTieu, tuan = 0;
    const canMoiTuan = Math.floor(thuNhapTuongLaiMicroMoiTuan * tranCanB);
    while (conNo > 0 && canMoiTuan > 0 && tuan * 7 < hanCanNgayB) {
      conNo -= Math.min(conNo, canMoiTuan); tuan++;
    }
    ket.B = {
      thuHoiMicro: lech - conNo, boQuaMicro: conNo,
      ngayXong: conNo === 0 ? tuan * 7 : hanCanNgayB, amVi: false,
    };
  }
  // C: thu đủ, chờ số dư tương lai (không âm ví: chỉ lấy khi có khoản nhận).
  {
    let conNo = daTieu, tuan = 0;
    while (conNo > 0 && thuNhapTuongLaiMicroMoiTuan > 0 && tuan < 520) {
      conNo -= Math.min(conNo, thuNhapTuongLaiMicroMoiTuan); tuan++;
    }
    ket.C = {
      thuHoiMicro: lech - conNo, boQuaMicro: conNo,
      ngayXong: conNo === 0 ? tuan * 7 : null, amVi: false,
    };
  }
  for (const k of ['A', 'B', 'C']) {
    if (ket[k].thuHoiMicro > lech) throw new Error('BAT_BIEN_TRU_VUOT_LECH');
  }
  return ket;
}

// Sổ trừ mẫu idempotent theo biên lai thu hồi (DD85 §7 đề xuất):
// chạy lại cùng biên lai không trừ đôi; tổng đã trừ không vượt lệch;
// trừ quá số dư bị chặn (không âm ví).
export class SoTruMau {
  constructor() { this.vu = new Map(); this.bienLai = new Map(); } // bienLai -> vuId
  dangKy(id, lechMicro, soDuMicro) {
    // Dot12: dang ky lai cung id truoc day reset daTruMicro -> tru vuot
    // lech tong; vu da co thi giu nguyen so, khong reset.
    if (this.vu.has(id)) return { ok: false, lyDo: 'VU_DA_DANG_KY_KHONG_RESET' };
    if (!Number.isInteger(lechMicro) || lechMicro < 0
        || !Number.isInteger(soDuMicro) || soDuMicro < 0)
      return { ok: false, lyDo: 'SO_MICRO_RAC' };
    this.vu.set(id, { lechMicro, soDuMicro, daTruMicro: 0 });
    return { ok: true, lyDo: 'DA_DANG_KY' };
  }
  tru(id, bienLaiThuHoi, soMicro, thuTuc) {
    const v = this.vu.get(id);
    if (!v) return { ok: false, lyDo: 'KHONG_CO_VU' };
    // Dot12: bien lai gan dung vu; dung lai cho vu khac la chan, khong
    // bao ok gia. Micro phai nguyen (float truoc day lot so le).
    if (typeof bienLaiThuHoi !== 'string' || !bienLaiThuHoi)
      return { ok: false, lyDo: 'BIEN_LAI_RAC', daTruMicro: v.daTruMicro };
    if (this.bienLai.has(bienLaiThuHoi)) {
      return this.bienLai.get(bienLaiThuHoi) === id
        ? { ok: true, lyDo: 'REPLAY_IDEMPOTENT', daTruMicro: v.daTruMicro }
        : { ok: false, lyDo: 'BIEN_LAI_CUA_VU_KHAC', daTruMicro: v.daTruMicro };
    }
    if (!Number.isInteger(soMicro))
      return { ok: false, lyDo: 'SO_MICRO_RAC', daTruMicro: v.daTruMicro };
    const cong = congThuTuc(thuTuc);
    if (!cong.duocTru) return { ok: false, lyDo: cong.lyDo, daTruMicro: v.daTruMicro };
    if (soMicro <= 0 || v.daTruMicro + soMicro > v.lechMicro)
      return { ok: false, lyDo: 'VUOT_LECH', daTruMicro: v.daTruMicro };
    if (soMicro > v.soDuMicro)
      return { ok: false, lyDo: 'VUOT_SO_DU_KHONG_AM_VI', daTruMicro: v.daTruMicro };
    v.soDuMicro -= soMicro; v.daTruMicro += soMicro;
    this.bienLai.set(bienLaiThuHoi, id);
    return { ok: true, lyDo: 'DA_TRU_MAU', daTruMicro: v.daTruMicro, soDuMicro: v.soDuMicro };
  }
}

// RNG hạt giống cố định để mô phỏng lặp lại được (số mẫu, không phải dữ liệu thật).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
