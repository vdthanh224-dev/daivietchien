// Hiện diện trong trận (2026-12-28): lịch sử ngắt kết nối/AFK phải bền qua
// reconnect, IM_BACK và restart server. Ân hạn tính TỪNG LẦN NGẮT: mỗi đợt
// ngắt quay lại trong 120 giây không cộng dồn thành phạt và giảm 1 bậc cảnh
// báo bỏ trận (pendingWarningReliefKey để server ghi sổ member, biên lai
// từng đợt chống trùng); một đợt vắng quá 120 giây thì tăng bậc cảnh báo,
// phần vắng đó vào disconnectExcessMs và mất hạng thắng/Công Huân/loot nhờ
// đồng đội. AFK/AI takeover vẫn phạt như cũ, reconnect không xóa lịch sử.
export const DISCONNECT_GRACE_MS = 120000;

const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
const level = (v) => Math.min(99, Math.floor(num(v)));

// Bản ghi cũ (trước ân hạn từng lần) chỉ có disconnectedMs cộng dồn: quá
// 120 giây cộng dồn vẫn phạt, không để đợt ngắt ngắn mới xóa lịch sử cũ.
function legacyExcessMs(player) {
  if (player?.disconnectExcessMs !== undefined) return num(player.disconnectExcessMs);
  return num(player?.disconnectedMs) > DISCONNECT_GRACE_MS ? num(player.disconnectedMs) : 0;
}

export function markDisconnected(player, now = Date.now()) {
  if (!player || player.isAI) return player;
  if (!player.disconnectedAt) {
    player.disconnectedAt = now;
    player.disconnectEpisodeMs = 0;
    player.disconnectEpisodes = level(player.disconnectEpisodes) + 1;
    if (player.disconnectExcessMs === undefined) player.disconnectExcessMs = legacyExcessMs(player);
    if (player.disconnectWarningLevel === undefined) player.disconnectWarningLevel = 0;
  }
  player.isDisconnected = true;
  player.everDisconnected = true;
  return player;
}

// Độ dài đợt ngắt hiện tại, gồm phần đã đóng băng qua restart
// (disconnectEpisodeMs) cộng phần vắng từ lúc server sống lại.
export function currentEpisodeMs(player, now = Date.now()) {
  if (!player?.disconnectedAt) return 0;
  return num(player.disconnectEpisodeMs) + Math.max(0, now - player.disconnectedAt);
}

export function markReconnected(player, now = Date.now()) {
  if (!player) return player;
  if (player.isAiTakeover || player.afkTakeover) player.takeoverEver = true;
  if (player.afkTakeover) player.afkTakeoverEver = true;
  if (player.disconnectedAt) {
    const episodeMs = currentEpisodeMs(player, now);
    if (player.disconnectExcessMs === undefined) player.disconnectExcessMs = legacyExcessMs(player);
    // disconnectedMs giữ làm lịch sử tổng vắng (hiển thị/đối chiếu), nhưng
    // phạt chỉ xét từng đợt qua disconnectExcessMs.
    player.disconnectedMs = num(player.disconnectedMs)
      + Math.max(0, now - player.disconnectedAt);
    player.disconnectWarningLevel = level(player.disconnectWarningLevel);
    if (episodeMs <= DISCONNECT_GRACE_MS) {
      // Về trong ân hạn: giảm 1 bậc cảnh báo; server tiêu
      // pendingWarningReliefKey để giảm bậc khóa bỏ trận trong sổ member.
      player.disconnectWarningLevel = Math.max(0, player.disconnectWarningLevel - 1);
      player.graceReconnects = level(player.graceReconnects) + 1;
      player.pendingWarningReliefKey = `${player.disconnectedAt}:${episodeMs}`;
      player.lastReconnectWithinGrace = true;
    } else {
      player.disconnectWarningLevel = Math.min(99, player.disconnectWarningLevel + 1);
      player.disconnectExcessMs = num(player.disconnectExcessMs) + episodeMs;
      player.overGraceEpisodes = level(player.overGraceEpisodes) + 1;
      player.everDisconnected = true;
      player.lastReconnectWithinGrace = false;
    }
    player.lastDisconnectEpisodeMs = episodeMs;
  }
  player.disconnectEpisodeMs = 0;
  player.restartDisconnected = false;
  player.isDisconnected = false;
  player.isAiTakeover = false;
  player.disconnectedAt = 0;
  return player;
}

export function markTakeover(player) {
  if (!player) return player;
  player.takeoverEver = true;
  if (player.afkTakeover) player.afkTakeoverEver = true;
  return player;
}

export function totalDisconnectedMs(player, now = Date.now()) {
  let total = num(player?.disconnectedMs);
  if (player?.disconnectedAt) total += Math.max(0, now - player.disconnectedAt);
  return total;
}

// true = có đợt vắng quá ân hạn 120 giây (hoặc AFK/takeover): không hạng
// thắng, không Công Huân/loot. Nhiều đợt ngắn trong ân hạn không phạt.
export function presencePenalty(player, now = Date.now()) {
  if (!player || player.isAI) return false;
  if (player.takeoverEver || player.afkTakeoverEver || player.afkTakeover) return true;
  if (player.isAiTakeover && !player.abandoned) return true;
  if ((Number(player.afkStreak) || 0) >= 2) return true;
  if (legacyExcessMs(player) > 0) return true;
  return currentEpisodeMs(player, now) > DISCONNECT_GRACE_MS;
}
