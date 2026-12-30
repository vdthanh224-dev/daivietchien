// G09 lan11: executor ke hoach kho song lon phe1 (co TAT/rong mac dinh).
import assert from "node:assert/strict";
import {
  CUM_EXECUTOR_PHE1_G09, configureExecutorPhe1G09,
  executorPhe1ConfigSummaryG09, executorPhe1SummaryG09,
  keHoachExecutorPhe1G09,
} from "./functions/game-engine/src/executorPhe1G09.js";
import { REGISTRY_PHE1, findPhe1 } from "./functions/game-engine/src/policyPhe1.js";
import {
  descriptorSummaryG09, descriptorConfigSummaryG09, findDescriptorG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import { handler200ConfigSummary } from "./functions/game-engine/src/handler200.js";

let n = 0;
const ok = (msg) => console.log(`ok ${++n} - ${msg}`);
const NOW = 1_000_000;

function inputHopLe(key) {
  const r = findPhe1(key);
  const input = {
    skillId: key, serverContext: true, now: NOW,
    actor: { id: "p1", team: "A", alive: true, heroCode: r.heroCode },
    target: { id: "p2", team: "A", alive: true },
  };
  if (r.prompt !== "khong") {
    input.prompt = { promptId: "pr1", nguoiChon: "p2", hetHan: NOW + 60000 };
  }
  if (r.cucTri) {
    const t = r.cucTri.truong;
    const gia = r.cucTri.chon === "xa-nhat" ? [0, 3, 2, 9]
      : r.cucTri.chon === "gan-nhat" ? [0, 1, 2, 9]
      : r.cucTri.chon === "it-nhat" ? [5, 1, 3, 9] : [4, 2, 3, 5];
    input.players = [
      { id: "p1", team: "A", alive: true, [t]: gia[0] },
      { id: "p2", team: "A", alive: true, [t]: gia[1] },
      { id: "p3", team: "A", alive: true, [t]: gia[2] },
      { id: "p4", team: "B", alive: true, [t]: gia[3] },
    ];
  }
  return input;
}

// 1. Cum = 7/7 khoa policy chuan phe1; su that con lai khong doi
const s = executorPhe1SummaryG09();
assert.deepEqual(s, {
  cum: 7, khoaDuyNhat: 7, tuong: 5, slot1: 4, slot2: 3, slot3: 0,
  so: 11, coCucTri: 4, coPrompt: 3, phe1Tong: 50, phe1ChuaPolicy: 43,
  thiHanhHieuUng: 0,
});
for (const k of CUM_EXECUTOR_PHE1_G09) {
  const d = findDescriptorG09(k);
  assert.equal(d.policySanSang, true, k);
  assert.equal(d.lechNhan, false, k);
  assert.equal(d.hieuUngSanSang, false, k); // ke hoach kho != da thi cong
  const r = findPhe1(k);
  assert.equal(r.thangTrangThai, "DA_CHOT_DD47", k);
  assert.ok(r.soDd47.every((x) => x.loai !== "TAN_CONG"
    && x.dich === x.goc * x.heSo), k);
}
const d = descriptorSummaryG09();
assert.equal(d.tong, 200); assert.equal(d.tuong, 100); assert.equal(d.slot3, 0);
assert.equal(d.chuaPolicy, 46); assert.equal(d.lechNhan, 5);
assert.equal(d.chuaHieuUngEngine, 150); assert.equal(d.keHoachHieuUngPhe2, 50);
assert.equal(d.sanSangTienKiem, 0); assert.equal(d.thiHanhHieuUng, 0);
ok("cum phe1 7/7 policy chuan (5 tuong slot 4+3, 11 so, cucTri 4, prompt 3); con 43 phe1 chua policy, tong 46/150, san sang 0/200");

// 2. Mac dinh TAT/rong: 50/50 phe1 nhuong legacy
assert.deepEqual(executorPhe1ConfigSummaryG09(), { enabled: false, allowlist: [] });
for (const r of REGISTRY_PHE1) {
  const out = keHoachExecutorPhe1G09(inputHopLe(r.key));
  assert.equal(out.quyetDinh, "NHUONG_LEGACY", r.key);
  assert.equal(out.thiHanhHieuUng, false); assert.equal(out.dotBien, false);
}
ok("mac dinh TAT/rong: 50/50 phe1 nhuong legacy, 0 thi hanh");

// 3. Bat trong test: 7/7 ke hoach kho, snapshot nguyen ven, plan dong bang
configureExecutorPhe1G09({ enabled: true, skills: [...CUM_EXECUTOR_PHE1_G09] });
for (const k of CUM_EXECUTOR_PHE1_G09) {
  const input = inputHopLe(k);
  const truoc = JSON.stringify(input);
  const out = keHoachExecutorPhe1G09(input);
  assert.equal(out.quyetDinh, "KE_HOACH_KHO", `${k}: ${out.code}`);
  assert.equal(out.thiHanhHieuUng, false); assert.equal(out.dotBien, false);
  assert.equal(out.relation, "dong-minh-khac", k);
  assert.deepEqual(out.so, findPhe1(k).soDd47, k);
  assert.equal(JSON.stringify(input), truoc, k);
  assert.ok(Object.isFrozen(out) && Object.isFrozen(out.so), k);
}
ok("bat trong test: 7/7 KE_HOACH_KHO dong bang, so dich DD47 giu nguyen, input khong dot bien");

// 4. Allowlist loc khoa chua phan: 43 chua policy + 5 lech + phe khac + prototype
const chuaPolicy = REGISTRY_PHE1.filter((r) => !CUM_EXECUTOR_PHE1_G09.includes(r.key))
  .map((r) => r.key);
assert.equal(chuaPolicy.length, 43);
const cfg = configureExecutorPhe1G09({
  enabled: true,
  skills: [...chuaPolicy, "DD47_THAI_SU_QUYEN", "__proto__", "constructor", "KHOA_LA"],
});
assert.deepEqual(cfg.allowlist, []);
for (const k of chuaPolicy) {
  assert.equal(keHoachExecutorPhe1G09(inputHopLe(k)).quyetDinh,
    "NHUONG_LEGACY", k); // chua phan: khong lap ke hoach, legacy nguyen ven
}
ok("allowlist loc 43 chua policy (gom 5 lech nhan/5 side CHUA_RO/thang H13) + phe khac/prototype: rong, fail-closed");

// 5. Mutation chan dung ma (bat + allowlist cum)
configureExecutorPhe1G09({ enabled: true, skills: [...CUM_EXECUTOR_PHE1_G09] });
const K = "DD47_TO_LICH"; // cucTri xa-nhat, prompt khong
const KP = "DD47_CHIA_XA"; // prompt, khong cucTri
const ca = [];
const them = (ten, sua, code, key = K) => ca.push([ten, sua, code, key]);
them("truong la", (i) => { i.soClient = 999; }, "EXECUTOR_TRUONG_LA");
them("thieu serverContext", (i) => { i.serverContext = false; }, "THIEU_SERVER_CONTEXT_EXECUTOR");
them("descriptor tu thi hanh", (i) => {
  i.descriptor = { ...findDescriptorG09(K), thiHanhHieuUng: true };
}, "DESCRIPTOR_TU_THI_HANH");
them("descriptor sai khoa", (i) => {
  i.descriptor = { ...findDescriptorG09(KP) };
}, "DESCRIPTOR_KHONG_KHOP_KHOA");
them("sai neo tuong", (i) => { i.actor.heroCode = "HERO_999"; }, "SAI_NEO_TUONG_PHE1");
them("actor chet", (i) => { i.actor.alive = false; }, "ACTOR_DA_CHET");
them("muc tieu chet", (i) => { i.target.alive = false; }, "MUC_TIEU_DA_CHET");
them("muc tieu dich", (i) => { i.target.team = "B"; }, "SAI_PHIA_MUC_TIEU");
them("ban than cho dong-minh-khac", (i) => { i.target.id = "p1"; }, "SAI_PHIA_MUC_TIEU");
them("relation tiem", (i) => { i.target.relation = "dong-minh-khac"; }, "NGUOI_TRUONG_LA");
them("ep kieu id", (i) => { i.target.id = 2; i.players[1].id = 2; }, "DANH_TINH_RAC_HOAC_LECH_KIEU");
them("thieu players cuc tri", (i) => { delete i.players; }, "THIEU_DU_LIEU_CUC_TRI");
them("sai cuc tri xa nhat", (i) => { i.players[2].kcTuActor = 8; }, "SAI_CUC_TRI");
them("player truong la", (i) => { i.players[1].relation = "dich"; }, "PLAYER_TRUONG_LA");
them("players thua", (i) => { i.players = []; }, "PLAYERS_THUA_KHONG_CAN_CUC_TRI", KP);
them("thieu prompt", (i) => { delete i.prompt; }, "CHO_NGUOI_CHOI_CHON", KP);
them("prompt sai nguoi", (i) => { i.prompt.nguoiChon = "p9"; }, "PROMPT_SAI_NGUOI", KP);
them("prompt het han", (i) => { i.prompt.hetHan = NOW - 1; }, "PROMPT_HET_HAN", KP);
them("prompt da tieu thu", (i) => { i.prompt.daTieuThu = true; }, "PROMPT_DA_TIEU_THU", KP);
them("prompt truong la", (i) => { i.prompt.so = 50; }, "PROMPT_TRUONG_LA", KP);
them("prompt thua", (i) => {
  i.prompt = { promptId: "x", nguoiChon: "p1", hetHan: NOW + 1 };
}, "PROMPT_THUA_KHONG_CAN");
for (const [ten, sua, code, key] of ca) {
  const input = inputHopLe(key);
  sua(input);
  const truoc = JSON.stringify(input);
  const out = keHoachExecutorPhe1G09(input);
  assert.equal(out.quyetDinh, "CHAN_FAIL_CLOSED", ten);
  assert.equal(out.code, code, `${ten}: ${out.code} != ${code}`);
  assert.equal(out.thiHanhHieuUng, false); assert.equal(out.dotBien, false);
  assert.equal(JSON.stringify(input), truoc, ten);
}
// prototype la
const protoInput = Object.assign(Object.create({ x: 1 }), inputHopLe(K));
assert.equal(keHoachExecutorPhe1G09(protoInput).code, "EXECUTOR_SAI_PROTOTYPE");
ok(`mutation ${ca.length + 1} ca chan dung ma truoc dot bien, input nguyen ven`);

// 6. Tra co ve TAT/rong; descriptor + handler200 van TAT/rong
configureExecutorPhe1G09({ enabled: false, skills: [] });
assert.deepEqual(executorPhe1ConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
const h = handler200ConfigSummary();
assert.equal(h.enabled, false); assert.deepEqual(h.allowlist, []);
for (const k of CUM_EXECUTOR_PHE1_G09) {
  assert.equal(keHoachExecutorPhe1G09(inputHopLe(k)).quyetDinh, "NHUONG_LEGACY", k);
}
ok("cuoi test executor phe1 + descriptor + handler200 deu TAT/allowlist rong");

console.log(`PASS ${n} nhom - executor phe1 G09 lan11`);
