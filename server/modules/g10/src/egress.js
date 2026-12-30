// G10 lan16 staging — egress meter tach khoi server.js. Chi dem byte theo lop route,
// KHONG ghi query/id/nick/IP (khong PII). Bo nho co tran: toi da maxClasses lop,
// bucket theo ngay UTC giu 31 ngay. Chi do + canh bao ngan sach Free 5GB/thang,
// khong tu nang goi, khong tu chan request (quyet dinh giam tai o tang tren).
'use strict';

const FREE_EGRESS_GB = 5;

// Chuan hoa path -> lop route: bo query, thay segment id/so/uuid bang :id.
function routeClass(url) {
  const path = String(url || '/').split('?')[0];
  return path.split('/').map((seg) =>
    /^\d+$/.test(seg) || /^[0-9a-f-]{16,}$/i.test(seg) ? ':id' : seg).join('/') || '/';
}

class EgressMeter {
  constructor({ now = Date.now, maxClasses = 64, keepDays = 31, budgetGB = FREE_EGRESS_GB } = {}) {
    this.now = now; this.maxClasses = maxClasses; this.keepDays = keepDays; this.budgetGB = budgetGB;
    this.byClass = new Map(); // class -> {bytes, requests}
    this.byDay = new Map();   // 'YYYY-MM-DD' -> bytes
    this.totalBytes = 0; this.totalRequests = 0; this.overflowBytes = 0;
  }
  record(url, bytes) {
    const n = Number.isFinite(bytes) && bytes > 0 ? Math.floor(bytes) : 0;
    this.totalBytes += n; this.totalRequests += 1;
    const day = new Date(this.now()).toISOString().slice(0, 10);
    this.byDay.set(day, (this.byDay.get(day) || 0) + n);
    while (this.byDay.size > this.keepDays) this.byDay.delete(this.byDay.keys().next().value);
    const cls = routeClass(url);
    const row = this.byClass.get(cls);
    if (row) { row.bytes += n; row.requests += 1; }
    else if (this.byClass.size < this.maxClasses) this.byClass.set(cls, { bytes: n, requests: 1 });
    else this.overflowBytes += n; // lop la tran -> gom overflow, khong phinh Map
    return n;
  }
  // Boc res.end de dem byte phan hoi that; loi dem khong duoc lam hong phan hoi.
  wrap(req, res) {
    const origEnd = res.end.bind(res);
    let counted = false;
    res.end = (chunk, ...rest) => {
      if (!counted) {
        counted = true;
        try {
          const len = chunk == null ? 0
            : Buffer.isBuffer(chunk) ? chunk.length
            : Buffer.byteLength(String(chunk));
          this.record(req.url, len);
        } catch { /* fail-open: do luong khong giet request */ }
      }
      return origEnd(chunk, ...rest);
    };
    return res;
  }
  snapshot() {
    const monthBytes = [...this.byDay.values()].reduce((a, b) => a + b, 0);
    const budgetBytes = this.budgetGB * 1e9;
    const pct = budgetBytes > 0 ? (monthBytes / budgetBytes) * 100 : 0;
    const level = pct >= 95 ? 'critical' : pct >= 85 ? 'warn' : pct >= 70 ? 'watch' : 'ok';
    return {
      totalBytes: this.totalBytes, totalRequests: this.totalRequests,
      overflowBytes: this.overflowBytes, monthBytes,
      budgetGB: this.budgetGB, pctOfBudget: Math.round(pct * 10) / 10, level,
      autoUpgrade: false,
      top: [...this.byClass.entries()]
        .map(([cls, r]) => ({ routeClass: cls, bytes: r.bytes, requests: r.requests }))
        .sort((a, b) => b.bytes - a.bytes).slice(0, 10),
    };
  }
}

module.exports = { EgressMeter, routeClass, FREE_EGRESS_GB };
