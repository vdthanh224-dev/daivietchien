// CT0009 handler 41 kỹ năng — Bệ hạ chuẩn y 2026-12-30, phương án khóa DD47_* neo heroId.
// Nguồn: registry DD202 trong gói DD209 (41 skill/46 vai trò, 0 CHO_PHAN) khớp tên DD47 41 + policy DD51 41;
// neo tướng đích theo snapshot heroes.js đợt4 cụm05 + csv DD48 (40 trùng tên, 1 alias Trần Thánh Tông->HERO_51 Trần Hoảng);
// Phán 2026-12-31 06:17: số sát thương tấn công từ kỹ năng (TAN_CONG) VÀ giảm sát thương (GIAM) đều giữ nguyên heSo=1, không nhân 2,5. x2,5 CHỈ là luật riêng Trảm = 2,5 x Võ ở gameEngine/executor op TRAM, không áp qua bảng này.
// Đích hiện hành chỉ thấy tên 3/41 skill và bộ skill ID đích là thiết kế khác: handlerDich là khóa MỚI namespace DD47_*, KHÔNG gán bừa skill ID đích hiện hành, KHÔNG chép đè, cấm áp gói cũ sau DD209.
// Mục tiêu theo phán 2026-12-30: Tô Lịch/Hoa Lư đồng minh khác; Quốc Hiệu Mới/Hai Triều Hậu/Chiếu Thiên Đô/Khuyến Lý Lên
// giữ toàn bàn kể cả địch; Hoa Lư Kế/Thái Phó Triều hỏi người chơi; Đáp Triều Nguyên chọn địch/đồng minh mỗi lần.
// Fail-closed mọi ca lạ/thiếu/sai phía/thiếu lựa chọn/chết/nhân thang hai lần.
// CT0010 cum05 vá H1-H10,H12,H13: kiểm tra cứng ở vaLoCt0010.js (module thuần).
import {
  dongBangSau, quanHeCung, scaleNumberCung, kiemVaiTroThua,
  kiemTrungNguoiHaiVai, kiemVePrompt, coTruongVePrompt, envBatCung,
  nguoiKhacHopLe, timSoCongThuc, tinhGocCongThuc, kiemCucTriCung,
  chuanHoaDanhSachId, chuanHoaDinhDanh, VE_PROMPT_DA_KIEM, CUC_TRI_DD202,
} from "./vaLoCt0010.js";
export { taoCongPrompt, DINH_NGHIA_TAN_CONG, SO_CONG_THUC_MOC } from "./vaLoCt0010.js";
export const SIDE = Object.freeze({
  SELF:'ban-than', ALLY_OTHER:'dong-minh-khac', ALLY_OR_SELF:'dong-minh-hoac-ban-than',
  ENEMY:'dich', TOAN_BO:'toan-bo-khong-khoa-doi', ENEMY_OR_ALLY_OTHER:'dich-hoac-dong-minh-khac',
});
export const HE_SO_THEO_LOAI = Object.freeze({ TAN_CONG:1, GIAM:1, HOI:1, KHAC:1, TU_THANG:1 }); // phán 06:17
export const MAPPING = dongBangSau([ // H7 freeze sâu
 {
  "tuongNguon": "Lê Chân",
  "skillNguon": "An Biên",
  "nguon": "DD13",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_AN_BIEN",
  "heroIdDich": 4,
  "heroCodeDich": "HERO_4",
  "tenTuongDich": "Lê Chân",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "MO_DAT",
   "AN_BIEN"
  ],
  "tenSkillThayTrongSnapshot": [
   "gameEngine.js",
   "heroes.js",
   "hero_catalog.js"
  ],
  "vaiTro": [
   {
    "role": "nguoi-nhan-buff",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "cùng màu phán xét"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "KC cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Khúc Thừa Dụ",
  "skillNguon": "Tiết Độ",
  "nguon": "DD13",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_TIET_DO",
  "heroIdDich": 18,
  "heroCodeDich": "HERO_18",
  "tenTuongDich": "Khúc Thừa Dụ",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "TU_CHU",
   "AN_DAN_KHUC"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Khúc Hạo",
  "skillNguon": "Giảm Thuế",
  "nguon": "DD13",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_GIAM_THUE",
  "heroIdDich": 19,
  "heroCodeDich": "HERO_19",
  "tenTuongDich": "Khúc Hạo",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "BINH_THUE",
   "GIAP_XA"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-la-chuyen",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "người ít bài; không chuyển bài cho địch"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá chuyển tối đa",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   }
  ]
 },
 {
  "tuongNguon": "Lý Bí",
  "skillNguon": "Vạn Xuân",
  "nguon": "DD13",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_VAN_XUAN",
  "heroIdDich": 10,
  "heroCodeDich": "HERO_10",
  "tenTuongDich": "Lý Bí",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "LAP_TRIEU",
   "NAM_DE"
  ],
  "tenSkillThayTrongSnapshot": [
   "hero_catalog.js"
  ],
  "vaiTro": [
   {
    "role": "nguoi-hoi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "ít lính nhất trong pool đội; không hồi địch"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 60,
    "heSo": 1,
    "dich": 60
   },
   {
    "ten": "đếm kích hoạt tối đa",
    "loai": "KHAC",
    "goc": 3,
    "heSo": 1,
    "dich": 3
   }
  ]
 },
 {
  "tuongNguon": "Khúc Hạo",
  "skillNguon": "Chia Xã",
  "nguon": "DD13",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_CHIA_XA",
  "heroIdDich": 19,
  "heroCodeDich": "HERO_19",
  "tenTuongDich": "Khúc Hạo",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "BINH_THUE",
   "GIAP_XA"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-hoi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   }
  ]
 },
 {
  "tuongNguon": "Dương Vân Nga",
  "skillNguon": "Áo Long Bào",
  "nguon": "DD24",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_AO_LONG_BAO",
  "heroIdDich": 36,
  "heroCodeDich": "HERO_36",
  "tenTuongDich": "Dương Vân Nga",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "TRAO_BAO",
   "NHIEP_CHINH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-cuu",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "sắp chí tử; thứ tự hấp hối V2 §5 khóa riêng"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   },
   {
    "ten": "máu còn khi cứu",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Lý Nhật Tôn",
  "skillNguon": "Ba Châu Dâng",
  "nguon": "DD24",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_BA_CHAU_DANG",
  "heroIdDich": 41,
  "heroCodeDich": "HERO_41",
  "tenTuongDich": "Lý Nhật Tôn",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "DAI_VIET",
   "THU_PHAP"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-trang-bi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "Nạn nhân bị lấy trang bị là địch rõ, không cần khóa thêm.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "trang bị lấy/đưa",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Ỷ Lan",
  "skillNguon": "Ruộng Tịch Cày",
  "nguon": "DD24",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_RUONG_TICH_CAY",
  "heroIdDich": 43,
  "heroCodeDich": "HERO_43",
  "tenTuongDich": "Ỷ Lan",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "CAY_TICH",
   "NHIEP_TRIEU"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-hoi",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 70,
    "heSo": 1,
    "dich": 70
   }
  ]
 },
 {
  "tuongNguon": "Tô Hiến Thành",
  "skillNguon": "Di Chiếu Vua",
  "nguon": "DD24",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_DI_CHIEU_VUA",
  "heroIdDich": 46,
  "heroCodeDich": "HERO_46",
  "tenTuongDich": "Tô Hiến Thành",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "THIET_DIEN",
   "THANG_MOC",
   "GIAI_ACH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-cuu",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "sắp chết; thứ tự hấp hối V2 §5 khóa riêng"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 100,
    "heSo": 1,
    "dich": 100
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   }
  ]
 },
 {
  "tuongNguon": "Thân Cảnh Phúc",
  "skillNguon": "Phò Mã Lý",
  "nguon": "DD24",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_PHO_MA_LY",
  "heroIdDich": 45,
  "heroCodeDich": "HERO_45",
  "tenTuongDich": "Thân Cảnh Phúc",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "AO_CHAM",
   "VUON_TRONG"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-tram-kich-phan",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "nữ hoặc vua theo danh sách V2 §9, trong KC 2"
   },
   {
    "role": "ke-tan-cong",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "phản gây",
    "loai": "TAN_CONG",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   }
  ]
 },
 {
  "tuongNguon": "Trần Cảnh",
  "skillNguon": "Thái Tông Triều",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_THAI_TONG_TRIEU",
  "heroIdDich": 48,
  "heroCodeDich": "HERO_48",
  "tenTuongDich": "Trần Cảnh",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "KHAI_TRIEU",
   "NHUONG_NGOI"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-trieu-an",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "AI ưu tiên đồng minh khác sắp tới lượt có Trảm.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "Trảm cộng 1/4 Chính (giá trị mốc)",
    "loai": "TAN_CONG",
    "goc": 19.5,
    "heSo": 1,
    "dich": 19.5
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Trần Cảnh",
  "skillNguon": "Nhường Ngôi Sớm",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_NHUONG_NGOI_SOM",
  "heroIdDich": 48,
  "heroCodeDich": "HERO_48",
  "tenTuongDich": "Trần Cảnh",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "KHAI_TRIEU",
   "NHUONG_NGOI"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-an",
    "side": "dong-minh-khac",
    "dieuKien": "chuyển ấn cho người khác"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 70,
    "heSo": 1,
    "dich": 70
   },
   {
    "ten": "Trảm thêm (số lần)",
    "loai": "TU_THANG",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Trần Thủ Độ",
  "skillNguon": "Thái Sư Quyền",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_THAI_SU_QUYEN",
  "heroIdDich": 49,
  "heroCodeDich": "HERO_49",
  "tenTuongDich": "Trần Thủ Độ",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "CHUYEN_CHE",
   "DOAT_QUYEN"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-ep-bo-la",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá bỏ/rút",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Trần Thủ Độ",
  "skillNguon": "Giữ Triều Trần",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_GIU_TRIEU_TRAN",
  "heroIdDich": 49,
  "heroCodeDich": "HERO_49",
  "tenTuongDich": "Trần Thủ Độ",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "CHUYEN_CHE",
   "DOAT_QUYEN"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-khac",
    "dieuKien": "người khác sắp nhận sát thương"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "giảm =Chính (giá trị mốc)",
    "loai": "GIAM",
    "goc": 66,
    "heSo": 1,
    "dich": 66
   }
  ]
 },
 {
  "tuongNguon": "Trần Thánh Tông",
  "skillNguon": "Thượng Hoàng Trị",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_THUONG_HOANG_TRI",
  "heroIdDich": 51,
  "heroCodeDich": "HERO_51",
  "tenTuongDich": "Trần Hoảng",
  "neoTuong": "alias-DD48-csv",
  "skillIdDichHienHanh": [
   "HOI_NGHI",
   "DIEN_HONG"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-hoi-rut",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   }
  ]
 },
 {
  "tuongNguon": "Trần Nhật Duật",
  "skillNguon": "Chiêu Văn Vương",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_CHIEU_VAN_VUONG",
  "heroIdDich": 55,
  "heroCodeDich": "HERO_55",
  "tenTuongDich": "Trần Nhật Duật",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "DONG_HOA",
   "BON_TOC"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-trao-doi",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "ghiChu": "Ca biên: DD31 xếp ý đồng minh nên khóa đồng minh; phương án đổi với địch lấy lá tốt sẽ mất — muốn giữ phải phán riêng như Đáp Triều Nguyên.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá trao đổi",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Trần Khánh Dư",
  "skillNguon": "Cắt Lương Nguyên",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_CAT_LUONG_NGUYEN",
  "heroIdDich": 58,
  "heroCodeDich": "HERO_58",
  "tenTuongDich": "Trần Khánh Dư",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "BAN_THAN",
   "VAN_DON"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-cat-tru",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "trữ trừ vòng này",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   }
  ]
 },
 {
  "tuongNguon": "Yết Kiêu",
  "skillNguon": "Trung Nghĩa Nô",
  "nguon": "DD31",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_TRUNG_NGHIA_NO",
  "heroIdDich": 60,
  "heroCodeDich": "HERO_60",
  "tenTuongDich": "Yết Kiêu",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "LAN_NUOC",
   "DUC_THUYEN"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-nhan-thay",
    "side": "dong-minh-khac",
    "dieuKien": "người khác sắp chịu sát thương Trảm"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "tỉ lệ nhận thay",
    "loai": "GIAM",
    "goc": 0.5,
    "heSo": 1,
    "dich": 0.5
   }
  ]
 },
 {
  "tuongNguon": "Chu Văn An",
  "skillNguon": "Sư Biểu Thế",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_SU_BIEU_THE",
  "heroIdDich": 67,
  "heroCodeDich": "HERO_67",
  "tenTuongDich": "Chu Văn An",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "THAT_TRAM",
   "TRUYEN_DAO"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-rut-hoi",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 30,
    "heSo": 1,
    "dich": 30
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Hồ Quý Ly",
  "skillNguon": "Hồ Triều Cách",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_HO_TRIEU_CACH",
  "heroIdDich": 76,
  "heroCodeDich": "HERO_76",
  "tenTuongDich": "Hồ Quý Ly",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "CAI_CACH_HO",
   "TIEN_GIAY_HO"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-bo-trang-bi",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "trang bị bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Hồ Nguyên Trừng",
  "skillNguon": "Súng Thần Cơ",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_SUNG_THAN_CO",
  "heroIdDich": 78,
  "heroCodeDich": "HERO_78",
  "tenTuongDich": "Hồ Nguyên Trừng",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "THAN_CO",
   "MONG_LUC"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-ban",
    "side": "dich",
    "dieuKien": "KC 2 — đúng 2 hay trong 2 chưa khóa, khóa riêng"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "gây =Trí (giá trị mốc)",
    "loai": "TAN_CONG",
    "goc": 94,
    "heSo": 1,
    "dich": 94
   }
  ]
 },
 {
  "tuongNguon": "Đặng Tất",
  "skillNguon": "Cha Con Nghĩa",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_CHA_CON_NGHIA",
  "heroIdDich": 82,
  "heroCodeDich": "HERO_82",
  "tenTuongDich": "Đặng Tất",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "TRAN_PHAP",
   "VAY_THANH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-nghia-quan-an",
    "side": "dong-minh-khac",
    "dieuKien": "một người khác"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "Trảm cộng khi giữ Ấn",
    "loai": "TAN_CONG",
    "goc": 25,
    "heSo": 1,
    "dich": 25
   }
  ]
 },
 {
  "tuongNguon": "Nguyễn Trãi",
  "skillNguon": "Bình Ngô Cáo",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_BINH_NGO_CAO",
  "heroIdDich": 87,
  "heroCodeDich": "HERO_87",
  "tenTuongDich": "Nguyễn Trãi",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "BINH_NGO",
   "TAM_CONG"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-ep",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "mất máu trực tiếp",
    "loai": "TAN_CONG",
    "goc": 40,
    "heSo": 1,
    "dich": 40
   }
  ]
 },
 {
  "tuongNguon": "Lê Lai",
  "skillNguon": "Liều Thân Cứu",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_LIEU_THAN_CUU",
  "heroIdDich": 88,
  "heroCodeDich": "HERO_88",
  "tenTuongDich": "Lê Lai",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "LIEU_THAN_LE",
   "AO_BAO_LE"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-cuu",
    "side": "dong-minh-khac",
    "dieuKien": "người khác sắp chết"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "tỉ lệ nhận thay",
    "loai": "GIAM",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   },
   {
    "ten": "hồi cho người được cứu",
    "loai": "HOI",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   }
  ]
 },
 {
  "tuongNguon": "Trần Nguyên Hãn",
  "skillNguon": "Đánh Đông Quan",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_DANH_DONG_QUAN",
  "heroIdDich": 89,
  "heroCodeDich": "HERO_89",
  "tenTuongDich": "Trần Nguyên Hãn",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "THUY_QUAN",
   "DOT_THUYEN"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-bi-ep",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "mất máu trực tiếp khi không trang bị",
    "loai": "TAN_CONG",
    "goc": 30,
    "heSo": 1,
    "dich": 30
   }
  ]
 },
 {
  "tuongNguon": "Trương Hán Siêu",
  "skillNguon": "Bạch Đằng Phú",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_BACH_DANG_PHU",
  "heroIdDich": 68,
  "heroCodeDich": "HERO_68",
  "tenTuongDich": "Trương Hán Siêu",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "BACH_DANG_TRUONG",
   "THO_PHU"
  ],
  "tenSkillThayTrongSnapshot": [
   "gameEngine.js",
   "heroes.js"
  ],
  "vaiTro": [
   {
    "role": "nguoi-bi-tram-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   },
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "giảm =Trí (giá trị mốc)",
    "loai": "GIAM",
    "goc": 85,
    "heSo": 1,
    "dich": 85
   }
  ]
 },
 {
  "tuongNguon": "Nguyễn Trãi",
  "skillNguon": "Tâm Công Thành",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_TAM_CONG_THANH",
  "heroIdDich": 87,
  "heroCodeDich": "HERO_87",
  "tenTuongDich": "Nguyễn Trãi",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "BINH_NGO",
   "TAM_CONG"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "ke-sap-tram",
    "side": "dich",
    "dieuKien": ""
   },
   {
    "role": "muc-tieu-goc",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "Mục tiêu mới do kẻ tấn công chọn trong các mục tiêu hợp lệ khác — không khóa phía mục tiêu mới ở mock này.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá bỏ đổi/hủy Trảm",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Lưu Nhân Chú",
  "skillNguon": "Giữ Mặt Bắc",
  "nguon": "DD37",
  "trangThaiNguon": "KHOA_NGAY",
  "handlerDich": "DD47_GIU_MAT_BAC",
  "heroIdDich": 90,
  "heroCodeDich": "HERO_90",
  "tenTuongDich": "Lưu Nhân Chú",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "PHUC_BINH_LUU",
   "DEM_TAP"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "ke-tram",
    "side": "dich",
    "dieuKien": ""
   },
   {
    "role": "muc-tieu-goc",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": ""
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   },
   {
    "ten": "KC cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Đinh Điền",
  "skillNguon": "Hoa Lư Thủ",
  "nguon": "DD24/V2 §9",
  "trangThaiNguon": "V2_DA_PHAN",
  "handlerDich": "DD47_HOA_LU_THU",
  "heroIdDich": 32,
  "heroCodeDich": "HERO_32",
  "tenTuongDich": "Đinh Điền",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "TRUNG_TIET",
   "CAN_VE"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "bản thân hoặc đồng minh cách 1"
   }
  ],
  "ghiChu": "Nguyên văn bản (2) bảo vệ địch nhưng V2 §9 đã sửa — không xếp vào chờ phán.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "giảm",
    "loai": "GIAM",
    "goc": 60,
    "heSo": 1,
    "dich": 60
   }
  ]
 },
 {
  "tuongNguon": "Nguyễn Bặc",
  "skillNguon": "Khai Quốc Công",
  "nguon": "DD24/V2 §9",
  "trangThaiNguon": "V2_DA_PHAN",
  "handlerDich": "DD47_KHAI_QUOC_CONG",
  "heroIdDich": 33,
  "heroCodeDich": "HERO_33",
  "tenTuongDich": "Nguyễn Bặc",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "CO_LAU",
   "DINH_QUOC"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhan-vo",
    "side": "dong-minh-hoac-ban-than",
    "dieuKien": "fallback: bản thân hoặc đồng minh Võ cao nhất"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "Võ cộng (chỉ số, hiệu quả Trảm +25 qua công thức)",
    "loai": "TU_THANG",
    "goc": 10,
    "heSo": 1,
    "dich": 10
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 20,
    "heSo": 1,
    "dich": 20
   }
  ]
 },
 {
  "tuongNguon": "Trần Nhân Tông",
  "skillNguon": "Diên Hồng Nghị",
  "nguon": "DD31/V2 §9",
  "trangThaiNguon": "V2_DA_PHAN",
  "handlerDich": "DD47_DIEN_HONG_NGHI",
  "heroIdDich": 52,
  "heroCodeDich": "HERO_52",
  "tenTuongDich": "Trần Nhân Tông",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "XUAT_GIA",
   "TU_BI"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-rut",
    "side": "dong-minh-khac",
    "dieuKien": "tối đa 2 đồng minh khác"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lính cộng phẳng",
    "loai": "TAN_CONG",
    "goc": 10,
    "heSo": 1,
    "dich": 10
   },
   {
    "ten": "đồng minh rút tối đa",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   }
  ]
 },
 {
  "tuongNguon": "Lê Lợi",
  "skillNguon": "Lam Sơn Nghĩa",
  "nguon": "DD37/V2 §9",
  "trangThaiNguon": "V2_DA_PHAN",
  "handlerDich": "DD47_LAM_SON_NGHIA",
  "heroIdDich": 86,
  "heroCodeDich": "HERO_86",
  "tenTuongDich": "Lê Lợi",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "THUAN_THIEN_LE",
   "BINH_NGO_LE"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-rut",
    "side": "dong-minh-khac",
    "dieuKien": "tối đa 2 đồng minh khác"
   }
  ],
  "ghiChu": "",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "lính xuất kích (số lính, ST lính V2 8/lính)",
    "loai": "TU_THANG",
    "goc": 5,
    "heSo": 1,
    "dich": 5
   },
   {
    "ten": "đồng minh rút tối đa",
    "loai": "KHAC",
    "goc": 2,
    "heSo": 1,
    "dich": 2
   }
  ]
 },
 {
  "tuongNguon": "Lý Bí",
  "skillNguon": "Tô Lịch",
  "nguon": "DD13/DD154",
  "trangThaiNguon": "DA_PHAN_1110",
  "handlerDich": "DD47_TO_LICH",
  "heroIdDich": 10,
  "heroCodeDich": "HERO_10",
  "tenTuongDich": "Lý Bí",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "LAP_TRIEU",
   "NAM_DE"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-khac",
    "dieuKien": "đồng minh xa nhất; hòa khoảng cách chọn trong nhóm xa nhất"
   }
  ],
  "ghiChu": "Phán 11:10: địch xa nhất -> đồng minh xa nhất. Giảm giữ nguyên, không nhân thang. Không có đồng minh khác còn sống thì không kích, không tự buff bản thân.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "giảm",
    "loai": "GIAM",
    "goc": 40,
    "heSo": 1,
    "dich": 40
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Đinh Bộ Lĩnh",
  "skillNguon": "Hoa Lư",
  "nguon": "DD13/DD154",
  "trangThaiNguon": "DA_PHAN_1110",
  "handlerDich": "DD47_HOA_LU",
  "heroIdDich": 30,
  "heroCodeDich": "HERO_30",
  "tenTuongDich": "Đinh Bộ Lĩnh",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "THU_PHUC",
   "VAN_THANG"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-giam",
    "side": "dong-minh-khac",
    "dieuKien": "đồng minh gần nhất; hòa khoảng cách chọn trong nhóm gần nhất"
   }
  ],
  "ghiChu": "Phán 11:10: địch gần nhất -> đồng minh gần nhất. Giảm giữ nguyên, không nhân thang. Bản thân không tính là đồng minh gần nhất.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "giảm",
    "loai": "GIAM",
    "goc": 30,
    "heSo": 1,
    "dich": 30
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Lý Nhật Tôn",
  "skillNguon": "Quốc Hiệu Mới",
  "nguon": "DD24/DD161",
  "trangThaiNguon": "DA_PHAN_1112",
  "handlerDich": "DD47_QUOC_HIEU_MOI",
  "heroIdDich": 41,
  "heroCodeDich": "HERO_41",
  "tenTuongDich": "Lý Nhật Tôn",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "DAI_VIET",
   "THU_PHAP"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-co-vu-khi",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "toàn bộ người có trang bị vũ khí đầu trận; gồm bản thân, đồng minh và địch; không khóa đội"
   }
  ],
  "ghiChu": "Phán 11:12: giữ nguyên nguyên văn như hiệu ứng toàn cục có đánh đổi. Handler không được lọc theo đội, AI phải tính địch có vũ khí cũng được tăng Chính.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "Chính cộng",
    "loai": "KHAC",
    "goc": 10,
    "heSo": 1,
    "dich": 10
   },
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 30,
    "heSo": 1,
    "dich": 30
   }
  ]
 },
 {
  "tuongNguon": "Dương Vân Nga",
  "skillNguon": "Hai Triều Hậu",
  "nguon": "DD24/DD176",
  "trangThaiNguon": "DA_PHAN_1116",
  "handlerDich": "DD47_HAI_TRIEU_HAU",
  "heroIdDich": 36,
  "heroCodeDich": "HERO_36",
  "tenTuongDich": "Dương Vân Nga",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "TRAO_BAO",
   "NHIEP_CHINH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-it-mau-nhat",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người ít máu nhất toàn bàn còn sống; gồm bản thân, đồng minh và địch; hòa máu chọn trong nhóm ít nhất; không khóa đội"
   }
  ],
  "ghiChu": "Phán 11:16: giữ nguyên nguyên văn như đánh đổi trữ +1 cho người ít máu nhất (có thể là địch) đổi cơ hội hồi 40 cho bà. Handler không được né địch ít máu nhất sang đồng minh máu cao hơn.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi cơ hội",
    "loai": "HOI",
    "goc": 40,
    "heSo": 1,
    "dich": 40
   },
   {
    "ten": "trữ cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Lý Công Uẩn",
  "skillNguon": "Chiếu Thiên Đô",
  "nguon": "DD24/DD180",
  "trangThaiNguon": "DA_PHAN_DD180",
  "handlerDich": "DD47_CHIEU_THIEN_DO",
  "heroIdDich": 39,
  "heroCodeDich": "HERO_39",
  "tenTuongDich": "Lý Công Uẩn",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "DOI_DO",
   "THAI_BINH_LY_CONG_UAN"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "kinh-do",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người nhiều bài trên tay nhất toàn bàn đầu trận; gồm bản thân, đồng minh và địch; hòa bài chọn trong nhóm nhiều nhất; không khóa đội"
   }
  ],
  "ghiChu": "Phán DD180: giữ nguyên nguyên văn như đánh đổi đầu trận — Kinh Đô có thể là địch được KC tới địch +1, đổi vế Kinh Đô bị Trảm trúng ông rút 1. Handler không được né địch nhiều bài nhất sang đồng minh ít bài hơn.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "KC tới địch cộng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   },
   {
    "ten": "lá rút khi Kinh Đô bị Trảm trúng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Đinh Liễn",
  "skillNguon": "Hoa Lư Kế",
  "nguon": "DD24/DD187",
  "trangThaiNguon": "DA_PHAN_DD187",
  "handlerDich": "DD47_HOA_LU_KE",
  "heroIdDich": 31,
  "heroCodeDich": "HERO_31",
  "tenTuongDich": "Đinh Liễn",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "TRU_QUAN",
   "COT_KINH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-duoc-nhan-thay",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người vừa gây sát thương gần nhất đang bị Trảm; không khóa đội nhưng phải hỏi người chơi từng lần, không tự động nhận thay, không nhận thay bản thân"
   },
   {
    "role": "ke-tan-cong",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "kẻ đang Trảm người vừa gây sát thương gần nhất; chỉ bị phản khi ông chọn nhận thay và còn sống sau khi nhận thay"
   }
  ],
  "ghiChu": "Phán 11:19: hiện lựa chọn nhận thay 50/phản 50 hay bỏ qua, người chơi quyết từng lần. Hết hạn/không trả lời = bỏ qua fail-closed. AI cân nhắc lợi hại, không tự bảo vệ địch gây hại đội.",
  "hoiNguoiChoi": true,
  "chonPhia": false,
  "so": [
   {
    "ten": "nhận thay",
    "loai": "GIAM",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   },
   {
    "ten": "phản gây",
    "loai": "TAN_CONG",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   }
  ]
 },
 {
  "tuongNguon": "Đào Cam Mộc",
  "skillNguon": "Khuyến Lý Lên",
  "nguon": "DD24/DD192",
  "trangThaiNguon": "DA_PHAN_DD192",
  "handlerDich": "DD47_KHUYEN_LY_LEN",
  "heroIdDich": 38,
  "heroCodeDich": "HERO_38",
  "tenTuongDich": "Đào Cam Mộc",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "PHO_TA",
   "MUU_DINH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "tan-vuong",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người ít binh lính nhất toàn bàn đầu trận; gồm bản thân, đồng minh và địch; hòa lính chọn trong nhóm ít nhất; không khóa đội"
   }
  ],
  "ghiChu": "Phán 11:20: giữ nguyên nguyên văn như đánh đổi đầu trận — Tân Vương có thể là địch được Chính +20, đổi vế Tân Vương bị Trảm trúng ông rút 1. Handler không được né địch ít lính nhất sang đồng minh nhiều lính hơn.",
  "hoiNguoiChoi": false,
  "chonPhia": false,
  "so": [
   {
    "ten": "Chính cộng",
    "loai": "KHAC",
    "goc": 20,
    "heSo": 1,
    "dich": 20
   },
   {
    "ten": "lá rút",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Đào Cam Mộc",
  "skillNguon": "Thái Phó Triều",
  "nguon": "DD24/DD195",
  "trangThaiNguon": "DA_PHAN_DD195",
  "handlerDich": "DD47_THAI_PHO_TRIEU",
  "heroIdDich": 38,
  "heroCodeDich": "HERO_38",
  "tenTuongDich": "Đào Cam Mộc",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "PHO_TA",
   "MUU_DINH"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-nhieu-linh-nhat",
    "side": "toan-bo-khong-khoa-doi",
    "dieuKien": "người nhiều binh lính nhất toàn bàn đang bắt đầu lượt; gồm bản thân, đồng minh và địch; hòa lính đều thuộc nhóm nhiều nhất; không khóa đội nhưng phải hỏi người chơi bỏ 1 lá hồi 50 hay bỏ qua, không tự động hồi, mỗi vòng tối đa 2 lần"
   }
  ],
  "ghiChu": "Phán 11:20 ca 6/7: giữ nguyên tiêu chí nhiều binh lính nhất toàn bàn kể cả địch, không né địch nhiều lính nhất sang đồng minh ít lính hơn; nhưng chữ \"có thể\" là quyền chọn của người chơi Đào Cam Mộc từng lần — hiện prompt bỏ 1 lá hồi 50 hay bỏ qua, hết hạn/không trả lời = bỏ qua fail-closed, địch không còn được hồi mặc định đầu lượt địch.",
  "hoiNguoiChoi": true,
  "chonPhia": false,
  "so": [
   {
    "ten": "hồi",
    "loai": "HOI",
    "goc": 50,
    "heSo": 1,
    "dich": 50
   },
   {
    "ten": "lá bỏ",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 },
 {
  "tuongNguon": "Mạc Đĩnh Chi",
  "skillNguon": "Đáp Triều Nguyên",
  "nguon": "DD37/DD202",
  "trangThaiNguon": "DA_PHAN_DD202",
  "handlerDich": "DD47_DAP_TRIEU_NGUYEN",
  "heroIdDich": 69,
  "heroCodeDich": "HERO_69",
  "tenTuongDich": "Mạc Đĩnh Chi",
  "neoTuong": "trung-ten",
  "skillIdDichHienHanh": [
   "SU_BO",
   "DOI_DAP"
  ],
  "tenSkillThayTrongSnapshot": [],
  "vaiTro": [
   {
    "role": "nguoi-dau",
    "side": "dich-hoac-dong-minh-khac",
    "dieuKien": "một người chơi khác còn sống có lá tay để lộ; người chơi chọn đấu địch hay đồng minh khác mỗi lần qua prompt chọn phía, không khóa cứng phía, không đấu bản thân, một lần mỗi vòng"
   }
  ],
  "ghiChu": "Phán 11:22 ca 7/7: đấu địch tranh rút bài hay đấu đồng minh cho một người đội mình rút là quyền chọn của người chơi Mạc Đĩnh Chi từng lần — hiện prompt chọn phía kèm người đấu thuộc đúng phía đã chọn, lần sau được chọn phía ngược lại; hết hạn/không trả lời = bỏ qua fail-closed, không tự động chọn phía thay người chơi.",
  "hoiNguoiChoi": false,
  "chonPhia": true,
  "so": [
   {
    "ten": "lá lộ đấu",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   },
   {
    "ten": "lá rút khi thắng",
    "loai": "KHAC",
    "goc": 1,
    "heSo": 1,
    "dich": 1
   }
  ]
 }
]);
const bySkill = new Map(MAPPING.map(m=>[m.skillNguon,m]));
export function findMapping(skill){ return bySkill.get(skill) ?? null; }
export function relationOf(actor,target){
  // H3: danh tính chuẩn hóa kiểu (1 == "1" là bản thân), id/team rác -> null.
  return quanHeCung(actor,target);
}
function sideAllowed(side,relation){
  if(side===SIDE.ALLY_OR_SELF) return relation===SIDE.SELF||relation===SIDE.ALLY_OTHER;
  if(side===SIDE.TOAN_BO) return [SIDE.SELF,SIDE.ALLY_OTHER,SIDE.ENEMY].includes(relation);
  if(side===SIDE.ENEMY_OR_ALLY_OTHER) return relation===SIDE.ALLY_OTHER||relation===SIDE.ENEMY;
  return side===relation;
}
// Thang một số: mọi loại heSo=1 theo phán 06:17 (TAN_CONG kỹ năng + GIAM giữ nguyên; Trảm 2,5xVõ là luật riêng ngoài bảng). Loại lạ/số không hữu hạn/đã nhân -> fail-closed.
export function scaleNumber(so){
  // H1 tràn Infinity + H2 daNhanThang truthy + H13 giữ nguyên thập phân.
  return scaleNumberCung(so, HE_SO_THEO_LOAI);
}
export function validateTarget(skill,role,actor,target,options={}){
  if(!options || typeof options!=='object') options={};
  const m=findMapping(skill);
  if(!m) return {ok:false,code:'SKILL_LA',skill};
  const spec=m.vaiTro.find(v=>v.role===role);
  if(!spec) return {ok:false,code:'VAI_TRO_LA',skill,role};
  const relation=relationOf(actor,target);
  if(!relation) return {ok:false,code:'THIEU_DU_LIEU_NGUOI',skill,role};
  if(actor.alive!==true) return {ok:false,code:'ACTOR_DA_CHET',skill,role};
  if(target.alive!==true) return {ok:false,code:'MUC_TIEU_DA_CHET',skill,role};
  if(m.hoiNguoiChoi && options.luaChonNguoiChoi!==true)
    return {ok:false,code:'CHO_NGUOI_CHOI_CHON',skill,role,side:spec.side,relation};
  if(m.chonPhia){
    if(![SIDE.ENEMY,SIDE.ALLY_OTHER].includes(options.phiaChon))
      return {ok:false,code:'CHO_NGUOI_CHOI_CHON',skill,role,side:spec.side,relation};
    if(options.phiaChon!==relation)
      return {ok:false,code:'SAI_PHIA_DA_CHON',skill,role,side:spec.side,relation,phiaChon:options.phiaChon};
  }
  // Hoa Lư Kế: không nhận thay bản thân (điều kiện DD202), dù phía TOAN_BO.
  if(skill==='Hoa Lư Kế' && (role==='nguoi-duoc-nhan-thay'||role==='ke-tan-cong') && relation===SIDE.SELF)
    return {ok:false,code:'SAI_PHIA_MUC_TIEU',skill,role,side:spec.side,relation};
  if(!sideAllowed(spec.side,relation))
    return {ok:false,code:'SAI_PHIA_MUC_TIEU',skill,role,side:spec.side,relation};
  // H5: skill hỏi người chơi phải có vé prompt server (nonce+hạn+đúng
  // người+tiêu thụ 1 lần); adaptSkill kiểm 1 lần rồi đánh dấu Symbol nội bộ.
  if(m.hoiNguoiChoi && options[VE_PROMPT_DA_KIEM]!==true){
    const ve=kiemVePrompt(options,{nguoiChon:actor?.id,skill:m.handlerDich});
    if(!ve.ok) return {ok:false,code:ve.code,skill,role,side:spec.side,relation};
  }
  if(!m.hoiNguoiChoi && coTruongVePrompt(options))
    return {ok:false,code:'PROMPT_KHONG_DUNG_CHO_SKILL_NAY',skill,role,side:spec.side,relation};
  return {ok:true,code:'DAT',skill,role,side:spec.side,relation};
}
// Điểm vào adapter: tên skill nguồn -> handler đích + neo tướng + số đã thang + kết quả khóa mục tiêu.
// input: {skill, tuong?, actor, targets:{role:player}, options:{luaChonNguoiChoi,phiaChon}, soTuyChinh?}
export function adaptSkill(input={}){
  if(!input || typeof input!=='object') return {ok:false,code:'DAU_VAO_RAC'};
  const m=findMapping(input.skill);
  if(!m) return {ok:false,code:'SKILL_LA',skill:input.skill ?? null};
  if(input.tuong!=null && input.tuong!==m.tuongNguon)
    return {ok:false,code:'TUONG_KHONG_KHOP_SKILL',skill:m.skillNguon,tuong:input.tuong,tuongDung:m.tuongNguon};
  if(input.actor?.heroCode!==m.heroCodeDich)
    return {ok:false,code:'HERO_DICH_KHONG_KHOP',skill:m.skillNguon,heroCode:input.actor?.heroCode,heroCodeDung:m.heroCodeDich};
  const targets=input.targets ?? {};
  const optionsAdapt=(input.options && typeof input.options==='object') ? input.options : {};
  // H6 vai trò thừa lạ báo rõ, H4 một người không đóng hai vai.
  const thua=kiemVaiTroThua(m.vaiTro,targets);
  if(!thua.ok) return {ok:false,code:thua.code,skill:m.skillNguon,handlerDich:m.handlerDich,vaiTroThua:thua.vaiTroThua};
  const trung=kiemTrungNguoiHaiVai(targets);
  if(!trung.ok) return {ok:false,code:trung.code,skill:m.skillNguon,handlerDich:m.handlerDich,roles:trung.roles,role:trung.role};
  const optionsKiem={...optionsAdapt,[VE_PROMPT_DA_KIEM]:true}; // vé kiểm 1 lần ở cuối adapt
  const results=m.vaiTro.map(v=>validateTarget(m.skillNguon,v.role,input.actor,targets[v.role],optionsKiem));
  if(!results.every(r=>r.ok)){
    const code=results.find(r=>r.code==='CHO_NGUOI_CHOI_CHON')?.code ?? results.find(r=>!r.ok).code;
    return {ok:false,code,skill:m.skillNguon,handlerDich:m.handlerDich,results};
  }
  // H8: soTuyChinh cấm nhận từ client/mạng — chỉ server tính từ chỉ số
  // sống (nguonSoTuyChinh + chiSoSong), sàn goc>0, số thường phải đúng
  // mapping, số công thức phải đúng phép tính (vượt mốc đóng băng được).
  let soNguon=m.so;
  let soCongThucDungMoc=m.so.some(x=>timSoCongThuc(m.skillNguon,x.ten));
  if(input.soTuyChinh!=null){
    if(optionsAdapt.nguonSoTuyChinh!=='server-chi-so-song'
      || !Array.isArray(input.soTuyChinh) || input.soTuyChinh.length!==m.so.length)
      return {ok:false,code:'SO_TUY_CHINH_LECH_MAPPING',skill:m.skillNguon};
    for(let i=0;i<m.so.length;i++){
      const c=input.soTuyChinh[i], g=m.so[i];
      if(!c || c.ten!==g.ten || c.loai!==g.loai || typeof c.goc!=='number' || !Number.isFinite(c.goc) || c.goc<=0)
        return {ok:false,code:'SO_TUY_CHINH_LECH_MAPPING',skill:m.skillNguon};
      const congThuc=timSoCongThuc(m.skillNguon,g.ten);
      const dung=congThuc ? tinhGocCongThuc(m.skillNguon,g.ten,optionsAdapt.chiSoSong) : g.goc;
      if(dung===null || c.goc!==dung)
        return {ok:false,code:'SO_TUY_CHINH_LECH_MAPPING',skill:m.skillNguon};
    }
    soNguon=input.soTuyChinh;
    soCongThucDungMoc=false;
  } else if(optionsAdapt.chiSoSong!=null && soCongThucDungMoc){
    soNguon=m.so.map(g=>{
      if(!timSoCongThuc(m.skillNguon,g.ten)) return g;
      const goc=tinhGocCongThuc(m.skillNguon,g.ten,optionsAdapt.chiSoSong);
      return goc===null ? null : {...g,goc};
    });
    if(soNguon.includes(null))
      return {ok:false,code:'SO_CONG_THUC_THIEU_CHI_SO_SONG',skill:m.skillNguon};
    soCongThucDungMoc=false;
  }
  if(!Array.isArray(soNguon)) return {ok:false,code:'SO_KHONG_PHAI_MANG',skill:m.skillNguon};
  const so=soNguon.map(scaleNumber);
  if(!so.every(s=>s.ok)) return {ok:false,code:so.find(s=>!s.ok).code,skill:m.skillNguon,so};
  // H12: adapter chỉ cưỡng chế cực trị/toàn bộ khi engine cấp snapshot
  // players; không snapshot thì ghi rõ chưa kiểm (handler200 bắt buộc).
  const specCucTri=Object.hasOwn(CUC_TRI_DD202,m.handlerDich) ? CUC_TRI_DD202[m.handlerDich] : null;
  let cucTriChuaKiemOAdapter=!!specCucTri;
  if(input.players!==undefined && specCucTri){
    const role0=m.vaiTro[0].role;
    const kiem=kiemCucTriCung(m.handlerDich,specCucTri,targets[role0]?.id,input.players);
    if(!kiem.ok) return {ok:false,code:kiem.code,skill:m.skillNguon,handlerDich:m.handlerDich,cucTri:kiem.cucTri,nhomIds:kiem.nhomIds};
    cucTriChuaKiemOAdapter=false;
  }
  if(input.players!==undefined && m.handlerDich==='DD47_QUOC_HIEU_MOI'){
    const players=input.players;
    const declared=chuanHoaDanhSachId(optionsAdapt.nguoiNhanIds ?? optionsAdapt.nguoiNhanSeats);
    if(!Array.isArray(players) || declared===null
      || players.some(x=>typeof x?.alive!=='boolean' || (x.alive && typeof x.coVuKhi!=='boolean')))
      return {ok:false,code:'THIEU_DU_LIEU_VU_KHI',skill:m.skillNguon,handlerDich:m.handlerDich};
    const expected=players.filter(x=>x.alive && x.coVuKhi).map(x=>chuanHoaDinhDanh(x.id));
    if(expected.includes(null) || declared.length!==expected.length
      || !expected.every(id=>declared.includes(id)))
      return {ok:false,code:'THIEU_HOAC_THUA_NGUOI_NHAN_TOAN_BO',skill:m.skillNguon,handlerDich:m.handlerDich};
  }
  // H5: vé prompt tiêu thụ sau cùng, khi mọi kiểm khác đã đạt.
  if(m.hoiNguoiChoi){
    const ve=kiemVePrompt(optionsAdapt,{nguoiChon:input.actor?.id,skill:m.handlerDich});
    if(!ve.ok) return {ok:false,code:ve.code,skill:m.skillNguon,handlerDich:m.handlerDich};
  } else if(coTruongVePrompt(optionsAdapt)){
    return {ok:false,code:'PROMPT_KHONG_DUNG_CHO_SKILL_NAY',skill:m.skillNguon,handlerDich:m.handlerDich};
  }
  return {ok:true,code:'DAT',skillNguon:m.skillNguon,tuongNguon:m.tuongNguon,
    handlerDich:m.handlerDich,heroIdDich:m.heroIdDich,heroCodeDich:m.heroCodeDich,tenTuongDich:m.tenTuongDich,
    skillIdDichHienHanh:m.skillIdDichHienHanh,hoiNguoiChoi:m.hoiNguoiChoi,chonPhia:m.chonPhia,so,results,
    soCongThucDungMoc,cucTriChuaKiemOAdapter};
}


// CT0009: registry khóa handler đã đăng ký (41 khóa, không trùng) + cổng tắt khẩn.
// Mặc định TẮT (kill-switch): chỉ bật khi env đúng 1/true/on/yes; hiệu ứng từng skill vẫn do engine hiện hành
// thi hành theo skillIdDichHienHanh — module này không tự thay slot/text/số đích.
export const HANDLER_DD47_KEYS = Object.freeze(MAPPING.map((m) => m.handlerDich));
export function handlerDd47Enabled(env = {}) {
  return envBatCung(env, ["HANDLER_DD47_ENABLED", "DD47_HANDLER_ENABLED", "CT0009_HANDLER_ENABLED"]); // H9 null-safe
}
export function handlerDd47Summary(env = {}) {
  return {
    enabled: handlerDd47Enabled(env),
    skills: MAPPING.length,
    roles: MAPPING.reduce((n, m) => n + m.vaiTro.length, 0),
    keys: HANDLER_DD47_KEYS.length,
    uniqueKeys: new Set(HANDLER_DD47_KEYS).size,
  };
}

// ===== CT0009 tiền-kiểm engine (chốt policy/alias/prototype 2026-12-30) =====
// Policy chuẩn DUY NHẤT: registry DD202/DD209 (46 vai trò, tên vai trò DD202:
// kinh-do/tan-vuong/nguoi-nhieu-linh-nhat/ke-tan-cong) trong MAPPING trên.
// DD51 + cầu nối alias chỉ là đối chiếu staging, KHÔNG áp song song (tránh trùng
// tầng quyết định, hết lệch cờ/cửa linh<->binh). Alias tướng: DD47_THUONG_HOANG_TRI
// neo heroId 51 (HERO_51 Trần Hoảng) theo DD48, không đổi tên tướng đích.
// Prototype: mọi tra khóa ngoài qua Map/Object.hasOwn; constructor/toString/
// __proto__ là khóa lạ -> nhường legacy (null), không trả giá trị kế thừa.
// Cờ mặc định TẮT + allowlist RỖNG: tiền-kiểm chỉ chặn khi đủ cả bốn điều kiện
// (cờ bật + khóa DD47_* trong allowlist + actor neo đúng heroCodeDich và chưa mất
// skill + mapping chốt). Thiếu bất kỳ điều kiện nào -> null, đi đường legacy y hệt cũ.
// Đủ điều kiện mà sai phía/thiếu lựa chọn/chết/thiếu vai trò -> {error} trước mọi
// đột biến. Đúng phía -> null nhường legacy (hiệu ứng từng skill chưa thi công đợt này).
const byHandlerKey = new Map(MAPPING.map((m) => [m.handlerDich, m]));
let ct0009Config = { enabled: false, allowlist: new Set() };
export function configureHandlerDd47(input = {}) {
  const { enabled = false, skills = null } = (input && typeof input === "object") ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && byHandlerKey.has(key)) allowlist.add(key); // mã lạ/prototype bị bỏ qua
  }
  ct0009Config = { enabled: enabled === true, allowlist };
  return handlerDd47ConfigSummary();
}
export function configureHandlerDd47FromEnv(env = {}) {
  const e = (env && typeof env === "object" && !Array.isArray(env)) ? env : {};
  return configureHandlerDd47({
    enabled: handlerDd47Enabled(e),
    skills: e.CT0009_HANDLER_SKILLS ?? e.HANDLER_DD47_SKILLS ?? "",
  });
}
export function handlerDd47ConfigSummary() {
  return { enabled: ct0009Config.enabled, allowlist: [...ct0009Config.allowlist].sort() };
}
export function findMappingByHandlerKey(key) {
  return byHandlerKey.get(String(key ?? "").trim().toUpperCase()) ?? null;
}
// input: {skillId|norm, actorHeroCode, actorLost, actorAlive, targetAlive,
//         relation: 'ban-than'|'dong-minh-khac'|'dich'|'nguoi-khac'(Vương Triều: ghế
//         người chơi tự chọn, không bắt theo vai ẩn), role?, options?}
export function precheckHandlerDd47(input = {}) {
  if (!input || typeof input !== "object") return null;
  if (!ct0009Config.enabled || ct0009Config.allowlist.size === 0) return null;
  const key = String(input.skillId ?? input.norm ?? "").trim().toUpperCase();
  if (!byHandlerKey.has(key) || !ct0009Config.allowlist.has(key)) return null;
  const m = byHandlerKey.get(key);
  if (input.actorHeroCode !== m.heroCodeDich || input.actorLost === true) return null;
  const fail = (code) => ({ error: `CT0009 ${key}: ${code}`, code, handlerDich: key });
  if (input.actorAlive !== true) return fail("ACTOR_DA_CHET");
  if (input.targetAlive !== true) return fail("MUC_TIEU_DA_CHET");
  const options = (input.options && typeof input.options === "object") ? input.options : {};
  let specs = m.vaiTro;
  const role = input.role ?? options.role ?? options.vaiTro;
  if (role != null && role !== "") {
    specs = m.vaiTro.filter((v) => v.role === role);
    if (!specs.length) return fail("VAI_TRO_LA");
  } else if (m.vaiTro.length > 1) {
    return fail("THIEU_VAI_TRO");
  }
  if (m.hoiNguoiChoi && options.luaChonNguoiChoi !== true) return fail("CHO_NGUOI_CHOI_CHON");
  if (!m.hoiNguoiChoi && coTruongVePrompt(options)) return fail("PROMPT_KHONG_DUNG_CHO_SKILL_NAY");
  // H4/H6: engine cấp targetsByRole thì kiểm thừa vai + trùng người.
  if (options.targetsByRole !== undefined) {
    const thua = kiemVaiTroThua(m.vaiTro, options.targetsByRole);
    if (!thua.ok) return fail(thua.code);
    const trung = kiemTrungNguoiHaiVai(options.targetsByRole);
    if (!trung.ok) return fail(trung.code);
  }
  const relation = input.relation;
  // H10: "nguoi-khac" chỉ tin khi engine khẳng định ghế Vương Triều.
  if (!nguoiKhacHopLe(relation, input.boiCanhVuongTrieu)) return fail("NGUOI_KHAC_NGOAI_VUONG_TRIEU");
  if (m.chonPhia) {
    if (![SIDE.ENEMY, SIDE.ALLY_OTHER].includes(options.phiaChon)) return fail("CHO_NGUOI_CHOI_CHON");
    if (relation !== "nguoi-khac" && options.phiaChon !== relation) return fail("SAI_PHIA_DA_CHON");
  }
  if (key === "DD47_HOA_LU_KE" && relation === SIDE.SELF) return fail("SAI_PHIA_MUC_TIEU");
  const okSide = specs.every((v) =>
    relation === "nguoi-khac" ? v.side !== SIDE.SELF : sideAllowed(v.side, relation));
  if (!okSide) return fail("SAI_PHIA_MUC_TIEU");
  // H5: vé prompt server tiêu thụ sau cùng (actorId do engine cấp).
  if (m.hoiNguoiChoi) {
    const ve = kiemVePrompt(options, { nguoiChon: input.actorId, skill: key });
    if (!ve.ok) return fail(ve.code);
  }
  return null;
}
