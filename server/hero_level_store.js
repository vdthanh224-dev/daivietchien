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
    if (!Number.isInteger(heroId) || heroId < 1 || heroId > 100) continue;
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
export function normalizeEquippedSkins(raw, ownedSkins) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const owned = new Set((Array.isArray(ownedSkins) ? ownedSkins : []).map(String));
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    const heroId = Number(key);
    const skinId = String(value || "");
    if (!Number.isInteger(heroId) || heroId < 1 || heroId > 100) continue;
    if (!skinId || skinId === "default" || !owned.has(skinId)) continue;
    out[heroId] = skinId;
  }
  return out;
}
