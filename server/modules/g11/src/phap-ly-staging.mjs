// Làn16 tăng-tốc21 — DD11/DD85/DD94 staging pháp lý. Cổng TẮT.
// Không nối SMS/email thật, không ghi đích, không trừ/xóa tài khoản thật.
// Mọi hàm fail-closed: thiếu cấu hình/phán quyết => chặn, không giả thành công.

// ---------- DD11: cấu hình cổng pháp lý ----------
export function kiemCauHinh(env = {}) {
  const loi = [];
  const bat = env.LEGAL_GATE_ENABLED === 'true';
  if (env.LEGAL_GATE_ENABLED !== undefined &&
      !['true', 'false'].includes(env.LEGAL_GATE_ENABLED))
    loi.push('LEGAL_GATE_ENABLED_KHONG_HOP_LE');
  if (bat) {
    // Bật cổng đòi đủ kênh thật + pháp nhân + luật sư + đóng dấu.
    for (const k of ['OTP_WEBHOOK_URL', 'OTP_WEBHOOK_TOKEN', 'OTP_HASH_SECRET',
                     'EMAIL_VERIFICATION_URL', 'RETENTION_ENCRYPTION_KEY',
                     'LEGAL_ENTITY', 'LEGAL_CONTACT_CHANNEL'])
      if (!env[k]) loi.push(`THIEU_${k}`);
    if (env.OTP_WEBHOOK_URL && !env.OTP_WEBHOOK_URL.startsWith('https://'))
      loi.push('OTP_WEBHOOK_KHONG_HTTPS');
    if (env.EMAIL_VERIFICATION_URL && !env.EMAIL_VERIFICATION_URL.startsWith('https://'))
      loi.push('EMAIL_URL_KHONG_HTTPS');
    if (env.LAWYER_APPROVED !== 'true') loi.push('CHUA_LUAT_SU_RA');
    if (env.NGU_SU_STAMPED !== 'true') loi.push('CHUA_DONG_DAU_NGU_SU');
  }
  return { congBat: bat && loi.length === 0, loi,
           trangThai: bat ? (loi.length ? 'CHAN_BAT_FAIL_CLOSED' : 'DU_DIEU_KIEN_XET_BAT')
                          : 'CONG_TAT' };
}

// ---------- DD11: mẫu email (6 mẫu, biến chờ pháp nhân/kênh thật) ----------
export const MAU_EMAIL = Object.freeze({
  xac_thuc: 'Xác thực email Đại Việt Chiến — {{link_xac_thuc}} (hết hạn {{han_link}}). Chưa xác thực vẫn chơi bình thường; thưởng 500 Bạc + 5 mảnh chỉ cấp một lần. Nếu không phải bạn thực hiện, hãy liên hệ {{kenh_lien_he}}.',
  doi_sdt: 'Số điện thoại đăng ký của tài khoản {{ten_hien_thi}} vừa đổi lúc {{thoi_gian_vn}} (số mới che: {{sdt_che}}). Nếu không phải bạn, liên hệ {{kenh_lien_he}} ngay.',
  nhan_xoa: 'Đã nhận yêu cầu xóa tài khoản — ân hạn tới {{han_an_han}}. Trước hạn đó, đăng nhập lại kèm xác thực mạnh (dưới 16: OTP của giám hộ) để hủy. Phản hồi thủ tục trong 02 ngày làm việc; hoàn tất {{completeBy}}.',
  huy_xoa: 'Yêu cầu xóa lúc {{thoi_gian_yeu_cau}} đã hủy lúc {{thoi_gian_huy}}. Tài khoản hoạt động lại bình thường.',
  xoa_xong: 'Việc xóa hoàn tất lúc {{thoi_gian_hoan_tat}}. Dữ liệu lưu tối thiểu theo luật (nếu có) tự xóa vào {{han_retention}}. Mã biên lai: {{ma_bien_lai}}.',
  quyen_du_lieu: 'Đã nhận yêu cầu {{loai_yeu_cau}} lúc {{thoi_gian_vn}} (mã {{ma_yeu_cau}}); phản hồi thủ tục trước {{respondBy}}, hoàn tất trước {{completeBy}}.',
});
export function renderEmail(ten, bien = {}) {
  const mau = MAU_EMAIL[ten];
  if (!mau) return { ok: false, loi: 'MAU_LA' };
  const thieu = [...mau.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1])
    .filter(k => !bien[k]);
  if (thieu.length) return { ok: false, loi: 'THIEU_BIEN', thieu }; // không gửi khi còn {{}}
  const noiDung = mau.replace(/\{\{(\w+)\}\}/g, (_, k) => String(bien[k]));
  if (/OTP[:\s]*\d{4,}|mat_khau|CCCD/i.test(noiDung))
    return { ok: false, loi: 'CHUA_BI_MAT_CAM' };
  return { ok: true, noiDung };
}

// ---------- DD11: xóa tài khoản (máy trạng thái staging) ----------
const NGAY = 86400000;
export function congThangLich(ngayISO, thang) {
  const d = new Date(ngayISO);
  const ngayGoc = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + thang);
  const cuoiThang = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(ngayGoc, cuoiThang)); // 31/8 +6th -> 28/29-2, không tràn tháng
  return d.toISOString();
}
export class HoSoXoa {
  constructor({ tuoi, luaChon, lucNhanISO }) {
    if (!['xoa_ngay', 'an_han_30'].includes(luaChon)) throw new Error('LUA_CHON_LA');
    this.tuoi = tuoi; this.luaChon = luaChon;
    this.trangThai = luaChon === 'xoa_ngay' ? 'purging' : 'grace';
    this.lucNhan = lucNhanISO;
    this.graceUntil = luaChon === 'an_han_30'
      ? new Date(Date.parse(lucNhanISO) + 30 * NGAY).toISOString() : null;
    this.completeBy = new Date(Date.parse(lucNhanISO) + 20 * NGAY).toISOString();
    this.retentionUntil = congThangLich(lucNhanISO, 6);
    this.khoaChoi = true; // khóa/ẩn ngay cả hai lựa chọn, admin không miễn
  }
  yeuCauLai() { // idempotent: không dời hạn
    return { trangThai: this.trangThai, graceUntil: this.graceUntil };
  }
  huy({ xacThucManh, otpGiamHo }) {
    if (this.trangThai !== 'grace') return { ok: false, loi: 'KHONG_TRONG_AN_HAN' };
    if (!xacThucManh) return { ok: false, loi: 'THIEU_XAC_THUC_MANH' };
    if (this.tuoi < 16 && !otpGiamHo) return { ok: false, loi: 'THIEU_OTP_GIAM_HO' };
    this.trangThai = 'cancelled'; this.khoaChoi = false;
    return { ok: true, trangThai: this.trangThai };
  }
  hetAnHan(lucISO) {
    if (this.trangThai === 'grace' && Date.parse(lucISO) >= Date.parse(this.graceUntil))
      this.trangThai = 'purging';
    return this.trangThai;
  }
}

// ---------- DD85/DD94: thu hồi lệch thừa, neo KHÔNG trần ----------
// Trần tuần đã bỏ (phán 2026-12-30): ngưỡng % trần của DD85/DD94 stale.
// Staging này KHÔNG tự đặt ngưỡng tuyệt đối thay Bệ hạ: chưa có bảng ngưỡng
// tuyệt đối được phán thì trên mức bụi 0,01 đều CHUA_PHAN_VUNG (fail-closed,
// giữ CHO_DUYET, daTruMicro=0). Bảng ngưỡng truyền vào phải ghi rõ nguồn phán.
export function phanVungKhongTran(lechMicro, bangNguongTuyetDoi = null) {
  if (!Number.isInteger(lechMicro) || lechMicro <= 0) return 'KHONG_LECH';
  if (lechMicro <= 100) return 'BUI'; // 0,01 đơn vị = 100 micro, mốc tuyệt đối DD85
  if (!bangNguongTuyetDoi) return 'CHUA_PHAN_VUNG_CHO_PHAN_NGUONG';
  const { nho, dangKe } = bangNguongTuyetDoi;
  if (!Number.isInteger(nho) || !Number.isInteger(dangKe) || nho <= 100 || dangKe <= nho)
    return 'BANG_NGUONG_KHONG_HOP_LE';
  if (lechMicro <= nho) return 'NHO';
  if (lechMicro <= dangKe) return 'DANG_KE';
  return 'LON';
}
export function congThuHoi({ daThongBao, dangKhangNghi, hetHanKhangNghi,
                             quyetDinhCuoi, nguonNapTienThat, vung }) {
  // Cấm trừ lén DD85 §1: thiếu một mắt xích là chặn.
  if (nguonNapTienThat) return { duocTru: false, loi: 'KC_NAP_TIEN_THAT_KHONG_THU' };
  if (vung === 'BUI') return { duocTru: false, loi: 'BUI_GIU_NGUYEN' };
  if (!vung || vung.startsWith('CHUA_PHAN_VUNG') || vung === 'BANG_NGUONG_KHONG_HOP_LE')
    return { duocTru: false, loi: 'CHUA_PHAN_VUNG' };
  if (!daThongBao) return { duocTru: false, loi: 'CHUA_THONG_BAO' };
  if (dangKhangNghi) return { duocTru: false, loi: 'DANG_KHANG_NGHI' };
  if (!hetHanKhangNghi && !quyetDinhCuoi) return { duocTru: false, loi: 'CHUA_HET_HAN_KHANG_NGHI' };
  if (!quyetDinhCuoi) return { duocTru: false, loi: 'CHUA_QUYET_DINH_CUOI' };
  return { duocTru: true, loi: null }; // vẫn cần debitMicro thi công riêng + phán
}
