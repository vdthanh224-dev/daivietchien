// Làn17 tăng-tốc23 — lễ tuần chủ đề + epoch tạm, CỔNG TẮT fail-closed.
// Candidate thuần logic (bản gương cho weekly_theme_ceremony.gd khi hợp nhất).
// Mặc định provisional: release_date/epoch_start/theme_week_anchor = null,
// mọi cổng false -> lễ ẩn êm. Không suy lịch từ đồng hồ máy, không ấn
// ngày mẫu thành ngày thật. Chỉ hiện khi đủ 3 cổng đã phán + gate_open +
// anchor tường minh + ceremony hợp lệ; candidate này không tự mở cổng.

export const GATE_KEYS = Object.freeze([
  "release_date_decided", "epoch_anchor_approved", "flag_ceremony_approved",
]);

const hidden = (reason, extra = {}) => ({
  visible: false, reason, redDot: false, rewardShown: false,
  heroChips: 0, chips: [], skippable: true, markSeen: false, ...extra,
});

function isHeroId(v) { return Number.isInteger(v) && v >= 1 && v <= 100; }

function validHeroIds(ids) {
  return Array.isArray(ids) && ids.length === 10
    && ids.every(isHeroId) && new Set(ids).size === 10;
}

// Chronical hợp lệ: hai chương khác nhau, id là tập con rời nhau của 10
// tướng tiêu điểm; tổng khác 10 vẫn giữ chip nhưng ẩn dòng đếm (DD73).
function chronicleChips(chronicle, heroIds) {
  if (!chronicle || typeof chronicle !== "object") return [];
  const { thuong, ha, defaultChapter } = chronicle;
  for (const part of [thuong, ha]) {
    if (!part || !Number.isInteger(part.chapter) || part.chapter < 1
      || !Array.isArray(part.featuredHeroIds)
      || !part.featuredHeroIds.every((id) => isHeroId(id) && heroIds.includes(id))
      || new Set(part.featuredHeroIds).size !== part.featuredHeroIds.length) return [];
  }
  if (thuong.chapter === ha.chapter) return [];
  const overlap = thuong.featuredHeroIds.some((id) => ha.featuredHeroIds.includes(id));
  if (overlap) return [];
  const total = thuong.featuredHeroIds.length + ha.featuredHeroIds.length;
  return [
    { part: "thuong", chapter: thuong.chapter, count: total === 10 ? thuong.featuredHeroIds.length : null, isDefault: defaultChapter === thuong.chapter },
    { part: "ha", chapter: ha.chapter, count: total === 10 ? ha.featuredHeroIds.length : null, isDefault: defaultChapter === ha.chapter },
  ];
}

export function configInconsistencies(cfg) {
  const out = [];
  const g = cfg?.gates ?? {};
  const e = cfg?.epoch ?? {};
  if (!g.release_date_decided
    && (e.release_date !== null || e.epoch_start !== null || e.theme_week_anchor !== null))
    out.push("epoch_dates_set_before_release_date_decided");
  if (!g.release_date_decided && e.sample_dates_are_real !== false)
    out.push("sample_dates_marked_real");
  if (!g.flag_ceremony_approved && cfg?.flag_ceremony?.enabled !== false)
    out.push("ceremony_enabled_before_approval");
  if (cfg?.flag_ceremony?.red_dot !== false) out.push("red_dot_not_false");
  if (cfg?.flag_ceremony?.reward_budget_ref !== null) out.push("reward_budget_ref_not_null");
  if (cfg?.applied !== false && GATE_KEYS.some((k) => g[k] !== true))
    out.push("applied_before_all_gates");
  return out;
}

export function decideCeremony({ config = null, ceremony = null, seenWeekKey = null } = {}) {
  if (!config || typeof config !== "object") return hidden("CONFIG_MISSING");
  const bad = configInconsistencies(config);
  if (bad.length) return hidden("CONFIG_INCONSISTENT", { inconsistencies: bad });
  const missing = GATE_KEYS.filter((k) => config.gates?.[k] !== true);
  if (missing.length) return hidden("EPOCH_NOT_APPROVED", { missingGates: missing });
  if (config.flag_ceremony?.enabled !== true || config.flag_ceremony?.gate_open !== true)
    return hidden("KILL_SWITCH");
  // Anchor phải tường minh sau phán; chuỗi rỗng/null không bao giờ mở lễ.
  if (typeof config.epoch?.theme_week_anchor !== "string"
    || !config.epoch.theme_week_anchor.trim())
    return hidden("EPOCH_NOT_APPROVED", { missingGates: ["theme_week_anchor"] });
  if (!ceremony || typeof ceremony !== "object") return hidden("CEREMONY_NULL");
  if (ceremony.skippable !== true || ceremony.redDot !== false
    || typeof ceremony.weekKey !== "string" || !ceremony.weekKey.trim()
    || ceremony.weekKey.length > 64
    || typeof ceremony.factionName !== "string" || !ceremony.factionName.trim()
    || ceremony.factionName.length > 80
    || typeof ceremony.themeLine !== "string" || ceremony.themeLine.length > 240
    || !validHeroIds(ceremony.featuredHeroIds)
    || ceremony.rewardBudgetRef !== null)
    return hidden("PAYLOAD_INVALID");
  if (seenWeekKey && seenWeekKey === ceremony.weekKey) return hidden("ALREADY_SEEN");
  return {
    visible: true, reason: "NEW_WEEK_WITH_CAPS", redDot: false,
    rewardShown: false, heroChips: 10, skippable: true, markSeen: false,
    weekKey: ceremony.weekKey,
    chips: chronicleChips(ceremony.chronicle, ceremony.featuredHeroIds),
  };
}

// Mọi chạm ghi seenWeekKey đúng một lần; chip là lối đi có chủ đích.
export const TAP_ACTIONS = Object.freeze({
  background: "skip_to_home", close_x: "skip_to_home",
  skip_button: "skip_to_home", esc: "skip_to_home", back: "skip_to_home",
  chapter_chip: "open_chapter", hero_chip: "open_hero",
  view_theme: "open_theme",
});

// Hai khổ chuẩn: panel vừa trong khổ, mọi đích chạm >= 44px.
export function layout(width, height) {
  const panelW = Math.min(760, width - 32);
  const panelH = Math.min(330, height - 32);
  return {
    panel: { w: panelW, h: panelH, fits: panelW <= width && panelH <= height },
    heroChip: { w: Math.floor((panelW - 48) / 5), h: 44 },
    chapterChip: { w: 200, h: 44 },
    button: { w: 200, h: 48 },
    closeX: { w: 48, h: 48 },
  };
}
