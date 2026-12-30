'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const G = require('../src/g11Gate.js');

const ALL_OFF = {
  legal_gate: false, free_chat: false, recovery_debit: false,
  epoch_approved: false, ceremony_visible: false, reward_enabled: false,
  dragon_ly_visible: false, shop_open: false,
  missing_legal_checks: [...G.LEGAL_CHECKS],
  missing_shop_gates: [...G.SHOP_GATES],
};
// Fixture CHỈ để test logic mở cổng; không phải phán/giá/ngày thật.
const OPEN_FIXTURE = {
  legal_gate_enabled: true, free_chat_enabled: true, recovery_debit_enabled: true,
  legal_checks: Object.fromEntries(G.LEGAL_CHECKS.map((k) => [k, true])),
  sms_provider: 'owner-connected', // fixture test logic, khong phai noi that
  epoch_status: 'approved', epoch_monday: '2027-01-04', // thứ Hai, fixture
  ceremony_visible: true, reward_enabled: true,
  shop_buy_enabled: true, sale_open: true,
  shop_gates: Object.fromEntries(G.SHOP_GATES.map((g) => [g, true])),
  dragon_ly_visible: true, dragon_ly_asset_ready: true,
};

test('registry đủ 38 mã duy nhất, nhóm 4/21/13', () => {
  const all = Object.values(G.REGISTRY).flat();
  assert.equal(all.length, 38);
  assert.equal(new Set(all).size, 38);
  assert.deepEqual(Object.values(G.REGISTRY).map((a) => a.length), [4, 21, 13]);
});

test('mặc định + config rỗng/hỏng/sai kiểu đều tắt hết (fail-closed)', () => {
  for (const raw of [undefined, null, {}, 'x', 1, [], G.DEFAULT_CONFIG,
    { legal_gate_enabled: 'true', shop_buy_enabled: 1, sale_open: 'yes',
      epoch_status: 'approved', epoch_monday: 20270104, ceremony_visible: 1 }]) {
    assert.deepEqual(G.effectiveState(raw), ALL_OFF, JSON.stringify(raw));
  }
});

test('cổng con không tự mở khi cổng mẹ chưa qua', () => {
  const s = G.effectiveState({ free_chat_enabled: true, recovery_debit_enabled: true,
    ceremony_visible: true, reward_enabled: true, dragon_ly_visible: true,
    dragon_ly_asset_ready: true, shop_buy_enabled: true });
  assert.deepEqual(s, ALL_OFF);
});

test('shop thiếu bất kỳ 1/4 cổng là khóa, kể cả sale_open+buy bật', () => {
  for (const miss of G.SHOP_GATES) {
    const cfg = structuredClone(OPEN_FIXTURE); cfg.shop_gates[miss] = false;
    const s = G.effectiveState(cfg);
    assert.equal(s.shop_open, false, miss);
    assert.deepEqual(s.missing_shop_gates, [miss]);
  }
});

test('epoch: chỉ approved + thứ Hai thật mới mở lễ/thưởng/rồng', () => {
  assert.equal(G.isValidEpochMonday('2027-01-04'), true); // thứ Hai
  assert.equal(G.isValidEpochMonday('2027-01-05'), false); // thứ Ba
  assert.equal(G.isValidEpochMonday('2027-02-30'), false); // ngày không tồn tại
  assert.equal(G.isValidEpochMonday('04/01/2027'), false);
  const prov = { ...OPEN_FIXTURE, epoch_status: 'provisional' };
  const s = G.effectiveState(prov);
  assert.equal(s.ceremony_visible, false);
  assert.equal(s.reward_enabled, false);
  assert.equal(s.dragon_ly_visible, false);
  const noAsset = { ...OPEN_FIXTURE, dragon_ly_asset_ready: false };
  assert.equal(G.effectiveState(noAsset).dragon_ly_visible, false);
  assert.equal(G.effectiveState(noAsset).ceremony_visible, true);
});

test('themeWeek: provisional/trước epoch/hỏng => null; sau epoch đếm tuần', () => {
  assert.equal(G.themeWeek({}, '2027-01-04T00:00:00Z'), null);
  assert.equal(G.themeWeek(OPEN_FIXTURE, '2027-01-03T00:00:00Z'), null);
  assert.equal(G.themeWeek(OPEN_FIXTURE, 'hỏng'), null);
  assert.equal(G.themeWeek(OPEN_FIXTURE, '2027-01-04T00:00:00Z'), 0);
  assert.equal(G.themeWeek(OPEN_FIXTURE, '2027-01-18T12:00:00Z'), 2);
});

test('mua khi khóa: từ chối kèm cổng thiếu, không ghi idempotency', () => {
  const seen = new Map();
  const r = G.attemptPurchase({}, { idempotency_key: 'k1', item_id: 'X04',
    currency: 'kim_cuong', price: 50, balance: 60 }, seen);
  assert.equal(r.ok, false); assert.equal(r.reason, 'shop_locked');
  assert.deepEqual(r.missing_gates, [...G.SHOP_GATES]);
  assert.equal(seen.size, 0);
});

test('mua fixture mở: trừ đúng, chạm đôi idempotent, xung đột key bị chặn', () => {
  const seen = new Map();
  const req = { idempotency_key: 'k1', item_id: 'X04', currency: 'kim_cuong', price: 50, balance: 60 };
  assert.deepEqual(G.attemptPurchase(OPEN_FIXTURE, req, seen),
    { ok: true, item_id: 'X04', currency: 'kim_cuong', price: 50, balance_after: 10 });
  const dup = G.attemptPurchase(OPEN_FIXTURE, req, seen);
  assert.equal(dup.ok, true); assert.equal(dup.duplicate, true); assert.equal(dup.balance_after, 10);
  assert.equal(G.attemptPurchase(OPEN_FIXTURE, { ...req, price: 51 }, seen).reason,
    'idempotency_conflict');
});

test('mua fixture mở: thiếu tiền/giá hỏng bị chặn, không tự bịa giá', () => {
  const seen = new Map();
  const base = { idempotency_key: 'k2', item_id: 'X04', currency: 'bac', price: 7000, balance: 5075 };
  const r = G.attemptPurchase(OPEN_FIXTURE, base, seen);
  assert.deepEqual(r, { ok: false, reason: 'insufficient_balance', shortfall: 1925 });
  for (const bad of [{ price: 0 }, { price: -1 }, { price: 1.5 }, { price: undefined },
    { balance: -1 }, { currency: 'vang' }, { idempotency_key: '' }, { item_id: '' }]) {
    assert.equal(G.attemptPurchase(OPEN_FIXTURE, { ...base, balance: 99999, ...bad }, seen).ok, false,
      JSON.stringify(bad));
  }
  assert.equal(seen.size, 0);
});

test('ân hạn xóa 30 ngày chỉ chạy khi legal gate bật', () => {
  assert.deepEqual(G.deletionGrace({}, '2027-01-01T00:00:00Z', '2027-01-02T00:00:00Z'),
    { active: false, reason: 'legal_gate_off' });
  const g = G.deletionGrace(OPEN_FIXTURE, '2027-01-01T00:00:00Z', '2027-01-30T00:00:00Z');
  assert.equal(g.active, true); assert.equal(g.expired, false);
  assert.equal(g.deadline, '2027-01-31T00:00:00.000Z');
  assert.equal(G.deletionGrace(OPEN_FIXTURE, '2027-01-01T00:00:00Z', '2027-01-31T00:00:00Z').expired, true);
  assert.equal(G.deletionGrace(OPEN_FIXTURE, 'hỏng', '2027-01-31T00:00:00Z').active, false);
});

test('asset rồng Lý đợt A còn nguyên hash staging (DD147)', () => {
  const p = path.join(__dirname, '../assets/rong-ly-sen.svg');
  const buf = fs.readFileSync(p);
  assert.equal(buf.length, 62765);
  assert.equal(crypto.createHash('sha256').update(buf).digest('hex'),
    '5d7b58ed3e08d14a89b51f020c765c6156882885ef96d622abed451969ff7602');
});

test('module không chứa giá/ngày thật tự chốt, không tham chiếu home.gd/server.js', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/g11Gate.js'), 'utf8');
  assert.ok(!/home\.gd|server\.js/.test(src.replace(/không chạm home\.gd\/server\.js/, '')));
  assert.ok(!/\b7000\b|\b10000\b|2027-/.test(src));
});
