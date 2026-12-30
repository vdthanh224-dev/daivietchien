// Lan07/20 G10 DD25/DD36 — staging wiring client decode, mac dinh TAT, khong push/CT.
// v2 (chua tung wiring/push nen khong vo tuong thich): payload frame nen ZLIB
// (deflateSync) thay deflateRaw vi Godot FileAccess.COMPRESSION_DEFLATE la zlib;
// giu action+delta(lastDelta) trong payload de client khong mat log/animation.
// DD25: delta theo version + full resync khi lech baseVersion.
// DD36: binary frame (deflate raw, KHONG base64) + bo truong tinh lap (desc)
//       chi khi client khai caps.staticCatalog (co catalog local de khoi phuc).
// Mac dinh TAT het. Kill-switch tung lop thang enabled. Client khong khai
// caps tuong ung -> duong cu nguyen ven (full text / gzip-base64 o dich).
import { deflateSync, inflateSync } from 'node:zlib';

export function configFromEnv(env = {}) {
  const on = (k) => env[k] === '1';
  return {
    delta:  { enabled: on('DD25_DELTA_ENABLED'),  kill: on('DD25_DELTA_KILL') },
    binary: { enabled: on('DD36_BINARY_ENABLED'), kill: on('DD36_BINARY_KILL') },
    stripStatic: { enabled: on('DD36_STRIP_STATIC_ENABLED'), kill: on('DD36_STRIP_STATIC_KILL') },
  };
}
export const active = (cfg, layer) => !!(cfg?.[layer]?.enabled && !cfg?.[layer]?.kill);
export const dormant = (cfg) => !active(cfg, 'delta') && !active(cfg, 'binary') && !active(cfg, 'stripStatic');

// ---- DD25 deep diff: node {s:value}|{o:{k:node}}|{a:{len,idx:node}}|{d:1} ----
const isObj = (v) => v !== null && typeof v === 'object';
export function diff(prev, next) {
  if (Object.is(prev, next)) return null;
  if (Array.isArray(prev) && Array.isArray(next)) {
    const idx = {};
    const n = Math.max(prev.length, next.length);
    for (let i = 0; i < n; i++) {
      if (i >= next.length) continue; // cat bang len
      const d = i >= prev.length ? { s: next[i] } : diff(prev[i], next[i]);
      if (d) idx[i] = d;
    }
    return (Object.keys(idx).length || prev.length !== next.length)
      ? { a: { len: next.length, idx } } : null;
  }
  if (isObj(prev) && isObj(next) && !Array.isArray(prev) && !Array.isArray(next)) {
    const o = {};
    for (const k of Object.keys(next)) {
      const d = k in prev ? diff(prev[k], next[k]) : { s: next[k] };
      if (d) o[k] = d;
    }
    for (const k of Object.keys(prev)) if (!(k in next)) o[k] = { d: 1 };
    return Object.keys(o).length ? { o } : null;
  }
  return { s: next };
}
export function applyPatch(prev, node) {
  if (!node) return structuredClone(prev);
  if ('s' in node) return structuredClone(node.s);
  if (node.a) {
    const out = [];
    for (let i = 0; i < node.a.len; i++)
      out.push(node.a.idx[i] ? applyPatch(prev?.[i], node.a.idx[i]) : structuredClone(prev?.[i]));
    return out;
  }
  if (node.o) {
    const out = structuredClone(prev ?? {});
    for (const [k, d] of Object.entries(node.o)) {
      if (d.d) delete out[k]; else out[k] = applyPatch(out[k], d);
    }
    return out;
  }
  throw new Error('patch node khong hop le');
}

// Bo truong tinh lap: desc cua the/tuong (catalog local phia client khoi phuc).
export function stripStatic(v) {
  if (Array.isArray(v)) return v.map(stripStatic);
  if (isObj(v)) {
    const o = {};
    for (const [k, val] of Object.entries(v)) if (k !== 'desc') o[k] = stripStatic(val);
    return o;
  }
  return v;
}

// ---- DD36 binary frame: 'DVC1' + flags + version u32le + baseVersion u32le + zlib(JSON) ----
export const MAGIC = Buffer.from('DVC1');
export function encodeBinaryFrame({ version = 0, baseVersion = 0, isDelta = false, stripped = false, payload }) {
  const head = Buffer.alloc(13);
  MAGIC.copy(head, 0);
  head[4] = (isDelta ? 1 : 0) | (stripped ? 2 : 0);
  head.writeUInt32LE(version >>> 0, 5);
  head.writeUInt32LE(baseVersion >>> 0, 9);
  return Buffer.concat([head, deflateSync(Buffer.from(JSON.stringify(payload)), { level: 9 })]);
}
export function decodeBinaryFrame(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 14 || !buf.subarray(0, 4).equals(MAGIC))
    throw new Error('frame khong hop le -> full resync');
  return {
    isDelta: !!(buf[4] & 1), stripped: !!(buf[4] & 2),
    version: buf.readUInt32LE(5), baseVersion: buf.readUInt32LE(9),
    payload: JSON.parse(inflateSync(buf.subarray(13)).toString()),
  };
}

// Encode 1 luot cho 1 ghe. prev/next = state DA sanitize rieng ghe do
// (baseline phai theo ghe: sanitizeGameStateForClient loc theo viewerSeat).
// Tra {kind, buf, needResync?}. Dormant/kill/khong caps -> 'legacy-full' y het cu.
export function encodeTurn(prev, next, cfg, caps = {}, extra = {}) {
  const legacy = Buffer.from(JSON.stringify({ type: extra.type || 'STATE_UPDATE', state: next,
    delta: extra.delta ?? null, version: next?.version, action: extra.action }));
  const useDelta = active(cfg, 'delta') && caps.delta && prev && Number.isInteger(prev.version)
    && Number.isInteger(next?.version) && next.version > prev.version; // version lui/dung (van moi) -> full
  const useBinary = active(cfg, 'binary') && caps.binary;
  const useStrip = active(cfg, 'stripStatic') && caps.staticCatalog;
  if (!useDelta && !useBinary) return { kind: 'legacy-full', buf: legacy };

  let payload, isDelta = false;
  if (useDelta) {
    payload = { type: 'STATE_DELTA', baseVersion: prev.version, version: next.version,
                action: extra.action, delta: extra.delta ?? null,
                patch: diff(useStrip ? stripStatic(prev) : prev, useStrip ? stripStatic(next) : next) };
    isDelta = true;
  } else {
    payload = { type: extra.type || 'STATE_UPDATE', state: useStrip ? stripStatic(next) : next,
                delta: extra.delta ?? null, version: next.version, action: extra.action };
  }
  const buf = useBinary
    ? encodeBinaryFrame({ version: next.version, baseVersion: isDelta ? prev.version : 0,
                          isDelta, stripped: useStrip, payload })
    : Buffer.from(JSON.stringify(payload));
  // Chong phinh: delta/binary khong nho hon duong cu thi gui duong cu.
  if (buf.length >= legacy.length) return { kind: 'legacy-full-fallback', buf: legacy };
  return { kind: useBinary ? (isDelta ? 'binary-delta' : 'binary-full') : 'delta-text', buf };
}

// Client nhan: tra {state} hoac {needResync:true, reason} (lech version/frame hong).
export function decodeTurn(current, kind, buf) {
  try {
    let msg;
    if (kind.startsWith('binary')) msg = decodeBinaryFrame(buf).payload;
    else msg = JSON.parse(buf.toString());
    if (msg.type === 'STATE_DELTA') {
      if (!current || current.version !== msg.baseVersion)
        return { needResync: true, reason: `baseVersion ${msg.baseVersion} != client ${current?.version}` };
      const state = applyPatch(current, msg.patch);
      state.version = msg.version;
      return { state, action: msg.action, delta: msg.delta ?? null };
    }
    return { state: msg.state, action: msg.action, delta: msg.delta ?? null };
  } catch (e) {
    return { needResync: true, reason: String(e.message || e) };
  }
}
