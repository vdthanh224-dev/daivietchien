// Hiện diện trong trận (2026-12-28): lịch sử ngắt kết nối/AFK phải bền qua
// reconnect, IM_BACK và restart server. Ân hạn Bệ hạ chốt: quay lại trong
// 120 giây không phạt; vắng quá ân hạn hoặc để AI đánh thay thì không ăn
// hạng thắng/Công Huân/loot nhờ đồng đội.
export const DISCONNECT_GRACE_MS = 120000;

const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

export function markDisconnected(player, now = Date.now()) {
  if (!player || player.isAI) return player;
  if (!player.disconnectedAt) player.disconnectedAt = now;
  player.isDisconnected = true;
  player.everDisconnected = true;
  return player;
}

export function markReconnected(player, now = Date.now()) {
  if (!player) return player;
  if (player.isAiTakeover || player.afkTakeover) player.takeoverEver = true;
  if (player.afkTakeover) player.afkTakeoverEver = true;
  if (player.disconnectedAt && !player.restartDisconnected) {
    player.disconnectedMs = num(player.disconnectedMs) + Math.max(0, now - player.disconnectedAt);
  }
  // Ngắt do restart server: trong ân hạn không tính; quá ân hạn đã bị
  // takeoverEver ở trên hoặc tính phần vượt ân hạn.
  if (player.disconnectedAt && player.restartDisconnected) {
    const absent = Math.max(0, now - player.disconnectedAt);
    if (absent > DISCONNECT_GRACE_MS) {
      player.disconnectedMs = num(player.disconnectedMs) + absent;
      player.everDisconnected = true;
    }
  }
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
  if (player?.disconnectedAt) {
    const current = Math.max(0, now - player.disconnectedAt);
    total += player.restartDisconnected ? Math.max(0, current - DISCONNECT_GRACE_MS) : current;
  }
  return total;
}

// true = vắng/AFK quá ân hạn: không hạng thắng, không Công Huân/loot.
export function presencePenalty(player, now = Date.now()) {
  if (!player || player.isAI) return false;
  if (player.takeoverEver || player.afkTakeoverEver || player.afkTakeover) return true;
  if (player.isAiTakeover && !player.abandoned) return true;
  if ((Number(player.afkStreak) || 0) >= 2) return true;
  return totalDisconnectedMs(player, now) > DISCONNECT_GRACE_MS;
}
