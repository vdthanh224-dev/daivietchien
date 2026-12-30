// G09 lan05 staging — pendingPromptAnswers cho 3 khoa hoi nguoi choi:
// DD47_HOA_LU_KE (co the nhan thay), DD47_THAI_PHO_TRIEU (co the bo 1 la
// hoi nguoi nhieu linh nhat), DD47_DAP_TRIEU_NGUYEN (chon dich/dong minh).
// Lop nay chi phat prompt + tieu thu cau tra loi DUNG 1 LAN qua promptContract
// v2 (nonce/han/dung nguoi/tombstone chong replay), roi de ban ghi vao
// state.pendingPromptAnswers cho lop hieu ung rut 1 lan. KHONG thi hanh hieu
// ung, KHONG doi so can bang. Mac dinh CO TAT + allowlist RONG: chua mo khoa
// nao that; chi bat trong test. Het han/khong tra loi = skip/timeout (phan
// DD187/DD195/DD202). Han ttlMs chua chot mac dinh -> caller engine phai
// truyen tuong minh, thieu thi fail-closed (khong tu phan han).
import {
  issuePrompt, consumePromptAnswer, expirePrompts, cancelPrompt,
  publicPromptFor, promptContractEnabled,
} from "./promptContract.js";

export const PENDING_PROMPT_SPECS = Object.freeze({
  DD47_HOA_LU_KE: Object.freeze({ skillCode: "HOA_LU_KE", heroId: 31, skillSlot: 2, promptKind: "hoa_lu_ke", allowSkip: true }),
  DD47_THAI_PHO_TRIEU: Object.freeze({ skillCode: "THAI_PHO_TRIEU", heroId: 38, skillSlot: 2, promptKind: "thai_pho_trieu", allowSkip: true }),
  DD47_DAP_TRIEU_NGUYEN: Object.freeze({ skillCode: "DAP_TRIEU_NGUYEN", heroId: 69, skillSlot: 2, promptKind: "dap_trieu_nguyen", allowSkip: true }),
});
const KEYS = Object.freeze(Object.keys(PENDING_PROMPT_SPECS));

let enabled = false;
let allowlist = new Set();
export function configurePendingPromptFromEnv(env = {}) {
  const v = String(env?.G09_PENDING_PROMPT_ENABLED ?? "").trim().toLowerCase();
  enabled = ["1", "true", "on", "yes"].includes(v); // rac/thieu = tat
  const raw = String(env?.G09_PENDING_PROMPT_ALLOWLIST ?? "");
  allowlist = new Set(raw.split(",").map((s) => s.trim()).filter((s) => KEYS.includes(s)));
  if (!enabled) allowlist = new Set();
  return { enabled, allowlist: [...allowlist] };
}
export function pendingPromptGate() { return { enabled, allowlist: [...allowlist].sort() }; }
// Chi dung trong test staging.
export function _setPendingPromptGateForTest(on, keys = []) {
  enabled = on === true;
  allowlist = new Set(enabled ? keys.filter((k) => KEYS.includes(k)) : []);
  return pendingPromptGate();
}

const fail = (code, extra = {}) => ({ ok: false, code, thiHanhHieuUng: false, dotBien: false, ...extra });
const isInt = (v) => Number.isInteger(v);
const isSeat = (v) => isInt(v) && v > 0;
function strictKeys(obj, allowed) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
  return Object.keys(obj).every((k) => allowed.includes(k));
}
function serverCtx(opts) {
  const c = opts?.serverContext;
  return c && typeof c === "object" && c.nguon === "engine" && strictKeys(c, ["nguon"]) ? c : null;
}
function stores(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) return null;
  if (!Array.isArray(state.pendingPromptAnswers)) state.pendingPromptAnswers = [];
  if (!state._pendingPromptMeta || typeof state._pendingPromptMeta !== "object") state._pendingPromptMeta = {};
  if (!state._pendingPromptIdem || typeof state._pendingPromptIdem !== "object") state._pendingPromptIdem = {};
  if (!Array.isArray(state._promptAnswerDrained)) state._promptAnswerDrained = [];
  return state;
}
// Snapshot nguoi choi do ENGINE cap: [{seat,team,alive,coLaTay?,soBinhLinh?}]
function playersOf(ctx) {
  const ps = ctx?.players;
  if (!Array.isArray(ps) || ps.length < 2 || ps.length > 16) return null;
  const seen = new Set();
  for (const p of ps) {
    if (!p || !isSeat(p.seat) || seen.has(p.seat) || typeof p.alive !== "boolean"
        || !(isInt(p.team) || (typeof p.team === "string" && p.team))) return null;
    seen.add(p.seat);
  }
  return ps;
}
const bySeat = (ps, seat) => ps.find((p) => p.seat === seat) ?? null;
const relation = (a, b) => (a.seat === b.seat ? "ban-than" : String(a.team) === String(b.team) ? "dong-minh-khac" : "dich");

function gate(key) {
  if (!KEYS.includes(key)) return fail("KHOA_PROMPT_LA");
  if (!enabled || !allowlist.has(key)) return fail("NHUONG_LEGACY", { key });
  if (!promptContractEnabled()) return fail("PROMPT_CONTRACT_TAT", { key });
  return null;
}

// Phat prompt. ctx (engine cap, khong nhan tu client): ownerSeat, skillSlot
// 1|2, ttlMs tuong minh, players, + truong rieng tung khoa. idempotencyKey
// (id su kien engine) bat buoc: phat lai cung khoa+cung noi dung -> tra
// promptId cu, khong phat trung; cung khoa khac noi dung -> xung dot.
export function issuePendingPrompt(state, key, ctx = {}, opts = {}) {
  const g = gate(key); if (g) return g;
  if (!stores(state)) return fail("STATE_KHONG_HOP_LE");
  if (!serverCtx(opts)) return fail("THIEU_SERVER_CONTEXT");
  const spec = PENDING_PROMPT_SPECS[key];
  const allowed = ["ownerSeat", "ownerHeroId", "skillSlot", "ttlMs", "players", "idempotencyKey", "quanHeDaBiet",
    "nguoiDuocNhanThaySeat", "keTanCongSeat", "mucTieuSeat", "luotSeat",
    "soLanDaDungTrongVong", "laTrenTayChu"];
  if (!strictKeys(ctx, allowed)) return fail("TRUONG_LA_CTX");
  if (!isSeat(ctx.ownerSeat) || ![1, 2].includes(ctx.skillSlot)) return fail("OWNER_SLOT_KHONG_HOP_LE");
  // Lan03 DD47/DD202: neo dung tuong + dung slot chuan (ca 3 khoa slot2 theo
  // skill100); engine phai cap ownerHeroId, thieu/sai -> fail-closed.
  if (ctx.ownerHeroId !== spec.heroId) return fail("SAI_TUONG_CHU_PROMPT", { key });
  if (ctx.skillSlot !== spec.skillSlot) return fail("SAI_SLOT_KHOA_PROMPT", { key });
  if (!isInt(ctx.ttlMs) || ctx.ttlMs <= 0) return fail("CHUA_CHOT_HAN");
  const idem = String(ctx.idempotencyKey ?? "");
  if (!idem || idem.length > 128) return fail("THIEU_IDEMPOTENCY_KEY");
  const ps = playersOf(ctx); if (!ps) return fail("SNAPSHOT_NGUOI_RAC");
  const owner = bySeat(ps, ctx.ownerSeat);
  if (!owner || !owner.alive) return fail("CHU_PROMPT_KHONG_SONG");

  let answerSpec, display, meta;
  if (key === "DD47_HOA_LU_KE") {
    const prot = bySeat(ps, ctx.nguoiDuocNhanThaySeat);
    const atk = bySeat(ps, ctx.keTanCongSeat);
    if (!prot?.alive || !atk?.alive) return fail("THIEU_NGUOI_HOA_LU_KE");
    if (prot.seat === owner.seat || atk.seat === owner.seat || atk.seat === prot.seat) {
      return fail("SAI_PHIA_HOA_LU_KE"); // khong nhan thay ban than, 3 nguoi khac nhau
    }
    // Khong khoa doi (toan-bo): duoc nhan thay ca dich/dong minh theo phan.
    answerSpec = { allowedChoiceIds: ["nhan_thay"] };
    display = { skillName: "Hoa Lư Kế", nguoiDuocNhanThaySeat: prot.seat, keTanCongSeat: atk.seat };
    meta = { nguoiDuocNhanThaySeat: prot.seat, keTanCongSeat: atk.seat,
      phiaNguoiDuocNhanThay: relation(owner, prot) };
  } else if (key === "DD47_THAI_PHO_TRIEU") {
    const target = bySeat(ps, ctx.mucTieuSeat);
    if (!target?.alive) return fail("THIEU_MUC_TIEU_THAI_PHO");
    if (ctx.luotSeat !== target.seat) return fail("MUC_TIEU_KHONG_PHAI_DAU_LUOT");
    if (!ps.every((p) => !p.alive || (isInt(p.soBinhLinh) && p.soBinhLinh >= 0))) {
      return fail("THIEU_DU_LIEU_BINH_LINH");
    }
    const max = Math.max(...ps.filter((p) => p.alive).map((p) => p.soBinhLinh));
    if (target.soBinhLinh !== max) return fail("MUC_TIEU_KHONG_NHIEU_LINH_NHAT"); // ke ca dich, khong ne
    if (!isInt(ctx.soLanDaDungTrongVong) || ctx.soLanDaDungTrongVong < 0) return fail("THIEU_SO_LAN_DA_DUNG");
    if (ctx.soLanDaDungTrongVong >= 2) return fail("HET_LAN_TRONG_VONG");
    const hand = ctx.laTrenTayChu;
    if (!Array.isArray(hand) || !hand.length || new Set(hand).size !== hand.length
        || !hand.every((c) => typeof c === "string" && c)) return fail("THIEU_LA_TREN_TAY_CHU");
    answerSpec = { allowedCardIds: [...hand], minCards: 1, maxCards: 1 };
    display = { skillName: "Thái Phó Triều", mucTieuSeat: target.seat,
      cardOptions: hand.map((id) => ({ id })) };
    meta = { mucTieuSeat: target.seat, phiaMucTieu: relation(owner, target),
      soLanDaDungTrongVong: ctx.soLanDaDungTrongVong };
  } else { // DD47_DAP_TRIEU_NGUYEN: chon phia + nguoi dau dung phia, moi lan
    // Display liet ke ghe theo phia: chi phat khi engine khang dinh snapshot
    // team la quan he DA BIET (khong phai vai an Vuong Trieu chua lo), tranh
    // lo dong minh/dich that. Chua khang dinh -> fail-closed cho phan.
    if (ctx.quanHeDaBiet !== true) return fail("CHO_PHAN_QUAN_HE_DA_BIET", { key });
    if (!isInt(ctx.soLanDaDungTrongVong) || ctx.soLanDaDungTrongVong < 0) return fail("THIEU_SO_LAN_DA_DUNG");
    if (ctx.soLanDaDungTrongVong >= 1) return fail("HET_LAN_TRONG_VONG");
    const hand = ctx.laTrenTayChu;
    if (!Array.isArray(hand) || !hand.length || new Set(hand).size !== hand.length
        || !hand.every((c) => typeof c === "string" && c)) return fail("THIEU_LA_TREN_TAY_CHU");
    const bySide = { dich: [], "dong-minh-khac": [] };
    for (const p of ps) {
      if (!p.alive || p.seat === owner.seat) continue;
      if (typeof p.coLaTay !== "boolean") return fail("THIEU_DU_LIEU_LA_TAY");
      if (p.coLaTay) bySide[relation(owner, p)].push(p.seat);
    }
    if (!bySide.dich.length && !bySide["dong-minh-khac"].length) return fail("KHONG_CO_NGUOI_DAU");
    const sides = Object.keys(bySide).filter((s) => bySide[s].length);
    answerSpec = { allowedSides: sides,
      allowedTargetSeats: [...bySide.dich, ...bySide["dong-minh-khac"]],
      allowedCardIds: [...hand], minCards: 1, maxCards: 1 };
    display = { skillName: "Đáp Triều Nguyên", nguoiDauTheoPhia: bySide,
      cardOptions: hand.map((id) => ({ id })) };
    meta = { nguoiDauTheoPhia: bySide, soLanDaDungTrongVong: ctx.soLanDaDungTrongVong };
  }

  const fingerprint = JSON.stringify({ key, ownerSeat: ctx.ownerSeat, ownerHeroId: ctx.ownerHeroId, skillSlot: ctx.skillSlot, quanHeDaBiet: ctx.quanHeDaBiet === true, meta });
  const prev = state._pendingPromptIdem[idem];
  if (prev) {
    if (prev.fingerprint !== fingerprint) return fail("IDEMPOTENCY_XUNG_DOT");
    return { ok: true, promptId: prev.promptId, idempotent: true, thiHanhHieuUng: false };
  }
  const issued = issuePrompt(state, {
    ownerSeat: ctx.ownerSeat, skillCode: spec.skillCode, heroId: spec.heroId,
    skillSlot: ctx.skillSlot, promptKind: spec.promptKind,
    allowSkip: spec.allowSkip, ttlMs: ctx.ttlMs, display, answerSpec,
  }, opts);
  if (!issued.ok) return fail(issued.code, { key });
  state._pendingPromptMeta[issued.promptId] = { key, ...meta };
  state._pendingPromptIdem[idem] = { promptId: issued.promptId, fingerprint };
  return { ok: true, promptId: issued.promptId, queued: issued.queued, idempotent: false, thiHanhHieuUng: false };
}

export function publicPendingPromptFor(state, seat, nowMs = Date.now()) {
  if (!enabled) return null;
  return publicPromptFor(state, seat, nowMs);
}

function enrich(state, record) {
  const meta = state._pendingPromptMeta[record.promptId] ?? {};
  const { key, ...rest } = meta;
  Object.assign(record, { key: key ?? null, ...rest,
    tonLan: record.choice === "accept", // bo qua/het han khong dung lan
    thiHanhHieuUng: false });
  delete state._pendingPromptMeta[record.promptId];
  return record;
}

// Tieu thu cau tra loi: kiem cap phia-muc tieu (Dap Trieu) TRUOC khi tieu
// thu de cau sai khong mat prompt; con lai promptContract kiem dung nguoi/
// nonce/han/replay. Tra loi tre: ghi skip/timeout dung 1 ban ghi (idempotent
// nho tombstone, goi lai chi nhan PROMPT_DA_TIEU_THU).
export function consumePendingPromptAnswer(state, seat, payload = {}, opts = {}) {
  if (!enabled) return fail("NHUONG_LEGACY");
  if (!stores(state)) return fail("STATE_KHONG_HOP_LE");
  const head = Array.isArray(state._promptQueue) ? state._promptQueue[0] : null;
  const meta = head && payload?.promptId === head.promptId
    ? state._pendingPromptMeta[head.promptId] : null;
  // Allowlist bi rut sau khi phat: accept khong duoc tao ban ghi hieu ung.
  if (meta && payload.choice === "accept" && !allowlist.has(meta.key)) {
    return fail("NHUONG_LEGACY", { key: meta.key });
  }
  if (meta?.key === "DD47_DAP_TRIEU_NGUYEN" && payload.choice === "accept") {
    const seats = meta.nguoiDauTheoPhia?.[payload.phiaChon];
    if (!Array.isArray(seats) || !seats.includes(payload.targetSeat)) {
      return fail("SAI_PHIA_DA_CHON"); // khong tieu thu, khong hieu ung
    }
  }
  const r = consumePromptAnswer(state, seat, payload, opts);
  if (r.ok) {
    enrich(state, r.answer); // ban ghi da nam trong pendingPromptAnswers
    return { ok: true, answer: Object.freeze({ ...r.answer }), thiHanhHieuUng: false };
  }
  if (r.code === "PROMPT_HET_HAN" && r.expired) {
    const record = { promptId: r.promptId, ownerSeat: r.ownerSeat, skillCode: r.skillCode,
      choice: "skip", reason: "timeout", consumedAtMs: opts.nowMs ?? Date.now() };
    state.pendingPromptAnswers.push(record);
    enrich(state, record);
    return fail("PROMPT_HET_HAN", { expired: true, answer: Object.freeze({ ...record }) });
  }
  return fail(r.code);
}

// Quet het han phia server (mat ket noi): moi prompt dung 1 ban ghi
// skip/timeout, quet lai khong lap.
export function expirePendingPrompts(state, opts = {}) {
  if (!enabled || !stores(state)) return [];
  return expirePrompts(state, opts).map((rec) => Object.freeze({ ...enrich(state, rec) }));
}

export function cancelPendingPrompt(state, promptId, reasonText, opts = {}) {
  if (!enabled || !stores(state)) return fail("NHUONG_LEGACY");
  const r = cancelPrompt(state, promptId, reasonText, opts);
  if (r.ok) delete state._pendingPromptMeta[promptId];
  return r.ok ? { ok: true, promptId, thiHanhHieuUng: false } : fail(r.code);
}

// Lop hieu ung rut ban ghi: moi promptId rut dung 1 lan (drain lai = rong),
// ban ghi trung promptId (neu co) bi bo, khong ap dung hai lan.
export function drainPendingPromptAnswers(state, opts = {}) {
  if (!serverCtx(opts)) return fail("THIEU_SERVER_CONTEXT");
  if (!stores(state)) return fail("STATE_KHONG_HOP_LE");
  const out = [];
  while (state.pendingPromptAnswers.length) {
    const rec = state.pendingPromptAnswers.shift();
    if (!rec?.promptId || state._promptAnswerDrained.includes(rec.promptId)) continue;
    state._promptAnswerDrained.push(rec.promptId);
    while (state._promptAnswerDrained.length > 256) state._promptAnswerDrained.shift();
    out.push(Object.freeze({ ...rec }));
  }
  return { ok: true, answers: out, thiHanhHieuUng: false };
}
