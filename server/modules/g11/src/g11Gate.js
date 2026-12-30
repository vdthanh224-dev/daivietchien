'use strict';
/**
 * G11 chờ phát hành — gate fail-closed (staging làn 20, 2026-12-30).
 * Nguồn: goi-he-thong-20261230/lan02-ban-do (38 mã 4/21/13),
 * lan11-cho-phat-hanh/README (điều kiện mở từng phần),
 * goi-tiep-20261230/lan09 (gate-config staging).
 * Mặc định MỌI cổng tắt. Config thiếu/hỏng/sai kiểu => tắt (fail-closed).
 * Không giá, không ngày mùa, không epoch thật trong file này:
 * các giá trị đó chờ phán khi phát hành, chỉ nhận qua config đã duyệt.
 * Module thuần, không I/O, không chạm home.gd/server.js.
 */

const REGISTRY = Object.freeze({
  'G11-phap-ly': Object.freeze(['DD11', 'DD57', 'DD85', 'DD94']),
  'G11-epoch-rong-ly': Object.freeze([
    'DD23', 'DD40', 'DD48', 'DD64', 'DD73', 'DD79', 'DD84', 'DD93',
    'DD107', 'DD118', 'DD119', 'DD134', 'DD143', 'DD147', 'DD153',
    'DD157', 'DD163', 'DD168', 'DD186', 'DD215', 'DD234',
  ]),
  'G11-shop': Object.freeze([
    'DD122', 'DD132', 'DD135', 'DD144', 'DD150', 'DD151', 'DD160',
    'DD170', 'DD171', 'DD184', 'DD196', 'DD197', 'DD205',
  ]),
});

const SHOP_GATES = Object.freeze([
  'ticket_type_decided', 'price_frame_approved',
  'season_dates_real', 'archive_price_published',
]);

const DEFAULT_CONFIG = Object.freeze({
  legal_gate_enabled: false,
  free_chat_enabled: false,
  recovery_debit_enabled: false,
  epoch_status: 'provisional',
  epoch_monday: null,
  ceremony_visible: false,
  reward_enabled: false,
  shop_buy_enabled: false,
  shop_gates: Object.freeze(Object.fromEntries(SHOP_GATES.map((g) => [g, false]))),
  dragon_ly_visible: false,
  dragon_ly_asset_ready: false,
  sale_open: false,
});

const isTrue = (v) => v === true;
/** Checklist pháp lý đầy đủ (đồng bộ legal-gate.js): một bool không mở được cổng. */
const LEGAL_CHECKS = Object.freeze([
  'launchApprovedByOwner', 'legalReviewed', 'termsPublished',
  'privacyPublished', 'agePolicyApproved', 'providerConnectedByOwner',
]);
function isPlain(v) {
  try {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
    const pr = Object.getPrototypeOf(v);
    return pr === Object.prototype || pr === null;
  } catch { return false; }
}
function own(obj, key) {
  try {
    if (!isPlain(obj)) return undefined;
    const d = Object.getOwnPropertyDescriptor(obj, key);
    return d && 'value' in d ? d.value : undefined; // getter/kế thừa không tính
  } catch { return undefined; }
}

/** Chuẩn hoá config lạ về dạng an toàn: chỉ true đúng kiểu mới tính là bật. */
function normalizeConfig(raw) {
  const c = isPlain(raw) ? raw : {};
  const gates = own(c, 'shop_gates');
  const legalChecks = own(c, 'legal_checks');
  return {
    legal_gate_enabled: isTrue(own(c, 'legal_gate_enabled')),
    legal_checks: Object.fromEntries(LEGAL_CHECKS.map((k) => [k, isTrue(own(legalChecks, k))])),
    // Chỉ sentinel đúng nguyên văn; staging mặc định 'none', Bệ hạ tự nối khi phát hành.
    sms_provider: own(c, 'sms_provider') === 'owner-connected' ? 'owner-connected' : 'none',
    email_provider: own(c, 'email_provider') === 'owner-connected' ? 'owner-connected' : 'none',
    free_chat_enabled: isTrue(own(c, 'free_chat_enabled')),
    recovery_debit_enabled: isTrue(own(c, 'recovery_debit_enabled')),
    epoch_status: own(c, 'epoch_status') === 'approved' ? 'approved' : 'provisional',
    epoch_monday: typeof own(c, 'epoch_monday') === 'string' ? own(c, 'epoch_monday') : null,
    ceremony_visible: isTrue(own(c, 'ceremony_visible')),
    reward_enabled: isTrue(own(c, 'reward_enabled')),
    shop_buy_enabled: isTrue(own(c, 'shop_buy_enabled')),
    shop_gates: Object.fromEntries(SHOP_GATES.map((g) => [g, isTrue(own(gates, g))])),
    dragon_ly_visible: isTrue(own(c, 'dragon_ly_visible')),
    dragon_ly_asset_ready: isTrue(own(c, 'dragon_ly_asset_ready')),
    sale_open: isTrue(own(c, 'sale_open')),
  };
}
/** Cổng pháp lý mở thật: cờ + đủ 6 checklist + provider sentinel. Ngược lại tắt. */
function legalGateOpen(cfg) {
  return cfg.legal_gate_enabled
    && LEGAL_CHECKS.every((k) => cfg.legal_checks[k])
    && (cfg.sms_provider === 'owner-connected' || cfg.email_provider === 'owner-connected');
}

/** epochMonday hợp lệ: YYYY-MM-DD thật và đúng thứ Hai (UTC). */
function isValidEpochMonday(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && d.getUTCDay() === 1;
}

function epochApproved(cfg) {
  return cfg.epoch_status === 'approved' && isValidEpochMonday(cfg.epoch_monday);
}

/** Tuần chủ đề tương đối (0-based) kể từ epoch; chưa approved/trước epoch => null. */
function themeWeek(cfg, dateISO) {
  if (!epochApproved(cfg)) return null;
  const t = Date.parse(dateISO);
  if (Number.isNaN(t)) return null;
  const start = Date.parse(`${cfg.epoch_monday}T00:00:00Z`);
  if (t < start) return null;
  return Math.floor((t - start) / (7 * 24 * 3600 * 1000));
}

/**
 * Trạng thái hiệu lực: cổng con không bao giờ tự mở khi cổng mẹ chưa qua.
 * - chat tự do / thu hồi debit: cần legal gate.
 * - lễ + thưởng tuần + rồng Lý: cần epoch approved (rồng thêm asset sẵn sàng).
 * - mua shop: cần sale_open + buy_enabled + đủ 4/4 cổng shop.
 */
function effectiveState(raw) {
  const cfg = normalizeConfig(raw);
  const epoch = epochApproved(cfg);
  const missingShopGates = SHOP_GATES.filter((g) => !cfg.shop_gates[g]);
  const shopOpen = cfg.sale_open && cfg.shop_buy_enabled && missingShopGates.length === 0;
  const legalOpen = legalGateOpen(cfg);
  return {
    legal_gate: legalOpen,
    missing_legal_checks: LEGAL_CHECKS.filter((k) => !cfg.legal_checks[k]),
    free_chat: legalOpen && cfg.free_chat_enabled,
    recovery_debit: legalOpen && cfg.recovery_debit_enabled,
    epoch_approved: epoch,
    ceremony_visible: epoch && cfg.ceremony_visible,
    reward_enabled: epoch && cfg.reward_enabled,
    dragon_ly_visible: epoch && cfg.ceremony_visible && cfg.dragon_ly_visible && cfg.dragon_ly_asset_ready,
    shop_open: shopOpen,
    missing_shop_gates: missingShopGates,
  };
}

/**
 * Thử mua (thuần, không ghi sổ). Giá phải do caller cấp từ khung đã phán;
 * module không tự bịa giá. Idempotency: cùng key + cùng payload trả lại
 * kết quả cũ (chống chạm đôi DD205); cùng key khác payload => từ chối.
 * `seen` là Map do caller giữ; chỉ ghi khi mua thành công.
 */
function attemptPurchase(raw, req, seen) {
  const st = effectiveState(raw);
  if (!st.shop_open) {
    return { ok: false, reason: 'shop_locked', missing_gates: st.missing_shop_gates };
  }
  const r = isPlain(req) ? req : {};
  const key = own(r, 'idempotency_key'); const item = own(r, 'item_id');
  const currency = own(r, 'currency'); const price = own(r, 'price');
  const balance = own(r, 'balance');
  if (typeof key !== 'string' || !key || typeof item !== 'string' || !item) {
    return { ok: false, reason: 'bad_request' };
  }
  if (!Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(balance) || balance < 0
      || (currency !== 'bac' && currency !== 'kim_cuong')) {
    return { ok: false, reason: 'bad_price_or_balance' };
  }
  const fingerprint = `${item}|${currency}|${price}`;
  const store = seen instanceof Map ? seen : new Map();
  if (store.has(key)) {
    const prev = store.get(key);
    return prev.fingerprint === fingerprint
      ? { ...prev.result, duplicate: true }
      : { ok: false, reason: 'idempotency_conflict' };
  }
  if (balance < price) return { ok: false, reason: 'insufficient_balance', shortfall: price - balance };
  const result = { ok: true, item_id: item, currency, price, balance_after: balance - price };
  store.set(key, { fingerprint, result });
  return result;
}

/** Ân hạn xóa tài khoản 30 ngày (DD11): chỉ tính khi legal gate bật. */
function deletionGrace(raw, requestedAtISO, nowISO) {
  if (!effectiveState(raw).legal_gate) return { active: false, reason: 'legal_gate_off' };
  const req = Date.parse(requestedAtISO); const now = Date.parse(nowISO);
  if (Number.isNaN(req) || Number.isNaN(now) || now < req) return { active: false, reason: 'bad_time' };
  const deadline = req + 30 * 24 * 3600 * 1000;
  return { active: true, deadline: new Date(deadline).toISOString(), expired: now >= deadline };
}

module.exports = {
  REGISTRY, SHOP_GATES, LEGAL_CHECKS, DEFAULT_CONFIG, legalGateOpen,
  normalizeConfig, isValidEpochMonday, epochApproved,
  themeWeek, effectiveState, attemptPurchase, deletionGrace,
};
