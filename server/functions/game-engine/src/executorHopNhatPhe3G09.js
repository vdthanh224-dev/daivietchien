// G09 lan03 tang-toc24 (candidate kho, co mac dinh TAT, allowlist RONG;
// thay ban lan04 tang-toc22/lan14 tang-toc23 cung duong dan dich):
// Phan 2026-12-31 so sat thuong TAN_CONG tu ky nang GIU SO GOC text,
// khong nhan 2,5 (x2,5 chi Vo khi Tram o engine), giam phang giu nguyen.
// Executor KE HOACH KHO HOP NHAT phe3 mo 30 -> 40 khoa: 10 khoa TAN_CONG
// THUAN thang (chan song lon chi THANG_TAN_CONG_CHO_CHOT_H13) vao sach
// voi dich=GOC; 10 khoa con CO_LO (ke ca kem TAN_CONG) giu CHAN.
// KHONG thi hanh hieu ung, KHONG dot bien state, KHONG doi luat/can bang/
// kinh te, KHONG mo allowlist that, KHONG noi vao gameEngine/server.js
// trong lan nay. thiHanhHieuUng va dotBien deu false cung.
//
// Chat hon song lon (lo that do bang probe truoc va, log/probe-truoc-va.txt):
// - Cam relation tiem tren muc tieu (song lon tin relation: dich khai
//   dong-minh-khac van qua) va cam context.mode (duong nguoi-khac Vuong
//   Trieu cho qua khi chua phan quan he da biet — giu fail-closed).
// - Cam ep kieu id/team (1 va "1" khac nhau; team 1 vs "1" khong la
//   dong minh), quan he tu suy tu id/team cung kieu theo tung vai.
// - Khong nhan truong now (now=0 qua han prompt); han prompt so voi
//   dong ho that trong planPhe3Effect.
// - Prompt/phiaChon thua khi policy khong hoi/chon phia -> chan; luaChon
//   chi khoa bat buoc cua chinh policy; actor/target chi truong policy
//   can (stats chi chiSo cong thuc dung), truong la -> chan co ma.
// Khoa con chan khac thang (CO_LO/CUC_TRI/CHUA_POLICY/LECH_NHAN) khong
// bao gio vao allowlist. Bang song lon goc chua doi: lop nay loc bo ma
// thang da duoc phan, giu nguyen moi ma chan con lai (khong tu mo lo).
import { findPhe3Policy, planPhe3Effect } from "./handlerPhe3.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import {
  BANG_SONG_LON_PHE3_G09,
} from "./executorPolicyPhe3SongLonG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

const BANG_SET = new Map(BANG_SONG_LON_PHE3_G09.map((r) => [r.key, r]));
// Ma chan con lai sau phan so goc: bo THANG_TAN_CONG_CHO_CHOT_H13, giu
// CO_LO va moi ma khac. Sach = khong con ma nao (40); chan = 10 CO_LO.
export const chanConLaiPhe3G09 = (r) =>
  r.chan.filter((c) => c !== "THANG_TAN_CONG_CHO_CHOT_H13");
export const KHOA_HOP_NHAT_PHE3_G09 = dongBangSau(BANG_SONG_LON_PHE3_G09
  .filter((r) => chanConLaiPhe3G09(r).length === 0).map((r) => r.key));
export const KHOA_TAN_CONG_THUAN_DA_MO_PHE3_G09 = dongBangSau(
  BANG_SONG_LON_PHE3_G09.filter((r) => r.chan.length === 1
    && r.chan[0] === "THANG_TAN_CONG_CHO_CHOT_H13").map((r) => r.key));
const SAN_SANG_SET = new Set(KHOA_HOP_NHAT_PHE3_G09);

export function tongKetHopNhatPhe3G09() {
  const mauPhia = {};
  let op = 0; let so = 0;
  for (const k of KHOA_HOP_NHAT_PHE3_G09) {
    const r = BANG_SET.get(k); const p = findPhe3Policy(k);
    const mau = r.vaiTro.map((v) => v.side).sort().join("+") || "(khong-vai)";
    mauPhia[mau] = (mauPhia[mau] ?? 0) + 1;
    op += p.hieuUng.length; so += p.so.length;
  }
  const chanTheoMa = {};
  for (const r of BANG_SONG_LON_PHE3_G09) {
    for (const c of chanConLaiPhe3G09(r)) {
      chanTheoMa[c] = (chanTheoMa[c] ?? 0) + 1;
    }
  }
  return {
    kyNangPhe3: BANG_SONG_LON_PHE3_G09.length,
    sanSangKeHoachKho: KHOA_HOP_NHAT_PHE3_G09.length,
    chanFailClosed: BANG_SONG_LON_PHE3_G09.length - KHOA_HOP_NHAT_PHE3_G09.length,
    khoaTanCongThuanDaMo: KHOA_TAN_CONG_THUAN_DA_MO_PHE3_G09.length,
    chanTheoMa, mauPhia, so, op, thiHanhHieuUng: 0,
  };
}

// Khong co "now": han prompt khong duoc client/engine tiem lui dong ho.
export const TRUONG_HOP_NHAT_PHE3_G09 = dongBangSau([
  "skillId", "descriptor", "serverContext", "actor", "targets",
  "context", "options",
]);
const FIELD_SET = new Set(TRUONG_HOP_NHAT_PHE3_G09);

let config = { enabled: false, allowlist: new Set() };

const laObjectSach = (v) => Boolean(v) && typeof v === "object"
  && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype
    || Object.getPrototypeOf(v) === null);
const idHopLe = (v) => (typeof v === "string" && v.length > 0)
  || (typeof v === "number" && Number.isFinite(v));

export function configureHopNhatPhe3G09(input = {}) {
  const src = laObjectSach(input) ? input : {};
  for (const k of Object.keys(src)) {
    if (k !== "enabled" && k !== "skills") { /* truong la: bo qua, khong mo */ }
  }
  const raw = Array.isArray(src.skills) ? src.skills
    : typeof src.skills === "string" ? src.skills.split(/[\s,;]+/) : [];
  const allowlist = new Set();
  for (const item of raw) {
    if (typeof item !== "string") continue; // khong ep kieu khoa
    const key = item.trim().toUpperCase();
    if (key && SAN_SANG_SET.has(key)) allowlist.add(key);
  }
  config = { enabled: src.enabled === true, allowlist };
  return hopNhatPhe3ConfigSummaryG09();
}

export function hopNhatPhe3ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

// Quan he suy chat tu id/team cung kieu; null = thieu/sai kieu.
function quanHeChat(actor, target) {
  if (!idHopLe(actor.id) || !idHopLe(target.id)
      || typeof actor.id !== typeof target.id) return null;
  if (actor.id === target.id) {
    if (!idHopLe(actor.team) || !idHopLe(target.team)
        || typeof actor.team !== typeof target.team
        || actor.team !== target.team) return null;
    return "ban-than";
  }
  if (!idHopLe(actor.team) || !idHopLe(target.team)
      || typeof actor.team !== typeof target.team) return null;
  return actor.team === target.team ? "dong-minh-khac" : "dich";
}
function phiaChoPhep(side, relation) {
  if (side === "dong-minh-hoac-ban-than") {
    return relation === "ban-than" || relation === "dong-minh-khac";
  }
  if (side === "dich-hoac-dong-minh-khac") {
    return relation === "dich" || relation === "dong-minh-khac";
  }
  if (side === "toan-bo-khong-khoa-doi") return relation !== null;
  return side === relation;
}

// Ke hoach kho fail-closed. Thuan: khong sua input/snapshot, khong thi hanh.
// - Co tat / ngoai allowlist: NHUONG_LEGACY (tran that khong doi).
// - Co bat + allowlist (chi trong test): moi sai lech -> CHAN co ma truoc
//   moi dot bien; dat -> KE_HOACH_KHO dong bang, van thiHanhHieuUng=false.
export function keHoachHopNhatPhe3G09(input = {}) {
  const nhuong = dongBangSau({
    quyetDinh: "NHUONG_LEGACY", code: null,
    thiHanhHieuUng: false, dotBien: false,
  });
  if (!laObjectSach(input)) return nhuong;
  if (typeof input.skillId !== "string") return nhuong;
  const key = input.skillId.trim().toUpperCase();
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
  if (!dong || !policy) return chan("NGOAI_HOP_NHAT_PHE3");
  if (chanConLaiPhe3G09(dong).length) {
    return chan("KHOA_DANG_CHAN_FAIL_CLOSED",
      { chan: chanConLaiPhe3G09(dong) });
  }
  const descriptor = findDescriptorG09(key);
  if (!descriptor || !descriptor.policySanSang || descriptor.lechNhan) {
    return chan("DESCRIPTOR_KHONG_KHOP_HOP_NHAT");
  }
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }

  // Actor chat: chi truong policy can; stats chi chiSo cong thuc dung.
  const actor = input.actor;
  if (!laObjectSach(actor)) return chan("ACTOR_RAC");
  const chiSoDung = new Set(policy.so
    .filter((s) => s.congThuc?.chiSo).map((s) => s.congThuc.chiSo));
  const actorChoPhep = new Set(["id", "team", "heroCode", "alive",
    "hp", "maxHp", "handCount", "lostSkills",
    ...(chiSoDung.size ? ["stats"] : []),
    ...policy.yeuCau.filter((y) => y.phamVi === "actor").map((y) => y.truong)]);
  for (const k of Object.keys(actor)) {
    if (!actorChoPhep.has(k)) return chan("ACTOR_TRUONG_LA", { truong: k });
  }
  if (!idHopLe(actor.id) || !idHopLe(actor.team)) {
    return chan("THIEU_DU_LIEU_NGUOI", { role: "actor" });
  }
  if (actor.stats !== undefined) {
    if (!laObjectSach(actor.stats)) return chan("STATS_RAC");
    for (const [k, v] of Object.entries(actor.stats)) {
      if (!chiSoDung.has(k)) return chan("STATS_TRUONG_LA", { truong: k });
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
        return chan("STATS_SAI_GIA_TRI", { truong: k });
      }
    }
  }
  if (actor.lostSkills !== undefined
      && (!Array.isArray(actor.lostSkills)
        || actor.lostSkills.some((x) => typeof x !== "string"))) {
    return chan("LOST_SKILLS_RAC");
  }

  // Options chat theo dung nhu cau policy.
  const options = input.options ?? {};
  if (!laObjectSach(options)) return chan("OPTIONS_RAC");
  const canPrompt = Boolean(policy.hoiNguoiChoi || policy.chonPhia);
  for (const k of Object.keys(options)) {
    if (!["prompt", "phiaChon", "luaChon"].includes(k)) {
      return chan("OPTIONS_TRUONG_LA", { truong: k });
    }
  }
  if (!canPrompt && options.prompt !== undefined) return chan("PROMPT_THUA");
  if (!policy.chonPhia && options.phiaChon !== undefined) {
    return chan("PHIA_CHON_THUA");
  }
  if (options.prompt !== undefined) {
    const p = options.prompt;
    if (!laObjectSach(p)) return chan("PROMPT_RAC");
    for (const k of Object.keys(p)) {
      if (!["promptId", "nguoiChon", "hetHan", "daTieuThu"].includes(k)) {
        return chan("PROMPT_TRUONG_LA", { truong: k });
      }
    }
    if (!idHopLe(p.promptId)) return chan("PROMPT_THIEU_ID");
    if (typeof p.nguoiChon !== typeof actor.id || p.nguoiChon !== actor.id) {
      return chan("PROMPT_SAI_NGUOI_CHON");
    }
    if (typeof p.hetHan !== "number" || !Number.isFinite(p.hetHan)) {
      return chan("PROMPT_HET_HAN");
    }
    if (p.daTieuThu !== undefined && typeof p.daTieuThu !== "boolean") {
      return chan("PROMPT_RAC");
    }
  }
  const luaChon = options.luaChon ?? {};
  if (!laObjectSach(luaChon)) return chan("LUA_CHON_RAC");
  const luaChonChoPhep = new Set(policy.luaChonBatBuoc.map((l) => l.khoa));
  for (const k of Object.keys(luaChon)) {
    if (!luaChonChoPhep.has(k)) return chan("LUA_CHON_TRUONG_LA", { truong: k });
  }

  // Context chat: khong mode (cam duong nguoi-khac khi chua phan).
  const context = input.context ?? {};
  if (!laObjectSach(context)) return chan("CONTEXT_RAC");
  const contextChoPhep = new Set(["trigger", "soLanDaDungTrongKy",
    ...policy.dieuKienContext.map((d) => d.khoa),
    ...policy.yeuCau.filter((y) => y.phamVi === "context").map((y) => y.truong)]);
  for (const k of Object.keys(context)) {
    if (!contextChoPhep.has(k)) return chan("CONTEXT_TRUONG_LA", { truong: k });
  }

  // Muc tieu chat tung vai: du vai, khong vai thua, cam relation tiem,
  // quan he suy cung kieu dung phia, khong trung nguoi hai vai.
  const targets = input.targets ?? {};
  if (!laObjectSach(targets)) return chan("TARGETS_RAC");
  const roleSet = new Set(policy.vaiTro.map((v) => v.role));
  for (const role of Object.keys(targets)) {
    if (!roleSet.has(role)) return chan("VAI_TRO_THUA", { role });
  }
  const quanHeTheoRole = new Map();
  const daDung = new Map();
  for (const spec of policy.vaiTro) {
    const t = targets[spec.role];
    if (t === undefined) return chan("THIEU_VAI_TRO", { role: spec.role });
    if (!laObjectSach(t)) return chan("TARGETS_RAC", { role: spec.role });
    if (Object.hasOwn(t, "relation")) {
      return chan("RELATION_TIEM_BI_CAM", { role: spec.role });
    }
    const targetChoPhep = new Set(["id", "team", "alive", "handCount",
      ...(policy.khoangCach?.role === spec.role ? ["kcTuActor"] : []),
      ...policy.yeuCau.filter((y) => y.phamVi === spec.role).map((y) => y.truong)]);
    for (const k of Object.keys(t)) {
      if (!targetChoPhep.has(k)) {
        return chan("TARGET_TRUONG_LA", { role: spec.role, truong: k });
      }
    }
    const relation = quanHeChat(actor, t);
    if (!relation) return chan("THIEU_DU_LIEU_NGUOI", { role: spec.role });
    if (!phiaChoPhep(spec.side, relation)) {
      return chan("SAI_PHIA_MUC_TIEU",
        { role: spec.role, side: spec.side, relation });
    }
    if (policy.chonPhia && options.phiaChon !== relation) {
      return chan("SAI_PHIA_DA_CHON", { role: spec.role, relation });
    }
    const khoaNguoi = `${typeof t.id}:${String(t.id)}`;
    if (daDung.has(khoaNguoi)) {
      return chan("TRUNG_NGUOI_HAI_VAI",
        { role: spec.role, trungVoi: daDung.get(khoaNguoi) });
    }
    daDung.set(khoaNguoi, spec.role);
    quanHeTheoRole.set(spec.role, relation);
  }

  const plan = planPhe3Effect({
    key, actor, targets, context,
    options: {
      prompt: options.prompt, phiaChon: options.phiaChon,
      luaChon, yeuCauThangDaChot: false, // thang da phan: so goc o duoi
    },
    // Khong truyen now: plan dung dong ho that.
  });
  if (!plan.ok) return chan(plan.code);
  // So goc: policy cu dich=goc*2,5 (TAN_CONG, ke ca Vo truc tiep) bi ha
  // ve dich=goc, heSo=1; dich lech ca hai muc -> chan thang lech. Neu
  // policy goc sau nay da tra dich=goc thi giu nguyen (idempotent).
  const soGoc = [];
  for (const x of plan.so) {
    const dichHopLe = x.loai === "TAN_CONG"
      ? (x.dich === x.goc || x.dich === x.goc * 2.5)
      : x.dich === x.goc;
    if (!Number.isFinite(x.goc) || x.goc < 0 || !dichHopLe) {
      return chan("SO_THANG_LECH_SO_GOC", { ten: x.ten });
    }
    soGoc.push({ ...x, dich: x.goc, heSo: 1, trangThaiThang: "DA_RO",
      thangPhan: "SO_GOC_KHONG_NHAN_2_5" });
  }
  const dichTheoTen = new Map(soGoc.map((x) => [x.ten, x.dich]));
  for (const v of plan.vaiTro) {
    if (v.relation !== quanHeTheoRole.get(v.role)) {
      return chan("SAI_PHIA_MUC_TIEU", { role: v.role, relation: v.relation });
    }
  }
  return dongBangSau({
    quyetDinh: "KE_HOACH_KHO",
    code: "DAT",
    handlerKey: key,
    heroCode: descriptor.heroCode,
    slot: descriptor.slot,
    trigger: context.trigger,
    vaiTro: plan.vaiTro,
    so: soGoc,
    hieuUng: plan.hieuUng.map((h) => ({
      op: h.op, role: h.role, targetId: h.targetId, dieuKien: h.dieuKien,
      tenSo: h.so?.ten ?? null,
      dich: h.so ? dichTheoTen.get(h.so.ten) : null,
    })),
    thiHanhHieuUng: false,
    dotBien: false,
  });
}
