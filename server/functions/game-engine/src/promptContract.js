// CT0010 cum07 thi-hanh — Hop dong pending/reconnect v2 (nonce/han/dung nguoi/
// tieu thu 1 lan/replay). Va lo H5 cum09: adapter cu nhan ca prompt het han,
// sai nguoi, replay. Module thuan, khong hieu ung: lop hieu ung (handler200/
// engine) cap answerSpec + nhan answer da tieu thu de ap dung MOT lan.
// Cau chua chot (Dap Trieu bo qua/la lo, Thai Pho ton lan, han mac dinh,
// thu tu hang doi) KHONG tu phan o day: caller phai truyen allowSkip/ttlMs/
// answerSpec tuong minh; thieu -> fail-closed, khong phat prompt/khong nhan accept.
// Mac dinh TAT: chi bat khi CT0010_PROMPT_ENABLED dung 1/true/on/yes.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const PROMPT_CONTRACT_VERSION = 2;
export const PROMPT_KINDS = Object.freeze([
  "hoa_lu_ke", "thai_pho_trieu", "dap_trieu_nguyen",
  "confirm", "choice", "target", "card", "steps",
]);
const MAX_TTL_MS = 180_000; // tran hien thi client cum07; han that do caller chot
const MAX_TOMBSTONES = 128;
const MAX_QUEUE = 32;

let enabled = false;
export function configurePromptContractFromEnv(env = {}) {
  const v = String(env?.CT0010_PROMPT_ENABLED ?? "").trim().toLowerCase();
  enabled = ["1", "true", "on", "yes"].includes(v); // rac/thieu = tat
  return enabled;
}
export function promptContractEnabled() { return enabled; }
// Chi dung trong test staging de bat/tat tuong minh.
export function _setPromptContractEnabledForTest(v) { enabled = v === true; }

const fail = (code, extra = {}) => ({ ok: false, code, ...extra });
const isInt = (v) => Number.isInteger(v);
const hashNonce = (nonce) => createHash("sha256").update(String(nonce)).digest("hex");

function store(state) {
  if (!state || typeof state !== "object") return null;
  if (!Array.isArray(state._promptQueue)) state._promptQueue = [];
  if (!Array.isArray(state._promptTombstones)) state._promptTombstones = [];
  if (!Array.isArray(state.pendingPromptAnswers)) state.pendingPromptAnswers = [];
  return state;
}
function tombstone(state, prompt, outcome) {
  state._promptTombstones.push({
    promptId: prompt.promptId, nonceHash: prompt.nonceHash || null,
    ownerSeat: prompt.ownerSeat, skillCode: prompt.skillCode, outcome,
  });
  while (state._promptTombstones.length > MAX_TOMBSTONES) state._promptTombstones.shift();
}
function promote(state, nowMs, nonceGen) {
  const head = state._promptQueue[0];
  if (!head || head.deadlineAtMs != null) return head || null;
  // Han + nonce chi sinh khi len dau hang: prompt xep hang khong het han
  // khi chua duoc hien, reconnect khong gia han (deadline giu nguyen).
  head.nonce = nonceGen();
  head.nonceHash = hashNonce(head.nonce);
  head.deadlineAtMs = nowMs + head.ttlMs;
  head.promptRevision += 1;
  return head;
}
function popHead(state, nowMs, nonceGen) {
  state._promptQueue.shift();
  return promote(state, nowMs, nonceGen);
}
const defaultNonceGen = () => randomBytes(24).toString("base64url"); // 32 ky tu
let seq = 0;
const defaultIdGen = () => `p-${Date.now().toString(36)}-${(++seq).toString(36)}-${randomBytes(6).toString("hex")}`;

// Phat prompt. Bat buoc tuong minh: ownerSeat, skillCode, skillSlot 1|2,
// promptKind, allowSkip (bool, khong mac dinh — cau chua chot), ttlMs
// (khong mac dinh), answerSpec cho nhanh accept. Tra {ok,promptId,queued}.
export function issuePrompt(state, spec = {}, opts = {}) {
  if (!enabled) return fail("PROMPT_CONTRACT_TAT");
  if (!store(state)) return fail("STATE_KHONG_HOP_LE");
  const nowMs = opts.nowMs ?? Date.now();
  if (!Number.isFinite(nowMs)) return fail("THIEU_GIO_SERVER");
  if (!isInt(spec.ownerSeat) || spec.ownerSeat <= 0) return fail("THIEU_OWNER_SEAT");
  const skillCode = String(spec.skillCode ?? "").trim();
  if (!skillCode || skillCode.length > 64) return fail("THIEU_SKILL_CODE");
  if (![1, 2].includes(spec.skillSlot)) return fail("SKILL_SLOT_KHONG_HOP_LE"); // cam slot 3
  if (!PROMPT_KINDS.includes(spec.promptKind)) return fail("PROMPT_KIND_LA");
  if (typeof spec.allowSkip !== "boolean") return fail("CHUA_CHOT_ALLOW_SKIP");
  if (!isInt(spec.ttlMs) || spec.ttlMs <= 0 || spec.ttlMs > MAX_TTL_MS) return fail("CHUA_CHOT_HAN");
  if (!spec.answerSpec || typeof spec.answerSpec !== "object" || Array.isArray(spec.answerSpec)) {
    return fail("THIEU_ANSWER_SPEC");
  }
  if (state._promptQueue.length >= MAX_QUEUE) return fail("HANG_DOI_DAY");
  const promptId = String(opts.idGen ? opts.idGen() : defaultIdGen());
  if (!promptId || promptId.length > 128
      || state._promptQueue.some((p) => p.promptId === promptId)
      || state._promptTombstones.some((t) => t.promptId === promptId)) {
    return fail("PROMPT_ID_TRUNG"); // khong tai dung id trong tran
  }
  const prompt = {
    promptId, promptRevision: 0, ownerSeat: spec.ownerSeat,
    skillCode, heroId: isInt(spec.heroId) ? spec.heroId : null,
    skillSlot: spec.skillSlot, promptKind: spec.promptKind,
    allowSkip: spec.allowSkip, ttlMs: spec.ttlMs, deadlineAtMs: null,
    nonce: null, nonceHash: null,
    display: spec.display && typeof spec.display === "object" ? spec.display : {},
    options: Array.isArray(spec.options) ? spec.options : undefined,
    steps: Array.isArray(spec.steps) ? spec.steps : undefined,
    minSelect: isInt(spec.minSelect) ? spec.minSelect : undefined,
    maxSelect: isInt(spec.maxSelect) ? spec.maxSelect : undefined,
    answerSpec: spec.answerSpec, // server-only, khong gui client
  };
  state._promptQueue.push(prompt);
  promote(state, nowMs, opts.nonceGen || defaultNonceGen);
  return { ok: true, promptId, queued: state._promptQueue.length - 1 };
}

// Ban gui client: chi dau hang. Chu prompt nhan nonce + display day du;
// nguoi khac chi thay co prompt dang cho (khong nonce, khong cardOptions,
// khong lo bai/lua chon cua chu). Reconnect: cung promptId+nonce,
// remainingMs tinh lai tu deadline goc, khong gia han, khong doi id.
export function publicPromptFor(state, seat, nowMs = Date.now()) {
  if (!enabled || !state || !Array.isArray(state._promptQueue)) return null;
  const head = state._promptQueue[0];
  if (!head || head.deadlineAtMs == null) return null;
  const base = {
    contractVersion: PROMPT_CONTRACT_VERSION,
    promptId: head.promptId, promptRevision: head.promptRevision,
    ownerSeat: head.ownerSeat, skillCode: head.skillCode,
    heroId: head.heroId, skillSlot: head.skillSlot,
    promptKind: head.promptKind, allowSkip: head.allowSkip,
    queueCount: state._promptQueue.length - 1,
    remainingMs: Math.max(0, head.deadlineAtMs - nowMs),
    deadlineAtMs: head.deadlineAtMs, serverNowMs: nowMs,
  };
  if (Number(seat) !== head.ownerSeat) return base; // ban rut gon, khong nonce
  return {
    ...base, nonce: head.nonce, display: head.display,
    ...(head.options ? { options: head.options } : {}),
    ...(head.steps ? { steps: head.steps } : {}),
    ...(head.minSelect != null ? { minSelect: head.minSelect } : {}),
    ...(head.maxSelect != null ? { maxSelect: head.maxSelect } : {}),
  };
}
export function publicCancelledFor(state) {
  const c = state?._promptCancelled;
  return c && typeof c === "object" ? { promptId: c.promptId, reasonText: c.reasonText } : null;
}

function validateAnswer(head, payload) {
  const spec = head.answerSpec;
  const choice = payload.choice;
  if (choice === "skip") {
    if (!head.allowSkip) return fail("KHONG_DUOC_BO_QUA"); // khong tieu thu; han den server tu ap mac dinh
    if (!["declined", "timeout"].includes(payload.reason)) return fail("THIEU_LY_DO_BO_QUA");
    return { ok: true, answer: { choice, reason: payload.reason } };
  }
  if (choice !== "accept") return fail("CHOICE_KHONG_HOP_LE");
  const ans = { choice };
  const need = (field, allowed, value) => {
    if (!Array.isArray(allowed)) return fail(`THIEU_ANSWER_SPEC_${field}`);
    if (!allowed.includes(value)) return fail(`GIA_TRI_KHONG_HOP_LE_${field}`);
    ans[field] = value; return null;
  };
  // Truong nao answerSpec khai thi bat buoc dung danh sach server cap;
  // truong client gui thua ma spec khong khai -> tu choi (khong lo vai tro la).
  const fields = [
    ["choiceId", spec.allowedChoiceIds, payload.choiceId],
    ["targetSeat", spec.allowedTargetSeats, payload.targetSeat],
    ["phiaChon", spec.allowedSides, payload.phiaChon],
  ];
  for (const [field, allowed, value] of fields) {
    if (allowed !== undefined) { const e = need(field, allowed, value); if (e) return e; }
    else if (value !== undefined && value !== null && value !== "" && value !== 0) {
      return fail(`TRUONG_THUA_${field}`);
    }
  }
  const cardIds = payload.cardIds ?? (payload.cardId ? [payload.cardId] : undefined);
  if (spec.allowedCardIds !== undefined) {
    if (!Array.isArray(cardIds)) return fail("THIEU_LA_DA_CHON");
    const min = isInt(spec.minCards) ? spec.minCards : 1;
    const max = isInt(spec.maxCards) ? spec.maxCards : min;
    if (cardIds.length < min || cardIds.length > max) return fail("SO_LA_KHONG_HOP_LE");
    if (new Set(cardIds).size !== cardIds.length) return fail("LA_TRUNG");
    if (!cardIds.every((id) => spec.allowedCardIds.includes(id))) return fail("LA_KHONG_HOP_LE");
    ans.cardIds = [...cardIds];
  } else if (Array.isArray(cardIds) && cardIds.length) return fail("TRUONG_THUA_cardIds");
  return { ok: true, answer: ans };
}

// Tieu thu tra loi DUNG 1 LAN. seat phai la ghe tu phien da xac thuc,
// khong lay seat trong payload. Thu tu kiem: replay -> dau hang -> dung
// nguoi -> nonce -> han -> noi dung. Tieu thu (pop + tombstone) TRUOC khi
// tra answer cho lop hieu ung; caller phai ap hieu ung + luu state trong
// cung mot dot bien (mutateSharedState) truoc khi phat state moi.
export function consumePromptAnswer(state, seat, payload = {}, opts = {}) {
  if (!enabled) return fail("PROMPT_CONTRACT_TAT");
  if (!store(state)) return fail("STATE_KHONG_HOP_LE");
  const nowMs = opts.nowMs ?? Date.now();
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return fail("PAYLOAD_RAC");
  const promptId = String(payload.promptId ?? "");
  if (!promptId) return fail("THIEU_PROMPT_ID");
  if (payload.contractVersion !== PROMPT_CONTRACT_VERSION) return fail("SAI_CONTRACT_VERSION");
  if (state._promptTombstones.some((t) => t.promptId === promptId)) {
    return fail("PROMPT_DA_TIEU_THU"); // replay sau khi da tra/huy/het han
  }
  const head = state._promptQueue[0];
  if (!head || head.promptId !== promptId) return fail("PROMPT_KHONG_O_DAU_HANG");
  if (!isInt(seat) || seat !== head.ownerSeat) return fail("SAI_NGUOI_TRA_LOI");
  const nonce = String(payload.nonce ?? "");
  if (!nonce || nonce.length > 128 || !head.nonceHash) return fail("THIEU_NONCE");
  const got = Buffer.from(hashNonce(nonce), "hex");
  const want = Buffer.from(head.nonceHash, "hex");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return fail("NONCE_SAI");
  if (!isInt(payload.promptRevision) || payload.promptRevision < 0
      || payload.promptRevision > head.promptRevision) return fail("REVISION_KHONG_HOP_LE");
  // Revision cu hon (tra loi dang bay khi reconnect cap nhat so lieu) van
  // nhan neu nonce dung: nonce moi la khoa chong replay, revision chi de
  // client bo ban cu den muon.
  if (String(payload.skillCode ?? "") !== head.skillCode) return fail("SKILL_CODE_LECH");
  if (payload.skillSlot !== undefined && payload.skillSlot !== head.skillSlot) return fail("SKILL_SLOT_LECH");
  if (payload.heroId !== undefined && head.heroId != null && payload.heroId !== head.heroId) return fail("HERO_LECH");
  if (nowMs > head.deadlineAtMs) {
    tombstone(state, head, "expired");
    popHead(state, nowMs, opts.nonceGen || defaultNonceGen);
    return fail("PROMPT_HET_HAN", { expired: true, promptId, ownerSeat: head.ownerSeat,
      skillCode: head.skillCode, defaultChoice: "skip", reason: "timeout" });
  }
  const checked = validateAnswer(head, payload);
  if (!checked.ok) return checked; // noi dung sai: khong tieu thu, khong hieu ung
  tombstone(state, head, checked.answer.choice);
  popHead(state, nowMs, opts.nonceGen || defaultNonceGen);
  const record = {
    promptId, ownerSeat: head.ownerSeat, skillCode: head.skillCode,
    heroId: head.heroId, skillSlot: head.skillSlot, promptKind: head.promptKind,
    ...checked.answer, consumedAtMs: nowMs,
  };
  state.pendingPromptAnswers.push(record); // lop hieu ung rut + ap dung 1 lan
  return { ok: true, answer: record };
}

// Huy prompt (chet/mat dieu kien): tombstone chong replay + tin huy cho client.
export function cancelPrompt(state, promptId, reasonText, opts = {}) {
  if (!enabled || !store(state)) return fail("PROMPT_CONTRACT_TAT");
  const nowMs = opts.nowMs ?? Date.now();
  const idx = state._promptQueue.findIndex((p) => p.promptId === promptId);
  if (idx < 0) return fail("PROMPT_KHONG_TON_TAI");
  const [removed] = state._promptQueue.splice(idx, 1);
  tombstone(state, removed, "cancelled");
  state._promptCancelled = { promptId, reasonText: String(reasonText || "Quyết định đã bị máy chủ hủy.") };
  if (idx === 0) promote(state, nowMs, opts.nonceGen || defaultNonceGen);
  return { ok: true, promptId };
}

// Quet het han (SERVER_TICK): dau hang qua han -> tieu thu 1 lan, tra ban
// ghi skip/timeout cho lop hieu ung tu quyet he qua (vd Thai Pho co ton lan
// hay khong la cau chua chot, module nay khong tu phan).
export function expirePrompts(state, opts = {}) {
  if (!enabled || !store(state)) return [];
  const nowMs = opts.nowMs ?? Date.now();
  const expired = [];
  let head = state._promptQueue[0];
  while (head && head.deadlineAtMs != null && nowMs > head.deadlineAtMs) {
    tombstone(state, head, "expired");
    const record = {
      promptId: head.promptId, ownerSeat: head.ownerSeat, skillCode: head.skillCode,
      heroId: head.heroId, skillSlot: head.skillSlot, promptKind: head.promptKind,
      choice: "skip", reason: "timeout", consumedAtMs: nowMs,
    };
    state.pendingPromptAnswers.push(record);
    expired.push(record);
    popHead(state, nowMs, opts.nonceGen || defaultNonceGen);
    head = state._promptQueue[0];
  }
  return expired;
}
