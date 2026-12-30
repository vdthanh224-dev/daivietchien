// CT0010 cụm05 vá lỗ H1-H13 (Ngự Sử cum09) — module thuần, không import,
// không đọc env/mạng/state trận. Đích khi áp:
// server/functions/game-engine/src/vaLoCt0010.js
// handlerDd47.js + handler200.js ủy quyền các kiểm tra dưới đây; engine là
// tầng duy nhất được khẳng định ngữ cảnh Vương Triều và cấp vé prompt
// server (client không tự khai được hai thứ này, xem patch-gameEngine).

// ===== H7: freeze sâu (registry/mapping không sửa lồng nhau trong tiến trình) =====
export function dongBangSau(value, seen = new WeakSet()) {
  if (!value || typeof value !== "object" || seen.has(value)) return value;
  seen.add(value);
  for (const key of Object.keys(value)) dongBangSau(value[key], seen);
  return Object.freeze(value);
}

// ===== H3: danh tính chuẩn hóa kiểu =====
// id/team hợp lệ: số hữu hạn, hoặc chuỗi không rỗng. Chuỗi số nguyên
// ("1", " 01 ") chuẩn hóa về cùng khóa với số 1 -> không tự-buff bằng lệch
// kiểu. NaN/Infinity/boolean/object/array/rỗng -> null (fail-closed).
export function chuanHoaDinhDanh(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value === 0 ? 0 : value) : null;
  }
  if (typeof value === "string") {
    const s = value.trim();
    if (!s) return null;
    if (/^[+-]?\d+$/.test(s)) {
      const n = Number(s);
      return Number.isSafeInteger(n) ? String(n === 0 ? 0 : n) : null;
    }
    return s;
  }
  return null;
}
export function cungMotNguoi(a, b) {
  const ka = chuanHoaDinhDanh(a?.id ?? a);
  const kb = chuanHoaDinhDanh(b?.id ?? b);
  return ka !== null && ka === kb;
}
// Quan hệ từ actor/target thô; dữ liệu rác -> null (không thành đồng minh).
export function quanHeCung(actor, target) {
  const actorId = chuanHoaDinhDanh(actor?.id);
  const targetId = chuanHoaDinhDanh(target?.id);
  const actorTeam = chuanHoaDinhDanh(actor?.team);
  const targetTeam = chuanHoaDinhDanh(target?.team);
  if (actorId === null || targetId === null || actorTeam === null || targetTeam === null) {
    return null;
  }
  if (actorId === targetId) return "ban-than";
  return actorTeam === targetTeam ? "dong-minh-khac" : "dich";
}

// ===== H1/H2/H13: thang số =====
// Phán 2026-12-31 06:17 chốt H13: TAN_CONG (sát thương tấn công từ kỹ
// năng) giữ nguyên heSo=1 như GIAM/HOI/KHAC/TU_THANG; x2,5 chỉ cho Võ
// khi Trảm (luật riêng gameEngine/op TRAM). Liệt kê 8 số TAN_CONG của
// 41 skill để phân loại; skill mới khai tường minh loai, cấm suy từ tên.
export const SO_TAN_CONG_41 = dongBangSau([
  { skill: "Phò Mã Lý", ten: "phản gây", nhom: "phan-gay" },
  { skill: "Thái Tông Triều", ten: "Trảm cộng 1/4 Chính (giá trị mốc)", nhom: "tram-cong" },
  { skill: "Súng Thần Cơ", ten: "gây =Trí (giá trị mốc)", nhom: "gay-theo-chi-so" },
  { skill: "Cha Con Nghĩa", ten: "Trảm cộng khi giữ Ấn", nhom: "tram-cong" },
  { skill: "Bình Ngô Cáo", ten: "mất máu trực tiếp", nhom: "mat-mau-truc-tiep" },
  { skill: "Đánh Đông Quan", ten: "mất máu trực tiếp khi không trang bị", nhom: "mat-mau-truc-tiep" },
  { skill: "Diên Hồng Nghị", ten: "lính cộng phẳng", nhom: "linh-cong-phang" },
  { skill: "Hoa Lư Kế", ten: "phản gây", nhom: "phan-gay" },
]);
export const DINH_NGHIA_TAN_CONG = dongBangSau({
  loai: "TAN_CONG",
  heSo: 1, // phán 06:17: giữ nguyên, không nhân 2,5
  dinhNghia:
    "Số gây sát thương/mất máu trực tiếp/phản gây/Trảm cộng/gây theo chỉ số " +
    "và lính cộng phẳng thuộc nhóm TAN_CONG của kỹ năng: giữ nguyên số gốc " +
    "(heSo=1). Chỉ đòn Trảm thường mới gây 2,5 x Võ, tính riêng ở engine.",
  baoGomNhom: ["phan-gay", "tram-cong", "gay-theo-chi-so", "mat-mau-truc-tiep", "linh-cong-phang"],
  soDaPhan41: SO_TAN_CONG_41,
  khongNhan: ["TAN_CONG", "GIAM", "HOI", "KHAC", "TU_THANG"],
  lamTron: {
    quyTac: "GIU_NGUYEN_PHAN_THAP_PHAN_O_TANG_THANG",
    viDu: [19.5, 25],
    ghiChu: "dich = goc (heSo=1 mọi loại, phán 06:17); không floor/ceil/round tại đây.",
  },
  phanLoaiSkillMoi:
    "Phải khai tường minh loai từng số trong registry; thiếu/lạ -> fail-closed, cấm đoán từ tên.",
});

// H8: 4 số công thức mốc đóng băng — handler thật tính từ chỉ số sống.
export const SO_CONG_THUC_MOC = dongBangSau([
  { skill: "Thái Tông Triều", ten: "Trảm cộng 1/4 Chính (giá trị mốc)", chiSo: "CHINH", chia: 4, gocMoc: 19.5 },
  { skill: "Giữ Triều Trần", ten: "giảm =Chính (giá trị mốc)", chiSo: "CHINH", chia: 1, gocMoc: 66 },
  { skill: "Súng Thần Cơ", ten: "gây =Trí (giá trị mốc)", chiSo: "TRI", chia: 1, gocMoc: 94 },
  { skill: "Bạch Đằng Phú", ten: "giảm =Trí (giá trị mốc)", chiSo: "TRI", chia: 1, gocMoc: 85 },
]);
export function timSoCongThuc(skill, ten) {
  return SO_CONG_THUC_MOC.find((s) => s.skill === skill && s.ten === ten) ?? null;
}
// Trả goc tính từ chỉ số sống, hoặc null nếu thiếu/rác (fail-closed).
export function tinhGocCongThuc(skill, ten, chiSoSong) {
  const spec = timSoCongThuc(skill, ten);
  if (!spec || !chiSoSong || typeof chiSoSong !== "object") return null;
  const v = chiSoSong[spec.chiSo];
  if (typeof v !== "number" || !Number.isFinite(v) || v <= 0 || v > 100000) return null;
  const goc = v / spec.chia;
  return Number.isFinite(goc) && goc > 0 ? goc : null;
}

export function scaleNumberCung(so, heSoTheoLoai) {
  if (!so || typeof so !== "object" || !Object.hasOwn(heSoTheoLoai ?? {}, so.loai)) {
    return { ok: false, code: "LOAI_SO_LA", loai: so?.loai ?? null };
  }
  if (typeof so.goc !== "number" || !Number.isFinite(so.goc) || so.goc < 0) {
    return { ok: false, code: "SO_KHONG_HUU_HAN", ten: so.ten ?? null };
  }
  // H2: mọi dấu vết đã-nhân-thang không phải đúng false/undefined đều chặn
  // (1, "true", "false", {}, []...), không nhân thang hai lần 125 -> 312,5.
  if (Object.hasOwn(so, "daNhanThang") && so.daNhanThang !== false && so.daNhanThang !== undefined) {
    return { ok: false, code: "NHAN_THANG_HAI_LAN", ten: so.ten ?? null };
  }
  const heSo = heSoTheoLoai[so.loai];
  const dich = so.goc * heSo;
  // H1: tràn Infinity / vượt miền nguyên an toàn -> chặn, không cấp số.
  if (!Number.isFinite(dich) || dich > Number.MAX_SAFE_INTEGER) {
    return { ok: false, code: "TRAN_SO", ten: so.ten ?? null, loai: so.loai, goc: so.goc, heSo };
  }
  return {
    ok: true, ten: so.ten ?? null, loai: so.loai, goc: so.goc, heSo, dich,
    daNhanThang: true, lamTron: DINH_NGHIA_TAN_CONG.lamTron.quyTac,
  };
}

// ===== H4/H6: vai trò thừa + một người hai vai =====
export function kiemVaiTroThua(vaiTroSpecs, targets) {
  if (!targets || typeof targets !== "object" || Array.isArray(targets)) {
    return { ok: false, code: "MUC_TIEU_RAC", vaiTroThua: [] };
  }
  const hopLe = new Set((vaiTroSpecs ?? []).map((v) => v.role));
  const thua = Object.keys(targets).filter((k) => !hopLe.has(k));
  return thua.length
    ? { ok: false, code: "VAI_TRO_THUA", vaiTroThua: thua }
    : { ok: true, code: "DAT", vaiTroThua: [] };
}
export function kiemTrungNguoiHaiVai(targets) {
  if (!targets || typeof targets !== "object") return { ok: false, code: "MUC_TIEU_RAC" };
  const seen = new Map();
  for (const [role, person] of Object.entries(targets)) {
    if (person === null || person === undefined) continue; // thiếu vai trò xử lý ở tầng khác
    const key = chuanHoaDinhDanh(person?.id);
    if (key === null) return { ok: false, code: "THIEU_DU_LIEU_NGUOI", role };
    if (seen.has(key)) {
      return { ok: false, code: "TRUNG_NGUOI_HAI_VAI", roles: [seen.get(key), role] };
    }
    seen.set(key, role);
  }
  return { ok: true, code: "DAT" };
}

// ===== H5: vé prompt server một lần (nonce + hạn + đúng người + tiêu thụ) =====
// Cổng sống ở server state (engine giữ một cổng cho trận/phiên); client chỉ
// cầm vé {promptId, nonce, nguoiChon, hetHan, skill} do server phát.
// Vé tự khai không qua cổng -> không xác thực được -> chặn.
export function taoCongPrompt({ nowFn = () => Date.now() } = {}) {
  const cho = new Map();
  const sinh = (prefix) =>
    `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${nowFn()}-${Math.random().toString(36).slice(2)}`}`;
  return Object.freeze({
    phat({ promptId, nonce, nguoiChon, hetHan, skill = null, now } = {}) {
      const t = typeof now === "number" ? now : nowFn();
      const nguoi = chuanHoaDinhDanh(nguoiChon);
      if (nguoi === null) return { ok: false, code: "PROMPT_NGUOI_CHON_RAC" };
      if (typeof hetHan !== "number" || !Number.isFinite(hetHan) || hetHan <= t) {
        return { ok: false, code: "PROMPT_HET_HAN" };
      }
      const id = typeof promptId === "string" && promptId ? promptId : sinh("prompt");
      if (cho.has(id)) return { ok: false, code: "PROMPT_TRUNG_ID" };
      const ve = {
        promptId: id,
        nonce: typeof nonce === "string" && nonce ? nonce : sinh("nonce"),
        nguoiChon: nguoi,
        hetHan,
        skill,
      };
      cho.set(id, { ...ve, daDung: false });
      return { ok: true, code: "DAT", ve: { ...ve } };
    },
    tieuThu(ve, { nguoiChon, skill = null, now } = {}) {
      const t = typeof now === "number" ? now : nowFn();
      if (!ve || typeof ve !== "object" || Array.isArray(ve)) {
        return { ok: false, code: "PROMPT_THIEU_VE" };
      }
      const ban = typeof ve.promptId === "string" ? cho.get(ve.promptId) : undefined;
      if (!ban) return { ok: false, code: "PROMPT_KHONG_TON_TAI" };
      if (ban.daDung) return { ok: false, code: "PROMPT_DA_DUNG_REPLAY" };
      if (ve.nonce !== ban.nonce) return { ok: false, code: "PROMPT_SAI_NONCE" };
      if (ve.hetHan !== ban.hetHan || ban.hetHan <= t) {
        return { ok: false, code: "PROMPT_HET_HAN" };
      }
      const nguoi = chuanHoaDinhDanh(nguoiChon ?? ve.nguoiChon);
      if (nguoi === null || nguoi !== ban.nguoiChon
          || chuanHoaDinhDanh(ve.nguoiChon) !== ban.nguoiChon) {
        return { ok: false, code: "PROMPT_SAI_NGUOI_CHON" };
      }
      if (ban.skill !== null && skill !== null && ban.skill !== skill) {
        return { ok: false, code: "PROMPT_SAI_SKILL" };
      }
      ban.daDung = true; // tiêu thụ đúng một lần, chỉ khi mọi kiểm đạt
      return { ok: true, code: "DAT", promptId: ban.promptId };
    },
    conCho(promptId) {
      const ban = cho.get(promptId);
      return !!ban && !ban.daDung;
    },
  });
}
const TRUONG_VE_PROMPT = ["promptId", "nonce", "hetHan", "nguoiChon", "promptTicket", "promptGate"];
export function coTruongVePrompt(options) {
  return !!options && typeof options === "object"
    && TRUONG_VE_PROMPT.some((k) => Object.hasOwn(options, k));
}
// Kiểm vé trong options của adapt/precheck. Bắt buộc cổng server (object có
// tieuThu do engine tiêm vào, client JSON không giả được) + vé khớp.
// options: {promptGate, promptTicket|{promptId,nonce,hetHan,nguoiChon}, now?}
export function kiemVePrompt(options, { nguoiChon, skill = null } = {}) {
  const o = options && typeof options === "object" ? options : {};
  const gate = o.promptGate;
  if (!gate || typeof gate.tieuThu !== "function") {
    return { ok: false, code: "PROMPT_CHUA_XAC_THUC_SERVER" };
  }
  const ve = o.promptTicket ?? {
    promptId: o.promptId, nonce: o.nonce, hetHan: o.hetHan, nguoiChon: o.nguoiChon,
  };
  return gate.tieuThu(ve, { nguoiChon, skill, now: o.now });
}

// ===== H9: cờ null-safe =====
export function envBatCung(env, keys) {
  if (!env || typeof env !== "object" || Array.isArray(env)) return false;
  let v;
  for (const k of keys) {
    if (env[k] !== undefined) { v = env[k]; break; }
  }
  if (v === undefined || v === null || v === "") return false;
  return ["1", "true", "on", "yes"].includes(String(v).trim().toLowerCase());
}

// ===== H10: nguoi-khac chỉ tin khi engine khẳng định Vương Triều =====
export function nguoiKhacHopLe(relation, boiCanhVuongTrieu) {
  return relation !== "nguoi-khac" || boiCanhVuongTrieu === true;
}

// ===== H12: cực trị trên snapshot engine (danh tính chuẩn hóa) =====
// spec: {phamVi:'dong-minh-khac'|'toan-ban', chon:'xa-nhat'|'gan-nhat'|
// 'it-nhat'|'nhieu-nhat', truong, codeSai}. Hòa: chọn trong nhóm cực trị;
// chết loại khỏi nhóm; thiếu/rác/trùng id -> fail-closed.
const QUAN_HE_SNAPSHOT = new Set(["ban-than", "dong-minh-khac", "dich"]);
export function kiemCucTriCung(key, spec, targetId, players) {
  if (!spec) return { ok: false, code: "KHONG_CO_CUC_TRI", key };
  if (!Array.isArray(players) || players.length === 0) {
    return { ok: false, code: "THIEU_DU_LIEU_CUC_TRI", key };
  }
  const targetKey = chuanHoaDinhDanh(targetId);
  if (targetKey === null) return { ok: false, code: "THIEU_DU_LIEU_CUC_TRI", key };
  const ids = new Set();
  for (const p of players) {
    const idKey = chuanHoaDinhDanh(p?.id);
    if (idKey === null || typeof p.alive !== "boolean"
        || (p.alive && !QUAN_HE_SNAPSHOT.has(p.relation))) {
      return { ok: false, code: "THIEU_DU_LIEU_CUC_TRI", key };
    }
    if (ids.has(idKey)) return { ok: false, code: "TRUNG_ID_NGUOI_CHOI", key };
    ids.add(idKey);
  }
  const pool = players.filter((p) => p.alive === true
    && (spec.phamVi === "toan-ban" || p.relation === "dong-minh-khac"));
  if (pool.length === 0) {
    return {
      ok: false,
      code: spec.phamVi === "dong-minh-khac" ? "KHONG_CO_DONG_MINH" : "KHONG_CO_NGUOI_CON_SONG",
      key,
    };
  }
  const hopLe = (p) => {
    const v = p[spec.truong];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return false;
    if (spec.truong === "soBaiTrenTay" || spec.truong === "soBinhLinh") {
      return Number.isInteger(v);
    }
    return true;
  };
  if (!pool.every(hopLe)) return { ok: false, code: "THIEU_DU_LIEU_CUC_TRI", key };
  const values = pool.map((p) => p[spec.truong]);
  const cucTri = (spec.chon === "xa-nhat" || spec.chon === "nhieu-nhat")
    ? Math.max(...values)
    : Math.min(...values);
  const nhom = pool.filter((p) => p[spec.truong] === cucTri);
  const nhomIds = nhom.map((p) => p.id);
  return nhom.some((p) => chuanHoaDinhDanh(p.id) === targetKey)
    ? { ok: true, code: "DAT", key, cucTri, nhomIds }
    : { ok: false, code: spec.codeSai, key, cucTri, nhomIds };
}

// Danh sách id toàn bộ (Quốc Hiệu Mới): chuẩn hóa + chống trùng/rác.
export function chuanHoaDanhSachId(ids) {
  if (!Array.isArray(ids)) return null;
  const out = [];
  const seen = new Set();
  for (const id of ids) {
    const key = chuanHoaDinhDanh(id);
    if (key === null || seen.has(key)) return null;
    seen.add(key);
    out.push(key);
  }
  return out;
}

// Dấu nội bộ (Symbol, JSON client không giả được): adaptSkill đã kiểm vé
// một lần cho cả skill, validateTarget từng vai trò không tiêu thụ lại.
export const VE_PROMPT_DA_KIEM = Symbol("ct0010.vePromptDaKiem");

// H12: đặc tả cực trị DD202 dùng chung adapter + handler200 (một nguồn).
export const CUC_TRI_DD202 = dongBangSau({
  DD47_TO_LICH: { loai: "khoang-cach", phamVi: "dong-minh-khac", chon: "xa-nhat", truong: "kcTuActor", codeSai: "SAI_KHOANG_CACH_CUC_TRI" },
  DD47_HOA_LU: { loai: "khoang-cach", phamVi: "dong-minh-khac", chon: "gan-nhat", truong: "kcTuActor", codeSai: "SAI_KHOANG_CACH_CUC_TRI" },
  DD47_HAI_TRIEU_HAU: { loai: "toan-ban", phamVi: "toan-ban", chon: "it-nhat", truong: "mau", codeSai: "SAI_TIEU_CHI_IT_MAU_NHAT_TOAN_BAN" },
  DD47_CHIEU_THIEN_DO: { loai: "toan-ban", phamVi: "toan-ban", chon: "nhieu-nhat", truong: "soBaiTrenTay", codeSai: "SAI_TIEU_CHI_NHIEU_BAI_NHAT_TOAN_BAN" },
  DD47_KHUYEN_LY_LEN: { loai: "toan-ban", phamVi: "toan-ban", chon: "it-nhat", truong: "soBinhLinh", codeSai: "SAI_TIEU_CHI_IT_LINH_NHAT_TOAN_BAN" },
  DD47_THAI_PHO_TRIEU: { loai: "toan-ban", phamVi: "toan-ban", chon: "nhieu-nhat", truong: "soBinhLinh", codeSai: "SAI_TIEU_CHI_NHIEU_LINH_NHAT_TOAN_BAN" },
});
