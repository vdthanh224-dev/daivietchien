// G09 lan03 staging: executor buff/debuff/khong che/khoa muc tieu.
// Co mac dinh TAT, allowlist RONG -> nhuong legacy, khong dot bien.
// So hieu ung chi lay tu CATALOG server duoi day (van ban ky nang +
// phan To Lich/Hoa Lu chuyen dong minh 2026-12-30 11:10, giu giam
// 40/30 + tru bai +1, giam khong nhan x2,5). Client khong cap so:
// truong la/so tiem trong input -> fail-closed.
// Khoa muc tieu cuc tri: CHI DD47_TO_LICH (dong minh khac xa nhat) va
// DD47_HOA_LU (dong minh khac gan nhat) da phan. Moi khoa cuc tri khac
// (ke ca 4 khoa cuc tri con lai trong registry) -> CHO_PHAN_KHOA_MUC_TIEU
// fail-closed theo lenh lan, khong tu mo.
// Executor thuan: tra state moi, khong sua state goc. Trigger/1 lan moi
// luot/bo la la viec cua engine+precheck, khong nam o day.
const dongBangSau = (v) => {
  if (v && typeof v === "object") { for (const k of Object.keys(v)) dongBangSau(v[k]); Object.freeze(v); }
  return v;
};
// loai: buff|debuff|khong_che ; phia: dong_minh_khac|nguoi_khac
// chiSo: {giamSatThuongNhan, gioiHanTruBai} ; khongChe: ma hanh vi bi ep
// thoiHanLuot: so luot con lai, het khi tick ve 0. xepChong: "lam_moi"
// (cung khoa+cung nguon+cung muc tieu thi lam moi thoi han, khong cong don)
// phanConThieu: phan hieu ung chua thi cong -> ket qua danh dau motPhan.
export const CATALOG_EXECUTOR_G09 = dongBangSau({
  DD47_TO_LICH: { loai: "buff", phia: "dong_minh_khac", khoaCucTri: "xa_nhat",
    chiSo: { giamSatThuongNhan: 40, gioiHanTruBai: 1 }, thoiHanLuot: 1, xepChong: "lam_moi" },
  DD47_HOA_LU: { loai: "buff", phia: "dong_minh_khac", khoaCucTri: "gan_nhat",
    chiSo: { giamSatThuongNhan: 30, gioiHanTruBai: 1 }, thoiHanLuot: 1, xepChong: "lam_moi" },
  DD47_CAT_LUONG_NGUYEN: { loai: "debuff", phia: "nguoi_khac", khoaCucTri: null,
    chiSo: { gioiHanTruBai: -2 }, thoiHanLuot: 1, xepChong: "lam_moi",
    phanConThieu: "binh linh uu tien tan cong muc tieu cuoi luot" },
  DD47_TAM_CONG_THANH: { loai: "khong_che", phia: "nguoi_khac", khoaCucTri: null,
    khongChe: "chon_lai_muc_tieu_tram_hoac_mat_tac_dung", chiSo: {},
    thoiHanLuot: 1, xepChong: "lam_moi" },
});
// Khoa cuc tri da biet trong registry nhung CHUA mo o executor nay.
export const KHOA_CUC_TRI_CHO_PHAN_G09 = dongBangSau([
  "DD47_HAI_TRIEU_HAU", "DD47_CHIEU_THIEN_DO",
  "DD47_KHUYEN_LY_LEN", "DD47_THAI_PHO_TRIEU",
]);
const TRUONG_INPUT = new Set(["skillId", "actorId", "targetId", "players", "serverContext"]);
let config = { enabled: false, allowlist: new Set() };
export function configureExecutorG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && (Object.hasOwn(CATALOG_EXECUTOR_G09, key)
      || KHOA_CUC_TRI_CHO_PHAN_G09.includes(key))) allowlist.add(key);
  }
  config = { enabled: enabled === true, allowlist };
  return executorConfigSummaryG09();
}
export function executorConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}
export function executorSummaryG09() {
  const entries = Object.entries(CATALOG_EXECUTOR_G09);
  return {
    catalog: entries.length,
    dayDu: entries.filter(([, e]) => !e.phanConThieu).length,
    motPhan: entries.filter(([, e]) => e.phanConThieu).length,
    theoLoai: Object.fromEntries(["buff", "debuff", "khong_che"]
      .map((l) => [l, entries.filter(([, e]) => e.loai === l).length])),
    khoaCucTriDaMo: entries.filter(([, e]) => e.khoaCucTri).length,
    khoaCucTriChoPhan: KHOA_CUC_TRI_CHO_PHAN_G09.length,
  };
}
const idKey = (v) => (typeof v === "string" && v ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : null);
// state: {effects:[{key,loai,actorId,targetId,chiSo,khongChe,conLaiLuot}]}
// players (engine cap): [{id, alive, relation, kcTuActor}]
// relation: "ban-than"|"dong-minh-khac"|"dich"|"nguoi-khac"
export function apDungHieuUngG09(state, input = {}) {
  const nhuong = { quyetDinh: "NHUONG_LEGACY", code: null, state, thiHanh: false };
  if (!state || typeof state !== "object" || !Array.isArray(state.effects)) return nhuong;
  if (!input || typeof input !== "object" || Array.isArray(input)) return nhuong;
  const key = String(input.skillId ?? "").trim().toUpperCase();
  if (!config.enabled || !config.allowlist.has(key)) return nhuong;
  const chan = (code) => ({ quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: key, state, thiHanh: false });
  for (const k of Object.keys(input)) if (!TRUONG_INPUT.has(k)) return chan("INPUT_TRUONG_LA");
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  if (KHOA_CUC_TRI_CHO_PHAN_G09.includes(key)) return chan("CHO_PHAN_KHOA_MUC_TIEU");
  const spec = CATALOG_EXECUTOR_G09[key];
  if (!spec) return chan("CHUA_CO_SPEC_HIEU_UNG");
  const actorId = idKey(input.actorId), targetId = idKey(input.targetId);
  if (!actorId || !targetId || actorId === targetId) return chan("DINH_DANH_KHONG_HOP_LE");
  const players = Array.isArray(input.players) ? input.players : null;
  if (!players) return chan("THIEU_SNAPSHOT_NGUOI_CHOI");
  const target = players.find((p) => p && idKey(p.id) === targetId);
  const actor = players.find((p) => p && idKey(p.id) === actorId);
  if (!actor || actor.alive !== true) return chan("ACTOR_DA_CHET_HOAC_THIEU");
  if (!target || target.alive !== true) return chan("MUC_TIEU_DA_CHET_HOAC_THIEU");
  if (spec.phia === "dong_minh_khac" && target.relation !== "dong-minh-khac") return chan("SAI_PHIA_MUC_TIEU");
  if (spec.phia === "nguoi_khac" && target.relation === "ban-than") return chan("SAI_PHIA_MUC_TIEU");
  if (spec.khoaCucTri) {
    const allies = players.filter((p) => p && p.alive === true && p.relation === "dong-minh-khac");
    if (!allies.length || allies.some((p) => typeof p.kcTuActor !== "number" || !Number.isFinite(p.kcTuActor))) {
      return chan("THIEU_DU_LIEU_KHOANG_CACH_CUC_TRI");
    }
    const kc = allies.map((p) => p.kcTuActor);
    const cuc = spec.khoaCucTri === "xa_nhat" ? Math.max(...kc) : Math.min(...kc);
    if (target.kcTuActor !== cuc) return chan("SAI_KHOANG_CACH_CUC_TRI"); // hoa: ai trong nhom cuc tri cung duoc
  }
  const effect = { key, loai: spec.loai, actorId, targetId,
    chiSo: { ...spec.chiSo }, khongChe: spec.khongChe ?? null, conLaiLuot: spec.thoiHanLuot };
  const effects = state.effects.filter((e) => !(e.key === key && e.actorId === actorId && e.targetId === targetId));
  effects.push(effect);
  return { quyetDinh: "DA_THI_HANH", code: null, handlerKey: key, thiHanh: true,
    motPhan: Boolean(spec.phanConThieu), phanConThieu: spec.phanConThieu ?? null,
    state: { ...state, effects } };
}
// Dau luot: giam thoi han, bo hieu ung het han. Thuan.
export function tickHieuUngG09(state) {
  if (!state || !Array.isArray(state.effects)) return state;
  const effects = state.effects
    .map((e) => ({ ...e, chiSo: { ...e.chiSo }, conLaiLuot: e.conLaiLuot - 1 }))
    .filter((e) => e.conLaiLuot > 0);
  return { ...state, effects };
}
export function tongChiSoG09(state, targetId, chiSo) {
  const t = idKey(targetId); if (!t || !state?.effects) return 0;
  return state.effects.filter((e) => e.targetId === t)
    .reduce((n, e) => n + (typeof e.chiSo?.[chiSo] === "number" ? e.chiSo[chiSo] : 0), 0);
}
export function biKhongCheG09(state, targetId, khongChe) {
  const t = idKey(targetId); if (!t || !state?.effects) return false;
  return state.effects.some((e) => e.targetId === t && e.loai === "khong_che"
    && (khongChe === undefined || e.khongChe === khongChe));
}
