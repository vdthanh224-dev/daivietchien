// Làn16/20 tăng-tốc23 — G07 còn lại: DD21 DD62 DD70 DD97 DD108 DD114 DD220.
// CANDIDATE DORMANT, cổng TẮT mặc định, chờ phán anti-farm A/B/C.
// Không tự bật phát thật: DEFAULT_CONFIG khóa cứng; mọi dispatch mặc định = 0,
// biên lai hoãn không bị đốt. Fixture bật policy trong test KHÔNG phải phán.
// Kinh tế đã phán giữ nguyên: bỏ trần kiếm tự do (không cap/cắt tổng),
// suất A Top 100 người thật tổng tối đa 14.050 Bạc/tuần.
// Đối soát KHÔNG trần: chỉ kiểm proposed = paid + held, biên lai một lần,
// lệch báo đúng số — không tự trừ/cộng lén, không cắt theo trần ngày/tuần.

export const SUAT_A_TIERS = Object.freeze([
  Object.freeze({ tu: 1, den: 1, silver: 1000 }),
  Object.freeze({ tu: 2, den: 2, silver: 700 }),
  Object.freeze({ tu: 3, den: 3, silver: 500 }),
  Object.freeze({ tu: 4, den: 10, silver: 300 }),
  Object.freeze({ tu: 11, den: 50, silver: 150 }),
  Object.freeze({ tu: 51, den: 100, silver: 75 }),
]);
export const SUAT_A_TOTAL_MAX = 14050;
export const TOP_N = 100;
export const POLICIES = Object.freeze([
  "A_cluster_one_suat", "B_age_activity", "C_review_hold",
]);
export const ENVELOPE_FLAGS = Object.freeze(["shadow", "probe"]);
export const SUSPICIOUS_FLAGS = Object.freeze([
  "win_trade_pair", "alt_cluster_suspect", "afk_farm_suspect",
]);

export const DEFAULT_CONFIG = Object.freeze({
  enabled: false,
  policyId: null,               // chờ phán A/B/C
  humanOnlySourceVerified: false, // DD54 chưa nối nguồn người-thật
  minAccountAgeDays: null,      // B: chờ phán ngưỡng
  minDistinctOpponents: null,   // B: chờ phán ngưỡng
  holdOnSuspicious: true,
});

export function suatA(rank) {
  const t = SUAT_A_TIERS.find((x) => rank >= x.tu && rank <= x.den);
  return t ? t.silver : 0;
}
// DD21/DD114 bỏ trần: thưởng ngoài suất đi qua nguyên vẹn, kể cả rất lớn.
export const passThroughUncapped = (amount) => amount;

const cleanKey = (s) => typeof s === "string" && s.length > 0 && s.trim() === s
  && !/[\p{Cf}\u0000-\u001f\u007f-\u009f]/u.test(s);
const isPlain = (o) => o !== null && typeof o === "object" && !Array.isArray(o);

// ---------- DD97/DD108: biên sản xuất, cờ rác, actor chết, score rác ----------
// Trả {rows, rejected:[{userId,reason}], fatal:null|reason}
// fatal = dữ liệu có thể làm sai suất người khác (cờ rác/trùng xung đột)
//         -> HOLD toàn bộ, không tự đoán.
// rejected = dòng bẩn rõ ràng (NPC/actor chết/score rác/khóa khoảng trắng)
//         -> loại khỏi thang, không trim-gộp thành người thật khác.
export function sanitizeEntries(entries) {
  if (!Array.isArray(entries)) return { rows: [], rejected: [], fatal: "ENTRIES_INVALID" };
  const rows = [], rejected = [];
  for (const e of entries) {
    if (!isPlain(e)) { rejected.push({ userId: null, reason: "ENTRY_NOT_OBJECT" }); continue; }
    // Khóa khoảng trắng: " u1" KHÔNG được trim thành "u1" (mạo danh/gộp oan).
    if (!cleanKey(e.userId) || /^(bot_|ai_)/i.test(e.userId)) {
      rejected.push({ userId: typeof e.userId === "string" ? e.userId : null, reason: "USER_ID_DIRTY" }); continue;
    }
    if (["isAI", "is_npc", "actorAlive", "verifiedHuman"].some(
      (k) => e[k] !== undefined && typeof e[k] !== "boolean")) {
      return { rows: [], rejected, fatal: "FLAG_VALUE_NOT_BOOLEAN" }; // DD97
    }
    if (e.actor_kind !== "human" || e.isAI === true || e.is_npc === true) {
      rejected.push({ userId: e.userId, reason: "NOT_HUMAN" }); continue;
    }
    if (e.actorAlive === false || e.status === "dead" || e.status === "deleted") {
      rejected.push({ userId: e.userId, reason: "ACTOR_DEAD" }); continue;
    }
    if (typeof e.points !== "number" || !Number.isFinite(e.points) || e.points < 0
      || e.points > Number.MAX_SAFE_INTEGER
      || (e.wins !== undefined && (!Number.isSafeInteger(e.wins) || e.wins < 0))
      || (e.reachedAt !== undefined && (typeof e.reachedAt !== "number"
          || !Number.isFinite(e.reachedAt) || e.reachedAt < 0))) {
      rejected.push({ userId: e.userId, reason: "SCORE_GARBAGE" }); continue;
    }
    // DD97 cờ rác: cờ nghi ngờ phải là mảng cờ đã biết; rác -> fatal HOLD,
    // không nuốt im lặng (nuốt = alt farm qua mặt) cũng không tự bịa nghi ngờ.
    if (e.suspiciousFlags !== undefined
      && (!Array.isArray(e.suspiciousFlags)
        || e.suspiciousFlags.some((f) => !SUSPICIOUS_FLAGS.includes(f)))) {
      return { rows: [], rejected, fatal: "SUSPICIOUS_FLAGS_GARBAGE" };
    }
    // DD220 trường hoãn DD117: giữ nguyên, rác -> fatal (không mất dấu hoãn).
    if (e.deferredUntilWeek !== undefined && e.deferredUntilWeek !== null
      && !cleanKey(e.deferredUntilWeek)) {
      return { rows: [], rejected, fatal: "DEFERRED_FIELD_GARBAGE" };
    }
    rows.push({ ...e, suspiciousFlags: [...(e.suspiciousFlags ?? [])] });
  }
  // DD220 hợp nhất/bỏ bản sao DD108: bản sao GIỐNG hệt vân tay -> gộp 1,
  // hợp cờ nghi ngờ + trường hoãn; bản sao XUNG ĐỘT điểm/cụm -> fatal HOLD.
  const byId = new Map();
  for (const r of rows) {
    const cu = byId.get(r.userId);
    if (!cu) { byId.set(r.userId, r); continue; }
    const fp = (x) => [x.points, x.wins ?? 0, x.identityClusterId ?? "",
      x.verifiedHuman === true].join("|");
    if (fp(cu) !== fp(r)) return { rows: [], rejected, fatal: "DUPLICATE_CONFLICT" };
    cu.suspiciousFlags = [...new Set([...cu.suspiciousFlags, ...r.suspiciousFlags])];
    cu.deferredUntilWeek = cu.deferredUntilWeek ?? r.deferredUntilWeek ?? null;
    cu.reachedAt = Math.min(cu.reachedAt ?? Infinity, r.reachedAt ?? Infinity);
    if (cu.reachedAt === Infinity) delete cu.reachedAt;
  }
  return { rows: [...byId.values()], rejected, fatal: null };
}

export function validateEnvelope(env) {
  if (!isPlain(env) || !cleanKey(env.weekKey) || !Array.isArray(env.entries)) {
    return { ok: false, reason: "ENVELOPE_INVALID" };
  }
  if (env.flags !== undefined
    && (!Array.isArray(env.flags) || env.flags.some((f) => !ENVELOPE_FLAGS.includes(f)))) {
    return { ok: false, reason: "ENVELOPE_FLAGS_GARBAGE" }; // DD97
  }
  return { ok: true, weekKey: env.weekKey, flags: [...(env.flags ?? [])] };
}

const sortRows = (rows) => [...rows].sort((a, b) =>
  b.points - a.points || (b.wins || 0) - (a.wins || 0)
  || ((a.reachedAt ?? Infinity) - (b.reachedAt ?? Infinity))
  || a.userId.localeCompare(b.userId));
const proposedOf = (rows) => sortRows(rows).slice(0, TOP_N)
  .map((r, i) => ({ userId: r.userId, proposedRank: i + 1, proposedSilver: suatA(i + 1) }));

function holdAll(reason, rows, extra = {}) {
  const held = proposedOf(rows).map((h) => ({ ...h, holdReason: reason }));
  return {
    decision: "HOLD", reason, payout: [], held,
    totalProposed: held.reduce((s, h) => s + h.proposedSilver, 0),
    totalPaid: 0, totalHeld: held.reduce((s, h) => s + h.proposedSilver, 0),
    burnReceipt: false, capApplied: false, ...extra,
  };
}

// ---------- DD70 cưỡng chế cổng phát + probe ----------
export function probeGate(config = DEFAULT_CONFIG) {
  if (!isPlain(config)) config = DEFAULT_CONFIG;
  const dispatchAllowed = config.enabled === true
    && POLICIES.includes(config.policyId)
    && config.humanOnlySourceVerified === true
    && (config.policyId !== "B_age_activity"
      || (typeof config.minAccountAgeDays === "number" && config.minAccountAgeDays >= 0
        && typeof config.minDistinctOpponents === "number" && config.minDistinctOpponents >= 0));
  return {
    enabled: config.enabled === true, policyId: config.policyId ?? null,
    humanOnlySourceVerified: config.humanOnlySourceVerified === true,
    dispatchAllowed, capApplied: false,
    dormant: !dispatchAllowed,
  };
}

export function evaluateMeritPayout({ envelope, entries, config = DEFAULT_CONFIG } = {}) {
  if (!isPlain(config)) config = DEFAULT_CONFIG;
  let weekKey = null;
  if (envelope !== undefined) {
    const v = validateEnvelope(envelope);
    if (!v.ok) return holdAll(v.reason, [], { weekKey: null, rejected: [] });
    weekKey = v.weekKey; entries = envelope.entries;
  }
  const { rows, rejected, fatal } = sanitizeEntries(entries);
  if (fatal) return holdAll(fatal, rows, { weekKey, rejected });
  const base = { weekKey, rejected, rejectedCount: rejected.length };

  if (config.enabled !== true) return holdAll("GATE_OFF_NOT_APPROVED", rows, base);
  if (!POLICIES.includes(config.policyId)) return holdAll("POLICY_NOT_APPROVED", rows, base);
  if (config.humanOnlySourceVerified !== true) return holdAll("HUMAN_SOURCE_UNVERIFIED", rows, base);
  if (config.policyId === "B_age_activity" && !probeGate(config).dispatchAllowed) {
    return holdAll("THRESHOLDS_NOT_APPROVED", rows, base);
  }

  const held = [];
  let eligible = sortRows(rows);
  // Trường hoãn DD117 còn hiệu lực trong tuần này -> giữ suất, không phát,
  // không đôn thay (suất đã gắn người/tuần), bất kể policy.
  const deferred = eligible.filter((r) => r.deferredUntilWeek && weekKey
    && r.deferredUntilWeek >= weekKey);
  if (deferred.length) {
    const dIds = new Set(deferred.map((r) => r.userId));
    const proposed = proposedOf(eligible);
    eligible = eligible.filter((r) => !dIds.has(r.userId));
    for (const p of proposed) if (dIds.has(p.userId)) {
      held.push({ ...p, holdReason: "DEFERRED_DD117" });
    }
    // Người hoãn ngoài Top100 không giữ suất; người trong Top100 giữ đúng hạng
    // đề xuất, phần còn lại xếp lại từ đầu thang trừ các hạng đã giữ.
    const keptRanks = new Set(held.map((h) => h.proposedRank));
    const freeRanks = Array.from({ length: TOP_N }, (_, i) => i + 1)
      .filter((r) => !keptRanks.has(r));
    eligible = applyPolicy(eligible, held, config);
    return finishPayout(eligible, freeRanks, held, config, base);
  }
  eligible = applyPolicy(eligible, held, config);
  return finishPayout(eligible,
    Array.from({ length: TOP_N }, (_, i) => i + 1), held, config, base);
}

function applyPolicy(eligible, held, config) {
  if (config.policyId === "A_cluster_one_suat") {
    const kept = new Set();
    eligible = eligible.filter((r) => {
      if (r.verifiedHuman !== true || !cleanKey(r.identityClusterId)) {
        held.push({ userId: r.userId, holdReason: "UNVERIFIED_IDENTITY" }); return false;
      }
      if (kept.has(r.identityClusterId)) {
        held.push({ userId: r.userId, holdReason: "ALT_ACCOUNT_SAME_CLUSTER" }); return false;
      }
      kept.add(r.identityClusterId); return true;
    });
  } else if (config.policyId === "B_age_activity") {
    eligible = eligible.filter((r) => {
      const ok = typeof r.accountAgeDays === "number" && r.accountAgeDays >= config.minAccountAgeDays
        && typeof r.distinctOpponentCount === "number"
        && r.distinctOpponentCount >= config.minDistinctOpponents;
      if (!ok) held.push({ userId: r.userId, holdReason: "AGE_OR_ACTIVITY_BELOW_THRESHOLD" });
      return ok;
    });
  }
  return eligible;
}

function finishPayout(eligible, freeRanks, held, config, base) {
  const payout = [];
  eligible.slice(0, freeRanks.length).forEach((r, i) => {
    const rank = freeRanks[i];
    if (config.policyId === "C_review_hold" && r.suspiciousFlags.length > 0
      && config.holdOnSuspicious === true) {
      held.push({ userId: r.userId, proposedRank: rank, proposedSilver: suatA(rank),
        holdReason: "SUSPICIOUS_REVIEW", flags: [...r.suspiciousFlags] });
      return;
    }
    payout.push({ userId: r.userId, rank, silver: suatA(rank) });
  });
  const totalPaid = payout.reduce((s, p) => s + p.silver, 0);
  const totalHeldSilver = held.reduce((s, h) => s + (h.proposedSilver || 0), 0);
  return {
    decision: "PAY", reason: config.policyId, payout, held,
    totalProposed: totalPaid + totalHeldSilver,
    totalPaid, totalHeld: totalHeldSilver,
    burnReceipt: payout.length > 0, capApplied: false, ...base,
  };
}

// ---------- DD21 một sổ + DD114 đối soát không trần ----------
export class OneLedger {
  constructor() { this.entries = []; this.byReceipt = new Map(); }
  append({ receipt, currency, delta }) { // delta: số nguyên (âm = trừ), KHÔNG trần
    if (!cleanKey(receipt) || !cleanKey(currency)
      || typeof delta !== "bigint" && !Number.isSafeInteger(delta)) {
      return { ok: false, error: "LEDGER_ENTRY_INVALID" };
    }
    const d = BigInt(delta), fp = `${currency}|${d}`;
    const cu = this.byReceipt.get(receipt);
    if (cu !== undefined) {
      return cu === fp ? { ok: true, duplicate: true, applied: 0n }
        : { ok: false, error: "RECEIPT_CONFLICT" };
    }
    this.byReceipt.set(receipt, fp);
    this.entries.push({ receipt, currency, delta: d });
    return { ok: true, duplicate: false, applied: d };
  }
  balance(currency, opening = 0n) {
    return BigInt(opening) + this.entries
      .filter((e) => e.currency === currency).reduce((s, e) => s + e.delta, 0n);
  }
  // Đối soát: mở + Σdelta = đóng khai báo? Lệch báo đúng diff, không sửa lén,
  // không cắt trần dù số vượt mọi ngưỡng cũ.
  reconcile(currency, opening, declaredClosing) {
    const toBig = (v) => typeof v === "bigint" ? v
      : Number.isSafeInteger(v) ? BigInt(v)
      : typeof v === "string" && /^-?\d+$/.test(v) ? BigInt(v) : null;
    if (!cleanKey(currency) || toBig(opening) === null || toBig(declaredClosing) === null) {
      return { ok: false, error: "RECONCILE_INPUT_INVALID", currency: currency ?? null,
        closing: null, diff: null, capApplied: false };
    }
    opening = toBig(opening); declaredClosing = toBig(declaredClosing);
    const closing = this.balance(currency, opening);
    const diff = closing - BigInt(declaredClosing);
    return { ok: diff === 0n, currency, closing: closing.toString(),
      diff: diff.toString(), capApplied: false };
  }
  snapshot() {
    return { version: 1, entries: this.entries.map((e) =>
      ({ receipt: e.receipt, currency: e.currency, delta: e.delta.toString() })) };
  }
  static restore(snap) {
    if (!isPlain(snap) || snap.version !== 1 || !Array.isArray(snap.entries)) return null;
    const l = new OneLedger();
    for (const e of snap.entries) {
      if (!isPlain(e) || typeof e.delta !== "string" || !/^-?\d+$/.test(e.delta)) return null;
      const r = l.append({ receipt: e.receipt, currency: e.currency, delta: BigInt(e.delta) });
      if (!r.ok || r.duplicate) return null; // snapshot trùng/rác = fail-closed
    }
    return l;
  }
}

// DD114: kiểm kết quả cổng trước khi ghi sổ — hạng duy nhất, Bạc đúng thang,
// proposed = paid + held, HOLD thì paid=0 + không đốt biên lai, không trần.
export function reconcileGateResult(result) {
  const errors = [];
  if (!isPlain(result)) return { ok: false, errors: ["RESULT_INVALID"], capApplied: false };
  if (result.capApplied !== false) errors.push("CAP_APPLIED_FORBIDDEN");
  if (!["PAY", "HOLD"].includes(result.decision)) errors.push("DECISION_INVALID");
  if (![result.totalPaid, result.totalHeld, result.totalProposed]
    .every((n) => Number.isSafeInteger(n) && n >= 0)) errors.push("TOTALS_INVALID");
  const payout = Array.isArray(result.payout) ? result.payout : null;
  const held = Array.isArray(result.held) ? result.held : null;
  if (!payout || !held) errors.push("PAYOUT_OR_HELD_INVALID");
  else {
    const ids = new Set(), ranks = new Set();
    for (const p of payout) {
      if (!cleanKey(p.userId) || ids.has(p.userId)) errors.push("PAYOUT_USER_DUP_OR_DIRTY");
      if (!Number.isSafeInteger(p.rank) || p.rank < 1 || p.rank > TOP_N || ranks.has(p.rank)) {
        errors.push("PAYOUT_RANK_INVALID");
      }
      if (p.silver !== suatA(p.rank)) errors.push("PAYOUT_SILVER_OFF_SCALE");
      ids.add(p.userId); ranks.add(p.rank);
    }
    for (const h of held) {
      if (!isPlain(h) || !cleanKey(h.userId) || ids.has(h.userId)) {
        errors.push("HELD_USER_DUP_OR_DIRTY");
      }
      if (h?.proposedSilver !== undefined
        && (!Number.isSafeInteger(h.proposedSilver) || h.proposedSilver < 0)) {
        errors.push("HELD_SILVER_INVALID");
      }
      if (h?.proposedRank !== undefined
        && (!Number.isSafeInteger(h.proposedRank) || h.proposedRank < 1
          || h.proposedRank > TOP_N || ranks.has(h.proposedRank))) {
        errors.push("HELD_RANK_INVALID");
      }
      if (isPlain(h)) { ids.add(h.userId); if (h.proposedRank) ranks.add(h.proposedRank); }
    }
    const paid = payout.reduce((s, p) => s + (p.silver || 0), 0);
    const heldSilver = held.reduce((s, h) => s + (h.proposedSilver || 0), 0);
    if (paid !== result.totalPaid) errors.push("TOTAL_PAID_MISMATCH");
    if (heldSilver !== result.totalHeld) errors.push("TOTAL_HELD_MISMATCH");
    if (result.totalProposed !== paid + heldSilver) errors.push("PROPOSED_NE_PAID_PLUS_HELD");
    if (result.decision === "HOLD" && (payout.length || result.burnReceipt !== false)) {
      errors.push("HOLD_MUST_NOT_PAY_OR_BURN");
    }
    if (result.decision === "PAY" && payout.length && result.burnReceipt !== true) {
      errors.push("PAY_MUST_BURN_RECEIPT_ONCE");
    }
  }
  return { ok: errors.length === 0, errors: [...new Set(errors)], capApplied: false };
}

// ---------- DD62 hàng đợi bền / biên lai bù hoãn ----------
export class DeferredPayoutQueue {
  constructor() { this.items = new Map(); } // receipt -> item
  enqueue(result, weekKey) {
    if (!cleanKey(weekKey) || !reconcileGateResult(result).ok) {
      return { ok: false, error: "ENQUEUE_INVALID" };
    }
    const planned = [...result.payout.map((p) => [p.userId, p.silver, "QUEUED"]),
      ...result.held.filter((h) => h.proposedSilver > 0)
        .map((h) => [h.userId, h.proposedSilver, "HELD"])];
    for (const [userId, silver] of planned) {
      const cu = this.items.get(`merit:${weekKey}:${userId}`);
      if (cu && cu.silver !== silver) return { ok: false, error: "RECEIPT_CONFLICT" };
    }
    let added = 0, duplicate = 0;
    const put = (userId, silver, status) => {
      const receipt = `merit:${weekKey}:${userId}`;
      const fp = `${silver}|${status === "PAID" ? "PAID" : "PENDING"}`;
      const cu = this.items.get(receipt);
      if (cu) {
        if (cu.silver !== silver) return "RECEIPT_CONFLICT";
        duplicate++; return null;
      }
      this.items.set(receipt, { receipt, weekKey, userId, silver, status });
      added++; return null;
    };
    for (const p of result.payout) {
      const err = put(p.userId, p.silver, "QUEUED"); if (err) return { ok: false, error: err };
    }
    for (const h of result.held) {
      if (h.proposedSilver > 0) {
        const err = put(h.userId, h.proposedSilver, "HELD"); if (err) return { ok: false, error: err };
      }
    }
    return { ok: true, added, duplicate, burnReceipt: false };
  }
  // Dispatch thật chỉ khi probe cho phép; mặc định dormant -> phát 0,
  // hàng giữ nguyên chờ phán, không mất suất, không đốt biên lai.
  dispatch(config = DEFAULT_CONFIG) {
    if (!probeGate(config).dispatchAllowed) {
      return { dispatched: [], totalDispatched: 0, reason: "GATE_DORMANT",
        pending: [...this.items.values()].filter((i) => i.status !== "PAID").length };
    }
    const dispatched = [];
    for (const i of this.items.values()) {
      if (i.status === "QUEUED") { i.status = "PAID"; dispatched.push({ ...i }); }
    }
    return { dispatched,
      totalDispatched: dispatched.reduce((s, i) => s + i.silver, 0),
      reason: config.policyId,
      pending: [...this.items.values()].filter((i) => i.status !== "PAID").length };
  }
  snapshot() { return { version: 1, items: [...this.items.values()].map((i) => ({ ...i })) }; }
  static restore(snap) {
    if (!isPlain(snap) || snap.version !== 1 || !Array.isArray(snap.items)) return null;
    const q = new DeferredPayoutQueue();
    for (const i of snap.items) {
      if (!isPlain(i) || !cleanKey(i.receipt) || !cleanKey(i.weekKey)
        || !cleanKey(i.userId) || i.receipt !== `merit:${i.weekKey}:${i.userId}`
        || !Number.isSafeInteger(i.silver) || i.silver <= 0
        || !["QUEUED", "HELD", "PAID"].includes(i.status)
        || q.items.has(i.receipt)) return null;
      q.items.set(i.receipt, { ...i });
    }
    return q;
  }
}
