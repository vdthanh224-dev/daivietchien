// G09 tang-toc lan02: executor sat thuong/hoi/giam/Tram, co TAT mac dinh.
import assert from "node:assert/strict";
import {
  OP_SAT_THUONG_G09, DESCRIPTOR_SAT_THUONG_G09, phanLoaiSatThuong150G09,
  configureExecutorSatThuongG09, executorSatThuongConfigSummaryG09,
  tinhSoSatThuongG09, quaGiamTriG09, kiemDescriptorSatThuongG09,
  chayBuocSatThuongG09, thiHanhExecutorSatThuongG09,
} from "./functions/game-engine/src/executorSatThuongG09.js";
import { HANDLER200_REGISTRY, handler200Summary }
  from "./functions/game-engine/src/handler200.js";

let n = 0;
const ok = (msg) => { n += 1; console.log(`ok ${n} - ${msg}`); };
const clone = (v) => structuredClone(v);

// 1. Dem that + phu co che 57/150, descriptor that 0, con lai that 150
const s = handler200Summary();
assert.equal(s.heroes, 100); assert.equal(s.skills, 200);
assert.equal(s.slot3, 0); assert.equal(s.chuaPolicy, 46);
assert.equal(s.chuaHieuUngEngine, 150);
const pl = phanLoaiSatThuong150G09();
console.log("PHAN-LOAI-SAT-THUONG-150", JSON.stringify(pl));
assert.equal(pl.tongChuaThiCong, 150); assert.equal(pl.slot3, 0);
assert.equal(pl.chuaPolicy, 43); assert.equal(pl.lechNhan, 5);
assert.equal(pl.policySanSangKhongLech, 107);
assert.deepEqual(pl.khoaTheoLoai, { TAN_CONG: 29, GIAM: 17, HOI: 16 });
assert.equal(pl.phuCoChe, 57);
assert.equal(pl.khoaPhuCoChe.length, 57);
assert.equal(new Set(pl.khoaPhuCoChe).size, 57);
assert.equal(pl.phuTrongPolicySanSang, 57);
assert.equal(pl.chuaCoSoHoNay, 93);
assert.equal(pl.descriptorThatSanSang, 0);
assert.equal(pl.conLaiThat, 150);
assert.deepEqual({ ...DESCRIPTOR_SAT_THUONG_G09 }, {});
ok("dem 150, phu co che so chuan TAN_CONG29/GIAM17/HOI16 = 57/150, descriptor that 0, con lai that 150");

// 2. Luat thang phan 06:17: TAN_CONG ky nang moi nguon + giam/hoi giu nguyen x1; x2,5 chi op TRAM
assert.deepEqual(tinhSoSatThuongG09({ soGoc: 80, loai: "TAN_CONG", nguon: "VO" }),
  { ok: true, heSo: 1, soDich: 80, daNhanThang: true }); // ky nang nguon VO khong phai Tram
for (const loai of ["GIAM", "HOI", "KHAC", "TU_THANG"]) {
  const t = tinhSoSatThuongG09({ soGoc: 50, loai, nguon: "PHANG" });
  assert.equal(t.heSo, 1, loai); assert.equal(t.soDich, 50, loai);
}
// Giam sat thuong nguon VO cung khong nhan 2,5
assert.equal(tinhSoSatThuongG09({ soGoc: 50, loai: "GIAM", nguon: "VO" }).soDich, 50);
// Tan cong moi nguon giu nguyen theo phan 06:17
for (const nguon of ["PHANG", "TRI", "CHINH", "THONG", "LINH", "CONG_THUC"]) {
  const t = tinhSoSatThuongG09({ soGoc: 30, loai: "TAN_CONG", nguon });
  assert.equal(t.ok, true, nguon); assert.equal(t.soDich, 30, nguon);
}
// So da nhan thang (dich da phan): heSo ap 1, khong nhan chong 75 -> 187,5
assert.equal(tinhSoSatThuongG09(
  { soGoc: 75, loai: "TAN_CONG", nguon: "PHANG", daNhanThang: true }).soDich, 75);
assert.equal(tinhSoSatThuongG09(
  { soGoc: 200, loai: "TAN_CONG", nguon: "VO", daNhanThang: true }).soDich, 200);
// Rac/la fail-closed
assert.equal(tinhSoSatThuongG09({ soGoc: 1, loai: "LA", nguon: "VO" }).code, "LOAI_SO_LA");
assert.equal(tinhSoSatThuongG09({ soGoc: 1, loai: "GIAM", nguon: "LA" }).code, "NGUON_SO_LA");
assert.equal(tinhSoSatThuongG09({ soGoc: Infinity, loai: "GIAM", nguon: "VO" }).code, "SO_GOC_SAI");
assert.equal(tinhSoSatThuongG09({ soGoc: -5, loai: "GIAM", nguon: "VO" }).code, "SO_GOC_SAI");
assert.equal(tinhSoSatThuongG09(
  { soGoc: 5, loai: "GIAM", nguon: "VO", daNhanThang: "true" }).code, "DA_NHAN_THANG_RAC");
assert.equal(tinhSoSatThuongG09(
  { soGoc: 5, loai: "GIAM", nguon: "VO", soClient: 9 }).code, "SO_TRUONG_LA");
ok("phan 06:17 TAN_CONG moi nguon + GIAM/HOI/KHAC/TU_THANG x1; da nhan thang khong nhan chong");

// 3. Qua giam Tri dung cong thuc engine + san
assert.equal(quaGiamTriG09(200, 100, true), 100); // floor(200*100/200)
assert.equal(quaGiamTriG09(200, 0, true), 200);
assert.equal(quaGiamTriG09(15, 900, true), 10); // san Tram 10
assert.equal(quaGiamTriG09(15, 900, false), 1); // san sat thuong khac 1
assert.equal(quaGiamTriG09(200, undefined, true), null);
assert.equal(quaGiamTriG09(200, -1, true), null);
ok("giam Tri floor(so*100/(tri+100)), san Tram 10 / khac 1, thieu Tri chan");

// 4. Co tat mac dinh: 200/200 nhuong legacy, state nguyen ven
assert.deepEqual(executorSatThuongConfigSummaryG09(),
  { enabled: false, allowlist: [] });
const stateMau = () => ({
  players: [
    { id: "p1", hp: 300, maxHp: 400, isAlive: true, voLuc: 80, triLuc: 50 },
    { id: "p2", hp: 300, maxHp: 400, isAlive: true, voLuc: 70, triLuc: 100,
      giamSatThuongConLai: 30 },
  ],
});
for (const r of HANDLER200_REGISTRY) {
  const st = stateMau();
  const out = thiHanhExecutorSatThuongG09({ skillId: r.key,
    actorHeroCode: r.heroCode, actorId: "p1", state: st, serverContext: true });
  assert.equal(out.quyetDinh, "NHUONG_LEGACY", r.key);
  assert.equal(out.thiHanhHieuUng, false, r.key);
  assert.deepEqual(st, stateMau(), r.key);
}
ok("co tat allowlist rong: 200/200 NHUONG_LEGACY, 0 thi hanh");

// 5. Bat co trong test: 200/200 chan dung ma 5+41+154, 0 thi hanh that
configureExecutorSatThuongG09({ enabled: true,
  skills: HANDLER200_REGISTRY.map((r) => r.key) });
const codes = {};
for (const r of HANDLER200_REGISTRY) {
  const st = stateMau();
  const out = thiHanhExecutorSatThuongG09({ skillId: r.key,
    actorHeroCode: r.heroCode, actorId: "p1", state: st, serverContext: true });
  assert.equal(out.quyetDinh, "CHAN_FAIL_CLOSED", r.key);
  assert.deepEqual(st, stateMau(), r.key);
  codes[out.code] = (codes[out.code] ?? 0) + 1;
}
assert.deepEqual(codes, { CHO_PHAN_NHAN_TIEN_KIEM: 5,
  CHUA_CO_POLICY_CHUAN_SAT_THUONG: 41, CHUA_CO_DESCRIPTOR_SAT_THUONG: 154 });
console.log("CODES-200", JSON.stringify(codes));
const mau = HANDLER200_REGISTRY.find(
  (r) => r.policyTrangThai !== "CHUA_CO_POLICY_CHUAN" && !r.lechNhan);
assert.equal(thiHanhExecutorSatThuongG09({ skillId: mau.key,
  actorHeroCode: "HERO_999", state: stateMau(), serverContext: true,
}).quyetDinh, "NHUONG_LEGACY");
assert.equal(thiHanhExecutorSatThuongG09({ skillId: mau.key,
  actorHeroCode: mau.heroCode, actorLost: true, state: stateMau(),
  serverContext: true }).quyetDinh, "NHUONG_LEGACY");
assert.equal(thiHanhExecutorSatThuongG09({ skillId: "__proto__",
  state: stateMau() }).quyetDinh, "NHUONG_LEGACY");
assert.equal(thiHanhExecutorSatThuongG09({ skillId: mau.key,
  actorHeroCode: mau.heroCode, state: stateMau(), serverContext: false,
}).code, "THIEU_SERVER_CONTEXT_SAT_THUONG");
configureExecutorSatThuongG09({ enabled: false, skills: [] });
assert.deepEqual(executorSatThuongConfigSummaryG09(),
  { enabled: false, allowlist: [] });
ok("bat co test: 200/200 chan 5+41+154; neo sai/mat skill/khoa la nhuong; tat lai co");

// 6. 4 op tren descriptor tong hop (khong gan ky nang that), giao dich sach
assert.deepEqual([...OP_SAT_THUONG_G09],
  ["GAY_SAT_THUONG", "HOI_MAU", "GIAM_SAT_THUONG", "TRAM"]);
const desc = { schema: 1, key: mau.key,
  vaiTro: [{ vai: "ban-than", phia: "ban-than" }, { vai: "dich", phia: "dich" }],
  buoc: [
    { op: "GIAM_SAT_THUONG", vai: "ban-than", soGoc: 50, loai: "GIAM", nguon: "PHANG" },
    { op: "TRAM", vai: "dich" },
    { op: "HOI_MAU", vai: "ban-than", soGoc: 150, loai: "HOI", nguon: "PHANG" },
    { op: "GAY_SAT_THUONG", vai: "dich", soGoc: 40, loai: "TAN_CONG", nguon: "VO" },
  ] };
assert.equal(kiemDescriptorSatThuongG09(desc).ok, true);
const st0 = stateMau();
const out = chayBuocSatThuongG09({ descriptor: desc, actorId: "p1", state: st0,
  dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } });
assert.equal(out.quyetDinh, "DA_THI_HANH_BUOC", JSON.stringify(out));
assert.deepEqual(st0, stateMau()); // goc nguyen ven
const [a, b] = out.state.players;
assert.equal(a.giamSatThuongConLai, 50); // giam 50 giu nguyen, khong x2,5=125
// Tram: 2,5*80=200, qua Tri100 -> 100, be giam dich 30 tru -> vao mau 70
assert.equal(out.suKien[1].soTruocGiamTri, 200);
assert.equal(out.suKien[1].sauGiamTri, 100);
assert.equal(out.suKien[1].beGiamTru, 30);
assert.equal(b.giamSatThuongConLai, 0);
// Sat thuong ky nang nguon Vo giu 40, qua Tri100 -> 20 vao mau. Tong dich mat 70+20=90.
assert.equal(b.hp, 210);
assert.equal(a.hp, 400); // hoi 150 tran maxHp, heSo 1
ok("4 op dung: Tram 2,5xVo qua giam Tri + be giam, giam/hoi x1, giao dich tren ban sao");

// 7. Tram Diet Yeu Vo goc khong nhan; hap hoi; thieu Vo/Tri chan
const descDietYeu = clone(desc);
descDietYeu.buoc = [{ op: "TRAM", vai: "dich", kieuTram: "DIET_YEU" }];
const outDY = chayBuocSatThuongG09({ descriptor: descDietYeu, actorId: "p1",
  state: stateMau(), dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } });
// Vo goc 80 qua Tri100 -> 40, be 30 -> vao mau 10
assert.equal(outDY.suKien[0].heSo, 1);
assert.equal(outDY.suKien[0].soTruocGiamTri, 80);
assert.equal(outDY.state.players[1].hp, 290);
const stYeu = stateMau(); stYeu.players[1].hp = 20;
stYeu.players[1].giamSatThuongConLai = 0;
const descTram = clone(desc); descTram.buoc = [{ op: "TRAM", vai: "dich" }];
const outYeu = chayBuocSatThuongG09({ descriptor: descTram, actorId: "p1",
  state: stYeu, dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } });
assert.equal(outYeu.state.players[1].hp, 0);
assert.equal(outYeu.suKien[0].choXuLyHapHoi, true);
const stThieuVo = stateMau(); delete stThieuVo.players[0].voLuc;
assert.equal(chayBuocSatThuongG09({ descriptor: descTram, actorId: "p1",
  state: stThieuVo, dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } }).code,
  "SAT_THUONG_THIEU_VO_LUC"); // khong fallback 70
const stThieuTri = stateMau(); delete stThieuTri.players[1].triLuc;
assert.equal(chayBuocSatThuongG09({ descriptor: descTram, actorId: "p1",
  state: stThieuTri, dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } }).code,
  "SAT_THUONG_THIEU_TRI_LUC");
ok("Diet Yeu Vo goc x1; hap hoi phat co; thieu voLuc/triLuc chan, khong fallback");

// 8. Giao dich huy + sai phia/thieu quan he/dich chet/be giam rac
const hongGiua = clone(desc);
hongGiua.buoc.push({ op: "HOI_MAU", vai: "dich", soGoc: 10, loai: "HOI", nguon: "PHANG" });
const st1 = stateMau(); st1.players[1].hp = 0;
const outHong = chayBuocSatThuongG09({ descriptor: hongGiua, actorId: "p1",
  state: st1, dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } });
assert.equal(outHong.code, "SAT_THUONG_DICH_DA_CHET");
assert.equal(outHong.state, st1);
assert.equal(chayBuocSatThuongG09({ descriptor: desc, actorId: "p1",
  state: stateMau(), dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dong-minh-khac" } }).code,
  "SAT_THUONG_SAI_PHIA");
assert.equal(chayBuocSatThuongG09({ descriptor: desc, actorId: "p1",
  state: stateMau(), dichTheoVai: { "ban-than": "p1", dich: "p2" } }).code,
  "SAT_THUONG_SAI_PHIA"); // Vuong Trieu an vai: khong doan
const stBeRac = stateMau(); stBeRac.players[1].giamSatThuongConLai = -5;
assert.equal(chayBuocSatThuongG09({ descriptor: descTram, actorId: "p1",
  state: stBeRac, dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } }).code,
  "SAT_THUONG_BE_GIAM_HONG");
ok("loi huy giao dich; sai phia/thieu quan he/dich chet/be giam rac chan co ma");

// 9. Mutation descriptor
const mutations = [
  [{ ...desc, soTuyChinh: 999 }, "SAT_THUONG_TRUONG_LA"],
  [{ ...desc, schema: 2 }, "SAT_THUONG_SAI_SCHEMA"],
  [{ ...desc, key: "CT0010_KHONG_CO" }, "SAT_THUONG_KHOA_LA"],
  [{ ...desc, buoc: [{ op: "TUY_Y", vai: "dich" }] }, "SAT_THUONG_OP_LA"],
  [{ ...desc, buoc: [{ op: "TRAM", vai: "dich", soGoc: 999 }] }, "SAT_THUONG_BUOC_TRUONG_LA"],
  [{ ...desc, buoc: [{ op: "TRAM", vai: "dich", kieuTram: "LA" }] }, "SAT_THUONG_KIEU_TRAM_LA"],
  [{ ...desc, buoc: [{ op: "HOI_MAU", vai: "dich", soGoc: 10, loai: "TAN_CONG", nguon: "VO" }] }, "SAT_THUONG_LOAI_KHONG_KHOP_OP"],
  [{ ...desc, buoc: [{ op: "GIAM_SAT_THUONG", vai: "dich", soGoc: 10, loai: "TAN_CONG", nguon: "VO" }] }, "SAT_THUONG_LOAI_KHONG_KHOP_OP"],
  [{ ...desc, buoc: [{ op: "GAY_SAT_THUONG", vai: "dich", soGoc: 30, loai: "TAN_CONG", nguon: "LA" }] }, "NGUON_SO_LA"], // phan 06:17 PHANG giu nguyen hop le, nguon la van chan
  [{ ...desc, buoc: [{ op: "HOI_MAU", vai: "vai-la", soGoc: 1, loai: "HOI", nguon: "PHANG" }] }, "SAT_THUONG_BUOC_VAI_LA"],
  [Object.assign(Object.create({ polluted: 1 }), desc), "SAT_THUONG_KHONG_PHAI_OBJECT"],
];
for (const [d, code] of mutations) {
  assert.equal(kiemDescriptorSatThuongG09(d).code, code, code);
}
assert.equal({}.polluted, undefined);
ok(`mutation ${mutations.length} ca descriptor/so tiem/op la/prototype chan dung ma`);

console.log(`G09-EXECUTOR-SAT-THUONG-RESULT PASS ${n} nhom`);
