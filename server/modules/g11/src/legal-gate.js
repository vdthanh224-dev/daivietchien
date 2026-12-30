'use strict';
/**
 * Làn 17 — G11 pháp lý staging: cổng pháp lý / age / chat câu mẫu /
 * đệm kiểm duyệt 72h / đo vòng lõi.
 *
 * NGUYÊN TẮC CỨNG (phán đã chốt, không tự đổi):
 * - Mặc định TẮT mọi cổng. Module này KHÔNG tự mở cổng khi push:
 *   push file chưa wiring / chưa đủ checklist = 0 đổi hành vi.
 * - Không mua/nối SMS-email: adapter chỉ là stub ném lỗi
 *   `provider_not_connected`. Bệ hạ tự đăng ký/nối khi phát hành.
 * - Chat tạm: dưới 18 / chưa rõ tuổi chỉ câu mẫu (allowlist ID),
 *   không gõ tự do. Đệm kiểm duyệt tối đa 72 giờ rồi xóa,
 *   trừ đoạn bị báo cáo (legal hold).
 * - Đo vòng lõi: chỉ người >=18 đã đồng ý, bật thử tối đa 30 ngày
 *   rồi tự tắt chờ xét, 4 chỉ số tối thiểu trong một lần vào game,
 *   không thu tên/email/chat/vị trí/thiết bị/tướng cụ thể,
 *   không theo dõi một người qua nhiều ngày (chỉ đếm gộp, không userId).
 * - Xóa tài khoản: ân hạn 30 ngày, đăng nhập lại là hủy xóa;
 *   module chỉ tính trạng thái, không tự xóa dữ liệu thật.
 * - Hướng pháp lý 12+ là TẠM, chờ rà soát/phát hành phán lại;
 *   module không chứa văn bản điều khoản pháp lý tự bịa.
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const CHAT_BUFFER_TTL_MS = 72 * HOUR_MS;
const DELETE_GRACE_MS = 30 * DAY_MS;
const MEASURE_MAX_WINDOW_MS = 30 * DAY_MS;

/** Cấu hình mặc định: mọi cổng TẮT, không nhà cung cấp SMS/email. */
const DEFAULT_CONFIG = Object.freeze({
  legalGateEnabled: false,      // cổng pháp lý tổng
  ageGateEnabled: false,        // cổng tuổi
  chatEnabled: false,           // chat phòng
  chatFreeTextEnabled: false,   // gõ tự do (chỉ >=18, vẫn cần cổng mở)
  measurementEnabled: false,    // đo vòng lõi
  smsProvider: 'none',          // 'none' = chưa nối; Bệ hạ tự nối
  emailProvider: 'none',
  ageRatingBadge: '12+',        // TẠM, chờ rà soát pháp lý khi phát hành
});

/**
 * Checklist bắt buộc để cổng pháp lý được coi là "mở".
 * Thiếu bất kỳ mục nào -> fail-closed, kể cả khi cờ env bật.
 * Các mục này chỉ Bệ hạ/phát hành thật mới xác nhận được;
 * staging/test truyền tay để kiểm logic, production mặc định rỗng.
 */
const REQUIRED_OPEN_CHECKS = Object.freeze([
  'launchApprovedByOwner',   // Bệ hạ phán mở khi phát hành
  'legalReviewed',           // rà soát pháp lý (luật sư/G1...) xong
  'termsPublished',          // điều khoản đã công bố
  'privacyPublished',        // chính sách riêng tư đã công bố
  'agePolicyApproved',       // chính sách tuổi/giới hạn giờ đã chốt
  'providerConnectedByOwner' // SMS/email do Bệ hạ tự đăng ký/nối
]);

function isPlainObject(v) {
  try {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return false;
    const proto = Object.getPrototypeOf(v);
    return proto === Object.prototype || proto === null;
  } catch { return false; } // Proxy/getPrototypeOf ném -> fail-closed
}
/** Đọc thuộc tính RIÊNG đúng một lần; getter ném/kế thừa -> undefined (tắt). */
function ownValue(obj, key) {
  try {
    if (!isPlainObject(obj)) return undefined;
    const d = Object.getOwnPropertyDescriptor(obj, key);
    if (!d) return undefined;
    return 'value' in d ? d.value : undefined; // accessor getter không được chạy
  } catch { return undefined; }
}
const OWNER_CONNECTED = 'owner-connected'; // sentinel duy nhất: Bệ hạ tự nối khi phát hành

/** Gộp cấu hình người dùng lên mặc định TẮT; giá trị rác -> giữ TẮT. */
function normalizeConfig(input) {
  const cfg = { ...DEFAULT_CONFIG };
  if (!isPlainObject(input)) return Object.freeze(cfg);
  for (const key of [
    'legalGateEnabled', 'ageGateEnabled', 'chatEnabled',
    'chatFreeTextEnabled', 'measurementEnabled',
  ]) {
    cfg[key] = ownValue(input, key) === true; // chỉ true thật, thuộc tính riêng
  }
  for (const key of ['smsProvider', 'emailProvider']) {
    // Chỉ sentinel đúng nguyên văn mới tính đã nối; ' none'/'x'/tên tự khai -> none.
    // Không nối SMS/email ở staging: sentinel chỉ do đợt phát hành đặt sau khi
    // Bệ hạ tự đăng ký/nối, kèm providerConnectedByOwner=true riêng.
    cfg[key] = ownValue(input, key) === OWNER_CONNECTED ? OWNER_CONNECTED : 'none';
  }
  // ageRatingBadge cố định '12+' TẠM: không nhận chuỗi tự khai từ config lạ.
  cfg.ageRatingBadge = DEFAULT_CONFIG.ageRatingBadge;
  return Object.freeze(cfg);
}

/** Đọc cờ từ env: chỉ đúng chuỗi '1' mới bật; thiếu/rác -> TẮT. */
function configFromEnv(env) {
  const e = isPlainObject(env) ? env : {};
  const on = (name) => ownValue(e, name) === '1';
  return normalizeConfig({
    legalGateEnabled: on('LEGAL_GATE_ENABLED'),
    ageGateEnabled: on('AGE_GATE_ENABLED'),
    chatEnabled: on('CHAT_ENABLED'),
    chatFreeTextEnabled: on('CHAT_FREE_TEXT_ENABLED'),
    measurementEnabled: on('CORE_LOOP_MEASUREMENT_ENABLED'),
    // Cố ý KHÔNG đọc tên nhà cung cấp/secret SMS-email từ env ở staging:
    // nối thật do Bệ hạ làm khi phát hành, không nằm trong gói này.
    smsProvider: 'none',
    emailProvider: 'none',
  });
}

/**
 * Cổng pháp lý có mở thật không?
 * Mở = cờ tổng bật + đủ checklist + có nhà cung cấp SMS hoặc email đã nối.
 * Ngược lại fail-closed kèm danh sách mục còn thiếu (để báo cáo, không lộ secret).
 */
function legalGateStatus(config, checks) {
  const cfg = normalizeConfig(config);
  const missing = [];
  if (!cfg.legalGateEnabled) missing.push('legalGateEnabled');
  for (const key of REQUIRED_OPEN_CHECKS) {
    if (ownValue(checks, key) !== true) missing.push(key); // kế thừa/getter không tính
  }
  if (cfg.smsProvider === 'none' && cfg.emailProvider === 'none') {
    missing.push('smsOrEmailProvider');
  }
  return Object.freeze({
    open: missing.length === 0,
    missing: Object.freeze(missing),
  });
}

/**
 * Phân loại tuổi từ ngày sinh (chỉ tính tại chỗ, KHÔNG lưu ngày sinh).
 * Trả band: 'under16' | '16_17' | '18_plus' | 'unknown'.
 * Ngày sinh rác/tương lai/>120 tuổi -> 'unknown' (fail-closed: coi như chưa rõ tuổi).
 * `now` truyền vào để test tất định.
 */
function ageBandFromBirthdate(birthdateISO, now) {
  if (!Number.isFinite(now) || now <= 0) return 'unknown';
  const nowMs = now;
  if (typeof birthdateISO !== 'string') return 'unknown';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdateISO.trim());
  if (!m) return 'unknown';
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const birth = Date.UTC(y, mo - 1, d);
  const check = new Date(birth);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 ||
      check.getUTCDate() !== d) return 'unknown'; // vd 2026-02-31
  if (birth > nowMs) return 'unknown';
  const n = new Date(nowMs);
  let age = n.getUTCFullYear() - y;
  const beforeBirthday =
    n.getUTCMonth() < mo - 1 ||
    (n.getUTCMonth() === mo - 1 && n.getUTCDate() < d);
  if (beforeBirthday) age -= 1;
  if (age < 0 || age > 120) return 'unknown';
  if (age < 16) return 'under16';
  if (age < 18) return '16_17';
  return '18_plus';
}

const AGE_BANDS = Object.freeze(['under16', '16_17', '18_plus', 'unknown']);
function normalizeAgeBand(band) {
  return AGE_BANDS.includes(band) ? band : 'unknown';
}

/**
 * Quyết định cổng tuổi (khi cổng pháp lý đã mở).
 * - Cổng tuổi tắt / cổng pháp lý chưa mở -> 'gate_off' (không chặn chơi
 *   ở bản chưa phát hành, nhưng cũng không mở tính năng cần tuổi).
 * - under16: cần giám hộ đăng ký (theo hướng luật đã ghi) -> 'guardian_required'.
 * - 16_17: chơi được, chat chỉ câu mẫu, giới hạn giờ do chính sách phát hành chốt.
 * - unknown: như dưới 18 cho chat/đo; không suy đoán tuổi.
 */
function ageGateDecision(config, checks, ageBand) {
  const cfg = normalizeConfig(config);
  const band = normalizeAgeBand(ageBand);
  if (!cfg.ageGateEnabled || !legalGateStatus(cfg, checks).open) {
    return Object.freeze({ status: 'gate_off', ageBand: band,
      chatMode: 'none', measurementEligible: false });
  }
  if (band === 'under16') {
    return Object.freeze({ status: 'guardian_required', ageBand: band,
      chatMode: 'phrases_only', measurementEligible: false });
  }
  if (band === '18_plus') {
    return Object.freeze({ status: 'adult', ageBand: band,
      chatMode: cfg.chatFreeTextEnabled ? 'free_text' : 'phrases_only',
      measurementEligible: true });
  }
  // 16_17 hoặc unknown
  return Object.freeze({ status: band === 'unknown' ? 'age_unknown' : 'minor',
    ageBand: band, chatMode: 'phrases_only', measurementEligible: false });
}

/**
 * Allowlist câu mẫu chat (16 câu, TẠM — chờ phán/rà soát khi phát hành).
 * Chỉ gửi ID, server/client tự render text theo ID; không nhận text tự do
 * từ người dưới 18/chưa rõ tuổi nên không có đường lách bằng nội dung gõ tay.
 */
const CHAT_PHRASES = Object.freeze([
  { id: 'hello', text: 'Xin chào!' },
  { id: 'good_luck', text: 'Chúc may mắn!' },
  { id: 'good_game', text: 'Trận hay lắm!' },
  { id: 'thanks', text: 'Cảm ơn bạn!' },
  { id: 'sorry', text: 'Xin lỗi nhé!' },
  { id: 'well_played', text: 'Đánh hay quá!' },
  { id: 'lets_go', text: 'Cùng tiến lên nào!' },
  { id: 'defend', text: 'Giữ thế thủ nhé!' },
  { id: 'attack', text: 'Tấn công nào!' },
  { id: 'wait', text: 'Chờ một chút nhé!' },
  { id: 'ready', text: 'Ta sẵn sàng rồi!' },
  { id: 'not_ready', text: 'Ta chưa sẵn sàng.' },
  { id: 'rematch', text: 'Đấu lại một trận nhé?' },
  { id: 'gg', text: 'Thắng thua đều vui!' },
  { id: 'bye', text: 'Hẹn gặp lại!' },
  { id: 'cheer', text: 'Cố lên!' },
].map(Object.freeze));
const PHRASE_IDS = new Set(CHAT_PHRASES.map((p) => p.id));

/**
 * Quyết định một tin chat.
 * input: { ageBand, phraseId?, freeText? }
 * Trả { allowed, kind: 'phrase'|'free_text'|null, reason }.
 * Fail-closed: cổng tắt, phraseId lạ, freeText từ minor/unknown,
 * freeText khi cờ tắt, text quá dài/rỗng -> từ chối.
 */
function chatDecision(config, checks, input) {
  const cfg = normalizeConfig(config);
  const deny = (reason) => Object.freeze({ allowed: false, kind: null, reason });
  if (!cfg.chatEnabled) return deny('chat_gate_off');
  if (!legalGateStatus(cfg, checks).open) return deny('legal_gate_closed');
  if (!isPlainObject(input)) return deny('bad_input');
  const band = normalizeAgeBand(ownValue(input, 'ageBand'));
  const phraseId = ownValue(input, 'phraseId');
  const freeText = ownValue(input, 'freeText');
  const hasPhrase = typeof phraseId === 'string' && phraseId.length > 0;
  const hasFree = typeof freeText === 'string' && freeText.length > 0;
  if (hasPhrase && hasFree) return deny('ambiguous_message');
  if (hasPhrase) {
    if (!PHRASE_IDS.has(phraseId)) return deny('phrase_not_allowlisted');
    return Object.freeze({ allowed: true, kind: 'phrase', reason: 'ok',
      phraseId });
  }
  if (hasFree) {
    if (band !== '18_plus') return deny('free_text_minor_or_unknown');
    if (!cfg.chatFreeTextEnabled) return deny('free_text_gate_off');
    const text = freeText.trim();
    if (text.length === 0) return deny('empty_text');
    if (text.length > 500) return deny('text_too_long');
    return Object.freeze({ allowed: true, kind: 'free_text', reason: 'ok' });
  }
  return deny('empty_message');
}

/**
 * Đệm kiểm duyệt chat: mỗi mục hết hạn sau 72 giờ.
 * - Câu mẫu chỉ lưu phraseId (không lưu nội dung tự do).
 * - Free text (chỉ khi đã allowed ở chatDecision) lưu tối đa 500 ký tự.
 * - purgeExpired: xóa mục quá 72h, TRỪ mục bị báo cáo (reported=true,
 *   legal hold) — mục báo cáo giữ tới khi xử lý xong rồi gỡ hold thủ công.
 * Bộ đệm trong bộ nhớ cho staging; wiring thật phải dùng kho có TTL tương đương.
 */
function createChatBuffer(options) {
  const rawMax = ownValue(options, 'maxEntries');
  const maxEntries = (Number.isInteger(rawMax) && rawMax > 0)
    ? Math.min(rawMax, 100000) : 10000; // trần cứng chống phình RAM
  let seq = 0;
  const entries = new Map();
  return Object.freeze({
    add(entry, now) {
      if (!Number.isFinite(now) || now <= 0) return null;
      if (!isPlainObject(entry)) return null;
      const nowMs = now;
      const phraseId = ownValue(entry, 'phraseId');
      const freeText = ownValue(entry, 'freeText');
      const isPhrase = typeof phraseId === 'string' && PHRASE_IDS.has(phraseId);
      // Free text chỉ vào đệm khi caller chứng minh quyết định đã qua cổng:
      // ageBand 18_plus + freeTextAllowed=true (kết quả chatDecision allowed).
      const isFree = typeof freeText === 'string' &&
        freeText.trim().length > 0 && freeText.length <= 500 &&
        ownValue(entry, 'ageBand') === '18_plus' &&
        ownValue(entry, 'freeTextAllowed') === true;
      if (isPhrase && typeof freeText === 'string' && freeText.length > 0) return null; // mơ hồ: không lưu lén freeText kèm phrase
      if (!isPhrase && !isFree) return null;
      if (entries.size >= maxEntries) return null; // đầy -> từ chối, không phình RAM
      seq += 1;
      const id = `buf-${seq}`;
      const record = Object.freeze({
        id,
        kind: isPhrase ? 'phrase' : 'free_text',
        phraseId: isPhrase ? phraseId : null,
        // Không lưu định danh người gửi trong đệm staging.
        freeText: isFree ? freeText : null,
        createdAt: nowMs,
        expiresAt: nowMs + CHAT_BUFFER_TTL_MS,
        reported: ownValue(entry, 'reported') === true,
      });
      entries.set(id, record);
      return record;
    },
    report(id) {
      const r = entries.get(id);
      if (!r) return false;
      entries.set(id, Object.freeze({ ...r, reported: true }));
      return true;
    },
    releaseHold(id) {
      const r = entries.get(id);
      if (!r) return false;
      entries.set(id, Object.freeze({ ...r, reported: false }));
      return true;
    },
    purgeExpired(now) {
      if (!Number.isFinite(now) || now <= 0) return 0;
      const nowMs = now;
      let purged = 0;
      for (const [id, r] of entries) {
        if (!r.reported && r.expiresAt <= nowMs) {
          entries.delete(id);
          purged += 1;
        }
      }
      return purged;
    },
    size() { return entries.size; },
    get(id) { return entries.get(id) || null; },
  });
}

/**
 * Đo vòng lõi giữ chân — đếm gộp 4 chỉ số tối thiểu trong một lần vào game.
 * Tên 4 chỉ số là TẠM cho staging (chờ chốt khi phát hành):
 * sessions (lượt vào), matchesStarted, matchesFinished, nextActionTaken
 * (làm tiếp một việc sau trận — dấu hiệu vòng lõi khép).
 * Điều kiện ghi nhận: cổng đo bật + cổng pháp lý mở + >=18 + đã đồng ý
 * + trong cửa sổ bật thử <=30 ngày (quá hạn tự tắt). Không nhận userId/PII:
 * bất kỳ trường lạ nào cũng bị từ chối để không lọt dữ liệu cá nhân.
 */
const MEASURE_METRICS = Object.freeze([
  'sessions', 'matchesStarted', 'matchesFinished', 'nextActionTaken',
]);
const MEASURE_ALLOWED_KEYS = new Set(['metric', 'ageBand', 'consent']);

function createCoreLoopMeasurement(config, checks, windowStartMs) {
  const cfg = normalizeConfig(config);
  const counts = { sessions: 0, matchesStarted: 0, matchesFinished: 0, nextActionTaken: 0 };
  const start = Number.isFinite(windowStartMs) ? windowStartMs : null;
  function windowOpen(nowMs) {
    if (start === null) return false; // chưa ấn mốc bắt đầu -> tắt
    return nowMs >= start && nowMs < start + MEASURE_MAX_WINDOW_MS;
  }
  return Object.freeze({
    record(event, now) {
      if (!Number.isFinite(now) || now <= 0) return Object.freeze({ recorded: false, reason: 'bad_time' });
      const nowMs = now;
      const deny = (reason) => Object.freeze({ recorded: false, reason });
      if (!cfg.measurementEnabled) return deny('measurement_gate_off');
      if (!legalGateStatus(cfg, checks).open) return deny('legal_gate_closed');
      if (!windowOpen(nowMs)) return deny('measurement_window_closed');
      if (!isPlainObject(event)) return deny('bad_event');
      let keys; try { keys = Object.keys(event); } catch { return deny('bad_event'); }
      for (const key of keys) {
        if (!MEASURE_ALLOWED_KEYS.has(key)) return deny('unexpected_field');
      }
      const metric = ownValue(event, 'metric');
      if (!MEASURE_METRICS.includes(metric)) return deny('unknown_metric');
      if (normalizeAgeBand(ownValue(event, 'ageBand')) !== '18_plus') return deny('not_adult');
      if (ownValue(event, 'consent') !== true) return deny('no_consent');
      counts[metric] += 1;
      return Object.freeze({ recorded: true, reason: 'ok' });
    },
    snapshot(now) {
      const nowMs = Number.isFinite(now) && now > 0 ? now : -1;
      return Object.freeze({
        ...counts,
        windowOpen: windowOpen(nowMs),
        autoOffAt: start === null ? null : start + MEASURE_MAX_WINDOW_MS,
      });
    },
  });
}

/**
 * Trạng thái xóa tài khoản (chỉ tính, không xóa thật):
 * - Yêu cầu xóa cần xác thực lại (reauthenticated=true) mới nhận.
 * - Ân hạn 30 ngày; đăng nhập lại trong ân hạn = hủy xóa.
 * - Hết ân hạn -> 'ready_for_erasure' để đợt phát hành xử lý xóa/ẩn danh
 *   mọi kho trừ phần luật bắt giữ (không tự chạy ở staging).
 */
function accountDeletionStatus(input, now) {
  if (!Number.isFinite(now) || now <= 0) return Object.freeze({ status: 'none' });
  const nowMs = now;
  const requestedAt = ownValue(input, 'requestedAt');
  // requestedAt rác/epoch0/tương lai không bao giờ thành ready_for_erasure.
  if (!Number.isFinite(requestedAt) || requestedAt <= 0 || requestedAt > nowMs) {
    return Object.freeze({ status: 'none' });
  }
  if (ownValue(input, 'reauthenticated') !== true) {
    return Object.freeze({ status: 'reauth_required' });
  }
  const lastLoginAt = ownValue(input, 'lastLoginAt');
  if (Number.isFinite(lastLoginAt) && lastLoginAt >= requestedAt) {
    return Object.freeze({ status: 'cancelled_by_login' });
  }
  const eraseAt = requestedAt + DELETE_GRACE_MS;
  if (nowMs < eraseAt) {
    return Object.freeze({ status: 'grace_period', eraseAt,
      locked: true, logoutAllDevices: true });
  }
  return Object.freeze({ status: 'ready_for_erasure', eraseAt });
}

/**
 * Adapter SMS/email: STUB cố ý. Không mạng, không secret, không mua/nối.
 * Khi phát hành, Bệ hạ tự đăng ký/nối nhà cung cấp rồi đợt chính thay
 * implementation sau lưng interface này; cổng vẫn tắt tới lúc đó.
 */
function createOtpAdapter(config) {
  const cfg = normalizeConfig(config);
  const notConnected = () => {
    const err = new Error('provider_not_connected');
    err.code = 'provider_not_connected';
    throw err;
  };
  return Object.freeze({
    smsConnected: cfg.smsProvider !== 'none',
    emailConnected: cfg.emailProvider !== 'none',
    sendSmsOtp: notConnected,
    sendEmailOtp: notConnected,
  });
}

module.exports = {
  DEFAULT_CONFIG,
  REQUIRED_OPEN_CHECKS,
  CHAT_PHRASES,
  MEASURE_METRICS,
  CHAT_BUFFER_TTL_MS,
  DELETE_GRACE_MS,
  MEASURE_MAX_WINDOW_MS,
  normalizeConfig,
  configFromEnv,
  legalGateStatus,
  ageBandFromBirthdate,
  ageGateDecision,
  chatDecision,
  createChatBuffer,
  createCoreLoopMeasurement,
  accountDeletionStatus,
  createOtpAdapter,
};
