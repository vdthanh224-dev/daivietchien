// G09 staging: chuan nhan + chan 5 khoa lech + tuoc context client.
// Co chi bat TRONG tien trinh test; mac dinh van TAT/allowlist rong.
import assert from "node:assert/strict";
import {
  HANDLER200_REGISTRY as R, handler200Summary, configureHandler200,
  handler200ConfigSummary, precheckHandler200, findHandler200,
  KHOA_LECH_NHAN_G09, tuocContextClient, TRUONG_CONTEXT_CLIENT_G09,
} from "./functions/game-engine/src/handler200.js";
let n = 0; const ok = (s) => console.log(`PASS ${++n}. ${s}`);
const base = (r, extra = {}) => ({ skillId: r.key, actorHeroCode: r.heroCode,
  actorAlive: true, targetAlive: true, targetId: "p2", actorId: "p1",
  relation: "dich", players: [{ id: "p1", alive: true }, { id: "p2", alive: true }], ...extra });

// 1. Chuan 100/200/2 slot + dem nhan 46/150/5
const s = handler200Summary();
assert.deepEqual([s.heroes, s.skills, s.slot1, s.slot2, s.slot3], [100, 200, 100, 100, 0]);
assert.equal(s.chuaPolicy, 46); assert.equal(s.chuaHieuUngEngine, 150);
assert.equal(s.lechNhanChoPhan, 5);
for (const fc of [...new Set(R.map(r => r.factionCode))]) {
  const sub = R.filter(r => r.factionCode === fc);
  assert.equal(new Set(sub.map(r => r.heroCode)).size, 25, fc);
  assert.equal(sub.length, 50, fc);
}
ok("100 tuong/200 ky nang/2 slot/slot3=0, 4 phe 25/50, chuaPolicy=46 chuaHieuUng=150 lechNhan=5");

// 2. Nhan 5 khoa dung hanh vi that, van nam trong 46/150
assert.deepEqual([...KHOA_LECH_NHAN_G09].sort(),
  ["CT0010_BACH_VIET","CT0010_CHAN_TINH","CT0010_CO_LOA","CT0010_DAN_THAN","CT0010_LONG_NGONG"]);
for (const k of KHOA_LECH_NHAN_G09) {
  const r = findHandler200(k);
  assert.equal(r.lechNhan, true, k);
  assert.equal(r.policyTrangThai, "CHUA_CO_POLICY_CHUAN", k);
  assert.equal(r.hieuUngTrangThai, "CHUA_THI_CONG_ENGINE", k);
  assert.match(r.nhanTienKiem, /LEGACY_ENGINE.*CHO_PHAN/, k);
}
assert.equal(R.filter(r => r.lechNhan).length, 5);
ok("5 khoa lech nhan ghi ro LEGACY_ENGINE trong policyPhe1 cho phan, dem chinh khong doi");

// 3. Co mac dinh TAT + allowlist rong -> null nhuong legacy (ke ca 5 khoa)
configureHandler200();
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
for (const k of KHOA_LECH_NHAN_G09) assert.equal(precheckHandler200(base(findHandler200(k))), null, k);
ok("mac dinh co TAT/allowlist rong: 5 khoa tra null, legacy nguyen ven");

// 4. Bat co+allowlist (chi trong test) -> 5/5 chan CHO_PHAN_NHAN_TIEN_KIEM
configureHandler200({ enabled: true, skills: [...KHOA_LECH_NHAN_G09] });
for (const k of KHOA_LECH_NHAN_G09) {
  const out = precheckHandler200(base(findHandler200(k)));
  assert.equal(out?.code, "CHO_PHAN_NHAN_TIEN_KIEM", k);
  // neo sai tuong -> null, khong gan sai; mat skill -> null
  assert.equal(precheckHandler200({ ...base(findHandler200(k)), actorHeroCode: "HERO_9999" }), null, k);
  assert.equal(precheckHandler200({ ...base(findHandler200(k)), actorLost: true }), null, k);
}
ok("bat co trong test: 5/5 chan CHO_PHAN_NHAN_TIEN_KIEM; neo sai/mat skill -> null");

// 5. Probe 46/46 fail-closed co ma (truoc G09: 41/46, 5 qua nhuong legacy)
const chua = R.filter(r => r.policyTrangThai === "CHUA_CO_POLICY_CHUAN");
configureHandler200({ enabled: true, skills: chua.map(r => r.key) });
const codes = {}; let passNull = [];
for (const r of chua) {
  const out = precheckHandler200(base(r));
  const code = out ? out.code : "NULL";
  codes[code] = (codes[code] || 0) + 1; if (!out) passNull.push(r.key);
}
assert.deepEqual(passNull, []); assert.equal(codes.CHO_PHAN_NHAN_TIEN_KIEM, 5);
console.log("   codes46 =", JSON.stringify(codes));
ok("46/46 chua policy fail-closed co ma, 0 khoa qua tien-kiem nhuong legacy");

// 6. Tuoc context client: moi truong cam bi bo, truong hop le giu nguyen
const tiem = { mode: "GIVE", stance: "CONG" };
for (const k of TRUONG_CONTEXT_CLIENT_G09) tiem[k] = { gia: true };
const sach = tuocContextClient(tiem);
assert.deepEqual(sach, { mode: "GIVE", stance: "CONG" });
assert.deepEqual(tuocContextClient(null), {}); assert.deepEqual(tuocContextClient([1]), {});
assert.deepEqual(tuocContextClient("rac"), {});
ok(`tuocContextClient bo ${TRUONG_CONTEXT_CLIENT_G09.length} truong context/ve/team, giu lua chon hop le, null-safe`);

// 7. Mutation: client tiem phe2Ctx/phe3Context/prompt ma khong co
// serverContext (engine cap) -> van fail-closed thieu context server.
const phe2 = R.find(r => r.nguon?.startsWith("PHE2-") && !r.key.startsWith("DD47_"));
const phe3 = R.find(r => r.policyTrangThai === "POLICY_PHE3");
assert.ok(phe2 && phe3, "can khoa phe2/phe3 de mutation");
configureHandler200({ enabled: true, skills: [phe2.key, phe3.key] });
let out = precheckHandler200(base(phe2, { phe2Ctx: { actor: { id: "p1", team: "A" } } }));
assert.equal(out?.code, "CHUA_CO_CTX_HIEU_UNG_PHE2", "client tiem phe2Ctx phai bi bo qua");
out = precheckHandler200(base(phe3, { options: { phe3Context: { actor: { id: "p1", team: "A" } } } }));
assert.equal(out?.code, "THIEU_NGU_CANH_PHE3", "client tiem phe3Context phai bi bo qua");
// serverContext=true (engine) + ctx -> khong con ma thieu-context
out = precheckHandler200(base(phe2, { serverContext: true, phe2Ctx: {} }));
assert.notEqual(out?.code, "CHUA_CO_CTX_HIEU_UNG_PHE2");
ok("mutation tiem phe2Ctx/phe3Context khong serverContext bi chan; co serverContext moi duoc xet ctx");

// 8. Tat co lai sau test, xac nhan trang thai cuoi TAT/rong
configureHandler200();
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
ok("ket thuc test co TAT/allowlist rong (khong mo co that)");
console.log(`G09-RESULT PASS ${n} nhom`);
