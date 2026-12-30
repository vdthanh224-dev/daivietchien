// G09 song tiep: executor ke hoach kho cum phe3 an toan (co TAT/rong).
import assert from "node:assert/strict";
import {
  CUM_EXECUTOR_PHE3_G09, configureExecutorPhe3G09,
  executorPhe3ConfigSummaryG09, executorPhe3SummaryG09,
  keHoachExecutorPhe3G09,
} from "./functions/game-engine/src/executorPhe3G09.js";
import { findPhe3Policy } from "./functions/game-engine/src/handlerPhe3.js";
import {
  descriptorSummaryG09, descriptorConfigSummaryG09, findDescriptorG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200ConfigSummary } from "./functions/game-engine/src/handler200.js";
import { executorPhe4ConfigSummaryG09 } from "./functions/game-engine/src/executorPhe4G09.js";

let n = 0;
const ok = (msg) => console.log(`ok ${++n} - ${msg}`);

// Dung input hop le tu chinh policy (engine cap): actor dung tuong/chi so
// chuan, muc tieu = ban-than, context/luaChon/yeuCau theo policy.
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
      : lc.hopLe === "id" ? "p1" : lc.hopLe[0];
  }
  return {
    skillId: key, serverContext: true, actor,
    targets: { "ban-than": { ...actor } }, context, options: { luaChon },
  };
}

// 1. Cum + su that con lai khong doi
const s = executorPhe3SummaryG09();
assert.deepEqual(s, {
  cum: 9, khoaDuyNhat: 9, tuong: 9, slot1: 3, slot2: 6, slot3: 0,
  so: 19, op: 20, soTanCongChoChotH13: 0, thiHanhHieuUng: 0,
});
for (const k of CUM_EXECUTOR_PHE3_G09) {
  const d = findDescriptorG09(k);
  assert.equal(d.policySanSang, true, k);
  assert.equal(d.lechNhan, false, k);
  assert.equal(d.hieuUngSanSang, false, k); // ke hoach kho != da thi cong
}
const d = descriptorSummaryG09();
assert.equal(d.tong, 200); assert.equal(d.tuong, 100); assert.equal(d.slot3, 0);
assert.equal(d.chuaPolicy, 46);
assert.equal(d.chuaHieuUngEngine, 150);
assert.equal(d.keHoachHieuUngPhe2, 50);
assert.equal(d.sanSangTienKiem, 0); assert.equal(d.thiHanhHieuUng, 0);
ok("cum phe3 9 khoa/9 tuong slot 3+6 so=19 op=20 thang-da-ro; con 46 policy/150 hieu ung, san sang 0/200");

// 2. Mac dinh TAT/rong: 9/9 nhuong legacy
assert.deepEqual(executorPhe3ConfigSummaryG09(), { enabled: false, allowlist: [] });
for (const k of CUM_EXECUTOR_PHE3_G09) {
  const r = keHoachExecutorPhe3G09(inputHopLe(k));
  assert.equal(r.quyetDinh, "NHUONG_LEGACY", k);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
}
ok("mac dinh TAT/rong: 9/9 nhuong legacy, 0 thi hanh");

// 3. Bat trong test: 9/9 ke hoach kho dung so, snapshot nguyen, dong bang
configureExecutorPhe3G09({ enabled: true, skills: [...CUM_EXECUTOR_PHE3_G09] });
for (const k of CUM_EXECUTOR_PHE3_G09) {
  const input = inputHopLe(k);
  const truoc = JSON.stringify(input);
  const r = keHoachExecutorPhe3G09(input);
  assert.equal(r.quyetDinh, "KE_HOACH_KHO", `${k}: ${r.code}`);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
  assert.equal(JSON.stringify(input), truoc, `${k} snapshot doi`);
  assert.ok(Object.isFrozen(r) && Object.isFrozen(r.so) && Object.isFrozen(r.hieuUng));
  const policy = findPhe3Policy(k);
  assert.equal(r.so.length, policy.so.length, k);
  assert.equal(r.hieuUng.length, policy.hieuUng.length, k);
  for (const x of r.so) {
    assert.equal(x.trangThaiThang, "DA_RO", `${k}/${x.ten}`);
    assert.equal(x.heSo, 1, `${k}/${x.ten}`); // khong TAN_CONG trong cum
    assert.equal(x.dich, x.goc, `${k}/${x.ten}`);
  }
  for (const h of r.hieuUng) assert.equal(h.targetId, "p1", `${k}/${h.op}`);
}
ok("bat trong test: 9/9 KE_HOACH_KHO so thang-da-ro heSo=1, snapshot nguyen, plan dong bang");

// 4. Mutation fail-closed co ma, 0 thi hanh
const key0 = CUM_EXECUTOR_PHE3_G09[0];
const cases = [];
{
  const a = inputHopLe(key0); a.soTuyChinh = 999;
  cases.push([a, "EXECUTOR_TRUONG_LA"]);
  const b = inputHopLe(key0); delete b.serverContext;
  cases.push([b, "THIEU_SERVER_CONTEXT_EXECUTOR"]);
  const c = inputHopLe(key0);
  c.descriptor = { ...findDescriptorG09(key0), thiHanhHieuUng: true };
  cases.push([c, "DESCRIPTOR_TU_THI_HANH"]);
  const e = inputHopLe(key0); e.actor = { ...e.actor, heroCode: "HERO_1" };
  e.targets = { "ban-than": { ...e.actor } };
  cases.push([e, "NEO_TUONG_SAI"]);
  const f = inputHopLe(key0);
  f.targets = { "ban-than": { ...f.actor, id: "p2" } };
  cases.push([f, "SAI_PHIA_BAN_THAN"]);
  const g = inputHopLe(key0);
  g.targets = { ...g.targets, "vai-la": { ...g.actor } };
  cases.push([g, "VAI_TRO_THUA"]);
  const h = inputHopLe(key0); h.context = { ...h.context, trigger: "trigger_la" };
  cases.push([h, "SAI_TRIGGER"]);
  const i = inputHopLe(key0); i.context = { ...i.context, satThuongClient: 999 };
  cases.push([i, "CONTEXT_TRUONG_LA"]);
  const j = inputHopLe(key0);
  j.options = { luaChon: {}, yeuCauThangDaChot: false };
  cases.push([j, "OPTIONS_TRUONG_LA"]);
  const l = inputHopLe(key0); l.actor = { ...l.actor, alive: false };
  l.targets = { "ban-than": { ...l.actor } };
  cases.push([l, "ACTOR_DA_CHET"]);
  // Khoa co gioiHan: vuot han -> chan (BINH_THU_LUOC vong toiDa=1)
  const m = inputHopLe("CT0010_BINH_THU_LUOC");
  m.context = { ...m.context, soLanDaDungTrongKy: 1 };
  cases.push([m, "VUOT_GIOI_HAN"]);
  // Thieu luaChon bat buoc -> chan
  const o = inputHopLe("CT0010_BINH_THU_LUOC"); o.options = { luaChon: {} };
  cases.push([o, "CHO_CHON_LUA_CHON"]);
}
for (const [input, code] of cases) {
  const truoc = JSON.stringify(input);
  const r = keHoachExecutorPhe3G09(input);
  assert.equal(r.quyetDinh, "CHAN_FAIL_CLOSED", code);
  assert.equal(r.code, code);
  assert.equal(r.thiHanhHieuUng, false); assert.equal(r.dotBien, false);
  assert.equal(JSON.stringify(input), truoc, code);
}
ok(`mutation ${cases.length} ca chan dung ma, snapshot nguyen, 0 thi hanh`);

// 5. Ngoai cum khong vao allowlist: thang H13 chua chot / co lo / phe khac
configureExecutorPhe3G09({
  enabled: true,
  skills: ["CT0010_KHANG_NGUYEN_HAI", "CT0010_THAI_TONG_TRIEU",
    "CT0010_BACH_VIET", "constructor", "__proto__", key0],
});
assert.deepEqual(executorPhe3ConfigSummaryG09(),
  { enabled: true, allowlist: [key0] });
for (const k of ["CT0010_KHANG_NGUYEN_HAI", "CT0010_THAI_TONG_TRIEU",
  "CT0010_BACH_VIET"]) {
  assert.equal(keHoachExecutorPhe3G09({ skillId: k, serverContext: true })
    .quyetDinh, "NHUONG_LEGACY", k);
}
ok("allowlist loc thang-H13/co-lo/phe-khac/prototype: chi khoa trong cum vao");

// 6. Tat lai: moi cong ve TAT/rong
configureExecutorPhe3G09({ enabled: false, skills: [] });
assert.deepEqual(executorPhe3ConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(executorPhe4ConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
ok("ket thuc: executor phe3+phe4 + descriptor + handler200 deu TAT/allowlist rong");

console.log(`PASS ${n} nhom executor phe3 G09`);
