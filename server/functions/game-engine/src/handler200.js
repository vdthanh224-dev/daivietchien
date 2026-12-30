// CT0010 (dự kiến) handler200 — móc engine server cho đủ 200 kỹ năng chuẩn
// 100 tướng x 2 slot (4 phe x 25), nền CT0009 70d09eef. STAGING cum06:
// chưa áp worktree, chưa push, cờ mặc định TẮT + allowlist RỖNG.
//
// Nguồn chuẩn duy nhất:
// - Danh sách 200: SKILL100_HEROES (server/skill100_data.js), không chép dữ liệu.
// - Policy 41 kỹ năng đã phán: registry DD202/DD209 trong handlerDd47.js
//   (41 skill/46 vai trò, tên vai trò DD202: kinh-do/tan-vuong/
//   nguoi-nhieu-linh-nhat/ke-tan-cong). DD51 + cầu nối alias chỉ đối chiếu,
//   CẤM áp song song (CT0009 cụm11 chốt policy chuẩn DD202 native).
// - 159 kỹ năng còn lại: trigger/target trong skill100 là suy luận có
//   confidence < 1, KHÔNG phải policy chuẩn và chưa có handler hiệu ứng.
//   Registry ghi rõ CHUA_CO_POLICY_CHUAN/CHUA_THI_CONG_ENGINE; bật cờ +
//   allowlist + neo đúng tướng thì fail-closed, tuyệt đối không đoán phía,
//   không tự kích hiệu ứng, không cộng slot thứ ba.
//
// Khóa handler: 41 kỹ năng cũ giữ nguyên DD47_* (tương thích CT0009);
// 159 kỹ năng mới dùng CT0010_<SLUG> (slug bỏ dấu duy nhất 200/200, khớp
// đề xuất cum02). Allowlist chỉ nhận khóa có trong registry; khóa lạ/
// prototype (constructor/toString/__proto__) bị bỏ qua.
//
// Cờ/rollback hai nấc độc lập:
// - CT0010_HANDLER_ENABLED/SKILLS (alias HANDLER200_*): cổng handler200,
//   gồm cưỡng chế cực trị DD202. Tắt nấc này -> về đúng hành vi CT0009.
// - CT0009_HANDLER_ENABLED/SKILLS (alias HANDLER_DD47_*): cổng cũ 41 khóa,
//   ủy quyền nguyên vẹn precheckHandlerDd47. Tắt cả hai -> legacy nguyên vẹn.
// Chỉ đúng 1/true/on/yes mới bật; giá trị rác = tắt.
import { SKILL100_HEROES } from "../../../skill100_data.js";
import {
  MAPPING,
  SIDE,
  configureHandlerDd47,
  handlerDd47Enabled,
  precheckHandlerDd47,
} from "./handlerDd47.js";
// CT0010 cum05 vá lỗ: freeze sâu, danh tính, vé prompt, nguoi-khac, cực trị.
import {
  dongBangSau, kiemCucTriCung, kiemVaiTroThua, kiemTrungNguoiHaiVai,
  kiemVePrompt, coTruongVePrompt, envBatCung, nguoiKhacHopLe,
  chuanHoaDanhSachId, chuanHoaDinhDanh, CUC_TRI_DD202 as CUC_TRI_CHUNG,
} from "./vaLoCt0010.js";
import { precheckPhe1, configurePhe1 } from "./policyPhe1.js";
import { findPolicyPhe2, planPhe2 } from "./policy_phe2.js";
import { findPhe3Policy, precheckPhe3, phe3Summary } from "./handlerPhe3.js";
import { findPolicyPhe4, precheckPhe4 } from "./policyPhe4.js";

export { SIDE };

// G09 (staging, co van TAT): 5 khoa Hong Bang lech nhan — registry ghi
// CHUA_CO_POLICY_CHUAN/CHUA_THI_CONG_ENGINE nhung policyPhe1 ghi
// LEGACY_ENGINE nen truoc day qua tien-kiem nhuong legacy. Chua co phan
// nhan rieng -> chan fail-closed CHO_PHAN_NHAN_TIEN_KIEM ke ca khi
// allowlist chua chung; khong doi so can bang, khong thi cong hieu ung.
export const KHOA_LECH_NHAN_G09 = dongBangSau([
  "CT0010_BACH_VIET", "CT0010_CHAN_TINH", "CT0010_DAN_THAN",
  "CT0010_CO_LOA", "CT0010_LONG_NGONG",
]);
const LECH_NHAN_SET = new Set(KHOA_LECH_NHAN_G09);

// G09 tuoc context client: moi truong ngu canh/ve prompt/team client gui
// qua extraData deu bi bo; chi engine server duoc cap context (serverContext
// do engine tu dat sau khi tuoc, client khong tu khai duoc).
export const TRUONG_CONTEXT_CLIENT_G09 = dongBangSau([
  "promptId", "nonce", "hetHan", "nguoiChon", "promptTicket", "promptGate",
  "prompt", "soTuyChinh", "nguonSoTuyChinh", "chiSoSong",
  "boiCanhVuongTrieu", "targetsByRole", "phe2Ctx", "phe2Context",
  "phe3Ctx", "phe3Context", "team", "teams", "serverContext",
  "actorId", "actorHeroCode", "relation", "players",
  // Lan03 DD202: phiaChon/luaChonNguoiChoi la ket qua prompt server tieu thu,
  // client tu khai qua extraData bi tuoc -> thieu prompt that thi
  // CHO_NGUOI_CHOI_CHON fail-closed, khong tu chon phia thay nguoi choi.
  "phiaChon", "luaChonNguoiChoi",
]);
export function tuocContextClient(extraData) {
  const out = (extraData && typeof extraData === "object" && !Array.isArray(extraData))
    ? { ...extraData } : {};
  for (const k of TRUONG_CONTEXT_CLIENT_G09) delete out[k];
  return out;
}

export function slugSkill(name) {
  return String(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// Cực trị DD202 cưỡng chế tại engine (chỉ khi cổng CT0010 bật):
// - Tô Lịch/Hoa Lư (DD154): đồng minh khác xa/gần nhất, hòa chọn trong nhóm.
// - Hai Triều Hậu (DD176): ít máu nhất toàn bàn kể cả địch.
// - Chiếu Thiên Đô (DD180): nhiều bài trên tay nhất toàn bàn kể cả địch.
// - Khuyến Lý Lên (DD192): ít binh lính nhất toàn bàn kể cả địch.
// - Thái Phó Triều (DD195): nhiều binh lính nhất toàn bàn kể cả địch.
// Người chết không tính vào nhóm cực trị; thiếu dữ liệu -> fail-closed.
export const CUC_TRI_DD202 = CUC_TRI_CHUNG; // nguồn chung vaLoCt0010 (H12)

const mappingBySkill = new Map(MAPPING.map((m) => [m.skillNguon, m]));

function buildRegistry200() {
  const rows = [];
  for (const hero of SKILL100_HEROES) {
    hero.skills.forEach((skill, index) => {
      const slot = index + 1; // đúng slot 1/2, không bao giờ slot 3
      const dd47 = mappingBySkill.get(skill.name) ?? null;
      const key = dd47 ? dd47.handlerDich : `CT0010_${slugSkill(skill.name)}`;
      const phe2 = findPolicyPhe2(key);
      const phe2ChuaChot = phe2?.vaiTro.some((v) => v.side === "chua-chot");
      rows.push(dongBangSau({ // H7/H11 registry freeze sâu
        key,
        skillName: skill.name,
        heroName: hero.name,
        heroId: hero.heroId,
        heroCode: `HERO_${hero.heroId}`,
        poolIndex: hero.poolIndex,
        factionCode: hero.faction.code,
        factionName: hero.faction.name,
        slot,
        triggerCode: skill.trigger?.code ?? null,
        targetCode: skill.target?.code ?? null,
        nguon: phe2 ? `PHE2-${phe2.nhom}` : dd47 ? "DD47-DD202" : "SKILL100-CHUA-POLICY",
        policyTrangThai: phe2 && !phe2ChuaChot ? "POLICY_PHE2_CT0010" : dd47 ? "POLICY_CHUAN_DD202" : findPhe3Policy(key) ? "POLICY_PHE3" : findPolicyPhe4(key) ? "POLICY_PHE4" : "CHUA_CO_POLICY_CHUAN",
        hieuUngTrangThai: phe2 ? "KE_HOACH_HIEU_UNG_PHE2" : "CHUA_THI_CONG_ENGINE",
        legacyKey: phe2?.legacyKey ?? null,
        vaiTro: dd47 ? dd47.vaiTro : phe2 ? phe2.vaiTro : null,
        hoiNguoiChoi: dd47 ? dd47.hoiNguoiChoi : phe2 ? phe2.hoiNguoiChoi : null,
        chonPhia: dd47 ? dd47.chonPhia : null,
        cucTri: Object.hasOwn(CUC_TRI_DD202, key) ? CUC_TRI_DD202[key] : null,
        // G09 chuan nhan: nhan phu ghi dung hanh vi that, khong doi dem
        // chinh 46 chua policy / 150 chua thi cong engine.
        lechNhan: LECH_NHAN_SET.has(key),
        nhanTienKiem: LECH_NHAN_SET.has(key)
          ? "LECH_NHAN_LEGACY_ENGINE_TRONG_POLICY_PHE1_CHO_PHAN"
          : null,
      }));
    });
  }
  return dongBangSau(rows);
}

export const HANDLER200_REGISTRY = buildRegistry200();
export const HANDLER200_KEYS = dongBangSau(HANDLER200_REGISTRY.map((r) => r.key));
const byKey = new Map(HANDLER200_REGISTRY.map((r) => [r.key, r]));

export function findHandler200(key) {
  return byKey.get(String(key ?? "").trim().toUpperCase()) ?? null;
}

export function handler200Summary() {
  const byFaction = {};
  for (const r of HANDLER200_REGISTRY) {
    byFaction[r.factionName] = (byFaction[r.factionName] ?? 0) + 1;
  }
  return {
    heroes: new Set(HANDLER200_REGISTRY.map((r) => r.heroCode)).size,
    skills: HANDLER200_REGISTRY.length,
    uniqueKeys: new Set(HANDLER200_KEYS).size,
    uniqueSkillNames: new Set(HANDLER200_REGISTRY.map((r) => r.skillName)).size,
    slot1: HANDLER200_REGISTRY.filter((r) => r.slot === 1).length,
    slot2: HANDLER200_REGISTRY.filter((r) => r.slot === 2).length,
    slot3: HANDLER200_REGISTRY.filter((r) => r.slot > 2).length,
    policyChuanDd202: HANDLER200_REGISTRY.filter((r) => r.nguon?.includes("DD47") || r.key.startsWith("DD47_")).length,
    policyTheoTrangThai: Object.fromEntries([...new Set(HANDLER200_REGISTRY.map((r) => r.policyTrangThai))].map((k) => [k, HANDLER200_REGISTRY.filter((r) => r.policyTrangThai === k).length])),
    chuaPolicy: HANDLER200_REGISTRY.filter((r) => r.policyTrangThai === "CHUA_CO_POLICY_CHUAN").length,
    chuaHieuUngEngine: HANDLER200_REGISTRY.filter((r) => r.hieuUngTrangThai === "CHUA_THI_CONG_ENGINE").length,
    lechNhanChoPhan: HANDLER200_REGISTRY.filter((r) => r.lechNhan).length,
    rolesDd202: HANDLER200_REGISTRY.filter((r) => r.key.startsWith("DD47_")).reduce((n, r) => n + (r.vaiTro?.length ?? 0), 0),
    cucTri: HANDLER200_REGISTRY.filter((r) => r.cucTri).length,
    phe3: phe3Summary(),
    byFaction,
  };
}

// ===== Cờ + allowlist (mặc định tắt/rỗng, hai nấc rollback) =====
let config = {
  enabled: false,
  allowlist: new Set(),
  legacyEnabled: false,
  legacyAllowlist: new Set(),
};

function parseAllowlist(skills, accept) {
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const out = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim().toUpperCase();
    if (key && accept(key)) out.add(key); // mã lạ/prototype bị bỏ qua
  }
  return out;
}

export function configureHandler200(input = {}) {
  const {
    enabled = false, skills = null, legacyEnabled = false, legacySkills = null,
  } = (input && typeof input === "object") ? input : {}; // H9 null-safe
  config = {
    enabled: enabled === true,
    allowlist: parseAllowlist(skills, (key) => byKey.has(key)),
    legacyEnabled: legacyEnabled === true,
    legacyAllowlist: parseAllowlist(
      legacySkills,
      (key) => byKey.get(key)?.nguon === "DD47-DD202",
    ),
  };
  configurePhe1({ enabled: config.enabled, skills: [...config.allowlist] });
  // Giữ cổng CT0009 đồng bộ để ủy quyền rollback nguyên vẹn.
  configureHandlerDd47({
    enabled: config.legacyEnabled,
    skills: [...config.legacyAllowlist],
  });
  return handler200ConfigSummary();
}

export function handler200Enabled(env = {}) {
  return envBatCung(env, ["CT0010_HANDLER_ENABLED", "HANDLER200_ENABLED"]); // H9
}

export function configureHandler200FromEnv(env = {}) {
  const e = (env && typeof env === "object" && !Array.isArray(env)) ? env : {};
  return configureHandler200({
    enabled: handler200Enabled(e),
    skills: e.CT0010_HANDLER_SKILLS ?? e.HANDLER200_SKILLS ?? "",
    legacyEnabled: handlerDd47Enabled(e),
    legacySkills: e.CT0009_HANDLER_SKILLS ?? e.HANDLER_DD47_SKILLS ?? "",
  });
}

export function handler200ConfigSummary() {
  return {
    enabled: config.enabled,
    allowlist: [...config.allowlist].sort(),
    legacyEnabled: config.legacyEnabled,
    legacyAllowlist: [...config.legacyAllowlist].sort(),
  };
}

// ===== Kiểm cực trị DD202 (thuần, không sửa state) =====
// players: snapshot engine cấp [{id, relation, alive, mau, soBaiTrenTay,
// soBinhLinh, kcTuActor, coVuKhi, coLaTay}]. relation của snapshot là quan hệ
// ĐÃ BIẾT (ngoài Vương Triều: đội thật; trong Vương Triều: skillKnownAlly,
// không đọc vai ẩn). Trả {ok, code, cucTri?, nhomIds?}.
export function kiemCucTriDD202(key, targetId, players) {
  const entry = findHandler200(key);
  if (!entry?.cucTri) return { ok: false, code: "KHONG_CO_CUC_TRI", key: entry?.key ?? null };
  return kiemCucTriCung(entry.key, entry.cucTri, targetId, players);
}

// ===== Tiền-kiểm engine =====
// input: {skillId|norm, actorHeroCode, actorLost, actorAlive, targetAlive,
// targetId, relation, role?, options?, players?}
// - Thiếu bất kỳ điều kiện cổng/allowlist/neo -> null, legacy y hệt cũ.
// - Cổng CT0010 + đủ điều kiện mà sai phía/thiếu lựa chọn/cực trị/chưa có
//   policy-hiệu ứng -> {error, code, handlerKey} TRƯỚC mọi đột biến.
// - Đạt tiền-kiểm -> null nhường legacy/hiệu ứng wiring đợt sau (module này
//   không tự thi hành hiệu ứng, không tuyên đã nối hiệu ứng 200).
export function precheckHandler200(input = {}) {
  if (!input || typeof input !== "object") return null;
  const key = String(input.skillId ?? input.norm ?? "").trim().toUpperCase();
  const entry = byKey.get(key);
  if (!entry) return null; // khóa lạ/prototype/legacy -> nhường legacy
  // G09: chan 5 khoa lech nhan TRUOC duong phe1 nhuong legacy.
  if (entry.lechNhan && config.enabled && config.allowlist.has(key)
      && input.actorHeroCode === entry.heroCode && input.actorLost !== true) {
    return { error: `CT0010 ${key}: CHO_PHAN_NHAN_TIEN_KIEM`,
      code: "CHO_PHAN_NHAN_TIEN_KIEM", handlerKey: key };
  }
  if (entry.factionCode === "HB" && !key.startsWith("DD47_")) { const r = precheckPhe1({ ...input, skillId: key }); if (r) return r; if (config.enabled && config.allowlist.has(key) && input.actorHeroCode === entry.heroCode) return null; }
  const ct0010Gate = config.enabled && config.allowlist.has(key);
  if (!ct0010Gate) {
    // Rollback nấc 1: chỉ cổng CT0009 -> ủy quyền nguyên vẹn CT0009
    // (không cưỡng chế cực trị, đúng hành vi 70d09eef).
    if (config.legacyEnabled && config.legacyAllowlist.has(key)) {
      return precheckHandlerDd47(input);
    }
    return null;
  }
  // Neo tướng: sai tướng/đã mất skill -> nhường legacy, không gán sai.
  if (input.actorHeroCode !== entry.heroCode || input.actorLost === true) return null;

  const fail = (code, extra = {}) => ({
    error: `CT0010 ${key}: ${code}`, code, handlerKey: key, ...extra,
  });
  if (findPolicyPhe4(key)) {
    const playersPhe4 = Array.isArray(input.players) ? input.players : [];
    const actorSnap = playersPhe4.find((p) => p && p.id === input.actorId) ?? null;
    const out = precheckPhe4({ id: key, actor: actorSnap ? { ...actorSnap, heroId: entry.heroId } : null, targets: input.targetId === undefined ? {} : { mucTieu: input.targetId }, players: playersPhe4, prompt: input.serverContext === true ? input.options?.prompt : undefined, now: input.options?.now });
    return out.ok ? null : fail(out.code);
  }
  if (input.actorAlive !== true) return fail("ACTOR_DA_CHET");
  if (input.targetAlive !== true) return fail("MUC_TIEU_DA_CHET");
  if (entry.nguon?.startsWith("PHE2-") && !key.startsWith("DD47_")) {
    if (input.serverContext !== true || !input.phe2Ctx) return fail("CHUA_CO_CTX_HIEU_UNG_PHE2");
    const plan = planPhe2(key, input.phe2Ctx);
    return plan.ok ? null : fail(plan.code);
  }
  if (findPhe3Policy(key)) {
    if (input.serverContext === true && input.options?.phe3Context) return precheckPhe3(input);
    if (entry.policyTrangThai === "POLICY_PHE3") return fail("THIEU_NGU_CANH_PHE3");
  }
  if (entry.policyTrangThai !== "POLICY_CHUAN_DD202" && !key.startsWith("DD47_")) {
    return fail("CHUA_CO_POLICY_CHUAN_HIEU_UNG");
  }

  const options = (input.options && typeof input.options === "object") ? input.options : {};
  let specs = entry.vaiTro;
  const role = input.role ?? options.role ?? options.vaiTro;
  if (role !== undefined && role !== null && role !== "") {
    specs = entry.vaiTro.filter((v) => v.role === role);
    if (!specs.length) return fail("VAI_TRO_LA");
  } else if (entry.vaiTro.length > 1) {
    return fail("THIEU_VAI_TRO");
  }
  if (entry.hoiNguoiChoi && options.luaChonNguoiChoi !== true) {
    return fail("CHO_NGUOI_CHOI_CHON");
  }
  if (!entry.hoiNguoiChoi && coTruongVePrompt(options)) {
    return fail("PROMPT_KHONG_DUNG_CHO_SKILL_NAY");
  }
  if (options.targetsByRole !== undefined) { // H4/H6
    const thua = kiemVaiTroThua(entry.vaiTro, options.targetsByRole);
    if (!thua.ok) return fail(thua.code);
    const trung = kiemTrungNguoiHaiVai(options.targetsByRole);
    if (!trung.ok) return fail(trung.code);
  }
  const relation = input.relation;
  // H10: nguoi-khac chỉ khi engine khẳng định Vương Triều.
  if (!nguoiKhacHopLe(relation, input.boiCanhVuongTrieu)) {
    return fail("NGUOI_KHAC_NGOAI_VUONG_TRIEU");
  }
  if (entry.chonPhia) {
    if (![SIDE.ENEMY, SIDE.ALLY_OTHER].includes(options.phiaChon)) {
      return fail("CHO_NGUOI_CHOI_CHON");
    }
    if (relation !== "nguoi-khac" && options.phiaChon !== relation) {
      return fail("SAI_PHIA_DA_CHON");
    }
  }
  if (key === "DD47_HOA_LU_KE" && relation === SIDE.SELF) {
    return fail("SAI_PHIA_MUC_TIEU");
  }
  const sideAllowed = (side) => {
    if (side === SIDE.ALLY_OR_SELF) return relation === SIDE.SELF || relation === SIDE.ALLY_OTHER;
    if (side === SIDE.TOAN_BO) {
      return [SIDE.SELF, SIDE.ALLY_OTHER, SIDE.ENEMY].includes(relation);
    }
    if (side === SIDE.ENEMY_OR_ALLY_OTHER) {
      return relation === SIDE.ALLY_OTHER || relation === SIDE.ENEMY;
    }
    return side === relation;
  };
  const okSide = specs.every((v) => (relation === "nguoi-khac"
    ? v.side !== SIDE.SELF
    : sideAllowed(v.side)));
  if (!okSide) return fail("SAI_PHIA_MUC_TIEU");

  // Điều kiện DD202 ngoài phía: vũ khí (Quốc Hiệu Mới), lá tay (Đáp Triều).
  const players = Array.isArray(input.players) ? input.players : null;
  const targetKey = chuanHoaDinhDanh(input.targetId); // H3 chuẩn hóa kiểu
  const targetSnap = players?.find(
    (p) => p && targetKey !== null && chuanHoaDinhDanh(p.id) === targetKey) ?? null;
  if (key === "DD47_QUOC_HIEU_MOI") {
    if (!players || !targetSnap || typeof targetSnap.coVuKhi !== "boolean"
        || players.some((p) => typeof p?.alive !== "boolean"
          || (p.alive === true && typeof p.coVuKhi !== "boolean"))) {
      return fail("THIEU_DU_LIEU_VU_KHI");
    }
    if (!targetSnap.coVuKhi) return fail("KHONG_CO_VU_KHI");
    // Hiệu ứng TOÀN BỘ người có vũ khí: thiếu/trùng/rác danh sách -> chặn.
    const declared = chuanHoaDanhSachId(options.nguoiNhanIds ?? options.nguoiNhanSeats);
    if (declared === null) return fail("THIEU_DANH_SACH_TOAN_BO");
    const expectedRows = players.filter((p) => p.alive === true && p.coVuKhi);
    const expected = expectedRows.map((p) => chuanHoaDinhDanh(p.id));
    if (expected.includes(null) || new Set(expected).size !== expected.length
        || declared.length !== expected.length
        || !expected.every((id) => declared.includes(id))) {
      return fail("THIEU_HOAC_THUA_NGUOI_NHAN_TOAN_BO",
        { nguoiNhanIds: expectedRows.map((p) => p.id) });
    }
  }
  if (key === "DD47_DAP_TRIEU_NGUYEN") {
    if (!targetSnap || typeof targetSnap.coLaTay !== "boolean") {
      return fail("THIEU_DU_LIEU_LA_TAY");
    }
    if (!targetSnap.coLaTay) return fail("KHONG_CO_LA_TAY_DE_LO");
  }

  // Cực trị DD202: bắt buộc snapshot, hòa chọn trong nhóm cực trị.
  if (entry.cucTri) {
    const kiem = kiemCucTriDD202(key, input.targetId, players);
    if (!kiem.ok) return fail(kiem.code, { cucTri: kiem.cucTri, nhomIds: kiem.nhomIds });
  }
  // H5: vé prompt server tiêu thụ sau cùng (actorId engine cấp).
  if (entry.hoiNguoiChoi) {
    const ve = kiemVePrompt(options, { nguoiChon: input.actorId, skill: key });
    if (!ve.ok) return fail(ve.code);
  }
  return null;
}
