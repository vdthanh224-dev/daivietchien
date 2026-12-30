// DD41 rút gọn (Sóng 1, mốc CT0001 6b98d57): health commit ĐÃ có sẵn ở mốc
// nên chỉ cộng (a) ẩn commit theo env HEALTH_HIDE_COMMIT=1 và (b) nextPollMs
// trong đáp mm_poll. Giãn poll TẮT mặc định: nextPollMs luôn 2000 cho tới khi
// POLL_STRETCH_ENABLED=1 VÀ client đã tiêu thụ hint + WS đẩy trận xác nhận
// (DD41 mục 2, DD129 mục 2). Không rút gọn commit 12 ký tự như mock DD41:
// health mốc trả đủ 40 ký tự và đối chiếu Render CT0001 dựa vào đó.
export const POLL_BASE_MS = 2000;
export const POLL_STRETCH_MS = 5000;
export const POLL_STRETCH_AFTER_MS = 30000;

export function healthCommit(env = {}) {
  if (String(env.HEALTH_HIDE_COMMIT || "").trim() === "1") return "unknown";
  const raw = String(env.RENDER_GIT_COMMIT || "");
  return /^[0-9a-f]{40}$/.test(raw) ? raw : "unknown";
}

// waitedMs: thời gian phòng chờ đã tồn tại (server tự tính từ createdAt,
// không tin client). Env lạ/thiếu = tắt giãn (fail-closed về nhịp cũ 2s).
export function nextPollMs(env = {}, waitedMs = 0) {
  if (String(env.POLL_STRETCH_ENABLED || "").trim() !== "1") return POLL_BASE_MS;
  const waited = Number(waitedMs);
  return Number.isFinite(waited) && waited >= POLL_STRETCH_AFTER_MS
    ? POLL_STRETCH_MS
    : POLL_BASE_MS;
}
