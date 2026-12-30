// G11 — Cổng shop dormant (candidate sẵn push, sale_open=false).
// Module server tự chứa, không I/O, KHÔNG có đường mua thật.
//
// Phán nền còn thiếu (thiếu 1 là nút mua giữ khóa):
//   1) loại Vé online, 2) khung giá, 3) ngày mùa thật (chờ mốc phát hành),
//   4) giá lưu trữ công bố trước mở bán.
// Hệ quả cứng trong module này:
// - Mặc định sale_open=false, buy_enabled=false, catalogue rỗng; không chứa
//   bất kỳ giá/Vé/ngày mùa nào (đề xuất DD122 nằm ngoài cây server, chưa duyệt).
// - Env KHÔNG mở được shop: shopConfigFromEnv luôn trả cấu hình đóng, bất kể
//   biến môi trường. Mở bán là phán riêng + gói thi công đường mua thật +
//   nghiệm thu nick thật hai khổ, không phải lật cờ/env.
// - attemptPurchase luôn từ chối, không trừ tiền, kể cả fixture đủ 4/4 cổng:
//   module này cố ý không có purchase path.
// - Gán lén loại Vé/ngày mùa/giá lưu trữ khi cổng tương ứng còn false, hoặc
//   áp giá trước duyệt, đều bị bắt là inconsistency và giữ khóa.
// - Cấu hình lạ/hỏng/getter ném/Proxy độc -> fail-closed về đóng, không ném
//   lỗi ra client, không suy giá trị thay thế.
// - Payload công khai khi đóng không lộ giá/Vé/ngày; buy_enabled luôn false
//   ở bản dormant này (purchase_path_not_built).

export const SHOP_GATE_KEYS = Object.freeze([
  "ticket_type_decided",
  "price_frame_approved",
  "season_dates_real",
  "archive_price_published",
]);
export const SHOP_CLOSED_REASON = "SHOP_CLOSED_DORMANT";

function deepFreeze(obj) {
  if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
    for (const v of Object.values(obj)) deepFreeze(v);
    Object.freeze(obj);
  }
  return obj;
}

export const DEFAULT_SHOP_CONFIG = deepFreeze({
  configVersion: 1,
  status: "provisional_pending_decision",
  sale_open: false,
  applied: false,
  gates: {
    ticket_type_decided: false,
    price_frame_approved: false,
    season_dates_real: false,
    archive_price_published: false,
  },
  ticket: { online_ticket_type: null, conversion_applied: false },
  season: { starts_on: null, ends_on: null },
  archive: { prices: null, publish_on: null },
  catalogue: [],
});

// Đọc trường cấu hình an toàn: getter ném/Proxy độc -> coi như vắng mặt.
function safeGet(obj, key) {
  try {
    return obj && typeof obj === "object" ? obj[key] : undefined;
  } catch {
    return undefined;
  }
}
function asObject(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : null;
}

// Env không bao giờ mở được shop ở bản dormant này.
export function shopConfigFromEnv(_env) {
  return DEFAULT_SHOP_CONFIG;
}

export function evaluateShopGate(cfg) {
  const root = asObject(cfg);
  const gates = asObject(safeGet(root, "gates"));
  const ticket = asObject(safeGet(root, "ticket"));
  const season = asObject(safeGet(root, "season"));
  const archive = asObject(safeGet(root, "archive"));
  const saleOpen = safeGet(root, "sale_open") === true;
  const applied = safeGet(root, "applied");

  const missing = SHOP_GATE_KEYS.filter((k) => safeGet(gates, k) !== true);
  const inconsistencies = [];
  if (root === null && cfg !== undefined && cfg !== null)
    inconsistencies.push("config_not_object");
  if (safeGet(gates, "ticket_type_decided") !== true &&
      safeGet(ticket, "online_ticket_type") != null)
    inconsistencies.push("ticket_type_set_before_decision");
  if (safeGet(gates, "season_dates_real") !== true &&
      (safeGet(season, "starts_on") != null || safeGet(season, "ends_on") != null))
    inconsistencies.push("season_dates_set_before_decision");
  if (safeGet(gates, "archive_price_published") !== true &&
      (safeGet(archive, "prices") != null || safeGet(archive, "publish_on") != null))
    inconsistencies.push("archive_price_set_before_publication");
  if (safeGet(gates, "price_frame_approved") !== true && applied !== false)
    inconsistencies.push("price_applied_before_approval");
  if (safeGet(ticket, "conversion_applied") === true &&
      safeGet(gates, "ticket_type_decided") !== true)
    inconsistencies.push("ticket_conversion_before_decision");

  // Logic cổng thuần: chỉ mở khi sale_open=true + đủ 4/4 + không mâu thuẫn.
  // Đây KHÔNG phải đường mua: attemptPurchase/public payload vẫn khóa cứng.
  const gate_logic_open =
    saleOpen && missing.length === 0 && inconsistencies.length === 0;
  return {
    sale_open: saleOpen,
    gate_logic_open,
    buy_enabled: false, // dormant: chưa có purchase path thật
    purchase_path_built: false,
    missing_gates: missing,
    inconsistencies,
    reason: gate_logic_open
      ? "purchase_path_not_built"
      : SHOP_CLOSED_REASON,
    label: gate_logic_open
      ? "Shop chua mo ban: du cong logic nhung chua co duong mua that"
      : `Khoa: shop chua mo ban, thieu ${missing.length}/4 cong` +
        (saleOpen ? "" : " + sale_open=false"),
  };
}

// Mọi lần thử mua ở bản dormant đều từ chối, không trừ tiền.
export function attemptPurchase(cfg, _itemId, _currency) {
  const v = evaluateShopGate(cfg);
  return {
    ok: false,
    charged: false,
    reason: v.reason,
    missing_gates: v.missing_gates,
    inconsistencies: v.inconsistencies,
  };
}

// Payload gửi client: không giá/Vé/ngày, catalogue rỗng, nút mua khóa.
export function publicShopPayload(cfg) {
  const v = evaluateShopGate(cfg);
  return {
    sale_open: false,
    buy_enabled: false,
    catalogue: [],
    missing_gate_count: v.missing_gates.length,
    label: "Shop chua mo ban",
  };
}
