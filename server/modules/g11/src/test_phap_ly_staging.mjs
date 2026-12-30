import { kiemCauHinh, renderEmail, HoSoXoa, congThangLich,
         phanVungKhongTran, congThuHoi } from './phap-ly-staging.mjs';
let pass = 0, fail = 0;
const t = (ten, dk) => { dk ? pass++ : fail++; console.log(`${dk ? 'PASS' : 'FAIL'} ${ten}`); };

// DD11 cấu hình: mặc định tắt; bật thiếu kênh thật -> chặn fail-closed
t('cong mac dinh tat', kiemCauHinh({}).trangThai === 'CONG_TAT');
t('bat thieu SMS/email/phap nhan bi chan', (() => {
  const r = kiemCauHinh({ LEGAL_GATE_ENABLED: 'true' });
  return !r.congBat && r.loi.includes('THIEU_OTP_WEBHOOK_URL') &&
         r.loi.includes('THIEU_EMAIL_VERIFICATION_URL') &&
         r.loi.includes('CHUA_LUAT_SU_RA') && r.loi.includes('CHUA_DONG_DAU_NGU_SU');
})());
t('webhook khong https bi chan', kiemCauHinh({
  LEGAL_GATE_ENABLED: 'true', OTP_WEBHOOK_URL: 'http://x', OTP_WEBHOOK_TOKEN: 'a',
  OTP_HASH_SECRET: 'b', EMAIL_VERIFICATION_URL: 'https://x',
  RETENTION_ENCRYPTION_KEY: 'c', LEGAL_ENTITY: 'e', LEGAL_CONTACT_CHANNEL: 'k',
  LAWYER_APPROVED: 'true', NGU_SU_STAMPED: 'true',
}).loi.includes('OTP_WEBHOOK_KHONG_HTTPS'));
t('gia tri gate la bi chan', kiemCauHinh({ LEGAL_GATE_ENABLED: 'yes' }).loi.length > 0);

// DD11 email: thiếu biến không render; đủ biến render; không chứa OTP/mật khẩu
t('email thieu bien khong gui', renderEmail('xac_thuc', {}).ok === false);
t('email du bien render sach {{}}', (() => {
  const r = renderEmail('nhan_xoa', { han_an_han: '2027-01-30 02:00 +07', completeBy: '2027-01-20' });
  return r.ok && !r.noiDung.includes('{{');
})());
t('email chua OTP bi chan', renderEmail('doi_sdt',
  { ten_hien_thi: 'A', thoi_gian_vn: 'x', sdt_che: '***123', kenh_lien_he: 'OTP: 123456' }).ok === false);

// DD11 xóa: ân hạn 30, idempotent không dời hạn, dưới 16 cần OTP giám hộ
const hs = new HoSoXoa({ tuoi: 15, luaChon: 'an_han_30', lucNhanISO: '2026-12-31T00:00:00Z' });
t('an han grace + khoa choi ngay', hs.trangThai === 'grace' && hs.khoaChoi === true);
t('yeu cau lai khong doi han', hs.yeuCauLai().graceUntil === hs.graceUntil);
t('duoi 16 huy thieu OTP giam ho bi chan', hs.huy({ xacThucManh: true, otpGiamHo: false }).ok === false);
t('duoi 16 huy du OTP giam ho duoc', hs.huy({ xacThucManh: true, otpGiamHo: true }).ok === true);
const hs2 = new HoSoXoa({ tuoi: 30, luaChon: 'xoa_ngay', lucNhanISO: '2026-12-31T00:00:00Z' });
t('xoa ngay vao purging, khong huy duoc', hs2.trangThai === 'purging' &&
  hs2.huy({ xacThucManh: true, otpGiamHo: true }).ok === false);
const hs3 = new HoSoXoa({ tuoi: 30, luaChon: 'an_han_30', lucNhanISO: '2026-12-31T00:00:00Z' });
t('het an han sang purging', hs3.hetAnHan('2027-01-30T00:00:00Z') === 'purging');
t('retention 6 thang lich bien thang 2 nam nhuan',
  congThangLich('2027-08-31T00:00:00Z', 6).startsWith('2028-02-29'));
t('retention 6 thang lich nam thuong',
  congThangLich('2026-08-31T00:00:00Z', 6).startsWith('2027-02-28'));

// DD85/DD94 không trần: trên bụi chưa phán ngưỡng -> chưa phân vùng, cấm trừ
t('bui 0,01 giu nguyen', phanVungKhongTran(100) === 'BUI');
t('tren bui chua phan nguong -> CHUA_PHAN_VUNG',
  phanVungKhongTran(4000).startsWith('CHUA_PHAN_VUNG'));
t('bang nguong rac bi chan', phanVungKhongTran(4000, { nho: 50, dangKe: 10 }) === 'BANG_NGUONG_KHONG_HOP_LE');
t('bang nguong hop le phan vung', phanVungKhongTran(4000, { nho: 10000, dangKe: 100000 }) === 'NHO');
const du = { daThongBao: true, dangKhangNghi: false, hetHanKhangNghi: true,
             quyetDinhCuoi: true, nguonNapTienThat: false, vung: 'NHO' };
t('du chuoi thu tuc moi qua cong', congThuHoi(du).duocTru === true);
t('chua thong bao cam tru len', congThuHoi({ ...du, daThongBao: false }).duocTru === false);
t('dang khang nghi cam tru', congThuHoi({ ...du, dangKhangNghi: true }).duocTru === false);
t('KC nap tien that khong thu', congThuHoi({ ...du, nguonNapTienThat: true }).duocTru === false);
t('chua phan vung cam tru', congThuHoi({ ...du, vung: 'CHUA_PHAN_VUNG_CHO_PHAN_NGUONG' }).duocTru === false);

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
