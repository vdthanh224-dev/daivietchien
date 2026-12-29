// Chuẩn cấp tướng duy nhất (2026-12-28): cấp tướng chỉ Lv1 hoặc Lv2.
// Mọi view/nâng cấp/Chiến Dịch dùng chung hàm này để không lệch nhau:
// alias khóa "09" gộp max với "9", mảng/chuỗi/số rác không thành cấp thật.
export function normalizeHeroLevels(raw) {
  let levels = raw;
  if (typeof raw === "string") {
    try { levels = JSON.parse(raw); } catch { return {}; }
  }
  if (!levels || typeof levels !== "object" || Array.isArray(levels)) return {};
  const out = {};
  for (const [key, value] of Object.entries(levels)) {
    const heroId = Number(key);
    if (!Number.isInteger(heroId) || heroId < 1 || heroId > 148) continue;
    // Chỉ số nguyên thật >=2 mới là Lv2; "2"/true/[2]/1.9 đều về Lv1.
    const level = typeof value === "number" && Number.isInteger(value) && value >= 2 ? 2 : 1;
    out[heroId] = Math.max(out[heroId] || 1, level);
  }
  return out;
}

export function heroLevelOf(raw, heroId) {
  return normalizeHeroLevels(raw)[Number(heroId)] || 1;
}

// Trang bị skin: khóa tướng chuẩn, chỉ skin đang sở hữu, alias gộp.
// Skin đặc biệt gắn đúng tướng: Triệu Thị Trinh=9, Thi Sách=3, sai tướng bỏ.
export const SPECIAL_SKIN_HERO = { trieu_thi_trinh_dac_biet: 9, thi_sach_dac_biet: 3 };
export const KNOWN_SKINS = new Set(["trieu_thi_trinh_dac_biet","thi_sach_dac_biet","skin_ltk_nhu_nguyet"]);
export function normalizeEquippedSkins(raw, ownedSkins, ownedHeroes) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const owned = new Set((Array.isArray(ownedSkins) ? ownedSkins : []).map(String));
  const heroes = ownedHeroes == null ? null : new Set((Array.isArray(ownedHeroes) ? ownedHeroes : []).map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(x=>Number.isInteger(x))); // merge kiểm sở hữu tướng, [true] không thành 1
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    const heroId = Number(key);
    const skinId = String(value || "");
    if (!Number.isInteger(heroId) || heroId < 1 || heroId > 148) continue;
    if (!skinId || skinId === "default" || !owned.has(skinId) || !(KNOWN_SKINS.has(skinId)||/^(?:skin_hero_(?:[1-9][0-9]?|1[0-3][0-9]|14[0-8])|skin_ltk_nhu_nguyet|skin_cao_lo|skin_dao_han|skin_ly_thuong_kiet)$/.test(skinId))) continue;
    if (heroes && !heroes.has(heroId)) continue;
    if (skinId.endsWith("_dac_biet") && SPECIAL_SKIN_HERO[skinId] !== heroId) continue;
    const _m=/^skin_hero_(\d+)$/.exec(skinId); if(_m && Number(_m[1])!==heroId) continue;
    const NAMED={skin_cao_lo:1,skin_dao_han:2,skin_ly_thuong_kiet:47,skin_ltk_nhu_nguyet:47}; if(NAMED[skinId]&&NAMED[skinId]!==heroId) continue;
    out[heroId] = skinId;
  }
  return out;
}
