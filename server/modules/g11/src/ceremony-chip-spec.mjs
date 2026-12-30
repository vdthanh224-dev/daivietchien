// DD73 — Spec hai chip chương Sử Ký trong lễ đổi cờ (CHỈ spec/test staging).
// Không sửa home.gd, không dựng UI thật, không ảnh/video ở làn này.
// Ceremony ẩn tuyệt đối khi provisional/kill-switch/thiếu caps/đã xem:
// khi ẩn thì không chip, không đếm ngược/teaser, không chấm đỏ.
// Kiểm nick thật hai khổ nằm ở hàng đợi hợp nhất (hang-doi-hop-nhat.md),
// KHÔNG ghi PASS giao diện ở đây.
export const CHIP_LAYOUT = {
  "844x390": { chipW: 143.6, chipH: 44, closeBtn: 48 },
  "932x430": { chipW: 158.5, chipH: 48.5, closeBtn: 48 },
};
export const MIN_TOUCH_PX = 44;

// Từ payload adapter -> mô tả render spec. Chỉ khi ceremony khác null
// (NEW_WEEK_WITH_CAPS) mới có lễ + hai chip; còn lại ẩn êm toàn bộ.
export function ceremonyRenderSpec(payload) {
  const hidden = (reason) => ({
    visible: false, reason, chips: [], redDot: false, countdown: false,
    teaser: false, entryPointVisible: false, skippable: false,
  });
  if (!payload || typeof payload !== "object") return hidden("NO_PAYLOAD");
  if (!payload.ceremony) return hidden(payload.ceremonyDecision?.reason ?? "HIDDEN");
  const ch = payload.ceremony.chronicle;
  if (!ch || !ch.thuong || !ch.ha) {
    // Suy giảm êm DD73: thiếu chronicle -> ẩn nhãn+hàng chip, lễ còn lại giữ.
    return {
      visible: true, reason: "NEW_WEEK_WITH_CAPS", chips: [], chipsHidden: true,
      redDot: false, countdown: false, teaser: false, entryPointVisible: true,
      skippable: true, showOncePerWeek: true, rewardShown: false,
    };
  }
  const total = ch.thuong.featuredHeroIds.length + ch.ha.featuredHeroIds.length;
  const chip = (part, c) => ({
    part, chapter: c.chapter,
    label: `Chương ${c.chapter} · ${part === "thuong" ? "Thượng" : "Hạ"}`,
    count: total === 10 ? c.featuredHeroIds.length : null, // tổng !=10: ẩn dòng đếm
    isDefault: c.chapter === ch.defaultChapter,
    empty: c.featuredHeroIds.length === 0, // chip rỗng vẫn hiện, vẫn bấm được
    tappable: true, badge: false, redDot: false,
    a11y: `Chương ${c.chapter} ${part === "thuong" ? "thượng" : "hạ"}, ${c.featuredHeroIds.length} tướng tiêu điểm, mở Sử Ký`,
  });
  return {
    visible: true, reason: "NEW_WEEK_WITH_CAPS",
    chips: [chip("thuong", ch.thuong), chip("ha", ch.ha)],
    chipsHidden: false, redDot: false, countdown: false, teaser: false,
    entryPointVisible: true, skippable: true, showOncePerWeek: true,
    rewardShown: false, // rewardBudgetRef=null: không số/chữ hứa thưởng
    focusOrder: ["close", "chip_thuong", "chip_ha", "hero_chips", "view_10", "skip"],
    reducedMotion: "chips hiện đồng loạt cùng khung tĩnh, không sóng cờ/pulse",
  };
}

export function validateChipLayout() {
  return Object.entries(CHIP_LAYOUT).map(([size, l]) => ({
    size, ...l, touchOk: l.chipH >= MIN_TOUCH_PX && l.closeBtn >= MIN_TOUCH_PX,
  }));
}
