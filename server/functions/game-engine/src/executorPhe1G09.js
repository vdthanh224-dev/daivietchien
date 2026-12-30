// G09 lan11 song lon phe1 (staging, co mac dinh TAT allowlist RONG):
// executor KE HOACH KHO (dry-run) cho toan bo khoa phe1 da co policy chuan.
// KHONG thi hanh hieu ung, KHONG dot bien state, KHONG doi so can bang,
// KHONG mo allowlist that, KHONG noi vao gameEngine/server.js trong song nay.
//
// Su that phe1 (do tu REGISTRY_PHE1 + descriptor luc chay, khong chep so):
// 25 tuong / 50 ky nang / slot3=0; chi 7 khoa DD47 co policy chuan
// (POLICY_CHUAN_DD202, thang DA_CHOT_DD47, so dich da nam trong soDd47).
// 43 khoa con lai CHUA_CO_POLICY_CHUAN (gom 5 lech nhan, 5 side CHUA_RO,
// thang CHUA_CHOT_H13) -> giu fail-closed: allowlist loc bo, co bat trong
// test cung khong lap duoc ke hoach, cho phan tung ca. Cum = 7/7 khoa
// policy chuan phe1 (song lon nhat khong can phan moi): phia dong-minh/
// ban-than, co ca cucTri (4) va prompt (3) xu ly bang kiem san co cua
// policyPhe1, chat hon o cho quan he tu tinh tu id/team engine cap
// (cam tiem relation), prompt phai dung nguoi actor/muc tieu.
import {
  REGISTRY_PHE1, findPhe1, relationPhe1, kiemCucTriPhe1, kiemPromptPhe1,
} from "./policyPhe1.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

const soChuan = (r) => Array.isArray(r.soDd47) && r.soDd47.length > 0
  && r.soDd47.every((s) => s && typeof s.goc === "number"
    && Number.isFinite(s.goc) && typeof s.heSo === "number"
    && Number.isFinite(s.heSo) && s.dich === s.goc * s.heSo
    && s.loai !== "TAN_CONG"); // khong so Tan Cong nao trong cum: thang da ro

export const CUM_EXECUTOR_PHE1_G09 = dongBangSau(
  REGISTRY_PHE1
    .filter((r) => {
      const d = findDescriptorG09(r.key);
      return d && d.policySanSang && !d.lechNhan
        && r.thangTrangThai === "DA_CHOT_DD47" && soChuan(r)
        && Array.isArray(r.vaiTroDd47) && r.vaiTroDd47.length > 0
        && r.side !== "CHUA_RO";
    })
    .map((r) => r.key));
const CUM_SET = new Set(CUM_EXECUTOR_PHE1_G09);

export const TRUONG_EXECUTOR_PHE1_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "target",
  "players", "prompt", "now",
]);
const FIELD_SET = new Set(TRUONG_EXECUTOR_PHE1_G09);
const NGUOI_FIELDS = new Set(["id", "team", "alive", "heroCode"]);

let config = { enabled: false, allowlist: new Set() };

export function configureExecutorPhe1G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && CUM_SET.has(key)) allowlist.add(key); // ngoai cum/chua phan: bo qua
  }
  config = { enabled: enabled === true, allowlist };
  return executorPhe1ConfigSummaryG09();
}

export function executorPhe1ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

export function executorPhe1SummaryG09() {
  const rows = CUM_EXECUTOR_PHE1_G09.map(findPhe1);
  return {
    cum: rows.length,
    khoaDuyNhat: CUM_SET.size,
    tuong: new Set(rows.map((r) => r.heroCode)).size,
    slot1: rows.filter((r) => r.slot === 1).length,
    slot2: rows.filter((r) => r.slot === 2).length,
    slot3: rows.filter((r) => r.slot > 2).length,
    so: rows.reduce((n, r) => n + r.soDd47.length, 0),
    coCucTri: rows.filter((r) => r.cucTri).length,
    coPrompt: rows.filter((r) => r.prompt !== "khong").length,
    phe1Tong: REGISTRY_PHE1.length,
    phe1ChuaPolicy: REGISTRY_PHE1.length - rows.length,
    thiHanhHieuUng: 0,
  };
}

const laObjectThuan = (o) => {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  const p = Object.getPrototypeOf(o);
  return p === Object.prototype || p === null;
};

// Ke hoach kho fail-closed. Thuan: khong sua input, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, thiHanhHieuUng=false cung.
export function keHoachExecutorPhe1G09(input = {}) {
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
  if (!laObjectThuan(input)) return chan("EXECUTOR_SAI_PROTOTYPE");
  for (const k of Object.keys(input)) {
    if (!FIELD_SET.has(k)) return chan("EXECUTOR_TRUONG_LA");
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const policy = findPhe1(key);
  if (!policy || !CUM_SET.has(key)) return chan("NGOAI_CUM_EXECUTOR_PHE1");
  const descriptor = findDescriptorG09(key);
  if (!descriptor || !descriptor.policySanSang || descriptor.lechNhan) {
    return chan("DESCRIPTOR_KHONG_KHOP_CUM");
  }
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  // Actor/muc tieu: chi truong engine cap, cam relation/so client tiem.
  for (const [ten, nguoi] of [["actor", input.actor], ["target", input.target]]) {
    if (!laObjectThuan(nguoi)) return chan(`THIEU_${ten.toUpperCase()}_EXECUTOR`);
    for (const k of Object.keys(nguoi)) {
      if (!NGUOI_FIELDS.has(k)) return chan("NGUOI_TRUONG_LA");
    }
    if (nguoi.alive !== true) return chan(ten === "actor" ? "ACTOR_DA_CHET" : "MUC_TIEU_DA_CHET");
  }
  if (input.actor.heroCode !== policy.heroCode) return chan("SAI_NEO_TUONG_PHE1");
  const rel = relationPhe1(input.actor, input.target);
  if (!rel) return chan("DANH_TINH_RAC_HOAC_LECH_KIEU");
  const phiaOk = policy.side === "dong-minh-hoac-ban-than"
    ? (rel === "ban-than" || rel === "dong-minh-khac")
    : policy.side === rel;
  if (!phiaOk) return chan("SAI_PHIA_MUC_TIEU");
  // Prompt: dung nguoi (actor hoac muc tieu, cung kieu id), nonce + han.
  if (policy.prompt !== "khong") {
    if (input.prompt !== undefined && !laObjectThuan(input.prompt)) {
      return chan("PROMPT_RAC");
    }
    if (input.prompt) {
      for (const k of Object.keys(input.prompt)) {
        if (!["promptId", "nguoiChon", "hetHan", "daTieuThu"].includes(k)) {
          return chan("PROMPT_TRUONG_LA");
        }
      }
      const dungNguoi = [input.actor.id, input.target.id]
        .some((id) => typeof id === typeof input.prompt.nguoiChon
          && id === input.prompt.nguoiChon);
      if (!dungNguoi) return chan("PROMPT_SAI_NGUOI");
    }
    const now = typeof input.now === "number" && Number.isFinite(input.now)
      ? input.now : Date.now();
    const pr = kiemPromptPhe1(policy, input.prompt, now);
    if (!pr.ok) return chan(pr.code);
  } else if (input.prompt !== undefined) {
    return chan("PROMPT_THUA_KHONG_CAN");
  }
  // Cuc tri: players chi id/team/alive + truong cuc tri; relation tu tinh
  // tu actor (khong tin relation client khai), roi kiem bang policy goc.
  let cucTri = null;
  if (policy.cucTri) {
    if (!Array.isArray(input.players) || !input.players.length) {
      return chan("THIEU_DU_LIEU_CUC_TRI");
    }
    const sach = [];
    for (const p of input.players) {
      if (!laObjectThuan(p)) return chan("PLAYER_RAC");
      for (const k of Object.keys(p)) {
        if (!["id", "team", "alive", policy.cucTri.truong].includes(k)) {
          return chan("PLAYER_TRUONG_LA");
        }
      }
      sach.push({
        id: p.id, team: p.team, alive: p.alive,
        [policy.cucTri.truong]: p[policy.cucTri.truong],
        relation: relationPhe1(input.actor, p),
      });
    }
    const k = kiemCucTriPhe1(policy, input.target.id, sach);
    if (!k.ok) return chan(k.code);
    cucTri = { truong: policy.cucTri.truong, chon: policy.cucTri.chon,
      giaTri: k.cucTri ?? null, nhomIds: k.nhomIds ?? null };
  } else if (input.players !== undefined) {
    return chan("PLAYERS_THUA_KHONG_CAN_CUC_TRI");
  }
  return dongBangSau({
    quyetDinh: "KE_HOACH_KHO",
    code: null,
    handlerKey: key,
    heroCode: policy.heroCode,
    slot: policy.slot,
    side: policy.side,
    relation: rel,
    trigger: policy.trigger.code,
    vaiTro: policy.vaiTroDd47,
    so: policy.soDd47, // so dich thang da chot DD47, khong nhan thang lai
    cucTri,
    prompt: policy.prompt,
    thiHanhHieuUng: false,
    dotBien: false,
  });
}
