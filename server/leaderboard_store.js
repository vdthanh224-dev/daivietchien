// Bảng Vàng (2026-12-28): nguồn là toàn bộ sổ guild_members phía server,
// không còn leaderboard_index_v1 (chỉ mục thiếu người, giữ người đã xóa,
// mỗi lượt xem ghi lại toàn bộ). Điểm xếp hạng = pvpRank PvP thật.
// Bậc quân hàm tính từ binh điểm sưu tập như client: tướng +5, skin +5,
// skin Đặc Biệt +15; mốc 12 bậc giữ thang client hiện hành.
import { levelForExp } from "./account_level_store.js";
import { matchHistoryOf } from "./match_history_store.js";
import { displayNameCode } from "./profile_name_store.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
const POOL_IDS=new Set(HERO_POOL_100.map(e=>Number(e.heroId)).filter(id=>id>0));
const POOL_FACTION=new Map(HERO_POOL_100.filter(e=>Number(e.heroId)>0).map(e=>[Number(e.heroId),e.faction]));

export const RANK_TIER_THRESHOLDS = [0, 50, 120, 220, 350, 520, 750, 1050, 1400, 1800, 2300, 2750];
export const RANK_TIER_NAMES = [
  "Tân Binh", "Binh Nhì", "Binh Nhất", "Thập Trưởng", "Bách Trưởng", "Thiên Trưởng",
  "Phó Tướng", "Chánh Tướng", "Thiếu Tướng", "Trung Tướng", "Đại Tướng Quân", "Đại Nguyên Soái",
];
const PVP_MODES = ["2v2", "1v1", "dynasty_5", "dynasty_8", "quoc_chien", "4v4", "ffa_8", "ffa_4"];

// Chỉ số nguyên an toàn không âm mới tính; chuỗi/bool/mảng/thập phân/
// Infinity/âm đều về 0, không hiện số hỏng nguyên trạng.
export const safeCount = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
const cleanName = (v) => (typeof v === "string" ? v.trim().slice(0, 40) : "");
const cleanCosmeticId = (v) => (typeof v === "string" && /^[a-z0-9_]{1,64}$/i.test(v) ? v : "default");

export function collectionPoints(member) {
  const heroes = new Set(
    (Array.isArray(member?.ownedHeroes) ? member.ownedHeroes : [])
      .filter((h) => POOL_IDS.has(h)),
  );
  const skins = new Set(
    (Array.isArray(member?.skins) ? member.skins : [])
      .filter((s) => typeof s === "string" && (/^skin_hero_(?:[1-9][0-9]?|1[0-3][0-9]|14[0-8])$/.test(s)||["skin_ltk_nhu_nguyet","skin_cao_lo","skin_dao_han","skin_ly_thuong_kiet","trieu_thi_trinh_dac_biet","thi_sach_dac_biet"].includes(s))),
  );
  let points = heroes.size * 4;
  for (const skin of [...skins].slice(0, 200)) points += skin.endsWith("_dac_biet") ? 25 : 3;
  return points;
}

export function rankTierFor(points) {
  const p = safeCount(points);
  let tier = 1;
  for (let i = 0; i < RANK_TIER_THRESHOLDS.length; i++) {
    if (p >= RANK_TIER_THRESHOLDS[i]) tier = i + 1;
  }
  return {
    rankTier: tier,
    rankTierName: RANK_TIER_NAMES[tier - 1],
    nextTierPoints: tier < RANK_TIER_THRESHOLDS.length ? RANK_TIER_THRESHOLDS[tier] : null,
  };
}

// Thắng/thua PvP từ lịch sử trận đã ghi (dùng seed bộ đếm trọn đời và
// hiển thị cho sổ cũ chưa có bộ đếm).
export function pvpRecordFromHistory(member) {
  const byMode = matchHistoryOf(member || {});
  let wins = 0, losses = 0;
  for (const mode of PVP_MODES) {
    for (const row of byMode[mode] || []) {
      if (row.result === "win") wins++;
      else if (row.result === "loss") losses++;
    }
  }
  return { wins, losses };
}

export function pvpRecord(member) {
  if (member?.pvpRecordSeeded) {
    return { wins: safeCount(member.pvpWins), losses: safeCount(member.pvpLosses) };
  }
  return pvpRecordFromHistory(member);
}

const isHiddenMember = (m) => !m || typeof m !== "object" || Array.isArray(m)
  || !!m.deletedAt || m.hidden === true || m.deletion?.locked === true || m.deletion?.hidden === true;
// CT0006/DD243: bang chi nguoi that. NPC chi lap ghe tran, khong hang/suat:
// uid bot_/ai_ hoac co may (actor_kind=npc/isAI/is_npc) bi loc khoi bang,
// ke ca ho so RAM/viewer tu khai. Nhan dien bang co/uid, khong parse ten:
// nguoi that ten "[NPC] ..." van la nguoi that. G04: boss (actor_kind=boss/
// boss=true/bossId) cung khong hang/suat ke ca thieu isAI/bot_.
export const isNpcLeaderboardId = (uid, rec = null) =>
  /^(bot_|ai_)/i.test(String(uid || ""))
  || rec?.actor_kind === "npc" || rec?.actor_kind === "boss"
  || rec?.boss === true || (rec?.bossId != null && String(rec.bossId).trim() !== "")
  || rec?.isAI === true || rec?.is_npc === true;

// hiddenIds: uid đã xóa/chờ xóa từ tombstone (deletion_retention_v1) và
// chỉ mục chờ xóa (account_deletions_v1). Người đã purge không còn hàng
// guild_members nên chỉ tombstone mới chặn được hồ sơ cũ hồi sinh họ.
export function hiddenIdSet(hiddenIds) {
  const out = new Set();
  const add = (uid) => { if (typeof uid === "string" && uid.trim() && uid.trim().length <= 64) out.add(uid.trim()); };
  if (hiddenIds instanceof Set || Array.isArray(hiddenIds)) for (const uid of hiddenIds) add(uid);
  else if (hiddenIds && typeof hiddenIds === "object") {
    for (const [uid, v] of Object.entries(hiddenIds)) if (v) add(uid);
  }
  return out;
}

// rows: [{userId, member}] từ guildDb.listMembers(); profiles: hồ sơ RAM
// (chỉ bổ sung tên/cosmetic/isAdmin, không ghi đè số trong sổ);
// viewer: {userId, name} người xem, có mặt kể cả chưa có sổ — trừ khi
// chính viewer đã xóa/chờ xóa. Dấu xóa thắng mọi hồ sơ cũ: hàng trùng
// một sống một xóa, hồ sơ RAM online, socket cũ hay viewer đều không
// hồi sinh được người đã xóa/chờ xóa.
export function buildLeaderboard(rows, profiles = [], viewer = null, cosmeticIndex = {}, now = Date.now(), hiddenIds = []) {
  const hiddenUids = hiddenIdSet(hiddenIds);
  const rowList = Array.isArray(rows) ? rows : [];
  // Lượt 1: gom mọi uid có dấu xóa/ẩn trong sổ, kể cả hàng trùng phía sau.
  for (const row of rowList) {
    const uid = typeof row?.userId === "string" ? row.userId.trim() : "";
    if (uid && uid.length <= 64 && (isHiddenMember(row.member) || isNpcLeaderboardId(uid, row.member))) hiddenUids.add(uid);
  }
  const byUid = new Map();
  for (const row of rowList) {
    const uid = typeof row?.userId === "string" ? row.userId.trim() : "";
    if (!uid || uid.length > 64 || byUid.has(uid) || hiddenUids.has(uid)
      || isNpcLeaderboardId(uid, row.member)) continue;
    byUid.set(uid, { userId: uid, member: row.member, profile: null });
  }
  for (const profile of Array.isArray(profiles) ? profiles : []) {
    const uid = typeof profile?.userId === "string" ? profile.userId.trim() : "";
    if (!uid || uid.length > 64) continue;
    if (hiddenUids.has(uid) || isNpcLeaderboardId(uid, profile)) continue;
    if (isHiddenMember(profile)) { hiddenUids.add(uid); byUid.delete(uid); continue; }
    const existing = byUid.get(uid);
    if (existing) existing.profile = profile;
    // Hồ sơ RAM offline từ chỉ mục cũ không tự thành người trên bảng;
    // chỉ người đang online thật mà chưa có sổ mới được bổ sung.
    else if (profile.online === true || profile.socket?.readyState === 1) {
      byUid.set(uid, { userId: uid, member: null, profile });
    }
  }
  const viewerUid = typeof viewer?.userId === "string" ? viewer.userId.trim() : "";
  if (viewerUid && viewerUid.length <= 64 && !byUid.has(viewerUid)
      && !hiddenUids.has(viewerUid) && !isHiddenMember(viewer)
      && !isNpcLeaderboardId(viewerUid, viewer)) {
    byUid.set(viewerUid, { userId: viewerUid, member: null, profile: null, viewerName: viewer.name || "" });
  }

  const entries = [...byUid.values()].map(({ userId, member, profile, viewerName }) => {
    const cosmetic = (member?.cosmetic && typeof member.cosmetic === "object" ? member.cosmetic : null)
      || (cosmeticIndex?.[userId] && typeof cosmeticIndex[userId] === "object" ? cosmeticIndex[userId] : {});
    const points = safeCount(member?.pvpRank);
    const congHuanPoints = Math.min(600,safeCount(member?.masteryRankPoints));
    // suKyPoints là trường chết không nơi ghi: bỏ khỏi công thức, không tính điểm không nguồn.
    const rankBreakdown = {
      collection: collectionPoints(member),
      congHuan: congHuanPoints,
      heroLevels: Math.min(300,Object.entries(member?.heroLevels||{}).filter(([k,v])=>POOL_IDS.has(Number(k))&&Number(v)>=2).length*3),
      fullFaction: (()=>{const owned=new Set((Array.isArray(member?.ownedHeroes)?member.ownedHeroes:[]).filter(h=>POOL_IDS.has(h)));
        const by={}; for(const id of POOL_IDS){const f=POOL_FACTION.get(id); by[f]=by[f]||{total:0,have:0}; by[f].total++; if(owned.has(id))by[f].have++;}
        return Math.min(200,Object.values(by).filter(x=>x.total>0&&x.have>=x.total).length*50);})(),
      accountLevel: Math.max(0,levelForExp(safeCount(member?.accountExp)).level-1)*5,
      pvpWins: Math.min(650, Math.min(pvpRecord(member).wins,100)*2+Math.max(0,Math.min(pvpRecord(member).wins-100,200))+Math.floor(Math.max(0,Math.min(pvpRecord(member).wins-300,500))/2)),
      pvpRank: Math.min(200,Math.floor(Math.max(safeCount(member?.pvpRank),safeCount(member?.pvpRankCaoNhat))/10)),
    };
    const collPoints = Object.values(rankBreakdown).reduce((s,v)=>s+v,0);
    const record = pvpRecord(member);
    const previousUntil = Number(member?.previousDisplayNameUntil) || 0;
    return {
      userId,
      nameCode: displayNameCode(userId),
      name: cleanName(member?.displayName) || cleanName(profile?.userName)
        || cleanName(member?.name) || cleanName(viewerName) || "Người chơi",
      previousName: previousUntil > now ? cleanName(member?.previousDisplayName) : "",
      isAdmin: profile?.isAdmin === true,
      actor_kind: "human", is_npc: false, isAI: false,
      eligible_for_human_ladder: true, eligible_for_human_rewards: true,
      level: levelForExp(safeCount(member?.accountExp)).level,
      title: "",
      ...rankTierFor(collPoints),
      collectionPoints: collPoints,
      congHuanPoints,
      rankBreakdown,
      militaryPoints: points,
      pvpRank: points,
      wins: record.wins,
      losses: record.losses,
      profileBg: safeCount(cosmetic.profile_bg),
      avatarFrame: cleanCosmeticId(cosmetic.avatar_frame),
      profileBgSkinId: cleanCosmeticId(cosmetic.profile_bg_skin),
      cardBack: cleanCosmeticId(cosmetic.card_back),
    };
  });

  return rankEntries(entries);
}

// Hòa điểm đồng hạng; thứ tự phụ ổn định theo thắng, cấp, tên, uid.
export function rankEntries(entries) {
  const sorted = [...entries]
    .filter((e) => e && !isNpcLeaderboardId(e.userId, e))
    .sort((a, b) => b.militaryPoints - a.militaryPoints
    || b.wins - a.wins || b.level - a.level
    || a.name.localeCompare(b.name, "vi") || a.userId.localeCompare(b.userId));
  let rank = 0, prevPoints = null;
  sorted.forEach((entry, i) => {
    if (entry.militaryPoints !== prevPoints) { rank = i + 1; prevPoints = entry.militaryPoints; }
    entry.rank = rank;
    entry.human_rank = i + 1; // hang nguoi that lien tuc, khong mixed_rank
    entry.actor_kind = "human"; entry.is_npc = false;
  });
  return sorted;
}

// Người xem chưa có sổ vẫn thấy mình, không ghi vào cache chung.
// Người xem đã xóa/chờ xóa thì không tự thêm mình vào bảng.
export function withViewer(entries, viewer, hiddenIds = []) {
  const uid = typeof viewer?.userId === "string" ? viewer.userId.trim() : "";
  if (!uid || hiddenIdSet(hiddenIds).has(uid) || isHiddenMember(viewer)
      || isNpcLeaderboardId(uid, viewer)
      || entries.some((e) => e.userId === uid)) return entries;
  const [self] = buildLeaderboard([], [], viewer, {}, Date.now(), hiddenIds);
  return self ? rankEntries([...entries, self]) : entries;
}

// DD04/CT0008: cua so quanh minh tren2-minh-duoi2 theo vi tri (human_rank),
// khong theo gia tri rank (hoa diem dong hang van dung 2 nguoi ke ben).
// Decorate per-request bang object MOI: leaderboardCache dung chung moi
// viewer, gan isSelf vao object cache se lo "minh" sang viewer ke tiep.
// isSelf gan theo vi tri selfIdx (dung 1 true), strip userId nhu entries
// (kem user_id/email phong thu, hang that khong co 2 khoa nay).
const AROUND_RADIUS = 2;
const publicEntry = (entry, isSelf) => {
  const { userId, user_id, email, ...rest } = entry;
  return { ...rest, isSelf };
};

export function leaderboardPage(entries, viewerId, page = 0, pageSize = 30, options = {}) {
  const size = Math.min(30, Math.max(1, Math.floor(Number(pageSize) || 30)));
  const p = Math.max(0, Math.floor(Number(page) || 0));
  const list = Array.isArray(entries) ? entries : [];
  const viewer = typeof viewerId === "string" ? viewerId.trim() : "";
  const selfIdx = viewer ? list.findIndex((e) => e?.userId === viewer) : -1;
  const self = selfIdx >= 0 ? list[selfIdx] : null;
  // Kill-switch DD30_AROUND_ENABLED=0 (server.js doc env truyen vao):
  // around rong + isSelf false het, giu nguyen shape/selfRank/envelope.
  const aroundEnabled = options?.aroundEnabled !== false;
  const from = Math.max(0, selfIdx - AROUND_RADIUS);
  const around = aroundEnabled && self
    ? list.slice(from, Math.min(list.length, selfIdx + AROUND_RADIUS + 1))
        .map((e, i) => publicEntry(e, from + i === selfIdx))
    : [];
  return {
    ok: true,
    // CT0006/DD243 envelope: bang chi nguoi that, NPC chi lap tran.
    leaderboard_human_only: true, npc_fill_enabled: true, bot_ladder_enabled: false,
    phu_de: "Chỉ người thật · NPC chỉ lấp trận, không xếp hạng, không chiếm suất thưởng",
    total_human: list.length,
    total: list.length,
    page: p,
    pageSize: size,
    selfRank: self ? self.rank : null,
    selfHumanRank: self ? self.human_rank : null,
    around,
    entries: list.slice(p * size, p * size + size)
      .map((e, i) => publicEntry(e, aroundEnabled && p * size + i === selfIdx)),
  };
}
