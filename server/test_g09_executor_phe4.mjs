// Probe executor ke hoach kho phe4 G09. Co chi bat TRONG test;
// mac dinh/ket thuc TAT + allowlist rong. Khong thi hanh/dot bien.
import assert from "node:assert/strict";
import {
  CUM_EXECUTOR_PHE4_G09, configureExecutorPhe4G09,
  executorPhe4ConfigSummaryG09, executorPhe4SummaryG09,
  keHoachExecutorPhe4G09,
} from "./functions/game-engine/src/executorPhe4G09.js";
import { findPolicyPhe4 } from "./functions/game-engine/src/policyPhe4.js";
import {
  descriptorSummaryG09, descriptorConfigSummaryG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200ConfigSummary } from "./functions/game-engine/src/handler200.js";

let n = 0;
const ok = (m) => console.log(`ok ${++n} - ${m}`);

// 1. Cum that + so con lai that (khong chep so vao logic, assert doi chieu)
const s = executorPhe4SummaryG09();
assert.equal(s.cum, 19); assert.equal(s.khoaDuyNhat, 19);
assert.equal(s.slot1 + s.slot2, 19); assert.equal(s.slot3, 0);
assert.equal(s.thiHanhHieuUng, 0);
const d = descriptorSummaryG09();
assert.equal(d.tong, 200); assert.equal(d.tuong, 100);
assert.equal(d.chuaPolicy, 46); assert.equal(d.chuaHieuUngEngine, 150);
assert.equal(d.keHoachHieuUngPhe2, 50); assert.equal(d.lechNhan, 5);
assert.equal(d.sanSangTienKiem, 0); assert.equal(d.thiHanhHieuUng, 0);
ok(`cum executor ${s.cum} khoa/${s.tuong} tuong slot ${s.slot1}+${s.slot2} so=${s.so}; con lai 46 policy/150 hieu ung (+50 ke hoach phe2), san sang 0/200`);

// 2. Mac dinh co TAT/allowlist rong: ca cum nhuong legacy
assert.deepEqual(executorPhe4ConfigSummaryG09(), { enabled: false, allowlist: [] });
for (const key of CUM_EXECUTOR_PHE4_G09) {
  const r = keHoachExecutorPhe4G09({ skillId: key, serverContext: true });
  assert.equal(r.quyetDinh, "NHUONG_LEGACY", key);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
}
ok("mac dinh TAT/rong: 19/19 nhuong legacy, 0 thi hanh");

// Snapshot mau: actor + dong minh + dich, tat ca song.
function snapshot(policy) {
  const actor = { id: "a1", team: "T1", alive: true, heroId: policy.heroId };
  const players = [actor,
    { id: "a2", team: "T1", alive: true },
    { id: "e1", team: "T2", alive: true }];
  return { actor, players };
}

// 3. Bat co+allowlist cum (chi test): 19/19 ke hoach kho dung so, khong dot bien
configureExecutorPhe4G09({ enabled: true, skills: [...CUM_EXECUTOR_PHE4_G09] });
for (const key of CUM_EXECUTOR_PHE4_G09) {
  const policy = findPolicyPhe4(key);
  const { actor, players } = snapshot(policy);
  const truoc = JSON.stringify({ actor, players });
  const r = keHoachExecutorPhe4G09({
    skillId: key, serverContext: true, actor, players, targets: {},
  });
  assert.equal(r.quyetDinh, "KE_HOACH_KHO", `${key}: ${r.code}`);
  assert.deepEqual(r.so, policy.so.map((x) => x.goc * x.heSo), key);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
  assert.equal(JSON.stringify({ actor, players }), truoc, key);
  assert.throws(() => { r.so.push(999); }, TypeError, key); // dong bang
}
ok("bat trong test: 19/19 KE_HOACH_KHO dung so heSo=1, snapshot nguyen, plan dong bang");

// 4. Mutation fail-closed: tiem context/so/descriptor tu nang/sai neo/phia
const key0 = CUM_EXECUTOR_PHE4_G09[0];
const pol0 = findPolicyPhe4(key0);
const base = () => {
  const { actor, players } = snapshot(pol0);
  return { skillId: key0, serverContext: true, actor, players, targets: {} };
};
const cases = [
  [{ ...base(), serverContext: false }, "THIEU_SERVER_CONTEXT_EXECUTOR"],
  [{ ...base(), phe2Ctx: {} }, "EXECUTOR_TRUONG_LA"],
  [{ ...base(), soTuyChinh: 999 }, "EXECUTOR_TRUONG_LA"],
  [{ ...base(), descriptor: { key: key0, thiHanhHieuUng: true } }, "DESCRIPTOR_THIEU_TRUONG"],
  [{ ...base(), actor: { ...base().actor, heroId: 999 } }, "SAI_NEO_TUONG"],
  [{ ...base(), targets: { mucTieu: "e1" } }, "SAI_PHIA_BAN_THAN"],
  [{ ...base(), targets: { vaiTroLa: "e1" } }, "VAI_TRO_THUA"],
  [{ ...base(), players: [] }, "ACTOR_KHONG_TRONG_SNAPSHOT"],
];
for (const [input, code] of cases) {
  const r = keHoachExecutorPhe4G09(input);
  assert.equal(r.quyetDinh, "CHAN_FAIL_CLOSED", code);
  assert.equal(r.code, code);
  assert.equal(r.thiHanhHieuUng, false);
}
ok(`mutation ${cases.length} ca chan dung ma, 0 thi hanh`);

// 5. Ngoai cum khong vao allowlist du bat co: prompt/cucTri/lechText/chua policy
configureExecutorPhe4G09({
  enabled: true,
  skills: ["CT0010_VINH_LONG", "CT0010_MO_GIA_DINH", "CT0010_BACH_VIET",
    "constructor", "__proto__", key0],
});
assert.deepEqual(executorPhe4ConfigSummaryG09(),
  { enabled: true, allowlist: [key0] });
for (const k of ["CT0010_VINH_LONG", "CT0010_MO_GIA_DINH", "CT0010_BACH_VIET"]) {
  assert.equal(keHoachExecutorPhe4G09({ skillId: k, serverContext: true })
    .quyetDinh, "NHUONG_LEGACY", k);
}
ok("allowlist loc ngoai cum/lech nhan/prototype: chi khoa trong cum vao");

// 6. Tat lai: ca ba cong ve TAT/rong
configureExecutorPhe4G09({ enabled: false, skills: [] });
assert.deepEqual(executorPhe4ConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
ok("ket thuc: executor + descriptor + handler200 deu TAT/allowlist rong");

console.log(`PASS ${n} nhom executor phe4 G09`);
