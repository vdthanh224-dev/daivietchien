import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { HERO_KY_SU, KY_SU_VERSION, heroKySuText } from "./hero_ky_su.js";
export { KY_SU_VERSION };

// Một nguồn duy nhất cho trạng thái tướng theo chế độ và mô tả skill 4 tab.
export const HERO_MODE_GROUPS = Object.freeze({
  goc: "Gốc (2v2)", "1v1": "1v1", vuong_trieu: "Vương Triều", quoc_chien: "Quốc Chiến",
});
const ALL_MODES = ["goc", "1v1", "vuong_trieu", "quoc_chien"];
// Mười tướng chữa skill đợt 1 chưa nghiệm thu; Lê Lai/Trần Quý Khoáng cả hai skill chết ở 1v1.
export const HERO_UNFINISHED_MODES = Object.freeze(Object.fromEntries([
  ...[2,4,7,10,13,19,25,26,29,33].map(id => [id, ALL_MODES]),
  [80, ["1v1"]], [88, ["1v1"]],
]));
export function heroModeGroup(modeId = "2v2") {
  const id = String(modeId || "2v2");
  if (id === "1v1" || id === "campaign_1v1") return "1v1";
  if (id.startsWith("dynasty_") || id === "vuong_trieu") return "vuong_trieu";
  if (id === "quoc_chien" || id === "4v4" || id === "ffa_8") return "quoc_chien";
  return "goc";
}
export function unfinishedModesForHero(heroId) {
  return [...(HERO_UNFINISHED_MODES[Number(heroId)] || [])];
}
export function isHeroAvailableInMode(heroId, modeId = "2v2") {
  const id = Number(heroId);
  return Number.isInteger(id) && id >= 1 && id <= 100 &&
    !unfinishedModesForHero(id).includes(heroModeGroup(modeId));
}
export function availableHeroIds(modeId = "2v2") {
  return Array.from({length:100},(_,i)=>i+1).filter(id=>isHeroAvailableInMode(id,modeId));
}
export function heroAvailabilityView() {
  return Array.from({length:100},(_,i)=>i+1).map(heroId=>{
    const unfinishedModes = unfinishedModesForHero(heroId);
    return { heroId, unfinishedModes,
      statusText: unfinishedModes.length ? `Chưa có trong: ${unfinishedModes.map(m=>HERO_MODE_GROUPS[m]).join(", ")}` : "" };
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
  "61": [
    "Hồng Hộc: không kích hoạt, vì không có đồng minh.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Hồng Hộc.",
    "Không đổi"
  ],
  "67": [
    "Truyền Đạo: không kích hoạt, vì không có đồng minh.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Truyền Đạo.",
    "Không đổi"
  ],
  "75": [
    "Truyền Nghệ: không kích hoạt, vì không có đồng minh.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Truyền Nghệ.",
    "Không đổi"
  ],
  "79": [
    "Trống Trận: không tích Nhịp, vì không có đồng minh dùng Trảm.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Trống Trận.",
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
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Khu Mật.",
    "Không đổi"
  ],
  "88": [
    "Liều Thân: không kích hoạt, vì không có đồng minh khác. Áo Bào: không kích hoạt, vì không có đồng minh khác.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Liều Thân, Áo Bào.",
    "Không đổi"
  ],
  "90": [
    "Mã Yên: chỉ phản kích khi địch Trảm nhắm bạn, không có đồng minh kề.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Mã Yên.",
    "Không đổi"
  ],
  "91": [
    "Đỗ Gia: không kích hoạt, vì không có đồng minh dùng Trảm.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Đỗ Gia.",
    "Không đổi"
  ],
  "94": [
    "Dụ Hàng: bỏ phần giảm khoảng cách từ đồng minh; phần còn lại Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Dụ Hàng.",
    "Không đổi"
  ],
  "95": [
    "Không đổi",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Dạ Vũ.",
    "Không đổi"
  ],
  "97": [
    "Nghệ An: đủ 3 Căn Cứ chỉ bạn rút 3 lá, không có đồng minh cùng rút.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Nghệ An.",
    "Không đổi"
  ],
  "99": [
    "Thuận Hóa: bỏ lựa chọn hồi máu đồng minh; phần còn lại Không đổi.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Thuận Hóa.",
    "Không đổi"
  ],
  "100": [
    "Tiếp Lương: không kích hoạt, vì không có đồng minh nhận thuyền.",
    "Đồng minh tính theo vai: Vua + Trung thần; Phản tặc với nhau; Nội gián không có đồng minh. Áp cho: Tiếp Lương.",
    "Không đổi"
  ]
};
const normalizeColors = text => String(text || "")
  .replace(/bài (?:Vàng|Trắng)/g, "bài Cam")
  .replace(/lá (?:Vàng|Trắng)/g, "lá Cam")
  .replace(/màu (?:Vàng|Trắng)/g, "màu Cam")
  .replace(/bài Xanh(?! Dương)/g, "bài Xanh Dương")
  .replace(/lá Xanh(?! Dương)/g, "lá Xanh Dương");
export function heroSkillTabsView() {
  return Array.from({length:100},(_,i)=>i+1).map(heroId=>{
    const hero = HEROES[`HERO_${heroId}`] || {};
    const goc = (hero.skills || []).map(id=>SKILLS[id]).filter(Boolean)
      .map(s=>`${s.name}: ${normalizeColors(s.description)}`).join("\n");
    const diff = SKILL_TAB_DIFFS[String(heroId)] || ["Không đổi","Không đổi","Không đổi"];
    const tab = (id,label,text)=>({id,label,text:normalizeColors(text),
      changed:text !== "Không đổi", tone:text === "Không đổi" ? "cold" : "hot",
      color:text === "Không đổi" ? "#1F6984" : "#BE3720"});
    return { heroId, heroName:hero.name || `HERO_${heroId}`,
      unfinishedModes:unfinishedModesForHero(heroId),
      statusText:heroAvailabilityView()[heroId-1].statusText,
      tabs:[tab("goc","Gốc (2v2)",goc),tab("1v1","1v1",diff[0]),
        tab("vuong_trieu","Vương Triều",diff[1]),tab("quoc_chien","Quốc Chiến",diff[2])] };
  });
}

// Ký sử một nguồn: đủ 100 tướng, tên lấy từ HEROES, nhãn truyền thuyết suy từ chính văn.
export function heroKySuView(heroId) {
  const ids = heroId === undefined || heroId === null || heroId === ""
    ? Array.from({length:100},(_,i)=>i+1) : [Number(heroId)];
  return ids.map(id=>{
    const text = heroKySuText(id);
    return { heroId:id, heroName:HEROES[`HERO_${id}`]?.name || `HERO_${id}`,
      kySu:text, isLegend:/truyền thuyết|thần tích/i.test(text),
      wordCount:text.trim().split(/\s+/).length,
      available:Object.hasOwn(HERO_KY_SU, id) };
  });
}
