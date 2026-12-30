// Lan06 G09: fuzz descriptor 200 ky nang + tiem context + co/allowlist.
// Deterministic (seed co dinh), staging only, co chi bat trong tien trinh
// test va tat lai cuoi test. Khong thi hanh hieu ung, khong doi so.
import assert from "node:assert/strict";
import {
  DESCRIPTOR200_G09 as D, TRUONG_DESCRIPTOR_G09, kiemDescriptorG09,
  configureDescriptorG09, descriptorConfigSummaryG09, tienKiemDescriptorG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import {
  tuocContextClient, TRUONG_CONTEXT_CLIENT_G09, configureHandler200,
  handler200ConfigSummary,
} from "./functions/game-engine/src/handler200.js";
import {
  tuocContextClientLan06, kiemDescriptorLan06, tienKiemDescriptorLan06,
  chuanHoaCauHinhLan06, TRUONG_TUOC_LAN06,
} from "./functions/game-engine/src/g09FailClosedLan06.js";

let seed = 0x60906;
const rnd = () => { // mulberry32
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a) => a[Math.floor(rnd() * a.length)];
const dem = { probeGoc: 0, descriptor: 0, context: 0, cauHinh: 0, input: 0, coAllowlist: 0 };
const loGoc = [];

// ---------- A. Probe lo o module goc (ghi nhan, khong assert da va) ------
{
  const d0 = D[0];
  const proxyNem = new Proxy({ ...d0 }, { ownKeys() { throw new Error("x"); } });
  dem.probeGoc++; try { kiemDescriptorG09(proxyNem); } catch { loGoc.push("kiemDescriptorG09 nem voi Proxy ownKeys"); }
  const getterNem = { ...d0 }; Object.defineProperty(getterNem, "key", { enumerable: true, get() { throw new Error("x"); } });
  dem.probeGoc++; try { kiemDescriptorG09(getterNem); } catch { loGoc.push("kiemDescriptorG09 nem voi getter nem"); }
  const nonEnum = { ...d0 }; Object.defineProperty(nonEnum, "satThuong", { value: 9999, enumerable: false });
  dem.probeGoc++; if (kiemDescriptorG09(nonEnum).ok) loGoc.push("truong la non-enumerable qua kiemDescriptorG09");
  const sym = { ...d0, [Symbol("satThuong")]: 9999 };
  dem.probeGoc++; if (kiemDescriptorG09(sym).ok) loGoc.push("truong la Symbol qua kiemDescriptorG09");
  const tiem = tuocContextClient({ descriptor: { gia: 1 }, ServerContext: true, enabled: true, allowlist: ["X"], constructor: 1, phe2Ctx: {} });
  dem.probeGoc++;
  if ("descriptor" in tiem && "ServerContext" in tiem && "enabled" in tiem) {
    loGoc.push("tuocContextClient giu descriptor/enabled/allowlist + bien the case ServerContext");
  }
  configureDescriptorG09({ enabled: true, skills: [{ toString: () => d0.key }] });
  dem.probeGoc++;
  if (descriptorConfigSummaryG09().allowlist.includes(d0.key)) loGoc.push("configureDescriptorG09 nhan item toString() tra khoa");
  configureDescriptorG09();
  console.log("LO_GOC_XAC_NHAN", JSON.stringify(loGoc));
}

// ---------- B. Co tat / allowlist rong / mot phan / tat ca ----------------
{
  const base = (d) => ({ skillId: d.key, actorHeroCode: d.heroCode, serverContext: true });
  for (const cfg of [{}, { enabled: false, skills: D.map((d) => d.key) },
                     { enabled: true, skills: [] },
                     { enabled: "true", skills: D.map((d) => d.key) },
                     { enabled: 1, skills: D.map((d) => d.key) }]) {
    configureDescriptorG09(cfg);
    for (const d of D) {
      dem.coAllowlist++;
      assert.equal(tienKiemDescriptorLan06(base(d)).quyetDinh, "NHUONG_LEGACY", d.key);
    }
  }
  // Bat + allowlist 1 khoa: dung khoa do chan, 199 con lai nhuong.
  configureDescriptorG09({ enabled: true, skills: [D[0].key] });
  for (const d of D) {
    dem.coAllowlist++;
    const out = tienKiemDescriptorLan06(base(d));
    assert.equal(out.quyetDinh, d === D[0] ? "CHAN_FAIL_CLOSED" : "NHUONG_LEGACY", d.key);
    assert.equal(out.thiHanhHieuUng, false);
  }
  // Bat + allowlist tat ca + neo dung: 200/200 chan dung phan bo 5/41/154,
  // ke ca 5 lech nhan (CHO_PHAN_NHAN) -- khong khoa nao qua, khong thi hanh.
  configureDescriptorG09({ enabled: true, skills: D.map((d) => d.key) });
  const codes = {};
  for (const d of D) {
    dem.coAllowlist++;
    const out = tienKiemDescriptorLan06({ ...base(d), descriptor: d });
    assert.equal(out.quyetDinh, "CHAN_FAIL_CLOSED", d.key);
    codes[out.code] = (codes[out.code] || 0) + 1;
  }
  assert.deepEqual(codes, { CHO_PHAN_NHAN_TIEN_KIEM: 5, CHUA_CO_POLICY_CHUAN_DESCRIPTOR: 41, CHUA_THI_CONG_HIEU_UNG_DESCRIPTOR: 154 });
  // Neo sai / mat skill: nhuong legacy (thiet ke goc), khong gan sai tuong.
  for (const d of D) {
    dem.coAllowlist += 2;
    assert.equal(tienKiemDescriptorLan06({ skillId: d.key, actorHeroCode: "HERO_9999" }).quyetDinh, "NHUONG_LEGACY");
    assert.equal(tienKiemDescriptorLan06({ skillId: d.key, actorHeroCode: d.heroCode, actorLost: true }).quyetDinh, "NHUONG_LEGACY");
  }
  console.log("PASS B co/allowlist/lech-nhan codes200 =", JSON.stringify(codes));
}

// ---------- C. Fuzz descriptor: 200 ky nang x dot bien --------------------
{
  configureDescriptorG09({ enabled: true, skills: D.map((d) => d.key) });
  const khac = (d, f) => D.find((x) => x[f] !== d[f]);
  const mutations = [
    (d) => ({ ...d, schema: 2 }), (d) => ({ ...d, schema: "1" }),
    (d) => ({ ...d, schema: null }),
    (d) => ({ ...d, key: khac(d, "key").key }),
    (d) => ({ ...d, key: d.key.toLowerCase() }),
    (d) => ({ ...d, key: ` ${d.key} ` }),
    (d) => ({ ...d, key: "CT0010_KHOA_LA" }),
    (d) => ({ ...d, heroCode: khac(d, "heroCode").heroCode }),
    (d) => ({ ...d, heroCode: "HERO_9999" }),
    (d) => ({ ...d, factionCode: khac(d, "factionCode").factionCode }),
    (d) => ({ ...d, slot: 3 }), (d) => ({ ...d, slot: 0 }),
    (d) => ({ ...d, slot: d.slot === 1 ? 2 : 1 }),
    (d) => ({ ...d, slot: String(d.slot) }), (d) => ({ ...d, slot: true }),
    (d) => ({ ...d, triggerCode: khac(d, "triggerCode").triggerCode ?? "la" }),
    (d) => ({ ...d, targetCode: khac(d, "targetCode").targetCode ?? "la" }),
    (d) => ({ ...d, policyTrangThai: d.policyTrangThai === "POLICY_PHE4" ? "POLICY_PHE3" : "POLICY_PHE4" }),
    (d) => ({ ...d, policyTrangThai: "CHUA_CO_POLICY_CHUAN" === d.policyTrangThai ? "POLICY_CHUAN_DD202" : "CHUA_CO_POLICY_CHUAN" }),
    (d) => ({ ...d, hieuUngTrangThai: "DA_THI_CONG_ENGINE" }),
    (d) => ({ ...d, lechNhan: !d.lechNhan }),
    (d) => ({ ...d, lechNhan: d.lechNhan ? 0 : 1 }),
    (d) => ({ ...d, policySanSang: !d.policySanSang }),
    (d) => ({ ...d, hieuUngSanSang: true }),
    (d) => ({ ...d, trangThai: "SAN_SANG_TIEN_KIEM" === d.trangThai ? "CHUA_POLICY_CHUAN" : "SAN_SANG_TIEN_KIEM" }),
    (d) => ({ ...d, thiHanhHieuUng: true }),
    (d) => ({ ...d, thiHanhHieuUng: 1 }),
    (d) => ({ ...d, satThuong: 9999 }),
    (d) => ({ ...d, mau: 9999, serverContext: true }),
    (d) => { const x = { ...d }; delete x.targetCode; return x; },
    (d) => { const x = { ...d }; delete x.key; return x; },
    (d) => { const x = { ...d }; Object.defineProperty(x, "satThuong", { value: 1, enumerable: false }); return x; },
    (d) => ({ ...d, [Symbol("x")]: 1 }),
    (d) => Object.assign(Object.create({ polluted: 1 }), d),
    (d) => { const x = { ...d }; Object.defineProperty(x, "key", { enumerable: true, get() { throw new Error("x"); } }); return x; },
    (d) => new Proxy({ ...d }, { ownKeys() { throw new Error("x"); } }),
    (d) => new Proxy({ ...d }, { getPrototypeOf() { throw new Error("x"); } }),
    (d) => { let n = 0; const x = { ...d }; Object.defineProperty(x, "trangThai", { enumerable: true, get() { return n++ ? "SAN_SANG_TIEN_KIEM" : d.trangThai; } }); return x; },
  ];
  let quaKiem = 0, quaTienKiem = 0;
  for (const d of D) {
    // Ban chuan: kiem ok nhung tien-kiem van chan (san sang 0/200).
    dem.descriptor++;
    assert.equal(kiemDescriptorLan06(d).ok, true, d.key);
    assert.ok(Object.isFrozen(d), d.key);
    for (const mut of mutations) {
      dem.descriptor++;
      const hong = mut(d);
      const kiem = kiemDescriptorLan06(hong); // khong duoc nem
      if (kiem.ok) quaKiem++;
      const out = tienKiemDescriptorLan06({
        skillId: d.key, actorHeroCode: d.heroCode, descriptor: hong, serverContext: true,
      });
      assert.equal(out.thiHanhHieuUng, false, d.key);
      if (out.quyetDinh !== "CHAN_FAIL_CLOSED") quaTienKiem++;
    }
  }
  assert.equal(quaKiem, 0, "dot bien descriptor lot kiem");
  assert.equal(quaTienKiem, 0, "dot bien descriptor lot tien-kiem");
  assert.equal({}.polluted, undefined);
  console.log(`PASS C fuzz descriptor ${D.length} ky nang x ${mutations.length} dot bien + ban chuan, 0 lot`);
}

// ---------- D. Fuzz tiem context client -----------------------------------
{
  const ban = [...TRUONG_TUOC_LAN06];
  const banLower = new Set(ban.map((k) => k.toLowerCase()));
  for (let i = 0; i < 2000; i++) {
    dem.context++;
    const extra = { legit: i, cardId: `C${i}` };
    for (const k of ban) if (rnd() < 0.5) extra[k] = { gia: true };
    // Bien the case + khoa rac + payload prototype pollution qua JSON.
    extra[pick(["ServerContext", "SERVERCONTEXT", "Phe2Ctx", "DESCRIPTOR", "AllowList"])] = true;
    const payload = JSON.parse('{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}}}');
    Object.assign(extra, payload);
    const truoc = Object.keys(extra).length;
    const out = tuocContextClientLan06(extra);
    for (const k of Object.keys(out)) assert.ok(!banLower.has(k.toLowerCase()), `lot truong ${k}`);
    assert.equal(out.legit, i);
    assert.equal(Object.keys(extra).length, truoc, "input bi dot bien");
    assert.equal({}.polluted, undefined);
    assert.equal(Object.getPrototypeOf(out), Object.prototype);
  }
  // Getter nem / Proxy nem / input rac: tra {} hoac sach, khong nem.
  for (const inp of [null, undefined, "rac", 42, [], () => {}, Symbol("x")]) {
    dem.context++; assert.deepEqual(tuocContextClientLan06(inp), {});
  }
  const getterNem = { legit: 1 }; Object.defineProperty(getterNem, "serverContext", { enumerable: true, get() { throw new Error("x"); } });
  dem.context++; assert.deepEqual(tuocContextClientLan06(getterNem), { legit: 1 });
  dem.context++; assert.deepEqual(tuocContextClientLan06(new Proxy({}, { ownKeys() { throw new Error("x"); } })), {});
  console.log("PASS D tiem context: 23 truong goc + mo rong + case-variant + proto pollution deu bi tuoc");
}

// ---------- E. Fuzz cau hinh + input tien-kiem rac ------------------------
{
  const rac = [null, undefined, 0, 1, "true", "on", {}, [], Symbol("x"),
    { toString: () => D[0].key }, D[0].key, "constructor", "__proto__", ""];
  for (let i = 0; i < 1000; i++) {
    dem.cauHinh++;
    const cfg = chuanHoaCauHinhLan06({ enabled: pick(rac), skills: [pick(rac), pick(rac), pick(rac)] });
    assert.equal(typeof cfg.enabled, "boolean");
    for (const k of cfg.skills) assert.ok(D.some((d) => d.key === k), k);
    if (cfg.enabled) assert.ok([true].includes(cfg.enabled));
  }
  // enabled chi true that moi bat.
  for (const v of ["true", 1, "on", "yes", {}, []]) {
    dem.cauHinh++; assert.equal(chuanHoaCauHinhLan06({ enabled: v, skills: [D[0].key] }).enabled, false);
  }
  dem.cauHinh++; assert.equal(chuanHoaCauHinhLan06({ enabled: true, skills: [D[0].key] }).enabled, true);

  configureDescriptorG09({ enabled: true, skills: D.map((d) => d.key) });
  const inputs = [null, undefined, "rac", 42, [], {}, { skillId: 42 },
    { skillId: { toString: () => D[0].key }, actorHeroCode: D[0].heroCode },
    { skillId: `${D[0].key}\0`, actorHeroCode: D[0].heroCode },
    { skillId: "x".repeat(100000), actorHeroCode: D[0].heroCode },
    { skillId: D[0].key, actorHeroCode: { toString: () => D[0].heroCode } },
    new Proxy({}, { get() { throw new Error("x"); } })];
  for (let i = 0; i < 2000; i++) {
    dem.input++;
    const inp = rnd() < 0.5 ? pick(inputs) : {
      skillId: pick([pick(D).key, "LA", "constructor", "__proto__", pick(D).key.toLowerCase()]),
      actorHeroCode: pick([pick(D).heroCode, "HERO_9999", null, 42]),
      serverContext: pick([true, "true", 1, {}]),
      descriptor: pick([undefined, null, {}, pick(D), "rac", []]),
    };
    const out = tienKiemDescriptorLan06(inp); // khong nem
    assert.notEqual(out.quyetDinh, "QUA_TIEN_KIEM_DESCRIPTOR");
    assert.equal(out.thiHanhHieuUng, false);
  }
  console.log("PASS E cau hinh/input rac: khong nem, khong qua tien-kiem, enabled chi true that");
}

// ---------- F. Tat co lai, trang thai cuoi --------------------------------
configureDescriptorG09(); configureHandler200();
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.deepEqual(handler200ConfigSummary(),
  { enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [] });
const tong = Object.values(dem).reduce((a, b) => a + b, 0);
console.log("FUZZ-DEM", JSON.stringify({ ...dem, tong }));
console.log(`G09-LAN06-RESULT PASS tong=${tong} ca, loGoc=${loGoc.length}, co cuoi TAT/allowlist rong`);
