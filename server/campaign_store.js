import { MAX_HERO_ID } from "./hero_catalog.js";
import { meritAction } from "./war_merit_store.js";
import { checkinAction } from "./checkin_store.js";
import { heroLevelOf } from "./hero_level_store.js";
import geography from "./map_geography.json" with { type: "json" };
import { initGame, hydrateGameState, sanitizeGameStateForClient, checkVersion, ensureMutationVersion, handlePlayCard, handleRespondAction, handleUseSkill, handleToggleSkill, handleEndTurn, handleDiscardCards, tickGameState, drawCards, recordAction, applyCampaignFatigue } from "./functions/game-engine/src/gameEngine.js";
import { recordGuildTaskEvent } from "./guild_store.js";
import { getHeroById } from "./functions/game-engine/src/heroes.js";
import { isHeroAvailableInMode, freeWeeklyHeroIds } from "./hero_catalog.js";

import {RENOWN_ID, renownBoard} from "./campaign_renown.js";
import {buildMatchHistoryEntry,recordMatchHistory} from "./match_history_store.js";
import {campaignAttributes, baseAttributes, attrSkills, attrShards, grantAttrShards, attrShardDrops, ATTR_KEYS, attrSkillCostFor, attrSkillRiceCostFor, ATTR_SHARD_CONVERT_COST, ATTR_FOCUS_CONVERT_COST, ATTR_FOCUS_CONVERT_DAILY_CAP, commandHp, attrMilestoneEffects, estateRiceCap, estateRicePerDay, estateVillaBonus, migrateAttrCurve, attrTrainingView, ensureAttrFocusDay, attrShardDayKey} from "./campaign_rules.js";

const WORLD_ID = "campaign_world";
// Tăng số này rồi triển khai server để reset toàn bộ bản đồ và tiến độ xuất chinh.
// Bạc, tướng và vật phẩm tài khoản được giữ nguyên; mỗi tỉnh khởi tạo lại 15 lính.
const CAMPAIGN_RESET_VERSION = 7;
// Ba phe theo bản đồ lịch sử mốc 1773, đơn vị là xứ/trấn/dinh xưa;
// giữa mỗi cặp xứ giáp nhau có một Trạm cứ điểm đồn 8 lính thường.
const SIDES = { trinh: "Đông Kinh", nguyen: "Thuận Hóa", tayson: "Quy Nhơn" };
export const SIDE_NAMES = { trinh: "Trịnh", nguyen: "Nguyễn", tayson: "Tây Sơn" };
// Đầu mùa mỗi phe chỉ giữ thủ đô; mọi xứ/trấn/trạm còn lại trung lập,
// người chơi tự đánh chiếm mở rộng. geography.owners giữ thế cục lịch sử để tham khảo.
export const historicalOwners = () => Object.fromEntries(Object.keys(geography.centers).map(name =>
  [name, name === SIDES.trinh ? "trinh" : name === SIDES.nguyen ? "nguyen" : name === SIDES.tayson ? "tayson" : ""]));
// Cấp xứ/trấn khởi đầu nằm trong map_geography.json (levels).
// Lợi thế riêng từng phe, chênh lệch nhỏ tính trên mỗi nút đất:
//  Trịnh đông dân: trần lính mỗi xứ +2, nhưng tinh anh ít, xây chậm, tốn lúa.
//  Nguyễn giàu, thành lũy: thưởng Bạc +15%, xây nhanh +8%, tinh anh khá.
//  Tây Sơn ít đất: trần lính mỗi vùng +6, tinh anh nhiều, hành quân thần tốc,
//  chiến công cao, tốn ít lúa; bù đất bằng thưởng gia nhập theo mức thiếu đất.
export const FACTION_TRAITS = {
  trinh:  { eliteBonus:-0.05, buildFactor:0.92, travelFactor:1.0,  riceFactor:1.05, silverFactor:1.0,  renownFactor:1.0,  capBonus:2 },
  nguyen: { eliteBonus: 0.03, buildFactor:1.08, travelFactor:1.0,  riceFactor:1.0,  silverFactor:1.15, renownFactor:1.0,  capBonus:0 },
  tayson: { eliteBonus: 0.10, buildFactor:0.95, travelFactor:0.80, riceFactor:0.80, silverFactor:1.0,  renownFactor:1.20, capBonus:6 },
};
const NEUTRAL_TRAITS = { eliteBonus:0, buildFactor:1, travelFactor:1, riceFactor:1, silverFactor:1, renownFactor:1, capBonus:0 };
export const factionTraits = side => FACTION_TRAITS[side] || NEUTRAL_TRAITS;
const GARRISON_SIZE = 15;
const REGEN_MS = 15 * 60 * 1000;
// Trạm Tây Sơn giáp nhiều mặt trận nhất nên hồi quân thần tốc 10 phút/lính;
// mọi đồn trú còn lại 15 phút/lính.
export const regenMs = (side = "", name = "") => isStation(name) && side === "tayson" ? 10 * 60 * 1000 : REGEN_MS;
const validProvince = name => Object.hasOwn(geography.centers, name);
const freshWorld = () => ({ resetVersion: CAMPAIGN_RESET_VERSION, owners: historicalOwners(), players: {}, sides: { trinh: 0, nguyen: 0, tayson: 0 }, moves: {}, garrisons: {},
  provinceLevels: Object.fromEntries(Object.entries(geography.levels || {}).map(([name, level]) => [name, { level, progress: 0, permille: true }])) });
// Cấp tỉnh thành: xây bằng Mộc Liệu (gỗ Xưởng Gỗ), không tốn thời gian.
// Mỗi lần xây người chơi tự chọn bỏ 30..1.000 Mộc Liệu, tiến độ tăng tỉ lệ
// theo tổng gỗ cần cho cấp đó. Tiến độ lưu theo phần nghìn (1000 = lên cấp)
// để bỏ ít gỗ vẫn thấy tiến độ nhích.
export const PROVINCE_BUILD_MIN = 30;
export const PROVINCE_BUILD_MAX = 1000;
// Tổng Mộc Liệu cho một cấp tỉnh: cấp 1 cần 3.000 (5 ngày Xưởng Gỗ Lv.1),
// tăng 1.000 mỗi cấp. Lên cấp 5 tổng 18.000, cấp 8 tổng 42.000.
export const provinceLevelCost = level => 3000 + 1000 * (level - 1) + 250 * (level - 1) * (level - 1);
export const provinceBuildGain = (level, amount, side = "") => amount * 1000 * factionTraits(side).buildFactor / provinceLevelCost(level);
// Mỗi cấp tỉnh +2 lính đồn trú tối đa: cấp 1 là 15, cấp 5 là 23, cấp 8 là 29.
export const isStation = name => typeof name === "string" && name.startsWith("Trạm ");
export const STATION_GARRISON = 8;
export const garrisonCap = (level, name = "", side = "") => isStation(name) ? STATION_GARRISON
  : GARRISON_SIZE + 2 * Math.min(Math.max(1, level) - 1, 7) + Math.max(0, Math.min(level, 10) - 8) + (FACTION_TRAITS[side]?.capBonus || 0);
export const provinceLandPoints = level => 100 + 10 * Math.min(Math.max(1, level) - 1, 7) + 5 * Math.max(0, Math.min(level, 10) - 8);
export function provinceLevelOf(world, name) {
  const saved = world?.provinceLevels?.[name];
  const level = Number.isSafeInteger(saved?.level) && saved.level >= 1 ? saved.level : 1;
  // Dữ liệu cũ lưu tiến độ theo phần trăm (0..99), dữ liệu mới theo phần nghìn.
  const raw = Number.isFinite(saved?.progress) ? saved.progress : 0;
  const progress = Math.min(999.999, Math.max(0, saved?.permille ? raw : raw * 10));
  return { level, progress };
}
// Tỉ lệ lính đồn trú theo cấp tỉnh: tinh anh 15% +2%/cấp (trần 45%),
// từ cấp 5 có Phó Tướng 15%, từ cấp 8 thêm Đại Tướng 10%.
export function revivalForShare(share){const safe=Number.isFinite(share)?Math.min(1,Math.max(0,share)):1/3;const D=Math.max(0,(1/3-safe)/(1/3));return {share:safe,D,eliteBonus:Math.min(25,25*D),eliteCap:65,deputyLevel:D>=0.20?Math.max(3,5-Math.floor(3*D)):5,deputyRate:Math.min(25,15+10*D),generalLevel:D>=0.35?Math.max(5,8-Math.floor(4*D)):8,generalRate:Math.min(18,10+8*D),specialCap:75};}
// Share hồi sinh: điểm đất của phe trên tổng điểm ba phe (xứ/trấn 100, Trạm 40).
// Đất trung lập là nền, không vào mẫu số và không nhận hồi sinh (share 1/3, D=0).
export function factionShares(owners = {}) {
  const points = { trinh: 0, nguyen: 0, tayson: 0 };
  for (const [name, owner] of Object.entries(owners || {}))
    if (Object.hasOwn(points, owner)) points[owner] += isStation(name) ? 40 : 100;
  const total = points.trinh + points.nguyen + points.tayson;
  if (!total) return { trinh: 1/3, nguyen: 1/3, tayson: 1/3 };
  return { trinh: points.trinh/total, nguyen: points.nguyen/total, tayson: points.tayson/total };
}
export const shareForSide = (owners, side) => Object.hasOwn(SIDES, side) ? factionShares(owners)[side] : 1/3;
// Chống giả thua: neo share lăn liên tục trong world, không reset theo mốc 7 ngày
// (reset tạo vách nhảy: nhường đất trước mốc là hồi sinh tối đa ngay sau mốc).
// Sàn share hiệu lực giảm tối đa 1/15 mỗi tuần theo thời gian thực trôi qua
// (tương đương tinh anh hồi sinh tăng tối đa 5 điểm %/tuần), bất kể nhường đất lúc nào.
// Phe chiếm thêm đất thì share tăng, hồi sinh giảm ngay theo share thật.
export function effectiveShares(world, now) {
  const current = factionShares(world?.owners);
  const snap = world?.revivalSnapshot;
  if (!snap || !Number.isFinite(snap.at) || !snap.shares) {
    if (world) world.revivalSnapshot = { at: now, shares: current };
    return current;
  }
  const weeks = Math.max(0, (now - snap.at) / (7*86400000));
  const out = {};
  for (const side of Object.keys(SIDES)) {
    const anchor = Number.isFinite(snap.shares[side]) ? snap.shares[side] : current[side];
    out[side] = Math.min(1, Math.max(current[side], anchor - weeks/15));
  }
  // Lăn neo về hiện tại (thưa tối đa 1 giờ để không ghi world mỗi action);
  // sàn tính từ neo cũ vẫn đúng độ dốc nên không có vách ở bất kỳ mốc nào.
  if (world && now - snap.at >= 3600000) world.revivalSnapshot = { at: now, shares: out };
  return out;
}
export function rollSoldierKind(level, random = Math.random, side = "", share = 1/3) { const rv=revivalForShare(Object.hasOwn(SIDES, side) ? share : 1/3);
  const roll = random();
  const daiRate = level >= rv.generalLevel ? rv.generalRate : 0;
  const phoRate = level >= rv.deputyLevel ? rv.deputyRate : 0;
  if (roll < daiRate/100) return "dai";
  // Ngưỡng Phó chỉ cộng phần Đại khi Đại thật sự đủ cấp mở, nếu không Phó vượt trần 25%.
  if (roll < (daiRate+phoRate)/100) return "pho";
  const eliteChance = Math.min(0.65, Math.max(0,(75-daiRate-phoRate)/100), Math.max(0.05, 0.15 + 0.02 * (level - 1) + factionTraits(side).eliteBonus+rv.eliteBonus/100));
  return random() < eliteChance ? "elite" : "soldier";
}
export const soldierKindName = kind => kind === "dai" ? "Đại Tướng" : kind === "pho" ? "Phó Tướng" : kind === "elite" ? "Lính tinh anh" : "Lính";
const makeSoldier = (number, level, random, side = "", name = "", share = 1/3) => {
  const kind = isStation(name) ? "soldier" : rollSoldierKind(level, random, side, share);
  return { number, kind, elite: kind === "elite" };
};
const freshGarrison = (now, random, level = 1, side = "", name = "", share = 1/3) => ({ soldiers: Array.from({ length: garrisonCap(level, name, side) }, (_, i) => makeSoldier(i + 1, level, random, side, name, share)), nextNumber: garrisonCap(level, name, side) + 1, lastRegenAt: now, engaged: {} });
export const campaignPlayer = saved => saved?.resetVersion === CAMPAIGN_RESET_VERSION ? saved : {resetVersion:CAMPAIGN_RESET_VERSION,side:"",province:"",travel:null,assault:null,battle:null,factionBonusClaimed:!!(saved?.factionBonusClaimed || saved?.side),starterGiftClaimed:!!saved?.starterGiftClaimed,foodKg:Number.isSafeInteger(saved?.foodKg)?saved.foodKg:0,timber:Number.isSafeInteger(saved?.timber)?saved.timber:0,attributes:baseAttributes(saved),attrShards:attrShards(saved),attrSkills:attrSkills(saved),attrShardDay:saved?.attrShardDay||null,attrFocus:saved?.attrFocus||null,attrCurveV2:saved?.attrCurveV2||null,attrReceipts:saved?.attrReceipts||{},renownTotal:saved?.renownTotal||0};
export function accrueEstateRice(estate, now, politics = 75) {
  let changed = false, produced = 0;
  const settle = (field, until, force = false) => {
    if (!field.level) return;
    if (!Number.isSafeInteger(field.riceAt)) { field.riceAt = until; changed = true; }
    const elapsed = Math.max(0, until - field.riceAt);
    if (!elapsed) return;
    const units = (field.riceRemainderB || 0) + elapsed / 86400000 * estateRicePerDay(field.level) * politics / 75 * estateVillaBonus(estate?.villa?.level);
    const kg = Math.floor(units);
    const cap = estateRiceCap(field.level, politics);
    const before = field.storedKg || 0;
    // Cũ vượt trần giữ nguyên; chạm trần ngừng sản xuất, phần lẻ xóa, không bù ngược.
    const stored = before >= cap ? before : Math.min(cap, before + kg);
    if (!Number.isFinite(units) || units < 0 || !Number.isSafeInteger(stored) || stored < 0) throw Error("Số lúa trên ruộng không hợp lệ.");
    if (!kg && !force && stored < cap) return;
    field.storedKg = stored;
    field.riceRemainderB = stored >= cap ? 0 : units - kg; delete field.riceRemainder75;
    delete field.riceRemainder;
    field.riceAt = until;
    produced += stored - before; changed = true;
  };
  for (const field of estate?.fields || []) {
    if (field.job && field.job.finishAt <= now) {
      settle(field, field.job.finishAt, true);
      field.level = field.job.level;
      field.riceAt = field.job.finishAt;
      delete field.job;
      changed = true;
    }
    settle(field, now);
  }
  return { changed, produced };
}
export async function playerId(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return "p" + Array.from(new Uint8Array(digest).slice(0, 15), byte => byte.toString(16).padStart(2, "0")).join("");
}
const fail = message => { throw new Error(message); };
const BATTLE_ACTIONS = new Set(["PLAY_CARD", "RESPOND_ACTION", "USE_SKILL", "TOGGLE_SKILL", "END_TURN", "DISCARD_CARDS"]);
export function campaignHeroHealth(heroId, saved, attributes = campaignAttributes(), milestone = null) {
  const hero = getHeroById("HERO_" + heroId);
  if (!hero || !Number.isInteger(heroId) || heroId < 1 || heroId > 110) fail("Tướng không hợp lệ.");
  const commandBonus = milestone ? milestone.command.bonusHp : commandHp(attributes), delta = commandBonus - (saved?.commandBonus || 0);
  const maxHp = Math.max(1, (Number(saved?.maxHp) || hero.maxHp) + delta);
  const hichNghiaRevived = saved?.hichNghiaRevived === true;
  const healthyHp = heroId === 3 && !hichNghiaRevived ? Math.min(maxHp, hero.startingHp + commandBonus) : maxHp;
  const hp = Number.isFinite(saved?.hp) ? Math.max(0, Math.min(maxHp, saved.hp > 0 ? saved.hp + delta : 0)) : healthyHp;
  return { hp, maxHp, healthyHp, hichNghiaRevived, commandBonus };
}
function profileHeroLevel(user, heroId) {
  return heroLevelOf(user?.heroLevels, heroId);
}

export function applyBattleAction(state, input, seat = 1) {
  if (![1, 2].includes(seat) || state.players.find(p => p.seat === seat)?.isAI) fail("Bạn đang chờ hoặc xem trận, không thể điều khiển.");
  if (input.roomId && input.roomId !== state.roomId) fail("Đối thủ đã thay đổi; hãy chờ trạng thái mới.");
  const action = input.battleAction;
  if (!BATTLE_ACTIONS.has(action)) fail("Hành động trận lính không hợp lệ.");
  if (!Number.isInteger(input.expectedVersion) || input.expectedVersion < 1) fail("Thiếu phiên bản trận lính.");
  const versionError = checkVersion(state, input.expectedVersion);
  if (versionError) fail(versionError.error);
  const previousVersion = state.version;
  let result;
  if (action === "PLAY_CARD") result = handlePlayCard(state, seat, input.cardId, input.targetSeat, input);
  else if (action === "RESPOND_ACTION") result = handleRespondAction(state, seat, input.accepted, input.cardId, input.targetCardId, input.cardIds, input.targetSeat, input);
  else if (action === "USE_SKILL") result = handleUseSkill(state, seat, input.skillId, input.targetSeat, input.cardId, input);
  else if (action === "TOGGLE_SKILL") result = handleToggleSkill(state, seat, input.skillId);
  else if (action === "END_TURN") result = handleEndTurn(state, seat);
  else result = handleDiscardCards(state, seat, input.cardIds);
  if (result?.error) fail(result.error);
  ensureMutationVersion(state, previousVersion);
  state.timerStartAt = Date.now();
}

export function travelSeconds(from, to) {
  if (!validProvince(from) || !validProvince(to)) fail("Tỉnh không hợp lệ.");
  const [ax, ay] = geography.centers[from], [bx, by] = geography.centers[to];
  return Math.max(1, Math.ceil(Math.hypot(ax - bx, ay - by) / 2));
}

export function canOccupy(world, side, target) {
  return validProvince(target) && world.owners[target] !== side &&
    geography.neighbors[target].some(name => world.owners[name] === side || geography.neighbors[name].some(next => world.owners[next] === side));
}

export function refreshGarrison(garrison, now, random = Math.random, level = 1, side = "", name = "", share = 1/3) {
  const cap = garrisonCap(level, name, side);
  if (garrison.soldiers.length >= cap) return false;
  const interval = regenMs(side, name);
  const count = Math.min(cap - garrison.soldiers.length, Math.floor(Math.max(0, now - garrison.lastRegenAt) / interval));
  if (!count) return false;
  for (let i = 0; i < count; i++) garrison.soldiers.push(makeSoldier(garrison.nextNumber++, level, random, side, name, share));
  garrison.lastRegenAt = garrison.soldiers.length === cap ? now : garrison.lastRegenAt + count * interval;
  return true;
}

// One durable arena per province; card state never lives in the world document.
export const arenaKey = province => "a" + CAMPAIGN_RESET_VERSION + "_" + Object.keys(geography.centers).indexOf(province);
export function insertDefender(queue, entry) {
  let index = Math.min(3, queue.length);
  while (index < queue.length && queue[index].uid) index++;
  queue.splice(index, 0, entry);
}
function queueBehindHumans(queue, entry, active = false) {
  const current = active ? queue.splice(0, 1) : [];
  const humans = queue.filter(e => e.uid), soldiers = queue.filter(e => !e.uid);
  queue.splice(0, queue.length, ...current, ...humans, entry, ...soldiers);
}
export const chainProbability = kills => Math.max(0, kills) / (Math.max(0, kills) + 3);
export function campaignSeat(arena, uid) {
  if (!arena?.state || arena.state.status !== "PLAYING") return 0;
  return arena.state.players.find(p => p.userId === uid && !p.isAI)?.seat || 0;
}
function rememberEntry(entry, actor, player) {
  if (!entry?.uid || !actor || !player) return;
  player.heroes ||= {};
  player.heroes[entry.heroId] = campaignHeroHealth(entry.heroId, { hp: actor.hp, maxHp: actor.maxHp,
    hichNghiaRevived: !!(actor.hichNghiaRevived || actor.hichNghiaLost || actor.usedSkills?.HichNghiaLost),commandBonus:actor.campaignCommandBonus||0 },campaignAttributes(player));
  entry.health = player.heroes[entry.heroId];
}
function publicEntry(entry, index) {
  const kind = entry.kind || (entry.elite ? "elite" : "soldier");
  return { position: index + 1, userId: entry.uid || "", name: entry.uid ? entry.name : soldierKindName(kind) + " #" + entry.number,
    heroId: entry.heroId || 0, number: entry.number || 0, elite: kind === "elite", kind: entry.uid ? "" : kind, isAI: !entry.uid, kills: entry.uid ? entry.kills || 0 : 0 };
}
export function campaignArenaView(arena, uid, player, now = Date.now()) {
  const seat = campaignSeat(arena, uid);
  const attackIndex = arena?.attackers.findIndex(p => p.uid === uid) ?? -1;
  const defenseIndex = arena?.defenders.findIndex(p => p.uid === uid) ?? -1;
  const queued = attackIndex >= 0 || defenseIndex >= 0;
  const role = attackIndex >= 0 ? "attack" : defenseIndex >= 0 ? "defend" : "spectator";
  const { healReceipts, carry, battle, ...safePlayer } = player;
  const attributes = campaignAttributes(player);
  const heroes = structuredClone(player.heroes || {});
  if (seat) {
    const actor = arena.state.players.find(p => p.seat === seat);
    const entry = seat === 1 ? arena.attackers[0] : arena.defenders[0];
    heroes[entry.heroId] = campaignHeroHealth(entry.heroId, {hp: actor.hp, maxHp: actor.maxHp, hichNghiaRevived: !!(actor.hichNghiaLost || actor.hichNghiaRevived),commandBonus:actor.campaignCommandBonus||0},attributes);
  }
  const current = arena?.defenders[0];
  return { province: arena?.province || "", seat, spectating: seat === 0, queued, queueRole: role,
    fightsUntilTurn: queued ? (seat ? 0 : Math.max(0, role === "attack" ? attackIndex : defenseIndex)) : null,
    attackQueue: (arena?.attackers || []).map(publicEntry), defenseQueue: (arena?.defenders || []).map(publicEntry),
    player: {...safePlayer, attributes, baseAttributes: baseAttributes(player), attrShards: attrShards(player), attrSkills: attrSkills(player), heroes, foodKg: player.foodKg || 0, timber: Number.isSafeInteger(player.timber) ? player.timber : 0, battle: seat ? {province: arena.province, heroId: (seat === 1 ? arena.attackers[0] : current).heroId, soldierNumber: current?.number || 0} : null},
    battleState: arena?.state ? sanitizeGameStateForClient(arena.state, seat) : null, completedBattle: null,
    needsHero: !!player.defeat,
    currentSoldier: current && !current.uid ? {number:current.number,elite:current.kind==="elite"||!!current.elite,kind:current.kind||(current.elite?"elite":"soldier")} : null,
    upcoming: (arena?.defenders || []).slice(1,6).map(publicEntry), remaining: arena?.defenders.length || 0, serverTime: now };
}
async function startArena(tx, arena, now, random) {
  if (arena.state || !arena.attackers.length || !arena.defenders.length) return;
  const entries = [arena.attackers[0], arena.defenders[0]];
  for(const entry of entries) if(entry.uid && !entry.attributes) {
    const profile=await tx.get("guilds",entry.pid); entry.attributes=campaignAttributes(profile); entry.milestone=entries.some(e=>!e.uid)?attrMilestoneEffects(profile):null;
    entry.health=campaignHeroHealth(entry.heroId,entry.health,entry.attributes,entry.milestone);
  }
  // Import the surviving AI from the previous campaign format only once.
  if (!entries[1].uid && !entries[1].loaded) {
    const old = await tx.get("guilds", "d" + CAMPAIGN_RESET_VERSION + "_" + Object.keys(geography.centers).indexOf(arena.province) + "_" + entries[1].number);
    entries[1].carry ||= old?.survivor || null; entries[1].loaded = true;
  }
  const actors = entries.map((entry, index) => entry.uid
    ? {seat:index+1,userId:entry.uid,userName:entry.name,heroId:"HERO_"+entry.heroId,heroLevel:entry.heroLevel,isAI:false}
    : {seat:index+1,userId:"bot_campaign_"+entry.number,heroId:entry.kind==="dai"?"DAI_TUONG":entry.kind==="pho"?"PHO_TUONG":"SOLDIER",isAI:true,hp:entry.kind==="dai"?4:3,maxHp:entry.kind==="dai"?4:3,elite:entry.kind==="elite"||!!entry.elite});
  const state = initGame("campaign:"+arenaKey(arena.province)+":"+(++arena.sequence), actors, "campaign_1v1", {
    campaignAttributesBySeat:{1:entries[0].attributes,2:entries[1].attributes},
    campaignCarryBySeat: {1:entries[0].carry,2:entries[1].carry}, campaignHealthBySeat:{1:entries[0].health,2:entries[1].health}, campaignMilestoneBySeat:{1:entries[0].milestone,2:entries[1].milestone} });
  state.version = Math.max(state.version, (arena.version || 0) + 1);
  state.actionSeq = arena.actionSeq || 0;
  state.actionHistory = []; state.lastAction = null;
  state.timerStartAt = Date.now();
  if (!entries[1].uid) state.players[1].generalName = soldierKindName(entries[1].kind || (entries[1].elite ? "elite" : "soldier")) + " #" + entries[1].number;
  recordAction(state,{type:"CAMPAIGN_NEXT_OPPONENT",casterSeat:1,targetSeat:2,description:"Giao chiến tại "+arena.province+" · "+state.players.find(p=>p.seat===state.turnSeat).generalName+" đi trước theo Võ lực. Bên thắng giữ trạng thái và rút 3 lá."});
  // Rolls belong to the new match and are saved before clients see it.
  state.campaignFatigueSeats = entries.flatMap((entry,index) => entry.uid && random() < chainProbability(entry.kills || 0) ? [index+1] : []);
  arena.state = state;
  applyCampaignFatigue(state);
  for (const entry of entries) delete entry.carry;
}

export const CAMPAIGN_MIN_LEVEL = 8;
export function requireCampaignAccess(user, player, action) {
  const level = Number(user?.prefs?.level);
  const ageMs = Date.now() - Date.parse(user?.$createdAt || "");
  if (Number.isSafeInteger(level) && level >= CAMPAIGN_MIN_LEVEL && ageMs >= 86400000) return;
  // Existing expeditions may finish or retreat after the gate is introduced.
  if ((player?.battle || player?.queueProvince || player?.travel || player?.assault) &&
      ["campaign_view", "campaign_act", "campaign_retreat"].includes(action)) return;
  throw Error("Chiến Dịch mở ở cấp tài khoản 8.");
}


// ---- Mùa giải, nhiệm vụ ngày, báo cáo chiến sự, chợ phiên (Evelyn duyệt 2026-12-25) ----
export const SEASON_MS = 35*24*3600*1000;
export const seasonIndexOf = now => Math.floor((now+7*3600000)/SEASON_MS); // biên nửa đêm VN
export const vietnamDay = now => new Date(now+7*3600*1000).toISOString().slice(0,10);
export function factionScores(world){
  const scores={trinh:0,nguyen:0,tayson:0};
  for(const name of Object.keys(geography.centers)){
    const owner=world.owners?.[name]; if(!Object.hasOwn(scores,owner))continue;
    scores[owner]+= isStation(name)?40:provinceLandPoints(provinceLevelOf(world,name).level);
  }
  return scores;
}
export const SEASON_GOAL = 1500;

export const seasonRewards = rank => rank===1?{silver:20000,foodKg:2000,timber:1000}:rank===2?{silver:12000,foodKg:1200,timber:600}:{silver:8000,foodKg:800,timber:400};
// Đóng góp mùa: mọi nguồn qua một helper, luôn ghi map theo mùa hiện tại để
// hoạt động xen giữa mùa mới không ghi đè/mất đóng góp mùa cũ chưa claim.
export function addSeasonContribution(person, seasonIndex, points) {
  if (!person || !Number.isFinite(points) || points <= 0) return 0;
  person.seasonContribBySeason ||= {};
  if (person.seasonContributionIndex !== seasonIndex) {
    if (person.seasonContributionIndex !== undefined)
      person.seasonContribBySeason[person.seasonContributionIndex] = person.seasonContribution || 0;
    person.seasonContributionPrevIndex = person.seasonContributionIndex;
    person.seasonContributionPrev = person.seasonContribution || 0;
    person.seasonContributionIndex = seasonIndex;
    person.seasonContribution = person.seasonContribBySeason[seasonIndex] || 0;
  }
  person.seasonContribution = (person.seasonContribution || 0) + points;
  person.seasonContribBySeason[seasonIndex] = person.seasonContribution;
  return points;
}
export function seasonContributionOf(person, index) {
  if (!person || index === undefined || index === null) return 0;
  const map = person.seasonContribBySeason;
  if (map && Object.hasOwn(map, index)) return map[index] || 0;
  if (person.seasonContributionIndex === index) return person.seasonContribution || 0;
  if (person.seasonContributionPrevIndex === index) return person.seasonContributionPrev || 0;
  if (person.seasonContributionIndex === undefined && !person.seasonMigrated) return person.seasonContribution || 0;
  return 0;
}
// Thắng NPC: 10 trận đầu/ngày VN 20 điểm, 20 trận tiếp 5 điểm, sau đó 0.
export function npcWinContribution(person, now) {
  const day = vietnamDay(now);
  if (person.seasonNpcWins?.day !== day) person.seasonNpcWins = { day, count: 0 };
  person.seasonNpcWins.count += 1;
  return person.seasonNpcWins.count <= 10 ? 20 : person.seasonNpcWins.count <= 30 ? 5 : 0;
}
export const DAILY_QUESTS = [
  {id:"win",label:"Thắng 1 trận giao chiến",target:1,reward:{silver:500,foodKg:100}},
  {id:"build",label:"Xây dựng 200 Mộc Liệu",target:200,reward:{silver:300,timber:50}},
  {id:"move",label:"Hành quân 1 lần",target:1,reward:{foodKg:150}},
  {id:"capture",label:"Chiếm 1 xứ/trạm cùng phe",target:1,reward:{silver:1000,timber:100}},
];
export function dailyOf(player,now){
  const day=vietnamDay(now);
  if(player.daily?.day!==day)player.daily={day,progress:{},claimed:[]};
  if(!player.daily.progress||typeof player.daily.progress!=="object"||Array.isArray(player.daily.progress))player.daily.progress={};
  for(const q of DAILY_QUESTS){const v=player.daily.progress[q.id];player.daily.progress[q.id]=typeof v==="number"&&Number.isSafeInteger(v)&&v>=0?Math.min(q.target+100,v):0;}
  if(!Array.isArray(player.daily.claimed))player.daily.claimed=[];
  return player.daily;
}
export function marketPrices(now){
  const bucket=Math.floor(now/(6*3600*1000));
  const wave=(seed,base)=>Math.max(1,Math.round(base*(1+0.3*Math.sin(bucket*1.7+seed))));
  return {ricePer100:wave(0.6,40),timberPer100:wave(2.9,120),nextChangeAt:(bucket+1)*6*3600*1000};
}

export async function campaignAction(db, user, input, now = Date.now(), random = Math.random, runtime = null) {
  const uid = String(user?.$id || "");
  if (!uid || uid.length > 100 || !["campaign_view","campaign_join","campaign_claim_starter","campaign_move","campaign_begin","campaign_act","campaign_retreat","campaign_heal","campaign_watch","campaign_attr_upgrade","campaign_attr_convert","campaign_attr_focus","campaign_build_province","campaign_claim_daily","campaign_claim_season","campaign_market_trade"].includes(input?.action)) fail("Thao tác không hợp lệ.");
  const id = await playerId(uid);
  return db.transaction(async tx => {
    const [savedWorld, savedPlayer, member] = await Promise.all([tx.get("guilds",WORLD_ID),tx.get("guilds",id),
      (input.action === "campaign_view" && input.activeBattle === true) || input.action === "campaign_act" ? null : tx.get("guild_members",uid)]);
    const world = savedWorld?.resetVersion === CAMPAIGN_RESET_VERSION ? savedWorld : freshWorld();
    const player = campaignPlayer(savedPlayer);
    requireCampaignAccess(user, savedPlayer, input.action);
    const attrRefunds = migrateAttrCurve(player, now);
    world.events||=[];
    const seasonNow=seasonIndexOf(now);
    if(world.seasonIndex===undefined){world.seasonIndex=seasonNow;}
    else if(world.seasonIndex<seasonNow){ while(world.seasonIndex<seasonNow){
      const scores=factionScores(world);
      const standings=Object.keys(scores).sort((a,b)=>scores[b]-scores[a]);
      world.seasonArchive=world.seasonArchive||{}; world.seasonArchive[world.seasonIndex]={index:world.seasonIndex,scores,standings,settledAt:now,closedAt:now}; world.lastSeason=world.seasonArchive[world.seasonIndex];
      world.seasonIndex+=1; } }
    const reportSince=player.lastSeenAt||0;
    const report=reportSince&&now-reportSince>5*60*1000?world.events.filter(e=>e.at>reportSince).slice(-20):[];
    const seenStale=now-reportSince>60000;player.lastSeenAt=now;
    const people = new Map([[uid,player]]), wallets = new Map();
    if(member)wallets.set(uid,member);
    const getPerson = async entry => {
      if (!people.has(entry.uid)) people.set(entry.uid,await tx.get("guilds",entry.pid));
      return people.get(entry.uid);
    };
    let changed = world !== savedWorld || (world.lastSeason && world.lastSeason.settledAt===now), playerChanged = player !== savedPlayer || !!attrRefunds, bonus = 0, starterGranted = false, justCrossedMilestone = null, guildWorkDone = false;
    function returnToCapital(person) {
      const capital = SIDES[person.side];
      if (!capital || (person.province === capital && !person.travel && !person.assault && !person.battle && !person.queueProvince)) return false;
      if (person.province !== capital) {
        world.players[person.province] = Math.max(0, (world.players[person.province] || 0) - 1);
        world.players[capital] = (world.players[capital] || 0) + 1;
      }
      person.province = capital; person.travel = null; person.assault = null; person.battle = null; person.queueProvince = null;
      changed = true;
      return true;
    }
    if (player.defeat && !player.queueProvince && returnToCapital(player)) playerChanged = true;
    world.garrisons ||= {}; world.battles ||= {}; world.provinceLevels ||= {};
    world.provinceRefund ||= {};
    for (const [name, saved] of Object.entries(world.provinceLevels)) {
      if ((saved?.level || 1) > 10 && !world.provinceRefund[name]) {
        const ledger = (world.provinceBuildLedger?.[name] || []).filter(e => e.fromLevel >= 10);
        let paid = ledger.reduce((a, e) => a + e.amount, 0);
        if (!paid) { for (let l = 10; l < saved.level; l++) paid += 2000 + 1000 * l; }
        const pool = Math.min(50000, paid);
        const shares = {};
        if (paid > 0) for (const e of ledger) shares[e.uid] = (shares[e.uid] || 0) + Math.floor(pool * e.amount / paid);
        world.provinceRefund[name] = { pool, paid, at: now, fromLevel: saved.level, shares, claimed: {} };
        saved.level = 10; saved.progress = 0;
        changed = true;
      }
      let refund = world.provinceRefund[name];
      if (refund && refund.pool === 0 && refund.fromLevel > 10 && !refund.legacyFixed) {
        let paid = 0; for (let l = 10; l < refund.fromLevel; l++) paid += 2000 + 1000 * l;
        refund.pool = Math.min(50000, paid); refund.paid = paid; refund.legacyFixed = true; changed = true;
      }
      if (refund?.pool > 0 && !Object.keys(refund.shares || {}).length) {
        const all = world.provinceBuildLedger?.[name] || [];
        const tot = all.reduce((a, e) => a + e.amount, 0);
        if (tot > 0) { refund.shares = {}; for (const e of all) refund.shares[e.uid] = (refund.shares[e.uid] || 0) + Math.floor(refund.pool * e.amount / tot); changed = true; }
        else { refund.cancelledNoLedger = refund.pool; refund.pool = 0; changed = true; }
      }
      if (refund?.shares?.[uid] && !refund.claimed[uid] && player) {
        refund.claimed[uid] = now;
        player.timber = (Number.isSafeInteger(player.timber) ? player.timber : 0) + refund.shares[uid];
        playerChanged = true; changed = true;
      }
    }
    const snapAtBefore = world.revivalSnapshot?.at;
    const revivalShares = effectiveShares(world, now);
    if (world.revivalSnapshot?.at !== snapAtBefore) changed = true;
    const shareOf = side => Object.hasOwn(SIDES, side) ? revivalShares[side] : 1/3;
    for (const name of Object.keys(geography.centers)) {
      let g = world.garrisons[name];
      const level = provinceLevelOf(world,name).level;
      if (!g) {g = world.garrisons[name] = freshGarrison(now,random,level,world.owners[name],name,shareOf(world.owners[name]));changed=true;}
      if (g.soldiers.length > garrisonCap(level,name,world.owners[name])) {g.soldiers=g.soldiers.slice(0,garrisonCap(level,name,world.owners[name]));changed=true;}
      if (refreshGarrison(g,now,random,level,world.owners[name],name,shareOf(world.owners[name]))) changed=true;
    }
    for (const [movingUid,trip] of Object.entries(world.moves)) {
      if (trip.arriveAt > now) continue;
      const pid = await playerId(movingUid);
      const other = movingUid === uid ? player : await tx.get("guilds",pid);
      if (other?.travel?.arriveAt === trip.arriveAt) {
        other.province=trip.target;other.travel=null;other.assault=trip.occupation && world.owners[trip.target] !== trip.side ? {origin:trip.origin,target:trip.target} : null;other.battle=null;
        world.players[trip.target]=(world.players[trip.target]||0)+1;
        if(movingUid === uid) playerChanged=true;else await tx.put("guilds",pid,other);
      }
      delete world.moves[movingUid];changed=true;
    }
    if (input.province !== undefined && !validProvince(input.province)) fail("Tỉnh không hợp lệ.");
    let province = input.province || player.queueProvince || player.assault?.target || player.province;
    if (player.queueProvince && input.action !== "campaign_watch" && input.action !== "campaign_view") province=player.queueProvince;
    let arena = validProvince(province) ? await tx.get("guilds",arenaKey(province)) : null;
    let arenaChanged=false, captureSide="";
    if (validProvince(province) && !arena) {arena={province,sequence:0,version:0,attackers:[],defenders:world.garrisons[province].soldiers.map(s=>({...s})),state:null};arenaChanged=true;}
    if (arena) {
      // Preserve queued humans and the active AI while trimming old 30-soldier queues.
      const allowed=new Set(world.garrisons[province].soldiers.map(s=>s.number));
      if (arena.state && !arena.defenders[0]?.uid) {
        const n=arena.defenders[0]?.number;
        if(n && !allowed.has(n)) {const removed=world.garrisons[province].soldiers.pop();if(removed)allowed.delete(removed.number);world.garrisons[province].soldiers.unshift({number:n,kind:arena.defenders[0].kind||(arena.defenders[0].elite?"elite":"soldier"),elite:!!arena.defenders[0].elite});allowed.add(n);changed=true;}
      }
      const filtered=arena.defenders.filter(e=>e.uid || allowed.has(e.number));
      if(filtered.length!==arena.defenders.length) {arena.defenders=filtered;arenaChanged=true;}
      for(const soldier of world.garrisons[province].soldiers) if(!arena.defenders.some(e=>!e.uid && e.number===soldier.number)) {arena.defenders.push({...soldier});arenaChanged=true;}
    }
    if (arena?.state) arena.state=hydrateGameState(arena.state);
    if (runtime?.state) {
      if (!arena?.state || arena.state.roomId!==runtime.state.roomId || arena.state.version>runtime.state.version) fail("Trận chiến đã thay đổi, hãy kết nối lại.");
      arena.state=hydrateGameState(structuredClone(runtime.state));arenaChanged=true;
    }
    // Migrate a previously independent fight into the province queue, retaining wounds.
    if (player.battle?.state && player.battle.province===province && arena) {
      const old=player.battle, actor=old.state.players.find(p=>p.seat===1);
      const entry={uid,pid:id,name:String(user.name||"Người chơi").slice(0,40),heroId:old.heroId,heroLevel:profileHeroLevel(user,old.heroId),kills:0,side:player.side};
      rememberEntry(entry,actor,player);
      // Preserve monotonic counters when replacing an old independent room.
      arena.version=Math.max(arena.version||0,old.state.version||0);
      arena.actionSeq=Math.max(arena.actionSeq||0,old.state.actionSeq||0);
      if(arena.state) {
        arena.state.version=Math.max(arena.state.version,arena.version+1);
        arena.state.actionSeq=Math.max(arena.state.actionSeq,arena.actionSeq);
      }
      if(!arena.state && !arena.attackers.length) {
        const index=arena.defenders.findIndex(e=>!e.uid && e.number===old.soldierNumber);
        if(index>=0) {
          const [defender]=arena.defenders.splice(index,1);
          defender.carry=old.state.players.find(p=>p.seat===2);defender.loaded=true;
          arena.defenders.unshift(defender);
        }
      }
      if(actor?.hp>0 && player.assault && !arena.attackers.some(e=>e.uid===uid)) {entry.carry=actor;arena.attackers.push(entry);player.queueProvince=province;}
      player.battle=null;playerChanged=arenaChanged=true;
    }
    const entries=()=>arena ? [...arena.attackers,...arena.defenders].filter(e=>e.uid) : [];
    async function settle() {
      if (!arena?.state) return;
      const state=arena.state;
      for (const [index,entry] of [arena.attackers[0],arena.defenders[0]].entries()) if(entry?.uid) rememberEntry(entry,state.players.find(p=>p.seat===index+1),await getPerson(entry));
      if(state.status!=="FINISHED") return;
      const winnerSeat=state.winningTeamId==="attacker" ? 1 : 2;
      const winner=winnerSeat===1 ? arena.attackers[0] : arena.defenders[0];
      const loser=winnerSeat===1 ? arena.defenders.shift() : arena.attackers.shift();
      const victim=state.players.find(p=>p.seat===(winnerSeat===1?2:1));
      const wonActor=state.players.find(p=>p.seat===winnerSeat);
      drawCards(state,winnerSeat,3);winner.carry=wonActor;
      if(winner.uid && victim?.isAlive===false && !state.campaignForfeit && (state.matchStatsBySeat?.[winnerSeat]?.kills || 0) > 0) {
        winner.kills=(winner.kills||0)+1;
        const person=await getPerson(winner);
        const wallet=wallets.get(winner.uid) || await tx.get("guild_members",winner.uid) || {name:winner.name,silver:0,shards:{},bossPoints:0};
        const traits=factionTraits(winner.side);
        const silver=Math.round((loser.uid?125:50)*traits.silverFactor), renown=Math.round((loser.uid?108:47)*traits.renownFactor);
        wallet.silver=(wallet.silver||0)+silver;
        person.renownTotal=(person.renownTotal||0)+renown;
        person.lastCampaignReward={id:state.roomId,silver,renown,at:now};{const d=dailyOf(person,now);d.progress.win=(d.progress.win||0)+1; person.campaignStats=person.campaignStats||{}; person.campaignStats.wins=(person.campaignStats.wins||0)+1; person.campaignStats.battles=(person.campaignStats.battles||0)+1;} addSeasonContribution(person, world.seasonIndex, loser.uid ? 108 : npcWinContribution(person, now));
        const board=await renownBoard(tx,now);
        const prior=board.entries[winner.uid];
        board.entries[winner.uid]={uid:winner.uid,pid:winner.pid,name:winner.name,points:(prior?.points||0)+renown,scoredAt:now};
        if(![wallet.silver,person.renownTotal,board.entries[winner.uid].points].every(Number.isSafeInteger))throw Error("Thưởng chiến dịch không hợp lệ.");
        await tx.put("guilds",RENOWN_ID,board);
        await tx.put("guild_members",winner.uid,wallet);wallets.set(winner.uid,wallet);
      }
      if(!state.campaignForfeit) {
        for(const [entry,seat,won] of [[winner,winnerSeat,true],[loser,winnerSeat===1?2:1,false]]) { if(!won && entry.uid){const lp=await getPerson(entry); lp.campaignStats=lp.campaignStats||{}; lp.campaignStats.battles=(lp.campaignStats.battles||0)+1;}
          if(!entry?.uid) continue;
          const person=await getPerson(entry);
          try{ await meritAction(db,{ $id: entry.uid },{action:"merit_match",matchId:"campaign:"+province+":"+seat+":"+(state.matchId||state.id||province),won,kind:(winner.uid&&loser.uid)?"pvp":"npc"}); }catch{}
          try{ await checkinAction(db,{ $id: entry.uid },{action:"quest_progress",matchId:state.matchId?"campaign:"+state.matchId+":"+seat:"",won,pvpReal:!!(winner.uid&&loser.uid)},now); }catch{}
          const granted=grantAttrShards(person,attrShardDrops({won,defending:seat===2,stats:state.matchStatsBySeat?.[seat],focus:person.attrFocus?.key||""}),now);
          if(Object.keys(granted).length) person.lastAttrShards={id:state.roomId,shards:granted,at:now};
        }
      }
      if(loser?.uid) {
        const person=await getPerson(loser);person.queueProvince=null;person.lastBattle={province,won:false,at:now};
        if (!state.campaignForfeit) {
          person.defeat={province,role:winnerSeat===1?"defend":"attack",roomId:state.roomId,at:now};
          returnToCapital(person);
        }
      }
      else if(loser) {const g=world.garrisons[province];g.soldiers=g.soldiers.filter(s=>s.number!==loser.number);if(g.soldiers.length===garrisonCap(provinceLevelOf(world,province).level,province,world.owners[province])-1)g.lastRegenAt=now;changed=true;}
      for(const [entry,seat] of [[winner,winnerSeat],[loser,winnerSeat===1?2:1]]) {
        if(!entry?.uid) continue;
        const doc=wallets.get(entry.uid)||await tx.get("guild_members",entry.uid)||{name:entry.name,silver:0,shards:{},bossPoints:0};
        recordMatchHistory(doc,buildMatchHistoryEntry({matchId:state.roomId,mode:"campaign_1v1",seat,state,
          result:{winningSeats:[winnerSeat],isWinner:seat===winnerSeat,statsBySeat:state.result?.statsBySeat||{},finishedAt:now},
          abandoned:!!state.campaignForfeit&&seat!==winnerSeat,at:now}));
        await tx.put("guild_members",entry.uid,doc);wallets.set(entry.uid,doc);
        if(entry.uid===uid&&member)Object.assign(member,doc);
      }
      arena.foughtUids=[...new Set([...(arena.foughtUids||[]),winner.uid,loser?.uid].filter(Boolean))];
      if(winnerSeat===1 && !arena.defenders.length)captureSide=winner.side;
      const winningQueue=winnerSeat===1?arena.attackers:arena.defenders;
      if(winningQueue.slice(1).some(e=>e.uid)) {winningQueue.shift();queueBehindHumans(winningQueue,winner);}
      arena.version=state.version;arena.actionSeq=state.actionSeq;arena.lastBattle={roomId:state.roomId,winnerSeat,at:now};arena.state=null;arenaChanged=true;

    }
    await settle();
    let purgedHidden = false;
    // Quét hàng chờ cũ: tướng chưa xong (cờ ẩn) xếp hàng từ trước bị gỡ mọi đường.
    if (arena) {
      for (const side of ["attackers","defenders"]) {
        const before = arena[side].length;
        arena[side] = arena[side].filter((e, i) => !e.uid || isHeroAvailableInMode(e.heroId, "campaign_1v1")
          || (arena.state && arena.state.status !== "FINISHED" && i === 0));
        if (arena[side].length !== before) { arenaChanged = true; purgedHidden = true; }
      }
      if (player.queueProvince === province && !entries().some(e => e.uid === uid)) {
        player.queueProvince = null; player.selectedHeroId = null; playerChanged = true;
      }
      if (arena.state && arena.state.status !== "FINISHED") {
        const heads = [arena.attackers[0], arena.defenders[0]];
        const hidden = heads.map(e => !!(e?.uid && !isHeroAvailableInMode(e.heroId, "campaign_1v1")));
        if (hidden[0] && hidden[1]) {
          // Hai đầu cùng tướng ẩn: gỡ cả hai, không bên nào thắng, không trận mới rollback.
          arena.attackers.shift(); arena.defenders.shift(); arena.state = null; arenaChanged = true; purgedHidden = true;
          if (player.queueProvince === province && !entries().some(e => e.uid === uid)) {
            player.queueProvince = null; player.selectedHeroId = null; playerChanged = true;
          }
        } else {
        const headHidden = hidden.findIndex(Boolean);
        if (headHidden >= 0) {
          arena.state.campaignForfeit = true; arena.state.status = "FINISHED";
          arena.state.winningTeamId = headHidden === 0 ? "garrison" : "attacker";
          await settle(); arenaChanged = true; purgedHidden = true;
        }
        }
      }
    }
    if(input.action==="campaign_join") {
      const side=input.side;
      if(!Object.hasOwn(SIDES,side)||player.side)fail("Đã chọn phe hoặc phe không hợp lệ.");
      const counts=Object.keys(SIDES).map(key=>world.sides[key]||0);
      if(!player.factionBonusClaimed) {
        const nodeCounts=Object.keys(SIDES).map(key=>Object.values(historicalOwners()).filter(o=>o===key).length);
        const landDeficit=Math.max(...nodeCounts)-Object.values(historicalOwners()).filter(o=>o===side).length;
        const leastPopulated=(world.sides[side]||0)<=Math.min(...counts) && (world.sides[side]||0)<Math.max(...counts);
        const notMostPopulated=(world.sides[side]||0)<Math.max(...counts) || Math.max(...counts)===0;
        bonus=Math.min(3000,(leastPopulated?3000:0)+(notMostPopulated?landDeficit*250:0)); player.pendingFactionBonus=bonus; bonus=0;
      }
      player.attributes=baseAttributes(player);player.joinedAt=player.joinedAt||now; player.side=side;player.province=SIDES[side];world.players[player.province]=(world.players[player.province]||0)+1;world.sides[side]=(world.sides[side]||0)+1;changed=playerChanged=true;
    } else if(input.action==="campaign_claim_starter") {
      if (!player.side) fail("Hãy chọn phe trước khi nhận quà tân thủ.");
      if (player.starterGiftClaimed && !player.starterStages) fail("Đã nhận quà tân thủ rồi.");
      player.starterStages||={}; const stage=input.stage===undefined?1:Number(input.stage); if(![1,2,3].includes(stage)) fail("Đợt quà không hợp lệ.");
      if(player.starterStages[stage]) fail("Đợt quà này đã nhận rồi.");
      const stats=player.campaignStats||{};
      if(stage===2 && !((stats.battles||0)>=3 && (stats.wins||0)>=1)) fail("Cần hoàn thành 3 trận Chiến Dịch và thắng ít nhất 1 trận.");
      if(!player.joinedAt) player.joinedAt=Date.parse(user.$createdAt||"")||now;
      if(stage===3 && !(now-(player.joinedAt||now)>=7*86400000 && (stats.quests||0)>=5)) fail("Cần an cư 7 ngày và hoàn thành 5 nhiệm vụ Chiến Dịch.");
      if(![1,2,3].includes(stage)) fail("Đợt quà không hợp lệ.");
      const silver=[0,2000,3000,5000][stage]+(stage===3?Math.min(3000,player.pendingFactionBonus||0):0);
      const wallet=member||{name:String(user.name||"").slice(0,40),silver:0,shards:{},bossPoints:0};
      wallet.silver=(wallet.silver||0)+silver; await tx.put("guild_members",uid,wallet);
      if(stage===1) player.foodKg=(player.foodKg||0)+500;
      if(stage===3){player.pendingFactionBonus=0;player.factionBonusClaimed=true;}
      player.starterStages[stage]=now; if(Object.keys(player.starterStages).length>=3)player.starterGiftClaimed=true;
      starterGranted=playerChanged=true; bonus=silver;
    } else if(input.action==="campaign_attr_focus") {
      const key=input.attr;
      if(!ATTR_KEYS.includes(key))fail("Thuộc tính định hướng không hợp lệ.");
      const focus=ensureAttrFocusDay(player,now);
      if(focus.key!==key){
        if(focus.changedDay===focus.day)fail("Hôm nay đã đổi định hướng tu luyện rồi, mai đổi tiếp nhé.");
        focus.key=key;focus.changedDay=focus.day;focus.gainedToday=0;playerChanged=true;
      }
    } else if(input.action==="campaign_attr_upgrade") {
      const key=input.attr;
      if(!ATTR_KEYS.includes(key))fail("Thuộc tính không hợp lệ.");
      player.attrSkills=attrSkills(player);player.attrShards=attrShards(player);
      const receipt=typeof input.requestId==="string"?input.requestId.slice(0,80):"";
      player.attrReceipts=player.attrReceipts&&typeof player.attrReceipts==="object"?player.attrReceipts:{};
      if(!(receipt&&player.attrReceipts["upgrade:"+receipt])){
        const level=player.attrSkills[key];
        const cost=attrSkillCostFor(key,level), rice=attrSkillRiceCostFor(key,level);
        if(player.attrShards[key]<cost)fail("Chưa đủ mảnh để nâng cấp: cần "+cost+" mảnh.");
        if(!Number.isSafeInteger(player.foodKg)||player.foodKg<rice)fail("Chưa đủ lúa để nâng cấp: cần "+rice+" kg.");
        player.attrShards[key]-=cost;player.foodKg-=rice;player.attrSkills[key]=level+1;playerChanged=true;guildWorkDone=true;
        if([5,12,25,50].includes(level+1))justCrossedMilestone={attr:key,level:level+1};
        if(receipt){player.attrReceipts["upgrade:"+receipt]=now;const ks=Object.keys(player.attrReceipts);for(const k of ks.slice(0,Math.max(0,ks.length-100)))delete player.attrReceipts[k];}
      }
    } else if(input.action==="campaign_attr_convert") {
      const from=input.from,to=input.to;
      if(!ATTR_KEYS.includes(from)||!ATTR_KEYS.includes(to)||from===to)fail("Loại mảnh đổi không hợp lệ.");
      player.attrShards=attrShards(player);
      const focus=ensureAttrFocusDay(player,now);
      const receipt=typeof input.requestId==="string"?input.requestId.slice(0,80):"";
      player.attrReceipts=player.attrReceipts&&typeof player.attrReceipts==="object"?player.attrReceipts:{};
      if(!(receipt&&player.attrReceipts["convert:"+receipt])){
        const toFocus=focus.key===to;
        const cost=toFocus?ATTR_FOCUS_CONVERT_COST:ATTR_SHARD_CONVERT_COST;
        if(toFocus&&focus.convertedToday>=ATTR_FOCUS_CONVERT_DAILY_CAP)fail("Hôm nay đã đổi đủ "+ATTR_FOCUS_CONVERT_DAILY_CAP+" mảnh định hướng.");
        if(player.attrShards[from]<cost)fail("Cần "+cost+" mảnh để đổi lấy 1 mảnh khác.");
        player.attrShards[from]-=cost;player.attrShards[to]+=1;
        if(toFocus){focus.convertedToday++;focus.gainedToday++;}
        playerChanged=true;
        if(receipt){player.attrReceipts["convert:"+receipt]=now;const ks=Object.keys(player.attrReceipts);for(const k of ks.slice(0,Math.max(0,ks.length-100)))delete player.attrReceipts[k];}
      }
    } else if(input.action==="campaign_build_province") {
      const target=input.province;
      if(!validProvince(target))fail("Tỉnh không hợp lệ.");
      if(!player.side||player.travel||player.queueProvince)fail("Cần ở tại tỉnh và không giao chiến để xây dựng.");
      if(isStation(target))fail("Trạm là cứ điểm quân sự đồn 8 lính thường, không xây cấp như xứ/trấn.");
      if(player.province!==target)fail("Chỉ xây được xứ/trấn nơi bạn đang đóng quân.");
      if(world.owners[target]!==player.side)fail("Chỉ xây được xứ/trấn thuộc phe mình.");
      const amount=input.amount;
      if(!Number.isSafeInteger(amount)||amount<PROVINCE_BUILD_MIN||amount>PROVINCE_BUILD_MAX)fail("Mỗi lần xây dùng từ "+PROVINCE_BUILD_MIN+" đến "+PROVINCE_BUILD_MAX+" Mộc Liệu.");
      const current=provinceLevelOf(world,target);
      if(current.level>=10)fail("Tỉnh đã đạt cấp tối đa Lv10.");
      if(!Number.isSafeInteger(player.timber)||player.timber<amount)fail("Chưa đủ Mộc Liệu: đang có "+(Number.isSafeInteger(player.timber)?player.timber:0)+", cần "+amount+".");
      player.timber-=amount;
      let {level,progress}=current;
      const dayKey=new Date(now+7*3600000).toISOString().slice(0,10);
      world.provinceBuildDay||={};
      if(world.provinceBuildDay[target]?.day!==dayKey)world.provinceBuildDay[target]={day:dayKey,amount:0};
      const usedToday=world.provinceBuildDay[target].amount;
      const fullPart=Math.max(0,Math.min(amount,2000-usedToday));
      const effective=fullPart+(amount-fullPart)*0.25;
      world.provinceBuildDay[target].amount+=amount;
      const fromLevel=level;
      let remaining=effective, gain=0, leveled=false;
      while(remaining>0&&level<10){
        const needWood=(1000-progress)/1000*provinceLevelCost(level)/factionTraits(player.side).buildFactor;
        const use=Math.min(remaining,needWood);
        const segGain=provinceBuildGain(level,use,player.side);
        gain+=segGain; progress+=segGain; remaining-=use;
        if(progress>=999.999){level+=1;progress=0;leveled=true;} else break;
      }
      if(level>=10)progress=0;
      const refundWood=remaining>0&&effective>0?Math.floor(remaining*amount/effective):0;
      player.timber+=refundWood;
      const net=amount-refundWood;
      world.provinceBuildDay[target].amount-=refundWood;
      {
        if(player.buildContribDay?.day!==dayKey)player.buildContribDay={day:dayKey,points:0};
        const pts=Math.min(net/20, Math.max(0,40-player.buildContribDay.points));
        player.buildContribDay.points+=pts; addSeasonContribution(player, world.seasonIndex, pts); }
      world.provinceBuildLedger||={};
      (world.provinceBuildLedger[target]||=[]).push({uid,amount:net,effective,fromLevel,toLevel:level,at:now});
      world.provinceBuildLedger[target]=world.provinceBuildLedger[target].slice(-500);
      world.provinceLevels[target]={level,progress,permille:true};
      if(leveled){
        // Trần lính tăng 2 mỗi cấp: bổ sung ngay 2 lính vào chỗ mới.
        const garrison=world.garrisons[target];
        while(garrison.soldiers.length<garrisonCap(level,target,world.owners[target])&&garrison.soldiers.length<garrisonCap(level-1,target,world.owners[target])+2)
          garrison.soldiers.push(makeSoldier(garrison.nextNumber++,level,random,world.owners[target],target,shareOf(world.owners[target])));
      }
      if(leveled&&(level===5||level===8)){
        // Chạm mốc mở lính mới: thăng ngay vài lính đồn trú để thấy hiệu quả.
        const kind=level===8?"dai":"pho", quota=level===8?1:2;
        let promoted=0;
        for(const soldier of world.garrisons[target].soldiers){
          if(promoted>=quota)break;
          if(!soldier.kind||soldier.kind==="soldier"||soldier.kind==="elite"){soldier.kind=kind;soldier.elite=false;promoted++;}
        }
      }
      {const d=dailyOf(player,now);d.progress.build=(d.progress.build||0)+net;}guildWorkDone=true;player.lastProvinceBuild={province:target,level,progress:progress/10,progressPermille:progress,gainPermille:gain,amount:net,leveled,at:now};
      changed=playerChanged=true;
    } else if(input.action==="campaign_claim_daily") {
      const quest=DAILY_QUESTS.find(q=>q.id===input.questId);
      if(!quest)fail("Nhiệm vụ không hợp lệ.");
      const daily=dailyOf(player,now);
      if(daily.claimed.includes(quest.id))fail("Đã nhận thưởng nhiệm vụ này hôm nay.");
      {const _p=daily.progress[quest.id]; if(!(typeof _p==="number"&&Number.isSafeInteger(_p)&&_p>=quest.target&&_p<=quest.target+100))fail("Chưa hoàn thành nhiệm vụ.");}
      daily.claimed.push(quest.id); const _n=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?Math.floor(x):0;}; // tiến độ/thưởng Chiến Dịch không nối chuỗi
      player.campaignStats=(player.campaignStats&&typeof player.campaignStats==="object"&&!Array.isArray(player.campaignStats))?player.campaignStats:{}; player.campaignStats.quests=_n(player.campaignStats.quests)+1;
      player.foodKg=_n(player.foodKg)+(quest.reward.foodKg||0);
      player.timber=_n(player.timber)+(quest.reward.timber||0);
      {const wallet=member||{name:String(user.name||"").slice(0,40),silver:0,shards:{},bossPoints:0};
        const _clean=v=>{const n=Number(v);return Number.isFinite(n)&&n>0?Math.floor(n):0;};
        wallet.silver=_clean(wallet.silver)+(quest.reward.silver||0);
        const _bd=new Date(now+7*3600000).toISOString().slice(0,10);
        if(!wallet.expBonusDay||typeof wallet.expBonusDay!=="object"||Array.isArray(wallet.expBonusDay))wallet.expBonusDay={};
        const _used=Math.min(30,_clean(wallet.expBonusDay[_bd]));
        const _eb=Math.max(0,Math.min(2,30-_used));
        wallet.expBonusDay[_bd]=_used+_eb; wallet.accountExp=_clean(wallet.accountExp)+_eb;recordGuildTaskEvent(wallet,"estate_campaign",now);await tx.put("guild_members",uid,wallet);wallets.set(uid,wallet);}
      guildWorkDone=true;addSeasonContribution(player, world.seasonIndex, 10); player.lastDailyClaim={questId:quest.id,reward:quest.reward,at:now};playerChanged=true;
    } else if(input.action==="campaign_claim_season") {
      if(!player.side)fail("Hãy chọn phe trước.");
      // Claim mặc định (không chỉ định mùa): chọn mùa archive cũ nhất chưa claim
      // mà đóng góp đủ 100, để hoạt động xen giữa mùa mới không làm mất thưởng mùa cũ.
      player.seasonClaimed=player.seasonClaimed||{};
      const archive=Object.values(world.seasonArchive||{}).sort((a,b)=>a.index-b.index);
      const season=(input.seasonIndex!==undefined ? world.seasonArchive?.[input.seasonIndex]
        : archive.find(a=>!player.seasonClaimed[a.index] && seasonContributionOf(player,a.index)>=100
            && !(player.joinedAt && a.closedAt && player.joinedAt>a.closedAt)))
        || (input.seasonIndex!==undefined ? null : world.lastSeason);
      if(!season)fail("Chưa có mùa nào chốt.");
      if(player.seasonClaimed[season.index])fail("Đã nhận thưởng mùa này.");
      if(player.joinedAt && season.closedAt && player.joinedAt>season.closedAt)fail("Gia nhập sau chốt không nhận thưởng mùa cũ.");
      const rank=1+Object.values(season.scores||{}).filter(v=>v>(season.scores[player.side]||0)).length; // hòa đồng hạng
      const contribution=seasonContributionOf(player, season.index); if(!player.joinedAt)player.joinedAt=now;
      if(contribution<100)fail("Đóng góp mùa dưới 100 không nhận thưởng.");
      const F=Math.min(1,contribution/1000);
      const base=seasonRewards(rank);
      const reward={silver:Math.floor(base.silver*F),foodKg:Math.floor(base.foodKg*F),timber:Math.floor(base.timber*F)};
      player.seasonClaimedIndex=season.index; player.seasonClaimed[season.index]=now; player.seasonMigrated=true;
      player.foodKg=(player.foodKg||0)+reward.foodKg;player.timber=(player.timber||0)+reward.timber;
      const wallet=member||{name:String(user.name||"").slice(0,40),silver:0,shards:{},bossPoints:0};
      wallet.silver=(wallet.silver||0)+reward.silver;await tx.put("guild_members",uid,wallet);wallets.set(uid,wallet);
      player.lastSeasonClaim={index:season.index,rank,reward,at:now};playerChanged=true;
    } else if(input.action==="campaign_market_trade") { fail("Chợ cũ đã đóng, hãy dùng chợ cung cầu."); } else if(false) {
      const prices=marketPrices(now), amount=input.amount;
      if(!Number.isSafeInteger(amount)||amount<10||amount>5000)fail("Mỗi lần giao dịch từ 10 đến 5.000 đơn vị.");
      const wallet=member||{name:String(user.name||"").slice(0,40),silver:0,shards:{},bossPoints:0};
      if(input.sell==="rice"||input.sell==="timber"){
        const key=input.sell==="rice"?"foodKg":"timber", price=input.sell==="rice"?prices.ricePer100:prices.timberPer100;
        if(!Number.isSafeInteger(player[key])||player[key]<amount)fail("Không đủ hàng để bán.");
        const silver=Math.floor(amount*price/100); if(silver<1)fail("Số lượng quá nhỏ.");
        player[key]-=amount;wallet.silver=(wallet.silver||0)+silver;
        player.lastMarketTrade={sell:input.sell,amount,silver,at:now};
      } else if(input.buy==="rice"||input.buy==="timber"){
        const key=input.buy==="rice"?"foodKg":"timber", price=input.buy==="rice"?prices.ricePer100:prices.timberPer100;
        const silver=Math.ceil(amount*price/100);
        if(!Number.isSafeInteger(wallet.silver)||wallet.silver<silver)fail("Không đủ Bạc: cần "+silver+".");
        wallet.silver-=silver;player[key]=(player[key]||0)+amount;
        player.lastMarketTrade={buy:input.buy,amount,silver,at:now};
      } else fail("Giao dịch không hợp lệ.");
      await tx.put("guild_members",uid,wallet);wallets.set(uid,wallet);playerChanged=true;
    } else if(input.action==="campaign_watch") {
      // Choosing to spectate acknowledges the defeat, without healing the fallen hero.
      if (player.defeat) {delete player.defeat;playerChanged=true;}
    } else if(input.action==="campaign_move") {
      const target=input.target;
      if(!player.side||player.travel||player.assault||player.queueProvince)fail("Cần hoàn tất giao chiến hoặc rút quân trước khi hành quân.");
      if(!validProvince(target)||target===player.province)fail("Điểm đến không hợp lệ.");
      const occupation=world.owners[target]!==player.side;
      if(occupation&&!canOccupy(world,player.side,target))fail("Chỉ có thể tiến đánh trong hai tỉnh tiếp giáp đất phe mình.");
      if(Object.keys(world.moves).length>=50)fail("Đường hành quân đang quá tải, thử lại sau.");
      const traits=factionTraits(player.side);
      const seconds = Math.max(1, Math.ceil(travelSeconds(player.province,target)*traits.travelFactor));
      const foodCost = Math.max(1, Math.ceil(travelSeconds(player.province,target)*traits.riceFactor));
      if (!Number.isSafeInteger(player.foodKg) || player.foodKg < foodCost) fail("Không đủ lương thảo: cần " + foodCost + " kg cho chuyến đi.");
      player.foodKg -= foodCost;
      delete player.defeat;
      const trip={origin:player.province,target,side:player.side,occupation,departAt:now,arriveAt:now+seconds*1000,foodCost};
      {const d=dailyOf(player,now);d.progress.move=(d.progress.move||0)+1;}guildWorkDone=true;world.players[player.province]=Math.max(0,(world.players[player.province]||0)-1);world.moves[uid]=trip;player.travel=trip;changed=playerChanged=true;
    } else if(input.action==="campaign_heal") {
      if(player.queueProvince)fail("Không thể mua hồi máu khi đang giao chiến hoặc xếp hàng.");
      const heroId=(typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN),amount=input.amount; if(!isHeroAvailableInMode(heroId,"campaign_1v1"))fail("Tướng này chưa có trong Chiến Dịch.");
      const _ownedHeal=new Set([...(Array.isArray(member?.ownedHeroes)?member.ownedHeroes.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN):[]),...freeWeeklyHeroIds()]);
      const _adminHeal=(user?.labels||[]).some(l=>String(l).toLowerCase()==="admin")||(["vdthanh221@gmail.com","vdthanh222@gmail.com","vdthanh223@gmail.com","vdthanh224@gmail.com"].includes(String(user?.email||"").toLowerCase())&&user?.emailVerification===true);
      if(!_adminHeal&&!_ownedHeal.has(heroId))fail("Chưa sở hữu tướng này và không thuộc tướng free tuần."); // heal kiểm owned+free
      const health=campaignHeroHealth(heroId,player.heroes?.[heroId],campaignAttributes(player));
      if(!Number.isSafeInteger(amount)||amount<1||amount>health.healthyHp-health.hp)fail("Số máu hồi không hợp lệ.");
      if(!Number.isSafeInteger(player.foodKg)||player.foodKg<amount*100)fail("Không đủ lương thảo: cần 100 kg cho mỗi máu.");
      if(typeof input.requestId!=="string"||!/^[a-zA-Z0-9_-]{8,64}$/.test(input.requestId))fail("Thiếu mã giao dịch hồi phục.");
      if((player.healReceipts||[]).includes(input.requestId))fail("Giao dịch hồi phục đã được xử lý.");
      player.foodKg-=amount*100;player.heroes||={};player.heroes[heroId]={...health,hp:health.hp+amount};
      player.healReceipts=[...(player.healReceipts||[]).slice(-49),input.requestId];playerChanged=true;guildWorkDone=true;
    } else if(input.action==="campaign_begin") {
      if(!arena||player.travel||player.province!==province||!player.side)fail("Chưa đến tỉnh để giao chiến.");
      const defending=world.owners[province]===player.side;
      if(!defending&&(!(player.assault||player.defeat?.province===province)||!canOccupy(world,player.side,province)))fail("Không có cuộc chiếm đóng hợp lệ.");
      if(player.queueProvince && player.queueProvince!==province)fail("Bạn đã xếp hàng ở tỉnh khác.");
      const prior=entries().find(e=>e.uid===uid);
      if(!prior) {
        if(entries().length>=100)fail("Hàng chờ đã đầy, thử lại sau.");
        const heroId=(typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN); if(!Number.isInteger(heroId)||heroId<1||heroId>MAX_HERO_ID||!isHeroAvailableInMode(heroId,"campaign_1v1"))fail("Tướng xuất chinh không hợp lệ hoặc chưa có trong Chiến Dịch."); const _owned=new Set([...(Array.isArray(member?.ownedHeroes)?member.ownedHeroes.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN):[]),...freeWeeklyHeroIds()]);
        const _admin=(user?.labels||[]).some(l=>String(l).toLowerCase()==="admin")||(["vdthanh221@gmail.com","vdthanh222@gmail.com","vdthanh223@gmail.com","vdthanh224@gmail.com"].includes(String(user?.email||"").toLowerCase())&&user?.emailVerification===true);
        if(!_admin&&!_owned.has(heroId))fail("Chưa sở hữu tướng này và không thuộc tướng free tuần."); const health=campaignHeroHealth(heroId,player.heroes?.[heroId],campaignAttributes(player));
        if(health.hp<=0)fail("Tướng đã gục. Hãy hồi phục hoặc chọn tướng khác.");
        const entry={uid,pid:id,name:String(user.name||"Người chơi").slice(0,40),heroId,heroLevel:profileHeroLevel(user,heroId),health,kills:0,side:player.side,attributes:campaignAttributes(player)};
        if(defending) {
          if(player.defeat) queueBehindHumans(arena.defenders,entry,!!arena.state);
          else insertDefender(arena.defenders,entry);
        } else arena.attackers.push(entry);
        delete player.defeat;
        player.queueProvince=province;player.selectedHeroId=heroId;playerChanged=arenaChanged=true;guildWorkDone=true;
      }
    } else if(input.action==="campaign_act") {
      const seat=campaignSeat(arena,uid);
      if(!seat && !purgedHidden)fail("Bạn đang chờ hoặc xem trận, không thể điều khiển.");
      // Vừa quét tướng ẩn/forfeit trong cùng lượt: không fail để tránh rollback, trả view đã lưu.
      if(seat && arena.state && arena.state.status !== "FINISHED") { applyBattleAction(arena.state,input,seat); }
      arenaChanged=true;
    } else if(input.action==="campaign_retreat") {
      if(!player.assault&&!player.queueProvince&&!player.defeat)fail("Không có cuộc giao chiến để rút quân.");
      const seat=campaignSeat(arena,uid);
      if(seat) {
        // Leaving concedes this fight, but preserves the hero's actual wounds.
        arena.state.campaignForfeit=true;arena.state.status="FINISHED";arena.state.winningTeamId=seat===1?"garrison":"attacker";await settle();
      }
      if(arena) {arena.attackers=arena.attackers.filter(e=>e.uid!==uid);arena.defenders=arena.defenders.filter(e=>e.uid!==uid);arenaChanged=true;}
      player.queueProvince=null;
      delete player.defeat;
      if(player.assault) {world.players[player.province]=Math.max(0,(world.players[player.province]||0)-1);player.province=player.assault.origin;world.players[player.province]=(world.players[player.province]||0)+1;player.assault=null;changed=true;}
      playerChanged=true;
    }
    if(arena) {
      if(!runtime && arena.state && (input.action==="campaign_act"||input.activeBattle)) {tickGameState(arena.state,arena.state.players.filter(p=>!p.isAI).map(p=>p.seat));arenaChanged=true;}
      await settle();
      if(!arena.defenders.length && arena.attackers.length && !(world.captureGrace?.[province]>now && world.owners[province] && world.owners[province]!==arena.attackers[0].side)) {
        const side=captureSide || arena.attackers[0].side;
        const prevOwner=world.owners[province]||"";
        const fought=(arena.foughtUids||[]).length>0;
        world.owners[province]=side;
        world.captureGrace||={}; world.captureGrace[province]=now+30*60000;
        const flipFast=world.lastCaptureAt?.[province] && now-world.lastCaptureAt[province]<2*3600000;
        world.lastCaptureAt||={}; world.lastCaptureAt[province]=now;
        { const g=world.garrisons[province]; const minG=isStation(province)?3:5;
          if(g) while(g.soldiers.length<minG) g.soldiers.push(makeSoldier(g.nextNumber++,provinceLevelOf(world,province).level,random,side,province,shareOf(side))); }
        world.events.push({at:now,type:"capture",province,from:prevOwner,to:side});world.events=world.events.slice(-100);
        const fighters=arena.attackers.filter(e=>e.side===side&&e.uid&&(arena.foughtUids||[]).includes(e.uid));
        const recipients=fighters.length?fighters:arena.attackers.filter(e=>e.side===side&&e.uid).slice(0,1);
        const pool=(fought?100:20)*(flipFast?0.25:1);
        for(const entry of recipients){const person=await getPerson(entry);if(person){const d=dailyOf(person,now);d.progress.capture=(d.progress.capture||0)+1;
          if(prevOwner!==side){ const dayKey=new Date(now+7*3600000).toISOString().slice(0,10);
            if(person.captureDay?.day!==dayKey)person.captureDay={day:dayKey,points:0,byProvince:{}};
            const nth=person.captureDay.byProvince[province]||0;
            const factor=nth===0?1:nth===1?0.5:nth===2?0.25:0;
            const pts=Math.min(pool/recipients.length*factor,Math.max(0,100-person.captureDay.points));
            person.captureDay.points+=pts; person.captureDay.byProvince[province]=nth+1;
            if(pts>0)addSeasonContribution(person, world.seasonIndex, pts); }}}
        arena.foughtUids=[];
        const allies=arena.attackers.filter(e=>e.side===side);
        arena.attackers=arena.attackers.filter(e=>e.side!==side);
        if(arena.attackers.length) {
          arena.defenders=allies;
          for(const entry of allies) {const person=await getPerson(entry);person.assault=null;}
        } else for(const entry of allies) {const person=await getPerson(entry);person.assault=null;person.queueProvince=null;person.lastBattle={province,won:true,at:now};}
        arenaChanged=changed=true;
      }
      if(!arena.attackers.length && arena.foughtUids?.length) {arena.foughtUids=[];arenaChanged=true;}
      if(!arena.state && arena.attackers.length && arena.defenders.length) {await startArena(tx,arena,now,random);arenaChanged=true;}
      if(arena.state) for(const [i,entry] of [arena.attackers[0],arena.defenders[0]].entries()) if(entry?.uid) rememberEntry(entry,arena.state.players.find(p=>p.seat===i+1),await getPerson(entry));
      const burning=!!arena.state;
      if(!!world.battles[province]!==burning) {world.battles[province]=burning;changed=true;}
      if(arenaChanged)await tx.put("guilds",arenaKey(province),arena);
    }
    if(player.assault&&world.owners[player.assault.target]===player.side&&!player.queueProvince) {player.assault=null;playerChanged=true;}
    if(seenStale)playerChanged=true;
    // Việc Chiến Dịch thật (xây/hành quân/hồi quân/bắt đầu trận/nâng thuộc tính/nhiệm vụ ngày CD)
    // tính cho nhiệm vụ estate_campaign, không chỉ thu hoạch Dinh Thự.
    // Chỉ việc mới thật (guildWorkDone) mới tính; replay biên lai cũ/seenStale không tính.
    if(member && guildWorkDone) {
      recordGuildTaskEvent(member,"estate_campaign",now);
      await tx.put("guild_members",uid,member); wallets.set(uid,member);
    }
    if(changed)await tx.put("guilds",WORLD_ID,world);
    for(const [personUid,person] of people) if(person && (personUid!==uid ? arenaChanged : playerChanged||arenaChanged))await tx.put("guilds",await playerId(personUid),person);
    const reply=campaignArenaView(arena,uid,player,now);
    reply.sides=world.sides;
    {const scores=factionScores(world);
     // canClaimSeason khớp đúng logic claim mặc định: mùa archive cũ nhất chưa claim, đóng góp >=100.
     const claimable=player.side?Object.values(world.seasonArchive||{}).sort((a,b)=>a.index-b.index)
       .find(a=>!(player.seasonClaimed||{})[a.index]&&seasonContributionOf(player,a.index)>=100
         &&!(player.joinedAt&&a.closedAt&&player.joinedAt>a.closedAt)):null;
     reply.season={index:world.seasonIndex,endsAt:(world.seasonIndex+1)*SEASON_MS-7*3600000,goal:SEASON_GOAL,scores,standings:Object.keys(scores).sort((a,b)=>scores[b]-scores[a]),lastSeason:world.lastSeason||null,canClaimSeason:!!claimable,claimableSeasonIndex:claimable?claimable.index:null};}
    {const daily=dailyOf(player,now);reply.daily={day:daily.day,quests:DAILY_QUESTS.map(q=>({...q,progress:Math.min(q.target,daily.progress[q.id]||0),claimed:daily.claimed.includes(q.id)}))};}
    reply.market=marketPrices(now);reply.report=report;reply.bonus=bonus;reply.starterGranted=starterGranted;reply.attrTraining=attrTrainingView(player,now);if(attrRefunds)reply.attrRefunds=attrRefunds;reply.just_crossed_milestone=justCrossedMilestone;
    reply.provinces=Object.fromEntries(Object.keys(geography.centers).map(name=>{const pl=provinceLevelOf(world,name);return [name,{owner:world.owners[name]||"",soldiers:world.garrisons[name].soldiers.length,players:world.players[name]||0,neighbors:geography.neighbors[name],burning:!!world.battles[name],level:pl.level,progress:pl.progress/10,progressPermille:pl.progress,levelCost:provinceLevelCost(pl.level),garrisonCap:garrisonCap(pl.level,name,world.owners[name]),station:isStation(name)}];}));
    const wallet=bonus || starterGranted ? await tx.get("guild_members",uid) : wallets.get(uid);
    if(wallet) {reply.wallet={silver:wallet.silver,shards:wallet.shards||{}};reply.bossPoints=wallet.bossPoints||0;}
    return runtime ? {...reply,_arena:arena,_people:Object.fromEntries(people),_wallets:Object.fromEntries(wallets)} : reply;
  });
}
