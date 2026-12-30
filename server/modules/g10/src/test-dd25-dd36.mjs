import assert from 'node:assert';
import { configFromEnv, active, dormant, diff, applyPatch, stripStatic,
         encodeBinaryFrame, decodeBinaryFrame, encodeTurn, decodeTurn } from './dd25-dd36-egress.mjs';

let pass = 0; const ok = (n, fn) => { fn(); pass++; console.log('PASS', n); };
const ALL_ON = { DD25_DELTA_ENABLED: '1', DD36_BINARY_ENABLED: '1', DD36_STRIP_STATIC_ENABLED: '1' };
const CAPS = { delta: true, binary: true, staticCatalog: true };
const S = (v, hp) => ({ version: v, turnSeat: 1, phase: 'PLAY',
  players: [{ seat: 1, hp, hand: [{ id: 'c1', name: 'Chem', desc: 'mo ta dai '.repeat(20) }] },
            { seat: 2, hp: 4, hand: [] }],
  actionHistory: Array.from({ length: v }, (_, i) => ({ seq: i, description: 'hanh dong ' + i })) });

ok('dormant mac dinh: legacy-full y het duong cu', () => {
  const cfg = configFromEnv({});
  assert(dormant(cfg));
  const r = encodeTurn(S(1, 4), S(2, 3), cfg, CAPS);
  assert.equal(r.kind, 'legacy-full');
  assert.deepStrictEqual(JSON.parse(r.buf.toString()).state, S(2, 3));
});
ok('kill tung lop thang enabled', () => {
  for (const [layer, killKey] of [['delta', 'DD25_DELTA_KILL'], ['binary', 'DD36_BINARY_KILL'], ['stripStatic', 'DD36_STRIP_STATIC_KILL']]) {
    const cfg = configFromEnv({ ...ALL_ON, [killKey]: '1' });
    assert(!active(cfg, layer), layer);
  }
  const cfg = configFromEnv({ ...ALL_ON, DD25_DELTA_KILL: '1', DD36_BINARY_KILL: '1' });
  assert.equal(encodeTurn(S(1, 4), S(2, 3), cfg, CAPS).kind, 'legacy-full');
});
ok('client khong caps -> legacy du server bat het', () => {
  assert.equal(encodeTurn(S(1, 4), S(2, 3), configFromEnv(ALL_ON), {}).kind, 'legacy-full');
});
ok('diff/applyPatch: sua, them, xoa, cat mang', () => {
  const a = { x: 1, y: { z: 2, w: 3 }, arr: [1, 2, 3], gone: true };
  const b = { x: 1, y: { z: 9 }, arr: [1, 5], fresh: [true] };
  assert.deepStrictEqual(applyPatch(a, diff(a, b)), b);
  assert.equal(diff(a, structuredClone(a)), null);
});
ok('delta-text roundtrip + lech baseVersion -> resync', () => {
  const cfg = configFromEnv({ DD25_DELTA_ENABLED: '1' });
  const prev = S(5, 4), next = S(6, 2);
  const r = encodeTurn(prev, next, cfg, CAPS);
  assert.equal(r.kind, 'delta-text');
  assert.deepStrictEqual(decodeTurn(prev, r.kind, r.buf).state, next);
  assert(decodeTurn(S(4, 4), r.kind, r.buf).needResync);
  assert(decodeTurn(null, r.kind, r.buf).needResync);
});
ok('binary-delta roundtrip, khong base64, frame hong -> resync', () => {
  const cfg = configFromEnv(ALL_ON);
  const prev = S(5, 4), next = S(6, 2);
  const r = encodeTurn(prev, next, cfg, CAPS);
  assert.equal(r.kind, 'binary-delta');
  assert.equal(r.buf.subarray(0, 4).toString(), 'DVC1');
  const f = decodeBinaryFrame(r.buf);
  assert(f.isDelta && f.stripped && f.version === 6 && f.baseVersion === 5);
  // stripped: desc bi bo -> state khoi phuc thieu desc (catalog client bu)
  const got = decodeTurn(stripStatic(prev), r.kind, r.buf).state;
  assert.deepStrictEqual(got, stripStatic(next));
  const bad = Buffer.from(r.buf); bad[0] = 0;
  assert(decodeTurn(prev, r.kind, bad).needResync);
  assert(decodeTurn(prev, r.kind, r.buf.subarray(0, 10)).needResync);
});
ok('kill binary -> roi delta-text; kill delta -> binary-full', () => {
  const c1 = configFromEnv({ ...ALL_ON, DD36_BINARY_KILL: '1', DD36_STRIP_STATIC_KILL: '1' });
  assert.equal(encodeTurn(S(5, 4), S(6, 2), c1, CAPS).kind, 'delta-text');
  const c2 = configFromEnv({ ...ALL_ON, DD25_DELTA_KILL: '1', DD36_STRIP_STATIC_KILL: '1' });
  const r = encodeTurn(S(5, 4), S(6, 2), c2, CAPS);
  assert.equal(r.kind, 'binary-full');
  assert.deepStrictEqual(decodeTurn(null, r.kind, r.buf).state, S(6, 2));
});
ok('strip chi khi caps.staticCatalog', () => {
  const cfg = configFromEnv(ALL_ON);
  const r = encodeTurn(S(5, 4), S(6, 2), cfg, { delta: true, binary: true });
  assert(!decodeBinaryFrame(r.buf).stripped);
});
ok('chong phinh: delta lon hon full -> fallback legacy', () => {
  const cfg = configFromEnv({ DD25_DELTA_ENABLED: '1' });
  const prev = { version: 1, a: 'x'.repeat(10) };
  const next = { version: 2, a: 'y'.repeat(5000), b: 'z'.repeat(5000) };
  // delta ~ full; ep truong hop delta phinh hon bang patch node overhead
  const p2 = { version: 1 }; const n2 = { version: 2 };
  for (let i = 0; i < 200; i++) n2['k' + i] = i;
  const r = encodeTurn(p2, n2, cfg, CAPS);
  assert(r.buf.length <= Buffer.byteLength(JSON.stringify({ type: 'STATE_UPDATE', state: n2, delta: null, version: 2 }))); // legacy v2 giu delta/action
  void prev; void next;
});
ok('binary frame doc lap: payload/version dung', () => {
  const f = decodeBinaryFrame(encodeBinaryFrame({ version: 42, baseVersion: 41, isDelta: true, payload: { a: 1 } }));
  assert.deepStrictEqual([f.version, f.baseVersion, f.isDelta, f.payload], [42, 41, true, { a: 1 }]);
});
console.log(`\n${pass} PASS, 0 FAIL`);
