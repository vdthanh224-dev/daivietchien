// G10 lan16 staging — health module tach khoi server.js (CT0015 /healthz hien huu).
// Pure + injectable clock/checks. Khong doc env/secret, khong lo noi bo.
// Liveness (/healthz): process song la 200 — Render dung de biet instance con song,
//   KHONG phu thuoc Appwrite/DB (phu thuoc ngoai chet khong duoc giet instance).
// Readiness (/readyz): checks ngoai (inject) fail -> 503 de client fail-open/prewarm biet.
'use strict';

function json(res, status, body, headOnly) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
  });
  res.end(headOnly ? undefined : payload);
  return status;
}

function createHealth({ commit = 'unknown', startedAt = Date.now(), now = Date.now, checks = {} } = {}) {
  const safeCommit = /^[0-9a-f]{7,40}$/i.test(String(commit)) ? String(commit).slice(0, 40) : 'unknown';
  async function handler(req, res) {
    const url = String(req.url || '').split('?')[0];
    const headOnly = req.method === 'HEAD';
    if (req.method !== 'GET' && !headOnly) return json(res, 405, { ok: false, error: 'method_not_allowed' }, false);
    if (url === '/healthz') {
      return json(res, 200, {
        ok: true, commit: safeCommit,
        uptimeSec: Math.max(0, Math.floor((now() - startedAt) / 1000)),
      }, headOnly);
    }
    if (url === '/readyz') {
      const results = {};
      let ok = true;
      for (const [name, fn] of Object.entries(checks)) {
        try { results[name] = (await fn()) ? 'ok' : 'fail'; }
        catch { results[name] = 'fail'; }
        if (results[name] !== 'ok') ok = false;
      }
      return json(res, ok ? 200 : 503, { ok, commit: safeCommit, checks: results }, headOnly);
    }
    return null; // khong phai route health -> server.js xu ly tiep
  }
  return { handler };
}

module.exports = { createHealth };
