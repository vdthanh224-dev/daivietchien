'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_CONFIG, CHAT_PHRASES, CHAT_BUFFER_TTL_MS, MEASURE_MAX_WINDOW_MS,
  normalizeConfig, configFromEnv, legalGateStatus, ageBandFromBirthdate,
  ageGateDecision, chatDecision, createChatBuffer, createCoreLoopMeasurement,
  accountDeletionStatus, createOtpAdapter,
} = require('../src/legal-gate.js');

const NOW = Date.UTC(2026, 11, 30, 16, 0, 0); // 2026-12-30
const FULL_CHECKS = {
  launchApprovedByOwner: true, legalReviewed: true, termsPublished: true,
  privacyPublished: true, agePolicyApproved: true,
  providerConnectedByOwner: true,
};
// Cấu hình "mở" chỉ dùng trong test logic; production mặc định TẮT.
const OPEN_CFG = {
  legalGateEnabled: true, ageGateEnabled: true, chatEnabled: true,
  chatFreeTextEnabled: true, measurementEnabled: true,
  smsProvider: 'owner-connected', emailProvider: 'none',
};

test('mặc định TẮT mọi cổng, không nhà cung cấp SMS/email', () => {
  assert.equal(DEFAULT_CONFIG.legalGateEnabled, false);
  assert.equal(DEFAULT_CONFIG.ageGateEnabled, false);
  assert.equal(DEFAULT_CONFIG.chatEnabled, false);
  assert.equal(DEFAULT_CONFIG.chatFreeTextEnabled, false);
  assert.equal(DEFAULT_CONFIG.measurementEnabled, false);
  assert.equal(DEFAULT_CONFIG.smsProvider, 'none');
  assert.equal(DEFAULT_CONFIG.emailProvider, 'none');
  assert.equal(legalGateStatus(DEFAULT_CONFIG, FULL_CHECKS).open, false);
});

test('config rác fail-closed: chỉ true thật / env đúng "1" mới bật', () => {
  const cfg = normalizeConfig({ legalGateEnabled: 'true', chatEnabled: 1 });
  assert.equal(cfg.legalGateEnabled, false);
  assert.equal(cfg.chatEnabled, false);
  assert.equal(configFromEnv({}).legalGateEnabled, false);
  assert.equal(configFromEnv({ LEGAL_GATE_ENABLED: 'yes' }).legalGateEnabled, false);
  assert.equal(configFromEnv({ LEGAL_GATE_ENABLED: '1' }).legalGateEnabled, true);
  // Env không bao giờ tự nối SMS/email.
  const envCfg = configFromEnv({ LEGAL_GATE_ENABLED: '1', SMS_PROVIDER: 'x' });
  assert.equal(envCfg.smsProvider, 'none');
  assert.equal(envCfg.emailProvider, 'none');
});

test('cổng pháp lý chỉ mở khi đủ checklist + nhà cung cấp; thiếu 1 mục là đóng', () => {
  assert.equal(legalGateStatus(OPEN_CFG, FULL_CHECKS).open, true);
  for (const key of Object.keys(FULL_CHECKS)) {
    const checks = { ...FULL_CHECKS, [key]: false };
    const st = legalGateStatus(OPEN_CFG, checks);
    assert.equal(st.open, false, key);
    assert.ok(st.missing.includes(key), key);
  }
  const noProvider = legalGateStatus(
    { ...OPEN_CFG, smsProvider: 'none', emailProvider: 'none' }, FULL_CHECKS);
  assert.equal(noProvider.open, false);
  assert.ok(noProvider.missing.includes('smsOrEmailProvider'));
  // Cờ bật mà chưa phán phát hành -> vẫn đóng.
  assert.equal(legalGateStatus(OPEN_CFG, {}).open, false);
});

test('age band: biên 16/18, ngày rác/tương lai -> unknown', () => {
  assert.equal(ageBandFromBirthdate('2008-12-30', NOW), '18_plus'); // vừa tròn 18
  assert.equal(ageBandFromBirthdate('2008-12-31', NOW), '16_17');   // chưa tròn 18
  assert.equal(ageBandFromBirthdate('2010-12-30', NOW), '16_17');   // vừa tròn 16
  assert.equal(ageBandFromBirthdate('2010-12-31', NOW), 'under16');
  assert.equal(ageBandFromBirthdate('2027-01-01', NOW), 'unknown');
  assert.equal(ageBandFromBirthdate('2026-02-31', NOW), 'unknown');
  assert.equal(ageBandFromBirthdate('không-phải-ngày', NOW), 'unknown');
  assert.equal(ageBandFromBirthdate(null, NOW), 'unknown');
  assert.equal(ageBandFromBirthdate('1900-01-01', NOW), 'unknown'); // >120
});

test('age gate: cổng tắt -> gate_off; mở thì under16 cần giám hộ, unknown như minor', () => {
  assert.equal(ageGateDecision(DEFAULT_CONFIG, FULL_CHECKS, '18_plus').status, 'gate_off');
  assert.equal(ageGateDecision(OPEN_CFG, {}, '18_plus').status, 'gate_off');
  const u16 = ageGateDecision(OPEN_CFG, FULL_CHECKS, 'under16');
  assert.equal(u16.status, 'guardian_required');
  assert.equal(u16.measurementEligible, false);
  const unk = ageGateDecision(OPEN_CFG, FULL_CHECKS, 'rác');
  assert.equal(unk.status, 'age_unknown');
  assert.equal(unk.chatMode, 'phrases_only');
  const adult = ageGateDecision(OPEN_CFG, FULL_CHECKS, '18_plus');
  assert.equal(adult.status, 'adult');
  assert.equal(adult.measurementEligible, true);
  // Free text cờ tắt thì người lớn cũng chỉ câu mẫu.
  const adultNoFree = ageGateDecision(
    { ...OPEN_CFG, chatFreeTextEnabled: false }, FULL_CHECKS, '18_plus');
  assert.equal(adultNoFree.chatMode, 'phrases_only');
});

test('chat: allowlist 16 câu; minor/unknown chỉ câu mẫu, không gõ tự do', () => {
  assert.equal(CHAT_PHRASES.length, 16);
  assert.equal(new Set(CHAT_PHRASES.map((p) => p.id)).size, 16);
  // Cổng tắt -> từ chối mọi thứ.
  assert.equal(chatDecision(DEFAULT_CONFIG, FULL_CHECKS,
    { ageBand: '18_plus', phraseId: 'hello' }).allowed, false);
  // Minor + câu mẫu hợp lệ -> cho; minor + free text -> chặn.
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '16_17', phraseId: 'hello' }).allowed, true);
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: 'unknown', phraseId: 'gg' }).allowed, true);
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '16_17', freeText: 'hi' }).reason, 'free_text_minor_or_unknown');
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: 'unknown', freeText: 'hi' }).allowed, false);
  // Câu ngoài allowlist / nhập nhằng / rỗng -> chặn.
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '18_plus', phraseId: 'hack' }).allowed, false);
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '18_plus', phraseId: 'hello', freeText: 'hi' }).allowed, false);
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '18_plus' }).allowed, false);
  // Người lớn free text: cần cờ riêng + cổng pháp lý mở + độ dài hợp lệ.
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '18_plus', freeText: 'xin chào' }).allowed, true);
  assert.equal(chatDecision({ ...OPEN_CFG, chatFreeTextEnabled: false }, FULL_CHECKS,
    { ageBand: '18_plus', freeText: 'xin chào' }).reason, 'free_text_gate_off');
  assert.equal(chatDecision(OPEN_CFG, {},
    { ageBand: '18_plus', freeText: 'xin chào' }).reason, 'legal_gate_closed');
  assert.equal(chatDecision(OPEN_CFG, FULL_CHECKS,
    { ageBand: '18_plus', freeText: 'x'.repeat(501) }).reason, 'text_too_long');
});

test('đệm 72h: quá hạn xóa, báo cáo giữ (legal hold), gỡ hold rồi mới xóa', () => {
  const buf = createChatBuffer();
  const a = buf.add({ phraseId: 'hello' }, NOW);
  const b = buf.add({ freeText: 'nội dung cần kiểm duyệt', ageBand: '18_plus', freeTextAllowed: true }, NOW);
  assert.equal(buf.add({ freeText: 'thiếu chứng minh qua cổng' }, NOW), null);
  assert.equal(buf.add({ freeText: 'chưa đủ tuổi', ageBand: '16_17', freeTextAllowed: true }, NOW), null);
  assert.equal(a.expiresAt, NOW + CHAT_BUFFER_TTL_MS);
  assert.equal(a.freeText, null); // câu mẫu không lưu nội dung tự do
  assert.equal(buf.add({ phraseId: 'ngoai-allowlist' }, NOW), null);
  assert.equal(buf.add({}, NOW), null);
  // Chưa tới 72h: không xóa.
  assert.equal(buf.purgeExpired(NOW + CHAT_BUFFER_TTL_MS - 1), 0);
  // Báo cáo b -> quá 72h chỉ xóa a.
  assert.equal(buf.report(b.id), true);
  assert.equal(buf.purgeExpired(NOW + CHAT_BUFFER_TTL_MS), 1);
  assert.equal(buf.get(a.id), null);
  assert.notEqual(buf.get(b.id), null);
  // Gỡ hold -> lượt purge sau xóa nốt.
  assert.equal(buf.releaseHold(b.id), true);
  assert.equal(buf.purgeExpired(NOW + CHAT_BUFFER_TTL_MS + 1), 1);
  assert.equal(buf.size(), 0);
});

test('đệm có trần dung lượng, đầy thì từ chối thay vì phình RAM', () => {
  const buf = createChatBuffer({ maxEntries: 2 });
  assert.notEqual(buf.add({ phraseId: 'hello' }, NOW), null);
  assert.notEqual(buf.add({ phraseId: 'gg' }, NOW), null);
  assert.equal(buf.add({ phraseId: 'bye' }, NOW), null);
});

test('đo vòng lõi: chỉ >=18 + đồng ý + trong 30 ngày; tự tắt sau cửa sổ', () => {
  const m = createCoreLoopMeasurement(OPEN_CFG, FULL_CHECKS, NOW);
  const ev = { metric: 'sessions', ageBand: '18_plus', consent: true };
  assert.equal(m.record(ev, NOW).recorded, true);
  assert.equal(m.record({ ...ev, metric: 'matchesStarted' }, NOW).recorded, true);
  assert.equal(m.record({ ...ev, ageBand: '16_17' }, NOW).reason, 'not_adult');
  assert.equal(m.record({ ...ev, ageBand: 'unknown' }, NOW).reason, 'not_adult');
  assert.equal(m.record({ ...ev, consent: false }, NOW).reason, 'no_consent');
  assert.equal(m.record({ ...ev, metric: 'chatText' }, NOW).reason, 'unknown_metric');
  // Trường lạ (userId/email/vị trí...) -> từ chối, không lọt PII.
  assert.equal(m.record({ ...ev, userId: 'u1' }, NOW).reason, 'unexpected_field');
  assert.equal(m.record({ ...ev, email: 'a@b.c' }, NOW).reason, 'unexpected_field');
  const snap = m.snapshot(NOW);
  assert.equal(snap.sessions, 1);
  assert.equal(snap.matchesStarted, 1);
  assert.equal(snap.windowOpen, true);
  assert.equal(snap.autoOffAt, NOW + MEASURE_MAX_WINDOW_MS);
  // Đúng mốc 30 ngày -> cửa sổ đóng, không ghi nữa.
  assert.equal(m.record(ev, NOW + MEASURE_MAX_WINDOW_MS).reason,
    'measurement_window_closed');
  assert.equal(m.snapshot(NOW + MEASURE_MAX_WINDOW_MS).windowOpen, false);
});

test('đo vòng lõi: cổng tắt / pháp lý chưa mở / chưa ấn mốc -> không ghi', () => {
  const ev = { metric: 'sessions', ageBand: '18_plus', consent: true };
  assert.equal(createCoreLoopMeasurement(DEFAULT_CONFIG, FULL_CHECKS, NOW)
    .record(ev, NOW).reason, 'measurement_gate_off');
  assert.equal(createCoreLoopMeasurement(OPEN_CFG, {}, NOW)
    .record(ev, NOW).reason, 'legal_gate_closed');
  assert.equal(createCoreLoopMeasurement(OPEN_CFG, FULL_CHECKS, null)
    .record(ev, NOW).reason, 'measurement_window_closed');
});

test('xóa tài khoản: ân hạn 30 ngày, đăng nhập lại hủy, cần xác thực lại', () => {
  const req = { requestedAt: NOW, reauthenticated: true };
  const grace = accountDeletionStatus(req, NOW + 1000);
  assert.equal(grace.status, 'grace_period');
  assert.equal(grace.locked, true);
  assert.equal(grace.logoutAllDevices, true);
  assert.equal(accountDeletionStatus(
    { ...req, lastLoginAt: NOW + 1000 }, NOW + 2000).status, 'cancelled_by_login');
  assert.equal(accountDeletionStatus(
    { requestedAt: NOW, reauthenticated: false }, NOW).status, 'reauth_required');
  assert.equal(accountDeletionStatus(req, NOW + 30 * 24 * 3600 * 1000).status,
    'ready_for_erasure');
  assert.equal(accountDeletionStatus(null, NOW).status, 'none');
});

test('adapter SMS/email là stub: không nối, gọi là ném provider_not_connected', () => {
  const adapter = createOtpAdapter(DEFAULT_CONFIG);
  assert.equal(adapter.smsConnected, false);
  assert.equal(adapter.emailConnected, false);
  assert.throws(() => adapter.sendSmsOtp(), /provider_not_connected/);
  assert.throws(() => adapter.sendEmailOtp(), /provider_not_connected/);
});
