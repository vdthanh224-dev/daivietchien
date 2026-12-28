// Kho Dữ Liệu Bộ Bài Đại Việt Chiến Chuẩn Hóa Theo ĐẶC TẢ CẤU TRÚC BỘ BÀI 2v2 (80 Lá) & 8 NGƯỜI (150 Lá)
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
  const normalizedRank = Number.isFinite(numericRank) && numericRank >= 10 ? mapLegacyRank(numericRank) : Math.max(0, Math.min(10, (numericRank || 0) >= 9 && [...String(id)].reduce((a,c)=>a+c.charCodeAt(0),0) % 2 === 0 ? 10 : (numericRank || 0)));
  const suitColor = { Spade: "Đen", Club: "Xanh Dương", Diamond: "Cam", Heart: "Đỏ" }[suit] || suit;
  if (subType === CARD_SUBTYPES.WINE) name = "Miếng Trầu";
  return { id, name, suit: suitColor, rank: normalizedRank, category, subType, desc, range, distMod };
}

function mapLegacyRank(rank) {
  const numeric = Number(rank);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(10, Math.round((numeric - 1) * 10 / 12)));
}

export function createDeck80() {
  const list = [];

  // ==========================================
  // 1. TRẢM THƯỜNG — 22 LÁ (11 Đen, 11 Đỏ)
  // ==========================================
  // Trảm Thường Đen — 11 lá
  list.push(createCard("D80_TN_S2", "Trảm Thường", "Spade", 1, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_S3", "Trảm Thường", "Spade", 2, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_S4", "Trảm Thường", "Spade", 2, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_S5", "Trảm Thường", "Spade", 3, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_S6", "Trảm Thường", "Spade", 4, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_S7", "Trảm Thường", "Spade", 5, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_C8", "Trảm Thường", "Club", 5, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_C9", "Trảm Thường", "Club", 6, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_C10", "Trảm Thường", "Club", 7, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_CJ", "Trảm Thường", "Club", 8, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_CQ", "Trảm Thường", "Club", 8, 0, 0, "Tấn công gây 1 sát thương thường"));

  // Trảm Thường Đỏ — 11 lá
  list.push(createCard("D80_TN_D2", "Trảm Thường", "Diamond", 1, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_D3", "Trảm Thường", "Diamond", 2, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_D4", "Trảm Thường", "Diamond", 2, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_D5", "Trảm Thường", "Diamond", 3, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_D6", "Trảm Thường", "Diamond", 4, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_H7", "Trảm Thường", "Heart", 5, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_H8", "Trảm Thường", "Heart", 5, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_H9", "Trảm Thường", "Heart", 6, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_D10", "Trảm Thường", "Diamond", 7, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_HJ", "Trảm Thường", "Heart", 8, 0, 0, "Tấn công gây 1 sát thương thường"));
  list.push(createCard("D80_TN_HQ", "Trảm Thường", "Heart", 8, 0, 0, "Tấn công gây 1 sát thương thường"));

  // ==========================================
  // 2. TRẢM - THỦY — 6 LÁ (Toàn bộ Đen)
  // ==========================================
  list.push(createCard("D80_TL_S8", "Trảm - Thủy", "Spade", 5, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TL_S9", "Trảm - Thủy", "Spade", 6, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TL_C10", "Trảm - Thủy", "Club", 7, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TL_CJ", "Trảm - Thủy", "Club", 8, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TL_SK", "Trảm - Thủy", "Spade", 9, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TL_CA", "Trảm - Thủy", "Club", 0, 0, 2, "Tấn công gây 1 sát thương thuộc tính Thủy, lan qua Xích Tâm Tỏa"));

  // ==========================================
  // 3. TRẢM - HỎA — 6 LÁ (Toàn bộ Đỏ)
  // ==========================================
  list.push(createCard("D80_TH_D8", "Trảm - Hỏa", "Diamond", 5, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TH_D9", "Trảm - Hỏa", "Diamond", 6, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TH_H10", "Trảm - Hỏa", "Heart", 7, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TH_DJ", "Trảm - Hỏa", "Diamond", 8, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TH_HQ", "Trảm - Hỏa", "Heart", 8, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));
  list.push(createCard("D80_TH_HA", "Trảm - Hỏa", "Heart", 0, 0, 1, "Tấn công gây 1 sát thương thuộc tính Hỏa, lan qua Xích Tâm Tỏa"));

  // ==========================================
  // 4. ĐỠ — 14 LÁ (Toàn bộ Đỏ)
  // ==========================================
  list.push(createCard("D80_DO_D2", "Đỡ", "Diamond", 1, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_H3", "Đỡ", "Heart", 2, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_D4", "Đỡ", "Diamond", 2, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_H5", "Đỡ", "Heart", 3, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_D6", "Đỡ", "Diamond", 4, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_H7", "Đỡ", "Heart", 5, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_D8", "Đỡ", "Diamond", 5, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_H9", "Đỡ", "Heart", 6, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_D10", "Đỡ", "Diamond", 7, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_HJ", "Đỡ", "Heart", 8, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_DQ", "Đỡ", "Diamond", 8, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_HQ", "Đỡ", "Heart", 8, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_DK", "Đỡ", "Diamond", 9, 0, 3, "Hóa giải 1 đòn Trảm"));
  list.push(createCard("D80_DO_HK", "Đỡ", "Heart", 9, 0, 3, "Hóa giải 1 đòn Trảm"));

  // ==========================================
  // 5. BÁNH CHƯNG — 6 LÁ (Toàn bộ Bài Đỏ)
  // ==========================================
  list.push(createCard("D80_BC_H2", "Bánh Chưng", "Heart", 1, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));
  list.push(createCard("D80_BC_H4", "Bánh Chưng", "Heart", 2, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));
  list.push(createCard("D80_BC_H6", "Bánh Chưng", "Heart", 4, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));
  list.push(createCard("D80_BC_H8", "Bánh Chưng", "Heart", 5, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));
  list.push(createCard("D80_BC_H10", "Bánh Chưng", "Heart", 7, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));
  list.push(createCard("D80_BC_HK", "Bánh Chưng", "Heart", 9, 0, 4, "Hồi phục 1 Máu hoặc cứu người chơi Cận Tử"));

  // ==========================================
  // 6. HỦ RƯỢU — 4 LÁ
  // ==========================================
  list.push(createCard("D80_HR_C7", "Miếng Trầu", "Club", 5, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D80_HR_D7", "Miếng Trầu", "Diamond", 5, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D80_HR_SQ", "Miếng Trầu", "Spade", 8, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D80_HR_HJ", "Miếng Trầu", "Heart", 8, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));

  // ==========================================
  // 7. XÍCH TÂM TỎA — 2 LÁ (Toàn bộ Đen)
  // ==========================================
  list.push(createCard("D80_XT_SK", "Xích Tâm Tỏa", "Spade", 9, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"));
  list.push(createCard("D80_XT_CA", "Xích Tâm Tỏa", "Club", 0, 2, 15, "Chạm avatar để chọn tối đa 2 mục tiêu để đưa họ vào hoặc thoát trạng thái xích (cùng nhận sát thương nguyên tố), có thể đổi thành lá mới"));

  // ==========================================
  // 8. VŨ KHÍ — 7 LÁ
  // ==========================================
  list.push(createCard("D80_VK_DA_ThuanThien", "Kiếm Thuận Thiên", "Diamond", 0, 1, 6, "Tầm 2. Trảm của bạn bỏ qua Trang bị Giáp của mục tiêu", 2));
  list.push(createCard("D80_VK_HK_SongCung", "Song Cung Mường Nhạ", "Heart", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2));
  list.push(createCard("D80_VK_SK_SongCung", "Song Cung Mường Nhạ", "Spade", 9, 1, 6, "Tầm 2. Khi Trảm bị Đỡ, bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây sát thương", 2));
  list.push(createCard("D80_VK_CQ_NoThan", "Nỏ Thần Kim Quy", "Club", 8, 1, 6, "Tầm 1. Không giới hạn số lá Trảm trong lượt", 1));
  list.push(createCard("D80_VK_CJ_TruongDao", "Trường Đao Nam Sơn", "Club", 8, 1, 6, "Tầm 3. Khi Trảm bị Đỡ, xem như chưa sử dụng lượt Trảm trong lượt chơi này", 3));
  list.push(createCard("D80_VK_DQ_ThuongNgau", "Thương Ngâu Lãng Bạc", "Diamond", 8, 1, 6, "Tầm 4. Khi Trảm trúng, hủy 1 lá trên tay hoặc trang bị đối phương", 4));
  list.push(createCard("D80_VK_SA_SungThanCong", "Súng Thần Công Hồ Triều", "Spade", 0, 1, 6, "Tầm 5. Mục tiêu không được dùng Đỡ nhỏ hơn 5", 5));
  list.push(createCard("D80_VK_C5_HoaMai", "Thủy Kích Bạch Đằng", "Club", 3, 1, 6, "Tầm 4. Khi dùng Trảm thường, được chọn đổi đòn này thành Trảm Thủy", 4));
  list.push(createCard("D80_VK_D9_LiemDao", "Liêm Đao Đống Đa", "Diamond", 6, 1, 6, "Tầm 2. Lần đầu mỗi lượt gây sát thương, rút 1 lá", 2));
  list.push(createCard("D80_VK_S7_DoanDao", "Đoản Đao Lam Sơn", "Spade", 5, 1, 6, "Tầm 2. Khi Trảm trúng, có thể hủy 2 lá tay hoặc Trang bị của mục tiêu thay vì gây sát thương", 2));

  // ==========================================
  // 9. ÁO GIÁP — 3 LÁ
  // ==========================================
  list.push(createCard("D80_AG_CK_GiapDong", "Giáp Đồng Sơn Vi", "Club", 9, 1, 7, "Vô hiệu hóa toàn bộ đòn Trảm Thường"));
  list.push(createCard("D80_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, nếu lá phán xét lớn hơn 4 thì coi như vừa sử dụng lá Đỡ; từ 4 trở xuống thất bại"));
  list.push(createCard("D80_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 0, 1, 7, "Chặn tối đa 2 máu sát thương (140 máu sau giảm Trí ở hệ máu lớn), rồi bị hủy"));
  list.push(createCard("D80_AG_C6_GiapTaySon", "Giáp Tây Sơn", "Club", 4, 1, 7, "Vô hiệu hóa mọi Trảm bài Đen hoặc bài Xanh Dương"));

  // ==========================================
  // 10. CHIẾN MÃ — 4 LÁ
  // ==========================================
  list.push(createCard("D80_CM_HK_VoiChien", "Voi Chiến Đại Việt", "Heart", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1));
  list.push(createCard("D80_CM_CK_VoiChien", "Voi Chiến Đại Việt", "Club", 9, 1, 9, "Ngựa (+): Người trang bị, cự ly của người này tăng 1 đối với mọi người.", 1, 1));
  list.push(createCard("D80_CM_SJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Spade", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1));
  list.push(createCard("D80_CM_DJ_NguaTrang", "Ngựa Trắng Thuần Nông", "Diamond", 8, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1.", 1, -1));
  list.push(createCard("D80_CM_S6_ThuyenBachDang", "Thuyền Bạch Đằng", "Spade", 4, 1, 8, "Ngựa (-): Người trang bị, đối với họ, cự ly của mọi người giảm 1. Trảm Thủy bỏ qua khoảng cách.", 1, -1));

  list.push(createCard("D80_BV_SK_TrongDong", "Trống Đồng Đông Sơn", "Spade", 9, 1, 27, "Điểm Trống: mục tiêu bỏ 1 lá hoặc lộ toàn bộ bài đến hết lượt"));
  list.push(createCard("D80_BV_H4_HoPhu", "Hổ Phù Trần Triều", "Heart", 2, 1, 27, "Mỗi lượt đưa 1 lá tay cho người khác. Nếu họ dùng lá đó trước lượt kế tiếp của bạn, bạn rút 1 lá"));

  // ==========================================
  // 11. CẨM NANG TỨC THỜI — 8 LÁ
  // ==========================================
  list.push(createCard("D80_CN_HA_DieuKe", "Diệu Kế Phá Mưu", "Heart", 0, 2, 10, "Vô hiệu hóa 1 Cẩm Nang"));
  list.push(createCard("D80_CN_CQ_VuonKhong", "Vườn Không Nhà Trống", "Club", 8, 2, 11, "Bỏ 1 lá trong vùng chơi của 1 mục tiêu"));
  list.push(createCard("D80_CN_SK_DotKich", "Đột Kích Trộm Lương", "Spade", 9, 2, 12, "Cướp 1 lá trong vùng chơi của 1 mục tiêu trong cự ly 1 của Ngựa"));
  list.push(createCard("D80_CN_H3_DungBinh", "Dụng Binh Như Thần", "Heart", 2, 2, 13, "Rút 2 lá bài từ xấp bài"));
  list.push(createCard("D80_CN_HuyetChien", "Huyết Chiến", "Diamond", 0, 2, 14, "Chọn 1 mục tiêu bất kỳ; hai bên luân phiên đánh Trảm, người dừng chịu 1 sát thương, đối phương đánh trước"));
  list.push(createCard("D80_CN_D4_MoKho", "Mở Kho Cứu Tế", "Diamond", 2, 2, 16, "Mở kho phát bài cho tất cả người chơi còn sống"));
  list.push(createCard("D80_CN_GiacToi", "Giặc Tới", "Spade", 5, 2, 17, "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương"));
  list.push(createCard("D80_CN_MuaTen", "Mưa Tên Liên Châu", "Heart", 0, 2, 18, "Ép tất cả người chơi khác phải đánh 1 Đỡ hoặc chịu 1 sát thương"));
  list.push(createCard("D80_CN_H2_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 1, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"));
  list.push(createCard("D80_CN_H3_ThuyTrieuRut", "Thủy Triều Rút", "Heart", 2, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"));
  list.push(createCard("D80_CN_DQ_ThuyTrieuRut", "Thủy Triều Rút", "Diamond", 8, 2, 23, "Chọn 1 người có bài: người đó đưa bạn 1 lá. Nếu lá đó không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy"));
  list.push(createCard("D80_CN_CQ_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 8, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"));
  list.push(createCard("D80_CN_CK_MuonGuom", "Mượn Gươm Diệt Địch", "Club", 9, 2, 24, "Buộc người có Vũ khí đánh Trảm vào 1 mục tiêu; không đánh thì đưa Vũ khí cho người dùng Mượn Gươm"));
  list.push(createCard("D80_CN_HA_MoYenTiec", "Mở Yến Tiệc", "Heart", 0, 2, 25, "Lần lượt từng người chơi bị mất Máu được hồi 1 Máu"));
  list.push(createCard("D80_CN_DK_HichTuongSi", "Hịch Tướng Sĩ", "Diamond", 9, 2, 26, "Bạn và 1 người khác bạn chọn, bỏ 1 lá để nhận Sục Sôi: 1 vòng không giới hạn Trảm, tầm đánh +1. Có thể đổi lá để rút lá khác."));
  list.push(createCard("D80_CN_S3_KhoNhuc", "Khổ Nhục Kế", "Spade", 2, 2, 28, "Nhận 1 sát thương, sau đó rút 3 lá bài"));
  list.push(createCard("D80_CN_C8_TauVi", "Tẩu Vi Thượng Sách", "Club", 5, 2, 29, "Bỏ 1 Trang bị của chính mình, rút 2 lá bài"));
  list.push(createCard("D80_CN_D5_PhuDe", "Phủ Để Trừu Tân", "Diamond", 3, 2, 30, "Đưa 1 Trang bị của mục tiêu về tay họ, sau đó rút 1 lá bài"));

  // ==========================================
  // 12. CẨM NANG TRÌ HOÃN — 3 LÁ
  // ==========================================
  list.push(createCard("D80_TH_CA_SamSet", "Đại Hồng Thủy", "Club", 0, 3, 19, "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển tiếp cho người ngồi kế"));
  list.push(createCard("D80_TH_DQ_CatLuong", "Cắt Đường Lương", "Diamond", 8, 3, 20, "Phán xét: Không phải bài Xanh Dương -> bỏ qua Rút bài"));
  list.push(createCard("D80_TH_HK_TramAo", "Trầm Ảo Sa Bẫy", "Heart", 9, 3, 21, "Phán xét: Không phải bài Đỏ -> bỏ qua Ra bài"));
  list.push(createCard("D80_TH_S9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Spade", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Xanh Dương hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Cam hành động được tiếp tục, sau đó Bãi Cọc rời đi"));
  list.push(createCard("D80_TH_C9_BaiCocBachDang", "Bãi Cọc Bạch Đằng", "Club", 6, 3, 22, "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét 1 lần: Xanh Dương hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Cam hành động được tiếp tục, sau đó Bãi Cọc rời đi"));

  return list;
}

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
    list.push(createCard(`D150_DO_D${r}`, "Đỡ", "Diamond", mapLegacyRank(r), 0, 3, "Hóa giải 1 đòn Trảm"));
    list.push(createCard(`D150_DO_H${r}`, "Đỡ", "Heart", mapLegacyRank(r), 0, 3, "Hóa giải 1 đòn Trảm"));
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
  list.push(createCard("D150_HR_CJ", "Miếng Trầu", "Club", 8, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D150_HR_DJ", "Miếng Trầu", "Diamond", 8, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D150_HR_SQ", "Miếng Trầu", "Spade", 8, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D150_HR_CQ", "Miếng Trầu", "Club", 8, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D150_HR_DK", "Miếng Trầu", "Diamond", 9, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D150_HR_SK", "Miếng Trầu", "Spade", 9, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));
  list.push(createCard("D150_HR_HA", "Miếng Trầu", "Heart", 0, 0, 5, "Ăn trước Trảm (+1 Sát Thương) hoặc tự cứu khi Cận Tử"));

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
  list.push(createCard("D150_AG_CK_GiapDong", "Giáp Đồng Sơn Vi", "Club", 9, 1, 7, "Vô hiệu hóa toàn bộ đòn Trảm Thường"));
  list.push(createCard("D150_AG_S2_GiapDong", "Giáp Đồng Sơn Vi", "Spade", 1, 1, 7, "Vô hiệu hóa toàn bộ đòn Trảm Thường"));
  list.push(createCard("D150_AG_DK_KhienMay", "Khiên Mây Bện", "Diamond", 9, 1, 7, "Khi cần Đỡ: lật phán xét, nếu lá phán xét lớn hơn 4 thì coi như vừa sử dụng lá Đỡ; từ 4 trở xuống thất bại"));
  list.push(createCard("D150_AG_C2_KhienMay", "Khiên Mây Bện", "Club", 1, 1, 7, "Khi cần Đỡ: lật phán xét, nếu lá phán xét lớn hơn 4 thì coi như vừa sử dụng lá Đỡ; từ 4 trở xuống thất bại"));
  list.push(createCard("D150_AG_HA_AoBao", "Áo Bào Hoàng Tộc", "Heart", 0, 1, 7, "Chặn tối đa 2 máu sát thương (140 máu sau giảm Trí ở hệ máu lớn), rồi bị hủy"));
  list.push(createCard("D150_AG_D3_AoBao", "Áo Bào Hoàng Tộc", "Diamond", 2, 1, 7, "Chặn tối đa 2 máu sát thương (140 máu sau giảm Trí ở hệ máu lớn), rồi bị hủy"));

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

// Hàm hỗ trợ các quy mô bộ bài linh hoạt theo Mục V:
// 1v1: 60 lá | 2v2: 80 lá | 3-4 người: 100 lá | 5-6 người: 125 lá | 7-8 người: 150 lá
// Bộ 144 hệ máu lớn 2v2 đúng bảng: Trảm46 Đỡ34 Bánh Chưng6
// Miếng Trầu6 Cẩm Nang29 Trang bị23 (kế hoạch tỉ lệ lá 2026-12-28).
export function createDeck144() {
  const base = createDeck80();
  const suits = ["Đỏ", "Cam", "Đen", "Xanh Dương"];
  const extras = [];
  const add = (pred, count, tag) => {
    const pool = base.filter(pred);
    for (let i = 0; i < count; i++) {
      const src = pool[i % pool.length];
      extras.push({ ...src, id: `${src.id}:144${tag}${i}`,
        suit: suits[(i + tag.length) % 4], rank: i % 5 === 0 ? 7 : i % 11 });
    }
  };
  add(c => [0, 1, 2].includes(c.subType), 12, "tram");
  add(c => c.subType === 3, 20, "do");
  add(c => c.subType === 5, 2, "trau");
  add(c => c.category === 2 || c.category === 3, 4, "cam");
  add(c => c.category === 1, 2, "trang");
  return [...base, ...extras];
}
export function createDeck(mode = 104) {
  if (mode === 144) return createDeck144();
  const base = createDeck80();
  const clone = (card, suffix) => ({...card, id: card.id + suffix});
  if (mode >= 208) return [...base, ...base.map(c => clone(c, ":b2"))];
  if (mode >= 130) {
    const take = (pred, n) => base.filter(pred).slice(0, n);
    const extra = [
      ...take(c => c.subType === 0, 5), ...take(c => c.subType === 1, 2), ...take(c => c.subType === 2, 2),
      ...take(c => c.subType === 3, 4), ...take(c => c.subType === 4, 1), ...take(c => c.subType === 5, 1),
      ...take(c => ["Nỏ Thần Kim Quy","Trường Đao Nam Sơn","Thủy Kích Bạch Đằng","Giáp Đồng Sơn Vi","Thuyền Bạch Đằng"].includes(c.name), 5),
      ...take(c => ["Diệu Kế Phá Mưu","Vườn Không Nhà Trống","Đột Kích Trộm Lương","Dụng Binh Như Thần","Huyết Chiến"].includes(c.name), 5),
      ...take(c => c.name === "Cắt Đường Lương", 1)
    ].map(c => clone(c, ":b5"));
    return [...base, ...extra];
  }
  return base;
}

export function createDeck150() { return createDeck168(); }
export function createFullDeck104() { return createDeck80(); }
export function createDeck52() { return createDeck80(); }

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
