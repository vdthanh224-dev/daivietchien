// G09 song dau (lan09 goi-tiep3, STAGING, co mac dinh TAT): executor
// giao dich + descriptor hieu ung cho 150 khoa CHUA_THI_CONG_ENGINE.
// KHONG wiring gameEngine, KHONG mo allowlist that, KHONG doi so can bang,
// KHONG tu cap policy/so cho ky nang that: descriptor hieu ung that da
// chuan hien = 0/150 (DESCRIPTOR_HIEU_UNG_SONG1_G09 rong dung su that).
// Executor chi chay buoc nguyen thuy tren BAN SAO state khi: co bat +
// allowlist + neo dung tuong + descriptor khop registry + policy chuan +
// serverContext engine cap + descriptor song1 co buoc da phan. Thieu bat
// ky dieu kien cong nao -> NHUONG_LEGACY, state goc nguyen ven. Da qua
// cong ma buoc hong/thieu du lieu -> CHAN_FAIL_CLOSED, khong dot bien
// mot phan (giao dich: loi o buoc nao cung huy toan bo ban sao).
// So trong buoc chi lay tu descriptor server (da phan tung ky nang);
// client khong tiem so/truong la/duong dan prototype duoc.
import { HANDLER200_REGISTRY, findHandler200 } from "./handler200.js";
import {
  findDescriptorG09, kiemDescriptorG09,
} from "./descriptorPolicyG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

export const EXECUTOR_SCHEMA_G09 = 1;

// Buoc nguyen thuy song dau. Them op moi phai kem test + phan rieng;
// op la/gia mao fail-closed, khong doan.
export const OP_SONG1_G09 = dongBangSau([
  "RUT_BAI",        // _deck -> hand cua vai dich, thieu bai -> chan
  "HOI_MAU",        // hp += so, tran maxHp, chi nguoi song
  "GAY_SAT_THUONG", // hp -= so, san 0, phat su kien cho xu ly hap hoi/chet
  "BO_BAI_TREN_TAY",// bo dung cardIds chi dinh -> _discard
  "THEM_BINH_LINH", // soldiersTemp += so
]);
const OP_SET = new Set(OP_SONG1_G09);
const SIDE_SET = new Set(["ban-than", "dong-minh-khac", "dich", "toan-bo"]);
const ROLE_RE = /^[a-z][a-z0-9-]{0,31}$/;
const TRUONG_BUOC = new Set(["op", "vai", "so", "cardIds"]);
const TRUONG_VAI = new Set(["vai", "phia"]);
const MAX_BUOC = 8;
const MAX_SO = 100000; // chan so rac/tran; so that do descriptor da phan cap

// Descriptor hieu ung that song1: RONG. Chi them khoa khi da co phan
// policy + so + dieu kien kich hoat cua dung ky nang do, kem test rieng.
// Khong suy buoc tu mo ta/trigger/target (do la suy luan, chua phan).
export const DESCRIPTOR_HIEU_UNG_SONG1_G09 = dongBangSau({});
const SONG1 = DESCRIPTOR_HIEU_UNG_SONG1_G09;

// Phan loai 150 khoa chua thi cong de xep song sau, chi dem tu registry.
export function phanLoai150G09() {
  const rows = HANDLER200_REGISTRY.filter(
    (r) => r.hieuUngTrangThai === "CHUA_THI_CONG_ENGINE");
  const dem = (f) => rows.filter(f).length;
  const theo = (k) => Object.fromEntries(
    [...new Set(rows.map((r) => r[k]))].sort()
      .map((v) => [v, dem((r) => r[k] === v)]));
  return {
    tongChuaThiCong: rows.length,
    khoaDuyNhat: new Set(rows.map((r) => r.key)).size,
    tuong: new Set(rows.map((r) => r.heroCode)).size,
    slot1: dem((r) => r.slot === 1), slot2: dem((r) => r.slot === 2),
    slot3: dem((r) => r.slot > 2),
    policySanSang: dem((r) => r.policyTrangThai !== "CHUA_CO_POLICY_CHUAN"),
    chuaPolicy: dem((r) => r.policyTrangThai === "CHUA_CO_POLICY_CHUAN"),
    lechNhan: dem((r) => r.lechNhan),
    theoPhe: theo("factionCode"),
    theoPolicy: theo("policyTrangThai"),
    theoTrigger: theo("triggerCode"),
    descriptorSong1SanSang: Object.keys(SONG1).length,
    conLaiSauSong1: rows.length - Object.keys(SONG1).length,
  };
}

// ===== Co + allowlist executor (mac dinh TAT/rong, doc lap cac cong khac)
let config = { enabled: false, allowlist: new Set() };
export function configureExecutorG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && findHandler200(key)) allowlist.add(key);
  }
  config = { enabled: enabled === true, allowlist };
  return executorConfigSummaryG09();
}
export function executorConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

function laObjectThuong(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}

// Kiem descriptor hieu ung (buoc) chat. descriptor = {schema, key,
// vaiTro:[{vai,phia}], buoc:[{op,vai,so?|cardIds?}]}. Tra {ok,code}.
export function kiemDescriptorHieuUngG09(d) {
  const hong = (code) => ({ ok: false, code });
  if (!laObjectThuong(d)) return hong("HIEU_UNG_KHONG_PHAI_OBJECT");
  for (const k of Object.keys(d)) {
    if (!["schema", "key", "vaiTro", "buoc"].includes(k)) {
      return hong("HIEU_UNG_TRUONG_LA");
    }
  }
  if (d.schema !== EXECUTOR_SCHEMA_G09) return hong("HIEU_UNG_SAI_SCHEMA");
  if (typeof d.key !== "string" || !findHandler200(d.key)) {
    return hong("HIEU_UNG_KHOA_LA");
  }
  if (!Array.isArray(d.vaiTro) || !d.vaiTro.length || d.vaiTro.length > 4) {
    return hong("HIEU_UNG_THIEU_VAI_TRO");
  }
  const vaiSet = new Set();
  for (const v of d.vaiTro) {
    if (!laObjectThuong(v)) return hong("HIEU_UNG_VAI_HONG");
    for (const k of Object.keys(v)) {
      if (!TRUONG_VAI.has(k)) return hong("HIEU_UNG_VAI_TRUONG_LA");
    }
    if (typeof v.vai !== "string" || !ROLE_RE.test(v.vai) || vaiSet.has(v.vai)) {
      return hong("HIEU_UNG_VAI_SAI");
    }
    if (!SIDE_SET.has(v.phia)) return hong("HIEU_UNG_PHIA_SAI");
    vaiSet.add(v.vai);
  }
  if (!Array.isArray(d.buoc) || !d.buoc.length || d.buoc.length > MAX_BUOC) {
    return hong("HIEU_UNG_THIEU_BUOC");
  }
  for (const b of d.buoc) {
    if (!laObjectThuong(b)) return hong("HIEU_UNG_BUOC_HONG");
    for (const k of Object.keys(b)) {
      if (!TRUONG_BUOC.has(k)) return hong("HIEU_UNG_BUOC_TRUONG_LA");
    }
    if (!OP_SET.has(b.op)) return hong("HIEU_UNG_OP_LA");
    if (!vaiSet.has(b.vai)) return hong("HIEU_UNG_BUOC_VAI_LA");
    if (b.op === "BO_BAI_TREN_TAY") {
      if (b.so !== undefined) return hong("HIEU_UNG_BUOC_TRUONG_LA");
      if (!Array.isArray(b.cardIds) || !b.cardIds.length || b.cardIds.length > 20
          || b.cardIds.some((c) => typeof c !== "string" || !c)
          || new Set(b.cardIds).size !== b.cardIds.length) {
        return hong("HIEU_UNG_CARD_IDS_SAI");
      }
    } else {
      if (b.cardIds !== undefined) return hong("HIEU_UNG_BUOC_TRUONG_LA");
      if (typeof b.so !== "number" || !Number.isFinite(b.so)
          || b.so <= 0 || b.so > MAX_SO) return hong("HIEU_UNG_SO_SAI");
      if ((b.op === "RUT_BAI" || b.op === "THEM_BINH_LINH")
          && !Number.isInteger(b.so)) return hong("HIEU_UNG_SO_SAI");
    }
  }
  return { ok: true, code: null };
}

function normId(v) {
  if (typeof v === "string" && v !== "") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

// Chay buoc tren ban sao state. Thuan doi voi state goc: loi -> tra
// state goc; thanh cong -> tra ban sao moi + su kien. Khong RNG, khong
// tron bai lai (thieu bai la chan, engine quyet dinh tron sau).
export function chayBuocG09(input = {}) {
  const goc = input?.state ?? null;
  const chan = (code) => ({
    quyetDinh: "CHAN_FAIL_CLOSED", code, state: goc, suKien: [],
    thiHanhHieuUng: false,
  });
  if (!laObjectThuong(input) || !laObjectThuong(goc)
      || !Array.isArray(goc.players)) return chan("EXECUTOR_STATE_HONG");
  const kiem = kiemDescriptorHieuUngG09(input.descriptor);
  if (!kiem.ok) return chan(kiem.code);
  const d = input.descriptor;
  const actorId = normId(input.actorId);
  if (!actorId) return chan("EXECUTOR_THIEU_ACTOR");
  const dichTheoVai = laObjectThuong(input.dichTheoVai) ? input.dichTheoVai : {};
  // Quan he do engine cap (serverContext), khong suy tu team client khai:
  // relationTheoVai[vai] = ban-than|dong-minh-khac|dich. Vai phia toan-bo
  // khong can quan he; con lai thieu/sai -> chan (Vuong Trieu an vai).
  const relationTheoVai = laObjectThuong(input.relationTheoVai)
    ? input.relationTheoVai : {};
  const state = structuredClone(goc);
  const byId = new Map();
  for (const p of state.players) {
    const id = normId(p?.id);
    if (!id || byId.has(id)) return chan("EXECUTOR_TRUNG_ID_NGUOI_CHOI");
    byId.set(id, p);
  }
  const actor = byId.get(actorId);
  if (!actor || actor.isAlive === false || !(actor.hp > 0)) {
    return chan("EXECUTOR_ACTOR_DA_CHET");
  }
  const dich = new Map();
  for (const v of d.vaiTro) {
    const id = normId(dichTheoVai[v.vai]);
    if (!id || !byId.has(id)) return chan("EXECUTOR_THIEU_DICH");
    if (v.phia === "ban-than" && id !== actorId) {
      return chan("EXECUTOR_SAI_PHIA");
    }
    if (v.phia !== "toan-bo" && relationTheoVai[v.vai] !== v.phia) {
      return chan("EXECUTOR_SAI_PHIA");
    }
    const p = byId.get(id);
    if (p.isAlive === false || !(p.hp > 0)) return chan("EXECUTOR_DICH_DA_CHET");
    dich.set(v.vai, p);
  }
  const suKien = [];
  for (const b of d.buoc) {
    const p = dich.get(b.vai);
    if (b.op === "RUT_BAI") {
      if (!Array.isArray(state._deck) || !Array.isArray(p.hand)) {
        return chan("EXECUTOR_THIEU_BO_BAI");
      }
      if (state._deck.length < b.so) return chan("EXECUTOR_THIEU_BAI");
      const rut = state._deck.splice(state._deck.length - b.so, b.so).reverse();
      p.hand.push(...rut);
      if (typeof state.deckCount === "number") state.deckCount = state._deck.length;
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id), so: b.so });
    } else if (b.op === "HOI_MAU") {
      if (!Number.isFinite(p.hp) || !Number.isFinite(p.maxHp) || p.maxHp <= 0) {
        return chan("EXECUTOR_MAU_HONG");
      }
      const truoc = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + b.so);
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id),
        so: p.hp - truoc });
    } else if (b.op === "GAY_SAT_THUONG") {
      if (!Number.isFinite(p.hp)) return chan("EXECUTOR_MAU_HONG");
      const truoc = p.hp;
      p.hp = Math.max(0, p.hp - b.so);
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id),
        so: truoc - p.hp, choXuLyHapHoi: p.hp === 0 });
    } else if (b.op === "BO_BAI_TREN_TAY") {
      if (!Array.isArray(p.hand) || !Array.isArray(state._discard)) {
        return chan("EXECUTOR_THIEU_BO_BAI");
      }
      const idx = b.cardIds.map((cid) =>
        p.hand.findIndex((c) => normId(c?.id) === cid));
      if (idx.some((i) => i < 0)) return chan("EXECUTOR_BAI_KHONG_TREN_TAY");
      const bo = idx.sort((a, b2) => b2 - a).map((i) => p.hand.splice(i, 1)[0]);
      state._discard.push(...bo.reverse());
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id),
        cardIds: [...b.cardIds] });
    } else if (b.op === "THEM_BINH_LINH") {
      const hien = Number.isFinite(p.soldiersTemp) ? p.soldiersTemp : 0;
      if (hien < 0) return chan("EXECUTOR_BINH_LINH_HONG");
      p.soldiersTemp = hien + b.so;
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id), so: b.so });
    }
  }
  return {
    quyetDinh: "DA_THI_HANH_BUOC", code: null, handlerKey: d.key,
    state, suKien, thiHanhHieuUng: true,
  };
}

// Cong executor cho ky nang that. Co tat/ngoai allowlist/neo sai/mat
// skill/khoa la -> NHUONG_LEGACY (state goc). Qua cong ma chua co
// descriptor song1/policy/lech nhan/thieu serverContext -> CHAN co ma.
// Hien descriptor song1 rong -> 0 khoa thi hanh duoc, dung su that.
export function thiHanhExecutorG09(input = {}) {
  const goc = input?.state ?? null;
  const nhuong = { quyetDinh: "NHUONG_LEGACY", code: null, state: goc,
    suKien: [], thiHanhHieuUng: false };
  if (!laObjectThuong(input)) return nhuong;
  const key = String(input.skillId ?? input.key ?? "").trim().toUpperCase();
  const entry = findHandler200(key);
  if (!entry) return nhuong;
  if (!config.enabled || !config.allowlist.has(key)) return nhuong;
  if (input.actorHeroCode !== entry.heroCode || input.actorLost === true) {
    return nhuong;
  }
  const chan = (code) => ({ quyetDinh: "CHAN_FAIL_CLOSED", code,
    handlerKey: key, state: goc, suKien: [], thiHanhHieuUng: false });
  const desc = findDescriptorG09(key);
  const kiemDesc = kiemDescriptorG09(input.descriptor ?? desc);
  if (!kiemDesc.ok) return chan(kiemDesc.code);
  if ((input.descriptor ?? desc).key !== key) {
    return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  if (entry.lechNhan) return chan("CHO_PHAN_NHAN_TIEN_KIEM");
  if (entry.policyTrangThai === "CHUA_CO_POLICY_CHUAN") {
    return chan("CHUA_CO_POLICY_CHUAN_EXECUTOR");
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const dHieuUng = SONG1[key];
  if (!dHieuUng) return chan("CHUA_CO_DESCRIPTOR_HIEU_UNG_SONG1");
  return chayBuocG09({ ...input, descriptor: dHieuUng });
}
