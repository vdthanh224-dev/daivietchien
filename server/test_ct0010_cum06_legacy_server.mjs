// CT0010 thi-hanh cum06-legacy-server: hop nhat cum05 (pool200/normalize/
// HERO_51 Thuong Hoang Tri slot2/An Bien slot1) + cum06 (handler200/co/
// allowlist/rollback) tren ban sao CT0009. Chay trong cay server:
//   node test_ct0010_cum06_legacy_server.mjs
import assert from "node:assert/strict";
import { HEROES, getSkillById, heroHasSkill, normalizeHeroId }
  from "./functions/game-engine/src/heroes.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { SKILL100_HEROES } from "./skill100_data.js";
import {
  HANDLER200_REGISTRY, findHandler200, handler200Summary,
  configureHandler200, handler200ConfigSummary, precheckHandler200,
} from "./functions/game-engine/src/handler200.js";

let groups = 0;
const ok = (name) => { groups += 1; console.log(`PASS ${groups}. ${name}`); };
const reset = () => configureHandler200();

// 1. Chuan 4x25x2=200 o ca ba nguon: pool, skill100, legacy refs, registry.
assert.equal(HERO_POOL_100.length, 100);
assert.equal(SKILL100_HEROES.length, 100);
for (const f of ["HONG_BANG", "THANG_LONG", "DONG_A", "CAN_DAI"]) {
  assert.equal(HERO_POOL_100.filter((h) => h.faction === f).length, 25, f);
}
assert.ok(SKILL100_HEROES.every((h) => h.skills.length === 2));
assert.equal(new Set(SKILL100_HEROES.flatMap((h) => h.skills.map((s) => s.name))).size, 200);
let refs = 0;
for (const h of HERO_POOL_100) {
  const hero = HEROES[`HERO_${h.heroId}`];
  assert.ok(hero, `thieu HERO_${h.heroId}`);
  assert.equal(hero.skills.length, 2, `HERO_${h.heroId} phai dung 2 slot`);
  refs += hero.skills.length;
}
assert.equal(refs, 200);
const s = handler200Summary();
assert.deepEqual(
  { heroes: s.heroes, skills: s.skills, slot1: s.slot1, slot2: s.slot2, slot3: s.slot3 },
  { heroes: 100, skills: 200, slot1: 100, slot2: 100, slot3: 0 });
assert.deepEqual(s.byFaction, { "Hồng Bàng": 50, "Thăng Long": 50, "Đông A": 50, "Cận Đại": 50 });
assert.equal(s.policyChuanDd202, 41);
assert.equal(s.chuaPolicy, 46);
ok("4 phe x25 tuong x2 = 200: pool/skill100/legacy refs/registry khop, slot3=0");

// 2. HERO_51 Tran Thanh Tong / Thuong Hoang Tri slot2, khop registry.
assert.equal(HEROES.HERO_51.name, "Trần Thánh Tông");
assert.deepEqual(HEROES.HERO_51.skills, ["KHANG_NGUYEN_HAI", "DD47_THUONG_HOANG_TRI"]);
assert.equal(getSkillById("DD47_THUONG_HOANG_TRI").name, "Thượng Hoàng Trị");
const reg51 = findHandler200("DD47_THUONG_HOANG_TRI");
assert.equal(reg51.heroCode, "HERO_51");
assert.equal(reg51.slot, 2);
assert.equal(HEROES.HERO_51.skills[reg51.slot - 1], reg51.key);
assert.equal(heroHasSkill({ heroId: "HERO_51" }, "HOI_NGHI"), false);
assert.equal(heroHasSkill({ heroId: "HERO_51" }, "DIEN_HONG"), false);
ok("HERO_51 Tran Thanh Tong, Thuong Hoang Tri slot2 legacy=registry, HOI_NGHI/DIEN_HONG tat");

// 3. An Bien slot1 (Le Chan HERO_4), khop registry, duong legacy tat.
assert.deepEqual(HEROES.HERO_4.skills, ["DD47_AN_BIEN", "SONG_BIEN"]);
assert.equal(getSkillById("DD47_AN_BIEN").name, "An Biên");
const reg4 = findHandler200("DD47_AN_BIEN");
assert.equal(reg4.heroCode, "HERO_4");
assert.equal(reg4.slot, 1);
assert.equal(HEROES.HERO_4.skills[reg4.slot - 1], reg4.key);
assert.equal(heroHasSkill({ heroId: "HERO_4" }, "AN_BIEN"), false);
assert.equal(heroHasSkill({ heroId: "HERO_4" }, "MO_DAT"), false);
ok("An Bien slot1 legacy=registry, Song Bien slot2, AN_BIEN/MO_DAT legacy tat");

// 4. Normalize 101-148 + ten chuan 100/100 + fail-closed null.
for (let n = 101; n <= 148; n += 1) {
  assert.equal(normalizeHeroId(String(n)), `HERO_${n}`, `ma tran ${n}`);
  assert.equal(normalizeHeroId(n), `HERO_${n}`, `so ${n}`);
}
for (const h of HERO_POOL_100) {
  assert.equal(normalizeHeroId(String(h.heroId)), `HERO_${h.heroId}`);
  assert.equal(normalizeHeroId(null, h.name), `HERO_${h.heroId}`, `ten ${h.name}`);
}
assert.equal(normalizeHeroId(null, "Trần Thánh Tông"), "HERO_51");
assert.equal(normalizeHeroId("TRAN_HOANG"), "HERO_51"); // alias save cu
for (const bad of ["", "0", "149", "HERO_0", "HERO_149", "XYZ", null, undefined, 51.5, {}, []]) {
  assert.equal(normalizeHeroId(bad), null, `rac ${String(bad)} phai null`);
}
ok("normalize ma tran 101-148 + ten chuan 100/100 dung, rac fail-closed null");

// 5. Neo handler200 <-> normalize: moi entry registry neo duoc bang ma tran.
for (const r of HANDLER200_REGISTRY) {
  assert.equal(normalizeHeroId(String(r.heroId)), r.heroCode, r.key);
  assert.ok([1, 2].includes(r.slot), r.key);
}
ok("200/200 entry handler200 neo dung heroCode qua normalizeHeroId (gom 101-148)");

// 6. Co/allowlist mac dinh tat/rong -> nhuong legacy; bat+allowlist+neo
//    dung (ma tran 101 da normalize) -> 46 chua policy fail-closed.
reset();
assert.deepEqual(handler200ConfigSummary(), {
  enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [],
});
const bachViet = {
  skillId: "ct0010_lay_no", actorHeroCode: normalizeHeroId("1"),
  actorAlive: true, targetAlive: true, targetId: 1, relation: "ban-than",
};
assert.equal(bachViet.actorHeroCode, "HERO_1");
assert.equal(precheckHandler200(bachViet), null); // co tat
configureHandler200({ enabled: true, skills: [] });
assert.equal(precheckHandler200(bachViet), null); // allowlist rong
configureHandler200({ enabled: true, skills: ["CT0010_LAY_NO", "constructor", "MA_LA"] });
assert.deepEqual(handler200ConfigSummary().allowlist, ["CT0010_LAY_NO"]);
assert.ok(precheckHandler200(bachViet).code);
assert.equal(precheckHandler200({ ...bachViet, actorHeroCode: normalizeHeroId("2") }), null);
assert.equal(precheckHandler200({ ...bachViet, actorHeroCode: normalizeHeroId("XYZ") }), null);
reset();
ok("co tat/allowlist rong nhuong legacy; bat+allowlist+neo 101 fail-closed 159, neo sai/rac nhuong");

// 7. Rollback 2 nac: tat CT0010 giu CT0009 (khong cuc tri), tat ca hai legacy.
configureHandler200({
  enabled: false, legacyEnabled: true, legacySkills: ["DD47_HAI_TRIEU_HAU"],
});
assert.equal(precheckHandler200({
  skillId: "DD47_HAI_TRIEU_HAU", actorHeroCode: normalizeHeroId(null, "Dương Vân Nga"),
  actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
}), null); // CT0009 khong doi snapshot cuc tri
configureHandler200({ enabled: true, skills: ["DD47_HAI_TRIEU_HAU"] });
assert.equal(precheckHandler200({
  skillId: "DD47_HAI_TRIEU_HAU", actorHeroCode: "HERO_36",
  actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
}).code, "THIEU_DU_LIEU_CUC_TRI"); // CT0010 cuong che cuc tri DD202
reset();
assert.equal(precheckHandler200({
  skillId: "DD47_HAI_TRIEU_HAU", actorHeroCode: "HERO_36",
  actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
}), null); // tat ca hai -> legacy nguyen ven
ok("rollback nac1 ve CT0009 khong cuc tri, CT0010 cuong che cuc tri, nac2 legacy");

console.log(`PASS tat ca ${groups} nhom hop nhat cum06-legacy-server`);
