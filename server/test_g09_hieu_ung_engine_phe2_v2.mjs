// Test lan13B G09 executor kho phe2 v2 — node test_g09_hieu_ung_engine_phe2_v2.mjs
// Co mac dinh TAT, allowlist RONG, thi hanh that 0/200. Bat chi trong test
// tren ban sao state. Khong doi thang TAN_CONG: khoa co TAN_CONG/lo giu chan.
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
    hp: 50, maxHp: 200, handCount: 3, handBlueCount: 2, handRedCount: 2 })) };
  const facts = Object.fromEntries(r.canCtx.map((f) => [f, true]));
  const spec = SPEC_NGUYEN_TU_PHE2_G09[r.key];
  if (spec?.factBatBuoc) facts[spec.factBatBuoc] = true;
  for (const op of spec?.ops ?? []) {
    if (op.factDieuKien) facts[op.factDieuKien] = true;
  }
  Object.assign(facts, factThem);
  return { skillId: r.key, serverContext: true, actor, targets, players,
    luaChonNguoiChoi: true, daDung: { luot: 0, vong: 0, tran: 0 }, facts, state };
}
const trongState = (kq, id) => kq.stateMoi.players.find((p) => p.id === id);
const chay = (key, factThem) => thiHanhHieuUngPhe2G09(
  ctxHopLe(findPolicyPhe2(key), factThem));

// 1. Phan loai: spec 21 sach / 26 mot phan cho op-lo-thang / 3 pham vi chan
const kiem = kiemHieuUngPhe2G09();
ok(kiem.ok, `kiem loi: ${kiem.loi}`);
const t = tongKetHieuUngPhe2G09();
console.log("SUMMARY", JSON.stringify(t));
console.log("SPEC21", KHOA_THI_HANH_PHE2_G09.join(","));
ok(t.tong === 50 && t.tuong === 25 && t.slot1 === 25 && t.slot2 === 25 && t.slot3 === 0, "25x2");
ok(t.thiHanhNguyenTuDuoc === 21 && t.keHoachKhoChoOp === 26 && t.chanFailClosed === 3, "21+26+3=50");
ok(t.sanSangKeHoach === 47 && t.thiHanhHieuUngThat === 0, "47 ke hoach, thi hanh that 0");
for (const key of KHOA_THI_HANH_PHE2_G09) {
  const r = findPolicyPhe2(key);
  ok(!r.lo.length && !r.so.some((s) => s.loai === "TAN_CONG"), `spec sach:${key}`);
}
const motPhan = BANG_HIEU_UNG_PHE2_G09.filter((x) => x.trangThai === "KE_HOACH_KHO_CHO_OP");
ok(motPhan.every((x) => x.chan.length >= 2), "26 mot phan deu co ly do chan cu the");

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

// 4. Bat + allowlist 47 trong test: 21 DAT tren ban sao, 26 chan ca khoa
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
ok(dat === 21 && chan === 26, "21 dat + 26 chan");

// 5. Mau cu the so dich tu policy (khong parse chuoi buoc, khong thang TAN_CONG)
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

console.log(`PASS ${n} assert — spec 21/50, mot phan 26, cho phan 3, co TAT/rong cuoi test`);
