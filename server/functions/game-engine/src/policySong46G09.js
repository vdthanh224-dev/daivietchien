// G09 tang toc lan01 — descriptor/policy song lon nhat an toan cho 46 khoa
// CHUA_CO_POLICY_CHUAN (staging, co mac dinh TAT, allowlist RONG).
// Phan loai that tu HANDLER200_REGISTRY + policyPhe1 + policy_phe2, khong
// chep so, khong doi luat/can bang, khong nhan thang H13, khong thi hanh
// hieu ung, khong sua registry goc (van 46 chua policy / 150 chua hieu ung).
// 33 khoa side ro + khong lech nhan: descriptor day du san sang chuan hoa
// khi ghi goi. 13 khoa nghen phan that (5 lech nhan + 5 side CHUA_RO +
// 3 phe2 pham vi chua chot): giu fail-closed, liet ke rieng cho phan.
// Phan 2026-12-31 06:17: sat thuong ky nang giu nguyen so goc, khong nhan
// thang; giam sat thuong giu nguyen. Descriptor 33 san sang + cac khoa
// co so TAN_CONG trong 13 nghen -> thangTrangThai DA_THANG_GIU_NGUYEN
// (chi go nghen thang; nhan/side/pham vi cua 13 nghen giu nguyen, van
// nghenPhan=true, thi hanh 0). Khoa nghen khong co so TAN_CONG giu
// thangTrangThai goc. Khong mang so/he so sat thuong trong descriptor.
import { HANDLER200_REGISTRY } from "./handler200.js";
import { findPhe1 } from "./policyPhe1.js";
import { findPolicyPhe2 } from "./policy_phe2.js";
import { dongBangSau } from "./vaLoCt0010.js";

export const NHOM_SONG46_G09 = dongBangSau([
  "LEGACY_SAN_SANG_CHUAN_HOA", "TEXT_CHUA_HANDLER",
  "LECH_NHAN_CHO_PHAN", "SIDE_CHUA_RO_CHO_PHAN", "PHE2_PHAM_VI_CHUA_CHOT",
]);
export const THANG_GIU_NGUYEN_G09 = "DA_THANG_GIU_NGUYEN";
const NHOM_NGHEN = new Set([
  "LECH_NHAN_CHO_PHAN", "SIDE_CHUA_RO_CHO_PHAN", "PHE2_PHAM_VI_CHUA_CHOT",
]);
const MA_CHAN = {
  LEGACY_SAN_SANG_CHUAN_HOA: "CHUA_GHI_GOI_POLICY_SONG46",
  TEXT_CHUA_HANDLER: "CHUA_GHI_GOI_POLICY_SONG46",
  LECH_NHAN_CHO_PHAN: "CHO_PHAN_NHAN_SONG46",
  SIDE_CHUA_RO_CHO_PHAN: "CHO_PHAN_SIDE_SONG46",
  PHE2_PHAM_VI_CHUA_CHOT: "CHO_PHAN_PHAM_VI_PHE2_SONG46",
};

function phanLoai(entry) {
  const phe1 = findPhe1(entry.key);
  const phe2 = findPolicyPhe2(entry.key);
  let nhom, side, prompt, coCucTri, hieuUngNguon, nguonPolicy, trangThaiSlot, thang, coTanCong;
  if (phe2) {
    nhom = "PHE2_PHAM_VI_CHUA_CHOT";
    side = phe2.vaiTro?.[0]?.side ?? null;
    prompt = phe2.prompt ?? null;
    coCucTri = Boolean(phe2.cucTri);
    hieuUngNguon = "KE_HOACH_HIEU_UNG_PHE2";
    nguonPolicy = `PHE2-${phe2.nhom}`;
    trangThaiSlot = null;
    thang = phe2.thangTrangThai ?? null;
    coTanCong = (phe2.so ?? []).some((so) => so.loai === "TAN_CONG");
  } else if (phe1) {
    side = phe1.side; prompt = phe1.prompt;
    coCucTri = Boolean(phe1.cucTri);
    hieuUngNguon = phe1.hieuUng;
    nguonPolicy = phe1.nguonPolicy;
    trangThaiSlot = phe1.trangThaiSlot;
    thang = phe1.thangTrangThai;
    coTanCong = (phe1.soText ?? []).some(
      (so) => String(so.loaiUngVien ?? "").startsWith("TAN_CONG"));
    if (entry.lechNhan) nhom = "LECH_NHAN_CHO_PHAN";
    else if (side === "CHUA_RO") nhom = "SIDE_CHUA_RO_CHO_PHAN";
    else if (phe1.hieuUng === "LEGACY_ENGINE") nhom = "LEGACY_SAN_SANG_CHUAN_HOA";
    else nhom = "TEXT_CHUA_HANDLER";
  } else {
    return null; // khong nguon policy nao: khong doan, de summary bao loi
  }
  if (!NHOM_NGHEN.has(nhom) || coTanCong) thang = THANG_GIU_NGUYEN_G09;
  return dongBangSau({
    schema: 1, key: entry.key, heroCode: entry.heroCode,
    heroName: entry.heroName, skillName: entry.skillName,
    factionCode: entry.factionCode, slot: entry.slot,
    triggerCode: entry.triggerCode, targetCode: entry.targetCode,
    nhom, side, prompt, coCucTri, hieuUngNguon, nguonPolicy,
    trangThaiSlot, thangTrangThai: thang,
    sanSangChuanHoa: !NHOM_NGHEN.has(nhom),
    nghenPhan: NHOM_NGHEN.has(nhom),
    thiHanhHieuUng: false,
  });
}

export const DESCRIPTOR46_G09 = dongBangSau(
  HANDLER200_REGISTRY
    .filter((r) => r.policyTrangThai === "CHUA_CO_POLICY_CHUAN")
    .map(phanLoai),
);
const byKey = new Map(DESCRIPTOR46_G09.filter(Boolean).map((d) => [d.key, d]));

export function summarySong46G09() {
  const theoNhom = {}, theoPhe = {}, theoSlot = {}, theoTrigger = {}, theoThang = {};
  for (const d of DESCRIPTOR46_G09) {
    if (!d) continue;
    theoNhom[d.nhom] = (theoNhom[d.nhom] ?? 0) + 1;
    theoPhe[d.factionCode] = (theoPhe[d.factionCode] ?? 0) + 1;
    theoSlot[d.slot] = (theoSlot[d.slot] ?? 0) + 1;
    theoTrigger[d.triggerCode] = (theoTrigger[d.triggerCode] ?? 0) + 1;
    theoThang[d.thangTrangThai] = (theoThang[d.thangTrangThai] ?? 0) + 1;
  }
  return dongBangSau({
    tong: DESCRIPTOR46_G09.length,
    thieuNguon: DESCRIPTOR46_G09.filter((d) => !d).length,
    khoaDuyNhat: byKey.size,
    sanSangChuanHoa: DESCRIPTOR46_G09.filter((d) => d?.sanSangChuanHoa).length,
    nghenPhan: DESCRIPTOR46_G09.filter((d) => d?.nghenPhan).length,
    conLaiSauSongStaging: DESCRIPTOR46_G09.filter((d) => d?.nghenPhan).length,
    thiHanhHieuUng: 0, theoNhom, theoPhe, theoSlot, theoTrigger, theoThang,
  });
}

export const TRUONG_DESCRIPTOR46_G09 = dongBangSau([
  "schema", "key", "heroCode", "heroName", "skillName", "factionCode",
  "slot", "triggerCode", "targetCode", "nhom", "side", "prompt",
  "coCucTri", "hieuUngNguon", "nguonPolicy", "trangThaiSlot",
  "thangTrangThai", "sanSangChuanHoa", "nghenPhan", "thiHanhHieuUng",
]);
const FIELD_SET = new Set(TRUONG_DESCRIPTOR46_G09);

export function kiemDescriptor46G09(d) {
  const fail = (code) => ({ ok: false, code });
  if (!d || typeof d !== "object" || Array.isArray(d)) return fail("DESCRIPTOR46_RONG");
  if (Object.getPrototypeOf(d) !== Object.prototype) return fail("DESCRIPTOR46_SAI_PROTOTYPE");
  for (const k of Object.keys(d)) if (!FIELD_SET.has(k)) return fail("DESCRIPTOR46_TRUONG_LA");
  for (const k of TRUONG_DESCRIPTOR46_G09) if (!Object.hasOwn(d, k)) return fail("DESCRIPTOR46_THIEU_TRUONG");
  const goc = byKey.get(d.key);
  if (!goc) return fail("DESCRIPTOR46_KHOA_LA");
  if (d.thiHanhHieuUng !== false) return fail("DESCRIPTOR46_TU_THI_HANH");
  for (const k of TRUONG_DESCRIPTOR46_G09) {
    if (d[k] !== goc[k]) return fail("DESCRIPTOR46_LECH_REGISTRY");
  }
  return { ok: true, code: "DAT" };
}

let config = { enabled: false, allowlist: new Set() };
export function configureSong46G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object") ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  config = {
    enabled: enabled === true,
    allowlist: new Set(raw.map((s) => String(s ?? "").trim().toUpperCase())
      .filter((k) => byKey.has(k))),
  };
  return song46ConfigSummaryG09();
}
export function song46ConfigSummaryG09() {
  return dongBangSau({
    enabled: config.enabled,
    allowlist: dongBangSau([...config.allowlist].sort()),
  });
}

// Tien-kiem: co tat / ngoai allowlist / sai neo -> NHUONG_LEGACY nguyen ven.
// Bat + allowlist + neo dung (chi trong test) -> CHAN_FAIL_CLOSED co ma
// truoc moi dot bien ke ca 33 khoa san sang (chua ghi goi, chua hieu ung);
// 13 khoa nghen chan theo ma phan rieng. Khong khoa nao qua, 0 thi hanh.
export function tienKiemSong46G09(input = {}) {
  const nhuong = dongBangSau({ ketQua: "NHUONG_LEGACY", thiHanhHieuUng: false });
  if (!input || typeof input !== "object" || Array.isArray(input)) return nhuong;
  const key = String(input.key ?? input.skillId ?? "").trim().toUpperCase();
  const d = byKey.get(key);
  if (!d || !config.enabled || !config.allowlist.has(key)) return nhuong;
  if (input.actorHeroCode !== d.heroCode || input.actorLost === true) return nhuong;
  const chan = (code) => dongBangSau({
    ketQua: "CHAN_FAIL_CLOSED", code, key, nhom: d.nhom,
    thiHanhHieuUng: false, dotBien: false,
  });
  if (input.descriptor !== undefined) {
    const k = kiemDescriptor46G09(input.descriptor);
    if (!k.ok) return chan(k.code);
    if (input.descriptor.key !== key) return chan("DESCRIPTOR46_KHONG_KHOP_KHOA");
  }
  const sc = input.serverContext;
  if (!sc || typeof sc !== "object" || sc.nguon !== "engine") {
    return chan("THIEU_SERVER_CONTEXT_SONG46");
  }
  return chan(MA_CHAN[d.nhom]);
}
