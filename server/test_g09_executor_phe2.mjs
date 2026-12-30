// Test lan12 G09 phe2 song lon — chay: node test_executor_phe2_g09.mjs
import assert from "node:assert/strict";
import { REGISTRY_PHE2, findPolicyPhe2 } from "./functions/game-engine/src/policy_phe2.js";
import {
  SONG_EXECUTOR_PHE2_G09, NGOAI_SONG_CHO_PHAN_PHE2_G09,
  configureExecutorPhe2G09, executorPhe2ConfigSummaryG09,
  executorPhe2SummaryG09, kiemExecutorPhe2G09, lapKeHoachPhe2G09,
} from "./functions/game-engine/src/executorPhe2G09.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Ban gia lap: moi nguoi bang nhau moi truong cuc tri -> hoa, ai trong pham vi cung dat.
const nguoi = (id, team) => ({ id, team, alive: true, mau: 50, soBaiTrenTay: 3,
  soBinhLinh: 2, kcTuActor: 2, coVuKhi: true });
function ctxHopLe(r) {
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
      : (iC < dich.length ? dich[iC++] : dongMinh[iB++ % dongMinh.length]); // toan-bo
  }
  return { skillId: r.key, serverContext: true, actor, targets,
    players: [actor, ...dongMinh, ...dich], luaChonNguoiChoi: true,
    daDung: { luot: 0, vong: 0, tran: 0 },
    facts: Object.fromEntries(r.canCtx.map((f) => [f, true])) };
}

// 1. Kiem tong + dem song
const kiem = kiemExecutorPhe2G09();
ok(kiem.ok, `kiem loi: ${kiem.loi}`);
const s = executorPhe2SummaryG09();
console.log("SUMMARY", JSON.stringify(s));
ok(s.tong === 50 && s.song === 47 && s.ngoaiSongChoPhan === 3, "50=47+3");
ok(s.slot3 === 0 && s.tuongSong === 25, "25 tuong, slot3=0");
ok(NGOAI_SONG_CHO_PHAN_PHE2_G09.map((x) => x.skill).sort().join("|")
  === ["Chúa Trịnh Đầu", "Lễ Nhạc Triều", "Thái Tông Thịnh"].sort().join("|"), "3 cho phan dung ten");

// 2. Mac dinh co TAT + allowlist RONG: 50/50 nhuong legacy, khong ke hoach
assert.deepEqual(executorPhe2ConfigSummaryG09(), { enabled: false, allowlist: [] }); n++;
for (const r of REGISTRY_PHE2) {
  const kq = lapKeHoachPhe2G09(ctxHopLe(r));
  ok(kq.quyetDinh === "NHUONG_LEGACY" && kq.keHoach === null && !kq.dotBien, `tat:${r.key}`);
}

// 3. Bat co nhung allowlist rong: song nhuong, 3 cho phan chan fail-closed
configureExecutorPhe2G09({ enabled: true, skills: [] });
for (const key of SONG_EXECUTOR_PHE2_G09)
  ok(lapKeHoachPhe2G09(ctxHopLe(findPolicyPhe2(key))).quyetDinh === "NHUONG_LEGACY", `rong:${key}`);
for (const x of NGOAI_SONG_CHO_PHAN_PHE2_G09) {
  const kq = lapKeHoachPhe2G09(ctxHopLe(findPolicyPhe2(x.key)));
  ok(kq.quyetDinh === "CHAN_FAIL_CLOSED" && kq.code === "CHO_PHAN_PHAM_VI_PHE2", `cho-phan:${x.key}`);
}

// 4. Allowlist khong nhan khoa ngoai song/la/prototype; alias legacy vao dung khoa
const cfg = configureExecutorPhe2G09({ enabled: true,
  skills: [...NGOAI_SONG_CHO_PHAN_PHE2_G09.map((x) => x.key), "KHOA_LA", "__proto__", "constructor"] });
ok(cfg.allowlist.length === 0, "allowlist loc ngoai song/la");
const legacy = REGISTRY_PHE2.find((r) => r.nhom === "A-legacy" && SONG_EXECUTOR_PHE2_G09.includes(r.key));
ok(configureExecutorPhe2G09({ enabled: true, skills: [legacy.legacyKey] })
  .allowlist.join() === legacy.key, "alias legacy -> khoa chuan");

// 5. Song lon: bat + allowlist 47 -> 47/47 ke hoach DAT, so da thang, khong dot bien
configureExecutorPhe2G09({ enabled: true, skills: SONG_EXECUTOR_PHE2_G09 });
let tongBuoc = 0, tongSo = 0;
for (const key of SONG_EXECUTOR_PHE2_G09) {
  const r = findPolicyPhe2(key); const ctx = ctxHopLe(r);
  const truoc = JSON.stringify(ctx);
  const kq = lapKeHoachPhe2G09(ctx);
  ok(kq.quyetDinh === "KE_HOACH_DAT" && kq.dryRun && !kq.thiHanhHieuUng && !kq.dotBien,
    `dat:${key}:${kq.code}`);
  ok(JSON.stringify(ctx) === truoc, `khong dot bien input:${key}`);
  ok(kq.keHoach.buoc.length === r.hieuUng.length && kq.keHoach.so.length === r.so.length, `buoc/so:${key}`);
  for (const [i, so] of kq.keHoach.so.entries())
    ok(so.dich === r.so[i].dich && so.daNhanThang === true, `thang:${key}:${so.ten}`);
  ok(kq.keHoach.khoaChongTrung.startsWith(`${key}|A|`), `chong trung:${key}`);
  tongBuoc += kq.keHoach.buoc.length; tongSo += kq.keHoach.so.length;
}
ok(tongBuoc === s.buocHieuUng && tongSo === s.soDaThang, "tong buoc/so khop summary");
console.log(`SONG_DAT 47/47 buoc=${tongBuoc} so=${tongSo}`);

// 6. Fail-closed khi da bat+allowlist: truong la/so client tiem, thieu server ctx,
//    neo tuong sai, actor chet, sai phia, thieu facts, vuot gioi han, chua chon prompt
const mau = findPolicyPhe2(SONG_EXECUTOR_PHE2_G09[0]);
const chan = (ctx, code) => { const kq = lapKeHoachPhe2G09(ctx);
  ok(kq.quyetDinh === "CHAN_FAIL_CLOSED" && (!code || kq.code === code), `${code}:${kq.code}`); };
chan({ ...ctxHopLe(mau), soTuyChinh: 9999 }, "INPUT_TRUONG_LA");
chan({ ...ctxHopLe(mau), context: { team: 2 } }, "INPUT_TRUONG_LA");
chan({ ...ctxHopLe(mau), serverContext: false }, "THIEU_SERVER_CONTEXT_EXECUTOR");
chan({ ...ctxHopLe(mau), actor: { ...ctxHopLe(mau).actor, heroCode: "HERO_LA" } }, "NEO_TUONG_SAI");
chan({ ...ctxHopLe(mau), actor: { ...ctxHopLe(mau).actor, alive: false } }, "ACTOR_DA_CHET");
const coPrompt = REGISTRY_PHE2.find((r) => r.hoiNguoiChoi && SONG_EXECUTOR_PHE2_G09.includes(r.key));
chan({ ...ctxHopLe(coPrompt), luaChonNguoiChoi: false }, "CHO_NGUOI_CHOI_CHON");
const coCtx = REGISTRY_PHE2.find((r) => r.canCtx.length && SONG_EXECUTOR_PHE2_G09.includes(r.key));
chan({ ...ctxHopLe(coCtx), facts: {} }, "THIEU_CAN_CU_CTX");
const coHan = REGISTRY_PHE2.find((r) => r.gioiHan && SONG_EXECUTOR_PHE2_G09.includes(r.key));
const khoaHan = Object.keys(coHan.gioiHan)[0];
chan({ ...ctxHopLe(coHan), daDung: { luot: 0, vong: 0, tran: 0, [khoaHan]: coHan.gioiHan[khoaHan] } },
  "VUOT_GIOI_HAN");
const coDich = REGISTRY_PHE2.find((r) => r.vaiTro.some((v) => v.side === "dich")
  && SONG_EXECUTOR_PHE2_G09.includes(r.key));
const ctxSaiPhia = ctxHopLe(coDich);
const roleDich = coDich.vaiTro.find((v) => v.side === "dich").role;
ctxSaiPhia.targets = { ...ctxSaiPhia.targets, [roleDich]: nguoi("B9", 1) };
chan(ctxSaiPhia, "SAI_PHIA_MUC_TIEU");
const coCuc = REGISTRY_PHE2.find((r) => r.cucTri && SONG_EXECUTOR_PHE2_G09.includes(r.key));
chan({ ...ctxHopLe(coCuc), players: [] }, "THIEU_DU_LIEU_CUC_TRI");

// 7. Tat lai (rollback): nhuong legacy ngay, allowlist giu nhung khong hieu luc
configureExecutorPhe2G09({ enabled: false, skills: SONG_EXECUTOR_PHE2_G09 });
for (const key of SONG_EXECUTOR_PHE2_G09)
  ok(lapKeHoachPhe2G09(ctxHopLe(findPolicyPhe2(key))).quyetDinh === "NHUONG_LEGACY", `rollback:${key}`);
configureExecutorPhe2G09({ enabled: false, skills: [] });
assert.deepEqual(executorPhe2ConfigSummaryG09(), { enabled: false, allowlist: [] }); n++;

console.log(`PASS ${n} assert`);
