// G09 song tiep: executor ke hoach kho cum phe3 phia dich thuan (co TAT/rong).
import assert from "node:assert/strict";
import {
  CUM_EXECUTOR_PHE3_DICH_G09, configureExecutorPhe3DichG09,
  executorPhe3DichConfigSummaryG09, executorPhe3DichSummaryG09,
  keHoachExecutorPhe3DichG09,
} from "./functions/game-engine/src/executorPhe3DichG09.js";
import { findPhe3Policy } from "./functions/game-engine/src/handlerPhe3.js";
import {
  descriptorSummaryG09, descriptorConfigSummaryG09, findDescriptorG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200ConfigSummary } from "./functions/game-engine/src/handler200.js";

let n = 0;
const ok = (msg) => console.log(`ok ${++n} - ${msg}`);

// Dung input hop le tu chinh policy (engine cap): actor dung tuong/chi so
// chuan, muc tieu moi vai la dich that su (khac nguoi, khac doi, song),
// context/luaChon/yeuCau theo policy.
function inputHopLe(key) {
  const r = findPhe3Policy(key);
  const actor = {
    id: "p1", team: "A", alive: true, heroCode: r.heroCode,
    hp: r.maxHpChuan, maxHp: r.maxHpChuan, handCount: 3,
    stats: { ...r.statsChuan },
  };
  const context = { trigger: r.trigger[0], soLanDaDungTrongKy: 0 };
  for (const d of r.dieuKienContext) context[d.khoa] = d.giaTri;
  for (const y of r.yeuCau) {
    if (y.phamVi === "context") context[y.truong] = 10;
  }
  const luaChon = {};
  for (const lc of r.luaChonBatBuoc) {
    luaChon[lc.khoa] = lc.hopLe === "thu-tu-3" ? [0, 1, 2]
      : lc.hopLe === "id" ? "p2" : lc.hopLe[0];
  }
  const targets = {};
  for (const v of r.vaiTro) {
    targets[v.role] = { id: "p2", team: "B", alive: true };
  }
  return {
    skillId: key, serverContext: true, actor, targets, context,
    options: { luaChon },
  };
}
const vai0 = (input) => Object.keys(input.targets)[0];

// 1. Cum + su that con lai khong doi
const s = executorPhe3DichSummaryG09();
assert.deepEqual(s, {
  cum: 9, khoaDuyNhat: 9, tuong: 7, slot1: 6, slot2: 3, slot3: 0,
  so: 16, op: 20, soTanCongChoChotH13: 0, thiHanhHieuUng: 0,
});
for (const k of CUM_EXECUTOR_PHE3_DICH_G09) {
  const d = findDescriptorG09(k);
  assert.equal(d.policySanSang, true, k);
  assert.equal(d.lechNhan, false, k);
  assert.equal(d.hieuUngSanSang, false, k); // ke hoach kho != da thi cong
  const r = findPhe3Policy(k);
  assert.ok(r.vaiTro.every((v) => v.side === "dich"), k);
  assert.equal(r.lo.length, 0, k);
}
const d = descriptorSummaryG09();
assert.equal(d.tong, 200); assert.equal(d.tuong, 100); assert.equal(d.slot3, 0);
assert.equal(d.chuaPolicy, 46);
assert.equal(d.chuaHieuUngEngine, 150);
assert.equal(d.keHoachHieuUngPhe2, 50);
assert.equal(d.sanSangTienKiem, 0); assert.equal(d.thiHanhHieuUng, 0);
ok("cum phe3 dich 9 khoa/7 tuong slot 6+3 so=16 op=20 thang-da-ro; con 46 policy/150 hieu ung, san sang 0/200");

// 2. Mac dinh TAT/rong: 9/9 nhuong legacy
assert.deepEqual(executorPhe3DichConfigSummaryG09(),
  { enabled: false, allowlist: [] });
for (const k of CUM_EXECUTOR_PHE3_DICH_G09) {
  const r = keHoachExecutorPhe3DichG09(inputHopLe(k));
  assert.equal(r.quyetDinh, "NHUONG_LEGACY", k);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
}
ok("mac dinh TAT/rong: 9/9 nhuong legacy, 0 thi hanh");

// 3. Bat trong test: 9/9 ke hoach kho dung so, snapshot nguyen, dong bang
configureExecutorPhe3DichG09(
  { enabled: true, skills: [...CUM_EXECUTOR_PHE3_DICH_G09] });
for (const k of CUM_EXECUTOR_PHE3_DICH_G09) {
  const input = inputHopLe(k);
  const truoc = JSON.stringify(input);
  const r = keHoachExecutorPhe3DichG09(input);
  assert.equal(r.quyetDinh, "KE_HOACH_KHO", `${k}: ${r.code}`);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
  assert.equal(JSON.stringify(input), truoc, `${k} snapshot doi`);
  assert.ok(Object.isFrozen(r) && Object.isFrozen(r.so)
    && Object.isFrozen(r.hieuUng) && Object.isFrozen(r.vaiTro));
  const policy = findPhe3Policy(k);
  assert.equal(r.so.length, policy.so.length, k);
  assert.equal(r.hieuUng.length, policy.hieuUng.length, k);
  assert.ok(r.vaiTro.every((v) => v.relation === "dich"
    && v.targetId === "p2"), k);
  for (const x of r.so) {
    assert.equal(x.trangThaiThang, "DA_RO", `${k}/${x.ten}`);
    // TAN_CONG trong cum deu Vo truc tiep: heSo 2.5 da chuan cua policy,
    // khong nhan lai; loai khac heSo=1.
    assert.equal(x.heSo, x.loai === "TAN_CONG" ? 2.5 : 1, `${k}/${x.ten}`);
    assert.ok(Math.abs(x.dich - x.goc * x.heSo) < 1e-9, `${k}/${x.ten}`);
  }
  for (const h of r.hieuUng) {
    assert.equal(h.targetId, h.role === "actor" ? "p1" : "p2",
      `${k}/${h.op}`);
  }
}
ok("bat trong test: 9/9 KE_HOACH_KHO dich that su, so thang-da-ro, snapshot nguyen, plan dong bang");

// 4. Mutation fail-closed co ma, 0 thi hanh
const key0 = CUM_EXECUTOR_PHE3_DICH_G09[0];
const cases = [];
{
  const a = inputHopLe(key0); a.soTuyChinh = 999;
  cases.push([a, "EXECUTOR_TRUONG_LA"]);
  const b = inputHopLe(key0); delete b.serverContext;
  cases.push([b, "THIEU_SERVER_CONTEXT_EXECUTOR"]);
  const c = inputHopLe(key0);
  c.descriptor = { ...findDescriptorG09(key0), thiHanhHieuUng: true };
  cases.push([c, "DESCRIPTOR_TU_THI_HANH"]);
  const c2 = inputHopLe(key0);
  c2.descriptor = { ...findDescriptorG09(CUM_EXECUTOR_PHE3_DICH_G09[1]) };
  cases.push([c2, "DESCRIPTOR_KHONG_KHOP_KHOA"]);
  const e = inputHopLe(key0); e.actor = { ...e.actor, heroCode: "HERO_1" };
  cases.push([e, "NEO_TUONG_SAI"]);
  const f = inputHopLe(key0);
  f.targets[vai0(f)] = { id: "p1", team: "B", alive: true };
  cases.push([f, "SAI_PHIA_DICH_LA_BAN_THAN"]);
  const g = inputHopLe(key0);
  g.targets[vai0(g)] = { id: "p2", team: "A", alive: true };
  cases.push([g, "SAI_PHIA_DICH_LA_DONG_MINH"]);
  // Relation tiem: dong minh tu khai relation dich (plan se tin) -> cam
  const h = inputHopLe(key0);
  h.targets[vai0(h)] = { id: "p2", team: "A", alive: true, relation: "dich" };
  cases.push([h, "RELATION_TIEM_BI_CAM"]);
  // Ep kieu id: actor 1, muc tieu "1" khac doi -> khong cho String() hoa
  const i = inputHopLe(key0);
  i.actor = { ...i.actor, id: 1 };
  i.targets[vai0(i)] = { id: "1", team: "B", alive: true };
  cases.push([i, "THIEU_DU_LIEU_NGUOI"]);
  const j = inputHopLe(key0);
  j.targets = { ...j.targets, "vai-la": { id: "p3", team: "B", alive: true } };
  cases.push([j, "VAI_TRO_THUA"]);
  const k2 = inputHopLe(key0); k2.targets = {};
  cases.push([k2, "THIEU_VAI_TRO"]);
  const l = inputHopLe(key0);
  l.targets[vai0(l)] = { id: "p2", team: "B", alive: false };
  cases.push([l, "MUC_TIEU_DA_CHET"]);
  const m = inputHopLe(key0);
  m.context = { ...m.context, trigger: "trigger_la" };
  cases.push([m, "SAI_TRIGGER"]);
  const n2 = inputHopLe(key0);
  n2.context = { ...n2.context, mode: "vuong-trieu" };
  cases.push([n2, "CONTEXT_TRUONG_LA"]);
  const o = inputHopLe(key0);
  o.options = { luaChon: {}, yeuCauThangDaChot: false };
  cases.push([o, "OPTIONS_TRUONG_LA"]);
  const p = inputHopLe(key0); p.actor = { ...p.actor, alive: false };
  cases.push([p, "ACTOR_DA_CHET"]);
  // Khoa co gioiHan: vuot han -> chan (THAI_SU_QUYEN vong toiDa=1)
  const q = inputHopLe("DD47_THAI_SU_QUYEN");
  q.context = { ...q.context, soLanDaDungTrongKy: 1 };
  cases.push([q, "VUOT_GIOI_HAN"]);
  // Thieu dieu kien context -> chan (CAT_LUONG laPhanXetDaLat phai true)
  const r2 = inputHopLe("DD47_CAT_LUONG_NGUYEN");
  r2.context = { ...r2.context, laPhanXetDaLat: false };
  cases.push([r2, "THIEU_DIEU_KIEN_CONTEXT"]);
  // Prototype la -> chan
  const t = Object.assign(Object.create({ x: 1 }), inputHopLe(key0));
  cases.push([t, "EXECUTOR_SAI_PROTOTYPE"]);
}
for (const [input, code] of cases) {
  const truoc = JSON.stringify(input);
  const r = keHoachExecutorPhe3DichG09(input);
  assert.equal(r.quyetDinh, "CHAN_FAIL_CLOSED", code);
  assert.equal(r.code, code);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
  assert.equal(JSON.stringify(input), truoc, code);
}
ok(`mutation ${cases.length} ca chan dung ma, snapshot nguyen, 0 thi hanh`);

// 5. Ngoai cum khong vao allowlist: ban-than song truoc / thang H13 /
// co lo / phe khac / prototype
configureExecutorPhe3DichG09({
  enabled: true,
  skills: ["CT0010_TRUC_LAM_THIEN", "CT0010_KHANG_NGUYEN_HAI",
    "CT0010_THAI_TONG_TRIEU", "CT0010_BACH_VIET",
    "constructor", "__proto__", key0],
});
assert.deepEqual(executorPhe3DichConfigSummaryG09(),
  { enabled: true, allowlist: [key0] });
for (const k of ["CT0010_TRUC_LAM_THIEN", "CT0010_KHANG_NGUYEN_HAI",
  "CT0010_THAI_TONG_TRIEU", "CT0010_BACH_VIET"]) {
  assert.equal(keHoachExecutorPhe3DichG09(
    { skillId: k, serverContext: true }).quyetDinh, "NHUONG_LEGACY", k);
}
ok("allowlist loc ban-than/thang-H13/co-lo/phe-khac/prototype: chi khoa trong cum vao");

// 6. Tat lai: moi cong ve TAT/rong
configureExecutorPhe3DichG09({ enabled: false, skills: [] });
assert.deepEqual(executorPhe3DichConfigSummaryG09(),
  { enabled: false, allowlist: [] });
assert.deepEqual(descriptorConfigSummaryG09(),
  { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
ok("ket thuc: executor phe3-dich + descriptor + handler200 deu TAT/allowlist rong");

console.log(`PASS ${n} nhom executor phe3-dich G09`);
