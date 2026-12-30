// G09 song tiep (staging, co mac dinh TAT allowlist RONG): executor
// KE HOACH KHO (dry-run) cho cum an toan phe3 (Dong A). KHONG thi hanh
// hieu ung, KHONG dot bien state, KHONG doi so can bang, KHONG mo
// allowlist that, KHONG noi vao gameEngine trong song nay.
//
// Cum chon (khong can phan luat/can bang moi, loc that tu PHE3_POLICY +
// descriptor luc chay): policy da chuan + khong lech nhan, khong hoi
// nguoi choi / khong chon phia, lo rong, khong cuc tri, moi vai tro
// phia ban-than, va MOI so deu thang da ro (khong so TAN_CONG cho chot
// thang H13: loai TAN_CONG ma voTrucTiep=false). Khoa ngoai cum / thang
// chua chot / co lo -> khong vao allowlist; co tat -> nhuong legacy.
// Ke hoach tra ve chi de engine doi chieu o song sau; thiHanhHieuUng
// va dotBien deu false cung. So lay tu planPhe3Effect (cong thuc policy
// + chi so song actor do engine cap), khong nhan so client tiem.
import { PHE3_POLICY, findPhe3Policy, planPhe3Effect } from "./handlerPhe3.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

function trongCum(r) {
  const d = findDescriptorG09(r.key);
  return Boolean(d) && d.policySanSang && !d.lechNhan
    && !r.hoiNguoiChoi && !r.chonPhia && !r.cucTri && r.lo.length === 0
    && r.vaiTro.length > 0 && r.vaiTro.every((v) => v.side === "ban-than")
    && r.so.every((s) => !(s.loai === "TAN_CONG" && !s.voTrucTiep));
}

export const CUM_EXECUTOR_PHE3_G09 = dongBangSau(
  PHE3_POLICY.filter(trongCum).map((r) => r.key));
const CUM_SET = new Set(CUM_EXECUTOR_PHE3_G09);

// Truong dau vao duoc phep: thua truong (ke ca context/ve/so client tiem)
// la hong, khong bo qua im lang.
export const TRUONG_EXECUTOR_PHE3_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "targets",
  "context", "options",
]);
const FIELD_SET = new Set(TRUONG_EXECUTOR_PHE3_G09);

let config = { enabled: false, allowlist: new Set() };

export function configureExecutorPhe3G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && CUM_SET.has(key)) allowlist.add(key); // ngoai cum/la: bo qua
  }
  config = { enabled: enabled === true, allowlist };
  return executorPhe3ConfigSummaryG09();
}

export function executorPhe3ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

export function executorPhe3SummaryG09() {
  const rows = CUM_EXECUTOR_PHE3_G09.map((k) => findPhe3Policy(k));
  return {
    cum: rows.length,
    khoaDuyNhat: CUM_SET.size,
    tuong: new Set(rows.map((r) => r.heroCode)).size,
    slot1: rows.filter((r) => r.slot === 1).length,
    slot2: rows.filter((r) => r.slot === 2).length,
    slot3: rows.filter((r) => r.slot > 2).length,
    so: rows.reduce((n, r) => n + r.so.length, 0),
    op: rows.reduce((n, r) => n + r.hieuUng.length, 0),
    soTanCongChoChotH13: rows.reduce((n, r) => n
      + r.so.filter((s) => s.loai === "TAN_CONG" && !s.voTrucTiep).length, 0),
    thiHanhHieuUng: 0,
  };
}

// Ke hoach kho fail-closed. Thuan: khong sua input/snapshot, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, van thiHanhHieuUng=false.
export function keHoachExecutorPhe3G09(input = {}) {
  const nhuong = dongBangSau({
    quyetDinh: "NHUONG_LEGACY", code: null,
    thiHanhHieuUng: false, dotBien: false,
  });
  if (!input || typeof input !== "object" || Array.isArray(input)) return nhuong;
  const key = String(input.skillId ?? "").trim().toUpperCase();
  if (!config.enabled || !config.allowlist.has(key)) return nhuong;

  const chan = (code) => dongBangSau({
    quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: key,
    thiHanhHieuUng: false, dotBien: false,
  });
  const proto = Object.getPrototypeOf(input);
  if (proto !== Object.prototype && proto !== null) return chan("EXECUTOR_SAI_PROTOTYPE");
  for (const k of Object.keys(input)) {
    if (!FIELD_SET.has(k)) return chan("EXECUTOR_TRUONG_LA");
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const policy = findPhe3Policy(key);
  if (!policy || !CUM_SET.has(key)) return chan("NGOAI_CUM_EXECUTOR_PHE3");
  const descriptor = findDescriptorG09(key);
  if (!descriptor || !descriptor.policySanSang || descriptor.lechNhan) {
    return chan("DESCRIPTOR_KHONG_KHOP_CUM");
  }
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  // Options chat: chi luaChon (engine cap theo serverContext); prompt/
  // phiaChon/yeuCauThangDaChot client tiem -> chan. Executor tu ep
  // yeuCauThangDaChot=true khi goi plan, khong cho tat kiem thang H13.
  const options = input.options ?? {};
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    return chan("OPTIONS_RAC");
  }
  for (const k of Object.keys(options)) {
    if (k !== "luaChon") return chan("OPTIONS_TRUONG_LA");
  }
  // Context chat: chi trigger/soLanDaDungTrongKy + khoa dieu kien/yeu cau
  // cua chinh policy nay; khoa la (so client tiem) -> chan.
  const context = input.context ?? {};
  if (!context || typeof context !== "object" || Array.isArray(context)) {
    return chan("CONTEXT_RAC");
  }
  const contextChoPhep = new Set(["trigger", "soLanDaDungTrongKy",
    ...policy.dieuKienContext.map((d) => d.khoa),
    ...policy.yeuCau.filter((y) => y.phamVi === "context").map((y) => y.truong)]);
  for (const k of Object.keys(context)) {
    if (!contextChoPhep.has(k)) return chan("CONTEXT_TRUONG_LA");
  }
  // Muc tieu chat hon plan: moi vai tro phai la chinh actor (ban-than),
  // cung kieu + cung gia tri id; vai thua de plan chan VAI_TRO_THUA.
  const targets = input.targets ?? {};
  if (!targets || typeof targets !== "object" || Array.isArray(targets)) {
    return chan("TARGETS_RAC");
  }
  for (const v of policy.vaiTro) {
    const t = targets[v.role];
    if (t !== undefined && !(typeof t?.id === typeof input.actor?.id
        && t?.id === input.actor?.id)) {
      return chan("SAI_PHIA_BAN_THAN");
    }
  }
  const plan = planPhe3Effect({
    key, actor: input.actor, targets, context,
    options: { luaChon: options.luaChon, yeuCauThangDaChot: true },
  });
  if (!plan.ok) return chan(plan.code);
  // Guard kep thang: ke hoach kho chi ra khi moi so thang da ro.
  if (plan.so.some((s) => s.trangThaiThang !== "DA_RO")) {
    return chan("THANG_TAN_CONG_CHO_CHOT_H13");
  }
  return dongBangSau({
    quyetDinh: "KE_HOACH_KHO",
    code: null,
    handlerKey: key,
    heroCode: descriptor.heroCode,
    slot: descriptor.slot,
    trigger: context.trigger,
    vaiTro: plan.vaiTro,
    so: plan.so, // so dich tu cong thuc policy, thang da ro, khong nhan lai
    hieuUng: plan.hieuUng.map((h) => ({
      op: h.op, role: h.role, targetId: h.targetId, dieuKien: h.dieuKien,
      tenSo: h.so?.ten ?? null, dich: h.so?.dich ?? null,
    })),
    thiHanhHieuUng: false,
    dotBien: false,
  });
}
