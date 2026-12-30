// Probe executor ke hoach kho phe4 SONG LON G09 (lan14). Co chi bat
// TRONG test; mac dinh/ket thuc TAT + allowlist rong. Khong thi hanh.
import assert from "node:assert/strict";
import {
  CUM_EXECUTOR_PHE4_SONG_LON_G09, KHOA_CHO_PHAN_PHE4_G09,
  configureExecutorPhe4SongLonG09, executorPhe4SongLonConfigSummaryG09,
  executorPhe4SongLonSummaryG09, keHoachExecutorPhe4SongLonG09,
} from "./functions/game-engine/src/executorPhe4SongLonG09.js";
import {
  CUM_EXECUTOR_PHE4_G09, executorPhe4ConfigSummaryG09,
} from "./functions/game-engine/src/executorPhe4G09.js";
import { findPolicyPhe4, summaryPhe4 } from "./functions/game-engine/src/policyPhe4.js";
import {
  descriptorSummaryG09, descriptorConfigSummaryG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200ConfigSummary } from "./functions/game-engine/src/handler200.js";

let n = 0;
const ok = (m) => console.log(`ok ${++n} - ${m}`);

// 1. Doi chieu tong phe4: 19 cum an toan + cum song lon + cho phan = 50,
//    khong trung, slot3=0; so con lai toan cuc khong doi.
const s = executorPhe4SongLonSummaryG09();
assert.equal(s.cumAnToan + s.cum + s.choPhan, 50);
assert.equal(s.tongPhe4, 50); assert.equal(s.khoaDuyNhat, s.cum);
assert.equal(s.slot1 + s.slot2, s.cum); assert.equal(s.slot3, 0);
assert.equal(s.thiHanhHieuUng, 0);
assert.deepEqual([...KHOA_CHO_PHAN_PHE4_G09], ["CT0010_VINH_LONG"]);
const trung = CUM_EXECUTOR_PHE4_SONG_LON_G09
  .filter((k) => CUM_EXECUTOR_PHE4_G09.includes(k));
assert.deepEqual(trung, []);
const p4 = summaryPhe4();
assert.equal(p4.heroes, 25); assert.equal(p4.skills, 50);
assert.equal(p4.slot1, 25); assert.equal(p4.slot2, 25); assert.equal(p4.slot3, 0);
const d = descriptorSummaryG09();
assert.equal(d.tong, 200); assert.equal(d.tuong, 100);
assert.equal(d.chuaPolicy, 46); assert.equal(d.chuaHieuUngEngine, 150);
assert.equal(d.sanSangTienKiem, 0); assert.equal(d.thiHanhHieuUng, 0);
ok(`song lon ${s.cum} khoa/${s.tuong} tuong slot ${s.slot1}+${s.slot2} prompt=${s.prompt} cucTri=${s.cucTri} thuDong=${s.thuDong} keGay=${s.keGaySatThuong} so=${s.so}; 19+${s.cum}+1 cho phan=50 phe4; con lai 46 policy/150 hieu ung, san sang 0/200`);

// 2. Mac dinh TAT/rong: ca cum + khoa cho phan nhuong legacy
assert.deepEqual(executorPhe4SongLonConfigSummaryG09(), { enabled: false, allowlist: [] });
for (const key of [...CUM_EXECUTOR_PHE4_SONG_LON_G09, ...KHOA_CHO_PHAN_PHE4_G09]) {
  const r = keHoachExecutorPhe4SongLonG09({ skillId: key, serverContext: true });
  assert.equal(r.quyetDinh, "NHUONG_LEGACY", key);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
}
ok(`mac dinh TAT/rong: ${s.cum + 1}/${s.cum + 1} nhuong legacy, 0 thi hanh`);

// Snapshot mau: actor + dong minh + 2 dich, truong cuc tri hoa nhau
// (hoa chon trong nhom cuc tri la dat theo policy).
function inputHopLe(policy) {
  const actor = { id: "a1", team: "T1", alive: true, heroId: policy.heroId };
  const mk = (id, team) => ({
    id, team, alive: true, mau: 100, soBaiTrenTay: 3, soBinhLinh: 10, kcTuActor: 1,
  });
  const players = [{ ...actor, mau: 100, soBaiTrenTay: 3, soBinhLinh: 10, kcTuActor: 0 },
    mk("a2", "T1"), mk("e1", "T2"), mk("e2", "T2")];
  const mucTieu = policy.phia === "nguoi-khac-bat-ky" ? "a2" : "e1";
  const input = {
    skillId: policy.key, serverContext: true, actor, players,
    targets: { mucTieu },
  };
  if (policy.prompt.can) {
    input.prompt = { nguoiChon: "a1", nonce: `n-${policy.key}`, hetHan: 2000, daDung: false };
    input.now = 1000;
  }
  return input;
}

// 3. Bat co+allowlist cum (chi test): ke hoach kho dung so, khong dot bien,
//    thu dong kichHoat=false, plan dong bang.
configureExecutorPhe4SongLonG09({ enabled: true, skills: [...CUM_EXECUTOR_PHE4_SONG_LON_G09] });
for (const key of CUM_EXECUTOR_PHE4_SONG_LON_G09) {
  const policy = findPolicyPhe4(key);
  const input = inputHopLe(policy);
  const truoc = JSON.stringify(input);
  const r = keHoachExecutorPhe4SongLonG09(input);
  assert.equal(r.quyetDinh, "KE_HOACH_KHO", `${key}: ${r.code}`);
  assert.deepEqual(r.so, policy.so.map((x) => x.goc * x.heSo), key);
  assert.equal(r.promptCan, policy.prompt.can, key);
  assert.equal(r.kichHoat, policy.trigger !== "passive", key);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
  assert.equal(JSON.stringify(input), truoc, key);
  assert.throws(() => { r.so.push(999); }, TypeError, key);
}
ok(`bat trong test: ${s.cum}/${s.cum} KE_HOACH_KHO dung so heSo=1 (prompt/cuc tri/ke-gay/thu dong), snapshot nguyen, plan dong bang`);

// 4. Mutation fail-closed
const polPrompt = findPolicyPhe4("CT0010_VOI_CHIEN"); // dich + prompt
const polCucTri = findPolicyPhe4("CT0010_MO_GIA_DINH"); // dich + cuc tri kc it-nhat
const polKeGay = findPolicyPhe4("CT0010_HONG_HA"); // ke-gay-sat-thuong
const baseP = () => inputHopLe(polPrompt);
const baseC = () => inputHopLe(polCucTri);
const baseK = () => inputHopLe(polKeGay);
const saiCucTri = baseC();
saiCucTri.players = saiCucTri.players.map((p) =>
  p.id === "e1" ? { ...p, kcTuActor: 5 } : p.id === "e2" ? { ...p, kcTuActor: 1 } : p);
const cases = [
  [{ ...baseP(), serverContext: false }, "THIEU_SERVER_CONTEXT_EXECUTOR"],
  [{ ...baseP(), phe3Context: {} }, "EXECUTOR_TRUONG_LA"],
  [{ ...baseP(), soTuyChinh: 999 }, "EXECUTOR_TRUONG_LA"],
  [{ ...baseP(), prompt: undefined }, "CHO_NGUOI_CHOI_CHON"],
  [{ ...baseP(), now: undefined }, "THIEU_NOW_SERVER_CAP"],
  [{ ...baseP(), prompt: { ...baseP().prompt, hetHan: 1000 } }, "PROMPT_HET_HAN"],
  [{ ...baseP(), prompt: { ...baseP().prompt, daDung: true } }, "PROMPT_DA_DUNG"],
  [{ ...baseP(), prompt: { ...baseP().prompt, nguoiChon: "e1" } }, "PROMPT_SAI_NGUOI"],
  [{ ...baseP(), prompt: { ...baseP().prompt, nonce: "" } }, "PROMPT_THIEU_NONCE"],
  [{ ...baseP(), prompt: { ...baseP().prompt, luaChon: "x" } }, "PROMPT_TRUONG_LA"],
  [{ ...baseP(), targets: { mucTieu: "a2" } }, "SAI_PHIA_DICH"],
  [{ ...baseP(), targets: {} }, "THIEU_MUC_TIEU"],
  [{ ...baseP(), targets: { mucTieu: "e1", vaiTroLa: "e2" } }, "VAI_TRO_THUA"],
  [{ ...baseP(), actor: { ...baseP().actor, heroId: 999 } }, "SAI_NEO_TUONG"],
  [{ ...baseP(), descriptor: { key: polPrompt.key, thiHanhHieuUng: true } }, "DESCRIPTOR_THIEU_TRUONG"],
  [{ ...baseC(), prompt: { nguoiChon: "a1", nonce: "x", hetHan: 2000, daDung: false }, now: 1000 }, "PROMPT_THUA"],
  [saiCucTri, "SAI_CUC_TRI"],
  [{ ...baseK(), targets: { mucTieu: "a1" } }, "KE_GAY_LA_BAN_THAN"],
];
for (const [input, code] of cases) {
  const r = keHoachExecutorPhe4SongLonG09(input);
  assert.equal(r.quyetDinh, "CHAN_FAIL_CLOSED", `${code}: ${r.quyetDinh}/${r.code}`);
  assert.equal(r.code, code);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
}
ok(`mutation ${cases.length} ca chan dung ma (prompt/cuc tri/phia/ke-gay/tiem context), 0 thi hanh`);

// 5. Allowlist loc: cho phan lechText, cum an toan 19, chua policy, prototype
configureExecutorPhe4SongLonG09({
  enabled: true,
  skills: ["CT0010_VINH_LONG", CUM_EXECUTOR_PHE4_G09[0], "CT0010_BACH_VIET",
    "constructor", "__proto__", polPrompt.key],
});
assert.deepEqual(executorPhe4SongLonConfigSummaryG09(),
  { enabled: true, allowlist: [polPrompt.key] });
for (const k of ["CT0010_VINH_LONG", CUM_EXECUTOR_PHE4_G09[0], "CT0010_BACH_VIET"]) {
  assert.equal(keHoachExecutorPhe4SongLonG09({ skillId: k, serverContext: true })
    .quyetDinh, "NHUONG_LEGACY", k);
}
ok("allowlist loc VINH_LONG cho phan/cum an toan/chua policy/prototype: chi khoa song lon vao");

// 6. Tat lai: moi cong ve TAT/rong
configureExecutorPhe4SongLonG09({ enabled: false, skills: [] });
assert.deepEqual(executorPhe4SongLonConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(executorPhe4ConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
ok("ket thuc: executor song lon + cum an toan + descriptor + handler200 deu TAT/allowlist rong");

console.log(`PASS ${n} nhom executor phe4 song lon G09`);
