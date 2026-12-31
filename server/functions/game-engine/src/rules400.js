// Single source of truth for the Đại Việt Chiến 400-HP PDF ruleset (pdf-400-v1).
// Hero stats generated verbatim from D:\MUSE\05-DU-AN\dai-viet-chien\100-tuong-va-chi-so-dai-viet-chien.md.

export const RULES_VERSION_400 = "pdf-400-v1";
export const RULES_VERSION_LEGACY = "legacy-4hp";

export const MIENG_TRAU_SLASH_BONUS = 87.5;
export const HEAL_AMOUNT_400 = 70;
export const AO_BAO_MAX_BLOCK_400 = 100;
export const GIAP_DONG_WATER_TRUE_DAMAGE = 90;
export const SOLDIER_LOSS_THRESHOLD = 30;
export const DEFAULT_VO_LUC = 70;
export const ANTI_STALL_START_ROUND = 13;
export const ANTI_STALL_SHUFFLE_THRESHOLD = 2;

export const DEFAULT_HERO_STATS_400 = Object.freeze({
  tuoiTho: 40,
  maxHp: 440,
  voLuc: 70,
  triLuc: 50,
  chinhTri: 50,
  thongSoai: 50,
  startingHp: 440
});

export const HERO_STATS_400_BY_NAME = Object.freeze({
  "LAC LONG QUAN": Object.freeze({"tuoiTho": 100, "maxHp": 560, "voLuc": 88, "triLuc": 85, "chinhTri": 95, "thongSoai": 98, "startingHp": 560}),
  "AU CO": Object.freeze({"tuoiTho": 100, "maxHp": 560, "voLuc": 45, "triLuc": 90, "chinhTri": 95, "thongSoai": 80, "startingHp": 560}),
  "HUNG VUONG": Object.freeze({"tuoiTho": 100, "maxHp": 560, "voLuc": 70, "triLuc": 75, "chinhTri": 92, "thongSoai": 90, "startingHp": 560}),
  "SON TINH": Object.freeze({"tuoiTho": 100, "maxHp": 560, "voLuc": 95, "triLuc": 70, "chinhTri": 60, "thongSoai": 85, "startingHp": 560}),
  "THUY TINH": Object.freeze({"tuoiTho": 100, "maxHp": 560, "voLuc": 95, "triLuc": 65, "chinhTri": 45, "thongSoai": 90, "startingHp": 560}),
  "THANH GIONG": Object.freeze({"tuoiTho": 12, "maxHp": 384, "voLuc": 99, "triLuc": 45, "chinhTri": 40, "thongSoai": 60, "startingHp": 384}),
  "CHU DONG TU": Object.freeze({"tuoiTho": 100, "maxHp": 560, "voLuc": 40, "triLuc": 88, "chinhTri": 75, "thongSoai": 35, "startingHp": 560}),
  "MAI AN TIEM": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 55, "triLuc": 80, "chinhTri": 65, "thongSoai": 40, "startingHp": 480}),
  "THACH SANH": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 92, "triLuc": 55, "chinhTri": 60, "thongSoai": 45, "startingHp": 460}),
  "AN DUONG VUONG": Object.freeze({"tuoiTho": 80, "maxHp": 520, "voLuc": 75, "triLuc": 78, "chinhTri": 82, "thongSoai": 88, "startingHp": 520}),
  "CAO LO": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 75, "triLuc": 71, "chinhTri": 50, "thongSoai": 76, "startingHp": 500}),
  "MY CHAU": Object.freeze({"tuoiTho": 18, "maxHp": 396, "voLuc": 35, "triLuc": 55, "chinhTri": 60, "thongSoai": 25, "startingHp": 396}),
  "TRUNG TRAC": Object.freeze({"tuoiTho": 40, "maxHp": 440, "voLuc": 82, "triLuc": 78, "chinhTri": 85, "thongSoai": 88, "startingHp": 440}),
  "TRUNG NHI": Object.freeze({"tuoiTho": 38, "maxHp": 436, "voLuc": 84, "triLuc": 65, "chinhTri": 70, "thongSoai": 80, "startingHp": 436}),
  "THI SACH": Object.freeze({"tuoiTho": 35, "maxHp": 430, "voLuc": 95, "triLuc": 45, "chinhTri": 66, "thongSoai": 58, "startingHp": 430}),
  "LE CHAN": Object.freeze({"tuoiTho": 35, "maxHp": 430, "voLuc": 74, "triLuc": 48, "chinhTri": 70, "thongSoai": 64, "startingHp": 430}),
  "TRIEU THI TRINH": Object.freeze({"tuoiTho": 23, "maxHp": 406, "voLuc": 79, "triLuc": 51, "chinhTri": 74, "thongSoai": 70, "startingHp": 406}),
  "LY BI": Object.freeze({"tuoiTho": 49, "maxHp": 458, "voLuc": 62, "triLuc": 86, "chinhTri": 86, "thongSoai": 86, "startingHp": 458}),
  "TRIEU QUANG PHUC": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 89, "triLuc": 57, "chinhTri": 46, "thongSoai": 82, "startingHp": 480}),
  "PHUNG HUNG": Object.freeze({"tuoiTho": 62, "maxHp": 484, "voLuc": 72, "triLuc": 62, "chinhTri": 94, "thongSoai": 68, "startingHp": 484}),
  "MAI THUC LOAN": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 77, "triLuc": 65, "chinhTri": 70, "thongSoai": 74, "startingHp": 470}),
  "KHUC THUA DU": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 78, "triLuc": 66, "chinhTri": 58, "thongSoai": 58, "startingHp": 500}),
  "KHUC HAO": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 83, "triLuc": 69, "chinhTri": 62, "thongSoai": 64, "startingHp": 480}),
  "NGO QUYEN": Object.freeze({"tuoiTho": 47, "maxHp": 454, "voLuc": 62, "triLuc": 74, "chinhTri": 82, "thongSoai": 92, "startingHp": 454}),
  "DINH BO LINH": Object.freeze({"tuoiTho": 56, "maxHp": 472, "voLuc": 67, "triLuc": 77, "chinhTri": 86, "thongSoai": 68, "startingHp": 472}),
  "LE HOAN": Object.freeze({"tuoiTho": 65, "maxHp": 490, "voLuc": 72, "triLuc": 80, "chinhTri": 90, "thongSoai": 74, "startingHp": 490}),
  "DUONG VAN NGA": Object.freeze({"tuoiTho": 52, "maxHp": 464, "voLuc": 55, "triLuc": 75, "chinhTri": 68, "thongSoai": 28, "startingHp": 464}),
  "LY CONG UAN": Object.freeze({"tuoiTho": 54, "maxHp": 468, "voLuc": 82, "triLuc": 86, "chinhTri": 70, "thongSoai": 86, "startingHp": 468}),
  "LY PHAT MA": Object.freeze({"tuoiTho": 54, "maxHp": 468, "voLuc": 87, "triLuc": 89, "chinhTri": 74, "thongSoai": 92, "startingHp": 468}),
  "LY NHAT TON": Object.freeze({"tuoiTho": 46, "maxHp": 452, "voLuc": 62, "triLuc": 62, "chinhTri": 78, "thongSoai": 68, "startingHp": 452}),
  "Y LAN": Object.freeze({"tuoiTho": 72, "maxHp": 504, "voLuc": 47, "triLuc": 87, "chinhTri": 84, "thongSoai": 52, "startingHp": 504}),
  "LY DAO THANH": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 52, "triLuc": 90, "chinhTri": 88, "thongSoai": 20, "startingHp": 500}),
  "LY THUONG KIET": Object.freeze({"tuoiTho": 86, "maxHp": 532, "voLuc": 92, "triLuc": 88, "chinhTri": 76, "thongSoai": 95, "startingHp": 532}),
  "TO HIEN THANH": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 34, "triLuc": 96, "chinhTri": 62, "thongSoai": 32, "startingHp": 500}),
  "LE THANH TONG": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 62, "triLuc": 92, "chinhTri": 96, "thongSoai": 88, "startingHp": 470}),
  "LE HIEN TONG": Object.freeze({"tuoiTho": 43, "maxHp": 446, "voLuc": 62, "triLuc": 80, "chinhTri": 74, "thongSoai": 74, "startingHp": 446}),
  "NGO SI LIEN": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 49, "triLuc": 79, "chinhTri": 74, "thongSoai": 50, "startingHp": 500}),
  "LUONG THE VINH": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 54, "triLuc": 82, "chinhTri": 78, "thongSoai": 18, "startingHp": 470}),
  "MAC DANG DUNG": Object.freeze({"tuoiTho": 58, "maxHp": 476, "voLuc": 77, "triLuc": 89, "chinhTri": 86, "thongSoai": 92, "startingHp": 476}),
  "NGUYEN BINH KHIEM": Object.freeze({"tuoiTho": 94, "maxHp": 548, "voLuc": 30, "triLuc": 98, "chinhTri": 88, "thongSoai": 20, "startingHp": 548}),
  "NGUYEN KIM": Object.freeze({"tuoiTho": 77, "maxHp": 514, "voLuc": 95, "triLuc": 47, "chinhTri": 62, "thongSoai": 88, "startingHp": 514}),
  "TRINH KIEM": Object.freeze({"tuoiTho": 67, "maxHp": 494, "voLuc": 74, "triLuc": 50, "chinhTri": 66, "thongSoai": 52, "startingHp": 494}),
  "TRINH TUNG": Object.freeze({"tuoiTho": 73, "maxHp": 506, "voLuc": 79, "triLuc": 53, "chinhTri": 70, "thongSoai": 58, "startingHp": 506}),
  "MAC DANG DOANH": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 72, "triLuc": 74, "chinhTri": 78, "thongSoai": 92, "startingHp": 460}),
  "DINH LIEN": Object.freeze({"tuoiTho": 35, "maxHp": 430, "voLuc": 89, "triLuc": 59, "chinhTri": 42, "thongSoai": 70, "startingHp": 430}),
  "NGUYEN BAC": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 94, "triLuc": 62, "chinhTri": 46, "thongSoai": 76, "startingHp": 470}),
  "DINH DIEN": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 73, "triLuc": 65, "chinhTri": 50, "thongSoai": 82, "startingHp": 480}),
  "LE LONG DINH": Object.freeze({"tuoiTho": 24, "maxHp": 408, "voLuc": 72, "triLuc": 58, "chinhTri": 35, "thongSoai": 68, "startingHp": 334}),
  "DAO CAM MOC": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 53, "triLuc": 89, "chinhTri": 88, "thongSoai": 46, "startingHp": 480}),
  "THAN CANH PHUC": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 88, "triLuc": 74, "chinhTri": 62, "thongSoai": 58, "startingHp": 470}),
  "TRAN CANH": Object.freeze({"tuoiTho": 59, "maxHp": 478, "voLuc": 77, "triLuc": 65, "chinhTri": 78, "thongSoai": 74, "startingHp": 478}),
  "TRAN THU DO": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 40, "triLuc": 72, "chinhTri": 66, "thongSoai": 26, "startingHp": 500}),
  "TRAN THANH TONG": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 87, "triLuc": 71, "chinhTri": 86, "thongSoai": 86, "startingHp": 460}),
  "TRAN NHAN TONG": Object.freeze({"tuoiTho": 51, "maxHp": 462, "voLuc": 62, "triLuc": 74, "chinhTri": 90, "thongSoai": 92, "startingHp": 462}),
  "TRAN QUOC TUAN": Object.freeze({"tuoiTho": 66, "maxHp": 492, "voLuc": 88, "triLuc": 92, "chinhTri": 72, "thongSoai": 98, "startingHp": 492}),
  "TRAN QUANG KHAI": Object.freeze({"tuoiTho": 51, "maxHp": 462, "voLuc": 92, "triLuc": 54, "chinhTri": 50, "thongSoai": 52, "startingHp": 462}),
  "TRAN NHAT DUAT": Object.freeze({"tuoiTho": 76, "maxHp": 512, "voLuc": 97, "triLuc": 57, "chinhTri": 54, "thongSoai": 58, "startingHp": 512}),
  "TRAN QUOC TOAN": Object.freeze({"tuoiTho": 18, "maxHp": 396, "voLuc": 76, "triLuc": 60, "chinhTri": 58, "thongSoai": 64, "startingHp": 396}),
  "TRAN BINH TRONG": Object.freeze({"tuoiTho": 26, "maxHp": 412, "voLuc": 81, "triLuc": 63, "chinhTri": 62, "thongSoai": 70, "startingHp": 412}),
  "TRAN KHANH DU": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 86, "triLuc": 66, "chinhTri": 66, "thongSoai": 76, "startingHp": 500}),
  "PHAM NGU LAO": Object.freeze({"tuoiTho": 66, "maxHp": 492, "voLuc": 91, "triLuc": 69, "chinhTri": 70, "thongSoai": 82, "startingHp": 492}),
  "YET KIEU": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 96, "triLuc": 72, "chinhTri": 74, "thongSoai": 88, "startingHp": 480}),
  "DA TUONG": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 75, "triLuc": 75, "chinhTri": 42, "thongSoai": 52, "startingHp": 480}),
  "CHU VAN AN": Object.freeze({"tuoiTho": 88, "maxHp": 536, "voLuc": 35, "triLuc": 96, "chinhTri": 95, "thongSoai": 25, "startingHp": 536}),
  "TRUONG HAN SIEU": Object.freeze({"tuoiTho": 70, "maxHp": 500, "voLuc": 49, "triLuc": 85, "chinhTri": 84, "thongSoai": 28, "startingHp": 500}),
  "MAC DINH CHI": Object.freeze({"tuoiTho": 73, "maxHp": 506, "voLuc": 54, "triLuc": 88, "chinhTri": 88, "thongSoai": 34, "startingHp": 506}),
  "HO QUY LY": Object.freeze({"tuoiTho": 81, "maxHp": 522, "voLuc": 55, "triLuc": 90, "chinhTri": 88, "thongSoai": 70, "startingHp": 522}),
  "HO NGUYEN TRUNG": Object.freeze({"tuoiTho": 73, "maxHp": 506, "voLuc": 36, "triLuc": 94, "chinhTri": 62, "thongSoai": 46, "startingHp": 506}),
  "DANG DUNG": Object.freeze({"tuoiTho": 40, "maxHp": 440, "voLuc": 79, "triLuc": 55, "chinhTri": 66, "thongSoai": 88, "startingHp": 440}),
  "DANG TAT": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 84, "triLuc": 58, "chinhTri": 70, "thongSoai": 52, "startingHp": 470}),
  "LE LOI": Object.freeze({"tuoiTho": 49, "maxHp": 458, "voLuc": 87, "triLuc": 65, "chinhTri": 74, "thongSoai": 74, "startingHp": 458}),
  "NGUYEN TRAI": Object.freeze({"tuoiTho": 58, "maxHp": 476, "voLuc": 38, "triLuc": 97, "chinhTri": 90, "thongSoai": 35, "startingHp": 476}),
  "LE LAI": Object.freeze({"tuoiTho": 35, "maxHp": 430, "voLuc": 73, "triLuc": 67, "chinhTri": 46, "thongSoai": 70, "startingHp": 430}),
  "TRAN NGUYEN HAN": Object.freeze({"tuoiTho": 43, "maxHp": 446, "voLuc": 78, "triLuc": 70, "chinhTri": 50, "thongSoai": 76, "startingHp": 446}),
  "LUU NHAN CHU": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 83, "triLuc": 73, "chinhTri": 54, "thongSoai": 82, "startingHp": 460}),
  "NGUYEN HUU CANH": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 88, "triLuc": 38, "chinhTri": 58, "thongSoai": 88, "startingHp": 460}),
  "LE QUY DON": Object.freeze({"tuoiTho": 58, "maxHp": 476, "voLuc": 35, "triLuc": 98, "chinhTri": 85, "thongSoai": 25, "startingHp": 476}),
  "DOAN THI DIEM": Object.freeze({"tuoiTho": 43, "maxHp": 446, "voLuc": 58, "triLuc": 72, "chinhTri": 68, "thongSoai": 30, "startingHp": 446}),
  "NGUYEN NHAC": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 67, "triLuc": 89, "chinhTri": 78, "thongSoai": 92, "startingHp": 460}),
  "NGUYEN HUE": Object.freeze({"tuoiTho": 40, "maxHp": 440, "voLuc": 94, "triLuc": 90, "chinhTri": 78, "thongSoai": 97, "startingHp": 440}),
  "NGUYEN LU": Object.freeze({"tuoiTho": 35, "maxHp": 430, "voLuc": 77, "triLuc": 65, "chinhTri": 86, "thongSoai": 74, "startingHp": 430}),
  "BUI THI XUAN": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 92, "triLuc": 56, "chinhTri": 46, "thongSoai": 82, "startingHp": 460}),
  "TRAN QUANG DIEU": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 97, "triLuc": 59, "chinhTri": 50, "thongSoai": 88, "startingHp": 460}),
  "NGO VAN SO": Object.freeze({"tuoiTho": 50, "maxHp": 460, "voLuc": 76, "triLuc": 62, "chinhTri": 54, "thongSoai": 52, "startingHp": 460}),
  "NGUYEN ANH": Object.freeze({"tuoiTho": 58, "maxHp": 476, "voLuc": 78, "triLuc": 82, "chinhTri": 80, "thongSoai": 90, "startingHp": 476}),
  "NGUYEN DU": Object.freeze({"tuoiTho": 54, "maxHp": 468, "voLuc": 30, "triLuc": 95, "chinhTri": 70, "thongSoai": 15, "startingHp": 468}),
  "NGUYEN CONG TRU": Object.freeze({"tuoiTho": 81, "maxHp": 522, "voLuc": 91, "triLuc": 71, "chinhTri": 66, "thongSoai": 70, "startingHp": 522}),
  "CAO BA QUAT": Object.freeze({"tuoiTho": 46, "maxHp": 452, "voLuc": 52, "triLuc": 76, "chinhTri": 74, "thongSoai": 52, "startingHp": 452}),
  "TRUONG DINH": Object.freeze({"tuoiTho": 44, "maxHp": 448, "voLuc": 75, "triLuc": 39, "chinhTri": 74, "thongSoai": 82, "startingHp": 448}),
  "NGUYEN TRUNG TRUC": Object.freeze({"tuoiTho": 30, "maxHp": 420, "voLuc": 80, "triLuc": 42, "chinhTri": 42, "thongSoai": 88, "startingHp": 420}),
  "NGUYEN TRI PHUONG": Object.freeze({"tuoiTho": 73, "maxHp": 506, "voLuc": 85, "triLuc": 45, "chinhTri": 46, "thongSoai": 52, "startingHp": 506}),
  "HOANG DIEU": Object.freeze({"tuoiTho": 53, "maxHp": 466, "voLuc": 90, "triLuc": 48, "chinhTri": 50, "thongSoai": 58, "startingHp": 466}),
  "NGUYEN DINH CHIEU": Object.freeze({"tuoiTho": 66, "maxHp": 492, "voLuc": 28, "triLuc": 92, "chinhTri": 78, "thongSoai": 15, "startingHp": 492}),
  "DINH CONG TRANG": Object.freeze({"tuoiTho": 43, "maxHp": 446, "voLuc": 74, "triLuc": 54, "chinhTri": 58, "thongSoai": 70, "startingHp": 446}),
  "PHAM BANH": Object.freeze({"tuoiTho": 60, "maxHp": 480, "voLuc": 59, "triLuc": 97, "chinhTri": 68, "thongSoai": 18, "startingHp": 480}),
  "TRINH TRANG": Object.freeze({"tuoiTho": 55, "maxHp": 470, "voLuc": 84, "triLuc": 60, "chinhTri": 66, "thongSoai": 82, "startingHp": 470}),
  "TRINH SAM": Object.freeze({"tuoiTho": 43, "maxHp": 446, "voLuc": 89, "triLuc": 63, "chinhTri": 70, "thongSoai": 88, "startingHp": 446}),
  "HOANG NGU PHUC": Object.freeze({"tuoiTho": 65, "maxHp": 490, "voLuc": 94, "triLuc": 66, "chinhTri": 74, "thongSoai": 52, "startingHp": 490}),
  "NGUYEN TRUONG TO": Object.freeze({"tuoiTho": 43, "maxHp": 446, "voLuc": 51, "triLuc": 83, "chinhTri": 84, "thongSoai": 42, "startingHp": 446}),
  "PHAN THANH GIAN": Object.freeze({"tuoiTho": 71, "maxHp": 502, "voLuc": 56, "triLuc": 86, "chinhTri": 88, "thongSoai": 48, "startingHp": 502}),
});

const NAME_ALIASES = Object.freeze({
  "TRAN HUNG DAO": "TRAN QUOC TUAN",
  "TRAN HOANG": "TRAN THANH TONG",
  "TRAN KHAM": "TRAN NHAN TONG",
  "TRAN THAI TONG": "TRAN CANH",
  "QUANG TRUNG": "NGUYEN HUE",
  "BA TRIEU": "TRIEU THI TRINH",
  "LY BON": "LY BI",
  "THUC PHAN": "AN DUONG VUONG",
  "PHU DONG THIEN VUONG": "THANH GIONG",
  "TAN VIEN SON THANH": "SON TINH"
});

export function normalizeHeroNameKey(name = "") {
  const cleaned = String(name || "")
    .replace(/\(.*?\)/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Đ/g, "D")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
  return NAME_ALIASES[cleaned] || cleaned;
}

export function getHeroStats400ByName(generalName = "") {
  const key = normalizeHeroNameKey(generalName);
  const found = HERO_STATS_400_BY_NAME[key];
  if (found) return { ...found };
  // Also try parenthetical alias if present in name.
  const match = String(generalName || "").match(/\(([^)]+)\)/);
  if (match) {
    const parenKey = normalizeHeroNameKey(match[1]);
    if (HERO_STATS_400_BY_NAME[parenKey]) return { ...HERO_STATS_400_BY_NAME[parenKey] };
  }
  return { ...DEFAULT_HERO_STATS_400 };
}

export function isPdf400State(state) {
  return state?.rulesVersion === RULES_VERSION_400;
}

export function isPdf400Player(player, state = null) {
  if (state) return isPdf400State(state);
  return player?.rulesVersion === RULES_VERSION_400;
}

export function calcBaseDamage(sourceType, attackerVo = DEFAULT_VO_LUC, opts = {}) {
  const vo = Number.isFinite(Number(attackerVo)) && Number(attackerVo) > 0
    ? Number(attackerVo)
    : DEFAULT_VO_LUC;
  switch (String(sourceType || "").toUpperCase()) {
    case "SLASH":
    case "AOE":
    case "DUEL":
    case "THUY_TRIEU_RUT":
    case "BAI_COC":
      return 2.5 * vo;
    case "DAI_HONG_THUY":
      return 7.5 * vo;
    case "KHO_NHUC_KE":
      return (2.5 * vo * 70) / 120;
    case "SOLDIER":
      return Math.max(0, (Number(opts.soldiersSent) || 0) * 8 + (Number(opts.bonus) || 0));
    case "SKILL":
      return Math.max(0, Number(opts.flatDamage) || 0);
    default:
      return Math.max(0, Number(opts.flatDamage ?? 2.5 * vo) || 0);
  }
}

/**
 * Step 2 of PDF damage order: floor(dmg * 100 / (100 + triLuc)),
 * minimum 10 for Trảm hit and 1 for other non-zero sources (before flat reductions).
 */
export function applyIntelligenceAndFloor(preIntDamage, defenderTri = 0, isDirectSlash = false) {
  const raw = Math.max(0, Number(preIntDamage) || 0);
  if (raw <= 0) return 0;
  const tri = Math.max(0, Number(defenderTri) || 0);
  const reduced = Math.floor((raw * 100) / (100 + tri));
  const floorVal = isDirectSlash ? 10 : 1;
  return Math.max(floorVal, reduced);
}

/**
 * Step 4 of PDF damage order: Áo Bào Hoàng Tộc blocks up to remaining charges (max 100 cumulative).
 */
export function applyAoBaoBlock(damageAfterReductions, remainingCharges = AO_BAO_MAX_BLOCK_400) {
  const dmg = Math.max(0, Number(damageAfterReductions) || 0);
  const rem = Math.max(0, Math.min(AO_BAO_MAX_BLOCK_400, Number.isFinite(Number(remainingCharges)) ? Number(remainingCharges) : AO_BAO_MAX_BLOCK_400));
  if (dmg <= 0 || rem <= 0) {
    return { damageToHp: dmg, blocked: 0, remaining: rem, expired: rem === 0 };
  }
  const blocked = Math.min(dmg, rem);
  const nextRem = rem - blocked;
  return {
    damageToHp: dmg - blocked,
    blocked,
    remaining: nextRem,
    expired: nextRem === 0
  };
}

/**
 * Step 6 of PDF damage order: accumulate damageTaken; every 30 loses 1 soldier (real first, then temp), keeping remainder.
 */
export function applySoldierLoss(player, damageTaken) {
  const dmg = Math.max(0, Number(damageTaken) || 0);
  if (!player || dmg <= 0) return { soldiersLost: 0, realLost: 0, tempLost: 0, remainder: Math.max(0, Number(player?.soldierLossRemainder) || 0) };
  let total = (Math.max(0, Number(player.soldierLossRemainder) || 0)) + dmg;
  let realLost = 0;
  let tempLost = 0;
  let real = Math.max(0, Math.floor(Number(player.soldiers) || 0));
  let temp = Math.max(0, Math.floor(Number(player.tempSoldiers) || 0));
  while (total >= SOLDIER_LOSS_THRESHOLD) {
    total -= SOLDIER_LOSS_THRESHOLD;
    if (real > 0) {
      real -= 1;
      realLost += 1;
    } else if (temp > 0) {
      temp -= 1;
      tempLost += 1;
    }
  }
  player.soldiers = real;
  player.tempSoldiers = temp;
  player.soldierLossRemainder = total;
  return { soldiersLost: realLost + tempLost, realLost, tempLost, remainder: total };
}

/**
 * Section VIII: deploy = min(T, max(5, ceil(T * 0.1))), real consumed first then temp.
 */
export function calcSoldiersToDeploy(realSoldiers = 0, tempSoldiers = 0) {
  const real = Math.max(0, Math.floor(Number(realSoldiers) || 0));
  const temp = Math.max(0, Math.floor(Number(tempSoldiers) || 0));
  const total = real + temp;
  if (total <= 0) return { total: 0, deploy: 0, realUsed: 0, tempUsed: 0 };
  const deploy = Math.min(total, Math.max(5, Math.ceil(total * 0.1)));
  const realUsed = Math.min(real, deploy);
  const tempUsed = Math.max(0, deploy - realUsed);
  return { total, deploy, realUsed, tempUsed };
}

/**
 * Section III Step 5: hand limit = 1 + floor(hp / 100) + modifiers (NO floor at 1).
 */
export function calcHandLimit400(hp, modifier = 0) {
  const safeHp = Number.isFinite(Number(hp)) ? Number(hp) : 0;
  const safeMod = Number.isFinite(Number(modifier)) ? Number(modifier) : 0;
  return 1 + Math.floor(safeHp / 100) + safeMod;
}

/**
 * Section VI: Politics comparison — higher Chính Trị draws 1 card with probability |diff| / 100.
 */
export function calcPoliticsDraw(casterChinh = 50, targetChinh = 50, rng = Math.random) {
  const c = Number.isFinite(Number(casterChinh)) ? Number(casterChinh) : 50;
  const t = Number.isFinite(Number(targetChinh)) ? Number(targetChinh) : 50;
  const diff = c - t;
  if (diff === 0) return { winner: "NONE", diff: 0, chance: 0, drew: false };
  const chance = Math.min(1, Math.abs(diff) / 100);
  const roll = Number(rng());
  return {
    winner: diff > 0 ? "CASTER" : "TARGET",
    diff: Math.abs(diff),
    chance,
    drew: roll < chance
  };
}

/**
 * Section XI: anti-stall true damage starting at 20 and +10 each subsequent round.
 */
export function calcAntiStallDamage(roundNumber, stallStartRound) {
  const round = Number(roundNumber) || 0;
  const start = Number(stallStartRound) || 0;
  if (start <= 0 || round < start) return 0;
  return 20 + 10 * (round - start);
}

export const HERO_ROSTER_100 = Object.freeze([
  Object.freeze({"id": 101, "heroId": "HERO_101", "name": "Lạc Long Quân", "slug": "lac_long_quan", "faction": "Hồng Bàng", "factionOrder": 1, "tuoiTho": 100, "maxHp": 560, "startingHp": 560, "voLuc": 88, "triLuc": 85, "chinhTri": 95, "thongSoai": 98}),
  Object.freeze({"id": 102, "heroId": "HERO_102", "name": "Âu Cơ", "slug": "au_co", "faction": "Hồng Bàng", "factionOrder": 2, "tuoiTho": 100, "maxHp": 560, "startingHp": 560, "voLuc": 45, "triLuc": 90, "chinhTri": 95, "thongSoai": 80}),
  Object.freeze({"id": 103, "heroId": "HERO_103", "name": "Hùng Vương", "slug": "hung_vuong", "faction": "Hồng Bàng", "factionOrder": 3, "tuoiTho": 100, "maxHp": 560, "startingHp": 560, "voLuc": 70, "triLuc": 75, "chinhTri": 92, "thongSoai": 90}),
  Object.freeze({"id": 104, "heroId": "HERO_104", "name": "Sơn Tinh", "slug": "son_tinh", "faction": "Hồng Bàng", "factionOrder": 4, "tuoiTho": 100, "maxHp": 560, "startingHp": 560, "voLuc": 95, "triLuc": 70, "chinhTri": 60, "thongSoai": 85}),
  Object.freeze({"id": 105, "heroId": "HERO_105", "name": "Thủy Tinh", "slug": "thuy_tinh", "faction": "Hồng Bàng", "factionOrder": 5, "tuoiTho": 100, "maxHp": 560, "startingHp": 560, "voLuc": 95, "triLuc": 65, "chinhTri": 45, "thongSoai": 90}),
  Object.freeze({"id": 106, "heroId": "HERO_106", "name": "Thánh Gióng", "slug": "thanh_giong", "faction": "Hồng Bàng", "factionOrder": 6, "tuoiTho": 12, "maxHp": 384, "startingHp": 384, "voLuc": 99, "triLuc": 45, "chinhTri": 40, "thongSoai": 60}),
  Object.freeze({"id": 107, "heroId": "HERO_107", "name": "Chử Đồng Tử", "slug": "chu_dong_tu", "faction": "Hồng Bàng", "factionOrder": 7, "tuoiTho": 100, "maxHp": 560, "startingHp": 560, "voLuc": 40, "triLuc": 88, "chinhTri": 75, "thongSoai": 35}),
  Object.freeze({"id": 108, "heroId": "HERO_108", "name": "Mai An Tiêm", "slug": "mai_an_tiem", "faction": "Hồng Bàng", "factionOrder": 8, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 55, "triLuc": 80, "chinhTri": 65, "thongSoai": 40}),
  Object.freeze({"id": 109, "heroId": "HERO_109", "name": "Thạch Sanh", "slug": "thach_sanh", "faction": "Hồng Bàng", "factionOrder": 9, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 92, "triLuc": 55, "chinhTri": 60, "thongSoai": 45}),
  Object.freeze({"id": 110, "heroId": "HERO_110", "name": "An Dương Vương", "slug": "an_duong_vuong", "faction": "Hồng Bàng", "factionOrder": 10, "tuoiTho": 80, "maxHp": 520, "startingHp": 520, "voLuc": 75, "triLuc": 78, "chinhTri": 82, "thongSoai": 88}),
  Object.freeze({"id": 1, "heroId": "HERO_1", "name": "Cao Lỗ", "slug": "cao_lo", "faction": "Hồng Bàng", "factionOrder": 11, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 75, "triLuc": 71, "chinhTri": 50, "thongSoai": 76}),
  Object.freeze({"id": 201, "heroId": "HERO_201", "name": "Mỵ Châu", "slug": "my_chau", "faction": "Hồng Bàng", "factionOrder": 12, "tuoiTho": 18, "maxHp": 396, "startingHp": 396, "voLuc": 35, "triLuc": 55, "chinhTri": 60, "thongSoai": 25}),
  Object.freeze({"id": 202, "heroId": "HERO_202", "name": "Trưng Trắc", "slug": "trung_trac", "faction": "Hồng Bàng", "factionOrder": 13, "tuoiTho": 40, "maxHp": 440, "startingHp": 440, "voLuc": 82, "triLuc": 78, "chinhTri": 85, "thongSoai": 88}),
  Object.freeze({"id": 203, "heroId": "HERO_203", "name": "Trưng Nhị", "slug": "trung_nhi", "faction": "Hồng Bàng", "factionOrder": 14, "tuoiTho": 38, "maxHp": 436, "startingHp": 436, "voLuc": 84, "triLuc": 65, "chinhTri": 70, "thongSoai": 80}),
  Object.freeze({"id": 3, "heroId": "HERO_3", "name": "Thi Sách", "slug": "thi_sach", "faction": "Hồng Bàng", "factionOrder": 15, "tuoiTho": 35, "maxHp": 430, "startingHp": 430, "voLuc": 95, "triLuc": 45, "chinhTri": 66, "thongSoai": 58}),
  Object.freeze({"id": 4, "heroId": "HERO_4", "name": "Lê Chân", "slug": "le_chan", "faction": "Hồng Bàng", "factionOrder": 16, "tuoiTho": 35, "maxHp": 430, "startingHp": 430, "voLuc": 74, "triLuc": 48, "chinhTri": 70, "thongSoai": 64}),
  Object.freeze({"id": 9, "heroId": "HERO_9", "name": "Triệu Thị Trinh", "slug": "ba_trieu", "faction": "Hồng Bàng", "factionOrder": 17, "tuoiTho": 23, "maxHp": 406, "startingHp": 406, "voLuc": 79, "triLuc": 51, "chinhTri": 74, "thongSoai": 70}),
  Object.freeze({"id": 10, "heroId": "HERO_10", "name": "Lý Bí", "slug": "ly_bi", "faction": "Hồng Bàng", "factionOrder": 18, "tuoiTho": 49, "maxHp": 458, "startingHp": 458, "voLuc": 62, "triLuc": 86, "chinhTri": 86, "thongSoai": 86}),
  Object.freeze({"id": 14, "heroId": "HERO_14", "name": "Triệu Quang Phục", "slug": "trieu_quang_phuc", "faction": "Hồng Bàng", "factionOrder": 19, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 89, "triLuc": 57, "chinhTri": 46, "thongSoai": 82}),
  Object.freeze({"id": 15, "heroId": "HERO_15", "name": "Phùng Hưng", "slug": "phung_hung", "faction": "Hồng Bàng", "factionOrder": 20, "tuoiTho": 62, "maxHp": 484, "startingHp": 484, "voLuc": 72, "triLuc": 62, "chinhTri": 94, "thongSoai": 68}),
  Object.freeze({"id": 17, "heroId": "HERO_17", "name": "Mai Thúc Loan", "slug": "mai_thuc_loan", "faction": "Hồng Bàng", "factionOrder": 21, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 77, "triLuc": 65, "chinhTri": 70, "thongSoai": 74}),
  Object.freeze({"id": 18, "heroId": "HERO_18", "name": "Khúc Thừa Dụ", "slug": "khuc_thua_du", "faction": "Hồng Bàng", "factionOrder": 22, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 78, "triLuc": 66, "chinhTri": 58, "thongSoai": 58}),
  Object.freeze({"id": 19, "heroId": "HERO_19", "name": "Khúc Hạo", "slug": "khuc_hao", "faction": "Hồng Bàng", "factionOrder": 23, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 83, "triLuc": 69, "chinhTri": 62, "thongSoai": 64}),
  Object.freeze({"id": 22, "heroId": "HERO_22", "name": "Ngô Quyền", "slug": "ngo_quyen", "faction": "Hồng Bàng", "factionOrder": 24, "tuoiTho": 47, "maxHp": 454, "startingHp": 454, "voLuc": 62, "triLuc": 74, "chinhTri": 82, "thongSoai": 92}),
  Object.freeze({"id": 30, "heroId": "HERO_30", "name": "Đinh Bộ Lĩnh", "slug": "dinh_bo_linh", "faction": "Hồng Bàng", "factionOrder": 25, "tuoiTho": 56, "maxHp": 472, "startingHp": 472, "voLuc": 67, "triLuc": 77, "chinhTri": 86, "thongSoai": 68}),
  Object.freeze({"id": 35, "heroId": "HERO_35", "name": "Lê Hoàn", "slug": "le_hoan", "faction": "Thăng Long", "factionOrder": 1, "tuoiTho": 65, "maxHp": 490, "startingHp": 490, "voLuc": 72, "triLuc": 80, "chinhTri": 90, "thongSoai": 74}),
  Object.freeze({"id": 36, "heroId": "HERO_36", "name": "Dương Vân Nga", "slug": "duong_van_nga", "faction": "Thăng Long", "factionOrder": 2, "tuoiTho": 52, "maxHp": 464, "startingHp": 464, "voLuc": 55, "triLuc": 75, "chinhTri": 68, "thongSoai": 28}),
  Object.freeze({"id": 39, "heroId": "HERO_39", "name": "Lý Công Uẩn", "slug": "ly_cong_uan", "faction": "Thăng Long", "factionOrder": 3, "tuoiTho": 54, "maxHp": 468, "startingHp": 468, "voLuc": 82, "triLuc": 86, "chinhTri": 70, "thongSoai": 86}),
  Object.freeze({"id": 40, "heroId": "HERO_40", "name": "Lý Phật Mã", "slug": "ly_phat_ma", "faction": "Thăng Long", "factionOrder": 4, "tuoiTho": 54, "maxHp": 468, "startingHp": 468, "voLuc": 87, "triLuc": 89, "chinhTri": 74, "thongSoai": 92}),
  Object.freeze({"id": 41, "heroId": "HERO_41", "name": "Lý Nhật Tôn", "slug": "ly_nhat_ton", "faction": "Thăng Long", "factionOrder": 5, "tuoiTho": 46, "maxHp": 452, "startingHp": 452, "voLuc": 62, "triLuc": 62, "chinhTri": 78, "thongSoai": 68}),
  Object.freeze({"id": 43, "heroId": "HERO_43", "name": "Ỷ Lan", "slug": "y_lan", "faction": "Thăng Long", "factionOrder": 6, "tuoiTho": 72, "maxHp": 504, "startingHp": 504, "voLuc": 47, "triLuc": 87, "chinhTri": 84, "thongSoai": 52}),
  Object.freeze({"id": 42, "heroId": "HERO_42", "name": "Lý Đạo Thành", "slug": "ly_dao_thanh", "faction": "Thăng Long", "factionOrder": 7, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 52, "triLuc": 90, "chinhTri": 88, "thongSoai": 20}),
  Object.freeze({"id": 47, "heroId": "HERO_47", "name": "Lý Thường Kiệt", "slug": "ly_thuong_kiet", "faction": "Thăng Long", "factionOrder": 8, "tuoiTho": 86, "maxHp": 532, "startingHp": 532, "voLuc": 92, "triLuc": 88, "chinhTri": 76, "thongSoai": 95}),
  Object.freeze({"id": 46, "heroId": "HERO_46", "name": "Tô Hiến Thành", "slug": "to_hien_thanh", "faction": "Thăng Long", "factionOrder": 9, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 34, "triLuc": 96, "chinhTri": 62, "thongSoai": 32}),
  Object.freeze({"id": 204, "heroId": "HERO_204", "name": "Lê Thánh Tông", "slug": "le_thanh_tong", "faction": "Thăng Long", "factionOrder": 10, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 62, "triLuc": 92, "chinhTri": 96, "thongSoai": 88}),
  Object.freeze({"id": 205, "heroId": "HERO_205", "name": "Lê Hiến Tông", "slug": "le_hien_tong", "faction": "Thăng Long", "factionOrder": 11, "tuoiTho": 43, "maxHp": 446, "startingHp": 446, "voLuc": 62, "triLuc": 80, "chinhTri": 74, "thongSoai": 74}),
  Object.freeze({"id": 206, "heroId": "HERO_206", "name": "Ngô Sĩ Liên", "slug": "ngo_si_lien", "faction": "Thăng Long", "factionOrder": 12, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 49, "triLuc": 79, "chinhTri": 74, "thongSoai": 50}),
  Object.freeze({"id": 207, "heroId": "HERO_207", "name": "Lương Thế Vinh", "slug": "luong_the_vinh", "faction": "Thăng Long", "factionOrder": 13, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 54, "triLuc": 82, "chinhTri": 78, "thongSoai": 18}),
  Object.freeze({"id": 208, "heroId": "HERO_208", "name": "Mạc Đăng Dung", "slug": "mac_dang_dung", "faction": "Thăng Long", "factionOrder": 14, "tuoiTho": 58, "maxHp": 476, "startingHp": 476, "voLuc": 77, "triLuc": 89, "chinhTri": 86, "thongSoai": 92}),
  Object.freeze({"id": 209, "heroId": "HERO_209", "name": "Nguyễn Bỉnh Khiêm", "slug": "nguyen_binh_khiem", "faction": "Thăng Long", "factionOrder": 15, "tuoiTho": 94, "maxHp": 548, "startingHp": 548, "voLuc": 30, "triLuc": 98, "chinhTri": 88, "thongSoai": 20}),
  Object.freeze({"id": 210, "heroId": "HERO_210", "name": "Nguyễn Kim", "slug": "nguyen_kim", "faction": "Thăng Long", "factionOrder": 16, "tuoiTho": 77, "maxHp": 514, "startingHp": 514, "voLuc": 95, "triLuc": 47, "chinhTri": 62, "thongSoai": 88}),
  Object.freeze({"id": 211, "heroId": "HERO_211", "name": "Trịnh Kiểm", "slug": "trinh_kiem", "faction": "Thăng Long", "factionOrder": 17, "tuoiTho": 67, "maxHp": 494, "startingHp": 494, "voLuc": 74, "triLuc": 50, "chinhTri": 66, "thongSoai": 52}),
  Object.freeze({"id": 212, "heroId": "HERO_212", "name": "Trịnh Tùng", "slug": "trinh_tung", "faction": "Thăng Long", "factionOrder": 18, "tuoiTho": 73, "maxHp": 506, "startingHp": 506, "voLuc": 79, "triLuc": 53, "chinhTri": 70, "thongSoai": 58}),
  Object.freeze({"id": 213, "heroId": "HERO_213", "name": "Mạc Đăng Doanh", "slug": "mac_dang_doanh", "faction": "Thăng Long", "factionOrder": 19, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 72, "triLuc": 74, "chinhTri": 78, "thongSoai": 92}),
  Object.freeze({"id": 31, "heroId": "HERO_31", "name": "Đinh Liễn", "slug": "dinh_lien", "faction": "Thăng Long", "factionOrder": 20, "tuoiTho": 35, "maxHp": 430, "startingHp": 430, "voLuc": 89, "triLuc": 59, "chinhTri": 42, "thongSoai": 70}),
  Object.freeze({"id": 33, "heroId": "HERO_33", "name": "Nguyễn Bặc", "slug": "nguyen_bac", "faction": "Thăng Long", "factionOrder": 21, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 94, "triLuc": 62, "chinhTri": 46, "thongSoai": 76}),
  Object.freeze({"id": 32, "heroId": "HERO_32", "name": "Đinh Điền", "slug": "dinh_dien", "faction": "Thăng Long", "factionOrder": 22, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 73, "triLuc": 65, "chinhTri": 50, "thongSoai": 82}),
  Object.freeze({"id": 37, "heroId": "HERO_37", "name": "Lê Long Đĩnh", "slug": "le_long_dinh", "faction": "Thăng Long", "factionOrder": 23, "tuoiTho": 24, "maxHp": 408, "startingHp": 334, "voLuc": 72, "triLuc": 58, "chinhTri": 35, "thongSoai": 68}),
  Object.freeze({"id": 38, "heroId": "HERO_38", "name": "Đào Cam Mộc", "slug": "dao_cam_moc", "faction": "Thăng Long", "factionOrder": 24, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 53, "triLuc": 89, "chinhTri": 88, "thongSoai": 46}),
  Object.freeze({"id": 45, "heroId": "HERO_45", "name": "Thân Cảnh Phúc", "slug": "than_canh_phuc", "faction": "Thăng Long", "factionOrder": 25, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 88, "triLuc": 74, "chinhTri": 62, "thongSoai": 58}),
  Object.freeze({"id": 48, "heroId": "HERO_48", "name": "Trần Cảnh", "slug": "tran_canh", "faction": "Đông A", "factionOrder": 1, "tuoiTho": 59, "maxHp": 478, "startingHp": 478, "voLuc": 77, "triLuc": 65, "chinhTri": 78, "thongSoai": 74}),
  Object.freeze({"id": 49, "heroId": "HERO_49", "name": "Trần Thủ Độ", "slug": "tran_thu_do", "faction": "Đông A", "factionOrder": 2, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 40, "triLuc": 72, "chinhTri": 66, "thongSoai": 26}),
  Object.freeze({"id": 51, "heroId": "HERO_51", "name": "Trần Thánh Tông", "slug": "tran_hoang", "faction": "Đông A", "factionOrder": 3, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 87, "triLuc": 71, "chinhTri": 86, "thongSoai": 86}),
  Object.freeze({"id": 52, "heroId": "HERO_52", "name": "Trần Nhân Tông", "slug": "tran_kham", "faction": "Đông A", "factionOrder": 4, "tuoiTho": 51, "maxHp": 462, "startingHp": 462, "voLuc": 62, "triLuc": 74, "chinhTri": 90, "thongSoai": 92}),
  Object.freeze({"id": 53, "heroId": "HERO_53", "name": "Trần Quốc Tuấn", "slug": "tran_hung_dao", "faction": "Đông A", "factionOrder": 5, "tuoiTho": 66, "maxHp": 492, "startingHp": 492, "voLuc": 88, "triLuc": 92, "chinhTri": 72, "thongSoai": 98}),
  Object.freeze({"id": 54, "heroId": "HERO_54", "name": "Trần Quang Khải", "slug": "tran_quang_khai", "faction": "Đông A", "factionOrder": 6, "tuoiTho": 51, "maxHp": 462, "startingHp": 462, "voLuc": 92, "triLuc": 54, "chinhTri": 50, "thongSoai": 52}),
  Object.freeze({"id": 55, "heroId": "HERO_55", "name": "Trần Nhật Duật", "slug": "tran_nhat_duat", "faction": "Đông A", "factionOrder": 7, "tuoiTho": 76, "maxHp": 512, "startingHp": 512, "voLuc": 97, "triLuc": 57, "chinhTri": 54, "thongSoai": 58}),
  Object.freeze({"id": 56, "heroId": "HERO_56", "name": "Trần Quốc Toản", "slug": "tran_quoc_toan", "faction": "Đông A", "factionOrder": 8, "tuoiTho": 18, "maxHp": 396, "startingHp": 396, "voLuc": 76, "triLuc": 60, "chinhTri": 58, "thongSoai": 64}),
  Object.freeze({"id": 57, "heroId": "HERO_57", "name": "Trần Bình Trọng", "slug": "tran_binh_trong", "faction": "Đông A", "factionOrder": 9, "tuoiTho": 26, "maxHp": 412, "startingHp": 412, "voLuc": 81, "triLuc": 63, "chinhTri": 62, "thongSoai": 70}),
  Object.freeze({"id": 58, "heroId": "HERO_58", "name": "Trần Khánh Dư", "slug": "tran_khanh_du", "faction": "Đông A", "factionOrder": 10, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 86, "triLuc": 66, "chinhTri": 66, "thongSoai": 76}),
  Object.freeze({"id": 59, "heroId": "HERO_59", "name": "Phạm Ngũ Lão", "slug": "pham_ngu_lao", "faction": "Đông A", "factionOrder": 11, "tuoiTho": 66, "maxHp": 492, "startingHp": 492, "voLuc": 91, "triLuc": 69, "chinhTri": 70, "thongSoai": 82}),
  Object.freeze({"id": 60, "heroId": "HERO_60", "name": "Yết Kiêu", "slug": "yet_kieu", "faction": "Đông A", "factionOrder": 12, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 96, "triLuc": 72, "chinhTri": 74, "thongSoai": 88}),
  Object.freeze({"id": 61, "heroId": "HERO_61", "name": "Dã Tượng", "slug": "da_tuong", "faction": "Đông A", "factionOrder": 13, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 75, "triLuc": 75, "chinhTri": 42, "thongSoai": 52}),
  Object.freeze({"id": 67, "heroId": "HERO_67", "name": "Chu Văn An", "slug": "chu_van_an", "faction": "Đông A", "factionOrder": 14, "tuoiTho": 88, "maxHp": 536, "startingHp": 536, "voLuc": 35, "triLuc": 96, "chinhTri": 95, "thongSoai": 25}),
  Object.freeze({"id": 68, "heroId": "HERO_68", "name": "Trương Hán Siêu", "slug": "truong_han_sieu", "faction": "Đông A", "factionOrder": 15, "tuoiTho": 70, "maxHp": 500, "startingHp": 500, "voLuc": 49, "triLuc": 85, "chinhTri": 84, "thongSoai": 28}),
  Object.freeze({"id": 69, "heroId": "HERO_69", "name": "Mạc Đĩnh Chi", "slug": "mac_dinh_chi", "faction": "Đông A", "factionOrder": 16, "tuoiTho": 73, "maxHp": 506, "startingHp": 506, "voLuc": 54, "triLuc": 88, "chinhTri": 88, "thongSoai": 34}),
  Object.freeze({"id": 76, "heroId": "HERO_76", "name": "Hồ Quý Ly", "slug": "ho_quy_ly", "faction": "Đông A", "factionOrder": 17, "tuoiTho": 81, "maxHp": 522, "startingHp": 522, "voLuc": 55, "triLuc": 90, "chinhTri": 88, "thongSoai": 70}),
  Object.freeze({"id": 78, "heroId": "HERO_78", "name": "Hồ Nguyên Trừng", "slug": "ho_nguyen_trung", "faction": "Đông A", "factionOrder": 18, "tuoiTho": 73, "maxHp": 506, "startingHp": 506, "voLuc": 36, "triLuc": 94, "chinhTri": 62, "thongSoai": 46}),
  Object.freeze({"id": 81, "heroId": "HERO_81", "name": "Đặng Dung", "slug": "dang_dung", "faction": "Đông A", "factionOrder": 19, "tuoiTho": 40, "maxHp": 440, "startingHp": 440, "voLuc": 79, "triLuc": 55, "chinhTri": 66, "thongSoai": 88}),
  Object.freeze({"id": 82, "heroId": "HERO_82", "name": "Đặng Tất", "slug": "dang_tat", "faction": "Đông A", "factionOrder": 20, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 84, "triLuc": 58, "chinhTri": 70, "thongSoai": 52}),
  Object.freeze({"id": 86, "heroId": "HERO_86", "name": "Lê Lợi", "slug": "le_loi", "faction": "Đông A", "factionOrder": 21, "tuoiTho": 49, "maxHp": 458, "startingHp": 458, "voLuc": 87, "triLuc": 65, "chinhTri": 74, "thongSoai": 74}),
  Object.freeze({"id": 87, "heroId": "HERO_87", "name": "Nguyễn Trãi", "slug": "nguyen_trai", "faction": "Đông A", "factionOrder": 22, "tuoiTho": 58, "maxHp": 476, "startingHp": 476, "voLuc": 38, "triLuc": 97, "chinhTri": 90, "thongSoai": 35}),
  Object.freeze({"id": 88, "heroId": "HERO_88", "name": "Lê Lai", "slug": "le_lai", "faction": "Đông A", "factionOrder": 23, "tuoiTho": 35, "maxHp": 430, "startingHp": 430, "voLuc": 73, "triLuc": 67, "chinhTri": 46, "thongSoai": 70}),
  Object.freeze({"id": 89, "heroId": "HERO_89", "name": "Trần Nguyên Hãn", "slug": "tran_nguyen_han", "faction": "Đông A", "factionOrder": 24, "tuoiTho": 43, "maxHp": 446, "startingHp": 446, "voLuc": 78, "triLuc": 70, "chinhTri": 50, "thongSoai": 76}),
  Object.freeze({"id": 90, "heroId": "HERO_90", "name": "Lưu Nhân Chú", "slug": "luu_nhan_chu", "faction": "Đông A", "factionOrder": 25, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 83, "triLuc": 73, "chinhTri": 54, "thongSoai": 82}),
  Object.freeze({"id": 214, "heroId": "HERO_214", "name": "Nguyễn Hữu Cảnh", "slug": "nguyen_huu_canh", "faction": "Cận Đại", "factionOrder": 1, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 88, "triLuc": 38, "chinhTri": 58, "thongSoai": 88}),
  Object.freeze({"id": 215, "heroId": "HERO_215", "name": "Lê Quý Đôn", "slug": "le_quy_don", "faction": "Cận Đại", "factionOrder": 2, "tuoiTho": 58, "maxHp": 476, "startingHp": 476, "voLuc": 35, "triLuc": 98, "chinhTri": 85, "thongSoai": 25}),
  Object.freeze({"id": 216, "heroId": "HERO_216", "name": "Đoàn Thị Điểm", "slug": "doan_thi_diem", "faction": "Cận Đại", "factionOrder": 3, "tuoiTho": 43, "maxHp": 446, "startingHp": 446, "voLuc": 58, "triLuc": 72, "chinhTri": 68, "thongSoai": 30}),
  Object.freeze({"id": 217, "heroId": "HERO_217", "name": "Nguyễn Nhạc", "slug": "nguyen_nhac", "faction": "Cận Đại", "factionOrder": 4, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 67, "triLuc": 89, "chinhTri": 78, "thongSoai": 92}),
  Object.freeze({"id": 218, "heroId": "HERO_218", "name": "Nguyễn Huệ", "slug": "nguyen_hue", "faction": "Cận Đại", "factionOrder": 5, "tuoiTho": 40, "maxHp": 440, "startingHp": 440, "voLuc": 94, "triLuc": 90, "chinhTri": 78, "thongSoai": 97}),
  Object.freeze({"id": 219, "heroId": "HERO_219", "name": "Nguyễn Lữ", "slug": "nguyen_lu", "faction": "Cận Đại", "factionOrder": 6, "tuoiTho": 35, "maxHp": 430, "startingHp": 430, "voLuc": 77, "triLuc": 65, "chinhTri": 86, "thongSoai": 74}),
  Object.freeze({"id": 220, "heroId": "HERO_220", "name": "Bùi Thị Xuân", "slug": "bui_thi_xuan", "faction": "Cận Đại", "factionOrder": 7, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 92, "triLuc": 56, "chinhTri": 46, "thongSoai": 82}),
  Object.freeze({"id": 221, "heroId": "HERO_221", "name": "Trần Quang Diệu", "slug": "tran_quang_dieu", "faction": "Cận Đại", "factionOrder": 8, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 97, "triLuc": 59, "chinhTri": 50, "thongSoai": 88}),
  Object.freeze({"id": 222, "heroId": "HERO_222", "name": "Ngô Văn Sở", "slug": "ngo_van_so", "faction": "Cận Đại", "factionOrder": 9, "tuoiTho": 50, "maxHp": 460, "startingHp": 460, "voLuc": 76, "triLuc": 62, "chinhTri": 54, "thongSoai": 52}),
  Object.freeze({"id": 223, "heroId": "HERO_223", "name": "Nguyễn Ánh", "slug": "nguyen_anh", "faction": "Cận Đại", "factionOrder": 10, "tuoiTho": 58, "maxHp": 476, "startingHp": 476, "voLuc": 78, "triLuc": 82, "chinhTri": 80, "thongSoai": 90}),
  Object.freeze({"id": 224, "heroId": "HERO_224", "name": "Nguyễn Du", "slug": "nguyen_du", "faction": "Cận Đại", "factionOrder": 11, "tuoiTho": 54, "maxHp": 468, "startingHp": 468, "voLuc": 30, "triLuc": 95, "chinhTri": 70, "thongSoai": 15}),
  Object.freeze({"id": 225, "heroId": "HERO_225", "name": "Nguyễn Công Trứ", "slug": "nguyen_cong_tru", "faction": "Cận Đại", "factionOrder": 12, "tuoiTho": 81, "maxHp": 522, "startingHp": 522, "voLuc": 91, "triLuc": 71, "chinhTri": 66, "thongSoai": 70}),
  Object.freeze({"id": 226, "heroId": "HERO_226", "name": "Cao Bá Quát", "slug": "cao_ba_quat", "faction": "Cận Đại", "factionOrder": 13, "tuoiTho": 46, "maxHp": 452, "startingHp": 452, "voLuc": 52, "triLuc": 76, "chinhTri": 74, "thongSoai": 52}),
  Object.freeze({"id": 227, "heroId": "HERO_227", "name": "Trương Định", "slug": "truong_dinh", "faction": "Cận Đại", "factionOrder": 14, "tuoiTho": 44, "maxHp": 448, "startingHp": 448, "voLuc": 75, "triLuc": 39, "chinhTri": 74, "thongSoai": 82}),
  Object.freeze({"id": 228, "heroId": "HERO_228", "name": "Nguyễn Trung Trực", "slug": "nguyen_trung_truc", "faction": "Cận Đại", "factionOrder": 15, "tuoiTho": 30, "maxHp": 420, "startingHp": 420, "voLuc": 80, "triLuc": 42, "chinhTri": 42, "thongSoai": 88}),
  Object.freeze({"id": 229, "heroId": "HERO_229", "name": "Nguyễn Tri Phương", "slug": "nguyen_tri_phuong", "faction": "Cận Đại", "factionOrder": 16, "tuoiTho": 73, "maxHp": 506, "startingHp": 506, "voLuc": 85, "triLuc": 45, "chinhTri": 46, "thongSoai": 52}),
  Object.freeze({"id": 230, "heroId": "HERO_230", "name": "Hoàng Diệu", "slug": "hoang_dieu", "faction": "Cận Đại", "factionOrder": 17, "tuoiTho": 53, "maxHp": 466, "startingHp": 466, "voLuc": 90, "triLuc": 48, "chinhTri": 50, "thongSoai": 58}),
  Object.freeze({"id": 231, "heroId": "HERO_231", "name": "Nguyễn Đình Chiểu", "slug": "nguyen_dinh_chieu", "faction": "Cận Đại", "factionOrder": 18, "tuoiTho": 66, "maxHp": 492, "startingHp": 492, "voLuc": 28, "triLuc": 92, "chinhTri": 78, "thongSoai": 15}),
  Object.freeze({"id": 232, "heroId": "HERO_232", "name": "Đinh Công Tráng", "slug": "dinh_cong_trang", "faction": "Cận Đại", "factionOrder": 19, "tuoiTho": 43, "maxHp": 446, "startingHp": 446, "voLuc": 74, "triLuc": 54, "chinhTri": 58, "thongSoai": 70}),
  Object.freeze({"id": 233, "heroId": "HERO_233", "name": "Phạm Bành", "slug": "pham_banh", "faction": "Cận Đại", "factionOrder": 20, "tuoiTho": 60, "maxHp": 480, "startingHp": 480, "voLuc": 59, "triLuc": 97, "chinhTri": 68, "thongSoai": 18}),
  Object.freeze({"id": 234, "heroId": "HERO_234", "name": "Trịnh Tráng", "slug": "trinh_trang", "faction": "Cận Đại", "factionOrder": 21, "tuoiTho": 55, "maxHp": 470, "startingHp": 470, "voLuc": 84, "triLuc": 60, "chinhTri": 66, "thongSoai": 82}),
  Object.freeze({"id": 235, "heroId": "HERO_235", "name": "Trịnh Sâm", "slug": "trinh_sam", "faction": "Cận Đại", "factionOrder": 22, "tuoiTho": 43, "maxHp": 446, "startingHp": 446, "voLuc": 89, "triLuc": 63, "chinhTri": 70, "thongSoai": 88}),
  Object.freeze({"id": 236, "heroId": "HERO_236", "name": "Hoàng Ngũ Phúc", "slug": "hoang_ngu_phuc", "faction": "Cận Đại", "factionOrder": 23, "tuoiTho": 65, "maxHp": 490, "startingHp": 490, "voLuc": 94, "triLuc": 66, "chinhTri": 74, "thongSoai": 52}),
  Object.freeze({"id": 237, "heroId": "HERO_237", "name": "Nguyễn Trường Tộ", "slug": "nguyen_truong_to", "faction": "Cận Đại", "factionOrder": 24, "tuoiTho": 43, "maxHp": 446, "startingHp": 446, "voLuc": 51, "triLuc": 83, "chinhTri": 84, "thongSoai": 42}),
  Object.freeze({"id": 238, "heroId": "HERO_238", "name": "Phan Thanh Giản", "slug": "phan_thanh_gian", "faction": "Cận Đại", "factionOrder": 25, "tuoiTho": 71, "maxHp": 502, "startingHp": 502, "voLuc": 56, "triLuc": 86, "chinhTri": 88, "thongSoai": 48}),
]);

export const ROSTER_100_IDS = Object.freeze(HERO_ROSTER_100.map((h) => h.id));
export const ROSTER_100_ID_SET = new Set(ROSTER_100_IDS);
export function isRoster100HeroId(heroId) {
  const n = Number(String(heroId ?? '').replace(/^HERO_/i, ''));
  return Number.isInteger(n) && ROSTER_100_ID_SET.has(n);
}
