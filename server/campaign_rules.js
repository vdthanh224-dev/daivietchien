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
    }
  }
  return granted;
}

// Mảnh rơi theo đóng góp thật trong trận chiến dịch 1v1.
export function attrShardDrops({ won, defending, stats }) {
  const damage = Math.max(0, Number(stats?.damageDealt) || 0);
  const scrolls = Math.max(0, Number(stats?.scrollsPlayed) || 0);
  const healing = Math.max(0, Number(stats?.healingDone) || 0);
  const kills = Math.max(0, Number(stats?.kills) || 0);
  if (!won) return scrolls >= 1 ? { intellect: 1 } : { force: 1 };
  const drops = { force: 1 };
  if (kills > 0 || damage >= 4) drops.force += 1;
  if (scrolls >= 2) drops.intellect = 1;
  if (healing >= 2) drops.command = 1;
  if (defending) drops.politics = 1;
  // Tối đa 3 mảnh mỗi trận thắng, ưu tiên Võ rồi Trí/Thống/Chính.
  let total = Object.values(drops).reduce((sum, n) => sum + n, 0);
  for (const key of ["politics", "command", "intellect", "force"]) {
    while (total > 3 && drops[key] > 0) { drops[key] -= 1; total -= 1; if (!drops[key]) delete drops[key]; }
  }
  return drops;
}
