// G09 song tiep (staging, co mac dinh TAT allowlist RONG): executor
// KE HOACH KHO (dry-run) cho cum an toan phe4. KHONG thi hanh hieu ung,
// KHONG dot bien state, KHONG doi so can bang, KHONG mo allowlist that,
// KHONG noi vao gameEngine trong song nay.
//
// Cum chon (khong can phan luat/can bang moi): policy phe4 da chuan
// (POLICY_PHE4, heSo=1, so dich da nam trong text chuan + legacy),
// prompt.can=false, cucTri=null, lechText=false, phia ban-than/toan-ban/
// dich xac dinh. Dem that tu POLICY_PHE4 luc chay (khong chep so cung
// vao logic). Khoa ngoai cum / chua policy / lech nhan -> fail-closed
// khi co bat, nhuong legacy khi co tat. Ke hoach tra ve chi de engine
// doi chieu o song sau; thiHanhHieuUng=false cung, dotBien=false cung.
import { POLICY_PHE4, findPolicyPhe4, precheckPhe4 } from "./policyPhe4.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

const PHIA_AN_TOAN = new Set(["ban-than", "toan-ban", "dich"]);

export const CUM_EXECUTOR_PHE4_G09 = dongBangSau(
  POLICY_PHE4
    .filter((r) => !r.prompt.can && !r.cucTri && !r.lechText
      && PHIA_AN_TOAN.has(r.phia))
    .map((r) => r.key));
const CUM_SET = new Set(CUM_EXECUTOR_PHE4_G09);

// Truong dau vao duoc phep: thua truong (ke ca context/ve/so client tiem)
// la hong, khong bo qua im lang.
export const TRUONG_EXECUTOR_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "targets", "players",
]);
const FIELD_SET = new Set(TRUONG_EXECUTOR_G09);

let config = { enabled: false, allowlist: new Set() };

export function configureExecutorPhe4G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && CUM_SET.has(key)) allowlist.add(key); // ngoai cum/la: bo qua
  }
  config = { enabled: enabled === true, allowlist };
  return executorPhe4ConfigSummaryG09();
}

export function executorPhe4ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

export function executorPhe4SummaryG09() {
  return {
    cum: CUM_EXECUTOR_PHE4_G09.length,
    khoaDuyNhat: CUM_SET.size,
    tuong: new Set(CUM_EXECUTOR_PHE4_G09
      .map((k) => findPolicyPhe4(k).heroId)).size,
    slot1: CUM_EXECUTOR_PHE4_G09
      .filter((k) => findPolicyPhe4(k).slot === 1).length,
    slot2: CUM_EXECUTOR_PHE4_G09
      .filter((k) => findPolicyPhe4(k).slot === 2).length,
    slot3: CUM_EXECUTOR_PHE4_G09
      .filter((k) => findPolicyPhe4(k).slot > 2).length,
    so: CUM_EXECUTOR_PHE4_G09
      .reduce((n, k) => n + findPolicyPhe4(k).so.length, 0),
    thiHanhHieuUng: 0,
  };
}

// Ke hoach kho fail-closed. Thuan: khong sua input/snapshot, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, van thiHanhHieuUng=false.
export function keHoachExecutorPhe4G09(input = {}) {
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
  const policy = findPolicyPhe4(key);
  if (!policy || !CUM_SET.has(key)) return chan("NGOAI_CUM_EXECUTOR_PHE4");
  const descriptor = findDescriptorG09(key);
  if (!descriptor || descriptor.policyTrangThai !== "POLICY_PHE4"
      || descriptor.lechNhan) return chan("DESCRIPTOR_KHONG_KHOP_CUM");
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  // Muc tieu chat hon precheck: ban-than chi trong/chinh actor, toan-ban
  // khong muc tieu rieng; dich bat buoc co muc tieu (precheck xet phia).
  const targets = input.targets ?? {};
  if (!targets || typeof targets !== "object" || Array.isArray(targets)) {
    return chan("TARGETS_RAC");
  }
  if (policy.phia === "toan-ban" && targets.mucTieu !== undefined) {
    return chan("TOAN_BAN_KHONG_MUC_TIEU_RIENG");
  }
  if (policy.phia === "ban-than" && targets.mucTieu !== undefined
      && !(typeof targets.mucTieu === typeof input.actor?.id
        && targets.mucTieu === input.actor?.id)) {
    return chan("SAI_PHIA_BAN_THAN");
  }
  const pre = precheckPhe4({
    id: key, actor: input.actor, targets, players: input.players,
  });
  if (!pre.ok) return chan(pre.code);
  return dongBangSau({
    quyetDinh: "KE_HOACH_KHO",
    code: null,
    handlerKey: key,
    legacySkillId: policy.legacySkillId,
    heroCode: descriptor.heroCode,
    slot: descriptor.slot,
    phia: policy.phia,
    trigger: policy.trigger,
    so: pre.so, // so dich heSo=1 tu policy chuan, khong nhan thang lai
    thiHanhHieuUng: false,
    dotBien: false,
  });
}
