// Chặn body/rate cho HTTP /expedition (2026-12-28): đọc theo stream đếm
// byte và hủy ngay khi vượt trần, không nạp trọn body vào RAM rồi mới chặn.
export const MAX_BODY_BYTES = 65536;

export async function readBodyLimited(req, maxBytes = MAX_BODY_BYTES) {
  const declared = Number(req.headers?.get?.("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return { error: "body_too_large" };
  if (!req.body) return { text: "" };
  const reader = req.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { error: "body_too_large" };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock?.();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
  return { text: new TextDecoder().decode(merged) };
}

export function parseJsonObject(text) {
  let value;
  try { value = JSON.parse(text || "{}"); } catch { return { error: "bad_json_body" }; }
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "bad_json_body" };
  return { value };
}

// Cửa sổ cố định theo khóa (IP/tài khoản), trần số khóa chống phình RAM.
export function createRateLimiter({ windowMs = 60000, max = 180, nowFn = () => Date.now(), maxKeys = 10000 } = {}) {
  const hits = new Map();
  return {
    hit(key) {
      const now = nowFn();
      const id = String(key || "unknown");
      let entry = hits.get(id);
      if (!entry || now - entry.start >= windowMs) {
        if (hits.size >= maxKeys) {
          for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
          if (hits.size >= maxKeys) hits.delete(hits.keys().next().value);
        }
        entry = { start: now, count: 0 };
        hits.set(id, entry);
      }
      entry.count++;
      if (entry.count > max) return { ok: false, retryAfterMs: Math.max(1, entry.start + windowMs - now) };
      return { ok: true, retryAfterMs: 0 };
    },
    _size: () => hits.size,
  };
}
