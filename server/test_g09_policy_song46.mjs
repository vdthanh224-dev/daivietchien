// G09 tang toc lan01 — probe descriptor/policy song 46 (co tat, fail-closed).
import assert from "node:assert/strict";
import { HANDLER200_REGISTRY, handler200Summary } from "./functions/game-engine/src/handler200.js";
import { descriptorSummaryG09 } from "./functions/game-engine/src/descriptorPolicyG09.js";
import {
  DESCRIPTOR46_G09, summarySong46G09, kiemDescriptor46G09,
  configureSong46G09, song46ConfigSummaryG09, tienKiemSong46G09,
} from "./functions/game-engine/src/policySong46G09.js";

let groups = 0;
const group = (name, fn) => { fn(); groups++; console.log(`PASS ${name}`); };
const keys = (nhom) => DESCRIPTOR46_G09.filter((d) => d.nhom === nhom).map((d) => d.key);

// 1. Kiem ke that 46: phan loai phe/loai/slot/trigger, khong thieu nguon.
group("kiem-ke-46", () => {
  const s = summarySong46G09();
  assert.equal(s.tong, 46); assert.equal(s.thieuNguon, 0);
  assert.equal(s.khoaDuyNhat, 46);
  assert.deepEqual({ ...s.theoPhe }, { HB: 43, TL: 3 });
  assert.deepEqual({ ...s.theoSlot }, { 1: 23, 2: 23 });
  assert.deepEqual({ ...s.theoNhom }, {
    LEGACY_SAN_SANG_CHUAN_HOA: 20, TEXT_CHUA_HANDLER: 13,
    LECH_NHAN_CHO_PHAN: 5, SIDE_CHUA_RO_CHO_PHAN: 5,
    PHE2_PHAM_VI_CHUA_CHOT: 3,
  });
  assert.equal(s.sanSangChuanHoa, 33);
  assert.equal(s.nghenPhan, 13);
  assert.equal(s.conLaiSauSongStaging, 13);
  assert.equal(s.thiHanhHieuUng, 0);
  assert.equal(Object.values(s.theoTrigger).reduce((a, b) => a + b, 0), 46);
  assert.deepEqual(keys("LECH_NHAN_CHO_PHAN").sort(), [
    "CT0010_BACH_VIET", "CT0010_CHAN_TINH", "CT0010_CO_LOA",
    "CT0010_DAN_THAN", "CT0010_LONG_NGONG",
  ]);
  assert.deepEqual(keys("SIDE_CHUA_RO_CHO_PHAN").sort(), [
    "CT0010_BO_CAI", "CT0010_HAT_MON", "CT0010_NOI_NGHIEP",
    "CT0010_TRONG_DONG", "CT0010_TRUNG_VUONG",
  ]);
  assert.deepEqual(keys("PHE2_PHAM_VI_CHUA_CHOT").sort(), [
    "CT0010_CHUA_TRINH_DAU", "CT0010_LE_NHAC_TRIEU", "CT0010_THAI_TONG_THINH",
  ]);
  for (const d of DESCRIPTOR46_G09) {
    assert.equal(d.thiHanhHieuUng, false);
    assert.ok(d.slot === 1 || d.slot === 2);
    assert.equal(kiemDescriptor46G09({ ...d }).ok, true, d.key);
    assert.ok(Object.isFrozen(d));
  }
});

// 2. Registry goc khong doi: van 46 chua policy / 150 chua hieu ung / 0 san sang.
group("registry-goc-nguyen", () => {
  const h = handler200Summary();
  assert.equal(h.heroes, 100); assert.equal(h.skills, 200);
  assert.equal(h.slot3, 0); assert.equal(h.chuaPolicy, 46);
  assert.equal(h.chuaHieuUngEngine, 150); assert.equal(h.lechNhanChoPhan, 5);
  const d = descriptorSummaryG09();
  assert.equal(d.policySanSang, 154); assert.equal(d.sanSangTienKiem, 0);
  assert.equal(HANDLER200_REGISTRY.length, 200);
});

// 3. Mac dinh TAT + allowlist RONG: 46/46 nhuong legacy.
group("co-tat-nhuong-legacy", () => {
  assert.deepEqual({ ...song46ConfigSummaryG09(), allowlist: [...song46ConfigSummaryG09().allowlist] },
    { enabled: false, allowlist: [] });
  for (const d of DESCRIPTOR46_G09) {
    const r = tienKiemSong46G09({ key: d.key, actorHeroCode: d.heroCode });
    assert.equal(r.ketQua, "NHUONG_LEGACY", d.key);
  }
});

// 4. Bat trong test + allowlist du 46 + serverContext: 46/46 chan dung ma.
group("bat-chan-fail-closed-46", () => {
  configureSong46G09({ enabled: true, skills: DESCRIPTOR46_G09.map((d) => d.key) });
  const dem = {};
  for (const d of DESCRIPTOR46_G09) {
    const r = tienKiemSong46G09({
      key: d.key, actorHeroCode: d.heroCode,
      descriptor: { ...d }, serverContext: { nguon: "engine" },
    });
    assert.equal(r.ketQua, "CHAN_FAIL_CLOSED", d.key);
    assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
    dem[r.code] = (dem[r.code] ?? 0) + 1;
  }
  assert.deepEqual(dem, {
    CHUA_GHI_GOI_POLICY_SONG46: 33, CHO_PHAN_NHAN_SONG46: 5,
    CHO_PHAN_SIDE_SONG46: 5, CHO_PHAN_PHAM_VI_PHE2_SONG46: 3,
  });
  // Thieu serverContext / descriptor gia / sai neo.
  const d0 = DESCRIPTOR46_G09[0];
  assert.equal(tienKiemSong46G09({ key: d0.key, actorHeroCode: d0.heroCode }).code,
    "THIEU_SERVER_CONTEXT_SONG46");
  assert.equal(tienKiemSong46G09({
    key: d0.key, actorHeroCode: d0.heroCode,
    descriptor: { ...d0, sanSangChuanHoa: !d0.sanSangChuanHoa },
    serverContext: { nguon: "engine" },
  }).code, "DESCRIPTOR46_LECH_REGISTRY");
  assert.equal(tienKiemSong46G09({
    key: d0.key, actorHeroCode: "HERO_999", serverContext: { nguon: "engine" },
  }).ketQua, "NHUONG_LEGACY");
});

// 5. Mutation descriptor: truong la/so tiem, tu thi hanh, prototype, thieu truong.
group("mutation-descriptor", () => {
  const d = { ...DESCRIPTOR46_G09.find((x) => x.sanSangChuanHoa) };
  const cases = [
    [{ ...d, soSatThuong: 999 }, "DESCRIPTOR46_TRUONG_LA"],
    [{ ...d, thiHanhHieuUng: true }, "DESCRIPTOR46_TU_THI_HANH"],
    [{ ...d, nghenPhan: true }, "DESCRIPTOR46_LECH_REGISTRY"],
    [{ ...d, side: "dich" === d.side ? "ban-than" : "dich" }, "DESCRIPTOR46_LECH_REGISTRY"],
    [{ ...d, key: "CT0010_KHOA_GIA" }, "DESCRIPTOR46_KHOA_LA"],
    [Object.assign(Object.create({ x: 1 }), d), "DESCRIPTOR46_SAI_PROTOTYPE"],
  ];
  const thieu = { ...d }; delete thieu.side;
  cases.push([thieu, "DESCRIPTOR46_THIEU_TRUONG"]);
  for (const [input, code] of cases) {
    const r = kiemDescriptor46G09(input);
    assert.equal(r.ok, false); assert.equal(r.code, code);
  }
});

// 6. Allowlist loc khoa la/prototype/ngoai 46; reset ve TAT/rong cuoi test.
group("allowlist-loc-va-reset", () => {
  const c = configureSong46G09({
    enabled: true,
    skills: ["CT0010_DIET_YEU", "KHOA_LA", "__proto__", "constructor", "DD47_TO_LICH"],
  });
  assert.deepEqual([...c.allowlist], ["CT0010_DIET_YEU"]);
  configureSong46G09({ enabled: false, skills: [] });
  const end = song46ConfigSummaryG09();
  assert.equal(end.enabled, false); assert.deepEqual([...end.allowlist], []);
});

console.log(`PASS ${groups} nhom — song46: san sang chuan hoa 33, nghen phan 13, thi hanh 0`);
