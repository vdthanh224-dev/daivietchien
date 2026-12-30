// Test G09 DD51/DD149 làn04: đối chiếu 41/46, thang DD139, cổng tắt, khóa loại ST.
import assert from "node:assert";
import {
  configureAiPolicyThang, aiPolicyThangSummary, doiChieuPolicyHandler,
  doiChieuThang, tinhCoThang, evaluateAiPolicyThang, POLICIES,
} from "./functions/game-engine/src/aiPolicyHandlerThangG09.js";
import { MAPPING, handlerDd47ConfigSummary } from "./functions/game-engine/src/handlerDd47.js";

let groups = 0; const ok = (name, fn) => { fn(); groups++; console.log("PASS", name); };

ok("1 doi-chieu 41 skill/46 vai tro DD202", () => {
  const r = doiChieuPolicyHandler();
  assert.deepEqual(r, { ok: true, lech: [] });
  const s = aiPolicyThangSummary();
  assert.equal(s.policies, 41); assert.equal(s.skills, 41);
  assert.equal(s.roles, 46); assert.equal(s.policyRoles, 46);
});

ok("2 policy dinh tinh khong so can bang", () => {
  const walk = (x) => { assert.notEqual(typeof x, "number"); if (x && typeof x === "object") Object.values(x).forEach(walk); };
  POLICIES.forEach(walk);
});

ok("3 thang DD139 toan bo so handler", () => {
  const r = doiChieuThang();
  assert.equal(r.ok, true, JSON.stringify(r.lech));
  assert.deepEqual(r.theoLoai, { KHAC: 31, HOI: 12, TAN_CONG: 8, TU_THANG: 3, GIAM: 8 });
  const sung = MAPPING.find((m) => m.skillNguon === "Súng Thần Cơ");
  assert.equal(sung.so[0].dich, 235); // 94 x2.5, khong tu ha
  const pho = MAPPING.find((m) => m.skillNguon === "Phò Mã Lý");
  assert.equal(pho.so[0].dich, 125);
});

ok("4 co thang: tan cong x2.5, giam giu nguyen", () => {
  const r = tinhCoThang({ donTanCongGoc: 80, phanGiam: 85, mauMucTieu: 400 });
  assert.equal(r.donDaThang, 200); assert.equal(r.satThuong, 115); // 200-85, giam khong thanh 212.5
  assert.equal(r.flags["don-du-lon-so-voi-phan-giam"], true);
  assert.equal(r.flags["sap-bi-ha-guc"], false);
  const truc = tinhCoThang({ donTanCongGoc: 94, phanGiam: 85, mauMucTieu: 200, nhanhSatThuong: "mat-mau-truc-tiep" });
  assert.equal(truc.satThuong, 235); assert.equal(truc.flags["sap-bi-ha-guc"], true);
  const quaTri = tinhCoThang({ donTanCongGoc: 94, mauMucTieu: 200, nhanhSatThuong: "qua-tri", triMucTieu: 80 });
  assert.ok(Math.abs(quaTri.satThuong - 130.5556) < 0.001);
  assert.equal(quaTri.flags["sap-bi-ha-guc"], false); // cung mau 200, khac nhanh khac co
  assert.equal(tinhCoThang({ donTanCongGoc: "x" }).ok, false);
  assert.equal(tinhCoThang({ donTanCongGoc: 94, nhanhSatThuong: "la" }).code, "NHANH_SAT_THUONG_LA");
});

ok("5 cong tat mac dinh + allowlist rong", () => {
  assert.deepEqual(handlerDd47ConfigSummary(), { enabled: false, allowlist: [] });
  const s = aiPolicyThangSummary();
  assert.equal(s.enabled, false); assert.deepEqual(s.allowlist, []);
  assert.equal(evaluateAiPolicyThang("An Biên", {}, {}, null).code, "CO_TAT");
  configureAiPolicyThang({ enabled: true, skills: [] });
  assert.equal(evaluateAiPolicyThang("An Biên", {}, {}, null).code, "CO_TAT");
});

ok("6 bat trong test: Sung/Pho Ma fail-closed chua khoa loai ST", () => {
  configureAiPolicyThang({ enabled: true, skills: ["Súng Thần Cơ", "Phò Mã Lý", "An Biên", "__proto__", "constructor"] });
  assert.deepEqual(aiPolicyThangSummary().allowlist, ["An Biên", "Phò Mã Lý", "Súng Thần Cơ"]);
  assert.equal(evaluateAiPolicyThang("Súng Thần Cơ", {}, {}, { cua: "phan-xet-lat", flags: {} }).code, "LOAI_SAT_THUONG_CHUA_KHOA");
  assert.equal(evaluateAiPolicyThang("Phò Mã Lý", {}, {}, null).code, "LOAI_SAT_THUONG_CHUA_KHOA");
  assert.equal(evaluateAiPolicyThang("Tiết Độ", {}, {}, null).code, "NGOAI_ALLOWLIST");
});

ok("7 bat trong test: dung cua/co/phia thi DAT, sai thi chan", () => {
  const p = POLICIES.find((x) => x.skill === "An Biên");
  const flags = Object.fromEntries(p.dieuKienKich.map((f) => [f, true]));
  const actor = { id: 1, team: 1, alive: true };
  const ally = { id: 2, team: 1, alive: true };
  const enemy = { id: 3, team: 2, alive: true };
  const ctx = { cua: p.cua, flags };
  assert.equal(evaluateAiPolicyThang("An Biên", actor, { "nguoi-nhan-buff": ally }, ctx).code, "DAT");
  assert.notEqual(evaluateAiPolicyThang("An Biên", actor, { "nguoi-nhan-buff": enemy }, ctx).code, "DAT");
  assert.equal(evaluateAiPolicyThang("An Biên", actor, { "nguoi-nhan-buff": ally }, { cua: "sai", flags }).code, "SAI_CUA");
  assert.equal(evaluateAiPolicyThang("An Biên", actor, { "nguoi-nhan-buff": ally }, { cua: p.cua, flags: {} }).code, "DIEU_KIEN_CHUA_DU");
  assert.equal(evaluateAiPolicyThang("An Biên", actor, {}, ctx).ok, false);
});

ok("8 tat lai cuoi test", () => {
  configureAiPolicyThang({ enabled: false, skills: [] });
  const s = aiPolicyThangSummary();
  assert.equal(s.enabled, false); assert.deepEqual(s.allowlist, []);
});

console.log(`ALL PASS ${groups} groups`);
