// CT0010 cum02-phe2 — policy/hieu ung phe2 Thang Long 50 ky nang (25 tuong x 2,
// khong slot 3). STAGING thi-hanh/cum02-phe2: chua ap shared/worktree, chua
// push/ghi may, co mac dinh TAT + allowlist RONG.
// Can cu: cum02 mapping (skill100_data/legacy/DD47), cum06 handler200,
// cum09 probe H1-H13. Module THUAN: planPhe2 kiem fail-closed roi tra ke
// hoach hieu ung (buoc + so da thang), KHONG dot bien state; engine adapter
// (patch-handler200.diff) moi thi hanh buoc tren state that.
// Thang: TAN_CONG x2.5, con lai x1 (HE_SO_THEO_LOAI handlerDd47/DD139).
// Nhom A legacy: so TAN_CONG trong engine hien hanh chua thang
// (thangTrangThai=LEGACY_CHUA_THANG) — plan tra dich da thang + co canSuaLegacy,
// khong tuyen legacy da dung thang.
// Pham vi 'chua-chot' (3 ky nang) / thieu ctx can cu -> fail-closed, khong doan.
import { POLICY_PHE2, POLICY_PHE2_META } from "./policy_phe2_data.js";

export { POLICY_PHE2_META };
export const HE_SO_THEO_LOAI = Object.freeze(
  { TAN_CONG: 2.5, GIAM: 1, HOI: 1, KHAC: 1, TU_THANG: 1 });
const SIDE_OK = new Set(["ban-than", "dong-minh-khac", "dong-minh-hoac-ban-than",
  "dich", "toan-bo-khong-khoa-doi", "chua-chot"]);

function deepFreeze(v) {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) deepFreeze(x);
    Object.freeze(v);
  }
  return v;
}
export const REGISTRY_PHE2 = deepFreeze(structuredClone(POLICY_PHE2));
const byKey = new Map();
for (const r of REGISTRY_PHE2) {
  byKey.set(r.key, r);
  if (r.nhom === "A-legacy") byKey.set(r.legacyKey, r); // alias legacy -> cung policy
}
export function findPolicyPhe2(key) {
  return byKey.get(String(key ?? "").trim().toUpperCase()) ?? null;
}
export function summaryPhe2() {
  const c = (f) => REGISTRY_PHE2.filter(f).length;
  return {
    tuong: new Set(REGISTRY_PHE2.map((r) => r.heroCode)).size,
    kyNang: REGISTRY_PHE2.length,
    slot1: c((r) => r.slot === 1), slot2: c((r) => r.slot === 2),
    slot3: c((r) => r.slot > 2),
    nhomA: c((r) => r.nhom === "A-legacy"), nhomB: c((r) => r.nhom === "B-DD47"),
    nhomC: c((r) => r.nhom === "C-moi"),
    soTong: REGISTRY_PHE2.reduce((n, r) => n + r.so.length, 0),
    cucTri: c((r) => r.cucTri),
    chuaChotPhamVi: REGISTRY_PHE2.filter((r) => r.vaiTro.some((v) => v.side === "chua-chot"))
      .map((r) => r.skill),
    coLo: c((r) => r.lo.length),
  };
}

// Nhan thang 1 so: va H1 (tran Infinity), H2 (daNhanThang truthy bat ky),
// loai la/so rac fail-closed. Khong nhan soTuyChinh tu client (H8).
export function scaleSo(so) {
  if (!so || typeof so !== "object" || !Object.hasOwn(HE_SO_THEO_LOAI, so.loai))
    return { ok: false, code: "LOAI_SO_LA", loai: so?.loai ?? null };
  if (typeof so.goc !== "number" || !Number.isFinite(so.goc) || so.goc < 0)
    return { ok: false, code: "SO_KHONG_HUU_HAN", ten: so.ten ?? null };
  if (so.daNhanThang) return { ok: false, code: "NHAN_THANG_HAI_LAN", ten: so.ten ?? null };
  const heSo = HE_SO_THEO_LOAI[so.loai];
  const dich = so.goc * heSo;
  if (!Number.isFinite(dich)) return { ok: false, code: "THANG_TRAN_SO", ten: so.ten ?? null };
  return { ok: true, ten: so.ten ?? null, loai: so.loai, goc: so.goc, heSo, dich, daNhanThang: true };
}

export function kiemPolicyPhe2() {
  const loi = [];
  const s = summaryPhe2();
  if (s.tuong !== 25 || s.kyNang !== 50 || s.slot1 !== 25 || s.slot2 !== 25 || s.slot3 !== 0)
    loi.push("DEM_LECH_25x2");
  if (new Set(REGISTRY_PHE2.map((r) => r.key)).size !== 50) loi.push("TRUNG_KHOA");
  if (new Set(REGISTRY_PHE2.map((r) => r.skill)).size !== 50) loi.push("TRUNG_TEN");
  const cap = new Set(REGISTRY_PHE2.map((r) => `${r.heroCode}:${r.slot}`));
  if (cap.size !== 50) loi.push("TRUNG_TUONG_SLOT");
  for (const r of REGISTRY_PHE2) {
    if (!r.hieuUng.length) loi.push(`THIEU_HIEU_UNG:${r.key}`);
    for (const v of r.vaiTro) if (!SIDE_OK.has(v.side)) loi.push(`SIDE_LA:${r.key}:${v.side}`);
    for (const x of r.so) {
      const k = scaleSo(x);
      if (!k.ok || k.dich !== x.dich || k.heSo !== x.heSo) loi.push(`THANG_LECH:${r.key}:${x.ten}`);
    }
    if (r.cucTri && !r.vaiTro.some((v) => v.role === r.cucTri.role))
      loi.push(`CUC_TRI_ROLE_LA:${r.key}`);
  }
  return { ok: loi.length === 0, loi, summary: s };
}

// Danh tinh chuan hoa (va H3): id/team chi string|number huu han, so sanh
// theo String; object/NaN/null -> rac fail-closed. alive phai === true.
function normId(v) {
  if (typeof v === "string" && v !== "") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}
function relationOf(actor, target) {
  const a = normId(actor?.id), t = normId(target?.id);
  const ta = normId(actor?.team), tt = normId(target?.team);
  if (!a || !t || !ta || !tt) return null;
  if (a === t) return "ban-than";
  return ta === tt ? "dong-minh-khac" : "dich";
}
function sideAllowed(side, rel) {
  if (side === "dong-minh-hoac-ban-than") return rel === "ban-than" || rel === "dong-minh-khac";
  if (side === "toan-bo-khong-khoa-doi") return ["ban-than", "dong-minh-khac", "dich"].includes(rel);
  return side === rel;
}

// Cuc tri: pool song theo phamVi (+loc coVuKhi), hoa chon trong nhom,
// nguoi chet loai, thieu/trung du lieu fail-closed (theo cum06 DD202).
function kiemCucTri(r, actor, targetId, players) {
  const spec = r.cucTri;
  if (!Array.isArray(players) || !players.length)
    return { ok: false, code: "THIEU_DU_LIEU_CUC_TRI" };
  const ids = new Set();
  for (const p of players) {
    const id = normId(p?.id);
    if (!id || ids.has(id)) return { ok: false, code: "THIEU_HOAC_TRUNG_ID_CUC_TRI" };
    ids.add(id);
  }
  const pool = players.filter((p) => {
    if (p.alive !== true) return false;
    if (spec.loc && p[spec.loc] !== true) return false;
    if (spec.phamVi === "toan-bo-khong-khoa-doi") return true;
    const rel = relationOf(actor, p);
    return rel !== null && sideAllowed(spec.phamVi, rel);
  });
  if (!pool.length) return { ok: false, code: "KHONG_CO_NGUOI_TRONG_PHAM_VI_CUC_TRI" };
  const hopLe = (p) => typeof p[spec.truong] === "number" && Number.isFinite(p[spec.truong])
    && p[spec.truong] >= 0
    && (spec.truong === "mau" || spec.truong === "kcTuActor" || Number.isInteger(p[spec.truong]));
  if (!pool.every(hopLe)) return { ok: false, code: "THIEU_DU_LIEU_CUC_TRI" };
  const vals = pool.map((p) => p[spec.truong]);
  const cuc = spec.chon === "nhieu-nhat" ? Math.max(...vals) : Math.min(...vals);
  const nhom = pool.filter((p) => p[spec.truong] === cuc).map((p) => normId(p.id));
  return nhom.includes(normId(targetId))
    ? { ok: true, cucTri: cuc, nhomIds: nhom }
    : { ok: false, code: "SAI_CUC_TRI", cucTri: cuc, nhomIds: nhom };
}

// ctx: {actor:{id,team,alive,heroCode,lost}, targets:{role:player},
// players:[snapshot], luaChonNguoiChoi, daDung:{luot,vong,tran}, facts:{}}
export function planPhe2(key, ctx = {}) {
  const r = findPolicyPhe2(key);
  if (!r) return { ok: false, code: "KHOA_LA", key: key ?? null };
  const fail = (code, extra = {}) => ({ ok: false, code, key: r.key, skill: r.skill, ...extra });
  if (!ctx || typeof ctx !== "object") return fail("CTX_RAC");
  const actor = ctx.actor;
  if (!actor || actor.heroCode !== r.heroCode) return fail("NEO_TUONG_SAI");
  if (actor.lost === true) return fail("DA_MAT_KY_NANG");
  if (actor.alive !== true) return fail("ACTOR_DA_CHET");
  if (!normId(actor.id) || !normId(actor.team)) return fail("THIEU_DU_LIEU_NGUOI");
  if (r.vaiTro.some((v) => v.side === "chua-chot"))
    return fail("THIEU_CAN_CU_PHAM_VI_MUC_TIEU", { lo: r.lo });
  if (r.hoiNguoiChoi && ctx.luaChonNguoiChoi !== true)
    return fail("CHO_NGUOI_CHOI_CHON", { prompt: r.prompt });
  if (r.gioiHan) {
    const da = ctx.daDung ?? {};
    for (const [k, max] of Object.entries(r.gioiHan)) {
      if (typeof da[k] !== "number" || !Number.isInteger(da[k]) || da[k] < 0)
        return fail("THIEU_DU_LIEU_GIOI_HAN", { gioiHan: r.gioiHan });
      if (da[k] >= max) return fail("VUOT_GIOI_HAN", { gioiHan: r.gioiHan, daDung: da });
    }
  }
  const facts = (ctx.facts && typeof ctx.facts === "object") ? ctx.facts : {};
  for (const f of r.canCtx) if (!facts[f]) return fail("THIEU_CAN_CU_CTX", { thieu: f, lo: r.lo });
  const targets = (ctx.targets && typeof ctx.targets === "object") ? ctx.targets : {};
  const roles = new Set(r.vaiTro.map((v) => v.role));
  for (const k of Object.keys(targets)) if (!roles.has(k))
    return fail("VAI_TRO_THUA", { vaiTroThua: k }); // va H6
  const ketQuaVai = [];
  for (const v of r.vaiTro) {
    const t = targets[v.role];
    if (!t) return fail("THIEU_MUC_TIEU", { role: v.role });
    if (t.alive !== true) return fail("MUC_TIEU_DA_CHET", { role: v.role });
    const rel = relationOf(actor, t);
    if (!rel) return fail("THIEU_DU_LIEU_NGUOI", { role: v.role });
    if (!sideAllowed(v.side, rel)) return fail("SAI_PHIA_MUC_TIEU", { role: v.role, side: v.side, relation: rel });
    ketQuaVai.push({ role: v.role, side: v.side, relation: rel, targetId: normId(t.id) });
  }
  for (const [a, b] of r.phanBiet) { // va H4: hai vai khac nguoi
    const idA = normId(targets[a]?.id);
    const idB = b === "actor" ? normId(actor.id) : normId(targets[b]?.id);
    if (!idA || !idB || idA === idB) return fail("HAI_VAI_CUNG_NGUOI", { vai: [a, b] });
  }
  let cucTri = null;
  if (r.cucTri) {
    const k = kiemCucTri(r, actor, targets[r.cucTri.role]?.id, ctx.players);
    if (!k.ok) return fail(k.code, { cucTri: k.cucTri ?? null, nhomIds: k.nhomIds ?? null });
    cucTri = { ...r.cucTri, giaTri: k.cucTri, nhomIds: k.nhomIds };
  }
  const so = r.so.map(scaleSo);
  if (!so.every((x) => x.ok)) return fail(so.find((x) => !x.ok).code);
  return {
    ok: true, code: "DAT", key: r.key, legacyKey: r.legacyKey, nhom: r.nhom,
    heroCode: r.heroCode, slot: r.slot, skill: r.skill, trigger: r.trigger.code,
    vaiTro: ketQuaVai, cucTri, so, hieuUng: [...r.hieuUng],
    prompt: r.prompt, gioiHan: r.gioiHan,
    canSuaLegacy: r.thangTrangThai === "LEGACY_CHUA_THANG",
    lo: [...r.lo],
  };
}

// Cong co/allowlist mac dinh TAT/rong (rollback: tat -> null, legacy nguyen ven).
let config = { enabled: false, allowlist: new Set() };
export function configurePolicyPhe2({ enabled = false, skills = null } = {}) {
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const r = findPolicyPhe2(item);
    if (r) allowlist.add(r.key); // khoa la/prototype bi bo
  }
  config = { enabled: enabled === true, allowlist };
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}
export function policyPhe2Enabled(env = {}) { // null-safe (va H9)
  if (!env || typeof env !== "object") return false;
  const v = env.CT0010_PHE2_ENABLED;
  if (v === undefined || v === null || v === "") return false;
  return ["1", "true", "on", "yes"].includes(String(v).trim().toLowerCase());
}
export function precheckPolicyPhe2(key, ctx = {}) {
  const r = findPolicyPhe2(key);
  if (!r || !config.enabled || !config.allowlist.has(r.key)) return null;
  const plan = planPhe2(r.key, ctx);
  return plan.ok ? plan : { error: `CT0010 phe2 ${r.key}: ${plan.code}`, ...plan };
}
