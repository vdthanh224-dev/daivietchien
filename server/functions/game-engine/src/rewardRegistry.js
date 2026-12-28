// Phase 1 rewards use a stable match/seat seed so reconnects never reroll loot.
export const MATERIALS = {
  dong_do: { name: "Đồng Đỏ Đông Sơn", rarity: "Phổ thông" },
  sat_lam_son: { name: "Sắt Rèn Lam Sơn", rarity: "Phổ thông" },
  go_lim: { name: "Gỗ Lim Bạch Đằng", rarity: "Hiếm" },
  tram_huong: { name: "Trầm Hương Hoàng Thành", rarity: "Hiếm" },
  ngoc_ty: { name: "Ngọc Tỷ Vỡ", rarity: "Sử Thi" },
};
export const STAT_FIELDS = ["damageDealt", "cardsPlayed", "kills", "healingDone", "dodgesPlayed", "scrollsPlayed", "turnsSurvived", "equipmentsPlayed", "roleDamage"];
export const BOUNTIES = [
  { id: "BOUNTY_DMG_4", label: "Gây 4 sát thương", stat: "damageDealt", target: 4 },
  { id: "BOUNTY_CARDS_8", label: "Đánh ra 8 lá bài", stat: "cardsPlayed", target: 8 },
  { id: "BOUNTY_KILL_1", label: "Hạ gục 1 tướng", stat: "kills", target: 1 },
  { id: "BOUNTY_HEAL_2", label: "Hồi phục 2 máu", stat: "healingDone", target: 2 },
  { id: "BOUNTY_DODGE_2", label: "Né đòn thành công 2 lần", stat: "dodgesPlayed", target: 2 },
  { id: "BOUNTY_SCROLL_2", label: "Dùng 2 lá Cẩm Nang", stat: "scrollsPlayed", target: 2 },
  { id: "BOUNTY_SURVIVE_WIN", label: "Sống sót tới chiến thắng", stat: "surviveWin", target: 1 },
  { id: "BOUNTY_EQUIP_2", label: "Trang bị 2 lần", stat: "equipmentsPlayed", target: 2 },
  { id: "BOUNTY_MVP", label: "Dẫn đầu sát thương toàn bàn", stat: "isMvp", target: 1 },
  { id: "BOUNTY_REBEL_KING", label: "Gây 2 sát thương lên Vua hoặc Phản Tặc", stat: "roleDamage", target: 2 },
];
export function seededRandom(text) {
  let seed = 2166136261;
  for (const byte of new TextEncoder().encode(String(text))) seed = Math.imul(seed ^ byte, 16777619) >>> 0;
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
export const BIG_BOUNTY_TARGETS = { BOUNTY_DMG_4: 280, BOUNTY_HEAL_2: 140, BOUNTY_REBEL_KING: 140 };
export function isBigBountyMode(modeId) { return !["campaign_1v1","guild_boss_solo","boss_coop"].includes(modeId); }
function bountyDef(id, bigStats) {
  const def = BOUNTIES.find(b => b.id === id); if (!def) return null;
  if (!bigStats || !BIG_BOUNTY_TARGETS[id]) return def;
  const target = BIG_BOUNTY_TARGETS[id];
  const label = id === "BOUNTY_DMG_4" ? `Gây ${target} sát thương thật` : id === "BOUNTY_HEAL_2" ? `Hồi phục ${target} máu thật` : `Gây ${target} sát thương thật lên Vua hoặc Phản Tặc`;
  return { ...def, target, label };
}
export function createBounty(matchId, seat, modeId, bigStats = isBigBountyMode(modeId)) {
  const pool = BOUNTIES.filter(b => b.stat !== "roleDamage" || String(modeId).startsWith("dynasty_"));
  const picked = pool[Math.floor(seededRandom(matchId + ":" + seat + ":bounty")() * pool.length)];
  const bounty = bountyDef(picked.id, bigStats);
  return { id: bounty.id, label: bounty.label, target: bounty.target, progress: 0, completed: false, bigStats: !!bigStats };
}
// Phanh ngày Hộ Bộ: 3 đầu 100%, 3 kế 50%, từ thứ 7 25%; trần 600 Bạc + 2 vật liệu hiếm/ngày.
// repeatFactor: cùng nhóm đối thủ thật trận 4-6 còn 50%, từ trận 7 còn 0 (caller tính).
export function applyBountyDayCap({ baseSilver = 0, baseItem = null, dayCount = 0, daySilver = 0, dayItems = 0, repeatFactor = 1 } = {}) {
  const tier = dayCount < 3 ? 1 : dayCount < 6 ? 0.5 : 0.25;
  const wanted = Math.floor(Math.max(0, baseSilver) * tier * Math.max(0, Math.min(1, repeatFactor)));
  const silver = Math.max(0, Math.min(wanted, 600 - Math.max(0, daySilver)));
  const itemCount = baseItem && repeatFactor > 0 ? Math.max(0, Math.min(Math.floor(baseItem.count) || 0, 2 - Math.max(0, dayItems))) : 0;
  return { bountySilver: silver, bountySilverBase: Math.max(0, Math.floor(baseSilver)), bountySilverCapped: Math.max(0, Math.floor(baseSilver)) - silver,
    bountyItem: itemCount > 0 ? { itemId: baseItem.itemId, count: itemCount } : null,
    bountyDaySilver: Math.max(0, daySilver) + silver, bountyDayCap: 600,
    bountyDayItems: Math.max(0, dayItems) + itemCount, bountyItemCap: 2, bountyDayCount: dayCount + (baseSilver > 0 ? 1 : 0) };
}
export function evaluateBounty(bounty, stats, context = {}) {
  const def = bountyDef(bounty?.id, context.bigStats ?? bounty?.bigStats);
  if (!def) return null;
  const raw = def.stat === "surviveWin" ? Number(!!(context.isAlive && (!context.finished || context.isWinner)))
    : def.stat === "isMvp" ? Number(!!(context.isMvp || stats?.isMvp))
    : Number(stats?.[def.stat]) || 0;
  const progress = Math.min(def.target, Math.max(0, raw));
  return { id: def.id, label: def.label, target: def.target, progress, completed: progress >= def.target };
}
export function buildMatchRewards({ matchId, seat, modeId, stats, bounty, isWinner, isAlive, isDisconnected, isMvp, finishedAt, rewardFactor = 1 }) {
  const supported = ["2v2","1v1","dynasty_5","dynasty_8","brawl_weekly","boss_coop","quoc_chien","4v4","ffa_8","ffa_4","guild_boss_solo","campaign_1v1"].includes(modeId); if (["quoc_chien","4v4","ffa_8"].includes(modeId)) rewardFactor = Math.max(rewardFactor, 2); if (modeId==="1v1") rewardFactor = Math.min(rewardFactor, 0.7);
  const eligible = supported && !isDisconnected && (stats.cardsPlayed >= 2 || stats.damageDealt >= 1 || stats.turnsSurvived >= 2);
  const random = seededRandom(matchId + ":" + seat);
  const count = (min, max) => Math.max(1, Math.ceil((min + Math.floor(random() * (max - min + 1))) * rewardFactor));
  const lootDrops = [];
  if (eligible) {
    lootDrops.push({ itemId: "dong_do", count: !isWinner ? count(1, 2) : count(2, 4) });
    lootDrops.push({ itemId: "sat_lam_son", count: !isWinner ? count(1, 2) : count(2, 4) });
    if (random() < (isWinner ? 0.75 : 0.25)) {
      const itemId = random() < 0.5 ? "tram_huong" : "go_lim";
      lootDrops.push({ itemId, count: isWinner ? count(1, 2) : 1 });
    }
    if (isWinner && random() < (isMvp ? 0.35 : 0.20)) lootDrops.push({ itemId: "ngoc_ty", count: 1 });
  }
  const evaluated = evaluateBounty(bounty, stats, { finished: true, isWinner, isAlive, isMvp, bigStats: isBigBountyMode(modeId) });
  const rewarded = eligible && evaluated?.completed;
  const bountyResult = evaluated ? { ...evaluated, rewardSilver: rewarded ? Math.ceil(({BOUNTY_DMG_4:120,BOUNTY_CARDS_8:80,BOUNTY_KILL_1:150,BOUNTY_HEAL_2:100,BOUNTY_DODGE_2:80,BOUNTY_SCROLL_2:80,BOUNTY_SURVIVE_WIN:150,BOUNTY_EQUIP_2:60,BOUNTY_MVP:200,BOUNTY_REBEL_KING:150}[evaluated.id]||100) * rewardFactor) : 0,
    rewardItem: rewarded ? { itemId: random() < 0.5 ? "tram_huong" : "go_lim", count: Math.max(1, Math.ceil(rewardFactor)) } : null } : null;
  const masteryXP = eligible ? Math.ceil((15 + (isWinner ? 20 : 0)
    + (stats.damageDealt >= (isBigBountyMode(modeId) ? 280 : 4) ? 10 : 0) + (stats.kills >= 1 ? 10 : 0) + (rewarded ? 10 : 0)) * rewardFactor) : 0;
  const lootReason = !eligible ? "Chưa đủ cống hiến trận đấu để nhận Túi Quân Nhu" : "";
  return { masteryXP, lootDrops, lootEligible: eligible, lootReason,
    bountyResult, finishedAt };
}

