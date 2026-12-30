// Làn3 gói tiếp3 — Adapter chấm đỏ server (ghi/push thật, cờ mặc định TẮT, chưa wiring server.js).
// Luật đã phán: chấm đỏ mỗi hệ riêng tại cửa hệ, cấm chấm rỗng, Việc tiếp theo
// T0 người thật chờ > T1 thưởng/quà mở được; "Để sau" chỉ hoãn thẻ, không tắt chấm hệ.
// Bao phủ phần adapter/đo còn lại của G05: DD12/DD18/DD20/DD27/DD28/DD89/DD90/DD91/DD228/DD235.
// Fail-closed mọi biên: thiếu/rác/sai cửa/hết hạn/không quyền = 0 chấm + audit droppedByReason.

export const ADAPTER_ENABLED = false; // bật thật cần nối nguồn server từng hệ + merge home + nghiệm nick thật riêng.

export const HOME_ROUTES = Object.freeze({
  lich: "home/lich-diem-danh",
  chieu_thu_mua: "home/chieu-thu-mua",
  nhiem_vu: "home/nhiem-vu",
  hop_qua: "home/hop-qua-online",
  tuan_chu_de: "home/tuan-chu-de",
  thu: "home/hop-thu",
  an: "home/hop-thu/an",
  cong_huan: "home/cong-huan",
  su_ky: "home/su-ky",
  quan_doan: "home/quan-doan",
  ban_be_phong: "home/ban-be-phong-cho",
});

// Màu + hình + nhãn (DD91: dấu không chỉ màu — bỏ màu vẫn phân biệt bằng hình/vị trí/nhãn).
export const SYSTEMS = Object.freeze({
  lich:          { color: "red",    shape: "circle",  label: "Lịch có thưởng nhận được" },
  chieu_thu_mua: { color: "red",    shape: "circle",  label: "Chiếu thư mùa có thưởng" },
  nhiem_vu:      { color: "red",    shape: "circle",  label: "Nhiệm vụ có thưởng" },
  hop_qua:       { color: "red",    shape: "circle",  label: "Hộp quà mở được" },
  tuan_chu_de:   { color: "red",    shape: "circle",  label: "Tuần chủ đề có mốc nhận được" },
  thu:           { color: "red",    shape: "badge",   label: "Thư nhận được ngay" },
  an:            { color: "red",    shape: "circle",  label: "Ấn nhận được" },
  cong_huan:     { color: "yellow", shape: "diamond", label: "Công Huân có thưởng" },
  su_ky:         { color: "yellow", shape: "diamond", label: "Sử Ký có thưởng" },
  quan_doan:     { color: "red",    shape: "circle",  label: "Quân Đoàn có việc xử lý" },
  ban_be_phong:  { color: "red",    shape: "ring",    label: "Có người thật đang chờ" },
});

export const BADGES = Object.freeze({
  ban_be: { label: "Lời mời kết bạn còn hạn" },
  chat:   { label: "Tin nhắn chưa đọc" },
});

const APPROVER_ROLES = new Set(["LEADER", "DEPUTY", "VICE_LEADER", "OFFICER"]);
const FRESH_MS = { ban_be_phong: 120_000, default: 15 * 60_000 }; // DD20: người chờ 120s, thưởng 15ph
const PANEL_HINT_ALLOW = new Set(["CAP_REACHED", "NEVER_ELIGIBLE"]); // DD235 allowlist kín
const MAX_PANEL_HINTS = 14;

const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function drop(audit, reason) { audit[reason] = (audit[reason] || 0) + 1; }

// Kiểm một item nguồn -> true nếu là việc thật xử lý được ngay tại cửa hệ.
function itemOk(systemId, item, ctx, audit) {
  if (!isObj(item)) { drop(audit, "BAD_ITEM"); return false; }
  if (typeof item.id !== "string" || item.id.trim() === "" || item.id !== item.id.trim()) {
    drop(audit, "BAD_ITEM_IDS"); return false;
  }
  if (item.actionableNow !== true) { drop(audit, "NOT_ACTIONABLE_NOW"); return false; }
  if (item.route !== undefined && item.route !== HOME_ROUTES[systemId]) {
    drop(audit, "WRONG_OR_NO_ROUTE"); return false;
  }
  if (isNum(item.expiresAt) && item.expiresAt <= ctx.now) { drop(audit, "EXPIRED"); return false; }
  if (!isNum(item.verifiedAt)) { drop(audit, "NO_VERIFIED_AT"); return false; }
  const fresh = FRESH_MS[systemId] ?? FRESH_MS.default;
  if (ctx.now - item.verifiedAt > fresh || item.verifiedAt - ctx.now > 60_000) {
    drop(audit, "STALE_EVIDENCE"); return false;
  }
  // Luật riêng từng hệ (mapping cụm05, không đổi luật).
  if (item.kind === "guild_donate") { drop(audit, "NEVER_ELIGIBLE"); return false; } // chưa nộp bạc không bao giờ đỏ
  if (item.kind === "guild_application" && !APPROVER_ROLES.has(ctx.role)) {
    drop(audit, "NO_PERMISSION"); return false;
  }
  if (item.kind === "guild_week_quest" && !(isNum(item.target) && item.target > 0)) {
    drop(audit, "BAD_TARGET"); return false;
  }
  if (systemId === "tuan_chu_de" && item.epochActive !== true) { drop(audit, "EPOCH_INACTIVE"); return false; }
  if (systemId === "ban_be_phong") {
    // T0 chỉ người thật chờ: NPC/online đơn thuần/trong trận/chưa delivered đều 0 chấm.
    if (item.isNpc === true || item.isRealPerson !== true) { drop(audit, "NOT_REAL_PERSON"); return false; }
    if (!isNum(item.waitingSince) || item.online !== true || item.inMatch === true || item.delivered !== true) {
      drop(audit, "NOT_WAITING"); return false;
    }
  }
  return true;
}

// DD90 V5: trạng thái đồng bộ — ân hạn 3s, phân nguyên nhân, không hiện chấm trên dữ liệu chưa đồng bộ lâu.
export function syncStateOf(sync, now) {
  if (!isObj(sync) || sync.connected !== true) return { state: "offline", reasonCode: "OFFLINE" };
  const age = isNum(sync.lastSyncAt) ? now - sync.lastSyncAt : Infinity;
  if (age <= 3_000) return { state: "synced", reasonCode: "OK" };
  if (age <= 30_000) return { state: "syncing", reasonCode: "GRACE" };
  return { state: "stale", reasonCode: "STALE" };
}

// DD28/DD228: cổng đo — mặc định TẮT; chỉ thu khi đủ 8 điều kiện + >=18 + trong cửa sổ thử <=30 ngày.
export function measureGate(gate, now) {
  const off = { collect: false, emptyDots: 0 };
  if (!isObj(gate)) return off;
  const conds = Array.isArray(gate.conditions) ? gate.conditions : [];
  if (conds.length !== 8 || !conds.every((c) => c === true)) return off;
  if (gate.ageAtLeast18 !== true) return off;
  if (!isNum(gate.trialStartAt) || now < gate.trialStartAt || now - gate.trialStartAt > 30 * 86_400_000) return off;
  return { collect: true, emptyDots: 0 };
}

// DD89 V2: phân loại kết cục một chấm + ngưỡng treo nguồn (đề xuất, mặc định không tự treo).
export function classifyDotOutcome(o) {
  if (!isObj(o)) return "INCONCLUSIVE";
  if (o.actionableAtShow === true && o.actionableAtOpen === true) return "ACTIONABLE";
  if (o.actionableAtShow === true && o.actionableAtOpen === false && o.raced === true) return "RACE";
  if (o.actionableAtShow === false) return "FALSE";
  return "INCONCLUSIVE";
}
export function wilsonLower(k, n, z = 1.96) {
  if (!isNum(k) || !isNum(n) || n <= 0 || k < 0 || k > n) return 0;
  const p = k / n, d = 1 + (z * z) / n;
  return Math.max(0, (p + (z * z) / (2 * n) - z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / d);
}
export function shouldSuspendSource(stats) {
  // Ngưỡng đề xuất DD89: >=200 ca, >=10 giả, tỉ lệ giả >=2% và cận dưới Wilson >0 — chống treo oan.
  if (!isObj(stats)) return false;
  const { total, falseCount } = stats;
  if (!isNum(total) || !isNum(falseCount)) return false;
  return total >= 200 && falseCount >= 10 && falseCount / total >= 0.02 && wilsonLower(falseCount, total) > 0;
}

// DD27 GT05: sau trận tối đa MỘT gợi ý, 0 chấm đỏ, không FOMO.
export function postMatchSuggestion(candidates) {
  const list = Array.isArray(candidates) ? candidates.filter(isObj) : [];
  const ok = list.find((c) => typeof c.id === "string" && c.id.trim() !== "" && c.actionableNow === true);
  return ok ? { id: ok.id, dot: false, reasonCode: "POST_MATCH_ONE" } : null;
}

/**
 * buildHomeSignals(raw) -> payload client.
 * raw: { now, role, sources:{systemId:{status,items[]}}, badgeCounts:{ban_be,chat},
 *        panelHints:[{source,reason,resetsAt}], snoozeUntil, sync, measureGate,
 *        nearMilestone:{id,progress,starvedSessions} }
 * Invariant cấm rỗng: dot <=> count>0 <=> itemIds thật duy nhất; count === itemIds.length.
 */
export function buildHomeSignals(raw) {
  const audit = {};
  const now = isObj(raw) && isNum(raw.now) ? raw.now : 0;
  const ctx = { now, role: isObj(raw) && typeof raw.role === "string" ? raw.role : "" };
  const sources = isObj(raw) && isObj(raw.sources) ? raw.sources : {};
  const degradedSources = [];

  const systems = Object.keys(SYSTEMS).map((systemId) => {
    const src = sources[systemId];
    let itemIds = [];
    if (src !== undefined) {
      if (!isObj(src) || src.status !== "ok" || !Array.isArray(src.items)) {
        degradedSources.push(systemId); drop(audit, "SOURCE_DEGRADED");
      } else {
        const seen = new Set();
        for (const item of src.items) {
          if (!itemOk(systemId, item, ctx, audit)) continue;
          if (seen.has(item.id)) { drop(audit, "DUPLICATE_ID"); continue; }
          seen.add(item.id); itemIds.push(item.id);
        }
      }
    }
    const meta = SYSTEMS[systemId];
    return {
      systemId, color: meta.color, shape: meta.shape, label: meta.label,
      route: HOME_ROUTES[systemId],
      dot: itemIds.length > 0, count: itemIds.length, itemIds,
    };
  });
  for (const key of Object.keys(sources)) {
    if (!(key in SYSTEMS)) drop(audit, "UNKNOWN_SYSTEM");
  }

  const badgeCounts = isObj(raw) && isObj(raw.badgeCounts) ? raw.badgeCounts : {};
  const badges = Object.keys(BADGES).map((badgeId) => {
    const v = badgeCounts[badgeId];
    const count = Number.isSafeInteger(v) && v > 0 ? v : 0;
    if (v !== undefined && count === 0 && v !== 0) drop(audit, "BAD_BADGE_COUNT");
    return { badgeId, label: BADGES[badgeId].label, count, visible: count > 0 };
  });

  // DD235: panelHints chỉ giải thích, allowlist kín, không sinh chấm/badge/thẻ.
  const rawHints = isObj(raw) && Array.isArray(raw.panelHints) ? raw.panelHints : [];
  const panelHints = [];
  for (const h of rawHints) {
    if (panelHints.length >= MAX_PANEL_HINTS) { drop(audit, "HINT_OVER_CAP"); continue; }
    if (!isObj(h) || !(h.source in SYSTEMS) || !PANEL_HINT_ALLOW.has(h.reason)) {
      drop(audit, "HINT_NOT_ALLOWLISTED"); continue;
    }
    panelHints.push({ source: h.source, reason: h.reason, resetsAt: isNum(h.resetsAt) ? h.resetsAt : null });
  }

  // DD18/DD20 Việc tiếp theo: T0 người thật > T1 thưởng/quà > việc xử được còn lại > T2 gần mốc (không chấm).
  const byId = Object.fromEntries(systems.map((s) => [s.systemId, s]));
  const snoozed = isObj(raw) && isNum(raw.snoozeUntil) && raw.snoozeUntil > now;
  let nextAction = null;
  const t0 = byId.ban_be_phong;
  const t1Ids = ["thu", "an", "hop_qua", "lich", "chieu_thu_mua", "nhiem_vu", "tuan_chu_de"];
  const t1 = t1Ids.map((id) => byId[id]).find((s) => s.dot);
  const rest = byId.quan_doan.dot ? byId.quan_doan : null;
  const pick = t0.dot ? { s: t0, tier: 0, reasonCode: "PERSON_WAITING" }
    : t1 ? { s: t1, tier: 1, reasonCode: "REWARD_CLAIMABLE" }
    : rest ? { s: rest, tier: 1, reasonCode: "ACTIONABLE" } : null;
  if (pick && !snoozed) {
    const totalActionable = systems.reduce((n, s) => n + (s.color === "red" ? s.count : 0), 0);
    nextAction = {
      tier: pick.tier, systemId: pick.s.systemId, route: pick.s.route,
      reasonCode: pick.reasonCode, dot: true,
      extraCount: Math.max(0, totalActionable - 1), // DD89 V3: "+N việc nữa" trung tính, trần một thẻ
    };
  } else if (!pick) {
    // DD90 V4 chống đói T2: gần mốc thật + đói >=K=3 phiên đủ điều kiện -> hiện thẻ, KHÔNG chấm, không vượt T0/T1.
    const nm = isObj(raw) && isObj(raw.nearMilestone) ? raw.nearMilestone : null;
    const p = nm && isObj(nm.progress) ? nm.progress : null;
    const near = p && isNum(p.current) && isNum(p.target) && p.target > 0 &&
      p.current < p.target && (p.current / p.target >= 0.9 || p.target - p.current <= 2);
    if (near && isNum(nm.starvedSessions) && nm.starvedSessions >= 3 && !snoozed &&
        typeof nm.id === "string" && nm.id.trim() !== "") {
      nextAction = { tier: 2, systemId: null, route: "home", reasonCode: "NEAR_MILESTONE", dot: false, extraCount: 0 };
    }
  }

  const sync = syncStateOf(isObj(raw) ? raw.sync : null, now);
  const redDots = systems.filter((s) => s.dot && s.color === "red").length;
  const emptyDots = systems.filter((s) => s.dot !== (s.count > 0) || s.count !== s.itemIds.length).length;
  // DD91 V6 T4 yên: chỉ yên khi đồng bộ + rỗng thật; 0 dấu/0 popup/câu cho phép nghỉ, không FOMO.
  const quiet = sync.state === "synced" && systems.every((s) => !s.dot) && !nextAction &&
    badges.every((b) => !b.visible); // 0 dấu mọi màu, kể cả chấm vàng

  return {
    enabled: ADAPTER_ENABLED,
    generatedAt: now,
    systems, badges, panelHints, nextAction,
    snoozed, // hoãn thẻ không tắt chấm hệ: systems giữ nguyên ở trên
    syncState: sync,
    quiet,
    quietText: quiet ? "Mọi việc đã xong, bạn cứ nghỉ ngơi." : null,
    degradedSources,
    droppedByReason: audit,
    measure: { ...measureGate(isObj(raw) ? raw.measureGate : null, now), emptyDots, redDotCount: redDots },
  };
}

export function assertNoEmptyDots(payload) {
  const bad = [];
  for (const s of payload?.systems ?? []) {
    if (s.dot !== (s.count > 0)) bad.push(`${s.systemId}:dot!=count>0`);
    if (s.count !== s.itemIds.length) bad.push(`${s.systemId}:count!=itemIds`);
    if (new Set(s.itemIds).size !== s.itemIds.length) bad.push(`${s.systemId}:dup`);
    if (s.dot && s.route !== HOME_ROUTES[s.systemId]) bad.push(`${s.systemId}:route`);
    if (s.color === "yellow" && s.systemId !== "cong_huan" && s.systemId !== "su_ky") bad.push(`${s.systemId}:yellow`);
  }
  if (payload?.nextAction?.dot && payload.nextAction.tier > 1) bad.push("nextAction:tier-dot");
  return bad;
}

// DD20 contract GET /next-action (hình dạng phản hồi đề xuất, chưa nối router thật).
export function nextActionResponse(payload) {
  const na = payload?.nextAction ?? null;
  const degraded = payload?.degradedSources ?? [];
  return {
    state: na ? (degraded.length ? "partial" : "ok") : (degraded.length ? "partial" : "empty"),
    primary: na ? { tier: na.tier, systemId: na.systemId, route: na.route, reasonCode: na.reasonCode, extraCount: na.extraCount } : null,
    redDot: na?.dot === true,
    degradedSources: degraded,
    generatedAt: payload?.generatedAt ?? 0,
    cacheTtlSec: 15, minPollIntervalSec: 30,
  };
}
