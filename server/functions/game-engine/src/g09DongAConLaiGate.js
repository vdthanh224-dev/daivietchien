// G09 lan04 tang-toc25 — cong khoa 10 khoa Dong A con lai (DD31/DD37)
// sau CT0026: executor hop nhat phe3 sach 40/50, con 10 CO_LO.
// Co mac dinh TAT, allowlist RONG, thi hanh 0, dot bien false cung,
// KHONG noi gameEngine/server, KHONG mo khoa nao, KHONG doi ca chua phan.
// Phan loai nghen (chi de parent trinh dung ca, khong tu quyet):
// - KY_THUAT_THU_HEP: nghen chi la cuong che danh sach muc tieu o tang
//   executor (nguyen van ro: toi da hai nguoi choi khac, moi nguoi rut
//   mot la). Validator duoi chi THU HEP fail-closed (them chan), khong
//   mo khoa: khoa van bi configure tu choi den khi parent gop + wiring.
// - CHO_CHOT: nguyen van/policy con mo (phia, tan suat, dieu kien, tay
//   rong, chong trang bi...) — can chot/phan rieng tung ca, module chi
//   khoa cung va bao ma, khong suy dien thay Be ha.
// Doc thang tu PHE3_POLICY + bang hop nhat, khong chep tay so/van ban.
import { PHE3_POLICY } from "./handlerPhe3.js";
import {
  KHOA_HOP_NHAT_PHE3_G09, chanConLaiPhe3G09,
} from "./executorHopNhatPhe3G09.js";
import { BANG_SONG_LON_PHE3_G09 } from "./executorPolicyPhe3SongLonG09.js";
import { dongBangSau } from "./vaLoCt0010.js";

const SACH = new Set(KHOA_HOP_NHAT_PHE3_G09);
const BANG = new Map(BANG_SONG_LON_PHE3_G09.map((r) => [r.key, r]));

// Chi hai khoa nghen ky thuat thuan; moi khoa con lai mac dinh CHO_CHOT
// (fail-closed phan loai: khoa la trong tuong lai khong tu thanh ky thuat).
export const KHOA_KY_THUAT_THU_HEP_G09 = dongBangSau([
  "DD47_DIEN_HONG_NGHI", "DD47_LAM_SON_NGHIA",
]);
const KY_THUAT = new Set(KHOA_KY_THUAT_THU_HEP_G09);

export const KHOA_CON_LAI_DONG_A_G09 = dongBangSau(PHE3_POLICY
  .filter((r) => !SACH.has(r.key))
  .map((r) => {
    const bang = BANG.get(r.key);
    return {
      key: r.key, heroName: r.heroName, skillName: r.skillName, slot: r.slot,
      chan: bang ? chanConLaiPhe3G09(bang) : ["THIEU_BANG_SONG_LON"],
      lo: [...(r.lo ?? [])],
      loaiNghen: KY_THUAT.has(r.key) ? "KY_THUAT_THU_HEP" : "CHO_CHOT",
    };
  }));
const CON_LAI = new Map(KHOA_CON_LAI_DONG_A_G09.map((r) => [r.key, r]));

// Ma bam tap khoa con lai: doi tap khoa ma khong qua phan/chot thi test do.
export function maBamKhoaConLaiDongAG09() {
  const s = KHOA_CON_LAI_DONG_A_G09.map((r) => r.key).sort().join(",");
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function tongKetDongAConLaiG09() {
  const theoNghen = {};
  for (const r of KHOA_CON_LAI_DONG_A_G09) {
    theoNghen[r.loaiNghen] = (theoNghen[r.loaiNghen] ?? 0) + 1;
  }
  return dongBangSau({
    kyNangPhe3: PHE3_POLICY.length,
    sachKeHoachKho: KHOA_HOP_NHAT_PHE3_G09.length,
    conLai: KHOA_CON_LAI_DONG_A_G09.length,
    theoNghen, maBam: maBamKhoaConLaiDongAG09(),
    thiHanhHieuUng: 0,
  });
}

let config = dongBangSau({ enabled: false, allowlist: [] });
export function configureDongAConLaiG09(input = {}) {
  const tuChoi = [];
  const allow = Array.isArray(input.allowlist) ? input.allowlist : [];
  for (const k of allow) {
    // Ca 10 khoa con lai (ke ky thuat) va khoa la/sach deu khong vao
    // allowlist qua cong nay: mo khoa la buoc rieng cua parent sau
    // chot/phan + wiring + nick that, khong phai he qua cua validator.
    tuChoi.push({ key: k, ma: CON_LAI.has(k)
      ? (CON_LAI.get(k).loaiNghen === "KY_THUAT_THU_HEP"
        ? "CON_NGHEN_KY_THUAT_CHUA_WIRING" : "CHO_CHOT_CA")
      : "NGOAI_PHAM_VI_CONG" });
  }
  config = dongBangSau({ enabled: false, allowlist: [] });
  return dongBangSau({ ...config, tuChoi, thiHanhHieuUng: 0, dotBien: false });
}
export function dongAConLaiConfigSummaryG09() {
  return dongBangSau({ ...config, thiHanhHieuUng: 0, dotBien: false });
}

// Validator thu hep cho 2 khoa ky thuat: chi kiem danh sach nguoi rut
// theo nguyen van (toi da 2, khac actor, khong trung, cung kieu id).
// Dat cung chi la "du dieu kien ky thuat", thiHanh luon false.
export function kiemDanhSachNguoiRutDongAG09(input = {}) {
  const chan = (ma) => dongBangSau({ dat: false, ma, thiHanhHieuUng: 0, dotBien: false });
  const { key, actorId, nguoiRutIds, ...thua } = input ?? {};
  if (Object.keys(thua).length) return chan("TRUONG_LA");
  if (!KY_THUAT.has(key)) return chan(CON_LAI.has(key) ? "CHO_CHOT_CA" : "NGOAI_PHAM_VI_CONG");
  if (actorId === undefined || actorId === null || actorId === "") return chan("THIEU_ACTOR");
  if (!Array.isArray(nguoiRutIds)) return chan("THIEU_DANH_SACH_NGUOI_RUT");
  if (nguoiRutIds.length < 1 || nguoiRutIds.length > 2) return chan("SO_NGUOI_RUT_NGOAI_1_2");
  const thay = new Set();
  for (const id of nguoiRutIds) {
    if (id === undefined || id === null || id === "") return chan("ID_RONG");
    if (typeof id !== typeof actorId) return chan("ID_KHAC_KIEU");
    if (id === actorId) return chan("NGUOI_RUT_LA_ACTOR");
    if (thay.has(id)) return chan("NGUOI_RUT_TRUNG");
    thay.add(id);
  }
  return dongBangSau({
    dat: true, ma: "DU_DIEU_KIEN_KY_THUAT_CHUA_WIRING",
    soNguoiRut: nguoiRutIds.length, thiHanhHieuUng: 0, dotBien: false,
  });
}
