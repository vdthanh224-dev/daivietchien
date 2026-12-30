// G09 lan04 tang-toc (staging, co mac dinh TAT, allowlist RONG):
// executor NGUYEN THUY ke hoach kho (dry-run) cho cac thao tac dung chung:
// rut/bo bai, linh, tai nguyen, hoi mau. KHONG thi hanh hieu ung that,
// KHONG dot bien state, KHONG noi vao gameEngine/server.js, KHONG mo
// allowlist that. Co tat/ngoai allowlist -> NHUONG_LEGACY nguyen ven.
// Bat trong test -> fail-closed co ma truoc moi dot bien; dat -> KE_HOACH_KHO
// dong bang sau, thiHanhHieuUng=false, dotBien=false cung.
//
// Hang so da phan (khong doi trong lan nay):
// - Cam Nang: 1 diem = 120 sat thuong, 3 diem = 360 (120 x diem).
// - Mieng Trau: Tram ke tiep trong luot +87,5, toi da 1 Mieng Trau/luot.
// - Bo tran hoi: ke hoach hoi KHONG ap tran hoi theo luot
//   (healCapRemaining); chi giu tran maxHp cua tuong (chua phan vuot maxHp).
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

export const SAT_THUONG_CAM_NANG_1_DIEM_G09 = 120;
export const SAT_THUONG_CAM_NANG_3_DIEM_G09 = 360;
export const CONG_MIENG_TRAU_G09 = 87.5;
export const TRAN_HOI_G09 = null; // bo tran hoi theo luot

export const OP_NGUYEN_THUY_G09 = dongBangSau([
  "RUT_BAI", "BO_BAI", "LINH_CONG", "LINH_TRU",
  "TAI_NGUYEN_CONG", "TAI_NGUYEN_TRU", "HOI_MAU",
  "SAT_THUONG_CAM_NANG", "CONG_MIENG_TRAU",
]);
const OP_SET = new Set(OP_NGUYEN_THUY_G09);
const FIELD_SET = new Set(["skillId", "descriptor", "serverContext", "snapshot", "steps"]);
const STEP_FIELD_SET = new Set(["op", "seat", "soLuong", "cardIds", "loai", "diem", "nguonLinh"]);
const PLAYER_FIELD_SET = new Set(["seat", "alive", "hp", "maxHp", "hand",
  "soldiersRemaining", "soldiersTemp", "resources", "miengTrauDaDungLuot"]);

let config = { enabled: false, allowlist: new Set() };

export function configureExecutorNguyenThuyG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    const d = key ? findDescriptorG09(key) : null;
    // Chi khoa policy chuan + khong lech nhan moi vao duoc allowlist;
    // khoa la/chua policy/lech nhan/prototype bi loc bo.
    if (d && d.policySanSang && !d.lechNhan) allowlist.add(key);
  }
  config = { enabled: enabled === true, allowlist };
  return executorNguyenThuyConfigSummaryG09();
}

export function executorNguyenThuyConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

// Phan loai op policy (phe2 chuoi / phe3 object) ve nguyen thuy lan nay.
// Op khong thuoc cum rut/bo/linh/tai-nguyen/hoi -> null (con lai, khong doan).
export function phanLoaiOpNguyenThuyG09(op) {
  const o = String(op ?? "").split(":")[0];
  if (!o) return null;
  if (/(^|-)rut(-|$)|rut-la|rut-bai|rut-them/.test(o)) return "RUT_BAI";
  if (/bo-la|bo-bai/.test(o)) return "BO_BAI";
  if (/linh/.test(o)) return "LINH";
  if (/tru-bai/.test(o)) return "TAI_NGUYEN";
  if (/^hoi(-|$)|hoi-mau/.test(o)) return "HOI_MAU";
  return null;
}

const laSoNguyenDuong = (v) => Number.isInteger(v) && v > 0;
const laSoDuong = (v) => typeof v === "number" && Number.isFinite(v) && v > 0;
const protoOk = (o) => {
  const p = Object.getPrototypeOf(o);
  return p === Object.prototype || p === null;
};

export function keHoachExecutorNguyenThuyG09(input = {}) {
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
  if (!protoOk(input)) return chan("EXECUTOR_SAI_PROTOTYPE");
  for (const k of Object.keys(input)) {
    if (!FIELD_SET.has(k)) return chan("EXECUTOR_TRUONG_LA");
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const descriptor = findDescriptorG09(key);
  if (!descriptor || !descriptor.policySanSang || descriptor.lechNhan) {
    return chan("DESCRIPTOR_KHONG_KHOP_CUM");
  }
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  const snap = input.snapshot;
  if (!snap || typeof snap !== "object" || Array.isArray(snap) || !protoOk(snap)) {
    return chan("SNAPSHOT_RAC");
  }
  for (const k of Object.keys(snap)) {
    if (k !== "players" && k !== "deckCount") return chan("SNAPSHOT_TRUONG_LA");
  }
  if (!Array.isArray(snap.players) || snap.players.length === 0) {
    return chan("SNAPSHOT_THIEU_NGUOI_CHOI");
  }
  if (!Number.isInteger(snap.deckCount) || snap.deckCount < 0) {
    return chan("SNAPSHOT_SAI_CHONG_BAI");
  }
  // Ban sao mo phong: moi buoc kiem tren ban sao, input khong bi sua;
  // mot buoc hong -> chan toan bo ke hoach (atomic, khong nua voi).
  const players = new Map();
  for (const p of snap.players) {
    if (!p || typeof p !== "object" || Array.isArray(p) || !protoOk(p)) {
      return chan("SNAPSHOT_NGUOI_CHOI_RAC");
    }
    for (const k of Object.keys(p)) {
      if (!PLAYER_FIELD_SET.has(k)) return chan("SNAPSHOT_NGUOI_CHOI_TRUONG_LA");
    }
    if (!Number.isInteger(p.seat) || players.has(p.seat)) return chan("SNAPSHOT_SAI_GHE");
    if (p.alive !== true && p.alive !== false) return chan("SNAPSHOT_SAI_SONG_CHET");
    if (!laSoDuong(p.maxHp) || typeof p.hp !== "number" || !Number.isFinite(p.hp)) {
      return chan("SNAPSHOT_SAI_MAU");
    }
    if (!Array.isArray(p.hand) || p.hand.some((c) => typeof c !== "string" || !c)
        || new Set(p.hand).size !== p.hand.length) return chan("SNAPSHOT_SAI_BAI_TAY");
    for (const f of ["soldiersRemaining", "soldiersTemp"]) {
      if (p[f] !== undefined && (!Number.isInteger(p[f]) || p[f] < 0)) {
        return chan("SNAPSHOT_SAI_LINH");
      }
    }
    const resources = p.resources ?? {};
    if (!resources || typeof resources !== "object" || Array.isArray(resources)
        || !protoOk(resources)) return chan("SNAPSHOT_SAI_TAI_NGUYEN");
    for (const [loai, v] of Object.entries(resources)) {
      if ((!/^[a-z0-9_-]+$/.test(loai) || ["__proto__","constructor","prototype"].includes(loai)) || typeof v !== "number"
          || !Number.isFinite(v) || v < 0) return chan("SNAPSHOT_SAI_TAI_NGUYEN");
    }
    players.set(p.seat, {
      seat: p.seat, alive: p.alive, hp: p.hp, maxHp: p.maxHp,
      hand: [...p.hand],
      soldiersRemaining: p.soldiersRemaining ?? 0,
      soldiersTemp: p.soldiersTemp ?? 0,
      resources: { ...resources },
      miengTrauDaDungLuot: p.miengTrauDaDungLuot === true,
    });
  }
  if (!Array.isArray(input.steps) || input.steps.length === 0) {
    return chan("STEPS_RONG");
  }
  let deckCount = snap.deckCount;
  const buoc = [];
  for (const s of input.steps) {
    if (!s || typeof s !== "object" || Array.isArray(s) || !protoOk(s)) {
      return chan("STEP_RAC");
    }
    for (const k of Object.keys(s)) {
      if (!STEP_FIELD_SET.has(k)) return chan("STEP_TRUONG_LA");
    }
    if (!OP_SET.has(s.op)) return chan("OP_NGOAI_NGUYEN_THUY");
    const p = players.get(s.seat);
    if (!p) return chan("STEP_SAI_GHE");
    if (!p.alive) return chan("STEP_NGUOI_CHET");
    switch (s.op) {
      case "RUT_BAI": {
        if (!laSoNguyenDuong(s.soLuong)) return chan("RUT_BAI_SAI_SO_LUONG");
        if (deckCount < s.soLuong) return chan("RUT_BAI_THIEU_CHONG_BAI");
        deckCount -= s.soLuong;
        buoc.push({ op: s.op, seat: s.seat, soLuong: s.soLuong, deckConLai: deckCount });
        break;
      }
      case "BO_BAI": {
        if (!Array.isArray(s.cardIds) || s.cardIds.length === 0
            || s.cardIds.some((c) => typeof c !== "string" || !c)
            || new Set(s.cardIds).size !== s.cardIds.length) {
          return chan("BO_BAI_SAI_DANH_SACH");
        }
        if (s.cardIds.some((c) => !p.hand.includes(c))) {
          return chan("BO_BAI_LA_KHONG_TRONG_TAY");
        }
        p.hand = p.hand.filter((c) => !s.cardIds.includes(c));
        buoc.push({ op: s.op, seat: s.seat, cardIds: [...s.cardIds], baiTayConLai: p.hand.length });
        break;
      }
      case "LINH_CONG":
      case "LINH_TRU": {
        if (!laSoNguyenDuong(s.soLuong)) return chan("LINH_SAI_SO_LUONG");
        const truong = s.nguonLinh === undefined || s.nguonLinh === "con-lai"
          ? "soldiersRemaining"
          : s.nguonLinh === "tam" ? "soldiersTemp" : null;
        if (!truong) return chan("LINH_SAI_NGUON");
        const sau = p[truong] + (s.op === "LINH_CONG" ? s.soLuong : -s.soLuong);
        if (sau < 0) return chan("LINH_TRU_QUA_SO_CO");
        p[truong] = sau;
        buoc.push({ op: s.op, seat: s.seat, soLuong: s.soLuong, nguonLinh: s.nguonLinh ?? "con-lai", linhSau: sau });
        break;
      }
      case "TAI_NGUYEN_CONG":
      case "TAI_NGUYEN_TRU": {
        if (typeof s.loai !== "string" || (!/^[a-z0-9_-]+$/.test(s.loai) || ["__proto__","constructor","prototype"].includes(s.loai))) {
          return chan("TAI_NGUYEN_SAI_LOAI");
        }
        if (!laSoDuong(s.soLuong)) return chan("TAI_NGUYEN_SAI_SO_LUONG");
        const sau = (p.resources[s.loai] ?? 0)
          + (s.op === "TAI_NGUYEN_CONG" ? s.soLuong : -s.soLuong);
        if (sau < 0) return chan("TAI_NGUYEN_TRU_QUA_SO_CO");
        p.resources[s.loai] = sau;
        buoc.push({ op: s.op, seat: s.seat, loai: s.loai, soLuong: s.soLuong, taiNguyenSau: sau });
        break;
      }
      case "HOI_MAU": {
        if (!laSoDuong(s.soLuong)) return chan("HOI_SAI_SO_LUONG");
        // Bo tran hoi: khong ap tran hoi theo luot; chi tran maxHp.
        const hpSau = Math.min(p.maxHp, p.hp + s.soLuong);
        buoc.push({ op: s.op, seat: s.seat, soLuong: s.soLuong, hpTruoc: p.hp, hpSau, tranHoi: TRAN_HOI_G09 });
        p.hp = hpSau;
        break;
      }
      case "SAT_THUONG_CAM_NANG": {
        if (!laSoNguyenDuong(s.diem)) return chan("CAM_NANG_SAI_DIEM");
        buoc.push({
          op: s.op, seat: s.seat, diem: s.diem,
          satThuong: SAT_THUONG_CAM_NANG_1_DIEM_G09 * s.diem,
        });
        break;
      }
      case "CONG_MIENG_TRAU": {
        if (p.miengTrauDaDungLuot) return chan("MIENG_TRAU_QUA_1_LUOT");
        p.miengTrauDaDungLuot = true;
        buoc.push({ op: s.op, seat: s.seat, congSatThuongTramKe: CONG_MIENG_TRAU_G09 });
        break;
      }
      default:
        return chan("OP_NGOAI_NGUYEN_THUY");
    }
  }
  return dongBangSau({
    quyetDinh: "KE_HOACH_KHO",
    code: null,
    handlerKey: key,
    heroCode: descriptor.heroCode,
    slot: descriptor.slot,
    buoc,
    deckConLai: deckCount,
    thiHanhHieuUng: false,
    dotBien: false,
  });
}
