// Lan06 G09 staging: lop bao mat/fail-closed boc descriptorPolicyG09 +
// tuocContextClient (handler200). CHI staging, co mac dinh TAT/allowlist
// rong giu nguyen o module goc; lop nay khong mo co, khong thi hanh hieu
// ung, khong doi so can bang. Muc tieu va cac lo fuzz tim thay o module goc:
//  1. Proxy/getter nem loi trong descriptor/input -> kiem/tienKiem goc NEM
//     (exception chua bat o engine = DoS, co the fail-open o tang tren).
//  2. Truong la non-enumerable / Symbol -> Object.keys khong thay, qua kiem.
//  3. tuocContextClient chi xoa 23 truong dung case; con descriptor/enabled/
//     allowlist/config/code/quyetDinh... va bien the case (ServerContext),
//     __proto__/constructor/prototype van nam trong options.
//  4. configureDescriptorG09 nhan item co toString() tra khoa hop le.
// Lop boc: moi loi bat duoc deu CHAN_FAIL_CLOSED co ma (khi co bat +
// allowlist + neo dung tuong); co tat/allowlist rong/neo sai van
// NHUONG_LEGACY nguyen ven nhu thiet ke goc (legacy tu xu, khong doi tran).
import {
  DESCRIPTOR200_G09, TRUONG_DESCRIPTOR_G09, kiemDescriptorG09,
  tienKiemDescriptorG09, descriptorConfigSummaryG09, findDescriptorG09,
} from "./descriptorPolicyG09.js";
import {
  TRUONG_CONTEXT_CLIENT_G09,
} from "./handler200.js";

export { DESCRIPTOR200_G09, descriptorConfigSummaryG09, findDescriptorG09 };

// Mo rong danh sach tuoc: 23 truong goc + truong dieu khien/descriptor/
// prototype ma client khong bao gio duoc tu khai qua extraData.
export const TRUONG_TUOC_LAN06 = Object.freeze([
  ...TRUONG_CONTEXT_CLIENT_G09,
  "descriptor", "handlerKey", "code", "quyetDinh", "trangThai",
  "policyTrangThai", "hieuUngTrangThai", "lechNhan", "policySanSang",
  "hieuUngSanSang", "thiHanhHieuUng", "enabled", "allowlist", "config",
  "skills", "schema", "heroCode", "factionCode", "slot", "triggerCode",
  "targetCode", "key", "skillId", "__proto__", "constructor", "prototype",
]);
const TUOC_SET = new Set(TRUONG_TUOC_LAN06.map((k) => k.toLowerCase()));

// Tuoc context client tiem: khong dot bien input, khong goi getter cua
// truong bi tuoc, xoa ca bien the case, bo Symbol/non-enumerable la,
// ket qua la object thuong (proto chuan) chi chua truong enumerable sach.
// Input khong phai object thuong -> {} (fail-closed, khong doan).
export function tuocContextClientLan06(extraData) {
  const out = {};
  if (!extraData || typeof extraData !== "object" || Array.isArray(extraData)) return out;
  let keys;
  try { keys = Object.keys(extraData); } catch { return out; }
  for (const k of keys) {
    if (TUOC_SET.has(String(k).toLowerCase())) continue;
    try {
      const desc = Object.getOwnPropertyDescriptor(extraData, k);
      if (!desc || !("value" in desc)) continue; // getter: bo, khong goi
      out[k] = desc.value;
    } catch { /* truong hong: bo qua, khong nem */ }
  }
  return out;
}

const FIELD_SET = new Set(TRUONG_DESCRIPTOR_G09);

// Kiem descriptor chat hon ban goc: bat Proxy/getter nem, truong la
// non-enumerable/Symbol, getter (descriptor chuan la du lieu dong bang,
// khong co getter). Khong bao gio nem.
export function kiemDescriptorLan06(d) {
  try {
    if (!d || typeof d !== "object" || Array.isArray(d)) {
      return { ok: false, code: "DESCRIPTOR_KHONG_PHAI_OBJECT" };
    }
    const proto = Object.getPrototypeOf(d);
    if (proto !== Object.prototype && proto !== null) {
      return { ok: false, code: "DESCRIPTOR_SAI_PROTOTYPE" };
    }
    for (const k of Reflect.ownKeys(d)) {
      if (typeof k !== "string" || !FIELD_SET.has(k)) {
        return { ok: false, code: "DESCRIPTOR_TRUONG_LA" };
      }
      const desc = Object.getOwnPropertyDescriptor(d, k);
      if (!desc || !("value" in desc)) {
        return { ok: false, code: "DESCRIPTOR_GETTER_CAM" };
      }
    }
    // Snapshot gia tri da kiem (chong TOCTOU getter doi giua hai lan doc),
    // roi giao ban goc kiem sau doi chieu registry.
    const snap = {};
    for (const k of TRUONG_DESCRIPTOR_G09) {
      if (!Object.hasOwn(d, k)) return { ok: false, code: "DESCRIPTOR_THIEU_TRUONG" };
      snap[k] = d[k];
    }
    return kiemDescriptorG09(snap);
  } catch {
    return { ok: false, code: "DESCRIPTOR_NEM_LOI_FAIL_CLOSED" };
  }
}

// Tien-kiem boc: giu nguyen ngu nghia co tat/allowlist rong/neo sai ->
// NHUONG_LEGACY; khi co bat + allowlist + neo dung ma descriptor hong/
// nem loi -> CHAN co ma. Khong bao gio nem, khong thi hanh hieu ung.
export function tienKiemDescriptorLan06(input = {}) {
  const nhuong = { quyetDinh: "NHUONG_LEGACY", code: null, thiHanhHieuUng: false };
  try {
    if (!input || typeof input !== "object" || Array.isArray(input)) return nhuong;
    // Doc moi truong dung 1 lan vao snapshot (getter/Proxy nem -> nhuong
    // neu chua xac dinh duoc khoa/neo; da neo dung thi chan o duoi).
    const skillId = input.skillId ?? input.key ?? "";
    if (typeof skillId !== "string") return nhuong; // khong ep toString la
    const key = skillId.trim().toUpperCase();
    const chuan = findDescriptorG09(key);
    if (!chuan) return nhuong;
    const cfg = descriptorConfigSummaryG09();
    if (!cfg.enabled || !cfg.allowlist.includes(key)) return nhuong;
    if (input.actorHeroCode !== chuan.heroCode || input.actorLost === true) return nhuong;
    const chan = (code) => ({
      quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: key, thiHanhHieuUng: false,
    });
    const descriptor = input.descriptor;
    if (descriptor !== undefined) {
      const kiem = kiemDescriptorLan06(descriptor);
      if (!kiem.ok) return chan(kiem.code);
      if (kiem.descriptor.key !== key) return chan("DESCRIPTOR_KHONG_KHOP_KHOA");
    }
    // Phan con lai (lech nhan/policy/hieu ung/serverContext) giao module
    // goc voi input sach do server dung, khong truyen descriptor client.
    return tienKiemDescriptorG09({
      skillId: key, actorHeroCode: chuan.heroCode,
      serverContext: input.serverContext === true,
    });
  } catch {
    // Da vao nhanh co bat/neo dung ma nem giua chung: chan, khong nhuong.
    // (Nem truoc khi xac dinh khoa/neo thi khong vao duoc day vi cac doc
    // truong som deu trong try nay -- de an toan van chan co ma chung
    // chi khi co dang bat; co tat thi nhuong legacy nguyen ven.)
    try {
      if (!descriptorConfigSummaryG09().enabled) return nhuong;
    } catch { /* roi xuong chan */ }
    return {
      quyetDinh: "CHAN_FAIL_CLOSED", code: "DESCRIPTOR_NEM_LOI_FAIL_CLOSED",
      thiHanhHieuUng: false,
    };
  }
}

// Cau hinh an toan: chi nhan enabled===true va item string khoa that;
// item object/toString/Symbol deu bo. Tra ve danh sach sach de truyen
// configureDescriptorG09 cua module goc (khong tu mo co o day).
export function chuanHoaCauHinhLan06(input = {}) {
  const src = (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(src.skills)
    ? src.skills
    : (typeof src.skills === "string" ? src.skills.split(/[\s,;]+/) : []);
  const skills = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const key = item.trim().toUpperCase();
    if (key && findDescriptorG09(key) && !skills.includes(key)) skills.push(key);
  }
  return { enabled: src.enabled === true, skills };
}
