// G10 lan16 staging — rate-limit tach khoi server.js. Fixed-window theo khoa
// (IP + lop route), tran Map co eviction (RAM Free 512MB), 429 + Retry-After,
// /healthz + /readyz mien tru (Render probe khong bi chan), fail-open khi loi noi bo.
// Mac dinh TAT o tang wiring (co G10_RATE_LIMIT=1 moi bat) — module nay khong tu bat.
'use strict';
const { routeClass } = require('./egress.js');

const EXEMPT = new Set(['/healthz', '/readyz']);

class RateLimiter {
  constructor({ limit = 120, windowMs = 60000, now = Date.now, maxKeys = 10000 } = {}) {
    this.limit = limit; this.windowMs = windowMs; this.now = now; this.maxKeys = maxKeys;
    this.buckets = new Map(); // key -> {count, resetAt}
    this.stats = { allowed: 0, blocked: 0, exempt: 0 };
  }
  check(key, url) {
    const path = String(url || '').split('?')[0];
    if (EXEMPT.has(path)) { this.stats.exempt += 1; return { allowed: true, exempt: true }; }
    const t = this.now();
    const k = `${key}|${routeClass(url)}`;
    let b = this.buckets.get(k);
    if (!b || t >= b.resetAt) {
      if (!b && this.buckets.size >= this.maxKeys) {
        // Evict khoa cu nhat (insertion order) — khong de Map phinh vo han.
        this.buckets.delete(this.buckets.keys().next().value);
      }
      b = { count: 0, resetAt: t + this.windowMs };
      this.buckets.set(k, b);
    }
    b.count += 1;
    if (b.count > this.limit) {
      this.stats.blocked += 1;
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - t) / 1000)),
               limit: this.limit, remaining: 0 };
    }
    this.stats.allowed += 1;
    return { allowed: true, limit: this.limit, remaining: this.limit - b.count };
  }
  // Adapter http thuan: tra true neu da xu ly (429), false neu cho di tiep.
  // keyFn inject (server.js quyet IP that sau proxy — module khong tu tin X-Forwarded-For).
  middleware(keyFn) {
    return (req, res) => {
      try {
        const r = this.check(keyFn(req), req.url);
        if (r.allowed) return false;
        const body = JSON.stringify({ ok: false, error: 'rate_limited', retryAfterSec: r.retryAfterSec });
        res.writeHead(429, {
          'content-type': 'application/json; charset=utf-8',
          'content-length': Buffer.byteLength(body),
          'retry-after': String(r.retryAfterSec),
          'cache-control': 'no-store',
        });
        res.end(body);
        return true;
      } catch { return false; } // fail-open
    };
  }
}

module.exports = { RateLimiter, EXEMPT };
