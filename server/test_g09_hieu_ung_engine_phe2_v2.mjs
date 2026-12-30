// Test lan03 tang-toc24 G09 executor kho phe2 so goc.
// Co mac dinh TAT, allowlist RONG, thi hanh that 0/200. Bat chi trong test
// tren ban sao state. TAN_CONG thuan thang mo 9 khoa ghi-cho SO GOC text
// (khong x2,5), giam giu nguyen; khoa co lo/pham vi giu chan ca khoa.
import assert from "node:assert/strict";
import { REGISTRY_PHE2, findPolicyPhe2 } from "./functions/game-engine/src/policy_phe2.js";
import { SONG_EXECUTOR_PHE2_G09, NGOAI_SONG_CHO_PHAN_PHE2_G09 }
  from "./functions/game-engine/src/executorPhe2G09.js";
import {
  BANG_HIEU_UNG_PHE2_G09, KHOA_THI_HANH_PHE2_G09, SPEC_NGUYEN_TU_PHE2_G09,
  configureHieuUngPhe2G09, hieuUngPhe2ConfigSummaryG09,
  tongKetHieuUngPhe2G09, kiemHieuUngPhe2G09, thiHanhHieuUngPhe2G09,
} from "./functions/game-engine/src/hieuUngEnginePhe2G09.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const nguoi = (id, team) => ({ id, team, alive: true, mau: 50, soBaiTrenTay: 3,
  soBinhLinh: 2, kcTuActor: 2, coVuKhi: true });
function ctxHopLe(r, factThem = {}) {
  const actor = { ...nguoi("A", 1), heroCode: r.heroCode };
  const dongMinh = [nguoi("B1", 1), nguoi("B2", 1), nguoi("B3", 1)];
  const dich = [nguoi("C1", 2), nguoi("C2", 2), nguoi("C3", 2)];
  let iB = 0, iC = 0; const targets = {};
  for (const v of r.vaiTro) {
    targets[v.role] =
      v.side === "ban-than" ? actor
      : v.side === "dich" ? dich[iC++ % dich.length]
      : v.side === "dong-minh-khac" || v.side === "dong-minh-hoac-ban-than"
        ? dongMinh[iB++ % dongMinh.length]
      : (iC < dich.length ? dich[iC++] : dongMinh[iB++ % dongMinh.length]);
  }
  const players = [actor, ...dongMinh, ...dich];
  const state = { players: players.map((p) => ({ id: p.id, alive: true,
    hp: 50, maxHp: 200, handCount: 3, handBlueCount: 2, handRedCount: 2,
    handTramCount: 2 })) };
  const facts = Object.fromEntries(r.canCtx.map((f) => [f, true]));
  const spec = SPEC_NGUYEN_TU_PHE2_G09[r.key];
  if (spec?.factBatBuoc) facts[spec.factBatBuoc] = true;
  for (const op of spec?.ops ?? []) {
    if (op.factDieuKien) facts[op.factDieuKien] = true;
  }
  for (const cap of spec?.factLoaiTru ?? []) {
    facts[cap[0]] = true; facts[cap[1]] = false;
  }
  Object.assign(facts, factThem);
  return { skillId: r.key, serverContext: true, actor, targets, players,
    luaChonNguoiChoi: true, daDung: { luot: 0, vong: 0, tran: 0 }, facts, state };
}
const trongState = (kq, id) => kq.stateMoi.players.find((p) => p.id === id);
const chay = (key, factThem) => thiHanhHieuUngPhe2G09(
  ctxHopLe(findPolicyPhe2(key), factThem));

// 1. Phan loai: spec 30 sach (21 cu + 9 TAN_CONG thuan) / 17 lo / 3 pham vi
const kiem = kiemHieuUngPhe2G09();
ok(kiem.ok, `kiem loi: ${kiem.loi}`);
const t = tongKetHieuUngPhe2G09();
console.log("SUMMARY", JSON.stringify(t));
console.log("SPEC30", KHOA_THI_HANH_PHE2_G09.join(","));
ok(t.tong === 50 && t.tuong === 25 && t.slot1 === 25 && t.slot2 === 25 && t.slot3 === 0, "25x2");
ok(t.thiHanhNguyenTuDuoc === 30 && t.keHoachKhoChoOp === 17 && t.chanFailClosed === 3, "30+17+3=50");
ok(t.khoaTanCongThuanDaMo === 9 && t.choOpCoTanCongThang === 0 && t.choOpCoLo === 17, "mo 9 thuan, 17 lo giu chan");
ok(t.sanSangKeHoach === 47 && t.thiHanhHieuUngThat === 0, "47 ke hoach, thi hanh that 0");
let specTanCong = 0;
for (const key of KHOA_THI_HANH_PHE2_G09) {
  const r = findPolicyPhe2(key);
  ok(!r.lo.length, `spec khong lo:${key}`);
  if (r.so.some((x) => x.loai === "TAN_CONG")) specTanCong++;
}
ok(specTanCong === 9, "9 khoa spec co TAN_CONG thuan");
const motPhan = BANG_HIEU_UNG_PHE2_G09.filter((x) => x.trangThai === "KE_HOACH_KHO_CHO_OP");
ok(motPhan.length === 17 && motPhan.every((x) =>
  x.chan.includes("CO_LO_CHUA_CHOT")
  && !x.chan.some((c) => c.includes("TAN_CONG") || c.includes("LEGACY"))),
  "17 con lai chan vi lo, khong con ma thang");

// 2. Mac dinh TAT/rong: 50/50 nhuong legacy, state nguyen
assert.deepEqual(hieuUngPhe2ConfigSummaryG09(), { enabled: false, allowlist: [] }); n++;
for (const r of REGISTRY_PHE2) {
  const ctx = ctxHopLe(r); const truoc = JSON.stringify(ctx.state);
  const kq = thiHanhHieuUngPhe2G09(ctx);
  ok(kq.quyetDinh === "NHUONG_LEGACY" && !kq.thiHanhHieuUng && !kq.dotBien
    && kq.stateMoi === null && JSON.stringify(ctx.state) === truoc, `tat:${r.key}`);
}

// 3. Bat + allowlist rong: 47 nhuong, 3 cho phan chan ro; allowlist loc rac
configureHieuUngPhe2G09({ enabled: true, skills: [] });
for (const key of SONG_EXECUTOR_PHE2_G09) {
  ok(chay(key).quyetDinh === "NHUONG_LEGACY", `rong:${key}`);
}
for (const x of NGOAI_SONG_CHO_PHAN_PHE2_G09) {
  const kq = chay(x.key);
  ok(kq.quyetDinh === "CHAN_FAIL_CLOSED" && kq.code === "CHO_PHAN_PHAM_VI_PHE2", `cho-phan:${x.key}`);
}
ok(configureHieuUngPhe2G09({ enabled: true,
  skills: [...NGOAI_SONG_CHO_PHAN_PHE2_G09.map((x) => x.key), "KHOA_LA", "__proto__"] })
  .allowlist.length === 0, "allowlist loc cho-phan/la/proto");
for (const rac of ["true", 1, "on", {}]) {
  ok(configureHieuUngPhe2G09({ enabled: rac, skills: KHOA_THI_HANH_PHE2_G09 }).enabled === false,
    `enabled rac tat:${String(rac)}`);
}

// 4. Bat + allowlist 47 trong test: 30 DAT tren ban sao, 17 chan ca khoa
configureHieuUngPhe2G09({ enabled: true, skills: SONG_EXECUTOR_PHE2_G09 });
let dat = 0, chan = 0;
for (const key of SONG_EXECUTOR_PHE2_G09) {
  const ctx = ctxHopLe(findPolicyPhe2(key)); const truoc = JSON.stringify(ctx);
  const kq = thiHanhHieuUngPhe2G09(ctx);
  ok(JSON.stringify(ctx) === truoc && !kq.dotBien, `goc nguyen:${key}`);
  if (KHOA_THI_HANH_PHE2_G09.includes(key)) {
    ok(kq.quyetDinh === "DA_THI_HANH_TREN_BAN_SAO" && kq.thiHanhHieuUng, `dat:${key}:${kq.code}`);
    ok(Object.isFrozen(kq.stateMoi) && Object.isFrozen(kq.stateMoi.players[0]), `dong bang:${key}`);
    dat++;
  } else {
    ok(kq.quyetDinh === "CHAN_FAIL_CLOSED" && kq.code === "OP_CHUA_THI_CONG_DU"
      && !kq.thiHanhHieuUng && kq.stateMoi === null, `mot-phan chan:${key}:${kq.code}`);
    chan++;
  }
}
ok(dat === 30 && chan === 17, "30 dat + 17 chan");

// 5. Mau cu the so GOC tu policy (khong parse chuoi, TAN_CONG khong x2,5)
{
  const kq = chay("DD47_RUONG_TICH_CAY"); // bo 1, hoi 70, la Do rut 1
  ok(trongState(kq, "A").handCount === 3, "ruong tich: bo1 rut1 tay 3->3");
  ok(trongState(kq, "B1").hp === 120, "ruong tich hoi 70: 50->120");
  const kq2 = chay("DD47_RUONG_TICH_CAY", { laBoLaDo: false });
  ok(trongState(kq2, "A").handCount === 2
    && kq2.nhatKy.some((x) => x.boQua && x.op === "rut-la"), "nhanh false bo qua co ghi");
}
{
  const kq = chay("CT0010_THOAI_VI_TRUYEN");
  ok(trongState(kq, "A").handCount === 0 && trongState(kq, "B1").handCount === 6,
    "thoai vi dua toan bo bai tay 3");
  ok(trongState(kq, "A").hp === 150, "thoai vi hoi 100");
  assert.deepEqual(trongState(kq, "B1").hieuUngCho,
    [{ loai: "thong-cong", giaTri: 20, han: "het-tran", nguon: "CT0010_THOAI_VI_TRUYEN" }]); n++;
}
{
  const kq = chay("CT0010_NHU_NGUYET_PHONG");
  const a = trongState(kq, "A");
  ok(a.handCount === 2 && a.handRedCount === 1, "nhu nguyet bo la Do");
  ok(trongState(kq, "B1").hieuUngCho[0].loai === "giam-sat-thuong"
    && trongState(kq, "B1").hieuUngCho[0].giaTri === 70, "giam 70 ghi cho engine");
  ok(trongState(kq, "B1").hp === 50, "giam khong tu tru/hoi mau o lop kho");
}
{
  const dung = chay("CT0010_TRANG_TRINH_SAM");
  ok(trongState(dung, "A").handCount === 4, "doan dung rut 1");
  const sai = chay("CT0010_TRANG_TRINH_SAM", { doanDungLoaiLaDau: false });
  ok(sai.quyetDinh === "DA_THI_HANH_TREN_BAN_SAO"
    && trongState(sai, "A").handCount === 3
    && sai.nhatKy.every((x) => x.boQua), "doan sai khong hieu ung");
}
{
  const kq = chay("CT0010_NAM_TRIEU_BENH");
  ok(trongState(kq, "A").hp === 80, "nam trieu hoi 30");
  ok(trongState(kq, "A").hieuUngCho.some((x) => x.loai === "mau-vao-tran-phan-tram-toi-da"
    && x.giaTri === 82), "82% vao tran ghi cho, khong tu dat mau");
}
{
  const kq = chay("DD47_HAI_TRIEU_HAU");
  ok(trongState(kq, "C1").hp === 50, "hai trieu khong hoi ngay");
  ok(trongState(kq, "C1").hieuUngCho[0].giaTri === 40, "hoi 40 treo dau luot sau");
}

// 5b. Chín khóa TAN_CONG thuần: ghi-chờ đúng số gốc text, máu địch nguyên,
//     giảm phẳng giữ nguyên; nhánh loại trừ chỉ ghi một nhánh.
{
  const cho = (kq, id, loai) => trongState(kq, id).hieuUngCho
    ?.find((x) => x.loai === loai);
  let kq = chay("CT0010_BACH_DANG_TRAN"); // bo1, giam50, la Den dich mat30
  ok(trongState(kq, "A").handCount === 2
    && cho(kq, "A", "giam-sat-thuong").giaTri === 50
    && cho(kq, "C1", "mat-mau-them").giaTri === 30
    && trongState(kq, "C1").hp === 50, "bach dang giam50 + mat30 goc (khong 75)");
  kq = chay("CT0010_BACH_DANG_TRAN", { laBoLaDen: false });
  ok(!cho(kq, "C1", "mat-mau-them"), "bach dang la khong Den: khong mat mau");
  kq = chay("CT0010_CHIEM_THANH_PHAT"); // bo la Tram, gay60
  ok(trongState(kq, "A").handCount === 2
    && trongState(kq, "A").handTramCount === 1
    && cho(kq, "C1", "gay-sat-thuong").giaTri === 60
    && trongState(kq, "C1").hp === 50, "chiem thanh gay60 goc (khong 150)");
  kq = chay("CT0010_CHIEM_THANH_PHAT",
    { dichKhongBoTrangBi: false, dichBoTrangBi: true });
  ok(cho(kq, "C1", "gay-sat-thuong").giaTri === 30
    && trongState(kq, "C1").hieuUngCho.length === 1,
    "chiem thanh dich bo trang bi con30, mot nhanh");
  kq = chay("CT0010_NGU_GIA_NAM"); // chon bo trang bi
  ok(cho(kq, "C1", "bo-trang-bi").giaTri === 1
    && !cho(kq, "C1", "mat-mau-them"), "ngu gia nhanh bo trang bi");
  kq = chay("CT0010_NGU_GIA_NAM",
    { mucTieuChonBoTrangBi: false, mucTieuChonMatMau: true });
  ok(cho(kq, "C1", "mat-mau-them").giaTri === 40
    && trongState(kq, "C1").hp === 50, "ngu gia mat40 goc (khong 100)");
  kq = chay("CT0010_HONG_DUC_LUAT");
  ok(cho(kq, "C1", "khong-dung-qua-so-la").giaTri === 2
    && cho(kq, "C1", "la-thu-ba-bi-huy-va-mat-mau").giaTri === 30,
    "hong duc tran2 la + la thu ba mat30 goc");
  kq = chay("CT0010_SAM_SON_THE");
  ok(cho(kq, "A", "tram-gay-them").giaTri === 30
    && cho(kq, "A", "tri-cong").giaTri === 10, "sam son tram+30/Tri+10 goc");
  kq = chay("CT0010_DUONG_KINH_GIU");
  ok(cho(kq, "C1", "linh-phan-gay-sat-thuong").giaTri === 30
    && trongState(kq, "C1").hp === 50, "duong kinh linh phan30 goc");
  kq = chay("CT0010_NAM_VIET_VUONG");
  ok(cho(kq, "C1", "tram-gay-them").giaTri === 20
    && trongState(kq, "A").handCount === 4, "nam viet tram+20 goc, rut1");
  kq = chay("DD47_HOA_LU_KE");
  ok(cho(kq, "C1", "nhan-thay-sat-thuong").giaTri === 50
    && cho(kq, "C2", "phan-gay-sat-thuong").giaTri === 50
    && trongState(kq, "C2").hp === 50, "hoa lu nhan50/phan50 goc (khong 125)");
  kq = chay("CT0010_DINH_SU_QUAN");
  ok(trongState(kq, "A").handCount === 2
    && cho(kq, "C1", "huy-trang-bi").giaTri === 1
    && cho(kq, "C1", "mat-mau").giaTri === 30, "dinh su huy trang bi + mat30 goc");
  ok(kq.soDaDung.every((x) => x.dich === x.goc && x.heSo === 1),
    "soDaDung dich=goc heSo1");
  // Khóa TAN_CONG kèm lỗ / phạm vi vẫn chặn, không mở theo thang.
  for (const key of ["CT0010_THANH_HOA_CAN", "CT0010_UNG_THIEN_BAO",
    "DD47_PHO_MA_LY"]) {
    const r = chay(key);
    ok(r.quyetDinh === "CHAN_FAIL_CLOSED" && r.code === "OP_CHUA_THI_CONG_DU"
      && r.lyDo.includes("CO_LO_CHUA_CHOT"), `tan-cong kem lo chan:${key}`);
  }
  ok(chay("CT0010_LE_NHAC_TRIEU").code === "CHO_PHAN_PHAM_VI_PHE2",
    "le nhac pham vi chan du co TAN_CONG");
  // Nhánh loại trừ lệch (cả hai/không nhánh) + thiếu lá Trảm: chặn nguyên tử.
  ok(chay("CT0010_CHIEM_THANH_PHAT", { dichBoTrangBi: true }).code
    === "FACT_LOAI_TRU_LECH", "loai tru ca hai true chan");
  ok(chay("CT0010_NGU_GIA_NAM", { mucTieuChonBoTrangBi: false }).code
    === "FACT_LOAI_TRU_LECH", "loai tru khong nhanh chan");
  const ctxTram = ctxHopLe(findPolicyPhe2("CT0010_CHIEM_THANH_PHAT"));
  ctxTram.state.players[0].handTramCount = 0;
  const truocTram = JSON.stringify(ctxTram.state);
  const kqTram = thiHanhHieuUngPhe2G09(ctxTram);
  ok(kqTram.code === "KHONG_DU_LA_TRAM_DE_BO"
    && JSON.stringify(ctxTram.state) === truocTram, "thieu la Tram huy nguyen tu");
}

// 6. Fail-closed: thieu fact nhanh / fact rac / truong la / so client tiem
{
  const ctx = ctxHopLe(findPolicyPhe2("DD47_RUONG_TICH_CAY"));
  delete ctx.facts.laBoLaDo;
  ok(thiHanhHieuUngPhe2G09(ctx).code === "THIEU_FACT_DIEU_KIEN", "thieu fact nhanh chan");
  const ctx2 = ctxHopLe(findPolicyPhe2("DD47_RUONG_TICH_CAY"), { laBoLaDo: "true" });
  ok(thiHanhHieuUngPhe2G09(ctx2).code === "THIEU_FACT_DIEU_KIEN", "fact nhanh rac chan");
  const ctx3 = ctxHopLe(findPolicyPhe2("DD47_RUONG_TICH_CAY"));
  ctx3.facts.soClientTiem = 999;
  ok(thiHanhHieuUngPhe2G09(ctx3).code === "FACTS_TRUONG_LA", "fact la chan");
  const ctx4 = ctxHopLe(findPolicyPhe2("CT0010_NHU_NGUYET_PHONG"));
  ctx4.state.players[0].handRedCount = 0;
  const truoc = JSON.stringify(ctx4.state);
  const kq = thiHanhHieuUngPhe2G09(ctx4);
  ok(kq.code === "KHONG_DU_LA_DO_DE_BO" && JSON.stringify(ctx4.state) === truoc,
    "thieu la Do huy nguyen tu");
  const ctx5 = ctxHopLe(findPolicyPhe2("CT0010_BACH_VAN_AM"));
  ctx5.state.players[3].hp = 999; // nguoi khong lien quan hp>maxHp
  ok(thiHanhHieuUngPhe2G09(ctx5).code === "STATE_MAU_LECH", "state lech chan toan cuc");
}

// 7. Fuzz dot bien 5000 ca (seed co dinh): khong nem, khong dot bien goc,
//    dat chi khi khoa spec + ctx sach; 3 cho phan khong bao gio dat.
let seed = 0x13B2026;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const chon = (a) => a[Math.floor(rnd() * a.length)];
let fDat = 0, fChan = 0, fNhuong = 0;
for (let i = 0; i < 5000; i++) {
  const r = chon(REGISTRY_PHE2);
  const ctx = ctxHopLe(r);
  const soDot = Math.floor(rnd() * 3);
  for (let j = 0; j < soDot; j++) {
    switch (Math.floor(rnd() * 8)) {
      case 0: ctx.facts = chon([null, [], {}, { rac: true }]); break;
      case 1: ctx.serverContext = chon([false, "true", 1, null]); break;
      case 2: ctx.truongLa = 1; break;
      case 3: ctx.state.players[0].hp = chon([NaN, -1, 9999, "50"]); break;
      case 4: ctx.state.players.push({ ...ctx.state.players[0] }); break;
      case 5: ctx.skillId = chon([r.key, r.legacyKey, "KHOA_LA", "__proto__", null]); break;
      case 6: ctx.actor = { ...ctx.actor, heroCode: "HERO_LA" }; break;
      case 7: if (ctx.facts && typeof ctx.facts === "object") for (const k of Object.keys(ctx.facts)) {
        if (rnd() < 0.5) ctx.facts[k] = chon([false, "true", 0, null]);
      } break;
    }
  }
  configureHieuUngPhe2G09(chon([
    { enabled: false, skills: SONG_EXECUTOR_PHE2_G09 },
    { enabled: true, skills: [] },
    { enabled: true, skills: SONG_EXECUTOR_PHE2_G09 },
    { enabled: "true", skills: SONG_EXECUTOR_PHE2_G09 },
  ]));
  const truoc = JSON.stringify(ctx, (k, v) => (typeof v === "number" && Number.isNaN(v) ? "NaN" : v));
  const kq = thiHanhHieuUngPhe2G09(ctx);
  const sau = JSON.stringify(ctx, (k, v) => (typeof v === "number" && Number.isNaN(v) ? "NaN" : v));
  ok(truoc === sau && !kq.dotBien, `fuzz goc nguyen:${i}`);
  if (kq.quyetDinh === "DA_THI_HANH_TREN_BAN_SAO") {
    fDat++;
    ok(KHOA_THI_HANH_PHE2_G09.includes(kq.handlerKey), `fuzz dat dung spec:${i}`);
  } else if (kq.quyetDinh === "CHAN_FAIL_CLOSED") fChan++;
  else fNhuong++;
}
console.log(`FUZZ 5000 dat=${fDat} chan=${fChan} nhuong=${fNhuong}`);
ok(fDat > 0 && fChan > 0 && fNhuong > 0, "fuzz co du 3 nhanh");

// 8. Rollback: tat co -> nhuong ngay; cuoi test TAT/rong
configureHieuUngPhe2G09({ enabled: false, skills: [] });
ok(chay("DD47_RUONG_TICH_CAY").quyetDinh === "NHUONG_LEGACY", "rollback tat nhuong");
assert.deepEqual(hieuUngPhe2ConfigSummaryG09(), { enabled: false, allowlist: [] }); n++;

console.log(`PASS ${n} assert — spec 30/50 (9 TAN_CONG thuan so goc), lo 17, cho phan 3, co TAT/rong cuoi test`);
