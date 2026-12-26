// Campaign attributes belong to the saved player, never to request payloads.
export const ATTR_KEYS = ["force", "intellect", "politics", "command"];
// Skill phụ thuộc tính: thu thập mảnh Võ/Trí/Chính/Thống rơi trong chiến dịch
// để nâng cấp vô hạn, mỗi cấp chỉ +1 thuộc tính. Giá tăng tuyến tính theo cấp
// hiện tại nên tổng chi phí tăng bậc hai: cày đều 3 tháng được khoảng +6 mỗi
// thuộc tính, dồn một loại khoảng +10, người chơi lâu không mạnh hơn người
// mới là mấy. Ngoài mảnh, mỗi lần nâng còn tốn lúa (foodKg) tăng dần.
export const ATTR_PER_SKILL_LEVEL = 1;
export const attrSkillCost = level => 5 + 15 * level;
export const attrSkillRiceCost = level => 200 + 150 * level;
export const ATTR_SHARD_DAILY_CAP = 12;
export const ATTR_SHARD_CONVERT_COST = 3;
export const ATTR_FOCUS_CONVERT_COST = 2;
export const ATTR_FOCUS_CONVERT_DAILY_CAP = 4;
// Thống/Trí đường cong Hộ Bộ chốt 2026-12-26: giá mảnh theo cấp đích.
// Võ/Chính giữ giá cũ (hiệu quả ngay từ +1, không áp bảng này).
export const MILESTONE_KEYS = ["intellect", "command"];
export const ATTR_MILESTONES = [5, 12, 25, 50];
const MILESTONE_SHARD_COSTS = [8,10,12,14,16, 20,21,22,23,24,25,26,
  27,27,28,28,29,29,30,30,31,31,32,32,33];
export function milestoneShardCost(targetLevel) {
  if (targetLevel <= 25) return MILESTONE_SHARD_COSTS[targetLevel - 1];
  return 35 + Math.floor((targetLevel - 26) / 2);
}
export const milestoneRiceCost = targetLevel => Math.min(2000, 100 + 50 * (targetLevel - 1));
// Giá nâng từ level hiện tại lên level+1 theo loại thuộc tính.
export function attrSkillCostFor(key, level) {
  return MILESTONE_KEYS.includes(key) ? milestoneShardCost(level + 1) : attrSkillCost(level);
}
export function attrSkillRiceCostFor(key, level) {
  return MILESTONE_KEYS.includes(key) ? milestoneRiceCost(level + 1) : attrSkillRiceCost(level);
}
export function milestoneTotalCost(toLevel) {
  let shards = 0, rice = 0;
  for (let l = 1; l <= toLevel; l++) { shards += milestoneShardCost(l); rice += milestoneRiceCost(l); }
  return { shards, rice };
}
export const oldAttrTotalShards = level => 5 * level + 15 * level * (level - 1) / 2;
// Hiệu quả mốc Thống/Trí (dữ liệu cho client/Binh Bộ áp vào trận).
export function attrMilestoneEffects(player) {
  const skills = attrSkills(player);
  const c = skills.command, i = skills.intellect;
  return {
    command: { level: c, bonusHp: c >= 25 ? 3 : c >= 12 ? 2 : c >= 5 ? 1 : 0, npcOnly: true, prestige: c >= 50 },
    intellect: { level: i, npcOnly: true,
      bonusFirstTurnDraw: i >= 5 ? 1 : 0,
      bonusDrawPerTurnNpc: i >= 25 ? 2 : 0,
      bonusStartingCards: i >= 12 ? 1 : 0, prestige: i >= 50 },
  };
}
export function attrMilestoneLabel(key, milestone) {
  if (key === "command") return {5:"+1 máu tối đa khi đấu NPC",12:"+2 máu tối đa khi đấu NPC",25:"+3 máu tối đa khi đấu NPC (trần)",50:"Uy danh Thống Lĩnh"}[milestone] || "";
  if (key === "intellect") return {5:"+1 lá rút lượt đầu khi đấu NPC",12:"+1 lá bài khởi đầu khi đấu NPC",25:"+2 lá rút mỗi lượt khi đấu NPC (trần)",50:"Uy danh Mưu Lược"}[milestone] || "";
  return "";
}
// Định hướng tu luyện + đếm ngày phía server.
export function ensureAttrFocusDay(player, now) {
  const day = attrShardDayKey(now);
  if (!player.attrFocus || typeof player.attrFocus !== "object") player.attrFocus = { key: "", changedDay: "", day, convertedToday: 0, gainedToday: 0 };
  if (player.attrFocus.day !== day) { player.attrFocus.day = day; player.attrFocus.convertedToday = 0; player.attrFocus.gainedToday = 0; }
  return player.attrFocus;
}
// Chuyển đổi người cũ một lần có biên lai: hoàn chênh lệch giá cũ-mới
// trần 600 mảnh/loại, vượt trần đổi 20kg lúa/mảnh. Không hoàn lúa cũ.
export function migrateAttrCurve(player, now) {
  if (player.attrCurveV2) return null;
  player.attrSkills = attrSkills(player); player.attrShards = attrShards(player);
  const refunds = {};
  for (const key of MILESTONE_KEYS) {
    const level = player.attrSkills[key];
    if (!level) { refunds[key] = { shards: 0, rice: 0 }; continue; }
    const diff = Math.max(0, oldAttrTotalShards(level) - milestoneTotalCost(level).shards);
    const shards = Math.min(600, diff), rice = (diff - shards) * 20;
    player.attrShards[key] += shards;
    player.foodKg = (Number.isSafeInteger(player.foodKg) ? player.foodKg : 0) + rice;
    refunds[key] = { shards, rice };
  }
  player.attrCurveV2 = { at: now, refunds };
  return refunds;
}
// Payload hiển thị cho Hình Bộ: client không hard-code giá/mốc.
export function attrTrainingView(player, now) {
  const skills = attrSkills(player), shards = attrShards(player);
  const focus = ensureAttrFocusDay(player, now);
  const effects = attrMilestoneEffects(player);
  const attrs = {};
  for (const key of ATTR_KEYS) {
    const level = skills[key];
    const nextMilestone = MILESTONE_KEYS.includes(key)
      ? ATTR_MILESTONES.find(m => m > level) || null : null;
    let toMilestone = null;
    if (nextMilestone) {
      let needShards = 0, needRice = 0;
      for (let l = level + 1; l <= nextMilestone; l++) { needShards += milestoneShardCost(l); needRice += milestoneRiceCost(l); }
      toMilestone = { milestone: nextMilestone, levelsLeft: nextMilestone - level,
        shardsNeeded: needShards, riceNeeded: needRice,
        shardsShort: Math.max(0, needShards - shards[key]),
        label: attrMilestoneLabel(key, nextMilestone) };
    }
    const effect = key === "command" ? effects.command : key === "intellect" ? effects.intellect : null;
    attrs[key] = { level, shards: shards[key],
      nextCost: attrSkillCostFor(key, level), nextRice: attrSkillRiceCostFor(key, level),
      next_cost: { shards: attrSkillCostFor(key, level), rice: attrSkillRiceCostFor(key, level) },
      milestones: MILESTONE_KEYS.includes(key)
        ? ATTR_MILESTONES.map(m => ({ level: m, label: attrMilestoneLabel(key, m), reached: level >= m })) : [],
      nextMilestone, toMilestone, effect, current_effect: effect };
  }
  return { attrs, effects,
    focus: { key: focus.key || "", attr: focus.key || "",
      canChangeToday: focus.changedDay !== focus.day,
      changed_today: focus.changedDay === focus.day,
      convertedToday: focus.convertedToday, convert_used: focus.convertedToday,
      convertCap: ATTR_FOCUS_CONVERT_DAILY_CAP, convert_cap: ATTR_FOCUS_CONVERT_DAILY_CAP,
      gainedToday: focus.gainedToday, today_shards: focus.gainedToday,
      expected_today: 6 } };
}

const cleanCount = (value, max) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value, max) : 0;

export function baseAttributes(player) {
  return Object.fromEntries(ATTR_KEYS.map(key => {
    const value = player?.attributes?.[key];
    return [key, Number.isSafeInteger(value) && value >= 0 && value <= 10000 ? value : 75];
  }));
}
export function attrSkills(player) {
  return Object.fromEntries(ATTR_KEYS.map(key => [key, cleanCount(player?.attrSkills?.[key], 100000)]));
}
export function attrShards(player) {
  return Object.fromEntries(ATTR_KEYS.map(key => [key, cleanCount(player?.attrShards?.[key], 100000)]));
}
// Thuộc tính hiệu dụng = gốc + thưởng từ skill phụ. Mọi nơi đọc thuộc tính
// (lượt đi theo Võ, rút bài theo Trí, lúa theo Chính, máu theo Thống) dùng hàm này.
export function campaignAttributes(player) {
  const base = baseAttributes(player), skills = attrSkills(player);
  return Object.fromEntries(ATTR_KEYS.map(key => [key, base[key] + skills[key] * ATTR_PER_SKILL_LEVEL]));
}
export const commandHp = attributes => Math.floor(Math.max(0, attributes.command - 75) / 25);
export const ricePolitics = player => Math.max(75, campaignAttributes(player).politics);
// Trần chứa Dinh Thự Hộ Bộ: giờ chứa min(36,24+cấp-1), trần nhân Chính/75.
export const estateStorageHours = level => level > 0 ? Math.min(36, 24 + level - 1) : 0;
// Dinh Thự phương án B Hộ Bộ: ruộng 450, xưởng 225, tăng 6%/cấp ở Chính 75.
export const estateRicePerDay = level => level > 0 ? 450 * Math.pow(1.06, level - 1) : 0;
export const estateWoodPerDay = level => level > 0 ? 225 * Math.pow(1.06, level - 1) : 0;
export const estateVillaBonus = villaLevel => 1 + 0.005 * Math.max(0, (villaLevel || 1) - 1);
export const estateRiceCap = (level, politics = 75) => level > 0
  ? Math.floor(estateRicePerDay(level) / 24 * estateStorageHours(level) * politics / 75) : 0;
export const estateWoodCap = (level, politics = 75) => level > 0
  ? Math.floor(estateWoodPerDay(level) / 24 * estateStorageHours(level) * politics / 75) : 0;

// Ngày theo giờ Việt Nam để trần mảnh ngày reset đúng nửa đêm địa phương.
export const attrShardDayKey = now => new Date(now + 7 * 3600 * 1000).toISOString().slice(0, 10);

// Cộng mảnh vào hồ sơ người chơi, tôn trọng trần ngày. Trả về số mảnh thực nhận.
export function grantAttrShards(player, drops, now) {
  const day = attrShardDayKey(now);
  if (player.attrShardDay?.day !== day) player.attrShardDay = { day, count: 0 };
  player.attrShards = attrShards(player);
  const granted = {};
  for (const key of ATTR_KEYS) {
    const want = cleanCount(drops?.[key], 99);
    const room = Math.max(0, ATTR_SHARD_DAILY_CAP - player.attrShardDay.count);
    const give = Math.min(want, room);
    if (give > 0) {
      player.attrShards[key] += give;
      player.attrShardDay.count += give;
      granted[key] = give;
      const focus = ensureAttrFocusDay(player, now);
      if (focus.key === key) focus.gainedToday += give;
    }
  }
  return granted;
}

// Mảnh rơi theo đóng góp thật trong trận chiến dịch 1v1.
export function attrShardDrops({ won, defending, stats, focus = "" }) {
  const damage = Math.max(0, Number(stats?.damageDealt) || 0);
  const scrolls = Math.max(0, Number(stats?.scrollsPlayed) || 0);
  const healing = Math.max(0, Number(stats?.healingDone) || 0);
  const kills = Math.max(0, Number(stats?.kills) || 0);
  if (!won) {
    // Thống hồi >=2 máu rơi mảnh cả khi thua, tối đa 1/trận; Trí giữ Cẩm Nang.
    if (healing >= 2 && focus === "command") return { command: 1 };
    if (scrolls >= 1) return { intellect: 1 };
    if (healing >= 2) return { command: 1 };
    return { force: 1 };
  }
  const drops = { force: 1 };
  if (kills > 0 || damage >= 4) drops.force += 1;
  if (scrolls >= 2) drops.intellect = 1;
  if (healing >= 2) drops.command = 1;
  if (defending) drops.politics = 1;
  // Tối đa 3 mảnh mỗi trận thắng; cắt thừa Võ -> Chính -> Trí/Thống,
  // mảnh định hướng (focus) không bao giờ bị cắt.
  let total = Object.values(drops).reduce((sum, n) => sum + n, 0);
  for (const key of ["force", "politics", "intellect", "command"]) {
    if (key === focus) continue;
    while (total > 3 && drops[key] > 0) { drops[key] -= 1; total -= 1; if (!drops[key]) delete drops[key]; }
  }
  return drops;
}
