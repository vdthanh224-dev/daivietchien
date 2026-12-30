// CT0010 cum06: handler200 registry/cờ/allowlist/rollback/cực trị DD202
// + móc engine thật (handleUseSkill). Chạy trong cây server:
//   node test_ct0010_handler200.mjs
import assert from "node:assert/strict";
import {
  HANDLER200_REGISTRY, HANDLER200_KEYS, CUC_TRI_DD202, slugSkill,
  findHandler200, handler200Summary, configureHandler200,
  configureHandler200FromEnv, handler200ConfigSummary, handler200Enabled,
  kiemCucTriDD202, precheckHandler200,
} from "./functions/game-engine/src/handler200.js";
import { initGame, handleUseSkill } from "./functions/game-engine/src/gameEngine.js";
import { taoCongPrompt } from "./functions/game-engine/src/vaLoCt0010.js"; // CT0010 cum05 H5
const vePrompt = (skill, actorId = 1) => {
  const gate = taoCongPrompt();
  return { luaChonNguoiChoi: true, promptGate: gate,
    promptTicket: gate.phat({ nguoiChon: actorId, hetHan: Date.now() + 60000, skill }).ve };
};

let groups = 0;
const ok = (name, fn) => { fn(); groups++; console.log("ok -", name); };
const reset = () => configureHandler200();

ok("registry đủ 200: 100 tướng x2, 4 phe x25, slot3=0, khóa/tên duy nhất", () => {
  const s = handler200Summary();
  assert.equal(s.heroes, 100);
  assert.equal(s.skills, 200);
  assert.equal(s.uniqueKeys, 200);
  assert.equal(s.uniqueSkillNames, 200);
  assert.equal(s.slot1, 100);
  assert.equal(s.slot2, 100);
  assert.equal(s.slot3, 0);
  assert.deepEqual(s.byFaction, {
    "Hồng Bàng": 50, "Thăng Long": 50, "Đông A": 50, "Cận Đại": 50,
  });
  const perHero = new Map();
  for (const r of HANDLER200_REGISTRY) {
    perHero.set(r.heroCode, [...(perHero.get(r.heroCode) ?? []), r.slot]);
    assert.equal(r.heroCode, `HERO_${r.heroId}`);
    assert.ok([1, 2].includes(r.slot));
  }
  assert.equal(perHero.size, 100);
  for (const slots of perHero.values()) assert.deepEqual(slots.sort(), [1, 2]);
});

ok("41 DD47 giữ nguyên + 46 vai trò DD202, 46 CT0010 chưa policy, cực trị 6", () => {
  const s = handler200Summary();
  assert.equal(s.policyChuanDd202, 41);
  assert.equal(s.chuaPolicy, 46);
  assert.equal(s.rolesDd202, 46);
  assert.equal(s.cucTri, 6);
  assert.equal(Object.keys(CUC_TRI_DD202).length, 6);
  for (const r of HANDLER200_REGISTRY) {
    if (r.key.startsWith("DD47_")) {
      assert.equal(r.key, `DD47_${slugSkill(r.skillName)}`);
      assert.ok(Array.isArray(r.vaiTro) && r.vaiTro.length >= 1);
    } else {
      assert.ok(r.key.startsWith("CT0010_"), r.key);
      assert.equal(r.key, `CT0010_${slugSkill(r.skillName)}`);
    }
  }
  // Neo slot chuẩn của 41: slot1=21, slot2=20 (đợt9), không slot 3.
  const dd47 = HANDLER200_REGISTRY.filter((r) => r.key.startsWith("DD47_"));
  assert.equal(dd47.filter((r) => r.slot === 1).length, 21);
  assert.equal(dd47.filter((r) => r.slot === 2).length, 20);
  assert.equal(findHandler200("constructor"), null);
  assert.equal(findHandler200("__proto__"), null);
  assert.equal(findHandler200("ct0010_bach_viet").heroCode, "HERO_101");
});

const snap = (rows) => rows.map(([id, relation, extra = {}]) => ({
  id, relation, alive: true, mau: 500, soBaiTrenTay: 4, soBinhLinh: 50,
  kcTuActor: 1, coVuKhi: false, coLaTay: true, ...extra,
}));

ok("mặc định tắt + allowlist rỗng -> nhường legacy mọi khóa", () => {
  reset();
  assert.deepEqual(handler200ConfigSummary(), {
    enabled: false, allowlist: [], legacyEnabled: false, legacyAllowlist: [],
  });
  const base = {
    skillId: "DD47_TO_LICH", actorHeroCode: "HERO_10",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
  };
  assert.equal(precheckHandler200(base), null);
  configureHandler200({ enabled: true, skills: [] });
  assert.equal(precheckHandler200(base), null);
  configureHandler200({ enabled: false, skills: ["DD47_TO_LICH"] });
  assert.equal(precheckHandler200(base), null);
  assert.equal(handler200Enabled({}), false);
  assert.equal(handler200Enabled({ CT0010_HANDLER_ENABLED: "rac" }), false);
  assert.equal(handler200Enabled({ CT0010_HANDLER_ENABLED: "1" }), true);
  configureHandler200FromEnv({
    CT0010_HANDLER_ENABLED: "rac", CT0010_HANDLER_SKILLS: "DD47_TO_LICH",
  });
  assert.equal(handler200ConfigSummary().enabled, false);
  reset();
});

ok("allowlist chỉ nhận khóa registry, prototype/lạ bị bỏ", () => {
  configureHandler200({
    enabled: true,
    skills: "DD47_TO_LICH, CT0010_BACH_VIET, constructor, __proto__, MA_LA, DD47_TO_LICH",
    legacyEnabled: true,
    legacySkills: "DD47_HOA_LU, CT0010_BACH_VIET, toString",
  });
  const c = handler200ConfigSummary();
  assert.deepEqual(c.allowlist, ["CT0010_BACH_VIET", "DD47_TO_LICH"]);
  assert.deepEqual(c.legacyAllowlist, ["DD47_HOA_LU"]); // legacy chỉ DD47
  reset();
});

ok("46 chưa policy: bật+allowlist+neo đúng -> fail-closed, neo sai -> legacy", () => {
  configureHandler200({ enabled: true, skills: ["CT0010_LAY_NO"] });
  const base = {
    skillId: "ct0010_lay_no", actorHeroCode: "HERO_1",
    actorAlive: true, targetAlive: true, targetId: 1, relation: "ban-than",
  };
  assert.ok(precheckHandler200(base).code);
  assert.equal(precheckHandler200({ ...base, actorHeroCode: "HERO_2" }), null);
  assert.equal(precheckHandler200({ ...base, actorLost: true }), null);
  reset();
});

ok("cực trị khoảng cách Tô Lịch xa nhất / Hoa Lư gần nhất, hòa + chết loại", () => {
  const players = snap([
    [1, "ban-than", { kcTuActor: 0 }],
    [2, "dich", { kcTuActor: 4 }],
    [3, "dong-minh-khac", { kcTuActor: 2 }],
    [4, "dich", { kcTuActor: 1 }],
    [5, "dong-minh-khac", { kcTuActor: 4 }],
    [6, "dich", { kcTuActor: 2 }],
    [7, "dong-minh-khac", { kcTuActor: 2 }],
    [8, "dich", { kcTuActor: 1 }],
  ]);
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 5, players).ok, true);
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 3, players).code, "SAI_KHOANG_CACH_CUC_TRI");
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 2, players).ok, false); // địch xa không tính
  assert.equal(kiemCucTriDD202("DD47_HOA_LU", 3, players).ok, true); // hòa gần nhất
  assert.equal(kiemCucTriDD202("DD47_HOA_LU", 7, players).ok, true);
  assert.equal(kiemCucTriDD202("DD47_HOA_LU", 5, players).ok, false);
  const deadFar = players.map((p) => (p.id === 5 ? { ...p, alive: false } : p));
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 3, deadFar).ok, true); // chết loại khỏi nhóm
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 5, null).code, "THIEU_DU_LIEU_CUC_TRI");
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 5,
    players.map((p) => (p.id === 3 ? { ...p, kcTuActor: NaN } : p))).code,
  "THIEU_DU_LIEU_CUC_TRI");
  assert.equal(kiemCucTriDD202("DD47_TO_LICH", 5, [...players, players[0]]).code,
    "TRUNG_ID_NGUOI_CHOI");
});

ok("cực trị toàn bàn máu/bài/lính: địch cực trị duy nhất vẫn qua, không né đội", () => {
  configureHandler200({
    enabled: true,
    skills: ["DD47_HAI_TRIEU_HAU", "DD47_CHIEU_THIEN_DO",
      "DD47_KHUYEN_LY_LEN", "DD47_THAI_PHO_TRIEU"],
  });
  const players = snap([
    [1, "ban-than", { mau: 500, soBaiTrenTay: 4, soBinhLinh: 50 }],
    [2, "dich", { mau: 100, soBaiTrenTay: 9, soBinhLinh: 10 }],
    [3, "dong-minh-khac", { mau: 300, soBaiTrenTay: 5, soBinhLinh: 30 }],
    [4, "dich", { mau: 400, soBaiTrenTay: 3, soBinhLinh: 90 }],
  ]);
  const call = (skillId, hero, targetId, relation, extra = {}) => precheckHandler200({
    skillId, actorHeroCode: hero, actorId: 1, actorAlive: true, targetAlive: true,
    targetId, relation, players, ...extra,
  });
  assert.equal(call("DD47_HAI_TRIEU_HAU", "HERO_36", 2, "dich"), null);
  assert.equal(call("DD47_HAI_TRIEU_HAU", "HERO_36", 3, "dong-minh-khac").code,
    "SAI_TIEU_CHI_IT_MAU_NHAT_TOAN_BAN");
  assert.equal(call("DD47_CHIEU_THIEN_DO", "HERO_39", 2, "dich"), null);
  assert.equal(call("DD47_CHIEU_THIEN_DO", "HERO_39", 3, "dong-minh-khac").code,
    "SAI_TIEU_CHI_NHIEU_BAI_NHAT_TOAN_BAN");
  assert.equal(call("DD47_KHUYEN_LY_LEN", "HERO_38", 2, "dich"), null);
  assert.equal(call("DD47_KHUYEN_LY_LEN", "HERO_38", 3, "dong-minh-khac").code,
    "SAI_TIEU_CHI_IT_LINH_NHAT_TOAN_BAN");
  assert.equal(call("DD47_THAI_PHO_TRIEU", "HERO_38", 4, "dich",
    { options: vePrompt("DD47_THAI_PHO_TRIEU") }), null);
  assert.equal(call("DD47_THAI_PHO_TRIEU", "HERO_38", 4, "dich").code,
    "CHO_NGUOI_CHOI_CHON");
  // Thiếu snapshot -> fail-closed thay vì qua như CT0009.
  assert.equal(precheckHandler200({
    skillId: "DD47_HAI_TRIEU_HAU", actorHeroCode: "HERO_36",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
  }).code, "THIEU_DU_LIEU_CUC_TRI");
  reset();
});

ok("DD202 ngoài cực trị: Quốc Hiệu toàn bộ vũ khí, Đáp Triều lá tay, prompt", () => {
  configureHandler200({
    enabled: true,
    skills: ["DD47_QUOC_HIEU_MOI", "DD47_DAP_TRIEU_NGUYEN", "DD47_HOA_LU_KE"],
  });
  const players = snap([
    [1, "ban-than", { coVuKhi: true }],
    [2, "dich", { coVuKhi: true }],
    [3, "dong-minh-khac", { coVuKhi: false, coLaTay: false }],
  ]);
  const qh = {
    skillId: "DD47_QUOC_HIEU_MOI", actorHeroCode: "HERO_41",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich", players,
  };
  assert.equal(precheckHandler200(qh).code, "THIEU_DANH_SACH_TOAN_BO");
  assert.equal(precheckHandler200({ ...qh, options: { nguoiNhanIds: [1] } }).code,
    "THIEU_HOAC_THUA_NGUOI_NHAN_TOAN_BO");
  assert.equal(precheckHandler200({ ...qh, options: { nguoiNhanIds: [2, 1] } }), null);
  assert.equal(precheckHandler200({
    ...qh, targetId: 3, relation: "dong-minh-khac",
    options: { nguoiNhanIds: [1, 2] },
  }).code, "KHONG_CO_VU_KHI");
  const dt = {
    skillId: "DD47_DAP_TRIEU_NGUYEN", actorHeroCode: "HERO_69",
    actorAlive: true, targetAlive: true, targetId: 3,
    relation: "dong-minh-khac", players,
    options: { phiaChon: "dong-minh-khac" },
  };
  assert.equal(precheckHandler200(dt).code, "KHONG_CO_LA_TAY_DE_LO");
  assert.equal(precheckHandler200({ ...dt, targetId: 2, relation: "dich",
    options: { phiaChon: "dich" } }), null);
  const hl = {
    skillId: "DD47_HOA_LU_KE", actorHeroCode: "HERO_31",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich", players,
  };
  assert.equal(precheckHandler200(hl).code, "THIEU_VAI_TRO");
  assert.equal(precheckHandler200({ ...hl, role: "ke-tan-cong" }).code,
    "CHO_NGUOI_CHOI_CHON");
  assert.equal(precheckHandler200({ ...hl, actorId: 1, role: "ke-tan-cong",
    options: vePrompt("DD47_HOA_LU_KE") }), null);
  reset();
});

ok("rollback nấc 1: tắt CT0010, chỉ CT0009 -> đúng hành vi cũ, không cực trị", () => {
  configureHandler200({
    enabled: false, skills: ["DD47_HAI_TRIEU_HAU"],
    legacyEnabled: true, legacySkills: ["DD47_HAI_TRIEU_HAU"],
  });
  // CT0009 không đòi snapshot cực trị: đúng phía -> null nhường legacy.
  assert.equal(precheckHandler200({
    skillId: "DD47_HAI_TRIEU_HAU", actorHeroCode: "HERO_36",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
  }), null);
  // Sai phía vẫn chặn như CT0009 (Tô Lịch địch).
  configureHandler200({
    legacyEnabled: true, legacySkills: ["DD47_TO_LICH"],
  });
  assert.equal(precheckHandler200({
    skillId: "DD47_TO_LICH", actorHeroCode: "HERO_10",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
  }).code, "SAI_PHIA_MUC_TIEU");
  reset();
  assert.equal(precheckHandler200({
    skillId: "DD47_TO_LICH", actorHeroCode: "HERO_10",
    actorAlive: true, targetAlive: true, targetId: 2, relation: "dich",
  }), null); // tắt cả hai -> legacy
});

// ===== Móc engine thật =====
const mk8 = (hero1) => {
  const ids = [hero1, "HERO_2", "HERO_9", "HERO_1",
    "HERO_3", "HERO_4", "HERO_14", "HERO_15"];
  const s = initGame("ct0010-cum06", ids.map((heroId, i) => (
    { seat: i + 1, heroId, isAI: i > 0 })), "quoc_chien");
  s.phase = "PLAY"; s.turnSeat = 1;
  return s;
};
const fingerprint = (s) => JSON.stringify({
  hp: s.players.map((p) => p.hp),
  hand: s.players.map((p) => p.hand?.length),
  hist: s.actionHistory?.length,
  phase: s.phase,
});

ok("engine: Tô Lịch cực trị xa nhất qua tiền-kiểm, gần hơn bị chặn không đột biến", () => {
  configureHandler200({ enabled: true, skills: ["DD47_TO_LICH"] });
  const s = mk8("HERO_10"); // Lý Bí seat1, đồng minh seat3/5/7, xa nhất seat5
  const before = fingerprint(s);
  const blocked = handleUseSkill(s, 1, "DD47_TO_LICH", 3, null, {});
  assert.equal(blocked.code, "SAI_KHOANG_CACH_CUC_TRI");
  assert.equal(fingerprint(s), before);
  const passed = handleUseSkill(s, 1, "DD47_TO_LICH", 5, null, {});
  // Qua tiền-kiểm thì nhường legacy; hiệu ứng DD47 chưa thi công nên legacy
  // trả lỗi kỹ năng không hợp lệ, KHÔNG tuyên kích thành công.
  assert.equal(passed.code, undefined);
  assert.ok(passed.error);
  assert.equal(fingerprint(s), before);
  reset();
});

ok("engine: cờ tắt -> legacy nguyên vẹn; CT0010_ bật -> fail-closed rõ mã", () => {
  reset();
  const s = mk8("HERO_1"); // Lẫy Nỏ chưa handler
  const before = fingerprint(s);
  const legacy = handleUseSkill(s, 1, "CT0010_LAY_NO", 1, null, {});
  assert.equal(legacy.code, undefined);
  assert.ok(legacy.error);
  configureHandler200({ enabled: true, skills: ["CT0010_LAY_NO"] });
  const blocked = handleUseSkill(s, 1, "CT0010_LAY_NO", 1, null, {});
  assert.ok(blocked.code);
  assert.equal(fingerprint(s), before);
  reset();
});

ok("engine: Hai Triều Hậu địch ít máu nhất qua, đồng minh cao hơn bị chặn", () => {
  configureHandler200({ enabled: true, skills: ["DD47_HAI_TRIEU_HAU"] });
  const s = mk8("HERO_36"); // Dương Vân Nga
  s.players.forEach((p, i) => { p.hp = 500 - i * 10; });
  s.players[1].hp = 100; // địch seat2 ít máu nhất toàn bàn
  const before = fingerprint(s);
  assert.equal(handleUseSkill(s, 1, "DD47_HAI_TRIEU_HAU", 3, null, {}).code,
    "SAI_TIEU_CHI_IT_MAU_NHAT_TOAN_BAN");
  const passed = handleUseSkill(s, 1, "DD47_HAI_TRIEU_HAU", 2, null, {});
  assert.equal(passed.code, undefined);
  assert.ok(passed.error); // nhường legacy, chưa thi công hiệu ứng
  assert.equal(fingerprint(s), before);
  reset();
});

reset();
console.log(`PASS CT0010 handler200 cum06: ${groups} nhóm assert, registry 200, cực trị DD202, rollback 2 nấc, móc engine không đột biến khi chặn`);
