// G09 song dau: executor giao dich + descriptor 150, co TAT mac dinh.
import assert from "node:assert/strict";
import {
  OP_SONG1_G09, DESCRIPTOR_HIEU_UNG_SONG1_G09, phanLoai150G09,
  configureExecutorG09, executorConfigSummaryG09,
  kiemDescriptorHieuUngG09, chayBuocG09, thiHanhExecutorG09,
} from "./functions/game-engine/src/executorG09.js";
import { HANDLER200_REGISTRY, handler200Summary }
  from "./functions/game-engine/src/handler200.js";
import { descriptorSummaryG09 }
  from "./functions/game-engine/src/descriptorPolicyG09.js";

let n = 0;
const ok = (msg) => { n += 1; console.log(`ok ${n} - ${msg}`); };
const clone = (v) => structuredClone(v);

// 1. Dem that 150 + phan loai, khong tuyen du 200
const s = handler200Summary();
assert.equal(s.heroes, 100); assert.equal(s.skills, 200);
assert.equal(s.slot1, 100); assert.equal(s.slot2, 100); assert.equal(s.slot3, 0);
assert.equal(s.chuaPolicy, 46); assert.equal(s.chuaHieuUngEngine, 150);
const pl = phanLoai150G09();
assert.equal(pl.tongChuaThiCong, 150); assert.equal(pl.khoaDuyNhat, 150);
assert.equal(pl.slot3, 0); assert.equal(pl.chuaPolicy, 43);
assert.equal(pl.policySanSang, 107); assert.equal(pl.lechNhan, 5);
assert.equal(Object.values(pl.theoPhe).reduce((a, b) => a + b, 0), 150);
assert.equal(Object.values(pl.theoTrigger).reduce((a, b) => a + b, 0), 150);
assert.equal(pl.descriptorSong1SanSang, 0);
assert.equal(pl.conLaiSauSong1, 150);
assert.deepEqual({ ...DESCRIPTOR_HIEU_UNG_SONG1_G09 }, {});
assert.equal(descriptorSummaryG09().sanSangTienKiem, 0);
console.log("PHAN-LOAI-150", JSON.stringify(pl));
ok("dem 100/200/46/150, phan loai 150 khop, descriptor that song1=0, san sang 0/200");

// 2. Co mac dinh tat: 200/200 nhuong legacy, state nguyen ven
assert.deepEqual(executorConfigSummaryG09(), { enabled: false, allowlist: [] });
const stateMau = () => ({
  players: [
    { id: "p1", hp: 300, maxHp: 400, isAlive: true, hand: [{ id: "c1" }], soldiersTemp: 0 },
    { id: "p2", hp: 200, maxHp: 400, isAlive: true, hand: [], soldiersTemp: 5 },
  ],
  _deck: [{ id: "d1" }, { id: "d2" }, { id: "d3" }],
  _discard: [], deckCount: 3,
});
for (const r of HANDLER200_REGISTRY) {
  const st = stateMau();
  const out = thiHanhExecutorG09({ skillId: r.key, actorHeroCode: r.heroCode,
    actorId: "p1", state: st, serverContext: true });
  assert.equal(out.quyetDinh, "NHUONG_LEGACY", r.key);
  assert.equal(out.thiHanhHieuUng, false, r.key);
  assert.deepEqual(st, stateMau(), r.key);
}
ok("co tat: 200/200 NHUONG_LEGACY, 0 thi hanh, state khong doi");

// 3. Bat co trong test + allowlist + neo dung: 200/200 chan co ma
// (5 lech nhan + 41 chua policy ngoai lech + 154 chua descriptor song1)
configureExecutorG09({ enabled: true,
  skills: HANDLER200_REGISTRY.map((r) => r.key) });
const codes = {};
for (const r of HANDLER200_REGISTRY) {
  const st = stateMau();
  const out = thiHanhExecutorG09({ skillId: r.key, actorHeroCode: r.heroCode,
    actorId: "p1", state: st, serverContext: true,
    dichTheoVai: {}, relationTheoVai: {} });
  assert.equal(out.quyetDinh, "CHAN_FAIL_CLOSED", r.key);
  assert.equal(out.thiHanhHieuUng, false, r.key);
  assert.deepEqual(st, stateMau(), r.key);
  codes[out.code] = (codes[out.code] ?? 0) + 1;
}
assert.deepEqual(codes, { CHO_PHAN_NHAN_TIEN_KIEM: 5,
  CHUA_CO_POLICY_CHUAN_EXECUTOR: 41,
  CHUA_CO_DESCRIPTOR_HIEU_UNG_SONG1: 154 });
console.log("CODES-200", JSON.stringify(codes));
ok("bat co test: 200/200 chan dung ma 5+41+154, 0 thi hanh that");

// 4. Neo sai/mat skill/khoa la/thieu serverContext
const mau = HANDLER200_REGISTRY.find((r) => r.policyTrangThai !== "CHUA_CO_POLICY_CHUAN" && !r.lechNhan);
assert.equal(thiHanhExecutorG09({ skillId: mau.key, actorHeroCode: "HERO_999",
  state: stateMau(), serverContext: true }).quyetDinh, "NHUONG_LEGACY");
assert.equal(thiHanhExecutorG09({ skillId: mau.key, actorHeroCode: mau.heroCode,
  actorLost: true, state: stateMau(), serverContext: true }).quyetDinh, "NHUONG_LEGACY");
assert.equal(thiHanhExecutorG09({ skillId: "__proto__",
  state: stateMau() }).quyetDinh, "NHUONG_LEGACY");
assert.equal(thiHanhExecutorG09({ skillId: mau.key, actorHeroCode: mau.heroCode,
  state: stateMau(), serverContext: false }).code, "THIEU_SERVER_CONTEXT_EXECUTOR");
// descriptor gia mao tu nang trang thai bi chan truoc executor
const gia = { schema: 1, key: mau.key, heroCode: mau.heroCode,
  factionCode: mau.factionCode, slot: mau.slot, triggerCode: mau.triggerCode,
  targetCode: mau.targetCode, policyTrangThai: mau.policyTrangThai,
  hieuUngTrangThai: "DA_THI_CONG", lechNhan: false, policySanSang: true,
  hieuUngSanSang: true, trangThai: "SAN_SANG_TIEN_KIEM", thiHanhHieuUng: false };
assert.equal(thiHanhExecutorG09({ skillId: mau.key, actorHeroCode: mau.heroCode,
  state: stateMau(), serverContext: true, descriptor: gia }).code,
  "DESCRIPTOR_LECH_REGISTRY");
configureExecutorG09({ enabled: false, skills: [] });
assert.deepEqual(executorConfigSummaryG09(), { enabled: false, allowlist: [] });
ok("neo sai/mat skill/khoa la nhuong legacy; thieu serverContext + descriptor gia mao chan; tat lai co");

// 5. Executor nguyen thuy tren descriptor tong hop (khong gan ky nang that):
// rut bai + hoi mau tran + sat thuong + them binh + bo bai, giao dich sach
assert.deepEqual([...OP_SONG1_G09],
  ["RUT_BAI", "HOI_MAU", "GAY_SAT_THUONG", "BO_BAI_TREN_TAY", "THEM_BINH_LINH"]);
const descTongHop = { schema: 1, key: mau.key,
  vaiTro: [{ vai: "ban-than", phia: "ban-than" }, { vai: "dich", phia: "dich" }],
  buoc: [
    { op: "RUT_BAI", vai: "ban-than", so: 2 },
    { op: "HOI_MAU", vai: "ban-than", so: 150 },
    { op: "GAY_SAT_THUONG", vai: "dich", so: 50 },
    { op: "THEM_BINH_LINH", vai: "ban-than", so: 10 },
    { op: "BO_BAI_TREN_TAY", vai: "ban-than", cardIds: ["c1"] },
  ] };
assert.equal(kiemDescriptorHieuUngG09(descTongHop).ok, true);
const st0 = stateMau();
const out = chayBuocG09({ descriptor: descTongHop, actorId: "p1", state: st0,
  dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } });
assert.equal(out.quyetDinh, "DA_THI_HANH_BUOC");
assert.deepEqual(st0, stateMau()); // goc nguyen ven
const [a, b] = out.state.players;
assert.deepEqual(a.hand.map((c) => c.id), ["d3", "d2"]);
assert.equal(a.hp, 400); // tran maxHp
assert.equal(b.hp, 150);
assert.equal(a.soldiersTemp, 10);
assert.deepEqual(out.state._discard.map((c) => c.id), ["c1"]);
assert.equal(out.state.deckCount, 1);
assert.equal(out.suKien.length, 5);
ok("5 op nguyen thuy chay dung tren ban sao, state goc khong doi, hoi mau co tran");

// 6. Giao dich huy toan bo khi buoc sau hong; sai phia/thieu dich/chet chan
const hongGiua = clone(descTongHop);
hongGiua.buoc.push({ op: "BO_BAI_TREN_TAY", vai: "dich", cardIds: ["khong-co"] });
const st1 = stateMau();
const outHong = chayBuocG09({ descriptor: hongGiua, actorId: "p1", state: st1,
  dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } });
assert.equal(outHong.code, "EXECUTOR_BAI_KHONG_TREN_TAY");
assert.deepEqual(st1, stateMau());
assert.equal(outHong.state, st1);
const saiPhia = chayBuocG09({ descriptor: descTongHop, actorId: "p1",
  state: stateMau(), dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dong-minh-khac" } });
assert.equal(saiPhia.code, "EXECUTOR_SAI_PHIA");
const thieuQuanHe = chayBuocG09({ descriptor: descTongHop, actorId: "p1",
  state: stateMau(), dichTheoVai: { "ban-than": "p1", dich: "p2" } });
assert.equal(thieuQuanHe.code, "EXECUTOR_SAI_PHIA"); // Vuong Trieu an vai: khong doan
const stChet = stateMau(); stChet.players[1].hp = 0;
assert.equal(chayBuocG09({ descriptor: descTongHop, actorId: "p1", state: stChet,
  dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } }).code,
  "EXECUTOR_DICH_DA_CHET");
const thieuBai = clone(descTongHop); thieuBai.buoc = [{ op: "RUT_BAI", vai: "ban-than", so: 99 }];
assert.equal(chayBuocG09({ descriptor: thieuBai, actorId: "p1", state: stateMau(),
  dichTheoVai: { "ban-than": "p1", dich: "p2" },
  relationTheoVai: { "ban-than": "ban-than", dich: "dich" } }).code,
  "EXECUTOR_THIEU_BAI");
ok("loi giua chung huy giao dich; sai phia/thieu quan he/dich chet/thieu bai chan co ma");

// 7. Mutation descriptor: truong la/so tiem/op la/prototype/so rac
const mutations = [
  [{ ...descTongHop, soTuyChinh: 999 }, "HIEU_UNG_TRUONG_LA"],
  [{ ...descTongHop, schema: 2 }, "HIEU_UNG_SAI_SCHEMA"],
  [{ ...descTongHop, key: "CT0010_KHONG_CO" }, "HIEU_UNG_KHOA_LA"],
  [{ ...descTongHop, buoc: [{ op: "TUY_Y", vai: "dich", so: 1 }] }, "HIEU_UNG_OP_LA"],
  [{ ...descTongHop, buoc: [{ op: "HOI_MAU", vai: "dich", so: Infinity }] }, "HIEU_UNG_SO_SAI"],
  [{ ...descTongHop, buoc: [{ op: "HOI_MAU", vai: "dich", so: -5 }] }, "HIEU_UNG_SO_SAI"],
  [{ ...descTongHop, buoc: [{ op: "RUT_BAI", vai: "dich", so: 1.5 }] }, "HIEU_UNG_SO_SAI"],
  [{ ...descTongHop, buoc: [{ op: "HOI_MAU", vai: "vai-la", so: 1 }] }, "HIEU_UNG_BUOC_VAI_LA"],
  [{ ...descTongHop, buoc: [{ op: "HOI_MAU", vai: "dich", so: 1, soClient: 9 }] }, "HIEU_UNG_BUOC_TRUONG_LA"],
  [{ ...descTongHop, vaiTro: [{ vai: "dich", phia: "chua-chot" }] }, "HIEU_UNG_PHIA_SAI"],
  [Object.assign(Object.create({ polluted: 1 }), descTongHop), "HIEU_UNG_KHONG_PHAI_OBJECT"],
];
for (const [d, code] of mutations) {
  assert.equal(kiemDescriptorHieuUngG09(d).code, code, code);
}
assert.equal({}.polluted, undefined);
ok(`mutation ${mutations.length} ca descriptor gia mao/so tiem/op la/prototype chan dung ma`);

console.log(`G09-EXECUTOR-RESULT PASS ${n} nhom`);
