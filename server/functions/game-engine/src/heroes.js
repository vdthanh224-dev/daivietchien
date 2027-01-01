// Kho Dữ Liệu Tướng & Kỹ Năng - Đại Việt Chiến
import { SKILL_TEXTS_100_BY_NAME } from './skillTexts100.js';

export const PDF400_V11_HERO_IDS = new Set(['HERO_101', 'HERO_102', 'HERO_103', 'HERO_104', 'HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']);

function _normalizeSkillTextKey(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

export const FACTIONS = {
  DAI_VIET: 'DAI_VIET',
  MINH_QUOC: 'MINH_QUOC',
  CHIEM_THANH: 'CHIEM_THANH',
  TOC_MAN: 'TOC_MAN'
};

export const HEROES = {
  SOLDIER: { id: 'SOLDIER', name: 'Lính đóng tỉnh', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: [] },
  PHO_TUONG: { id: 'PHO_TUONG', name: 'Phó Tướng', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['UY_AP'] },
  DAI_TUONG: { id: 'DAI_TUONG', name: 'Đại Tướng', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['LUYEN_BINH'] },
  HERO_1: { id: 'HERO_1', name: 'Cao Lỗ', faction: FACTIONS.DAI_VIET, maxHp: 4, stats: { hp: 500, vo: 52, tri: 88, chinh: 72, thong: 45 }, skills: ['CHE_NO', 'LIEN_CHAU'] },
  HERO_2: { id: 'HERO_2', name: 'Đào Hãn', faction: FACTIONS.DAI_VIET, maxHp: 4, stats: { hp: 470, vo: 78, tri: 42, chinh: 55, thong: 68 }, skills: ['GIU_LANG', 'TU_CHIEN'] },
  HERO_3: { id: 'HERO_3', name: 'Thi Sách', faction: FACTIONS.DAI_VIET, maxHp: 4, stats: { hp: 430, vo: 82, tri: 48, chinh: 62, thong: 58 }, startingHp: 2, skills: ['THI_SACH_CHU_DIEN', 'THI_SACH_TUAN_TIET'] },
  HERO_4: { id: 'HERO_4', name: 'Lê Chân', faction: FACTIONS.DAI_VIET, maxHp: 4, stats: { hp: 430, vo: 76, tri: 58, chinh: 70, thong: 72 }, skills: ['DD47_AN_BIEN', 'SONG_BIEN'] },
  HERO_5: { id: 'HERO_5', name: 'Thánh Thiên', faction: FACTIONS.DAI_VIET, maxHp: 5, stats: { hp: 460, vo: 84, tri: 52, chinh: 66, thong: 64 }, skills: ['HO_QUOC', 'LINH_UNG'] },
  HERO_6: { id: 'HERO_6', name: 'Vũ Thị Thục', faction: FACTIONS.DAI_VIET, maxHp: 2, stats: { hp: 450, vo: 80, tri: 55, chinh: 68, thong: 60 }, skills: ['TRINH_LIET', 'BAT_NA'] },
  HERO_7: { id: 'HERO_7', name: 'Nàng Nội', faction: FACTIONS.DAI_VIET, maxHp: 4, stats: { hp: 440, vo: 66, tri: 82, chinh: 58, thong: 42 }, skills: ['CAI_CONG', 'DEM_MO'] },
  HERO_8: { id: 'HERO_8', name: 'Triệu Quốc Đạt', faction: FACTIONS.DAI_VIET, maxHp: 3, stats: { hp: 470, vo: 85, tri: 50, chinh: 64, thong: 78 }, skills: ['KHOI_BINH', 'HUYNH_TRUONG'] },
  HERO_9: { id: 'HERO_9', name: 'Triệu Thị Trinh', faction: FACTIONS.DAI_VIET, maxHp: 3, stats: { hp: 406, vo: 90, tri: 45, chinh: 60, thong: 82 }, skills: ['CHIEN_TUONG', 'OAI_NHUOC'] },
  HERO_10: { id: 'HERO_10', name: 'Lý Bí', faction: FACTIONS.DAI_VIET, maxHp: 4, stats: { hp: 458, vo: 68, tri: 72, chinh: 88, thong: 80 }, skills: ['LAP_TRIEU', 'NAM_DE'] },
  HERO_11: { id: 'HERO_11', name: 'Triệu Túc', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['TUNG_NGHIA', 'TRUNG_KIEN'] },
  HERO_12: { id: 'HERO_12', name: 'Tinh Thiều', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['VAN_SACH', 'HAN_LAM'] },
  HERO_13: { id: 'HERO_13', name: 'Phạm Tu', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['TAM_TICH', 'TRAN_NAM'] },
  HERO_14: { id: 'HERO_14', name: 'Triệu Quang Phục', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['DA_TRACH', 'NO_DINH'] },
  HERO_15: { id: 'HERO_15', name: 'Phùng Hưng', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['PHUC_HO', 'AN_DAN'] },
  HERO_16: { id: 'HERO_16', name: 'Phùng Hải', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['SONG_LON', 'CUOI_SONG'] },
  HERO_17: { id: 'HERO_17', name: 'Mai Thúc Loan', faction: FACTIONS.DAI_VIET, maxHp: 8, skills: ['VAN_AN', 'DE_NGHIEP'] },
  HERO_18: { id: 'HERO_18', name: 'Khúc Thừa Dụ', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['TU_CHU', 'AN_DAN_KHUC'] },
  HERO_19: { id: 'HERO_19', name: 'Khúc Hạo', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['BINH_THUE', 'GIAP_XA'] },
  HERO_20: { id: 'HERO_20', name: 'Dương Đình Nghệ', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['NGHIA_TU', 'DUONG_BINH'] },
  HERO_21: { id: 'HERO_21', name: 'Kiều Công Tiễn', faction: FACTIONS.DAI_VIET, maxHp: 2, skills: ['NGHICH_Y', 'DAN_CAU'] },
  HERO_22: { id: 'HERO_22', name: 'Ngô Quyền', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['THUY_CHIEN', 'COC_NGAM'] },
  HERO_23: { id: 'HERO_23', name: 'Dương Tam Kha', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['DOAT_VI', 'XUNG_VUONG'] },
  HERO_24: { id: 'HERO_24', name: 'Ngô Xương Ngập', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['THIEN_CAM', 'AN_TICH'] },  HERO_25: { id: 'HERO_25', name: 'Ngô Xương Văn', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['PHAN_CHINH', 'KHOAN_THA'] },
  HERO_26: { id: 'HERO_26', name: 'Đỗ Cảnh Thạc', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['DOC_NHI', 'DO_DONG'] },
  HERO_27: { id: 'HERO_27', name: 'Kiều Thuận', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['HOI_HUONG', 'NGHIA_QUAN'] },
  HERO_28: { id: 'HERO_28', name: 'Nguyễn Siêu', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['LIET_CHIEN', 'TAY_PHU'] },
  HERO_29: { id: 'HERO_29', name: 'Lã Đường', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['CHAN_LUONG', 'DOAT_TRAI'] },
  HERO_30: { id: 'HERO_30', name: 'Đinh Bộ Lĩnh', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['THU_PHUC', 'VAN_THANG'] },
  HERO_31: { id: 'HERO_31', name: 'Đinh Liễn', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['TRU_QUAN', 'COT_KINH'] },
  HERO_32: { id: 'HERO_32', name: 'Đinh Điền', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['TRUNG_TIET', 'CAN_VE'] },
  HERO_33: { id: 'HERO_33', name: 'Nguyễn Bặc', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['CO_LAU', 'DINH_QUOC'] },
  HERO_34: { id: 'HERO_34', name: 'Phạm Hạp', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['DINH_MUU', 'TRU_GIAN'] },
  HERO_35: { id: 'HERO_35', name: 'Lê Hoàn', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['PHA_TONG', 'THAN_CHINH_LE_HOAN'] },
  HERO_36: { id: 'HERO_36', name: 'Dương Vân Nga', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['TRAO_BAO', 'NHIEP_CHINH'] },
  HERO_37: { id: 'HERO_37', name: 'Lê Long Đĩnh', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['NAM_TRIEU_BENH', 'UNG_THIEN_BAO'] },
  HERO_38: { id: 'HERO_38', name: 'Đào Cam Mộc', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['PHO_TA', 'MUU_DINH'] },
  HERO_39: { id: 'HERO_39', name: 'Lý Công Uẩn', faction: FACTIONS.DAI_VIET, maxHp: 2, skills: ['DOI_DO', 'THAI_BINH_LY_CONG_UAN'] },
    HERO_40: { id: 'HERO_40', name: 'Lý Phật Mã', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['PHAT_CHAN', 'NGU_CHINH'] },
  HERO_41: { id: 'HERO_41', name: 'Lý Nhật Tôn', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['DAI_VIET', 'THU_PHAP'] },
  HERO_42: { id: 'HERO_42', name: 'Lý Đạo Thành', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['CAN_GIAN_LY', 'THANH_LIEM'] },
  HERO_43: { id: 'HERO_43', name: 'Ỷ Lan', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['CAY_TICH', 'NHIEP_TRIEU'] },
  HERO_44: { id: 'HERO_44', name: 'Tông Đản', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['DAP_DAT', 'LEO_THANH'] },
  HERO_45: { id: 'HERO_45', name: 'Thân Cảnh Phúc', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['AO_CHAM', 'VUON_TRONG'] },
  HERO_46: { id: 'HERO_46', name: 'Tô Hiến Thành', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['THANH_LIEM_GIU', 'DD47_DI_CHIEU_VUA'] },
  HERO_47: { id: 'HERO_47', name: 'Lý Thường Kiệt', faction: FACTIONS.DAI_VIET, maxHp: 7, skills: ['TIEN_THOAI', 'NAM_QUOC_SON_HA'] },
  HERO_48: { id: 'HERO_48', name: 'Trần Cảnh', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['KHAI_TRIEU', 'NHUONG_NGOI'] },
  HERO_49: { id: 'HERO_49', name: 'Trần Thủ Độ', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['CHUYEN_CHE', 'DOAT_QUYEN'] },
  HERO_50: { id: 'HERO_50', name: 'Trần Liễu', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['OAN_HAN', 'DI_NGON'] },
  HERO_51: { id: 'HERO_51', name: 'Trần Thánh Tông', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['KHANG_NGUYEN_HAI', 'DD47_THUONG_HOANG_TRI'] },
  HERO_52: { id: 'HERO_52', name: 'Trần Nhân Tông', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['XUAT_GIA', 'TU_BI'] },
  HERO_53: { id: 'HERO_53', name: 'Trần Quốc Tuấn', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['HICH_TUONG', 'VAN_KIEP'] },
  HERO_54: { id: 'HERO_54', name: 'Trần Quang Khải', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['DOAT_SAO', 'TUNG_BINH'] },
  HERO_55: { id: 'HERO_55', name: 'Trần Nhật Duật', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['DONG_HOA', 'BON_TOC'] },
  HERO_56: { id: 'HERO_56', name: 'Trần Quốc Toản', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['NAT_CAM', 'CO_NGHIA'] },
  HERO_57: { id: 'HERO_57', name: 'Trần Bình Trọng', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['BAO_QUOC', 'QUY_NAM'] },
  HERO_58: { id: 'HERO_58', name: 'Trần Khánh Dư', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['BAN_THAN', 'VAN_DON'] },
  HERO_59: { id: 'HERO_59', name: 'Phạm Ngũ Lão', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['DAN_SOT', 'PHA_TRAN'] },
  HERO_60: { id: 'HERO_60', name: 'Yết Kiêu', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['LAN_NUOC', 'DUC_THUYEN'] },
  HERO_61: { id: 'HERO_61', name: 'Dã Tượng', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['VOI_CHIEN', 'GIAM_TRAN'] },
  HERO_62: { id: 'HERO_62', name: 'Đỗ Khắc Chung', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['THUYET_KHACH', 'SAT_THAT'] },
  HERO_63: { id: 'HERO_63', name: 'Hà Đặc', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['GIU_AI', 'CHAN_DUONG'] },
  HERO_64: { id: 'HERO_64', name: 'Hà Chương', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['THAC_BINH', 'LAN_TRAI'] },
  HERO_65: { id: 'HERO_65', name: 'Nguyễn Khoái', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['TIEP_LO', 'HAM_TU'] },
  HERO_66: { id: 'HERO_66', name: 'Trần Thì Kiến', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['GIU_SO', 'DOI_CHIEU'] },
  HERO_67: { id: 'HERO_67', name: 'Chu Văn An', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['THAT_TRAM', 'TRUYEN_DAO'] },
  HERO_68: { id: 'HERO_68', name: 'Trương Hán Siêu', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['BACH_DANG_TRUONG', 'THO_PHU'] },
  HERO_69: { id: 'HERO_69', name: 'Mạc Đĩnh Chi', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['SU_BO', 'DOI_DAP'] },
  HERO_70: { id: 'HERO_70', name: 'Đoàn Nhữ Hài', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['SU_GIA', 'CHIEU_DU'] },
  HERO_71: { id: 'HERO_71', name: 'Trần Nghệ Tông', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['NHIEP_CHINH_TRAN', 'THOAI_VI'] },
  HERO_72: { id: 'HERO_72', name: 'Trần Duệ Tông', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['BAC_PHAT', 'TU_TIET'] },
  HERO_73: { id: 'HERO_73', name: 'Trần Khát Chân', faction: FACTIONS.DAI_VIET, maxHp: 7, skills: ['HOA_PHAO', 'MAT_HIEU'] },
  HERO_74: { id: 'HERO_74', name: 'Đỗ Tử Bình', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['TRAN_BIEN', 'TUAN_TRA'] },
  HERO_75: { id: 'HERO_75', name: 'Nguyễn Sư Tề', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['HO_GIA', 'TRUNG_NGHIA'] },
  HERO_76: { id: 'HERO_76', name: 'Hồ Quý Ly', faction: FACTIONS.DAI_VIET, maxHp: 7, skills: ['CAI_CACH_HO', 'TIEN_GIAY_HO'] },
  HERO_77: { id: 'HERO_77', name: 'Hồ Hán Thương', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['TIEN_GIAY', 'KHAI_HOANG'] },
  HERO_78: { id: 'HERO_78', name: 'Hồ Nguyên Trừng', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['THAN_CO', 'MONG_LUC'] },
  HERO_79: { id: 'HERO_79', name: 'Trần Ngỗi', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['PHUC_QUOC', 'HICH_VAN'] },
  HERO_80: { id: 'HERO_80', name: 'Trần Quý Khoáng', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['KE_NGHIEP', 'ANH_LINH'] },
  HERO_81: { id: 'HERO_81', name: 'Đặng Dung', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['MAI_KIEM', 'DA_TAP'] },
  HERO_82: { id: 'HERO_82', name: 'Đặng Tất', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['TRAN_PHAP', 'VAY_THANH'] },
  HERO_83: { id: 'HERO_83', name: 'Nguyễn Cảnh Chân', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['MAT_THU', 'GIAU_TIN'] },
  HERO_84: { id: 'HERO_84', name: 'Nguyễn Cảnh Dị', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['KY_BINH', 'DANH_UP'] },
  HERO_85: { id: 'HERO_85', name: 'Nguyễn Biểu', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['TRINH_TIET', 'CAU_PHONG'] },
  HERO_86: { id: 'HERO_86', name: 'Lê Lợi', faction: FACTIONS.DAI_VIET, maxHp: 3, skills: ['THUAN_THIEN_LE', 'BINH_NGO_LE'] },
  HERO_87: { id: 'HERO_87', name: 'Nguyễn Trãi', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['BINH_NGO', 'TAM_CONG'] },
  HERO_88: { id: 'HERO_88', name: 'Lê Lai', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['LIEU_THAN_LE', 'AO_BAO_LE'] },
  HERO_89: { id: 'HERO_89', name: 'Trần Nguyên Hãn', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['THUY_QUAN', 'DOT_THUYEN'] },
  HERO_90: { id: 'HERO_90', name: 'Lưu Nhân Chú', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['PHUC_BINH_LUU', 'DEM_TAP'] },
  HERO_91: { id: 'HERO_91', name: 'Đinh Liệt', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['TIEN_PHONG_DINH', 'DOAT_CO'] },
  HERO_92: { id: 'HERO_92', name: 'Phạm Văn Xảo', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['VAY_THANH_XAO', 'TUYET_LUONG'] },
  HERO_93: { id: 'HERO_93', name: 'Lê Sát', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['DUNG_TUONG_LE', 'QUYET_CHIEN'] },
  HERO_94: { id: 'HERO_94', name: 'Lê Ngân', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['MAT_VU_LE', 'AN_THAN'] },
  HERO_95: { id: 'HERO_95', name: 'Nguyễn Xí', faction: FACTIONS.DAI_VIET, maxHp: 5, skills: ['KHUYEN_DOI', 'SAN_MOI'] },
  HERO_96: { id: 'HERO_96', name: 'Trịnh Khả', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['LAO_TUONG', 'TRAN_QUAN'] },
  HERO_97: { id: 'HERO_97', name: 'Nguyễn Chích', faction: FACTIONS.DAI_VIET, maxHp: 4, skills: ['DU_KICH', 'RUT_LUI'] },
  HERO_98: { id: 'HERO_98', name: 'Bùi Bị', faction: FACTIONS.DAI_VIET, maxHp: 6, skills: ['GIU_THANH', 'TUAN_TIET'] },
  HERO_99: { id: 'HERO_99', name: 'Lê Khôi', faction: FACTIONS.DAI_VIET, maxHp: 8, skills: ['NGHIA_BINH', 'PHA_VAY'] },
  HERO_100: { id: 'HERO_100', name: 'Nguyễn Nhữ Lãm', faction: FACTIONS.DAI_VIET, maxHp: 8, skills: ['HO_TONG', 'MO_DUONG'] },
  // Hồng Bàng #1-#10 (Bệ hạ chốt Iter6C 2026-12-28): chỉ số/máu đúng lịch sử, không cân bằng chỉ số.
  HERO_101: { id: 'HERO_101', name: 'Lạc Long Quân', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 560, vo: 88, tri: 85, chinh: 95, thong: 98 }, skills: ['BACH_VIET', 'DIET_YEU', 'TRU_YEU'] },
  HERO_102: { id: 'HERO_102', name: 'Âu Cơ', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 560, vo: 45, tri: 90, chinh: 95, thong: 80 }, skills: ['TRAM_TRUNG', 'LEN_NUI'] },
  HERO_103: { id: 'HERO_103', name: 'Hùng Vương', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 560, vo: 70, tri: 75, chinh: 92, thong: 90 }, skills: ['VAN_LANG', 'TRONG_DONG'] },
  HERO_104: { id: 'HERO_104', name: 'Sơn Tinh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 560, vo: 95, tri: 70, chinh: 60, thong: 85 }, skills: ['DANG_NUI', 'TAN_VIEN'] },
  HERO_105: { id: 'HERO_105', name: 'Thủy Tinh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 560, vo: 95, tri: 65, chinh: 45, thong: 90 }, skills: ['DANG_LU', 'TRANH_HON'] },
  HERO_106: { id: 'HERO_106', name: 'Thánh Gióng', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 384, vo: 99, tri: 45, chinh: 40, thong: 60 }, skills: ['NGUA_SAT', 'TRE_NGA'] },
  HERO_107: { id: 'HERO_107', name: 'Chử Đồng Tử', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 560, vo: 40, tri: 88, chinh: 75, thong: 35 }, skills: ['TIEN_DUNG', 'GAY_NON'] },
  HERO_108: { id: 'HERO_108', name: 'Mai An Tiêm', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 480, vo: 55, tri: 80, chinh: 65, thong: 40 }, skills: ['DUA_HAU', 'DAO_HOANG'] },
  HERO_109: { id: 'HERO_109', name: 'Thạch Sanh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 92, tri: 55, chinh: 60, thong: 45 }, skills: ['CHAN_TINH', 'DAN_THAN'] },
  HERO_110: { id: 'HERO_110', name: 'An Dương Vương', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 520, vo: 75, tri: 78, chinh: 82, thong: 88 }, skills: ['CO_LOA', 'NO_THAN'] },
  // Hồng Bàng #12-#14 nối danh tính đợt thẻ #3, ẩn 4 mode tới AI/evidence.
  HERO_111: { id: 'HERO_111', name: 'Mỵ Châu', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 396, vo: 35, tri: 55, chinh: 60, thong: 25 }, skills: ['LONG_NGONG', 'MAT_NO'] },
  HERO_112: { id: 'HERO_112', name: 'Trưng Trắc', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 440, vo: 82, tri: 78, chinh: 85, thong: 88 }, skills: ['HAT_MON', 'TRUNG_VUONG'] },
  HERO_113: { id: 'HERO_113', name: 'Trưng Nhị', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 436, vo: 84, tri: 65, chinh: 70, thong: 80 }, skills: ['SONG_TRUNG', 'CAM_KHE'] },
  // Thăng Long poolIndex35-44 nối danh tính đợt thẻ #3, ẩn 4 mode tới AI/evidence.
  HERO_114: { id: 'HERO_114', name: 'Lê Thánh Tông', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 470, vo: 62, tri: 92, chinh: 96, thong: 88 }, skills: ['HONG_DUC_LUAT', 'TAO_DAN_THI'] },
  HERO_115: { id: 'HERO_115', name: 'Lê Hiến Tông', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 446, vo: 62, tri: 80, chinh: 74, thong: 74 }, skills: ['GIU_NGHIEP_HONG', 'CANH_THONG_TRI'] },
  HERO_116: { id: 'HERO_116', name: 'Ngô Sĩ Liên', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 500, vo: 49, tri: 79, chinh: 74, thong: 50 }, skills: ['TOAN_THU_SU', 'CHEP_SU_THANG'] },
  HERO_117: { id: 'HERO_117', name: 'Lương Thế Vinh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 470, vo: 54, tri: 82, chinh: 78, thong: 18 }, skills: ['TRANG_LUONG_TINH', 'LE_NHAC_TRIEU'] },
  HERO_118: { id: 'HERO_118', name: 'Mạc Đăng Dung', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 476, vo: 77, tri: 89, chinh: 86, thong: 92 }, skills: ['DO_SON_CHAI', 'THOAI_VI_TRUYEN'] },
  HERO_119: { id: 'HERO_119', name: 'Nguyễn Bỉnh Khiêm', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 548, vo: 30, tri: 98, chinh: 88, thong: 20 }, skills: ['TRANG_TRINH_SAM', 'BACH_VAN_AM'] },
  HERO_120: { id: 'HERO_120', name: 'Nguyễn Kim', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 514, vo: 95, tri: 47, chinh: 62, thong: 88 }, skills: ['THANH_HOA_CAN', 'KHOI_PHUC_LE'] },
  HERO_121: { id: 'HERO_121', name: 'Trịnh Kiểm', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 494, vo: 74, tri: 50, chinh: 66, thong: 52 }, skills: ['CHUA_TRINH_DAU', 'SAM_SON_THE'] },
  HERO_122: { id: 'HERO_122', name: 'Trịnh Tùng', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 506, vo: 79, tri: 53, chinh: 70, thong: 58 }, skills: ['DONG_KINH_PHUC', 'BINH_AN_VUONG'] },
  HERO_123: { id: 'HERO_123', name: 'Mạc Đăng Doanh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 72, tri: 74, chinh: 78, thong: 92 }, skills: ['THAI_TONG_THINH', 'DUONG_KINH_GIU'] },
  // Cận Đại poolIndex76-83 nối danh tính đợt thẻ #3, ẩn 4 mode tới AI/evidence.
  HERO_124: { id: 'HERO_124', name: 'Nguyễn Hữu Cảnh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 88, tri: 38, chinh: 58, thong: 88 }, skills: ['MO_GIA_DINH', 'LAP_PHU'] },
  HERO_125: { id: 'HERO_125', name: 'Lê Quý Đôn', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 476, vo: 35, tri: 98, chinh: 85, thong: 25 }, skills: ['LOAI_NGU', 'KIEN_VAN'] },
  HERO_126: { id: 'HERO_126', name: 'Đoàn Thị Điểm', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 446, vo: 58, tri: 72, chinh: 68, thong: 30 }, skills: ['CHINH_PHU_NGAM', 'HONG_HA'] },
  HERO_127: { id: 'HERO_127', name: 'Nguyễn Nhạc', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 67, tri: 89, chinh: 78, thong: 92 }, skills: ['AP_TAY_SON', 'THAI_DUC_DE'] },
  HERO_128: { id: 'HERO_128', name: 'Nguyễn Huệ', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 440, vo: 94, tri: 90, chinh: 78, thong: 97 }, skills: ['DONG_DA', 'HANH_QUAN_CHOP'] },
  HERO_129: { id: 'HERO_129', name: 'Nguyễn Lữ', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 430, vo: 77, tri: 65, chinh: 86, thong: 74 }, skills: ['DONG_DINH_VUONG', 'GIU_GIA_DINH'] },
  HERO_130: { id: 'HERO_130', name: 'Bùi Thị Xuân', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 92, tri: 56, chinh: 46, thong: 82 }, skills: ['TUONG_CHIEN', 'VOI_CHIEN_BTX'] },
  HERO_131: { id: 'HERO_131', name: 'Trần Quang Diệu', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 97, tri: 59, chinh: 50, thong: 88 }, skills: ['HO_TUONG', 'GIU_QUY_NHON'] },
  // Cận Đại poolIndex84-91 nối danh tính đợt thẻ #3, ẩn 4 mode tới AI/evidence.
  HERO_132: { id: 'HERO_132', name: 'Ngô Văn Sở', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 460, vo: 76, tri: 62, chinh: 54, thong: 52 }, skills: ['GIU_THANG_LONG', 'LUI_BINH'] },
  HERO_133: { id: 'HERO_133', name: 'Nguyễn Ánh', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 476, vo: 78, tri: 82, chinh: 80, thong: 90 }, skills: ['GIA_LONG_DE', 'THONG_NHAT'] },
  HERO_134: { id: 'HERO_134', name: 'Nguyễn Du', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 468, vo: 30, tri: 95, chinh: 70, thong: 15 }, skills: ['TRUYEN_KIEU', 'DOAN_TRUONG'] },
  HERO_135: { id: 'HERO_135', name: 'Nguyễn Công Trứ', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 522, vo: 91, tri: 71, chinh: 66, thong: 70 }, skills: ['KIM_SON', 'NGAT_NGUONG'] },
  HERO_136: { id: 'HERO_136', name: 'Cao Bá Quát', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 452, vo: 52, tri: 76, chinh: 74, thong: 52 }, skills: ['MY_LUONG', 'CHU_THANH'] },
  HERO_137: { id: 'HERO_137', name: 'Trương Định', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 448, vo: 75, tri: 39, chinh: 74, thong: 82 }, skills: ['BINH_TAY', 'GO_CONG'] },
  HERO_138: { id: 'HERO_138', name: 'Nguyễn Trung Trực', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 420, vo: 80, tri: 42, chinh: 42, thong: 88 }, skills: ['DOT_TAU', 'NHAT_TAO'] },
  HERO_139: { id: 'HERO_139', name: 'Nguyễn Tri Phương', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 506, vo: 85, tri: 45, chinh: 46, thong: 52 }, skills: ['GIU_DA_NANG', 'THANH_HA_NOI'] },
  // Cận Đại poolIndex92-100 nối danh tính đợt thẻ #3, ẩn 4 mode tới AI/evidence.
  HERO_140: { id: 'HERO_140', name: 'Hoàng Diệu', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 466, vo: 90, tri: 48, chinh: 50, thong: 58 }, skills: ['TONG_DOC', 'TUAN_THANH'] },
  HERO_141: { id: 'HERO_141', name: 'Nguyễn Đình Chiểu', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 492, vo: 28, tri: 92, chinh: 78, thong: 15 }, skills: ['LUC_VAN_TIEN', 'VAN_TE'] },
  HERO_142: { id: 'HERO_142', name: 'Đinh Công Tráng', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 446, vo: 74, tri: 54, chinh: 58, thong: 70 }, skills: ['BA_DINH', 'LUY_TRE'] },
  HERO_143: { id: 'HERO_143', name: 'Phạm Bành', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 480, vo: 59, tri: 97, chinh: 68, thong: 18 }, skills: ['VAN_THAN', 'CAN_VUONG'] },
  HERO_144: { id: 'HERO_144', name: 'Trịnh Tráng', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 470, vo: 84, tri: 60, chinh: 66, thong: 82 }, skills: ['PHAN_TRANH', 'THANH_DO'] },
  HERO_145: { id: 'HERO_145', name: 'Trịnh Sâm', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 446, vo: 89, tri: 63, chinh: 70, thong: 88 }, skills: ['PHA_PHU_XUAN', 'TINH_DO'] },
  HERO_146: { id: 'HERO_146', name: 'Hoàng Ngũ Phúc', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 490, vo: 94, tri: 66, chinh: 74, thong: 52 }, skills: ['VAO_PHU_XUAN', 'DANG_NGOAI'] },
  HERO_147: { id: 'HERO_147', name: 'Nguyễn Trường Tộ', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 446, vo: 51, tri: 83, chinh: 84, thong: 42 }, skills: ['DIEU_TRAN', 'CANH_TAN'] },
  HERO_148: { id: 'HERO_148', name: 'Phan Thanh Giản', faction: FACTIONS.DAI_VIET, maxHp: 8, stats: { hp: 502, vo: 56, tri: 86, chinh: 88, thong: 48 }, skills: ['KINH_LUOC', 'VINH_LONG'] },
  TRAN_HUNG_DAO: {
    id: 'TRAN_HUNG_DAO',
    name: 'Trần Hưng Đạo',
    faction: FACTIONS.DAI_VIET,
    maxHp: 4,
    skills: ['HICH_TUONG', 'VAN_KIEP']
  },
    LY_THUONG_KIET: {
    id: 'LY_THUONG_KIET',
    name: 'Lý Thường Kiệt',
    faction: FACTIONS.DAI_VIET,
    maxHp: 4,
    skills: ['TIEN_THOAI', 'NAM_QUOC_SON_HA']
  },
  NGUYEN_HUE: {
    id: 'NGUYEN_HUE',
    name: 'Nguyễn Huệ',
    faction: FACTIONS.DAI_VIET,
    maxHp: 4,
    skills: ['THAN_TOC']
  },
  TRAN_QUOC_TOAN: {
    id: 'TRAN_QUOC_TOAN',
    name: 'Trần Quốc Toản',
    faction: FACTIONS.DAI_VIET,
    maxHp: 4,
    skills: ['NAT_CAM', 'CO_NGHIA']
  },
  LE_LOI: {
    id: 'LE_LOI',
    name: 'Lê Lợi',
    faction: FACTIONS.DAI_VIET,
    maxHp: 4,
    skills: ['KHOI_NGHIA', 'CHI_LINH']
  },
  NGUYEN_TRAI: {
    id: 'NGUYEN_TRAI',
    name: 'Nguyễn Trãi',
    faction: FACTIONS.DAI_VIET,
    maxHp: 3,
    skills: ['BINH_NGO', 'TAM_CONG']
  }
};

export const HERO_MAX_HP = [
  0, 4, 4, 4, 3, 4, 3, 4, 4, 4, 4,
  4, 3, 4, 4, 4, 4, 4, 3, 3, 4,
  3, 3, 4, 3, 4, 4, 4, 4, 4, 4,
  4, 4, 4, 4, 4, 3, 4, 3, 4, 4,
  4, 3, 3, 4, 4, 3, 4, 4, 3, 4,
  4, 4, 4, 4, 3, 4, 4, 4, 4, 4,
  4, 3, 4, 4, 4, 3, 3, 3, 3, 3,
  4, 4, 4, 4, 4, 4, 4, 3, 4, 4,
  4, 4, 4, 4, 3, 4, 3, 4, 4, 4,
  4, 3, 4, 3, 4, 4, 3, 4, 4, 4
];

for (let heroNumber = 1; heroNumber <= 100; heroNumber++) {
  const heroId = `HERO_${heroNumber}`;
  if (!HEROES[heroId]) {
    HEROES[heroId] = {
      id: heroId,
      name: heroId,
      faction: FACTIONS.DAI_VIET,
      maxHp: HERO_MAX_HP[heroNumber] || 4,
      skills: []
    };
  }
}

export const SKILLS = {
  DINH_MUU: { id: 'DINH_MUU', name: 'Định Mưu', type: 'ACTIVE', description: 'Đầu trận bí mật chọn một người khác làm Kẻ Tiếm (2v2 không chọn đồng minh), bảo vệ tối đa 3 người gồm có thể chính bạn (2v2 mặc định đội bạn). Đầu lượt bạn có thể bỏ 1 lá chuyển Kẻ Tiếm, mất Chứng. Kẻ Tiếm đeo trang bị, nhận bài ngoài pha rút thường hoặc dùng Cẩm Nang đơn mục tiêu vào người được bảo vệ thì bạn nhận 1 Chứng, tối đa 3, mỗi vòng 1. Kẻ Tiếm kết thúc lượt không làm ba việc trên, bạn mất 1 Chứng. Kẻ Tiếm chết trước, bạn mất Chứng, chọn Kẻ Tiếm mới đầu lượt sau nhưng Trừ Gian tối đa mức 2.' },
  TRU_GIAN: { id: 'TRU_GIAN', name: 'Trừ Gian', type: 'LIMITED', description: 'Hạn định kỹ: pha hành động có ít nhất 2 Chứng, lật Mưu bỏ toàn bộ Chứng. 2 Chứng: Kẻ Tiếm chọn bỏ toàn bộ trang bị hoặc mất 1 máu. 3 Chứng: Kẻ Tiếm mất 1 máu, lượt kế không dùng Cẩm Nang; hấp hối vì hiệu quả này chỉ tự cứu được. Sau đó khoảng cách địch tới bạn giảm 1, tối thiểu 1, tới đầu lượt sau của bạn.' },
  PHAT_CHAN: { id: 'PHAT_CHAN', name: 'Phát Chẩn', type: 'ACTIVE', description: 'Pha hành động 1 lần/lượt, bỏ 1 lá chọn người ít bài hơn bạn hoặc đang mất máu: họ nhận lá nếu ít bài hơn, hoặc hồi 1 máu nếu đang mất máu và lá Đỏ/Cam. Đồng minh nhận, bạn nhận 1 Ân tối đa 3; địch nhận, bạn nhận 2 Ân nhưng lượt này không Trảm họ. 1v1 tự bỏ lá Đỏ/Cam hồi 1, không nhận Ân.' },
  NGU_CHINH: { id: 'NGU_CHINH', name: 'Ngự Chinh', type: 'TRIGGERED', description: 'Trảm gây sát thương, bỏ 1 Ân chọn: mục tiêu bỏ 1 trang bị hoặc bỏ 2 lá trên tay; đồng minh hồi 1, 1v1 tự hồi 1. Mục tiêu hấp hối thì tha: họ hồi 1, mất toàn bộ trang bị, bài tay còn tối đa 2, bạn nhận 2 Ân, lượt kế họ không dùng bài lên người khác. Đầu lượt đủ 3 Ân có thể bỏ hết Ân Xá: toàn bộ người chơi bỏ toàn bộ trang bị để hồi 1 máu.' },
  CAY_TICH: { id: 'CAY_TICH', name: 'Cày Tịch', type: 'ACTIVE', description: 'Pha hành động 1 lần/lượt đặt 1 lá úp thành Ruộng, tối đa 3; đội xem được, địch thấy lưng. Đầu lượt đồng minh, họ đổi 1 lá tay với Ruộng, bạn nhận 1 Mùa tối đa 2. 1v1 tự đổi đầu lượt nhưng lượt đó không Trảm. Đội sắp bỏ bài vượt giới hạn, bỏ 1 Mùa để đặt 1 lá sắp bỏ thành Ruộng nếu chưa đủ 3.' },
  NHIEP_TRIEU: { id: 'NHIEP_TRIEU', name: 'Nhiếp Triều', type: 'TRIGGERED', description: 'Người khác dùng Cẩm Nang đơn mục tiêu, bỏ 1 Mùa đổi mục tiêu hợp lệ khác hoặc ép họ bỏ thêm 1 lá cùng màu mới có tác dụng, 1 lần/vòng, hết giờ không phát động. Đủ 3 Ruộng đầu lượt giác tỉnh Nguyên Phi: giảm 1 máu tối đa; đầu lượt mỗi Ruộng cho một người đội chọn nhận Ruộng vào tay bỏ lá khác thành Ruộng mới, hoặc giữ Ruộng hồi 1 máu và Ruộng lật ngửa tới đầu lượt sau không đổi bài được. Đội hấp hối, bạn bỏ toàn bộ bài tay tối đa 3 hoặc mất 1 máu để chuộc họ hồi 1 và nhận Ơn; người có Ơn đầu lượt đưa bạn 1 lá, hoặc không Trảm lượt đó.' },
  DAP_DAT: { id: 'DAP_DAT', name: 'Đắp Đất', type: 'ACTIVE', description: 'Mỗi lượt 1 lần chọn một địch làm Thành, đặt 1 lá úp trước họ thành Bao Đất, tối đa 3 trên cùng người. Đồng đội đặt thêm Bao Đất cùng Thành thì lượt đó không Trảm. Mỗi Bao Đất khoảng cách đội bạn tới Thành giảm 1, tối thiểu 1. Đầu lượt người giữ Thành bỏ 2 lá hoặc 1 trang bị phá 1 Bao Đất; lật lên, Trảm thì họ bỏ thêm 1 lá, Đỡ/Bánh Chưng thì nhận lá đó vào tay. Đổi Thành bỏ toàn bộ Bao Đất cũ, từ 2 bao trở lên bạn mất 1 máu.' },
  LEO_THANH: { id: 'LEO_THANH', name: 'Leo Thành', type: 'ACTIVE', description: 'Đủ 3 Bao Đất, pha hành động Leo Thành: lật toàn bộ, mỗi Trảm trong Bao dùng như Trảm riêng vào Thành không tính giới hạn, mỗi lá khác ép Thành bỏ 1 lá hoặc mất 1 trang bị. Sau đó bỏ Bao Đất; Thành còn sống bạn mất 1 máu, lượt kế không Đắp Đất. Thành chết trước đủ 3, chuyển Bao Đất sang đồng đội gần nhất của họ hoặc bỏ hết đồng minh hồi 1.' },
  AO_CHAM: { id: 'AO_CHAM', name: 'Áo Chàm', type: 'ACTIVE', description: 'Đầu lượt chọn trạng thái tới đầu lượt sau. Trong Rừng: khoảng cách địch tới bạn +1; địch Trảm bạn không gây sát thương, đặt 1 Bẫy lên họ tối đa 2; bạn không thể dùng Trảm khi đang Trong Rừng. Ra Bìa Rừng: Trảm không giới hạn khoảng cách vào người có Bẫy; gây sát thương bỏ hết Bẫy, họ bỏ trang bị hoặc lượt kế không Cẩm Nang; mất +1 khoảng cách thủ. Đồng đội bị Trảm, bạn bỏ 1 lá dẫn địch vào rừng: bạn Trong Rừng, kẻ tấn công nhận Bẫy sau xử lý.' },
  VUON_TRONG: { id: 'VUON_TRONG', name: 'Vườn Trống', type: 'TRIGGERED', description: 'Đội sắp mất trang bị vì địch, trang bị đó đặt úp thành Kho Rừng tối đa 2 thay vì hủy; kẻ gây hiệu quả bỏ 1 lá hoặc nhận Bẫy. Cuối lượt đưa 1 Kho Rừng cho đồng minh đeo nếu ô trống; tự đeo thì lượt sau bắt buộc Ra Bìa Rừng. Hấp hối Trong Rừng, lật Kho Rừng mỗi trang bị gây 1 sát thương cho một địch có Bẫy, mỗi địch tối đa 1; có địch mất máu thì hồi 1 nhưng mất Áo Chàm cả trận.' },
  KHAI_TRIEU: { id: 'KHAI_TRIEU', name: 'Khai Triều', type: 'TRIGGERED', description: 'Đầu trận ban Quan Văn cho một người bạn và Quan Võ cho một người bạn khác; 1v1 cả hai Quan để trống, mỗi vòng bạn chọn dùng một Quan cho chính mình. Quan Văn trữ bài +1 và đầu lượt đưa bạn 1 lá để lượt này dùng thêm 1 Cẩm Nang đơn mục tiêu; Quan Võ Trảm gây sát thương thì mục tiêu bỏ 1 trang bị hoặc 2 lá trên tay. Người giữ Quan gây sát thương hoặc cứu người hấp hối, bạn nhận 1 Triều tối đa 3.' },
  NHUONG_NGOI: { id: 'NHUONG_NGOI', name: 'Nhường Ngôi', type: 'TRIGGERED', description: 'Giác tỉnh kỹ: đầu lượt đủ 3 Triều, bắt buộc giác tỉnh: giảm 1 máu tối đa, chọn một người bạn làm Tân Vương và chuyển cả hai Quan sang Tân Vương; 1v1 bạn tự làm Tân Vương. Từ nay bạn không dùng Trảm, nhưng mỗi vòng 1 lần Tân Vương sắp chịu sát thương, bạn bỏ 1 Triều để giảm sát thương đó đi 1. Hết Triều thì không giảm được nữa.' },
  OAN_HAN: { id: 'OAN_HAN', name: 'Oán Hận', type: 'ACTIVE', description: 'Địch gây sát thương cho bạn hoặc lấy/hủy bài, trang bị của bạn, bạn nhận 1 Oán tối đa 3 và nhớ người gây Oán gần nhất. Pha hành động, bỏ 2 Oán để dùng 1 lá trên tay như Trảm không giới hạn khoảng cách vào người đó. Trảm này bị Đỡ thì mục tiêu bỏ 1 lá trên tay.' },
  DI_NGON: { id: 'DI_NGON', name: 'Di Ngôn', type: 'TRIGGERED', description: 'Khi bạn hấp hối hoặc chết, chọn một người bạn nhận Di Ngôn; 1v1 nếu bạn qua cơn hấp hối thì Di Ngôn đặt lên chính bạn. Lượt kế của người đó, Trảm của họ không giới hạn khoảng cách vào kẻ đã gây hấp hối hoặc giết bạn, gây sát thương thì kẻ đó bỏ 1 trang bị hoặc 2 lá trên tay. Hết lượt đó Di Ngôn mất.' },
  DOAT_SAO: { id: 'DOAT_SAO', name: 'Đoạt Sáo', type: 'TRIGGERED', description: 'Địch đeo trang bị mới hoặc Trảm của địch bị đội bạn Đỡ, đặt 1 Sáo lên địch đó, tối đa 2. Đầu lượt người có Sáo, họ bỏ 1 lá để gỡ 1 Sáo, hoặc giữ Sáo thì lần đầu lượt này họ dùng Trảm hay Cẩm Nang đơn mục tiêu, bạn đổi mục tiêu sang một người hợp lệ khác cùng phe với họ. Không có người hợp lệ thì lá đó mất tác dụng và gỡ 1 Sáo.' },
  TUNG_BINH: { id: 'TUNG_BINH', name: 'Tụng Bình', type: 'ACTIVE', description: 'Pha hành động, bỏ 1 Sáo trên một địch để chọn: một người bạn hồi 1 máu, hoặc địch đó bỏ 1 trang bị. Mỗi lượt dùng Tụng Bình tối đa 1 lần.' },
  NAT_CAM: { id: 'NAT_CAM', name: 'Nát Cam', type: 'ACTIVE', description: 'Trảm của bạn bị Đỡ, hoặc người bạn gây sát thương trong vòng mà bạn chưa gây sát thương, bạn nhận 1 Chí tối đa 3, mỗi vòng tối đa 1. Khi dùng Trảm, bỏ 1 Chí để Trảm không giới hạn khoảng cách. Đầu lượt, bỏ 2 Chí để dùng thêm 1 Trảm trong lượt này.' },
  CO_NGHIA: { id: 'CO_NGHIA', name: 'Cờ Nghĩa', type: 'TRIGGERED', description: 'Đầu lượt có đủ 3 Chí, bỏ hết Chí để dựng Cờ Nghĩa cả trận và giảm 1 máu tối đa. Từ nay Trảm của bạn không giới hạn khoảng cách, và khi Trảm gây sát thương, một người bạn có thể bỏ 1 lá để sát thương đó tăng 1, mỗi lượt tối đa 1 lần. Cuối lượt bạn không gây sát thương thì mất 1 máu.' },
  BAN_THAN: { id: 'BAN_THAN', name: 'Bán Than', type: 'ACTIVE', description: 'Đầu trận đặt 2 lá úp trước mặt thành Than, tối đa 3. Đầu lượt người khác, họ có thể đưa bạn 1 lá trên tay để nhận 1 Than vào tay; lá Than dùng như Trảm trong lượt đó, hết lượt chưa dùng thì bỏ. Đầu lượt bạn, nếu không còn Than, bỏ 1 lá trên tay để đặt lại 2 Than.' },
  DAN_SOT: { id: 'DAN_SOT', name: 'Đan Sọt', type: 'ACTIVE', description: 'Đầu lượt, chọn một người bạn, họ trữ bài +1 tới đầu lượt sau của bạn. Không chọn thì hệ thống chọn đồng minh ít máu nhất, 1v1 chọn chính bạn.' },
  PHA_TRAN: { id: 'PHA_TRAN', name: 'Phá Trận', type: 'TRIGGERED', description: 'Trảm của bạn bị Đỡ, bạn bỏ 1 lá để Trảm đó vẫn gây 1 sát thương. Hệ thống tự bỏ lá rẻ nhất, giữ Bánh Chưng cứu người và lá Đỡ cuối khi bạn ít máu.' },
  BAC_PHAT: { id: 'BAC_PHAT', name: 'Bắc Phạt', type: 'ACTIVE', description: 'Đầu lượt chọn một địch làm mục tiêu Bắc Phạt, Trảm của bạn vào họ không giới hạn khoảng cách. Không chọn thì hệ thống chọn địch ít máu nhất.' },
  TU_TIET: { id: 'TU_TIET', name: 'Tử Tiết', type: 'TRIGGERED', description: 'Bạn sắp chết, gây 1 sát thương cho mục tiêu Bắc Phạt rồi mới xử lý hấp hối. Mỗi lần sắp chết chỉ kích hoạt một lần.' },
  GIU_THANH: { id: 'GIU_THANH', name: 'Giữ Thành', type: 'TRIGGERED', description: 'Địch Trảm bạn, họ bỏ 1 lá mới được gây sát thương. Không bỏ được lá thì Trảm đó không gây sát thương.' },
  TUAN_TIET: { id: 'TUAN_TIET', name: 'Tuẫn Tiết', type: 'TRIGGERED', description: 'Bạn chết, chọn một địch bỏ toàn bộ trang bị. Hệ thống chọn địch nhiều trang bị nhất, ưu tiên kẻ đã giết bạn.' },
  HO_QUOC: { id: 'HO_QUOC', name: 'Hộ Quốc', type: 'TRIGGERED', description: 'Người bạn sắp chịu sát thương, bạn bỏ 1 lá Đỏ để giảm sát thương đó đi 1. Hệ thống tự kích hoạt khi đòn chí tử hoặc đồng minh còn ít máu.' },
  LINH_UNG: { id: 'LINH_UNG', name: 'Linh Ứng', type: 'TRIGGERED', description: 'Bạn hồi máu cho người khác, người đó nhận thêm 1 lá từ tay bạn. Hệ thống đưa lá rẻ nhất, giữ bài cứu người.' },
  SONG_LON: { id: 'SONG_LON', name: 'Sóng Lớn', type: 'ACTIVE', description: 'Đầu lượt, mọi người khoảng cách 1 với bạn bỏ 1 lá hoặc lùi xa bạn 1 khoảng cách tới đầu lượt sau. Hệ thống tự chọn ít thiệt nhất cho từng người.' },
  CUOI_SONG: { id: 'CUOI_SONG', name: 'Cưỡi Sóng', type: 'TRIGGERED', description: 'Bạn gây sát thương, bạn có thể đổi vị trí khoảng cách với mục tiêu tới đầu lượt sau. Hệ thống tự đổi khi mục tiêu là địch.' },
  TU_CHU: { id: 'TU_CHU', name: 'Tự Chủ', type: 'TRIGGERED', description: 'Đầu trận chọn một người bạn làm đất tự chủ, địch dùng Cẩm Nang đơn mục tiêu vào họ phải bỏ thêm 1 lá. Không bỏ thêm được thì lá Cẩm Nang đó không dùng được.' },
  AN_DAN_KHUC: { id: 'AN_DAN_KHUC', name: 'An Dân', type: 'TRIGGERED', description: 'Đầu lượt người đất tự chủ, họ có thể đưa bạn 1 lá để hồi 1 máu. Hệ thống tự làm khi họ đang mất máu và còn ít nhất 3 lá.' },
  HOI_HUONG: { id: 'HOI_HUONG', name: 'Hồi Hương', type: 'TRIGGERED', description: 'Bạn bị địch lấy hoặc hủy bài, bạn nhận 1 Nghĩa tối đa 3. Mỗi lần bị lấy hoặc hủy bài chỉ nhận 1 Nghĩa.' },
  NGHIA_QUAN: { id: 'NGHIA_QUAN', name: 'Nghĩa Quân', type: 'ACTIVE', description: 'Bỏ 2 Nghĩa để dùng 1 lá như Trảm không giới hạn khoảng cách. Lá dùng như Trảm vẫn tính giới hạn Trảm trong lượt.' },
  CAN_GIAN_LY: { id: 'CAN_GIAN_LY', name: 'Can Gián', type: 'TRIGGERED', description: 'Người bạn dùng Cẩm Nang gây sát thương, bạn có thể hủy lá đó để họ hồi 1 máu. Hệ thống chỉ can khi người bạn sắp chết hoặc lá đó gây hại cả đội.' },
  THANH_LIEM: { id: 'THANH_LIEM', name: 'Thanh Liêm', type: 'TRIGGERED', description: 'Bạn không nhận bài từ người khác qua kỹ năng tặng bài. Mỗi vòng lần đầu bạn từ chối nhận bài, bạn hồi 1 máu.' },
  XUAT_GIA: { id: 'XUAT_GIA', name: 'Xuất Gia', type: 'ACTIVE', description: 'Đầu lượt chọn Tu hoặc Tục tới đầu lượt sau; Tu thì không Trảm nhưng giảm 1 sát thương nhận vào, Tục thì Trảm không giới hạn khoảng cách. Hệ thống tự chọn Tu khi ít máu hoặc không có Trảm.' },
  TU_BI: { id: 'TU_BI', name: 'Từ Bi', type: 'TRIGGERED', description: 'Bạn cứu người hấp hối, bạn hồi 1 máu. Mỗi lần cứu thành công chỉ hồi 1 máu.' },
  LAN_NUOC: { id: 'LAN_NUOC', name: 'Lặn Nước', type: 'PASSIVE', description: 'Địch Trảm bạn ở khoảng cách trên 1, Trảm đó mất tác dụng. Trảm ở khoảng cách 1 vẫn xử lý bình thường.' },
  DUC_THUYEN: { id: 'DUC_THUYEN', name: 'Đục Thuyền', type: 'ACTIVE', description: 'Pha hành động, bỏ 1 lá Đen để hủy 1 trang bị của địch khoảng cách trên 1. Mỗi lượt dùng một lần.' },
  VOI_CHIEN: { id: 'VOI_CHIEN', name: 'Voi Chiến', type: 'TRIGGERED', description: 'Trảm của bạn gây sát thương, mục tiêu bỏ 1 trang bị hoặc 2 lá tay. Hệ thống tự chọn ít thiệt nhất cho mục tiêu.' },
  GIAM_TRAN: { id: 'GIAM_TRAN', name: 'Giẫm Trận', type: 'ACTIVE', description: 'Đầu lượt, địch khoảng cách 1 với bạn không dùng Trảm vào người bạn trong vòng này trừ khi bỏ 1 trang bị. Hiệu quả kéo dài tới đầu lượt sau của bạn.' },
  GIU_SO: { id: 'GIU_SO', name: 'Giữ Sổ', type: 'TRIGGERED', description: 'Đầu trận xem bài tay một địch, ghi nhớ một lá trong đó. Lá đã ghi chỉ mình bạn thấy, địch không biết lá nào bị ghi.' },
  DOI_CHIEU: { id: 'DOI_CHIEU', name: 'Đối Chiếu', type: 'TRIGGERED', description: 'Địch đó dùng đúng lá đã ghi, bạn hủy lá đó và họ bỏ 1 lá khác. Sau đó bạn ghi nhớ một lá mới của địch đó.' },
  NHIEP_CHINH_TRAN: { id: 'NHIEP_CHINH_TRAN', name: 'Trao Quyền', type: 'ACTIVE', description: 'Đầu lượt chọn một người bạn, lượt này họ dùng thêm 1 Trảm. Không chọn thì hệ thống chọn đồng minh nhiều bài nhất.' },
  THOAI_VI: { id: 'THOAI_VI', name: 'Thoái Vị', type: 'TRIGGERED', description: 'Bạn sắp chịu sát thương chí tử, chuyển sát thương đó sang người bạn đã chọn gần nhất nếu họ còn trên 1 máu. Người bạn đó là người gần nhất được Trao Quyền chọn.' },
  HO_GIA: { id: 'HO_GIA', name: 'Hộ Giá', type: 'TRIGGERED', description: 'Người bạn sắp chịu sát thương Trảm, bạn bỏ 1 lá để nhận sát thương đó thay họ. Hệ thống tự hộ giá khi đòn chí tử hoặc bạn còn nhiều máu hơn.' },
  TRUNG_NGHIA: { id: 'TRUNG_NGHIA', name: 'Trung Nghĩa', type: 'ACTIVE', description: 'Bạn nhận sát thương thay người khác, bạn nhận 1 Nghĩa tối đa 3. Pha hành động bỏ 2 Nghĩa để hồi 1 máu.' },
  CAI_CACH_HO: { id: 'CAI_CACH_HO', name: 'Cải Cách', type: 'ACTIVE', description: 'Đầu lượt, mọi người bỏ 1 lá rồi nhận 1 lá từ tay người bên trái. Hệ thống chuyển lá rẻ nhất của mỗi người sang người kế tiếp.' },
  TIEN_GIAY_HO: { id: 'TIEN_GIAY_HO', name: 'Tản Tài', type: 'ACTIVE', description: 'Pha hành động, bỏ 2 lá cùng màu để dùng như một Cẩm Nang đơn mục tiêu bất kỳ đã xuất hiện trong trận. Mỗi lượt dùng một lần.' },
  PHUC_QUOC: { id: 'PHUC_QUOC', name: 'Phục Quốc', type: 'PASSIVE', description: 'Bạn ở thế yếu máu nhất bàn, Trảm của bạn +1 sát thương. Máu của bạn phải không cao hơn bất kỳ người sống nào khác.' },
  HICH_VAN: { id: 'HICH_VAN', name: 'Hịch Văn', type: 'ACTIVE', description: 'Đầu lượt bỏ 1 lá, người bạn chọn dùng thêm 1 Trảm trong lượt của họ. Không chọn thì hệ thống chọn đồng minh nhiều bài nhất.' },
  THUAN_THIEN_LE: { id: 'THUAN_THIEN_LE', name: 'Thuận Thiên', type: 'TRIGGERED', description: 'Đầu trận nhận Kiếm Thuận Thiên từ chồng bài, Trảm bằng kiếm này bị Đỡ thì mục tiêu bỏ 1 lá. Kiếm đã ở tay hoặc vùng trang bị của người khác thì không thu hồi.' },
  BINH_NGO_LE: { id: 'BINH_NGO_LE', name: 'Lam Sơn', type: 'TRIGGERED', description: 'Bạn gây sát thương cho địch máu cao nhất bàn, người bạn hồi 1 máu. Hệ thống chọn đồng minh ít máu nhất đang mất máu.' },
  LIEU_THAN_LE: { id: 'LIEU_THAN_LE', name: 'Liều Thân', type: 'TRIGGERED', description: 'Người bạn sắp chịu sát thương chí tử, bạn nhận toàn bộ sát thương đó thay họ. Hệ thống tự liều thân khi đồng minh sắp chết.' },
  AO_BAO_LE: { id: 'AO_BAO_LE', name: 'Áo Bào', type: 'TRIGGERED', description: 'Bạn chết vì Liều Thân, người bạn đó hồi đầy máu và Trảm của họ +1 sát thương tới hết trận. Hiệu quả chỉ kích hoạt một lần.' },
  PHUC_BINH_LUU: { id: 'PHUC_BINH_LUU', name: 'Phục Binh', type: 'ACTIVE', description: 'Đầu lượt đặt 1 lá úp; địch Trảm người bạn, lật lá úp, cùng màu lá Trảm thì hủy Trảm đó. Lá úp chỉ mình bạn thấy.' },
  DEM_TAP: { id: 'DEM_TAP', name: 'Đêm Tập', type: 'TRIGGERED', description: 'Lá úp bị lật mà không hủy được Trảm, bạn dùng lá đó như Trảm vào kẻ tấn công. Đòn này gây 1 sát thương, không hỏi Đỡ.' },
  TIEN_PHONG_DINH: { id: 'TIEN_PHONG_DINH', name: 'Tiên Phong', type: 'TRIGGERED', description: 'Lượt đầu tiên của bạn, Trảm không giới hạn khoảng cách và dùng thêm 1 Trảm. Hiệu quả chỉ có trong lượt đầu tiên đó.' },
  DOAT_CO: { id: 'DOAT_CO', name: 'Đoạt Cờ', type: 'TRIGGERED', description: 'Bạn gây sát thương cho địch có trang bị, lấy 1 trang bị của họ đưa cho một người bạn. Đồng minh đeo ngay nếu ô trống, không thì nhận vào tay.' },
  VAY_THANH_XAO: { id: 'VAY_THANH_XAO', name: 'Siết Vây', type: 'ACTIVE', description: 'Đầu lượt chọn một địch, vòng này họ không nhận bài từ người khác qua kỹ năng tặng bài. Hiệu quả kéo dài tới đầu lượt sau của bạn.' },
  TUYET_LUONG: { id: 'TUYET_LUONG', name: 'Tuyệt Lương', type: 'TRIGGERED', description: 'Địch đó đầu lượt không bỏ 1 trang bị thì lượt này không dùng Cẩm Nang. Hệ thống tự bỏ trang bị khi họ có ít nhất 2 trang bị.' },
  GIU_AI: { id: 'GIU_AI', name: 'Giữ Ải', type: 'TRIGGERED', description: 'Địch khoảng cách 1 với bạn dùng Trảm vào người khác phải bỏ 1 lá. Không bỏ được lá thì không dùng Trảm đó được.' },
  CHAN_DUONG: { id: 'CHAN_DUONG', name: 'Chặn Đường', type: 'TRIGGERED', description: 'Bạn bị Trảm gây sát thương, kẻ tấn công lượt sau không dùng Trảm. Hiệu quả chỉ áp dụng cho lượt kế tiếp của kẻ tấn công.' },
  BACH_DANG_TRUONG: { id: 'BACH_DANG_TRUONG', name: 'Bạch Đằng', type: 'TRIGGERED', description: 'Địch dùng trang bị ngựa hoặc thuyền, bạn hủy trang bị đó. Trang bị bị hủy ngay khi vừa đeo.' },
  THO_PHU: { id: 'THO_PHU', name: 'Thơ Phú', type: 'ACTIVE', description: 'Đầu lượt bỏ 1 lá, một người bạn trữ bài +1 và khoảng cách địch tới họ +1 tới đầu lượt sau của bạn. Không chọn thì hệ thống chọn đồng minh ít máu nhất.' },
  SU_BO: { id: 'SU_BO', name: 'Sứ Bộ', type: 'ACTIVE', description: 'Đầu lượt chọn một địch, xem 1 lá bài tay của họ. Lá đã xem chỉ mình bạn thấy.' },
  DOI_DAP: { id: 'DOI_DAP', name: 'Đối Đáp', type: 'TRIGGERED', description: 'Địch đó dùng lá bạn đã xem, bạn bỏ 1 lá cùng màu để hủy lá đó. Không có lá cùng màu thì lá đó xử lý bình thường.' },
  TRAN_BIEN: { id: 'TRAN_BIEN', name: 'Trấn Biên', type: 'TRIGGERED', description: 'Địch khoảng cách xa nhất với bạn dùng Cẩm Nang đơn mục tiêu vào đội bạn phải bỏ thêm 1 lá. Không bỏ thêm được thì lá Cẩm Nang đó không dùng được.' },
  TUAN_TRA: { id: 'TUAN_TRA', name: 'Tuần Tra', type: 'ACTIVE', description: 'Đầu lượt, bạn đổi khoảng cách với một địch tới đầu lượt sau. Không chọn thì hệ thống chọn địch ít máu nhất.' },
  MAT_THU: { id: 'MAT_THU', name: 'Mật Thư', type: 'ACTIVE', description: 'Đầu lượt đặt 1 lá úp; bạn sắp chịu sát thương, lật lá úp, là lá Đỏ thì giảm 1 sát thương. Lá úp chỉ mình bạn thấy.' },
  GIAU_TIN: { id: 'GIAU_TIN', name: 'Giấu Tin', type: 'TRIGGERED', description: 'Lá úp không phải Đỏ, đưa lá đó cho một người bạn. Không có người bạn thì bạn nhận lại lá đó.' },
  KY_BINH: { id: 'KY_BINH', name: 'Kỳ Binh', type: 'PASSIVE', description: 'Bạn Trảm địch khoảng cách trên 1, Trảm đó không thể bị Đỡ bằng lá Đen. Lá Đỡ màu khác vẫn dùng được.' },
  DANH_UP: { id: 'DANH_UP', name: 'Đánh Úp', type: 'ACTIVE', description: 'Đầu lượt bỏ 1 trang bị, lượt này Trảm của bạn không giới hạn khoảng cách. Trang bị bỏ có thể là trang bị đang đeo.' },
  THUY_QUAN: { id: 'THUY_QUAN', name: 'Thủy Quân', type: 'TRIGGERED', description: 'Bạn đeo trang bị, khoảng cách địch tới bạn +1 tới đầu lượt sau. Mỗi lần đeo trang bị hiệu quả được làm mới.' },
  DOT_THUYEN: { id: 'DOT_THUYEN', name: 'Đốt Thuyền', type: 'ACTIVE', description: 'Pha hành động, hủy 1 trang bị của địch, địch đó bỏ 1 lá tay. Mỗi lượt dùng một lần.' },
  DUNG_TUONG_LE: { id: 'DUNG_TUONG_LE', name: 'Dũng Tướng', type: 'ACTIVE', description: 'Lá Đen của bạn dùng như Trảm không giới hạn khoảng cách. Lá Đen dùng như Trảm vẫn tính giới hạn Trảm trong lượt.' },
  QUYET_CHIEN: { id: 'QUYET_CHIEN', name: 'Quyết Chiến', type: 'ACTIVE', description: 'Đầu lượt chọn một địch, vòng này bạn và họ chỉ Trảm được nhau. Hiệu quả kéo dài tới đầu lượt sau của bạn.' },
  MAT_VU_LE: { id: 'MAT_VU_LE', name: 'Mật Vũ', type: 'ACTIVE', description: 'Đầu lượt đặt 1 lá úp; địch Trảm bạn, lật lá úp dùng như Đỡ. Lá úp chỉ mình bạn thấy.' },
  AN_THAN: { id: 'AN_THAN', name: 'Ẩn Thân', type: 'TRIGGERED', description: 'Lá úp không dùng được, bạn nhận lại lá đó và khoảng cách địch tới bạn +1 tới đầu lượt sau. Sát thương không phải Trảm làm lá úp không dùng được.' },
  SAN_MOI: { id: 'SAN_MOI', name: 'Săn Mồi', type: 'PASSIVE', description: 'Địch máu thấp nhất bàn, khoảng cách từ bạn tới họ luôn là 1. Chỉ khoảng cách từ bạn tới địch đó được tính là 1.' },
  LAO_TUONG: { id: 'LAO_TUONG', name: 'Lão Tướng', type: 'PASSIVE', description: 'Bạn máu càng thấp, trữ bài càng nhiều, mỗi máu đã mất trữ bài +1. Giới hạn trữ bài tính theo máu tối đa trừ máu hiện tại.' },
  TRAN_QUAN: { id: 'TRAN_QUAN', name: 'Trấn Quân', type: 'ACTIVE', description: 'Đầu lượt, người bạn máu thấp nhất hồi 1 máu nếu bạn bỏ 1 lá. Mỗi lượt dùng một lần.' },
  DU_KICH: { id: 'DU_KICH', name: 'Du Kích', type: 'TRIGGERED', description: 'Bạn gây sát thương, khoảng cách địch tới bạn +1 tới đầu lượt sau. Hiệu quả làm mới mỗi lần bạn gây sát thương.' },
  RUT_LUI: { id: 'RUT_LUI', name: 'Rút Lui', type: 'TRIGGERED', description: 'Bạn sắp chịu sát thương, bỏ 1 lá để hủy sát thương đó và lượt sau không Trảm. Hệ thống tự rút lui khi đòn chí tử hoặc bạn còn ít máu.' },
  NGHIA_BINH: { id: 'NGHIA_BINH', name: 'Nghĩa Binh', type: 'TRIGGERED', description: 'Người bạn gây sát thương, bạn nhận 1 Nghĩa tối đa 3. Mỗi sự kiện sát thương chỉ nhận 1 Nghĩa.' },
  PHA_VAY: { id: 'PHA_VAY', name: 'Phá Vây', type: 'ACTIVE', description: 'Bỏ 2 Nghĩa, một người bạn dùng thêm 1 Trảm không giới hạn khoảng cách trong lượt của họ. Không chọn thì hệ thống chọn đồng minh nhiều bài nhất.' },
  HO_TONG: { id: 'HO_TONG', name: 'Hộ Tống', type: 'ACTIVE', description: 'Đầu lượt chọn một người bạn, địch Trảm họ phải bỏ 1 lá. Không bỏ được lá thì không dùng Trảm đó được.' },
  MO_DUONG: { id: 'MO_DUONG', name: 'Mở Đường', type: 'PASSIVE', description: 'Người bạn đó Trảm, Trảm bỏ qua 1 khoảng cách. Hiệu quả áp dụng cho người được Hộ Tống chọn.' },
  UY_AP: { id: 'UY_AP', name: 'Uy Áp', type: 'TRIGGERED', description: 'Khi gây hoặc nhận sát thương, chọn 1 mục tiêu, mục tiêu tự hủy 1 lá bài trên tay.' },
  LUYEN_BINH: { id: 'LUYEN_BINH', name: 'Luyện Binh', type: 'TRIGGERED', description: 'Khi gây hoặc nhận sát thương, rút 1 lá bài và đeo 1 trang bị ngẫu nhiên từ chồng bài rút.' },
GIU_LANG: { id: 'GIU_LANG', name: 'Giữ Làng', type: 'TRIGGERED', description: 'Đầu lượt đặt tối đa 1 lá úp thành Lũy (tối đa 4); đồng đội đầu lượt có từ 5 lá cũng góp 1 lá. Khi bạn hoặc đồng đội bị Trảm chỉ định, lật 1 Lũy: Đỡ dùng như Đỡ, Trảm khiến kẻ tấn công bỏ 1 lá hoặc Trảm không gây sát thương, loại khác giảm 1 sát thương. Hết giờ mặc định không lật.' },
  TU_CHIEN: { id: 'TU_CHIEN', name: 'Tử Chiến', type: 'LIMITED', description: 'Hạn định: khi Lũy cuối cùng bị lật/hủy hoặc bạn hấp hối, tuyên bố Tử Chiến. Lượt hiện tại và lượt tiếp theo của bạn: Trảm không giới hạn khoảng cách, Trảm bị Đỡ thì mục tiêu bỏ thêm 1 lá, không hồi máu hay đặt Lũy. Cuối lượt tiếp theo nếu còn sống mất 1 máu tối đa.' },
  DD47_AN_BIEN: { id: 'DD47_AN_BIEN', name: 'An Biên', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Lê Chân chọn mọi người cùng màu lá phán xét gần nhất đứng đất An Biên tới đầu lượt sau. Người đó khoảng cách tới địch +1, giới hạn trữ bài +1 và Trảm bỏ qua 1 khoảng cách.' },
  SONG_BIEN: { id: 'SONG_BIEN', name: 'Sóng Biển', type: 'TRIGGERED', description: 'Khi địch dùng Trảm vào Lê Chân, bà có thể bỏ 1 lá để sóng biển đẩy đòn Trảm lệch hướng. Sát thương giảm 50, kẻ Trảm bị đẩy xa thêm 1 khoảng cách tới đầu lượt sau.' },
  KHANG_NGUYEN_HAI: { id: 'KHANG_NGUYEN_HAI', name: 'Kháng Nguyên Hai', type: 'TRIGGERED', description: 'Trảm của Trần Thánh Tông gây thêm sát thương bằng một phần tư Thống. Khi Trảm trúng, binh lính cuối lượt tấn công thêm năm người.' },
  DD47_THUONG_HOANG_TRI: { id: 'DD47_THUONG_HOANG_TRI', name: 'Thượng Hoàng Trị', type: 'TRIGGERED', description: 'Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người chơi khác hồi 50 máu hoặc rút một lá. Trần Thánh Tông không dùng Trảm trong lượt đã chọn hồi máu.' },
  THI_SACH_CHU_DIEN: { id: 'THI_SACH_CHU_DIEN', name: 'Chu Diên', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Thi Sách chọn 1 địch trong khoảng cách 2 làm kẻ thù Chu Diên tới đầu lượt sau. Trảm của ông vào kẻ đó gây thêm 30 sát thương.' },
  THI_SACH_TUAN_TIET: { id: 'THI_SACH_TUAN_TIET', name: 'Tuẫn Tiết', type: 'TRIGGERED', description: 'Khi Thi Sách sắp nhận sát thương chí tử, ông có thể chọn 1 địch trong khoảng cách 2. Ông còn 1 máu, địch đó nhận 70 sát thương và bỏ 1 trang bị.' },
  NAM_TRIEU_BENH: { id: 'NAM_TRIEU_BENH', name: 'Nằm Triều Bệnh', type: 'ACTIVE', description: 'Lê Long Đĩnh vào trận với 82% máu tối đa. Giai đoạn ra bài, một lần mỗi lượt, ông hồi 30 máu nhưng lượt này không rút thêm bài nhờ Chính.' },
  UNG_THIEN_BAO: { id: 'UNG_THIEN_BAO', name: 'Ứng Thiên Bạo', type: 'TRIGGERED', description: 'Khi ông gây sát thương, ông gây thêm 40 sát thương và tự mất 30 máu. Nếu mục tiêu chết, ông hồi 60 máu.' },
  THANH_LIEM_GIU: { id: 'THANH_LIEM_GIU', name: 'Thanh Liêm Giữ', type: 'TRIGGERED', description: 'Tô Hiến Thành không nhận bài người khác đưa trong lượt địch. Mỗi vòng tối đa 1 lần từ chối, ông hồi 40 máu và rút 1 lá.' },
  DD47_DI_CHIEU_VUA: { id: 'DD47_DI_CHIEU_VUA', name: 'Di Chiếu Vua', type: 'TRIGGERED', description: 'Khi 1 người sắp chết, ông bỏ 2 lá để người đó hồi 100 máu. Mỗi trận chỉ dùng 1 lần, giữ đúng di chiếu không đổi vua vì của hối lộ.' },
  MO_DAT: { id: 'MO_DAT', name: 'Mở Đất', type: 'TRIGGERED', description: 'Cuối lượt, nếu lượt này bạn gây sát thương, cứu người khỏi hấp hối hoặc đồng đội mất máu, đặt 1 lá úp thành Bãi (tối đa 3). Mỗi Bãi +1 giới hạn trữ bài. Khi sắp chịu sát thương, bỏ 1 Bãi chắc chắn giảm 1 sát thương; kẻ gây chọn bỏ 1 trang bị hoặc 1 lá, không bỏ thì tới đầu lượt sau của bạn khoảng cách từ họ tới bạn +1 và họ không dùng Trảm nhắm bạn.' },
  AN_BIEN: { id: 'AN_BIEN', name: 'An Biên', type: 'TRIGGERED', description: 'Giác tỉnh: đầu lượt đủ 3 Bãi, giảm 1 máu tối đa, nhận Tụ Dân. Đầu lượt đồng đội ít bài hơn số Bãi, họ nhận 1 Bãi vào tay; lượt đó khoảng cách từ địch tới họ +1, giới hạn trữ bài +1, Trảm của họ bỏ qua 1 khoảng cách. 1v1: đầu lượt bạn tự nhận 1 Bãi nhưng lượt đó không dùng Trảm.' },
  CAI_CONG: { id: 'CAI_CONG', name: 'Cài Cổng', type: 'TRIGGERED', description: 'Đầu trận và đầu lượt, nếu chưa có Cổng, đặt 1 lá úp trước một người khác. Khi người có Cổng dùng lá cơ bản hoặc Cẩm Nang đơn mục tiêu, lật Cổng: cùng màu chuyển mục tiêu sang người hợp lệ khác rồi lá Cổng về tay bạn; khác màu lá họ xử lý bình thường rồi vào tay bạn thay vì chồng bỏ. Mỗi vòng tối đa lật 1 Cổng, hết giờ mặc định không lật.' },
  DEM_MO: { id: 'DEM_MO', name: 'Đêm Mở', type: 'LIMITED', description: 'Hạn định: đầu lượt của chính bạn, nếu người khác đang có Cổng, tuyên bố Đêm Mở lật Cổng và nhận lá Cổng vào tay: lá Đen khiến họ mất 1 máu, lá Đỏ khiến họ bỏ toàn bộ trang bị. Lượt này mọi lá tay dùng như Trảm, không giới hạn số lần, không bỏ thêm lá. Cuối lượt chưa hạ gục ai thì mất 1 máu và bỏ toàn bộ bài tay còn lại.' },
  LAP_TRIEU: { id: 'LAP_TRIEU', name: 'Lập Triều', type: 'ACTIVE', description: 'Đầu trận phong chức Quan Văn và Quan Võ cho hai đồng đội khác nhau, không phong chính bạn. Pha hành động 1 lần/lượt bỏ 1 lá đổi người giữ một chức. Quan Văn: lật úp chức tới đầu lượt sau của bạn, Cẩm Nang đơn mục tiêu chọn thêm một mục tiêu hợp lệ, tác dụng cả hai. Quan Võ: Trảm bỏ qua 1 khoảng cách, bị Đỡ thì bỏ 1 lá bắt Đỡ thêm 1 lần. 1v1 hai chức trống tại triều, mỗi vòng dùng một chức cho chính mình, bỏ 1 lá mỗi lần kích hoạt.' },
  NAM_DE: { id: 'NAM_DE', name: 'Nam Đế', type: 'TRIGGERED', description: 'Giác tỉnh: lần đầu cả hai chức cùng kích hoạt trong một vòng, tăng 1 máu tối đa (một lần duy nhất), hồi 1 máu; vòng sau cả hai chức cùng kích hoạt chỉ hồi 1 máu, không tăng máu tối đa nữa; từ nay đầu lượt đổi người giữ 1 chức miễn phí. Mỗi chức đang ngửa: khoảng cách từ địch tới bạn +1, giới hạn trữ bài của bạn +1. Khi sắp chịu sát thương, lật úp 1 chức ngửa giảm 1 sát thương, người giữ chức bỏ 1 lá nếu có, chức ngửa lại đầu lượt sau của bạn. Đầu lượt người giữ chức đưa bạn 1 lá để lật ngửa lại chức của họ. 1v1 lật chức trống giảm sát thương phải bỏ 2 lá.' },
  TAM_TICH: { id: 'TAM_TICH', name: 'Tam Tích', type: 'ACTIVE', description: 'Pha hành động 1 lần/lượt đặt 1 lá úp thành kho, tối đa 3 mỗi loại 1: cơ bản là Cốc, Cẩm Nang là Y, trang bị là Khí. Bỏ Cốc giảm 1 sát thương cho người cùng đội; bỏ Y hủy một lần ép bỏ bài/trang bị; bỏ Khí Trảm bỏ qua khoảng cách, trúng thì mục tiêu bỏ 1 trang bị.' },
  BINH_THUE: { id: 'BINH_THUE', name: 'Bình Thuế', type: 'TRIGGERED', description: 'Đầu lượt, 1 lần/vòng, chọn 2 người chênh bài tay ít nhất 2, có thể gồm chính bạn: người nhiều bài chuyển cho người ít bài một nửa chênh lệch làm tròn xuống, tối đa 2 lá, tự chọn lá nộp. Lượt này bạn không dùng Trảm sau Bình Thuế. Không có lựa chọn lộ bài để chặn thuế.' },
  GIAP_XA: { id: 'GIAP_XA', name: 'Giáp Xã', type: 'ACTIVE', description: 'Đầu trận đặt dấu Giáp lên tối đa 2 người; pha hành động bỏ 1 lá chuyển một dấu. Người có Giáp bỏ bài vượt giới hạn cuối lượt, người có Giáp khác nhận 1 lá trong số đó. Bình Thuế thành công với ba người khác nhau nhận Khoan Giản: Bình Thuế đầu lượt bất kỳ ai, 1 lần/vòng, mỗi lần tự bỏ 1 lá.' },
  PHAN_CHINH: { id: 'PHAN_CHINH', name: 'Phản Chính', type: 'TRIGGERED', description: 'Địch gây sát thương cho đội bạn thì đặt Nghịch lên họ, tối đa 2. Đầu lượt người có Nghịch chọn: bỏ 1 lá gỡ 1 Nghịch; không dùng Trảm vào đội bạn lượt này gỡ hết; hoặc vẫn tấn công, gây sát thương thì chuyển 1 lá cho đội bạn.' },
  KHOAN_THA: { id: 'KHOAN_THA', name: 'Khoan Tha', type: 'OPTIONAL', description: 'Trảm trúng người có Nghịch, thay sát thương có thể Tha: lấy 1 trang bị của họ đưa người cùng đội, xóa Nghịch, đặt Ân. Người có Ân đầu lượt đưa 1 lá cho đội bạn hoặc không dùng Cẩm Nang. Người có Nghịch hấp hối có thể tha hồi 1 máu, mất trang bị, bạn nhận Nhân đổi Đồng Vương.' },
  DOC_NHI: { id: 'DOC_NHI', name: 'Độc Nhĩ', type: 'TRIGGERED', description: 'Đầu lượt mỗi địch, bí mật đoán loại lá đầu tiên họ dùng: Trảm, Cẩm Nang hoặc Trang bị. Đoán đúng, lá đó chỉ hiệu quả sau khi họ bỏ thêm 1 lá, không bỏ thì bị hủy. Hết giờ mặc định đoán Trảm. Mỗi địch tối đa bị thu thuế 1 lần/vòng.' },
  DO_DONG: { id: 'DO_DONG', name: 'Đỗ Động', type: 'TRIGGERED', description: 'Đoán đúng nhận 1 Thành, tối đa 3. Bỏ 2 Thành giảm 1 sát thương, 1 lần/vòng. Đủ 3 Thành, Trảm từ khoảng cách trên 1 nhắm bạn cần người dùng bỏ 1 lá. Mất trang bị cuối hoặc máu còn 1 mà còn Thành: bỏ toàn bộ Thành, hồi 1 máu, giảm 1 máu tối đa, nhận Động Chủ khoảng cách tới bạn +2.' },
  CHAN_LUONG: { id: 'CHAN_LUONG', name: 'Chặn Lương', type: 'ACTIVE', description: 'Pha hành động 1 lần/vòng chọn người có ít nhất 2 lá tay hoặc có trang bị: họ đưa 1 lá úp thành Lương hoặc bỏ 1 trang bị. Đặt tối đa 3 Lương úp trên bàn ghi chủ cũ, không giữ Lương trên tay. Đầu lượt chủ cũ chuộc 1 Lương bằng bỏ 2 lá hoặc mất 1 máu.' },
  DOAT_TRAI: { id: 'DOAT_TRAI', name: 'Đoạt Trại', type: 'TRIGGERED', description: 'Trảm gây sát thương, lật 1 Lương của người đó: Đỏ sát thương +1 bỏ Lương; Đen bạn nhận Lương vào tay, người bị thương bỏ 1 trang bị hoặc 1 lá. Đủ 3 Lương nhận Kho Lương: đầu lượt đưa 1 Lương cho một người bạn chọn, có thể chọn chính mình, nhận vào tay; chủ cũ không chuộc Lương lượt kế. Bạn chết, Lương trả chủ cũ.' },
  CHE_NO: { id: 'CHE_NO', name: 'Chế Nỏ', type: 'TOGGLE', description: 'Sau giai đoạn rút bài, nếu trên tay bạn có dưới 2 lá bài Đen, bạn rút bài bù tới khi đủ 2 lá bài Đen (tối đa rút thêm 2 lá). Bạn có thể dùng bất kỳ lá bài Đen như lá trang bị Nỏ Thần Kim Quy. Khi sử dụng Nỏ Thần Kim Quy, bốc 1 lá bài.' },
  LIEN_CHAU: { id: 'LIEN_CHAU', name: 'Liên Châu', type: 'OPTIONAL', description: 'Bạn đánh ra lá Trảm khi đang đeo Nỏ Thần Kim Quy, bạn có thể bỏ thêm 1 lá bài trên tay để chọn thêm 1 mục tiêu khác trong Tầm đánh.' },
  XA_THUAN: { id: 'XA_THUAN', name: 'Xạ Thuẫn', type: 'PASSIVE', description: 'Bạn mặc định tăng 2 tầm Ngựa công.' },
  PHU_TRAN: { id: 'PHU_TRAN', name: 'Phù Trấn', type: 'ACTIVE', description: 'Khi bạn sử dụng Trảm mà không đeo vũ khí, bạn rút 3 lá bài, sau đó bỏ 1 lá bài trên tay. Bạn có thể đổi vũ khí lấy 1 lá mới.' },
  HICH_NGHIA: { id: 'HICH_NGHIA', name: 'Hịch Nghĩa', type: 'TRIGGERED', description: 'Mỗi khi có người mất máu, bạn tự mất 1 máu và rút 3 lá. Khi máu của bạn về 0, bạn có thể chọn hồi lên đến 4 máu và mất kỹ năng này, đổi lại, giới hạn trữ bài của bạn vĩnh viễn là 4.' },
  UAT_KHI: { id: 'UAT_KHI', name: 'Uất Khí', type: 'TRIGGERED', description: 'Trước khi mọi người hành động, chọn 1 người (40 giây; hết giờ tự chọn đồng minh ít máu nhất). Khi bạn tử trận, người đó hồi 1 máu và rút 2 lá bài.' },
  DOAN_MENH: { id: 'DOAN_MENH', name: 'Đoản Mệnh', type: 'TRIGGERED', description: 'Khi có người mất máu, trước khi nó có hiệu lực, bạn có thể nhận thay họ tất cả sát thương.' },
  TRIEU_DANG: { id: 'TRIEU_DANG', name: 'Triều Dâng', type: 'ACTIVE', description: 'Một lần mỗi lượt, chỉ định hủy 1 lá trang bị của 1 người khác.' },
  LAP_LANG: { id: 'LAP_LANG', name: 'Lập Làng', type: 'TRIGGERED', description: 'Cuối lượt, nếu bạn không gây sát thương, bạn rút 1 lá bài; nếu bạn gây sát thương, bạn rút số lá bài bằng số sát thương đã gây trong lượt, tối đa 2 lá.' },
  DUNG_NU: { id: 'DUNG_NU', name: 'Dũng Nữ', type: 'PASSIVE', description: 'Đòn Trảm của bạn luôn khiến mục tiêu phải đánh ra 2 lá Đỡ mới có thể triệt tiêu.' },
  THU_MUC: { id: 'THU_MUC', name: 'Thủ Mục', type: 'OPTIONAL', description: 'Trước khi nhận sát thương từ lá Trảm, bạn có thể bỏ 1 lá bài Đỏ hoặc bài Cam trên tay để khiến đòn Trảm đó bị giảm đi 1 điểm sát thương, sau đó bạn rút 1 lá bài.' },
  TRINH_LIET: { id: 'TRINH_LIET', name: 'Trinh Liệt', type: 'TRIGGERED', description: 'Mỗi khi chịu sát thương từ đòn Trảm, bạn được rút 1 lá bài trong vùng chơi của nguồn gây sát thương.' },
  BAT_NA: { id: 'BAT_NA', name: 'Bát Nạ', type: 'ACTIVE', description: 'Trong giai đoạn ra bài giới hạn một lần, bạn có thể dùng 1 lá bài như 1 lá Trảm thường không tính vào giới hạn sử dụng Trảm trong lượt. Nếu đó là lá cơ bản, bạn rút 2 lá; nếu đó là lá Cẩm Nang, bạn hủy 1 lá của mục tiêu trước khi Trảm có tác dụng; nếu đó là lá Vũ khí, Trảm này không giới hạn khoảng cách; nếu đó là lá Giáp, Trảm này bỏ qua Giáp mục tiêu.' },
  CAN_GIAN: { id: 'CAN_GIAN', name: 'Can Gián', type: 'OPTIONAL', description: 'Khi một lá Cẩm Nang Trì Hoãn sắp được gài vào khu phán xét của một người chơi, bạn có thể bỏ 1 lá bài Đỏ trên tay để hủy lá Cẩm Nang Trì Hoãn đó.' },
  DINH_TRIEU: { id: 'DINH_TRIEU', name: 'Định Triều', type: 'ACTIVE', description: 'Trong giai đoạn ra bài, giới hạn một lần, bạn có thể trao 1 lá Cẩm Nang trên tay cho một người chơi khác, sau đó rút 2 lá bài.' },
  KHAI_SANG: { id: 'KHAI_SANG', name: 'Khai Sáng', type: 'TRIGGERED', description: 'Mỗi lượt một lần, khi bạn trang bị Áo Giáp, bạn hồi 1 Máu.' },
  TIEN_PHONG: { id: 'TIEN_PHONG', name: 'Tiên Phong', type: 'LIMITED', description: 'Hạn Định Kỹ: chỉ dùng một lần trong cả trận, bạn rút thêm 4 lá bài và Trảm không giới hạn trong lượt này.' },
  TRAN_TIEN: { id: 'TRAN_TIEN', name: 'Trận Tiền', type: 'TRIGGERED', description: 'Khi bạn hạ gục 1 người, bạn được chọn rút 2 lá hoặc hồi 1 máu.' },
  KHOI_BINH: { id: 'KHOI_BINH', name: 'Khởi Binh', type: 'OPTIONAL', description: 'Khi bạn hoặc đồng minh dùng Trảm gây sát thương, bạn có thể rút 1 lá bài. Trong lượt của mỗi người chơi, kỹ năng này chỉ kích hoạt tối đa 1 lần.' },
  HUYNH_TRUONG: { id: 'HUYNH_TRUONG', name: 'Huynh Trưởng', type: 'OPTIONAL', description: 'Khi bạn mất máu, bạn có thể chuyển 1 lá bài trên tay cho người khác, sau đó rút 2 lá.' },
  CHIEN_TUONG: { id: 'CHIEN_TUONG', name: 'Chiến Tượng', type: 'PASSIVE', description: 'Mặc định bạn mang ngựa +1 (không thể bị hủy, nếu trang bị thêm ngựa +1 sẽ là +2). Sát thương gây ra bởi Trảm của bạn luôn +1.' },
  OAI_NHUOC: { id: 'OAI_NHUOC', name: 'Oai Nhược', type: 'TRIGGERED', description: 'Lá Trảm đầu tiên bạn đánh ra trong mỗi lượt của bạn, nếu đối phương có ít nhất 2 lá bài trên tay, họ phải bỏ 1 lá bài trên tay trước khi đánh ra lá Đỡ.' },
  DUNG_NUOC: { id: 'DUNG_NUOC', name: 'Dựng Nước', type: 'OPTIONAL', description: 'Đầu Giai đoạn Rút bài, bạn có thể bỏ qua việc rút bài để hồi 1 Máu và thu ngẫu nhiên 1 lá bài Đỏ từ xấp bài bỏ vào tay nếu có.' },
  XUNG_DE: { id: 'XUNG_DE', name: 'Xưng Đế', type: 'TRIGGERED', description: 'Khi bạn không bị thương, cuối lượt, bạn rút 2 lá bài.' },
  TUNG_NGHIA: { id: 'TUNG_NGHIA', name: 'Tùng Nghĩa', type: 'TRIGGERED', description: 'Khi vùng trang bị của bạn có ít nhất 1 lá Chiến Mã hoặc Áo Giáp, cuối lượt, bạn được rút 1 lá và giới hạn trữ bài +1.' },
  TRUNG_KIEN: { id: 'TRUNG_KIEN', name: 'Trung Kiên', type: 'OPTIONAL', description: 'Khi một người sắp vào trạng thái tử trận, bạn có thể tự giảm 1 Máu để giúp người đó hồi đến 1 máu. Sau đó, bạn rút 3 lá bài.' },
  VAN_SACH: { id: 'VAN_SACH', name: 'Văn Sách', type: 'OPTIONAL', description: 'Tối đa 2 lần trong lượt: sau khi bạn sử dụng lá bài Cẩm Nang thứ nhất và thứ ba trong lượt, bạn có thể bỏ 1 lá bài trên tay để rút 3 lá và giữ lại 2 lá tốt nhất trong 3 lá vừa rút (bỏ lá còn lại), hoặc coi như là sử dụng lại lá cẩm nang gần nhất vừa sử dụng.' },
  HAN_LAM: { id: 'HAN_LAM', name: 'Hán Lâm', type: 'OPTIONAL', description: 'Mỗi khi bạn dùng thành công một lá Bài Cẩm Nang, bạn được xem lá bài trên cùng của xấp bài rút và có quyền chọn để nguyên hay đặt xuống đáy, sau đó rút 2 lá.' },
  TRAN_NAM: { id: 'TRAN_NAM', name: 'Trấn Nam', type: 'PASSIVE', description: 'Khi kho Tam Tích đủ 3 loại, bạn và đồng minh kề bên không thể bị chọn bởi Cẩm Nang đơn mục tiêu từ khoảng cách trên 1. Khi hấp hối còn ít nhất 2 loại trong kho, bỏ toàn bộ kho hồi về 1 máu.' },
  HOA_DAN: { id: 'HOA_DAN', name: 'Hóa Dân', type: 'OPTIONAL', description: 'Cuối lượt của bạn, bạn có thể bỏ 1 trang bị bất kỳ của bạn hoặc đồng minh để hồi 1 máu và rút 3 lá bài. Máu tối đa 5.' },
  DA_TRACH: { id: 'DA_TRACH', name: 'Dạ Trạch', type: 'PASSIVE', description: 'Khi bạn không còn lá bài nào trên tay, bạn không thể trở thành mục tiêu của các đòn Trảm. Đầu lượt, nếu trên tay bạn không có bài, bạn được rút thêm 1 lá. Cuối lượt, nếu trên tay bạn có bài, bạn có thể bỏ thêm 1 lá nếu muốn.' },
  NO_DINH: { id: 'NO_DINH', name: 'Nỏ Đỉnh', type: 'PASSIVE', description: 'Khi bạn có số Máu bé hơn hoặc bằng 3, đòn Trảm của bạn đánh ra có Tầm đánh không giới hạn. Khi bạn có số Máu bé hơn hoặc bằng 2, lá Trảm đầu tiên bạn dùng trong lượt của mình không tính vào giới hạn số Trảm.' },
  PHUC_HO: { id: 'PHUC_HO', name: 'Phục Hổ', type: 'PASSIVE', description: 'Khi bạn sử dụng lá Huyết Chiến hoặc bị người khác chỉ định bởi Huyết Chiến, đối phương phải ra 2 lá Trảm cho mỗi lần đáp trả.' },
  AN_DAN: { id: 'AN_DAN', name: 'Thu Dân', type: 'OPTIONAL', description: 'Đầu lượt, bạn có thể chọn bỏ qua việc rút bài để di chuyển 1 lá Cẩm Nang Trì Hoãn đang đặt lên người bất kỳ sang người khác. Nếu làm vậy, sau khi thao tác xong, bạn có thể chọn 1 mục tiêu xem như sử dụng 1 lá Huyết Chiến lên họ.' },
  LUC_DICH: { id: 'LUC_DICH', name: 'Lực Địch', type: 'PASSIVE', description: 'Bạn có thể trang bị tối đa 2 lá Vũ Khí cùng lúc trên vùng trang bị của mình, tầm đánh và kỹ năng trang bị được cộng dồn. Giai đoạn Rút bài, nếu bạn đã mất máu, bạn được rút thêm X lá (X là số ô Trang bị bạn chưa mang, tối đa 1).' },
  HUNG_SUC: { id: 'HUNG_SUC', name: 'Hùng Sức', type: 'ACTIVE', description: 'Giai đoạn ra bài, giới hạn 1 lần, bạn có thể bỏ 1 lá Vũ Khí để gây 1 sát thương lên 1 mục tiêu trong Tầm đánh 1, sau đó rút 1 lá.' },
  VAN_AN: { id: 'VAN_AN', name: 'Vạn An', type: 'ACTIVE', description: 'Giới hạn mỗi lượt 2 lần, bạn có thể dùng 2 lá bài bất kỳ trên tay để xem như sử dụng lá Cẩm Nang Bãi Cọc Bạch Đằng. Mỗi lần sử dụng, rút 1 lá bài.' },
  DE_NGHIEP: { id: 'DE_NGHIEP', name: 'Đế Nghiệp', type: 'TRIGGERED', description: 'Mỗi khi bạn gây sát thương đơn mục tiêu bằng Cẩm Nang, bạn rút 1 lá bài.' },
  KHOAN_GIAN: { id: 'KHOAN_GIAN', name: 'Khoan Giản', type: 'TRIGGERED', description: 'Sau giai đoạn Bỏ bài, bạn được rút X lá, giới hạn trữ bài +X (X là một nửa số trang bị bạn đang mang, làm tròn xuống).' },
  CHINH_THONG: { id: 'CHINH_THONG', name: 'Chính Thống', type: 'OPTIONAL', description: 'Đầu lượt của bạn, bạn có thể chọn 1 người chơi khác; người đó phải chuyển 1 lá bài trên tay cho bạn hoặc lộ diện toàn bộ bài trên tay.' },
  KHOAN_HOA: { id: 'KHOAN_HOA', name: 'Khoan Hòa', type: 'OPTIONAL', description: 'Cuối lượt của bạn, bạn rút 1 lá bài, sau đó bạn chọn tối đa 2 người chơi khác, mỗi người trong số họ rút 1 lá bài.' },
  CAI_CACH: { id: 'CAI_CACH', name: 'Cải Cách', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể đổi 3 lá bài lấy 2 lá bài mới.' },
  NGHIA_TU: { id: 'NGHIA_TU', name: 'Nghĩa Tử', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi một người chơi khác nhận sát thương, bạn có thể bỏ 1 lá trên tay để chịu thay họ 1 sát thương, sau đó rút 2 lá bài.' },
  DUONG_BINH: { id: 'DUONG_BINH', name: 'Dưỡng Binh', type: 'TRIGGERED', description: 'Cuối lượt của mỗi nhân vật khác, nếu không ai nhận sát thương, bạn rút 1 lá.' },
  NGHICH_Y: { id: 'NGHICH_Y', name: 'Nghịch Ý', type: 'OPTIONAL', description: 'Khi trở thành mục tiêu của đòn Trảm, bạn có thể bỏ 1 lá bài trên tay để chuyển mục tiêu của đòn Trảm đó sang 1 người chơi khác trong tầm đánh của bạn.' },
  DAN_CAU: { id: 'DAN_CAU', name: 'Dẫn Cầu', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài giới hạn 1 lần, bạn có thể trao 1 lá bài trên tay cho người khác để ép họ phải đánh ra 1 lá Trảm nhắm vào 1 mục tiêu do bạn chỉ định, nếu họ không đánh hoặc không thể đánh, bạn cướp 2 lá trong vùng chơi của họ.' },
  THUY_CHIEN: { id: 'THUY_CHIEN', name: 'Thủy Chiến', type: 'ACTIVE', description: 'Bạn có thể dùng bất kỳ lá bài Cam hoặc bài Xanh Dương như một lá Bãi Cọc Bạch Đằng, sau đó rút 1 lá; bạn không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng.' },
  COC_NGAM: { id: 'COC_NGAM', name: 'Cọc Ngầm', type: 'ACTIVE', description: 'Bạn có thể dùng lá bài Đen bất kỳ như Trảm Thủy. Khi đòn Trảm Thủy của bạn gây sát thương, bạn rút 1 lá; nếu mục tiêu đang bị Cẩm Nang Bãi Cọc Bạch Đằng, sát thương đó được tăng thêm +1.' },
  DOAT_VI: { id: 'DOAT_VI', name: 'Đoạt Vị', type: 'TRIGGERED', description: 'Khi có người chơi bị tiêu diệt, bạn thu lấy toàn bộ số bài trên tay và vùng trang bị của nạn nhân.' },
  XUNG_VUONG: { id: 'XUNG_VUONG', name: 'Xưng Vương', type: 'TRIGGERED', description: 'Giai đoạn Rút bài, nếu bạn là một trong những người có nhiều bài trên tay nhất, bạn được rút thêm 1 lá bài. Nếu bạn là một trong những người có ít bài trên tay nhất, bạn chọn tối đa 2 người, yêu cầu họ tự bỏ 1 lá trên tay hoặc trang bị.' },
  THIEN_CAM: { id: 'THIEN_CAM', name: 'Thiên Cảm', type: 'ACTIVE', description: 'Khi lượng Máu hiện tại của bạn từ 2 trở xuống, bạn không thể bị đặt các lá Cẩm Nang Trì Hoãn, các lá Cẩm Nang Trì Hoãn đang trên người bạn đi vào xấp bài bỏ. Bạn có thể đổi lá Cẩm Nang Trì Hoãn trên tay thành 2 lá mới.' },
  AN_TICH: { id: 'AN_TICH', name: 'Ẩn Tích', type: 'OPTIONAL', description: 'Cuối lượt của mình, nếu không gây sát thương trong lượt, bạn được đặt 1 lá bài trên tay úp xuống, gọi là “Ẩn” (tối đa 3 lá “Ẩn”); khi cần dùng Đỡ, có thể bỏ 1 lá “Ẩn” ra, xem như vừa dùng 1 lá Đỡ, sau đó rút 2 lá.' },
  NAM_TAN: { id: 'NAM_TAN', name: 'Nam Tấn', type: 'TRIGGERED', description: 'Khi bạn sử dụng Trảm, rút 1 lá.' },
  BINH_SAN: { id: 'BINH_SAN', name: 'Bình Sạn', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá trang bị để hủy 1 lá bài trong vùng chơi của 1 mục tiêu, sau đó, rút 1 lá.' },
  CAT_CU: { id: 'CAT_CU', name: 'Cát Cứ', type: 'TRIGGERED', description: 'Mỗi khi người khác sử dụng cẩm nang không trì hoãn và đơn mục tiêu, bạn rút 1 lá bài.' },
  CO_THU: { id: 'CO_THU', name: 'Cố Thủ', type: 'PASSIVE', description: 'Khi bạn có trang bị trên ô Áo Giáp, khoảng cách phòng thủ của bạn đối với tất cả người chơi khác +2.' },
  HOI_HO: { id: 'HOI_HO', name: 'Hồi Hồ', type: 'PASSIVE', description: 'Nếu trong lượt của mình bạn không sử dụng lá Trảm nào, sát thương đầu tiên bạn nhận cho tới lượt kế tiếp của bạn được giảm đi 1 điểm.' },
  PHONG_DUYEN: { id: 'PHONG_DUYEN', name: 'Phòng Duyện', type: 'TRIGGERED', description: 'Nếu đang mất máu, cuối lượt bạn lật xem 6 lá trên cùng và chọn lấy những lá khác màu nhau.' },
  LIET_CHIEN: { id: 'LIET_CHIEN', name: 'Liệt Chiến', type: 'TRIGGERED', description: 'Khi tham gia vào lá Huyết Chiến, nếu bạn là người chiến thắng, hồi 1 Máu và rút 2 lá. Nếu không thắng, rút 3 lá.' },
  TAY_PHU: { id: 'TAY_PHU', name: 'Tây Phu', type: 'ACTIVE', description: '1 lần mỗi lượt, bạn có thể dùng 1 lá trên tay để xem như sử dụng 1 lá Cẩm Nang Huyết Chiến nhắm vào mục tiêu bất kỳ.' },
  KIEP_BACH: {
    id: 'KIEP_BACH',
    name: 'Kiếp Bách',
    type: 'TRIGGERED',
    description: 'Sau khi bạn gây sát thương cho người khác, bạn có thể rút 1 lá bài.'
  },
  DAN_TRAN: {
    id: 'DAN_TRAN',
    name: 'Dẫn Trận',
    type: 'PASSIVE',
    description: 'Khoảng cách từ bạn đến người khác -1.'
  },
  THAN_TOAN: {
    id: 'THAN_TOAN',
    name: 'Thần Toán',
    type: 'TRIGGERED',
    description: 'Khi một lá bài phán xét sắp có hiệu lực, bạn có thể xem và thay thế nó bằng 1 lá bài trên tay.'
  },
  THAN_TOC: {
    id: 'THAN_TOC',
    name: 'Thần Tốc',
    type: 'ACTIVE',
    description: 'Bạn có thể bỏ qua giai đoạn Phán xét và Rút bài để coi như đã đánh ra 1 lá [Trảm] (không tính vào giới hạn lượt).'
  },
  THIEU_NIEN: {
    id: 'THIEU_NIEN',
    name: 'Thiếu Niên',
    type: 'TRIGGERED',
    description: 'Khi bạn nhận sát thương, nếu số lá bài trên tay bạn ít hơn máu tối đa, bạn rút thêm 1 lá.'
  },
  BINH_NGO: {
    id: 'BINH_NGO',
    name: 'Bình Ngô',
    type: 'ACTIVE',
    description: 'Giai đoạn ra bài, bạn có thể bỏ 2 lá Cẩm Nang trên tay để chỉ định 1 người chơi phải bỏ toàn bộ bài trên tay. Lượt dùng Bình Ngô thì không dùng Tâm Công và ngược lại.'
  },
  THAN_CO: {
    id: 'THAN_CO',
    name: 'Thần Cơ',
    type: 'TRIGGERED',
    description: 'Khi bạn đánh ra lá bài Cẩm nang tức thời, bạn có thể rút 1 lá bài.'
  },
  TE_GIANG: {
    id: 'TE_GIANG',
    name: 'Tế Giang',
    type: 'PASSIVE',
    description: 'Khi dùng Trảm nhắm vào mục tiêu không trang bị lá Chiến Mã, Tầm đánh của bạn tính là không giới hạn khoảng cách.'
  },
  UU_THIEP: {
    id: 'UU_THIEP',
    name: 'Ưu Thiếp',
    type: 'TRIGGERED',
    description: 'Khi bạn sử dụng Trảm, có thể cướp 1 lá của mục tiêu trước khi nó có tác dụng.'
  },
  CO_LAU: {
    id: 'CO_LAU',
    name: 'Cờ Lau',
    type: 'TRIGGERED',
    description: 'Đầu lượt chọn thế cho bạn và tối đa 2 người bạn do bạn chọn tới đầu lượt sau, không lặp thế trước. Công: Trảm của nhóm bạn bị Đỡ, người đánh bỏ 1 lá bắt Đỡ thêm 1 lần. Thủ: tối đa 1 lần/vòng cả nhóm, người trong nhóm sắp nhận sát thương Trảm giảm 1, phải bỏ 1 lá nếu có. Mưu: mỗi người trong nhóm 1 lần/lượt đổi 1 lá tay với lá trên cùng chồng bỏ.'
  },
  VAN_THANG: {
    id: 'VAN_THANG',
    name: 'Vạn Thắng',
    type: 'TRIGGERED',
    description: 'Khi bạn tiêu diệt thành công 1 người, bạn rút 2 lá. Nếu đó là một trong 12 Sứ Quân, bạn hồi 1 máu.'
  },
  TRU_QUAN: {
    id: 'TRU_QUAN',
    name: 'Trữ Quân',
    type: 'OPTIONAL',
    description: 'Đầu Giai đoạn Rút bài, bạn có thể tự giảm 1 Máu để được rút thêm 4 lá bài.'
  },
  COT_KINH: {
    id: 'COT_KINH',
    name: 'Cột Kinh',
    type: 'OPTIONAL',
    description: 'Mỗi khi máu của bạn giảm vì bất cứ lý do gì, bạn có thể chọn 1 người chơi khác; người đó phải bỏ 1 lá bài trên tay.'
  },
  TRUNG_TIET: {
    id: 'TRUNG_TIET',
    name: 'Trung Tiết',
    type: 'TRIGGERED',
    description: 'Khi có người vào trạng thái Cận Tử mà không phải bạn, bạn rút 3 lá bài, nếu người Cận Tử sống sót, bạn rút thêm 1 lá.'
  },
  CAN_VE: {
    id: 'CAN_VE',
    name: 'Cận Vệ',
    type: 'OPTIONAL',
    description: 'Khi có người bị tấn công bởi Trảm, bạn có thể rút 2 lá bài, nếu bạn làm vậy, mục tiêu bị Trảm thay đổi thành bạn.'
  },
  THU_PHUC: {
    id: 'THU_PHUC',
    name: 'Thu Phục',
    type: 'OPTIONAL',
    description: 'Hai lần mỗi lượt, Khi bạn sử dụng lá bài Cẩm Nang thành công, bạn có thể chỉ định 1 người chơi có số Máu không ít hơn bạn phải đưa cho bạn 1 lá bài ngẫu nhiên trên tay.'
  },
  DINH_QUOC: { id: 'DINH_QUOC', name: 'Định Quốc', type: 'TRIGGERED', description: 'Giác tỉnh: sau khi dùng đủ Công, Thủ, Mưu trong ba lượt khác nhau, giảm 1 máu tối đa; 1 lần/vòng đổi thế Cờ Lau ngay khi đồng minh sắp nhận sát thương hoặc Trảm của đội bị Đỡ. Khi đồng đội hấp hối, có thể mất 1 máu chuyển tối đa 3 lá cho họ, có Bánh Chưng thì họ hồi về 1 máu.' },
  TAN_TRUNG: {
    id: 'TAN_TRUNG',
    name: 'Tận Trung',
    type: 'TRIGGERED',
    description: 'Tối đa 3 lần 1 lượt, sau khi bạn Huyết Chiến xong, bạn rút 2 lá bài.'
  },
  BAO_LAM: {
    id: 'BAO_LAM',
    name: 'Bao Lăm',
    type: 'TRIGGERED',
    description: 'Mỗi khi có người hồi máu, bạn rút 1 lá cho mỗi máu được hồi.'
  },
  TRAN_THU: {
    id: 'TRAN_THU',
    name: 'Trấn Thủ',
    type: 'OPTIONAL',
    description: 'Khi bạn bị đánh bởi Trảm, bạn có thể bỏ 1 lá bài trang bị để xem như vừa ra 1 lá Đỡ.'
  },
  PHA_TONG: {
    id: 'PHA_TONG',
    name: 'Phá Tống',
    type: 'OPTIONAL',
    description: 'Khi đánh ra lá Trảm, bạn có thể bỏ thêm 1 lá bài ít điểm hơn trên tay để đòn Trảm đó không thể bị đối phương dùng Đỡ triệt tiêu.'
  },
  THAN_CHINH_LE_HOAN: {
    id: 'THAN_CHINH_LE_HOAN',
    name: 'Thân Chinh',
    type: 'TRIGGERED',
    description: 'Khi bạn gây sát thương lên mục tiêu không trang bị Áo Giáp hoặc Ngựa +, họ phải chọn giữa việc chịu thêm 1 điểm sát thương hoặc đưa cho bạn 1 lá bài trên tay.'
  },
  TRAO_BAO: {
    id: 'TRAO_BAO',
    name: 'Trao Bào',
    type: 'ACTIVE',
    description: 'Trong Giai đoạn Ra bài, bạn có thể chuyển 1 lá bài trang bị từ tay hoặc vùng trang bị của mình cho người chơi khác, người đó có thể chọn có muốn đeo nó ngay hay không. Sau đó, người đó hồi 1 Máu và bạn được rút 2 lá.'
  },
  NHIEP_CHINH: {
    id: 'NHIEP_CHINH',
    name: 'Nhiếp Chính',
    type: 'OPTIONAL',
    description: 'Khi một người khác nhận sát thương, bạn có thể chọn 1 người khác để đấu điểm, nếu điểm của bạn không thấp hơn đối phương, bạn được chọn 1 người đang mất máu hồi 1 máu.'
  },
  BAO_NO: {
    id: 'BAO_NO',
    name: 'Bạo Nộ',
    type: 'ACTIVE',
    description: 'Bạn có thể sử dụng lá Miếng Trầu không giới hạn số lần trong một lượt, sát thương được cộng dồn; cuối lượt nếu không gây sát thương cho ai và số máu của bạn là một trong những người nhiều máu nhất, bạn tự mất 1 Máu và rút 2 lá.'
  },
  NGOA_TRIEU: {
    id: 'NGOA_TRIEU',
    name: 'Ngọa Triều',
    type: 'PASSIVE',
    description: 'Khi bạn ở mức 1 Máu, bạn không thể bị chỉ định bởi các lá Cẩm Nang thông thường không gây sát thương.'
  },
  PHO_TA: {
    id: 'PHO_TA',
    name: 'Phò Tá',
    type: 'OPTIONAL',
    description: 'Trong Giai đoạn Rút bài, bạn có thể cho 1 người chơi khác rút bài, thay vì bản thân. Nếu làm vậy, bạn được rút 1 lá bài.'
  },
  MUU_DINH: {
    id: 'MUU_DINH',
    name: 'Mưu Định',
    type: 'ACTIVE',
    description: 'Giới hạn 1 lần mỗi lượt, bạn có thể xem trước 2 lá bài đầu xấp rút và trao 1 lá cho một người, lá còn lại trả lại đầu xấp rút.'
  },
  DOI_DO: {
    id: 'DOI_DO',
    name: 'Dời Đô',
    type: 'ACTIVE',
    description: 'Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể bỏ toàn bộ bài trên tay để rút lại số lượng lá bài tương đương +1 lá từ xấp rút. Sau đó, bạn có thể chọn tối đa 4 người, họ được rút 1 lá bài.'
  },
  THAI_BINH_LY_CONG_UAN: {
    id: 'THAI_BINH_LY_CONG_UAN',
    name: 'Thái Bình',
    type: 'TRIGGERED',
    description: 'Đầu Giai đoạn Rút bài của bạn, nếu trên bàn không có người chơi nào mất từ 2 Máu trở lên, bạn được rút thêm 2 lá bài và giới hạn trữ bài được tăng thêm 2 lá.'
  },
  THAN_CHINH_LY_PHAT_MA: {
    id: 'THAN_CHINH_LY_PHAT_MA',
    name: 'Ngự Giá',
    type: 'TRIGGERED',
    description: 'Khi bạn lần đầu dùng Trảm gây sát thương thành công cho mục tiêu trong lượt, bạn được quyền đánh thêm 1 lá Trảm nữa trong lượt đó. Và bạn có thể dùng bất cứ lá gì trên tay như lá Trảm thường.'
  },
  THO_BINH: {
    id: 'THO_BINH',
    name: 'Thổ Binh',
    type: 'PASSIVE',
    description: 'Khi tấn công mục tiêu ở Khoảng cách <=2, đòn Trảm của bạn không thể bị vô hiệu hóa bởi các lá Đỡ có giá trị từ 0->5.'
  },
  SON_CHIEN: {
    id: 'SON_CHIEN',
    name: 'Sơn Chiến',
    type: 'ACTIVE',
    description: 'Bạn có thể sử dụng bất cứ lá Trang Bị nào như Trảm Hỏa.'
  },
  DONG_PHUC: {
    id: 'DONG_PHUC',
    name: 'Động Phục',
    type: 'TRIGGERED',
    description: 'Mỗi khi bạn chịu sát thương, bạn rút 2 lá bài, nếu không có lá cơ bản trong đó, bạn rút thêm 1 lá.'
  },
  TIEN_THOAI: {
    id: 'TIEN_THOAI',
    name: 'Tiến Thoái',
    type: 'PASSIVE',
    description: 'Bạn có thể dùng lá Trảm như lá Đỡ và dùng lá Đỡ như lá Trảm.'
  },
  NAM_QUOC_SON_HA: {
    id: 'NAM_QUOC_SON_HA',
    name: 'Nam Quốc Sơn Hà',
    type: 'OPTIONAL',
    description: 'Khi bạn gây sát thương, bạn có thể chọn tùy ý số lượng người chơi khác, họ tăng 1 tầm đánh trong vòng 1 lượt; hiệu ứng này không cộng dồn (tối đa +1) và không áp dụng cho bản thân.'
  },
  PHAT_CHAM: {
    id: 'PHAT_CHAM',
    name: 'Phạt Chăm',
    type: 'TRIGGERED',
    description: 'Một lần mỗi lượt, nếu bạn gây ít nhất 2 sát thương trong giai đoạn ra bài, bạn được hồi 1 Máu.'
  },
  CUONG_KY: {
    id: 'CUONG_KY',
    name: 'Cương Kỷ',
    type: 'TRIGGERED',
    description: 'Đầu lượt, bạn được rút thêm 1 lá, nếu lá đó có giá trị từ 0-5, bạn rút thêm 1 lá trong giai đoạn rút bài. Nếu bạn đang trang bị cả Áo Giáp và Vũ Khí, cuối lượt, bạn được rút 1 lá.'
  },
  BON_PHAN: {
    id: 'BON_PHAN',
    name: 'Bổn Phận',
    type: 'TRIGGERED',
    description: 'Cuối lượt, bạn có thể trao 1 lá cho người chơi khác, sau đó lật 1 lá trên cùng bộ bài, nếu nó lớn hơn 5, bạn rút 3 lá bài, nếu nhỏ hơn 3 bạn hồi 1 máu (nếu có thể).'
  },
  HOI_NGHI: { id: 'HOI_NGHI', name: 'Hội Nghị', type: 'TRIGGERED', description: 'Khi bạn hoặc người chơi khác sử dụng lá Mở Kho Cứu Tế, bạn được chỉ định tùy ý số người, bạn và họ rút thêm 1 lá bài.' },
  DIEN_HONG: { id: 'DIEN_HONG', name: 'Diên Hồng', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá Cẩm Nang để tăng +1 sát thương cho đòn Trảm kế tiếp của một người khác bạn chỉ định. Sau đó, xem như bạn vừa sử dụng 1 lá Mở Kho Cứu Tế.' },
  THIEN_TAM: { id: 'THIEN_TAM', name: 'Thiền Tâm', type: 'TRIGGERED', description: 'Khi rơi vào trạng thái Cận Tử, bạn có thể bỏ 2 lá bài trên tay để tự hồi phục 1 Máu.' },
  TRUC_LAM: { id: 'TRUC_LAM', name: 'Trúc Lâm', type: 'TRIGGERED', description: 'Cuối lượt của bạn: 1. Nếu bài trên tay của bạn là một trong những người ít nhất trên sân, 2. Không có lá bài nào trên tay gây được sát thương, 3. Không đeo vũ khí và chiến mã, cứ mỗi mục thỏa mãn, bạn rút 1 lá bài.' },
  HICH_TUONG: { id: 'HICH_TUONG', name: 'Hịch Tướng', type: 'ACTIVE', description: 'Một lần trong lượt của bạn, mỗi người chơi, kể cả bạn, có thể bỏ tùy ý số lá Trảm. Bạn rút 1 lá cho mỗi lá Trảm được bỏ, tối đa 2 lá. Mỗi người khác rút 1 lá cho mỗi lá Trảm thuộc tính chính họ bỏ.' },
  VAN_KIEP: { id: 'VAN_KIEP', name: 'Vạn Kiếp', type: 'PASSIVE', description: 'Đòn Trảm của bạn đánh ra có thể chỉ định tối đa 2 mục tiêu cùng lúc nếu bạn có trang bị Vũ Khí.' },
  THAI_BINH_TRAN_QUANG_KHAI: { id: 'THAI_BINH_TRAN_QUANG_KHAI', name: 'Tu Lực', type: 'TRIGGERED', description: 'Cuối lượt của bạn, nếu bạn không sử dụng bất kỳ lá Trảm nào trong lượt đó, bạn có thể lấy 1 lá Áo Giáp hoặc Chiến Mã từ xấp bài bỏ gắn trực tiếp vào vùng trang bị của mình.' },
  THUONG_TUONG: { id: 'THUONG_TUONG', name: 'Thượng Tướng', type: 'PASSIVE', description: 'Khi bạn có cả Ngựa Công và Ngựa Thủ, tầm đánh của bạn là vô hạn và Trảm của bạn không thể Đỡ.' },
  DONG_HOA: { id: 'DONG_HOA', name: 'Đồng Hóa', type: 'TRIGGERED', description: 'Khi trở thành mục tiêu của Huyết Chiến hoặc Đột Kích Trộm Lương, bạn có thể đổi 1 lá bài trên tay của mình với 1 lá bài ngẫu nhiên trên tay kẻ phát động trước khi giải quyết hiệu ứng, sau đó rút 1 lá.' },
  BON_TOC: { id: 'BON_TOC', name: 'Bổn Tộc', type: 'ACTIVE', description: 'Trong mỗi giai đoạn ra bài của bạn, giới hạn 1 lần. Bạn có thể xem bài trên tay một người khác trong tầm ngựa 1 và lấy 1 lá. Nếu lấy Bánh Chưng, bạn phải trả họ 3 lá trên tay. Nếu có ít hơn 3 lá, bạn đưa toàn bộ bài trên tay.' },
  PHA_CUONG_DICH: { id: 'PHA_CUONG_DICH', name: 'Phá Cường Địch', type: 'TRIGGERED', description: 'Trong lượt, nếu vùng trang bị của bạn chưa gắn Vũ Khí, đòn Trảm đầu tiên bạn đánh ra sẽ gây thêm +1 sát thương nếu trúng đích.' },
  CAM_LAC: { id: 'CAM_LAC', name: 'Cam Lạc', type: 'TRIGGERED', description: 'Mỗi khi bạn sử dụng hoặc mất một lá bài màu vàng, bạn rút 1 lá. Nếu lá vừa rút là Trang bị, bạn rút thêm 1 lá.' },
  BAO_QUOC: { id: 'BAO_QUOC', name: 'Bảo Quốc', type: 'TRIGGERED', description: 'Mỗi khi có người bị hạ gục, bạn phải chọn một người còn sống. Người đó bỏ toàn bộ bài trên tay, trong vùng phán xét và vùng trang bị, rồi hồi 1 máu. Nếu người bị hạ gục là bạn, người được chọn không hồi máu.' },
  QUY_NAM: { id: 'QUY_NAM', name: 'Quỷ Nam', type: 'PASSIVE', description: 'Sát thương bạn gây ra bằng đòn Trảm không thể bị giảm trừ.' },
  DOAT_LUONG: { id: 'DOAT_LUONG', name: 'Đoạt Lương', type: 'TRIGGERED', description: 'Khi bạn sử dụng thành công lá Cắt Đường Lương lên mục tiêu bất kỳ, bạn lập tức được rút 2 lá bài từ xấp rút.' },
  VAN_DON: { id: 'VAN_DON', name: 'Vân Đồn', type: 'TRIGGERED', description: 'Địch đã mua Than mà sau đó nhận thêm bài ngoài rút bài thường, hồi máu hoặc đeo trang bị mới, đặt Thuyền Lương lên địch đó, tối đa 2 địch cùng lúc. Đầu lượt người có Thuyền Lương, họ bỏ 1 lá và 1 trang bị nếu có để gỡ dấu, hoặc giữ dấu thì lượt này không nhận bài ngoài rút bài thường, không hồi máu và không đeo trang bị mới.' },
  PHUC_KICH: { id: 'PHUC_KICH', name: 'Phục Kích', type: 'ACTIVE', description: 'Mỗi lượt 1 lần, bạn có thể dùng bất kỳ lá bài màu Đen nào trên tay như một lá Cẩm Nang Đột Kích Trộm Lương.' },
  DAN_PHU: { id: 'DAN_PHU', name: 'Đan Phụ', type: 'TRIGGERED', description: 'Khi bạn đâm Trảm thành công sau khi sử dụng Đột Kích Trộm Lương trong cùng 1 lượt, đòn Trảm đó gây thêm +1 sát thương.' },
  THAU_THUY: { id: 'THAU_THUY', name: 'Thấu Thủy', type: 'PASSIVE', description: 'Bạn miễn nhiễm hoàn toàn với sát thương từ lá Bãi Cọc Bạch Đằng. Bạn có thể dùng bất kỳ lá Trảm nào như một lá Trảm - Thủy.' },
  TRUC_THUYEN: { id: 'TRUC_THUYEN', name: 'Trực Thuyền', type: 'TRIGGERED', description: 'Mỗi khi đánh ra lá Trảm - Thủy trúng đích, bạn có thể phá hủy 1 lá trang bị của nạn nhân.' },
  NGU_TUONG: { id: 'NGU_TUONG', name: 'Ngự Tượng', type: 'PASSIVE', description: 'Khoảng cách phòng thủ của bạn +1; nếu đang mang Voi Chiến Đại Việt thì +2.' },
  HONG_HOC: { id: 'HONG_HOC', name: 'Hồng Hộc', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi đồng minh bị Trảm chỉ định, bạn có thể bỏ 1 lá Đen để chuyển mục tiêu sang bạn. Nếu đòn Trảm không gây sát thương cho bạn, đồng minh rút 1 lá.' },
  THUYET_KHACH: { id: 'THUYET_KHACH', name: 'Thuyết Khách', type: 'OPTIONAL', description: 'Khi trở thành mục tiêu của đòn Trảm, bạn có thể bỏ 1 lá Cẩm Nang trên tay để vô hiệu hóa hoàn toàn đòn đánh đó.' },
  SAT_THAT: { id: 'SAT_THAT', name: 'Mật Dấu', type: 'ACTIVE', description: '1 lần mỗi vòng, bỏ 1 lá, xem bài tay 1 địch rồi bí mật đánh dấu 1 lá. Nếu trước đầu lượt sau của bạn địch dùng hoặc bỏ lá bị đánh dấu, bạn rút 2 lá.' },
  TRANG_KHI: { id: 'TRANG_KHI', name: 'Tráng Khí', type: 'TRIGGERED', description: 'Khi bạn đánh ra lá Trảm, nếu mục tiêu dùng lá Đỡ để triệt tiêu đòn đánh, bạn rút 1 lá.' },
  THIEN_BINH: { id: 'THIEN_BINH', name: 'Thiên Binh', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt lá trên cùng của chồng bài úp xuống làm Hình Nộm, tối đa 2. Khi bị Trảm, có thể lật 1 Hình Nộm: Đỏ hủy đòn Trảm, Đen Hình Nộm vỡ và đòn Trảm tiếp tục.' },
  THAC_BINH: { id: 'THAC_BINH', name: 'Thác Binh', type: 'TRIGGERED', description: 'Mỗi khi bạn nhận sát thương, xem 2 lá trên cùng của xấp bài rút, lấy 1 lá vào tay và đặt lá còn lại xuống đáy xấp bài.' },
  LAN_TRAI: { id: 'LAN_TRAI', name: 'Lẫn Trại', type: 'ACTIVE', description: 'Bỏ 1 lá, chọn 1 địch đến đầu lượt sau: khoảng cách hai chiều tính là 1, địch không thể Diệu Kế Phá Mưu bài của bạn, nhưng bạn chỉ có thể gây sát thương cho địch đó. Nếu bạn còn sống khi hết hiệu ứng, rút 1 lá.' },
  TIEP_LO: { id: 'TIEP_LO', name: 'Tiệp Lộ', type: 'OPTIONAL', description: 'Khi bạn sử dụng lá Giặc Tới, bạn có thể chỉ định tối đa 2 người chơi khác không phải chịu ảnh hưởng của lá bài này.' },
  HAM_TU: { id: 'HAM_TU', name: 'Hàm Tử', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt 1 lá Trảm úp xuống làm Phục Binh, tối đa 1. Khi địch trong khoảng cách 2 dùng trang bị hoặc Cẩm Nang không nhắm vào bạn, có thể lật Phục Binh dùng như Trảm nhắm địch đó, không tính giới hạn Trảm.' },
  CUONG_TRUC: { id: 'CUONG_TRUC', name: 'Cương Trực', type: 'PASSIVE', description: 'Đối phương không thể sử dụng lá Diệu Kế Phá Mưu để vô hiệu hóa các lá Cẩm Nang do bạn đánh ra.' },
  DU_CHAN: { id: 'DU_CHAN', name: 'Dự Chấn', type: 'ACTIVE', description: '1 lần mỗi lượt, đoán màu lá trên cùng chồng bài trong bốn màu Đỏ, Đen, Cam, Xanh Dương. Đoán đúng rút 2 lá; đoán sai đưa lá đó xuống đáy chồng bài.' },
  THAT_TRAM: { id: 'THAT_TRAM', name: 'Thất Trảm', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, giới hạn 2 lần, bỏ 1 lá số 7 hoặc 2 lá cùng màu dùng như Trảm không giới hạn khoảng cách. Trảm này bị Đỡ thì phá 1 trang bị của mục tiêu.' },
  TRUYEN_DAO: { id: 'TRUYEN_DAO', name: 'Truyền Đạo', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt 1 lá trên tay úp xuống trước đồng minh làm Sách, tối đa 1. Khi đồng minh cần Đỡ, có thể lật Sách dùng như Đỡ; nếu Sách vốn không phải Đỡ, sau đó đồng minh bỏ 1 lá trên tay.' },
  BACH_DANG_PHU: { id: 'BACH_DANG_PHU', name: 'Bạch Đằng Phú', type: 'TRIGGERED', description: 'Khi bạn sử dụng lá Cẩm Nang Dụng Binh Như Thần, bạn được rút 3 lá bài thay vì 2 lá bài từ xấp rút.' },
  KHAC_BIA: { id: 'KHAC_BIA', name: 'Khắc Bia', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi một lá Cẩm Nang vào chồng bỏ, có thể đặt lá đó úp xuống làm Bia, tối đa 2. Giai đoạn ra bài, bỏ 1 Bia để dùng Bia còn lại như lá Cẩm Nang gốc.' },
  LUONG_QUOC: { id: 'LUONG_QUOC', name: 'Lưỡng Quốc', type: 'PASSIVE', description: 'Giới hạn trữ bài của bạn luôn bằng 1 + (máu tối đa chia 100, làm tròn xuống) + 1 lá, tính theo máu tối đa thay vì máu hiện tại.' },
  DOI_NAN: { id: 'DOI_NAN', name: 'Đối Nan', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi bị Trảm hoặc Cẩm Nang đơn mục tiêu nhắm vào, bỏ 1 lá. Người sử dụng phải bỏ 1 lá cùng màu với lá bạn vừa bỏ; nếu không, lá nhắm vào bạn bị vô hiệu.' },
  SU_GIA: { id: 'SU_GIA', name: 'Sứ Giả', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, bạn có thể đưa 1 lá bài trên tay cho một người chơi khác để lấy 1 lá trang bị từ vùng trang bị của họ đưa về tay mình, sau đó rút 1 lá.' },
  CHIEU_DU: { id: 'CHIEU_DU', name: 'Chiêu Dụ', type: 'ACTIVE', description: 'Giai đoạn ra bài, bỏ 1 lá, chọn 1 địch đến đầu lượt sau của bạn. Nếu địch không gây sát thương, địch rút 1 lá khi hết hiệu ứng. Nếu địch gây sát thương, địch bỏ 2 lá trên tay hoặc 1 trang bị. Mỗi lượt chỉ dùng 1 lần.' },
  NHIEP_CHINH_Y_LAN: { id: 'NHIEP_CHINH_Y_LAN', name: 'Thùy Liêm', type: 'ACTIVE', description: 'Giai đoạn rút bài, bạn rút thêm 1 lá. Trong lượt của bạn, bạn có thể tặng 1 lá bài trên tay cho một người chơi khác.' },
  KHUYEN_NONG: { id: 'KHUYEN_NONG', name: 'Khuyến Nông', type: 'PASSIVE', description: 'Giới hạn trữ bài của bạn +1.' },
  BAO_THU: { id: 'BAO_THU', name: 'Bảo Thủ', type: 'PASSIVE', description: 'Bạn miễn nhiễm hoàn toàn với hiệu ứng giam cầm của Cẩm Nang Trì Hoãn Trầm Ảo Sa Bẫy.' },
  LAP_QUAN: { id: 'LAP_QUAN', name: 'Lập Quân', type: 'ACTIVE', description: '1 lần mỗi vòng, đưa 1 lá cho 1 người và đặt dấu Tân Quân lên họ đến đầu lượt sau của bạn. Lần đầu họ gây sát thương, bạn rút 1 lá; lần đầu họ nhận sát thương, bạn bỏ 1 lá.' },
  TRUC_CHIEN: { id: 'TRUC_CHIEN', name: 'Trực Chiến', type: 'PASSIVE', description: 'Khi bạn đánh Trảm, đối phương phải dùng lá Đỡ từ 5 trở lên mới triệt tiêu được đòn đánh.' },
  DO_BAN: { id: 'DO_BAN', name: 'Đồ Bàn', type: 'OPTIONAL', description: '1 lần mỗi lượt, khi Trảm của bạn bị Đỡ, bạn có thể bỏ 1 lá để đánh thêm 1 Trảm vào cùng mục tiêu, không tính giới hạn Trảm. Nếu đòn thứ hai cũng bị Đỡ, bạn mất 1 Máu.' },
  HOA_PHAO: { id: 'HOA_PHAO', name: 'Hỏa Pháo', type: 'TRIGGERED', description: 'Khi Trảm Hỏa của bạn gây sát thương thành công, mục tiêu bỏ thêm 1 lá trên tay hoặc nhận thêm 1 sát thương thường.' },
  MAT_HIEU: { id: 'MAT_HIEU', name: 'Mật Hiệu', type: 'ACTIVE', description: '1 lần mỗi vòng, đặt 1 lá úp dưới 1 người trong khoảng cách 2. Đầu lượt sau của bạn, chọn phát hiệu hoặc hoãn thêm 1 vòng. Khi phát hiệu, lật lá: Đen gây 1 sát thương không thể Đỡ, Đỏ mục tiêu rút 1 lá. Mục tiêu có thể bỏ 1 trang bị để gỡ Mật Hiệu.' },
  UNG_BINH: { id: 'UNG_BINH', name: 'Úng Binh', type: 'TRIGGERED', description: 'Khi người cùng thế lực nhận sát thương từ người khác, bạn rút ngay 1 lá.' },
  GIAU_VANG: { id: 'GIAU_VANG', name: 'Giấu Vàng', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt tối đa 2 lá úp làm Mâm Vàng. Khi bị gây sát thương, lật 1 Mâm: nếu là trang bị, lập tức trang bị và giảm 1 sát thương; nếu không phải, kẻ gây sát thương lấy lá đó vào tay.' },
  CHAN_GIAP: { id: 'CHAN_GIAP', name: 'Chấn Giáp', type: 'TRIGGERED', description: 'Mỗi khi bạn lắp một lá Áo Giáp, bạn rút ngay 3 lá.' },
  TRUYEN_NGHE: { id: 'TRUYEN_NGHE', name: 'Truyền Nghệ', type: 'ACTIVE', description: '1 lần mỗi vòng, chọn đồng minh và thế Công hoặc Thủ đến hết lượt kế tiếp của họ. Công: Trảm đầu tiên +1 tầm. Thủ: lần đầu dùng Đỡ, rút 1 lá. Bạn vẫn dùng Trảm bình thường trong lượt này.' },
  CAI_CHE: { id: 'CAI_CHE', name: 'Cải Chế', type: 'ACTIVE', description: 'Giai đoạn ra bài, 1 lần mỗi lượt, bỏ 1 lá trên tay để lấy 1 lá Trảm hoặc Đỡ từ xấp bỏ vào tay.' },
  TAY_DO: { id: 'TAY_DO', name: 'Tây Đô', type: 'ACTIVE', description: '1 lần mỗi vòng, bỏ 1 lá để đổi vị trí tính khoảng cách với 1 người khác đến đầu lượt sau của bạn. Thứ tự lượt không đổi.' },
  TIEN_GIAY: { id: 'TIEN_GIAY', name: 'Tiền Giấy', type: 'PASSIVE', description: 'Giai đoạn bỏ bài, các lá bạn phải bỏ có thể trao cho người khác tùy ý thay vì vào xấp bỏ.' },
  KHAI_HOANG: { id: 'KHAI_HOANG', name: 'Khai Hoang', type: 'ACTIVE', description: '1 lần mỗi lượt, đặt 1 lá úp trước 1 người làm Đất Mới, mỗi người tối đa 1. Nếu đến đầu lượt sau của bạn họ chưa nhận sát thương, bỏ Đất Mới và họ rút 2 lá. Nếu họ nhận sát thương trước đó, Đất Mới bị phá.' },
  THAN_CO: { id: 'THAN_CO', name: 'Thần Cơ', type: 'ACTIVE', description: 'Bạn có thể dùng bất kỳ lá Đen nào như vũ khí Súng Thần Công Hồ Triều hoặc như Trảm Hỏa.' },
  MONG_LUC: { id: 'MONG_LUC', name: 'Mộng Lục', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi người khác bỏ bài, lấy 1 lá trong số đó úp làm Trang Sách, tối đa 3. Trong lượt của bạn, lật 2 Trang Sách: cùng màu rút 2 lá; khác màu bỏ cả hai và rút 1 lá.' },
  PHUC_HUNG: { id: 'PHUC_HUNG', name: 'Phục Hưng', type: 'TRIGGERED', description: 'Đầu giai đoạn rút bài, nếu Máu của bạn từ 2 trở xuống, rút thêm 1 lá.' },
  TRONG_TRAN: { id: 'TRONG_TRAN', name: 'Trống Trận', type: 'TRIGGERED', description: 'Mỗi khi đồng minh dùng Trảm, bạn nhận 1 Nhịp, tối đa 3. Đủ 3 Nhịp, tiêu hết để 1 đồng minh rút 1 lá. Bạn nhận sát thương thì mất 1 Nhịp.' },
  KE_NGHIEP: { id: 'KE_NGHIEP', name: 'Kế Nghiệp', type: 'TRIGGERED', description: 'Khi đồng minh cùng thế lực bị hạ gục, bạn thu toàn bộ bài trên tay và trang bị còn lại của người đó vào tay.' },
  ANH_LINH: { id: 'ANH_LINH', name: 'Anh Linh', type: 'TRIGGERED', description: 'Khi bạn chết, đặt toàn bộ bài trên tay úp làm Di Chiếu. Đầu lượt mỗi đồng minh, họ có thể lấy 1 lá Di Chiếu; người lấy lá cuối cùng hồi 1 Máu.' },
  MAI_KIEM: { id: 'MAI_KIEM', name: 'Mài Kiếm', type: 'ACTIVE', description: 'Bạn có thể dùng lá Miếng Trầu như một lá Trảm Thường; đòn Trảm này không thể bị triệt tiêu bởi lá Đỡ; sau khi dùng, rút 2 lá.' },
  DA_TAP: { id: 'DA_TAP', name: 'Dạ Tập', type: 'ACTIVE', description: '1 lần mỗi lượt, bỏ 1 Cẩm Nang, bí mật đặt dấu Lửa lên 1 trang bị của địch trong khoảng cách 3. Đầu lượt sau của bạn, trang bị đó bị đốt bỏ; chủ trang bị có thể bỏ 2 lá tay để dập lửa giữ trang bị. Mỗi địch tối đa 1 dấu Lửa.' },
  TRAN_PHAP: { id: 'TRAN_PHAP', name: 'Trận Pháp', type: 'PASSIVE', description: 'Khi bạn sử dụng lá Cẩm Nang Vườn Không Nhà Trống, bạn có thể chọn đồng thời 2 mục tiêu thay vì 1.' },
  VAY_THANH: { id: 'VAY_THANH', name: 'Vây Thành', type: 'ACTIVE', description: '1 lần mỗi lượt, bỏ 1 lá đặt dấu Vây lên 1 địch, tối đa 3 dấu/người. Mỗi dấu Vây khiến giới hạn trữ bài của họ -1 và khoảng cách từ đồng minh của bạn tới họ -1 (tối thiểu 1). Địch gây sát thương cho bạn thì gỡ hết dấu Vây của mình.' },
  THUY_BINH: { id: 'THUY_BINH', name: 'Thủy Binh', type: 'PASSIVE', description: 'Bạn có thể dùng bất kỳ lá bài Xanh Dương nào trên tay như một lá Đỡ.' },
  KHU_MAT: { id: 'KHU_MAT', name: 'Khu Mật', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt 1 lá úp làm Mật Lệnh, tối đa 1, và chọn 1 đồng minh (kể cả mình). Khi đồng minh đó bị Trảm chỉ định, có thể lật Mật Lệnh: nếu là Đỡ/Diệu Kế thì dùng như lá đó; nếu không, đồng minh rút 1 lá rồi bỏ Mật Lệnh. Chưa dùng thì đầu lượt sau thu về tay.' },
  KY_CHIEN: { id: 'KY_CHIEN', name: 'Kỵ Chiến', type: 'PASSIVE', description: 'Khoảng cách tấn công tính từ bạn tới tất cả người chơi khác luôn giảm 1 (nếu mang Ngựa Trắng Thuần Nông thì -2).' },
  MANG_GIAC: { id: 'MANG_GIAC', name: 'Mắng Giặc', type: 'LIMITED', description: '1 lần mỗi trận, khi sát thương của người khác khiến bạn hấp hối, trước khi xét cứu, nguồn sát thương phải chọn: bỏ toàn bộ bài tay, hoặc nhận 1 sát thương không thể Đỡ. Bạn vẫn xét cứu như thường sau đó.' },
  TRINH_TIET: { id: 'TRINH_TIET', name: 'Trinh Tiết', type: 'PASSIVE', description: 'Khi bạn là mục tiêu của lá Huyết Chiến, bạn có thể không ra lá Trảm mà không bị mất Máu; thay vào đó, kẻ phát động phải bỏ 1 lá bài trên tay.' },
  CAU_PHONG: { id: 'CAU_PHONG', name: 'Cầu Phong', type: 'ACTIVE', description: '1 lần mỗi lượt, đưa 1 lá úp cho 1 địch làm Quốc Thư. Địch chọn: nhận thư — lật lá, nếu là Cẩm Nang/trang bị thì họ giữ lá và bạn rút 2; nếu là bài cơ bản họ phải trả bạn 1 lá tay họ chọn. Từ chối thư — họ bỏ 1 lá tay và bạn thu Quốc Thư về.' },
  KHOI_NGHIA: { id: 'KHOI_NGHIA', name: 'Khởi Nghĩa', type: 'PASSIVE', description: 'Khi bạn trang bị Kiếm Thuận Thiên, mỗi đòn Trảm của bạn gây trúng đích sẽ gây thêm +1 sát thương. Đầu lượt, nếu trên tay hoặc trang bị chưa có Kiếm Thuận Thiên, nếu Kiếm Thuận Thiên nằm trên chồng bài rút hoặc bài bỏ, thu lấy nó.' },
  CHI_LINH: { id: 'CHI_LINH', name: 'Chí Linh', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi bạn sắp nhận sát thương và bài tay không quá 2, có thể rút lui: bỏ 1 lá, giảm sát thương đó 1, rồi rút 1 lá vào đầu lượt sau. Không dùng khi hấp hối.' },
  TAM_CONG: { id: 'TAM_CONG', name: 'Tâm Công', type: 'ACTIVE', description: '1 lần mỗi lượt, chọn 1 địch đặt dấu Dụ Hàng, tối đa 3 dấu/người. Đầu lượt của họ, với mỗi dấu họ chọn bỏ 1 lá tay hoặc giữ dấu. Đủ 3 dấu: họ phải giao bạn 1 trang bị hoặc 2 lá tay, rồi gỡ hết dấu. Lượt dùng Tâm Công thì không dùng Bình Ngô và ngược lại.' },
  LIEU_THAN: { id: 'LIEU_THAN', name: 'Liều Thân', type: 'OPTIONAL', description: 'Khi một đồng minh khác nhận sát thương chí tử, bạn có thể tự giảm 1 Máu của mình để gánh toàn bộ sát thương đó thay cho mục tiêu.' },
  AO_BAO: { id: 'AO_BAO', name: 'Áo Bào', type: 'LIMITED', description: '1 lần mỗi trận, khi 1 đồng minh khác sắp chết vì sát thương, bạn có thể khoác bào thay: chuyển toàn bộ sát thương chí tử đó sang bạn (bạn xét cứu như thường), đồng minh hồi 1 máu và rút 1 lá.' },
  THUY_KE: { id: 'THUY_KE', name: 'Thủy Kế', type: 'ACTIVE', description: 'Bạn có thể sử dụng bất kỳ lá bài Cam nào trên tay như một lá Cẩm Nang Giặc Tới, sau đó rút 2 lá bài.' },
  DIA_DAO: { id: 'DIA_DAO', name: 'Địa Đạo', type: 'ACTIVE', description: 'Giai đoạn ra bài, bỏ 1 lá đào Hầm dưới 1 người trong khoảng cách 2, tối đa 2 Hầm trên sân. Trảm của bạn nhắm người có Hầm bỏ qua khoảng cách và Giáp; sau khi Trảm đó kết thúc, Hầm sập. Người có Hầm có thể bỏ 1 Cẩm Nang trong lượt của họ để lấp Hầm.' },
  TRANG_TIET: { id: 'TRANG_TIET', name: 'Tráng Tiết', type: 'PASSIVE', description: 'Khi bạn đánh ra lá Trảm - Thủy, đòn đánh này bỏ qua hoàn toàn các hiệu ứng phòng vệ từ các lá Áo Giáp của mục tiêu.' },
  MA_YEN: { id: 'MA_YEN', name: 'Mã Yên', type: 'ACTIVE', description: '1 lần mỗi vòng, đặt 1 lá Trảm úp làm Phục Binh, tối đa 1. Khi địch dùng Trảm nhắm bạn hoặc đồng minh kề bạn, sau khi đòn đó kết thúc, có thể lật Phục Binh gây 1 sát thương cho địch đó nếu họ trong khoảng cách 2. Chưa kích hoạt thì đầu lượt sau thu về tay.' },
  THIET_KY: { id: 'THIET_KY', name: 'Thiết Kỵ', type: 'PASSIVE', description: 'Khi dùng Trảm, bỏ qua hiệu ứng tăng khoảng cách của Chiến Mã phòng thủ của mục tiêu.' },
  DO_GIA: { id: 'DO_GIA', name: 'Đỗ Gia', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi Trảm của đồng minh bị địch dùng Đỡ vô hiệu, nếu bạn có lá Trảm, có thể bỏ lá Trảm đó để tập hậu: địch phải dùng thêm 1 Đỡ nữa, không thì nhận 1 sát thương kỹ năng. Đòn tập hậu không hưởng vũ khí/Miếng Trầu và không kích hoạt lại Đỗ Gia.' },
  TRAN_TAY: { id: 'TRAN_TAY', name: 'Trấn Tây', type: 'PASSIVE', description: 'Khi vùng trang bị của bạn hoàn toàn trống, sát thương bạn nhận từ Trảm thường giảm 1 điểm.' },
  AN_BINH: { id: 'AN_BINH', name: 'Án Binh', type: 'TRIGGERED', description: 'Cuối lượt, nếu lượt này bạn không dùng Trảm, nhận 1 dấu Thế, tối đa 2. Khi dùng Trảm, có thể tiêu 2 dấu Thế: Trảm không thể bị Đỡ, sát thương vẫn là 1 và không cộng Miếng Trầu/vũ khí tăng sát thương. Bạn nhận sát thương thì mất 1 dấu Thế.' },
  DUNG_TUONG: { id: 'DUNG_TUONG', name: 'Dũng Tướng', type: 'ACTIVE', description: 'Bạn có thể sử dụng bất kỳ lá bài màu Đen nào trên tay như một lá Cẩm Nang Huyết Chiến.' },
  NGHIEM_HINH: { id: 'NGHIEM_HINH', name: 'Nghiêm Hình', type: 'ACTIVE', description: '1 lần mỗi lượt, bỏ 1 lá Đen, chọn 1 địch có bài tay và thẩm vấn: xem toàn bộ bài tay của họ, chọn 1 loại bài (cơ bản/Cẩm Nang/trang bị) bị niêm phong đến đầu lượt sau của bạn; họ không dùng được loại đó, trừ Đỡ/Diệu Kế khi bị nhắm. Nếu họ chỉ có 1 loại bài, họ có thể giao bạn 1 lá thay vì bị niêm phong.' },
  MAT_VU: { id: 'MAT_VU', name: 'Mật Vũ', type: 'OPTIONAL', description: 'Cuối lượt, bạn có thể đặt úp 1 lá bài trên tay; khi bị nhắm bởi Trảm, bạn có thể lật lá này tính như vừa đánh ra 1 lá Đỡ.' },
  DU_HANG: { id: 'DU_HANG', name: 'Dụ Hàng', type: 'ACTIVE', description: '1 lần mỗi lượt, đặt dấu Hàng lên 1 địch, tối đa 3 dấu/người. Đầu lượt của họ, họ có thể mở cửa thành: giao bạn 1 trang bị đang đeo hoặc bỏ 2 lá tay để gỡ hết dấu Hàng, rồi rút 1 lá. Nếu không, khoảng cách từ đồng minh tới họ giảm 1 cho mỗi dấu (tối thiểu 1). Đủ 2 dấu mà vẫn không mở thành, đầu lượt kế tiếp họ phải bỏ 1 lá tay.' },
  KHUYEN_DOI: { id: 'KHUYEN_DOI', name: 'Khuyển Đội', type: 'ACTIVE', description: 'Trảm của bạn gây sát thương, lấy 1 lá bài tay của mục tiêu. Lá lấy là lá ngẫu nhiên trên tay mục tiêu.' },
  DA_VU: { id: 'DA_VU', name: 'Dạ Vũ', type: 'OPTIONAL', description: '1 lần mỗi vòng, khi bị Trảm hoặc Cẩm Nang đơn mục tiêu nhắm vào, có thể bỏ 1 lá để lẩn vào mưa đêm: lá nhắm bạn bị vô hiệu, nhưng bạn bỏ thêm 1 trang bị đang đeo nếu có, và đến đầu lượt sau bạn không thể là mục tiêu của lá hồi máu/bài tốt từ đồng minh. Không dùng với lá phán xét đã đặt sẵn.' },
  BINH_DINH: { id: 'BINH_DINH', name: 'Bình Định', type: 'TRIGGERED', description: 'Khi bạn sử dụng Vườn Không Nhà Trống lên mục tiêu, nạn nhân phải tự bỏ 1 lá trên tay và chọn phá hủy 1 trang bị (nếu có), sau đó bạn rút 1 lá.' },
  AI_LAO: { id: 'AI_LAO', name: 'Ai Lao', type: 'ACTIVE', description: '1 lần mỗi lượt, bỏ 1 lá để cầu viện: lật 3 lá trên cùng chồng bài, chọn 1 lá Cẩm Nang hoặc trang bị lấy vào tay, các lá còn lại đặt xuống đáy chồng bài. Nếu cả 3 đều là bài cơ bản, bạn chỉ rút 1 lá.' },
  BO_CAU: { id: 'BO_CAU', name: 'Bồ Câu', type: 'PASSIVE', description: 'Tầm tác dụng của các lá Cẩm Nang do bạn sử dụng không bị giới hạn bởi khoảng cách.' },
  NGHE_AN: { id: 'NGHE_AN', name: 'Nghệ An', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt 1 lá úp trước mặt làm Căn Cứ, tối đa 3; Căn Cứ có thể bị phá như trang bị. Mỗi Căn Cứ khiến giới hạn trữ bài của bạn +1. Đầu lượt, nếu có đủ 3 Căn Cứ, có thể bỏ cả 3 để mở rộng kháng chiến: bạn và 1 đồng minh mỗi người rút 3 lá.' },
  DUNG_HAN: { id: 'DUNG_HAN', name: 'Dũng Hãn', type: 'PASSIVE', description: 'Khi bạn sử dụng Trảm nhắm vào mục tiêu có Máu hiện tại nhiều hơn bạn, đòn Trảm đó không thể bị Đỡ.' },
  CAP_TAP: { id: 'CAP_TAP', name: 'Cấp Tập', type: 'OPTIONAL', description: '1 lần mỗi lượt, sau khi Trảm của bạn gây sát thương, có thể bỏ 1 lá để dùng thêm 1 Trảm nhắm người khác với mục tiêu đầu, không tính giới hạn Trảm. Đòn thứ hai gây sát thương thì rút 1 lá; bị Đỡ thì bỏ thêm 1 lá tay nếu có.' },
  KHAI_BIEN: { id: 'KHAI_BIEN', name: 'Khai Biên', type: 'TRIGGERED', description: 'Mỗi khi bạn tiêu diệt một người chơi khác, hồi 1 Máu và rút 2 lá.' },
  THUAN_HOA: { id: 'THUAN_HOA', name: 'Thuận Hóa', type: 'ACTIVE', description: 'Mỗi khi người khác bỏ bài trong giai đoạn bỏ bài, bạn nhận 1 dấu Dân, tối đa 4. Giai đoạn ra bài, tiêu 3 dấu Dân để đồng minh bị thương hồi 1 máu hoặc bạn rút 2 lá. Bạn gây sát thương thì mất hết dấu Dân.' },
  TRAN_AI: { id: 'TRAN_AI', name: 'Trấn Ải', type: 'PASSIVE', description: 'Bạn miễn nhiễm các lá Cẩm Nang Trì Hoãn.' },
  TIEP_LUONG: { id: 'TIEP_LUONG', name: 'Tiếp Lương', type: 'ACTIVE', description: 'Giai đoạn ra bài, đặt 1 lá úp làm Thuyền Lương chọn 1 đồng minh, tối đa 1 thuyền trên sân. Đầu lượt đồng minh đó, họ lấy lá đó vào tay; nếu còn 1 máu, hồi thêm 1 máu. Địch gây sát thương cho bạn trước khi thuyền tới thì thuyền bị chặn, lá vào chồng bỏ.' },
  // Skill Hồng Bàng #1-#10 (v12 thuần kỹ năng — 0 Đặc tính, đồng bộ skillTexts100.js)
  BACH_VIET: { id: 'BACH_VIET', name: 'Bách Việt', type: 'ACTIVE', description: 'Miễn sát thương Thủy. Đầu lượt chọn tối đa 2 mục tiêu; mỗi khi họ gây sát thương trong giai đoạn ra bài, tích 1 dấu Việt (tối đa 4). Giai đoạn ra bài, 1 lần/lượt, tiêu 2 dấu Việt hoặc bỏ 1 lá Đen để ban dấu "Người Bách Việt" cho tối đa 2 mục tiêu: tới đầu lượt mới của Lạc Long Quân, họ tạm thời +10 Thống Soái và khi gây sát thương lên kẻ có dấu "Yêu Tinh", Lạc Long Quân rút 1 lá.' },
  DIET_YEU: { id: 'DIET_YEU', name: 'Diệt Yêu', type: 'ACTIVE', description: '1 lần/vòng, dùng 1 lá Đen như Trảm - Thủy không tính khoảng cách. Khi "Người Bách Việt" nhận sát thương không phải từ lính, có thể gắn 1 dấu "Yêu Tinh" lên nguồn gây sát thương chưa có dấu (tối đa 3 dấu trên bàn, chọn 1 loại chưa có): Ngư Tinh (1 lần/vòng, trúng Trảm/ST Thủy từ "Người Bách Việt" phải bỏ 1 lá tay, không thì chịu thêm 5 ST Thủy); Hồ Tinh (giới hạn trữ bài −1, chịu thêm 5 ST Trảm); Mộc Tinh (binh lính cuối lượt đánh vào chịu thêm 5 ST).' },
  TRU_YEU: { id: 'TRU_YEU', name: 'Trừ Yêu', type: 'ACTIVE', description: '1 lần/vòng, khi kẻ có dấu "Yêu Tinh" gây sát thương hoặc trong giai đoạn ra bài, bỏ 1 lá để xóa dấu trên 1 người, gây 5 ST Thủy lên mục tiêu đó; hạ gục được thì hồi 17 máu và rút 2 lá.' },
  BOC_TRUNG: { id: 'BOC_TRUNG', name: 'Trăm Trứng', type: 'TRIGGERED', description: 'Đầu trận nhận 100 Trứng. Phát Trứng: giai đoạn ra bài 1 lần/lượt, chuyển Trứng cho 1 người khác giữ hộ (tối đa 25 Trứng/người). Trứng Bách Việt: chặn trọn đòn chí tử cho người giữ Trứng. Dòng máu Bách Việt: mất máu không hấp hối nở 5 Trứng. Mẹ Âu Cơ: cuối lượt nở 10 (bỏ 1 lá nở 20). Giác Tỉnh đầu lượt khi hết Trứng: máu tối đa -100, nhận Mẫu Nghi và Lên Núi.' },
  TRAM_TRUNG: { id: 'TRAM_TRUNG', name: 'Trăm Trứng', type: 'TRIGGERED', description: 'Đầu trận nhận 100 Trứng. Phát Trứng: giai đoạn ra bài 1 lần/lượt, chuyển Trứng cho 1 người khác giữ hộ (tối đa 25 Trứng/người). Trứng Bách Việt: chặn trọn đòn chí tử bằng toàn bộ Trứng người đó giữ. Dòng máu Bách Việt: mất máu không hấp hối nở 5 Trứng. Mẹ Âu Cơ: cuối lượt nở tối đa 10 (bỏ 1 lá nở 20). Giác Tỉnh đầu lượt khi hết Trứng: máu tối đa −100, nhận Mẫu Nghi (hồi X máu tối đa 32 hoặc +25% X ST lính) và Lên Núi (1 lần/trận, giảm 30 ST đầu mỗi vòng trong 3 vòng).' },
  LEN_NUI: { id: 'LEN_NUI', name: 'Lên Núi', type: 'ACTIVE', description: 'Giác Tỉnh kỹ (1 lần/trận): chọn 1 người; Âu Cơ và người đó trong 3 vòng giảm 30 sát thương đầu tiên nhận mỗi vòng.' },
  VAN_LANG: { id: 'VAN_LANG', name: 'Văn Lang', type: 'ACTIVE', description: 'Giai đoạn ra bài, mỗi 2 vòng 1 lần, đồng đội ít máu nhất (kể cả bản thân) làm dân Văn Lang tới đầu lượt sau và hồi 12 máu. Dân Văn Lang dùng Cẩm Nang, Hùng Vương có thể bỏ 1 lá để lá đó thêm 1 mục tiêu hợp lệ.' },
  TRONG_DONG: { id: 'TRONG_DONG', name: 'Trống Đồng', type: 'TRIGGERED', description: '1 lần/vòng, khi 1 người dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng, sát thương Trảm đó giảm 43.' },
  DANG_NUI: { id: 'DANG_NUI', name: 'Dâng Núi', type: 'TRIGGERED', description: '1 lần/vòng, khi Sơn Tinh hoặc 1 người tự chọn sắp nhận sát thương, Sơn Tinh có thể bỏ 1 lá để dựng núi chắn đòn, sát thương giảm 102.' },
  TAN_VIEN: { id: 'TAN_VIEN', name: 'Tản Viên', type: 'PASSIVE', description: 'Sơn Tinh miễn sát thương Hỏa.' },
  DANG_LU: { id: 'DANG_LU', name: 'Dâng Lũ', type: 'TRIGGERED', description: 'Cuối lượt, 1 lần/vòng, có thể bỏ 1 lá để dâng lũ vào 1 người tự chọn trong khoảng cách 2. Người đó nhận 38 sát thương Thủy thường.' },
  TRANH_HON: { id: 'TRANH_HON', name: 'Tranh Hôn', type: 'TRIGGERED', description: '1 lần/vòng, khi 1 người khác hồi máu, Thủy Tinh có thể bỏ 1 lá để tranh phần lễ vật. Người hồi máu bỏ 1 lá trên tay, Thủy Tinh hồi 27 máu. Thủy Tinh miễn sát thương Thủy, gồm phạt Thủy của Giáp Đồng Sơn Ngự Chúng và Cẩm Nang Thủy.' },
  NGUA_SAT: { id: 'NGUA_SAT', name: 'Ngựa Sắt', type: 'ACTIVE', description: 'Lá Đen dùng như Trảm Hỏa (mỗi lượt +1 lượt Trảm). Trảm Hỏa trúng gây thêm 536 sát thương, hồi 443 máu, rút 1 lá (tối đa 3 lần/vòng) và tích 1 dấu Phù Đổng; đủ 9 dấu, Giác Tỉnh: chọn tối đa 2 đồng minh rút 5 lá, hồi 480 máu, gây 513 sát thương Hỏa thường lên mỗi địch, rồi Thánh Gióng rời bàn, bị loại khỏi trận, đội còn lại chơi tiếp.' },
  TRE_NGA: { id: 'TRE_NGA', name: 'Tre Ngà', type: 'ACTIVE', description: 'Hết Trảm, bỏ 1 lá bất kỳ dùng như Trảm thường, 1 lần/lượt.' },
  TIEN_DUNG: { id: 'TIEN_DUNG', name: 'Tiên Dung', type: 'ACTIVE', description: 'Bỏ 1 lá, hồi 120 máu cho 1 người tự chọn, 1 lần/lượt.' },
  GAY_NON: { id: 'GAY_NON', name: 'Gậy Nón', type: 'TRIGGERED', description: 'Bị Trảm, bỏ 1 lá khác màu lá Trảm, giảm 200 sát thương, 2 lần/vòng.' },
  DUA_HAU: { id: 'DUA_HAU', name: 'Dưa Hấu', type: 'ACTIVE', description: 'Đầu lượt đặt 1 dấu Dưa. Chọn 1 người ăn dưa hồi 81 máu, bỏ 1 dấu.' },
  DAO_HOANG: { id: 'DAO_HOANG', name: 'Đảo Hoang', type: 'TRIGGERED', description: 'Đủ 4 dấu Dưa, đổi 3 dấu lấy 4 lá.' },
  CHAN_TINH: { id: 'CHAN_TINH', name: 'Chằn Tinh', type: 'TRIGGERED', description: 'Trảm của Thạch Sanh vào địch có máu lớn hơn hoặc bằng ông gây thêm 40 sát thương (trước giảm Trí). Nếu Trảm hạ gục địch, ông hồi 60 máu và rút 1 lá.' },
  DAN_THAN: { id: 'DAN_THAN', name: 'Đàn Thần', type: 'TRIGGERED', description: 'Một lần mỗi vòng, khi địch dùng Cẩm Nang nhắm Thạch Sanh hoặc 1 đồng đội ông chọn, lá Cẩm Nang đó mất tác dụng, người dùng bỏ thêm 1 lá và Thạch Sanh rút 1 lá.' },
  CO_LOA: { id: 'CO_LOA', name: 'Cổ Loa', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, mọi người có trang bị vũ khí vào thành Cổ Loa tới đầu lượt sau. Người trong thành giảm 30 sát thương (tối đa 2 lần/vòng/người), nhưng Trảm của họ không bỏ qua khoảng cách.' },
  NO_THAN: { id: 'NO_THAN', name: 'Nỏ Thần', type: 'ACTIVE', description: 'Một lần mỗi lượt, An Dương Vương có thể bỏ 1 lá để bắn nỏ thần vào 1 địch trong khoảng cách 3. Địch nhận 60 sát thương trực tiếp; nếu bỏ 1 trang bị thì chỉ nhận 30.' },
  LONG_NGONG: { id: 'LONG_NGONG', name: 'Lông Ngỗng', type: 'TRIGGERED', description: 'Khi Mỵ Châu bị Trảm trúng, cô rắc lông ngỗng đánh dấu kẻ Trảm tới hết vòng. Người chơi khác Trảm kẻ có dấu Lông Ngỗng thì gây thêm 30 sát thương (trước giảm Trí).' },
  MAT_NO: { id: 'MAT_NO', name: 'Mất Nỏ', type: 'ACTIVE', description: 'Đầu trận, Mỵ Châu giữ 1 hiệu ứng Nỏ. Giai đoạn ra bài, cô có thể bỏ hiệu ứng Nỏ để 1 địch trong khoảng cách 3 nhận 70 sát thương trực tiếp, nhưng sau đó giới hạn trữ bài của cô giảm 1 tới hết trận.' },
  HAT_MON: { id: 'HAT_MON', name: 'Hát Môn', type: 'TRIGGERED', description: 'Tối đa 1 lần mỗi vòng, khi Trưng Trắc hoặc 1 đồng đội sắp nhận sát thương chí tử, bà có thể bỏ 2 lá để cùng họ tuẫn tiết ở Hát Môn. Sát thương chí tử bị hủy, cả hai hồi về 80 máu và bỏ toàn bộ trang bị.' },
  TRUNG_VUONG: { id: 'TRUNG_VUONG', name: 'Trưng Vương', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Trưng Trắc xưng vương và chọn người vừa gây sát thương gần nhất làm quân khởi nghĩa tới đầu lượt sau. Binh lính cuối lượt của quân khởi nghĩa gây thêm 15 sát thương.' },
  SONG_TRUNG: { id: 'SONG_TRUNG', name: 'Song Trưng', type: 'TRIGGERED', description: 'Tối đa 1 lần mỗi vòng, khi một người chơi khác dùng Trảm trúng địch của Trưng Nhị, bà có thể bỏ 1 lá để đánh bồi như hai chị em cùng khởi nghĩa. Địch đó nhận thêm 40 sát thương trực tiếp.' },
  HONG_DUC_LUAT: { id: 'HONG_DUC_LUAT', name: 'Hồng Đức Luật', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Lê Thánh Tông chọn 1 địch, địch đó lượt này không dùng quá 2 lá. Nếu địch dùng lá thứ ba, lá đó bị hủy và địch mất 30 máu.' },
  TAO_DAN_THI: { id: 'TAO_DAN_THI', name: 'Tao Đàn Thi', type: 'ACTIVE', description: 'Pha hành động 1 lần mỗi lượt, ông bỏ 1 lá để xem 2 lá đầu chồng bài, lấy 1 lá và đặt lá còn lại xuống đáy. Nếu lá lấy là Cẩm Nang, ông hồi 30 máu.' },
  GIU_NGHIEP_HONG: { id: 'GIU_NGHIEP_HONG', name: 'Giữ Nghiệp Hồng', type: 'TRIGGERED', description: 'Khi mọi người cùng màu lá phán xét gần nhất mất trang bị, Lê Hiến Tông rút 1 lá. Đầu lượt ông, địch xa nhất ít máu nhất hồi 40 máu.' },
  CANH_THONG_TRI: { id: 'CANH_THONG_TRI', name: 'Cảnh Thống Trị', type: 'PASSIVE', description: 'Binh lính cuối lượt của ông tăng thêm 5 lính nếu ông còn trên nửa máu. Nếu ông dưới nửa máu, Trí của ông tăng 15.' },
  TOAN_THU_SU: { id: 'TOAN_THU_SU', name: 'Toàn Thư Sử', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Ngô Sĩ Liên xem 3 lá đầu chồng bài và sắp xếp lại thứ tự. Ông rút 1 lá trong ba lá đó nếu bỏ 1 lá trên tay.' },
  CHEP_SU_THANG: { id: 'CHEP_SU_THANG', name: 'Chép Sử Thẳng', type: 'TRIGGERED', description: 'Khi địch gây sát thương chí tử, ông ghi lại tên kẻ giết, kẻ đó Chính giảm 20 tới hết trận. Đồng đội của người chết rút 2 lá.' },
  TRANG_LUONG_TINH: { id: 'TRANG_LUONG_TINH', name: 'Trạng Lường Tính', type: 'TRIGGERED', description: 'Khi Lương Thế Vinh rút bài, ông rút thêm 1 lá rồi bỏ 1 lá. Nếu hai lá rút cùng màu, ông hồi 40 máu.' },
  LE_NHAC_TRIEU: { id: 'LE_NHAC_TRIEU', name: 'Lễ Nhạc Triều', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, ông chọn người ít binh lính nhất, người đó lượt này dùng Trảm gây thêm 30 sát thương. Người đó không được dùng Cẩm Nang trong lượt này.' },
  DO_SON_CHAI: { id: 'DO_SON_CHAI', name: 'Đồ Sơn Chài', type: 'TRIGGERED', description: 'Khi Mạc Đăng Dung bị Trảm, ông bỏ 1 lá Xanh Dương để tránh toàn bộ sát thương. Mỗi vòng chỉ tránh 1 lần.' },
  THOAI_VI_TRUYEN: { id: 'THOAI_VI_TRUYEN', name: 'Thoái Vị Truyền', type: 'ACTIVE', description: 'Pha hành động 1 lần mỗi trận, ông đưa toàn bộ bài trên tay cho 1 người nhiều binh lính nhất và hồi 100 máu. Đồng đội đó Thống tăng 20 tới hết trận.' },
  TRANG_TRINH_SAM: { id: 'TRANG_TRINH_SAM', name: 'Trạng Trình Sấm', type: 'TRIGGERED', description: 'Đầu lượt địch, Nguyễn Bỉnh Khiêm đoán địch sẽ dùng Trảm, Cẩm Nang hay Trang bị trước. Đoán đúng, lá đầu tiên đó mất tác dụng và ông rút 1 lá.' },
  BACH_VAN_AM: { id: 'BACH_VAN_AM', name: 'Bạch Vân Am', type: 'TRIGGERED', description: 'Khi ông không dùng Trảm trong lượt của mình, cuối lượt ông hồi 60 máu. Binh lính của ông không tấn công trong lượt đó.' },
  THANH_HOA_CAN: { id: 'THANH_HOA_CAN', name: 'Thanh Hóa Căn', type: 'TRIGGERED', description: 'Đầu trận, Nguyễn Kim mọi người trong khoảng cách 2 làm căn cứ, người đó máu tối đa tăng 60. Khi căn cứ bị Trảm trúng, Nguyễn Kim gây 40 sát thương lên kẻ tấn công.' },
  KHOI_PHUC_LE: { id: 'KHOI_PHUC_LE', name: 'Khôi Phục Lê', type: 'TRIGGERED', description: 'Khi địch gần nhất sắp chết, ông bỏ 2 lá để người đó còn 80 máu. Mỗi trận chỉ dùng 1 lần.' },
  CHUA_TRINH_DAU: { id: 'CHUA_TRINH_DAU', name: 'Chúa Trịnh Đầu', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Trịnh Kiểm chọn người ít máu nhất, người đó lượt này binh lính tăng thêm 5 lính. Nếu người đó gây sát thương, Trịnh Kiểm rút 1 lá.' },
  SAM_SON_THE: { id: 'SAM_SON_THE', name: 'Sầm Sơn Thế', type: 'PASSIVE', description: 'Khi ông ở vị trí cách địch 1, Trảm của ông gây thêm 30 sát thương. Khi địch cách ông trên 1, Trí của ông tăng 10.' },
  DONG_KINH_PHUC: { id: 'DONG_KINH_PHUC', name: 'Đông Kinh Phục', type: 'TRIGGERED', description: 'Khi Trịnh Tùng gây sát thương chí tử, ông hồi 80 máu và rút 2 lá. Binh lính cuối lượt của ông tăng thêm 5 lính trong vòng đó.' },
  BINH_AN_VUONG: { id: 'BINH_AN_VUONG', name: 'Bình An Vương', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, ông bỏ 1 lá để 1 chọn người nhiều bài trên tay nhất hồi 60 máu. Đồng đội đó lượt này không bị Cẩm Nang đơn mục tiêu chọn.' },
  THAI_TONG_THINH: { id: 'THAI_TONG_THINH', name: 'Thái Tông Thịnh', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Mạc Đăng Doanh và chọn người có trang bị vũ khí ít bài nhất mỗi người rút 1 lá. Nếu cả hai đều còn trên nửa máu, ông hồi 30 máu.' },
  DUONG_KINH_GIU: { id: 'DUONG_KINH_GIU', name: 'Dương Kinh Giữ', type: 'TRIGGERED', description: 'Khi địch Trảm vào ông, binh lính của ông lập tức gây 30 sát thương lên địch. Mỗi vòng chỉ phản kích 1 lần.' },
  MO_GIA_DINH: { id: 'MO_GIA_DINH', name: 'Mở Gia Định', type: 'TRIGGERED', description: 'Đầu trận, đặt hiệu ứng Đất Mới lên địch gần nhất. Người có Đất Mới được +1 khoảng cách thủ và giới hạn trữ bài +1.' },
  LAP_PHU: { id: 'LAP_PHU', name: 'Lập Phủ', type: 'TRIGGERED', description: 'Cuối lượt, nếu người có Đất Mới còn sống, binh lính của Nguyễn Hữu Cảnh tấn công thêm một địch trong tầm. Mỗi vòng chỉ kích hoạt một lần.' },
  LOAI_NGU: { id: 'LOAI_NGU', name: 'Loại Ngữ', type: 'TRIGGERED', description: 'Khi một người dùng Cẩm Nang, Lê Quý Đôn có thể bỏ 1 lá để xem 2 lá đầu chồng bài và xếp lại thứ tự. Kiến thức gom đủ loại giúp ông biết trước điều sắp tới.' },
  KIEN_VAN: { id: 'KIEN_VAN', name: 'Kiến Văn', type: 'TRIGGERED', description: 'Khi lá phán xét của một người chơi được lật, một lần mỗi vòng, chọn một người và xem bài trên tay họ. Nếu họ có Cẩm Nang, Lê Quý Đôn rút 1 lá.' },
  CHINH_PHU_NGAM: { id: 'CHINH_PHU_NGAM', name: 'Chinh Phụ Ngâm', type: 'TRIGGERED', description: 'Đầu lượt, chọn người ít máu nhất, người đó bỏ 1 lá rồi rút 2 lá. Lời ngâm tiễn chồng ra trận khiến người nghe đổi bài lấy cơ hội mới.' },
  HONG_HA: { id: 'HONG_HA', name: 'Hồng Hà', type: 'TRIGGERED', description: 'Khi Đoàn Thị Điểm bị Trảm, kẻ Trảm phải bỏ 1 lá nếu muốn gây đủ sát thương. Không bỏ thì sát thương giảm 30.' },
  AP_TAY_SON: { id: 'AP_TAY_SON', name: 'Ấp Tây Sơn', type: 'PASSIVE', description: 'Đầu trận, Nguyễn Nhạc nhận thêm 20 binh lính. Binh lính cuối lượt của ông gây thêm 10 sát thương.' },
  THAI_DUC_DE: { id: 'THAI_DUC_DE', name: 'Thái Đức Đế', type: 'TRIGGERED', description: 'Khi người nhiều bài trên tay nhất sắp mất máu, Nguyễn Nhạc có thể bỏ 1 lá để giảm 40 sát thương đó. Mỗi vòng một lần.' },
  DONG_DA: { id: 'DONG_DA', name: 'Đống Đa', type: 'PASSIVE', description: 'Trảm của Nguyễn Huệ gây thêm sát thương bằng một phần tư Võ Lực của ông, làm tròn xuống. Nếu Trảm hạ gục địch, ông được Trảm thêm một lần trong lượt.' },
  HANH_QUAN_CHOP: { id: 'HANH_QUAN_CHOP', name: 'Hành Quân Chớp', type: 'TRIGGERED', description: 'Đầu lượt, Nguyễn Huệ rút thêm 1 lá và Trảm bỏ qua 1 khoảng cách trong lượt này. Hành quân thần tốc khiến địch không kịp trở tay.' },
  DONG_DINH_VUONG: { id: 'DONG_DINH_VUONG', name: 'Đông Định Vương', type: 'TRIGGERED', description: 'Khi Nguyễn Lữ dùng Trảm trúng địch, ông nhận 10 binh lính. Binh lính tối đa không vượt quá Thống Soái cộng 30.' },
  GIU_GIA_DINH: { id: 'GIU_GIA_DINH', name: 'Giữ Gia Định', type: 'PASSIVE', description: 'Khi địch Trảm Nguyễn Lữ, khoảng cách từ địch tới ông +1 trong lượt đó. Nếu địch vẫn Trảm trúng, ông bỏ 1 lá để giảm 30 sát thương.' },
  TUONG_CHIEN: { id: 'TUONG_CHIEN', name: 'Tượng Chiến', type: 'PASSIVE', description: 'Trảm của Bùi Thị Xuân bỏ qua 1 khoảng cách. Địch bị Trảm trúng phải bỏ 1 trang bị hoặc 1 lá trên tay.' },
  VOI_CHIEN_BTX: { id: 'VOI_CHIEN_BTX', name: 'Voi Chiến', type: 'TRIGGERED', description: 'Cuối lượt, voi chiến húc một địch trong tầm gây 40 sát thương. Địch đó lượt sau không thể dùng Trảm nhắm Bùi Thị Xuân.' },
  HO_TUONG: { id: 'HO_TUONG', name: 'Hổ Tướng', type: 'PASSIVE', description: 'Trảm đầu tiên mỗi lượt của Trần Quang Diệu không thể bị Đỡ bằng lá Đỡ thường. Mục tiêu vẫn có thể bỏ 2 lá để Đỡ.' },
  GIU_QUY_NHON: { id: 'GIU_QUY_NHON', name: 'Giữ Quy Nhơn', type: 'PASSIVE', description: 'Khi Trần Quang Diệu còn dưới nửa máu, ông giảm 30 sát thương mỗi lần bị Trảm, tối đa 2 lần mỗi vòng. Binh lính của ông cuối lượt tấn công địch ít máu nhất.' },
  GIU_THANG_LONG: { id: 'GIU_THANG_LONG', name: 'Giữ Thăng Long', type: 'TRIGGERED', description: 'Đầu trận, kích hoạt hiệu ứng Thành lên Ngô Văn Sở. Khi còn hiệu ứng Thành, ông giảm 20 sát thương mỗi lần bị đánh.' },
  LUI_BINH: { id: 'LUI_BINH', name: 'Lui Binh', type: 'TRIGGERED', description: 'Khi Ngô Văn Sở sắp nhận sát thương chí tử, bỏ hiệu ứng Thành để hồi 80 máu và rút 2 lá. Mỗi trận một lần, lui để bảo toàn quân chờ thời.' },
  GIA_LONG_DE: { id: 'GIA_LONG_DE', name: 'Gia Long Đế', type: 'TRIGGERED', description: 'Đầu lượt, người có trang bị vũ khí, mỗi người rút 1 lá rồi bỏ 1 lá. Nguyễn Ánh nhận 10 binh lính cho mỗi người đã chọn.' },
  THONG_NHAT: { id: 'THONG_NHAT', name: 'Thống Nhất', type: 'TRIGGERED', description: 'Khi một địch bị hạ gục, Nguyễn Ánh hồi 50 máu và nhận 15 binh lính. Sơn hà về một mối, quân lực càng đánh càng mạnh.' },
  TRUYEN_KIEU: { id: 'TRUYEN_KIEU', name: 'Truyện Kiều', type: 'TRIGGERED', description: 'Đầu lượt, xem 3 lá đầu chồng bài, lấy 1 lá, bỏ 2 lá còn lại xuống đáy chồng. Số phận Kiều mười lăm năm lưu lạc gói trong ba lá bài.' },
  DOAN_TRUONG: { id: 'DOAN_TRUONG', name: 'Đoạn Trường', type: 'TRIGGERED', description: 'Khi người vừa gây sát thương gần nhất sắp mất máu chí tử, Nguyễn Du bỏ 2 lá để người đó hồi 60 máu. Mỗi vòng một lần.' },
  KIM_SON: { id: 'KIM_SON', name: 'Kim Sơn', type: 'TRIGGERED', description: 'Đầu lượt, đặt hiệu ứng Ruộng Mới lên mọi người cùng màu lá phán xét gần nhất, tối đa 3 hiệu ứng trên bàn. Cuối lượt, mỗi hiệu ứng Ruộng Mới cho chủ hiệu ứng rút 1 lá rồi bỏ hiệu ứng.' },
  NGAT_NGUONG: { id: 'NGAT_NGUONG', name: 'Ngất Ngưởng', type: 'TRIGGERED', description: 'Khi Nguyễn Công Trứ bị bỏ bài hoặc mất trang bị, ông rút 1 lá. Đời ngất ngưởng, mất mát chỉ làm ông thêm thong dong.' },
  MY_LUONG: { id: 'MY_LUONG', name: 'Mỹ Lương', type: 'ACTIVE', description: 'Pha hành động, bỏ 1 lá để một địch phải bỏ 1 lá trên tay hoặc mất 30 máu. Mỗi lượt một lần, hiệu triệu khởi nghĩa ép địch chọn đường thua.' },
  CHU_THANH: { id: 'CHU_THANH', name: 'Chữ Thánh', type: 'TRIGGERED', description: 'Khi Cao Bá Quát dùng Cẩm Nang, ông có thể chọn thêm một mục tiêu hợp lệ. Lá Cẩm Nang tác dụng lên cả hai mục tiêu.' },
  BINH_TAY: { id: 'BINH_TAY', name: 'Bình Tây', type: 'PASSIVE', description: 'Trảm của Trương Định vào địch có trang bị gây thêm 30 sát thương. Địch bị Trảm trúng phải bỏ 1 trang bị.' },
  GO_CONG: { id: 'GO_CONG', name: 'Gò Công', type: 'PASSIVE', description: 'Khi Trương Định còn dưới nửa máu, binh lính của ông cuối lượt tấn công hai địch khác nhau. Đất Gò Công càng nguy càng nhiều người theo.' },
  DOT_TAU: { id: 'DOT_TAU', name: 'Đốt Tàu', type: 'ACTIVE', description: 'Pha hành động, bỏ 1 lá Đỏ để đốt một địch, gây 60 sát thương và hủy 1 trang bị của họ. Mỗi lượt một lần.' },
  NHAT_TAO: { id: 'NHAT_TAO', name: 'Nhật Tảo', type: 'TRIGGERED', description: 'Khi Nguyễn Trung Trực Trảm trúng địch, địch đó lượt sau không thể dùng trang bị. Trận Nhật Tảo khiến địch mất khí giới trước khi kịp đánh.' },
  GIU_DA_NANG: { id: 'GIU_DA_NANG', name: 'Giữ Đà Nẵng', type: 'PASSIVE', description: 'Khi địch dùng Trảm nhắm Nguyễn Tri Phương, địch phải bỏ thêm 1 lá mới Trảm được. Không bỏ thì Trảm mất tác dụng.' },
  THANH_HA_NOI: { id: 'THANH_HA_NOI', name: 'Thành Hà Nội', type: 'TRIGGERED', description: 'Khi Nguyễn Tri Phương sắp bị hạ gục, ông gây 80 sát thương lên kẻ gây sát thương chí tử. Mỗi trận một lần, thành mất người vẫn giữ khí tiết.' },
  TONG_DOC: { id: 'TONG_DOC', name: 'Tổng Đốc', type: 'TRIGGERED', description: 'Đầu lượt, chọn địch xa nhất, người đó giảm 30 sát thương lần đầu bị đánh trong vòng này. Hoàng Diệu nhận 10 binh lính.' },
  TUAN_THANH: { id: 'TUAN_THANH', name: 'Tuẫn Thành', type: 'TRIGGERED', description: 'Khi Hoàng Diệu bị hạ gục, người ít binh lính nhất, mỗi người hồi 70 máu và rút 2 lá. Ông tuẫn tiết theo thành, để lại khí phách cho người còn sống.' },
  LUC_VAN_TIEN: { id: 'LUC_VAN_TIEN', name: 'Lục Vân Tiên', type: 'TRIGGERED', description: 'Đầu lượt, chọn người nhiều binh lính nhất, người đó Trảm gây thêm 30 sát thương trong lượt của họ. Chữ nghĩa cứu người như Vân Tiên cứu nạn.' },
  VAN_TE: { id: 'VAN_TE', name: 'Văn Tế', type: 'TRIGGERED', description: 'Khi một người bị hạ gục, Nguyễn Đình Chiểu rút 3 lá và gây 50 sát thương lên kẻ hạ gục. Bài văn tế nghĩa sĩ khiến địch phải trả giá.' },
  BA_DINH: { id: 'BA_DINH', name: 'Ba Đình', type: 'TRIGGERED', description: 'Đầu trận, kích hoạt hiệu ứng Đồn lên Đinh Công Tráng, tối đa 3 hiệu ứng. Mỗi hiệu ứng Đồn giảm 15 sát thương ông nhận, mất 1 hiệu ứng sau mỗi lần giảm.' },
  LUY_TRE: { id: 'LUY_TRE', name: 'Lũy Tre', type: 'PASSIVE', description: 'Khi địch Trảm Đinh Công Tráng mà ông còn hiệu ứng Đồn, địch mất 30 máu. Lũy tre Ba Đình càng đánh càng đau tay địch.' },
  VAN_THAN: { id: 'VAN_THAN', name: 'Văn Thân', type: 'TRIGGERED', description: 'Đầu lượt, chọn tối đa 2 người, mỗi người rút 1 lá. Phạm Bành bỏ 1 lá cho mỗi người đã chọn.' },
  CAN_VUONG: { id: 'CAN_VUONG', name: 'Cần Vương', type: 'TRIGGERED', description: 'Khi một người bị Trảm, Phạm Bành có thể bỏ 1 lá để người đó rút 1 lá Đỡ từ chồng bài nếu có. Hịch cần vương gọi người ứng cứu đúng lúc.' },
  PHAN_TRANH: { id: 'PHAN_TRANH', name: 'Phân Tranh', type: 'TRIGGERED', description: 'Đầu lượt, chọn một địch, địch đó lượt này Trảm gây giảm 30 sát thương. Trịnh Tráng nhận 10 binh lính.' },
  THANH_DO: { id: 'THANH_DO', name: 'Thanh Đô', type: 'TRIGGERED', description: 'Khi binh lính của Trịnh Tráng tấn công cuối lượt, chọn thêm một địch khác chịu một nửa sát thương đó. Quân chúa Trịnh đánh một nơi, uy lan hai nơi.' },
  PHA_PHU_XUAN: { id: 'PHA_PHU_XUAN', name: 'Phá Phú Xuân', type: 'PASSIVE', description: 'Trảm của Trịnh Sâm vào địch còn đầy máu gây thêm 40 sát thương. Địch bị Trảm trúng bỏ 1 trang bị.' },
  TINH_DO: { id: 'TINH_DO', name: 'Tĩnh Đô', type: 'TRIGGERED', description: 'Đầu lượt, nếu Trịnh Sâm có nhiều binh lính nhất bàn, ông rút 2 lá. Thế chúa mạnh, triều thần tự tìm đến.' },
  VAO_PHU_XUAN: { id: 'VAO_PHU_XUAN', name: 'Vào Phú Xuân', type: 'PASSIVE', description: 'Trảm của Hoàng Ngũ Phúc bỏ qua khoảng cách. Nếu mục tiêu có trang bị phòng thủ, trang bị đó mất tác dụng với Trảm này.' },
  DANG_NGOAI: { id: 'DANG_NGOAI', name: 'Đàng Ngoài', type: 'TRIGGERED', description: 'Khi Hoàng Ngũ Phúc hạ gục địch, ông nhận 20 binh lính và hồi 40 máu. Danh tướng Đàng Ngoài càng thắng càng vững quân.' },
  DIEU_TRAN: { id: 'DIEU_TRAN', name: 'Điều Trần', type: 'TRIGGERED', description: 'Đầu lượt, xem bài trên tay một người, rồi đổi 1 lá của mình với 1 lá của họ nếu muốn. Điều trần đúng bệnh, đổi cái cũ lấy cái mới.' },
  CANH_TAN: { id: 'CANH_TAN', name: 'Canh Tân', type: 'ACTIVE', description: 'Pha hành động, bỏ 1 trang bị của mình để rút 2 lá và hồi 40 máu. Mỗi lượt một lần, bỏ khí giới cũ học điều mới.' },
  KINH_LUOC: { id: 'KINH_LUOC', name: 'Kinh Lược', type: 'TRIGGERED', description: 'Đầu lượt, chọn một địch, địch đó phải đưa Phan Thanh Giản 1 lá trên tay hoặc mất 30 máu. Mỗi vòng một lần.' },
  VINH_LONG: { id: 'VINH_LONG', name: 'Vĩnh Long', type: 'TRIGGERED', description: 'Khi Phan Thanh Giản bị hạ gục, một đồng minh nhận toàn bộ bài trên tay và trang bị của ông; không còn đồng minh thì không trao cho địch. Mất thành Vĩnh Long, ông để lại mọi thứ cho người sau.' },
  CAM_KHE: { id: 'CAM_KHE', name: 'Cẩm Khê', type: 'ACTIVE', description: 'Giai đoạn ra bài, một lần mỗi lượt, Trưng Nhị giữ đất Cẩm Khê tới đầu lượt sau. Địch Trảm bà phải bỏ thêm 1 lá, không bỏ thì sát thương Trảm mất tác dụng.' },
};

export function getHeroById(heroId) {
  return HEROES[heroId] || null;
}

// Attach V11 TQS-balanced skill texts, traits, and origins onto matching heroes.
for (const hero of Object.values(HEROES)) {
  if (!hero || !hero.name) continue;
  const meta = SKILL_TEXTS_100_BY_NAME[_normalizeSkillTextKey(hero.name)];
  if (meta) {
    hero.skillTexts = meta.skills;
    hero.trait = meta.trait || '';
    hero.origin = meta.origin || '';
  }
}

// Accept both the stable server slugs and legacy Unity numeric/display IDs.
// Display-name aliases keep older clients from silently receiving the wrong
// skill set when they omit the new heroId field.
export function normalizeHeroId(heroId, generalName = "") {
  const rawId = String(heroId ?? "").trim();
  if (rawId.startsWith("BOSS_")) return rawId;
  if (/^HERO_\d+$/.test(rawId)) return HEROES[rawId] ? rawId : null; // fail-closed: HERO_0/HERO_149+ khong gan sai tuong
  const aliases = {
    CAO_LO: "HERO_1",
    DAO_HAN: "HERO_2",
    THI_SACH: "HERO_3",
    LE_CHAN: "HERO_4",
    "47": "HERO_47",
    LY_THUONG_KIET: "HERO_47",
    "81": "HERO_81", "82": "HERO_82", "83": "HERO_83", "84": "HERO_84", "85": "HERO_85",
    "86": "HERO_86", "87": "HERO_87", "88": "HERO_88", "89": "HERO_89", "90": "HERO_90",
    LE_LOI: "HERO_86",
    NGUYEN_TRAI: "HERO_87",
    TRAN_HUNG_DAO: "HERO_53",
    TRAN_QUOC_TOAN: "HERO_56",
    NGUYEN_HUE: "HERO_128",
    QUANG_TRUNG: "HERO_128",
    TRAN_THANH_TONG: "HERO_51",
    LA_DUONG: "HERO_29",
    DINH_BO_LINH: "HERO_30",
    DINH_LIEN: "HERO_31",
    DINH_DIEN: "HERO_32",
    NGUYEN_BAC: "HERO_33",
    PHAM_HAP: "HERO_34",
    LE_HOAN: "HERO_35",
    DUONG_VAN_NGA: "HERO_36",
    LE_LONG_DINH: "HERO_37",
    DAO_CAM_MOC: "HERO_38",
    LY_CONG_UAN: "HERO_39",
        LY_PHAT_MA: "HERO_40",
    LY_NHAT_TON: "HERO_41",
    LY_DAO_THANH: "HERO_42",
    Y_LAN: "HERO_43",
    TONG_DAN: "HERO_44",
    THAN_CANH_PHUC: "HERO_45",
    TO_HIEN_THANH: "HERO_46",
    TRAN_CANH: "HERO_48",
    TRAN_THAI_TONG: "HERO_48",
    TRAN_THU_DO: "HERO_49",
    TRAN_LIEU: "HERO_50",
    "51": "HERO_51",
    "52": "HERO_52",
    "53": "HERO_53",
    "54": "HERO_54",
    "55": "HERO_55",
    "56": "HERO_56",
    "57": "HERO_57",
    "58": "HERO_58",
    "59": "HERO_59",
    "60": "HERO_60",
    "61": "HERO_61", "62": "HERO_62", "63": "HERO_63", "64": "HERO_64", "65": "HERO_65",
    "66": "HERO_66", "67": "HERO_67", "68": "HERO_68", "69": "HERO_69", "70": "HERO_70",
    "71": "HERO_71", "72": "HERO_72", "73": "HERO_73", "74": "HERO_74", "75": "HERO_75",
    "76": "HERO_76", "77": "HERO_77", "78": "HERO_78", "79": "HERO_79", "80": "HERO_80",
    "91": "HERO_91", "92": "HERO_92", "93": "HERO_93", "94": "HERO_94", "95": "HERO_95",
    "96": "HERO_96", "97": "HERO_97", "98": "HERO_98", "99": "HERO_99", "100": "HERO_100",
    TRAN_HOANG: "HERO_51",
    TRAN_KHAM: "HERO_52",
    TRAN_QUOC_TUAN: "HERO_53",
    TRAN_QUANG_KHAI: "HERO_54",
    TRAN_NHAT_DUAT: "HERO_55",
    TRAN_BINH_TRONG: "HERO_57",
    TRAN_KHANH_DU: "HERO_58",
    PHAM_NGU_LAO: "HERO_59",
    YET_KIEU: "HERO_60",
  };
  const rawUpper = rawId.toUpperCase();
  const numericWireId = rawUpper.match(/^HERO_(\d+)$/)?.[1] || "";
  const byId = aliases[rawUpper] || aliases[numericWireId] || rawUpper;
  if (HEROES[byId]) return byId;

  if (/^\d+$/.test(rawId)) {
    const numericId = Number(rawId);
    const candidate = `HERO_${numericId}`;
    return numericId >= 1 && numericId <= 148 && HEROES[candidate] ? candidate : null;
  }

  const foldName = (value) => String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Đ/g, "D")
    .replace(/đ/g, "d")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
  // Ten chuan/slug khop chinh xac truoc danh sach substring cu: du 100 tuong pool
  // (gom 101-148, Tran Nhan Tong, Mac Dang Dung khong roi vao Dang Dung HERO_81).
  // Chi xet entry HERO_<so> de alias trung nguoi khong thang tuong pool chuan.
  const exactKeys = [foldName(generalName), foldName(rawId)];
  for (const exactKey of exactKeys) {
    if (!exactKey) continue;
    for (const hero of Object.values(HEROES)) {
      if (/^HERO_\d+$/.test(hero.id) && foldName(hero.name) === exactKey) return hero.id;
    }
  }
  const key = foldName(generalName);
  if (key.includes("NGUYEN HUE") || key.includes("QUANG TRUNG")) return "HERO_128";
  if (key.includes("CAO LO")) return "HERO_1";
  if (key.includes("DAO HAN")) return "HERO_2";
  if (key.includes("THI SACH")) return "HERO_3";
  if (key.includes("LE CHAN")) return "HERO_4";
  if (key.includes("TRIEU THI TRINH") || key.includes("BA TRIEU")) return "HERO_9";
  if (key.includes("LY BI")) return "HERO_10";
  if (key.includes("TRIEU TUC")) return "HERO_11";
  if (key.includes("TINH THIEU")) return "HERO_12";
  if (key.includes("PHAM TU")) return "HERO_13";
  if (key.includes("TRIEU QUANG PHUC")) return "HERO_14";
  if (key.includes("PHUNG HUNG")) return "HERO_15";
  if (key.includes("PHUNG HAI")) return "HERO_16";
  if (key.includes("MAI THUC LOAN")) return "HERO_17";
  if (key.includes("KHUC THUA DU")) return "HERO_18";
  if (key.includes("KHUC HAO")) return "HERO_19";
  if (key.includes("DUONG DINH NGHE")) return "HERO_20";
  if (key.includes("KIEU CONG TIEN")) return "HERO_21";
  if (key.includes("NGO QUYEN")) return "HERO_22";
  if (key.includes("DUONG TAM KHA")) return "HERO_23";
  if (key.includes("NGO XUONG NGAP")) return "HERO_24";
  if (key.includes("NGO XUONG VAN")) return "HERO_25";
  if (key.includes("DO CANH THAC")) return "HERO_26";
  if (key.includes("KIEU THUAN")) return "HERO_27";
  if (key.includes("NGUYEN SIEU")) return "HERO_28";
  if (key.includes("LA DUONG")) return "HERO_29";
  if (key.includes("DINH BO LINH")) return "HERO_30";
  if (key.includes("DINH LIEN")) return "HERO_31";
  if (key.includes("DINH DIEN")) return "HERO_32";
  if (key.includes("NGUYEN BAC")) return "HERO_33";
  if (key.includes("PHAM HAP")) return "HERO_34";
  if (key.includes("LE HOAN")) return "HERO_35";
  if (key.includes("DUONG VAN NGA")) return "HERO_36";
  if (key.includes("LE LONG DINH")) return "HERO_37";
  if (key.includes("DAO CAM MOC")) return "HERO_38";
  if (key.includes("LY CONG UAN")) return "HERO_39";
    if (key.includes("LY PHAT MA")) return "HERO_40";
  if (key.includes("LY NHAT TON")) return "HERO_41";
  if (key.includes("LY DAO THANH")) return "HERO_42";
  if (key.includes("Y LAN")) return "HERO_43";
  if (key.includes("TONG DAN")) return "HERO_44";
  if (key.includes("THAN CANH PHUC")) return "HERO_45";
  if (key.includes("TO HIEN THANH")) return "HERO_46";
  if (key.includes("TRAN CANH") || key.includes("TRAN THAI TONG")) return "HERO_48";
  if (key.includes("TRAN THU DO")) return "HERO_49";
  if (key.includes("TRAN LIEU")) return "HERO_50";
  if (key.includes("TRAN THANH TONG") || key.includes("TRAN HOANG")) return "HERO_51";
  if (key.includes("TRAN KHAM")) return "HERO_52";
  if (key.includes("TRAN QUOC TUAN") || key.includes("TRAN HUNG DAO")) return "HERO_53";
  if (key.includes("TRAN QUANG KHAI")) return "HERO_54";
  if (key.includes("TRAN NHAT DUAT")) return "HERO_55";
  if (key.includes("TRAN QUOC TOAN")) return "HERO_56";
  if (key.includes("TRAN BINH TRONG")) return "HERO_57";
  if (key.includes("TRAN KHANH DU")) return "HERO_58";
  if (key.includes("PHAM NGU LAO")) return "HERO_59";
  if (key.includes("YET KIEU")) return "HERO_60";
  if (key.includes("DA TUONG")) return "HERO_61";
  if (key.includes("DO KHAC CHUNG")) return "HERO_62";
  if (key.includes("HA DAC")) return "HERO_63";
  if (key.includes("HA CHUONG")) return "HERO_64";
  if (key.includes("NGUYEN KHOAI")) return "HERO_65";
  if (key.includes("TRAN THI KIEN")) return "HERO_66";
  if (key.includes("CHU VAN AN")) return "HERO_67";
  if (key.includes("TRUONG HAN SIEU")) return "HERO_68";
  if (key.includes("MAC DINH CHI")) return "HERO_69";
  if (key.includes("DOAN NHU HAI")) return "HERO_70";
  if (key.includes("TRAN NGHE TONG")) return "HERO_71";
  if (key.includes("TRAN DUE TONG")) return "HERO_72";
  if (key.includes("TRAN KHAT CHAN")) return "HERO_73";
  if (key.includes("DO TU BINH")) return "HERO_74";
  if (key.includes("NGUYEN SU TE")) return "HERO_75";
  if (key.includes("HO QUY LY")) return "HERO_76";
  if (key.includes("HO HAN THUONG")) return "HERO_77";
  if (key.includes("HO NGUYEN TRUNG")) return "HERO_78";
  if (key.includes("TRAN NGOI")) return "HERO_79";
  if (key.includes("TRAN QUY KHOANG")) return "HERO_80";
  if (key.includes("DINH LIET")) return "HERO_91";
  if (key.includes("PHAM VAN XAO")) return "HERO_92";
  if (key.includes("LE SAT")) return "HERO_93";
  if (key.includes("LE NGAN")) return "HERO_94";
  if (key.includes("NGUYEN XI")) return "HERO_95";
  if (key.includes("TRINH KHA")) return "HERO_96";
  if (key.includes("NGUYEN CHICH")) return "HERO_97";
  if (key.includes("BUI BI")) return "HERO_98";
  if (key.includes("LE KHOI")) return "HERO_99";
  if (key.includes("NGUYEN NHU LAM")) return "HERO_100";
  if (key.includes("LY THUONG KIET")) return "HERO_47";
  if (key.includes("TRAN QUOC TOAN")) return "HERO_56";
  if (key.includes("DANG DUNG")) return "HERO_81";
  if (key.includes("DANG TAT")) return "HERO_82";
  if (key.includes("NGUYEN CANH CHAN")) return "HERO_83";
  if (key.includes("NGUYEN CANH DI")) return "HERO_84";
  if (key.includes("NGUYEN BIEU")) return "HERO_85";
  if (key.includes("LE LAI")) return "HERO_88";
  if (key.includes("TRAN NGUYEN HAN")) return "HERO_89";
  if (key.includes("LUU NHAN CHU")) return "HERO_90";
  if (key.includes("LE LOI")) return "HERO_86";
  if (key.includes("NGUYEN TRAI")) return "HERO_87";
  return null; // fail-closed: khong nhan dien duoc thi khong gan TRAN_HUNG_DAO/sai tuong
}

export function getSkillById(skillId) {
  return SKILLS[skillId] || null;
}

export function heroHasSkill(player, skillId) {
  if (Array.isArray(player?.lostSkills) && player.lostSkills.includes(skillId)) return false;
  if (player?.hichNghiaLost && skillId === "HICH_NGHIA") return false;
  if (Array.isArray(player?.skills) && player.skills.includes(skillId)) return true;
  return !!getHeroById(normalizeHeroId(player?.heroId, player?.generalName))?.skills?.includes(skillId);
}

export const TWELVE_WARLORDS_HERO_IDS = new Set([
  "HERO_26", // Đỗ Cảnh Thạc
  "HERO_27", // Kiều Thuận
  "HERO_28", // Nguyễn Siêu
  "HERO_29", // Lã Đường
]);

export function isTwelveWarlords(player) {
  if (!player) return false;
  const heroId = normalizeHeroId(player.heroId, player.generalName);
  if (TWELVE_WARLORDS_HERO_IDS.has(heroId)) return true;
  const nameNorm = String(player.generalName || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/Đ/g, "D").replace(/đ/g, "d").toUpperCase();
  const warlordNames = [
    "DO CANH THAC", "KIEU THUAN", "NGUYEN SIEU", "LA DUONG",
    "NGO XUONG XI", "NGO XUANG XI", "KIEU CONG HAN", "NGUYEN KHOAN",
    "NGUYEN THU TIEP", "LY KHUE", "PHAM BACH HO", "NGO NHAT KHANH", "TRAN LAM"
  ];
  return warlordNames.some(w => nameNorm.includes(w));
}
