// G09 DD51/DD149 — cầu aiPolicy <-> handler theo thang DD139 (làn04 tăng tốc21, 2026-12-31).
// Nguồn sự thật DUY NHẤT phía mục tiêu/số: handlerDd47 MAPPING (41 skill/46 vai trò,
// tên vai trò DD202). Bảng policy DD51 chỉ định tính (cửa/cờ/ưu tiên), không số cân bằng.
// Thang phán 2026-12-31 06:17: TAN_CONG kỹ năng + GIAM/HOI/KHAC/TU_THANG x1 giữ nguyên (scaleNumber handler); x2,5 chỉ Trảm=2,5xVõ ở engine.
// Cổng mặc định TẮT + allowlist rỗng: evaluate trả CO_TAT, AI không kích, legacy nguyên vẹn.
// Súng Thần Cơ 235 / phản Phò Mã Lý 125: loại sát thương tấn công CHƯA khóa nhánh
// (qua-Trí vs mất-máu-trực-tiếp) -> fail-closed LOAI_SAT_THUONG_CHUA_KHOA khi cờ bật
// mà chưa khai nhánh; không tự hạ số, không tự chọn nhánh (chờ phán/handler khai).
import { POLICIES, findPolicy, orderSkills } from "./aiPolicyDd51.js";
import { MAPPING, findMapping, validateTarget, scaleNumber, HE_SO_THEO_LOAI } from "./handlerDd47.js";

export { POLICIES, orderSkills, HE_SO_THEO_LOAI };
export const SKILL_CHUA_KHOA_LOAI_SAT_THUONG = Object.freeze(["Súng Thần Cơ", "Phò Mã Lý"]);
export const NHANH_SAT_THUONG = Object.freeze(["qua-tri", "mat-mau-truc-tiep"]);

let config = { enabled: false, allowlist: new Set() };
export function configureAiPolicyThang(input = {}) {
  const { enabled = false, skills = null } = (input && typeof input === "object") ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const key = String(item ?? "").trim();
    if (key && findMapping(key)) allowlist.add(key); // skill lạ/prototype bỏ qua
  }
  config = { enabled: enabled === true, allowlist };
  return aiPolicyThangSummary();
}
export function aiPolicyThangSummary() {
  return {
    enabled: config.enabled,
    allowlist: [...config.allowlist].sort(),
    policies: POLICIES.length,
    skills: MAPPING.length,
    roles: MAPPING.reduce((n, m) => n + m.vaiTro.length, 0),
    policyRoles: POLICIES.reduce((n, p) => n + Object.keys(p.chonMucTieu).length, 0),
    chuaKhoaLoaiSatThuong: [...SKILL_CHUA_KHOA_LOAI_SAT_THUONG],
  };
}

// Đối chiếu cấu trúc DD51<->handler: 41/41 skill, 46/46 vai trò đúng tên DD202.
export function doiChieuPolicyHandler() {
  const lech = [];
  for (const m of MAPPING) {
    const p = findPolicy(m.skillNguon);
    if (!p) { lech.push({ skill: m.skillNguon, code: "THIEU_POLICY" }); continue; }
    const pr = Object.keys(p.chonMucTieu).sort().join(",");
    const mr = m.vaiTro.map((v) => v.role).sort().join(",");
    if (pr !== mr) lech.push({ skill: m.skillNguon, code: "LECH_VAI_TRO", policy: pr, handler: mr });
  }
  for (const p of POLICIES) if (!findMapping(p.skill)) lech.push({ skill: p.skill, code: "POLICY_KHONG_HANDLER" });
  return { ok: lech.length === 0, lech };
}

// Đối chiếu thang phán 06:17 trên toàn bộ số handler: hệ số đúng loại (=1), dich=goc.
export function doiChieuThang() {
  const lech = []; const theoLoai = {};
  for (const m of MAPPING) for (const n of m.so) {
    theoLoai[n.loai] = (theoLoai[n.loai] || 0) + 1;
    const r = scaleNumber(n);
    if (n.heSo !== HE_SO_THEO_LOAI[n.loai] || Math.abs(n.dich - n.goc * n.heSo) > 1e-9 || !r.ok || r.dich !== n.dich)
      lech.push({ skill: m.skillNguon, so: n });
  }
  return { ok: lech.length === 0, theoLoai, lech };
}

// Hợp đồng tính cờ DD149: cờ định tính tính từ số ĐÃ thang, giảm/hồi giữ nguyên.
// Trả cờ, không đặt ngưỡng cân bằng mới ngoài so sánh trực tiếp đòn vs phần giảm/máu.
export function tinhCoThang({ donTanCongGoc, phanGiam = 0, mauMucTieu = null, nhanhSatThuong = null, triMucTieu = 0 } = {}) {
  const don = scaleNumber({ ten: "don", loai: "TAN_CONG", goc: donTanCongGoc });
  if (!don.ok || typeof phanGiam !== "number" || !Number.isFinite(phanGiam) || phanGiam < 0)
    return { ok: false, code: "THIEU_DU_LIEU_THANG" };
  let satThuong = don.dich;
  if (nhanhSatThuong === "qua-tri") {
    if (typeof triMucTieu !== "number" || !Number.isFinite(triMucTieu) || triMucTieu < 0)
      return { ok: false, code: "THIEU_DU_LIEU_THANG" };
    satThuong = Math.max(0, don.dich * 100 / (100 + triMucTieu) - phanGiam);
  } else if (nhanhSatThuong === "mat-mau-truc-tiep") {
    satThuong = don.dich; // bỏ qua Trí/giảm
  } else if (nhanhSatThuong !== null) {
    return { ok: false, code: "NHANH_SAT_THUONG_LA" };
  } else {
    satThuong = Math.max(0, don.dich - phanGiam); // đòn kỹ năng + giảm đều giữ nguyên, không x2,5
  }
  const flags = {};
  flags["don-du-lon-so-voi-phan-giam"] = don.dich > phanGiam;
  flags["don-nho-hon-phan-giam"] = don.dich <= phanGiam;
  if (mauMucTieu !== null) {
    if (typeof mauMucTieu !== "number" || !Number.isFinite(mauMucTieu))
      return { ok: false, code: "THIEU_DU_LIEU_THANG" };
    flags["sap-bi-ha-guc"] = satThuong >= mauMucTieu;
    flags["mau-thap"] = mauMucTieu <= satThuong;
  }
  return { ok: true, donDaThang: don.dich, satThuong, flags };
}

// Đánh giá kích: cổng tắt -> CO_TAT; bật+allowlist mới xét cửa/cờ/phía handler.
export function evaluateAiPolicyThang(skill, actor, targets = {}, context = null) {
  if (!config.enabled || config.allowlist.size === 0) return { ok: false, code: "CO_TAT", skill };
  if (!config.allowlist.has(skill)) return { ok: false, code: "NGOAI_ALLOWLIST", skill };
  const m = findMapping(skill); const p = findPolicy(skill);
  if (!m || !p) return { ok: false, code: "SKILL_LA", skill };
  if (SKILL_CHUA_KHOA_LOAI_SAT_THUONG.includes(skill)
      && !NHANH_SAT_THUONG.includes(context?.nhanhSatThuong))
    return { ok: false, code: "LOAI_SAT_THUONG_CHUA_KHOA", skill };
  if (!context || typeof context !== "object" || !context.flags || typeof context.flags !== "object")
    return { ok: false, code: "THIEU_DU_LIEU_NGU_CANH", skill };
  if (context.cua !== p.cua) return { ok: false, code: "SAI_CUA", skill, cuaDung: p.cua };
  for (const f of p.dieuKienKich) if (context.flags[f] !== true)
    return { ok: false, code: "DIEU_KIEN_CHUA_DU", skill, flag: f };
  for (const f of p.khongKich) if (context.flags[f] === true)
    return { ok: false, code: "CO_KHONG_KICH", skill, flag: f };
  const options = { luaChonNguoiChoi: context.luaChonNguoiChoi, phiaChon: context.phiaChon };
  for (const v of m.vaiTro) {
    const r = validateTarget(skill, v.role, actor, targets?.[v.role], options);
    if (!r.ok) return { ok: false, code: r.code, skill, role: v.role };
  }
  return { ok: true, code: "DAT", skill, handlerDich: m.handlerDich };
}
