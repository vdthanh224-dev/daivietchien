// G09 (song descriptor, co mac dinh TAT allowlist rong): descriptor/policy
// fail-closed cho 200 ky nang. Module nay chi mo ta + tien-kiem descriptor,
// KHONG thi hanh hieu ung, KHONG doi so can bang, KHONG mo allowlist that,
// KHONG tu cap policy cho 46 khoa chua policy chuan.
//
// Su that hien tai (do tu HANDLER200_REGISTRY, khong chep so):
// - 100 tuong / 200 ky nang / slot 1+2, slot3 = 0.
// - 46 CHUA_CO_POLICY_CHUAN, 150 CHUA_THI_CONG_ENGINE,
//   50 KE_HOACH_HIEU_UNG_PHE2 (ke hoach != da thi cong), 5 lech nhan.
// - Hieu ung da thi cong trong handler200: 0/200 -> sanSang = 0/200.
// Descriptor chi san sang khi co policy chuan + hieu ung o trang thai da
// thi cong (tap trang thai do hien RONG, chi mo khi co thi cong that +
// phan rieng). Bat co + allowlist + neo dung tuong (chi trong test) thi
// chua san sang / descriptor hong / thieu serverContext deu CHAN co ma
// truoc moi dot bien; co tat thi nhuong legacy nguyen ven.
import { HANDLER200_REGISTRY } from "./handler200.js";
import { dongBangSau } from "./vaLoCt0010.js";

export const DESCRIPTOR_SCHEMA_G09 = 1;

// Trang thai policy duoc coi la da chuan. Ngoai tap nay (ke ca trang thai
// la/gia mao) deu fail-closed, khong doan.
export const POLICY_CHUAN_G09 = dongBangSau([
  "POLICY_CHUAN_DD202", "POLICY_PHE2_CT0010", "POLICY_PHE3", "POLICY_PHE4",
]);
// Trang thai hieu ung DA thi cong engine. Hien RONG vi handler200 thi hanh
// 0/200; KE_HOACH_HIEU_UNG_PHE2 khong nam o day. Them trang thai vao day
// phai di kem thi cong hieu ung that + test + phan, khong tu mo.
export const HIEU_UNG_DA_THI_CONG_G09 = dongBangSau([]);

const POLICY_SET = new Set(POLICY_CHUAN_G09);
const EFFECT_SET = new Set(HIEU_UNG_DA_THI_CONG_G09);
const KEY_RE = /^(DD47|CT0010)_[A-Z0-9_]+$/;
const HERO_RE = /^HERO_[0-9]+$/;
const CODE_RE = /^[a-z0-9_]+$/;

// Danh sach truong descriptor duoc phep: thua truong (ke ca __proto__/
// constructor/prototype hay truong so can bang client tiem) la hong.
export const TRUONG_DESCRIPTOR_G09 = dongBangSau([
  "schema", "key", "heroCode", "factionCode", "slot",
  "triggerCode", "targetCode", "policyTrangThai", "hieuUngTrangThai",
  "lechNhan", "policySanSang", "hieuUngSanSang", "trangThai",
  "thiHanhHieuUng",
]);
const FIELD_SET = new Set(TRUONG_DESCRIPTOR_G09);

function trangThaiTu(policyTrangThai, hieuUngTrangThai, lechNhan) {
  if (lechNhan === true) return "CHO_PHAN_NHAN";
  if (!POLICY_SET.has(policyTrangThai)) return "CHUA_POLICY_CHUAN";
  if (!EFFECT_SET.has(hieuUngTrangThai)) return "CHUA_HIEU_UNG_ENGINE";
  return "SAN_SANG_TIEN_KIEM";
}

export function taoDescriptorG09(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
  const policySanSang = POLICY_SET.has(entry.policyTrangThai);
  const hieuUngSanSang = EFFECT_SET.has(entry.hieuUngTrangThai);
  return dongBangSau({
    schema: DESCRIPTOR_SCHEMA_G09,
    key: entry.key,
    heroCode: entry.heroCode,
    factionCode: entry.factionCode,
    slot: entry.slot,
    triggerCode: entry.triggerCode,
    targetCode: entry.targetCode,
    policyTrangThai: entry.policyTrangThai,
    hieuUngTrangThai: entry.hieuUngTrangThai,
    lechNhan: entry.lechNhan === true,
    policySanSang,
    hieuUngSanSang,
    trangThai: trangThaiTu(entry.policyTrangThai, entry.hieuUngTrangThai,
      entry.lechNhan === true),
    thiHanhHieuUng: false, // descriptor khong bao gio tu thi hanh
  });
}

export const DESCRIPTOR200_G09 = dongBangSau(
  HANDLER200_REGISTRY.map(taoDescriptorG09));
const byKey = new Map(DESCRIPTOR200_G09.map((d) => [d.key, d]));

export function findDescriptorG09(key) {
  return byKey.get(String(key ?? "").trim().toUpperCase()) ?? null;
}

export function descriptorSummaryG09() {
  const dem = (f) => DESCRIPTOR200_G09.filter(f).length;
  return {
    schema: DESCRIPTOR_SCHEMA_G09,
    tong: DESCRIPTOR200_G09.length,
    khoaDuyNhat: new Set(DESCRIPTOR200_G09.map((d) => d.key)).size,
    tuong: new Set(DESCRIPTOR200_G09.map((d) => d.heroCode)).size,
    slot1: dem((d) => d.slot === 1),
    slot2: dem((d) => d.slot === 2),
    slot3: dem((d) => d.slot > 2),
    policySanSang: dem((d) => d.policySanSang),
    chuaPolicy: dem((d) => !d.policySanSang),
    hieuUngSanSang: dem((d) => d.hieuUngSanSang),
    chuaHieuUngEngine: dem((d) => d.hieuUngTrangThai === "CHUA_THI_CONG_ENGINE"),
    keHoachHieuUngPhe2: dem((d) => d.hieuUngTrangThai === "KE_HOACH_HIEU_UNG_PHE2"),
    lechNhan: dem((d) => d.lechNhan),
    sanSangTienKiem: dem((d) => d.trangThai === "SAN_SANG_TIEN_KIEM"),
    thiHanhHieuUng: dem((d) => d.thiHanhHieuUng),
    theoTrangThai: Object.fromEntries(
      [...new Set(DESCRIPTOR200_G09.map((d) => d.trangThai))]
        .map((k) => [k, dem((d) => d.trangThai === k)])),
  };
}

// Kiem descriptor chat: sai bat ky dieu kien nao -> {ok:false, code}.
// Khong sua descriptor, khong bo qua truong la, khong doan gia tri thieu.
export function kiemDescriptorG09(d) {
  const hong = (code) => ({ ok: false, code });
  if (!d || typeof d !== "object" || Array.isArray(d)) {
    return hong("DESCRIPTOR_KHONG_PHAI_OBJECT");
  }
  const proto = Object.getPrototypeOf(d);
  if (proto !== Object.prototype && proto !== null) {
    return hong("DESCRIPTOR_SAI_PROTOTYPE");
  }
  for (const k of Object.keys(d)) {
    if (!FIELD_SET.has(k)) return hong("DESCRIPTOR_TRUONG_LA");
  }
  for (const k of TRUONG_DESCRIPTOR_G09) {
    if (!Object.hasOwn(d, k)) return hong("DESCRIPTOR_THIEU_TRUONG");
  }
  if (d.schema !== DESCRIPTOR_SCHEMA_G09) return hong("DESCRIPTOR_SAI_SCHEMA");
  if (typeof d.key !== "string" || !KEY_RE.test(d.key)) {
    return hong("DESCRIPTOR_SAI_KHOA");
  }
  const chuan = byKey.get(d.key);
  if (!chuan) return hong("DESCRIPTOR_KHOA_LA");
  if (typeof d.heroCode !== "string" || !HERO_RE.test(d.heroCode)
      || d.heroCode !== chuan.heroCode) return hong("DESCRIPTOR_SAI_TUONG");
  if (d.factionCode !== chuan.factionCode) return hong("DESCRIPTOR_SAI_PHE");
  if (d.slot !== 1 && d.slot !== 2) return hong("DESCRIPTOR_SAI_SLOT");
  if (d.slot !== chuan.slot) return hong("DESCRIPTOR_SAI_SLOT");
  if (typeof d.triggerCode !== "string" || !CODE_RE.test(d.triggerCode)
      || d.triggerCode !== chuan.triggerCode) {
    return hong("DESCRIPTOR_SAI_TRIGGER");
  }
  if (typeof d.targetCode !== "string" || !CODE_RE.test(d.targetCode)
      || d.targetCode !== chuan.targetCode) return hong("DESCRIPTOR_SAI_TARGET");
  // Trang thai policy/hieu ung/lech nhan phai khop registry chuan: client
  // khong the tu nang CHUA_* thanh da chuan/da thi cong qua descriptor.
  if (d.policyTrangThai !== chuan.policyTrangThai
      || d.hieuUngTrangThai !== chuan.hieuUngTrangThai
      || d.lechNhan !== chuan.lechNhan) {
    return hong("DESCRIPTOR_LECH_REGISTRY");
  }
  if (d.policySanSang !== POLICY_SET.has(d.policyTrangThai)
      || d.hieuUngSanSang !== EFFECT_SET.has(d.hieuUngTrangThai)) {
    return hong("DESCRIPTOR_SAI_CO_SAN_SANG");
  }
  if (d.trangThai !== trangThaiTu(d.policyTrangThai, d.hieuUngTrangThai,
      d.lechNhan)) return hong("DESCRIPTOR_SAI_TRANG_THAI");
  if (d.thiHanhHieuUng !== false) return hong("DESCRIPTOR_TU_THI_HANH");
  return { ok: true, code: null, descriptor: chuan };
}

// ===== Co + allowlist descriptor (mac dinh TAT/rong, doc lap handler200) =
let config = { enabled: false, allowlist: new Set() };

export function configureDescriptorG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && byKey.has(key)) allowlist.add(key); // khoa la/prototype bo qua
  }
  config = { enabled: enabled === true, allowlist };
  return descriptorConfigSummaryG09();
}

export function descriptorConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

// Tien-kiem descriptor/policy fail-closed. Thuan, khong dot bien state,
// khong thi hanh hieu ung trong moi truong hop.
// - Co tat / ngoai allowlist / neo sai tuong / da mat skill / khoa la:
//   NHUONG_LEGACY (tuong duong null cua precheckHandler200, legacy nguyen ven).
// - Co bat + allowlist + neo dung: descriptor hong/chua san sang/thieu
//   serverContext -> CHAN co ma. Qua tien-kiem chi khi descriptor chuan +
//   san sang + serverContext===true (engine cap, client khong tu khai).
export function tienKiemDescriptorG09(input = {}) {
  const nhuong = { quyetDinh: "NHUONG_LEGACY", code: null, thiHanhHieuUng: false };
  if (!input || typeof input !== "object" || Array.isArray(input)) return nhuong;
  const key = String(input.skillId ?? input.key ?? "").trim().toUpperCase();
  const chuan = byKey.get(key);
  if (!chuan) return nhuong;
  if (!config.enabled || !config.allowlist.has(key)) return nhuong;
  if (input.actorHeroCode !== chuan.heroCode || input.actorLost === true) {
    return nhuong;
  }
  const chan = (code) => ({
    quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: key,
    thiHanhHieuUng: false,
  });
  // Descriptor gui kem (neu co) phai hop le va dung khoa; khong gui thi
  // dung descriptor chuan trong registry, khong nhan ban sao client sua.
  if (input.descriptor !== undefined) {
    const kiem = kiemDescriptorG09(input.descriptor);
    if (!kiem.ok) return chan(kiem.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
  }
  if (chuan.trangThai === "CHO_PHAN_NHAN") return chan("CHO_PHAN_NHAN_TIEN_KIEM");
  if (chuan.trangThai === "CHUA_POLICY_CHUAN") {
    return chan("CHUA_CO_POLICY_CHUAN_DESCRIPTOR");
  }
  if (chuan.trangThai === "CHUA_HIEU_UNG_ENGINE") {
    return chan("CHUA_THI_CONG_HIEU_UNG_DESCRIPTOR");
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_DESCRIPTOR");
  return {
    quyetDinh: "QUA_TIEN_KIEM_DESCRIPTOR", code: null, handlerKey: key,
    thiHanhHieuUng: false,
  };
}
