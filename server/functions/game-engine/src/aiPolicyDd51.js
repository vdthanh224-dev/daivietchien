// DD51 — staging aiPolicy mock cho 41 skill đã khóa/đã phán mục tiêu ở DD47 (đợt4 cụm06, 2026-12-30).
// Định tính thuần: cửa kích, cờ điều kiện, tiêu chí chọn mục tiêu theo vai trò đã khóa,
// điều kiện không kích, tầng ưu tiên khi nhiều skill cùng cửa.
// KHÔNG chứa số cân bằng/sát thương mới (test assert đệ quy không có kiểu number trong dữ liệu policy).
// 9 ca từng CHO_PHAN đã phán 2026-12-30 (sổ Thái Giám 11:10 Tô Lịch/Hoa Lư chuyển đồng minh;
// 11:12-11:22 bảy ca giữ nguyên toàn bàn/hỏi người chơi/chọn phía) nay có policy đợt4:
// cửa/cờ/ưu tiên/tần suất kế thừa chuỗi thi hành DD154→DD161→DD176→DD180→DD187→DD192→DD195→DD202,
// tên vai trò khớp registry DD47 hiện hành (vd Chiếu Thiên Đô 'nguoi-nhieu-bai-nhat', không phải 'kinh-do' của DD180).
// Ca hỏi/chọn phía (Hoa Lư Kế, Thái Phó Triều, Đáp Triều Nguyên): thiếu lựa chọn người chơi
// (context.luaChonNguoiChoi / context.phiaChon) thì fail-closed CHO_NGUOI_CHOI_CHON qua DD47,
// AI không tự động nhận thay/hồi/chọn phía thay người chơi.
// Phía mục tiêu cưỡng chế bằng registry/validateRoles của DD47, không khóa lại ở đây.
// Làn04 tăng tốc21 (2026-12-31): tên vai trò chuẩn hóa về DD202/handlerDd47
// (kinh-do/tan-vuong/nguoi-nhieu-linh-nhat; Hoa Lư Kế bổ ke-tan-cong) -> 41 policy/46 vai trò khớp handler, hết alias song song.
import { REGISTRY, findSkill, validateTarget, validateRoles } from './khoaMucTieuDd47.js';

// Thứ tự tầng ưu tiên khi nhiều skill cùng cửa (trước = xét trước).
// Cứu chí tử > chặn đòn chí tử > giảm/phản đòn lớn > ép địch > hồi/rút đồng minh > buff/tra o ấn.
export const TANG_UU_TIEN = Object.freeze([
  'cuu-chi-tu',
  'chan-don-chi-tu',
  'giam-phan-don-lon',
  'ep-dich',
  'hoi-rut-dong-minh',
  'buff-trao-an',
]);

// Trong cùng tầng: skill ít bị hạn chế tần suất xét trước, để dành skill một-trận cho ca đáng nhất.
// 'chua-ghi-tran' = text/nguồn rà chưa ghi trần tần suất, không tự suy ra trần mới.
export const HAN_CHE_TAN_SUAT = Object.freeze([
  'chua-ghi-tran',
  'mot-luot',
  'mot-vong',
  'mot-tran',
]);

// P(skill, cua, uuTien, tanSuat, dieuKienKich, khongKich, chonMucTieu)
// - cua: cửa sổ sự kiện duy nhất policy này xét (context.cua phải khớp).
// - dieuKienKich / khongKich: tên cờ định tính trong context.flags; thiếu cờ = fail-closed.
// - chonMucTieu[role]: { batBuoc: [cờ ứng viên phải có], tieuChi: [cờ xếp hạng, trước = ưu tiên hơn] }.
//   Ứng viên mang cờ định tính ở candidate.flags (vd 'mau-thap', 'sap-chi-tu'); thiếu flags = bị loại.
const P = (skill, cua, uuTien, tanSuat, dieuKienKich, khongKich, chonMucTieu) =>
  ({ skill, cua, uuTien, tanSuat, dieuKienKich, khongKich, chonMucTieu });
const C = (batBuoc, tieuChi) => ({ batBuoc, tieuChi });

export const POLICIES = Object.freeze([
  // ---- DD13 Hồng Bàng ----
  P('An Biên', 'sau-phan-xet-co-mau', 'buff-trao-an', 'chua-ghi-tran',
    ['co-phan-xet-cung-mau', 'co-muc-tieu-can-buff'],
    ['chua-co-phan-xet'],
    { 'nguoi-nhan-buff': C(['cung-mau-phan-xet'], ['mau-thap', 'sap-bi-tram', 'thieu-tru']) }),
  P('Tiết Độ', 'pha-hanh-dong', 'hoi-rut-dong-minh', 'chua-ghi-tran',
    ['co-la-bo-duoc', 'co-dong-minh-can-bai'],
    ['la-bo-la-la-cuu-khi-mau-thap'],
    { 'nguoi-nhan': C([], ['co-cam-nang-manh', 'thieu-bai', 'sap-toi-luot']) }),
  P('Giảm Thuế', 'pha-hanh-dong', 'hoi-rut-dong-minh', 'chua-ghi-tran',
    ['dong-minh-la-nguoi-it-bai', 'chenh-bai-du-dieu-kien-text'],
    ['nguoi-it-bai-la-dich'],
    { 'nguoi-nhan-la-chuyen': C(['it-bai'], ['sap-toi-luot', 'thieu-bai']) }),
  P('Vạn Xuân', 'du-diem-kich-hoat', 'hoi-rut-dong-minh', 'chua-ghi-tran',
    ['du-diem-kich-hoat', 'co-dong-minh-chua-day-mau'],
    ['moi-dong-minh-day-mau'],
    { 'nguoi-hoi': C(['chua-day-mau'], ['mau-thap-nhat', 'it-linh', 'mau-thap']) }),
  P('Chia Xã', 'dau-luot', 'hoi-rut-dong-minh', 'chua-ghi-tran',
    ['co-la-bo-duoc', 'co-dong-minh-chua-day-mau'],
    ['la-bo-la-la-cuu-khi-mau-thap', 'moi-dong-minh-day-mau'],
    { 'nguoi-hoi': C(['chua-day-mau'], ['mau-thap-nhat', 'mau-thap']) }),

  // ---- DD24 Thăng Long ----
  P('Áo Long Bào', 'hap-hoi', 'cuu-chi-tu', 'chua-ghi-tran',
    ['muc-tieu-sap-chi-tu', 'khong-con-la-cuu-thuong-duoc'],
    ['con-la-cuu-thuong-hieu-qua-hon', 'la-bo-la-la-cuu-can-cho-ban-than-sap-chet'],
    { 'nguoi-duoc-cuu': C(['sap-chi-tu'], ['gia-tri-cao', 'sap-toi-luot']) }),
  P('Ba Châu Dâng', 'khi-gay-sat-thuong', 'buff-trao-an', 'mot-vong',
    ['dich-bi-lay-co-trang-bi', 'co-dong-minh-thieu-trang-bi-do'],
    ['trang-bi-sap-vao-chong-bo-vo-ich'],
    { 'nguoi-nhan-trang-bi': C([], ['thieu-trang-bi-do', 'sap-tram', 'sap-toi-luot']) }),
  P('Ruộng Tịch Cày', 'pha-hanh-dong', 'hoi-rut-dong-minh', 'mot-luot',
    ['co-la-bo-duoc', 'co-dong-minh-chua-day-mau'],
    ['la-bo-la-la-cuu-khi-mau-thap', 'moi-dong-minh-day-mau'],
    { 'nguoi-hoi': C(['chua-day-mau'], ['mau-thap-nhat', 'mau-thap']) }),
  P('Di Chiếu Vua', 'hap-hoi', 'cuu-chi-tu', 'mot-tran',
    ['muc-tieu-sap-chi-tu', 'la-cuu-thuong-khong-du-hoac-da-het'],
    ['vet-thuong-nho-chua-chi-tu', 'con-la-cuu-thuong-du'],
    { 'nguoi-duoc-cuu': C(['sap-chi-tu'], ['gia-tri-cao', 'sap-toi-luot']) }),
  P('Phò Mã Lý', 'dong-minh-bi-tram', 'giam-phan-don-lon', 'mot-vong',
    ['nguoi-bi-tram-du-dieu-kien-text', 'ke-tan-cong-con-song'],
    ['nguoi-bi-tram-khong-du-dieu-kien-text'],
    {
      'nguoi-bi-tram-kich-phan': C(['du-dieu-kien-nu-hoac-vua', 'trong-tam-text'], ['sap-chi-tu', 'mau-thap']),
      'ke-tan-cong': C(['la-ke-tan-cong-trong-su-kien'], ['mau-thap', 'gia-tri-cao']),
    }),

  // ---- DD31 Đông A phần 1 ----
  P('Thái Tông Triều', 'pha-hanh-dong', 'buff-trao-an', 'mot-luot',
    ['co-dong-minh-sap-toi-luot-co-tram'],
    ['muc-tieu-sap-chet-phi-an'],
    { 'nguoi-nhan-trieu-an': C([], ['dong-minh-khac-sap-toi-luot-co-tram', 'sap-toi-luot-co-tram', 'thieu-tru']) }),
  P('Nhường Ngôi Sớm', 'ban-than-duoi-nua-mau', 'buff-trao-an', 'chua-ghi-tran',
    ['ban-than-duoi-nua-mau', 'co-dong-minh-co-tram-luot-ke'],
    ['ban-than-sap-day-mau-lai', 'khong-co-dong-minh-co-tram-luot-ke'],
    { 'nguoi-nhan-an': C(['co-tram-luot-ke'], ['co-muc-tieu-trong-tam', 'sap-toi-luot']) }),
  P('Thái Sư Quyền', 'phan-xet-lat', 'ep-dich', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dich-nhieu-bai-hoac-trang-bi-manh'],
    ['phan-xet-vo-hai-nen-de-danh'],
    { 'nguoi-bi-ep-bo-la': C([], ['nhieu-bai', 'trang-bi-manh', 'sap-toi-luot']) }),
  P('Giữ Triều Trần', 'dong-minh-sap-nhan-sat-thuong', 'giam-phan-don-lon', 'mot-vong',
    ['don-du-lon-so-voi-phan-giam', 'co-la-bo-duoc'],
    ['don-nho-hon-phan-giam', 'la-bo-la-la-cuu-khi-mau-thap', 'loai-sat-thuong-chua-xac-dinh'],
    { 'nguoi-duoc-giam': C(['sap-nhan-sat-thuong'], ['sap-chi-tu', 'mau-thap', 'gia-tri-cao']) }),
  P('Thượng Hoàng Trị', 'phan-xet-lat', 'hoi-rut-dong-minh', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dong-minh-can-hoi-hoac-rut', 'chap-nhan-mat-tram-luot-minh'],
    ['can-tram-luot-nay-de-ha-guc', 'moi-dong-minh-day-mau-va-du-bai'],
    { 'nguoi-nhan-hoi-rut': C([], ['mau-thap-chua-day', 'thieu-bai', 'sap-toi-luot']) }),
  P('Chiêu Văn Vương', 'phan-xet-lat', 'hoi-rut-dong-minh', 'mot-vong',
    ['phan-xet-dang-gia', 'co-la-thua-de-trao', 'co-dong-minh-thieu-la-minh-thua'],
    ['la-trao-la-do-hoac-banh-chung-khi-mau-thap'],
    { 'nguoi-trao-doi': C([], ['thieu-la-minh-thua', 'sap-toi-luot', 'thieu-bai']) }),
  P('Cắt Lương Nguyên', 'phan-xet-lat', 'ep-dich', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dich-nhieu-bai-sap-toi-luot'],
    ['phan-xet-vo-hai-nen-de-danh'],
    { 'nguoi-bi-cat-tru': C([], ['nhieu-bai', 'sap-toi-luot']) }),
  P('Trung Nghĩa Nô', 'dong-minh-sap-chiu-tram', 'chan-don-chi-tu', 'chua-ghi-tran',
    ['dong-minh-sap-chi-tu-vi-don-nay', 'mau-minh-du-chiu-phan-nhan-thay'],
    ['mau-minh-thap', 'don-khong-chi-tu-va-co-cach-re-hon'],
    { 'nguoi-duoc-nhan-thay': C(['sap-chiu-tram'], ['sap-chi-tu', 'gia-tri-cao']) }),

  // ---- DD37 Đông A phần 2 ----
  P('Sư Biểu Thế', 'phan-xet-lat', 'hoi-rut-dong-minh', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dong-minh-can-hoi-hoac-rut', 'chap-nhan-mat-tram-luot-minh'],
    ['can-tram-luot-nay-de-ha-guc', 'moi-dong-minh-day-mau-va-du-bai'],
    { 'nguoi-nhan-rut-hoi': C([], ['mau-thap-chua-day', 'thieu-bai', 'sap-toi-luot']) }),
  P('Hồ Triều Cách', 'phan-xet-lat', 'ep-dich', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dich-co-trang-bi-manh'],
    ['dich-trang-bi-yeu-lai-duoc-rut-bu', 'dich-khong-co-trang-bi-chua-khoa'],
    { 'nguoi-bi-bo-trang-bi': C(['co-trang-bi'], ['vu-khi-manh', 'trang-bi-manh', 'sap-toi-luot']) }),
  P('Súng Thần Cơ', 'phan-xet-lat', 'ep-dich', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dich-trong-tam-text', 'co-la-bo-duoc'],
    ['la-bo-la-la-cuu-khi-mau-thap', 'khong-co-dich-dang-ban'],
    { 'nguoi-bi-ban': C(['trong-tam-text'], ['sap-bi-ha-guc', 'mau-thap', 'gia-tri-cao']) }),
  P('Cha Con Nghĩa', 'phan-xet-lat', 'buff-trao-an', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dong-minh-sap-toi-luot-co-tram'],
    ['muc-tieu-sap-chet-phi-an'],
    { 'nguoi-nhan-nghia-quan-an': C([], ['sap-toi-luot-co-tram', 'co-muc-tieu-trong-tam']) }),
  P('Bình Ngô Cáo', 'phan-xet-lat', 'ep-dich', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dich-it-bai-hoac-it-mau'],
    ['phan-xet-vo-hai-nen-de-danh'],
    { 'nguoi-bi-ep': C([], ['it-bai', 'mau-thap', 'sap-toi-luot']) }),
  P('Liều Thân Cứu', 'hap-hoi', 'cuu-chi-tu', 'mot-tran',
    ['muc-tieu-sap-chi-tu', 'het-la-cuu-thuong', 'mau-minh-du-chiu-phan-nhan-thay'],
    ['con-la-cuu-thuong', 'mau-minh-khong-du-chiu'],
    { 'nguoi-duoc-cuu': C(['sap-chi-tu'], ['gia-tri-cao', 'sap-toi-luot']) }),
  P('Đánh Đông Quan', 'phan-xet-lat', 'ep-dich', 'mot-vong',
    ['phan-xet-dang-gia', 'co-la-bo-duoc', 'co-dich-dang-ep'],
    ['la-bo-la-la-cuu-khi-mau-thap'],
    { 'nguoi-bi-ep': C([], ['khong-trang-bi-mau-thap', 'trang-bi-manh-duy-nhat', 'mau-thap']) }),
  P('Bạch Đằng Phú', 'dong-minh-bi-tram', 'giam-phan-don-lon', 'mot-vong',
    ['don-du-lon-so-voi-phan-giam-hoac-cuu-chi-tu', 'co-la-den-bo-duoc'],
    ['don-nho-hon-phan-giam', 'la-den-la-la-cuu-khi-mau-thap'],
    {
      'nguoi-bi-tram-duoc-giam': C(['la-nguoi-bi-tram-trong-su-kien'], ['sap-chi-tu', 'mau-thap']),
      'ke-tram': C(['la-ke-tan-cong-trong-su-kien'], ['mau-thap', 'gia-tri-cao']),
    }),
  P('Tâm Công Thành', 'ke-dich-sap-tram', 'chan-don-chi-tu', 'chua-ghi-tran',
    ['tram-goc-chi-tu-doi-minh', 'muc-tieu-thay-the-it-hai-hon-hoac-khong-co', 'co-la-bo-duoc'],
    ['la-bo-la-la-cuu-khi-mau-thap', 'muc-tieu-thay-the-hai-hon-muc-tieu-goc'],
    {
      'ke-sap-tram': C(['la-ke-tan-cong-trong-su-kien'], ['gia-tri-cao']),
      'muc-tieu-goc': C(['la-muc-tieu-goc-trong-su-kien'], ['sap-chi-tu', 'mau-thap']),
    }),
  P('Giữ Mặt Bắc', 'ke-dich-sap-tram', 'chan-don-chi-tu', 'chua-ghi-tran',
    ['tang-kc-lam-tram-khong-hop-le', 'don-chi-tu-hoac-dang-gia-hon-chi-phi', 'co-la-bo-duoc'],
    ['tram-van-hop-le-sau-tang-kc', 'don-nho-khong-dang-chi-phi'],
    {
      'ke-tram': C(['la-ke-tan-cong-trong-su-kien'], ['gia-tri-cao']),
      'muc-tieu-goc': C(['la-muc-tieu-goc-trong-su-kien'], ['sap-chi-tu', 'mau-thap']),
    }),

  // ---- Đợt4 cụm06: 9 policy đã phán 2026-12-30 (DD154/DD161/DD176/DD180/DD187/DD192/DD195/DD202) ----
  // 11:10 Tô Lịch/Hoa Lư chuyển đồng minh khác, không buff địch; đúng xa/gần nhất do cờ batBuoc + handler cưỡng chế.
  P('Tô Lịch', 'pha-hanh-dong', 'buff-trao-an', 'mot-luot',
    ['co-dong-minh-khac-con-song'],
    ['khong-co-dong-minh-khac-con-song'],
    { 'nguoi-duoc-giam': C(['dong-minh-xa-nhat'], ['mau-thap', 'sap-bi-tram', 'thieu-tru', 'sap-toi-luot']) }),
  P('Hoa Lư', 'pha-hanh-dong', 'buff-trao-an', 'mot-luot',
    ['co-dong-minh-khac-con-song'],
    ['khong-co-dong-minh-khac-con-song'],
    { 'nguoi-duoc-giam': C(['dong-minh-gan-nhat'], ['mau-thap', 'sap-bi-tram', 'thieu-tru', 'sap-toi-luot']) }),
  // 11:12 Quốc Hiệu Mới giữ nguyên toàn cục kể cả địch, tự động đầu trận: không chọn/khóa đội,
  // chonMucTieu chỉ ghi điều kiện nhận (có vũ khí); rank trả mọi người có vũ khí, không ưu tiên đội mình.
  P('Quốc Hiệu Mới', 'dau-tran', 'buff-trao-an', 'mot-tran',
    ['dau-tran', 'hieu-ung-toan-cuc-ke-ca-dich'],
    ['da-tuyen-bo-tran-nay'],
    { 'nguoi-co-vu-khi': C(['co-vu-khi'], ['co-vu-khi']) }),
  // 11:16 Hai Triều Hậu giữ nguyên ít máu nhất toàn bàn kể cả địch: AI cân nhắc đánh đổi rồi
  // kích/không kích lượt này, tuyệt đối không né sang đồng minh máu cao hơn.
  P('Hai Triều Hậu', 'pha-hanh-dong', 'buff-trao-an', 'mot-luot',
    ['co-nguoi-it-mau-nhat-toan-ban', 'da-can-nhac-danh-doi-tru-voi-co-hoi-hoi'],
    ['da-kich-luot-nay'],
    { 'nguoi-it-mau-nhat': C(['it-mau-nhat-toan-ban'], ['thieu-tru', 'con-du-bai-tru-co-hoi-cao', 'sap-toi-luot']) }),
  // 11:17 Chiếu Thiên Đô giữ nguyên nhiều bài nhất toàn bàn kể cả địch (đối chiếu DD180: cùng cửa/tầng/
  // tần suất/cờ, vai trò theo DD47); hòa bài mới ưu tiên đội mình trong nhóm hòa.
  P('Chiếu Thiên Đô', 'dau-tran', 'buff-trao-an', 'mot-tran',
    ['dau-tran', 'co-nguoi-nhieu-bai-nhat-toan-ban'],
    ['da-tuyen-bo-tran-nay'],
    { 'kinh-do': C(['nhieu-bai-nhat-toan-ban'], ['la-ban-than-hoac-dong-minh', 'mau-thap', 'sap-bi-tram']) }),
  // 11:19 Hoa Lư Kế "có thể" hỏi người chơi từng lần, không tự động nhận thay/bảo vệ địch gây hại đội.
  P('Hoa Lư Kế', 'nguoi-vua-gay-sat-thuong-gan-nhat-bi-tram', 'giam-phan-don-lon', 'chua-ghi-tran',
    ['nguoi-bi-tram-la-nguoi-vua-gay-sat-thuong-gan-nhat', 'prompt-dang-cho-nguoi-choi-quyet', 'ai-danh-gia-nhan-thay-co-loi'],
    ['chua-hien-prompt-cho-nguoi-choi', 'prompt-da-het-han', 'nguoi-choi-da-chon-bo-qua', 'mau-khong-du-chiu-nhan-thay', 'bao-ve-dich-gay-hai-doi'],
    { 'nguoi-duoc-nhan-thay': C(['la-nguoi-vua-gay-sat-thuong-gan-nhat-bi-tram'], ['sap-chi-tu', 'gia-tri-cao', 'mau-thap']),
      'ke-tan-cong': C(['la-ke-tan-cong-trong-su-kien'], ['mau-thap', 'gia-tri-cao']) }),
  // 11:20 Khuyến Lý Lên giữ nguyên ít binh lính nhất toàn bàn kể cả địch, tự động đầu trận;
  // hòa lính mới ưu tiên đội mình trong nhóm hòa.
  P('Khuyến Lý Lên', 'dau-tran', 'buff-trao-an', 'mot-tran',
    ['dau-tran', 'co-nguoi-it-binh-nhat-toan-ban'],
    ['da-tuyen-bo-tran-nay'],
    { 'tan-vuong': C(['it-binh-nhat-toan-ban'], ['la-ban-than-hoac-dong-minh', 'mau-thap', 'sap-bi-tram']) }),
  // 11:20 Thái Phó Triều giữ nguyên nhiều binh lính nhất toàn bàn; "có thể" hỏi người chơi bỏ lá hồi
  // hay bỏ qua, không tự động hồi cho địch.
  P('Thái Phó Triều', 'dau-luot-nguoi-nhieu-binh-nhat-toan-ban', 'hoi-rut-dong-minh', 'mot-vong',
    ['dau-luot-nguoi-nhieu-binh-nhat-toan-ban', 'prompt-dang-cho-nguoi-choi-quyet', 'ai-danh-gia-bo-la-hoi-co-loi', 'con-luot-dung-trong-vong'],
    ['chua-hien-prompt-cho-nguoi-choi', 'prompt-da-het-han', 'nguoi-choi-da-chon-bo-qua', 'nguoi-duoc-hoi-la-dich', 'nguoi-duoc-hoi-day-mau', 'khong-co-la-bo-duoc', 'da-dung-du-tran-vong'],
    { 'nguoi-nhieu-linh-nhat': C(['nhieu-binh-nhat-toan-ban', 'dang-bat-dau-luot'], ['mau-thap', 'sap-chi-tu', 'gia-tri-cao']) }),
  // 11:22 Đáp Triều Nguyên người chơi chọn đấu địch hay đồng minh mỗi lần, không khóa một phía mọi lần.
  P('Đáp Triều Nguyên', 'phan-xet-lat', 'hoi-rut-dong-minh', 'mot-vong',
    ['phan-xet-dang-gia', 'prompt-dang-cho-nguoi-choi-chon-phia', 'ai-danh-gia-dau-co-loi', 'co-la-tay-de-lo'],
    ['chua-hien-prompt-chon-phia', 'prompt-da-het-han', 'nguoi-choi-da-chon-bo-qua', 'da-dung-trong-vong', 'la-lo-la-la-cuu-can-cho-ban-than', 'khong-co-nguoi-dau-co-la-tay'],
    { 'nguoi-dau': C(['co-la-tay'], ['la-dich-tranh-rut-bai', 'thieu-bai-can-rut', 'sap-toi-luot']) }),

  // ---- V2 §9 đã phán (DD47) ----
  P('Hoa Lư Thủ', 'dong-minh-bi-tram', 'giam-phan-don-lon', 'chua-ghi-tran',
    ['don-du-lon-so-voi-phan-giam', 'co-la-bo-duoc', 'muc-tieu-trong-tam-text'],
    ['don-nho-hon-phan-giam', 'muc-tieu-ngoai-tam-text', 'la-bo-la-la-cuu-khi-mau-thap'],
    { 'nguoi-duoc-giam': C(['la-nguoi-bi-tram-trong-su-kien', 'trong-tam-text'], ['sap-chi-tu', 'mau-thap']) }),
  P('Khai Quốc Công', 'dau-tran', 'buff-trao-an', 'chua-ghi-tran',
    ['fallback-v2-ap-dung'],
    ['chua-xac-dinh-fallback'],
    { 'nguoi-nhan-vo': C([], ['vo-cao-nhat-doi', 'sap-tram-nhieu', 'sap-toi-luot']) }),
  P('Diên Hồng Nghị', 'phan-xet-lat', 'hoi-rut-dong-minh', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dong-minh-khac-can-rut'],
    ['phan-xet-vo-hai-nen-de-danh', 'khong-co-dong-minh-khac-con-song'],
    { 'nguoi-rut': C([], ['thieu-bai', 'sap-toi-luot']) }),
  P('Lam Sơn Nghĩa', 'phan-xet-lat', 'hoi-rut-dong-minh', 'mot-vong',
    ['phan-xet-dang-gia', 'co-dong-minh-khac-can-rut'],
    ['phan-xet-vo-hai-nen-de-danh', 'khong-co-dong-minh-khac-con-song'],
    { 'nguoi-rut': C([], ['thieu-bai', 'sap-toi-luot']) }),
]);

export function findPolicy(skill) {
  return POLICIES.find((p) => p.skill === skill) ?? null;
}

// Xếp hạng ứng viên cho một vai trò: chỉ ứng viên sống, đúng phía DD47, có flags,
// đủ cờ batBuoc; xếp theo cờ tieuChi sớm nhất mà ứng viên có, hòa thì theo id cho ổn định.
// Thiếu dữ liệu (flags/team/alive) => loại ứng viên, không đoán.
export function rankCandidates(skill, role, actor, candidates = [], options = {}) {
  const policy = findPolicy(skill);
  if (!policy) return { ok: false, code: findSkill(skill)?.trangThai === 'CHO_PHAN' ? 'CHO_PHAN_KHONG_KICH' : 'KHONG_CO_POLICY', skill, ranked: [] };
  const spec = policy.chonMucTieu[role];
  if (!spec) return { ok: false, code: 'VAI_TRO_LA', skill, role, ranked: [] };
  const ranked = (Array.isArray(candidates) ? candidates : [])
    .filter((c) => c && c.flags && typeof c.flags === 'object' && c.alive !== false)
    .filter((c) => validateTarget(skill, role, actor, c, options).ok)
    .filter((c) => spec.batBuoc.every((f) => c.flags[f] === true))
    .map((c) => ({ candidate: c, hang: spec.tieuChi.findIndex((f) => c.flags[f] === true) }))
    .sort((a, b) => {
      const ha = a.hang < 0 ? spec.tieuChi.length : a.hang;
      const hb = b.hang < 0 ? spec.tieuChi.length : b.hang;
      return ha - hb || String(a.candidate.id).localeCompare(String(b.candidate.id));
    })
    .map((x) => x.candidate);
  return { ok: ranked.length > 0, code: ranked.length > 0 ? 'DAT' : 'KHONG_CO_MUC_TIEU_HOP_LE', skill, role, ranked };
}

// Quyết định kích một skill trong một cửa. Fail-closed mọi thiếu dữ liệu:
// skill lạ / ca chờ phán / không policy / sai cửa / thiếu cờ / điều kiện chưa đủ /
// cờ không-kích bật / mục tiêu chết-sai phía-thiếu dữ liệu (qua DD47) đều không kích.
export function evaluatePolicy(skill, actor, targets = {}, context = null) {
  const entry = findSkill(skill);
  if (!entry) return { kich: false, code: 'SKILL_LA', skill };
  if (entry.trangThai === 'CHO_PHAN') return { kich: false, code: 'CHO_PHAN_KHONG_KICH', skill };
  const policy = findPolicy(skill);
  if (!policy) return { kich: false, code: 'KHONG_CO_POLICY', skill };
  if (!context || typeof context.cua !== 'string' || !context.flags || typeof context.flags !== 'object') {
    return { kich: false, code: 'THIEU_DU_LIEU_NGU_CANH', skill };
  }
  if (context.cua !== policy.cua) return { kich: false, code: 'KHONG_DUNG_CUA', skill, cua: policy.cua };
  for (const f of [...policy.dieuKienKich, ...policy.khongKich]) {
    if (typeof context.flags[f] !== 'boolean') return { kich: false, code: 'THIEU_DU_LIEU_CO', skill, co: f };
  }
  const chan = policy.khongKich.find((f) => context.flags[f] === true);
  if (chan) return { kich: false, code: 'KHONG_KICH', skill, lyDo: chan };
  const thieu = policy.dieuKienKich.find((f) => context.flags[f] !== true);
  if (thieu) return { kich: false, code: 'CHUA_DU_DIEU_KIEN', skill, lyDo: thieu };
  const v = validateRoles(skill, actor, targets, {
    luaChonNguoiChoi: context.luaChonNguoiChoi,
    phiaChon: context.phiaChon,
  });
  if (!v.ok) return { kich: false, code: v.code, skill, results: v.results };
  return { kich: true, code: 'KICH', skill, uuTien: policy.uuTien };
}

// Thứ tự xét khi nhiều skill cùng mở cửa: tầng ưu tiên, rồi hạn chế tần suất ít trước,
// rồi tên skill cho ổn định. Ca chờ phán / skill lạ bị loại kèm mã, không bao giờ vào thứ tự kích.
export function orderSkills(skills = []) {
  const thuTu = [];
  const loai = [];
  // Đợt11: skill trùng đầu vào từng vào thứ tự kích hai lần (probe nghịch)
  // — mỗi kỹ năng chỉ xét một lần, trùng ghi mã loại để đối soát.
  const daThay = new Set();
  for (const skill of Array.isArray(skills) ? skills : []) {
    if (daThay.has(skill)) { loai.push({ skill, code: 'SKILL_TRUNG_DAU_VAO' }); continue; }
    daThay.add(skill);
    const entry = findSkill(skill);
    if (!entry) { loai.push({ skill, code: 'SKILL_LA' }); continue; }
    if (entry.trangThai === 'CHO_PHAN') { loai.push({ skill, code: 'CHO_PHAN_KHONG_KICH' }); continue; }
    if (!findPolicy(skill)) { loai.push({ skill, code: 'KHONG_CO_POLICY' }); continue; }
    thuTu.push(skill);
  }
  thuTu.sort((a, b) => {
    const pa = findPolicy(a); const pb = findPolicy(b);
    return TANG_UU_TIEN.indexOf(pa.uuTien) - TANG_UU_TIEN.indexOf(pb.uuTien)
      || HAN_CHE_TAN_SUAT.indexOf(pa.tanSuat) - HAN_CHE_TAN_SUAT.indexOf(pb.tanSuat)
      || a.localeCompare(b, 'vi');
  });
  return { thuTu, loai };
}

export { REGISTRY };
