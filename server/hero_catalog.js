import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { SKILL_TEXTS_100_BY_NAME } from "./functions/game-engine/src/skillTexts100.js";
import { heroStatsById } from "./hero_stats_100.js";
import { HERO_KY_SU, KY_SU_VERSION, heroKySuText } from "./hero_ky_su.js";
import { heroGatePassed } from "./hero_open_gate.js";
import { HERO_POOL_100, poolEntryForHero, heroPoolView, heroPoolCounts } from "./hero_pool_100.js";
import { SKILL100_BY_POOL } from "./skill100_data.js";
export { heroPoolView, heroPoolCounts };
export { KY_SU_VERSION };

// Một nguồn duy nhất cho trạng thái tướng theo chế độ và mô tả skill 4 tab.
export const HERO_MODE_GROUPS = Object.freeze({
  goc: "Gốc (2v2)", "1v1": "1v1", vuong_trieu: "Vương Triều", quoc_chien: "Quốc Chiến",
});
const ALL_MODES = ["goc", "1v1", "vuong_trieu", "quoc_chien"];
// Trần tướng chọn được: 1..110 (101-110 Hồng Bàng đã nối skill/stats).
export const MAX_HERO_ID = 148; // + Cận Đại 140-148, ẩn 4 mode tới nghiệm thu
export function allHeroIds() { return Array.from({length: MAX_HERO_ID}, (_, i) => i + 1); }
// Danh sách 100 mới là nguồn duy nhất hiện trong catalog/chọn tướng.
// 38 tướng chưa nối heroId chưa hiện; 48 heroId cũ ngoài danh sách ẩn mọi mode kể cả admin.
const POOL100_HERO_IDS = new Set(HERO_POOL_100.map(e=>Number(e.heroId)).filter(id=>id>0));
export function isInHeroPool100(heroId) { return POOL100_HERO_IDS.has(Number(heroId)); }
export function pool100HeroIds() { return [...POOL100_HERO_IDS].sort((a,b)=>a-b); }
// Ghế boss mượn heroId 101 làm placeholder (battle đổi thành BOSS_*),
// không được coi Lạc Long Quân là đã khóa/chọn.
export function isBossPlaceholderSlot(slot) {
  return Boolean(slot?.bossId && slot?.isAI && slot?.userId === "bot_boss");
}
export function lockedHeroIds(slots) {
  return (slots || []).filter((slot) => slot?.isLocked && !isBossPlaceholderSlot(slot))
    .map((slot) => Number(slot.heroId)).filter((id) => Number.isInteger(id) && id > 0);
}
// Bể ứng viên một ghế: admin test được tướng trong danh sách 100 mới chưa nghiệm thu,
// nhưng tướng ngoài danh sách bị lọc kể cả admin; người thường chỉ tướng khả dụng.
export function candidateIdsForSlot(slot, modeId = "2v2") {
  if (!Array.isArray(slot?.candidateHeroIds)) return [];
  const ids = slot.candidateHeroIds.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN)
    .filter((id) => Number.isInteger(id) && id >= 1 && id <= MAX_HERO_ID);
  return slot.isAdmin ? ids.filter(isInHeroPool100) : ids.filter((id) => isHeroAvailableInMode(id, modeId));
}
// Mười tướng chữa skill đợt 1 + mười tướng đợt 2 chưa nghiệm thu; Lê Lai/Trần Quý Khoáng cả hai skill chết ở 1v1.
// Bệ hạ chốt 2026-12-30: kỹ năng+thông số bản (2), mở cả 100, không cân bằng lại.
export const HERO_UNFINISHED_MODES = Object.freeze({});
export function heroModeGroup(modeId = "2v2") {
  const id = String(modeId || "2v2");
  if (id === "1v1" || id === "campaign_1v1" || id === "guild_boss_solo") return "1v1";
  if (id.startsWith("dynasty_") || id === "vuong_trieu") return "vuong_trieu";
  if (id === "quoc_chien" || id === "4v4" || id === "ffa_8") return "quoc_chien";
  return "goc";
}
export function unfinishedModesForHero(heroId) {
  return [...(HERO_UNFINISHED_MODES[Number(heroId)] || [])];
}
export function isHeroAvailableInMode(heroId, modeId = "2v2") {
  const id = Number(heroId);
  if (!Number.isInteger(id) || id < 1 || id > MAX_HERO_ID) return false;
  if (!isInHeroPool100(id)) return false;
  if (unfinishedModesForHero(id).includes(heroModeGroup(modeId))) return false;
  return true; // pool100 mở cả 100 mọi mode theo phán 2026-12-30, ngoài pool đã lọc ở trên
}
export function availableHeroIds(modeId = "2v2") {
  return allHeroIds().filter(id=>isHeroAvailableInMode(id,modeId));
}
export function heroAvailabilityView() {
  return pool100HeroIds().map(heroId=>{
    const unfinishedModes = unfinishedModesForHero(heroId);
    const statusSubText = unfinishedModes.length === 1 && unfinishedModes[0] === "1v1"
      ? "Gồm boss Quân Đoàn solo" : "";
    const pool = poolEntryForHero(heroId);
    const stats = pool ? {hp:pool.hp,vo:pool.vo,tri:pool.tri,chinh:pool.chinh,thong:pool.thong} : heroStatsById(heroId);
    return { heroId, maxHp: stats?.hp || 0, voLuc: stats?.vo||0, triLuc: stats?.tri||0, chinhTri: stats?.chinh||0, thongSoai: stats?.thong||0,
      stats: stats ? { hp: stats.hp, vo: stats.vo, tri: stats.tri, chinh: stats.chinh, thong: stats.thong } : null,
      faction: pool?.faction || null, factionName: pool?.factionName || null,
      inPool: !!pool, poolIndex: pool?.poolIndex || 0, unfinishedModes, statusSubText,
      statusText: unfinishedModes.length
        ? `Chưa có trong: ${unfinishedModes.map(m=>HERO_MODE_GROUPS[m]).join(", ")}${statusSubText ? "\n" + statusSubText : ""}` : "" };
  });
}
const SKILL_TAB_DIFFS = {
  "3": [
    "Uất Khí: không có đồng minh để tự chọn, phải tự chọn người nhận.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Uất Khí.",
    "Không đổi"
  ],
  "4": [
    "Mở Đất: bỏ điều kiện đồng đội mất máu; phần còn lại Không đổi. An Biên: đầu lượt tự nhận 1 Bãi, lượt đó không dùng Trảm.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Mở Đất, An Biên.",
    "Không đổi"
  ],
  "10": [
    "Lập Triều: hai chức trống tại triều; mỗi vòng dùng một chức cho chính mình, bỏ 1 lá mỗi lần kích hoạt. Nam Đế/Vạn Xuân: lật chức trống giảm sát thương phải bỏ 2 lá.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Lập Triều, Nam Đế.",
    "Không đổi"
  ],
  "13": [
    "Trấn Nam: chỉ bảo vệ chính bạn, không có đồng minh kề bên.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Trấn Nam.",
    "Không đổi"
  ],
  "29": [
    "Đoạt Trại: Kho Lương không có đồng minh để đưa Lương.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Đoạt Trại.",
    "Không đổi"
  ],
  "33": [
    "Định Quốc: phần đồng minh hấp hối và đổi thế khi đồng minh sắp nhận sát thương không kích hoạt.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Định Quốc.",
    "Không đổi"
  ],
  "34": [
    "Định Mưu: Kẻ Tiếm là địch duy nhất, người được bảo vệ chỉ gồm chính bạn. Trừ Gian: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Định Mưu, Trừ Gian.",
    "Không đổi"
  ],
  "40": [
    "Phát Chẩn: tự bỏ lá Đỏ/Cam hồi 1 máu, không nhận Ân; Ngự Chinh: đồng minh hồi thành tự hồi, tha địch vẫn áp dụng.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Phát Chẩn, Ngự Chinh.",
    "Không đổi"
  ],
  "43": [
    "Cày Tịch: tự đổi bài với Ruộng đầu lượt nhưng lượt đó không Trảm. Nhiếp Triều: chuộc chỉ áp cho chính bạn.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Cày Tịch, Nhiếp Triều.",
    "Không đổi"
  ],
  "44": [
    "Đắp Đất: không có đồng đội góp Bao Đất, khoảng cách chỉ giảm cho chính bạn. Leo Thành: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Đắp Đất, Leo Thành.",
    "Không đổi"
  ],
  "45": [
    "Áo Chàm: bỏ phần đồng đội bị Trảm dẫn địch vào rừng. Vườn Trống: Kho Rừng cuối lượt tự đeo, lượt sau bắt buộc Ra Bìa Rừng.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Áo Chàm, Vườn Trống.",
    "Không đổi"
  ],
  "48": [
    "Khai Triều: hai Quan để trống, mỗi vòng dùng một Quan cho chính mình. Nhường Ngôi: bạn tự làm Tân Vương.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Khai Triều, Nhường Ngôi.",
    "Không đổi"
  ],
  "50": [
    "Di Ngôn: qua cơn hấp hối thì Di Ngôn đặt lên chính bạn; chết thì không có người nhận. Oán Hận: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Oán Hận, Di Ngôn.",
    "Không đổi"
  ],
  "54": [
    "Đoạt Sáo: Trảm địch bị Đỡ chỉ tính khi chính bạn Đỡ. Tụng Bình: người bạn hồi máu chỉ gồm chính bạn.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Đoạt Sáo, Tụng Bình.",
    "Không đổi"
  ],
  "56": [
    "Nát Cam: chỉ tích Chí khi Trảm của bạn bị Đỡ, không có người bạn gây sát thương. Cờ Nghĩa: không có người bạn bỏ lá tăng sát thương.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Nát Cam, Cờ Nghĩa.",
    "Không đổi"
  ],
  "58": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Bán Than, Vân Đồn.",
    "Không đổi"
  ],
  "61": [
    "Voi Chiến: Không đổi. Giẫm Trận: không bảo vệ được ai, vì không có người bạn.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Voi Chiến, Giẫm Trận.",
    "Không đổi"
  ],
  "67": [
    "Truyền Đạo: không kích hoạt, vì không có đồng minh.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Truyền Đạo.",
    "Không đổi"
  ],
  "75": [
    "Hộ Giá: không kích hoạt, vì không có người bạn. Trung Nghĩa: không nhận được Nghĩa.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Hộ Giá, Trung Nghĩa.",
    "Không đổi"
  ],
  "79": [
    "Phục Quốc: Không đổi. Hịch Văn: chọn chính bạn dùng thêm 1 Trảm.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Phục Quốc, Hịch Văn.",
    "Không đổi"
  ],
  "80": [
    "Kế Nghiệp: không kích hoạt, vì không có đồng minh bị hạ. Anh Linh: Di Chiếu không có đồng minh nhận.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Kế Nghiệp, Anh Linh.",
    "Không đổi"
  ],
  "82": [
    "Vây Thành: bỏ phần giảm khoảng cách từ đồng minh; phần còn lại Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Vây Thành.",
    "Không đổi"
  ],
  "83": [
    "Mật Thư: Không đổi. Giấu Tin: bạn nhận lại lá úp không phải Đỏ.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Mật Thư, Giấu Tin.",
    "Không đổi"
  ],
  "88": [
    "Liều Thân, Áo Bào: không kích hoạt, vì không có người bạn khác.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Liều Thân, Áo Bào.",
    "Không đổi"
  ],
  "90": [
    "Phục Binh, Đêm Tập: không kích hoạt, vì không có người bạn để địch Trảm.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Phục Binh, Đêm Tập.",
    "Không đổi"
  ],
  "91": [
    "Tiên Phong: Không đổi. Đoạt Cờ: trang bị lấy được đưa cho chính bạn.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Tiên Phong, Đoạt Cờ.",
    "Không đổi"
  ],
  "94": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Mật Vũ, Ẩn Thân.",
    "Không đổi"
  ],
  "95": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Khuyển Đội, Săn Mồi.",
    "Không đổi"
  ],
  "97": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Du Kích, Rút Lui.",
    "Không đổi"
  ],
  "99": [
    "Nghĩa Binh: không nhận được Nghĩa, vì không có người bạn gây sát thương. Phá Vây: không dùng được.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Nghĩa Binh, Phá Vây.",
    "Không đổi"
  ],
  "100": [
    "Hộ Tống: chọn chính bạn, địch Trảm bạn phải bỏ 1 lá. Mở Đường: Trảm của bạn bỏ qua 1 khoảng cách.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Hộ Tống, Mở Đường.",
    "Không đổi"
  ],
  "59": [
    "Đan Sọt: chọn chính bạn trữ bài +1. Phá Trận: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Đan Sọt, Phá Trận.",
    "Không đổi"
  ],
  "72": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Bắc Phạt, Tử Tiết.",
    "Không đổi"
  ],
  "98": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Giữ Thành, Tuẫn Tiết.",
    "Không đổi"
  ],
  "5": [
    "Hộ Quốc, Linh Ứng: không kích hoạt, vì không có người bạn khác.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Hộ Quốc, Linh Ứng.",
    "Không đổi"
  ],
  "16": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Sóng Lớn, Cưỡi Sóng.",
    "Không đổi"
  ],
  "18": [
    "Tự Chủ: đất tự chủ là chính bạn. An Dân: không kích hoạt, vì không có người đất tự chủ khác.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Tự Chủ, An Dân.",
    "Không đổi"
  ],
  "27": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Hồi Hương, Nghĩa Quân.",
    "Không đổi"
  ],
  "42": [
    "Can Gián: không kích hoạt, vì không có người bạn. Thanh Liêm: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Can Gián, Thanh Liêm.",
    "Không đổi"
  ],
  "52": [
    "Xuất Gia: Không đổi. Từ Bi: chỉ kích hoạt khi bạn cứu đối thủ hấp hối.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Xuất Gia, Từ Bi.",
    "Không đổi"
  ],
  "60": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Lặn Nước, Đục Thuyền.",
    "Không đổi"
  ],
  "66": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Giữ Sổ, Đối Chiếu.",
    "Không đổi"
  ],
  "71": [
    "Trao Quyền: chọn chính bạn dùng thêm 1 Trảm. Thoái Vị: không kích hoạt, vì không có người bạn khác.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Trao Quyền, Thoái Vị.",
    "Không đổi"
  ],
  "76": [
    "Cải Cách: hai người đổi 1 lá cho nhau. Tản Tài: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Cải Cách, Tản Tài.",
    "Không đổi"
  ],
  "86": [
    "Thuận Thiên: Không đổi. Lam Sơn: bạn tự hồi 1 máu.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Thuận Thiên, Lam Sơn.",
    "Không đổi"
  ],
  "92": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Siết Vây, Tuyệt Lương.",
    "Không đổi"
  ],
  "63": [
    "Giữ Ải: không kích hoạt, vì địch chỉ Trảm được bạn. Chặn Đường: Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Giữ Ải, Chặn Đường.",
    "Không đổi"
  ],
  "68": [
    "Bạch Đằng: Không đổi. Thơ Phú: chọn chính bạn trữ bài +1 và địch tới bạn +1 khoảng cách.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Bạch Đằng, Thơ Phú.",
    "Không đổi"
  ],
  "69": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Sứ Bộ, Đối Đáp.",
    "Không đổi"
  ],
  "74": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Trấn Biên, Tuần Tra.",
    "Không đổi"
  ],
  "84": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Kỳ Binh, Đánh Úp.",
    "Không đổi"
  ],
  "89": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Thủy Quân, Đốt Thuyền.",
    "Không đổi"
  ],
  "93": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Dũng Tướng, Quyết Chiến.",
    "Không đổi"
  ],
  "96": [
    "Lão Tướng: Không đổi. Trấn Quân: bạn tự hồi 1 máu.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. AI chỉ dùng vai đã biết và suy nghi ngờ từ hành động công khai, không nhìn vai ẩn. Áp cho: Lão Tướng, Trấn Quân.",
    "Không đổi"
  ],
  // Hồng Bàng #1-#10 Iter6C: mục tiêu luôn do người chơi chọn, không lọc theo vai ẩn.
  "101": ["Bách Việt: chọn tối đa 2 người gồm chính mình; Diệt Yêu: Không đổi.", "Người bạn chọn không làm lộ vai ẩn; binh lính Bách Việt vẫn ưu tiên kẻ vừa gây sát thương cho Lạc Long Quân.", "Không đổi"],
  "102": ["Bọc Trứng: đặt dấu lên chính mình và địch; Lên Núi: chọn chính mình hoặc địch.", "Người bạn chọn không làm lộ vai ẩn.", "Không đổi"],
  "103": ["Văn Lang: chọn tối đa 2 người gồm chính mình; Trống Đồng: Không đổi.", "Người bạn chọn không làm lộ vai ẩn; thêm mục tiêu Văn Lang cũng do người chơi chọn.", "Không đổi"],
  "104": ["Dâng Núi: người được chọn gồm chính mình; Tản Viên: Không đổi.", "Người bạn chọn không làm lộ vai ẩn.", "Không đổi"],
  "105": ["Tranh Hôn chỉ kích khi người hồi máu thuộc phe địch (1v1 là đối thủ).", "Tranh Hôn chỉ kích khi người hồi máu thuộc phe địch theo vai; không làm lộ vai ẩn.", "Không đổi"],
  "106": ["Không đổi", "Ngựa Sắt: khoảng cách tới mọi người khác là 1, không lọc theo vai ẩn.", "Không đổi"],
  "107": ["Tiên Dung: chọn đối thủ kết duyên, hồi máu vẫn lan sang người còn lại.", "Người bạn chọn không làm lộ vai ẩn.", "Không đổi"],
  "108": ["Dưa Hấu: trồng dấu trước chính mình hoặc đối thủ.", "Người bạn chọn không làm lộ vai ẩn.", "Không đổi"],
  "109": ["Đàn Thần: người được chọn gồm chính mình.", "Người bạn chọn không làm lộ vai ẩn.", "Không đổi"],
  "110": ["Cổ Loa: chọn tối đa 2 người gồm chính mình; giảm 10 sát thương đầu tiên nhận vào mỗi vòng.", "Người bạn chọn không làm lộ vai ẩn; giảm 10 áp dụng cho mọi loại sát thương đầu tiên nhận trong vòng.", "Không đổi"],
};
const normalizeColors = text => String(text || "")
  .replace(/bài (?:Vàng|Trắng)/g, "bài Cam")
  .replace(/lá (?:Vàng|Trắng)/g, "lá Cam")
  .replace(/màu (?:Vàng|Trắng)/g, "màu Cam")
  .replace(/bài Xanh(?! Dương)/g, "bài Xanh Dương")
  .replace(/lá Xanh(?! Dương)/g, "lá Xanh Dương");

const EXTRA_SKILL_TEXT = {
  TRAC_LAC:["Trác Lạc","Khi máu còn tối đa 140, trong giai đoạn ra bài bạn có thể bỏ 1 lá Đen xem như Miếng Trầu: đòn Trảm kế tiếp cộng 87,5 sát thương."],
  DAI_VIET:["Đại Việt","Đầu lượt, bạn chọn 1 màu bài; trong lượt đó, mỗi khi bạn đánh ra 1 lá có màu đã chọn, bạn rút 1 lá."],
  THU_PHAP:["Thủ Pháp","Cuối lượt, nếu trong lượt bạn đã đánh bài thuộc ít nhất 3 màu khác nhau, bạn rút 3 lá rồi bỏ 1 lá."],
  CAN_GIAN:["Can Gián","Khi một người chơi bị đặt Cẩm Nang Trì Hoãn, bạn có thể bỏ 1 lá Đỏ để hủy bỏ hoàn toàn lá cẩm nang đó."],
  DINH_TRIEU:["Định Triều","Mỗi lượt một lần trong giai đoạn ra bài, bạn có thể trao 1 lá Cẩm Nang trên tay cho một người chơi khác rồi rút 1 lá."],
  THIET_DIEN:["Thiết Diện","Bạn miễn nhiễm hoàn toàn với Vườn Không Nhà Trống và Đột Kích Trộm Lương."],
  THANG_MOC:["Thang Mộc","Cuối lượt của người chơi khác, bạn có thể rút 2 lá rồi tự gài 1 Cẩm Nang Trì Hoãn lên bản thân."],
  GIAI_ACH:["Giải Ách","Khi bạn thoát khỏi hoặc hóa giải một Cẩm Nang Trì Hoãn, bạn rút 1 lá."],
  TIEN_THOAI:["Tiến Thoái","Bạn có thể dùng lá Đỡ như Trảm và lá Trảm như Đỡ."],
  CHUYEN_CHE:["Chuyên Chế","Trong giai đoạn ra bài, bạn có thể bỏ 1 lá trên tay để hủy 1 trang bị của người khác; người đó phải ra 1 lá Trảm hoặc mất 1 Máu."],
  DOAT_QUYEN:["Đoạt Quyền","Khi một người chơi khác bị hạ, bạn thu lấy 1 trang bị của người đó đặt vào vùng trang bị của mình."],
};
export function heroSkillTabsView() {
  return pool100HeroIds().map(heroId=>{
    const hero = HEROES[`HERO_${heroId}`] || {};
    const _pool0 = poolEntryForHero(heroId); const s100 = _pool0 ? SKILL100_BY_POOL.get(_pool0.poolIndex) : null;
    const _normName = String(_pool0?.name || hero.name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/Đ/g, "D").replace(/đ/g, "d").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
    const v11 = SKILL_TEXTS_100_BY_NAME[_normName] || null;
    const engineNames = (hero.skills || []).map(id=>SKILLS[id]?.name || EXTRA_SKILL_TEXT[id]?.[0] || "");
    const s100MatchesEngine = s100 && s100.skills.length === engineNames.length
      && s100.skills.every((sk,i)=>sk.name === engineNames[i]);
    const goc = v11 && Array.isArray(v11.skills) && v11.skills.length
      ? v11.skills.map(sk=>`${sk.name}: ${normalizeColors(sk.desc)}`).join("\n")
      : s100MatchesEngine ? s100.skills.map(sk=>`${sk.name}: ${normalizeColors(sk.text)}`).join("\n")
      : (hero.skills || []).map(id=>SKILLS[id] ? `${SKILLS[id].name}: ${normalizeColors(SKILLS[id].description)}`
      : EXTRA_SKILL_TEXT[id] ? `${EXTRA_SKILL_TEXT[id][0]}: ${EXTRA_SKILL_TEXT[id][1]}` : "")
      .filter(Boolean).join("\n");
    const diff = SKILL_TAB_DIFFS[String(heroId)] || ["Không đổi","Không đổi","Không đổi"];
    const tab = (id,label,text)=>({id,label,text:normalizeColors(text),
      changed:text !== "Không đổi", tone:text === "Không đổi" ? "cold" : "hot",
      color:text === "Không đổi" ? "#1F6984" : "#BE3720"});
    const pool = poolEntryForHero(heroId);
    const _st=pool?{hp:pool.hp,vo:pool.vo,tri:pool.tri,chinh:pool.chinh,thong:pool.thong}:heroStatsById(heroId); return { heroId, heroName:pool?.name || hero.name || `HERO_${heroId}`, voLuc:_st?.vo||0, triLuc:_st?.tri||0, chinhTri:_st?.chinh||0, thongSoai:_st?.thong||0, stats:_st?{hp:_st.hp,vo:_st.vo,tri:_st.tri,chinh:_st.chinh,thong:_st.thong}:null,
      faction: pool?.faction || null, factionName: pool?.factionName || null, inPool: !!pool,
      trait: v11?.trait || "", origin: v11?.origin || "", skillTexts: v11?.skills || [],
      unfinishedModes:unfinishedModesForHero(heroId),
      statusText:heroAvailabilityView().find(v=>v.heroId===heroId)?.statusText || "",
      tabs:[{...tab("goc","Gốc (2v2)",goc),changed:false,tone:"cold",color:"#1F6984"},tab("1v1","1v1",diff[0]),
        tab("vuong_trieu","Vương Triều",diff[1]),tab("quoc_chien","Quốc Chiến",diff[2])] };
  });
}

// Ký sử một nguồn: đủ 100 tướng đã biên soạn, tên lấy từ HEROES, nhãn truyền thuyết suy từ chính văn.
// Xem lẻ 101-110 vẫn trả mục placeholder available:false.
export function heroKySuView(heroId) {
  const ids = heroId === undefined || heroId === null || heroId === ""
    ? pool100HeroIds() : (isInHeroPool100(heroId) ? [Number(heroId)] : []);
  return ids.map(id=>{
    const text = heroKySuText(id);
    return { heroId:id, heroName:HEROES[`HERO_${id}`]?.name || `HERO_${id}`,
      kySu:text, isLegend:/truyền thuyết|thần tích/i.test(text),
      wordCount:text.trim().split(/\s+/).length,
      available:Object.hasOwn(HERO_KY_SU, id) };
  });
}

// Tướng free tuần cân 4 phe 3/3/2/2 xoay 4 tuần, giờ server.
export function freeWeeklyView(now = Date.now()) {
  const vn = new Date(now + 7 * 3600000);
  const monday = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()));
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const week = Math.floor(monday.getTime() / 604800000), phase = ((week % 4) + 4) % 4;
  const factions = ["HONG_BANG","THANG_LONG","DONG_A","CAN_DAI"];
  const counts = factions.map((_,i)=> (i===phase||i===(phase+1)%4)?3:2);
  let seed = Math.floor(monday.getTime() / 86400000); const picked=[]; const factionCounts={};
  factions.forEach((f,fi)=>{ const pool=availableHeroIds("2v2").filter(id=>poolEntryForHero(id)?.faction===f);
    let n=0; while(n<Math.min(counts[fi],pool.length)){ seed=(seed*1103515245+12345)%2147483648; const id=pool[seed%pool.length]; if(!picked.includes(id)){picked.push(id);n++;} }
    factionCounts[f]=n; });
  const startsAtMs = monday.getTime()-7*3600000;
  const targetCounts=Object.fromEntries(factions.map((f,i)=>[f,counts[i]]));
  const missingFactions=factions.filter((f,i)=>factionCounts[f]<counts[i]);
  return { serverNowMs: now, startsAtMs, endsAtMs: startsAtMs+604800000, heroIds: picked, factionCounts, targetCounts, missingFactions, balanced: missingFactions.length===0 }; // không bốc ngoài phe bù
}
export function freeWeeklyHeroIds(now = Date.now()) { return freeWeeklyView(now).heroIds; }
