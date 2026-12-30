// Test G09 lan04 executor nguyen thuy: rut/bo bai, linh, tai nguyen,
// Cam Nang 120/360, Mieng Trau +87,5, bo tran hoi. Co tat mac dinh.
import assert from "node:assert/strict";
import {
  configureExecutorNguyenThuyG09, executorNguyenThuyConfigSummaryG09,
  keHoachExecutorNguyenThuyG09, phanLoaiOpNguyenThuyG09,
  SAT_THUONG_CAM_NANG_1_DIEM_G09, SAT_THUONG_CAM_NANG_3_DIEM_G09,
  CONG_MIENG_TRAU_G09, TRAN_HOI_G09,
} from "./functions/game-engine/src/executorNguyenThuyG09.js";
import { DESCRIPTOR200_G09, descriptorSummaryG09 } from "./functions/game-engine/src/descriptorPolicyG09.js";
import { PHE3_POLICY } from "./functions/game-engine/src/handlerPhe3.js";
import { REGISTRY_PHE2 } from "./functions/game-engine/src/policy_phe2.js";

const khoaChuan = DESCRIPTOR200_G09.find((d) => d.policySanSang && !d.lechNhan).key;
const khoaChuaPolicy = DESCRIPTOR200_G09.find((d) => !d.policySanSang)?.key;
const snap = () => ({
  deckCount: 10,
  players: [
    { seat: 0, alive: true, hp: 100, maxHp: 478, hand: ["A", "B", "C"],
      soldiersRemaining: 74, soldiersTemp: 2, resources: { "tru-bai": 4 } },
    { seat: 1, alive: true, hp: 300, maxHp: 400, hand: ["D"],
      soldiersRemaining: 10, resources: {} },
  ],
});
const stepsDu = () => [
  { op: "RUT_BAI", seat: 0, soLuong: 2 },
  { op: "BO_BAI", seat: 0, cardIds: ["A"] },
  { op: "LINH_CONG", seat: 0, soLuong: 3 },
  { op: "LINH_TRU", seat: 1, soLuong: 4 },
  { op: "TAI_NGUYEN_CONG", seat: 0, loai: "tru-bai", soLuong: 1 },
  { op: "TAI_NGUYEN_TRU", seat: 0, loai: "tru-bai", soLuong: 2 },
  { op: "HOI_MAU", seat: 0, soLuong: 500 },
  { op: "SAT_THUONG_CAM_NANG", seat: 1, diem: 1 },
  { op: "SAT_THUONG_CAM_NANG", seat: 1, diem: 3 },
  { op: "CONG_MIENG_TRAU", seat: 0 },
];
const inputDu = () => ({ skillId: khoaChuan, serverContext: true, snapshot: snap(), steps: stepsDu() });

// 1. Hang so da phan.
assert.equal(SAT_THUONG_CAM_NANG_1_DIEM_G09, 120);
assert.equal(SAT_THUONG_CAM_NANG_3_DIEM_G09, 360);
assert.equal(CONG_MIENG_TRAU_G09, 87.5);
assert.equal(TRAN_HOI_G09, null);

// 2. Mac dinh TAT / allowlist rong -> nhuong legacy.
assert.deepEqual(executorNguyenThuyConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.equal(keHoachExecutorNguyenThuyG09(inputDu()).quyetDinh, "NHUONG_LEGACY");

// 3. Bat trong test: ke hoach kho du 10 buoc, snapshot nguyen ven, dong bang.
configureExecutorNguyenThuyG09({ enabled: true, skills: [khoaChuan, khoaChuaPolicy, "KHOA_LA", "__proto__"] });
assert.deepEqual(executorNguyenThuyConfigSummaryG09().allowlist, [khoaChuan]);
const inp = inputDu();
const truoc = JSON.stringify(inp);
const plan = keHoachExecutorNguyenThuyG09(inp);
assert.equal(plan.quyetDinh, "KE_HOACH_KHO", JSON.stringify(plan));
assert.equal(plan.buoc.length, 10);
assert.equal(plan.thiHanhHieuUng, false);
assert.equal(plan.dotBien, false);
assert.equal(JSON.stringify(inp), truoc);
assert.ok(Object.isFrozen(plan) && Object.isFrozen(plan.buoc));
const theo = (op) => plan.buoc.filter((b) => b.op === op);
assert.equal(theo("RUT_BAI")[0].deckConLai, 8);
assert.equal(theo("BO_BAI")[0].baiTayConLai, 2);
assert.equal(theo("LINH_CONG")[0].linhSau, 77);
assert.equal(theo("LINH_TRU")[0].linhSau, 6);
assert.equal(theo("TAI_NGUYEN_TRU")[0].taiNguyenSau, 3);
// Bo tran hoi: hoi 500 tu 100 len thang maxHp 478, khong bi cat tran luot.
assert.equal(theo("HOI_MAU")[0].hpSau, 478);
assert.equal(theo("HOI_MAU")[0].tranHoi, null);
assert.deepEqual(theo("SAT_THUONG_CAM_NANG").map((b) => b.satThuong), [120, 360]);
assert.equal(theo("CONG_MIENG_TRAU")[0].congSatThuongTramKe, 87.5);

// 4. Fail-closed: moi ca hong chan co ma, khong ke hoach nua voi.
const caHong = [
  ["THIEU_SERVER_CONTEXT_EXECUTOR", (i) => { i.serverContext = false; }],
  ["EXECUTOR_TRUONG_LA", (i) => { i.tranHoi = 70; }],
  ["STEP_TRUONG_LA", (i) => { i.steps[0].soClient = 99; }],
  ["OP_NGOAI_NGUYEN_THUY", (i) => { i.steps[0].op = "GAY_SAT_THUONG_TUY_Y"; }],
  ["RUT_BAI_THIEU_CHONG_BAI", (i) => { i.steps[0].soLuong = 11; }],
  ["RUT_BAI_SAI_SO_LUONG", (i) => { i.steps[0].soLuong = 1.5; }],
  ["BO_BAI_LA_KHONG_TRONG_TAY", (i) => { i.steps[1].cardIds = ["Z"]; }],
  ["BO_BAI_SAI_DANH_SACH", (i) => { i.steps[1].cardIds = ["A", "A"]; }],
  ["LINH_TRU_QUA_SO_CO", (i) => { i.steps[3].soLuong = 11; }],
  ["LINH_SAI_NGUON", (i) => { i.steps[2].nguonLinh = "vo-tan"; }],
  ["TAI_NGUYEN_TRU_QUA_SO_CO", (i) => { i.steps[5].soLuong = 99; }],
  ["TAI_NGUYEN_SAI_LOAI", (i) => { i.steps[4].loai = "__proto__"; }],
  ["HOI_SAI_SO_LUONG", (i) => { i.steps[6].soLuong = -5; }],
  ["CAM_NANG_SAI_DIEM", (i) => { i.steps[7].diem = 0; }],
  ["MIENG_TRAU_QUA_1_LUOT", (i) => { i.steps.push({ op: "CONG_MIENG_TRAU", seat: 0 }); }],
  ["STEP_SAI_GHE", (i) => { i.steps[0].seat = 9; }],
  ["STEP_NGUOI_CHET", (i) => { i.snapshot.players[0].alive = false; }],
  ["SNAPSHOT_NGUOI_CHOI_TRUONG_LA", (i) => { i.snapshot.players[0].healCapRemaining = 0; }],
  ["STEPS_RONG", (i) => { i.steps = []; }],
];
for (const [code, sua] of caHong) {
  const i = inputDu(); sua(i);
  const r = keHoachExecutorNguyenThuyG09(i);
  assert.equal(r.quyetDinh, "CHAN_FAIL_CLOSED", code);
  assert.equal(r.code, code, `${code} != ${r.code}`);
  assert.equal(r.thiHanhHieuUng, false);
}
// Ngoai allowlist / khoa chua policy -> nhuong legacy, khong chan tran that.
assert.equal(keHoachExecutorNguyenThuyG09({ ...inputDu(), skillId: khoaChuaPolicy }).quyetDinh, "NHUONG_LEGACY");

// 5. Do phu that tu registry phe2+phe3 (phe1/phe4 hieuUng legacy, khong op).
let tongOp = 0, phuOp = 0; const theoCum = {}; const khoaPhu = new Set(); const khoaTong = new Set();
const dem = (key, op) => {
  tongOp += 1; khoaTong.add(key);
  const cum = phanLoaiOpNguyenThuyG09(op);
  if (cum) { phuOp += 1; theoCum[cum] = (theoCum[cum] ?? 0) + 1; khoaPhu.add(key); }
};
for (const r of REGISTRY_PHE2) for (const h of r.hieuUng ?? []) dem(r.key, h);
for (const r of PHE3_POLICY) for (const h of r.hieuUng ?? []) dem(r.key, h.op);
const s = descriptorSummaryG09();
console.log(JSON.stringify({
  descriptor: s, opPhe2Phe3: tongOp, opPhuNguyenThuy: phuOp,
  opConLai: tongOp - phuOp, theoCum,
  khoaCoOpPhu: khoaPhu.size, khoaPhe2Phe3: khoaTong.size,
  caHong: caHong.length,
}, null, 1));
assert.ok(phuOp > 0 && phuOp < tongOp);

// 6. Tat lai cuoi test.
configureExecutorNguyenThuyG09({ enabled: false, skills: [] });
assert.deepEqual(executorNguyenThuyConfigSummaryG09(), { enabled: false, allowlist: [] });
console.log("PASS test_g09_executor_nguyen_thuy 6 nhom");
