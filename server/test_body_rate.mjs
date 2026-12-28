// Leaderboard body/rate (2026-12-28): stream đếm byte hủy sớm, JSON null
// lỗi rõ, rate limit cửa sổ.
// Chạy: node server/test_body_rate.mjs
import assert from "node:assert/strict";
import { readBodyLimited, parseJsonObject, createRateLimiter, MAX_BODY_BYTES } from "./http_guard.js";

const reqOf = (chunks, headers = {}) => ({
  headers: { get: (k) => headers[k.toLowerCase()] ?? null },
  body: new ReadableStream({
    start(controller) {
      for (const c of chunks) controller.enqueue(c);
      controller.close();
    },
  }),
});
const enc = new TextEncoder();

// Body thường qua nguyên vẹn, kể cả đa byte.
{
  const text = JSON.stringify({ action: "leaderboard_view", note: "Bảng Vàng" });
  const r = await readBodyLimited(reqOf([enc.encode(text.slice(0, 10)), enc.encode(text.slice(10))]));
  assert.equal(r.text, text);
}
// Content-Length vượt trần: chặn không đọc stream.
{
  let read = false;
  const req = { headers: { get: () => String(MAX_BODY_BYTES + 1) },
    body: { getReader: () => { read = true; throw new Error("không được đọc"); } } };
  assert.equal((await readBodyLimited(req)).error, "body_too_large");
  assert.equal(read, false);
}
// Stream vượt trần giữa chừng: hủy, không nạp hết.
{
  let cancelled = false, pulled = 0;
  const chunk = new Uint8Array(40000);
  const req = { headers: { get: () => null }, body: new ReadableStream({
    pull(controller) { pulled++; controller.enqueue(chunk); },
    cancel() { cancelled = true; },
  }) };
  assert.equal((await readBodyLimited(req)).error, "body_too_large");
  assert.equal(cancelled, true);
  assert.ok(pulled <= 3, `chỉ đọc tới khi vượt trần, pulled=${pulled}`);
}
// Đúng trần qua, hơn 1 byte chặn (đếm byte, không đếm ký tự).
{
  const ok = await readBodyLimited(reqOf([new Uint8Array(MAX_BODY_BYTES).fill(97)]));
  assert.equal(ok.text.length, MAX_BODY_BYTES);
  const over = await readBodyLimited(reqOf([new Uint8Array(MAX_BODY_BYTES + 1).fill(97)]));
  assert.equal(over.error, "body_too_large");
}
// JSON null/mảng/primitive/hỏng đều bad_json_body; object và rỗng qua.
for (const bad of ["null", "[1,2]", "42", "\"x\"", "{hỏng"]) {
  assert.equal(parseJsonObject(bad).error, "bad_json_body", bad);
}
assert.deepEqual(parseJsonObject("").value, {});
assert.deepEqual(parseJsonObject("{\"action\":\"leaderboard_view\"}").value, { action: "leaderboard_view" });
// Rate limit: quá max trong cửa sổ bị chặn kèm retryAfter, hết cửa sổ qua lại.
{
  let now = 1000;
  const limiter = createRateLimiter({ windowMs: 60000, max: 3, nowFn: () => now });
  assert.ok(limiter.hit("a").ok && limiter.hit("a").ok && limiter.hit("a").ok);
  const blocked = limiter.hit("a");
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfterMs > 0 && blocked.retryAfterMs <= 60000);
  assert.ok(limiter.hit("b").ok, "khóa khác không bị lây");
  now += 60000;
  assert.ok(limiter.hit("a").ok);
}
console.log("PASS body rate: stream byte cap, json object, rate window");
