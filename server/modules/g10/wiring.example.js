// MAU wiring cho dot chinh (khong phai server.js, lan16 khong ghi dich).
// Chen vao dau request handler cua server.js khi dot chinh chuan y; co mac dinh tat:
//   G10_MODULES=1     -> health/egress bat (thay /healthz inline CT0015, hanh vi tuong duong)
//   G10_RATE_LIMIT=1  -> rate-limit bat (mac dinh tat, bat rieng sau khi do egress)
'use strict';
const { createHealth, EgressMeter, RateLimiter } = require('./src/index.js');

function createG10({ commit, env = process.env, checks = {} } = {}) {
  const enabled = env.G10_MODULES === '1';
  const health = createHealth({ commit, checks });
  const egress = new EgressMeter();
  const limiter = new RateLimiter();
  const rateGate = limiter.middleware((req) => req.socket?.remoteAddress || 'unknown');
  // Tra true neu da xu ly xong request.
  async function handle(req, res) {
    if (!enabled) return false;
    egress.wrap(req, res);
    if (env.G10_RATE_LIMIT === '1' && rateGate(req, res)) return true;
    return (await health.handler(req, res)) != null;
  }
  return { handle, egress, limiter };
}

module.exports = { createG10 };
