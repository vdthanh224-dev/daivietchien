// Luật chờ tìm trận (Thành chốt 2026-12-26): chờ tối đa 8 giây cho mỗi
// người thật đang tìm cùng chế độ, trần 32 giây. Đủ người của chế độ thì
// vào trận ngay, không chờ hết ngân sách.
export const MATCHMAKING_WAIT_PER_PLAYER_SEC = 8;
export const MATCHMAKING_WAIT_MAX_SEC = 32;

export function matchmakingRequiredHumans(modeId) {
  if (modeId === "campaign_1v1" || modeId === "guild_boss_solo") return 1; if (modeId === "1v1") return 2;
  if (modeId === "boss_coop") return 3;
  if (modeId === "dynasty_5") return 5;
  if (["dynasty_8","quoc_chien","4v4","ffa_8"].includes(modeId)) return 8;
  return 4; // 2v2, brawl_weekly và mọi chế độ 4 người
}

export function matchmakingWaitBudgetSec(realPlayers, modeId = "") {
  const required = matchmakingRequiredHumans(modeId);
  const humans = Math.max(1, Math.floor(Number(realPlayers) || 1));
  if (humans >= required) return 0; // đủ phòng: vào ngay
  return Math.min(MATCHMAKING_WAIT_MAX_SEC, MATCHMAKING_WAIT_PER_PLAYER_SEC * humans);
}

export function matchmakingDeadlineMs(searchStartedAtMs, realPlayers, modeId = "") {
  return Number(searchStartedAtMs || 0) + matchmakingWaitBudgetSec(realPlayers, modeId) * 1000;
}

export function matchmakingWaitExpired(searchStartedAtMs, realPlayers, modeId = "", nowMs = Date.now()) {
  return nowMs >= matchmakingDeadlineMs(searchStartedAtMs, realPlayers, modeId);
}
