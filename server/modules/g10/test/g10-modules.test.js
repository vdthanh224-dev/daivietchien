'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { createHealth, EgressMeter, routeClass, RateLimiter } = require('../src/index.js');
const { createG10 } = require('../wiring.example.js');

function mockRes() {
  return { status: null, headers: null, body: null,
    writeHead(s, h) { this.status = s; this.headers = h; },
    end(b) { this.body = b == null ? '' : String(b); } };
}

test('healthz 200 gon, commit hop le, khong lo env; HEAD khong body', async () => {
  const h = createHealth({ commit: '5f297447abc', startedAt: 0, now: () => 65000 });
  const res = mockRes();
  assert.equal(await h.handler({ url: '/healthz?x=1', method: 'GET' }, res), 200);
  const body = JSON.parse(res.body);
  assert.deepEqual(Object.keys(body).sort(), ['commit', 'ok', 'uptimeSec']);
  assert.equal(body.uptimeSec, 65); assert.equal(res.headers['cache-control'], 'no-store');
  const head = mockRes();
  await h.handler({ url: '/healthz', method: 'HEAD' }, head);
  assert.equal(head.status, 200); assert.equal(head.body, '');
});

test('healthz commit rac -> unknown; route la -> null cho server xu ly; POST -> 405', async () => {
  const h = createHealth({ commit: 'secret-token!!' });
  const res = mockRes(); await h.handler({ url: '/healthz', method: 'GET' }, res);
  assert.equal(JSON.parse(res.body).commit, 'unknown');
  assert.equal(await h.handler({ url: '/api/match', method: 'GET' }, mockRes()), null);
  const post = mockRes(); await h.handler({ url: '/healthz', method: 'POST' }, post);
  assert.equal(post.status, 405);
});

test('readyz: check fail/nem loi -> 503, healthz van 200 (liveness tach readiness)', async () => {
  const h = createHealth({ commit: 'abc1234', checks: { db: async () => true, ext: async () => { throw new Error('x'); } } });
  const r = mockRes(); await h.handler({ url: '/readyz', method: 'GET' }, r);
  assert.equal(r.status, 503); assert.deepEqual(JSON.parse(r.body).checks, { db: 'ok', ext: 'fail' });
  const hz = mockRes(); await h.handler({ url: '/healthz', method: 'GET' }, hz);
  assert.equal(hz.status, 200);
});

test('routeClass bo query + id, khong giu PII', () => {
  assert.equal(routeClass('/api/match/12345?nick=abc&token=xyz'), '/api/match/:id');
  assert.equal(routeClass('/api/user/550e8400-e29b-41d4-a716-446655440000'), '/api/user/:id');
  assert.equal(routeClass('/healthz'), '/healthz');
});

test('egress dem byte theo lop, tran lop gom overflow, snapshot ngan sach Free', () => {
  const m = new EgressMeter({ now: () => Date.UTC(2026, 11, 30), maxClasses: 2 });
  m.record('/api/match/1', 421); m.record('/api/match/2', 421); m.record('/poll', 100);
  m.record('/la-1', 50); m.record('/la-2', 50);
  const s = m.snapshot();
  assert.equal(s.totalBytes, 1042); assert.equal(s.overflowBytes, 100);
  assert.equal(s.top[0].routeClass, '/api/match/:id'); assert.equal(s.top[0].bytes, 842);
  assert.equal(s.level, 'ok'); assert.equal(s.autoUpgrade, false); assert.equal(s.budgetGB, 5);
  const big = new EgressMeter({ now: () => Date.UTC(2026, 11, 30) });
  big.record('/api/match/1', 4.9e9);
  assert.equal(big.snapshot().level, 'critical'); // 98% tran 5GB -> chi bao, khong tu nang
});

test('egress wrap dem byte that qua res.end, dem mot lan, loi khong hong phan hoi', () => {
  const m = new EgressMeter();
  const res = mockRes(); m.wrap({ url: '/poll?x=1' }, res);
  res.end('12345'); res.end('them');
  assert.equal(m.snapshot().totalBytes, 5); assert.equal(res.body, 'them');
});

test('rate-limit: qua tran -> 429 Retry-After, het cua so mo lai, khoa tach theo IP+route', () => {
  let t = 0;
  const rl = new RateLimiter({ limit: 3, windowMs: 60000, now: () => t });
  for (let i = 0; i < 3; i++) assert.equal(rl.check('1.2.3.4', '/api/match/9').allowed, true);
  const blocked = rl.check('1.2.3.4', '/api/match/10'); // cung lop route -> van chan
  assert.equal(blocked.allowed, false); assert.equal(blocked.retryAfterSec, 60);
  assert.equal(rl.check('5.6.7.8', '/api/match/9').allowed, true); // IP khac
  t = 60000; assert.equal(rl.check('1.2.3.4', '/api/match/9').allowed, true);
});

test('rate-limit mien tru healthz/readyz ke ca khi da qua tran', () => {
  const rl = new RateLimiter({ limit: 1, windowMs: 60000, now: () => 0 });
  rl.check('1.1.1.1', '/api/x'); assert.equal(rl.check('1.1.1.1', '/api/x').allowed, false);
  for (let i = 0; i < 50; i++) assert.equal(rl.check('1.1.1.1', '/healthz').allowed, true);
  assert.equal(rl.stats.exempt, 50);
});

test('rate-limit tran Map evict khoa cu, middleware 429 dung chuan', () => {
  const rl = new RateLimiter({ limit: 1, maxKeys: 2, now: () => 0 });
  rl.check('a', '/x'); rl.check('b', '/x'); rl.check('c', '/x');
  assert.ok(rl.buckets.size <= 2);
  const gate = rl.middleware(() => 'a');
  const res = mockRes();
  // 'a' da bi evict -> lan nay qua, lan sau chan
  assert.equal(gate({ url: '/x' }, mockRes()), false);
  assert.equal(gate({ url: '/x' }, res), true);
  assert.equal(res.status, 429); assert.ok(Number(res.headers['retry-after']) >= 1);
  assert.equal(JSON.parse(res.body).error, 'rate_limited');
});

test('wiring co tat = khong xu ly gi (0 doi hanh vi); bat health thi xu ly healthz', async () => {
  const off = createG10({ commit: 'abc1234', env: {} });
  assert.equal(await off.handle({ url: '/healthz', method: 'GET' }, mockRes()), false);
  const on = createG10({ commit: 'abc1234', env: { G10_MODULES: '1' } });
  const res = mockRes();
  assert.equal(await on.handle({ url: '/healthz', method: 'GET' }, res), true);
  assert.equal(res.status, 200);
  assert.ok(on.egress.snapshot().totalBytes > 0); // egress dem ca healthz
  // rate-limit chua bat rieng -> khong chan
  for (let i = 0; i < 200; i++) await on.handle({ url: '/api/x', method: 'GET', socket: {} }, mockRes());
});
