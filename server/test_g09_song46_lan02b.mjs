// Lan 02B (thay lan loi 429) — audit bo sung G09 song46, staging only.
// Co mac dinh TAT, allowlist RONG, khong thi hanh, khong doi luat/can bang.
import assert from "node:assert/strict";
import { handler200Summary } from "./functions/game-engine/src/handler200.js";
import { descriptorSummaryG09 } from "./functions/game-engine/src/descriptorPolicyG09.js";
import {
  DESCRIPTOR46_G09, TRUONG_DESCRIPTOR46_G09, summarySong46G09,
  kiemDescriptor46G09, configureSong46G09, song46ConfigSummaryG09,
  tienKiemSong46G09,
} from "./functions/game-engine/src/policySong46G09.js";

let groups = 0;
const group = (name, fn) => { fn(); groups++; console.log(`PASS ${name}`); };
const NGHEN13 = [
  "CT0010_BACH_VIET", "CT0010_BO_CAI", "CT0010_CHAN_TINH",
  "CT0010_CHUA_TRINH_DAU", "CT0010_CO_LOA", "CT0010_DAN_THAN",
  "CT0010_HAT_MON", "CT0010_LE_NHAC_TRIEU", "CT0010_LONG_NGONG",
  "CT0010_NOI_NGHIEP", "CT0010_THAI_TONG_THINH", "CT0010_TRONG_DONG",
  "CT0010_TRUNG_VUONG",
];

group("so-san-sang-33-nghen-13", () => {
  const s = summarySong46G09();
  assert.equal(s.tong, 46); assert.equal(s.sanSangChuanHoa, 33);
  assert.equal(s.nghenPhan, 13); assert.equal(s.thieuNguon, 0);
  assert.deepEqual({ ...s.theoNhom }, {
    LEGACY_SAN_SANG_CHUAN_HOA: 20, TEXT_CHUA_HANDLER: 13,
    LECH_NHAN_CHO_PHAN: 5, SIDE_CHUA_RO_CHO_PHAN: 5,
    PHE2_PHAM_VI_CHUA_CHOT: 3,
  });
  assert.deepEqual(
    DESCRIPTOR46_G09.filter((d) => d.nghenPhan).map((d) => d.key).sort(),
    NGHEN13);
  // San sang = descriptor chuan hoa duoc, KHONG phai thi hanh/policy chuan.
  for (const d of DESCRIPTOR46_G09) {
    assert.equal(d.thiHanhHieuUng, false);
    assert.equal(d.sanSangChuanHoa, !d.nghenPhan);
    assert.deepEqual(Object.keys(d).sort(), [...TRUONG_DESCRIPTOR46_G09].sort());
    assert.ok(Object.isFrozen(d));
  }
});

group("registry-goc-khong-doi", () => {
  const h = handler200Summary();
  assert.equal(h.chuaPolicy, 46); assert.equal(h.chuaHieuUngEngine, 150);
  assert.equal(h.lechNhanChoPhan, 5); assert.equal(h.slot3, 0);
  const d = descriptorSummaryG09();
  assert.equal(d.sanSangTienKiem, 0); assert.equal(d.thiHanhHieuUng, 0);
});

group("co-tat-allowlist-rong-mac-dinh", () => {
  const c = song46ConfigSummaryG09();
  assert.equal(c.enabled, false); assert.deepEqual([...c.allowlist], []);
  for (const d of DESCRIPTOR46_G09) {
    const r = tienKiemSong46G09({
      key: d.key, actorHeroCode: d.heroCode,
      descriptor: { ...d }, serverContext: { nguon: "engine" },
    });
    assert.equal(r.ketQua, "NHUONG_LEGACY", d.key);
    assert.equal(r.thiHanhHieuUng, false);
  }
  // enabled khong phai true strict -> van tat (chuoi/1/null/object).
  for (const enabled of ["true", 1, null, {}, []]) {
    configureSong46G09({ enabled, skills: NGHEN13 });
    assert.equal(song46ConfigSummaryG09().enabled, false);
  }
  configureSong46G09({ enabled: false, skills: [] });
});

group("bat-trong-test-46-chan-fail-closed", () => {
  configureSong46G09({ enabled: true, skills: DESCRIPTOR46_G09.map((d) => d.key) });
  const dem = {};
  for (const d of DESCRIPTOR46_G09) {
    // Ke ca serverContext gia mao dung dang: van chan, 0 dot bien.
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
  configureSong46G09({ enabled: false, skills: [] });
  const end = song46ConfigSummaryG09();
  assert.equal(end.enabled, false); assert.deepEqual([...end.allowlist], []);
});

group("mutation-13-nghen", () => {
  for (const key of NGHEN13) {
    const d = DESCRIPTOR46_G09.find((x) => x.key === key);
    assert.equal(kiemDescriptor46G09({ ...d }).ok, true, key);
    assert.equal(kiemDescriptor46G09({ ...d, nghenPhan: false }).ok, false, key);
    assert.equal(kiemDescriptor46G09({ ...d, sanSangChuanHoa: true }).ok, false, key);
    assert.equal(kiemDescriptor46G09({ ...d, thiHanhHieuUng: true }).code,
      "DESCRIPTOR46_TU_THI_HANH", key);
    assert.equal(kiemDescriptor46G09({ ...d, soCanBang: 1 }).code,
      "DESCRIPTOR46_TRUONG_LA", key);
  }
});

console.log(`PASS ${groups} nhom lan02B — san sang descriptor 33/46, nghen phan 13, thi hanh 0, co tat/rong`);
