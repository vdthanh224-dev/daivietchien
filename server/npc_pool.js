// CT0006 (DD65/DD78/DD239/DD241/DD242/DD243): NPC lap ghe tran co ten rieng
// co phong + chuc vai + lai lich hu cau 1 cau + huy hieu "NPC" nguyen van.
// NPC KHONG gia nguoi that: khong chat/ket ban/online/loi moi (social=null),
// khong dua top/khong hang/khong suat tren bang xep hang (bang chi nguoi that,
// huy hieu chi o ghe/tran/lich su/the lai lich — khong tren bang theo DD243).
export const NPC_BADGE = Object.freeze({
  text: "NPC", width: 56, height: 24, bg: "#8C6A2F", border: "#D4AF37",
  fg: "#FFF6DE", font_px: 13, radius: 12, gap_after_name_px: 6,
  places: Object.freeze(["ghe-tim-tran", "trong-tran", "lich-su", "the-lai-lich"]),
});
export const NPC_STATUS_READY = "NPC · Sẵn sàng";
export const NPC_DISCLAIMER = "Nhân vật NPC hư cấu của triều đình — không phải người chơi thật.";
export const NPC_POOL = Object.freeze([
  {
    "chuc_vai": "Vệ úy giữ ải",
    "id": "npc_ta_van_khe",
    "lai_lich": "Giữ ải Vân Khê trong truyện triều đình, thuộc đường núi và hiệu trống canh ba.",
    "ten_rieng": "Tạ Vân Khê"
  },
  {
    "chuc_vai": "Đội trưởng tuần thành",
    "id": "npc_mac_thanh_tung",
    "lai_lich": "Dẫn đội tuần thành ban đêm, ghi sổ cổng và đổi ca theo tiếng chuông lệnh.",
    "ten_rieng": "Mạc Thanh Tùng"
  },
  {
    "chuc_vai": "Canh tháp chuông",
    "id": "npc_chu_da_lan",
    "lai_lich": "Canh tháp chuông phía đông, đánh hiệu báo giờ cho phiên chợ sớm.",
    "ten_rieng": "Chu Dạ Lan"
  },
  {
    "chuc_vai": "Thợ rèn khí giới",
    "id": "npc_dao_kiem_son",
    "lai_lich": "Rèn khí giới trong xưởng triều đình, chỉ nhận thép đã qua kiểm của kho.",
    "ten_rieng": "Đào Kiếm Sơn"
  },
  {
    "chuc_vai": "Giữ trạm ngựa",
    "id": "npc_lieu_phong_tran",
    "lai_lich": "Giữ trạm ngựa ven sông, chăm ngựa dịch và sổ đường thư hỏa tốc.",
    "ten_rieng": "Liễu Phong Trần"
  },
  {
    "chuc_vai": "Giữ kho lương",
    "id": "npc_ha_bich_dao",
    "lai_lich": "Giữ kho lương mùa gặt, cân thóc vào sổ và niêm phong cửa kho mỗi tối.",
    "ten_rieng": "Hà Bích Dao"
  },
  {
    "chuc_vai": "Canh bến sông",
    "id": "npc_trinh_hai_dang",
    "lai_lich": "Canh bến sông lúc nước lên, treo đèn hiệu cho thuyền lương cập bờ.",
    "ten_rieng": "Trịnh Hải Đăng"
  },
  {
    "chuc_vai": "Luyện binh sân cát",
    "id": "npc_ngo_tung_lam",
    "lai_lich": "Luyện đội hình sân cát, dạy lính mới giữ hàng khi trống trận nổi lên.",
    "ten_rieng": "Ngô Tùng Lâm"
  },
  {
    "chuc_vai": "Giữ chợ phiên",
    "id": "npc_phung_nguyet_cam",
    "lai_lich": "Giữ trật tự chợ phiên, phân xử cân đong và mở cổng chợ đúng giờ.",
    "ten_rieng": "Phùng Nguyệt Cầm"
  },
  {
    "chuc_vai": "Giữ cầu đá",
    "id": "npc_do_truong_phong",
    "lai_lich": "Giữ cầu đá qua suối cạn, kiểm ván cầu sau mỗi trận mưa lớn.",
    "ten_rieng": "Đỗ Trường Phong"
  },
  {
    "chuc_vai": "Giữ vườn thuốc",
    "id": "npc_vu_thanh_loan",
    "lai_lich": "Trồng thuốc trong vườn triều đình, ghi mùa hái lá vào sổ thuốc.",
    "ten_rieng": "Vũ Thanh Loan"
  },
  {
    "chuc_vai": "Cầm cờ hiệu",
    "id": "npc_hoang_ky_son",
    "lai_lich": "Cầm cờ hiệu trên đài quan sát, truyền lệnh bằng ba màu cờ quy ước.",
    "ten_rieng": "Hoàng Kỳ Sơn"
  },
  {
    "chuc_vai": "Canh đê",
    "id": "npc_ly_van_dai",
    "lai_lich": "Canh đê mùa nước nổi, đo mực nước và báo trạm gác khi đê thấm.",
    "ten_rieng": "Lý Vân Đài"
  },
  {
    "chuc_vai": "Giữ xưởng gỗ",
    "id": "npc_tran_moc_huong",
    "lai_lich": "Giữ xưởng gỗ đóng xe lương, chọn gỗ khô cho bánh xe đường dài.",
    "ten_rieng": "Trần Mộc Hương"
  },
  {
    "chuc_vai": "Giữ đường đèo",
    "id": "npc_le_son_ha",
    "lai_lich": "Giữ đường đèo phía bắc, dọn đá lở và cắm mốc cho đoàn lương qua.",
    "ten_rieng": "Lê Sơn Hà"
  },
  {
    "chuc_vai": "Thợ đóng thuyền",
    "id": "npc_pham_hai_au",
    "lai_lich": "Đóng thuyền sông trong xưởng bến, thử thuyền trống trước khi chở lương.",
    "ten_rieng": "Phạm Hải Âu"
  },
  {
    "chuc_vai": "Giữ chuông lệnh",
    "id": "npc_duong_kim_chung",
    "lai_lich": "Giữ chuông lệnh ở sân triều, chỉ đánh chuông khi có lệnh đóng dấu.",
    "ten_rieng": "Dương Kim Chung"
  },
  {
    "chuc_vai": "Giữ kho muối",
    "id": "npc_mai_tuyet_son",
    "lai_lich": "Giữ kho muối ven biển, phơi muối theo nắng và ghi bao vào sổ kho.",
    "ten_rieng": "Mai Tuyết Sơn"
  },
  {
    "chuc_vai": "Tuần đường núi",
    "id": "npc_cao_van_linh",
    "lai_lich": "Tuần đường núi quanh ải, vẽ lại mốc suối cạn sau mùa khô.",
    "ten_rieng": "Cao Vân Lĩnh"
  },
  {
    "chuc_vai": "Giữ ruộng công",
    "id": "npc_dinh_thu_phong",
    "lai_lich": "Giữ ruộng công ngoài thành, chia nước mương theo lịch của xã.",
    "ten_rieng": "Đinh Thu Phong"
  },
  {
    "chuc_vai": "Canh giếng làng",
    "id": "npc_to_bich_thuy",
    "lai_lich": "Canh giếng làng mùa hạn, giữ gàu chung và sổ lượt lấy nước.",
    "ten_rieng": "Tô Bích Thủy"
  },
  {
    "chuc_vai": "Huấn luyện kiếm đội",
    "id": "npc_quach_truong_kiem",
    "lai_lich": "Huấn luyện kiếm đội trong sân võ, bắt đầu mỗi buổi bằng bài giữ thế.",
    "ten_rieng": "Quách Trường Kiếm"
  },
  {
    "chuc_vai": "Giữ cổng thành",
    "id": "npc_nghiem_phong_vu",
    "lai_lich": "Giữ cổng thành phía nam, kiểm thẻ ra vào của đoàn xe lương.",
    "ten_rieng": "Nghiêm Phong Vũ"
  },
  {
    "chuc_vai": "Giữ thư khố",
    "id": "npc_bach_ngoc_tram",
    "lai_lich": "Giữ thư khố triều đình, sắp chiếu thư theo năm và niêm hộp gỗ.",
    "ten_rieng": "Bạch Ngọc Trâm"
  }
].map((n) => Object.freeze(n)));
const BY_ID = new Map(NPC_POOL.map((n) => [n.id, n]));
export const npcById = (id) => BY_ID.get(String(id || "")) || null;

function hashSeed(s) {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// Chon NPC khong trung trong mot tran, tat dinh theo seed (roomId/matchId):
// lich su dung lai npc_id da luu nen ten khong doi sau tran. Vuot pool thi
// dung thang, khong bia ten gamer de lap cho.
export function pickNpcs(seed, count) {
  if (!Number.isInteger(count) || count < 0) throw new Error(`npc_count_invalid:${count}`);
  if (count > NPC_POOL.length) throw new Error(`npc_pool_exhausted:${count}>${NPC_POOL.length}`);
  const idx = NPC_POOL.map((_, i) => i);
  let h = hashSeed(seed);
  for (let i = idx.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, count).map((i) => NPC_POOL[i]);
}
// Nhan dien may bang co, khong suy tu ten: tin hieu may thang co human
// mau thuan (fail-closed). Thieu co = unknown, khong gia nguoi, khong cap
// ten rieng/lai lich.
export function actorKind(actor = {}) {
  if (actor.takeover || actor.isAiTakeover) return "takeover";
  if (actor.boss || actor.bossId) return "boss";
  const uid = String(actor.uid ?? actor.userId ?? actor.user_id ?? "");
  if (actor.actor_kind === "npc" || actor.isAI === true || actor.is_npc === true
      || uid.startsWith("bot_")) return "npc";
  if (actor.actor_kind === "human") return "human";
  return "unknown";
}
export const isNpcActor = (actor) => actorKind(actor) === "npc";
// Danh tinh hien thi cua mot ghe NPC: ten luon "NPC · {ten rieng}" kem huy
// hieu/chuc vai/lai lich/disclaimer; social luon null.
export function npcSeatIdentity(entry) {
  if (!entry) throw new Error("npc_missing_pool_entry");
  return {
    actor_kind: "npc", isAI: true, is_npc: true,
    npc_id: entry.id, npcId: entry.id,
    userId: `bot_${entry.id}`,
    userName: `NPC · ${entry.ten_rieng}`,
    name: `NPC · ${entry.ten_rieng}`,
    ten_rieng: entry.ten_rieng, chuc_vai: entry.chuc_vai, lai_lich: entry.lai_lich,
    badge: NPC_BADGE.text, badgeSpec: { ...NPC_BADGE, places: [...NPC_BADGE.places] },
    status: NPC_STATUS_READY, disclaimer: NPC_DISCLAIMER, social: null,
    nhanSuatHuman: false, eligible_for_human_rewards: false,
  };
}
// Gan danh tinh NPC cho cac ghe AI trong mot danh sach ghe (theo thu tu ghe),
// tat dinh theo seed, khong trung ten. Ghe boss (bot_boss/bossId) giu nguyen
// ten boss, khong chong huy hieu NPC. Tra ve danh sach moi (khong sua goc).
export function assignNpcIdentities(slots, seed) {
  const list = Array.isArray(slots) ? slots : [];
  const isNpcSeat = (s) => s && actorKind(s) === "npc"
    && String(s.userId || "") !== "bot_boss" && !s.bossId;
  const keptIds = new Set(list.filter(isNpcSeat)
    .map((s) => s.npc_id || s.npcId).filter((id) => npcById(id)));
  const need = list.filter((s) => isNpcSeat(s) && !keptIds.has(s.npc_id || s.npcId)).length;
  const picked = pickNpcs(seed, NPC_POOL.length)
    .filter((n) => !keptIds.has(n.id)).slice(0, need);
  if (picked.length < need) throw new Error(`npc_pool_exhausted:${need}`);
  let k = 0;
  return list.map((s) => {
    if (!s || actorKind(s) !== "npc" || String(s.userId || "") === "bot_boss" || s.bossId) return s;
    const kept = s.npc_id || s.npcId;
    const entry = (kept && npcById(kept)) || picked[k++];
    return { ...s, ...npcSeatIdentity(entry) };
  });
}
