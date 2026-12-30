// G09 lan09 goi-tiep2: descriptor/policy fail-closed (staging, co TAT).
// Co chi bat TRONG tien trinh test; mac dinh/ket thuc van TAT/allowlist rong.
// Khong thi hanh hieu ung, khong doi so, khong mo allowlist that.
import assert from "node:assert/strict";
import { initGame, handleUseSkill } from "./functions/game-engine/src/gameEngine.js";
import {
  HANDLER200_REGISTRY as R, handler200Summary, configureHandler200,
  handler200ConfigSummary,
} from "./functions/game-engine/src/handler200.js";
import {
  DESCRIPTOR200_G09 as D, descriptorSummaryG09, kiemDescriptorG09,
  configureDescriptorG09, descriptorConfigSummaryG09,
  tienKiemDescriptorG09, findDescriptorG09, HIEU_UNG_DA_THI_CONG_G09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
let n = 0; const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const base = (d, extra = {}) => ({ skillId: d.key, actorHeroCode: d.heroCode, ...extra });

// 1. Descriptor khop registry 100/200/2 slot, dem that 46/150/50/5, san sang 0
const s = descriptorSummaryG09(); const h = handler200Summary();
assert.deepEqual([s.tong, s.khoaDuyNhat, s.tuong, s.slot1, s.slot2, s.slot3],
  [200, 200, 100, 100, 100, 0]);
assert.equal(s.chuaPolicy, 46); assert.equal(s.chuaPolicy, h.chuaPolicy);
assert.equal(s.chuaHieuUngEngine, 150);
assert.equal(s.chuaHieuUngEngine, h.chuaHieuUngEngine);
assert.equal(s.keHoachHieuUngPhe2, 50); assert.equal(s.lechNhan, 5);
assert.equal(s.policySanSang, 154); assert.equal(s.hieuUngSanSang, 0);
assert.equal(s.sanSangTienKiem, 0); assert.equal(s.thiHanhHieuUng, 0);
assert.deepEqual([...HIEU_UNG_DA_THI_CONG_G09], []);
assert.deepEqual(s.theoTrangThai,
  { CHO_PHAN_NHAN: 5, CHUA_POLICY_CHUAN: 41, CHUA_HIEU_UNG_ENGINE: 154 });
for (const d of D) {
  const r = R.find((x) => x.key === d.key);
  assert.equal(d.heroCode, r.heroCode, d.key);
  assert.equal(d.slot, r.slot, d.key);
  assert.equal(d.policyTrangThai, r.policyTrangThai, d.key);
  assert.equal(d.hieuUngTrangThai, r.hieuUngTrangThai, d.key);
  assert.equal(kiemDescriptorG09(d).ok, true, d.key);
  assert.ok(Object.isFrozen(d), d.key);
}
console.log("   summary =", JSON.stringify(s));
ok("descriptor 200/200 khop registry, 46 chua policy/150 chua hieu ung/50 ke hoach/5 lech nhan, san sang 0, thi hanh 0");

// 2. Mac dinh co descriptor + handler200 deu TAT/rong -> nhuong legacy het
configureDescriptorG09(); configureHandler200();
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
for (const d of D) {
  assert.equal(tienKiemDescriptorG09(base(d)).quyetDinh, "NHUONG_LEGACY", d.key);
}
ok("mac dinh co TAT/allowlist rong: 200/200 nhuong legacy, handler200 nguyen ven");

// 3. Bat co+allowlist tat ca (chi trong test), neo dung -> 200/200 CHAN co ma
configureDescriptorG09({ enabled: true, skills: D.map((d) => d.key) });
const codes = {}; let qua = [];
for (const d of D) {
  const out = tienKiemDescriptorG09(base(d, { serverContext: true }));
  codes[out.code ?? out.quyetDinh] = (codes[out.code ?? out.quyetDinh] || 0) + 1;
  if (out.quyetDinh !== "CHAN_FAIL_CLOSED") qua.push(d.key);
  assert.equal(out.thiHanhHieuUng, false, d.key);
}
assert.deepEqual(qua, []);
assert.deepEqual(codes, {
  CHO_PHAN_NHAN_TIEN_KIEM: 5,
  CHUA_CO_POLICY_CHUAN_DESCRIPTOR: 41,
  CHUA_THI_CONG_HIEU_UNG_DESCRIPTOR: 154,
});
console.log("   codes200 =", JSON.stringify(codes));
ok("bat co trong test + serverContext: 200/200 chan fail-closed dung ma (5+41+154), 0 qua, 0 thi hanh");

// 4. Neo sai/mat skill/khoa la/prototype -> nhuong legacy, khong gan sai
const mau = D[0];
for (const inp of [
  { ...base(mau), actorHeroCode: "HERO_9999" },
  { ...base(mau), actorLost: true },
  { skillId: "CT0010_KHOA_LA", actorHeroCode: mau.heroCode },
  { skillId: "constructor", actorHeroCode: mau.heroCode },
  { skillId: "__proto__", actorHeroCode: mau.heroCode },
  null, "rac", [1],
]) assert.equal(tienKiemDescriptorG09(inp).quyetDinh, "NHUONG_LEGACY");
configureDescriptorG09({ enabled: true, skills: ["constructor", "__proto__", "LA"] });
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: true, allowlist: [] });
ok("neo sai/mat skill/khoa la/prototype -> nhuong legacy; allowlist loc khoa la");

// 5. Mutation descriptor: tu nang trang thai/them truong so/doi slot/tu thi hanh
configureDescriptorG09({ enabled: true, skills: D.map((d) => d.key) });
const chua = D.find((d) => d.trangThai === "CHUA_POLICY_CHUAN");
const mutations = [
  [{ ...chua, policyTrangThai: "POLICY_PHE4" }, "DESCRIPTOR_LECH_REGISTRY"],
  [{ ...chua, hieuUngTrangThai: "DA_THI_CONG_ENGINE" }, "DESCRIPTOR_LECH_REGISTRY"],
  [{ ...chua, lechNhan: true }, "DESCRIPTOR_LECH_REGISTRY"],
  [{ ...chua, satThuong: 9999 }, "DESCRIPTOR_TRUONG_LA"],
  [{ ...chua, __proto__: { x: 1 } }, "DESCRIPTOR_SAI_PROTOTYPE"],
  [Object.assign(Object.create(null), chua, { constructor: 1 }), "DESCRIPTOR_TRUONG_LA"],
  [{ ...chua, slot: 3 }, "DESCRIPTOR_SAI_SLOT"],
  [{ ...chua, heroCode: "HERO_9999" }, "DESCRIPTOR_SAI_TUONG"],
  [{ ...chua, policySanSang: true }, "DESCRIPTOR_SAI_CO_SAN_SANG"],
  [{ ...chua, trangThai: "SAN_SANG_TIEN_KIEM" }, "DESCRIPTOR_SAI_TRANG_THAI"],
  [{ ...chua, thiHanhHieuUng: true }, "DESCRIPTOR_TU_THI_HANH"],
  [{ ...chua, schema: 2 }, "DESCRIPTOR_SAI_SCHEMA"],
];
for (const [d, code] of mutations) {
  assert.equal(kiemDescriptorG09(d).code, code, code);
  const out = tienKiemDescriptorG09(base(chua, { descriptor: d, serverContext: true }));
  assert.equal(out.quyetDinh, "CHAN_FAIL_CLOSED", code);
  assert.equal(out.code, code, code);
}
const thieu = { ...chua }; delete thieu.targetCode;
assert.equal(kiemDescriptorG09(thieu).code, "DESCRIPTOR_THIEU_TRUONG");
assert.equal(kiemDescriptorG09(null).code, "DESCRIPTOR_KHONG_PHAI_OBJECT");
assert.equal(kiemDescriptorG09([chua]).code, "DESCRIPTOR_KHONG_PHAI_OBJECT");
// Descriptor hop le nhung khac khoa voi skillId -> chan khong khop
const khac = D.find((d) => d.key !== chua.key);
assert.equal(tienKiemDescriptorG09(base(chua, { descriptor: khac })).code,
  "DESCRIPTOR_KHONG_KHOP_KHOA");
ok(`mutation ${mutations.length + 4} ca descriptor gia mao/bi sua deu chan dung ma`);

// 6. Client tu khai serverContext/descriptor san sang khong mo duoc khoa nao:
// ke ca khoa policy san sang nhat (phe2 ke hoach) van chan chua hieu ung.
const keHoach = D.find((d) => d.hieuUngTrangThai === "KE_HOACH_HIEU_UNG_PHE2"
  && d.policySanSang);
assert.ok(keHoach);
for (const extra of [{}, { serverContext: true }, { serverContext: "true" },
  { descriptor: keHoach, serverContext: true }]) {
  const out = tienKiemDescriptorG09(base(keHoach, extra));
  assert.equal(out.code, "CHUA_THI_CONG_HIEU_UNG_DESCRIPTOR");
}
assert.equal(findDescriptorG09(" ct0010_bach_viet ")?.trangThai, "CHO_PHAN_NHAN");
assert.equal(findDescriptorG09("constructor"), null);
ok("ke hoach phe2 + serverContext tu khai van chan chua hieu ung; tra khoa chuan hoa, prototype null");

// 7. Moc engine that: co descriptor TAT -> legacy nguyen ven; bat trong
// test -> chan fail-closed truoc dot bien, ke ca client tiem descriptor/
// serverContext/phe2Ctx qua extraData (engine tuoc, khong truyen vao).
{
  const ids = ["HERO_1", "HERO_2", "HERO_9", "HERO_3",
    "HERO_4", "HERO_14", "HERO_15", "HERO_16"];
  const s = initGame("g09-descriptor", ids.map((heroId, i) => (
    { seat: i + 1, heroId, isAI: i > 0 })), "quoc_chien");
  s.phase = "PLAY"; s.turnSeat = 1;
  const fp = () => JSON.stringify({ hp: s.players.map((p) => p.hp),
    hand: s.players.map((p) => p.hand?.length),
    hist: s.actionHistory?.length, phase: s.phase });
  const before = fp();
  configureDescriptorG09(); configureHandler200();
  const legacy = handleUseSkill(s, 1, "CT0010_LAY_NO", 1, null, {});
  assert.equal(legacy.code, undefined); assert.ok(legacy.error);
  assert.equal(fp(), before);
  configureDescriptorG09({ enabled: true, skills: ["CT0010_LAY_NO"] });
  const blocked = handleUseSkill(s, 1, "CT0010_LAY_NO", 1, null, {
    serverContext: true, phe2Ctx: { gia: true },
    descriptor: { ...findDescriptorG09("CT0010_LAY_NO"),
      policyTrangThai: "POLICY_CHUAN_DD202", trangThai: "SAN_SANG_TIEN_KIEM",
      policySanSang: true, hieuUngSanSang: true },
  });
  assert.equal(blocked.code, "CHUA_CO_POLICY_CHUAN_DESCRIPTOR");
  assert.equal(blocked.handlerKey, "CT0010_LAY_NO");
  assert.equal(fp(), before); // chan truoc moi dot bien
  configureDescriptorG09();
  const after = handleUseSkill(s, 1, "CT0010_LAY_NO", 1, null, {});
  assert.equal(after.code, undefined); assert.ok(after.error);
  assert.equal(fp(), before);
}
ok("moc engine: co TAT legacy nguyen ven, bat trong test chan fail-closed khong dot bien, tiem context/descriptor vo hieu");

// 8. Tat co lai, xac nhan trang thai cuoi TAT/rong ca hai cong
configureDescriptorG09(); configureHandler200();
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
ok("ket thuc test co descriptor + handler200 TAT/allowlist rong (khong mo co that)");
console.log(`G09-DESCRIPTOR-RESULT PASS ${n} nhom`);
