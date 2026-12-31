// Kho Dữ Liệu Bộ Bài Đại Việt Chiến — bộ gốc 104 lá mới (2026-12-28), các chế độ nhân theo bộ gốc.
export const CARD_CATEGORIES = {
  BASIC: 0,
  EQUIPMENT: 1,
  INSTANT_SCROLL: 2,
  DELAYED_SCROLL: 3
};

export const CARD_SUBTYPES = {
  ATTACK_NORMAL: 0,
  ATTACK_FIRE: 1,
  ATTACK_WATER: 2,
  ATTACK_THUNDER: 2, // Legacy alias for older clients.
  DODGE: 3,
  PEACH: 4,
  WINE: 5,
  WEAPON: 6,
  ARMOR: 7,
  OFFENSIVE_HORSE: 8,
  DEFENSIVE_HORSE: 9,
  FLAWLESS_DEFENSE: 10,
  DISMANTLE: 11,
  SNATCH: 12,
  EX_NIHILO: 13,
  BLOOD_BATTLE: 14,
  DUEL: 14, // Legacy alias for older clients.
  IRON_CHAIN: 15,
  HARVEST: 16,
  GIAC_TOI: 17,
  BARBARIAN_INVASION: 17, // Legacy alias for older clients.
  ARROW_RAIN: 18,
  DAI_HONG_THUY: 19,
  LIGHTNING: 19, // Legacy alias for older clients.
  SUPPLY_SHORTAGE: 20,
  ACEDIA: 21,
  BAI_COC_BACH_DANG: 22,
  THUY_TRIEU_RUT: 23,
  MUON_GUOM_DIET_DICH: 24,
  MO_YEN_TIEC: 25,
  HICH_TUONG_SI: 26,
  BRONZE_DRUM: 27,
  KHO_NHUC_KE: 28,
  TAU_VI_THUONG_SACH: 29,
  PHU_DE_TRUU_TAN: 30
};

export function createCard(id, name, suit, rank, category, subType, desc, range = 1, distMod = 0) {
  if (category === CARD_CATEGORIES.BASIC && subType === CARD_SUBTYPES.ATTACK_NORMAL) name = "Trảm";
  const numericRank = Number(rank);
  const normalizedRank = Number.isFinite(numericRank) ? Math.max(0, Math.min(10, Math.trunc(numericRank))) : 0;
  const suitColor = { Spade: "Đen", Club: "Xanh Dương", Diamond: "Cam", Heart: "Đỏ" }[suit] || suit;
  if (subType === CARD_SUBTYPES.WINE) name = "Miếng Trầu";
  return { id, name, suit: suitColor, rank: normalizedRank, category, subType, desc, range, distMod };
}

function mapLegacyRank(rank) {
  const numeric = Number(rank);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(10, Math.round((numeric - 1) * 10 / 12)));
}

// Bộ 104 lá mới (Bệ hạ chốt 2026-12-28) — đúng từng lá sheet
// 104_La_Chi_Tiet của Dai_Viet_Chien_Bo_104_La_Bai_Moi_0_tu03.xlsx:
// 104 lá, 44 loại, mỗi màu Đỏ/Cam/Đen/Xanh Dương đúng 26 lá, số 1-10
// (không số 0). Mã lá cũ giữ nguyên theo thứ tự xuất hiện của từng loại
// để trận đang lưu không vỡ; màu/số/tầm/khoảng cách/mô tả theo file mới.
// Trống Đồng Đông Sơn và Hổ Phù Trần Triều là bảo vật trang bị (subType 27)
// như engine hiện hành, chức năng đúng mô tả file.
const DECK_104_TABLE = [
  ["D80_TN_S2", "Trảm", "Đen", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L001
  ["D80_TN_S3", "Trảm", "Đen", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L002
  ["D80_TN_S4", "Trảm", "Đen", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L003
  ["D80_TN_S5", "Trảm", "Đen", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L004
  ["D80_TN_S6", "Trảm", "Đen", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L005
  ["D80_TN_S7", "Trảm", "Đen", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L006
  ["D80_TN_C8", "Trảm", "Đen", 4, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L007
  ["D80_TN_C9", "Trảm", "Đen", 4, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L008
  ["D80_TN_C10", "Trảm", "Đen", 6, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L009
  ["D80_TN_CJ", "Trảm", "Xanh Dương", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L010
  ["D80_TN_CQ", "Trảm", "Xanh Dương", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L011
  ["D80_TN_D2", "Trảm", "Cam", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L012
  ["D80_TN_D3", "Trảm", "Cam", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L013
  ["D80_TN_D4", "Trảm", "Cam", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L014
  ["D80_TN_D5", "Trảm", "Cam", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L015
  ["D80_TN_D6", "Trảm", "Cam", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L016
  ["D80_TN_H7", "Trảm", "Cam", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L017
  ["D80_TN_H8", "Trảm", "Cam", 4, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L018
  ["D80_TN_H9", "Trảm", "Đỏ", 1, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L019
  ["D80_TN_D10", "Trảm", "Đỏ", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L020
  ["D80_TN_HJ", "Trảm", "Đỏ", 2, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L021
  ["D80_TN_HQ", "Trảm", "Đỏ", 3, 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", 1, 0], // L022
  ["D80_TL_S8", "Trảm - Thủy", "Xanh Dương", 2, 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L023
  ["D80_TL_S9", "Trảm - Thủy", "Xanh Dương", 3, 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L024
  ["D80_TL_C10", "Trảm - Thủy", "Xanh Dương", 4, 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L025
  ["D80_TL_CJ", "Trảm - Thủy", "Xanh Dương", 6, 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L026
  ["D80_TL_SK", "Trảm - Thủy", "Xanh Dương", 6, 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L027
  ["D80_TL_CA", "Trảm - Thủy", "Xanh Dương", 7, 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L028
  ["D80_TH_D8", "Trảm - Hỏa", "Đỏ", 3, 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L029
  ["D80_TH_D9", "Trảm - Hỏa", "Đỏ", 3, 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L030
  ["D80_TH_H10", "Trảm - Hỏa", "Đỏ", 4, 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L031
  ["D80_TH_DJ", "Trảm - Hỏa", "Đỏ", 5, 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L032
  ["D80_TH_HQ", "Trảm - Hỏa", "Đỏ", 6, 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L033
  ["D80_TH_HA", "Trảm - Hỏa", "Đỏ", 8, 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", 1, 0], // L034
  ["D80_DO_D2", "Đỡ", "Cam", 2, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L035
  ["D80_DO_H3", "Đỡ", "Cam", 2, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L036
  ["D80_DO_D4", "Đỡ", "Cam", 4, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L037
  ["D80_DO_H5", "Đỡ", "Cam", 4, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L038
  ["D80_DO_D6", "Đỡ", "Cam", 5, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L039
  ["D80_DO_H7", "Đỡ", "Cam", 6, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L040
  ["D80_DO_D8", "Đỡ", "Cam", 7, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L041
  ["D80_DO_H9", "Đỡ", "Cam", 8, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L042
  ["D80_DO_D10", "Đỡ", "Cam", 9, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L043
  ["D80_DO_HJ", "Đỡ", "Cam", 10, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L044
  ["D80_DO_DQ", "Đỡ", "Đỏ", 1, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L045
  ["D80_DO_HQ", "Đỡ", "Đỏ", 5, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L046
  ["D80_DO_DK", "Đỡ", "Đỏ", 7, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L047
  ["D80_DO_HK", "Đỡ", "Đỏ", 9, 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", 1, 0], // L048
  ["D80_BC_H2", "Bánh Chưng", "Cam", 8, 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", 1, 0], // L049
  ["D80_BC_H4", "Bánh Chưng", "Đỏ", 5, 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", 1, 0], // L050
  ["D80_BC_H6", "Bánh Chưng", "Đỏ", 7, 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", 1, 0], // L051
  ["D80_BC_H8", "Bánh Chưng", "Đỏ", 8, 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", 1, 0], // L052
  ["D80_BC_H10", "Bánh Chưng", "Đỏ", 8, 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", 1, 0], // L053
  ["D80_BC_HK", "Bánh Chưng", "Đỏ", 10, 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", 1, 0], // L054
  ["D80_HR_C7", "Miếng Trầu", "Đen", 7, 0, 5, "Dùng trước Trảm: Trảm kế tiếp trong lượt cộng 87,5 sát thương, mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối về 70 máu", 1, 0], // L055
  ["D80_HR_D7", "Miếng Trầu", "Xanh Dương", 7, 0, 5, "Dùng trước Trảm: Trảm kế tiếp trong lượt cộng 87,5 sát thương, mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối về 70 máu", 1, 0], // L056
  ["D80_HR_SQ", "Miếng Trầu", "Cam", 6, 0, 5, "Dùng trước Trảm: Trảm kế tiếp trong lượt cộng 87,5 sát thương, mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối về 70 máu", 1, 0], // L057
  ["D80_HR_HJ", "Miếng Trầu", "Đỏ", 6, 0, 5, "Dùng trước Trảm: Trảm kế tiếp trong lượt cộng 87,5 sát thương, mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối về 70 máu", 1, 0], // L058
  ["D80_VK_DA_ThuanThien", "Kiếm Thuận Thiên", "Xanh Dương", 10, 1, 6, "Tầm 2. Trảm của bạn bỏ qua Trang bị Giáp của mục tiêu", 2, 0], // L059
  ["D80_VK_HK_SongCung", "Song Cung Mường Nhạ", "Đen", 8, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2, 0], // L060
  ["D80_VK_SK_SongCung", "Song Cung Mường Nhạ", "Cam", 7, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2, 0], // L061
  ["D80_VK_CQ_NoThan", "Nỏ Thần Kim Quy", "Xanh Dương", 10, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1, 0], // L062
  ["D80_VK_CJ_TruongDao", "Trường Đao Nam Sơn", "Đen", 9, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt này", 3, 0], // L063
  ["D80_VK_DQ_ThuongNgau", "Thương Ngâu Lãng Bạc", "Cam", 8, 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị của mục tiêu", 4, 0], // L064
  ["D80_VK_SA_SungThanCong", "Súng Thần Công Hồ Triều", "Đen", 10, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ số nhỏ hơn 5", 5, 0], // L065
  ["D80_VK_C5_HoaMai", "Thủy Kích Bạch Đằng", "Xanh Dương", 8, 1, 6, "Tầm 4. Khi dùng Trảm thường, được đổi đòn này thành Trảm Thủy", 4, 0], // L066
  ["D80_VK_D9_LiemDao", "Liêm Đao Đống Đa", "Đỏ", 6, 1, 6, "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá", 2, 0], // L067
  ["D80_VK_S7_DoanDao", "Đoản Đao Lam Sơn", "Đen", 6, 1, 6, "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương", 2, 0], // L068
  ["D80_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Xanh Dương", 9, 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn", 1, 0], // L069
  ["D80_AG_DK_KhienMay", "Khiên Mây Bện", "Cam", 9, 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 4 coi như vừa dùng Đỡ; từ 4 trở xuống thất bại", 1, 0], // L070
  ["D80_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Đỏ", 10, 1, 7, "Chặn tối đa 100 sát thương sau giảm Trí, hao dần rồi bị hủy", 1, 0], // L071
  ["D80_AG_C6_GiapTaySon", "Giáp Tây Sơn", "Đen", 9, 1, 7, "Vô hiệu hóa mọi đòn Trảm có số điểm nhỏ hơn 3", 1, 0], // L072
  ["D80_CM_HK_VoiChien", "Voi Chiến Đại Việt", "Đen", 8, 1, 9, "Ngựa thủ: khoảng cách từ mọi người tới bạn tăng 1", 1, 1], // L073
  ["D80_CM_CK_VoiChien", "Voi Chiến Đại Việt", "Cam", 9, 1, 9, "Ngựa thủ: khoảng cách từ mọi người tới bạn tăng 1", 1, 1], // L074
  ["D80_CM_SJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Đen", 5, 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1", 1, -1], // L075
  ["D80_CM_DJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Xanh Dương", 5, 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1", 1, -1], // L076
  ["D80_CM_S6_ThuyenBachDang", "Thuyền Bạch Đằng", "Xanh Dương", 8, 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách", 1, -1], // L077
  ["D80_XT_SK", "Xích Tâm Tỏa", "Đen", 8, 2, 15, "Chọn tối đa 2 mục tiêu đưa vào hoặc thoát trạng thái xích (cùng nhận sát thương Hỏa/Thủy lan truyền), hoặc đổi lá này lấy 1 lá mới", 1, 0], // L078
  ["D80_XT_CA", "Xích Tâm Tỏa", "Xanh Dương", 8, 2, 15, "Chọn tối đa 2 mục tiêu đưa vào hoặc thoát trạng thái xích (cùng nhận sát thương Hỏa/Thủy lan truyền), hoặc đổi lá này lấy 1 lá mới", 1, 0], // L079
  ["D80_BV_SK_TrongDong", "Trống Đồng Đông Sơn", "Đen", 6, 1, 27, "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt", 1, 0], // L080
  ["D80_BV_H4_HoPhu", "Hổ Phù Trần Triều", "Cam", 5, 1, 27, "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá", 1, 0], // L081
  ["D80_CN_HA_DieuKe", "Diệu Kế Phá Mưu", "Đen", 10, 2, 10, "Vô hiệu hóa 1 Cẩm Nang đang chờ xử lý", 1, 0], // L082
  ["D80_CN_CQ_VuonKhong", "Vườn Không Nhà Trống", "Xanh Dương", 9, 2, 11, "Hủy 1 lá trên tay úp hoặc 1 trang bị của 1 mục tiêu", 1, 0], // L083
  ["D80_CN_SK_DotKich", "Đột Kích Trộm Lương", "Đen", 7, 2, 12, "Lấy 1 lá trên tay úp hoặc 1 trang bị của mục tiêu trong khoảng cách 1 về tay mình", 1, 0], // L084
  ["D80_CN_H3_DungBinh", "Dụng Binh Như Thần", "Đỏ", 10, 2, 13, "Rút 2 lá bài", 1, 0], // L085
  ["D80_CN_HuyetChien", "Huyết Chiến", "Cam", 10, 2, 14, "Chọn 1 mục tiêu: hai bên luân phiên đánh Trảm, đối phương đánh trước; người dừng trước chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí", 1, 0], // L086
  ["D80_CN_D4_MoKho", "Mở Kho Cứu Tế", "Xanh Dương", 5, 2, 16, "Lật số lá bằng số người còn sống, lần lượt mỗi người chọn 1 lá nhận vào tay", 1, 0], // L087
  ["D80_CN_GiacToi", "Giặc Tới", "Đen", 9, 2, 17, "Mọi người khác phải đánh 1 Trảm, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí", 1, 0], // L088
  ["D80_CN_MuaTen", "Mưa Tên Liên Châu", "Xanh Dương", 10, 2, 18, "Mọi người khác phải đánh 1 Đỡ, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí", 1, 0], // L089
  ["D80_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Đen", 5, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí", 1, 0], // L090
  ["D80_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Xanh Dương", 4, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí", 1, 0], // L091
  ["D80_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Xanh Dương", 6, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí", 1, 0], // L092
  ["D80_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Đen", 5, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng lá này", 1, 0], // L093
  ["D80_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Xanh Dương", 4, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng lá này", 1, 0], // L094
  ["D80_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Đỏ", 10, 2, 25, "Lần lượt từng người bị mất máu được hồi 70 máu", 1, 0], // L095
  ["D80_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Đỏ", 9, 2, 26, "Bạn và 1 người khác bạn chọn bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1; hoặc đổi lá này lấy 1 lá mới", 1, 0], // L096
  ["D80_CN_S3_KhoNhuc", "Khổ Nhục Kế", "Đen", 4, 2, 28, "Nhận sát thương gốc = 2,5 × Võ của bạn × 70/120 qua giảm Trí, sau đó rút 3 lá bài", 1, 0], // L097
  ["D80_CN_C8_TauVi", "Tẩu Vi Thượng Sách", "Xanh Dương", 5, 2, 29, "Bỏ 1 Trang bị của chính mình, rút 2 lá bài", 1, 0], // L098
  ["D80_CN_D5_PhuDe", "Phủ Để Trừu Tân", "Xanh Dương", 3, 2, 30, "Đưa 1 Trang bị của mục tiêu về tay họ, sau đó rút 1 lá bài", 1, 0], // L099
  ["D80_TH_CA_SamSet", "Đại Hồng Thủy", "Xanh Dương", 9, 3, 19, "Phán xét đầu lượt: bài Đen số 1-6 chịu sát thương Thủy gốc = 7,5 × Võ người ghim lá qua giảm Trí; trượt chuyển cho người kế tiếp", 1, 0], // L100
  ["D80_TH_DQ_CatLuong", "Cắt Đường Lương", "Cam", 7, 3, 20, "Phán xét đầu lượt mục tiêu: không phải Xanh Dương thì bỏ qua pha rút bài", 1, 0], // L101
  ["D80_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Đỏ", 7, 3, 21, "Phán xét đầu lượt mục tiêu: không phải Đỏ thì bỏ qua pha hành động", 1, 0], // L102
  ["D80_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Đen", 7, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét: Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi", 1, 0], // L103
  ["D80_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Xanh Dương", 7, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét: Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi", 1, 0], // L104
];
export function createDeck104() {
  return DECK_104_TABLE.map(([id, name, suit, rank, category, subType, desc, range, distMod]) =>
    ({ id, name, suit, rank, category, subType, desc, range, distMod }));
}
// Tên cũ giữ tương thích test/client: createDeck80 nay trả bộ 104 lá mới.
export function createDeck80() { return createDeck104(); }

// Bộ catalog mở rộng 168 lá (tên cũ createDeck150 giữ tương thích test/client cũ;
// bộ theo chế độ thật là createDeck(104/130/208)).
export function createDeck168() {
  const list = [];

  // ==========================================
  // 1. TRẢM THƯỜNG — 42 LÁ (21 Đen, 21 Đỏ)
  // ==========================================
  // Bài Đen × 11: 2..Q
  const spadeRanks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  for (let r of spadeRanks) {
    list.push(createCard(`D150_TN_S${r}`, "Trảm Thường", "Spade", mapLegacyRank(r), 0, 0, "Tấn công gây 1 sát thương thường"));
  }
  // Bài Xanh Dương × 10: 2..J
  const clubRanks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  for (let r of clubRanks) {
    list.push(createCard(`D150_TN_C${r}`, "Trảm Thường", "Club", mapLegacyRank(r), 0, 0, "Tấn công gây 1 sát thương thường"));
  }
  // Bài Cam × 10: 2..J
  const diaRanks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  for (let r of diaRanks) {
    list.push(createCard(`D150_TN_D${r}`, "Trảm Thường", "Diamond", mapLegacyRank(r), 0, 0, "Tấn công gây 1 sát thương thường"));
  }
  // Bài Đỏ × 11: 2..Q
  const heartRanks = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  for (let r of heartRanks) {
    list.push(createCard(`D150_TN_H${r}`, "Trảm Thường", "Heart", mapLegacyRank(r), 0, 0, "Tấn công gây 1 sát thương thường"));
  }

  // ==========================================
  // 2. TRẢM - THỦY — 12 LÁ (Toàn bộ Bài Đen)
  // ==========================================
  const thuyRanks = [8, 9, 10, 11, 12, 13];
  for (let r of thuyRanks) {
    list.push(createCard(`D150_TL_S${r}`, "Trảm - Thủy", "Spade", mapLegacyRank(r), 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
    list.push(createCard(`D150_TL_C${r}`, "Trảm - Thủy", "Club", mapLegacyRank(r), 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
  }

  // ==========================================
  // 3. TRẢM - HỎA — 12 LÁ (Toàn bộ Bài Đỏ)
  // ==========================================
  const hoaRanks = [8, 9, 10, 11, 12, 13];
  for (let r of hoaRanks) {
    list.push(createCard(`D150_TH_D${r}`, "Trảm - Hỏa", "Diamond", mapLegacyRank(r), 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
    list.push(createCard(`D150_TH_H${r}`, "Trảm - Hỏa", "Heart", mapLegacyRank(r), 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
  }

  // ==========================================
  // 4. ĐỠ — 26 LÁ (Toàn bộ Bài Đỏ)
  // ==========================================
  for (let r = 1; r <= 13; r++) {
    list.push(createCard(`D150_DO_D${r}`, "Đỡ", "Diamond", mapLegacyRank(r), 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương"));
    list.push(createCard(`D150_DO_H${r}`, "Đỡ", "Heart", mapLegacyRank(r), 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương"));
  }

  // ==========================================
  // 5. BÁNH CHƯNG — 12 LÁ (Toàn bộ Bài Đỏ từ 2 đến K)
  // ==========================================
  for (let r = 2; r <= 13; r++) {
    list.push(createCard(`D150_BC_H${r}`, "Bánh Chưng", "Heart", mapLegacyRank(r), 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));
  }

  // ==========================================
  // 6. HỦ RƯỢU — 7 LÁ (7 lá)
  // ==========================================
  list.push(createCard("D150_HR_CJ", "Miếng Trầu", "Club", 8, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));
  list.push(createCard("D150_HR_DJ", "Miếng Trầu", "Diamond", 8, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));
  list.push(createCard("D150_HR_SQ", "Miếng Trầu", "Spade", 8, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));
  list.push(createCard("D150_HR_CQ", "Miếng Trầu", "Club", 8, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));
  list.push(createCard("D150_HR_DK", "Miếng Trầu", "Diamond", 9, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));
  list.push(createCard("D150_HR_SK", "Miếng Trầu", "Spade", 9, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));
  list.push(createCard("D150_HR_HA", "Miếng Trầu", "Heart", 0, 0, 5, "Dùng trước Trảm: Trảm kế tiếp cộng 87,5 sát thương; hoặc tự cứu khi hấp hối về 70 máu"));

  // ==========================================
  // 7. XÍCH TÂM TỎA — 4 LÁ (Toàn bộ Bài Đen: 4 lá)
  // ==========================================
  list.push(createCard("D150_XT_SQ", "Xích Tâm Tỏa", "Spade", 8, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"));
  list.push(createCard("D150_XT_CQ", "Xích Tâm Tỏa", "Club", 8, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"));
  list.push(createCard("D150_XT_SK", "Xích Tâm Tỏa", "Spade", 9, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"));
  list.push(createCard("D150_XT_CA", "Xích Tâm Tỏa", "Club", 0, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"));

  // ==========================================
  // 8. VŨ KHÍ — 12 LÁ (Mỗi loại 2 lá)
  // ==========================================
  list.push(createCard("D150_VK_DA_ThuanThien", "Kiếm Thuận Thiên", "Diamond", 0, 1, 6, "Tầm 2. Trảm bỏ qua Trang bị Giáp của mục tiêu", 2));
  list.push(createCard("D150_VK_D2_ThuanThien", "Kiếm Thuận Thiên", "Diamond", 1, 1, 6, "Tầm 2. Trảm bỏ qua Trang bị Giáp của mục tiêu", 2));
  list.push(createCard("D150_VK_HK_SongCung", "Song Cung Mường Nhạ", "Heart", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá trên tay ép chịu sát thương", 2));
  list.push(createCard("D150_VK_SK_SongCung", "Song Cung Mường Nhạ", "Spade", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá trên tay ép chịu sát thương", 2));
  list.push(createCard("D150_VK_CQ_NoThan", "Nỏ Thần Kim Quy", "Club", 8, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1));
  list.push(createCard("D150_VK_SA_NoThan", "Nỏ Thần Kim Quy", "Spade", 0, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1));
  list.push(createCard("D150_VK_CJ_TruongDao", "Trường Đao Nam Sơn", "Club", 8, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này", 3));
  list.push(createCard("D150_VK_DQ_TruongDao", "Trường Đao Nam Sơn", "Diamond", 8, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này", 3));
  list.push(createCard("D150_VK_DQ_ThuongNgau", "Thương Ngâu Lãng Bạc", "Diamond", 8, 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị", 4));
  list.push(createCard("D150_VK_C5_ThuongNgau", "Thương Ngâu Lãng Bạc", "Club", 3, 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị", 4));
  list.push(createCard("D150_VK_SA_SungThanCong", "Súng Thần Công Hồ Triều", "Spade", 0, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5", 5));
  list.push(createCard("D150_VK_DA_SungThanCong", "Súng Thần Công Hồ Triều", "Diamond", 0, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5", 5));

  // ==========================================
  // 9. ÁO GIÁP — 6 LÁ (Mỗi loại 2 lá)
  // ==========================================
  list.push(createCard("D150_AG_CK_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Club", 9, 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn"));
  list.push(createCard("D150_AG_S2_GiapDong", "Giáp Đồng Sơn Ngự Chúng", "Spade", 1, 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn"));
  list.push(createCard("D150_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, nếu lá phán xét lớn hơn 4 thì coi như vừa sử dụng lá Đỡ; từ 4 trở xuống thất bại"));
  list.push(createCard("D150_AG_C2_KhienMay", "Khiên Mây Bện", "Club", 1, 1, 7, "Khi cần Đỡ: lật phán xét, nếu lá phán xét lớn hơn 4 thì coi như vừa sử dụng lá Đỡ; từ 4 trở xuống thất bại"));
  list.push(createCard("D150_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 0, 1, 7, "Chặn tối đa 2 máu sát thương (100 máu sau giảm Trí ở hệ máu lớn), rồi bị hủy"));
  list.push(createCard("D150_AG_D3_AoBao", "Áo Bào Hoàng Tộc", "Diamond", 2, 1, 7, "Chặn tối đa 2 máu sát thương (100 máu sau giảm Trí ở hệ máu lớn), rồi bị hủy"));

  // ==========================================
  // 10. CHIẾN MÃ — 7 LÁ (3 Voi Chiến, 4 Ngựa Trắng)
  // ==========================================
  list.push(createCard("D150_CM_HK_VoiChien", "Voi Chiến Đại Việt", "Heart", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1));
  list.push(createCard("D150_CM_CK_VoiChien", "Voi Chiến Đại Việt", "Club", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1));
  list.push(createCard("D150_CM_DK_VoiChien", "Voi Chiến Đại Việt", "Diamond", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1));
  list.push(createCard("D150_CM_SJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Spade", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1));
  list.push(createCard("D150_CM_DJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Diamond", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1));
  list.push(createCard("D150_CM_CJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Club", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1));
  list.push(createCard("D150_CM_H5_NguaTrang", "Ngựa Trắng Thuần Nông", "Heart", 3, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1));

  list.push(createCard("D150_BV_SK_TrongDong", "Trống Đồng Đông Sơn", "Spade", 9, 1, 27, "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"));

  // ==========================================
  // 11. CẨM NANG TỨC THỜI — 14 LÁ
  // ==========================================
  list.push(createCard("D150_CN_HA_DieuKe", "Diệu Kế Phá Mưu", "Heart", 0, 2, 10, "Vô hiệu hóa 1 Cẩm Nang"));
  list.push(createCard("D150_CN_SA_DieuKe", "Diệu Kế Phá Mưu", "Spade", 0, 2, 10, "Vô hiệu hóa 1 Cẩm Nang"));
  list.push(createCard("D150_CN_CQ_VuonKhong", "Vườn Không Nhà Trống", "Club", 8, 2, 11, "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"));
  list.push(createCard("D150_CN_S3_VuonKhong", "Vườn Không Nhà Trống", "Spade", 2, 2, 11, "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"));
  list.push(createCard("D150_CN_SK_DotKich", "Đột Kích Trộm Lương", "Spade", 9, 2, 12, "Cướp 1 lá trong vùng chơi của 1 mục tiêu trong cự ly 1 của Ngựa"));
  list.push(createCard("D150_CN_H3_DungBinh", "Dụng Binh Như Thần", "Heart", 2, 2, 13, "Rút 2 lá bài từ xấp bài"));
  list.push(createCard("D150_CN_S7_GiacToi", "Giặc Tới", "Spade", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"));
  list.push(createCard("D150_CN_C7_GiacToi", "Giặc Tới", "Club", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"));
  list.push(createCard("D150_CN_HA_MuaTen", "Mưa Tên Liên Châu", "Heart", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"));
  list.push(createCard("D150_CN_DA_MuaTen", "Mưa Tên Liên Châu", "Diamond", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"));
  list.push(createCard("D150_CN_DA_HuyetChien", "Huyết Chiến", "Diamond", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"));
  list.push(createCard("D150_CN_SA_HuyetChien", "Huyết Chiến", "Spade", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"));
  list.push(createCard("D150_CN_H3_MoKho", "Mở Kho Cứu Tế", "Heart", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"));
  list.push(createCard("D150_CN_D4_MoKho", "Mở Kho Cứu Tế", "Diamond", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"));
  list.push(createCard("D150_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 1, 2, 23, "Chọn 1 người có bài trên tay: người đó buộc đưa bạn 1 lá trên tay; sau đó người ít bài hơn nhận 1 sát thương Thủy"));
  list.push(createCard("D150_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 2, 2, 23, "Chọn 1 người có bài trên tay: người đó buộc đưa bạn 1 lá trên tay; sau đó người ít bài hơn nhận 1 sát thương Thủy"));
  list.push(createCard("D150_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Diamond", 8, 2, 23, "Chọn 1 người có bài trên tay: người đó buộc đưa bạn 1 lá trên tay; sau đó người ít bài hơn nhận 1 sát thương Thủy"));
  list.push(createCard("D150_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 8, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"));
  list.push(createCard("D150_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 9, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"));
  list.push(createCard("D150_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Heart", 0, 2, 25, "Lần lượt từng người chơi bị mất Máu được hồi 1 Máu"));
  list.push(createCard("D150_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Diamond", 9, 2, 26, "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."));

  // ==========================================
  // 12. CẨM NANG TRÌ HOÃN — 4 LÁ (1 Đại Hồng Thủy, 2 Cắt Lương, 1 Trầm Ảo)
  // ==========================================
  list.push(createCard("D150_TH_CA_SamSet", "Đại Hồng Thủy", "Club", 0, 3, 19, "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế"));
  list.push(createCard("D150_TH_DQ_CatLuong", "Cắt Đường Lương", "Diamond", 8, 3, 20, "Phán xét: Không phải bài Xanh Dương -> bỏ qua Rút bài"));
  list.push(createCard("D150_TH_C4_CatLuong", "Cắt Đường Lương", "Club", 2, 3, 20, "Phán xét: Không phải bài Xanh Dương -> bỏ qua Rút bài"));
  list.push(createCard("D150_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Heart", 9, 3, 21, "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"));
  list.push(createCard("D150_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Spade", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Xanh Dương hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Cam hành động được tiếp tục, sau đó Bãi Cọc rời đi"));
  list.push(createCard("D150_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Club", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Xanh Dương hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Cam hành động được tiếp tục, sau đó Bãi Cọc rời đi"));

  return list;
}

// Bộ 144 cũ giữ cho test/tương thích, không chế độ nào dùng nữa:
// 2v2 chuyển sang bộ 104 lá mới đúng bản mô phỏng Iter6C (2026-12-28).
export function createDeck144() {
  // Làm lại lá bài 2026-12-28: bảng tường minh, không nhân bản cơ học bộ 104.
  // Trảm46 (thường34/Hỏa6/Thủy6) Đỡ34 Bánh6 Trầu6 Cẩm29 Trang23;
  // bốn màu mỗi màu đúng 36 lá; số 7 đúng 10 lá cho Thất Trảm;
  // mô tả ghi số thật hệ máu lớn. Giáp cũ giữ nguyên hiệu ứng,
  // Áo Bào Hoàng Tộc chặn 100 máu sau giảm Trí rồi vỡ.
  const specs = [];
  const add = (count, name, category, subType, desc, suits, range = 1, distMod = 0) => {
    for (let i = 0; i < count; i++)
      specs.push({ name, category, subType, desc, suit: suits[i % suits.length], range, distMod });
  };
  const S4 = ["Đỏ", "Cam", "Đen", "Xanh Dương"];
  add(34, "Trảm", 0, 0, "Tấn công 1 mục tiêu trong tầm: gây sát thương bằng 2,5 × Võ Lực, qua giảm Trí của mục tiêu", S4);
  add(6, "Trảm - Hỏa", 0, 1, "Tấn công gây sát thương Hỏa bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", ["Đỏ", "Cam"]);
  add(6, "Trảm - Thủy", 0, 2, "Tấn công gây sát thương Thủy bằng 2,5 × Võ Lực, lan qua Xích Tâm Tỏa", ["Đen", "Xanh Dương"]);
  add(34, "Đỡ", 0, 3, "Chặn trọn 1 đòn Trảm hoặc Mưa Tên Liên Châu, không nhận sát thương", S4);
  add(6, "Bánh Chưng", 0, 4, "Hồi 70 máu; cứu hấp hối hồi về 70 máu tính từ 0", ["Đỏ", "Cam"]);
  add(6, "Miếng Trầu", 0, 5, "Dùng trước Trảm: Trảm kế tiếp trong lượt cộng 87,5 sát thương, mỗi lượt tối đa 1 Miếng Trầu; hoặc tự cứu khi hấp hối về 70 máu", ["Cam", "Xanh Dương", "Đỏ", "Đen"]);
  // Cẩm Nang 29
  add(2, "Xích Tâm Tỏa", 2, 15, "Chọn tối đa 2 mục tiêu đưa vào hoặc thoát trạng thái xích (cùng nhận sát thương Hỏa/Thủy lan truyền), hoặc đổi lá này lấy 1 lá mới", ["Đen", "Xanh Dương"]);
  add(2, "Diệu Kế Phá Mưu", 2, 10, "Vô hiệu hóa 1 Cẩm Nang đang chờ xử lý", ["Đỏ", "Đen"]);
  add(2, "Vườn Không Nhà Trống", 2, 11, "Hủy 1 lá trên tay úp hoặc 1 trang bị của 1 mục tiêu", ["Xanh Dương", "Đen"]);
  add(2, "Đột Kích Trộm Lương", 2, 12, "Lấy 1 lá trên tay úp hoặc 1 trang bị của mục tiêu trong khoảng cách 1 về tay mình", ["Đen", "Cam"]);
  add(3, "Dụng Binh Như Thần", 2, 13, "Rút 2 lá bài", ["Đỏ", "Cam", "Xanh Dương"]);
  add(2, "Huyết Chiến", 2, 14, "Chọn 1 mục tiêu: hai bên luân phiên đánh Trảm, đối phương đánh trước; người dừng trước chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí", ["Cam", "Đỏ"]);
  add(1, "Mở Kho Cứu Tế", 2, 16, "Lật số lá bằng số người còn sống, lần lượt mỗi người chọn 1 lá nhận vào tay", ["Cam"]);
  add(1, "Giặc Tới", 2, 17, "Mọi người khác phải đánh 1 Trảm, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí", ["Đen"]);
  add(2, "Mưa Tên Liên Châu", 2, 18, "Mọi người khác phải đánh 1 Đỡ, không đánh chịu sát thương gốc = 2,5 × Võ người dùng lá, qua giảm Trí", ["Đỏ", "Cam"]);
  add(2, "Thủy Triều Rút", 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá; nếu lá không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu sát thương Thủy gốc = 2,5 × Võ người dùng lá, qua giảm Trí", ["Đỏ", "Xanh Dương"]);
  add(1, "Mượn Gươm Diệt Địch", 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng lá này", ["Xanh Dương"]);
  add(1, "Mở Yến Tiệc", 2, 25, "Lần lượt từng người bị mất máu được hồi 70 máu", ["Đỏ"]);
  add(1, "Hịch Tướng Sĩ", 2, 26, "Bạn và 1 người khác bạn chọn bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1; hoặc đổi lá này lấy 1 lá mới", ["Cam"]);
  add(1, "Khổ Nhục Kế", 2, 28, "Nhận sát thương gốc = 2,5 × Võ của bạn × 70/120 qua giảm Trí, sau đó rút 3 lá bài", ["Đen"]);
  add(1, "Đại Hồng Thủy", 3, 19, "Phán xét đầu lượt: bài Đen số 1-6 chịu sát thương Thủy gốc = 7,5 × Võ người ghim lá qua giảm Trí; trượt chuyển cho người kế tiếp", ["Xanh Dương"]);
  add(2, "Cắt Đường Lương", 3, 20, "Phán xét đầu lượt mục tiêu: không phải Xanh Dương thì bỏ qua pha rút bài", ["Cam", "Xanh Dương"]);
  add(1, "Trầm Ảo Sa Bẫy", 3, 21, "Phán xét đầu lượt mục tiêu: không phải Đỏ thì bỏ qua pha hành động", ["Đỏ"]);
  add(2, "Bãi Cọc Bạch Đằng", 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét: Đen/Xanh Dương hủy hành động và chịu sát thương gốc = 2,5 × Võ người ghim lá qua giảm Trí; Đỏ/Cam hành động tiếp tục, sau đó Bãi Cọc rời đi", ["Đen", "Xanh Dương"]);
  // Trang bị 23: vũ khí 9, giáp 6, ngựa công 4, ngựa thủ 4
  add(1, "Kiếm Thuận Thiên", 1, 6, "Tầm 2. Trảm của bạn bỏ qua Trang bị Giáp của mục tiêu", ["Cam"], 2);
  add(2, "Song Cung Mường Nhạ", 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", ["Đỏ", "Đen"], 2);
  add(1, "Nỏ Thần Kim Quy", 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", ["Xanh Dương"], 1);
  add(1, "Trường Đao Nam Sơn", 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt này", ["Xanh Dương"], 3);
  add(1, "Thương Ngâu Lãng Bạc", 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị của mục tiêu", ["Cam"], 4);
  add(1, "Súng Thần Công Hồ Triều", 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ số nhỏ hơn 5", ["Đen"], 5);
  add(1, "Thủy Kích Bạch Đằng", 1, 6, "Tầm 4. Khi dùng Trảm thường, được đổi đòn này thành Trảm Thủy", ["Xanh Dương"], 4);
  add(1, "Đoản Đao Lam Sơn", 1, 6, "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương", ["Đen"], 2);
  add(2, "Giáp Đồng Sơn Ngự Chúng", 1, 7, "Vô hiệu hóa Trảm Thường và Cẩm Nang sát thương đa mục tiêu; khi chịu sát thương Thủy chịu thêm 90 sát thương chuẩn", ["Xanh Dương", "Đen"]);
  add(2, "Khiên Mây Bện", 1, 7, "Khi cần Đỡ: lật phán xét, số lớn hơn 4 coi như vừa dùng Đỡ; từ 4 trở xuống thất bại", ["Cam", "Xanh Dương"]);
  add(1, "Áo Bào Hoàng Tộc", 1, 7, "Chặn tối đa 100 sát thương sau giảm Trí, hao dần rồi bị hủy", ["Đỏ"]);
  add(1, "Giáp Tây Sơn", 1, 7, "Vô hiệu hóa mọi đòn Trảm có số điểm nhỏ hơn 3", ["Xanh Dương"]);
  add(3, "Ngựa Trắng Thuần Nông", 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1", ["Đen", "Cam", "Xanh Dương"], 1, -1);
  add(1, "Thuyền Bạch Đằng", 1, 8, "Ngựa công: khoảng cách từ bạn tới mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách", ["Đen"], 1, -1);
  add(4, "Voi Chiến Đại Việt", 1, 9, "Ngựa thủ: khoảng cách từ mọi người tới bạn tăng 1", S4, 1, 1);
  // Cân bốn màu đúng 36 lá/màu: giữ Hỏa Đỏ/Cam, Thủy Đen/Xanh Dương,
  // Bánh Chưng Đỏ/Cam; các lá còn lại rải đều phần màu còn thiếu.
  const fixed = new Set(["Trảm - Hỏa", "Trảm - Thủy", "Bánh Chưng"]);
  const quota = Object.fromEntries(S4.map((suit) => [suit, 36]));
  for (const c of specs) if (fixed.has(c.name)) quota[c.suit]--;
  const flexSuits = S4.flatMap((suit) => Array(quota[suit]).fill(suit));
  let flexIndex = 0;
  for (const c of specs) if (!fixed.has(c.name)) c.suit = flexSuits[(flexIndex++ * 37) % flexSuits.length];
  // Số 0-10 gần đều, số 7 đúng 10 lá; rải số theo bước 7 để không dồn một loại.
  const rankPool = [];
  for (let r = 0; r <= 10; r++) for (let i = 0; i < (r === 7 ? 10 : [0, 5, 8, 10].includes(r) ? 14 : 13); i++) rankPool.push(r);
  return specs.map((c, i) => ({
    id: `D144_${String(i + 1).padStart(3, "0")}_${c.subType}`,
    name: c.name, suit: c.suit, rank: rankPool[(i * 7) % rankPool.length],
    category: c.category, subType: c.subType, desc: c.desc, range: c.range, distMod: c.distMod
  }));
}
// Quy mô theo chế độ, nhân từ bộ gốc 104 lá mới (2026-12-28):
// 104 = 1 bộ gốc (1v1, 2v2, FFA 4, boss, brawl, Chiến Dịch);
// 130 = 104 + 26 lá bổ sung cân tỉ lệ (Vương Triều 5 người);
// 208 = 2 bộ gốc (Quốc Chiến/4v4/FFA 8/Vương Triều 8 người).
export function createDeck(mode = 104) {
  // Thẻ #18: bộ legacy 144 (14 lá số 0) khóa khỏi bề mặt chế độ/catalog;
  // createDeck144 chỉ còn import trực tiếp cho test/tương thích cũ, không mode nào gọi.
  const base = createDeck104();
  const clone = (card, suffix) => ({...card, id: card.id + suffix});
  if (mode >= 208) return [...base, ...base.map(c => clone(c, ":b2"))];
  if (mode >= 130) {
    // Thẻ #18 (Binh Bộ đề xuất): cân màu 33/33/32/32 giữ tỉ lệ loại —
    // 26 lá bổ sung gồm Đỏ7/Cam7/Đen6/Xanh Dương6, chọn rải số trong từng màu.
    const takeColor = (pred, suit, n) => {
      const pool = base.filter(c => pred(c) && c.suit === suit);
      return Array.from({ length: n }, (_, i) => pool[Math.floor(i * pool.length / n)]);
    };
    const byName = (name) => base.filter(c => c.name === name);
    const extra = [
      ...takeColor(c => c.subType === 0, "Đỏ", 2), ...takeColor(c => c.subType === 0, "Cam", 1),
      ...takeColor(c => c.subType === 0, "Đen", 1), ...takeColor(c => c.subType === 0, "Xanh Dương", 1),
      ...takeColor(c => c.subType === 1, "Đỏ", 2), ...takeColor(c => c.subType === 2, "Xanh Dương", 2),
      ...takeColor(c => c.subType === 3, "Đỏ", 1), ...takeColor(c => c.subType === 3, "Cam", 3),
      ...takeColor(c => c.subType === 4, "Đỏ", 1), ...takeColor(c => c.subType === 5, "Xanh Dương", 1),
      ...byName("Song Cung Mường Nhạ").filter(c => c.suit === "Đen"), ...byName("Trường Đao Nam Sơn"),
      ...byName("Súng Thần Công Hồ Triều"), ...byName("Thương Ngâu Lãng Bạc"), ...byName("Nỏ Thần Kim Quy"),
      ...byName("Diệu Kế Phá Mưu"), ...byName("Vườn Không Nhà Trống"), ...byName("Đột Kích Trộm Lương"),
      ...byName("Dụng Binh Như Thần"), ...byName("Huyết Chiến"), ...byName("Cắt Đường Lương")
    ].map(c => clone(c, ":b5"));
    return [...base, ...extra];
  }
  return base;
}

export function createDeck150() { return createDeck168(); }
export function createFullDeck104() { return createDeck104(); }
export function createDeck52() { return createDeck104(); }

export function isSlash(card) {
  return card && (card.subType === CARD_SUBTYPES.ATTACK_NORMAL || card.subType === CARD_SUBTYPES.ATTACK_FIRE || card.subType === CARD_SUBTYPES.ATTACK_WATER);
}

export function isDodge(card) {
  return card && card.subType === CARD_SUBTYPES.DODGE;
}

export function isPeach(card) {
  return card && card.subType === CARD_SUBTYPES.PEACH;
}

export function isWine(card) {
  return card && card.subType === CARD_SUBTYPES.WINE;
}
