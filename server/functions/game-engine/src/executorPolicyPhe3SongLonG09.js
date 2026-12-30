// G09 lan13 (staging, co mac dinh TAT, allowlist RONG): executor/policy
// SONG LON phe3 — gom TOAN BO 50 ky nang phe3 (25 tuong x 2 slot) vao mot
// bang phan loai + mot cong ke hoach kho (dry-run) duy nhat.
// KHONG thi hanh hieu ung, KHONG dot bien state, KHONG doi so can bang,
// KHONG mo allowlist that, KHONG noi vao gameEngine/server.js/home.gd
// trong song nay. thiHanhHieuUng va dotBien deu false cung.
//
// Phan loai tinh luc chay tu PHE3_POLICY + descriptor (khong chep tay):
// - SAN_SANG_KE_HOACH_KHO: policy chuan, khong lech nhan, lo rong, khong
//   cuc tri, khong so TAN_CONG cho chot thang H13. Hoi nguoi choi/chon
//   phia KHONG chan cung: planPhe3Effect bat prompt hop le + phiaChon,
//   thieu la fail-closed co ma.
// - CHAN_FAIL_CLOSED: con it nhat mot ma chan (CO_LO / THANG_TAN_CONG_
//   CHO_CHOT_H13 / CUC_TRI / CHUA_POLICY_CHUAN / LECH_NHAN). Khoa chan
//   khong bao gio vao allowlist, ke ca khi configure co truyen vao.
import { PHE3_POLICY, findPhe3Policy, planPhe3Effect } from "./handlerPhe3.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

function maChan(r) {
  const d = findDescriptorG09(r.key);
  const chan = [];
  if (!d || !d.policySanSang) chan.push("CHUA_POLICY_CHUAN");
  if (d?.lechNhan) chan.push("LECH_NHAN");
  if (r.lo.length > 0) chan.push("CO_LO");
  if (r.cucTri) chan.push("CUC_TRI");
  if (r.so.some((s) => s.loai === "TAN_CONG" && !s.voTrucTiep)) {
    chan.push("THANG_TAN_CONG_CHO_CHOT_H13");
  }
  return chan;
}

export const BANG_SONG_LON_PHE3_G09 = dongBangSau(PHE3_POLICY.map((r) => {
  const chan = maChan(r);
  return {
    key: r.key,
    heroCode: r.heroCode,
    slot: r.slot,
    trangThai: chan.length === 0 ? "SAN_SANG_KE_HOACH_KHO" : "CHAN_FAIL_CLOSED",
    chan,
    canPrompt: Boolean(r.hoiNguoiChoi || r.chonPhia),
    chonPhia: Boolean(r.chonPhia),
    vaiTro: r.vaiTro.map((v) => ({ role: v.role, side: v.side })),
    soLuongSo: r.so.length,
    soLuongOp: r.hieuUng.length,
  };
}));
const BANG_SET = new Map(BANG_SONG_LON_PHE3_G09.map((r) => [r.key, r]));
export const KHOA_SAN_SANG_PHE3_G09 = dongBangSau(
  BANG_SONG_LON_PHE3_G09.filter((r) => r.trangThai === "SAN_SANG_KE_HOACH_KHO")
    .map((r) => r.key));
const SAN_SANG_SET = new Set(KHOA_SAN_SANG_PHE3_G09);

export function tongKetSongLonPhe3G09() {
  const dem = (f) => BANG_SONG_LON_PHE3_G09.filter(f).length;
  const chanTheoMa = {};
  for (const r of BANG_SONG_LON_PHE3_G09) {
    for (const c of r.chan) chanTheoMa[c] = (chanTheoMa[c] ?? 0) + 1;
  }
  return {
    tuong: new Set(BANG_SONG_LON_PHE3_G09.map((r) => r.heroCode)).size,
    kyNang: BANG_SONG_LON_PHE3_G09.length,
    khoaDuyNhat: BANG_SET.size,
    slot1: dem((r) => r.slot === 1),
    slot2: dem((r) => r.slot === 2),
    slot3: dem((r) => r.slot > 2),
    sanSangKeHoachKho: dem((r) => r.trangThai === "SAN_SANG_KE_HOACH_KHO"),
    chanFailClosed: dem((r) => r.trangThai === "CHAN_FAIL_CLOSED"),
    canPrompt: dem((r) => r.canPrompt),
    chanTheoMa,
    thiHanhHieuUng: 0,
  };
}

// Truong dau vao duoc phep: thua truong (context/ve/so client tiem) la
// hong, khong bo qua im lang.
export const TRUONG_SONG_LON_PHE3_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "targets",
  "context", "options", "now",
]);
const FIELD_SET = new Set(TRUONG_SONG_LON_PHE3_G09);
const OPTION_SET = new Set(["prompt", "phiaChon", "luaChon"]);

let config = { enabled: false, allowlist: new Set() };

export function configureSongLonPhe3G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    // Chi khoa SAN_SANG moi vao duoc; khoa chan/la/ngoai phe3 bi bo qua.
    if (key && SAN_SANG_SET.has(key)) allowlist.add(key);
  }
  config = { enabled: enabled === true, allowlist };
  return songLonPhe3ConfigSummaryG09();
}

export function songLonPhe3ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

const laObjectSach = (v) => v && typeof v === "object" && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype
    || Object.getPrototypeOf(v) === null);

// Ke hoach kho fail-closed. Thuan: khong sua input/snapshot, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, van thiHanhHieuUng=false.
export function keHoachSongLonPhe3G09(input = {}) {
  const nhuong = dongBangSau({
    quyetDinh: "NHUONG_LEGACY", code: null,
    thiHanhHieuUng: false, dotBien: false,
  });
  if (!laObjectSach(input)) return nhuong;
  const key = String(input.skillId ?? "").trim().toUpperCase();
  if (!config.enabled || !config.allowlist.has(key)) return nhuong;

  const chan = (code, extra = {}) => dongBangSau({
    quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: key,
    thiHanhHieuUng: false, dotBien: false, ...extra,
  });
  for (const k of Object.keys(input)) {
    if (!FIELD_SET.has(k)) return chan("EXECUTOR_TRUONG_LA", { truong: k });
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const dong = BANG_SET.get(key);
  const policy = findPhe3Policy(key);
  if (!dong || !policy) return chan("NGOAI_SONG_LON_PHE3");
  if (dong.trangThai !== "SAN_SANG_KE_HOACH_KHO") {
    return chan("KHOA_DANG_CHAN_FAIL_CLOSED", { chan: [...dong.chan] });
  }
  const descriptor = findDescriptorG09(key);
  if (!descriptor || !descriptor.policySanSang || descriptor.lechNhan) {
    return chan("DESCRIPTOR_KHONG_KHOP_SONG_LON");
  }
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  // Options chat: prompt/phiaChon/luaChon do engine cap theo serverContext.
  // yeuCauThangDaChot client tiem -> chan; executor tu ep =true khi goi
  // plan, khong cho tat kiem thang H13.
  const options = input.options ?? {};
  if (!laObjectSach(options)) return chan("OPTIONS_RAC");
  for (const k of Object.keys(options)) {
    if (!OPTION_SET.has(k)) return chan("OPTIONS_TRUONG_LA", { truong: k });
  }
  // Context chat: trigger/mode/soLanDaDungTrongKy + khoa dieu kien/yeu cau
  // context cua chinh policy nay; khoa la (so client tiem) -> chan.
  const context = input.context ?? {};
  if (!laObjectSach(context)) return chan("CONTEXT_RAC");
  const contextChoPhep = new Set(["trigger", "mode", "soLanDaDungTrongKy"]);
  for (const dk of policy.dieuKienContext) contextChoPhep.add(dk.khoa);
  for (const yc of policy.yeuCau) {
    if (yc.phamVi === "context") contextChoPhep.add(yc.truong);
  }
  for (const k of Object.keys(context)) {
    if (!contextChoPhep.has(k)) return chan("CONTEXT_TRUONG_LA", { truong: k });
  }
  const plan = planPhe3Effect({
    key,
    actor: input.actor,
    targets: input.targets,
    context,
    options: { ...options, yeuCauThangDaChot: true },
    now: input.now,
  });
  if (!plan.ok) return chan(plan.code, { plan });
  return dongBangSau({
    quyetDinh: "KE_HOACH_KHO",
    code: "DAT",
    handlerKey: key,
    thiHanhHieuUng: false,
    dotBien: false,
    plan,
  });
}
