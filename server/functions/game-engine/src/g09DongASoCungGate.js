// G09 lan02 tang-toc21 (staging, co mac dinh TAT, allowlist RONG):
// cong ra so cung Dong A (DD31 phan 1 + DD37 phan 2 = 25 tuong/50 ky
// nang, phe3). KHONG thi hanh hieu ung, KHONG dot bien state, KHONG
// doi so can bang, KHONG mo allowlist that, KHONG noi vao gameEngine
// trong goi nay. thiHanhHieuUng va dotBien deu false cung.
//
// Muc dich: khoa cung trang thai so cung hien hanh tren cay CT0023 de
// khong ai vo tinh mo allowlist / nhan thang x2,5 cho nhom so chua
// duoc Be ha phan thang (DD31/DD37 giu waiting_review o CT0023):
// - 14 ky nang co so TAN_CONG cho chot thang H13 (executor song lon
//   phe3 da chan THANG_TAN_CONG_CHO_CHOT_H13) — cong nay chan them
//   o tang de xuat doi so/mo allowlist khi chua co phan thang.
// - 10 ky nang con "lo" nguyen van (CO_LO) — gom Sung Than Co mau
//   thuan tan suat 1/vong vs 1/luot (DD37).
// So goc/dich doc thang tu PHE3_POLICY luc chay, khong chep tay, khong
// nhan so client tiem (truong la = chan fail-closed co ma).
import { PHE3_POLICY } from "./handlerPhe3.js";
import {
  BANG_SONG_LON_PHE3_G09, tongKetSongLonPhe3G09,
} from "./executorPolicyPhe3SongLonG09.js";

const BANG_SET = new Map(BANG_SONG_LON_PHE3_G09.map((r) => [r.key, r]));
const POLICY_SET = new Map(PHE3_POLICY.map((r) => [r.key, r]));

// Bam FNV-1a 32-bit tren khoa + so goc/dich + lo: doi bat ky so cung
// nao ma khong qua phan thang se lam lech ma bam, test se do.
function bamSoCung() {
  let h = 0x811c9dc5;
  const tron = (s) => {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  };
  for (const r of PHE3_POLICY) {
    tron(r.key + "|" + r.lo.length + "|");
    for (const s of r.so) {
      tron(s.ten + ":" + s.loai + ":" + s.gocMocDd47 + ">"
        + s.dichMocDd47 + ":" + s.voTrucTiep + ";");
    }
  }
  return h.toString(16).padStart(8, "0");
}
export const MA_BAM_SO_CUNG_DONG_A_G09 = bamSoCung();

export function raSoCungDongAG09() {
  const tong = tongKetSongLonPhe3G09();
  let soMucSo = 0, soNhanThang25 = 0, soGiuNguyen = 0;
  const theoLoai = {};
  for (const r of PHE3_POLICY) {
    for (const s of r.so) {
      soMucSo++;
      theoLoai[s.loai] = (theoLoai[s.loai] ?? 0) + 1;
      if (s.gocMocDd47 > 0 && s.dichMocDd47 === s.gocMocDd47 * 2.5) {
        soNhanThang25++;
      } else if (s.gocMocDd47 > 0 && s.dichMocDd47 === s.gocMocDd47) {
        soGiuNguyen++;
      }
    }
  }
  const khoaChan = BANG_SONG_LON_PHE3_G09
    .filter((r) => r.trangThai !== "SAN_SANG_KE_HOACH_KHO")
    .map((r) => ({ key: r.key, chan: [...r.chan] }));
  return {
    tuong: tong.tuong, kyNang: tong.kyNang, khoaDuyNhat: tong.khoaDuyNhat,
    slot1: tong.slot1, slot2: tong.slot2, slot3: tong.slot3,
    sanSangKeHoachKho: tong.sanSangKeHoachKho,
    chanFailClosed: tong.chanFailClosed, chanTheoMa: tong.chanTheoMa,
    soMucSo, theoLoai, soNhanThang25, soGiuNguyen,
    khoaChan,
    khoaCoLo: PHE3_POLICY.filter((r) => r.lo.length > 0).map((r) => r.key),
    khoaChoChotThang: BANG_SONG_LON_PHE3_G09
      .filter((r) => r.chan.includes("THANG_TAN_CONG_CHO_CHOT_H13"))
      .map((r) => r.key),
    maBamSoCung: MA_BAM_SO_CUNG_DONG_A_G09,
    thiHanhHieuUng: 0,
  };
}

let config = { enabled: false, allowlist: new Set() };

// Chi khoa SAN_SANG_KE_HOACH_KHO moi vao allowlist; khoa chan (CO_LO /
// cho chot thang) bi tu choi tuong minh ke ca khi phan thang da co —
// mo khoa chan phai qua dot ra lai song lon, khong qua cong nay.
export function configureDongASoCungG09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set(); const tuChoi = [];
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (!key) continue;
    const dong = BANG_SET.get(key);
    if (dong && dong.trangThai === "SAN_SANG_KE_HOACH_KHO") allowlist.add(key);
    else tuChoi.push(key);
  }
  config = { enabled: enabled === true, allowlist };
  return {
    enabled: config.enabled,
    allowlist: [...config.allowlist].sort(),
    tuChoi: tuChoi.sort(),
  };
}

const laObjectSach = (v) => v && typeof v === "object" && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype
    || Object.getPrototypeOf(v) === null);

// Kiem de xuat doi so / nhan thang cho mot ky nang Dong A.
// - Truong la (so/context client tiem) -> chan.
// - He so thang != 1 hoac so moi != so dich hien hanh ma chua co
//   phanThang === true (strict) -> CHO_PHAN_CAN_BANG fail-closed.
// - Du phan thang: chi tra KE_HOACH_KHO, khong thi hanh/dot bien.
export function kiemDeXuatDoiSoDongAG09(input = {}) {
  const chan = (code, extra = {}) => ({
    quyetDinh: "CHAN_FAIL_CLOSED", code,
    thiHanhHieuUng: false, dotBien: false, ...extra,
  });
  if (!laObjectSach(input)) return chan("DE_XUAT_RAC");
  for (const k of Object.keys(input)) {
    if (!["skillId", "heSoThang", "phanThang"].includes(k)) {
      return chan("DE_XUAT_TRUONG_LA", { truong: k });
    }
  }
  const key = String(input.skillId ?? "").trim().toUpperCase();
  const policy = POLICY_SET.get(key);
  if (!policy) return chan("NGOAI_DONG_A", { handlerKey: key });
  const heSo = input.heSoThang ?? 1;
  if (typeof heSo !== "number" || !Number.isFinite(heSo) || heSo <= 0) {
    return chan("HE_SO_RAC", { handlerKey: key });
  }
  const dong = BANG_SET.get(key);
  if (heSo !== 1 && input.phanThang !== true) {
    return chan("CHO_PHAN_CAN_BANG", {
      handlerKey: key, heSoThang: heSo, chanSongLon: [...(dong?.chan ?? [])],
    });
  }
  if (heSo !== 1 && dong && dong.chan.includes("CO_LO")) {
    return chan("CON_LO_NGUYEN_VAN", { handlerKey: key, heSoThang: heSo });
  }
  return {
    quyetDinh: "KE_HOACH_KHO", code: "DAT", handlerKey: key,
    heSoThang: heSo, thiHanhHieuUng: false, dotBien: false,
  };
}
