// Ghép trận theo số người chơi 7 ngày (Bệ hạ chốt hướng 2026-12-26):
// đông thắt chặt trình độ, ít nới để tránh toàn đấu máy.
// KHUNG CẤU HÌNH TẠM: ngưỡng số chờ Binh Bộ tính + Đại Tướng Quân xét chốt,
// đổi tại MATCH_SKILL_CONFIG, không rải số khắp code.
export const MATCH_SKILL_CONFIG = {
  sparseActive7d: 50,      // dưới mốc này: không thắt band
  denseActive7d: 500,      // từ mốc này: band hẹp nhất
  mediumBand: 600,         // band log: active7d=50 -> 600
  denseBand: 200,          // active7d>=500 -> 200
  widenPerSec: 15,         // nới 15/giây chờ
  maxWaitSec: 32,          // trần chờ đã chốt, hết trần mở hết
};
const DAY = 86400000;
const active7d = new Map();      // accountId -> lastSeenAt (server ghi, không tin client đếm)
const verifiedRank = new Map();  // accountId/userId -> {rank, at} từ dữ liệu server
export const matchDecisionLog = []; // nhật ký quyết định ghép, vòng 200
export function noteActivePlayer(accountId, now = Date.now()) {
  if (!accountId) return;
  if (active7d.size > 100000) active7d.clear();
  active7d.set(String(accountId), now);
}
export function activePlayers7d(now = Date.now()) {
  let count = 0;
  for (const [id, at] of active7d) {
    if (now - at > 7 * DAY) active7d.delete(id); else count++;
  }
  return count;
}
export function noteVerifiedRank(id, rank, now = Date.now()) {
  if (!id || !Number.isFinite(Number(rank))) return;
  verifiedRank.set(String(id), { rank: Math.max(0, Number(rank)), at: now });
}
export function rankOf(id) {
  const hit = verifiedRank.get(String(id || ""));
  return hit ? hit.rank : null; // null = chưa xác thực, không tin rank client gửi
}
let emaActive = null;
export function smoothActive(active) { // EMA + hysteresis ±10%
  if (emaActive === null) emaActive = active;
  else if (Math.abs(active - emaActive) > emaActive * 0.1) emaActive = emaActive * 0.8 + active * 0.2;
  return emaActive;
}
export function _resetEmaForTest() { emaActive = null; }
export function skillBand({ active7d: rawActive = 0, queueHumans = 0, required = 4, waitedSec = 0 } = {}) {
  const active = smoothActive(rawActive); // EMA nối thật vào band
  const c = MATCH_SKILL_CONFIG;
  if (waitedSec >= c.maxWaitSec) return Infinity;
  if (active < c.sparseActive7d || queueHumans < required) return Infinity; // ít: nới hết
  const t = Math.min(1, Math.max(0, Math.log10(Math.max(active, c.sparseActive7d) / c.sparseActive7d)));
  const base = c.mediumBand - (c.mediumBand - c.denseBand) * t; // log 600->200
  return base + waitedSec * c.widenPerSec;
}
export function roomsCompatible(anchorRanks, sourceRanks, band, queueHumans = 0) {
  const hasNew = [...anchorRanks, ...sourceRanks].some(r => r === null || r === undefined || r < 100);
  if (hasNew && queueHumans >= 8 && Number.isFinite(band)) band = Math.min(band, 150); // người mới band 150 khi đông hàng chờ
  if (!Number.isFinite(band)) return true;
  const known = r => r.filter(x => x !== null && x !== undefined);
  const a = known(anchorRanks), b = known(sourceRanks);
  if (!a.length || !b.length) return true; // chưa xác thực: không chặn người chơi
  const avg = r => r.reduce((x, y) => x + y, 0) / r.length;
  return Math.abs(avg(a) - avg(b)) <= band;
}
// Chia đội cân mạnh-yếu 2v2: xếp hạng giảm dần, snake 1-4 vs 2-3 (ghế Rồng 1,4).
export function balanceTeams4(players) {
  const known = players.map(p => p.rank).filter(r => r !== null && r !== undefined).sort((a, b) => a - b);
  const median = known.length ? known[Math.floor(known.length / 2)] : 0;
  const sorted = [...players].sort((a, b) => (b.rank ?? median) - (a.rank ?? median));
  return [sorted[0], sorted[3], sorted[1], sorted[2]].filter(Boolean); // thứ tự ghế 1..4
}
export function logMatchDecision(entry) {
  matchDecisionLog.push({ at: Date.now(), ...entry });
  if (matchDecisionLog.length > 200) matchDecisionLog.shift();
}
