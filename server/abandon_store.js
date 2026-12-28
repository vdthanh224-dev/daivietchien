// Phạt bỏ trận PvP (Bệ hạ chốt 2026-12-27): bỏ tính thua -10 hạng, khóa xếp
// 5/15/30 phút nếu lặp trong ngày Việt Nam. Khóa ghi NGAY khi bỏ draft/trận,
// biên lai chung với settle để không đếm đôi.
export const PVP_MODES = new Set(["2v2", "1v1", "dynasty_5", "dynasty_8", "quoc_chien", "4v4", "ffa_8", "ffa_4"]);
export const ABANDON_LOCK_MINUTES = [5, 15, 30];

export const vietnamDay = (now = Date.now()) =>
  new Date(now + 7 * 3600000).toISOString().slice(0, 10);

const cleanCount = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(99, Math.floor(n)) : 0;
};

export function abandonCountToday(member, now = Date.now()) {
  return member?.abandonDay?.day === vietnamDay(now) ? cleanCount(member.abandonDay.count) : 0;
}

export function penaltyView(member, now = Date.now()) {
  const until = Number(member?.pvpLockUntil) || 0;
  const rank = Math.max(0, Math.floor(Number(member?.pvpRank) || 0));
  return {
    reason: "abandon",
    rankDelta: -Math.min(10, rank),
    abandonCount: abandonCountToday(member, now),
    until,
    remainingMs: Math.max(0, until - now),
    serverNow: now,
    locked: until > now,
  };
}

// Về trong ân hạn 120 giây của một đợt ngắt: giảm 1 bậc cảnh báo bỏ trận
// trong ngày (count khóa 5/15/30 tụt một bậc cho lần bỏ sau), không rút
// ngắn khóa đang chạy và không xóa biên lai phạt. Biên lai từng đợt ngắt
// (receiptKey) chống giảm trùng khi reconnect/restart lặp; sổ member bền
// qua restart server. applied=false nếu đã giảm cho đợt này hoặc count=0.
export function reduceAbandonWarning(member, { receiptKey, now = Date.now() } = {}) {
  if (!member || !receiptKey) return { applied: false, ...penaltyView(member, now) };
  if (!member.warningReliefReceipts || typeof member.warningReliefReceipts !== "object"
    || Array.isArray(member.warningReliefReceipts)) member.warningReliefReceipts = {};
  for (const [key, at] of Object.entries(member.warningReliefReceipts)) {
    if (!(Number(at) > now - 7 * 86400000)) delete member.warningReliefReceipts[key];
  }
  const keys = Object.keys(member.warningReliefReceipts);
  if (keys.length > 500) for (const key of keys.slice(0, keys.length - 500)) delete member.warningReliefReceipts[key];
  if (member.warningReliefReceipts[receiptKey]) return { applied: false, ...penaltyView(member, now) };
  member.warningReliefReceipts[receiptKey] = now;
  if(member.warningReliefDay?.day===vietnamDay(now)) return { applied: false, ...penaltyView(member, now) };
  const count = abandonCountToday(member, now);
  if (count <= 0) return { applied: false, ...penaltyView(member, now) };
  member.warningReliefDay={day:vietnamDay(now)}; member.abandonDay = { day: vietnamDay(now), count: count - 1 };
  return { applied: true, ...penaltyView(member, now) };
}

// Ghi phạt vào sổ member (mutate). Trả penalty view; applied=false nếu
// biên lai đã ghi (settle/abandon trùng) hoặc mode không phải PvP.
export function applyAbandonPenalty(member, { receiptKey, modeId, now = Date.now() } = {}) {
  if (!PVP_MODES.has(String(modeId || "")) || !receiptKey) {
    return { applied: false, ...penaltyView(member, now) };
  }
  if (!member.abandonReceipts || typeof member.abandonReceipts !== "object" || Array.isArray(member.abandonReceipts)) {
    member.abandonReceipts = {};
  }
  // Tỉa biên lai cũ hơn 7 ngày, trần 500 khóa.
  for (const [key, at] of Object.entries(member.abandonReceipts)) {
    if (!(Number(at) > now - 7 * 86400000)) delete member.abandonReceipts[key];
  }
  const keys = Object.keys(member.abandonReceipts);
  if (keys.length > 500) for (const key of keys.slice(0, keys.length - 500)) delete member.abandonReceipts[key];

  if (member.abandonReceipts[receiptKey]) return { applied: false, ...penaltyView(member, now) };
  member.abandonReceipts[receiptKey] = now;
  const day = vietnamDay(now);
  const count = abandonCountToday(member, now) + 1;
  member.abandonDay = { day, count };
  const minutes = ABANDON_LOCK_MINUTES[Math.min(2, count - 1)];
  member.pvpLockUntil = Math.max(Number(member.pvpLockUntil) || 0, now + minutes * 60000);
  return { applied: true, lockMinutes: minutes, ...penaltyView(member, now) };
}
