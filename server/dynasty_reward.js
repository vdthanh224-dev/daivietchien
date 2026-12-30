// CT0006 (DD75/DD211): thuong Vuong Trieu BANG A duy nhat, BO TRAN.
// Mode 5: 10->30 Bac, mode 8: 10->35 Bac theo tong nguoi that gom minh;
// NPC lap cho khong nang bac. Thang/thua/AFK tra DU muc bang A luc khoa
// tran; roi tran (abandoned) ngoai phan DD211 -> fail-closed, khong tra.
// Khong tran ngay/tuan, khong payable/cat tran: preview = so day du bang A.
// An han giu cho 60 giay khi mat ket noi o phong hen + hang cho Vuong Trieu
// (room/dynasty_queue), han do may chu cap (reconnectDeadlineAt); an han
// trong tran 120s (presence_store) la dong ho khac, khong doi o day.
export const DYNASTY_CONTRACT_VERSION = "ct0006-dd211-bang-a-no-cap";
export const DYNASTY_CAP_POLICY = "no_cap_free_earn";
export const DYNASTY_BANG_A = Object.freeze({
  5: Object.freeze([10, 15, 20, 25, 30]),
  8: Object.freeze([10, 12, 15, 18, 21, 24, 27, 35]),
});
export const DYNASTY_GRACE_SEC = 60;
export const DYNASTY_GRACE_CONFIG = Object.freeze({
  graceSec: DYNASTY_GRACE_SEC,
  appliesTo: Object.freeze(["room", "dynasty_queue"]),
  configVersion: "dd211-grace-60",
  source: "server_config",
});
export const dynastyRequired = (modeId) =>
  modeId === "dynasty_5" ? 5 : modeId === "dynasty_8" ? 8 : 0;

// So nguoi that cua tran: dem tai khoan phan biet o ghe khong AI/bot.
// NPC lap cho khong tinh, khong nang bac thuong. G04: boss cung khong tinh.
export function countDynastyHumans(slots = []) {
  const ids = new Set();
  for (const s of Array.isArray(slots) ? slots : []) {
    if (!s || s.isAI === true || s.actor_kind === "npc" || s.actor_kind === "boss"
      || s.boss === true || (s.bossId != null && String(s.bossId).trim() !== "")) continue;
    const id = String(s.accountId || s.userId || "");
    if (!id || id === "empty" || id.startsWith("bot_") || id.startsWith("ai_")) continue;
    ids.add(id.replace(/_\d+$/, ""));
  }
  return ids.size;
}

export function dynastyRewardTable(required) {
  if (!DYNASTY_BANG_A[required]) return null;
  return DYNASTY_BANG_A[required].map((amount, i) => ({ humans: i + 1, amount, unit: "Bạc" }));
}

// Preview truoc tran: so day du bang A, khong truong cat tran nao.
// humanWaiting = so nguoi that dang cho (chua gom minh); humans = so nguoi
// that da co trong phong (gom minh) khi goi tu view phong.
export function dynastyRewardPreview({ required, humanWaiting = null, humans = null } = {}) {
  const tiers = dynastyRewardTable(required);
  if (!tiers) return {
    status: "unavailable", promise: false, reason: "bad_required",
    unit: null, tiers: null, amountIfJoinNow: null, amountCurrent: null,
    amountFull: null, capPolicy: DYNASTY_CAP_POLICY, phuongAn: "A",
    contractVersion: DYNASTY_CONTRACT_VERSION,
  };
  const clamp = (n) => Math.max(1, Math.min(required, Math.floor(n)));
  const joinHumans = humanWaiting == null ? null : clamp(Number(humanWaiting) + 1);
  const curHumans = humans == null ? null : clamp(Number(humans));
  return {
    status: "promised", promise: true, reason: null,
    unit: "Bạc", basis: "total_humans_including_you", phuongAn: "A",
    tiers,
    ifJoinNow: joinHumans == null ? null
      : { humans: joinHumans, amount: DYNASTY_BANG_A[required][joinHumans - 1], unit: "Bạc" },
    current: curHumans == null ? null
      : { humans: curHumans, amount: DYNASTY_BANG_A[required][curHumans - 1], unit: "Bạc" },
    full: { humans: required, amount: DYNASTY_BANG_A[required][required - 1], unit: "Bạc" },
    amountIfJoinNow: joinHumans == null ? null : DYNASTY_BANG_A[required][joinHumans - 1],
    amountCurrent: curHumans == null ? null : DYNASTY_BANG_A[required][curHumans - 1],
    amountFull: DYNASTY_BANG_A[required][required - 1],
    capPolicy: DYNASTY_CAP_POLICY,
    outcomesTraDu: ["win", "lose", "afk"],
    graceSec: DYNASTY_GRACE_SEC, grace: { ...DYNASTY_GRACE_CONFIG, appliesTo: [...DYNASTY_GRACE_CONFIG.appliesTo] },
    contractVersion: DYNASTY_CONTRACT_VERSION,
  };
}

const OUTCOME_ALIAS = Object.freeze({
  win: "win", thang: "win", "thắng": "win",
  lose: "lose", loss: "lose", thua: "lose", afk: "afk",
});
// Tra thuong cuoi tran: thang/thua/AFK deu du muc bang A cua bac nguoi that
// luc khoa tran, bat ke da nhan bao nhieu hom nay/tuan nay (bo tran).
// Ket cuc ngoai ba loai (roi tran/hoa/rac) -> ok:false, amount null.
export function dynastyPayout({ required, humans, outcome } = {}) {
  const oc = OUTCOME_ALIAS[String(outcome ?? "").toLowerCase()];
  if (!DYNASTY_BANG_A[required] || !Number.isInteger(humans)
      || humans < 1 || humans > required || !oc) {
    return { ok: false, amount: null, silver: 0, unit: null, outcome: oc ?? null,
      errors: ["payout:bad_input_or_outcome_outside_dd211"] };
  }
  const amount = DYNASTY_BANG_A[required][humans - 1];
  return { ok: true, amount, silver: amount, unit: "Bạc", humans, required,
    outcome: oc, phuongAn: "A", capPolicy: DYNASTY_CAP_POLICY, kc: 0, ve: 0, errors: [] };
}

// Deadline an han tuyet doi do may chu tinh: disconnectedAt + 60s.
// Client khong tu gia han; het han giai phong cho (hang cho tu trong ghe
// verified sau 60s vang mat — matchmaking_queue_store).
export function dynastyGraceDeadline(disconnectedAt, scope = "dynasty_queue") {
  if (!Number.isFinite(disconnectedAt)) return { ok: false, reconnectDeadlineAt: null, graceSec: null };
  if (!DYNASTY_GRACE_CONFIG.appliesTo.includes(scope))
    return { ok: false, reconnectDeadlineAt: null, graceSec: DYNASTY_GRACE_SEC, errors: ["grace:scope_not_covered"] };
  return { ok: true, graceSec: DYNASTY_GRACE_SEC, configVersion: DYNASTY_GRACE_CONFIG.configVersion,
    source: "server_config", disconnectedAt, serverNow: disconnectedAt,
    reconnectDeadlineAt: disconnectedAt + DYNASTY_GRACE_SEC * 1000 };
}
