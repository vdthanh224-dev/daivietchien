// Sử Ký roster100 (thẻ #23): một hàm chuẩn hóa duy nhất cho view/record/claim.
// Chương = 4 phe x (13 thượng + 12 hạ) theo poolIndex trong hero_pool_100.js.
// Alias khóa chương ("01", "1.0") gộp về khóa chuẩn 1-8; gold thắng silver
// thắng bronze mọi thứ tự; mốc claim giữ timestamp sớm nhất; rác bị bỏ.
// Biên lai đời tài khoản: chronicleClaims["{chapter}:{tier}"] + chronicleGold
// cũ ánh xạ gold (hồi tố không claim lại, không truy hồi).
import { createHash } from "node:crypto";
import { HERO_POOL_100, HERO_FACTIONS } from "./hero_pool_100.js";
import { normalizeHeroLevels } from "./hero_level_store.js";
import { masteryTierForMatches } from "./mastery_store.js";
import { isHeroAvailableInMode, unfinishedModesForHero } from "./hero_catalog.js";

export const CHRONICLE_VERSION = 2;
export const CHRONICLE_TIERS = ["bronze", "silver", "gold"];
export const CHRONICLE_REWARDS = Object.freeze({
  bronze: Object.freeze({ silver: 1000, heroTickets: 1 }),
  silver: Object.freeze({ silver: 2000 }),
  gold: Object.freeze({ pendingShards: 5, shardScope: "inPool100" }),
});
const FACTION_ORDER = ["HONG_BANG", "THANG_LONG", "DONG_A", "CAN_DAI"];
export const CHRONICLE_CHAPTERS = Object.freeze(FACTION_ORDER.flatMap((faction, fi) => {
  const heroes = HERO_POOL_100.filter(e => e.faction === faction)
    .slice().sort((a, b) => a.poolIndex - b.poolIndex);
  return [heroes.slice(0, 13), heroes.slice(13, 25)].map((part, pi) => Object.freeze({
    chapter: fi * 2 + pi + 1, faction, factionName: HERO_FACTIONS[faction],
    part: pi === 0 ? "thuong" : "ha",
    title: `${HERO_FACTIONS[faction]} ${pi === 0 ? "thượng" : "hạ"}`,
    heroes: Object.freeze(part),
  }));
}));
const POOL_HERO_IDS = new Set(HERO_POOL_100.map(e => Number(e.heroId)).filter(id => id > 0));
export const isChroniclePoolHero = heroId => POOL_HERO_IDS.has(Number(heroId));
const thresholdsFor = total => total >= 13
  ? { bronze: { owned: 6, trained: 0 }, silver: { owned: 10, trained: 3 }, gold: { owned: 13, trained: 7 } }
  : { bronze: { owned: 5, trained: 0 }, silver: { owned: 9, trained: 3 }, gold: { owned: 12, trained: 6 } };

function entriesOf(value) {
  if (Array.isArray(value)) return value.map((v, i) => [i, v]);
  if (value && typeof value === "object") return Object.entries(value);
  return [];
}
const chapterOf = key => {
  const chapter = Number(key);
  return Number.isInteger(chapter) && chapter >= 1 && chapter <= 8 ? chapter : 0;
};
const RANK = { bronze: 1, silver: 2, gold: 3 };
export function normalizeChronicleProgress(value) {
  const result = {};
  for (const [key, v] of entriesOf(value)) {
    const chapter = chapterOf(key);
    if (!chapter || !RANK[v]) continue;
    if (!result[chapter] || RANK[v] > RANK[result[chapter]]) result[chapter] = v;
  }
  return result;
}
export function normalizeChronicleGold(value, now = Date.now()) {
  const result = {};
  for (const [key, v] of entriesOf(value)) {
    const chapter = chapterOf(key);
    if (!chapter) continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0 || v > now + 300000) continue;
    if (!result[chapter] || v < result[chapter]) result[chapter] = v;
  }
  return result;
}
const TIER_ALIAS = { bronze: "bronze", silver: "silver", gold: "gold",
  "Đồng": "bronze", "Bạc": "silver", "Vàng": "gold", dong: "bronze", bac: "silver", vang: "gold" };
export function normalizeChronicleClaims(value, now = Date.now()) {
  const result = {};
  const put = (chapter, tier, ts) => {
    if (!chapter || !tier) return;
    if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0 || ts > now + 300000) return;
    const key = `${chapter}:${tier}`;
    if (!result[key] || ts < result[key]) result[key] = ts;
  };
  for (const [key, v] of entriesOf(value)) {
    if (Array.isArray(value)) {
      const chapter = chapterOf(key);
      if (typeof v === "number") put(chapter, "gold", v);
      else if (v && typeof v === "object")
        for (const [t, ts] of Object.entries(v)) put(chapter, TIER_ALIAS[t], ts);
      continue;
    }
    const [ch, t] = String(key).split(/[:_-]/);
    put(chapterOf(ch), TIER_ALIAS[t], typeof v === "number" ? v : v?.at);
  }
  return result;
}
export function normalizeChronicle(member, now = Date.now()) {
  member.chronicleProgress = normalizeChronicleProgress(member.chronicleProgress);
  member.chronicleGold = normalizeChronicleGold(member.chronicleGold, now);
  member.chronicleClaims = normalizeChronicleClaims(member.chronicleClaims, now);
  for (const [chapter, ts] of Object.entries(member.chronicleGold)) {
    const key = `${chapter}:gold`;
    if (!member.chronicleClaims[key] || ts < member.chronicleClaims[key])
      member.chronicleClaims[key] = ts;
  }
  for (const [key, ts] of Object.entries(member.chronicleClaims)) {
    const [chapter, tier] = key.split(":");
    if (tier === "gold" && (!member.chronicleGold[chapter] || ts < member.chronicleGold[chapter]))
      member.chronicleGold[chapter] = ts;
  }
  return member;
}
export function applyLegacyLocalClaims(member, legacy, now = Date.now()) {
  normalizeChronicle(member, now);
  if (!legacy || typeof legacy !== "object") return member;
  for (const [key, tiers] of entriesOf(legacy)) {
    const chapter = chapterOf(key);
    if (!chapter || !Array.isArray(tiers)) continue;
    for (const t of tiers) {
      const tier = TIER_ALIAS[t];
      if (!tier) continue;
      const k = `${chapter}:${tier}`;
      if (!member.chronicleClaims[k]) member.chronicleClaims[k] = now;
    }
  }
  return normalizeChronicle(member, now);
}
const ownedSetOf = (member, isAdmin) => isAdmin
  ? new Set(POOL_HERO_IDS)
  : new Set((Array.isArray(member.ownedHeroes) ? member.ownedHeroes : [])
      .map(x => typeof x === "number" || typeof x === "string" ? Number(x) : NaN)
      .filter(id => POOL_HERO_IDS.has(id)));
export function chronicleView(member, { masteryHeroes = {}, isAdmin = false, now = Date.now() } = {}) {
  normalizeChronicle(member, now);
  const owned = ownedSetOf(member, isAdmin);
  const levels = normalizeHeroLevels(member.heroLevels);
  const trainedOf = heroId => owned.has(heroId) &&
    (levels[heroId] >= 2 || masteryTierForMatches((masteryHeroes[String(heroId)]?.matches2 || 0) / 2) >= 5);
  let ownedTotal = 0, claimableCount = 0;
  const chapters = CHRONICLE_CHAPTERS.map(ch => {
    const heroes = ch.heroes.map(e => {
      const heroId = Number(e.heroId) || 0;
      const isOwned = heroId > 0 && owned.has(heroId);
      const playable = heroId > 0 && isHeroAvailableInMode(heroId, "2v2");
      return { poolIndex: e.poolIndex, name: e.name, heroId, faction: e.faction,
        factionName: e.factionName, inPool: true, playable,
        unopened: !playable, unfinishedModes: unfinishedModesForHero(heroId),
        owned: isOwned, trained: heroId > 0 && trainedOf(heroId) };
    });
    const ownedCount = heroes.filter(h => h.owned).length;
    const trainedCount = heroes.filter(h => h.trained).length;
    ownedTotal += ownedCount;
    const th = thresholdsFor(heroes.length);
    const tiers = {};
    for (const tier of CHRONICLE_TIERS) {
      const need = th[tier];
      const achieved = ownedCount >= need.owned && trainedCount >= need.trained;
      const claimedAt = member.chronicleClaims[`${ch.chapter}:${tier}`] || 0;
      const claimable = achieved && !claimedAt;
      if (claimable) claimableCount++;
      tiers[tier] = { achieved, claimed: !!claimedAt, claimedAt: claimedAt || null, claimable,
        needOwned: need.owned, needTrained: need.trained,
        missingOwned: Math.max(0, need.owned - ownedCount),
        missingTrained: Math.max(0, need.trained - trainedCount),
        reward: CHRONICLE_REWARDS[tier] };
    }
    const derived = tiers.gold.achieved ? "gold" : tiers.silver.achieved ? "silver"
      : tiers.bronze.achieved ? "bronze" : "";
    if (derived && (!member.chronicleProgress[ch.chapter] ||
        RANK[derived] > RANK[member.chronicleProgress[ch.chapter]]))
      member.chronicleProgress[ch.chapter] = derived;
    return { chapter: ch.chapter, faction: ch.faction, factionName: ch.factionName,
      part: ch.part, title: ch.title, total: heroes.length,
      owned: ownedCount, trained: trainedCount,
      unopened: heroes.filter(h => h.unopened).length,
      thresholds: th, tiers, heroes };
  });
  return { ok: true, chronicleVersion: CHRONICLE_VERSION, chronicle: {
      version: CHRONICLE_VERSION, chapters, ownedTotal, totalHeroes: 100,
      claimableCount, rewards: CHRONICLE_REWARDS },
    chronicleProgress: member.chronicleProgress, chronicleGold: member.chronicleGold,
    chronicleClaims: member.chronicleClaims,
    wallet: { silver: member.silver ?? 0, tickets: member.tickets ?? 0,
      heroTickets: member.tickets ?? 0, pendingShards: member.pendingShards ?? 0 } };
}
const fail = (message, code) => { const e = new Error(message); e.code = code; throw e; };
const safeNonNeg = v => v === undefined || (Number.isSafeInteger(v) && v >= 0);
export function chronicleClaim(member, input, { masteryHeroes = {}, isAdmin = false, now = Date.now() } = {}) {
  const chapter = Number(input.chapter);
  const tier = TIER_ALIAS[input.tier] || (input.action === "chronicle_gold_claim" ? "gold" : "");
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > 8) fail("Chương Sử Ký không hợp lệ.", "bad_chapter");
  if (!tier) fail("Mốc Sử Ký không hợp lệ.", "bad_tier");
  normalizeChronicle(member, now);
  const requestId = typeof input.requestId === "string" ? input.requestId.trim().slice(0, 80) : "";
  member.chronicleRequests = member.chronicleRequests && typeof member.chronicleRequests === "object"
    && !Array.isArray(member.chronicleRequests) ? member.chronicleRequests : {};
  if (requestId && member.chronicleRequests[requestId]) {
    const prev = member.chronicleRequests[requestId];
    if (prev.chapter !== chapter || prev.tier !== tier)
      fail("Mã yêu cầu đã dùng cho mốc khác.", "request_mismatch");
    return { duplicate: true, granted: {}, chapter, tier };
  }
  const key = `${chapter}:${tier}`;
  if (member.chronicleClaims[key]) {
    if (requestId) member.chronicleRequests[requestId] = { chapter, tier, at: now };
    return { duplicate: true, granted: {}, chapter, tier };
  }
  const view = chronicleView(member, { masteryHeroes, isAdmin, now });
  const state = view.chronicle.chapters[chapter - 1].tiers[tier];
  if (!state.achieved)
    fail(`Chưa đạt mốc ${tier} chương Sử Ký này (còn thiếu ${state.missingOwned} tướng sở hữu, ${state.missingTrained} tinh thông).`, "not_achieved");
  for (const f of ["silver", "tickets", "pendingShards"])
    if (!safeNonNeg(member[f])) fail("Sổ thưởng không hợp lệ, chưa cấp để tránh mất số dư.", "wallet_dirty");
  const reward = CHRONICLE_REWARDS[tier];
  const granted = {};
  if (reward.silver) { member.silver = (member.silver ?? 0) + reward.silver; granted.silver = reward.silver; }
  if (reward.heroTickets) { member.tickets = (member.tickets ?? 0) + reward.heroTickets;
    granted.heroTickets = reward.heroTickets; granted.tickets = reward.heroTickets; }
  if (reward.pendingShards) { member.pendingShards = (member.pendingShards ?? 0) + reward.pendingShards;
    granted.pendingShards = reward.pendingShards; granted.shardScope = "inPool100"; }
  member.chronicleClaims[key] = now;
  if (tier === "gold") member.chronicleGold[chapter] = now;
  if (requestId) member.chronicleRequests[requestId] = { chapter, tier, at: now };
  return { duplicate: false, granted, chapter, tier };
}
export async function chronicleAction(db, user, input, { isAdmin = false, now = Date.now() } = {}) {
  const uid = user.$id;
  const masteryId = "mh_" + createHash("sha256").update("mastery|" + uid).digest("hex").slice(0, 24);
  return db.transaction(async tx => {
    const member = await tx.get("guild_members", uid).catch(() => null) || { name: user.name || "Người chơi" };
    const mastery = await tx.get("guilds", masteryId).catch(() => null);
    const masteryHeroes = mastery?.heroes && typeof mastery.heroes === "object" ? mastery.heroes : {};
    if (input.legacyLocalClaims) applyLegacyLocalClaims(member, input.legacyLocalClaims, now);
    let extra = {};
    if (input.action === "chronicle_claim" || input.action === "chronicle_gold_claim")
      extra = chronicleClaim(member, input, { masteryHeroes, isAdmin, now });
    else if (!["chronicle_view", "chronicle_progress_record"].includes(input.action))
      fail("Thao tác Sử Ký không hợp lệ.", "bad_action");
    const view = chronicleView(member, { masteryHeroes, isAdmin, now });
    await tx.put("guild_members", uid, member);
    return { ...view, ...extra };
  });
}
