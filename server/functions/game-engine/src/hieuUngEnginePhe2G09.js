// G09 lan03 tang-toc24 (candidate kho, co mac dinh TAT, allowlist RONG,
// thi hanh that 0/200; thay ban lan13B tang-toc23 cung duong dan dich):
// Phan 2026-12-31: so sat thuong TAN_CONG tu ky nang GIU NGUYEN SO GOC
// text, KHONG nhan 2,5 (x2,5 chi cho Vo khi Tram o engine); giam sat
// thuong phang giu nguyen so goc, engine tru sau giam Tri. Mo spec
// 21 -> 30 khoa: them 9 khoa TAN_CONG THUAN thang (khong lo) ghi-cho so
// goc cho engine tieu thu (khong tu tru mau dich o lop kho). 17 khoa con
// lo chua chot + 3 khoa pham vi chua-chot giu CHAN ca khoa, ke ca khoa
// co TAN_CONG kem lo (Thanh Hoa Can/Ung Thien Bao/Pho Ma Ly/Le Nhac).
// lop HIEU UNG ENGINE phe2 Thang Long tren nen policy/executor ke hoach kho
// phe2 (47/50 san sang ke hoach, 3 khoa pham vi chua-chot cho phan).
// - Bang phan loai 50 khoa tinh luc chay tu REGISTRY_PHE2, khong chep tay so.
// - Co tat / ngoai allowlist -> NHUONG_LEGACY, state tra nguyen, 0 thi hanh.
//   3 khoa chua-chot khong bao gio vao allowlist; co bat ma goi -> CHAN
//   CHO_PHAN_PHAM_VI_PHE2 (khong nhuong im lang cho legacy chay nham pham vi).
// - Bat trong test: chi ap NGUYEN TU tren BAN SAO state cho khoa co spec
//   tuong minh duoi day (moi buoc vo dieu kien, dich ro, khong lo chua
//   chot). Khoa san sang con lai -> CHAN OP_CHUA_THI_CONG_DU ca khoa.
// - So chi lay tu plan.so[].GOC (policy server) theo ten so trong spec,
//   ke ca TAN_CONG/GIAM; dich da thang x2,5 cua policy cu bi bo qua co
//   kiem (dich phai = goc hoac goc*2,5 TAN_CONG, lech -> chan). CAM parse
//   so tu chuoi buoc hieuUng.
//   Client tiem so/truong la o input/actor/targets/players/facts -> chan co ma.
// - Facts kich hoat (dau luot / dang bi Tram / sap chet) engine phai cap
//   tuong minh === true; thieu/sai kieu -> fail-closed, khong tu suy tu text.
// - KHONG noi gameEngine/server, KHONG doi luat/can bang/slot, khong push/CT.
import { REGISTRY_PHE2, findPolicyPhe2, planPhe2 } from "./policy_phe2.js";
import {
  SONG_EXECUTOR_PHE2_G09, NGOAI_SONG_CHO_PHAN_PHE2_G09,
} from "./executorPhe2G09.js";

const dongBangSau = (v) => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) dongBangSau(x);
    Object.freeze(v);
  }
  return v;
};

// Spec nguyen tu tuong minh theo nguyen van ky nang. role:null = actor.
// soTen: ten so trong policy de lay dich; null = op khong can so.
// factBatBuoc: can cu kich hoat engine cap, ngoai canCtx cua policy.
export const SPEC_NGUYEN_TU_PHE2_G09 = dongBangSau({
  // Dau luot nguoi nhieu linh nhat: bo 1 la, nguoi do hoi 50 (kep maxHp).
  DD47_THAI_PHO_TRIEU: {
    factBatBuoc: "dauLuotMucTieu",
    ops: [
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "hoi-mau", role: "nguoi-nhieu-linh-nhat", soTen: "hồi" },
    ],
  },
  // Dau luot dong doi: dua 1 la; Chinh +15 luot nay ghi cho engine gan han,
  // khong tu bien thanh chi so vinh vien (plan khong co co che het han).
  CT0010_PHU_CHINH_TRIEU: {
    factBatBuoc: "dauLuotDongDoi",
    ops: [
      { op: "dua-la", role: "nguoi-nhan-la", soTen: "lá đưa" },
      { op: "chinh-cong-cho-gan-han", role: "nguoi-nhan-la", soTen: "Chính cộng lượt này" },
    ],
  },
  // Khi bi Tram: bo 1 la Xanh Duong (canCtx laBoXanhDuong cua policy),
  // ghi co tranh toan bo sat thuong cho engine tieu thu, khong tu tru mau.
  CT0010_DO_SON_CHAI: {
    factBatBuoc: "dangBiTram",
    ops: [
      { op: "bo-la-xanh-duong", role: null, soTen: "lá Xanh Dương bỏ" },
      { op: "tranh-toan-bo-sat-thuong", role: null, soTen: null },
    ],
  },
  // Dich gan nhat sap chet: bo 2 la, nguoi do con 80 mau. Chi ap khi mau
  // hien tai < 80 va maxHp >= 80; nguoc lai chan (khong ha mau dich xuong).
  CT0010_KHOI_PHUC_LE: {
    factBatBuoc: "mucTieuSapChet",
    ops: [
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "dat-mau-con-lai", role: "dich-gan-nhat", soTen: "máu còn" },
    ],
  },

  // --- v2 lan13B: 17 khoa sach bo sung (tong spec 21/50) ---
  // Tru bai +1 toi dau luot sau; dau luot sau con du tru thi nguoi it mau
  // nhat hoi 40: ca hai la hieu ung treo, ghi cho engine, khong hoi ngay.
  DD47_HAI_TRIEU_HAU: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "ghi-cho", role: null, soTen: "trữ cộng", loaiCho: "tru-bai-cong", han: "dau-luot-sau" },
      { op: "ghi-cho", role: "nguoi-it-mau-nhat", soTen: "hồi cơ hội", loaiCho: "hoi-dau-luot-sau-neu-du-tru", han: "dau-luot-sau" },
    ],
  },
  // Dau tran chon Kinh Do: KC toi dich +1 va bi Tram trung rut 1 la, deu
  // treo cho engine gan han/tieu thu su kien.
  DD47_CHIEU_THIEN_DO: {
    factBatBuoc: "dauTran",
    ops: [
      { op: "ghi-cho", role: "kinh-do", soTen: "KC tới địch cộng", loaiCho: "kc-toi-dich-cong", han: "cho-engine-gan-han" },
      { op: "ghi-cho", role: "kinh-do", soTen: "lá rút khi Kinh Đô bị Trảm trúng", loaiCho: "rut-la-khi-bi-tram-trung", han: "cho-su-kien" },
    ],
  },
  // Chon dich: luot nay dung Cam Nang phai bo them 1 la, khong bo thi Cam
  // Nang mat tac dung (engine cưỡng che khi dich dung la).
  CT0010_HINH_THU_LUAT: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "ghi-cho", role: "muc-tieu", soTen: "lá bỏ thêm khi dùng Cẩm Nang", loaiCho: "cam-nang-bo-them-la-neu-khong-mat-tac-dung", han: "luot-nay" },
    ],
  },
  // Bo 1 la, nguoi duoc chon hoi 70; la bo la Do thi rut them 1.
  DD47_RUONG_TICH_CAY: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "hoi-mau", role: "nguoi-hoi", soTen: "hồi" },
      { op: "rut-la", role: null, soTen: "lá rút thêm nếu lá Đỏ", factDieuKien: "laBoLaDo" },
    ],
  },
  // Bo la cung mau (canCtx policy) huy Cam Nang cua dich; huy thanh cong
  // moi rut 1 la.
  CT0010_LOI_CAN_THANG: {
    factBatBuoc: "dichDungCamNang",
    ops: [
      { op: "bo-la", role: null, soTen: "lá cùng màu bỏ" },
      { op: "ghi-cho", role: "nguoi-dung-cam-nang", soTen: null, loaiCho: "huy-cam-nang", han: "tuc-thi-cho-engine" },
      { op: "rut-la", role: null, soTen: "lá rút khi hủy thành công", factDieuKien: "huyCamNangThanhCong" },
    ],
  },
  // Bo la Do giam 70 sat thuong cho nguoi duoc giam (engine tru khi tinh
  // sat thuong); linh cuoi luot uu tien ke tan cong (treo).
  CT0010_NHU_NGUYET_PHONG: {
    factBatBuoc: "dangBiTram",
    ops: [
      { op: "bo-la-do", role: null, soTen: "lá Đỡ bỏ" },
      { op: "ghi-cho", role: "nguoi-duoc-giam", soTen: "giảm sát thương", loaiCho: "giam-sat-thuong", han: "don-tram-nay" },
      { op: "ghi-cho", role: null, soTen: null, loaiCho: "linh-cuoi-luot-uu-tien-ke-tan-cong", han: "cuoi-luot" },
    ],
  },
  // Bo 1 la, xem 2 la dau chong lay 1 con lai xuong day (deck engine xu
  // ly); la lay la Cam Nang thi hoi 30.
  CT0010_TAO_DAN_THI: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "ghi-cho", role: null, soTen: "lá xem đầu chồng", loaiCho: "xem-dau-chong-lay-1-con-lai-xuong-day", han: "tuc-thi-cho-engine" },
      { op: "hoi-mau", role: null, soTen: "hồi nếu lá lấy là Cẩm Nang", factDieuKien: "laLayLaCamNang" },
    ],
  },
  // Xem 3 la dau chong sap xep lai (deck engine); bo 1 la tay, rut 1 trong
  // ba la do (deck engine cap la cu the).
  CT0010_TOAN_THU_SU: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "ghi-cho", role: null, soTen: "lá xem đầu chồng", loaiCho: "xem-dau-chong-sap-xep-lai", han: "tuc-thi-cho-engine" },
      { op: "bo-la", role: null, soTen: "lá tay bỏ" },
      { op: "ghi-cho", role: null, soTen: "lá rút trong ba lá", loaiCho: "rut-trong-ba-la-da-xem", han: "tuc-thi-cho-engine" },
    ],
  },
  // Khi rut bai: rut them 1, bo 1; hai la cung mau thi hoi 40.
  CT0010_TRANG_LUONG_TINH: {
    factBatBuoc: "khiRutBai",
    ops: [
      { op: "rut-la", role: null, soTen: "lá rút thêm" },
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "hoi-mau", role: null, soTen: "hồi nếu hai lá cùng màu", factDieuKien: "haiLaCungMau" },
    ],
  },
  // Dua toan bo bai tay cho dong doi nhieu binh nhat, hoi 100, nguoi nhan
  // Thong +20 toi het tran (treo cho engine gan han).
  CT0010_THOAI_VI_TRUYEN: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "dua-toan-bo-bai-tay", role: "nguoi-nhieu-binh-nhat", soTen: null },
      { op: "hoi-mau", role: null, soTen: "hồi" },
      { op: "ghi-cho", role: "nguoi-nhieu-binh-nhat", soTen: "Thống cộng tới hết trận", loaiCho: "thong-cong", han: "het-tran" },
    ],
  },
  // Dau luot dich doan loai la dau (canCtx luaChonDoan); doan dung thi la
  // dau mat tac dung (treo) va rut 1 la; doan sai khong co hieu ung.
  CT0010_TRANG_TRINH_SAM: {
    factBatBuoc: "dauLuotDich",
    ops: [
      { op: "ghi-cho", role: "dich-dau-luot", soTen: null, loaiCho: "la-dau-mat-tac-dung", han: "luot-nay", factDieuKien: "doanDungLoaiLaDau" },
      { op: "rut-la", role: null, soTen: "lá rút khi đoán đúng", factDieuKien: "doanDungLoaiLaDau" },
    ],
  },
  // Cuoi luot khong dung Tram (canCtx): hoi 60, linh khong tan cong luot do.
  CT0010_BACH_VAN_AM: {
    factBatBuoc: "cuoiLuot",
    ops: [
      { op: "hoi-mau", role: null, soTen: "hồi cuối lượt nếu không dùng Trảm" },
      { op: "ghi-cho", role: null, soTen: null, loaiCho: "linh-khong-tan-cong-luot-do", han: "luot-do" },
    ],
  },
  // Gay chi tu: hoi 80 + rut 2; linh cuoi luot +5 vong do (treo).
  CT0010_DONG_KINH_PHUC: {
    factBatBuoc: "gayChiTu",
    ops: [
      { op: "hoi-mau", role: null, soTen: "hồi khi gây chí tử" },
      { op: "rut-la", role: null, soTen: "lá rút" },
      { op: "ghi-cho", role: null, soTen: "lính cuối lượt cộng vòng đó", loaiCho: "linh-cuoi-luot-cong", han: "cuoi-luot-vong-do" },
    ],
  },
  // Passive: linh cuoi luot +5 (treo); linh gay sat thuong khien muc tieu
  // bo bai thi rut 1 (nhanh fact server cap).
  CT0010_NGOAI_GIAP_TUONG: {
    factBatBuoc: null,
    ops: [
      { op: "ghi-cho", role: null, soTen: "lính cuối lượt cộng", loaiCho: "linh-cuoi-luot-cong", han: "cuoi-luot" },
      { op: "rut-la", role: null, soTen: "lá rút nếu mục tiêu bỏ bài", factDieuKien: "linhGaySatThuongMucTieuBoBai" },
    ],
  },
  // Vao tran 82% mau toi da (setup treo cho engine); giai doan ra bai hoi
  // 30, luot nay khong rut them nho Chinh (treo).
  CT0010_NAM_TRIEU_BENH: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "ghi-cho", role: null, soTen: "máu vào trận phần trăm tối đa", loaiCho: "mau-vao-tran-phan-tram-toi-da", han: "vao-tran" },
      { op: "hoi-mau", role: null, soTen: "hồi" },
      { op: "ghi-cho", role: null, soTen: null, loaiCho: "khong-rut-them-nho-chinh", han: "luot-nay" },
    ],
  },
  // Dau tran Tan Vuong (it linh nhat): Chinh +20 va bi Tram trung rut 1,
  // deu treo cho engine gan han/tieu thu su kien.
  DD47_KHUYEN_LY_LEN: {
    factBatBuoc: "dauTran",
    ops: [
      { op: "ghi-cho", role: "tan-vuong", soTen: "Chính cộng", loaiCho: "chinh-cong", han: "cho-engine-gan-han" },
      { op: "ghi-cho", role: "tan-vuong", soTen: "lá rút", loaiCho: "rut-la-khi-bi-tram-trung", han: "cho-su-kien" },
    ],
  },
  // Ke tan cong cach tren 1 (canCtx): giam 40 (engine tru khi tinh sat
  // thuong); dich bo trang bi thi rut 1 la.
  CT0010_BIEN_AI_GIU: {
    factBatBuoc: "dangBiTram",
    ops: [
      { op: "ghi-cho", role: "nguoi-duoc-giam", soTen: "giảm sát thương", loaiCho: "giam-sat-thuong", han: "don-tram-nay" },
      { op: "rut-la", role: null, soTen: "lá rút nếu địch bỏ trang bị", factDieuKien: "dichBoTrangBi" },
    ],
  },
  // --- lan03 tang-toc24: 9 khoa TAN_CONG thuan thang, so GOC text ---
  // Bi Tram: bo 1 la, giam 50 (ghi-cho, engine tru sau giam Tri); la bo
  // la Den thi ke tan cong mat them 30 (ghi-cho so goc, khong x2,5).
  CT0010_BACH_DANG_TRAN: {
    factBatBuoc: "dangBiTram",
    ops: [
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "ghi-cho", role: null, soTen: "giảm sát thương", loaiCho: "giam-sat-thuong", han: "don-tram-nay" },
      { op: "ghi-cho", role: "ke-tan-cong", soTen: "địch mất máu thêm nếu lá Đen", loaiCho: "mat-mau-them", han: "tuc-thi-cho-engine", factDieuKien: "laBoLaDen" },
    ],
  },
  // Bo 1 la Tram gay 60 len dich; dich bo trang bi thi con 30. Hai nhanh
  // loai tru nhau (factLoaiTru: dung mot nhanh dung, khong ghi ca hai).
  CT0010_CHIEM_THANH_PHAT: {
    factBatBuoc: "giaiDoanRaBai",
    factLoaiTru: [["dichKhongBoTrangBi", "dichBoTrangBi"]],
    ops: [
      { op: "bo-la-tram", role: null, soTen: "lá Trảm bỏ" },
      { op: "ghi-cho", role: "muc-tieu", soTen: "gây sát thương", loaiCho: "gay-sat-thuong", han: "tuc-thi-cho-engine", factDieuKien: "dichKhongBoTrangBi" },
      { op: "ghi-cho", role: "muc-tieu", soTen: "sát thương còn nếu địch bỏ trang bị", loaiCho: "gay-sat-thuong", han: "tuc-thi-cho-engine", factDieuKien: "dichBoTrangBi" },
    ],
  },
  // Tram trung: muc tieu chon bo 1 trang bi HOAC mat them 40 (loai tru).
  CT0010_NGU_GIA_NAM: {
    factBatBuoc: "tramTrungMucTieu",
    factLoaiTru: [["mucTieuChonBoTrangBi", "mucTieuChonMatMau"]],
    ops: [
      { op: "ghi-cho", role: "muc-tieu", soTen: "trang bị mục tiêu bỏ", loaiCho: "bo-trang-bi", han: "tuc-thi-cho-engine", factDieuKien: "mucTieuChonBoTrangBi" },
      { op: "ghi-cho", role: "muc-tieu", soTen: "mất máu thêm", loaiCho: "mat-mau-them", han: "tuc-thi-cho-engine", factDieuKien: "mucTieuChonMatMau" },
    ],
  },
  // Chon dich: luot nay khong dung qua 2 la; la thu ba bi huy + mat 30.
  // Ca hai ghi-cho treo luot nay cho engine cuong che khi dich dung la.
  CT0010_HONG_DUC_LUAT: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "ghi-cho", role: "muc-tieu", soTen: "lá tối đa lượt này", loaiCho: "khong-dung-qua-so-la", han: "luot-nay" },
      { op: "ghi-cho", role: "muc-tieu", soTen: "mất máu khi dùng lá thứ ba", loaiCho: "la-thu-ba-bi-huy-va-mat-mau", han: "luot-nay-khi-dung-la-thu-ba" },
    ],
  },
  // Passive theo khoang cach dich gan nhat (canCtx policy): cach 1 thi
  // Tram gay them 30, dich cach tren 1 thi Tri +10; ghi-cho treo, engine
  // gan han theo vi tri song (hai nhanh khong loai tru khi nhieu dich).
  CT0010_SAM_SON_THE: {
    factBatBuoc: null,
    ops: [
      { op: "ghi-cho", role: "ban-than", soTen: "Trảm gây thêm khi cách địch 1", loaiCho: "tram-gay-them", han: "cho-engine-gan-han", factDieuKien: "cachDichBang1" },
      { op: "ghi-cho", role: "ban-than", soTen: "Trí cộng khi địch cách trên 1", loaiCho: "tri-cong", han: "cho-engine-gan-han", factDieuKien: "dichCachTren1" },
    ],
  },
  // Dich Tram vao: binh linh phan gay 30 len ke tan cong (ghi-cho).
  CT0010_DUONG_KINH_GIU: {
    factBatBuoc: "dangBiTram",
    ops: [
      { op: "ghi-cho", role: "ke-tan-cong", soTen: "lính phản gây", loaiCho: "linh-phan-gay-sat-thuong", han: "tuc-thi-cho-engine" },
    ],
  },
  // Tram gay them 20 len dich Chinh cao hon (canCtx policy); Tram trung
  // ma muc tieu bo trang bi thi rut 1 la.
  CT0010_NAM_VIET_VUONG: {
    factBatBuoc: null,
    ops: [
      { op: "ghi-cho", role: "muc-tieu", soTen: "Trảm gây thêm", loaiCho: "tram-gay-them", han: "cho-engine-gan-han" },
      { op: "rut-la", role: null, soTen: "lá rút nếu mục tiêu bỏ trang bị", factDieuKien: "mucTieuBoTrangBiKhiTramTrung" },
    ],
  },
  // Chon nhan thay 50 (hoi tung lan, fact server cap); con song sau nhan
  // thay thi phan gay 50 len ke tan cong. Ca hai ghi-cho so goc.
  DD47_HOA_LU_KE: {
    factBatBuoc: "daChonNhanThay",
    ops: [
      { op: "ghi-cho", role: "nguoi-duoc-nhan-thay", soTen: "nhận thay", loaiCho: "nhan-thay-sat-thuong", han: "don-tram-nay" },
      { op: "ghi-cho", role: "ke-tan-cong", soTen: "phản gây", loaiCho: "phan-gay-sat-thuong", han: "tuc-thi-cho-engine", factDieuKien: "conSongSauNhanThay" },
    ],
  },
  // Bo 1 la huy 1 trang bi dich (canCtx muc tieu co trang bi); dich con
  // trang bi khac thi mat 30.
  CT0010_DINH_SU_QUAN: {
    factBatBuoc: "giaiDoanRaBai",
    ops: [
      { op: "bo-la", role: null, soTen: "lá bỏ" },
      { op: "ghi-cho", role: "muc-tieu", soTen: "trang bị hủy", loaiCho: "huy-trang-bi", han: "tuc-thi-cho-engine" },
      { op: "ghi-cho", role: "muc-tieu", soTen: "mất máu nếu còn trang bị khác", loaiCho: "mat-mau", han: "tuc-thi-cho-engine", factDieuKien: "dichConTrangBiKhac" },
    ],
  },
});
export const KHOA_THI_HANH_PHE2_G09 = dongBangSau(
  Object.keys(SPEC_NGUYEN_TU_PHE2_G09).sort());

const SONG_SET = new Set(SONG_EXECUTOR_PHE2_G09);
const NGOAI_SET = new Set(NGOAI_SONG_CHO_PHAN_PHE2_G09.map((r) => r.key));

function phanLoai(r) {
  if (NGOAI_SET.has(r.key)) {
    return { trangThai: "CHAN_FAIL_CLOSED", chan: ["CHO_PHAN_PHAM_VI_PHE2"] };
  }
  if (Object.hasOwn(SPEC_NGUYEN_TU_PHE2_G09, r.key)) {
    return { trangThai: "THI_HANH_NGUYEN_TU_DUOC", chan: [] };
  }
  // Sau phan so goc: TAN_CONG/LEGACY khong con la ly do chan; chi lo
  // chua chot (va pham vi o tren) giu chan. Khoa TAN_CONG kem lo van
  // chan vi CO_LO_CHUA_CHOT, khong mo theo thang.
  const lyDo = ["OP_CHUA_THI_CONG_DU"];
  if (r.lo.length) lyDo.push("CO_LO_CHUA_CHOT");
  return { trangThai: "KE_HOACH_KHO_CHO_OP", chan: lyDo };
}

export const BANG_HIEU_UNG_PHE2_G09 = dongBangSau(REGISTRY_PHE2.map((r) => ({
  key: r.key, skill: r.skill, heroCode: r.heroCode, slot: r.slot, nhom: r.nhom,
  buoc: r.hieuUng.length, so: r.so.length, ...phanLoai(r),
})));
const BANG_SET = new Map(BANG_HIEU_UNG_PHE2_G09.map((r) => [r.key, r]));

export function tongKetHieuUngPhe2G09() {
  const dem = (f) => BANG_HIEU_UNG_PHE2_G09.filter(f).length;
  return {
    tong: BANG_HIEU_UNG_PHE2_G09.length,
    khoaDuyNhat: BANG_SET.size,
    tuong: new Set(BANG_HIEU_UNG_PHE2_G09.map((r) => r.heroCode)).size,
    slot1: dem((r) => r.slot === 1), slot2: dem((r) => r.slot === 2),
    slot3: dem((r) => r.slot > 2),
    sanSangKeHoach: dem((r) => SONG_SET.has(r.key)),
    thiHanhNguyenTuDuoc: dem((r) => r.trangThai === "THI_HANH_NGUYEN_TU_DUOC"),
    keHoachKhoChoOp: dem((r) => r.trangThai === "KE_HOACH_KHO_CHO_OP"),
    chanFailClosed: dem((r) => r.trangThai === "CHAN_FAIL_CLOSED"),
    choOpCoLo: dem((r) => r.chan.includes("CO_LO_CHUA_CHOT")),
    choOpCoTanCongThang: dem((r) => r.chan.includes("CO_SO_TAN_CONG_THANG_CHO_DD139")),
    khoaTanCongThuanDaMo: KHOA_THI_HANH_PHE2_G09.filter((k) =>
      findPolicyPhe2(k).so.some((x) => x.loai === "TAN_CONG")).length,
    thiHanhHieuUngThat: 0,
  };
}

export function kiemHieuUngPhe2G09() {
  const loi = [];
  const t = tongKetHieuUngPhe2G09();
  if (t.tong !== 50 || t.khoaDuyNhat !== 50 || t.tuong !== 25
    || t.slot1 !== 25 || t.slot2 !== 25 || t.slot3 !== 0) loi.push("DEM_LECH_25x2");
  if (t.sanSangKeHoach !== 47 || t.chanFailClosed !== 3) loi.push("SONG_NGOAI_LECH");
  if (t.thiHanhNguyenTuDuoc !== 30 || t.keHoachKhoChoOp !== 17
    || t.khoaTanCongThuanDaMo !== 9) loi.push("DEM_SACH_SO_GOC_LECH_30_17_3");
  if (t.thiHanhNguyenTuDuoc + t.keHoachKhoChoOp + t.chanFailClosed !== 50) {
    loi.push("PHAN_LOAI_KHONG_KHEP_50");
  }
  for (const key of KHOA_THI_HANH_PHE2_G09) {
    const r = findPolicyPhe2(key);
    if (!r || !SONG_SET.has(key)) loi.push(`SPEC_NGOAI_SONG:${key}`);
    if (r?.lo.length) loi.push(`SPEC_CO_LO:${key}`);
    // Moi so TAN_CONG cua khoa spec phai duoc mot op dung soTen (khong
    // bo sot so sat thuong, khong ghi-cho thieu so goc).
    for (const x of r?.so ?? []) {
      if (x.loai === "TAN_CONG"
        && !SPEC_NGUYEN_TU_PHE2_G09[key].ops.some((op) => op.soTen === x.ten)) {
        loi.push(`SPEC_TAN_CONG_KHONG_OP:${key}:${x.ten}`);
      }
    }
    for (const cap of SPEC_NGUYEN_TU_PHE2_G09[key].factLoaiTru ?? []) {
      if (!Array.isArray(cap) || cap.length !== 2
        || cap.some((f) => !SPEC_NGUYEN_TU_PHE2_G09[key].ops
          .some((op) => op.factDieuKien === f))) {
        loi.push(`SPEC_FACT_LOAI_TRU_RAC:${key}`);
      }
    }
    const fb = SPEC_NGUYEN_TU_PHE2_G09[key].factBatBuoc;
    if (fb !== null && (typeof fb !== "string" || !fb)) loi.push(`SPEC_FACT_BAT_BUOC_RAC:${key}`);
    for (const op of SPEC_NGUYEN_TU_PHE2_G09[key].ops) {
      if (op.soTen && r?.so.filter((s) => s.ten === op.soTen).length !== 1) {
        loi.push(`SPEC_SO_KHONG_DUY_NHAT:${key}:${op.soTen}`);
      }
      if (op.role && !r?.vaiTro.some((v) => v.role === op.role)) {
        loi.push(`SPEC_ROLE_LA:${key}:${op.role}`);
      }
      if (op.op === "ghi-cho" && (!op.loaiCho || !op.han)) {
        loi.push(`SPEC_GHI_CHO_THIEU_LOAI_HAN:${key}`);
      }
      if (op.factDieuKien !== undefined
        && (typeof op.factDieuKien !== "string" || !op.factDieuKien)) {
        loi.push(`SPEC_FACT_DIEU_KIEN_RAC:${key}`);
      }
    }
  }
  return { ok: loi.length === 0, loi, summary: t };
}

let config = { enabled: false, allowlist: new Set() };
export function configureHieuUngPhe2G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const r = findPolicyPhe2(item); // alias legacy -> khoa chuan
    if (r && SONG_SET.has(r.key)) allowlist.add(r.key); // cho phan/la: bo
  }
  config = { enabled: enabled === true, allowlist };
  return hieuUngPhe2ConfigSummaryG09();
}
export function hieuUngPhe2ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

const laObjectSach = (v) => v && typeof v === "object" && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype
    || Object.getPrototypeOf(v) === null);
const normId = (v) => (typeof v === "string" && v !== "" ? v
  : typeof v === "number" && Number.isFinite(v) ? String(v) : null);
const FIELD_SET = new Set(["skillId", "serverContext", "actor", "targets",
  "players", "luaChonNguoiChoi", "daDung", "facts", "state"]);
const NGUOI_SET = new Set(["id", "team", "alive", "heroCode", "lost", "mau",
  "soBaiTrenTay", "soBinhLinh", "kcTuActor", "coVuKhi"]);

class Chan extends Error {
  constructor(code, extra = {}) { super(code); this.code = code; this.extra = extra; }
}
function kiemNguoiSnapshot(p, noi) {
  if (!laObjectSach(p)) throw new Chan("SNAPSHOT_NGUOI_RAC", { noi });
  for (const k of Object.keys(p)) {
    if (!NGUOI_SET.has(k)) throw new Chan("SNAPSHOT_TRUONG_LA", { noi, truong: k });
  }
}
function truongSoNguyen(player, truong, op) {
  const v = player[truong];
  if (!Number.isInteger(v) || v < 0) {
    throw new Chan("THIEU_TRUONG_STATE", { op, truong, playerId: normId(player.id) });
  }
  return v;
}
function truongSo(player, truong, op) {
  const v = player[truong];
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) {
    throw new Chan("THIEU_TRUONG_STATE", { op, truong, playerId: normId(player.id) });
  }
  return v;
}

// Ap 1 op len ban sao. Nem Chan -> huy ca giao dich, state goc nguyen.
function apOp(state, key, actorId, roleTargetId, op, so) {
  const targetId = op.role === null ? actorId : roleTargetId.get(op.role);
  const player = state.players.find((p) => normId(p?.id) === targetId);
  if (!player) throw new Chan("MUC_TIEU_KHONG_TRONG_STATE", { op: op.op });
  if (player.alive !== true) throw new Chan("MUC_TIEU_DA_CHET", { op: op.op });
  const ghi = { op: op.op, role: op.role, targetId, so };
  switch (op.op) {
    case "bo-la": {
      if (truongSoNguyen(player, "handCount", op.op) < so) {
        throw new Chan("KHONG_DU_LA_TAY_DE_BO", { op: op.op });
      }
      player.handCount -= so; break;
    }
    case "bo-la-xanh-duong": {
      if (truongSoNguyen(player, "handCount", op.op) < so
        || truongSoNguyen(player, "handBlueCount", op.op) < so) {
        throw new Chan("KHONG_DU_LA_XANH_DUONG_DE_BO", { op: op.op });
      }
      player.handCount -= so; player.handBlueCount -= so; break;
    }
    case "bo-la-tram": {
      if (truongSoNguyen(player, "handCount", op.op) < so
        || truongSoNguyen(player, "handTramCount", op.op) < so) {
        throw new Chan("KHONG_DU_LA_TRAM_DE_BO", { op: op.op });
      }
      player.handCount -= so; player.handTramCount -= so; break;
    }
    case "dua-la": {
      const actor = state.players.find((p) => normId(p?.id) === actorId);
      if (!actor || actor.alive !== true) throw new Chan("ACTOR_KHONG_TRONG_STATE");
      if (truongSoNguyen(actor, "handCount", op.op) < so) {
        throw new Chan("KHONG_DU_LA_TAY_DE_DUA", { op: op.op });
      }
      actor.handCount -= so;
      player.handCount = truongSoNguyen(player, "handCount", op.op) + so;
      break;
    }
    case "hoi-mau": {
      const hp = truongSo(player, "hp", op.op);
      const maxHp = truongSo(player, "maxHp", op.op);
      if (maxHp <= 0 || hp > maxHp) throw new Chan("STATE_MAU_LECH", { op: op.op });
      player.hp = Math.min(maxHp, hp + so);
      ghi.thucTe = player.hp - hp; break;
    }
    case "dat-mau-con-lai": {
      const hp = truongSo(player, "hp", op.op);
      const maxHp = truongSo(player, "maxHp", op.op);
      if (maxHp < so) throw new Chan("MAX_HP_DUOI_MAU_CON_LAI", { op: op.op });
      if (hp >= so) throw new Chan("MUC_TIEU_CHUA_SAP_CHET", { op: op.op });
      player.hp = so; ghi.thucTe = so - hp; break;
    }
    case "rut-la":
      player.handCount = truongSoNguyen(player, "handCount", op.op) + so;
      break;
    case "bo-la-do": {
      if (truongSoNguyen(player, "handCount", op.op) < so
        || truongSoNguyen(player, "handRedCount", op.op) < so) {
        throw new Chan("KHONG_DU_LA_DO_DE_BO", { op: op.op });
      }
      player.handCount -= so; player.handRedCount -= so; break;
    }
    case "dua-toan-bo-bai-tay": {
      const actor = state.players.find((p) => normId(p?.id) === actorId);
      if (!actor || actor.alive !== true) throw new Chan("ACTOR_KHONG_TRONG_STATE");
      const n = truongSoNguyen(actor, "handCount", op.op);
      actor.handCount = 0;
      player.handCount = truongSoNguyen(player, "handCount", op.op) + n;
      ghi.thucTe = n; break;
    }
    case "ghi-cho":
      // Hieu ung hoan/treo: chi ghi cho engine tieu thu, khong tu ap so
      // vao chi so/mau/bai o lop kho nay.
      player.hieuUngCho = [...(player.hieuUngCho ?? []),
        { loai: op.loaiCho, giaTri: so, han: op.han, nguon: key }];
      ghi.loaiCho = op.loaiCho; ghi.han = op.han; break;
    case "chinh-cong-cho-gan-han":
      player.hieuUngChoGanHan = [...(player.hieuUngChoGanHan ?? []),
        { loai: "chinh-cong-luot-nay", giaTri: so, nguon: key }];
      break;
    case "tranh-toan-bo-sat-thuong":
      player.flags = { ...(player.flags ?? {}), tranhToanBoSatThuong: true };
      break;
    default:
      throw new Chan("OP_CHUA_THI_CONG", { op: op.op });
  }
  return ghi;
}

export function thiHanhHieuUngPhe2G09(input = {}) {
  const nhuong = () => dongBangSau({
    quyetDinh: "NHUONG_LEGACY", code: null,
    thiHanhHieuUng: false, dotBien: false, stateMoi: null,
  });
  if (!laObjectSach(input)) return nhuong();
  const r = findPolicyPhe2(input.skillId);
  if (!r) return nhuong(); // khoa la: nhuong legacy, khong tu chan tran
  if (!config.enabled || !config.allowlist.has(r.key)) {
    if (config.enabled && NGOAI_SET.has(r.key)) {
      return dongBangSau({ quyetDinh: "CHAN_FAIL_CLOSED",
        code: "CHO_PHAN_PHAM_VI_PHE2", handlerKey: r.key, skill: r.skill,
        thiHanhHieuUng: false, dotBien: false, stateMoi: null });
    }
    return nhuong();
  }
  const chan = (code, extra = {}) => dongBangSau({
    quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: r.key, skill: r.skill,
    thiHanhHieuUng: false, dotBien: false, stateMoi: null, ...extra,
  });
  try {
    for (const k of Object.keys(input)) {
      if (!FIELD_SET.has(k)) return chan("EXECUTOR_TRUONG_LA", { truong: k });
    }
    if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
    const dong = BANG_SET.get(r.key);
    if (dong.trangThai !== "THI_HANH_NGUYEN_TU_DUOC") {
      return chan("OP_CHUA_THI_CONG_DU", { lyDo: [...dong.chan] });
    }
    const spec = SPEC_NGUYEN_TU_PHE2_G09[r.key];
    // Facts: chi canCtx cua policy + fact kich hoat cua spec; thua -> chan.
    const facts = input.facts ?? {};
    if (!laObjectSach(facts)) return chan("FACTS_RAC");
    const factChoPhep = new Set([...r.canCtx,
      ...(spec.factBatBuoc ? [spec.factBatBuoc] : []),
      ...spec.ops.map((op) => op.factDieuKien).filter(Boolean)]);
    for (const k of Object.keys(facts)) {
      if (!factChoPhep.has(k)) return chan("FACTS_TRUONG_LA", { truong: k });
    }
    if (spec.factBatBuoc && facts[spec.factBatBuoc] !== true) {
      return chan("THIEU_CAN_CU_KICH_HOAT", { fact: spec.factBatBuoc });
    }
    // Nhanh dieu kien: fact phai boolean tuong minh server cap; thieu/sai
    // kieu chan ca khoa (khong doan nhanh), false bo nhanh co ghi nhat ky.
    for (const op of spec.ops) {
      if (op.factDieuKien && typeof facts[op.factDieuKien] !== "boolean") {
        return chan("THIEU_FACT_DIEU_KIEN", { fact: op.factDieuKien, op: op.op });
      }
    }
    for (const cap of spec.factLoaiTru ?? []) {
      // Nhanh chon loai tru: dung mot fact true (khong ghi ca hai nhanh,
      // khong bo trang ca hai khi text bat chon mot).
      if (cap.filter((f) => facts[f] === true).length !== 1) {
        return chan("FACT_LOAI_TRU_LECH", { cap: [...cap] });
      }
    }
    kiemNguoiSnapshot(input.actor, "actor");
    const targets = input.targets ?? {};
    if (!laObjectSach(targets)) return chan("TARGETS_RAC");
    for (const [role, p] of Object.entries(targets)) kiemNguoiSnapshot(p, `targets.${role}`);
    if (input.players !== undefined) {
      if (!Array.isArray(input.players)) return chan("PLAYERS_RAC");
      input.players.forEach((p, i) => kiemNguoiSnapshot(p, `players.${i}`));
    }
    if (input.daDung !== undefined && !laObjectSach(input.daDung)) {
      return chan("DA_DUNG_RAC");
    }
    // Ke hoach kho policy kiem neo tuong/phia/cuc tri/gioi han/prompt/canCtx.
    const plan = planPhe2(r.key, {
      actor: input.actor, targets, players: input.players,
      luaChonNguoiChoi: input.luaChonNguoiChoi,
      daDung: input.daDung, facts,
    });
    if (!plan.ok) return chan(plan.code, { chiTiet: plan });
    // State: sach, id duy nhat, actor + moi vai deu co mat va song.
    if (!laObjectSach(input.state) || !Array.isArray(input.state.players)
      || input.state.players.some((p) => !laObjectSach(p) || !normId(p.id))) {
      return chan("STATE_RAC");
    }
    const ids = input.state.players.map((p) => normId(p.id));
    if (new Set(ids).size !== ids.length) return chan("STATE_TRUNG_ID");
    // Toan state phai nhat quan, ke nguoi khong lien quan: truong so da co
    // ma rac/am/hp>maxHp thi chan, khong mang state hong qua ban sao.
    for (const p of input.state.players) {
      if (p.alive !== true && p.alive !== false) return chan("STATE_ALIVE_RAC", { playerId: normId(p.id) });
      for (const f of ["hp", "maxHp", "handCount", "handBlueCount", "handRedCount", "handTramCount"]) {
        if (p[f] !== undefined
          && (typeof p[f] !== "number" || !Number.isFinite(p[f]) || p[f] < 0)) {
          return chan("STATE_TRUONG_SO_RAC", { playerId: normId(p.id), truong: f });
        }
      }
      if (p.hp !== undefined && p.maxHp !== undefined && p.hp > p.maxHp) {
        return chan("STATE_MAU_LECH", { playerId: normId(p.id) });
      }
    }
    const actorId = normId(input.actor.id);
    const roleTargetId = new Map(plan.vaiTro.map((v) => [v.role, v.targetId]));
    for (const id of [actorId, ...roleTargetId.values()]) {
      const p = input.state.players.find((x) => normId(x.id) === id);
      if (!p) return chan("NGUOI_KHONG_TRONG_STATE", { playerId: id });
      if (p.alive !== true) return chan("NGUOI_DA_CHET_TRONG_STATE", { playerId: id });
    }
    // So GOC tu plan theo ten; thieu/trung -> chan, khong parse chuoi.
    // Policy cu tra dich=goc*2,5 cho TAN_CONG: bo qua dich, chi dung goc
    // (phan so goc); dich lech ca goc lan goc*2,5 -> chan thang lech.
    const soCuaOp = spec.ops.map((op) => {
      if (op.soTen === null) return null;
      const khop = plan.so.filter((s) => s.ten === op.soTen);
      if (khop.length !== 1 || !Number.isFinite(khop[0].goc) || khop[0].goc < 0) {
        throw new Chan("SO_SPEC_KHONG_KHOP_PLAN", { op: op.op, soTen: op.soTen });
      }
      const x = khop[0];
      const dichHopLe = x.loai === "TAN_CONG"
        ? (x.dich === x.goc || x.dich === x.goc * 2.5)
        : x.dich === x.goc;
      if (!dichHopLe) {
        throw new Chan("SO_THANG_LECH_SO_GOC", { op: op.op, soTen: op.soTen });
      }
      return x.goc;
    });
    const stateMoi = structuredClone(input.state);
    const nhatKy = spec.ops.map((op, i) =>
      (op.factDieuKien && facts[op.factDieuKien] === false)
        ? { op: op.op, role: op.role, so: soCuaOp[i], boQua: true,
            factDieuKien: op.factDieuKien }
        : apOp(stateMoi, r.key, actorId, roleTargetId, op, soCuaOp[i]));
    return dongBangSau({
      quyetDinh: "DA_THI_HANH_TREN_BAN_SAO", code: "DAT",
      handlerKey: r.key, skill: r.skill,
      thiHanhHieuUng: true, dotBien: false, // chi ban sao; goc nguyen
      stateMoi, nhatKy,
      soDaDung: plan.so.map((x) => ({ ...x, dich: x.goc, heSo: 1,
        thangPhan: "SO_GOC_KHONG_NHAN_2_5" })), khoaChongTrung: [r.key, actorId,
        ...plan.vaiTro.map((v) => `${v.role}=${v.targetId}`)].join("|"),
    });
  } catch (e) {
    if (e instanceof Chan) return chan(e.code, e.extra);
    // Fail-closed ca loi bat ngo (clone/state doc): khong nem ra engine.
    return chan("LOI_NOI_BO_FAIL_CLOSED", { loi: String(e?.message ?? e).slice(0, 120) });
  }
}
