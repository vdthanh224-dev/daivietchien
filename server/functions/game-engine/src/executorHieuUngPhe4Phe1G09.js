// G09 tang-toc24 lan04 (STAGING, co mac dinh TAT, allowlist RONG):
// executor HIEU UNG phe4+phe1 v3, ke thua lan15 tang-toc23 (47 day du /
// 9 mot phan). Phan 2026-12-31: sat thuong ky nang TAN_CONG giu SO GOC,
// KHONG nhan 2,5 (x2,5 chi cho Vo khi Tram); giam MOI sat thuong theo
// Tri dich: con lai = floor(goc * 100 / (triLuc + 100)), san 1 (khong
// phai Tram truc tiep); ky nang giam phang (be giamSatThuongConLai) tru
// SAU giam Tri. Theo do go 7 khoa chi nghen thang thanh DAY DU so goc:
// DONG_DA (1/4 Vo lam tron xuong, khong nhan 2,5 len phan cong; Tram
// them khi ha guc), VOI_CHIEN 40, VAN_TE 50, THANH_HA_NOI 80, DOT_TAU
// 60 (bo sung chi phi bo 1 la Do + huy 1 trang bi dich neu co, dung
// text/legacy), MY_LUONG 30, KINH_LUOC 30. Ket qua 54 day du + 2 mot
// phan: TUAN_THANH (hoa it binh nhat/"moi nguoi" chua ro) va THANH_DO
// (chia nua sat thuong binh linh, lam tron/phan loai chua ro) GIU
// nguyen, mac dinh CHAN ca khi co bat, chi chay choPhepMotPhan=true
// trong test. MAT_MAU tam o lan15 thay bang GAY_SAT_THUONG qua giam Tri
// (ke ca LUY_TRE 30 TAN_CONG da day du tu lan15, cung thang); thieu/
// rac triLuc dich -> CHAN fail-closed, khong doan 0. Moi so spec lay tu
// policy chuan (phe4 so[].dich heSo=1; phe1 soDd47[].dich), test doi
// chieu tung so (ngoai le ghi ro: chi phi 1 la CHIA_XA theo text, policy
// chi ghi so hoi 50). Sung Than Co / Pho Ma Ly khong thuoc cum nay.
// Hai cong doc lap: (1) co+allowlist module nay, (2) cong ke hoach kho
// tuong ung cung bat va tra KE_HOACH_KHO; thieu (2) -> CHAN. Co tat/
// ngoai allowlist -> NHUONG_LEGACY state goc nguyen tham chieu. Qua cong
// ma hong -> CHAN_FAIL_CLOSED co ma, nguyen tu tren ban sao state.
// KHONG wiring gameEngine/server.js, KHONG mo allowlist that.
import { keHoachExecutorPhe4G09, CUM_EXECUTOR_PHE4_G09 }
  from "./executorPhe4G09.js";
import { keHoachExecutorPhe4SongLonG09, CUM_EXECUTOR_PHE4_SONG_LON_G09,
  KHOA_CHO_PHAN_PHE4_G09 } from "./executorPhe4SongLonG09.js";
import { keHoachExecutorPhe1G09, CUM_EXECUTOR_PHE1_G09 }
  from "./executorPhe1G09.js";
import { dongBangSau } from "./vaLoCt0010.js";

export const OP_HIEU_UNG_PHE4_PHE1_G09 = dongBangSau([
  "RUT_BAI", "HOI_MAU", "GAY_SAT_THUONG", "THEM_BINH_LINH", "DAT_HIEU_UNG",
  "BO_HIEU_UNG", "BO_LA", "BO_TRANG_BI", "CHUYEN_LA_UP", "DOI_LA",
  "XEM_BAI_TAY", "XEM_DINH_XEP_LAI", "LAY_TREN_DINH", "RUT_LA_DO_NEU_CO",
  "RUT_NEU_MUC_TIEU_CO_CAM_NANG", "CHON_NHANH",
]);
const OP_SET = new Set(OP_HIEU_UNG_PHE4_PHE1_G09);
const VAI_SET = new Set(["actor", "mucTieu", "moiMucTieu", "nguon", "dichNhan"]);
const B = (op, vai, so, extra = {}) => ({ op, vai, so, ...extra });
const E = (vai, ten, chiSo, conLaiLuot = null, soLuong) =>
  ({ op: "DAT_HIEU_UNG", vai, hieuUng: { ten, chiSo, conLaiLuot,
    ...(soLuong ? { soLuong } : {}) } });

// dieuKien: ma kiem o executor (state/boiCanh server cap, fail-closed).
// canLuaChon: truong luaChon bat buoc; luaChon thua -> chan.
// daMucTieu {min,max}: targetIds bat buoc, phan biet, con song.
export const SPEC_HIEU_UNG_PHE4_PHE1_G09 = dongBangSau({
  // ===== Phe1 (7 khoa DD47) =====
  DD47_TO_LICH: { phe: 1, buoc: [
    E("mucTieu", "TO_LICH", { giamSatThuongNhan: 40, gioiHanTruBai: 1 }, 1)] },
  DD47_HOA_LU: { phe: 1, buoc: [
    E("mucTieu", "HOA_LU", { giamSatThuongNhan: 30, gioiHanTruBai: 1 }, 1)] },
  DD47_AN_BIEN: { phe: 1, dieuKien: ["CUNG_MAU_PHAN_XET"], buoc: [
    E("mucTieu", "AN_BIEN",
      { khoangCachToiDich: 1, gioiHanTruBai: 1, tramBoQuaKhoangCach: 1 }, 1)] },
  DD47_VAN_XUAN: { phe: 1,
    dieuKien: ["DU_3_KICH_HOAT", "MUC_TIEU_IT_BINH_NHAT"],
    buoc: [B("HOI_MAU", "mucTieu", 60)] },
  DD47_TIET_DO: { phe: 1, canLuaChon: ["boLaIds", "nhanh"], buoc: [
    B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds" }),
    { op: "CHON_NHANH", vai: "mucTieu", nhanh: {
      camNang: [E("mucTieu", "TIET_DO", { themCamNangTrongLuot: 1 }, 1)],
      rutLa: [B("RUT_BAI", "mucTieu", 1)] } }] },
  DD47_CHIA_XA: { phe: 1, dieuKien: ["GIAM_THUE_3_NGUOI"],
    canLuaChon: ["boLaIds"], buoc: [
      B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds" }),
      B("HOI_MAU", "mucTieu", 50)] },
  DD47_GIAM_THUE: { phe: 1, dieuKien: ["CHENH_LECH_BAI_GIAM_THUE"],
    canLuaChon: ["nguonId", "dichNhanId", "chuyenLaChiSo"], buoc: [
      B("CHUYEN_LA_UP", "nguon", 2)] }, // so = toi da 2 la (policy)

  // ===== Phe4 cum an toan 19 =====
  CT0010_AP_TAY_SON: { phe: 4, buoc: [
    B("THEM_BINH_LINH", "actor", 20),
    E("actor", "AP_TAY_SON", { binhLinhCuoiLuotSatThuongCong: 10 })] },
  CT0010_HANH_QUAN_CHOP: { phe: 4, buoc: [
    B("RUT_BAI", "actor", 1),
    E("actor", "HANH_QUAN_CHOP", { tramBoQuaKhoangCach: 1 }, 1)] },
  CT0010_GIU_THANG_LONG: { phe: 4, buoc: [
    E("actor", "THANH", { giamSatThuongNhan: 20 })] },
  CT0010_LUI_BINH: { phe: 4, buoc: [
    { op: "BO_HIEU_UNG", vai: "actor", ten: "THANH", batBuoc: true },
    B("HOI_MAU", "actor", 80), B("RUT_BAI", "actor", 2)] },
  CT0010_NGAT_NGUONG: { phe: 4, buoc: [B("RUT_BAI", "actor", 1)] },
  CT0010_BA_DINH: { phe: 4, buoc: [
    E("actor", "DON", { giamSatThuongNhan: 15 }, null, 3)] },
  CT0010_LUY_TRE: { phe: 4, buoc: [B("GAY_SAT_THUONG", "mucTieu", 30)] },
  CT0010_DANG_NGOAI: { phe: 4, buoc: [
    B("THEM_BINH_LINH", "actor", 20), B("HOI_MAU", "actor", 40)] },
  CT0010_HO_TUONG: { phe: 4, buoc: [
    E("actor", "HO_TUONG", { doTramDauTienCanBoLa: 2 })] },
  CT0010_TINH_DO: { phe: 4, dieuKien: ["NHIEU_BINH_NHAT_BAN"],
    buoc: [B("RUT_BAI", "actor", 2)] },
  CT0010_DONG_DINH_VUONG: { phe: 4, buoc: [
    B("THEM_BINH_LINH", "actor", 10, { tranThongSoaiCong: 30 })] },
  CT0010_CANH_TAN: { phe: 4, canLuaChon: ["trangBiSlot"], buoc: [
    B("BO_TRANG_BI", "actor", 1), B("RUT_BAI", "actor", 2),
    B("HOI_MAU", "actor", 40)] },
  CT0010_TUONG_CHIEN: { phe: 4, buoc: [
    E("actor", "TUONG_CHIEN", { tramBoQuaKhoangCach: 1,
      dichBiTramTrungBoTrangBiHoacLa: 1 })] },
  CT0010_DONG_DA: { phe: 4, buoc: [
    E("actor", "DONG_DA", { tramCongTheoVoLuc: "1/4-lam-tron-xuong",
      tramThemKhiHaGuc: true })] },
  CT0010_GIU_GIA_DINH: { phe: 4, buoc: [
    E("actor", "GIU_GIA_DINH", { khoangCachTuDichTram: 1,
      boLaGiamSatThuongTramTrung: 30, boLa: 1 }, 1)] },
  CT0010_GIA_LONG_DE: { phe: 4, daMucTieu: { min: 1, max: 8 },
    dieuKien: ["MOI_MUC_TIEU_CO_VU_KHI"], canLuaChon: ["boLaTheoNguoi"],
    buoc: [B("RUT_BAI", "moiMucTieu", 1),
      B("BO_LA", "moiMucTieu", 1, { truongLuaChon: "boLaTheoNguoi" }),
      B("THEM_BINH_LINH", "actor", 10, { nhanSoMucTieu: true })] },
  CT0010_TRUYEN_KIEU: { phe: 4, canLuaChon: ["chiSoLay"], buoc: [
    { op: "LAY_TREN_DINH", vai: "actor", so: 3, lay: 1, day: 2 }] },
  CT0010_KIM_SON: { phe: 4, daMucTieu: { min: 1, max: 3 },
    dieuKien: ["CUNG_MAU_PHAN_XET_NHOM"], buoc: [
      E("moiMucTieu", "RUONG_MOI",
        { cuoiLuotRutBai: 1, toiDaTrenBan: 3, boHieuUngSauRut: true })] },
  CT0010_VAN_THAN: { phe: 4, daMucTieu: { min: 1, max: 2 },
    canLuaChon: ["boLaIds"], buoc: [
      B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds",
        soTheoSoMucTieu: true }),
      B("RUT_BAI", "moiMucTieu", 1)] },

  // ===== Phe4 song lon 30 =====
  CT0010_MO_GIA_DINH: { phe: 4, buoc: [
    E("mucTieu", "DAT_MOI", { khoangCachThu: 1, gioiHanTruBai: 1 })] },
  CT0010_THONG_NHAT: { phe: 4, buoc: [
    B("HOI_MAU", "actor", 50), B("THEM_BINH_LINH", "actor", 15)] },
  CT0010_TONG_DOC: { phe: 4, buoc: [
    E("mucTieu", "TONG_DOC", { giamSatThuongLanDauTrongVong: 30 }, 1),
    B("THEM_BINH_LINH", "actor", 10)] },
  CT0010_PHAN_TRANH: { phe: 4, buoc: [
    E("mucTieu", "PHAN_TRANH", { tramSatThuongGiam: 30 }, 1),
    B("THEM_BINH_LINH", "actor", 10)] },
  CT0010_LUC_VAN_TIEN: { phe: 4, buoc: [
    E("mucTieu", "LUC_VAN_TIEN", { tramSatThuongCong: 30 }, 1)] },
  CT0010_NHAT_TAO: { phe: 4, buoc: [
    E("mucTieu", "NHAT_TAO", { camDungTrangBi: true }, 1)] },
  CT0010_GIU_DA_NANG: { phe: 4, buoc: [
    E("actor", "GIU_DA_NANG", { dichTramCanBoThemLa: 1 })] },
  CT0010_LAP_PHU: { phe: 4,
    dieuKien: ["DAT_MOI_CON_SONG", "CHUA_KICH_HOAT_VONG"], buoc: [
      E("actor", "LAP_PHU", { binhLinhTanCongThemMotDichTrongTam: true })] },
  CT0010_LOAI_NGU: { phe: 4, canLuaChon: ["boLaIds", "thuTuDinh"], buoc: [
    B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds" }),
    { op: "XEM_DINH_XEP_LAI", vai: "actor", so: 2 }] },
  CT0010_KIEN_VAN: { phe: 4, dieuKien: ["CHUA_KICH_HOAT_VONG"], buoc: [
    { op: "XEM_BAI_TAY", vai: "mucTieu" },
    B("RUT_NEU_MUC_TIEU_CO_CAM_NANG", "actor", 1)] },
  CT0010_CHINH_PHU_NGAM: { phe: 4, dieuKien: ["MUC_TIEU_IT_MAU_NHAT"],
    canLuaChon: ["boLaMucTieuIds"], buoc: [
      B("BO_LA", "mucTieu", 1, { truongLuaChon: "boLaMucTieuIds" }),
      B("RUT_BAI", "mucTieu", 2)] },
  CT0010_HONG_HA: { phe: 4, buoc: [
    E("mucTieu", "HONG_HA",
      { keTramBoLaHoacGiamSatThuong: 30, boLa: 1 }, 1)] },
  CT0010_MY_LUONG: { phe: 4, dieuKien: ["CHUA_KICH_HOAT_VONG"],
    canLuaChon: ["boLaIds", "nhanh"],
    buoc: [B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds" }),
      { op: "CHON_NHANH", vai: "mucTieu", nhanh: {
        boLa: [B("BO_LA", "mucTieu", 1, { truongLuaChon: "boLaMucTieuIds" })],
        matMau: [B("GAY_SAT_THUONG", "mucTieu", 30)] } }] },
  CT0010_CHU_THANH: { phe: 4, buoc: [
    E("actor", "CHU_THANH", { camNangThemMotMucTieuHopLe: true })] },
  CT0010_GO_CONG: { phe: 4, dieuKien: ["DUOI_NUA_MAU_ACTOR"], buoc: [
    E("actor", "GO_CONG", { binhLinhCuoiLuotTanCongHaiDichKhacNhau: true })] },
  CT0010_TUAN_THANH: { phe: 4, daMucTieu: { min: 1, max: 8 },
    dieuKien: ["ACTOR_DA_HA_GUC", "MOI_MUC_TIEU_IT_BINH_NHAT"],
    phanConThieu: "text 'nguoi it binh nhat, moi nguoi' chua ro hoa nhieu nguoi co cung nhan khong",
    buoc: [B("HOI_MAU", "moiMucTieu", 70), B("RUT_BAI", "moiMucTieu", 2)] },
  CT0010_THANH_DO: { phe: 4, phanConThieu:
    "dich thu hai chiu mot nua sat thuong binh linh: phan loai/lam tron cho phan thang",
    buoc: [E("actor", "THANH_DO",
      { binhLinhTanCongChiaNuaChoDichThuHai: true })] },
  CT0010_DIEU_TRAN: { phe: 4, canLuaChon: ["nhanh"], buoc: [
    { op: "XEM_BAI_TAY", vai: "mucTieu" },
    { op: "CHON_NHANH", vai: "actor", nhanh: {
      khongDoi: [],
      doi: [{ op: "DOI_LA", vai: "actor" }] } }] },
  CT0010_KINH_LUOC: { phe: 4, dieuKien: ["CHUA_KICH_HOAT_VONG"],
    canLuaChon: ["nhanh"],
    buoc: [{ op: "CHON_NHANH", vai: "mucTieu", nhanh: {
      duaLa: [B("CHUYEN_LA_UP", "mucTieu", 1, { denActor: true })],
      matMau: [B("GAY_SAT_THUONG", "mucTieu", 30)] } }] },
  CT0010_VOI_CHIEN: { phe: 4, buoc: [B("GAY_SAT_THUONG", "mucTieu", 40),
      E("mucTieu", "VOI_CHIEN", { camTramNhomChuKyNang: true }, 1)] },
  CT0010_VAN_TE: { phe: 4, buoc: [
    B("RUT_BAI", "actor", 3), B("GAY_SAT_THUONG", "mucTieu", 50)] },
  CT0010_THANH_HA_NOI: { phe: 4, buoc: [
    B("GAY_SAT_THUONG", "mucTieu", 80)] },
  CT0010_DOAN_TRUONG: { phe: 4, dieuKien: ["CHUA_KICH_HOAT_VONG"],
    canLuaChon: ["boLaIds"], buoc: [
      B("BO_LA", "actor", 2, { truongLuaChon: "boLaIds" }),
      B("HOI_MAU", "mucTieu", 60)] },
  CT0010_GIU_QUY_NHON: { phe: 4, dieuKien: ["DUOI_NUA_MAU_ACTOR"], buoc: [
    E("actor", "GIU_QUY_NHON", { giamSatThuongNhan: 30,
      toiDaLanMoiVong: 2, binhLinhCuoiLuotTanCongDichItMauNhat: true })] },
  CT0010_BINH_TAY: { phe: 4, buoc: [
    E("actor", "BINH_TAY", { tramVaoDichCoTrangBiCong: 30,
      dichBiTramTrungBoTrangBi: 1 })] },
  CT0010_PHA_PHU_XUAN: { phe: 4, buoc: [
    E("actor", "PHA_PHU_XUAN", { tramVaoDichDayMauCong: 40,
      dichBiTramTrungBoTrangBi: 1 })] },
  CT0010_VAO_PHU_XUAN: { phe: 4, buoc: [
    E("actor", "VAO_PHU_XUAN", { tramBoQuaKhoangCach: true,
      voHieuTrangBiPhongThuMucTieuVoiTramNay: true })] },
  CT0010_THAI_DUC_DE: { phe: 4, dieuKien: ["CHUA_KICH_HOAT_VONG"],
    canLuaChon: ["boLaIds"], buoc: [
      B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds" }),
      E("mucTieu", "THAI_DUC_DE", { giamSatThuongNhan: 40 }, 1)] },
  CT0010_DOT_TAU: { phe: 4, canLuaChon: ["boLaIds"], buoc: [
    B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds", mauLa: "DO" }),
    B("BO_TRANG_BI", "mucTieu", 1, { neuCo: true }),
    B("GAY_SAT_THUONG", "mucTieu", 60)] },
  CT0010_CAN_VUONG: { phe: 4, canLuaChon: ["boLaIds"], buoc: [
    B("BO_LA", "actor", 1, { truongLuaChon: "boLaIds" }),
    B("RUT_LA_DO_NEU_CO", "mucTieu", 1)] },
});
const SPEC = SPEC_HIEU_UNG_PHE4_PHE1_G09;
const CUM_KE_HOACH = new Set([
  ...CUM_EXECUTOR_PHE4_G09, ...CUM_EXECUTOR_PHE4_SONG_LON_G09,
  ...CUM_EXECUTOR_PHE1_G09,
]);

export function executorHieuUngPhe4Phe1SummaryG09() {
  const entries = Object.entries(SPEC);
  const dem = (f) => entries.filter(([, s]) => f(s)).length;
  return {
    cumKeHoach: CUM_KE_HOACH.size,
    phe4KeHoach: CUM_EXECUTOR_PHE4_G09.length
      + CUM_EXECUTOR_PHE4_SONG_LON_G09.length,
    phe1KeHoach: CUM_EXECUTOR_PHE1_G09.length,
    choPhanPhe4: KHOA_CHO_PHAN_PHE4_G09.length,
    spec: entries.length,
    specDayDu: dem((s) => !s.phanConThieu),
    specMotPhan: dem((s) => !!s.phanConThieu),
    specPhe4: dem((s) => s.phe === 4),
    specPhe1: dem((s) => s.phe === 1),
    chuaSpec: CUM_KE_HOACH.size - entries.length,
    thiHanhMacDinh: 0,
  };
}

let config = { enabled: false, allowlist: new Set(), choPhepMotPhan: false };
export function configureExecutorHieuUngPhe4Phe1G09(input = {}) {
  const o = (input && typeof input === "object" && !Array.isArray(input))
    ? input : {};
  const raw = Array.isArray(o.skills)
    ? o.skills : String(o.skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && Object.hasOwn(SPEC, key) && CUM_KE_HOACH.has(key)) {
      allowlist.add(key);
    }
  }
  config = { enabled: o.enabled === true, allowlist,
    choPhepMotPhan: o.choPhepMotPhan === true };
  return executorHieuUngPhe4Phe1ConfigSummaryG09();
}
export function executorHieuUngPhe4Phe1ConfigSummaryG09() {
  return { enabled: config.enabled,
    allowlist: [...config.allowlist].sort(),
    choPhepMotPhan: config.choPhepMotPhan };
}

const laObjectThuan = (o) => {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  const p = Object.getPrototypeOf(o);
  return p === Object.prototype || p === null;
};
const idHopLe = (v) => (typeof v === "string" && v.length > 0)
  || (typeof v === "number" && Number.isFinite(v));
const cungId = (a, b) => typeof a === typeof b && a === b;
const TRUONG_INPUT = new Set(["skillId", "serverContext", "state",
  "keHoachInput", "actorId", "targetId", "targetIds", "luaChon", "boiCanh"]);
const TRUONG_LUA_CHON = new Set(["boLaIds", "boLaMucTieuIds", "boLaTheoNguoi",
  "trangBiSlot", "nhanh", "chiSoLay", "thuTuDinh", "doiLaActorId",
  "doiLaMucTieuId", "chuyenLaChiSo", "nguonId", "dichNhanId"]);
const TRUONG_BOI_CANH = new Set(["soLanKichHoat", "soNguoiGiamThue",
  "datMoiConSong", "daKichHoatTrongVong", "khoangCachNguonDich"]);
const soBinh = (p) => ["soldiersTemp", "soldiers", "binhLinh"]
  .reduce((n, k) => n + (Number.isFinite(p[k]) ? p[k] : 0), 0);
const laId = (la) => (la && typeof la === "object" ? la.id : la);
const loaiLa = (la) => String(
  (la && typeof la === "object" && (la.loai ?? la.type ?? la.ten ?? la.name))
  ?? "").toUpperCase();
const laDo = (la) => ["DO", "ĐỠ", "BLOCK"].some((x) => loaiLa(la).includes(x));
const laCamNang = (la) => ["CAM_NANG", "CẨM NANG", "TRICK"]
  .some((x) => loaiLa(la).includes(x));
// La Do dung cardColor legacy: chi suit Do/co/heart/red la RED; Cam
// (orange/ro) la mau khac, khong tinh. Thieu mau -> khong phai Do.
const laDoMau = (la) => {
  if (!la || typeof la !== "object") return false;
  const mau = String(la.mau ?? la.color ?? la.suit ?? "").trim().toLowerCase();
  return ["đỏ", "do", "red", "cơ", "co", "heart", "♥"].includes(mau);
};
const trangBiCua = (p) => (laObjectThuan(p.equipment) ? p.equipment
  : laObjectThuan(p.trangBi) ? p.trangBi : null);
const coVuKhi = (p) => {
  const tb = trangBiCua(p);
  return !!tb && ["weapon", "vuKhi", "vu_khi"].some((k) => tb[k]);
};
function truongLuaChonChoPhep(spec) {
  const set = new Set(spec.canLuaChon ?? []);
  const quet = (buoc) => {
    for (const b of buoc) {
      if (b.truongLuaChon) set.add(b.truongLuaChon);
      if (b.op === "DOI_LA") { set.add("doiLaActorId"); set.add("doiLaMucTieuId"); }
      if (b.op === "BO_TRANG_BI") set.add("trangBiSlot");
      if (b.op === "CHUYEN_LA_UP") set.add("chuyenLaChiSo");
      if (b.nhanh) Object.values(b.nhanh).forEach(quet);
    }
  };
  quet(spec.buoc);
  return set;
}
const buocCoVai = (buoc, vai) => buoc.some((b) => b.vai === vai
  || (b.nhanh && Object.values(b.nhanh).some((x) => buocCoVai(x, vai))));

// input: {skillId, serverContext:true, state, keHoachInput, actorId,
// targetId?, targetIds?, luaChon?, boiCanh?}. State thuan:
// {players:[{id,team,alive,hp,maxHp,hand,soldiersTemp,effects,equipment?,
// thongSoai?,mauPhanXetGanNhat?,triLuc,giamSatThuongConLai?}], _deck,
// _discard}. triLuc dich bat buoc khi buoc GAY_SAT_THUONG (fail-closed).
export function thiHanhHieuUngPhe4Phe1G09(input = {}) {
  const goc = (input && typeof input === "object") ? input.state ?? null : null;
  const nhuong = { quyetDinh: "NHUONG_LEGACY", code: null, state: goc,
    suKien: [], thiHanhHieuUng: false, dotBien: false };
  if (!laObjectThuan(input)) return nhuong;
  const key = String(input.skillId ?? "").trim().toUpperCase();
  if (!config.enabled || !config.allowlist.has(key)) return nhuong;
  const chan = (code) => ({ quyetDinh: "CHAN_FAIL_CLOSED", code,
    handlerKey: key, state: goc, suKien: [],
    thiHanhHieuUng: false, dotBien: false });
  for (const k of Object.keys(input)) {
    if (!TRUONG_INPUT.has(k)) return chan("EXECUTOR_TRUONG_LA");
  }
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const spec = SPEC[key];
  if (!spec) return chan("CHUA_CO_SPEC_HIEU_UNG");
  if (spec.phanConThieu && !config.choPhepMotPhan) {
    return chan("SPEC_MOT_PHAN_CHUA_DUOC_PHEP");
  }
  if (!laObjectThuan(input.keHoachInput)
      || String(input.keHoachInput.skillId ?? "").trim().toUpperCase() !== key) {
    return chan("KE_HOACH_INPUT_KHONG_KHOP_KHOA");
  }
  const keHoach = spec.phe === 1
    ? keHoachExecutorPhe1G09(input.keHoachInput)
    : CUM_EXECUTOR_PHE4_G09.includes(key)
      ? keHoachExecutorPhe4G09(input.keHoachInput)
      : keHoachExecutorPhe4SongLonG09(input.keHoachInput);
  if (keHoach.quyetDinh === "NHUONG_LEGACY") {
    return chan("CONG_KE_HOACH_KHO_CHUA_BAT");
  }
  if (keHoach.quyetDinh !== "KE_HOACH_KHO" || keHoach.handlerKey !== key) {
    return chan(keHoach.code ?? "KE_HOACH_KHO_HONG");
  }
  if (!laObjectThuan(goc) || !Array.isArray(goc.players) || !goc.players.length) {
    return chan("STATE_HONG");
  }
  if (!idHopLe(input.actorId)) return chan("THIEU_ACTOR_ID");
  const canMucTieu = buocCoVai(spec.buoc, "mucTieu");
  if (canMucTieu && !idHopLe(input.targetId)) return chan("THIEU_TARGET_ID");
  if (!canMucTieu && input.targetId !== undefined
      && !cungId(input.targetId, input.actorId)) {
    return chan("TARGET_THUA_KHONG_CAN_MUC_TIEU");
  }
  const mucTieuKeHoach = spec.phe === 1
    ? input.keHoachInput.target?.id : keHoach.mucTieu;
  if (canMucTieu && mucTieuKeHoach !== undefined
      && !cungId(mucTieuKeHoach, input.targetId)) {
    return chan("MUC_TIEU_LECH_KE_HOACH");
  }
  // luaChon / boiCanh: schema chat, truong la/thua -> chan.
  const luaChon = input.luaChon ?? {};
  if (!laObjectThuan(luaChon)) return chan("LUA_CHON_RAC");
  const choPhepLuaChon = truongLuaChonChoPhep(spec);
  for (const k of Object.keys(luaChon)) {
    if (!TRUONG_LUA_CHON.has(k) || !choPhepLuaChon.has(k)) {
      return chan("LUA_CHON_TRUONG_LA_HOAC_THUA");
    }
  }
  for (const k of spec.canLuaChon ?? []) {
    if (luaChon[k] === undefined) return chan("THIEU_LUA_CHON");
  }
  const boiCanh = input.boiCanh ?? {};
  if (!laObjectThuan(boiCanh)) return chan("BOI_CANH_RAC");
  for (const k of Object.keys(boiCanh)) {
    if (!TRUONG_BOI_CANH.has(k)) return chan("BOI_CANH_TRUONG_LA");
  }
  if (spec.daMucTieu) {
    if (!Array.isArray(input.targetIds)
        || input.targetIds.length < spec.daMucTieu.min
        || input.targetIds.length > spec.daMucTieu.max
        || input.targetIds.some((id) => !idHopLe(id))
        || new Set(input.targetIds.map((id) => `${typeof id}:${id}`)).size
          !== input.targetIds.length) {
      return chan("DA_MUC_TIEU_HONG");
    }
  } else if (input.targetIds !== undefined) {
    return chan("TARGET_IDS_THUA");
  }

  let state;
  try { state = structuredClone(goc); } catch { return chan("STATE_KHONG_CLONE_DUOC"); }
  const byId = new Map();
  for (const p of state.players) {
    if (!laObjectThuan(p) || !idHopLe(p.id)) return chan("STATE_NGUOI_CHOI_RAC");
    const k = `${typeof p.id}:${p.id}`;
    if (byId.has(k)) return chan("STATE_TRUNG_ID");
    byId.set(k, p);
  }
  const tim = (id) => byId.get(`${typeof id}:${id}`) ?? null;
  const actor = tim(input.actorId);
  if (!actor) return chan("ACTOR_KHONG_TRONG_STATE");
  const actorDaHaGuc = (spec.dieuKien ?? []).includes("ACTOR_DA_HA_GUC");
  if (actor.alive !== true && !actorDaHaGuc) return chan("ACTOR_DA_CHET");
  const mucTieu = canMucTieu ? tim(input.targetId) : actor;
  if (canMucTieu && !mucTieu) return chan("MUC_TIEU_KHONG_TRONG_STATE");
  if (canMucTieu && mucTieu.alive !== true) return chan("MUC_TIEU_DA_CHET");
  const nhom = (input.targetIds ?? []).map(tim);
  if (nhom.some((p) => !p)) return chan("DA_MUC_TIEU_KHONG_TRONG_STATE");
  if (nhom.some((p) => p.alive !== true)) return chan("DA_MUC_TIEU_DA_CHET");
  const nguon = luaChon.nguonId !== undefined ? tim(luaChon.nguonId) : null;
  const dichNhan = luaChon.dichNhanId !== undefined
    ? tim(luaChon.dichNhanId) : null;
  if (buocCoVai(spec.buoc, "nguon") && (!nguon || nguon.alive !== true)) {
    return chan("NGUON_HONG");
  }
  if (key === "CT0010_LUY_TRE"
      && (cungId(mucTieu.id, actor.id) || mucTieu.team === actor.team)) {
    return chan("SAI_PHIA_KE_TRAM");
  }
  // Dieu kien tu state/boiCanh server cap.
  const song = state.players.filter((p) => p.alive === true);
  for (const dk of spec.dieuKien ?? []) {
    let dat = false;
    if (dk === "CUNG_MAU_PHAN_XET") {
      dat = !!actor.mauPhanXetGanNhat
        && actor.mauPhanXetGanNhat === mucTieu.mauPhanXetGanNhat;
    } else if (dk === "CUNG_MAU_PHAN_XET_NHOM") {
      dat = nhom.length > 0 && nhom.every((p) => p.mauPhanXetGanNhat
        && p.mauPhanXetGanNhat === nhom[0].mauPhanXetGanNhat);
    } else if (dk === "DU_3_KICH_HOAT") {
      dat = Number.isFinite(boiCanh.soLanKichHoat)
        && boiCanh.soLanKichHoat >= 3;
    } else if (dk === "GIAM_THUE_3_NGUOI") {
      dat = Number.isFinite(boiCanh.soNguoiGiamThue)
        && boiCanh.soNguoiGiamThue >= 3;
    } else if (dk === "NHIEU_BINH_NHAT_BAN") {
      dat = song.every((p) => soBinh(actor) >= soBinh(p));
    } else if (dk === "MUC_TIEU_IT_BINH_NHAT") {
      dat = song.every((p) => soBinh(mucTieu) <= soBinh(p));
    } else if (dk === "MOI_MUC_TIEU_IT_BINH_NHAT") {
      const min = Math.min(...song.map(soBinh));
      dat = nhom.every((p) => soBinh(p) === min);
    } else if (dk === "MUC_TIEU_IT_MAU_NHAT") {
      dat = Number.isFinite(mucTieu.hp)
        && song.every((p) => !Number.isFinite(p.hp) || mucTieu.hp <= p.hp);
    } else if (dk === "DUOI_NUA_MAU_ACTOR") {
      dat = Number.isFinite(actor.hp) && Number.isFinite(actor.maxHp)
        && actor.maxHp > 0 && actor.hp * 2 < actor.maxHp;
    } else if (dk === "DAT_MOI_CON_SONG") {
      dat = boiCanh.datMoiConSong === true;
    } else if (dk === "CHUA_KICH_HOAT_VONG") {
      dat = boiCanh.daKichHoatTrongVong === false;
    } else if (dk === "ACTOR_DA_HA_GUC") {
      dat = actor.alive !== true;
    } else if (dk === "MOI_MUC_TIEU_CO_VU_KHI") {
      dat = nhom.length > 0 && nhom.every(coVuKhi);
    } else if (dk === "CHENH_LECH_BAI_GIAM_THUE") {
      dat = !!nguon && !!dichNhan && dichNhan.alive === true
        && !cungId(nguon.id, dichNhan.id)
        && Array.isArray(nguon.hand) && Array.isArray(dichNhan.hand)
        && nguon.hand.length - dichNhan.hand.length >= 2
        && Number.isFinite(boiCanh.khoangCachNguonDich)
        && boiCanh.khoangCachNguonDich <= 2;
    }
    if (!dat) return chan(`DIEU_KIEN_CHUA_DAT_${dk}`);
  }

  const nguoiTheoVai = { actor, mucTieu, nguon, dichNhan };
  const suKien = [];
  const boLaIds = (p, ids, soCan, mauLa) => {
    if (!Array.isArray(p.hand) || !Array.isArray(ids)
        || ids.length !== soCan
        || new Set(ids.map((id) => `${typeof id}:${id}`)).size !== ids.length) {
      return null;
    }
    const viTri = ids.map((id) => p.hand.findIndex((la) => cungId(laId(la), id)));
    if (viTri.some((i) => i < 0)) return null;
    if (mauLa === "DO" && viTri.some((i) => !laDoMau(p.hand[i]))) return "SAI_MAU";
    const bo = viTri.sort((a, b) => b - a).map((i) => p.hand.splice(i, 1)[0]);
    if (!Array.isArray(state._discard)) state._discard = [];
    state._discard.push(...bo.reverse());
    return bo;
  };
  // Tra ma loi (string) hoac null; ghi suKien khi thanh cong.
  const chayBuoc = (b, p) => {
    if (!OP_SET.has(b.op) || !VAI_SET.has(b.vai)) return "SPEC_BUOC_HONG";
    if (b.op === "CHON_NHANH") {
      const nhanh = luaChon.nhanh;
      if (typeof nhanh !== "string" || !Object.hasOwn(b.nhanh, nhanh)) {
        return "NHANH_LUA_CHON_HONG";
      }
      for (const con of b.nhanh[nhanh]) {
        const loi = chayBuoc(con, nguoiTheoVai[con.vai] ?? p);
        if (loi) return loi;
      }
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, nhanh });
      return null;
    }
    if (b.op === "RUT_BAI" || b.op === "RUT_LA_DO_NEU_CO"
        || b.op === "RUT_NEU_MUC_TIEU_CO_CAM_NANG") {
      if (!Array.isArray(state._deck) || !Array.isArray(p.hand)) {
        return "THIEU_BO_BAI";
      }
      if (b.op === "RUT_NEU_MUC_TIEU_CO_CAM_NANG") {
        const co = Array.isArray(mucTieu.hand)
          && mucTieu.hand.some(laCamNang);
        if (!co) {
          suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: 0 });
          return null;
        }
      }
      if (b.op === "RUT_LA_DO_NEU_CO") {
        const i = state._deck.findIndex(laDo);
        if (i < 0) { // text "neu co": khong co la Do thi khong rut
          suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: 0 });
          return null;
        }
        p.hand.push(state._deck.splice(i, 1)[0]);
        suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: 1 });
        return null;
      }
      if (state._deck.length < b.so) return "THIEU_BAI_DE_RUT";
      const rut = state._deck.splice(state._deck.length - b.so, b.so).reverse();
      p.hand.push(...rut);
      if (typeof state.deckCount === "number") state.deckCount = state._deck.length;
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: b.so });
      return null;
    }
    if (b.op === "HOI_MAU") {
      if (!Number.isFinite(p.hp) || !Number.isFinite(p.maxHp) || p.maxHp <= 0) {
        return "MAU_HONG";
      }
      const truoc = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + b.so);
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: p.hp - truoc });
      return null;
    }
    if (b.op === "GAY_SAT_THUONG") {
      // So goc TAN_CONG, heSo 1 (khong nhan 2,5); qua giam Tri dich,
      // be giam phang tru sau. Thieu/rac triLuc -> chan, khong doan 0.
      if (!Number.isFinite(p.hp)) return "MAU_HONG";
      if (typeof p.triLuc !== "number" || !Number.isFinite(p.triLuc)
          || p.triLuc < 0) return "THIEU_TRI_LUC";
      const be = p.giamSatThuongConLai ?? 0;
      if (typeof be !== "number" || !Number.isFinite(be) || be < 0) {
        return "BE_GIAM_HONG";
      }
      const sauGiamTri = Math.max(1,
        Math.floor(b.so * 100 / (p.triLuc + 100)));
      const beGiamTru = Math.min(be, sauGiamTri);
      p.giamSatThuongConLai = be - beGiamTru;
      const vaoMau = sauGiamTri - beGiamTru;
      const truoc = p.hp;
      p.hp = Math.max(0, p.hp - vaoMau);
      if (p.hp === 0) p.alive = false;
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id,
        soGoc: b.so, heSo: 1, sauGiamTri, beGiamTru,
        so: truoc - p.hp, choXuLyHapHoi: p.hp === 0 });
      return null;
    }
    if (b.op === "THEM_BINH_LINH") {
      const hien = p.soldiersTemp === undefined ? 0 : p.soldiersTemp;
      if (!Number.isFinite(hien) || hien < 0) return "BINH_LINH_HONG";
      let them = b.so * (b.nhanSoMucTieu ? nhom.length : 1);
      if (b.tranThongSoaiCong !== undefined) {
        if (!Number.isFinite(p.thongSoai)) return "THIEU_THONG_SOAI";
        them = Math.max(0, Math.min(them,
          p.thongSoai + b.tranThongSoaiCong - hien));
      }
      p.soldiersTemp = hien + them;
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: them });
      return null;
    }
    if (b.op === "DAT_HIEU_UNG") {
      if (p.effects === undefined) p.effects = [];
      if (!Array.isArray(p.effects)) return "EFFECTS_HONG";
      const h = b.hieuUng;
      const moi = { key, ten: h.ten, actorId: input.actorId,
        chiSo: { ...h.chiSo }, conLaiLuot: h.conLaiLuot,
        ...(h.soLuong ? { soLuong: h.soLuong } : {}) };
      p.effects = p.effects.filter((e) => !(e && e.key === key
        && cungId(e.actorId, input.actorId) && e.ten === h.ten));
      p.effects.push(moi);
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, ten: h.ten });
      return null;
    }
    if (b.op === "BO_HIEU_UNG") {
      if (!Array.isArray(p.effects)) return "EFFECTS_HONG";
      const truoc = p.effects.length;
      p.effects = p.effects.filter((e) => !(e && e.ten === b.ten));
      if (b.batBuoc && p.effects.length === truoc) return "THIEU_HIEU_UNG_BAT_BUOC";
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, ten: b.ten });
      return null;
    }
    if (b.op === "BO_LA") {
      const soCan = b.soTheoSoMucTieu ? nhom.length : b.so;
      const ids = b.truongLuaChon === "boLaTheoNguoi"
        ? luaChon.boLaTheoNguoi?.[p.id] : luaChon[b.truongLuaChon];
      const bo = boLaIds(p, ids, soCan, b.mauLa);
      if (bo === "SAI_MAU") return "BO_LA_KHONG_PHAI_DO";
      if (!bo) return "BO_LA_HONG";
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: soCan });
      return null;
    }
    if (b.op === "BO_TRANG_BI") {
      const tb = trangBiCua(p);
      const slot = luaChon.trangBiSlot;
      if (b.neuCo && (!tb || !Object.values(tb).some(Boolean))) {
        suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: 0 });
        return null;
      }
      if (!tb || typeof slot !== "string" || !tb[slot]) return "BO_TRANG_BI_HONG";
      if (!Array.isArray(state._discard)) state._discard = [];
      state._discard.push(tb[slot]);
      delete tb[slot];
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, slot });
      return null;
    }
    if (b.op === "CHUYEN_LA_UP") {
      const den = b.denActor ? actor : dichNhan;
      const idx = luaChon.chuyenLaChiSo;
      if (!den || !Array.isArray(p.hand) || !Array.isArray(den.hand)
          || !Array.isArray(idx) || idx.length < 1 || idx.length > b.so
          || new Set(idx).size !== idx.length
          || idx.some((i) => !Number.isInteger(i) || i < 0 || i >= p.hand.length)) {
        return "CHUYEN_LA_HONG";
      }
      if (key === "DD47_GIAM_THUE") {
        const chenh = p.hand.length - den.hand.length;
        if (chenh < 4 && idx.length !== 1) return "CHUYEN_LA_VUOT_CHENH_LECH";
      }
      const chuyen = [...idx].sort((a, c) => c - a)
        .map((i) => p.hand.splice(i, 1)[0]).reverse();
      den.hand.push(...chuyen);
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id,
        denId: den.id, so: chuyen.length, up: true });
      return null;
    }
    if (b.op === "DOI_LA") {
      if (!Array.isArray(actor.hand) || !Array.isArray(mucTieu.hand)) {
        return "DOI_LA_HONG";
      }
      const i = actor.hand.findIndex((la) => cungId(laId(la), luaChon.doiLaActorId));
      const j = mucTieu.hand.findIndex(
        (la) => cungId(laId(la), luaChon.doiLaMucTieuId));
      if (i < 0 || j < 0) return "DOI_LA_HONG";
      [actor.hand[i], mucTieu.hand[j]] = [mucTieu.hand[j], actor.hand[i]];
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: actor.id,
        mucTieuId: mucTieu.id });
      return null;
    }
    if (b.op === "XEM_BAI_TAY") {
      if (!Array.isArray(p.hand)) return "XEM_BAI_HONG";
      // Chi su kien server-side; wiring phai loc theo nguoi duoc xem.
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id,
        laIds: p.hand.map(laId), chiActorXem: true });
      return null;
    }
    if (b.op === "XEM_DINH_XEP_LAI" || b.op === "LAY_TREN_DINH") {
      if (!Array.isArray(state._deck) || state._deck.length < b.so) {
        return "THIEU_BAI_DE_XEM";
      }
      const dinh = state._deck.splice(state._deck.length - b.so, b.so).reverse();
      if (b.op === "XEM_DINH_XEP_LAI") {
        const tt = luaChon.thuTuDinh;
        if (!Array.isArray(tt) || tt.length !== b.so
            || new Set(tt).size !== b.so
            || tt.some((i) => !Number.isInteger(i) || i < 0 || i >= b.so)) {
          return "THU_TU_DINH_HONG";
        }
        // tt[0] = la tren cung sau khi xep; _deck cuoi mang = tren cung.
        state._deck.push(...tt.map((i) => dinh[i]).reverse());
        suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: b.so,
          laIds: dinh.map(laId), chiActorXem: true });
        return null;
      }
      const i = luaChon.chiSoLay;
      if (!Number.isInteger(i) || i < 0 || i >= b.so
          || !Array.isArray(p.hand)) return "CHI_SO_LAY_HONG";
      p.hand.push(dinh[i]);
      const conLai = dinh.filter((_, j) => j !== i);
      state._deck.unshift(...conLai); // xuong day chong
      suKien.push({ op: b.op, vai: b.vai, nguoiChoiId: p.id, so: b.lay,
        laIds: dinh.map(laId), chiActorXem: true });
      return null;
    }
    return "SPEC_BUOC_HONG";
  };
  for (const b of spec.buoc) {
    if (b.vai === "moiMucTieu") {
      for (const p of nhom) {
        const loi = chayBuoc(b, p);
        if (loi) return chan(loi);
      }
    } else {
      const loi = chayBuoc(b, nguoiTheoVai[b.vai]);
      if (loi) return chan(loi);
    }
  }
  return {
    quyetDinh: "DA_THI_HANH", code: null, handlerKey: key, phe: spec.phe,
    state, suKien, thiHanhHieuUng: true, dotBien: true,
    motPhan: Boolean(spec.phanConThieu),
    phanConThieu: spec.phanConThieu ?? null,
  };
}

export function tickHieuUngPhe4Phe1G09(state) {
  if (!state || !Array.isArray(state.players)) return state;
  const moi = structuredClone(state);
  for (const p of moi.players) {
    if (!Array.isArray(p.effects)) continue;
    p.effects = p.effects
      .map((e) => (e && typeof e.conLaiLuot === "number"
        ? { ...e, conLaiLuot: e.conLaiLuot - 1 } : e))
      .filter((e) => !(e && typeof e.conLaiLuot === "number"
        && e.conLaiLuot <= 0));
  }
  return moi;
}
