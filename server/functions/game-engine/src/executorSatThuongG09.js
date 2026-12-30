// G09 tang-toc lan02 (STAGING, co mac dinh TAT, allowlist RONG):
// executor song lon ho sat thuong / hoi mau / giam sat thuong / Tram.
// KHONG wiring gameEngine/server.js, KHONG mo allowlist that, KHONG doi
// so can bang, KHONG tu dung descriptor cho ky nang that.
//
// Luat thang V2 (MEMORY: "thang x2,5 chi ap cho Vo khi di danh, khong ap
// cho giam sat thuong"; gameEngine applyDamageToPlayerWithSkills):
// - Tram thuong: sat thuong goc = 2,5 x voLuc cua actor (engine cap,
//   thieu voLuc -> chan, KHONG dung fallback 70 cua legacy).
// - Tram Diet Yeu: Vo goc, khong nhan 2,5 (descriptor server khai
//   kieuTram:"DIET_YEU"; client khong khai duoc vi descriptor chi lay
//   tu bang server DESCRIPTOR_SAT_THUONG_G09, hien RONG).
// - Qua giam Tri muc tieu: floor(so * 100 / (triLuc + 100)), san 10 cho
//   Tram truc tiep, san 1 cho sat thuong khac (dung cong thuc engine).
//   Thieu triLuc -> chan fail-closed, khong doan 0.
// - GIAM/HOI/KHAC/TU_THANG: heSo 1, giu nguyen (giam sat thuong khong
//   nhan 2,5). TAN_CONG nguon VO chua nhan thang: 2,5. TAN_CONG nguon
//   khac Vo (phang/Tri/Chinh/linh) chua nhan thang: CHAN
//   CHO_PHAN_PHAN_LOAI_TAN_CONG — khong tu nhan, khong tu giu; descriptor
//   da phan phai khai daNhanThang:true neu so da la dich da nhan thang
//   (khi do heSo ap = 1, cam nhan chong hai lan).
// - Be giamSatThuongConLai (hieu ung GIAM cap): tru sau giam Tri, truoc
//   mau; so am/rac -> chan.
//
// Descriptor hieu ung that ho nay: 0/150 (bang RONG dung su that).
// phanLoaiSatThuong150G09() chi DEM tu registry + so policy da co trong
// phe1-dd47/phe3/phe4/dd47 (khu trung lap nguon): khoa co so
// TAN_CONG/GIAM/HOI chuan la khoa ma 4 op nay dien dat duoc khi co
// descriptor da phan tung khoa — dem phu co che, KHONG phai da thi cong.
import { HANDLER200_REGISTRY, findHandler200 } from "./handler200.js";
import { findDescriptorG09, kiemDescriptorG09 } from "./descriptorPolicyG09.js";
import { REGISTRY_PHE1 } from "./policyPhe1.js";
import { PHE3_POLICY } from "./handlerPhe3.js";
import { POLICY_PHE4 } from "./policyPhe4.js";
import { MAPPING } from "./handlerDd47.js";
import { dongBangSau } from "./vaLoCt0010.js";

export const EXECUTOR_SAT_THUONG_SCHEMA_G09 = 1;
export const OP_SAT_THUONG_G09 = dongBangSau([
  "GAY_SAT_THUONG",   // loai TAN_CONG, qua giam Tri + be giam, san mau 0
  "HOI_MAU",          // loai HOI heSo 1, tran maxHp, chi nguoi song
  "GIAM_SAT_THUONG",  // loai GIAM heSo 1, cong be giamSatThuongConLai
  "TRAM",             // 2,5 x voLuc actor (Diet Yeu: Vo goc), qua giam Tri san 10
]);
const OP_SET = new Set(OP_SAT_THUONG_G09);
const LOAI_SET = new Set(["TAN_CONG", "GIAM", "HOI", "KHAC", "TU_THANG"]);
const NGUON_SET = new Set(["VO", "TRI", "CHINH", "THONG", "PHANG", "LINH", "CONG_THUC"]);
const SIDE_SET = new Set(["ban-than", "dong-minh-khac", "dich", "toan-bo"]);
const ROLE_RE = /^[a-z][a-z0-9-]{0,31}$/;
const TRUONG_BUOC = new Set(
  ["op", "vai", "soGoc", "loai", "nguon", "daNhanThang", "kieuTram"]);
const MAX_BUOC = 8;
const MAX_SO = 100000;

// Descriptor that ho sat thuong: RONG. Chi them khoa khi da phan policy +
// so + vai/dich + dieu kien cua dung ky nang do, kem test rieng.
export const DESCRIPTOR_SAT_THUONG_G09 = dongBangSau({});

// ===== Dem phu 150 (chi dem, khong suy descriptor tu text) =====
export function phanLoaiSatThuong150G09() {
  const rows = HANDLER200_REGISTRY.filter(
    (r) => r.hieuUngTrangThai === "CHUA_THI_CONG_ENGINE");
  const set150 = new Set(rows.map((r) => r.key));
  const soTheoKey = new Map(); // key -> Map(khu trung -> so)
  const add = (key, arr) => {
    if (!set150.has(key) || !Array.isArray(arr)) return;
    if (!soTheoKey.has(key)) soTheoKey.set(key, new Map());
    const m = soTheoKey.get(key);
    for (const s of arr) {
      if (!s || !LOAI_SET.has(s.loai)) continue;
      const khoa = [s.ten ?? "", s.loai, s.goc ?? s.gocMocDd47 ?? "",
        s.dich ?? s.dichMocDd47 ?? ""].join("|");
      if (!m.has(khoa)) m.set(khoa, s);
    }
  };
  for (const r of REGISTRY_PHE1) add(r.key, r.soDd47);
  for (const r of PHE3_POLICY) add(r.key, r.so);
  for (const r of POLICY_PHE4) add(r.key, r.so);
  for (const m of MAPPING) add(m.handlerDich, m.so);

  const keysTheoLoai = { TAN_CONG: [], GIAM: [], HOI: [] };
  let tongSoKhuTrung = 0;
  const soTheoLoai = {};
  for (const [key, m] of soTheoKey) {
    const loais = new Set();
    for (const s of m.values()) {
      tongSoKhuTrung += 1;
      soTheoLoai[s.loai] = (soTheoLoai[s.loai] ?? 0) + 1;
      loais.add(s.loai);
    }
    for (const l of Object.keys(keysTheoLoai)) {
      if (loais.has(l)) keysTheoLoai[l].push(key);
    }
  }
  for (const l of Object.keys(keysTheoLoai)) keysTheoLoai[l].sort();
  const phu = [...new Set(
    [...keysTheoLoai.TAN_CONG, ...keysTheoLoai.GIAM, ...keysTheoLoai.HOI],
  )].sort();
  const ready = new Set(rows.filter(
    (r) => r.policyTrangThai !== "CHUA_CO_POLICY_CHUAN" && !r.lechNhan,
  ).map((r) => r.key));
  return {
    tongChuaThiCong: rows.length,
    slot3: rows.filter((r) => r.slot > 2).length,
    chuaPolicy: rows.filter(
      (r) => r.policyTrangThai === "CHUA_CO_POLICY_CHUAN").length,
    lechNhan: rows.filter((r) => r.lechNhan).length,
    policySanSangKhongLech: ready.size,
    tongSoPolicyKhuTrung: tongSoKhuTrung,
    soTheoLoai,
    khoaTheoLoai: {
      TAN_CONG: keysTheoLoai.TAN_CONG.length,
      GIAM: keysTheoLoai.GIAM.length,
      HOI: keysTheoLoai.HOI.length,
    },
    // Phu co che staging: co so chuan ho sat thuong/hoi/giam, 4 op dien
    // dat duoc khi co descriptor da phan. Chua phai da thi cong.
    phuCoChe: phu.length,
    khoaPhuCoChe: phu,
    phuTrongPolicySanSang: phu.filter((k) => ready.has(k)).length,
    chuaCoSoHoNay: rows.length - phu.length,
    descriptorThatSanSang: Object.keys(DESCRIPTOR_SAT_THUONG_G09).length,
    conLaiThat: rows.length - Object.keys(DESCRIPTOR_SAT_THUONG_G09).length,
  };
}

// ===== Co + allowlist rieng (mac dinh TAT/rong, doc lap cac cong khac) =
let config = { enabled: false, allowlist: new Set() };
export function configureExecutorSatThuongG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && findHandler200(key)) allowlist.add(key);
  }
  config = { enabled: enabled === true, allowlist };
  return executorSatThuongConfigSummaryG09();
}
export function executorSatThuongConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

function laObjectThuong(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const p = Object.getPrototypeOf(v);
  return p === Object.prototype || p === null;
}
function soHopLe(v) {
  return typeof v === "number" && Number.isFinite(v) && v > 0 && v <= MAX_SO;
}

// Tinh so dich theo luat thang V2. Thuan, fail-closed moi ca la/rac.
export function tinhSoSatThuongG09(so = {}) {
  const chan = (code) => ({ ok: false, code });
  if (!laObjectThuong(so)) return chan("SO_KHONG_PHAI_OBJECT");
  for (const k of Object.keys(so)) {
    if (!["soGoc", "loai", "nguon", "daNhanThang"].includes(k)) {
      return chan("SO_TRUONG_LA");
    }
  }
  if (!soHopLe(so.soGoc)) return chan("SO_GOC_SAI");
  if (!LOAI_SET.has(so.loai)) return chan("LOAI_SO_LA");
  if (!NGUON_SET.has(so.nguon)) return chan("NGUON_SO_LA");
  if (so.daNhanThang !== undefined && typeof so.daNhanThang !== "boolean") {
    return chan("DA_NHAN_THANG_RAC");
  }
  if (so.daNhanThang === true) {
    // So da la dich da nhan thang: ap heSo 1, cam nhan chong.
    return { ok: true, heSo: 1, soDich: so.soGoc, daNhanThang: true };
  }
  if (so.loai === "TAN_CONG" && so.nguon === "VO") {
    return { ok: true, heSo: 2.5, soDich: so.soGoc * 2.5, daNhanThang: true };
  }
  if (so.loai === "TAN_CONG") return chan("CHO_PHAN_PHAN_LOAI_TAN_CONG");
  // GIAM/HOI/KHAC/TU_THANG giu nguyen, giam sat thuong khong nhan 2,5.
  return { ok: true, heSo: 1, soDich: so.soGoc, daNhanThang: true };
}

// Qua giam Tri dung cong thuc engine; tra null neu thieu/rac triLuc.
export function quaGiamTriG09(so, triLuc, tramTrucTiep) {
  if (!Number.isFinite(so) || so <= 0) return null;
  if (typeof triLuc !== "number" || !Number.isFinite(triLuc) || triLuc < 0) {
    return null;
  }
  return Math.max(tramTrucTiep ? 10 : 1,
    Math.floor(so * 100 / (triLuc + 100)));
}

// Kiem descriptor buoc ho sat thuong chat. {schema,key,vaiTro,buoc}
export function kiemDescriptorSatThuongG09(d) {
  const hong = (code) => ({ ok: false, code });
  if (!laObjectThuong(d)) return hong("SAT_THUONG_KHONG_PHAI_OBJECT");
  for (const k of Object.keys(d)) {
    if (!["schema", "key", "vaiTro", "buoc"].includes(k)) {
      return hong("SAT_THUONG_TRUONG_LA");
    }
  }
  if (d.schema !== EXECUTOR_SAT_THUONG_SCHEMA_G09) {
    return hong("SAT_THUONG_SAI_SCHEMA");
  }
  if (typeof d.key !== "string" || !findHandler200(d.key)) {
    return hong("SAT_THUONG_KHOA_LA");
  }
  if (!Array.isArray(d.vaiTro) || !d.vaiTro.length || d.vaiTro.length > 4) {
    return hong("SAT_THUONG_THIEU_VAI_TRO");
  }
  const vaiSet = new Set();
  for (const v of d.vaiTro) {
    if (!laObjectThuong(v)) return hong("SAT_THUONG_VAI_HONG");
    for (const k of Object.keys(v)) {
      if (!["vai", "phia"].includes(k)) return hong("SAT_THUONG_VAI_TRUONG_LA");
    }
    if (typeof v.vai !== "string" || !ROLE_RE.test(v.vai) || vaiSet.has(v.vai)) {
      return hong("SAT_THUONG_VAI_SAI");
    }
    if (!SIDE_SET.has(v.phia)) return hong("SAT_THUONG_PHIA_SAI");
    vaiSet.add(v.vai);
  }
  if (!Array.isArray(d.buoc) || !d.buoc.length || d.buoc.length > MAX_BUOC) {
    return hong("SAT_THUONG_THIEU_BUOC");
  }
  for (const b of d.buoc) {
    if (!laObjectThuong(b)) return hong("SAT_THUONG_BUOC_HONG");
    for (const k of Object.keys(b)) {
      if (!TRUONG_BUOC.has(k)) return hong("SAT_THUONG_BUOC_TRUONG_LA");
    }
    if (!OP_SET.has(b.op)) return hong("SAT_THUONG_OP_LA");
    if (!vaiSet.has(b.vai)) return hong("SAT_THUONG_BUOC_VAI_LA");
    if (b.op === "TRAM") {
      // Tram lay voLuc song cua actor, descriptor khong mang so client tiem.
      if (b.soGoc !== undefined || b.loai !== undefined
          || b.nguon !== undefined || b.daNhanThang !== undefined) {
        return hong("SAT_THUONG_BUOC_TRUONG_LA");
      }
      if (b.kieuTram !== undefined
          && !["THUONG", "DIET_YEU"].includes(b.kieuTram)) {
        return hong("SAT_THUONG_KIEU_TRAM_LA");
      }
    } else {
      if (b.kieuTram !== undefined) return hong("SAT_THUONG_BUOC_TRUONG_LA");
      const loaiDung = { GAY_SAT_THUONG: "TAN_CONG", HOI_MAU: "HOI",
        GIAM_SAT_THUONG: "GIAM" }[b.op];
      if (b.loai !== loaiDung) return hong("SAT_THUONG_LOAI_KHONG_KHOP_OP");
      const tinh = tinhSoSatThuongG09({ soGoc: b.soGoc, loai: b.loai,
        nguon: b.nguon, daNhanThang: b.daNhanThang });
      if (!tinh.ok) return hong(tinh.code);
    }
  }
  return { ok: true, code: null };
}

function normId(v) {
  if (typeof v === "string" && v !== "") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

// Chay buoc tren BAN SAO state, giao dich: loi bat ky buoc nao huy toan
// bo, state goc nguyen ven. Quan he phia do engine cap.
export function chayBuocSatThuongG09(input = {}) {
  const goc = input?.state ?? null;
  const chan = (code) => ({
    quyetDinh: "CHAN_FAIL_CLOSED", code, state: goc, suKien: [],
    thiHanhHieuUng: false,
  });
  if (!laObjectThuong(input) || !laObjectThuong(goc)
      || !Array.isArray(goc.players)) return chan("SAT_THUONG_STATE_HONG");
  const kiem = kiemDescriptorSatThuongG09(input.descriptor);
  if (!kiem.ok) return chan(kiem.code);
  const d = input.descriptor;
  const actorId = normId(input.actorId);
  if (!actorId) return chan("SAT_THUONG_THIEU_ACTOR");
  const dichTheoVai = laObjectThuong(input.dichTheoVai) ? input.dichTheoVai : {};
  const relationTheoVai = laObjectThuong(input.relationTheoVai)
    ? input.relationTheoVai : {};
  const state = structuredClone(goc);
  const byId = new Map();
  for (const p of state.players) {
    const id = normId(p?.id);
    if (!id || byId.has(id)) return chan("SAT_THUONG_TRUNG_ID_NGUOI_CHOI");
    byId.set(id, p);
  }
  const actor = byId.get(actorId);
  if (!actor || actor.isAlive === false || !(actor.hp > 0)) {
    return chan("SAT_THUONG_ACTOR_DA_CHET");
  }
  const dich = new Map();
  for (const v of d.vaiTro) {
    const id = normId(dichTheoVai[v.vai]);
    if (!id || !byId.has(id)) return chan("SAT_THUONG_THIEU_DICH");
    if (v.phia === "ban-than" && id !== actorId) {
      return chan("SAT_THUONG_SAI_PHIA");
    }
    if (v.phia !== "toan-bo" && relationTheoVai[v.vai] !== v.phia) {
      return chan("SAT_THUONG_SAI_PHIA");
    }
    const p = byId.get(id);
    if (p.isAlive === false || !(p.hp > 0)) {
      return chan("SAT_THUONG_DICH_DA_CHET");
    }
    dich.set(v.vai, p);
  }
  const suKien = [];
  const gaySatThuong = (b, p, soTruocGiamTri, tramTrucTiep, heSo) => {
    const sauTri = quaGiamTriG09(soTruocGiamTri, p.triLuc, tramTrucTiep);
    if (sauTri === null) return "SAT_THUONG_THIEU_TRI_LUC";
    if (!Number.isFinite(p.hp)) return "SAT_THUONG_MAU_HONG";
    const be = p.giamSatThuongConLai ?? 0;
    if (typeof be !== "number" || !Number.isFinite(be) || be < 0) {
      return "SAT_THUONG_BE_GIAM_HONG";
    }
    const beTru = Math.min(be, sauTri);
    p.giamSatThuongConLai = be - beTru;
    const vaoMau = sauTri - beTru;
    const truoc = p.hp;
    p.hp = Math.max(0, p.hp - vaoMau);
    suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id), heSo,
      soTruocGiamTri, sauGiamTri: sauTri, beGiamTru: beTru,
      so: truoc - p.hp, choXuLyHapHoi: p.hp === 0 });
    return null;
  };
  for (const b of d.buoc) {
    const p = dich.get(b.vai);
    if (b.op === "TRAM") {
      if (!soHopLe(actor.voLuc)) return chan("SAT_THUONG_THIEU_VO_LUC");
      const dietYeu = b.kieuTram === "DIET_YEU";
      const tinh = dietYeu
        ? { heSo: 1, soDich: actor.voLuc }
        : tinhSoSatThuongG09(
          { soGoc: actor.voLuc, loai: "TAN_CONG", nguon: "VO" });
      const loi = gaySatThuong(b, p, tinh.soDich, true, tinh.heSo);
      if (loi) return chan(loi);
    } else if (b.op === "GAY_SAT_THUONG") {
      const tinh = tinhSoSatThuongG09({ soGoc: b.soGoc, loai: b.loai,
        nguon: b.nguon, daNhanThang: b.daNhanThang });
      const loi = gaySatThuong(b, p, tinh.soDich, false, tinh.heSo);
      if (loi) return chan(loi);
    } else if (b.op === "HOI_MAU") {
      if (!Number.isFinite(p.hp) || !Number.isFinite(p.maxHp) || p.maxHp <= 0) {
        return chan("SAT_THUONG_MAU_HONG");
      }
      const tinh = tinhSoSatThuongG09({ soGoc: b.soGoc, loai: b.loai,
        nguon: b.nguon, daNhanThang: b.daNhanThang });
      const truoc = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + tinh.soDich);
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id),
        heSo: tinh.heSo, so: p.hp - truoc });
    } else if (b.op === "GIAM_SAT_THUONG") {
      const be = p.giamSatThuongConLai ?? 0;
      if (typeof be !== "number" || !Number.isFinite(be) || be < 0) {
        return chan("SAT_THUONG_BE_GIAM_HONG");
      }
      const tinh = tinhSoSatThuongG09({ soGoc: b.soGoc, loai: b.loai,
        nguon: b.nguon, daNhanThang: b.daNhanThang }); // GIAM heSo 1, giu nguyen
      p.giamSatThuongConLai = be + tinh.soDich;
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: normId(p.id),
        heSo: tinh.heSo, so: tinh.soDich });
    }
  }
  return {
    quyetDinh: "DA_THI_HANH_BUOC", code: null, handlerKey: d.key,
    state, suKien, thiHanhHieuUng: true,
  };
}

// Cong ky nang that: co tat/ngoai allowlist/neo sai/mat skill/khoa la ->
// NHUONG_LEGACY. Qua cong ma lech nhan/chua policy/thieu serverContext/
// chua descriptor that -> CHAN co ma. Bang descriptor RONG -> 0 khoa
// thi hanh duoc, dung su that.
export function thiHanhExecutorSatThuongG09(input = {}) {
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
    return chan("CHUA_CO_POLICY_CHUAN_SAT_THUONG");
  }
  if (input.serverContext !== true) {
    return chan("THIEU_SERVER_CONTEXT_SAT_THUONG");
  }
  const dHieuUng = DESCRIPTOR_SAT_THUONG_G09[key];
  if (!dHieuUng) return chan("CHUA_CO_DESCRIPTOR_SAT_THUONG");
  return chayBuocSatThuongG09({ ...input, descriptor: dHieuUng });
}
