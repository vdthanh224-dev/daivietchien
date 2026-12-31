// Kho Dữ Liệu 100 Tướng Đại Việt Chiến — 4 phe (Hồng Bàng, Thăng Long, Đông A, Cận Đại).
// Các tướng cũ ngoài 100 tướng này đã tạm xóa. Kỹ năng (skills) sẽ cập nhật ở đợt sau.
import { HERO_ROSTER_100, ROSTER_100_IDS, ROSTER_100_ID_SET, isRoster100HeroId, getHeroStats400ByName, normalizeHeroNameKey } from "./rules400.js";
import { SKILL_TEXTS_100_BY_NAME } from "./skillTexts100.js";

export { HERO_ROSTER_100, ROSTER_100_IDS, ROSTER_100_ID_SET, isRoster100HeroId };

export const FACTIONS = Object.freeze({
  HONG_BANG: 'Hồng Bàng',
  THANG_LONG: 'Thăng Long',
  DONG_A: 'Đông A',
  CAN_DAI: 'Cận Đại',
});

export const FACTION_ORDER = Object.freeze([
  FACTIONS.HONG_BANG,
  FACTIONS.THANG_LONG,
  FACTIONS.DONG_A,
  FACTIONS.CAN_DAI,
]);

const LEGACY_MAX_HP_BY_ID = {"101": 4, "102": 4, "103": 4, "104": 4, "105": 4, "106": 4, "107": 4, "108": 4, "109": 4, "110": 4, "1": 4, "201": 4, "202": 4, "203": 4, "3": 4, "4": 3, "9": 4, "10": 4, "14": 4, "15": 4, "17": 4, "18": 3, "19": 3, "22": 3, "30": 4, "35": 4, "36": 3, "39": 4, "40": 4, "41": 4, "43": 3, "42": 3, "47": 4, "46": 3, "204": 4, "205": 4, "206": 4, "207": 4, "208": 4, "209": 4, "210": 4, "211": 4, "212": 4, "213": 4, "31": 4, "33": 4, "32": 4, "37": 4, "38": 3, "45": 4, "48": 4, "49": 3, "51": 4, "52": 4, "53": 4, "54": 4, "55": 3, "56": 4, "57": 4, "58": 4, "59": 4, "60": 4, "61": 4, "67": 4, "68": 4, "69": 4, "76": 4, "78": 4, "81": 4, "82": 4, "86": 4, "87": 4, "88": 4, "89": 4, "90": 4, "214": 4, "215": 4, "216": 4, "217": 4, "218": 4, "219": 4, "220": 4, "221": 4, "222": 4, "223": 4, "224": 4, "225": 4, "226": 4, "227": 4, "228": 4, "229": 4, "230": 4, "231": 4, "232": 4, "233": 4, "234": 4, "235": 4, "236": 4, "237": 4, "238": 4};
const LEGACY_STARTING_HP_BY_ID = { '3': 2 };

export const HEROES = {};
export const HERO_MAX_HP = [];
HERO_MAX_HP[0] = 0;
for (const entry of HERO_ROSTER_100) {
  HEROES[entry.heroId] = {
    id: entry.heroId,
    numericId: entry.id,
    name: entry.name,
    slug: entry.slug,
    faction: entry.faction,
    factionOrder: entry.factionOrder,
    maxHp: LEGACY_MAX_HP_BY_ID[String(entry.id)] || 4,
    ...(LEGACY_STARTING_HP_BY_ID[String(entry.id)] ? { startingHp: LEGACY_STARTING_HP_BY_ID[String(entry.id)] } : {}),
    maxHp400: entry.maxHp,
    startingHp400: entry.startingHp,
    tuoiTho: entry.tuoiTho,
    voLuc: entry.voLuc,
    triLuc: entry.triLuc,
    chinhTri: entry.chinhTri,
    thongSoai: entry.thongSoai,
    skills: entry.heroId === "HERO_101" ? ["BACH_VIET", "DIET_YEU"] : (entry.heroId === "HERO_102" ? ["TRAM_TRUNG", "LEN_NUI"] : (entry.heroId === "HERO_103" ? ["VAN_LANG", "TRONG_DONG"] : (entry.heroId === "HERO_104" ? ["DANG_NUI", "TAN_VIEN"] : []))), // HERO_101..104 wired; other 96 deferred.
    skillTexts: (SKILL_TEXTS_100_BY_NAME[normalizeHeroNameKey(entry.name)]?.skills || []),
    trait: SKILL_TEXTS_100_BY_NAME[normalizeHeroNameKey(entry.name)]?.trait || "",
    origin: SKILL_TEXTS_100_BY_NAME[normalizeHeroNameKey(entry.name)]?.origin || "",
  };
  HERO_MAX_HP[entry.id] = entry.maxHp;
}

export function getHeroStats400(heroId, generalName = '') {
  const normalizedId = normalizeHeroId(heroId, generalName);
  const hero = HEROES[normalizedId];
  if (hero) {
    return {
      tuoiTho: hero.tuoiTho,
      maxHp: hero.maxHp400,
      startingHp: hero.startingHp400,
      voLuc: hero.voLuc,
      triLuc: hero.triLuc,
      chinhTri: hero.chinhTri,
      thongSoai: hero.thongSoai,
      faction: hero.faction,
    };
  }
  return getHeroStats400ByName(generalName);
}

export function getHeroMaxHp400(heroId, generalName = '') {
  return getHeroStats400(heroId, generalName).maxHp;
}

export const SKILLS = {
  BACH_VIET: { id: 'BACH_VIET', name: 'Bách Việt', type: 'ACTIVE', description: 'Giai đoạn ra bài, mỗi 2 vòng 1 lần, bỏ 1 lá: mọi người cùng đội trong khoảng cách 2 làm con cháu Bách Việt tới đầu lượt sau, được +1 Thống tạm thời. Binh lính của họ đánh kẻ vừa gây sát thương cho Lạc Long Quân thì gây thêm 74 sát thương. Lạc Long Quân miễn sát thương Thủy.' },
  DIET_YEU: { id: 'DIET_YEU', name: 'Diệt Yêu', type: 'OPTIONAL', description: 'Mỗi 2 vòng 1 lần, khi 1 người gây sát thương cho người Bách Việt, Lạc Long Quân có thể bỏ 1 lá để Trảm người đó, không tính khoảng cách, gây thêm 69 sát thương.' },
  TRAM_TRUNG: { id: 'TRAM_TRUNG', name: 'Trăm Trứng', type: 'TRIGGERED', description: 'Đầu trận, Âu Cơ nhận 29 Trứng. Khi Âu Cơ hoặc người ít máu nhất cùng đội sắp nhận sát thương chí tử, tiêu số Trứng bằng sát thương để chặn toàn bộ. Cuối mỗi vòng, 9 Trứng nở và rời đi, tích thành Trứng Nở; Trứng tiêu để chặn sát thương không tính vào Trứng Nở. Hết Trứng, Âu Cơ Giác Tỉnh: máu tối đa giảm 100, máu hiện tại vượt mức mới thì hạ xuống bằng mức đó, nhận Mẫu Nghi tới hết trận: đầu lượt hồi máu bằng số Trứng Nở, tối đa 16; binh lính cuối lượt gây thêm sát thương bằng 15% số Trứng Nở, làm tròn xuống.' },
  LEN_NUI: { id: 'LEN_NUI', name: 'Lên Núi', type: 'ACTIVE', description: 'Giai đoạn ra bài, mỗi 3 vòng 1 lần, bỏ 1 lá để chọn 1 người lên núi cùng Âu Cơ tới đầu lượt sau. Khoảng cách từ người khác tới người đó +1, giới hạn trữ bài của người đó +1.' },
  VAN_LANG: { id: 'VAN_LANG', name: 'Văn Lang', type: 'ACTIVE', description: 'Giai đoạn ra bài, mỗi 6 vòng 1 lần, bỏ 1 lá: người ít máu nhất làm dân Văn Lang tới đầu lượt sau. Dân Văn Lang dùng Cẩm Nang, Hùng Vương có thể bỏ 1 lá để lá đó thêm 1 mục tiêu hợp lệ.' },
  TRONG_DONG: { id: 'TRONG_DONG', name: 'Trống Đồng', type: 'TRIGGERED', description: 'Mỗi 3 vòng 1 lần, khi 1 người dùng Trảm vào dân Văn Lang, Hùng Vương đánh trống đồng, sát thương Trảm đó giảm 5.' },
  DANG_NUI: { id: 'DANG_NUI', name: 'Dâng Núi', type: 'OPTIONAL', description: '1 lần/vòng, khi Sơn Tinh hoặc 1 người tự chọn sắp nhận sát thương, Sơn Tinh có thể bỏ 1 lá để dựng núi chắn đòn, sát thương giảm 17.' },
  TAN_VIEN: { id: 'TAN_VIEN', name: 'Tản Viên', type: 'PASSIVE', description: 'Sơn Tinh miễn sát thương Hỏa.' },
  CHE_NO: { id: 'CHE_NO', name: 'Chế Nỏ', type: 'TOGGLE', description: 'Bạn có thể dùng bất kỳ lá bài Đen như lá trang bị Nỏ Thần Kim Quy. Khi sử dụng Nỏ Thần Kim Quy, bốc 1 lá bài.' },
  LIEN_CHAU: { id: 'LIEN_CHAU', name: 'Liên Châu', type: 'OPTIONAL', description: 'Bạn đánh ra lá Trảm khi đang đeo Nỏ Thần Kim Quy, bạn có thể bỏ thêm 1 lá bài trên tay để chọn thêm 1 mục tiêu khác trong Tầm đánh.' },
  XA_THUAN: { id: 'XA_THUAN', name: 'Xạ Thuẫn', type: 'PASSIVE', description: 'Bạn mặc định tăng 2 tầm Ngựa công.' },
  PHU_TRAN: { id: 'PHU_TRAN', name: 'Phù Trấn', type: 'ACTIVE', description: 'Khi bạn sử dụng Trảm mà không đeo vũ khí, bạn được rút 3 lá bài. Bạn có thể đổi vũ khí lấy lá mới.' },
  HICH_NGHIA: { id: 'HICH_NGHIA', name: 'Hịch Nghĩa', type: 'TRIGGERED', description: 'Mỗi khi có người mất máu, bạn tự mất 1 máu và rút 3 lá. Khi máu của bạn về 0, bạn có thể chọn hồi lên đến 4 máu và mất kỹ năng này, đổi lại, giới hạn trữ bài của bạn vĩnh viễn là 4.' },
  UAT_KHI: { id: 'UAT_KHI', name: 'Uất Khí', type: 'TRIGGERED', description: 'Khi bạn tử trận, chọn tối đa 2 người, mỗi người trong họ được hồi 1 máu và rút 2 lá bài.' },
  TRIEU_DANG: { id: 'TRIEU_DANG', name: 'Triều Dâng', type: 'ACTIVE', description: 'Một lần mỗi lượt, chỉ định hủy 1 lá trang bị của 1 người khác.' },
  LAP_LANG: { id: 'LAP_LANG', name: 'Lập Làng', type: 'TRIGGERED', description: 'Cuối lượt, nếu bạn không gây sát thương, bạn rút 2 lá bài, nếu bạn gây sát thương, rút số lượng lá bài bằng số sát thương đã gây trong lượt.' },
  DUNG_NU: { id: 'DUNG_NU', name: 'Dũng Nữ', type: 'PASSIVE', description: 'Đòn Trảm của bạn khiến mục tiêu phải đánh ra 2 lá Đỡ mới có thể triệt tiêu nếu mục tiêu có lượng Máu hiện tại nhiều hơn bạn.' },
  THU_MUC: { id: 'THU_MUC', name: 'Thủ Mục', type: 'OPTIONAL', description: 'Trước khi nhận sát thương từ lá Trảm, bạn có thể bỏ 1 lá bài Đỏ hoặc bài Trắng trên tay để khiến đòn Trảm đó bị giảm đi 1 điểm sát thương.' },
  TRINH_LIET: { id: 'TRINH_LIET', name: 'Trinh Liệt', type: 'TRIGGERED', description: 'Mỗi khi chịu sát thương từ đòn Trảm, bạn được rút 1 lá bài trong vùng chơi của nguồn gây sát thương.' },
  BAT_NA: { id: 'BAT_NA', name: 'Bát Nạ', type: 'ACTIVE', description: 'Trong giai đoạn ra bài giới hạn một lần, bạn có thể dùng 1 lá bài như 1 lá Trảm thường không tính vào giới hạn sử dụng Trảm trong lượt. Nếu đó là lá cơ bản, bạn rút 1 lá; nếu đó là lá Cẩm Nang, bạn hủy 1 lá của mục tiêu trước khi Trảm có tác dụng; nếu đó là lá Vũ khí, Trảm này không giới hạn khoảng cách; nếu đó là lá Giáp, Trảm này bỏ qua Giáp mục tiêu.' },
  TIEN_PHONG: { id: 'TIEN_PHONG', name: 'Tiên Phong', type: 'PASSIVE', description: 'Trong lượt chơi đầu tiên của bạn, bạn được rút thêm 2 lá bài và không bị giới hạn lượt dùng Trảm trong lượt này. Trong lượt này, nếu bạn có ít hơn 3 lá Trảm trong tay, Trảm của bạn không thể Né, nếu bạn có nhiều hơn hoặc bằng 3 Trảm trong tay, bạn rút 1 lá.' },
  TRAN_TIEN: { id: 'TRAN_TIEN', name: 'Trận Tiền', type: 'TRIGGERED', description: 'Khi bạn hạ gục 1 người, bạn được chọn rút 2 lá hoặc hồi 1 máu.' },
  KHOI_BINH: { id: 'KHOI_BINH', name: 'Khởi Binh', type: 'OPTIONAL', description: 'Khi một nhân vật dùng Trảm gây sát thương, bạn có thể cho bạn và người gây sát thương rút 1 lá bài, nếu bạn rút ra là bài Đỏ, bạn tiếp tục được rút 1 lá bài cho đến khi ra lá bài màu khác.' },
  HUYNH_TRUONG: { id: 'HUYNH_TRUONG', name: 'Huynh Trưởng', type: 'OPTIONAL', description: 'Khi bạn mất máu, bạn có thể chuyển 1 lá bài trên tay cho người khác, sau đó rút 2 lá.' },
  CHIEN_TUONG: { id: 'CHIEN_TUONG', name: 'Chiến Tượng', type: 'PASSIVE', description: 'Mặc định bạn mang ngựa +1 (không thể bị hủy, nếu trang bị thêm ngựa +1 sẽ là +2). Khi có trang bị trên ô Ngựa, sát thương gây ra bởi Trảm +1.' },
  OAI_NHUOC: { id: 'OAI_NHUOC', name: 'Oai Nhược', type: 'TRIGGERED', description: 'Mỗi khi bạn đánh ra 1 lá Trảm - Hỏa hoặc Trảm - Thủy, đối phương phải bỏ 1 lá bài trên tay trước khi đánh ra lá Đỡ.' },
  DUNG_NUOC: { id: 'DUNG_NUOC', name: 'Dựng Nước', type: 'OPTIONAL', description: 'Đầu Giai đoạn Rút bài, bạn có thể bỏ qua việc rút bài để hồi 1 Máu và thu ngẫu nhiên 1 lá bài Đỏ từ xấp bài bỏ vào tay nếu có.' },
  XUNG_DE: { id: 'XUNG_DE', name: 'Xưng Đế', type: 'TRIGGERED', description: 'Khi bạn không bị thương, cuối lượt, bạn rút 2 lá bài.' },
  TUNG_NGHIA: { id: 'TUNG_NGHIA', name: 'Tùng Nghĩa', type: 'TRIGGERED', description: 'Khi vùng trang bị của bạn có ít nhất 1 lá Chiến Mã hoặc Áo Giáp, cuối lượt, bạn được rút 1 lá và giới hạn trữ bài +1.' },
  TRUNG_KIEN: { id: 'TRUNG_KIEN', name: 'Trung Kiên', type: 'OPTIONAL', description: 'Khi một người sắp vào trạng thái tử trận, bạn có thể tự giảm 1 Máu để giúp người đó hồi đến 1 máu. Sau đó, bạn rút 3 lá bài.' },
  VAN_SACH: { id: 'VAN_SACH', name: 'Văn Sách', type: 'OPTIONAL', description: 'Sau khi bạn sử dụng lá bài Cẩm Nang thứ hai trong lượt, bạn có thể bỏ 1 lá bài trên tay để rút 1 lá hoặc coi như là sử dụng lại lá cẩm nang gần nhất vừa sử dụng.' },
  HAN_LAM: { id: 'HAN_LAM', name: 'Hán Lâm', type: 'OPTIONAL', description: 'Mỗi khi bạn dùng thành công một lá Bài Cẩm Nang, bạn được xem lá bài trên cùng của xấp bài rút và có quyền chọn để nguyên hay đặt xuống đáy, sau đó rút 1 lá.' },
  TRAN_NAM: { id: 'TRAN_NAM', name: 'Trấn Nam', type: 'PASSIVE', description: 'Bạn dùng Trảm thường Đen hoặc Vàng, mục tiêu không thể Đỡ.' },
  HOA_DAN: { id: 'HOA_DAN', name: 'Hóa Dân', type: 'OPTIONAL', description: 'Cuối lượt của bạn, nếu bạn đang đeo trang bị Áo Giáp, bạn có thể bỏ 1 trang bị bất kỳ để hồi 1 máu.' },
  DA_TRACH: { id: 'DA_TRACH', name: 'Dạ Trạch', type: 'PASSIVE', description: 'Khi bạn không còn lá bài nào trên tay, bạn không thể trở thành mục tiêu của các đòn Trảm. Đầu lượt, nếu trên tay bạn không có bài, bạn được rút thêm 1 lá. Cuối lượt, nếu trên tay bạn có bài, bạn có thể bỏ thêm 1 lá nếu muốn.' },
  NO_DINH: { id: 'NO_DINH', name: 'Nỏ Đỉnh', type: 'PASSIVE', description: 'Đòn Trảm của bạn đánh ra có Tầm đánh không giới hạn khi bạn có số Máu bé hơn hoặc bằng 2.' },
  PHUC_HO: { id: 'PHUC_HO', name: 'Phục Hổ', type: 'PASSIVE', description: 'Khi bạn sử dụng lá Huyết Chiến hoặc bị người khác chỉ định bởi Huyết Chiến, đối phương phải ra 2 lá Trảm cho mỗi lần đáp trả.' },
  AN_DAN: { id: 'AN_DAN', name: 'An Dân', type: 'OPTIONAL', description: 'Đầu lượt, bạn có thể chọn bỏ qua việc rút bài để di chuyển 1 lá Cẩm Nang Trì Hoãn đang đặt lên người bất kỳ sang người khác. Nếu làm vậy, sau khi thao tác xong, bạn có thể chọn 1 mục tiêu xem như sử dụng 1 lá Huyết Chiến lên họ.' },
  LUC_DICH: { id: 'LUC_DICH', name: 'Lực Địch', type: 'PASSIVE', description: 'Bạn có thể trang bị tối đa 2 lá Vũ Khí cùng lúc trên vùng trang bị của mình, tầm đánh và kỹ năng trang bị được cộng dồn. Giai đoạn Rút bài, bạn được rút thêm X lá (X là số ô Trang bị bạn chưa mang, tối đa 4).' },
  HUNG_SUC: { id: 'HUNG_SUC', name: 'Hùng Sức', type: 'ACTIVE', description: 'Giai đoạn ra bài, giới hạn 1 lần, bạn có thể bỏ 1 lá Vũ Khí để gây 1 sát thương lên 1 mục tiêu trong Tầm đánh 1, sau đó rút 1 lá.' },
  VAN_AN: { id: 'VAN_AN', name: 'Vạn An', type: 'ACTIVE', description: 'Giới hạn mỗi lượt 2 lần, bạn có thể dùng 2 lá bài bất kỳ trên tay để xem như sử dụng lá Cẩm Nang Bãi Cọc Bạch Đằng. Lần đầu sử dụng trong lượt, rút 1 lá bài.' },
  DE_NGHIEP: { id: 'DE_NGHIEP', name: 'Đế Nghiệp', type: 'TRIGGERED', description: 'Mỗi khi bạn gây sát thương đơn mục tiêu bằng Cẩm Nang, bạn rút 1 lá bài.' },
  KHOAN_GIAN: { id: 'KHOAN_GIAN', name: 'Khoan Giản', type: 'TRIGGERED', description: 'Sau giai đoạn Bỏ bài, bạn được rút X lá, giới hạn trữ bài +X (X là một nửa số trang bị bạn đang mang, làm tròn lên).' },
  CHINH_THONG: { id: 'CHINH_THONG', name: 'Chính Thống', type: 'OPTIONAL', description: 'Đầu lượt của bạn, bạn có thể chọn 1 người chơi khác; người đó phải chuyển 1 lá bài trên tay cho bạn hoặc lộ diện toàn bộ bài trên tay.' },
  KHOAN_HOA: { id: 'KHOAN_HOA', name: 'Khoan Hòa', type: 'OPTIONAL', description: 'Cuối lượt của bạn, bạn rút 1 lá bài, sau đó bạn chọn tối đa 2 người chơi khác, mỗi người trong số họ rút 1 lá bài.' },
  CAI_CACH: { id: 'CAI_CACH', name: 'Cải Cách', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, giới hạn 1 lần, bạn có thể đổi 2 lá bài lấy 2 lá bài mới.' },
  NGHIA_TU: { id: 'NGHIA_TU', name: 'Nghĩa Tử', type: 'OPTIONAL', description: 'Khi một người chơi khác nhận sát thương, bạn có thể bỏ 1 lá trên tay để chịu thay họ 1 sát thương, sau đó rút 3 lá bài.' },
  DUONG_BINH: { id: 'DUONG_BINH', name: 'Dưỡng Binh', type: 'TRIGGERED', description: 'Cuối lượt của mỗi nhân vật khác, nếu không ai nhận sát thương, bạn rút 2 lá.' },
  NGHICH_Y: { id: 'NGHICH_Y', name: 'Nghịch Ý', type: 'OPTIONAL', description: 'Khi trở thành mục tiêu của đòn Trảm, bạn có thể bỏ 1 lá bài trên tay để chuyển mục tiêu của đòn Trảm đó sang 1 người chơi khác trong tầm đánh của bạn.' },
  DAN_CAU: { id: 'DAN_CAU', name: 'Dẫn Cầu', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài giới hạn 1 lần, bạn có thể trao 1 lá bài trên tay cho người khác để ép họ phải đánh ra 1 lá Trảm nhắm vào 1 mục tiêu do bạn chỉ định, nếu họ không đánh hoặc không thể đánh, bạn cướp 2 lá trong vùng chơi của họ.' },
  THUY_CHIEN: { id: 'THUY_CHIEN', name: 'Thủy Chiến', type: 'ACTIVE', description: 'Bạn có thể dùng bất kỳ lá bài Trắng hoặc bài Vàng như một lá Bãi Cọc Bạch Đằng; bạn không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng.' },
  COC_NGAM: { id: 'COC_NGAM', name: 'Cọc Ngầm', type: 'ACTIVE', description: 'Bạn có thể dùng lá bài Đen bất kỳ như Trảm Thủy. Khi đòn Trảm Thủy của bạn gây sát thương lên mục tiêu đang bị Cẩm Nang Bãi Cọc Bạch Đằng, sát thương đó được tăng thêm +1.' },
  DOAT_VI: { id: 'DOAT_VI', name: 'Đoạt Vị', type: 'TRIGGERED', description: 'Khi có người chơi bị tiêu diệt, bạn thu lấy toàn bộ số bài trên tay và vùng trang bị của nạn nhân.' },
  XUNG_VUONG: { id: 'XUNG_VUONG', name: 'Xưng Vương', type: 'TRIGGERED', description: 'Giai đoạn Rút bài, nếu bạn là một trong những người có nhiều bài trên tay nhất, bạn được rút thêm 1 lá bài. Nếu bạn là một trong những người có ít bài trên tay nhất, bạn chọn tối đa 2 người, yêu cầu họ tự bỏ 1 lá trên tay hoặc trang bị.' },
  THIEN_CAM: { id: 'THIEN_CAM', name: 'Thiên Cảm', type: 'ACTIVE', description: 'Khi lượng Máu hiện tại của bạn từ 1 trở xuống, bạn không thể bị đặt các lá Cẩm Nang Trì Hoãn, các lá Cẩm Nang Trì Hoãn đang trên người bạn đi vào xấp bài bỏ. Bạn có thể đổi lá Cẩm Nang Trì Hoãn trên tay thành 2 lá mới.' },
  AN_TICH: { id: 'AN_TICH', name: 'Ẩn Tích', type: 'OPTIONAL', description: 'Cuối lượt của mình, nếu không gây sát thương trong lượt và chưa có “Ẩn”, bạn được đặt 1 lá bài trên tay úp xuống, gọi là “Ẩn”; khi cần dùng Đỡ, có thể bỏ lá “Ẩn” ra, xem như vừa dùng 1 lá Đỡ.' },
  NAM_TAN: { id: 'NAM_TAN', name: 'Nam Tấn', type: 'TRIGGERED', description: 'Khi bạn sử dụng Trảm, rút 1 lá.' },
  BINH_SAN: { id: 'BINH_SAN', name: 'Bình Sạn', type: 'ACTIVE', description: 'Trong Giai đoạn Ra bài, bạn có thể bỏ 1 lá trang bị để hủy 1 lá bài trong vùng chơi của 1 mục tiêu, sau đó, rút 1 lá.' },
  CAT_CU: { id: 'CAT_CU', name: 'Cát Cứ', type: 'TRIGGERED', description: 'Mỗi khi người khác sử dụng cẩm nang không trì hoãn và đơn mục tiêu, bạn rút 1 lá bài.' },
  CO_THU: { id: 'CO_THU', name: 'Cố Thủ', type: 'PASSIVE', description: 'Khi bạn có trang bị trên ô Áo Giáp, khoảng cách phòng thủ của bạn đối với tất cả người chơi khác +1.' },
  HOI_HO: { id: 'HOI_HO', name: 'Hồi Hồ', type: 'PASSIVE', description: 'Nếu trong lượt của mình bạn không sử dụng lá Trảm nào, sát thương đầu tiên bạn nhận cho tới lượt kế tiếp của bạn được giảm đi 1 điểm.' },
  PHONG_DUYEN: { id: 'PHONG_DUYEN', name: 'Phòng Duyện', type: 'TRIGGERED', description: 'Nếu đang mất máu, cuối lượt bạn lật xem 6 lá trên cùng và chọn lấy những lá khác màu nhau.' },
  LIET_CHIEN: { id: 'LIET_CHIEN', name: 'Liệt Chiến', type: 'TRIGGERED', description: 'Khi tham gia vào lá Huyết Chiến, nếu bạn là người chiến thắng, hồi 1 Máu. Nếu không thắng, rút 1 lá.' },
  TAY_PHU: { id: 'TAY_PHU', name: 'Tây Phu', type: 'ACTIVE', description: 'Bạn có thể dùng 2 lá trên tay để xem như sử dụng 1 lá Cẩm Nang Huyết Chiến nhắm vào mục tiêu bất kỳ.' },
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
    description: 'Giai đoạn ra bài, bạn có thể bỏ 2 lá bài để coi như đánh ra 1 lá [Nam Man Xâm Lấn] hoặc [Vạn Tiễn Tề Phát].'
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
    type: 'OPTIONAL',
    description: 'Mỗi khi bạn Trảm gây sát thương, bạn được chọn: Rút 1 lá bài từ xấp rút HOẶC phá hủy 1 lá trang bị của nạn nhân.'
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
    description: 'Đầu Giai đoạn Rút bài, bạn có thể tự giảm 1 Máu để được rút thêm 3 lá bài.'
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
  DINH_QUOC: {
    id: 'DINH_QUOC',
    name: 'Định Quốc',
    type: 'ACTIVE',
    description: 'Bạn có thể dùng bất kỳ lá bài màu đen như lá Huyết Chiến.'
  },
  TAN_TRUNG: {
    id: 'TAN_TRUNG',
    name: 'Tận Trung',
    type: 'TRIGGERED',
    description: 'Tối đa 2 lần 1 lượt, sau khi bạn Huyết Chiến xong, bạn rút 1 lá bài.'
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
    description: 'Trong Giai đoạn Ra bài, bạn có thể chuyển 1 lá bài trang bị từ tay hoặc vùng trang bị của mình cho người chơi khác, người đó có thể chọn có muốn đeo nó ngay hay không. Sau đó, người đó hồi 1 Máu và bạn được rút 1 lá.'
  },
  NHIEP_CHINH: {
    id: 'NHIEP_CHINH',
    name: 'Nhiếp Chính',
    type: 'OPTIONAL',
    description: 'Khi một người khác nhận sát thương, bạn có thể chọn 1 người khác để đấu điểm, nếu bạn thắng, bạn được chọn 1 người đang mất máu hồi 1 máu.'
  },
  BAO_NO: {
    id: 'BAO_NO',
    name: 'Bạo Nộ',
    type: 'ACTIVE',
    description: 'Bạn có thể sử dụng lá Hủ Rượu không giới hạn số lần trong một lượt, sát thương được cộng dồn; cuối lượt nếu không gây sát thương cho ai và số máu của bạn là một trong những người nhiều máu nhất, bạn tự mất 1 Máu và rút 2 lá.'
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
    name: 'Thân Chinh',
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
  NAM_QUOC_SON_HA: {
    id: 'NAM_QUOC_SON_HA',
    name: 'Nam Quốc Sơn Hà',
    type: 'OPTIONAL',
    description: 'Khi bạn gây sát thương, bạn có thể chọn tùy ý số lượng người, họ tăng 1 tầm đánh trong vòng 1 lượt.'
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
  HICH_TUONG: { id: 'HICH_TUONG', name: 'Hịch Tướng', type: 'ACTIVE', description: 'Một lần trong lượt của bạn, mỗi người chơi, kể cả bạn, có thể bỏ tùy ý số lá Trảm. Bạn rút 1 lá cho mỗi lá Trảm được bỏ. Mỗi người khác rút 1 lá cho mỗi lá Trảm thuộc tính chính họ bỏ.' },
  VAN_KIEP: { id: 'VAN_KIEP', name: 'Vạn Kiếp', type: 'PASSIVE', description: 'Đòn Trảm của bạn đánh ra có thể chỉ định tối đa 2 mục tiêu cùng lúc nếu bạn có trang bị Vũ Khí.' },
  THAI_BINH_TRAN_QUANG_KHAI: { id: 'THAI_BINH_TRAN_QUANG_KHAI', name: 'Thái Bình', type: 'TRIGGERED', description: 'Cuối lượt của bạn, nếu bạn không sử dụng bất kỳ lá Trảm nào trong lượt đó, bạn có thể lấy 1 lá Áo Giáp hoặc Chiến Mã từ xấp bài bỏ gắn trực tiếp vào vùng trang bị của mình.' },
  THUONG_TUONG: { id: 'THUONG_TUONG', name: 'Thượng Tướng', type: 'PASSIVE', description: 'Khi bạn có cả Ngựa Công và Ngựa Thủ, tầm đánh của bạn là vô hạn và Trảm của bạn không thể Đỡ.' },
  DONG_HOA: { id: 'DONG_HOA', name: 'Đồng Hóa', type: 'TRIGGERED', description: 'Khi trở thành mục tiêu của Huyết Chiến hoặc Đột Kích Trộm Lương, bạn có thể đổi 1 lá bài trên tay của mình với 1 lá bài ngẫu nhiên trên tay kẻ phát động trước khi giải quyết hiệu ứng, sau đó rút 1 lá.' },
  BON_TOC: { id: 'BON_TOC', name: 'Bổn Tộc', type: 'ACTIVE', description: 'Trong mỗi giai đoạn ra bài của bạn, mỗi mục tiêu chỉ được chọn 1 lần. Bạn có thể xem bài trên tay một người khác trong tầm ngựa 1 và lấy 1 lá. Nếu lấy Bánh Chưng, bạn phải trả họ 3 lá trên tay. Nếu có ít hơn 3 lá, bạn đưa toàn bộ bài trên tay.' },
  PHA_CUONG_DICH: { id: 'PHA_CUONG_DICH', name: 'Phá Cường Địch', type: 'TRIGGERED', description: 'Trong lượt, nếu vùng trang bị của bạn chưa gắn Vũ Khí, đòn Trảm đầu tiên bạn đánh ra sẽ gây thêm +1 sát thương nếu trúng đích.' },
  CAM_LAC: { id: 'CAM_LAC', name: 'Cam Lạc', type: 'TRIGGERED', description: 'Mỗi khi bạn sử dụng hoặc mất một lá bài màu vàng, bạn rút 1 lá. Nếu lá vừa rút là Trang bị, bạn rút thêm 1 lá.' },
  BAO_QUOC: { id: 'BAO_QUOC', name: 'Bảo Quốc', type: 'TRIGGERED', description: 'Mỗi khi có người bị hạ gục, bạn phải chọn một người còn sống. Người đó bỏ toàn bộ bài trên tay, trong vùng phán xét và vùng trang bị, rồi hồi 1 máu. Nếu người bị hạ gục là bạn, người được chọn không hồi máu.' },
  QUY_NAM: { id: 'QUY_NAM', name: 'Quỷ Nam', type: 'PASSIVE', description: 'Sát thương bạn gây ra bằng đòn Trảm không thể bị giảm trừ.' },
  DOAT_LUONG: { id: 'DOAT_LUONG', name: 'Đoạt Lương', type: 'TRIGGERED', description: 'Khi bạn sử dụng thành công lá Cắt Đường Lương lên mục tiêu bất kỳ, bạn lập tức được rút 2 lá bài từ xấp rút.' },
  VAN_DON: { id: 'VAN_DON', name: 'Vân Đồn', type: 'ACTIVE', description: 'Trong giai đoạn ra bài của bạn, tối đa 2 lần mỗi lượt, bạn có thể dùng 1 lá Trang bị như Cắt Đường Lương, sau đó rút 1 lá.' },
  PHUC_KICH: { id: 'PHUC_KICH', name: 'Phục Kích', type: 'ACTIVE', description: 'Mỗi lượt 1 lần, bạn có thể dùng bất kỳ lá bài màu Đen nào trên tay như một lá Cẩm Nang Đột Kích Trộm Lương.' },
  DAN_PHU: { id: 'DAN_PHU', name: 'Đan Phụ', type: 'TRIGGERED', description: 'Khi bạn đâm Trảm thành công sau khi sử dụng Đột Kích Trộm Lương trong cùng 1 lượt, đòn Trảm đó gây thêm +1 sát thương.' },
  THAU_THUY: { id: 'THAU_THUY', name: 'Thấu Thủy', type: 'PASSIVE', description: 'Bạn miễn nhiễm hoàn toàn với sát thương từ lá Bãi Cọc Bạch Đằng. Bạn có thể dùng bất kỳ lá Trảm nào như một lá Trảm - Thủy.' },
  TRUC_THUYEN: { id: 'TRUC_THUYEN', name: 'Trực Thuyền', type: 'TRIGGERED', description: 'Mỗi khi đánh ra lá Trảm - Thủy trúng đích, bạn có thể phá hủy 1 lá trang bị của nạn nhân.' }
};

export function getHeroById(heroId) {
  return HEROES[heroId] || null;
}

const HERO_ALIASES = Object.freeze({
  "TRAN_HUNG_DAO": "HERO_53",
  "TRAN_QUOC_TUAN": "HERO_53",
  "TRAN_HOANG": "HERO_51",
  "TRAN_THANH_TONG": "HERO_51",
  "TRAN_KHAM": "HERO_52",
  "TRAN_NHAN_TONG": "HERO_52",
  "TRAN_THAI_TONG": "HERO_48",
  "TRAN_CANH": "HERO_48",
  "LY_THUONG_KIET": "HERO_47",
  "TRAN_QUOC_TOAN": "HERO_56",
  "LE_LOI": "HERO_86",
  "NGUYEN_TRAI": "HERO_87",
  "NGUYEN_HUE": "HERO_218",
  "QUANG_TRUNG": "HERO_218",
  "BA_TRIEU": "HERO_9",
  "LY_BON": "HERO_10",
  "101": "HERO_101",
  "LAC_LONG_QUAN": "HERO_101",
  "102": "HERO_102",
  "AU_CO": "HERO_102",
  "103": "HERO_103",
  "HUNG_VUONG": "HERO_103",
  "104": "HERO_104",
  "SON_TINH": "HERO_104",
  "105": "HERO_105",
  "THUY_TINH": "HERO_105",
  "106": "HERO_106",
  "THANH_GIONG": "HERO_106",
  "107": "HERO_107",
  "CHU_DONG_TU": "HERO_107",
  "108": "HERO_108",
  "MAI_AN_TIEM": "HERO_108",
  "109": "HERO_109",
  "THACH_SANH": "HERO_109",
  "110": "HERO_110",
  "AN_DUONG_VUONG": "HERO_110",
  "1": "HERO_1",
  "CAO_LO": "HERO_1",
  "201": "HERO_201",
  "MY_CHAU": "HERO_201",
  "202": "HERO_202",
  "TRUNG_TRAC": "HERO_202",
  "203": "HERO_203",
  "TRUNG_NHI": "HERO_203",
  "3": "HERO_3",
  "THI_SACH": "HERO_3",
  "4": "HERO_4",
  "LE_CHAN": "HERO_4",
  "9": "HERO_9",
  "TRIEU_THI_TRINH": "HERO_9",
  "10": "HERO_10",
  "LY_BI": "HERO_10",
  "14": "HERO_14",
  "TRIEU_QUANG_PHUC": "HERO_14",
  "15": "HERO_15",
  "PHUNG_HUNG": "HERO_15",
  "17": "HERO_17",
  "MAI_THUC_LOAN": "HERO_17",
  "18": "HERO_18",
  "KHUC_THUA_DU": "HERO_18",
  "19": "HERO_19",
  "KHUC_HAO": "HERO_19",
  "22": "HERO_22",
  "NGO_QUYEN": "HERO_22",
  "30": "HERO_30",
  "DINH_BO_LINH": "HERO_30",
  "35": "HERO_35",
  "LE_HOAN": "HERO_35",
  "36": "HERO_36",
  "DUONG_VAN_NGA": "HERO_36",
  "39": "HERO_39",
  "LY_CONG_UAN": "HERO_39",
  "40": "HERO_40",
  "LY_PHAT_MA": "HERO_40",
  "41": "HERO_41",
  "LY_NHAT_TON": "HERO_41",
  "43": "HERO_43",
  "Y_LAN": "HERO_43",
  "42": "HERO_42",
  "LY_DAO_THANH": "HERO_42",
  "47": "HERO_47",
  "46": "HERO_46",
  "TO_HIEN_THANH": "HERO_46",
  "204": "HERO_204",
  "LE_THANH_TONG": "HERO_204",
  "205": "HERO_205",
  "LE_HIEN_TONG": "HERO_205",
  "206": "HERO_206",
  "NGO_SI_LIEN": "HERO_206",
  "207": "HERO_207",
  "LUONG_THE_VINH": "HERO_207",
  "208": "HERO_208",
  "MAC_DANG_DUNG": "HERO_208",
  "209": "HERO_209",
  "NGUYEN_BINH_KHIEM": "HERO_209",
  "210": "HERO_210",
  "NGUYEN_KIM": "HERO_210",
  "211": "HERO_211",
  "TRINH_KIEM": "HERO_211",
  "212": "HERO_212",
  "TRINH_TUNG": "HERO_212",
  "213": "HERO_213",
  "MAC_DANG_DOANH": "HERO_213",
  "31": "HERO_31",
  "DINH_LIEN": "HERO_31",
  "33": "HERO_33",
  "NGUYEN_BAC": "HERO_33",
  "32": "HERO_32",
  "DINH_DIEN": "HERO_32",
  "37": "HERO_37",
  "LE_LONG_DINH": "HERO_37",
  "38": "HERO_38",
  "DAO_CAM_MOC": "HERO_38",
  "45": "HERO_45",
  "THAN_CANH_PHUC": "HERO_45",
  "48": "HERO_48",
  "49": "HERO_49",
  "TRAN_THU_DO": "HERO_49",
  "51": "HERO_51",
  "52": "HERO_52",
  "53": "HERO_53",
  "54": "HERO_54",
  "TRAN_QUANG_KHAI": "HERO_54",
  "55": "HERO_55",
  "TRAN_NHAT_DUAT": "HERO_55",
  "56": "HERO_56",
  "57": "HERO_57",
  "TRAN_BINH_TRONG": "HERO_57",
  "58": "HERO_58",
  "TRAN_KHANH_DU": "HERO_58",
  "59": "HERO_59",
  "PHAM_NGU_LAO": "HERO_59",
  "60": "HERO_60",
  "YET_KIEU": "HERO_60",
  "61": "HERO_61",
  "DA_TUONG": "HERO_61",
  "67": "HERO_67",
  "CHU_VAN_AN": "HERO_67",
  "68": "HERO_68",
  "TRUONG_HAN_SIEU": "HERO_68",
  "69": "HERO_69",
  "MAC_DINH_CHI": "HERO_69",
  "76": "HERO_76",
  "HO_QUY_LY": "HERO_76",
  "78": "HERO_78",
  "HO_NGUYEN_TRUNG": "HERO_78",
  "81": "HERO_81",
  "DANG_DUNG": "HERO_81",
  "82": "HERO_82",
  "DANG_TAT": "HERO_82",
  "86": "HERO_86",
  "87": "HERO_87",
  "88": "HERO_88",
  "LE_LAI": "HERO_88",
  "89": "HERO_89",
  "TRAN_NGUYEN_HAN": "HERO_89",
  "90": "HERO_90",
  "LUU_NHAN_CHU": "HERO_90",
  "214": "HERO_214",
  "NGUYEN_HUU_CANH": "HERO_214",
  "215": "HERO_215",
  "LE_QUY_DON": "HERO_215",
  "216": "HERO_216",
  "DOAN_THI_DIEM": "HERO_216",
  "217": "HERO_217",
  "NGUYEN_NHAC": "HERO_217",
  "218": "HERO_218",
  "219": "HERO_219",
  "NGUYEN_LU": "HERO_219",
  "220": "HERO_220",
  "BUI_THI_XUAN": "HERO_220",
  "221": "HERO_221",
  "TRAN_QUANG_DIEU": "HERO_221",
  "222": "HERO_222",
  "NGO_VAN_SO": "HERO_222",
  "223": "HERO_223",
  "NGUYEN_ANH": "HERO_223",
  "224": "HERO_224",
  "NGUYEN_DU": "HERO_224",
  "225": "HERO_225",
  "NGUYEN_CONG_TRU": "HERO_225",
  "226": "HERO_226",
  "CAO_BA_QUAT": "HERO_226",
  "227": "HERO_227",
  "TRUONG_DINH": "HERO_227",
  "228": "HERO_228",
  "NGUYEN_TRUNG_TRUC": "HERO_228",
  "229": "HERO_229",
  "NGUYEN_TRI_PHUONG": "HERO_229",
  "230": "HERO_230",
  "HOANG_DIEU": "HERO_230",
  "231": "HERO_231",
  "NGUYEN_DINH_CHIEU": "HERO_231",
  "232": "HERO_232",
  "DINH_CONG_TRANG": "HERO_232",
  "233": "HERO_233",
  "PHAM_BANH": "HERO_233",
  "234": "HERO_234",
  "TRINH_TRANG": "HERO_234",
  "235": "HERO_235",
  "TRINH_SAM": "HERO_235",
  "236": "HERO_236",
  "HOANG_NGU_PHUC": "HERO_236",
  "237": "HERO_237",
  "NGUYEN_TRUONG_TO": "HERO_237",
  "238": "HERO_238",
  "PHAN_THANH_GIAN": "HERO_238"
});
const HERO_ID_BY_NAME_KEY = Object.freeze(Object.fromEntries(HERO_ROSTER_100.map((h) => [normalizeHeroNameKey(h.name), h.heroId])));

export function normalizeHeroId(heroId, generalName = "") {
  const rawId = String(heroId ?? "").trim();
  if (rawId.startsWith("BOSS_")) return rawId;
  const rawUpper = rawId.toUpperCase();
  if (HEROES[rawUpper]) return rawUpper;
  const numericWireId = rawUpper.match(/^HERO_(\d+)$/)?.[1] || "";
  const byAlias = HERO_ALIASES[rawUpper] || HERO_ALIASES[numericWireId];
  if (byAlias && HEROES[byAlias]) return byAlias;
  const nameKey = normalizeHeroNameKey(generalName);
  if (nameKey && HERO_ID_BY_NAME_KEY[nameKey]) return HERO_ID_BY_NAME_KEY[nameKey];
  for (const [k, hid] of Object.entries(HERO_ID_BY_NAME_KEY)) {
    if (nameKey && (nameKey.includes(k) || k.includes(nameKey))) return hid;
  }
  return HEROES.HERO_47 ? "HERO_47" : HERO_ROSTER_100[0].heroId;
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

// Legacy 12-warlord heroes were removed outside the 100-hero 4-faction roster.
export const TWELVE_WARLORDS_HERO_IDS = new Set();

export function isTwelveWarlords(_player) {
  return false;
}
