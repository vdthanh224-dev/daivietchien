// G09 song tiep (staging, co mac dinh TAT allowlist RONG): executor
// KE HOACH KHO (dry-run) cho cum an toan phe3 phia DICH thuan (Dong A),
// song guong cua cum ban-than executorPhe3G09. KHONG thi hanh hieu ung,
// KHONG dot bien state, KHONG doi so can bang, KHONG mo allowlist that,
// KHONG noi vao gameEngine/server.js trong song nay.
//
// Cum chon (khong can phan luat/can bang moi, loc that tu PHE3_POLICY +
// descriptor luc chay): policy da chuan + khong lech nhan, khong hoi
// nguoi choi / khong chon phia, lo rong, khong cuc tri, MOI vai tro
// phia dich, va MOI so deu thang da ro (khong so TAN_CONG cho chot
// thang H13: loai TAN_CONG ma voTrucTiep=false; TAN_CONG voTrucTiep
// giu nguyen heSo policy da chuan, khong tu nhan lai). Khoa ngoai cum /
// thang chua chot / co lo / phia khac -> khong vao allowlist; co tat
// -> nhuong legacy. Ke hoach tra ve chi de engine doi chieu o song sau;
// thiHanhHieuUng va dotBien deu false cung. So lay tu planPhe3Effect
// (cong thuc policy + chi so song actor do engine cap), khong nhan so
// client tiem.
//
// Chat hon plan o phia dich: planPhe3Effect tin truong relation tren
// muc tieu neu co (duong ghe Vuong Trieu) va so sanh id/team qua
// String() (1 va "1" trung nhau). Executor kho nay cam relation tiem,
// bat id/team actor+muc tieu cung kieu, khac nguoi, khac doi that su
// truoc khi goi plan; sai bat ky dieu nao -> chan co ma, 0 dot bien.
import { PHE3_POLICY, findPhe3Policy, planPhe3Effect } from "./handlerPhe3.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

function trongCum(r) {
  const d = findDescriptorG09(r.key);
  return Boolean(d) && d.policySanSang && !d.lechNhan
    && !r.hoiNguoiChoi && !r.chonPhia && !r.cucTri && r.lo.length === 0
    && r.vaiTro.length > 0 && r.vaiTro.every((v) => v.side === "dich")
    && r.so.every((s) => !(s.loai === "TAN_CONG" && !s.voTrucTiep));
}

export const CUM_EXECUTOR_PHE3_DICH_G09 = dongBangSau(
  PHE3_POLICY.filter(trongCum).map((r) => r.key));
const CUM_SET = new Set(CUM_EXECUTOR_PHE3_DICH_G09);

// Truong dau vao duoc phep: thua truong (ke ca context/ve/so client tiem)
// la hong, khong bo qua im lang.
export const TRUONG_EXECUTOR_PHE3_DICH_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "targets",
  "context", "options",
]);
const FIELD_SET = new Set(TRUONG_EXECUTOR_PHE3_DICH_G09);

let config = { enabled: false, allowlist: new Set() };

export function configureExecutorPhe3DichG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && CUM_SET.has(key)) allowlist.add(key); // ngoai cum/la: bo qua
  }
  config = { enabled: enabled === true, allowlist };
  return executorPhe3DichConfigSummaryG09();
}

export function executorPhe3DichConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

export function executorPhe3DichSummaryG09() {
  const rows = CUM_EXECUTOR_PHE3_DICH_G09.map((k) => findPhe3Policy(k));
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

const idHopLe = (v) => (typeof v === "string" && v.length > 0)
  || (typeof v === "number" && Number.isFinite(v));

// Ke hoach kho fail-closed. Thuan: khong sua input/snapshot, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, van thiHanhHieuUng=false.
export function keHoachExecutorPhe3DichG09(input = {}) {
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
  if (!policy || !CUM_SET.has(key)) return chan("NGOAI_CUM_EXECUTOR_PHE3_DICH");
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
  // cua chinh policy nay; khoa la (ke ca mode vuong-trieu de mo relation
  // nguoi-khac, so client tiem) -> chan.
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
  // Muc tieu chat hon plan: moi vai tro phai la dich that su theo doi,
  // cung kieu id/team, khac nguoi, khac doi; cam relation tiem (plan tin
  // truong nay) va cam id/team ep kieu String. Vai thua de plan chan
  // VAI_TRO_THUA; thieu vai de plan chan THIEU_VAI_TRO.
  const targets = input.targets ?? {};
  if (!targets || typeof targets !== "object" || Array.isArray(targets)) {
    return chan("TARGETS_RAC");
  }
  const actor = input.actor;
  if (!actor || typeof actor !== "object" || Array.isArray(actor)
      || !idHopLe(actor.id) || !idHopLe(actor.team)) {
    return chan("THIEU_DU_LIEU_NGUOI");
  }
  for (const v of policy.vaiTro) {
    const t = targets[v.role];
    if (t === undefined) continue; // plan chan THIEU_VAI_TRO
    if (!t || typeof t !== "object" || Array.isArray(t)) {
      return chan("TARGETS_RAC");
    }
    if (Object.hasOwn(t, "relation")) return chan("RELATION_TIEM_BI_CAM");
    if (!idHopLe(t.id) || !idHopLe(t.team)
        || typeof t.id !== typeof actor.id
        || typeof t.team !== typeof actor.team) {
      return chan("THIEU_DU_LIEU_NGUOI");
    }
    if (t.id === actor.id) return chan("SAI_PHIA_DICH_LA_BAN_THAN");
    if (t.team === actor.team) return chan("SAI_PHIA_DICH_LA_DONG_MINH");
  }
  const plan = planPhe3Effect({
    key, actor, targets, context,
    options: { luaChon: options.luaChon, yeuCauThangDaChot: true },
  });
  if (!plan.ok) return chan(plan.code);
  // Guard kep thang: ke hoach kho chi ra khi moi so thang da ro.
  if (plan.so.some((s) => s.trangThaiThang !== "DA_RO")) {
    return chan("THANG_TAN_CONG_CHO_CHOT_H13");
  }
  // Guard kep phia: moi vai trong ke hoach phai ghi relation dich.
  if (plan.vaiTro.some((v) => v.relation !== "dich")) {
    return chan("SAI_PHIA_MUC_TIEU");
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
