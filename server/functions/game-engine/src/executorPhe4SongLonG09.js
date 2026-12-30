// G09 lan14 song lon phe4 (staging, co mac dinh TAT allowlist RONG):
// executor KE HOACH KHO (dry-run) cho phan con lai cua phe4 ngoai cum an
// toan 19 khoa (executorPhe4G09): khoa can prompt, cuc tri, phia phu
// thuoc ngu canh (ke-gay-sat-thuong/nguoi-duoc-chon/muc-tieu-hop-le/
// nguoi-khac-bat-ky), dich va thu dong. KHONG thi hanh hieu ung, KHONG
// dot bien state, KHONG doi so can bang, KHONG mo allowlist that, KHONG
// noi vao gameEngine/server.js trong song nay.
//
// Khoa lechText (CT0010_VINH_LONG: text chuan "chon mot nguoi" vs legacy
// chat hon "dong minh") KHONG vao cum: cho phan nhan, allowlist loc bo,
// co bat cung khong lap ke hoach. Tong doi chieu: 19 cum an toan + cum
// song lon nay + khoa cho phan = 50 khoa phe4 (25 tuong x 2 slot).
// So dich heSo=1 tu policy chuan, cam nhan thang lai (H2/H13).
// Prompt: ve server cap (nguoiChon/nonce/hetHan/daDung=false) + now
// server cap; thieu/het han/da dung/sai nguoi/truong la -> fail-closed.
// Thu dong (passive): ke hoach ghi kichHoat=false, khong fire.
import { POLICY_PHE4, findPolicyPhe4, precheckPhe4 } from "./policyPhe4.js";
import { CUM_EXECUTOR_PHE4_G09 } from "./executorPhe4G09.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

const CUM_AN_TOAN = new Set(CUM_EXECUTOR_PHE4_G09);

export const KHOA_CHO_PHAN_PHE4_G09 = dongBangSau(
  POLICY_PHE4.filter((r) => r.lechText).map((r) => r.key));

export const CUM_EXECUTOR_PHE4_SONG_LON_G09 = dongBangSau(
  POLICY_PHE4
    .filter((r) => !CUM_AN_TOAN.has(r.key) && !r.lechText)
    .map((r) => r.key));
const CUM_SET = new Set(CUM_EXECUTOR_PHE4_SONG_LON_G09);

export const TRUONG_EXECUTOR_PHE4_SONG_LON_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "targets",
  "players", "prompt", "now",
]);
const FIELD_SET = new Set(TRUONG_EXECUTOR_PHE4_SONG_LON_G09);
const PROMPT_FIELD_SET = new Set(["nguoiChon", "nonce", "hetHan", "daDung"]);

let config = { enabled: false, allowlist: new Set() };

export function configureExecutorPhe4SongLonG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    // Ngoai cum song lon (cum an toan 19, lechText cho phan, la,
    // prototype) bi loc: moi cum mot cong rieng, khong mo lan.
    if (key && CUM_SET.has(key)) allowlist.add(key);
  }
  config = { enabled: enabled === true, allowlist };
  return executorPhe4SongLonConfigSummaryG09();
}

export function executorPhe4SongLonConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

export function executorPhe4SongLonSummaryG09() {
  const rows = CUM_EXECUTOR_PHE4_SONG_LON_G09.map((k) => findPolicyPhe4(k));
  const dem = (f) => rows.filter(f).length;
  return {
    cum: rows.length,
    khoaDuyNhat: CUM_SET.size,
    tuong: new Set(rows.map((r) => r.heroId)).size,
    slot1: dem((r) => r.slot === 1),
    slot2: dem((r) => r.slot === 2),
    slot3: dem((r) => r.slot > 2),
    prompt: dem((r) => r.prompt.can),
    cucTri: dem((r) => !!r.cucTri),
    thuDong: dem((r) => r.trigger === "passive"),
    keGaySatThuong: dem((r) => r.phia === "ke-gay-sat-thuong"),
    dich: dem((r) => r.phia === "dich"),
    so: rows.reduce((n, r) => n + r.so.length, 0),
    cumAnToan: CUM_EXECUTOR_PHE4_G09.length,
    choPhan: KHOA_CHO_PHAN_PHE4_G09.length,
    tongPhe4: POLICY_PHE4.length,
    thiHanhHieuUng: 0,
  };
}

// Ke hoach kho fail-closed. Thuan: khong sua input/snapshot, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, thiHanhHieuUng=false.
export function keHoachExecutorPhe4SongLonG09(input = {}) {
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
  if (!policy || !CUM_SET.has(key)) return chan("NGOAI_CUM_EXECUTOR_PHE4_SONG_LON");
  const descriptor = findDescriptorG09(key);
  if (!descriptor || descriptor.policyTrangThai !== "POLICY_PHE4"
      || descriptor.lechNhan) return chan("DESCRIPTOR_KHONG_KHOP_CUM");
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  // Prompt chat hon precheck: thua prompt/now o khoa khong can prompt la
  // hong; khoa can prompt thi ve phai dung schema, now server cap huu han.
  if (policy.prompt.can) {
    if (typeof input.now !== "number" || !Number.isFinite(input.now)) {
      return chan("THIEU_NOW_SERVER_CAP");
    }
    const p = input.prompt;
    if (!p || typeof p !== "object" || Array.isArray(p)) {
      return chan("CHO_NGUOI_CHOI_CHON");
    }
    for (const k of Object.keys(p)) {
      if (!PROMPT_FIELD_SET.has(k)) return chan("PROMPT_TRUONG_LA");
    }
  } else {
    if (input.prompt !== undefined) return chan("PROMPT_THUA");
    if (input.now !== undefined) return chan("NOW_THUA");
  }
  const targets = input.targets ?? {};
  if (!targets || typeof targets !== "object" || Array.isArray(targets)) {
    return chan("TARGETS_RAC");
  }
  // Moi khoa cum song lon deu can muc tieu xac dinh (dich/nguoi-khac/
  // ke-gay/muc-tieu-hop-le/nguoi-duoc-chon, hoac cuc tri toan-ban):
  // engine cap dung nguoi, executor khong tu chon/doan phia ngu canh.
  if (targets.mucTieu === undefined) return chan("THIEU_MUC_TIEU");
  const pre = precheckPhe4({
    id: key, actor: input.actor, targets, players: input.players,
    prompt: input.prompt, now: input.now,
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
    promptCan: policy.prompt.can,
    cucTri: policy.cucTri ? { ...policy.cucTri } : null,
    mucTieu: targets.mucTieu,
    so: pre.so, // so dich heSo=1 tu policy chuan, khong nhan thang lai
    kichHoat: policy.trigger !== "passive", // thu dong khong fire
    thiHanhHieuUng: false,
    dotBien: false,
  });
}
