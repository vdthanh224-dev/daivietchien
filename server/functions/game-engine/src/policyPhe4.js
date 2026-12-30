// CT0010 cụm04 phe4 (Cận Đại 124–148): policy 50 kỹ năng = 25 tướng × 2 slot,
// trong chuẩn 4×25×2=200, không slot 3. Chuẩn y: “Chuẩn y nối đủ 200 kỹ năng,
// cấp CT kế” 2026-12-30 15:57:39 +07; “Đồng ý đọc/sửa/test/commit/push đúng
// worktree server CT0010” 16:04:13 +07. Module này ở thi-hanh/cum04-phe4/,
// KHÔNG tự sửa shared/push/ghi máy; parent áp vào worktree đích.
//
// Căn cứ: mapping cum04 (skill100_data 873aecba… khớp legacy 50/50 tên đúng
// slot, 49/50 text) + cum06 handler200 (khóa CT0010_<SLUG>, cực trị, cờ tắt)
// + cum09 Ngự Sử H1–H13. Hiệu ứng: legacy gameEngine.js đã chứa cả 50
// legacySkillId (đếm tĩnh 2–8 lần/id) nên policy này là cổng tiền-kiểm
// thang/mục tiêu/prompt/cực trị trước legacy, không thi hành hiệu ứng trùng.
// Thang: số trong text chuẩn là giá trị ĐÍCH đã nằm trong legacy engine;
// heSo=1, cấm nhân chồng ×2.5 (H2) cho tới khi H13 chốt định nghĩa TAN_CONG
// và có bảng goc→dich riêng cho phe4. Phân loại loai chỉ để rà soát.
// Fail-closed: thiếu căn cứ/dữ liệu rác -> chặn, không đoán phía.
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("./policy-phe4.json", import.meta.url), "utf8"));

function deepFreeze(o) {
  if (o && typeof o === "object") { Object.values(o).forEach(deepFreeze); Object.freeze(o); }
  return o;
}
export const POLICY_PHE4 = deepFreeze(data.rows);
const byKey = new Map(POLICY_PHE4.map((r) => [r.key, r]));
const byLegacy = new Map(POLICY_PHE4.map((r) => [r.legacySkillId, r]));
export function findPolicyPhe4(id) {
  const k = String(id ?? "").trim().toUpperCase();
  return byKey.get(k) ?? byLegacy.get(k) ?? null; // prototype/lạ -> null
}
export function summaryPhe4() {
  return {
    heroes: new Set(POLICY_PHE4.map((r) => r.heroId)).size,
    skills: POLICY_PHE4.length,
    slot1: POLICY_PHE4.filter((r) => r.slot === 1).length,
    slot2: POLICY_PHE4.filter((r) => r.slot === 2).length,
    slot3: POLICY_PHE4.filter((r) => r.slot > 2).length,
    uniqueKeys: new Set(POLICY_PHE4.map((r) => r.key)).size,
    cucTri: POLICY_PHE4.filter((r) => r.cucTri).length,
    prompt: POLICY_PHE4.filter((r) => r.prompt.can).length,
    so: POLICY_PHE4.reduce((n, r) => n + r.so.length, 0),
    lechText: POLICY_PHE4.filter((r) => r.lechText).map((r) => r.key),
  };
}

// Thang một số: chặn tràn (H1), daNhanThang phải đúng boolean true mới tính
// đã nhân — giá trị truthy lạ (1/"true") bị chặn thay vì nhân hai lần (H2).
export function scalePhe4(so) {
  if (!so || typeof so !== "object") return { ok: false, code: "SO_RAC" };
  if (so.daNhanThang !== undefined && typeof so.daNhanThang !== "boolean")
    return { ok: false, code: "DA_NHAN_THANG_RAC" };
  if (so.daNhanThang === true) return { ok: false, code: "DA_NHAN_THANG" };
  if (!["TAN_CONG", "GIAM", "HOI", "KHAC"].includes(so.loai)) return { ok: false, code: "LOAI_SO_LA" };
  if (typeof so.goc !== "number" || !Number.isFinite(so.goc) || so.goc < 0)
    return { ok: false, code: "SO_KHONG_HUU_HAN" };
  if (so.heSo !== 1) return { ok: false, code: "HE_SO_CHUA_CHOT" }; // phe4 chưa có bảng ×2.5
  const dich = so.goc * so.heSo;
  if (!Number.isFinite(dich)) return { ok: false, code: "TRAN_SO" };
  return { ok: true, dich };
}

const idOk = (id) => (typeof id === "string" && id.length > 0) || (typeof id === "number" && Number.isFinite(id));
// Danh tính nghiêm kiểu (H3): id 1 và "1" là hai danh tính khác nhau -> chặn
// khi so sánh chéo kiểu; team phải là chuỗi không rỗng.
function playerOk(p) {
  return p && typeof p === "object" && idOk(p.id) && typeof p.team === "string" && p.team.length > 0
    && typeof p.alive === "boolean";
}
const sameId = (a, b) => typeof a === typeof b && a === b;

// Tiền-kiểm một kích hoạt phe4. Input thuần từ snapshot engine:
// {id, actor:{id,team,alive,heroId}, targets:{mucTieu?:id,...vai trò thừa bị chặn},
//  players:[{id,team,alive,mau,soBaiTrenTay,soBinhLinh,kcTuActor}],
//  prompt?:{nguoiChon,nonce,hetHan,daDung}, now}
// Trả {ok:true,key,so:[dich...]} hoặc {ok:false,code,key} — không sửa state.
export function precheckPhe4(input = {}) {
  const entry = findPolicyPhe4(input.id);
  if (!entry) return { ok: false, code: "KHONG_CO_POLICY_PHE4", key: null };
  const fail = (code) => ({ ok: false, code, key: entry.key });
  const { actor, targets = {}, players, prompt, now } = input;
  // Chỉ 2 kỹ năng text ghi rõ bản thân bị hạ gục mới xét khi actor đã chết.
  const actorChetHopLe = ["TUAN_THANH", "VINH_LONG"].includes(entry.legacySkillId);
  if (!playerOk(actor) || (!actor.alive && !actorChetHopLe)) return fail("ACTOR_RAC_HOAC_CHET");
  if (actor.heroId !== entry.heroId) return fail("SAI_NEO_TUONG"); // gồm alias Nguyễn Huệ 1-slot
  if (!Array.isArray(players) || players.some((p) => !playerOk(p))) return fail("SNAPSHOT_RAC");
  const ids = players.map((p) => `${typeof p.id}:${p.id}`);
  if (new Set(ids).size !== ids.length) return fail("TRUNG_ID");
  const actorRow = players.find((p) => sameId(p.id, actor.id));
  if (!actorRow || actorRow.team !== actor.team) return fail("ACTOR_KHONG_TRONG_SNAPSHOT");
  if (!targets || typeof targets !== "object" || Array.isArray(targets)) return fail("TARGETS_RAC");
  const extra = Object.keys(targets).filter((k) => k !== "mucTieu");
  if (extra.length) return fail("VAI_TRO_THUA"); // H6: không bỏ qua im lặng

  // Thang toàn bộ số của kỹ năng trước mọi kiểm khác.
  const so = [];
  for (const s of entry.so) { const r = scalePhe4(s); if (!r.ok) return fail(r.code); so.push(r.dich); }

  const needTarget = entry.phia !== "ban-than" && entry.phia !== "toan-ban" || entry.cucTri;
  let target = null;
  if (needTarget || targets.mucTieu !== undefined) {
    if (!idOk(targets.mucTieu)) return fail("THIEU_MUC_TIEU");
    target = players.find((p) => sameId(p.id, targets.mucTieu)) ?? null;
    if (!target) return fail("MUC_TIEU_KHONG_TRONG_SNAPSHOT"); // gồm lệch kiểu id (H3)
    if (!target.alive && entry.trigger !== "khi_bi_ha_guc") return fail("MUC_TIEU_DA_CHET");
  }
  if (target) {
    const ally = target.team === actor.team, self = sameId(target.id, actor.id);
    // Vĩnh Long: text chuẩn "chọn một người", dict/test legacy chặt hơn
    // "đồng minh, không trao địch" — policy lấy bản chặt (tập con an toàn),
    // lệch text vẫn ghi lechText chờ phán, không nới sang địch.
    if (entry.legacySkillId === "VINH_LONG" && (!ally || self)) return fail("VINH_LONG_CHI_DONG_MINH");
    else if (entry.phia === "dich" && (ally || self)) return fail("SAI_PHIA_DICH");
    else if (entry.phia === "ban-than" && !self) return fail("SAI_PHIA_BAN_THAN");
    else if (entry.phia === "nguoi-khac-bat-ky" && self) return fail("SAI_PHIA_NGUOI_KHAC");
    // ke-gay-sat-thuong/muc-tieu-hop-le/nguoi-duoc-chon: phía do ngữ cảnh
    // trigger quyết, engine phải cấp đúng người; ở đây chỉ chặn tự chọn mình
    // khi vai trò là kẻ gây sát thương.
    else if (entry.phia === "ke-gay-sat-thuong" && self) return fail("KE_GAY_LA_BAN_THAN");
  }

  if (entry.cucTri) {
    const { truong, chon, phamVi } = entry.cucTri;
    const pool = players.filter((p) => p.alive
      && (phamVi !== "dich" || (p.team !== actor.team && !sameId(p.id, actor.id))));
    if (!pool.length) return fail("KHONG_CO_NHOM_CUC_TRI");
    for (const p of pool)
      if (typeof p[truong] !== "number" || !Number.isFinite(p[truong])) return fail("THIEU_DU_LIEU_CUC_TRI");
    const vals = pool.map((p) => p[truong]);
    const ext = chon === "it-nhat" ? Math.min(...vals) : Math.max(...vals);
    if (!target || target[truong] !== ext) return fail("SAI_CUC_TRI"); // hòa: trong nhóm là đạt
  }

  if (entry.prompt.can) {
    // H5: prompt phải đúng người chọn, có nonce, chưa hết hạn, chưa tiêu thụ.
    if (!prompt || typeof prompt !== "object") return fail("CHO_NGUOI_CHOI_CHON");
    if (!sameId(prompt.nguoiChon, actor.id)) return fail("PROMPT_SAI_NGUOI");
    if (typeof prompt.nonce !== "string" || !prompt.nonce) return fail("PROMPT_THIEU_NONCE");
    if (typeof prompt.hetHan !== "number" || typeof now !== "number" || !(prompt.hetHan > now))
      return fail("PROMPT_HET_HAN");
    if (prompt.daDung !== false) return fail("PROMPT_DA_DUNG");
  }
  return { ok: true, key: entry.key, legacySkillId: entry.legacySkillId, so };
}
