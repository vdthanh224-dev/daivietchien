// Lan18B tang-toc23 — G10 DD35/DD41 candidate DORMANT (khong ghi dich/push/CT).
// Mac dinh: moi nac TAT, kill-switch BAT. Bat nac that can: config tuong minh
// + kill-switch tat + bang chung readiness ===true. Khong khoa/da client,
// khong tu nang goi/mua; usage chi bao cao so lieu Free cho Be ha tu quyet.
const FORBIDDEN = ["jwt","token","authorization","ip","email","password","accountId","userId"];
const SAFE = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/;
const on = (v) => v === true || v === "1" || v === "true"; // rac/"false"/1 so -> tat (fail-closed)

export const DORMANT_DEFAULTS = Object.freeze({
  killSwitch: true, egressCounting: false, capsRequest: false, pollStretch: false,
  autoUpgrade: false, purchase: false, lockLegacy: false,
});

// env/config rac -> dormant. Chi "1"/"true"/true moi bat tung nac;
// killSwitch chi tat khi tuong minh "0"/"false"/false.
export function parseConfig(raw = {}) {
  const r = (raw && typeof raw === "object" && !Array.isArray(raw)) ? raw : {};
  const get = (k) => { try { return r[k]; } catch { return undefined; } };
  const killOff = [false, "0", "false"].includes(get("EGRESS_KILL_SWITCH"));
  return Object.freeze({
    killSwitch: !killOff,
    egressCounting: on(get("EGRESS_COUNTING")),
    capsRequest: on(get("CAPS_REQUEST_ENABLED")),
    pollStretch: on(get("POLL_STRETCH_ENABLED")),
    autoUpgrade: false, purchase: false, lockLegacy: false,
  });
}

// Readiness 5 dieu kien/ma (ke thua lan08 tt22): chi ===true moi dat.
export function readiness(ev = {}) {
  const e = (ev && typeof ev === "object") ? ev : {};
  const dd35 = ["clientHandlesCapsRequest","countingLive","legacyPctMeasured","meterProduction","nickRealTwoSizes"].every(k => e[k] === true);
  const dd41 = ["clientHandlesNextPollMs","pollStretchLive","pollMeasuredRealClient","healthCommitLive","nickRealTwoSizes"].every(k => e[k] === true);
  return Object.freeze({ DD35: dd35, DD41: dd41, closable: dd35 && dd41,
    note: "push dormant don thuan khong dong; chi dong khi bat that+do that+nick that" });
}

export function effective(cfg, ev = {}) {
  const c = cfg ?? DORMANT_DEFAULTS, r = readiness(ev);
  const live = c.killSwitch !== true;
  return Object.freeze({
    egressCounting: live && c.egressCounting === true,
    capsRequest: live && c.capsRequest === true && ev.clientHandlesCapsRequest === true,
    pollStretch: live && c.pollStretch === true && ev.clientHandlesNextPollMs === true,
    killSwitch: !live, autoUpgrade: false, purchase: false, lockLegacy: false, readiness: r,
  });
}

// DD35: quyet dinh CAPS_REQUEST thuan (adapter gui tin). 10s+10s, nhac 1 lan,
// hoan trong tran, KHONG co hanh dong khoa/da. Dormant -> action "none".
export function capsRequestDecision({ eff, stage = 0, elapsedMs = 0, declared = false, inMatch = false, reminded = false } = {}) {
  if (!eff?.capsRequest || declared) return { action: "none" };
  if (stage === 0) return { action: "CAPS_REQUEST", stage: 1, waitMs: 10_000 };
  if (stage === 1 && elapsedMs >= 10_000) return { action: "CAPS_REQUEST", stage: 2, waitMs: 10_000 };
  if (stage === 2 && elapsedMs >= 20_000) {
    if (reminded) return { action: "none", cls: "legacy" };
    if (inMatch) return { action: "defer_reminder", cls: "legacy" };
    return { action: "REMIND_UPDATE", cls: "legacy" };
  }
  return { action: "wait", stage };
}

// DD41: hint gian poll. Dormant/kill -> 2000 nhu cu (client cu khong vo).
// Bat: 2s trong 30s dau -> 5s; hint kep [1000,15000]; loi backoff rieng.
export function nextPollMs({ eff, waitMs = 0, hintMs = null, errorStreak = 0, retryAfterMs = null } = {}) {
  if (errorStreak > 0) {
    const backoff = Math.min(20_000, 5_000 * 2 ** Math.min(errorStreak - 1, 2));
    const ra = Number.isFinite(retryAfterMs) ? Math.min(20_000, Math.max(0, retryAfterMs)) : 0;
    return Math.max(backoff, ra);
  }
  if (!eff?.pollStretch) return 2_000;
  if (Number.isFinite(hintMs)) return Math.min(15_000, Math.max(1_000, Math.round(hintMs)));
  return (Number.isFinite(waitMs) && waitMs >= 30_000) ? 5_000 : 2_000;
}

// Dem egress tong hop theo lop/loai; dormant -> no-op tra false, khong luu gi.
// Khong nhan truong dinh danh; o build <20 an trong bao cao.
export function createEgressMeter(eff) {
  const buckets = new Map(), builds = new Map();
  return {
    record({ cls, type, bytes, build } = {}) {
      if (!eff?.egressCounting) return false;
      if (!["pending","caps","legacy","exempt"].includes(cls)) return false;
      if (typeof type !== "string" || !SAFE.test(type)) return false;
      if (!Number.isInteger(bytes) || bytes < 0) return false;
      const k = `${cls}|${type}`, b = buckets.get(k) ?? { cls, type, bytes: 0, messages: 0 };
      b.bytes += bytes; b.messages++; buckets.set(k, b);
      if (typeof build === "string" && SAFE.test(build)) builds.set(build, (builds.get(build) ?? 0) + 1);
      return true;
    },
    report() {
      const rows = [...buckets.values()], total = rows.reduce((s, r) => s + r.bytes, 0);
      const byCls = {}; for (const r of rows) byCls[r.cls] = (byCls[r.cls] ?? 0) + r.bytes;
      const denom = (byCls.caps ?? 0) + (byCls.legacy ?? 0);
      return { totalBytes: total, byClassBytes: byCls,
        legacyEgressPct: denom ? Math.round(1000 * (byCls.legacy ?? 0) / denom) / 10 : null,
        rows, builds: Object.fromEntries([...builds].filter(([, n]) => n >= 20)) };
    },
  };
}

// So lieu Free (lan08 tt22 kiem chung web 2026-12-31, doi chieu Console khi
// bao that): Render bandwidth 5GB/thang, Appwrite bandwidth 5GB/thang.
// Thieu so do -> unknown, khong coi 0. Hanh dong duy nhat: bao cao.
export const FREE_BANDWIDTH_BYTES = 5_000_000_000;
export function assessFreeUsage({ usedBytes = null, daysElapsed = null } = {}) {
  const base = { autoUpgrade: false, purchase: false, action: "report_only" };
  if (!Number.isFinite(usedBytes) || usedBytes < 0) return { ...base, level: "unknown", pct: null };
  const pct = Math.round(1000 * usedBytes / FREE_BANDWIDTH_BYTES) / 10;
  const level = pct >= 100 ? "exceeded" : pct >= 95 ? "critical" : pct >= 85 ? "warn" : pct >= 70 ? "watch" : "ok";
  const projected30dBytes = (Number.isFinite(daysElapsed) && daysElapsed > 0)
    ? Math.round(usedBytes / daysElapsed * 30) : null;
  return { ...base, level, pct, projected30dBytes,
    projectedPct: projected30dBytes == null ? null : Math.round(1000 * projected30dBytes / FREE_BANDWIDTH_BYTES) / 10 };
}
export { FORBIDDEN };
