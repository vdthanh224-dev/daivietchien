import { createDeck, createDeck150, createFullDeck104, isSlash, isDodge, isPeach, isWine, CARD_CATEGORIES, CARD_SUBTYPES } from './deck.js';
import { getHeroById, heroHasSkill, normalizeHeroId, isTwelveWarlords } from './heroes.js';
import { cardRequiresTarget, findEquipmentByRule, firstEquipmentHook, getCardRule } from './cardRegistry.js';
import { getModeRules, getModeSeatOrder, requireModeRules } from './modeRegistry.js';
import { BOSSES, GUILD_BOSSES, activeBoss, selectRelics, bossPhaseTwo, bossSlash } from "./bossRegistry.js";
import { WEEKLY_MUTATORS, getActiveWeeklyMutator, createBrawlDeck, prepareBrawlPlayers, beginBrawlTurn, brawlSlash } from "./weeklyBrawl.js";
import { aiCardKeepValue, aiEquipmentValue, buildAiTurnPlans, aiShouldCollectKhacBia, aiChooseRevealedCard, aiScrollValue } from "./aiPolicy.js";
import { STAT_FIELDS, createBounty, evaluateBounty, buildMatchRewards } from "./rewardRegistry.js";
import {cardTableTargets,putTableCard,tableCardResponse,settleTableCards} from './tableCards.js';

// Give every AI-controlled action the same deliberate thinking window.
export const AI_THINK_DELAY_MS = 2500;

export function masteryDisplay(player = {}) {
  const value = player.masteryTier;
  const masteryTier = Number.isInteger(value) ? Math.max(0, Math.min(10, value)) : 0;
  const frames = { mastery_jade: 5, mastery_gold_aura: 8, mastery_dragon: 10 };
  const frameId = typeof player.frameId === "string" && Object.hasOwn(frames, player.frameId) && masteryTier >= frames[player.frameId] ? player.frameId : "default";
  return { masteryTier, frameId };
}

export function normalizeHeroSkinId(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed || trimmed.toLowerCase() === "default") return "default";
  return /^[a-zA-Z0-9_-]{1,64}$/.test(trimmed) ? trimmed : "default";
}

// Cache bộ bài chuẩn để tra cứu subType theo ID
let _deckCache = null;
function getDeckCache() {
  if (!_deckCache) {
    _deckCache = {};
    // Include the 150-card catalog so persisted 8-player snapshots hydrate fully.
    for (const c of [...createFullDeck104(), ...createDeck150()]) {
      _deckCache[c.id] = c;
    }
  }
  return _deckCache;
}

/**
 * Tìm lá bài trong bộ bài chuẩn theo ID để lấy subType (dùng khi ID client/server không khớp)
 */
const WEEKLY_VARIANT_COLORS = Object.freeze({ vt1: "Đen", vt2: "Xanh Dương", vt3: "Cam" });

function findCardByIdInDeck(cardId) {
  if (!cardId) return null;
  const rawId = String(cardId);
  const cleanId = rawId.replace(/^EQUIPMENT:/i, '').split(':')[0];
  const card = getDeckCache()[rawId] || getDeckCache()[cleanId];
  if (card) {
    const suffix = rawId.slice(cleanId.length);
    if (/^:campaign:[12]:[0-9]+$/.test(suffix)) return { ...card, id: rawId };
    if (suffix === ":weekly") return { ...card, id: rawId };
    if (suffix.startsWith(":") && Object.prototype.hasOwnProperty.call(WEEKLY_VARIANT_COLORS, suffix.slice(1))) {
      return { ...card, id: rawId, suit: WEEKLY_VARIANT_COLORS[suffix.slice(1)] };
    }
  }
  return card || null;
}

function findCardByIdInState(state, cardId) {
  if (!state || !cardId) return null;
  const rawId = String(cardId);
  const ids = [rawId, rawId.replace(/^EQUIPMENT:/, "")];
  const zones = [
    state._deck,
    state._discard,
    state.harvestPool,
    ...(state.players || []).flatMap((player) => [player.hand, player.equipments, player.judgements])
  ];
  for (const zone of zones) {
    if (!Array.isArray(zone)) continue;
    const found = zone.find((card) => card && ids.includes(String(card.id)));
    if (found) return found;
  }
  return findCardByIdInDeck(rawId);
}

const LEGACY_TIDE_CARD_IDS = Object.freeze({
  D80_CN_H2_PhongHoa: "D80_CN_H2_ThuyTrieuRut",
  D80_CN_H3_PhongHoa: "D80_CN_H3_ThuyTrieuRut",
  D80_CN_DQ_PhongHoa: "D80_CN_DQ_ThuyTrieuRut",
  D150_CN_H2_PhongHoa: "D150_CN_H2_ThuyTrieuRut",
  D150_CN_H3_PhongHoa: "D150_CN_H3_ThuyTrieuRut",
  D150_CN_DQ_PhongHoa: "D150_CN_DQ_ThuyTrieuRut",
});

const LEGACY_WATER_SLASH_ID = /^D(?:80|150)_TL_[SC](?:[1-9]|1[0-3]|[JQKA])$/;
const LEGACY_FLOOD_CARD_ID = /^D(?:80|150)_TH_CA_SamSet$/;

function migrateLegacyWaterCard(card) {
  const legacyId = typeof card === "string" ? card : card?.id;
  const id = LEGACY_TIDE_CARD_IDS[legacyId] || legacyId;
  if (typeof card === "string") return id;
  if (!card || typeof card !== "object") return card;

  if (LEGACY_WATER_SLASH_ID.test(id)) {
    const { id: _legacyId, name: _legacyName, desc: _legacyDesc, category: _legacyCategory, subType: _legacySubType, ...preserved } = card;
    return {
      ...preserved,
      id,
      name: "Trảm - Thủy",
      category: CARD_CATEGORIES.BASIC,
      subType: CARD_SUBTYPES.ATTACK_WATER,
      desc: "Tấn công gây 1 sát thương thuộc tính Thủy"
    };
  }

  if (LEGACY_FLOOD_CARD_ID.test(id)) {
    const { id: _legacyId, name: _legacyName, desc: _legacyDesc, category: _legacyCategory, subType: _legacySubType, ...preserved } = card;
    return {
      ...preserved,
      id,
      name: "Đại Hồng Thủy",
      category: CARD_CATEGORIES.DELAYED_SCROLL,
      subType: CARD_SUBTYPES.DAI_HONG_THUY,
      desc: "Phán xét: Bài Đen từ 1 đến 6 chịu 3 sát thương Thủy, trượt chuyển người kế"
    };
  }

  if (id === legacyId) return card;

  const { id: _legacyId, name: _legacyName, desc: _legacyDesc, ...preserved } = card;
  return { ...preserved, id };
}

function hydrateCard(card) {
  const migratedCard = migrateLegacyWaterCard(card);
  const id = typeof migratedCard === "string" ? migratedCard : migratedCard?.id;
  const canonical = id ? findCardByIdInDeck(id) : null;
  if (canonical) {
    const supplied = typeof migratedCard === "object" ? migratedCard : {};
    const canonicalId = canonical.id;
    // Persisted partial cards must not erase canonical card fields with blanks.
    const populated = Object.fromEntries(Object.entries(supplied)
      .filter(([, value]) => value !== undefined && value !== null && value !== ""));
    // The ID is the canonical identity. Keep dynamic state fields supplied by
    // the client, but never let an old name/category/subtype turn a delayed
    // scroll into equipment (or a weapon into another card).
    return normalizeCardRank({
      ...canonical,
      ...populated,
      id: canonicalId,
      name: canonical.name,
      suit: canonical.suit,
      rank: canonical.rank,
      category: canonical.category,
      subType: canonical.subType,
      desc: canonical.desc,
      range: canonical.range,
      distMod: canonical.distMod
    });
  }
  if (migratedCard && typeof migratedCard === "object") return normalizeCardRank({ ...migratedCard });
  return null;
}

function normalizeCardRank(card) {
  if (!card || typeof card !== "object") return card;
  const raw = String(card.rank ?? "").trim().toUpperCase();
  const aliases = { A: 0, J: 8, Q: 8, K: 9 };
  let numeric = Object.prototype.hasOwnProperty.call(aliases, raw) ? aliases[raw] : Number(raw);
  if (Number.isFinite(numeric) && numeric > 10) numeric = numeric <= 13 ? mapLegacyRank(numeric) : 10;
  if (Number.isFinite(numeric)) return { ...card, rank: Math.max(0, Math.min(10, Math.trunc(numeric))) };
  return card;
}

function mapLegacyRank(rank) {
  const numeric = Number(rank);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(9, Math.round((numeric - 1) * 9 / 12)));
}

function getCardName(card) {
  if (!card || typeof card !== "object") return "";
  if (card.waterWeaponConvert) return "Trảm Thủy";
  // Card IDs are canonical across clients. A persisted or networked card can
  // still carry an old generic name, so resolve the deck definition first.
  const canonical = findCardByIdInDeck(card.id);
  if (canonical?.name) return canonical.name;
  if (typeof card.name === "string" && card.name.trim()) return card.name;
  return "";
}

function hydrateCardList(cards) {
  return Array.isArray(cards) ? cards.map(hydrateCard).filter(Boolean) : [];
}

function isTeamOneSeat(seat) {
  // A-B-B-A fallback when no explicit teamId is present.
  return Number(seat) === 1 || Number(seat) === 4;
}

function areTeammates(leftSeat, rightSeat) {
  return isTeamOneSeat(leftSeat) === isTeamOneSeat(rightSeat);
}

function areTeammatesInState(state, leftSeat, rightSeat) {
  const left = state?.players?.find((player) => player.seat === Number(leftSeat));
  const right = state?.players?.find((player) => player.seat === Number(rightSeat));
  // Vương Triều has no fixed 2v2 teams.  The King and Loyalists share an
  // objective; the Rebel and Spy are independent factions.  Always resolve
  // this from the authoritative role fields before looking at legacy team
  // metadata so AI support/attack decisions follow the actual mode rules.
  if (String(state?.modeId || "").startsWith("dynasty_")) {
    const leftRole = String(left?.role || "");
    const rightRole = String(right?.role || "");
    if (leftRole && rightRole) {
      if (leftRole === "REBEL" && rightRole === "REBEL") return true;
      if (["KING", "LOYALIST"].includes(leftRole) && ["KING", "LOYALIST"].includes(rightRole)) return true;
      return left.seat === right.seat;
    }
    return false;
  }
  if (typeof left?.teamId === "string" && typeof right?.teamId === "string") {
    return left.teamId === right.teamId;
  }
  if (typeof left?.isAlly === "boolean" && typeof right?.isAlly === "boolean") {
    return left.isAlly === right.isAlly;
  }
  return areTeammates(leftSeat, rightSeat);
}

function aiKnownRole(state, viewerSeat, player) {
  if (!player) return "";
  if (!String(state?.modeId || "").startsWith("dynasty_")) return player.role || "";
  // Vương Triều: vai của chính mình và Vua là công khai; vai người đã chết
  // được lật. Trung Thần/Phản Tặc/Nội Gián còn sống là thông tin ẩn, AI
  // không được dùng exact role để phân loại đồng minh/địch.
  if (Number(viewerSeat) === Number(player.seat) || player.role === "KING" || player.isAlive === false) return player.role || "";
  return "";
}

function aiKnownTeammates(state, viewerSeat, leftSeat, rightSeat) {
  if (Number(leftSeat) === Number(rightSeat)) return true;
  if (!String(state?.modeId || "").startsWith("dynasty_")) {
    return areTeammatesInState(state, leftSeat, rightSeat);
  }
  const left = state.players?.find((player) => player.seat === Number(leftSeat));
  const right = state.players?.find((player) => player.seat === Number(rightSeat));
  const leftRole = aiKnownRole(state, viewerSeat, left);
  const rightRole = aiKnownRole(state, viewerSeat, right);
  if (!leftRole || !rightRole) return false;
  if (leftRole === "REBEL" && rightRole === "REBEL") return true;
  return ["KING", "LOYALIST"].includes(leftRole) && ["KING", "LOYALIST"].includes(rightRole);
}

function aiSuspicionScore(state, ai, target) {
  if (!String(state?.modeId || "").startsWith("dynasty_") || !ai || !target) return 0;
  const king = state.players.find((player) => player.role === "KING");
  let score = 0;
  for (const action of state.actionHistory || []) {
    const actorSeat = Number(action.casterSeat || action.seat || 0);
    const targetSeat = Number(action.targetSeat || 0);
    if (actorSeat !== target.seat) continue;
    const type = String(action.type || "");
    const hostile = /DAMAGE|SLASH|DUEL|AOE|DISMANTLE|SNATCH/.test(type);
    const helpful = /HEAL|PEACH|GIFT|DRAW.*ALLY|TRAO|THUY_LIEM/.test(type);
    if (king && targetSeat === king.seat && hostile) score += 260;
    if (king && targetSeat === king.seat && helpful) score -= 220;
    if (targetSeat === ai.seat && hostile) score += 150;
    if (targetSeat === ai.seat && helpful) score -= 140;
  }
  return Math.max(-420, Math.min(720, score));
}

function hasThuongTuong(player) {
  return heroHasSkill(player, "THUONG_TUONG")
    && (player.equipments || []).some(card => card.subType === CARD_SUBTYPES.OFFENSIVE_HORSE)
    && (player.equipments || []).some(card => card.subType === CARD_SUBTYPES.DEFENSIVE_HORSE);
}

// Scan the owner's zones at action boundaries and before checking the discard limit.
const camLacActions = new WeakMap();
const camLacCards = player => [...player.hand, ...player.equipments, ...player.judgements];
function settleCamLac(state) {
  const context = camLacActions.get(state);
  if (!context || context.settling) return;
  context.settling = true;
  try {
    for (const owner of context.owners) {
      const { player } = owner;
      if (!isLivingPlayer(player)) continue;
      const retained = new Set(camLacCards(player).map(card => card.id));
      const yellow = new Set(owner.cards.filter(card => cardColor(card.suit) === "BLUE" && !retained.has(card.id)).map(card => card.id));
      for (const used of context.used) {
        if (used.seat === player.seat && cardColor(used.card.suit) === "BLUE") yellow.add(used.card.id);
      }
      for (const id of yellow) {
        const first = drawCards(state, player.seat, 1);
        const extra = first[0]?.category === CARD_CATEGORIES.EQUIPMENT ? drawCards(state, player.seat, 1) : [];
        recordAction(state, { type: "CAM_LAC_DRAW", casterSeat: player.seat, draws: first.length + extra.length,
          skillActivations: [{ name: "Cam Lạc", seat: player.seat }],
          description: `${player.generalName} rút ${first.length + extra.length} lá nhờ Cam Lạc.` });
      }
      owner.cards = camLacCards(player);
    }
    context.used.length = 0;
  } finally {
    context.settling = false;
  }
}

const tableActions = new WeakSet();
function withCamLac(state, action) {
  if(!state||tableActions.has(state))return withCamLacInner(state,action);
  tableActions.add(state);
  try {return withCamLacInner(state,action);}
  finally {tableActions.delete(state);settleTableCards(state);}
}
function withCamLacInner(state, action) {
  if (!state) return action();
  if (camLacActions.has(state)) {
    settleCamLac(state);
    const result = action();
    settleCamLac(state);
    return result;
  }
  const owners = (state.players || []).filter(player => isLivingPlayer(player) && heroHasSkill(player, "CAM_LAC"));
  if (!owners.length) return action();
  camLacActions.set(state, { owners: owners.map(player => ({ player, cards: camLacCards(player) })), used: [] });
  try {
    const result = action();
    settleCamLac(state);
    return result;
  } finally {
    camLacActions.delete(state);
  }
}

function setSkillSelection(state, chooserSeat, targetSeat, effectType, options, remainingCount = 1) {
  state.targetCardSelection = {
    selectionId: `${effectType}:${chooserSeat}:${targetSeat}:${state.version}:${remainingCount}`,
    chooserSeat, targetSeat, effectType, operation: "CHOOSE",
    cardId: effectType, cardName: effectType, remainingCount, options
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = chooserSeat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  refreshLastDelta(state);
  return { success: true, state };
}

function startNextHichTuongPrompt(state) {
  const pending = state.hichTuongPending;
  while (pending.seats.length) {
    const player = state.players.find(candidate => candidate.seat === pending.seats[0]);
    const options = isLivingPlayer(player) ? player.hand.flatMap((card, index) => isSlash(card)
      ? [{ token: `HAND:${index}`, zone: "HAND", card, label: "BỎ TRẢM" }] : []) : [];
    if (options.length) {
      options.push({ token: "HICH_DONE", zone: "CHOICE", label: "Kết thúc góp Trảm" });
      return setSkillSelection(state, player.seat, player.seat, "HICH_TUONG", options, pending.total + 1);
    }
    pending.seats.shift();
  }
  const caster = state.players.find(player => player.seat === pending.casterSeat);
  drawCards(state, pending.casterSeat, Math.min(2, pending.total)); // final37 nerf: Hich Tuong ban than rut toi da 2
  for (const [seat, count] of Object.entries(pending.rewards)) drawCards(state, Number(seat), count);
  state.hichTuongPending = null;
  state.targetCardSelection = null;
  resetWaitingState(state);
  recordAction(state, {
    type: "HICH_TUONG_RESOLVED", casterSeat: pending.casterSeat,
    skillActivations: [{ name: "Hịch Tướng", seat: pending.casterSeat }],
    description: `⚔️ ${caster.generalName} nhận ${Math.min(2, pending.total)} lá từ [Hịch Tướng] (tối đa 2). Người khác rút thêm 1 lá cho mỗi Trảm thuộc tính chính họ bỏ.`
  });
  return { success: true, state };
}

function startBonTocReturn(state, casterSeat, recipientSeat, remaining = 3) {
  const caster = state.players.find(player => player.seat === casterSeat);
  const recipient = state.players.find(player => player.seat === recipientSeat);
  if (caster.hand.length <= remaining) {
    recipient.hand.push(...caster.hand.splice(0));
    remaining = 0;
  }
  if (!remaining) {
    state.bonTocPending = null;
    state.targetCardSelection = null;
    resetWaitingState(state);
    return { success: true, state };
  }
  state.bonTocPending = { casterSeat, recipientSeat, remaining };
  return setSkillSelection(state, casterSeat, casterSeat, "BON_TOC_RETURN",
    caster.hand.map((card, index) => ({ token: `HAND:${index}`, zone: "HAND", card, label: "TRẢ BÀI" })), remaining);
}

function startNextBaoQuocPrompt(state, resume) {
  const pending = state.baoQuocPending;
  const continuation = pending?.resume || resume;
  while (state.baoQuocQueue?.length) {
    const event = state.baoQuocQueue.shift();
    const owner = state.players.find(player => player.seat === event.ownerSeat);
    const targets = state.players.filter(isLivingPlayer);
    if (!owner || !targets.length || (owner.seat !== event.victimSeat && !isLivingPlayer(owner))) continue;
    state.baoQuocPending = { ...event, resume: continuation, activeCard: pending?.activeCard || state.activeCard };
    return setSkillSelection(state, owner.seat, owner.seat, "BAO_QUOC",
      targets.map(player => ({ token: `GENERAL:${player.seat}`, zone: "GENERAL", label: player.generalName, targetSeat: player.seat })));
  }
  return null;
}

function resumeAfterBaoQuoc(state, pending) {
  state.targetCardSelection = null;
  state.baoQuocPending = null;
  state.activeCard = pending.activeCard;
  state.phase = "PLAY";
  state.waitingTargetSeat = 0;
  const next = startNextBaoQuocPrompt(state, pending.resume);
  if (next) return next;
  const resume = pending.resume || {};
  const tranTien = triggerTranTien(state, resume.killerSeat || 0, resume.victimSeat || 0, resume);
  if (tranTien) return tranTien;
  checkGameOver(state);
  if (state.status === "FINISHED") return { success: true, state };
  const uatKhi = triggerUatKhiDeath(state, resume.victimSeat || 0, resume);
  if (uatKhi) return uatKhi;
  if (resume.turnEnd) return advanceTurn(state);
  return resolveNearDeathResume(state);
}

function isSucSoiActive(player) {
  return Number(player?.sucSoiTurnsRemaining) > 0;
}

function isLivingPlayer(player) {
  return !!player && player.isAlive !== false && player.hp > 0;
}

function bossSeatOf(state){return state?.modeId==="guild_boss_solo"?2:4;}
function getModeRulesForState(state) {
  return getModeRules(state?.modeId) || getModeRules("2v2");
}

function resolvePlayerTeamId(modeRules, player, seat) {
  if (["boss_coop","guild_boss_solo"].includes(modeRules.id)) return modeRules.teamForSeat(seat);
  if (typeof player?.teamId === "string" && player.teamId) return player.teamId;
  if (modeRules.victory === "LAST_TEAM_STANDING" && typeof player?.isAlly === "boolean") {
    return player.isAlly ? "dragon" : "phoenix";
  }
  return modeRules.teamForSeat(seat);
}

function resolvePlayerIsAlly(modeRules, player, seat) {
  if (["boss_coop","guild_boss_solo"].includes(modeRules.id)) return seat !== (modeRules.id==="guild_boss_solo"?2:4);
  return modeRules.victory === "LAST_TEAM_STANDING" && typeof player?.isAlly === "boolean"
    ? player.isAlly
    : modeRules.isAllyForSeat(seat);
}

function resolveRoleTeamId(modeRules, role, seat) {
  if (modeRules.victory !== "DYNASTY_ROLES") return null;
  if (role === "KING" || role === "LOYALIST") return "royal";
  if (role === "REBEL") return "rebel";
  return `spy:${Number(seat)}`;
}

function isSeatInState(state, seat) {
  return getModeSeatOrder(state).includes(Number(seat));
}

function getSeatsAfter(state, currentSeat, includeCurrent = false) {
  const seats = getModeSeatOrder(state);
  const currentIndex = seats.indexOf(Number(currentSeat));
  if (currentIndex < 0) return seats;
  const offset = includeCurrent ? 0 : 1;
  return seats.map((_, index) => seats[(currentIndex + index + offset) % seats.length]);
}

/**
 * Restore a persisted JSON snapshot into the shape expected by the engine.
 * This accepts both current raw snapshots and older sanitized snapshots,
 * including card arrays serialized as either card objects or card IDs.
 */
function ensureMatchStatsBySeat(state) {
  if (!state.matchStatsBySeat || typeof state.matchStatsBySeat !== "object" || Array.isArray(state.matchStatsBySeat)) {
    state.matchStatsBySeat = {};
  }
  for (const player of state.players || []) {
    const key = String(player.seat);
    const existing = state.matchStatsBySeat[key];
    const stats = state.matchStatsBySeat[key] = existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {};
    for (const field of STAT_FIELDS) if (!Number.isFinite(stats[field]) || stats[field] < 0) stats[field] = Math.max(0, Number(stats[field]) || 0);
  }
  return state.matchStatsBySeat;
}

function recordSeatMatchStat(state, seat, field, amount = 1) {
  const cleanSeat = Number(seat);
  const delta = Number(amount) || 0;
  if (!Number.isInteger(cleanSeat) || cleanSeat <= 0 || delta <= 0) return;
  const statsBySeat = ensureMatchStatsBySeat(state);
  const key = String(cleanSeat);
  if (!statsBySeat[key]) statsBySeat[key] = { damageDealt: 0, cardsPlayed: 0 };
  statsBySeat[key][field] = Math.max(0, Number(statsBySeat[key][field]) || 0) + delta;
  if (field === "scrollsPlayed" && state.bossId && state.players.find(p=>p.seat===cleanSeat)?.pveRelics?.includes("herb") && statsBySeat[key][field] % 3 === 0) {
    const ally = state.players.filter(p=>p.seat!==bossSeatOf(state) && isLivingPlayer(p) && p.hp<p.maxHp).sort((a,b)=>a.hp-b.hp || a.seat-b.seat)[0];
    if (ally) healPlayerHp(state,ally,1,cleanSeat);
  }
}

function buildPublicMatchStats(state) {
  const statsBySeat = ensureMatchStatsBySeat(state);
  const out = {};
  const mvpScore = v => (Number(v?.damageDealt)||0) + (Number(v?.healingDone)||0) + (Number(v?.kills)||0)*2 + (Number(v?.cardsPlayed)||0)*0.25;
  const mvpSeat = Object.entries(statsBySeat).filter(([,v])=>mvpScore(v)>0).sort((a,b)=>mvpScore(b[1])-mvpScore(a[1]) || (b[1].kills||0)-(a[1].kills||0) || Number(a[0])-Number(b[0]))[0]?.[0];
  for (const [seatKey, val] of Object.entries(statsBySeat)) {
    out[seatKey] = {
      damageDealt: Math.max(0, Number(val?.damageDealt) || 0),
      cardsPlayed: Math.max(0, Number(val?.cardsPlayed) || 0),
      kills: Math.max(0, Number(val?.kills) || 0),
      healingDone: Math.max(0, Number(val?.healingDone) || 0),
      mvpScore: Math.round(mvpScore(val)*100)/100,
      isMvp: seatKey === mvpSeat
    };
  }
  return out;
}

export function hydrateGameState(rawState, roomId = "") {
  if (!rawState || typeof rawState !== "object") return null;
  const state = rawState;
  const modeRules = getModeRules(state.modeId || "2v2");
  if (!modeRules || !Array.isArray(state.players)
      || state.players.length < modeRules.minPlayers || state.players.length > modeRules.maxPlayers) return null;
  state.modeId = modeRules.id;
  state.mutatorId = modeRules.id === "brawl_weekly" && Object.hasOwn(WEEKLY_MUTATORS, state.mutatorId) ? state.mutatorId : "";

  state.bossId = modeRules.id==="guild_boss_solo" ? (Object.hasOwn(GUILD_BOSSES,state.bossId) ? state.bossId : "HO_YEU") : modeRules.id==="boss_coop" ? (Object.hasOwn(BOSSES,state.bossId) ? state.bossId : activeBoss()) : "";
  const seenSeats = new Set();
  state.players = state.players.map((rawPlayer, index) => {
    if (!rawPlayer || typeof rawPlayer !== "object") return null;
    const seat = Number(rawPlayer.seat);
    if (!Number.isInteger(seat) || seat < 1 || seat > modeRules.maxPlayers || seenSeats.has(seat)) return null;
    seenSeats.add(seat);
    const heroId = state.bossId && seat === bossSeatOf(state) ? "BOSS_" + state.bossId : normalizeHeroId(rawPlayer.heroId, rawPlayer.generalName);
    const hero = getHeroById(heroId);
    const heroLevel = Math.max(1, Math.min(2, Number(rawPlayer.heroLevel) || 1));
    const suppliedMaxHp = Number(rawPlayer.maxHp);
    const role = rawPlayer.role || (modeRules.roleDistribution || [])[seat - 1] || "REBEL";
    const baseMaxHp = Number.isFinite(suppliedMaxHp)
      ? Math.max(modeRules.id === "campaign_1v1" || state.mutatorId === "KHO_BAU_HOANG_THANH" || state.mutatorId === "HUYET_CHIEN" ? 1 : 3, suppliedMaxHp)
      : (hero?.maxHp || 4);
    const maxHp = baseMaxHp;
    const hp = Number(rawPlayer.hp);
    const persistedUsedSkills = rawPlayer.usedSkills && typeof rawPlayer.usedSkills === "object"
      ? { ...rawPlayer.usedSkills }
      : {};
    if (Object.keys(persistedUsedSkills).length === 0 && Array.isArray(rawPlayer.usedSkillsKeys)) {
      const values = Array.isArray(rawPlayer.usedSkillsValues) ? rawPlayer.usedSkillsValues : [];
      for (const [index, key] of rawPlayer.usedSkillsKeys.entries()) {
        if (key) persistedUsedSkills[key] = values[index] ?? true;
      }
    }
    return {
      ...rawPlayer,
      pveRelics: state.modeId==="boss_coop" && seat !== bossSeatOf(state) ? selectRelics(rawPlayer.pveRelics, Infinity) : [],
      seat,
      userId: rawPlayer.userId || `user_${index + 1}`,
      // The hero ID is authoritative. Older snapshots may retain the name of
      // a previously selected hero, which can make the client render the
      // wrong skill buttons (for example Trao Bào on Ỷ Lan).
      generalName: state.bossId && seat === bossSeatOf(state) ? (BOSSES[state.bossId]||GUILD_BOSSES[state.bossId]).name : (modeRules.id === "campaign_1v1" && seat === 2 ? rawPlayer.generalName || hero?.name : hero?.name || rawPlayer.generalName) || `Tướng Ghế ${seat}`,
      heroId,
      heroLevel,
      elite: modeRules.id === "campaign_1v1" && seat === 2 && rawPlayer.elite === true,
      ...masteryDisplay(rawPlayer),
      skinId: normalizeHeroSkinId(rawPlayer.skinId ?? rawPlayer.skin_id),
      maxHp: Number.isFinite(maxHp) && maxHp > 0 ? maxHp : 4,
      // Keep negative HP during the rescue window so repeated rescues have the right cost.
      hp: Number.isFinite(hp) ? Math.min(hp, maxHp) : 0,
      teamId: resolveRoleTeamId(modeRules, role, seat) || resolvePlayerTeamId(modeRules, rawPlayer, seat),
      isAlly: modeRules.victory === "DYNASTY_ROLES" ? (role === "KING" || role === "LOYALIST") : resolvePlayerIsAlly(modeRules, rawPlayer, seat),
      role,
      isAI: !!rawPlayer.isAI,
      turnPlayedColors: [...(rawPlayer.turnPlayedColors instanceof Set ? rawPlayer.turnPlayedColors : Array.isArray(rawPlayer.turnPlayedColors) ? rawPlayer.turnPlayedColors : [])].map(color => ({WHITE:"ORANGE",YELLOW:"BLUE"}[color] || color)).filter(color => ["RED", "ORANGE", "BLUE", "BLACK"].includes(color)),
      usedSkills: persistedUsedSkills,
      isAlive: rawPlayer.isAlive !== undefined ? !!rawPlayer.isAlive : true,
      isWineBuffActive: !!rawPlayer.isWineBuffActive,
      wineUsedThisTurn: !!rawPlayer.wineUsedThisTurn || !!rawPlayer.isWineBuffActive,
      anTichCards: Array.isArray(rawPlayer.anTichCards)
        ? rawPlayer.anTichCards.map(hydrateCard).filter(Boolean)
        : (hydrateCard(rawPlayer.anTichCard) ? [hydrateCard(rawPlayer.anTichCard)] : []),
      turnsTaken: Math.max(0, Number(rawPlayer.turnsTaken) || 0),
      level2HandLimitBonus: Math.max(0, Number(rawPlayer.level2HandLimitBonus) || 0),
      usedSlashInOwnTurn: Boolean(rawPlayer.usedSlashInOwnTurn),
      oaiNhuocUsedThisTurn: Boolean(rawPlayer.oaiNhuocUsedThisTurn),
      khoiBinhUsedThisTurn: Boolean(rawPlayer.khoiBinhUsedThisTurn),
      tienPhongUsed: Boolean(rawPlayer.tienPhongUsed),
      hoiHoShieldActive: Boolean(rawPlayer.hoiHoShieldActive),
      sucSoiTurnsRemaining: Math.max(0, Number(rawPlayer.sucSoiTurnsRemaining) || 0),
      namQuocSonHaRangeBuff: Math.max(0, Number(rawPlayer.namQuocSonHaRangeBuff) || 0),
      aoBaoCharges: Number.isFinite(Number(rawPlayer.aoBaoCharges))
        ? Math.max(0, Math.min(2, Number(rawPlayer.aoBaoCharges)))
        : 2,
      chua1: c1Hydrate(rawPlayer.chua1),
    s91100: rawPlayer.s91100 && typeof rawPlayer.s91100 === "object" ? {
        ...rawPlayer.s91100,
        bases: hydrateCardList(rawPlayer.s91100.bases),
        boat: rawPlayer.s91100.boat ? { ...rawPlayer.s91100.boat, card: hydrateCard(rawPlayer.s91100.boat.card) } : null,
        matVu: hydrateCard(rawPlayer.s91100.matVu)
      } : {},
      skillState8190: s8190Hydrate(rawPlayer.skillState8190),
      hand: hydrateCardList(rawPlayer.hand),
      equipments: hydrateCardList(rawPlayer.equipments),
      judgements: hydrateCardList(rawPlayer.judgements),
      // Skills are display-only until their gameplay rules are implemented.
      skills: []
    };
  });
  if (state.players.some((player) => !player)) return null;

  ensureMatchStatsBySeat(state);
  const version = Number(state.version);
  if (!Number.isInteger(version) || version < 1) return null;
  state.version = version;
  state.roomId = roomId || state.roomId || "";
  state.status = state.status === "FINISHED" ? "FINISHED" : "PLAYING";
  const firstSeat = getModeSeatOrder(state)[0] || 1;
  state.turnSeat = isSeatInState(state, state.turnSeat) ? Number(state.turnSeat) : firstSeat;
  state.phase = typeof state.phase === "string" && state.phase.length > 0 ? state.phase : "PLAY";
  // Prompt 81-90 phải có pending đi kèm; thiếu thì về PLAY để không treo phase.
  if (state.phase === "AWAIT_SKILL_8190") {
    if (state.pendingSkill8190 && typeof state.pendingSkill8190 === "object" && Number(state.pendingSkill8190.ownerSeat) > 0) {
      state.pendingSkill8190 = { ...state.pendingSkill8190 };
      if (state.pendingSkill8190.card) state.pendingSkill8190.card = hydrateCard(state.pendingSkill8190.card);
      if (state.pendingSkill8190.slashCard) state.pendingSkill8190.slashCard = hydrateCard(state.pendingSkill8190.slashCard);
      state.skill8190Prompt = state.skill8190Prompt && typeof state.skill8190Prompt === "object"
        ? { skill: String(state.skill8190Prompt.skill || state.pendingSkill8190.skill || ""), ownerSeat: Number(state.skill8190Prompt.ownerSeat) || Number(state.pendingSkill8190.ownerSeat), targetSeat: Number(state.skill8190Prompt.targetSeat) || 0, description: String(state.skill8190Prompt.description || ""), options: Array.isArray(state.skill8190Prompt.options) ? state.skill8190Prompt.options : [], title: String(state.skill8190Prompt.title || ""), confirmText: String(state.skill8190Prompt.confirmText || ""), passText: String(state.skill8190Prompt.passText || "") }
        : { skill: String(state.pendingSkill8190.skill || ""), ownerSeat: Number(state.pendingSkill8190.ownerSeat), targetSeat: Number(state.pendingSkill8190.targetSeat) || 0, description: "", options: [], title: "", confirmText: "", passText: "" };
      state.waitingTargetSeat = Number(state.pendingSkill8190.ownerSeat);
    } else {
      state.pendingSkill8190 = null;
      state.skill8190Prompt = null;
      state.phase = "PLAY";
      state.waitingTargetSeat = 0;
    }
  }
  state.khacBiaOfferQueue = Array.isArray(state.khacBiaOfferQueue)
    ? state.khacBiaOfferQueue.filter((i) => i && i.card).map((i) => ({ ownerSeat: Number(i.ownerSeat) || 0, card: hydrateCard(i.card) })).filter((i) => i.card && i.ownerSeat > 0) : [];
  state.chieuDuPenaltyQueue = Array.isArray(state.chieuDuPenaltyQueue)
    ? state.chieuDuPenaltyQueue.filter((i) => i && Number(i.attackerSeat) > 0)
      .map((i) => ({ ownerSeat: Number(i.ownerSeat) || 0, attackerSeat: Number(i.attackerSeat) })) : [];
  if (state.pendingSkill6170?.card) state.pendingSkill6170.card = hydrateCard(state.pendingSkill6170.card);
  if (state.pendingSkill6170?.slashCard) state.pendingSkill6170.slashCard = hydrateCard(state.pendingSkill6170.slashCard);
  if (Array.isArray(state.pendingSkill6170?.revealed)) state.pendingSkill6170.revealed = hydrateCardList(state.pendingSkill6170.revealed);
  state.choiceQueue = Array.isArray(state.choiceQueue) ? state.choiceQueue.filter((i) => i && typeof i === "object" && Number(i.ownerSeat) > 0).map((i) => ({ ...i, ownerSeat: Number(i.ownerSeat), casterSeat: Number(i.casterSeat) || 0, card: i.card ? hydrateCard(i.card) : undefined })) : [];
  state.skill8190Queue = Array.isArray(state.skill8190Queue) ? state.skill8190Queue.filter((item) => item && typeof item === "object") : [];
  state.skill8190MaYenQueue = Array.isArray(state.skill8190MaYenQueue) ? state.skill8190MaYenQueue.filter((item) => item && typeof item === "object") : [];
  state.turnTimer = Math.max(0, Number(state.turnTimer) || 0);
  state.waitingTargetSeat = Math.max(0, Number(state.waitingTargetSeat) || 0);
  state.waitingReactionType = state.waitingReactionType || "NONE";
  state.waitingTimer = Math.max(0, Number(state.waitingTimer) || 0);
  state.aoeVictimsQueue = Array.isArray(state.aoeVictimsQueue)
    ? state.aoeVictimsQueue.map(Number).filter((seat) => isSeatInState(state, seat))
    : [];
  state.harvestPool = hydrateCardList(state.harvestPool);
  state.harvestDisplayPool = hydrateCardList(state.harvestDisplayPool);
  state.harvestPickedCardIds = Array.isArray(state.harvestPickedCardIds)
    ? state.harvestPickedCardIds.map((cardId) => String(cardId)).filter(Boolean)
    : [];
  state.harvestPickers = Array.isArray(state.harvestPickers)
    ? state.harvestPickers.map(Number).filter((seat) => isSeatInState(state, seat))
    : [];
  state.nearDeathAskerQueue = Array.isArray(state.nearDeathAskerQueue)
    ? state.nearDeathAskerQueue.map(Number).filter((seat) => isSeatInState(state, seat))
    : [];
  state.duelCasterSeat = Math.max(0, Number(state.duelCasterSeat) || 0);
  state.duelTargetSeat = Math.max(0, Number(state.duelTargetSeat) || 0);
  state.nearDeathVictimSeat = Math.max(0, Number(state.nearDeathVictimSeat) || 0);
  state.nearDeathAttackerSeat = Math.max(0, Number(state.nearDeathAttackerSeat) || 0);
  state.khuyenNongQueue = Array.isArray(state.khuyenNongQueue)
    ? state.khuyenNongQueue.map((pending) => ({
      casterSeat: Number(pending?.casterSeat) || 0,
      healedSeat: Number(pending?.healedSeat) || 0
    })).filter((pending) => isSeatInState(state, pending.casterSeat) && isSeatInState(state, pending.healedSeat))
    : [];
  state.khuyenNongPending = state.khuyenNongPending && typeof state.khuyenNongPending === "object"
    ? {
      casterSeat: Number(state.khuyenNongPending.casterSeat) || 0,
      healedSeat: Number(state.khuyenNongPending.healedSeat) || 0
    }
    : null;
  state.turnStart = state.turnStart && typeof state.turnStart === "object"
    ? {
      ...state.turnStart,
      seat: Number(state.turnStart.seat) || 0,
      judgementIndex: Math.max(0, Number(state.turnStart.judgementIndex) || 0),
      judgementCards: hydrateCardList(state.turnStart.judgementCards),
      skipDraw: !!state.turnStart.skipDraw,
      skipPlay: !!state.turnStart.skipPlay,
      drawCount: Math.max(0, Number(state.turnStart.drawCount) || 2),
      anDanResolved: !!state.turnStart.anDanResolved,
      dungNuocResolved: !!state.turnStart.dungNuocResolved,
      daiVietResolved: !!state.turnStart.daiVietResolved
    }
    : null;
  state.pendingAfterNearDeath = state.pendingAfterNearDeath && typeof state.pendingAfterNearDeath === "object"
    ? { ...state.pendingAfterNearDeath }
    : null;
  state.pendingAfterUatKhi = state.pendingAfterUatKhi && typeof state.pendingAfterUatKhi === "object"
    ? { ...state.pendingAfterUatKhi }
    : null;
  state.pendingPhongDuyen = state.pendingPhongDuyen && typeof state.pendingPhongDuyen === "object"
    ? {
      casterSeat: Number(state.pendingPhongDuyen.casterSeat) || 0,
      cards: hydrateCardList(state.pendingPhongDuyen.cards)
    }
    : null;
  state.hoPhuTransfers = Array.isArray(state.hoPhuTransfers)
    ? state.hoPhuTransfers.map((transfer) => ({
      ownerSeat: Number(transfer?.ownerSeat) || 0,
      recipientSeat: Number(transfer?.recipientSeat) || 0,
      cardId: String(transfer?.cardId || "")
    })).filter((transfer) => transfer.ownerSeat && transfer.recipientSeat && transfer.cardId)
    : [];
  state.uatKhiQueue = Array.isArray(state.uatKhiQueue)
    ? state.uatKhiQueue.map((pending) => ({ seat: Number(pending?.seat) || 0 })).filter((pending) => isSeatInState(state, pending.seat))
    : [];
  state.uatKhiPending = state.uatKhiPending && typeof state.uatKhiPending === "object" ? state.uatKhiPending : null;
  state.uatKhiPreselectQueue = Array.isArray(state.uatKhiPreselectQueue)
    ? state.uatKhiPreselectQueue.map(Number).filter((seat) => isSeatInState(state, seat)) : [];
  state.uatKhiPreselectedTargets = state.uatKhiPreselectedTargets && typeof state.uatKhiPreselectedTargets === "object"
    ? Object.fromEntries(Object.entries(state.uatKhiPreselectedTargets).map(([k,v]) => [String(Number(k)||0), Number(v)||0]).filter(([k,v]) => Number(k)>0 && v>0)) : {};
  state.tranTienPending = state.tranTienPending && typeof state.tranTienPending === "object" ? state.tranTienPending : null;
  state.pendingChainSpread = state.pendingChainSpread && typeof state.pendingChainSpread === "object"
    ? {
      ...state.pendingChainSpread,
      sourceSeat: Number(state.pendingChainSpread.sourceSeat) || 0,
      attackerSeat: Number(state.pendingChainSpread.attackerSeat) || Number(state.pendingChainSpread.sourceSeat) || 0,
      damage: Math.max(0, Number(state.pendingChainSpread.damage) || 0),
      targetSeats: Array.isArray(state.pendingChainSpread.targetSeats)
        ? state.pendingChainSpread.targetSeats.map(Number).filter((seat) => isSeatInState(state, seat))
        : [],
    }
    : null;
  state.slashesUsedThisTurn = Math.max(0, Number(state.slashesUsedThisTurn) || 0);
  state.khoiBinhQueue = Array.isArray(state.khoiBinhQueue) ? state.khoiBinhQueue : [];
  state.huynhTruongQueue = Array.isArray(state.huynhTruongQueue) ? state.huynhTruongQueue : [];
  state.trungKienQueue = Array.isArray(state.trungKienQueue) ? state.trungKienQueue : [];
  state.cotKinhQueue = Array.isArray(state.cotKinhQueue) ? state.cotKinhQueue : [];
  state.trungTietQueue = Array.isArray(state.trungTietQueue) ? state.trungTietQueue : [];
  state.trungTietHelpers = Array.isArray(state.trungTietHelpers) ? state.trungTietHelpers : [];
  state.pendingNearDeath = state.pendingNearDeath && typeof state.pendingNearDeath === "object"
    ? { ...state.pendingNearDeath }
    : null;
  state.pendingHanLam = state.pendingHanLam && typeof state.pendingHanLam === "object"
    ? { ...state.pendingHanLam, card: hydrateCard(state.pendingHanLam.card) }
    : null;
  state.turnDamageDealt = !!state.turnDamageDealt;
  state.turnDamageDealtAmount = Math.max(0, Number(state.turnDamageDealtAmount) || 0);
  state.anyDamageReceivedThisTurn = !!state.anyDamageReceivedThisTurn;
  state.isWineBuffActive = !!state.isWineBuffActive;
  state.actionSeq = Math.max(1, Number(state.actionSeq) || Number(state.lastAction?.seq) || 1);
  state.actionHistory = Array.isArray(state.actionHistory) ? state.actionHistory : [];
  state.lastDelta = state.lastDelta || state.delta || null;
  state._deck = hydrateCardList(state._deck);
  state._discard = hydrateCardList(state._discard);
  state.discardTop = hydrateCard(state.discardTop);
  if (state.nullifyChain && typeof state.nullifyChain === "object") {
    state.nullifyChain = {
      ...state.nullifyChain,
      rootCard: hydrateCard(state.nullifyChain.rootCard),
      querySeats: Array.isArray(state.nullifyChain.querySeats)
        ? state.nullifyChain.querySeats.map(Number).filter((seat) => isSeatInState(state, seat))
        : [],
      currentIdx: Math.max(0, Number(state.nullifyChain.currentIdx) || 0),
      whoUsedLast: Number(state.nullifyChain.whoUsedLast) || 0
    };
  } else {
    state.nullifyChain = null;
  }
  if (state.pendingJudgement && typeof state.pendingJudgement === "object") {
    state.pendingJudgement = { ...state.pendingJudgement };
  } else {
    state.pendingJudgement = null;
  }
  if (state.targetCardSelection && typeof state.targetCardSelection === "object") {
    state.targetCardSelection = {
      ...state.targetCardSelection,
      chooserSeat: Number(state.targetCardSelection.chooserSeat) || 0,
      targetSeat: Number(state.targetCardSelection.targetSeat) || 0,
      title: String(state.targetCardSelection.title || ""),
      description: String(state.targetCardSelection.description || ""),
      compact: state.targetCardSelection.compact === true,
      avoidHandOverlap: state.targetCardSelection.avoidHandOverlap === true,
      panelSize: String(state.targetCardSelection.panelSize || ""),
      placement: String(state.targetCardSelection.placement || ""),
      promptKind: String(state.targetCardSelection.promptKind || ""),
      skillName: String(state.targetCardSelection.skillName || ""),
      skillDescription: String(state.targetCardSelection.skillDescription || ""),
      maxWidth: Number(state.targetCardSelection.maxWidth) || 0,
      ui: state.targetCardSelection.ui && typeof state.targetCardSelection.ui === "object"
        ? { ...state.targetCardSelection.ui }
        : null,
      operation: ["STEAL", "RETURN", "MOVE", "COLOR", "CHOOSE"].includes(state.targetCardSelection.operation)
        ? state.targetCardSelection.operation : "DESTROY",
      effectType: String(state.targetCardSelection.effectType || "TARGET_CARD"),
      cardId: String(state.targetCardSelection.cardId || ""),
      cardName: String(state.targetCardSelection.cardName || ""),
      selectionId: String(state.targetCardSelection.selectionId || ""),
      uuThiepSlash: state.targetCardSelection.uuThiepSlash && typeof state.targetCardSelection.uuThiepSlash === "object"
        ? {
          ...state.targetCardSelection.uuThiepSlash,
          slashCard: state.targetCardSelection.uuThiepSlash.slashCard
            ? hydrateCard(state.targetCardSelection.uuThiepSlash.slashCard)
            : null
        }
        : null,
      options: Array.isArray(state.targetCardSelection.options)
        ? state.targetCardSelection.options.map((option) => ({
          ...option,
          token: String(option?.token || ""),
          zone: String(option?.zone || ""),
          label: String(option?.label || ""),
          card: option?.card ? hydrateCard(option.card) : null
        })).filter((option) => option.token && option.zone)
        : []
    };
  } else {
    state.targetCardSelection = null;
  }
  state.hichSelection = state.hichSelection && typeof state.hichSelection === "object"
    ? { ...state.hichSelection, casterSeat: Number(state.hichSelection.casterSeat) || 0, targetSeat: Number(state.hichSelection.targetSeat) || 0 }
    : null;
  const rawTideSelection = state.thuyTrieuRutSelection;
  const hasLegacyTideSelection = rawTideSelection && typeof rawTideSelection === "object"
    && (Object.hasOwn(rawTideSelection, "richerSeat") || Object.hasOwn(rawTideSelection, "poorerSeat"));
  state.thuyTrieuRutSelection = rawTideSelection && typeof rawTideSelection === "object" && !hasLegacyTideSelection
    ? {
      ...rawTideSelection,
      casterSeat: Number(rawTideSelection.casterSeat) || 0,
      targetSeat: Number(rawTideSelection.targetSeat) || 0,
      giverSeat: Number(rawTideSelection.giverSeat) || 0,
      receiverSeat: Number(rawTideSelection.receiverSeat) || 0
    }
    : null;
  if (hasLegacyTideSelection && state.phase === "AWAIT_THUY_TRIEU_RUT_GIVE") {
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    state.waitingReactionType = "NONE";
    state.waitingTimer = 0;
    state.activeCard = null;
  }
  state.drumSelection = state.drumSelection && typeof state.drumSelection === "object"
    ? { ...state.drumSelection, ownerSeat: Number(state.drumSelection.ownerSeat) || 0, targetSeat: Number(state.drumSelection.targetSeat) || 0 }
    : null;
  state.drumReveal = state.drumReveal && typeof state.drumReveal === "object"
    ? { ...state.drumReveal, viewerSeat: Number(state.drumReveal.viewerSeat) || 0, targetSeat: Number(state.drumReveal.targetSeat) || 0, cards: hydrateCardList(state.drumReveal.cards) }
    : null;
  state.deckCount = state._deck.length;
  state.discardCount = state._discard.length;
  return state;
}

function formatCardText(card) {
  if (!card) return "";
  if (!card.suit && card.rank === undefined) return `[${card.name}]`;

  const color = cardColor(card.suit);
  let colorLabel = "Đen";
  let colorHex = "#90A4AE";
  switch (color) {
    case "RED":
      colorLabel = "Đỏ";
      colorHex = "#FF5252";
      break;
    case "ORANGE":
      colorLabel = "Cam";
      colorHex = "#FF9800";
      break;
    case "BLUE":
      colorLabel = "Xanh Dương";
      colorHex = "#2196F3";
      break;
    case "BLACK":
    default:
      colorLabel = "Đen";
      colorHex = "#90A4AE";
      break;
  }

  const rankStr = String(Math.max(0, Math.min(10, Number(card.rank) || 0)));

  return `[${card.name} ${colorLabel} ${rankStr}]`;
}

/**
 * Xáo bài Fisher-Yates chuẩn
 */
export function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Khởi tạo trận đấu mới (4 người chơi, mỗi người 4 lá, 4 máu)
 */
export function initGame(roomId, playersInput, modeId = "2v2", options = {}) {
  const modeRules = requireModeRules(modeId);
  if (!Array.isArray(playersInput) || playersInput.length < modeRules.minPlayers || playersInput.length > modeRules.maxPlayers) {
    throw new Error(`Chế độ ${modeRules.id} cần từ ${modeRules.minPlayers} đến ${modeRules.maxPlayers} người chơi`);
  }

  const bossId = modeId==="guild_boss_solo" ? (Object.hasOwn(GUILD_BOSSES, options.bossId) ? options.bossId : "HO_YEU") : modeId==="boss_coop" ? (Object.hasOwn(BOSSES, options.bossId) ? options.bossId : activeBoss(options.nowMs)) : "";
  const mutatorId = modeId === "brawl_weekly"
    ? (Object.hasOwn(WEEKLY_MUTATORS, options.mutatorId) ? options.mutatorId : getActiveWeeklyMutator(options.nowMs))
    : "";
  const deck = shuffle(createBrawlDeck(mutatorId, modeRules.deckSize));
  const deckSize = deck.length;
  const discard = [];

  const normalizedInputs = playersInput.map((input, index) => {
    const p = input || {};
    const hasExplicitSeat = p.seat !== undefined && p.seat !== null && p.seat !== "";
    const requestedSeat = hasExplicitSeat ? Number(p.seat) : index + 1;
    if (!Number.isInteger(requestedSeat) || requestedSeat < 1 || requestedSeat > modeRules.maxPlayers) {
      throw new Error(`Mỗi người chơi phải có ghế hợp lệ từ 1 đến ${modeRules.maxPlayers}`);
    }
    return {
      ...p,
      seat: requestedSeat
    };
  }).sort((left, right) => left.seat - right.seat);

  if (new Set(normalizedInputs.map((player) => player.seat)).size !== normalizedInputs.length) {
    throw new Error("Các ghế trong trận đấu không được trùng nhau");
  }

  const dynastyRoles = modeRules.roleDistribution || [];
  const players = normalizedInputs.map((p, index) => {
    // Keep the wire protocol backwards compatible: older Unity clients send
    // only generalName/maxHp, while newer clients send a string heroId.
    const heroId = normalizeHeroId(p.heroId, p.generalName);
    const hero = getHeroById(heroId);
    const heroLevel = Math.max(1, Math.min(2, Number(p.heroLevel) || 1));
    const levelHpBonus = 0;
    const role = p.role || dynastyRoles[index] || "REBEL";
    const baseMaxHp = (Number.isFinite(Number(p.maxHp)) && Number(p.maxHp) > 0)
      ? Number(p.maxHp)
      : ((hero?.maxHp || 4) + levelHpBonus);
    const maxHp = baseMaxHp;
    const rawHeroStart = (Number.isFinite(Number(hero?.startingHp)) && Number(hero?.startingHp) > 0) ? (Number(hero.startingHp) + levelHpBonus) : null;
    const hand = [];
    return {
      seat: p.seat || index + 1,
      userId: p.userId || `user_${index + 1}`,
      heroId,
      heroLevel,
      ...masteryDisplay(p),
      skinId: normalizeHeroSkinId(p.skinId ?? p.skin_id),
      generalName: hero?.name || p.generalName || `Tướng Ghế ${index + 1}`,
      maxHp,
      startingHp: (Number.isFinite(Number(p.startingHp)) && Number(p.startingHp) > 0)
        ? Number(p.startingHp)
        : (rawHeroStart !== null ? rawHeroStart : maxHp),
      hp: (() => {
        const heroStart = rawHeroStart;
        const playerStart = (Number.isFinite(Number(p.startingHp)) && Number(p.startingHp) > 0) ? Number(p.startingHp) : heroStart;
        if (playerStart !== null && (p.hp === undefined || p.hp === null || Number(p.hp) === maxHp || Number(p.hp) === baseMaxHp)) {
          return playerStart;
        }
        return (Number.isFinite(Number(p.hp)) && Number(p.hp) > 0) ? Number(p.hp) : (playerStart !== null ? playerStart : maxHp);
      })(),
      role,
      teamId: resolveRoleTeamId(modeRules, role, p.seat || index + 1) || resolvePlayerTeamId(modeRules, p, p.seat || index + 1),
      isAlly: modeRules.victory === "DYNASTY_ROLES" ? (role === "KING" || role === "LOYALIST") : resolvePlayerIsAlly(modeRules, p, p.seat || index + 1),
      isAI: !!p.isAI,
      elite: modeRules.id === "campaign_1v1" && p.seat === 2 && p.elite === true,
      isAlive: true,
      isWineBuffActive: false,
      wineUsedThisTurn: false,
      anTichCards: [],
      turnsTaken: 0,
      level2HandLimitBonus: 0,
      usedSlashInOwnTurn: false,
      oaiNhuocUsedThisTurn: false,
      khoiBinhUsedThisTurn: false,
      tienPhongUsed: false,
      hoiHoShieldActive: false,
      sucSoiTurnsRemaining: 0,
      namQuocSonHaRangeBuff: 0,
      aoBaoCharges: 2,
      skillState8190: s8190Default(),
      hand: hand,
      equipments: [],
      judgements: [],
      skills: []
    };
  });

  // 2v2 seat order is A-B-B-A: seats 1 and 4 share a team, seats 2 and 3
  // share the other, so no team takes the first two turns. Which named team
  // sits at seats 1/4 is random unless the draft already assigned a valid
  // A-B-B-A pattern (then it is preserved so draft and battle agree) or a
  // test/simulation pins options.firstTeamId.
  if ((modeRules.id === "2v2" || modeRules.id === "brawl_weekly") && players.length === 4) {
    const bySeat = new Map(players.map((player) => [player.seat, player]));
    const inputTeam = (seat) => bySeat.get(seat)?.teamId || "";
    const inputExplicit = normalizedInputs.every((input) => typeof input.teamId === "string" && input.teamId || typeof input.isAlly === "boolean");
    const inputPatternValid = inputExplicit && inputTeam(1) && inputTeam(1) === inputTeam(4)
      && inputTeam(2) && inputTeam(2) === inputTeam(3) && inputTeam(1) !== inputTeam(2)
      && ["dragon", "phoenix"].includes(inputTeam(1)) && ["dragon", "phoenix"].includes(inputTeam(2));
    const firstTeamId = ["dragon", "phoenix"].includes(options.firstTeamId)
      ? options.firstTeamId
      : inputPatternValid ? inputTeam(1)
      : (Math.random() < 0.5 ? "dragon" : "phoenix");
    for (const player of players) {
      const onFirstTeam = player.seat === 1 || player.seat === 4;
      player.teamId = onFirstTeam ? firstTeamId : (firstTeamId === "dragon" ? "phoenix" : "dragon");
      player.isAlly = player.teamId === "dragon";
    }
  }

  // Only campaign callers pass these server-owned snapshots. Ordinary modes
  // keep their existing starting hands, HP and skill setup.
  const carriedSeats = new Set();
  if (modeRules.id === "campaign_1v1") {
    for (const player of players) {
      const carry = options.campaignCarryBySeat?.[player.seat];
      const health = options.campaignHealthBySeat?.[player.seat];
      if (carry) {
        const identity = Object.fromEntries(["seat", "userId", "heroId", "heroLevel", "teamId", "isAlly", "isAI"].map(key => [key, player[key]]));
        Object.assign(player, structuredClone(carry), identity, { isAlive: true, isDisconnected: false, isAiTakeover: false });
        player.usedSlashInOwnTurn = false;
        player.oaiNhuocUsedThisTurn = false;
        player.khoiBinhUsedThisTurn = false;
        player.wineUsedThisTurn = false;
        player.isWineBuffActive = false;
        player.usedSkills = player.hichNghiaRevived ? { HichNghiaLost: true } : {};
        player.turnPlayedColors = [];
        carriedSeats.add(player.seat);
      } else if (health) {
        player.hp = health.hp;
        player.maxHp = health.maxHp;
        if (health.hichNghiaRevived) {
          player.hichNghiaRevived = player.hichNghiaLost = true;
          player.lostSkills = ["HICH_NGHIA"];
          player.usedSkills = { HichNghiaLost: true };
          player.permanentHandLimit = 4;
        }
      }
    }
    const held = new Set(), unique = new Set();
    for (const player of players) for (const card of [...player.hand, ...player.equipments, ...player.judgements, ...(player.anTichCards || [])]) {
      held.add(card.campaignBaseId || card.id);
      // Saved opponents can hold a copy of the same deck card. Keep every
      // physical instance addressable without changing its name or effects.
      if (unique.has(card.id)) {
        card.campaignBaseId ||= card.id;
        let copy = unique.size;
        do { card.id = card.campaignBaseId + ":campaign:" + player.seat + ":" + copy++; } while (unique.has(card.id));
      }
      unique.add(card.id);
    }
    for (let i = deck.length - 1; i >= 0; i--) if (held.has(deck[i].id)) deck.splice(i, 1);
  }

  if (modeRules.id === "campaign_1v1") for(const player of players) {
    const attributes=options.campaignAttributesBySeat?.[player.seat];
    player.campaignAttributes=attributes || player.campaignAttributes || {force:0,intellect:0,command:75};
    player.campaignCommandBonus=options.campaignHealthBySeat?.[player.seat]?.commandBonus || player.campaignCommandBonus || 0;
    player.campaignMilestone=options.campaignMilestoneBySeat?.[player.seat] || player.campaignMilestone || null;
  }
  const campaignFirstSeat=modeRules.id==="campaign_1v1" && (players[1].campaignAttributes.force||0)>(players[0].campaignAttributes.force||0)?2:1;
  const initialState = {
    version: 1,
    roomId,
    matchId: `${roomId}:${Date.now()}`,
    modeId: modeRules.id,
    mutatorId,
    bossId,
    status: "PLAYING", // "PLAYING" | "FINISHED"
    turnSeat: campaignFirstSeat,
    phase: "PLAY", // "PLAY" | "AWAIT_NULLIFY" | "AWAIT_TARGET_CARD" | "AWAIT_SLASH_DEFENSE" | "AWAIT_AOE" | "AWAIT_DUEL" | "AWAIT_NEAR_DEATH" | "DISCARD"
    turnTimer: 40,
    waitingTargetSeat: 0,
    waitingReactionType: "NONE", // "DODGE" | "SLASH" | "PEACH" | "NONE"
    waitingTimer: 0,
    aoeVictimsQueue: [], // Ghế các nạn nhân còn lại của đòn diện rộng
    harvestDisplayPool: [], // Các lá Mở Kho công khai, giữ nguyên đến khi kết thúc để client làm tối lá đã lấy.
    harvestPickedCardIds: [],
    duelCasterSeat: 0,
    duelTargetSeat: 0,
    nearDeathVictimSeat: 0,
    nearDeathAttackerSeat: 0,
    nearDeathAskerQueue: [],
    khuyenNongQueue: [],
    khuyenNongPending: null,
    slashesUsedThisTurn: 0,
    turnDamageDealt: false,
    turnDamageDealtAmount: 0,
    anyDamageReceivedThisTurn: false,
    isWineBuffActive: false,
    activeCard: null,
    targetCardSelection: null,
    hichSelection: null,
    thuyTrieuRutSelection: null,
    drumSelection: null,
    drumReveal: null,
    turnStart: null,
    pendingAfterNearDeath: null,
    pendingAfterUatKhi: null,
    uatKhiPending: null,
    uatKhiPreselectQueue: [],
    uatKhiPreselectedTargets: {},
    tranTienPending: null,
    hoPhuTransfers: [],
    uatKhiQueue: [],
    khoiBinhQueue: [],
    huynhTruongQueue: [],
    trungKienQueue: [],
    cotKinhQueue: [],
    trungTietQueue: [],
    trungTietHelpers: [],
    pendingNearDeath: null,
    pendingHanLam: null,
    pendingChainSpread: null,
    actionSeq: 1,
    actionHistory: [{
      seq: 1,
      type: "GAME_START",
        description: `Trận đấu bắt đầu với bộ bài ${deckSize} lá! Ghế 1 được rút thêm ${String(modeRules.id || "").startsWith("dynasty_") ? 2 : 1} lá và bắt đầu lượt.`,
      timestamp: Date.now()
    }],
    lastAction: {
      seq: 1,
      type: "GAME_START",
      description: `Trận đấu bắt đầu với bộ bài ${deckSize} lá! Ghế 1 được rút thêm ${String(modeRules.id || "").startsWith("dynasty_") ? 2 : 1} lá và bắt đầu lượt.`,
      timestamp: Date.now()
    },
    discardTop: null,
    deckCount: deck.length,
    discardCount: 0,
    matchStatsBySeat: ensureMatchStatsBySeat({ players }),
    players,
    _deck: deck, // Bộ bài ẩn trên server
    _discard: discard
  };

  if (bossId) {
    for (const p of players) {
      if (p.seat === (modeId==="guild_boss_solo"?2:4)) {
        const boss = BOSSES[bossId]||GUILD_BOSSES[bossId];
        Object.assign(p, { heroId:"BOSS_" + bossId, generalName:boss.name, userId:"bot_boss", isAI:true, hp:boss.hp, startingHp:boss.hp, maxHp:boss.hp });
      } else {
        const input = normalizedInputs.find(slot => slot.seat === p.seat);
        p.pveRelics = modeId === "boss_coop" ? selectRelics(input.pveRelics, options.bossPointsByUser?.[p.userId] || 0) : [];
        if(p.pveRelics.includes("seal")) {p.maxHp++;p.hp++;p.startingHp++;}
      }
    }
  }
  if (mutatorId) prepareBrawlPlayers(initialState);
  for (const player of players) {
    if (carriedSeats.has(player.seat)) continue;
    const count = (modeRules.id==="campaign_1v1" && !player.isAI ? Math.max(0,Math.min(1,Number(player.campaignMilestone?.intellect?.bonusStartingCards)||0)) : 0) + (!["boss_coop","guild_boss_solo"].includes(modeRules.id) && modeRules.victory === "LAST_TEAM_STANDING" && players.length === 4 && player === players.at(-1) ? 5 : 4) + 0;
    for (let i = 0; i < count && deck.length; i++) player.hand.push(deck.pop());
  }
  initialState.deckCount = deck.length;
  beginBrawlTurn(initialState);
  c1Init(initialState);
  for (const player of players) player.bounty = createBounty(initialState.matchId, player.seat, modeRules.id);
  const firstPlayer = initialState.players.find((player) => player.seat === initialState.turnSeat);
  if (firstPlayer && !carriedSeats.has(firstPlayer.seat)) {
    const is2v2Mode = modeRules.id === "2v2" || modeRules.id === "brawl_weekly";
    const initialDrawCount = mutatorId === "VAN_TIEN" ? 2 : (String(initialState.modeId || "").startsWith("dynasty_") ? 2 : 1);
    const gameStartAction = initialState.actionHistory[0];
    const lastSeat = initialState.players[initialState.players.length - 1]?.seat || 4;
    if (heroHasSkill(firstPlayer, "DUNG_NUOC") || heroHasSkill(firstPlayer, "DAI_VIET") || heroHasSkill(firstPlayer, "CUONG_KY")) {
      if (is2v2Mode && gameStartAction) {
        const desc = `Trận đấu bắt đầu với bộ bài ${deckSize} lá! Ghế ${lastSeat} được chia 5 lá khởi đầu; Ghế ${firstPlayer.seat} bắt đầu lượt (rút cơ bản ${initialDrawCount} lá).`;
        gameStartAction.description = desc;
        if (initialState.lastAction?.type === "GAME_START") initialState.lastAction.description = desc;
      }
      initialState.turnStart = {
        seat: firstPlayer.seat,
        judgementCards: [],
        judgementIndex: 0,
        skipDraw: false,
        skipPlay: false,
        drawCount: initialDrawCount,
        chinhThongResolved: false,
        anDanResolved: false,
        dungNuocResolved: false,
        daiVietResolved: false,
        cuongKyResolved: false,
        cuongKyExtraDraw: 0
      };
      continueTurnStart(initialState);
    } else {
      c1TurnStart(initialState, firstPlayer); firstPlayer.c1FirstCardDone = false;
      const drawResult = executeDrawPhaseDraws(initialState, firstPlayer, initialDrawCount, {
        skipDraw: false,
        allowInteractivePrompts: false
      });
      const lastIsGameStart = initialState.lastAction?.type === "GAME_START";
      if (drawResult.turnStartActivations.length > 0 && gameStartAction) {
        if (!gameStartAction.skillActivations) gameStartAction.skillActivations = [];
        gameStartAction.skillActivations.push(...drawResult.turnStartActivations);
        if (lastIsGameStart && initialState.lastAction) {
          if (!initialState.lastAction.skillActivations) initialState.lastAction.skillActivations = [];
          initialState.lastAction.skillActivations.push(...drawResult.turnStartActivations);
        }
      }
      if (gameStartAction) {
        const desc = is2v2Mode
          ? `Trận đấu bắt đầu với bộ bài ${deckSize} lá! Ghế ${lastSeat} được chia 5 lá khởi đầu; Ghế ${firstPlayer.seat} rút ${drawResult.totalDrawn} lá và bắt đầu lượt.`
          : `Trận đấu bắt đầu với bộ bài ${deckSize} lá! Ghế ${firstPlayer.seat} được rút thêm ${drawResult.totalDrawn} lá và bắt đầu lượt.`;
        gameStartAction.description = desc;
        if (lastIsGameStart && initialState.lastAction) {
          initialState.lastAction.description = desc;
        }
      }
    }
  }
  initialState.uatKhiPreselectQueue = initialState.players
    .filter((p) => heroHasSkill(p, "UAT_KHI") && lowestHpAllySeat(initialState, p.seat) > 0)
    .map((p) => p.seat);
  if (initialState.phase === "PLAY") startNextUatKhiPreselect(initialState);
  return initialState;
}

/**
 * Kiểm tra Optimistic Locking: nếu client gửi expectedVersion thì phải khớp với state.version
 */
export function checkVersion(state, expectedVersion) {
  if (expectedVersion !== undefined && expectedVersion !== null) {
    const exp = parseInt(expectedVersion, 10);
    if (!isNaN(exp) && exp > 0 && state.version !== exp) {
      return {
        error: `Conflict: State version mismatch (expected: ${exp}, current: ${state.version})`,
        code: "VERSION_CONFLICT",
        conflict: true
      };
    }
  }
  return null;
}

function buildStateDelta(state) {
  const action = state.lastAction || {};
  const playedCard = action.card || findCardByIdInState(state, action.cardId);
  return {
    version: state.version,
    actionSeq: state.actionSeq,
    type: action.type,
    casterSeat: action.casterSeat !== undefined ? action.casterSeat : 0,
    targetSeat: action.targetSeat !== undefined ? action.targetSeat : 0,
    targetSeats: Array.isArray(action.targetSeats) ? action.targetSeats.map(Number) : [],
    cardId: action.cardId || "",
    cardName: getCardName(playedCard) || action.cardName || "",
    card: cardSummary(playedCard),
    cards: Array.isArray(action.cards) ? action.cards.map(cardSummary).filter(Boolean) : (playedCard ? [cardSummary(playedCard)].filter(Boolean) : []),
    discardedCount: Number.isFinite(action.discardedCount) ? Number(action.discardedCount) : (Array.isArray(action.cards) ? action.cards.length : (playedCard ? 1 : 0)),
    targetCardId: action.targetCardId || null,
    targetCardName: action.targetCardName || "",
    targetCardZone: action.targetCardZone || "",
    targetCard: action.targetCard || null,
    skillActivations: Array.isArray(action.skillActivations) ? action.skillActivations : [],
    tienThoaiConvert: action.tienThoaiConvert || null,
    originalCardName: action.originalCardName || "",
    aoeName: action.aoeName || "",
    judgeCard: action.judgeCard || null,
    baiCocJudgeCard: action.baiCocJudgeCard || null,
    revealedCard: action.revealedCard || null,
    element: action.element || action.damageElement || "NORMAL",
    damage: Number(action.damage) || 0,
    isWineBuff: action.isWineBuff === true,
    armorEffect: action.armorEffect || "",
    armorChargesRemaining: Number.isFinite(Number(action.armorChargesRemaining)) ? Number(action.armorChargesRemaining) : -1,
    armorExpired: action.armorExpired === true,
    description: action.description,
    targetCard: action.targetCard || null,
    turnSeat: state.turnSeat,
    phase: state.phase,
    turnTimer: state.turnTimer,
    waitingTargetSeat: state.waitingTargetSeat,
    waitingReactionType: state.waitingReactionType,
    waitingTimer: state.waitingTimer,
    nearDeathVictimSeat: state.nearDeathVictimSeat,
    nearDeathAskerQueue: state.nearDeathAskerQueue || [],
    aoeVictimsQueue: state.aoeVictimsQueue || [],
    harvestPickers: state.harvestPickers || [],
    harvestDisplayPool: state.harvestDisplayPool || state.harvestPool || [],
    harvestPickedCardIds: state.harvestPickedCardIds || [],
    slashesUsedThisTurn: state.slashesUsedThisTurn || 0,
    maxSlashesAllowed: getBaseMaxSlashes(state,state.players.find(p => p.seat === state.turnSeat)),
    duelCasterSeat: state.duelCasterSeat || 0,
    duelTargetSeat: state.duelTargetSeat || 0,
    activeCard: state.activeCard,
    deckCount: state._deck ? state._deck.length : state.deckCount,
    discardCount: state._discard ? state._discard.length : state.discardCount,
    discardTop: state.discardTop,
    status: state.status,
    harvestPool: state.harvestPool || [],
    nullifyChain: state.nullifyChain || null,
    targetCardSelection: state.targetCardSelection || null,
    hichSelection: state.hichSelection || null,
    thuyTrieuRutSelection: state.thuyTrieuRutSelection || null,
    uatKhiQueue: state.uatKhiQueue || [],
    uatKhiPending: state.uatKhiPending || null,
    uatKhiPreselectQueue: state.uatKhiPreselectQueue || [],
    uatKhiPreselectedTargets: state.uatKhiPreselectedTargets || {},
    tranTienPending: state.tranTienPending || null,
    drumSelection: state.drumSelection || null,
    drumReveal: state.drumReveal || null,
    actionHistory: (state.actionHistory || []).map((item) => ({
      seq: item.seq,
      type: item.type,
      casterSeat: item.casterSeat || 0,
      targetSeat: item.targetSeat || 0,
      targetSeats: Array.isArray(item.targetSeats) ? item.targetSeats.map(Number) : [],
      cardId: item.cardId || "",
      cardName: item.cardName || "",
      card: item.card ? cardSummary(item.card) : null,
      cards: Array.isArray(item.cards) ? item.cards.map(cardSummary).filter(Boolean) : [],
      skillActivations: Array.isArray(item.skillActivations) ? item.skillActivations : [],
      judgeCard: item.judgeCard || null,
      element: item.element || item.damageElement || "NORMAL",
      damage: Number(item.damage) || 0,
      isMajorDamage: item.isMajorDamage === true,
      description: item.description || ""
    })),
    playerDeltas: state.players.map(p => ({
      seat: p.seat,
      hp: p.hp,
      maxHp: p.maxHp,
      handCount: p.hand ? p.hand.length : 0,
      sucSoiTurnsRemaining: Math.max(0, Number(p.sucSoiTurnsRemaining) || 0),
      namQuocSonHaRangeBuff: Math.max(0, Number(p.namQuocSonHaRangeBuff) || 0),
      extraSlashLimit: Math.max(0, Number(p.extraSlashLimit) || 0),
      isWineBuffActive: !!p.isWineBuffActive,
      wineUsedThisTurn: !!p.wineUsedThisTurn,
      hasAnTich: (p.anTichCards || []).length > 0,
      anTichCount: (p.anTichCards || []).length,
      anTichCards: [],
      isChained: !!p.isChained,
      skillState8190: s8190Sanitize(p, 0),
      aoBaoCharges: Number.isFinite(Number(p.aoBaoCharges))
        ? Math.max(0, Math.min(2, Number(p.aoBaoCharges)))
        : 2,
      equipments: p.equipments || [],
      judgements: p.judgements || [],
      activeSkillsKeys: p.activeSkills ? Object.keys(p.activeSkills) : [],
      activeSkillsValues: p.activeSkills ? Object.values(p.activeSkills) : [],
      usedSkillsKeys: p.usedSkills ? Object.keys(p.usedSkills) : [],
      usedSkillsValues: p.usedSkills ? Object.values(p.usedSkills) : [],
      daiVietColor: p.daiVietColor || "",
      thuPhucCountThisTurn: p.thuPhucCountThisTurn || 0,
      tienPhongUsed: !!p.tienPhongUsed
    }))
  };
}

export function refreshLastDelta(state) {
  if (!state || !state.lastAction) return null;
  state.lastDelta = buildStateDelta(state);
  return state.lastDelta;
}

// Give every accepted action a fresh version, including a pass that only
// advances a response queue.
export function ensureMutationVersion(state, previousVersion) {
  if (!state || state.version !== previousVersion) return state?.version || previousVersion;
  state.version = previousVersion + 1;
  refreshLastDelta(state);
  return state.version;
}

/**
 * Ghi nhận hành động vào lịch sử trận đấu, tăng version state và tạo Delta Update
 */
export function recordAction(state, action) {
  const actionCard = action.card || findCardByIdInState(state, action.cardId);
  if (actionCard) {
    // Snapshot the real card before later state mutations can change it.
    action.card = cardSummary(actionCard);
    const canonicalCardName = getCardName(action.card);
    if (canonicalCardName && !action.tienThoaiConvert && !action.cocNgamConvert) {
      action.cardName = canonicalCardName;
    }
  }
  tableCardResponse(state,action,action.card);
  state.actionSeq = (state.actionSeq || 0) + 1;
  action.seq = state.actionSeq;
  action.timestamp = Date.now();
  state.lastAction = action;
  if (!state.actionHistory) state.actionHistory = [];
  state.actionHistory.push(action);
  if (state.actionHistory.length > 50) state.actionHistory.shift();
  state.version = (state.version || 0) + 1;
  refreshLastDelta(state);
}

/**
 * Tìm người chơi còn sống kế tiếp
 */
export function getNextAliveSeat(state, currentSeat) {
  for (const next of getSeatsAfter(state, currentSeat)) {
    const p = state.players.find(x => x.seat === next);
    if (isLivingPlayer(p)) return next;
  }
  return currentSeat;
}

/**
 * Rút N lá bài từ cọc rút cho 1 người chơi
 */
export function drawCards(state, seat, count = 2, allowDying = false) {
  const p = state.players.find(x => x.seat === seat);
  if (!p || (p.hp <= 0 && !allowDying)) return [];

  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (state._deck.length === 0) {
      if (state._discard.length > 0) {
        state._deck = shuffle(state._discard);
        state._discard = [];
      } else {
        break;
      }
    }
    const card = state._deck.pop();
    if (card) {
      if (p.activeSkills && p.activeSkills["Chế Nỏ"] && cardColor(card.suit) === "BLACK") {
          card.orig_name = card.name;
          card.orig_subType = card.subType;
          card.orig_category = card.category;
          card.orig_desc = card.desc;
          card.name = "Nỏ Thần Kim Quy";
          card.subType = CARD_SUBTYPES.WEAPON;
          card.category = CARD_CATEGORIES.EQUIPMENT;
          card.desc = "Tầm 1. Không giới hạn số Trảm trong lượt";
      }
      p.hand.push(card);
      drawn.push(card);
      const context = camLacActions.get(state);
      if (context && !context.settling && cardColor(card.suit) === "BLUE") {
        const owner = context.owners.find(owner => owner.player === p);
        if (owner && !owner.cards.some(held => held.id === card.id)) owner.cards.push(card);
      }
    }
  }
  state.deckCount = state._deck.length;
  return drawn;
}

function discardCard(state, card, reveal = true) {
    if (!card) return;
    if (card.virtual || card.isVirtual) return;
    if (card.originalCardId) { const orig = findCardByIdInDeck(card.originalCardId); if (orig) card = orig; }
    if (card.waterWeaponResolved) {
      const { waterWeaponResolved, waterWeaponConvert, ...physical } = card;
      card = waterWeaponConvert ? { ...physical, name:"Trảm", subType:CARD_SUBTYPES.ATTACK_NORMAL, element:"NORMAL" } : physical;
    }
    if (card.orig_name) {
        card.name = card.orig_name;
        card.subType = card.orig_subType;
        card.category = card.orig_category;
        card.desc = card.orig_desc;
        delete card.orig_name; delete card.orig_subType; delete card.orig_category; delete card.orig_desc;
    }
    const _in6170 = state.players.some((x) => (x.s6170 && ([...(x.s6170.thienBinh||[]), ...(x.s6170.khacBia||[]), x.s6170.hamTu, x.s6170.truyenDaoBook?.card].some((c) => c && c.id === card.id)))
      || (x.s91100 && ([...(x.s91100.bases||[]), x.s91100.boat?.card, x.s91100.matVu].some((c) => c && c.id === card.id)))
      || c1HiddenCards(x).some((c) => c && c.id === card.id));
    if (_in6170) return;
    if (state.c1CongSteal && state.c1CongSteal.cardId === card.id) {
      const _nang = state.players.find((x) => x.seat === state.c1CongSteal.seat && isLivingPlayer(x));
      state.c1CongSteal = null;
      if (_nang) { _nang.hand.push(card); return; }
    }
    if ((state.choiceQueue || []).some((i) => i?.card?.id === card.id)) return;
    if (state.pendingSkill6170?.card?.id === card.id) return;
    if (typeof s7180HiddenCard === "function" && s7180HiddenCard(state, card)) return;
    // Mộng Lục: người khác bỏ bài -> lấy 1 lá úp làm Trang Sách (1/vòng, tối đa 3)
    const _mongLuc = (state.players || []).find((x) => isLivingPlayer(x) && heroHasSkill(x, "MONG_LUC")
      && x.seat !== state.turnSeat && !s7180(x).roundUsed.MongLuc && s7180(x).trangSach.length < 3);
    if (_mongLuc) {
      s7180(_mongLuc).roundUsed.MongLuc = true;
      if (s6170IsHuman(_mongLuc)) {
        enqueueChoice(state, { kind: "MONG_LUC_COLLECT", ownerSeat: _mongLuc.seat, casterSeat: _mongLuc.seat, card,
          skillName: "Mộng Lục", title: "📖 MỘNG LỤC: GHI TRANG SÁCH?",
          desc: `📖 Lá [${card.name}] vừa bị bỏ. Ghi thành Trang Sách úp (${s7180(_mongLuc).trangSach.length}/3) hay bỏ qua? Hết giờ sẽ tự ghi.` });
      } else {
        s7180(_mongLuc).trangSach.push(card);
        recordAction(state, { type: "MONG_LUC_COLLECT", casterSeat: _mongLuc.seat,
          skillActivations: [{ name: "Mộng Lục", seat: _mongLuc.seat }],
          description: `📖 <b>${_mongLuc.generalName}</b> ghi thêm 1 Trang Sách [Mộng Lục] (${s7180(_mongLuc).trangSach.length}/3).` });
      }
      return;
    }
    if (s6170OnScrollDiscarded(state, card)) { s6170OnCardLeavesHand(state, 0, card); return; }
    s6170OnCardLeavesHand(state, 0, card);
    if (state._discard.some((c) => c.id === card.id)) return;
    state._discard.push(card);
  state.discardTop = {
    id: reveal ? card.id : "HIDDEN",
    name: reveal ? card.name : "Lá úp",
    suit: reveal ? card.suit : "",
    rank: reveal ? card.rank : 0
  };
  state.discardCount = state._discard.length;
}

function ensureDrawPile(state) {
  if (state._deck.length === 0 && state._discard.length > 0) {
    state._deck = shuffle(state._discard);
    state._discard = [];
    state.discardCount = 0;
  }
}

function takeRandomCard(zone, predicate) {
  const indexes = [];
  for (let index = 0; index < zone.length; index++) if (predicate(zone[index])) indexes.push(index);
  if (indexes.length === 0) return null;
  return zone.splice(indexes[Math.floor(Math.random() * indexes.length)], 1)[0];
}

function hasHorse(player) {
  return (player?.equipments || []).some((card) =>
    card.subType === CARD_SUBTYPES.OFFENSIVE_HORSE || card.subType === CARD_SUBTYPES.DEFENSIVE_HORSE);
}

function hasHorseOrArmor(player) {
  return (player?.equipments || []).some((card) =>
    card.subType === CARD_SUBTYPES.ARMOR
    || card.subType === CARD_SUBTYPES.OFFENSIVE_HORSE
    || card.subType === CARD_SUBTYPES.DEFENSIVE_HORSE);
}

function hasArmor(player) {
  return (player?.equipments || []).some((card) => card.subType === CARD_SUBTYPES.ARMOR);
}

function getKhoanGianValue(player) {
  const x = Math.floor((player?.equipments || []).length / 2); // Khoan Gian nerf 40/60
  return x;
}

export function getHandLimit(player) {
  if (player?.permanentHandLimit !== undefined && player?.permanentHandLimit !== null && Number.isFinite(Number(player.permanentHandLimit))) {
    return Number(player.permanentHandLimit);
  }
  let limit = Math.max(0, Number(player?.hp) || 0) + (player?.pveRelics?.includes("book") ? 1 : 0);
  limit += Math.max(0, Number(player?.level2HandLimitBonus) || 0);
  if (heroHasSkill(player, "TUNG_NGHIA") && hasHorseOrArmor(player)) limit += 1;
  if (heroHasSkill(player, "KHOAN_GIAN")) limit += getKhoanGianValue(player);
  if (heroHasSkill(player, "THAI_BINH_LY_CONG_UAN") && player.thaiBinhBuff) limit += player.thaiBinhBuff;
  if (heroHasSkill(player, "LUONG_QUOC")) limit = Math.max(limit, (Number(player.maxHp) || 3) + 1);
  if (heroHasSkill(player, "NGHE_AN")) limit += Math.min(3, (player?.s91100?.bases || []).length);
  if (heroHasSkill(player, "MO_DAT")) limit += Math.min(3, (player?.chua1?.bai || []).length);
  if (player?.c1AnBienTurn) limit += 1;
  if (heroHasSkill(player, "NAM_DE") && player.chua1?.namDe)
    limit += (player.chua1.anVanFlipped ? 0 : 1) + (player.chua1.anVoFlipped ? 0 : 1);
  limit -= Math.min(2, s8190(player).vayMarks.length); // Vây Thành
  return Math.max(0, limit);
}

function triggerXungDe(state, player) {
  if (!player || !heroHasSkill(player, "XUNG_DE") || player.usedSkills?.XungDe) return false;
  if (!player.usedSkills) player.usedSkills = {};
  player.usedSkills.XungDe = true;
  if (player.hp < player.maxHp || player.hp <= 0) return false;
  drawCards(state, player.seat, 2);
  recordAction(state, {
    type: "XUNG_DE_TRIGGERED",
    casterSeat: player.seat,
    skillActivations: [{ name: "Xưng Đế", seat: player.seat }],
    description: `👑 <b>${player.generalName}</b> không bị thương (${player.hp}/${player.maxHp} Máu), cuối lượt kích hoạt [Xưng Đế] rút 2 lá bài.`
  });
  return true;
}

function triggerKhoanGianAfterDiscard(state, player) {
  if (!heroHasSkill(player, "KHOAN_GIAN") || player.usedSkills?.KhoanGian) return;
  if (!player.usedSkills) player.usedSkills = {};
  player.usedSkills.KhoanGian = true;
  const drawCount = getKhoanGianValue(player);
  drawCards(state, player.seat, drawCount);
  recordAction(state, {
    type: "KHOAN_GIAN_DRAW",
    casterSeat: player.seat,
    drawCount,
    skillActivations: [{ name: "Khoan Giản", seat: player.seat }],
    description: `📚 ${player.generalName} kích hoạt [Khoan Giản] sau Giai đoạn Bỏ bài, rút ${drawCount} lá.`
  });
}

function parseSkillCardIds(cardId) {
  return [...new Set(String(cardId || "").split("|").map((id) => id.trim()).filter(Boolean))];
}

function triggerDeNghiep(state, casterSeat, targetSeat) {
  const caster = state.players.find((player) => player.seat === Number(casterSeat));
  if (!isLivingPlayer(caster) || caster.seat === Number(targetSeat) || !heroHasSkill(caster, "DE_NGHIEP")) return;
  drawCards(state, caster.seat, 1);
  recordAction(state, {
    type: "DE_NGHIEP_DRAW",
    casterSeat: caster.seat,
    targetSeat: Number(targetSeat),
    skillActivations: [{ name: "Đế Nghiệp", seat: caster.seat }],
    description: `👑 ${caster.generalName} kích hoạt [Đế Nghiệp], rút 1 lá sau khi gây sát thương đơn mục tiêu bằng Cẩm Nang.`
  });
}

export function getDistance(state, fromSeat, toSeat) {
  if (fromSeat === toSeat) return 0;
  const livingPlayers = (state.players || [])
    .filter(isLivingPlayer)
    .sort((left, right) => left.seat - right.seat);
  let fromIndex = livingPlayers.findIndex((player) => player.seat === fromSeat);
  let toIndex = livingPlayers.findIndex((player) => player.seat === toSeat);
  // Tây Đô: đổi vị trí tính khoảng cách (không đổi thứ tự lượt)
  for (const x of livingPlayers) {
    const td = x.s7180?.tayDo;
    if (td && (fromSeat === td.ownerSeat || fromSeat === td.targetSeat || toSeat === td.ownerSeat || toSeat === td.targetSeat)) {
      const swapSeat = (seat) => seat === td.ownerSeat ? td.targetSeat : seat === td.targetSeat ? td.ownerSeat : seat;
      fromIndex = livingPlayers.findIndex((player) => player.seat === swapSeat(fromSeat));
      toIndex = livingPlayers.findIndex((player) => player.seat === swapSeat(toSeat));
      break;
    }
  }
  if (fromIndex < 0 || toIndex < 0 || livingPlayers.length <= 1) {
    return Number.POSITIVE_INFINITY;
  }

  const count = livingPlayers.length;
  const clockwiseDistance = (toIndex - fromIndex + count) % count;
  const counterClockwiseDistance = (fromIndex - toIndex + count) % count;
  let distance = Math.min(clockwiseDistance, counterClockwiseDistance);
  const from = livingPlayers[fromIndex];
  const to = livingPlayers[toIndex];
  distance += (from.equipments || [])
    .filter((equipment) => equipment.subType === CARD_SUBTYPES.OFFENSIVE_HORSE)
    .reduce((total, equipment) => total + (Number(equipment.distMod) || -1), 0);
  distance += (fromSeat === 4 && state.bossId === "O_MA_NHI" || heroHasSkill(from, "THIET_KY") ? [] : to.equipments || [])
    .filter((equipment) => equipment.subType === CARD_SUBTYPES.DEFENSIVE_HORSE)
    .reduce((total, equipment) => total + (Number(equipment.distMod) || 1), 0);
  const duHangMarks = Math.max(0, Number(to.s91100?.hangMarks) || 0);
  if (duHangMarks > 0 && from.seat !== to.seat && areTeammatesInState(state, from.seat, to.s91100?.hangOwnerSeat || 0)) distance -= duHangMarks;
  if (heroHasSkill(to, "CHIEN_TUONG")) {
    distance += 1;
  }
  if (heroHasSkill(to, "NGU_TUONG")) {
    distance += (to.equipments || []).some((e) => String(e.name || "").includes("Voi Chiến")) ? 2 : 1;
  }
  const lanTraiPair = (from.s6170?.lanTrai?.targetSeat === to.seat) || (to.s6170?.lanTrai?.targetSeat === from.seat);
  if (lanTraiPair) return 1;
  if (from.c1MoDatPenaltySeat && from.c1MoDatPenaltySeat === to.seat) distance += 1;
  if (to.c1AnBienTurn && !areTeammatesInState(state, from.seat, to.seat)) distance += 1;
  if (heroHasSkill(to, "DO_DONG") && to.chua1?.dongChu) distance += 2;
  if (heroHasSkill(to, "NAM_DE") && to.chua1?.namDe && !areTeammatesInState(state, from.seat, to.seat))
    distance += (to.chua1.anVanFlipped ? 0 : 1) + (to.chua1.anVoFlipped ? 0 : 1);
  const maxEquips = Math.max(0, ...(state.players || []).filter(isLivingPlayer).map(p => (p.equipments || []).length));
  if (heroHasSkill(from, "PHO_VUONG") && (from.equipments || []).length >= maxEquips) {
    distance -= 1;
  }
  if (heroHasSkill(to, "PHO_VUONG") && (to.equipments || []).length >= maxEquips) {
    distance += 1;
  }
  if (heroHasSkill(from, "XA_THUAN")) {
    distance -= 2;
  }
  if (heroHasSkill(to, "CO_THU") && hasArmor(to) && from.seat !== to.seat) {
    distance += 2; // Co Thu buff 40/60
  }
  if (heroHasSkill(from, "KY_CHIEN")) distance -= 1; // Kỵ Chiến
  // Vây Thành: mỗi dấu Vây khiến khoảng cách từ đồng minh của Đặng Tất tới họ -1.
  for (const ownerSeat of s8190(to).vayMarks) {
    if (areTeammatesInState(state, from.seat, ownerSeat)) distance -= 1;
  }
  return Math.max(1, distance);
}

function hasWeaponRange(state, fromSeat, toSeat) {
  const from = state.players.find((player) => player.seat === fromSeat);
  const to = state.players.find((player) => player.seat === toSeat);
  if (!from || !to) return false;
  if (heroHasSkill(from, "NO_DINH") && from.hp <= 3) return true;
  if (heroHasSkill(from, "TU_CHIEN") && from.chua1?.tuChien > 0) return true;
  if (from.c1KhiBuff) return true;
  const _lyC1 = c1Owner(state, "LAP_TRIEU");
  if (_lyC1 && _lyC1.chua1?.anVoSeat === fromSeat && getDistance(state, fromSeat, toSeat) <= 2) return true;
  if (from.c1AnBienTurn && getDistance(state, fromSeat, toSeat) <= 2) return true;
  const weapons = (from.equipments || []).filter((equipment) => equipment.subType === CARD_SUBTYPES.WEAPON);
  const weaponRange = (weapon) => {
    const isNoThan = weapon && (
      String(weapon.name || weapon.cardName || "").includes("Nỏ Thần")
        || String(weapon.id || "").toLowerCase().includes("nothan")
        || String(weapon.desc || "").includes("Không giới hạn số Trảm")
    );
    return isNoThan ? 1 : (weapon && Number.isFinite(Number(weapon.range)) ? Number(weapon.range) : 1);
  };
  const range = heroHasSkill(from, "LUC_DICH") && weapons.length > 1
    ? weapons.reduce((total, weapon) => total + weaponRange(weapon), 0)
    : weaponRange(weapons[0]);
  if (s8190(to).ham?.ownerSeat === fromSeat) return true; // Địa Đạo: Trảm bỏ qua khoảng cách
  const distance = getDistance(state, fromSeat, toSeat);
  if (heroHasSkill(from, "THUONG_TUONG")) {
    const hasOffensive = (from.equipments || []).some(e => e.subType === CARD_SUBTYPES.OFFENSIVE_HORSE);
    const hasDefensive = (from.equipments || []).some(e => e.subType === CARD_SUBTYPES.DEFENSIVE_HORSE);
    if (hasOffensive && hasDefensive) return true;
  }
  const truyenNgheBonus = (from.s7180?.truyenNghe?.mode === "CONG" && !from.s7180.truyenNghe.used) ? 1 : 0;
  return distance <= range + truyenNgheBonus + (isSucSoiActive(from) ? 1 : 0) + (Number(from.namQuocSonHaRangeBuff) || 0);
}

// Rank targets using the current board instead of taking the first living seat.
// This keeps AI decisions useful in both team and dynasty games.
function aiTargetScore(state, ai, target, purpose = "attack") {
  if (!ai || !target || !isLivingPlayer(target) || aiKnownTeammates(state, ai.seat, ai.seat, target.seat)) return -Infinity;
  let score = 0;
  const missingHp = Math.max(0, (Number(target.maxHp) || 4) - (Number(target.hp) || 0));
  const handSize = (target.hand || []).length;
  const equipmentCount = (target.equipments || []).length;
  const judgementCount = (target.judgements || []).length;

  if (target.hp <= 1) score += 1000;
  score += missingHp * 45;
  score += equipmentCount * (purpose === "disrupt" ? 55 : 18);
  score += Math.min(handSize, 5) * (purpose === "disrupt" ? 24 : 5);
  score += judgementCount * (purpose === "disrupt" ? 45 : 10);
  score -= Math.max(0, getDistance(state, ai.seat, target.seat) - 1) * 12;

  if (String(state.modeId || "").startsWith("dynasty_")) {
    const knownTargetRole = aiKnownRole(state, ai.seat, target);
    const suspicion = aiSuspicionScore(state, ai, target);
    if (ai.role === "REBEL") {
      score += knownTargetRole === "KING" ? 2600 : -Math.max(0, suspicion) / 2;
    } else if (ai.role === "SPY") {
      const livingOthers = state.players.filter((player) =>
        isLivingPlayer(player) && player.seat !== ai.seat && aiKnownRole(state, ai.seat, player) !== "KING"
      ).length;
      score += knownTargetRole === "KING"
        ? (livingOthers > 0 ? -1400 : 2600)
        : suspicion;
    } else if (ai.role === "KING" || ai.role === "LOYALIST") {
      score += knownTargetRole === "KING" ? -1800 : suspicion;
    }
  }
  return score;
}

function selectBestAiTarget(state, ai, candidates, purpose = "attack") {
  return (candidates || [])
    .filter((target) => isLivingPlayer(target) && !aiKnownTeammates(state, ai.seat, ai.seat, target.seat))
    .map((target) => ({ target, score: aiTargetScore(state, ai, target, purpose) }))
    .sort((left, right) => right.score - left.score || left.target.seat - right.target.seat)[0]?.target || null;
}

function hasBachDangBoat(player) {
  return !!findEquipmentByRule(player, 'thuyen_bach_dang');
}

function cardColor(suit) {
  const s = String(suit || "").trim().toLowerCase();
  if (s === "heart" || s === "co" || s === "cơ" || s === "đỏ" || s === "do" || s === "red" || s === "♥") return "RED";
  if (s === "diamond" || s === "ro" || s === "rô" || s === "cam" || s === "orange" || s === "vàng" || s === "vang" || s === "trắng" || s === "trang" || s === "white" || s === "♦") return "ORANGE";
  if (s === "club" || s === "chuon" || s === "chuồn" || s === "tep" || s === "tép" || s === "xanh dương" || s === "xanh duong" || s === "blue" || s === "xanh" || s === "green" || s === "yellow" || s === "♣") return "BLUE";
  if (s === "spade" || s === "bich" || s === "bích" || s === "đen" || s === "den" || s === "black" || s === "♠") return "BLACK";
  return "";
}

function daiVietColorChoices() {
  return [["RED", "Đỏ", "Đỏ"], ["ORANGE", "Cam", "Cam"],
    ["BLUE", "Xanh Dương", "Xanh Dương"], ["BLACK", "Đen", "Đen"]].map(([color, label, suit]) => ({
    id: `DAI_VIET:${color}`, name: `Đại Việt: ${label}`, suit, rank: 0,
    category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.DODGE,
    label,
    desc: `Chọn màu ${label} để kích hoạt skill Đại Việt. Mỗi khi đánh lá cùng màu trong lượt này, bạn rút 1 lá.`
  }));
}

function startDaiVietColorChoice(state, player) {
  const options = daiVietColorChoices().map((card) => ({
    token: card.id,
    // Reuse the generic card-picker UI used by the client. The token still
    // carries the selected color and is handled as a Đại Việt choice server-side.
    zone: "EQUIPMENT",
    label: card.name,
    card
  }));
  state.targetCardSelection = {
    selectionId: `DAI_VIET:${player.seat}:${state.turnNumber || state.turnIndex || 0}:${Date.now()}`,
    chooserSeat: player.seat,
    targetSeat: player.seat,
    operation: "COLOR",
    effectType: "DAI_VIET_COLOR",
    cardName: "Đại Việt",
    promptKind: "SKILL_COLOR_PICKER",
    skillName: "Đại Việt",
    skillDescription: "Chọn 1 màu để kích hoạt skill Đại Việt. Mỗi khi đánh lá cùng màu trong lượt này, bạn rút 1 lá.",
    title: "🎨 ĐẠI VIỆT: CHỌN MÀU",
    description: "Chọn 1 màu để kích hoạt skill Đại Việt. Mỗi khi đánh lá cùng màu trong lượt này, bạn rút 1 lá.",
    compact: true,
    avoidHandOverlap: true,
    panelSize: "SMALL",
    placement: "ABOVE_HAND",
    maxWidth: 360,
    ui: {
      kind: "DAI_VIET_COLOR",
      title: "🎨 ĐẠI VIỆT: CHỌN MÀU",
      description: "Chọn 1 màu để kích hoạt skill Đại Việt. Mỗi khi đánh lá cùng màu trong lượt này, bạn rút 1 lá.",
      compact: true,
      avoidHandOverlap: true,
      panelSize: "SMALL",
      placement: "ABOVE_HAND",
      maxWidth: 360
    },
    options
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = player.seat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
}

function isRedCardSuit(suit) {
  const c = cardColor(suit);
  if (c === "RED") return true;
  const s = String(suit || "").trim().toLowerCase();
  return s === "heart" || s === "co" || s === "cơ" || s === "đỏ" || s === "do" || s === "red" || s === "♥";
}

function isBlackCardSuit(suit) {
  const c = cardColor(suit);
  if (c === "BLACK" || c === "BLUE") return true;
  const s = String(suit || "").trim().toLowerCase();
  return s === "spade" || s === "club" || s === "bich" || s === "chuon" || s === "tep" || s === "black" || s === "♠" || s === "♣";
}

function sameCardColor(leftSuit, rightSuit) {
  const leftColor = cardColor(leftSuit);
  return leftColor !== "" && leftColor === cardColor(rightSuit);
}

function getEquippedWeapon(player, nameFragment = "") {
  if (!player) return null;
  return (player.equipments || []).find((equipment) =>
    equipment.subType === CARD_SUBTYPES.WEAPON
      && (!nameFragment || equipment.name?.includes(nameFragment))
  ) || null;
}

function hasEquippedZhuge(player) {
  if (!player || !Array.isArray(player.equipments)) return false;
  return player.equipments.some(e =>
    (e.subType === CARD_SUBTYPES.WEAPON || e.category === CARD_CATEGORIES.EQUIPMENT) && (
      (e.name && (e.name.includes("Nỏ Thần") || e.name.includes("No Than") || e.name.includes("Nỏ"))) ||
      (e.cardName && (e.cardName.includes("Nỏ Thần") || e.cardName.includes("No Than") || e.cardName.includes("Nỏ"))) ||
      (e.id && e.id.toLowerCase().includes("nothan")) ||
      (e.desc && e.desc.includes("Không giới hạn số Trảm"))
    )
  );
}

function getEquippedArmor(player, nameFragment = "") {
  if (!player) return null;
  return (player.equipments || []).find((equipment) =>
    equipment.subType === CARD_SUBTYPES.ARMOR
      && (!nameFragment || equipment.name?.includes(nameFragment))
  ) || null;
}

function getEquippedKhienMay(player) {
  if (!player || !Array.isArray(player.equipments)) return null;
  return player.equipments.find(e =>
    (e.subType === CARD_SUBTYPES.ARMOR) && (
      (e.name && (e.name.includes("Khiên Mây") || e.name.includes("Khien May") || e.name.includes("Khiên"))) ||
      (e.cardName && (e.cardName.includes("Khiên Mây") || e.cardName.includes("Khien May") || e.cardName.includes("Khiên"))) ||
      (e.id && e.id.toLowerCase().includes("khienmay")) ||
      (e.desc && (e.desc.includes("Khiên Mây") || e.desc.includes("chất Đỏ tự động Đỡ") || e.desc.includes("màu Đỏ hoặc Cam") || e.desc.includes("lớn hơn 4")))
    )
  ) || null;
}

function isHoPhuEquipment(equipment) {
  if (!equipment || equipment.subType !== CARD_SUBTYPES.BRONZE_DRUM) return false;
  const name = String(equipment.name || "");
  const id = String(equipment.id || "");
  return name.includes("Hổ Phù") || id.includes("HoPhu");
}

function isBronzeDrumEquipment(equipment) {
  return Boolean(equipment && equipment.subType === CARD_SUBTYPES.BRONZE_DRUM && !isHoPhuEquipment(equipment));
}

function isDamageCard(card) {
  if (!card) return false;
  if (isSlash(card)) return true;
  if ([
    CARD_SUBTYPES.BLOOD_BATTLE,
    CARD_SUBTYPES.ARROW_RAIN,
    CARD_SUBTYPES.BARBARIAN_INVASION,
    CARD_SUBTYPES.GIAC_TOI,
    CARD_SUBTYPES.DAI_HONG_THUY,
    CARD_SUBTYPES.BAI_COC_BACH_DANG
  ].includes(card.subType)) return true;
  return false;
}

function isThoBinhBlockedRank(card) {
  if (card?.rank === undefined || card?.rank === null || card?.rank === "") return false;
  const rankNum = Number(card.rank);
  return Number.isFinite(rankNum) && rankNum >= 0 && rankNum <= 5;
}

function canUseCardAsSlash(player, card) {
  if (!card) return false;
  if (isSlash(card)) return true;
  if (heroHasSkill(player, "THAN_CHINH_LY_PHAT_MA")) return true;
  if (heroHasSkill(player, "TIEN_THOAI") && isDodge(card)) return true;
  if (heroHasSkill(player, "SON_CHIEN") && card.category === CARD_CATEGORIES.EQUIPMENT) return true;
  if (heroHasSkill(player, "COC_NGAM") && cardColor(card.suit) === "BLACK") return true;
  return false;
}

function findReactionSlashChoice(player, cardId = null, { includeEquipment = true, excludeId = "" } = {}) {
  if (!player) return null;
  const hand = player.hand || [];
  const equips = includeEquipment && heroHasSkill(player, "SON_CHIEN") ? (player.equipments || []) : [];
  if (cardId !== null && cardId !== undefined && cardId !== "") {
    const hIdx = hand.findIndex((c) => c.id !== excludeId && (c.id === cardId || c.name === cardId) && canUseCardAsSlash(player, c));
    if (hIdx >= 0) return { zone: "HAND", index: hIdx, card: hand[hIdx] };
    const eIdx = equips.findIndex((c) => c.id !== excludeId && (c.id === cardId || c.name === cardId) && c.category === CARD_CATEGORIES.EQUIPMENT);
    if (eIdx >= 0) return { zone: "EQUIPMENT", index: eIdx, card: equips[eIdx] };
    return null;
  }
  const hIdx = hand.findIndex((c) => c.id !== excludeId && canUseCardAsSlash(player, c));
  if (hIdx >= 0) return { zone: "HAND", index: hIdx, card: hand[hIdx] };
  const eIdx = equips.findIndex((c) => c.id !== excludeId && c.category === CARD_CATEGORIES.EQUIPMENT);
  if (eIdx >= 0) return { zone: "EQUIPMENT", index: eIdx, card: equips[eIdx] };
  return null;
}

function consumeReactionSlashChoice(player, choice) {
  if (!choice) return null;
  const card = choice.zone === "EQUIPMENT"
    ? player.equipments.splice(choice.index, 1)[0]
    : player.hand.splice(choice.index, 1)[0];
  if (!card) return null;
  const isTienThoai = heroHasSkill(player, "TIEN_THOAI") && isDodge(card);
  const isSonChien = heroHasSkill(player, "SON_CHIEN") && card.category === CARD_CATEGORIES.EQUIPMENT && (choice.zone === "EQUIPMENT" || !isSlash(card));
  const isCocNgam = !isSonChien && heroHasSkill(player, "COC_NGAM") && cardColor(card.suit) === "BLACK" && !isSlash(card);
  const isThanChinh = !isTienThoai && !isSonChien && !isCocNgam && heroHasSkill(player, "THAN_CHINH_LY_PHAT_MA") && !isSlash(card);
  return { card, fromEquipment: choice.zone === "EQUIPMENT", isTienThoai, isSonChien, isCocNgam, isThanChinh };
}

function canUseCardAsDodge(player, card) {
  if (isDodge(card)) return true;

  const rawHeroId = String(player?.heroId ?? "").trim().toUpperCase();
  const heroId = normalizeHeroId(player?.heroId, player?.generalName);
  const heroName = String(player?.generalName ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Đ/g, "D")
    .replace(/đ/g, "d")
    .trim()
    .toUpperCase();
  const isLyThuongKiet = heroId === "LY_THUONG_KIET"
    || rawHeroId === "LY_THUONG_KIET"
    || heroName === "LY THUONG KIET";
  const isNguyenCanhChan = heroId === "HERO_83"
    || rawHeroId === "NGUYEN_CANH_CHAN"
    || heroName === "NGUYEN CANH CHAN";

  if (heroHasSkill(player, "THUY_BINH") && cardColor(card?.suit) === "BLUE") return true;
  if (heroHasSkill(player, "TRAN_THU") && card?.category === CARD_CATEGORIES.EQUIPMENT) return true;
  if (heroHasSkill(player, "TIEN_THOAI") && isSlash(card)) return true;

  return (isLyThuongKiet && isSlash(card))
    || (isNguyenCanhChan && card?.suit === "Xanh Dương");
}

function canUseCardAsDodgeAgainstSlash(player, card, attacker, slashCard, gameState = null) {
  if (!canUseCardAsDodge(player, card)) return false;
  if (getEquippedWeapon(attacker, "Súng Thần Công") && Number(card?.rank || 0) < 5) return false;
  if (heroHasSkill(attacker, "TRUC_CHIEN") && Number(card?.rank || 0) < 5) return false;
  if (heroHasSkill(attacker, "THO_BINH")) {
    const dist = (gameState && gameState.players) ? getDistance(gameState, attacker?.seat, player?.seat) : getDistance({ players: [attacker, player] }, attacker?.seat, player?.seat);
    if (dist <= 2 && isThoBinhBlockedRank(card)) return false;
  }
  return true;
}

function maybeStartVanSachPrompt(state) {
  if (state.phase !== "PLAY") return false;
  const owner = state.players.find((player) =>
    player?.usedSkills?.VanSachPending
    && player.hp > 0
    && heroHasSkill(player, "VAN_SACH")
  );
  if (!owner) return false;
  owner.usedSkills.VanSachPending = false;
  if (!owner.hand?.length) return false;
  state.phase = "AWAIT_VAN_SACH";
  state.waitingTargetSeat = owner.seat;
  state.waitingReactionType = "VAN_SACH";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  state.pendingVanSach = {
    seat: owner.seat,
    lastScroll: owner.usedSkills?.VanSachLastScroll ? { ...owner.usedSkills.VanSachLastScroll } : null
  };
  const lastScrollCard = owner.usedSkills?.VanSachLastScroll?.card;
  const replayDesc = lastScrollCard?.name ? ` hoặc dùng lại cẩm nang [${lastScrollCard.name}]` : "";
  recordAction(state, {
    type: "VAN_SACH_PROMPT",
    casterSeat: owner.seat,
    skillActivations: [{ name: "Văn Sách", seat: owner.seat }],
    description: `📚 ${owner.generalName} đã dùng Cẩm Nang thứ ${owner.usedSkills?.CamNangUsedThisTurn || 2} trong lượt (Văn Sách tối đa 2 lần/lượt), có thể bỏ 1 lá trên tay để rút 3 lá, giữ 2 lá tốt nhất${replayDesc}.`
  });
  return true;
}

function resetWaitingState(state, clearActiveCard = true) {
  if (state.phase === "AWAIT_SKILL_8190") return; // prompt 81-90 chưa trả lời, không ghi đè
  // Hấp hối/Hịch Nghĩa/Trung Kiên chưa xét cứu xong: không ghi đè về PLAY.
  // Ghi đè ở đây từng làm mất luồng cứu (nearDeathVictimSeat mồ côi, người
  // hp=0 vẫn isAlive nên checkGameOver bị chặn và trận treo vô hạn).
  if (["AWAIT_NEAR_DEATH", "AWAIT_HICH_NGHIA_REVIVE", "AWAIT_TRUNG_KIEN"].includes(state.phase)) return;
  if (state.pendingHamTuPlay && state.phase !== "AWAIT_SKILL_6170") {
    const play = state.pendingHamTuPlay;
    state.pendingHamTuPlay = null;
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    state.waitingReactionType = "NONE";
    const casterAlive = state.players.find((x) => x.seat === play.casterSeat);
    if (isLivingPlayer(casterAlive) && state.turnSeat === play.casterSeat && state.status !== "FINISHED") {
      const res = handlePlayCard(state, play.casterSeat, play.cardId, play.targetSeat, play.payload);
      if (res && !res.error) return;
    }
  }
  state.phase = "PLAY";
  state.waitingTargetSeat = 0;
  state.waitingReactionType = "NONE";
  state.waitingTimer = 0;
  state.turnTimer = 40;
  state.timerStartAt = Date.now();
  if (clearActiveCard) state.activeCard = null;
  maybeStartVanSachPrompt(state);
  startNextKhuyenNongPrompt(state);
  if (state.phase === "PLAY") maybeStartQueued6170Prompt(state);
  if (state.phase === "PLAY") {
    s8190SlashEnded(state); // Hầm sập + xét Mã Yên sau khi Trảm kết thúc
    if (state.phase === "PLAY") s8190TryMaYenPrompt(state);
    if (state.phase === "PLAY" && state.s8190DeferredDamage) s8190ResumeDeferredDamage(state);
  }
  refreshLastDelta(state);
}


// ===== Skill tướng 61-70 (Hồng Hộc ... Chiêu Dụ) =====
function s6170(player) {
  if (!player.s6170 || typeof player.s6170 !== "object") player.s6170 = {};
  const s = player.s6170;
  if (!Array.isArray(s.thienBinh)) s.thienBinh = [];
  if (!Array.isArray(s.khacBia)) s.khacBia = [];
  return s;
}
function s6170Used(player, key) { return Boolean(player.usedSkills?.[key]); }
function s6170MarkUsed(player, key) { player.usedSkills = player.usedSkills || {}; player.usedSkills[key] = true; }
function preservePendingPromptCard(state, nextSkill, nextPending = {}) {
  const old = state.pendingSkill6170;
  if (!old) return;
  if (old.skill === nextSkill && old.card?.id && old.card.id === nextPending.card?.id) return;
  const cards = [];
  if (old.card?.id) cards.push(old.card);
  if (Array.isArray(old.revealed)) cards.push(...old.revealed.filter((c) => c?.id));
  for (const card of cards) {
    const inDiscard = (state._discard || []).some((c) => c.id === card.id);
    const inQueue = (state.khacBiaOfferQueue || []).some((q) => q?.card?.id === card.id)
      || (state.choiceQueue || []).some((q) => q?.card?.id === card.id);
    const inHand = (state.players || []).some((pl) => (pl.hand || []).some((c) => c.id === card.id));
    if (inDiscard || inQueue || inHand) continue;
    if (old.skill === "KHAC_BIA_COLLECT") {
      state.khacBiaOfferQueue = Array.isArray(state.khacBiaOfferQueue) ? state.khacBiaOfferQueue : [];
      state.khacBiaOfferQueue.push({ ownerSeat: old.ownerSeat, card });
    } else if (old.skill === "CHOICE_QUEUE" && old.choiceKind === "MONG_LUC_COLLECT") {
      state.choiceQueue = Array.isArray(state.choiceQueue) ? state.choiceQueue : [];
      state.choiceQueue.push({ ...old, kind: "MONG_LUC_COLLECT", card });
    } else if (old.skill === "AI_LAO_CHOICE") {
      state._deck = Array.isArray(state._deck) ? state._deck : [];
      state._deck.unshift(card);
    } else {
      state._discard = Array.isArray(state._discard) ? state._discard : [];
      state._discard.push(card);
      state.discardCount = state._discard.length;
    }
  }
}
function s6170Prompt(state, skill, ownerSeat, targetSeat, description, pending) {
  preservePendingPromptCard(state, skill, pending);
  state.pendingSkill6170 = { skill, ownerSeat, targetSeat, ...pending };
  state.skill6170Prompt = { skill, ownerSeat, targetSeat, description,
    options: pending.options || [], title: pending.title || "",
    confirmText: pending.confirmText || "", passText: pending.passText || "" };
  state.phase = "AWAIT_SKILL_6170";
  state.waitingTargetSeat = ownerSeat;
  state.waitingReactionType = skill;
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: `${skill}_PROMPT`, casterSeat: ownerSeat, targetSeat,
    skillActivations: [{ name: pending.skillName || skill, seat: ownerSeat }],
    description
  });
  return { success: true, state };
}
function s6170ResumeSlash(state, pending, targetSeat, extraOptions = {}) {
  state.pendingSkill6170 = null;
  state.skill6170Prompt = null;
  return startSlashResolution(state, pending.slashCard, pending.casterSeat, targetSeat,
    { ...(pending.slashOptions || pending.options || {}), ...extraOptions });
}
function s6170SlashPending(slashCard, casterSeat, targetSeat, options, isWine, wineBonus) {
  return {
    slashCard: { ...slashCard }, casterSeat, targetSeat,
    options: { ...options, skipSlashInit: true, skipUuThiep: true, precomputedWineBuff: isWine, precomputedWineBonus: wineBonus }
  };
}
// ===== Khôi phục lựa chọn người chơi: Sát Thát / Khắc Bia / Chiêu Dụ =====
// Người thật được chọn thật; AI/takeover/mất kết nối tự chọn hợp lệ như cũ;
// hết giờ mặc định rõ ràng ghi trong mô tả prompt, không treo trận.
function s6170IsHuman(player) {
  return Boolean(player) && !player.isAI && !player.isAiTakeover && !player.isDisconnected;
}
function s6170CardLabel(card) {
  const color = card?.suit || "";
  const rank = Number(card?.rank) > 0 ? ` ${card.rank}` : "";
  return `${card?.name || "Lá bài"}${color ? ` · ${color}${rank}` : rank}`;
}
function s6170CardOptions(cards) {
  return (cards || []).map((c) => ({ id: c.id, label: s6170CardLabel(c) }));
}
// ===== Hàng đợi lựa chọn dùng chung skill 61-100 =====
// Người thật chọn thật khi trận về PLAY; AI/takeover/mất kết nối và hết giờ
// dùng mặc định ít thiệt nhất ghi rõ trong prompt. Không chen chuỗi đang dở.
function choiceQueueOf(state) {
  state.choiceQueue = Array.isArray(state.choiceQueue) ? state.choiceQueue : [];
  return state.choiceQueue;
}
function choiceCheapest(state, player, cards) {
  return [...(cards || [])].sort((a, b) => aiCardKeepValue(player, a, state) - aiCardKeepValue(player, b, state))[0] || null;
}
function applyChoiceItem(state, item, choice = "", decline = false) {
  const owner = state.players.find((x) => x.seat === Number(item.ownerSeat));
  const caster = state.players.find((x) => x.seat === Number(item.casterSeat));
  if (!owner) { if (item.card && !state._discard.some((c) => c.id === item.card.id)) state._discard.push(item.card); return; }
  const skillName = item.skillName || "Kỹ năng";
  if (item.kind === "DISCARD_HAND" || item.kind === "GIVE_HAND") {
    const remaining = Math.max(1, Number(item.remaining) || 1);
    let done = 0;
    for (let i = 0; i < remaining && (owner.hand || []).length; i++) {
      const wantedId = i === 0 && choice.startsWith("HAND:") ? choice.slice(5) : (i === 0 ? choice : "");
      let idx = wantedId ? owner.hand.findIndex((c) => c.id === wantedId) : -1;
      if (idx < 0) { const c = choiceCheapest(state, owner, owner.hand); idx = c ? owner.hand.findIndex((x) => x.id === c.id) : -1; }
      if (idx < 0) break;
      const card = owner.hand.splice(idx, 1)[0];
      if (item.kind === "GIVE_HAND" && caster && isLivingPlayer(caster)) caster.hand.push(card);
      else discardCard(state, card);
      done++;
    }
    if (done) recordAction(state, { type: item.actionType || item.kind, casterSeat: Number(item.casterSeat) || owner.seat, targetSeat: owner.seat,
      skillActivations: [{ name: skillName, seat: Number(item.casterSeat) || owner.seat }],
      description: item.doneDesc || (item.kind === "GIVE_HAND"
        ? `🖐️ <b>${owner.generalName}</b> giao ${done} lá cho ${caster?.generalName || "người nhận"} theo [${skillName}].`
        : `🖐️ <b>${owner.generalName}</b> bỏ ${done} lá trên tay theo [${skillName}].`) });
    return;
  }
  if (item.kind === "ANH_LINH_TAKE") {
    const dc = state.diChieu;
    if (decline || choice === "DECLINE") {
      recordAction(state, { type: "ANH_LINH_DECLINED", casterSeat: owner.seat, targetSeat: dc?.ownerSeat || 0,
        skillActivations: [{ name: "Anh Linh", seat: dc?.ownerSeat || owner.seat }],
        description: `🕯️ <b>${owner.generalName}</b> chưa lấy [Di Chiếu] của Anh Linh, lá vẫn chờ đồng minh đầu lượt sau.` });
      return;
    }
    if (dc?.cards?.length && isLivingPlayer(owner)) {
      const card = dc.cards.shift(); owner.hand.push(card);
      const last = dc.cards.length === 0;
      if (last) { healPlayerHp(state, owner, 1); state.diChieu = null; }
      recordAction(state, { type: "ANH_LINH_TAKE", casterSeat: owner.seat, targetSeat: dc.ownerSeat,
        skillActivations: [{ name: "Anh Linh", seat: dc.ownerSeat }],
        description: `🕯️ <b>${owner.generalName}</b> lấy 1 lá [Di Chiếu] của Anh Linh${last ? " — lá cuối cùng, hồi 1 Máu" : ""}.` });
    }
    return;
  }
  if (item.kind === "MONG_LUC_COLLECT") {
    const card = item.card; if (!card) return;
    if (!decline && choice !== "DECLINE" && isLivingPlayer(owner) && s7180(owner).trangSach.length < 3) {
      s7180(owner).trangSach.push(card);
      recordAction(state, { type: "MONG_LUC_COLLECT", casterSeat: owner.seat,
        skillActivations: [{ name: "Mộng Lục", seat: owner.seat }],
        description: `📖 <b>${owner.generalName}</b> ghi thêm 1 Trang Sách [Mộng Lục] (${s7180(owner).trangSach.length}/3).` });
    } else if (!s6170OnScrollDiscarded(state, card)) {
      if (!state._discard.some((c) => c.id === card.id)) state._discard.push(card);
      state.discardCount = state._discard.length;
      recordAction(state, { type: "MONG_LUC_DECLINED", casterSeat: owner.seat,
        skillActivations: [{ name: "Mộng Lục", seat: owner.seat }],
        description: `📖 <b>${owner.generalName}</b> bỏ qua [Mộng Lục], lá [${card.name}] vào chồng bỏ.` });
    }
    return;
  }
  if (item.kind === "TRONG_TRAN_BEAT") {
    if (decline || choice === "DECLINE") {
      recordAction(state, { type: "TRONG_TRAN_KEEP", casterSeat: owner.seat,
        skillActivations: [{ name: "Trống Trận", seat: owner.seat }],
        description: `🥁 <b>${owner.generalName}</b> giữ đủ 3 Nhịp [Trống Trận], chưa gõ trống.` });
      return;
    }
    const allies = state.players.filter((x) => isLivingPlayer(x) && x.seat !== owner.seat && areTeammatesInState(state, owner.seat, x.seat));
    const wanted = choice.startsWith("SEAT:") ? Number(choice.slice(5)) : 0;
    const ally = allies.find((x) => x.seat === wanted) || [...allies].sort((a, b) => (a.hand || []).length - (b.hand || []).length || a.seat - b.seat)[0];
    if (!ally || s7180(owner).nhip < 3) return;
    s7180(owner).nhip = 0; drawCards(state, ally.seat, 1);
    recordAction(state, { type: "TRONG_TRAN_BEAT", casterSeat: owner.seat, targetSeat: ally.seat,
      skillActivations: [{ name: "Trống Trận", seat: owner.seat }],
      description: `🥁 <b>${owner.generalName}</b> gõ đủ 3 Nhịp [Trống Trận], <b>${ally.generalName}</b> rút 1 lá.` });
  }
}
function enqueueChoice(state, item) {
  const owner = state.players.find((x) => x.seat === Number(item.ownerSeat));
  if (!owner) { if (item.card && !state._discard.some((c) => c.id === item.card.id)) state._discard.push(item.card); return false; }
  if (!s6170IsHuman(owner) || !isLivingPlayer(owner)) { applyChoiceItem(state, item, "", false); return false; }
  const q = choiceQueueOf(state);
  if (item.dedupeKey && q.some((x) => x.dedupeKey === item.dedupeKey)) return false;
  q.push(item); return true;
}
function openChoiceItem(state, item) {
  const owner = state.players.find((x) => x.seat === Number(item.ownerSeat));
  if (!isLivingPlayer(owner)) { applyChoiceItem(state, item, "", false); return false; }
  let options = [];
  if (item.kind === "DISCARD_HAND" || item.kind === "GIVE_HAND") {
    if (!(owner.hand || []).length) return false;
    options = (owner.hand || []).map((c) => ({ id: `HAND:${c.id}`, label: `${item.kind === "GIVE_HAND" ? "🖐️ Giao" : "🖐️ Bỏ"} [${s6170CardLabel(c)}]` }));
  } else if (item.kind === "ANH_LINH_TAKE") {
    const dc = state.diChieu; if (!dc?.cards?.length) return false;
    options = [{ id: "TAKE", label: `🕯️ Lấy 1 lá Di Chiếu (còn ${dc.cards.length})` }, { id: "DECLINE", label: "Chưa lấy, để chờ đầu lượt sau" }];
  } else if (item.kind === "MONG_LUC_COLLECT") {
    if (!item.card || s7180(owner).trangSach.length >= 3) { applyChoiceItem(state, item, "", false); return false; }
    options = [{ id: "COLLECT", label: `📖 Ghi [${s6170CardLabel(item.card)}] thành Trang Sách` }, { id: "DECLINE", label: "Bỏ qua, để lá vào chồng bỏ" }];
  } else if (item.kind === "TRONG_TRAN_BEAT") {
    if (s7180(owner).nhip < 3) return false;
    const allies = state.players.filter((x) => isLivingPlayer(x) && x.seat !== owner.seat && areTeammatesInState(state, owner.seat, x.seat));
    if (!allies.length) return false;
    options = [...allies.map((x) => ({ id: `SEAT:${x.seat}`, label: `🥁 Gõ trống cho ${x.generalName} rút 1 lá` })),
      { id: "DECLINE", label: "Giữ đủ 3 Nhịp, chưa gõ" }];
  } else return false;
  s6170Prompt(state, "CHOICE_QUEUE", owner.seat, Number(item.casterSeat) || 0,
    item.desc || `Chọn theo [${item.skillName || "kỹ năng"}]. Hết giờ hệ thống tự chọn mặc định ít thiệt nhất.`,
    { ...item, choiceKind: item.kind, skillName: item.skillName || "Kỹ năng",
      title: item.title || `✦ ${(item.skillName || "KỸ NĂNG").toUpperCase()}: CHỌN`, confirmText: item.confirmText || "XÁC NHẬN LỰA CHỌN NÀY",
      passText: item.passText || "ĐỂ HỆ THỐNG TỰ CHỌN", options });
  return true;
}
function maybeStartChoiceQueue(state) {
  const q = choiceQueueOf(state);
  while (q.length) {
    const item = q.shift();
    if (openChoiceItem(state, item)) return true;
  }
  return false;
}

// Mở prompt xếp hàng (Khắc Bia nhặt Bia / Chiêu Dụ trả giá) khi trận về PLAY,
// không chen giữa chuỗi giải quyết đang dở. Trả true nếu đã mở prompt.
function maybeStartQueued6170Prompt(state) {
  if (!state || state.phase !== "PLAY" || state.status === "FINISHED") return false;
  if (maybeStartChoiceQueue(state)) return true;
  state.khacBiaOfferQueue = Array.isArray(state.khacBiaOfferQueue) ? state.khacBiaOfferQueue : [];
  while (state.khacBiaOfferQueue.length) {
    const offer = state.khacBiaOfferQueue[0];
    const owner = state.players.find((x) => x.seat === offer.ownerSeat);
    if (!isLivingPlayer(owner) || s6170(owner).khacBia.length >= 2) {
      state.khacBiaOfferQueue.shift();
      if (offer.card && !state._discard.some((c) => c.id === offer.card.id)) state._discard.push(offer.card);
      continue;
    }
    state.khacBiaOfferQueue.shift();
    s6170Prompt(state, "KHAC_BIA_COLLECT", owner.seat, 0,
      `🪨 [Khắc Bia] Lá Cẩm Nang [${offer.card.name}] vừa vào chồng bỏ. Khắc thành Bia úp (${s6170(owner).khacBia.length}/2) hay bỏ qua? Hết giờ sẽ tự khắc.`,
      { skillName: "Khắc Bia", card: offer.card, title: "🪨 KHẮC BIA: NHẶT BIA?",
        confirmText: "🪨 KHẮC THÀNH BIA", passText: "BỎ QUA",
        options: [
          { id: "COLLECT", label: `🪨 Khắc [${offer.card.name}] thành Bia` },
          { id: "DECLINE", label: "Bỏ qua, để lá vào chồng bỏ" },
        ] });
    return true;
  }
  state.chieuDuPenaltyQueue = Array.isArray(state.chieuDuPenaltyQueue) ? state.chieuDuPenaltyQueue : [];
  while (state.chieuDuPenaltyQueue.length) {
    const pen = state.chieuDuPenaltyQueue[0];
    const attacker = state.players.find((x) => x.seat === pen.attackerSeat);
    const owner = state.players.find((x) => x.seat === pen.ownerSeat);
    if (!isLivingPlayer(attacker) || !owner) { state.chieuDuPenaltyQueue.shift(); continue; }
    state.chieuDuPenaltyQueue.shift();
    return s6170OpenChieuDuPenalty(state, owner, attacker, 2, true);
  }
  return false;
}
function s6170OpenChieuDuPenalty(state, owner, attacker, remaining, first) {
  const hand = attacker.hand || [];
  const equips = attacker.equipments || [];
  if (!hand.length && !equips.length) { resetWaitingState(state); return true; }
  const options = [];
  if (first && equips.length && hand.length >= 2) {
    for (const eq of equips) options.push({ id: `EQUIP:${eq.id}`, label: `🛡️ Bỏ trang bị [${eq.name}] thay 2 lá tay` });
  }
  if (hand.length >= 2 || !equips.length) {
    for (const c of hand) options.push({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` });
  } else {
    for (const eq of equips) options.push({ id: `EQUIP:${eq.id}`, label: `🛡️ Bỏ trang bị [${eq.name}]` });
  }
  const need = Math.min(remaining, hand.length || remaining);
  s6170Prompt(state, "CHIEU_DU_PENALTY", attacker.seat, owner.seat,
    `🕊️ Bạn đã phá [Chiêu Dụ] của ${owner.generalName}: chọn bỏ ${need} lá trên tay${first && equips.length && hand.length >= 2 ? " hoặc 1 trang bị" : ""}. Còn phải bỏ ${need} lá. Hết giờ hệ thống tự bỏ lá ít giá trị nhất.`,
    { skillName: "Chiêu Dụ", ownerSeat: attacker.seat, casterSeat: owner.seat,
      remaining: need, first, title: "🕊️ CHIÊU DỤ: CHỌN GIÁ PHẢI TRẢ",
      confirmText: "XÁC NHẬN BỎ LÁ NÀY", passText: "ĐỂ HỆ THỐNG TỰ BỎ", options });
  return true;
}
function s6170ApplyChieuDuPenaltyAuto(state, owner, attacker) {
  const hand = attacker.hand || [];
  if (hand.length >= 2) {
    const sorted = [...hand].sort((a, b) => aiCardKeepValue(attacker, a, state) - aiCardKeepValue(attacker, b, state));
    for (const c of sorted.slice(0, 2)) {
      const idx = attacker.hand.findIndex((x) => x.id === c.id);
      if (idx >= 0) discardCard(state, attacker.hand.splice(idx, 1)[0]);
    }
  } else if ((attacker.equipments || []).length > 0) {
    discardCard(state, attacker.equipments.splice(0, 1)[0]);
  } else {
    for (const c of [...hand]) discardCard(state, attacker.hand.splice(attacker.hand.findIndex((x) => x.id === c.id), 1)[0]);
  }
  recordAction(state, { type: "CHIEU_DU_PENALTY", casterSeat: owner.seat, targetSeat: attacker.seat,
    skillActivations: [{ name: "Chiêu Dụ", seat: owner.seat }],
    description: `🕊️ <b>${attacker.generalName}</b> phá [Chiêu Dụ] của ${owner.generalName}, phải bỏ 2 lá trên tay hoặc 1 trang bị!` });
}
// Sát Thát: lá bị đánh dấu rời tay địch (dùng/bỏ) -> chủ rút 2
function s6170OnCardLeavesHand(state, ownerSeat, card) {
  if (!card) return;
  for (const p of state.players || []) {
    const mark = p.s6170?.satThatMark;
    if (mark && mark.cardId === card.id && isLivingPlayer(p)) {
      p.s6170.satThatMark = null;
      drawCards(state, p.seat, 2);
      recordAction(state, {
        type: "SAT_THAT_TRIGGERED", casterSeat: p.seat, targetSeat: mark.targetSeat,
        skillActivations: [{ name: "Sát Thát", seat: p.seat }],
        description: `🗡️ <b>${p.generalName}</b> kích hoạt [Sát Thát]: lá bị đánh dấu đã rời tay đối thủ, rút 2 lá!`
      });
    }
  }
}
// Khắc Bia: Cẩm Nang vào chồng bỏ -> "có thể" khắc thành Bia (1/vòng, tối đa 2).
// Người thật: xếp hàng hỏi khi trận về PLAY. AI: tự khắc như cũ.
function s6170OnScrollDiscarded(state, card) {
  if (!card || ![CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(card.category)) return false;
  const owner = (state.players || []).find((p) => isLivingPlayer(p) && heroHasSkill(p, "KHAC_BIA")
    && !s6170Used(p, "KhacBiaCollect") && s6170(p).khacBia.length < 2);
  if (!owner) return false;
  if (!s6170IsHuman(owner) && !aiShouldCollectKhacBia(owner, card, state)) return false;
  s6170MarkUsed(owner, "KhacBiaCollect");
  if (s6170IsHuman(owner)) {
    state.khacBiaOfferQueue = Array.isArray(state.khacBiaOfferQueue) ? state.khacBiaOfferQueue : [];
    state.khacBiaOfferQueue.push({ ownerSeat: owner.seat, card });
    recordAction(state, {
      type: "KHAC_BIA_OFFER", casterSeat: owner.seat,
      skillActivations: [{ name: "Khắc Bia", seat: owner.seat }],
      description: `🪨 <b>${owner.generalName}</b> có thể khắc lá Cẩm Nang [${card.name}] vừa vào chồng bỏ thành Bia [Khắc Bia].`
    });
    return true;
  }
  s6170(owner).khacBia.push(card);
  recordAction(state, {
    type: "KHAC_BIA_COLLECT", casterSeat: owner.seat,
    skillActivations: [{ name: "Khắc Bia", seat: owner.seat }],
    description: `🪨 <b>${owner.generalName}</b> kích hoạt [Khắc Bia], khắc lá Cẩm Nang vừa vào chồng bỏ thành Bia úp (${s6170(owner).khacBia.length}/2).`
  });
  return true;
}
// Hết hiệu ứng khi tới đầu lượt của chủ skill
function s6170ExpireAtTurnStart(state, nextSeat) {
  for (const p of state.players || []) {
    const s = p.s6170; if (!s) continue;
    if (s.satThatMark && p.seat === nextSeat) s.satThatMark = null;
    if (s.hamTu && p.seat === nextSeat) { p.hand.push(s.hamTu); s.hamTu = null; }
    if (s.truyenDaoBook && p.seat === nextSeat) { p.hand.push(s.truyenDaoBook.card); s.truyenDaoBook = null; }
    if (s.lanTrai && p.seat === nextSeat) {
      const lt = s.lanTrai; s.lanTrai = null;
      if (isLivingPlayer(p)) { // Lan Trai buff 40/60: bo dieu kien gay sat thuong
        drawCards(state, p.seat, 1);
        recordAction(state, { type: "LAN_TRAI_END", casterSeat: p.seat, skillActivations: [{ name: "Lẫn Trại", seat: p.seat }],
          description: `🎭 <b>${p.generalName}</b> rút 1 lá khi [Lẫn Trại] kết thúc.` });
      }
    }
    if (s.chieuDu && p.seat === nextSeat) {
      const cd = s.chieuDu; s.chieuDu = null;
      const target = state.players.find((x) => x.seat === cd.targetSeat);
      if (!cd.damaged && isLivingPlayer(p) && isLivingPlayer(target)) {
        drawCards(state, target.seat, 1);
        recordAction(state, { type: "CHIEU_DU_END", casterSeat: p.seat, targetSeat: target.seat, skillActivations: [{ name: "Chiêu Dụ", seat: p.seat }],
          description: `🕊️ [Chiêu Dụ] kết thúc hòa bình: <b>${p.generalName}</b> và <b>${target.generalName}</b> địch rút 1 lá.` });
      }
    }
  }
}
function s6170OnDamage(state, attackerSeat, targetSeat, finalDamage) {
  if (finalDamage <= 0 || !attackerSeat) return;
  const attacker = state.players.find((p) => p.seat === Number(attackerSeat));
  if (!attacker) return;
  // Không return sớm khi attacker không có s6170: Chiêu Dụ nằm trên chủ skill,
  // kẻ phá thường là tướng ngoài nhóm 61-70 (lỗi cũ làm phạt không bao giờ nổ).
  if (attacker.s6170?.lanTrai && attacker.s6170.lanTrai.targetSeat === Number(targetSeat)) attacker.s6170.lanTrai.damaged = true;
  for (const p of state.players || []) {
    const cd = p.s6170?.chieuDu;
    if (cd && cd.targetSeat === Number(attackerSeat) && !cd.damaged) {
      cd.damaged = true;
      if (s6170IsHuman(attacker)) {
        state.chieuDuPenaltyQueue = Array.isArray(state.chieuDuPenaltyQueue) ? state.chieuDuPenaltyQueue : [];
        state.chieuDuPenaltyQueue.push({ ownerSeat: p.seat, attackerSeat: attacker.seat });
        recordAction(state, { type: "CHIEU_DU_PENALTY_PENDING", casterSeat: p.seat, targetSeat: attacker.seat,
          skillActivations: [{ name: "Chiêu Dụ", seat: p.seat }],
          description: `🕊️ <b>${attacker.generalName}</b> phá [Chiêu Dụ] của ${p.generalName}: phải chọn bỏ 2 lá trên tay hoặc 1 trang bị!` });
      } else {
        s6170ApplyChieuDuPenaltyAuto(state, p, attacker);
      }
    }
  }
}

// ===== Skill tướng 71-80 (Lập Quân ... Anh Linh) =====
function s7180(player) {
  if (!player.s7180 || typeof player.s7180 !== "object") player.s7180 = {};
  const s = player.s7180;
  if (!Array.isArray(s.mamVang)) s.mamVang = [];
  if (!Array.isArray(s.trangSach)) s.trangSach = [];
  if (!s.roundUsed || typeof s.roundUsed !== "object") s.roundUsed = {};
  s.nhip = Math.max(0, Math.min(3, Number(s.nhip) || 0));
  return s;
}
function s7180HiddenCard(state, card) {
  return (state.players || []).some((x) => x.s7180 && ([...(x.s7180.mamVang||[]), ...(x.s7180.trangSach||[]),
    x.s7180.matHieu?.card, x.s7180.datMoi?.card].some((c) => c && c.id === card.id)))
    || (state.diChieu?.cards || []).some((c) => c && c.id === card.id);
}
function s7180Prompt(state, skill, ownerSeat, targetSeat, description, pending = {}) {
  state.pendingSkill7180 = { skill, ownerSeat, targetSeat, ...pending };
  state.skill7180Prompt = { skill, ownerSeat, targetSeat, description, options: pending.options || [], title: pending.title || "", confirmText: pending.confirmText || "", passText: pending.passText || "" };
  state.phase = "AWAIT_SKILL_7180";
  state.waitingTargetSeat = ownerSeat;
  state.waitingReactionType = skill;
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, { type: `${skill}_PROMPT`, casterSeat: ownerSeat, targetSeat,
    skillActivations: [{ name: pending.skillName || skill, seat: ownerSeat }], description });
  return { success: true, state };
}
function s7180ExpireAtTurnStart(state, nextSeat) {
  for (const p of state.players || []) {
    if (p.seat === nextSeat && p.s7180) p.s7180.roundUsed = {};
    const s = p.s7180; if (!s) continue;
    if (s.lapQuanMark && s.lapQuanMark.ownerSeat === nextSeat) s.lapQuanMark = null;
    if (s.tayDo && s.tayDo.ownerSeat === nextSeat) s.tayDo = null;
    if (s.datMoi && s.datMoi.ownerSeat === nextSeat) {
      const dm = s.datMoi; s.datMoi = null;
      discardCard(state, dm.card);
      if (isLivingPlayer(p)) {
        drawCards(state, p.seat, 2);
        recordAction(state, { type: "KHAI_HOANG_REWARD", casterSeat: dm.ownerSeat, targetSeat: p.seat,
          skillActivations: [{ name: "Khai Hoang", seat: dm.ownerSeat }],
          description: `🌾 [Khai Hoang] thành công: <b>${p.generalName}</b> không nhận sát thương, rút 2 lá.` });
      }
    }
    if (s.truyenNghe && s.truyenNghe.allySeat === nextSeat) s.truyenNghe.activeTurn = true;
  }
  // Anh Linh: đồng minh đầu lượt tự lấy 1 lá Di Chiếu (lá cuối hồi 1 Máu)
  const dc = state.diChieu;
  if (dc && dc.cards.length > 0) {
    const ally = state.players.find((x) => x.seat === nextSeat);
    if (ally && isLivingPlayer(ally) && areTeammatesInState(state, ally.seat, dc.ownerSeat)) {
      enqueueChoice(state, { kind: "ANH_LINH_TAKE", ownerSeat: ally.seat, casterSeat: dc.ownerSeat,
        skillName: "Anh Linh", title: "🕯️ ANH LINH: LẤY DI CHIẾU?", dedupeKey: `ANH_LINH:${ally.seat}`,
        desc: `🕯️ Đầu lượt, bạn có thể lấy 1 lá [Di Chiếu] của Anh Linh (còn ${dc.cards.length} lá${dc.cards.length === 1 ? ", lá cuối hồi 1 Máu" : ""}) hoặc chưa lấy. Hết giờ sẽ tự lấy.` });
    }
  }
}
function s7180OnDamageBefore(state, target, attacker, finalDamage) {
  if (finalDamage <= 0 || !heroHasSkill(target, "GIAU_VANG")) return finalDamage;
  const s = s7180(target);
  if (s.mamVang.length === 0) return finalDamage;
  const mam = s.mamVang.shift();
  if (mam.category === CARD_CATEGORIES.EQUIPMENT) {
    equipCard(state, target, mam);
    recordAction(state, { type: "GIAU_VANG_EQUIP", casterSeat: target.seat, targetSeat: target.seat,
      cardId: mam.id, cardName: mam.name, skillActivations: [{ name: "Giấu Vàng", seat: target.seat }],
      description: `🪙 <b>${target.generalName}</b> lật Mâm Vàng là trang bị ${formatCardText(mam)}, trang bị ngay và giảm 1 sát thương.` });
    return Math.max(0, finalDamage - 1);
  }
  if (attacker && attacker.seat !== target.seat && isLivingPlayer(attacker)) {
    attacker.hand.push(mam);
    recordAction(state, { type: "GIAU_VANG_TAKEN", casterSeat: target.seat, targetSeat: attacker.seat,
      skillActivations: [{ name: "Giấu Vàng", seat: target.seat }],
      description: `🪙 Mâm Vàng của <b>${target.generalName}</b> không phải trang bị; kẻ gây sát thương lấy lá đó vào tay.` });
  } else discardCard(state, mam);
  return finalDamage;
}
function s7180OnDamage(state, attackerSeat, targetSeat, finalDamage, damageElement, isDirectSlashDamage) {
  if (finalDamage <= 0) return;
  const attacker = state.players.find((p) => p.seat === Number(attackerSeat));
  const target = state.players.find((p) => p.seat === Number(targetSeat));
  if (!target) return;
  // Lập Quân
  for (const p of state.players || []) {
    const mark = p.s7180?.lapQuanMark; if (!mark) continue;
    const owner = state.players.find((x) => x.seat === mark.ownerSeat);
    if (!isLivingPlayer(owner)) { p.s7180.lapQuanMark = null; continue; }
    if (p.seat === Number(attackerSeat) && !mark.dealt) {
      mark.dealt = true; drawCards(state, owner.seat, 1);
      recordAction(state, { type: "LAP_QUAN_DEALT", casterSeat: owner.seat, targetSeat: p.seat,
        skillActivations: [{ name: "Lập Quân", seat: owner.seat }],
        description: `👑 Tân Quân <b>${p.generalName}</b> gây sát thương lần đầu, <b>${owner.generalName}</b> rút 1 lá [Lập Quân].` });
    }
    if (p.seat === Number(targetSeat) && !mark.taken) {
      mark.taken = true;
      enqueueChoice(state, { kind: "DISCARD_HAND", ownerSeat: owner.seat, casterSeat: owner.seat, remaining: 1,
        skillName: "Lập Quân", actionType: "LAP_QUAN_TAKEN", title: "👑 LẬP QUÂN: CHỌN LÁ BỎ",
        desc: `👑 Tân Quân ${p.generalName} nhận sát thương lần đầu: bạn phải bỏ 1 lá trên tay. Chọn lá sẽ bỏ; hết giờ hệ thống tự bỏ lá ít giá trị nhất.`,
        doneDesc: `👑 Tân Quân <b>${p.generalName}</b> nhận sát thương lần đầu, <b>${owner.generalName}</b> bỏ 1 lá [Lập Quân].` });
    }
  }
  // Khai Hoang bị phá
  if (target.s7180?.datMoi) {
    const dm = target.s7180.datMoi; target.s7180.datMoi = null;
    discardCard(state, dm.card);
    recordAction(state, { type: "KHAI_HOANG_BROKEN", casterSeat: dm.ownerSeat, targetSeat: target.seat,
      skillActivations: [{ name: "Khai Hoang", seat: dm.ownerSeat }],
      description: `🌾 Đất Mới trước <b>${target.generalName}</b> bị phá vì nhận sát thương.` });
  }
  // Trống Trận mất Nhịp
  if (heroHasSkill(target, "TRONG_TRAN") && s7180(target).nhip > 0) {
    s7180(target).nhip -= 1;
    recordAction(state, { type: "TRONG_TRAN_LOSE", casterSeat: target.seat,
      skillActivations: [{ name: "Trống Trận", seat: target.seat }],
      description: `🥁 <b>${target.generalName}</b> nhận sát thương, mất 1 Nhịp [Trống Trận] (còn ${s7180(target).nhip}/3).` });
  }
  // Úng Binh: cùng thế lực (đồng đội) nhận sát thương từ người khác
  for (const p of state.players || []) {
    if (p.seat !== target.seat && isLivingPlayer(p) && heroHasSkill(p, "UNG_BINH")
        && Number(attackerSeat) !== p.seat && areTeammatesInState(state, p.seat, target.seat)) {
      drawCards(state, p.seat, 1);
      recordAction(state, { type: "UNG_BINH_DRAW", casterSeat: p.seat, targetSeat: target.seat,
        skillActivations: [{ name: "Úng Binh", seat: p.seat }],
        description: `🛡️ <b>${p.generalName}</b> kích hoạt [Úng Binh], đồng minh nhận sát thương nên rút 1 lá.` });
    }
  }
  // Hỏa Pháo
  if (isDirectSlashDamage && damageElement === "FIRE" && attacker && heroHasSkill(attacker, "HOA_PHAO")
      && attacker.seat !== target.seat && isLivingPlayer(target)) {
    if ((target.hand || []).length > 0) {
      const sorted = [...target.hand].sort((a,b) => aiCardKeepValue(target,a,state)-aiCardKeepValue(target,b,state));
      const idx = target.hand.findIndex((x) => x.id === sorted[0].id);
      if (idx >= 0) discardCard(state, target.hand.splice(idx,1)[0]);
      recordAction(state, { type: "HOA_PHAO_DISCARD", casterSeat: attacker.seat, targetSeat: target.seat,
        skillActivations: [{ name: "Hỏa Pháo", seat: attacker.seat }],
        description: `🧨 [Hỏa Pháo] của <b>${attacker.generalName}</b> bắt <b>${target.generalName}</b> bỏ thêm 1 lá trên tay.` });
    }
  }
}
function s7180OnSlashUsed(state, casterSeat) {
  const caster = state.players.find((p) => p.seat === Number(casterSeat));
  if (!caster) return;
  if (caster.s7180?.truyenNghe?.mode === "CONG") caster.s7180.truyenNghe.used = true;
  for (const p of state.players || []) {
    if (p.seat === caster.seat || !isLivingPlayer(p) || !heroHasSkill(p, "TRONG_TRAN")) continue;
    if (!areTeammatesInState(state, p.seat, caster.seat)) continue;
    const s = s7180(p);
    s.nhip = Math.min(3, s.nhip + 1);
    if (s.nhip >= 3) {
      enqueueChoice(state, { kind: "TRONG_TRAN_BEAT", ownerSeat: p.seat, casterSeat: p.seat,
        skillName: "Trống Trận", title: "🥁 TRỐNG TRẬN: GÕ CHO AI?", dedupeKey: `TRONG_TRAN:${p.seat}`,
        desc: `🥁 Bạn đã đủ 3 Nhịp [Trống Trận]. Chọn đồng minh rút 1 lá, hoặc giữ đủ 3 Nhịp chưa gõ. Hết giờ hệ thống tự gõ cho đồng minh ít bài nhất.` });
    } else {
      recordAction(state, { type: "TRONG_TRAN_NHIP", casterSeat: p.seat, targetSeat: caster.seat,
        skillActivations: [{ name: "Trống Trận", seat: p.seat }],
        description: `🥁 Đồng minh dùng Trảm, <b>${p.generalName}</b> nhận 1 Nhịp [Trống Trận] (${s.nhip}/3).` });
    }
  }
}
function s7180FireMatHieu(state, owner) {
  const s = s7180(owner); const mh = s.matHieu; s.matHieu = null;
  if (!mh) return;
  const target = state.players.find((x) => x.seat === mh.targetSeat);
  const color = cardColor(mh.card.suit);
  discardCard(state, mh.card);
  if (!isLivingPlayer(target)) return;
  if (color === "BLACK") {
    recordAction(state, { type: "MAT_HIEU_FIRE", casterSeat: owner.seat, targetSeat: target.seat,
      skillActivations: [{ name: "Mật Hiệu", seat: owner.seat }],
      description: `🎆 [Mật Hiệu] phát hiệu: lá úp màu Đen, <b>${target.generalName}</b> nhận 1 sát thương không thể Đỡ.` });
    applyDamageToPlayer(state, target.seat, 1, "Mật Hiệu", "NORMAL", false, { attackerSeat: owner.seat });
  } else {
    drawCards(state, target.seat, 1);
    recordAction(state, { type: "MAT_HIEU_EXPOSED", casterSeat: owner.seat, targetSeat: target.seat,
      skillActivations: [{ name: "Mật Hiệu", seat: owner.seat }],
      description: `🎆 [Mật Hiệu] lộ mưu: lá úp không phải Đen, <b>${target.generalName}</b> rút 1 lá.` });
  }
}

// ===== Skill tướng 91-100 (Đỗ Gia ... Tiếp Lương) + skill gốc =====
function s91100(player) {
  if (!player.s91100 || typeof player.s91100 !== "object") player.s91100 = {};
  const s = player.s91100;
  if (!Array.isArray(s.bases)) s.bases = [];
  s.theMarks = Math.max(0, Math.min(2, Number(s.theMarks) || 0));
  s.danMarks = Math.max(0, Math.min(4, Number(s.danMarks) || 0));
  s.hangMarks = Math.max(0, Math.min(2, Number(s.hangMarks) || 0));
  return s;
}
function s91100CardKind(card) {
  if (!card) return "";
  if (Number(card.category) === CARD_CATEGORIES.EQUIPMENT) return "EQUIPMENT";
  if ([CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(Number(card.category))) return "SCROLL";
  return "BASIC";
}
function s91100SealedKind(player) {
  const seal = player?.s91100?.seal;
  return seal?.kind || "";
}
function s91100Prompt(state, skill, ownerSeat, targetSeat, description, pending) {
  return s6170Prompt(state, skill, ownerSeat, targetSeat, description, pending);
}
function s91100ExpireAtTurnStart(state, nextSeat) {
  for (const p of state.players || []) {
    const s = p.s91100; if (!s) continue;
    if (s.seal && Number(s.seal.ownerSeat) === Number(nextSeat)) s.seal = null;
    if (s.daVuHidden && Number(nextSeat) === p.seat) s.daVuHidden = false;
  }
  // Tiếp Lương tới đầu lượt đồng minh
  for (const owner of state.players || []) {
    const boat = owner.s91100?.boat;
    if (!boat || Number(boat.allySeat) !== Number(nextSeat)) continue;
    owner.s91100.boat = null;
    const ally = state.players.find((x) => x.seat === Number(nextSeat));
    if (!isLivingPlayer(owner) || !isLivingPlayer(ally) || !boat.card) {
      if (boat.card) discardCard(state, boat.card);
      continue;
    }
    ally.hand.push(boat.card);
    let healText = "";
    if (ally.hp === 1 && healPlayerHp(state, ally, 1) > 0) healText = `, hồi 1 Máu (${ally.hp}/${ally.maxHp})`;
    recordAction(state, { type: "TIEP_LUONG_ARRIVED", casterSeat: owner.seat, targetSeat: ally.seat,
      skillActivations: [{ name: "Tiếp Lương", seat: owner.seat }],
      description: `⛵ [Tiếp Lương] của <b>${owner.generalName}</b> tới nơi: <b>${ally.generalName}</b> nhận 1 lá${healText}.` });
  }
  // Dụ Hàng: đầu lượt người bị dấu, prompt mở thành (chỉ khi còn chủ dấu sống)
  const marked = state.players.find((x) => x.seat === Number(nextSeat) && (x.s91100?.hangMarks || 0) > 0);
  if (marked && isLivingPlayer(marked)) {
    const owner = state.players.find((x) => x.seat === Number(marked.s91100.hangOwnerSeat));
    if (!isLivingPlayer(owner)) { marked.s91100.hangMarks = 0; marked.s91100.hangOwnerSeat = 0; return null; }
    const marks = marked.s91100.hangMarks;
    const canOpen = (marked.equipments || []).length > 0 || (marked.hand || []).length >= 2;
    if (canOpen && !marked.s91100.hangPromptedThisTurn) {
      marked.s91100.hangPromptedThisTurn = true;
      return s91100Prompt(state, "DU_HANG_OPEN", marked.seat, owner.seat,
        `🏳️ <b>${marked.generalName}</b> mang ${marks} dấu Hàng của ${owner.generalName}: mở cửa thành giao 1 trang bị hoặc bỏ 2 lá tay để gỡ hết dấu rồi rút 1, hoặc giữ dấu (đồng minh của ${owner.generalName} đánh gần hơn${marks >= 2 ? "; đầu lượt kế phải bỏ 1 lá" : ""}). Chọn đúng trang bị/lá sẽ bỏ; hết giờ hệ thống tự mở thành bằng cách ít thiệt nhất.`,
        { skillName: "Dụ Hàng", casterSeat: owner.seat, resumeTurnStart: true,
          title: "🏳️ DỤ HÀNG: MỞ CỬA THÀNH?", confirmText: "🏳️ MỞ THÀNH BẰNG LỰA CHỌN NÀY", passText: "GIỮ THÀNH, GIỮ DẤU",
          options: [
            ...(marked.equipments || []).map((e) => ({ id: `EQUIP:${e.id}`, label: `🛡️ Bỏ trang bị [${e.name}] mở thành` })),
            ...((marked.hand || []).length >= 2 ? (marked.hand || []).map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}] (lá 1/2)` })) : []),
            { id: "DECLINE", label: "Giữ thành, vẫn mang dấu Hàng" },
          ] });
    }
    if (marks >= 2 && marked.s91100.hangPenaltyDue && (marked.hand || []).length > 0) {
      enqueueChoice(state, { kind: "DISCARD_HAND", ownerSeat: marked.seat, casterSeat: owner.seat, remaining: 1,
        skillName: "Dụ Hàng", actionType: "DU_HANG_PENALTY", title: "🏳️ DỤ HÀNG: CHỌN LÁ BỎ",
        desc: `🏳️ Bạn đủ 2 dấu Hàng mà không mở thành: phải bỏ 1 lá trên tay. Chọn lá sẽ bỏ; hết giờ hệ thống tự bỏ lá ít giá trị nhất.`,
        doneDesc: `🏳️ <b>${marked.generalName}</b> đủ 2 dấu Hàng mà không mở thành, phải bỏ 1 lá tay.` });
    }
    if (marks >= 2) marked.s91100.hangPenaltyDue = true;
  }
  return null;
}
function s91100OnDamage(state, attackerSeat, targetSeat, finalDamage, isDirectSlashDamage) {
  if (finalDamage <= 0) return;
  const attacker = state.players.find((p) => p.seat === Number(attackerSeat));
  const target = state.players.find((p) => p.seat === Number(targetSeat));
  if (target?.s91100?.theMarks > 0) target.s91100.theMarks -= 1;
  if (attacker && attackerSeat !== targetSeat && heroHasSkill(attacker, "THUAN_HOA") && (attacker.s91100?.danMarks || 0) > 0) {
    attacker.s91100.danMarks = 0;
    recordAction(state, { type: "THUAN_HOA_LOST", casterSeat: attacker.seat, targetSeat,
      skillActivations: [{ name: "Thuận Hóa", seat: attacker.seat }],
      description: `🌾 <b>${attacker.generalName}</b> gây sát thương, mất hết dấu Dân [Thuận Hóa].` });
  }
  // Tiếp Lương bị chặn khi chủ thuyền bị sát thương
  if (target?.s91100?.boat?.card) {
    const boat = target.s91100.boat; target.s91100.boat = null;
    discardCard(state, boat.card);
    recordAction(state, { type: "TIEP_LUONG_BLOCKED", casterSeat: Number(attackerSeat)||0, targetSeat,
      skillActivations: [{ name: "Tiếp Lương", seat: target.seat }],
      description: `⛵ Thuyền Lương của <b>${target.generalName}</b> bị chặn vì chủ thuyền bị sát thương, lá lương vào chồng bỏ.` });
  }
  // Khuyển Đội
  if (isDirectSlashDamage && attacker && target && attacker.seat !== target.seat && heroHasSkill(attacker, "KHUYEN_DOI") && (target.hand || []).length > 0) {
    const idx = Math.floor(Math.random() * target.hand.length);
    const stolen = target.hand.splice(idx, 1)[0];
    attacker.hand.push(stolen);
    recordAction(state, { type: "KHUYEN_DOI_STEAL", casterSeat: attacker.seat, targetSeat,
      skillActivations: [{ name: "Khuyển Đội", seat: attacker.seat }],
      description: `🐕 <b>${attacker.generalName}</b> kích hoạt [Khuyển Đội], Trảm trúng nên lấy ngẫu nhiên 1 lá trên tay ${target.generalName}.` });
  }
}
function s91100OnDiscardPhase(state, discarderSeat, count) {
  if (count <= 0) return;
  for (const p of state.players || []) {
    if (p.seat === Number(discarderSeat) || !isLivingPlayer(p) || !heroHasSkill(p, "THUAN_HOA")) continue;
    const before = s91100(p).danMarks;
    s91100(p).danMarks = Math.min(4, before + 1);
    if (s91100(p).danMarks > before) recordAction(state, { type: "THUAN_HOA_MARK", casterSeat: p.seat, targetSeat: Number(discarderSeat),
      skillActivations: [{ name: "Thuận Hóa", seat: p.seat }],
      description: `🌾 <b>${p.generalName}</b> nhận 1 dấu Dân [Thuận Hóa] (${s91100(p).danMarks}/4).` });
  }
}
function s91100CleanupDead(state, victim) {
  const s = victim?.s91100; if (!s) return;
  for (const c of (s.bases || []).splice(0)) discardCard(state, c);
  if (s.boat?.card) { const c = s.boat.card; s.boat = null; discardCard(state, c); }
  if (s.matVu) { const c = s.matVu; s.matVu = null; discardCard(state, c); }
  s.hangMarks = 0; s.seal = null; s.daVuHidden = false;
  for (const p of state.players || []) {
    if (p.s91100?.boat && Number(p.s91100.boat.allySeat) === victim.seat) {
      const c = p.s91100.boat.card; p.s91100.boat = null; discardCard(state, c);
    }
    if (p.s91100?.hangOwnerSeat === victim.seat) { p.s91100.hangMarks = 0; p.s91100.hangOwnerSeat = 0; }
    if (p.s91100?.seal?.ownerSeat === victim.seat) p.s91100.seal = null;
  }
}


function startNextUatKhiPrompt(state) {
  state.uatKhiQueue = (state.uatKhiQueue || []).filter(({ seat }) => {
    const player = state.players.find((candidate) => candidate.seat === seat);
    return player && player.hp > 0 && heroHasSkill(player, "UAT_KHI");
  });
  const next = state.uatKhiQueue[0];
  if (!next) return false;
  state.phase = "AWAIT_UAT_KHI";
  state.waitingTargetSeat = next.seat;
  state.waitingReactionType = "UAT_KHI";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  return true;
}

function triggerLapLang(state, player) {
  if (!player || !heroHasSkill(player, "LAP_LANG") || player.usedSkills?.LapLang) return false;
  if (!player.usedSkills) player.usedSkills = {};
  player.usedSkills.LapLang = true;
  const damageDealt = Math.max(0, Number(state.turnDamageDealtAmount) || (state.turnDamageDealt ? 1 : 0));
  const drawCount = damageDealt > 0 ? Math.min(2, damageDealt) : 1; // final36 nerf nho: Lap Lang -1 la (khong sat thuong 2->1, co sat thuong dmg+1 tran3 -> dmg tran2)
  drawCards(state, player.seat, drawCount);
  recordAction(state, {
    type: "LAP_LANG_DRAW",
    casterSeat: player.seat,
    drawCount,
    skillActivations: [{ name: "Lập Làng", seat: player.seat }],
    description: damageDealt > 0
      ? `🌾 <b>${player.generalName}</b> đã gây ${damageDealt} sát thương trong lượt, sau khi bỏ bài kích hoạt [Lập Làng] rút ${drawCount} lá bài.`
      : `🏘️ <b>${player.generalName}</b> không gây sát thương trong lượt, sau khi bỏ bài kích hoạt [Lập Làng] rút 1 lá bài.`
  });
  return true;
}

function startNextKhoiBinhPrompt(state) {
  state.khoiBinhQueue = (state.khoiBinhQueue || []).filter((pending) => {
    const player = state.players.find((candidate) => candidate.seat === pending.seat);
    const source = state.players.find((candidate) => candidate.seat === pending.sourceSeat);
    return isLivingPlayer(player) && heroHasSkill(player, "KHOI_BINH") && !player.khoiBinhUsedThisTurn && isLivingPlayer(source);
  });
  const next = state.khoiBinhQueue[0];
  if (!next) return false;
  state.phase = "AWAIT_KHOI_BINH";
  state.waitingTargetSeat = next.seat;
  state.waitingReactionType = "KHOI_BINH";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  const source = state.players.find((player) => player.seat === next.sourceSeat);
  const owner = state.players.find((player) => player.seat === next.seat);
  const desc = next.sourceSeat === next.seat
    ? `⚔️ ${owner?.generalName || "Triệu Quốc Đạt"} có thể phát động [Khởi Binh]: rút 1 lá (nếu là bài Đỏ tiếp tục rút).`
    : `⚔️ ${owner?.generalName || "Triệu Quốc Đạt"} có thể phát động [Khởi Binh]: bản thân rút 1 lá (rút bài Đỏ tiếp tục rút, tối đa 2); chỉ đồng minh gây sát thương mới rút thêm 1 lá.`;
  recordAction(state, { type: "KHOI_BINH_PROMPT", casterSeat: next.seat, targetSeat: next.sourceSeat, skillActivations: [{ name: "Khởi Binh", seat: next.seat }], description: desc });
  return true;
}

function startNextHuynhTruongPrompt(state) {
  state.huynhTruongQueue = (state.huynhTruongQueue || []).filter(({ seat }) => {
    const player = state.players.find((candidate) => candidate.seat === seat);
    return isLivingPlayer(player) && heroHasSkill(player, "HUYNH_TRUONG") && (player.hand || []).length > 0 && state.players.some((candidate) => isLivingPlayer(candidate) && candidate.seat !== seat);
  });
  const next = state.huynhTruongQueue[0];
  if (!next) return false;
  state.phase = "AWAIT_HUYNH_TRUONG";
  state.waitingTargetSeat = next.seat;
  state.waitingReactionType = "HUYNH_TRUONG";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  const owner = state.players.find((player) => player.seat === next.seat);
  recordAction(state, { type: "HUYNH_TRUONG_PROMPT", casterSeat: next.seat, skillActivations: [{ name: "Huynh Trưởng", seat: next.seat }], description: `🤝 ${owner?.generalName || "Triệu Quốc Đạt"} có thể phát động [Huynh Trưởng]: đưa 1 lá trên tay cho người khác, rồi rút 2 lá.` });
  return true;
}

function startNextCotKinhPrompt(state) {
  state.cotKinhQueue = (state.cotKinhQueue || []).filter(({ seat }) => {
    const player = state.players.find((candidate) => candidate.seat === seat);
    return isLivingPlayer(player) && heroHasSkill(player, "COT_KINH");
  });
  const next = state.cotKinhQueue[0];
  if (!next) return false;
  state.phase = "AWAIT_COT_KINH_TARGET";
  state.waitingTargetSeat = next.seat;
  state.waitingReactionType = "COT_KINH_TARGET";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  const owner = state.players.find((player) => player.seat === next.seat);
  recordAction(state, {
    type: "COT_KINH_PROMPT",
    casterSeat: next.seat,
    skillActivations: [{ name: "Cột Kinh", seat: next.seat }],
    description: `🏛️ ${owner?.generalName || "Đinh Liễn"} vừa mất máu, có thể kích hoạt [Cột Kinh]: chỉ định 1 người chơi khác phải tự bỏ 1 lá trên tay.`
  });
  return true;
}

function startNextNhiepChinhPrompt(state) {
  state.nhiepChinhQueue = (state.nhiepChinhQueue || []).filter((pending) => {
    const owner = state.players.find((player) => player.seat === pending.seat);
    return owner && isLivingPlayer(owner) && (owner.hand || []).length > 0 && heroHasSkill(owner, "NHIEP_CHINH");
  });
  if (state.nhiepChinhQueue.length === 0) return false;
  const next = state.nhiepChinhQueue[0];
  const owner = state.players.find((player) => player.seat === next.seat);
  state.phase = "AWAIT_NHIEP_CHINH";
  state.waitingTargetSeat = next.seat;
  state.waitingReactionType = "NHIEP_CHINH";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "NHIEP_CHINH_PROMPT",
    casterSeat: next.seat,
    damagedSeat: next.damagedSeat,
    skillActivations: [{ name: "Nhiếp Chính", seat: next.seat }],
    description: `👑 ${owner?.generalName || "Dương Vân Nga"} có thể kích hoạt [Nhiếp Chính], chọn 1 người khác để đấu điểm.`
  });
  return true;
}

function startNextNamQuocSonHaPrompt(state) {
  state.namQuocSonHaQueue = (state.namQuocSonHaQueue || []).filter(({ seat }) => {
    const player = state.players.find((candidate) => candidate.seat === seat);
    return isLivingPlayer(player) && heroHasSkill(player, "NAM_QUOC_SON_HA");
  });
  if (!state.namQuocSonHaQueue || state.namQuocSonHaQueue.length === 0) return false;
  const next = state.namQuocSonHaQueue[0];
  const owner = state.players.find((player) => player.seat === next.seat);
  if (!owner) return false;

  if (owner.isAI) {
    state.namQuocSonHaQueue.shift();
    const buffed = state.players.filter(p => isLivingPlayer(p) && p.seat !== owner.seat && areTeammatesInState(state, owner.seat, p.seat)); // final37: chi dong minh khac, khong cong don
    for (const p of buffed) {
      p.namQuocSonHaRangeBuff = Math.min(1, (Number(p.namQuocSonHaRangeBuff) || 0) + 1);
    }
    recordAction(state, {
      type: "NAM_QUOC_SON_HA_BUFF",
      casterSeat: owner.seat,
      targetSeats: buffed.map(p => p.seat),
      skillActivations: [{ name: "Nam Quốc Sơn Hà", seat: owner.seat }],
      description: `⚔️ <b>${owner.generalName}</b> kích hoạt [Nam Quốc Sơn Hà], tăng 1 tầm đánh cho ${buffed.map(p => p.generalName).join(", ")} trong 1 lượt!`
    });
    return false;
  }

  state.phase = "AWAIT_NAM_QUOC_SON_HA";
  state.waitingTargetSeat = next.seat;
  state.waitingReactionType = "NAM_QUOC_SON_HA";
  state.waitingTimer = 25;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "NAM_QUOC_SON_HA_PROMPT",
    casterSeat: next.seat,
    skillActivations: [{ name: "Nam Quốc Sơn Hà", seat: next.seat }],
    description: `📜 <b>${owner.generalName}</b> kích hoạt [Nam Quốc Sơn Hà], hãy chọn mục tiêu để tăng 1 tầm đánh trong 1 lượt (hoặc Bỏ qua)!`
  });
  return true;
}

function startPendingDamageSkillPrompt(state) {
  while (state.thanChinhQueue?.length) {
    const pending = state.thanChinhQueue.shift();
    const caster = state.players.find(p => p.seat === pending.casterSeat);
    const target = state.players.find(p => p.seat === pending.targetSeat);
    if (!isLivingPlayer(caster) || !isLivingPlayer(target)) continue;
    if (!target.hand.length) {
      applyDamageToPlayer(state, target.seat, 1, "Thân Chinh", "NORMAL", false, { attackerSeat: caster.seat, skipThanChinh: true });
      if (state.phase !== "PLAY") return true;
      continue;
    }
    state.pendingThanChinhLeHoan = pending;
    state.phase = "AWAIT_THAN_CHINH_LE_HOAN";
    state.waitingTargetSeat = target.seat;
    state.waitingReactionType = "THAN_CHINH_CHOICE";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "THAN_CHINH_LE_HOAN_PROMPT", casterSeat: caster.seat, targetSeat: target.seat,
      skillActivations: [{ name: "Thân Chinh", seat: caster.seat }],
      description: `${target.generalName} chọn giao 1 lá trên tay cho ${caster.generalName} hoặc chịu thêm 1 sát thương.` });
    return true;
  }
  return startNextKhoiBinhPrompt(state) || startNextHuynhTruongPrompt(state) || startNextCotKinhPrompt(state) || startNextNhiepChinhPrompt(state) || startNextNamQuocSonHaPrompt(state);
}

function getBaseMaxSlashes(state, player) {
  if (!player) return 1;
  const mutatorBonus = state?.mutatorId === "VAN_TIEN" && Math.max(0, Number(player?.turnsTaken) || 0) >= 2 ? 1 : 0;
  const noDinhBonus = state?.turnSeat === player.seat && heroHasSkill(player, "NO_DINH") && player.hp <= 2 && !player.noDinhFreeSlashUsedThisTurn ? 1 : 0; // final38: Trảm miễn phí chỉ khi <=2 máu
  const demMoBonus = heroHasSkill(player, "DEM_MO") && player.chua1?.demMoActive ? 99 : 0;
  return (state.bossId === "TO_DINH" && player.seat === 4 ? 2 : 1) + mutatorBonus + (player?.extraSlashLimit || 0) + noDinhBonus + demMoBonus;
}

function requiresTarget(card) {
  return cardRequiresTarget(card);
}

function isDaTrachSlashBlocked(target, card) {
  return isSlash(card)
    && heroHasSkill(target, "DA_TRACH") && (target.hand || []).length === 0;
}

function hasDelayedScroll(player) {
  return (player?.judgements || []).some((card) => card.category === CARD_CATEGORIES.DELAYED_SCROLL);
}

function validateNgoaTrieuTarget(target, card) {
  if (target?.hp <= 1 && heroHasSkill(target, "NGOA_TRIEU") && [
    CARD_SUBTYPES.SNATCH,
    CARD_SUBTYPES.DISMANTLE,
    CARD_SUBTYPES.SUPPLY_SHORTAGE,
    CARD_SUBTYPES.ACEDIA,
    CARD_SUBTYPES.THUY_TRIEU_RUT,
    CARD_SUBTYPES.IRON_CHAIN,
    CARD_SUBTYPES.HICH_TUONG_SI,
    CARD_SUBTYPES.PHU_DE_TRUU_TAN
  ].includes(card.subType)) {
    return { error: `${target.generalName} có [Ngọa Triều] (1 Máu), miễn nhiễm Cẩm Nang thông thường không gây sát thương`, code: "NGOA_TRIEU_BLOCKED" };
  }
  return null;
}

function validateTarget(state, casterSeat, targetSeat, card) {
  if (!requiresTarget(card)) return null;
  const normalizedTarget = Number(targetSeat);
  // Validate against this match's seats; eight-player tables include seats 5–8.
  if (!Number.isInteger(normalizedTarget) || !isSeatInState(state, normalizedTarget)) {
    return { error: "Cần chọn mục tiêu" };
  }
  if (normalizedTarget === casterSeat) return { error: "Không thể chọn chính mình" };
  const target = state.players.find((player) => player.seat === normalizedTarget);
  if (!isLivingPlayer(target)) return { error: "Mục tiêu không hợp lệ" };
  const caster = state.players.find((player) => player.seat === casterSeat);
  if ([CARD_SUBTYPES.SNATCH, CARD_SUBTYPES.DISMANTLE].includes(card.subType) && heroHasSkill(target, "THIET_DIEN")) {
    return { error: `${target.generalName} có kỹ năng [Thiết Diện], miễn nhiễm hoàn toàn với Vườn Không Nhà Trống và Đột Kích Trộm Lương`, code: "THIET_DIEN_BLOCKED" };
  }
  if (card.category === CARD_CATEGORIES.DELAYED_SCROLL && heroHasSkill(target, "TRAN_AI")) {
    return { error: "Trấn Ải: mục tiêu miễn nhiễm Cẩm Nang Trì Hoãn", code: "TRAN_AI_BLOCKED" };
  }
  if (card.category === CARD_CATEGORIES.DELAYED_SCROLL && heroHasSkill(target, "THIEN_CAM") && target.hp <= 2) {
    return { error: "Thiên Cảm: mục tiêu không thể nhận Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống", code: "THIEN_CAM_BLOCKED" };
  }
  const ngoaTrieuError = validateNgoaTrieuTarget(target, card);
  if (ngoaTrieuError) return ngoaTrieuError;
  if (card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG && heroHasSkill(target, "THUY_CHIEN")) {
    return { error: "Thủy Chiến: mục tiêu không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng" };
  }
  if (isDaTrachSlashBlocked(target, card)) {
    return { error: "Dạ Trạch: mục tiêu không có bài trên tay nên không thể bị Trảm chỉ định", code: "DA_TRACH_BLOCKED" };
  }
  const waterSlashIgnoresDistance = card?.subType === CARD_SUBTYPES.ATTACK_WATER && hasBachDangBoat(caster);
  const teGiangIgnoresDistance = isSlash(card) && heroHasSkill(caster, "TE_GIANG") && !hasHorse(target);
  if (isSlash(card) && !waterSlashIgnoresDistance && !teGiangIgnoresDistance && !hasWeaponRange(state, casterSeat, normalizedTarget)) {
    return { error: "Mục tiêu ngoài tầm đánh" };
  }
  if (card.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE && !heroHasSkill(caster, "BO_CAU")
      && getDistance(state, casterSeat, normalizedTarget) > 1) {
    return { error: "Lá bài này cần dùng trong tầm Ngựa" };
  }
  if (card.subType === CARD_SUBTYPES.SNATCH && !heroHasSkill(caster, "BO_CAU")
      && getDistance(state, casterSeat, normalizedTarget) > 1) {
    return { error: "Mục tiêu ngoài tầm" };
  }

  if ([CARD_SUBTYPES.SNATCH, CARD_SUBTYPES.DISMANTLE].includes(card.subType)) {
    const targetHand = target.hand ? target.hand.length : 0;
    const targetEquip = target.equipments ? target.equipments.length : 0;
    const targetJudge = target.judgements ? target.judgements.length : 0;
    if (targetHand + targetEquip + targetJudge === 0) {
      return { error: "Mục tiêu không có bài để chọn" };
    }
  }
  if (card.subType === CARD_SUBTYPES.PHU_DE_TRUU_TAN && !(target.equipments || []).length) {
    return { error: "Mục tiêu không có Trang bị để trả về tay" };
  }
  return null;
}

function collectHichTarget(state, casterSeat, targetSeat, card, payload = {}) {
  const rawSeats = [
    ...(Array.isArray(card?.targetSeats) ? card.targetSeats : []),
    ...(Array.isArray(payload?.targetSeats) ? payload.targetSeats : []),
    targetSeat,
    card?.targetSeat2,
    payload?.targetSeat2,
  ];
  const seats = [];
  for (const rawSeat of rawSeats) {
    if (rawSeat === undefined || rawSeat === null || rawSeat === "" || Number(rawSeat) === 0) continue;
    const seat = Number(rawSeat);
    if (!isSeatInState(state, seat) || seat === casterSeat) {
      return { error: "Cần chọn đúng 1 người chơi khác còn sống cho Hịch Tướng Sĩ" };
    }
    if (!isLivingPlayer(state.players.find((player) => player.seat === seat))) {
      return { error: "Người được chọn cho Hịch Tướng Sĩ không còn sống" };
    }
    const ngoaTrieuError = validateNgoaTrieuTarget(state.players.find((player) => player.seat === seat), card);
    if (ngoaTrieuError) return ngoaTrieuError;
    if (!seats.includes(seat)) seats.push(seat);
  }
  return seats.length === 1
    ? { targetSeat: seats[0] }
    : { error: "Cần chọn đúng 1 người chơi khác còn sống cho Hịch Tướng Sĩ" };
}

function validateBorrowSwordTargets(state, weaponOwnerSeat, forcedTargetSeat) {
  const weaponOwner = state.players.find((player) => player.seat === Number(weaponOwnerSeat));
  if (!isLivingPlayer(weaponOwner)) return { error: "Mục tiêu Mượn Gươm không còn hợp lệ" };
  const weapon = weaponOwner?.equipments?.find((equipment) => equipment.subType === CARD_SUBTYPES.WEAPON);
  if (!weapon) return { error: "Mục tiêu chưa trang bị Vũ khí" };

  const forcedSeat = Number(forcedTargetSeat);
  const forcedTarget = state.players.find((player) => player.seat === forcedSeat);
  if (!Number.isInteger(forcedSeat) || !isLivingPlayer(forcedTarget)
      || forcedSeat === weaponOwner.seat || !hasWeaponRange(state, weaponOwner.seat, forcedSeat)) {
    return { error: "Cần chọn mục tiêu khác trong tầm đánh của người đang có vũ khí" };
  }
  if (heroHasSkill(forcedTarget, "DA_TRACH") && (forcedTarget.hand || []).length === 0) {
    return { error: "Dạ Trạch: mục tiêu không có bài trên tay nên không thể bị Trảm chỉ định", code: "DA_TRACH_BLOCKED" };
  }
  return { weaponOwner, weapon, forcedTargetSeat: forcedSeat };
}

function collectIronChainTargets(state, card, targetSeat, payload = {}) {
  const rawTargetSeats = [
    ...(Array.isArray(card?.targetSeats) ? card.targetSeats : []),
    ...(Array.isArray(payload?.targetSeats) ? payload.targetSeats : []),
    targetSeat,
    card?.targetSeat2,
    payload?.targetSeat2,
  ];
  const seats = [];
  for (const rawSeat of rawTargetSeats) {
    if (rawSeat === undefined || rawSeat === null || rawSeat === "" || Number(rawSeat) === 0) continue;
    const seat = Number(rawSeat);
    if (!isSeatInState(state, seat)) {
      return { error: "Mục tiêu Xích Tâm Tỏa không hợp lệ" };
    }
    if (seats.includes(seat)) continue;
    if (seats.length >= 2) {
      return { error: "Xích Tâm Tỏa chỉ được chọn tối đa 2 mục tiêu" };
    }
    if (!isLivingPlayer(state.players.find((player) => player.seat === seat))) {
      return { error: "Mục tiêu Xích Tâm Tỏa không còn sống" };
    }
    const ngoaTrieuError = validateNgoaTrieuTarget(state.players.find((player) => player.seat === seat), card);
    if (ngoaTrieuError) return ngoaTrieuError;
    seats.push(seat);
  }
  if (seats.length === 0) {
    return payload?.recast === true || card?.recast === true
      ? { seats: [], recast: true }
      : { error: "Cần chọn ít nhất 1 mục tiêu cho Xích Tâm Tỏa hoặc chọn Đổi lá" };
  }
  if (payload?.recast === true || card?.recast === true) {
    return { error: "Đổi lá Xích Tâm Tỏa không thể chọn mục tiêu" };
  }
  return { seats, recast: false };
}

function findCanVeGuard(state, casterSeat, targetSeat) {
  return state.players.find((candidate) =>
    isLivingPlayer(candidate)
    && candidate.seat !== Number(targetSeat)
    && candidate.seat !== Number(casterSeat)
    && heroHasSkill(candidate, "CAN_VE")
  ) || null;
}

function enterCanVePrompt(state, canVeGuard, targetPlayer, activeCardOverride = null) {
  state.phase = "AWAIT_CAN_VE";
  state.waitingTargetSeat = canVeGuard.seat;
  state.waitingReactionType = "CAN_VE";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  if (activeCardOverride && typeof activeCardOverride === "object") {
    state.activeCard = activeCardOverride;
  } else if (state.activeCard && typeof state.activeCard === "object") {
    state.activeCard.canVeGuardSeat = canVeGuard.seat;
    state.activeCard.canVeOriginalTargetSeat = targetPlayer.seat;
  }
  recordAction(state, {
    type: "CAN_VE_PROMPT",
    casterSeat: canVeGuard.seat,
    targetSeat: targetPlayer.seat,
    guardianSeat: canVeGuard.seat,
    skillActivations: [{ name: "Cận Vệ", seat: canVeGuard.seat }],
    description: `🛡️ ${canVeGuard.generalName} có thể kích hoạt [Cận Vệ], rút 2 lá bài và thay đổi mục tiêu bị Trảm (${targetPlayer.generalName}) thành bản thân.`
  });
  return { success: true, state };
}

function startSlashResolution(state, slashCard, casterSeat, targetSeat, options = {}) {
  slashCard = bossSlash(state, brawlSlash(state, slashCard, casterSeat), casterSeat);
  const caster = state.players.find((player) => player.seat === casterSeat);
  const target = state.players.find((player) => player.seat === targetSeat);
  let countsTowardTurnSlashLimit = options.countsTowardTurnSlashLimit !== false;
  const noDinhFreeSlash = countsTowardTurnSlashLimit && !options.skipSlashInit && state.turnSeat === casterSeat
    && heroHasSkill(caster, "NO_DINH") && caster.hp <= 2 && !caster.noDinhFreeSlashUsedThisTurn; // final38
  if (noDinhFreeSlash) {
    countsTowardTurnSlashLimit = false;
    caster.noDinhFreeSlashUsedThisTurn = true;
    options = { ...options, countsTowardTurnSlashLimit: false };
  }
  if (!caster || !target || !isLivingPlayer(target)) {
    if (options.resetOnFailure) resetWaitingState(state);
    return { error: "Mục tiêu Trảm không còn hợp lệ" };
  }
  if (caster.s7180?.noSlashThisTurn && state.turnSeat === casterSeat && !options.skipSlashInit) {
    return { error: "Truyền Nghệ: lượt dùng kỹ năng này bạn không được dùng Trảm" };
  }

  if(!state.tableCards?.some(e=>e.pending&&e.card.id===slashCard.id)) {
    putTableCard(state,slashCard,casterSeat,cardTableTargets(state,slashCard,casterSeat,targetSeat));
  }

  if (!slashCard.waterWeaponResolved && !options.skipSlashInit && firstEquipmentHook(caster, 'optionalWaterSlash', { slash: slashCard })?.value) {
    state.pendingWaterSlash = { slashCard, casterSeat, targetSeat, options };
    state.phase = "AWAIT_WATER_WEAPON";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "WATER_WEAPON";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = { cardId:slashCard.id, cardName:slashCard.name, casterSeat, targetSeat };
    recordAction(state, { type:"WATER_WEAPON_PROMPT", casterSeat, targetSeat,
      description:`🌊 ${caster.generalName}: có muốn kích hoạt [Thủy Kích Bạch Đằng], đổi đòn Trảm thường này thành Trảm Thủy?` });
    return { success:true, state };
  }
  options = { ...options, inheritedActiveCard:{ ...options.inheritedActiveCard, waterWeaponResolved:slashCard.waterWeaponResolved === true, waterWeaponConvert:slashCard.waterWeaponConvert === true } };

  const isSlashResumingAfterPreTrigger = options.skipSlashInit === true;
  let phuTranDiscardPending = false;
  if (!isSlashResumingAfterPreTrigger) {
    if (options.discardSlash !== false) discardCard(state, slashCard);
    if (countsTowardTurnSlashLimit) state.slashesUsedThisTurn++;
    s7180OnSlashUsed(state, casterSeat);
    caster.usedSkills = caster.usedSkills || {};
    caster.usedSkills.TramUsedThisTurn = true;
    if (state.turnSeat === caster.seat) {
      caster.usedSlashInOwnTurn = true;
      if (heroHasSkill(caster, "OAI_NHUOC") && !caster.oaiNhuocUsedThisTurn) {
        caster.oaiNhuocUsedThisTurn = true;
        options = { ...options, inheritedActiveCard: { ...options.inheritedActiveCard, oaiNhuocTrigger: true } };
      }
    }

    if (heroHasSkill(caster, "PHU_TRAN") && !getEquippedWeapon(caster)) {
      drawCards(state, casterSeat, 3);
      recordAction(state, {
        type: "PHU_TRAN_DRAW",
        casterSeat,
        cardId: slashCard.id,
        cardName: slashCard.name,
        skillActivations: [{ name: "Phù Trấn", seat: casterSeat }],
        description: `🏹 ${caster.generalName} kích hoạt [Phù Trấn], rút 3 lá vì dùng Trảm khi không đeo vũ khí, sau đó bỏ 1 lá bài trên tay.`
      });
      // Chỉ mở lựa chọn bỏ khi còn bài trên tay; chồng bài cạn và tay rỗng
      // thì không có lá nào để bỏ, Trảm tiếp tục để trận không treo.
      phuTranDiscardPending = (caster.hand || []).length > 0;
    }

    if (heroHasSkill(caster, "NAM_TAN") && options.discardSlash !== false && !slashCard._namTanEvaluated) {
      slashCard._namTanEvaluated = true;
      drawCards(state, casterSeat, 1);
      recordAction(state, {
        type: "NAM_TAN_DRAW",
        casterSeat,
        targetSeat,
        cardId: slashCard.id,
        cardName: slashCard.name,
        skillActivations: [{ name: "Nam Tấn", seat: casterSeat }],
        description: `⚔️ ${caster.generalName} kích hoạt [Nam Tấn], khi sử dụng Trảm rút 1 lá bài!`
      });
    }
  }

  if (slashCard.dienHongBonus === undefined) {
    slashCard = { ...slashCard, dienHongBonus: Math.max(0, Number(caster.dienHongBuff) || 0) };
    caster.dienHongBuff = 0;
  }
  options.inheritedActiveCard.dienHongBonus = slashCard.dienHongBonus;
  const isCurrentTurnActor = casterSeat === state.turnSeat;
  const isWine = isSlashResumingAfterPreTrigger
    ? Boolean(options.precomputedWineBuff)
    : (!!caster.isWineBuffActive || (isCurrentTurnActor && state.isWineBuffActive));
  const wineBonus = isSlashResumingAfterPreTrigger
    ? (Number(options.precomputedWineBonus) || 0)
    : (heroHasSkill(caster, "BAO_NO") ? (caster.wineBonusDamage || (isWine ? 1 : 0)) : (isWine ? 1 : 0));
  const chienTuongBonus = heroHasSkill(caster, "CHIEN_TUONG") ? 1 : 0;
  const khoiNghiaBonus = heroHasSkill(caster, "KHOI_NGHIA") && getEquippedWeapon(caster, "Thuận Thiên") ? 1 : 0;
  const damage = 1 + wineBonus + chienTuongBonus + khoiNghiaBonus + slashCard.dienHongBonus;
  state.s8190SlashPending = { attackerSeat: casterSeat, targetSeat, turnSeat: state.turnSeat };
  if (!isSlashResumingAfterPreTrigger) {
    caster.isWineBuffActive = false;
    caster.wineBonusDamage = 0;
    if (isCurrentTurnActor) state.isWineBuffActive = false;
  }

  if (phuTranDiscardPending) {
    state.pendingPhuTranDiscard = {
      slashCard: { ...slashCard },
      casterSeat,
      targetSeat,
      options: {
        ...options,
        skipSlashInit: true,
        precomputedWineBuff: isWine,
        precomputedWineBonus: wineBonus
      }
    };
    state.phase = "AWAIT_PHU_TRAN_DISCARD";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "DISCARD";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = {
      ...(options.inheritedActiveCard || {}),
      cardId: slashCard.id,
      cardName: slashCard.name,
      name: slashCard.name,
      subType: slashCard.subType,
      category: slashCard.category,
      suit: slashCard.suit,
      rank: slashCard.rank,
      casterSeat,
      targetSeat,
      damage,
      phuTranDiscard: true
    };
    recordAction(state, {
      type: "PHU_TRAN_DISCARD_PROMPT",
      casterSeat,
      targetSeat,
      cardId: slashCard.id,
      cardName: slashCard.name,
      skillActivations: [{ name: "Phù Trấn", seat: casterSeat }],
      description: `🏹 ${caster.generalName} chọn 1 lá bài trên tay để bỏ theo [Phù Trấn] trước khi Trảm tiếp tục.`
    });
    return { success: true, state };
  }

  if (!options.skipUuThiep && heroHasSkill(caster, "UU_THIEP") && caster.seat !== target.seat) {
    const promptResult = triggerUuThiep(state, caster.seat, target.seat, {
      slashCard: { ...slashCard },
      casterSeat: caster.seat,
      targetSeat: target.seat,
      options: {
        ...options,
        skipUuThiep: true,
        skipSlashInit: true,
        precomputedWineBuff: isWine,
        precomputedWineBonus: wineBonus
      }
    });
    if (promptResult) return promptResult;
  }

  const ignoreArmor = Boolean(options.ignoreArmor || slashCard.ignoreArmor
    || (heroHasSkill(caster, "TRANG_TIET") && slashCard.subType === CARD_SUBTYPES.ATTACK_WATER)
    || s8190(target).ham?.ownerSeat === casterSeat);
  const hasThuanThien = getEquippedWeapon(caster, "Thuận Thiên") || ignoreArmor;
  const giapTaySonBlock = firstEquipmentHook(target, 'blockSlash', { slash: slashCard });
  if (!hasThuanThien && giapTaySonBlock) {
    if (continueLienChauAfterSkippedSlash(state, slashCard, casterSeat, options)) return { success: true, state };
    resetWaitingState(state);
    recordAction(state, {
      type: "SLASH_BLOCKED_BY_GIAP_TAY_SON",
      casterSeat,
      targetSeat,
      cardId: slashCard.id,
      cardName: slashCard.name,
      skillActivations: [{ name: "Giáp Tây Sơn", seat: targetSeat }],
      description: `🛡️ [Giáp Tây Sơn] vô hiệu hóa Trảm bài Đen/Cam của ${caster.generalName}!`
    });
    return { success: true, state };
  }
  if (!hasThuanThien && slashCard.subType === CARD_SUBTYPES.ATTACK_NORMAL
      && target.equipments?.some((equipment) =>
        equipment.subType === CARD_SUBTYPES.ARMOR && equipment.name?.includes("Giáp Đồng"))) {
    if (continueLienChauAfterSkippedSlash(state, slashCard, casterSeat, options)) return { success: true, state };
    resetWaitingState(state);
    recordAction(state, {
      type: "SLASH_BLOCKED_BY_ARMOR",
      casterSeat,
      targetSeat,
      cardId: slashCard.id,
      cardName: slashCard.name,
      skillActivations: [{ name: "Giáp Đồng Sơn Vi", seat: targetSeat }],
      description: `🛡️ [Giáp Đồng Sơn Vi] vô hiệu hóa ${formatCardText(slashCard)} của ${caster.generalName}!`
    });
    return { success: true, state };
  }

  const damageElement = slashCard.subType === CARD_SUBTYPES.ATTACK_FIRE
    ? "FIRE"
    : slashCard.subType === CARD_SUBTYPES.ATTACK_WATER ? "WATER"
      : "NORMAL";
  const cocNgamBonus = damageElement === "WATER" && heroHasSkill(caster, "COC_NGAM")
    && (target.judgements || []).some((judgement) => judgement.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG);
  const totalDamage = (options.anBinhActive || slashCard.anBinhActive) ? 1 : damage + (cocNgamBonus ? 1 : 0);
  const oaiNhuocRequired = heroHasSkill(caster, "OAI_NHUOC")
    && options.inheritedActiveCard?.oaiNhuocTrigger === true
    && (target.hand || []).length >= 2; // final37 nerf: Oai Nhuoc chi khi muc tieu co >=2 la tren tay
  // Skill 61-70 reactive prompts (sequential, each skippable once)
  if (!options.skipHongHoc && !options.hongHocRedirected) {
    const guard = state.players.find((cand) => isLivingPlayer(cand) && cand.seat !== target.seat && cand.seat !== casterSeat
      && heroHasSkill(cand, "HONG_HOC") && !s6170Used(cand, "HongHoc")
      && areTeammatesInState(state, cand.seat, target.seat)
      && (cand.hand || []).some((c) => cardColor(c.suit) === "BLACK"));
    if (guard) {
      return s6170Prompt(state, "HONG_HOC", guard.seat, target.seat,
        `🦢 <b>${guard.generalName}</b> có thể bỏ 1 lá Đen kích hoạt [Hồng Hộc], gánh đòn Trảm thay ${target.generalName}.`,
        { skillName: "Hồng Hộc", ...s6170SlashPending(slashCard, casterSeat, target.seat, options, isWine, wineBonus) });
    }
  }
  if (!options.skipThuyetKhach && heroHasSkill(target, "THUYET_KHACH")
      && (target.hand || []).some((c) => [CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(c.category))) {
    return s6170Prompt(state, "THUYET_KHACH", target.seat, target.seat,
      `🗣️ <b>${target.generalName}</b> có thể bỏ 1 lá Cẩm Nang kích hoạt [Thuyết Khách], vô hiệu đòn Trảm.`,
      { skillName: "Thuyết Khách", ...s6170SlashPending(slashCard, casterSeat, target.seat, options, isWine, wineBonus) });
  }
  if (!options.skipThienBinh && heroHasSkill(target, "THIEN_BINH") && s6170(target).thienBinh.length > 0) {
    return s6170Prompt(state, "THIEN_BINH", target.seat, target.seat,
      `👻 <b>${target.generalName}</b> có thể lật 1 Hình Nộm [Thiên Binh]: Đỏ hủy đòn Trảm, Đen vỡ nộm.`,
      { skillName: "Thiên Binh", ...s6170SlashPending(slashCard, casterSeat, target.seat, options, isWine, wineBonus) });
  }
  if (!options.skipDoiNan && heroHasSkill(target, "DOI_NAN") && !s6170Used(target, "DoiNan") && (target.hand || []).length > 0) {
    const _dnSlash = s6170SlashPending(slashCard, casterSeat, target.seat, options, isWine, wineBonus);
    return s6170Prompt(state, "DOI_NAN", target.seat, target.seat,
      `🎭 <b>${target.generalName}</b> có thể bỏ 1 lá kích hoạt [Đối Nan]: ${caster.generalName} phải bỏ lá cùng màu, không thì đòn Trảm bị vô hiệu. Chọn đúng lá sẽ bỏ; hết giờ sẽ không kích hoạt.`,
      { skillName: "Đối Nan", ..._dnSlash, slashOptions: _dnSlash.options, casterSeat,
        title: "🎭 ĐỐI NAN: CHỌN LÁ BỎ", confirmText: "🎭 BỎ LÁ NÀY KÍCH HOẠT", passText: "KHÔNG KÍCH HOẠT",
        options: [...(target.hand || []).map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })), { id: "DECLINE", label: "Không kích hoạt Đối Nan" }] });
  }
  const nghichYTarget = !options.skipNghichY && heroHasSkill(target, "NGHICH_Y") && (target.hand || []).length > 0
    ? state.players.find((candidate) => isLivingPlayer(candidate) && candidate.seat !== target.seat && candidate.seat !== casterSeat && !isDaTrachSlashBlocked(candidate, slashCard) && hasWeaponRange(state, target.seat, candidate.seat))
    : null;
  if (nghichYTarget) {
    state.pendingNghichY = {
      slashCard: { ...slashCard },
      casterSeat,
      options: { ...options, skipNghichY: true, skipUuThiep: true, skipSlashInit: true, precomputedWineBuff: isWine, precomputedWineBonus: wineBonus }
    };
    state.phase = "AWAIT_NGHICH_Y";
    state.waitingTargetSeat = target.seat;
    state.waitingReactionType = "NGHICH_Y";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = {
      ...(options.inheritedActiveCard || {}),
      cardId: slashCard.id,
      cardName: slashCard.name,
      name: slashCard.name,
      subType: slashCard.subType,
      category: slashCard.category,
      suit: slashCard.suit,
      rank: slashCard.rank,
      casterSeat,
      targetSeat,
      damage: totalDamage,
      anBinhActive: Boolean(options.anBinhActive || slashCard.anBinhActive),
      capTapSlash: Boolean(options.capTapSlash),
      damageElement,
      ignoreArmor,
      isWineBuff: isWine,
      nghichYSourceSeat: casterSeat,
      oaiNhuocRequired
    };
    recordAction(state, { type: "NGHICH_Y_PROMPT", casterSeat, targetSeat, skillActivations: [{ name: "Nghịch Ý", seat: target.seat }], description: `🌀 ${target.generalName} bị nhắm bởi Trảm và có thể bỏ 1 lá để chuyển đòn sang người khác trong tầm.` });
    return { success: true, state };
  }

  const isPhaTong = Boolean(slashCard.phaTongActive || options.inheritedActiveCard?.phaTongActive || slashCard.maiKiemUnblockable);
  const isTranNamUnavoidable = Boolean(slashCard.tranNamUnavoidable || options.inheritedActiveCard?.tranNamActive)
    || (heroHasSkill(caster, "TRAN_NAM")
      && slashCard.subType === CARD_SUBTYPES.ATTACK_NORMAL
      && ["BLACK", "BLUE"].includes(cardColor(slashCard.suit)));
  const isThuongTuong = hasThuongTuong(caster);
  const anBinhActive = Boolean(options.anBinhActive || slashCard.anBinhActive);
  const dungHanActive = heroHasSkill(caster, "DUNG_HAN") && Number(target.hp) > Number(caster.hp);
  if (!options.skipDaVu && heroHasSkill(target, "DA_VU") && !s6170Used(target, "DaVu") && (target.hand || []).length > 0) {
    const _dvSlash = s6170SlashPending(slashCard, casterSeat, target.seat, options, isWine, wineBonus);
    return s91100Prompt(state, "DA_VU", target.seat, target.seat,
      `🌧️ <b>${target.generalName}</b> có thể bỏ 1 lá kích hoạt [Dạ Vũ] lẩn vào mưa đêm vô hiệu đòn Trảm (bỏ thêm 1 trang bị nếu có, mất dấu với đồng minh tới đầu lượt sau). Chọn đúng lá tay, rồi chọn trang bị; hết giờ sẽ không kích hoạt.`,
      { skillName: "Dạ Vũ", ..._dvSlash, slashOptions: _dvSlash.options,
        title: "🌧️ DẠ VŨ: CHỌN LÁ TAY BỎ", confirmText: "🌧️ BỎ LÁ NÀY LẨN MƯA", passText: "KHÔNG KÍCH HOẠT",
        options: [...(target.hand || []).map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })), { id: "DECLINE", label: "Không kích hoạt Dạ Vũ" }] });
  }
  const canVeGuard = !options.skipCanVe ? findCanVeGuard(state, casterSeat, target.seat) : null;
  if (canVeGuard) {
    return enterCanVePrompt(state, canVeGuard, target, {
      ...(options.inheritedActiveCard || {}),
      cardId: slashCard.id,
      cardName: slashCard.name,
      name: slashCard.name,
      subType: slashCard.subType,
      category: slashCard.category,
      suit: slashCard.suit,
      casterSeat,
      targetSeat,
      damage: totalDamage,
      anBinhActive,
      capTapSlash: Boolean(options.capTapSlash),
      damageElement,
      ignoreArmor,
      isWineBuff: isWine,
      countsTowardTurnSlashLimit,
      phaCuongDichBonus: Boolean(slashCard.phaCuongDichBonus || options.phaCuongDichBonus),
      phaTongActive: isPhaTong,
      tranNamActive: isTranNamUnavoidable,
      canVeGuardSeat: canVeGuard.seat,
      canVeOriginalTargetSeat: target.seat,
      oaiNhuocRequired,
      chienTuongBonus,
      cocNgamBonus,
      cocNgamConvert: Boolean(slashCard.cocNgamConvert),
      options
    });
  }
  if (isPhaTong || isTranNamUnavoidable || isThuongTuong || anBinhActive || dungHanActive) {
    state.activeCard = {
      ...(options.inheritedActiveCard || {}),
      cardId: slashCard.id,
      cardName: slashCard.name,
      name: slashCard.name,
      subType: slashCard.subType,
      category: slashCard.category,
      suit: slashCard.suit,
      casterSeat,
      targetSeat,
      damage: totalDamage,
      anBinhActive,
      capTapSlash: Boolean(options.capTapSlash),
      damageElement,
      ignoreArmor,
      phaCuongDichBonus: Boolean(slashCard.phaCuongDichBonus || options.phaCuongDichBonus),
      isWineBuff: isWine,
      countsTowardTurnSlashLimit,
      phaTongActive: isPhaTong,
      tranNamActive: isTranNamUnavoidable,
      requiredDodgeCount: 0,
      dodgesUsed: 0,
      cocNgamBonus,
      cocNgamConvert: Boolean(slashCard.cocNgamConvert),
      liemDaoEligible: !!firstEquipmentHook(caster, 'slashHitDrawOnce', { target })
    };
    const skillName = isPhaTong ? "Phá Tống" : (isThuongTuong ? "Thượng Tướng" : "Trấn Nam");
    const desc = isPhaTong
      ? `⚔️ <b>${caster.generalName}</b> tung chiêu ${formatCardText(slashCard)} không thể Đỡ nhờ [Phá Tống] nhắm vào <b>${target.generalName}</b>!`
      : `⚔️ <b>${caster.generalName}</b> dùng Trảm thường Đen/Cam kích hoạt [Trấn Nam], đòn ${formatCardText(slashCard)} không thể Đỡ nhắm vào <b>${target.generalName}</b>!`;
    recordAction(state, {
      type: "SLASH_ATTACK_UNAVOIDABLE",
      casterSeat,
      targetSeat,
      cardId: slashCard.id,
      cardName: slashCard.name,
      skillActivations: [{ name: skillName, seat: casterSeat }],
      description: isThuongTuong ? `⚔️ ${caster.generalName} có đủ Ngựa Công và Ngựa Thủ, Trảm không thể Đỡ nhờ [Thượng Tướng].` : desc
    });
    return resolveSlashDamageAfterDefense(state, targetSeat);
  }
  const khuMatPrompt = s8190MaybeKhuMatPrompt(state, slashCard, casterSeat, targetSeat, options, isWine, wineBonus);
  if (khuMatPrompt) return khuMatPrompt;
  state.phase = oaiNhuocRequired ? "AWAIT_OAI_NHUOC" : "AWAIT_SLASH_DEFENSE";
  state.waitingTargetSeat = targetSeat;
  state.waitingReactionType = oaiNhuocRequired ? "OAI_NHUOC_CHOICE" : "DODGE";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  state.activeCard = {
    ...(options.inheritedActiveCard || {}),
    cardId: slashCard.id,
    cardName: slashCard.name,
    name: slashCard.name,
    subType: slashCard.subType,
    category: slashCard.category,
    suit: slashCard.suit,
    casterSeat,
    targetSeat,
    damage: totalDamage,
    damageElement,
    ignoreArmor,
    phaCuongDichBonus: Boolean(slashCard.phaCuongDichBonus || options.phaCuongDichBonus),
    isWineBuff: isWine,
    countsTowardTurnSlashLimit,
    oaiNhuocResolved: !oaiNhuocRequired,
    requiredDodgeCount: (heroHasSkill(caster, "DUNG_NU") ? 2 : 1) + c1ExtraDodges(state, caster, target),
    dodgesUsed: 0,
    cocNgamBonus,
      cocNgamConvert: Boolean(slashCard.cocNgamConvert),
      liemDaoEligible: !!firstEquipmentHook(caster, 'slashHitDrawOnce', { target })
  };

  const isThoBinh = heroHasSkill(caster, "THO_BINH") && getDistance(state, casterSeat, targetSeat) <= 2;
  state.activeCard.thoBinhActive = isThoBinh;

  const cannon = getEquippedWeapon(caster, "Súng Thần Công");
  const requiredDodges = state.activeCard.requiredDodgeCount;
  const thoBinhText = isThoBinh ? " (do [Thổ Binh], không thể dùng lá Đỡ từ 0 đến 5)" : "";
  const requiredDodgeText = `${requiredDodges > 1 ? ` (cần ${requiredDodges} lá Đỡ do [Dũng Nữ])` : ""}${cannon ? " (chỉ được dùng lá Đỡ từ 5 trở lên)" : ""}${thoBinhText}`;
  const skillActivations = [];
  if (isThoBinh) skillActivations.push({ name: "Thổ Binh", seat: casterSeat });
  if (heroHasSkill(caster, "XA_THUAN")) skillActivations.push({ name: "Xạ Thuẫn", seat: casterSeat });
  if (cocNgamBonus || slashCard.cocNgamConvert) skillActivations.push({ name: "Cọc Ngầm", seat: casterSeat });
  if (slashCard.sonChienConvert) skillActivations.push({ name: "Sơn Chiến", seat: casterSeat });
  if (slashCard.thanChinhConvert) skillActivations.push({ name: "Ngự Giá", seat: casterSeat });
  if (chienTuongBonus > 0) skillActivations.push({ name: "Chiến Tượng", seat: casterSeat });
  if (requiredDodges > 1) skillActivations.push({ name: "Dũng Nữ", seat: casterSeat });
  if (heroHasSkill(caster, "NO_DINH") && caster.hp <= 3) skillActivations.push({ name: "Nỏ Đỉnh", seat: casterSeat });
  const isTienThoaiSlash = Boolean(slashCard.tienThoaiConvert || (heroHasSkill(caster, "TIEN_THOAI") && slashCard.originalCardName === "Đỡ"));
  if (isTienThoaiSlash) {
    skillActivations.push({ name: "Tiến Thoái", seat: casterSeat });
  }
  recordAction(state, {
    type: options.actionType || "PLAY_SLASH",
    ...(slashCard.waterWeaponConvert ? { card:slashCard } : {}),
    casterSeat,
    targetSeat,
    cardId: slashCard.id,
    cardName: slashCard.name,
    waterWeaponConvert: slashCard.waterWeaponConvert === true,
    originalCardName: isTienThoaiSlash ? "Đỡ" : "",
    tienThoaiConvert: isTienThoaiSlash ? { from: "Đỡ", to: "Trảm" } : (slashCard.tienThoaiConvert || null),
    damage: totalDamage,
    element: damageElement,
    isWineBuff: isWine,
    skillActivations,
    baiCocJudgeCard: options.baiCocJudgeCard || null,
    description: isTienThoaiSlash
      ? `⚔️ <b>${caster.generalName}</b> kích hoạt [Tiến Thoái], dùng lá Đỡ như Trảm tấn công <b>${target.generalName}</b>!`
      : (slashCard.cocNgamConvert
        ? `🌊 <b>${caster.generalName}</b> kích hoạt [Cọc Ngầm], dùng lá Đen như Trảm Thủy tấn công <b>${target.generalName}</b>!${cocNgamBonus ? " <color=#00BFFF><b>(Cọc Ngầm: +1 Sát thương lên Bãi Cọc)</b></color>" : ""}${isWine ? " <color=#FFD700><b>(kèm hiệu ứng Miếng Trầu: +1 Sát thương)</b></color>" : ""}${chienTuongBonus ? " <color=#FFD700><b>(Chiến Tượng: +1 Sát thương)</b></color>" : ""} (${oaiNhuocRequired ? "[Oai Nhược] mục tiêu chọn bỏ đúng 2 lá, gồm 1 lá Đỡ, hoặc chịu sát thương" : `Mục tiêu có 40s để Đỡ${requiredDodgeText}`})`
        : (options.description || `🗡️ <b>${caster.generalName}</b> tung chiêu ${formatCardText(slashCard)}${cocNgamBonus ? " <color=#00BFFF><b>(Cọc Ngầm: +1 Sát thương lên Bãi Cọc)</b></color>" : ""}${isWine ? " <color=#FFD700><b>(kèm hiệu ứng Miếng Trầu: +1 Sát thương)</b></color>" : ""}${chienTuongBonus ? " <color=#FFD700><b>(Chiến Tượng: +1 Sát thương)</b></color>" : ""} nhắm vào <b>${target.generalName}</b>! (${oaiNhuocRequired ? "[Oai Nhược] mục tiêu chọn bỏ đúng 2 lá, gồm 1 lá Đỡ, hoặc chịu sát thương" : `Mục tiêu có 40s để Đỡ${requiredDodgeText}`})`))
  });
  return { success: true, state };
}

function resolveBorrowSwordSlash(state, continuation) {
  const weaponOwnerSeat = Number(continuation?.weaponOwnerSeat) || 0;
  const forcedTargetSeat = Number(continuation?.forcedTargetSeat) || 0;
  const validation = validateBorrowSwordTargets(state, weaponOwnerSeat, forcedTargetSeat);
  if (validation.error) {
    resetWaitingState(state);
    return validation;
  }

  const slashIndex = validation.weaponOwner.hand.findIndex((handCard) =>
    (handCard.id === continuation?.actionCardId || handCard.name === continuation?.actionCardId) && isSlash(handCard));
  if (slashIndex < 0) {
    resetWaitingState(state);
    return { error: "Lá Trảm cho Mượn Gươm không còn hợp lệ" };
  }

  const slashCard = validation.weaponOwner.hand.splice(slashIndex, 1)[0];
  recordSeatMatchStat(state, weaponOwnerSeat, "cardsPlayed", 1);
  return startSlashResolution(state, slashCard, weaponOwnerSeat, forcedTargetSeat, {
    countsTowardTurnSlashLimit: false,
    resetOnBlock: true,
    resetOnFailure: true,
    inheritedActiveCard: {
      forcedTargetSeat,
      weaponId: validation.weapon.id,
      effectCasterSeat: Number(continuation?.borrowCasterSeat) || 0,
      borrowCardId: continuation?.borrowCardId || "",
      borrowCardName: continuation?.borrowCardName || "Mượn Gươm Diệt Địch"
    },
    actionType: "BORROW_SWORD_SLASH",
    description: `🗡️ ${validation.weaponOwner.generalName} đã dùng vũ khí bị Mượn Gươm để đánh Ghế ${forcedTargetSeat}.`
  });
}

function beginBorrowSwordSlash(state, respondent, cardId) {
  const activeCard = state.activeCard || {};
  const forcedTargetSeat = Number(activeCard.forcedTargetSeat) || 0;
  const validation = validateBorrowSwordTargets(state, respondent.seat, forcedTargetSeat);
  if (validation.error) return validation;

  const slashCard = respondent.hand.find((handCard) =>
    (handCard.id === cardId || handCard.name === cardId) && isSlash(handCard));
  if (!slashCard) return { error: "Cần chọn một lá Trảm hợp lệ để Mượn Gươm" };

  const continuation = {
    type: "BORROW_SWORD_SLASH",
    seat: respondent.seat,
    actionCardId: slashCard.id,
    actionTargetSeat: forcedTargetSeat,
    weaponOwnerSeat: respondent.seat,
    forcedTargetSeat,
    borrowCasterSeat: Number(activeCard.casterSeat) || 0,
    borrowCardId: activeCard.cardId || "",
    borrowCardName: activeCard.cardName || "Mượn Gươm Diệt Địch"
  };
  const trap = respondent.judgements?.find((judgement) => judgement.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG);
  if (trap) {
    if (heroHasSkill(respondent, "THUY_CHIEN")) {
      const trapIdx = respondent.judgements.findIndex((j) => j.id === trap.id);
      if (trapIdx >= 0) {
        const removed = respondent.judgements.splice(trapIdx, 1)[0];
        discardCard(state, removed);
      }
      return resolveBorrowSwordSlash(state, continuation);
    }
    continuation.trapId = trap.id;
    return startNullifyChain(state, trap, Number(trap.attachedBySeat) || respondent.seat, respondent.seat, continuation);
  }
  return resolveBorrowSwordSlash(state, continuation);
}

/**
 * Tra cứu linh hoạt lá bài trong tay theo ID, Tên tiếng Việt, hoặc bí danh viết tắt (xichtam, dotkich, vuonkhong,...)
 */
export function resolveCardInHand(hand, cardIdOrName) {
  if (!Array.isArray(hand) || !cardIdOrName) return -1;
  const target = String(cardIdOrName).trim();
  const targetLower = target.toLowerCase();

  // 1. Direct match by exact ID or exact Name
  let idx = hand.findIndex(c => c && (c.id === target || c.name === target));
  if (idx >= 0) return idx;

  // 2. Case-insensitive ID or Name
  idx = hand.findIndex(c => c && ((c.id && c.id.toLowerCase() === targetLower) || (c.name && c.name.toLowerCase() === targetLower)));
  if (idx >= 0) return idx;

  // 3. Known aliases and abbreviations
  if (targetLower === "xichtam" || targetLower === "xich" || targetLower === "xt" || targetLower.includes("xichtam")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("XT")) || (c.name && c.name.includes("Xích Tâm"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "dotkich" || targetLower === "dk" || targetLower.includes("dotkich")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("DotKich")) || (c.name && c.name.includes("Đột Kích"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "vuonkhong" || targetLower === "vk" || targetLower.includes("vuonkhong")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("VuonKhong")) || (c.name && c.name.includes("Vườn Không"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "dieuke" || targetLower.includes("dieuke")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("DieuKe")) || (c.name && c.name.includes("Diệu Kế"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "dungbinh" || targetLower.includes("dungbinh")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("DungBinh")) || (c.name && c.name.includes("Dụng Binh"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "mokho" || targetLower.includes("mokho")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("MoKho")) || (c.name && c.name.includes("Mở Kho"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "baicoc" || targetLower.includes("baicoc") || targetLower === "giac toi" || targetLower.includes("giac toi")) {
    idx = hand.findIndex(c => c && ((c.id && (c.id.includes("BaiCoc") || c.id.includes("GiacToi"))) || (c.name && (c.name.includes("Bãi Cọc") || c.name.includes("Giặc Tới")))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "muaten" || targetLower.includes("muaten")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("MuaTen")) || (c.name && c.name.includes("Mưa Tên"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "thachdau" || targetLower.includes("thachdau") || targetLower === "huyet chien" || targetLower.includes("huyet chien")) {
    idx = hand.findIndex(c => c && ((c.id && (c.id.includes("ThachDau") || c.id.includes("HuyetChien"))) || (c.name && (c.name.includes("Thách Đấu") || c.name.includes("Huyết Chiến")))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "banh" || targetLower === "banh_chung" || targetLower.includes("banh")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("BC")) || (c.name && c.name.includes("Bánh Chưng"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "ruou" || targetLower.includes("ruou")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("HR")) || (c.name && c.name.includes("Miếng Trầu"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "do" || targetLower.includes("do")) {
    idx = hand.findIndex(c => c && (isDodge(c) || (c.id && c.id.includes("DO")) || (c.name && c.name.includes("Đỡ"))));
    if (idx >= 0) return idx;
  }
  if (targetLower === "tram" || targetLower === "danh" || targetLower.includes("tram")) {
    idx = hand.findIndex(c => c && (isSlash(c) || (c.name && c.name.includes("Trảm"))));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("thuytrieurut") || targetLower.includes("thủy triều rút")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("ThuyTrieuRut")) || c.name === "Thủy Triều Rút"));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("muonguom") || targetLower.includes("mượn gươm")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("MuonGuom")) || c.name === "Mượn Gươm Diệt Địch"));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("moyentiec") || targetLower.includes("mở yến tiệc")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("MoYenTiec")) || c.name === "Mở Yến Tiệc"));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("hichtuongs") || targetLower.includes("hịch tướng sĩ")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("HichTuongSi")) || c.name === "Hịch Tướng Sĩ"));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("baicocbachdang") || targetLower.includes("bãi cọc bạch đằng")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("BaiCocBachDang")) || c.name === "Bãi Cọc Bạch Đằng"));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("trongdong") || targetLower.includes("trống đồng")) {
    idx = hand.findIndex(c => c && ((c.id && (c.id.includes("BronzeDrum") || c.id.includes("TrongDong"))) || c.name === "Trống Đồng Đông Sơn"));
    if (idx >= 0) return idx;
  }
  if (targetLower.includes("hophu") || targetLower.includes("hổ phù")) {
    idx = hand.findIndex(c => c && ((c.id && c.id.includes("HoPhu")) || c.name === "Hổ Phù Trần Triều"));
    if (idx >= 0) return idx;
  }

  return -1;
}

/**
 * Xử lý khi một người chơi đánh ra 1 lá bài từ tay
 */
function equipCard(state, caster, card, payload = {}) {
  const casterSeat = caster.seat;
  caster.equipments ||= [];
  const weaponIndexes = caster.equipments
    .map((equipment, index) => ({ equipment, index }))
    .filter(({ equipment }) => equipment.subType === CARD_SUBTYPES.WEAPON)
    .map(({ index }) => index);
  const keepsTwoWeapons = card.subType === CARD_SUBTYPES.WEAPON
    && heroHasSkill(caster, "LUC_DICH")
    && weaponIndexes.length < 2;
  const lucDichTriggered = keepsTwoWeapons && weaponIndexes.length === 1;
  const replacedIndex = keepsTwoWeapons
    ? -1
    : card.subType === CARD_SUBTYPES.WEAPON && heroHasSkill(caster, "LUC_DICH")
      ? (weaponIndexes[0] ?? -1)
      : caster.equipments.findIndex((equipment) => equipment.subType === card.subType);
  if (replacedIndex >= 0) {
    const replaced = caster.equipments.splice(replacedIndex, 1)[0];
    discardCard(state, replaced);
  }
  caster.equipments.push(card);
  if (heroHasSkill(caster, "KHAI_SANG") && card.subType === CARD_SUBTYPES.ARMOR) { // final36 nerf nho: Khai Sang chi khi trang bi Ao Giap (bo Vu Khi)
    if (!caster.usedSkills?.KhaiSang) {
      caster.usedSkills = caster.usedSkills || {};
      caster.usedSkills.KhaiSang = true;
      if (healPlayerHp(state, caster, 1) > 0) {
        triggerKhuyenNong(state, caster.seat);
      }
      recordAction(state, {
        type: "KHAI_SANG_HEAL",
        casterSeat,
        skillActivations: [{ name: "Khai Sáng", seat: casterSeat }],
        description: `🛡️ <b>${caster.generalName}</b> kích hoạt [Khai Sáng], lắp ${formatCardText(card)} và hồi 1 Máu (${caster.hp}/${caster.maxHp})!`
      });
    }
  }
  if (card.subType === CARD_SUBTYPES.ARMOR && card.name && card.name.includes("Áo Bào")) {
    caster.aoBaoCharges = 2;
  }
  const isNoThanKimQuy = card.name === "Nỏ Thần Kim Quy" || card.id?.includes("NoThan") || card.id?.includes("NO_THAN");
  if (heroHasSkill(caster, "CHE_NO") && isNoThanKimQuy) {
    drawCards(state, casterSeat, 1);
    recordAction(state, {
      type: "CHE_NO_DRAW",
      casterSeat,
      skillActivations: [{ name: "Chế Nỏ", seat: casterSeat }],
      description: `🎯 <b>${caster.generalName}</b> sử dụng [Nỏ Thần Kim Quy], bốc 1 lá bài!`
    });
  }
  recordAction(state, {
    type: "EQUIP",
    casterSeat,
    cardId: card.id,
    cardName: card.name,
    skillActivations: lucDichTriggered ? [{ name: "Lực Địch", seat: casterSeat }] : [],
    baiCocJudgeCard: payload?.baiCocJudgeCard || null,
    description: `🛡️ <b>${caster.generalName}</b> trang bị ${formatCardText(card)}: ${card.desc}`
  });
  if (heroHasSkill(caster, "CHAN_GIAP") && card.subType === CARD_SUBTYPES.ARMOR && isLivingPlayer(caster)) {
    drawCards(state, caster.seat, 3); // Chan Giap buff 11 tuong
    recordAction(state, { type: "CHAN_GIAP_DRAW", casterSeat: caster.seat,
      skillActivations: [{ name: "Chấn Giáp", seat: caster.seat }],
      description: `🛡️ <b>${caster.generalName}</b> lắp Áo Giáp, kích hoạt [Chấn Giáp] rút 3 lá.` });
  }
}

function handlePlayCardInner(state, casterSeat, cardId, targetSeat = 0, payload = {}, playTrack = null) {
  if (state.status === "FINISHED") return { error: "Trận đấu đã kết thúc" };
  casterSeat = Number(casterSeat);
  if (targetSeat !== undefined && targetSeat !== null && targetSeat !== "") {
    const parsedTarget = Number(targetSeat);
    targetSeat = Number.isFinite(parsedTarget) ? parsedTarget : targetSeat;
  }
  if (state.phase !== "PLAY" || state.turnSeat !== casterSeat) {
    if (state.turnSeat !== casterSeat) {
      const turnP = state.players.find(p => p.seat === state.turnSeat);
      return { error: `Chưa tới lượt của bạn (Đang trong lượt của ${turnP ? turnP.generalName : `Ghế ${state.turnSeat}`})` };
    }
    if (state.phase === "AWAIT_SLASH_DEFENSE") {
      return { error: "Đang chờ mục tiêu phản hồi lá Đỡ" };
    }
    if (state.phase === "AWAIT_TARGET_CARD") {
      return { error: "Đang chờ chọn lá bài mục tiêu" };
    }
    if (state.phase === "DISCARD") {
      return { error: "Đang trong giai đoạn bỏ bài thừa" };
    }
    return { error: `Chưa thể ra bài lúc này (Trạng thái: ${state.phase})` };
  }

  const caster = state.players.find(x => x.seat === casterSeat);
  if (!caster || caster.hp <= 0) return { error: "Người chơi không hợp lệ" };

  // Card IDs are authoritative; also support name and alias matching for resilient client messaging
  let cardIndex = resolveCardInHand(caster.hand, cardId);
  let equipIndex = -1;
  if (cardIndex < 0 && heroHasSkill(caster, "SON_CHIEN")
      && ((targetSeat && targetSeat !== casterSeat) || payload?.sonChienConvert || payload?.useSkill === "SON_CHIEN" || payload?.fromSkill === "Sơn Chiến")) {
    equipIndex = (caster.equipments || []).findIndex((c) =>
      (c.id === cardId || String(c.id) === String(cardId) || c.name === cardId) && c.category === CARD_CATEGORIES.EQUIPMENT
    );
  }
  if (cardIndex < 0 && payload?.useSkill === "VAN_DON" && heroHasSkill(caster, "VAN_DON")) equipIndex = (caster.equipments || []).findIndex(card => card.id === cardId && card.category === CARD_CATEGORIES.EQUIPMENT);
  let card = null;
  if (cardIndex >= 0 || equipIndex >= 0) {
      card = cardIndex >= 0 ? caster.hand[cardIndex] : caster.equipments[equipIndex];
      if (equipIndex < 0 && caster.activeSkills && caster.activeSkills["Chế Nỏ"] && cardColor(card.suit) === "BLACK") {
          card = { ...card, name: "Nỏ Thần Kim Quy", subType: CARD_SUBTYPES.WEAPON, category: CARD_CATEGORIES.EQUIPMENT, range: 1, distMod: 0, desc: "Tầm 1. Không giới hạn số Trảm trong lượt" };
      }
      if (heroHasSkill(caster, "SON_CHIEN") && card.category === CARD_CATEGORIES.EQUIPMENT
          && payload?.useSkill !== "VAN_DON" && !payload?.thanChinhConvert
          && ((targetSeat && targetSeat !== casterSeat) || payload?.sonChienConvert || payload?.useSkill === "SON_CHIEN" || payload?.fromSkill === "Sơn Chiến")) {
          card = { ...card, name: "Trảm Hỏa", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_FIRE, element: "FIRE", sonChienConvert: true, originalCardName: card.name || "" };
      }
      if (equipIndex < 0 && heroHasSkill(caster, "THAN_CHINH_LY_PHAT_MA") && !isSlash(card)
          && (payload?.thanChinhConvert || payload?.useSkill === "THAN_CHINH_LY_PHAT_MA" || payload?.fromSkill === "Ngự Giá"
            || (targetSeat && targetSeat !== casterSeat && isDodge(card)))) {
          card = {
            ...card,
            name: "Trảm",
            category: CARD_CATEGORIES.BASIC,
            subType: CARD_SUBTYPES.ATTACK_NORMAL,
            element: "NORMAL",
            thanChinhConvert: true,
            originalCardName: card.name || ""
          };
      }
      if (equipIndex < 0 && heroHasSkill(caster, "TIEN_THOAI") && isDodge(card) && targetSeat && targetSeat !== casterSeat) {
          card = {
            ...card,
            name: "Trảm",
            category: CARD_CATEGORIES.BASIC,
            subType: CARD_SUBTYPES.ATTACK_NORMAL,
            element: "NORMAL",
            originalCardName: "Đỡ",
            tienThoaiConvert: { from: "Đỡ", to: "Trảm" }
          };
      }
      if (equipIndex < 0 && heroHasSkill(caster, "MAI_KIEM") && isWine(card)
          && targetSeat && targetSeat !== casterSeat) {
          card = { ...card, name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL, element: "NORMAL", maiKiemUnblockable: true, originalCardName: "Miếng Trầu" };
      }
      if (equipIndex < 0 && heroHasSkill(caster, "THUY_KE") && cardColor(card.suit) === "ORANGE"
          && (payload?.useSkill === "THUY_KE" || payload?.fromSkill === "Thủy Kế")) {
          card = { ...card, name: "Giặc Tới", category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.GIAC_TOI, thuyKeConvert: true, desc: "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương" };
      }
      if (heroHasSkill(caster, "VAN_DON") && card.category === CARD_CATEGORIES.EQUIPMENT && targetSeat && targetSeat !== casterSeat && (equipIndex < 0 || payload?.useSkill === "VAN_DON")) {
          if ((Number(caster.usedSkills?.VanDonThisTurn) || 0) >= 2) return { error: "Vân Đồn chỉ dùng 2 lần mỗi lượt" };
          card = { ...card, name: "Cắt Đường Lương", category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.SUPPLY_SHORTAGE, vanDonConvert: true, desc: "Cắt Đường Lương: Phán xét khác màu Xanh Dương thì bỏ qua Rút bài" };
      }
      if (equipIndex < 0 && heroHasSkill(caster, "DUNG_TUONG") && cardColor(card.suit) === "BLACK"
          && (payload?.useSkill === "DUNG_TUONG" || payload?.dungTuongConvert)) {
          card = { ...card, name: "Huyết Chiến", category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.DUEL, dungTuongConvert: true };
      }
      if (payload?.useSkill === "PHUC_KICH") {
          if (equipIndex >= 0 || !heroHasSkill(caster, "PHUC_KICH") || caster.usedSkills?.PhucKichUsed || cardColor(card.suit) !== "BLACK") return { error: "Phục Kích cần 1 lá đen trên tay và chỉ dùng được 1 lần mỗi lượt" };
          card = { ...card, name: "Đột Kích Trộm Lương", category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.SNATCH, phucKichConvert: true };
      }
      if (heroHasSkill(caster, "THAU_THUY") && isSlash(card) && payload?.thauThuyConvert !== false) {
          card = { ...card, name: "Trảm Thủy", subType: CARD_SUBTYPES.ATTACK_WATER, element: "WATER" };
      }
      if (equipIndex < 0 && heroHasSkill(caster, "COC_NGAM") && cardColor(card.suit) === "BLACK") {
        if (payload?.isWaterSlash || payload?.cocNgamConvert || isSlash(card) || (targetSeat && targetSeat !== casterSeat && (isDodge(card) || payload?.useSkill === "COC_NGAM" || payload?.fromSkill === "Cọc Ngầm"))) {
          card = {
            ...card,
            name: "Trảm Thủy",
            category: CARD_CATEGORIES.BASIC,
            subType: CARD_SUBTYPES.ATTACK_WATER,
            element: "WATER",
            cocNgamConvert: true
          };
        }
      }
  }
  if (payload && card) {
    card.targetSeats = payload.targetSeats;
    card.targetSeat2 = payload.targetSeat2;
    card.recast = payload.recast === true;
  }
  if (cardIndex < 0 && equipIndex < 0) {
     console.error("[handlePlayCard] Mismatch! Client requested cardId:", cardId, "but hand has:", caster.hand.map(c => c.id));
     return { error: "Không tìm thấy lá bài trên tay (" + cardId + ")" };
  }

  card = bossSlash(state, brawlSlash(state, card, casterSeat), casterSeat);
  const selectedCard = card;
  if (selectedCard.subType === CARD_SUBTYPES.WINE && caster.wineUsedThisTurn && !heroHasSkill(caster, "BAO_NO")) {
    return { error: "Mỗi lượt chỉ được dùng 1 Miếng Trầu để tăng sát thương" };
  }
  if (isDodge(selectedCard)) {
    return { error: "Lá Đỡ chỉ được dùng khi đang phản ứng một đòn tấn công" };
  }
  if (selectedCard.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE
      || selectedCard.name?.includes("Diệu Kế")) {
    return { error: "Diệu Kế Phá Mưu là lá bài phản ứng, chỉ dùng qua bảng hỏi khi có Cẩm nang được thi triển!" };
  }
  const sealedKind = s91100SealedKind(caster);
  if (sealedKind && s91100CardKind(selectedCard) === sealedKind
      && !isDodge(selectedCard) && selectedCard.subType !== CARD_SUBTYPES.FLAWLESS_DEFENSE) {
    return { error: `Nghiêm Hình: loại bài ${sealedKind === "BASIC" ? "cơ bản" : sealedKind === "SCROLL" ? "Cẩm Nang" : "trang bị"} của bạn đang bị niêm phong` };
  }
  if (isSlash(selectedCard) && heroHasSkill(caster, "AN_BINH") && s91100(caster).theMarks >= 2 && payload?.anBinh !== false && caster.anBinhEnabled !== false) {
    s91100(caster).theMarks -= 2;
    selectedCard.anBinhActive = true;
    recordAction(state, { type: "AN_BINH_TRIGGERED", casterSeat, targetSeat: Number(targetSeat)||0,
      skillActivations: [{ name: "Án Binh", seat: casterSeat }],
      description: `🛡️ <b>${caster.generalName}</b> tiêu 2 dấu Thế kích hoạt [Án Binh]: Trảm không thể bị Đỡ, sát thương khóa 1.` });
  }
  const isHichRecast = selectedCard.subType === CARD_SUBTYPES.HICH_TUONG_SI && payload?.recast === true;
  const targetValidation = isHichRecast ? null : validateTarget(state, casterSeat, targetSeat, selectedCard);
  if (targetValidation?.code === "DA_TRACH_BLOCKED") {
    const blockedTarget = state.players.find((player) => player.seat === Number(targetSeat));
    recordAction(state, {
      type: "DA_TRACH_TRIGGERED",
      casterSeat,
      targetSeat: Number(targetSeat),
      cardId: selectedCard.id,
      cardName: selectedCard.name,
      skillActivations: [{ name: "Dạ Trạch", seat: Number(targetSeat) }],
      description: `🌙 ${blockedTarget?.generalName || "Triệu Quang Phục"} kích hoạt [Dạ Trạch], không thể trở thành mục tiêu của Trảm khi không có bài trên tay.`
    });
    return { success: true, state, blocked: true };
  }
  if (targetValidation?.code === "THIEN_CAM_BLOCKED") {
    const blockedTarget = state.players.find((player) => player.seat === Number(targetSeat));
    recordAction(state, {
      type: "THIEN_CAM_BLOCKED",
      casterSeat,
      targetSeat: Number(targetSeat),
      cardId: selectedCard.id,
      cardName: selectedCard.name,
      skillActivations: [{ name: "Thiên Cảm", seat: Number(targetSeat) }],
      description: `🌙 ${blockedTarget?.generalName || "Ngô Xương Ngập"} kích hoạt [Thiên Cảm], không thể trở thành mục tiêu của Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.`
    });
    return { success: true, state, blocked: true };
  }  if (targetValidation) return targetValidation;
  if (isSlash(selectedCard) && !payload?.lienChauCardId && (payload?.vanKiepTargetSeat != null || payload?.targetSeats?.length > 1)) {
    const targets = payload.targetSeats;
    const secondTarget = Number(payload.vanKiepTargetSeat ?? targets?.[1]);
    if (!heroHasSkill(caster, "VAN_KIEP") || !getEquippedWeapon(caster)
        || (targets?.length && (!Array.isArray(targets) || targets.length !== 2 || Number(targets[0]) !== Number(targetSeat) || Number(targets[1]) !== secondTarget))
        || secondTarget === Number(targetSeat) || validateTarget(state, casterSeat, secondTarget, selectedCard)) {
      return { error: "Vạn Kiếp cần vũ khí và hai mục tiêu Trảm khác nhau trong tầm" };
    }
    selectedCard.lienChauTargets = [secondTarget];
    selectedCard.isVanKiep = true;
  }

  if (isSlash(selectedCard) && payload?.lienChauCardId) {
    const targets = [...new Set([targetSeat, ...(Array.isArray(payload.targetSeats) ? payload.targetSeats : [])].map(Number))];
    const weapon = getEquippedWeapon(caster, "Nỏ Thần");
    const costIndex = caster.hand.findIndex((candidate) => candidate.id === payload.lienChauCardId);
    if (!heroHasSkill(caster, "LIEN_CHAU") || !weapon || targets.length !== 2 || targets.includes(casterSeat)
        || targets.some((seat) => !isLivingPlayer(state.players.find((player) => player.seat === seat)) || !hasWeaponRange(state, casterSeat, seat))) {
      return { error: "Liên Châu cần Cao Lỗ đeo Nỏ Thần và 2 mục tiêu khác trong tầm" };
    }
    if (costIndex < 0 || caster.hand[costIndex].id === selectedCard.id) return { error: "Cần bỏ 1 lá bài khác để kích hoạt Liên Châu" };
    discardCard(state, caster.hand.splice(costIndex, 1)[0]);
    selectedCard.lienChauTargets = targets.slice(1);
    targetSeat = targets[0];
    recordAction(state, { type: "LIEN_CHAU_TRIGGERED", casterSeat, targetSeat, skillActivations: [{ name: "Liên Châu", seat: casterSeat }], description: `🏹 ${caster.generalName} bỏ 1 lá kích hoạt [Liên Châu], Trảm thêm ${state.players.find((player) => player.seat === targets[1])?.generalName || "mục tiêu thứ hai"}.` });
  }
  if (isSlash(selectedCard) && (payload?.phaTongCardId || payload?.phaTongCostCardId)) {
    const costCardId = payload.phaTongCardId || payload.phaTongCostCardId;
    const costIndex = caster.hand.findIndex((candidate) => candidate.id === costCardId);
    if (!heroHasSkill(caster, "PHA_TONG")) {
      return { error: "Bạn không có kỹ năng Phá Tống" };
    }
    if (costIndex < 0 || caster.hand[costIndex].id === selectedCard.id) {
      return { error: "Cần bỏ 1 lá bài khác để kích hoạt Phá Tống" };
    }
    const costCard = caster.hand[costIndex];
    if (Number(costCard.rank || 0) >= Number(selectedCard.rank || 0)) {
      return { error: "Phá Tống yêu cầu lá bỏ phải có điểm nhỏ hơn lá Trảm" };
    }
    discardCard(state, caster.hand.splice(costIndex, 1)[0]);
    selectedCard.phaTongActive = true;
    recordAction(state, {
      type: "PHA_TONG_TRIGGERED",
      casterSeat,
      targetSeat,
      skillActivations: [{ name: "Phá Tống", seat: casterSeat }],
      description: `⚔️ ${caster.generalName} bỏ lá ${formatCardText(costCard)} kích hoạt [Phá Tống], đòn Trảm không thể bị Đỡ!`
    });
  }
  if (selectedCard.subType === CARD_SUBTYPES.HICH_TUONG_SI) {
    if (isHichRecast) {
      selectedCard.recast = true;
    } else {
      const hichTarget = collectHichTarget(state, casterSeat, targetSeat, selectedCard, payload);
      if (hichTarget.error) return hichTarget;
      selectedCard.targetSeats = [hichTarget.targetSeat];
      targetSeat = hichTarget.targetSeat;
    }
  }
  if (selectedCard.subType === CARD_SUBTYPES.THUY_TRIEU_RUT) {
    const tideTarget = state.players.find((player) => player.seat === targetSeat);
    if (!tideTarget?.hand?.length) return { error: "Mục tiêu Thủy Triều Rút phải có ít nhất 1 lá trên tay" };
  }
  if (selectedCard.subType === CARD_SUBTYPES.TAU_VI_THUONG_SACH
      && !(caster.equipments || []).length
      && !(caster.hand || []).some((card) => Number(card?.category) === CARD_CATEGORIES.EQUIPMENT)) {
    return { error: "Cần có ít nhất 1 Trang bị để dùng Tẩu Vi Thượng Sách" };
  }
  if (selectedCard.subType === CARD_SUBTYPES.MUON_GUOM_DIET_DICH) {
    const borrowValidation = validateBorrowSwordTargets(state, targetSeat, selectedCard.targetSeat2);
    if (borrowValidation.error) return borrowValidation;
    selectedCard.targetSeat2 = borrowValidation.forcedTargetSeat;
  }
  if (selectedCard.subType === CARD_SUBTYPES.IRON_CHAIN) {
    const ironChainTargets = collectIronChainTargets(state, selectedCard, targetSeat, payload);
    if (ironChainTargets.error) return ironChainTargets;
    selectedCard.targetSeats = ironChainTargets.seats;
    selectedCard.targetSeat2 = ironChainTargets.seats[1] || 0;
    selectedCard.recast = ironChainTargets.recast;
    targetSeat = ironChainTargets.seats[0] || 0;
  }
  if (selectedCard.subType === CARD_SUBTYPES.PEACH && caster.hp >= caster.maxHp) {
    return { error: "Máu đã đầy, không thể dùng Bánh Chưng" };
  }
  if ([CARD_SUBTYPES.DAI_HONG_THUY, CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_SUBTYPES.ACEDIA, CARD_SUBTYPES.BAI_COC_BACH_DANG].includes(selectedCard.subType)) {
    const attachTarget = selectedCard.subType === CARD_SUBTYPES.DAI_HONG_THUY
      ? caster
      : state.players.find((player) => player.seat === targetSeat);
    if (attachTarget?.judgements?.some((judgement) => judgement.subType === selectedCard.subType)) {
      return { error: "Mục tiêu đã có cẩm nang trì hoãn cùng loại" };
    }
  }
  if (isSlash(card) && caster.s7180?.noSlashThisTurn && state.turnSeat === casterSeat) {
    return { error: "Truyền Nghệ: lượt dùng kỹ năng này bạn không được dùng Trảm" };
  }
  const maxSlashesAllowed = getBaseMaxSlashes(state, caster);
  if (isSlash(card)
      && state.slashesUsedThisTurn >= maxSlashesAllowed
      && !hasEquippedZhuge(caster)
      && !isSucSoiActive(caster)
      && !payload?.capTapSlash
) {
    return { error: "Đã dùng hết lượt Trảm trong lượt" };
  }

  if (!payload?._baiCocResolved
      && [isSlash(card), card.subType === CARD_SUBTYPES.OFFENSIVE_HORSE, card.subType === CARD_SUBTYPES.DEFENSIVE_HORSE].some(Boolean)) {
    const trap = caster.judgements?.find((judgement) => judgement.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG);
    if (trap) {
      if (heroHasSkill(caster, "THUY_CHIEN")) {
        const trapIdx = caster.judgements.findIndex((j) => j.id === trap.id);
        if (trapIdx >= 0) {
          const removed = caster.judgements.splice(trapIdx, 1)[0];
          discardCard(state, removed);
        }
      } else {
        return startNullifyChain(state, trap, Number(trap.attachedBySeat) || casterSeat, casterSeat, {
          type: "BAI_COC_ACTION",
          seat: casterSeat,
          actionCardId: selectedCard.id,
          actionTargetSeat: targetSeat,
          actionPayload: { ...(payload || {}), _baiCocResolved: true },
          trapId: trap.id
        });
      }
    }
  }

  let realCard = null;
  if (equipIndex >= 0) {
    realCard = caster.equipments.splice(equipIndex, 1)[0];
  } else {
    const realCardIdx = caster.hand.findIndex((c) => c.id === selectedCard.id);
    realCard = caster.hand.splice(realCardIdx >= 0 ? realCardIdx : cardIndex, 1)[0];
  }
  if (playTrack) { playTrack.executed = true; playTrack.card = selectedCard; }
  putTableCard(state,selectedCard,casterSeat,cardTableTargets(state,selectedCard,casterSeat,targetSeat));
  if (selectedCard.isVanKiep) {
    recordAction(state, { type: "VAN_KIEP_TRIGGERED", casterSeat, targetSeat: selectedCard.lienChauTargets[0],
      skillActivations: [{ name: "Vạn Kiếp", seat: casterSeat }], description: `${caster.generalName} dùng Vạn Kiếp để Trảm hai mục tiêu.` });
  }
  if (selectedCard.subType === CARD_SUBTYPES.SNATCH) caster.usedDismantleThisTurn = true;
  if (selectedCard.phucKichConvert) {
    caster.usedSkills ||= {};
    caster.usedSkills.PhucKichUsed = true;
  }
  if (isSlash(selectedCard) && heroHasSkill(caster, "PHA_CUONG_DICH") && !getEquippedWeapon(caster) && !caster.usedSlashInOwnTurn) {
    selectedCard.phaCuongDichBonus = true;
  }
  camLacActions.get(state)?.used.push({ seat: casterSeat, card: realCard });
  settleCamLac(state);
  if (selectedCard.vanDonConvert) {
    caster.usedSkills = caster.usedSkills || {};
    caster.usedSkills.VanDonThisTurn = (Number(caster.usedSkills.VanDonThisTurn) || 0) + 1;
    drawCards(state, casterSeat, 1);
    recordAction(state, { type: "VAN_DON_DRAW", casterSeat, skillActivations: [{ name: "Vân Đồn", seat: casterSeat }], description: `🚢 ${caster.generalName} dùng [Vân Đồn] lần ${caster.usedSkills.VanDonThisTurn}/2 và rút 1 lá.` });
  }
  if (selectedCard.thuyKeConvert) {
    drawCards(state, casterSeat, 2); // Thuy Ke buff 11 tuong
    recordAction(state, { type: "THUY_KE_DRAW", casterSeat, skillActivations: [{ name: "Thủy Kế", seat: casterSeat }], description: `🌊 ${caster.generalName} dùng [Thủy Kế] và rút 2 lá bài.` });
  }
  const hoPhuTransferIndex = (state.hoPhuTransfers || []).findIndex((transfer) =>
    transfer.recipientSeat === casterSeat && transfer.cardId === realCard.id);
  if (hoPhuTransferIndex >= 0) {
    const transfer = state.hoPhuTransfers.splice(hoPhuTransferIndex, 1)[0];
    const owner = state.players.find((player) => player.seat === transfer.ownerSeat);
    if (isLivingPlayer(owner)) {
      drawCards(state, owner.seat, 1);
      recordAction(state, {
        type: "HO_PHU_REWARD",
        casterSeat: owner.seat,
        targetSeat: casterSeat,
        cardId: realCard.id,
        cardName: realCard.name,
        description: `🐯 ${owner.generalName} rút 1 lá nhờ Hổ Phù: ${caster.generalName} đã dùng lá được giao.`
      });
    }
  }
  // DAI_VIET_CARD_PLAYED
  const playedCardColor = cardColor(selectedCard.suit);
  if (caster.turnPlayedColors) {
    if (playedCardColor && !caster.turnPlayedColors.includes(playedCardColor)) caster.turnPlayedColors.push(playedCardColor);
  } else {
    caster.turnPlayedColors = playedCardColor ? [playedCardColor] : [];
  }
  if (heroHasSkill(caster, "DAI_VIET") && caster.daiVietColor && playedCardColor === caster.daiVietColor) {
    drawCards(state, casterSeat, 1);
    recordAction(state, {
      type: "DAI_VIET_DRAW",
      casterSeat,
      skillActivations: [{ name: "Đại Việt", seat: casterSeat }],
      description: `👑 <b>${caster.generalName}</b> kích hoạt [Đại Việt], đánh lá màu ${{RED:"Đỏ",ORANGE:"Cam",BLUE:"Xanh Dương",BLACK:"Đen"}[playedCardColor]||playedCardColor} và rút 1 lá bài!`
    });
  }

  s6170OnCardLeavesHand(state, casterSeat, realCard);
  if (!payload?._hamTuResolved && [CARD_CATEGORIES.EQUIPMENT, CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(selectedCard.category)
      ) {
    const trapOwner = state.players.find((cand) => isLivingPlayer(cand) && cand.seat !== casterSeat
      && heroHasSkill(cand, "HAM_TU") && cand.s6170?.hamTu
      && !areTeammatesInState(state, cand.seat, casterSeat)
      && Number(targetSeat) !== cand.seat && getDistance(state, cand.seat, casterSeat) <= 2);
    if (trapOwner) {
      caster.hand.push(realCard);
      return s6170Prompt(state, "HAM_TU", trapOwner.seat, casterSeat,
        `⚔️ <b>${trapOwner.generalName}</b> có thể lật Phục Binh [Hàm Tử] Trảm ${caster.generalName} khi địch dùng trang bị/Cẩm Nang.`,
        { skillName: "Hàm Tử", casterSeat, playCardId: cardId, playTargetSeat: targetSeat, playPayload: { ...(payload || {}), _hamTuResolved: true } });
    }
  }
  if (!payload?._daVuResolved && selectedCard.category === CARD_CATEGORIES.INSTANT_SCROLL
      && Number(targetSeat) > 0 && Number(targetSeat) !== casterSeat
      && isSingleTargetInstantScroll(state, selectedCard, targetSeat)) {
    const daVuTarget = state.players.find((cand) => cand.seat === Number(targetSeat));
    if (daVuTarget && isLivingPlayer(daVuTarget) && heroHasSkill(daVuTarget, "DA_VU")
        && !s6170Used(daVuTarget, "DaVu") && (daVuTarget.hand || []).length > 0) {
      caster.hand.push(realCard);
      return s91100Prompt(state, "DA_VU_SCROLL", daVuTarget.seat, daVuTarget.seat,
        `🌧️ <b>${daVuTarget.generalName}</b> có thể bỏ 1 lá kích hoạt [Dạ Vũ] vô hiệu ${selectedCard.name} (bỏ thêm 1 trang bị nếu có, mất dấu tới đầu lượt sau). Chọn đúng lá tay, rồi chọn trang bị; hết giờ sẽ không kích hoạt.`,
        { skillName: "Dạ Vũ", casterSeat, playCardId: cardId, playTargetSeat: targetSeat, playPayload: { ...(payload || {}), _daVuResolved: true },
          title: "🌧️ DẠ VŨ: CHỌN LÁ TAY BỎ", confirmText: "🌧️ BỎ LÁ NÀY LẨN MƯA", passText: "KHÔNG KÍCH HOẠT",
          options: [...(daVuTarget.hand || []).map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })), { id: "DECLINE", label: "Không kích hoạt Dạ Vũ" }] });
    }
  }
  if (!payload?._doiNanResolved && [CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(selectedCard.category)
      && Number(targetSeat) > 0 && Number(targetSeat) !== casterSeat) {
    const doiNanTarget = state.players.find((cand) => cand.seat === Number(targetSeat));
    if (doiNanTarget && isLivingPlayer(doiNanTarget) && heroHasSkill(doiNanTarget, "DOI_NAN")
        && !s6170Used(doiNanTarget, "DoiNan") && (doiNanTarget.hand || []).length > 0) {
      caster.hand.push(realCard);
      return s6170Prompt(state, "DOI_NAN_SCROLL", doiNanTarget.seat, doiNanTarget.seat,
        `🎭 <b>${doiNanTarget.generalName}</b> có thể bỏ 1 lá kích hoạt [Đối Nan] chống ${selectedCard.name}: ${caster.generalName} phải bỏ lá cùng màu, không thì Cẩm Nang bị vô hiệu. Chọn đúng lá sẽ bỏ; hết giờ sẽ không kích hoạt.`,
        { skillName: "Đối Nan", casterSeat, playCardId: cardId, playTargetSeat: targetSeat, playPayload: { ...(payload || {}), _doiNanResolved: true },
          title: "🎭 ĐỐI NAN: CHỌN LÁ BỎ", confirmText: "🎭 BỎ LÁ NÀY KÍCH HOẠT", passText: "KHÔNG KÍCH HOẠT",
          options: [...(doiNanTarget.hand || []).map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })), { id: "DECLINE", label: "Không kích hoạt Đối Nan" }] });
    }
  }
  card = { ...selectedCard }; // Use the properly modified copy with Nỏ Thần
  card.originalCardId = realCard.id;
  card.targetSeats = card.targetSeats || [];
  card.targetSeat2 = card.targetSeat2 || 0;
  card.recast = selectedCard.recast === true;
  const target = state.players.find(x => x.seat === targetSeat);
  state.turnTimer = 40;

  if (card.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE) {
    return startNullifyChain(state, card, casterSeat, targetSeat);
  }

  // 1. LÁ TRẢM (Slash)
  if (isSlash(card)) {
    return startSlashResolution(state, card, casterSeat, targetSeat, {
      baiCocJudgeCard: payload?.baiCocJudgeCard || null,
      anBinhActive: Boolean(card.anBinhActive),
      capTapSlash: Boolean(payload?.capTapSlash),
      phaCuongDichBonus: card.phaCuongDichBonus,
      inheritedActiveCard: card.lienChauTargets?.length ? { lienChauTargets: card.lienChauTargets, isVanKiep: card.isVanKiep } : {}
    });
  }

  // 2. BÁNH CHƯNG (Peach)
  if (card.subType === CARD_SUBTYPES.PEACH) {
    if (caster.hp >= caster.maxHp) {
      caster.hand.push(card);
      return { error: "Máu đã đầy, không thể dùng Bánh Chưng" };
    }
    discardCard(state, card);
    if (healPlayerHp(state, caster, 1) > 0) {
      triggerKhuyenNong(state, caster.seat);
    }
    recordAction(state, {
      type: "PLAY_PEACH",
      casterSeat,
      targetSeat: casterSeat,
      cardId: card.id,
      cardName: card.name,
      description: `💮 <b>${caster.generalName}</b> dùng ${formatCardText(card)} hồi 1 đóa sen máu (${caster.hp}/${caster.maxHp})!`
    });
    return { success: true, state };
  }

  // 3. HỦ RƯỢU (Wine)
  if (card.subType === CARD_SUBTYPES.WINE) {
    discardCard(state, card);
    caster.isWineBuffActive = true;
    caster.wineUsedThisTurn = true;
    if (heroHasSkill(caster, "BAO_NO")) {
      caster.wineBonusDamage = (caster.wineBonusDamage || 0) + 1;
    }
    state.isWineBuffActive = true;
    recordAction(state, {
      type: "PLAY_WINE",
      casterSeat,
      cardId: card.id,
      cardName: card.name,
      description: `🍶 <b>${caster.generalName}</b> uống ${formatCardText(card)}: Đòn Trảm kế tiếp được +1 sát thương!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  // 4. TRANG BỊ (Equipment)
  if (card.category === CARD_CATEGORIES.EQUIPMENT) {
    equipCard(state, caster, card, payload);
    refreshLastDelta(state);
    return { success: true, state };
  }

  // 5. CẨM NANG TỨC THỜI hỏi Diệu Kế ngay; Cẩm Nang Trì Hoãn gài trước, hỏi ở lượt phán xét.
  if (card.subType === CARD_SUBTYPES.SNATCH || card.subType === CARD_SUBTYPES.DISMANTLE) {
    const t = state.players.find(x => x.seat === targetSeat);
    if (t && (t.hand || []).length === 0 && (t.equipments || []).length === 0 && (t.judgements || []).length === 0) {
       return { error: "Mục tiêu không có bài để chọn!" };
    }
  }

  if (card.category === CARD_CATEGORIES.DELAYED_SCROLL || card.subType === CARD_SUBTYPES.DAI_HONG_THUY || card.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE || card.subType === CARD_SUBTYPES.ACEDIA) {
    return executeCardEffect(state, card, casterSeat, targetSeat);
  }
  if (card.subType === CARD_SUBTYPES.IRON_CHAIN && card.recast && !card.isReplay) {
    return executeCardEffect(state, card, casterSeat, targetSeat);
  }
  if (card.subType === CARD_SUBTYPES.HICH_TUONG_SI && card.recast && !card.isReplay) {
    return executeCardEffect(state, card, casterSeat, targetSeat);
  }
  if (card.subType === CARD_SUBTYPES.ARROW_RAIN || card.subType === CARD_SUBTYPES.BARBARIAN_INVASION || card.subType === CARD_SUBTYPES.HARVEST) {
    return executeCardEffect(state, card, casterSeat, targetSeat);
  }
  return startNullifyChain(state, card, casterSeat, targetSeat);
}

export function handlePlayCard(state, casterSeat, cardId, targetSeat = 0, payload = {}) {
  return withCamLac(state, () => handlePlayCardWithSkills(state, casterSeat, cardId, targetSeat, payload));
}

function handlePlayCardWithSkills(state, casterSeat, cardId, targetSeat = 0, payload = {}) {
  const _casterC1 = state.players.find((p) => p.seat === Number(casterSeat));
  const _cardC1 = _casterC1?.hand?.find((c) => c.id === cardId);
  if (_casterC1 && _cardC1 && state.phase === "PLAY" && state.turnSeat === _casterC1.seat) {
    const _preC1 = c1BeforePlay(state, _casterC1, _cardC1, targetSeat, payload);
    if (_preC1?.error) return { error: _preC1.error, state };
    if (_preC1 && _preC1.targetSeat !== undefined) targetSeat = _preC1.targetSeat;
  }
  const playTrack = { executed: false };
  const result = handlePlayCardInner(state, casterSeat, cardId, targetSeat, payload, playTrack);
  if (result?.success && state.c1AnVanExtra && state.c1AnVanExtra.casterSeat === Number(casterSeat)) {
    const extra = state.c1AnVanExtra; state.c1AnVanExtra = null;
    const casterP = state.players.find((p) => p.seat === Number(casterSeat));
    const clone = { ...extra.card, id: extra.card.id + ":anvan", virtual: true, isVirtual: true };
    if (casterP && state.phase === "PLAY") {
      casterP.hand.push(clone);
      const r2 = handlePlayCardInner(state, casterSeat, clone.id, extra.extraSeat, payload, { executed: false });
      if (r2?.error) casterP.hand = casterP.hand.filter((c) => c.id !== clone.id);
    }
  } else if (state.c1AnVanExtra && state.c1AnVanExtra.casterSeat === Number(casterSeat)) {
    state.c1AnVanExtra = null;
  }
  if (playTrack.executed && result?.success === true && !result?.error) {
    recordSeatMatchStat(state, casterSeat, "cardsPlayed", 1);
    if ([CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(playTrack.card?.category)) recordSeatMatchStat(state, casterSeat, "scrollsPlayed");
    if (state.bossId === "THOAT_HOAN" && bossPhaseTwo(state) && isPeach(playTrack.card)) drawCards(state,4,1);
    if (playTrack.card?.category === CARD_CATEGORIES.EQUIPMENT) recordSeatMatchStat(state, casterSeat, "equipmentsPlayed");
  }
  return result;
}

const SINGLE_TARGET_INSTANT_SCROLL_SUBTYPES = new Set([
  CARD_SUBTYPES.FLAWLESS_DEFENSE,
  CARD_SUBTYPES.DISMANTLE,
  CARD_SUBTYPES.SNATCH,
  CARD_SUBTYPES.EX_NIHILO,
  CARD_SUBTYPES.DUEL,
  CARD_SUBTYPES.BLOOD_BATTLE,
  CARD_SUBTYPES.THUY_TRIEU_RUT,
  CARD_SUBTYPES.MUON_GUOM_DIET_DICH,
  CARD_SUBTYPES.HICH_TUONG_SI,
  CARD_SUBTYPES.KHO_NHUC_KE,
  CARD_SUBTYPES.TAU_VI_THUONG_SACH,
  CARD_SUBTYPES.PHU_DE_TRUU_TAN,
]);

function isSingleTargetInstantScroll(state, card, targetSeat = 0) {
  if (!card || card._catCuTriggered) return false;
  if (card.recast === true && !card.isReplay) return false;
  if (card.category === CARD_CATEGORIES.DELAYED_SCROLL) return false;
  if (getCardRule(card).family === "DELAYED") return false;
  if (card.subType === CARD_SUBTYPES.IRON_CHAIN) {
    const chain = collectIronChainTargets(state, card, targetSeat);
    return !chain.error && !chain.recast && chain.seats.length === 1;
  }
  return SINGLE_TARGET_INSTANT_SCROLL_SUBTYPES.has(card.subType);
}

function triggerCatCuForInstantSingleScroll(state, card, casterSeat, targetSeat = 0) {
  if (!isSingleTargetInstantScroll(state, card, targetSeat)) return;
  card._catCuTriggered = true;
  for (const s of getSeatsAfter(state, casterSeat, false)) {
    const catCuOwner = state.players.find((p) => p.seat === s);
    if (isLivingPlayer(catCuOwner) && catCuOwner.seat !== Number(casterSeat) && heroHasSkill(catCuOwner, "CAT_CU")) {
      drawCards(state, catCuOwner.seat, 1);
      recordAction(state, {
        type: "CAT_CU_DRAW",
        casterSeat: catCuOwner.seat,
        targetSeat: catCuOwner.seat,
        cardId: card.id,
        cardName: card.name,
        skillActivations: [{ name: "Cát Cứ", seat: catCuOwner.seat }],
        description: `🏯 <b>${catCuOwner.generalName}</b> kích hoạt [Cát Cứ], có người khác sử dụng [${card.name || "Cẩm Nang"}] nên rút 1 lá!`
      });
    }
  }
}

/**
 * Khởi động chuỗi hỏi Diệu Kế Phá Mưu (AWAIT_NULLIFY) theo vòng 4 ghế
 */
export function startNullifyChain(state, card, casterSeat, targetSeat = 0, continuation = null) {
  const _cuongTrucCaster = state.players.find((x) => x.seat === Number(casterSeat));
  if (!continuation && _cuongTrucCaster && heroHasSkill(_cuongTrucCaster, "CUONG_TRUC") && card?.category !== CARD_CATEGORIES.DELAYED_SCROLL) {
    recordAction(state, { type: "CUONG_TRUC_BLOCK", casterSeat, targetSeat,
      skillActivations: [{ name: "Cương Trực", seat: casterSeat }],
      description: `⚖️ [Cương Trực] của <b>${_cuongTrucCaster.generalName}</b>: Cẩm Nang không thể bị Diệu Kế Phá Mưu vô hiệu.` });
    return executeCardEffect(state, card, casterSeat, targetSeat);
  }
  const _lanTraiCaster = state.players.find((x) => x.seat === Number(casterSeat));
  if (_lanTraiCaster?.s6170?.lanTrai && Number(targetSeat) > 0 && Number(targetSeat) !== Number(casterSeat)) {
    // Lẫn Trại: địch đã lẫn trại không Diệu Kế được bài của Hà Chương (xử lý ở respond nullify)
  }
  const caster = state.players.find(x => x.seat === casterSeat);
  const target = state.players.find(x => x.seat === targetSeat);
  if (!continuation) {
    triggerCatCuForInstantSingleScroll(state, card, casterSeat, targetSeat);
  }
  const firstSeat = Number.isInteger(Number(state.turnSeat)) && Number(state.turnSeat) >= 1
    ? Number(state.turnSeat)
    : casterSeat;

  const querySeats = [];
  for (const s of getSeatsAfter(state, firstSeat, true)) {
    const p = state.players.find(x => x.seat === s);
    // Chỉ hỏi những người CÓ Diệu Kế Phá Mưu trên tay
    if (p && p.hp > 0) {
      // Khi vừa dùng cẩm nang ban đầu, người dùng (caster) không tự hóa giải cẩm nang của chính mình
      if (s === casterSeat && (!state.nullifyChain || state.nullifyChain.whoUsedLast === null)) {
        continue;
      }
      const hasNullify = p.hand && p.hand.some(c => c.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE || (c.name && c.name.includes("Diệu Kế")));
      if (hasNullify) {
        querySeats.push(s);
      }
    }
  }

  // Nếu không ai có Diệu Kế, thực thi ngay mưu kế
  if (querySeats.length === 0) {
    if (["BAI_COC_ACTION", "BORROW_SWORD_SLASH"].includes(continuation?.type)) {
      return resolveBaiCocAction(state, continuation, false);
    }
    if (continuation?.type === "TURN_JUDGEMENT") {
      resolveJudgementCard(state, card, continuation.seat);
      if (state.phase === "AWAIT_NEAR_DEATH") return { success: true, state };
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (continuation?.type === "CONTINUE_AOE") {
      const nextVictim = targetSeat;
      if (!state.activeCard?.bossWave && state.activeCard?.reqType === "DODGE" && tryKhienMayDefense(state, nextVictim, "đòn diện rộng")) {
         beginNextAoeVictim(state);
      } else {
         state.phase = "AWAIT_AOE";
         state.waitingReactionType = state.activeCard?.reqType || "DODGE";
         state.waitingTargetSeat = nextVictim;
         state.waitingTimer = 40;
    state.timerStartAt = Date.now();
         refreshLastDelta(state);
      }
      return { success: true, state };
    }
    if (continuation?.type === "CONTINUE_HARVEST") {
      state.phase = "AWAIT_HARVEST";
      state.waitingTargetSeat = targetSeat;
      state.waitingReactionType = "HARVEST";
      state.waitingTimer = 40;
    state.timerStartAt = Date.now();
      refreshLastDelta(state);
      return { success: true, state };
    }
    return executeCardEffect(state, card, casterSeat, targetSeat);
  }

  state.phase = "AWAIT_NULLIFY";
  state.nullifyChain = {
    rootCard: card,
    casterSeat,
    targetSeat,
    isCanceled: false,
    querySeats,
    currentIdx: 0,
    whoUsedLast: null,
    continuation
  };
  state.nullifyChain.tableChainId=(state.tableChainSeq=(state.tableChainSeq||0)+1);
  if(!state.tableCards?.some(e=>e.pending&&e.card.id===card.id)) {
    putTableCard(state,card,casterSeat,cardTableTargets(state,card,casterSeat,targetSeat));
  }
  state.waitingTargetSeat = querySeats[0];
  state.waitingReactionType = "FLAWLESS_DEFENSE";
  state.waitingTimer = 40;
    state.timerStartAt = Date.now();
  state.activeCard = {
    ...(state.activeCard || {}),
    cardId: card.id,
    cardName: card.name,
    casterSeat,
    targetSeat,
    nullifyRound: 0,
    nullifyBySeat: 0
  };

  const targetDesc = target ? ` lên #${target.seat} (${target.generalName})` : "";
  const firstQueriedGen = state.players.find(x => x.seat === querySeats[0]);
  recordAction(state, {
    type: "NULLIFY_START",
    casterSeat,
    targetSeat,
    cardId: card.id,
    cardName: card.name,
    description: continuation?.type === "TURN_JUDGEMENT"
      ? `⚖️ Cẩm nang trì hoãn ${formatCardText(card)} chuẩn bị phán xét${targetDesc}! Đang chờ người chơi phản hồi có dùng Diệu Kế Phá Mưu không (40s)...`
      : ["BAI_COC_ACTION", "BORROW_SWORD_SLASH"].includes(continuation?.type)
        ? `🪵 ${formatCardText(card)} kích hoạt khi ${target?.generalName || "mục tiêu"} tuyên bố dùng bài! Đang hỏi người chơi có dùng Diệu Kế Phá Mưu để phá phán xét không (40s)...`
        : `📜 <b>${caster ? caster.generalName : "Ghế " + casterSeat}</b> thi triển ${formatCardText(card)}${targetDesc}! Đang chờ người chơi phản hồi có dùng Diệu Kế Phá Mưu không (40s)...`
  });

  return { success: true, state };
}

function resolveBaiCocAction(state, continuation, nullified) {
  const actorSeat = Number(continuation?.seat) || 0;
  const actor = state.players.find((player) => player.seat === actorSeat);
  const trapIndex = actor?.judgements?.findIndex((judgement) => judgement.id === continuation?.trapId) ?? -1;
  const trap = trapIndex >= 0 ? actor.judgements[trapIndex] : null;

  const consumeTrap = () => {
    if (!trap) return;
    actor.judgements.splice(trapIndex, 1);
    discardCard(state, trap);
  };

  state.nullifyChain = null;
  resetWaitingState(state);

  if (heroHasSkill(actor, "THUY_CHIEN")) {
    consumeTrap();
    if (continuation?.type === "BORROW_SWORD_SLASH") {
      return resolveBorrowSwordSlash(state, continuation);
    }
    return handlePlayCard(
      state,
      actorSeat,
      continuation?.actionCardId,
      continuation?.actionTargetSeat || 0,
      continuation?.actionPayload || { _baiCocResolved: true }
    );
  }

  if (nullified) {
    consumeTrap();
    if (heroHasSkill(actor, "GIAI_ACH")) {
      drawCards(state, actor.seat, 1);
      recordAction(state, {
        type: "GIAI_ACH_DRAW",
        casterSeat: actor.seat,
        skillActivations: [{ name: "Giải Ách", seat: actor.seat }],
        description: `📜 <b>${actor.generalName}</b> kích hoạt [Giải Ách], thoát khỏi Bãi Cọc Bạch Đằng và rút 1 lá bài!`
      });
    }
    recordAction(state, {
      type: "BAI_COC_BACH_DANG_NULLIFIED",
      casterSeat: actorSeat,
      targetSeat: actorSeat,
      cardId: continuation?.trapId || "",
      cardName: "Bãi Cọc Bạch Đằng",
      description: `🛡️ Diệu Kế Phá Mưu đã phá Bãi Cọc Bạch Đằng. ${actor?.generalName || "Người chơi"} được dùng hành động bình thường.`
    });
  } else {
    const judgeCard = drawJudgementCard(state) || { id: "JUDGECARD", suit: "Đỏ", rank: 9 };
    const safe = judgeCard.suit === "Đỏ" || judgeCard.suit === "Cam";
    const judgementCount = 1;
    if (trap) trap.baiCocJudgementCount = judgementCount;
    recordAction(state, {
      type: safe ? "BAI_COC_BACH_DANG_SAFE" : "BAI_COC_BACH_DANG_TRIGGERED",
      casterSeat: actorSeat,
      targetSeat: actorSeat,
      cardId: continuation?.trapId || "",
      cardName: "Bãi Cọc Bạch Đằng",
      judgeCard: { id: judgeCard.id, suit: judgeCard.suit, rank: judgeCard.rank, name: judgeCard.name || "Bài Phán Xét" },
      description: safe
        ? `🪵 [Bãi Cọc Bạch Đằng] phán xét Đỏ/Cam, ${actor?.generalName || "Người chơi"} được dùng hành động. Bãi Cọc rời đi sau phán xét.`
        : `🪵 [Bãi Cọc Bạch Đằng] phán xét Xanh Dương/Đen, hủy hành động của ${actor?.generalName || "người chơi"} và gây 1 sát thương thường. Bãi Cọc rời đi sau phán xét.`
    });
    if (!safe) {
      let actionIndex = actor?.hand?.findIndex((card) => card.id === continuation?.actionCardId) ?? -1;
      if (actionIndex >= 0) {
        discardCard(state, actor.hand.splice(actionIndex, 1)[0]);
      } else if (continuation?.actionPayload?.sonChienConvert && actor?.equipments) {
        const eqIdx = actor.equipments.findIndex((card) => card.id === continuation?.actionCardId);
        if (eqIdx >= 0) discardCard(state, actor.equipments.splice(eqIdx, 1)[0]);
      }
      consumeTrap();
      const damageResult = applyDamageToPlayer(state, actorSeat, 1, "Bãi Cọc Bạch Đằng", "NORMAL", false, {
        skipRecordDamageTaken: true,
        attackerSeat: Number(trap?.attachedBySeat) || 0,
        singleTargetScrollCasterSeat: Number(trap?.attachedBySeat) || 0
      });
      if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
        state.pendingAfterUatKhi = { type: "RESET_WAITING" };
      }
      if (["AWAIT_NGHIA_TU", "AWAIT_DOAN_MENH"].includes(state.phase)) state.pendingAfterUatKhi = { type: "RESET_WAITING" };
      if (state.phase === "PLAY") resetWaitingState(state);
      checkGameOver(state);
      refreshLastDelta(state);
      return { success: true, state, damageResult };
    }
    consumeTrap();
    if (heroHasSkill(actor, "GIAI_ACH")) {
      drawCards(state, actor.seat, 1);
      recordAction(state, {
        type: "GIAI_ACH_DRAW",
        casterSeat: actor.seat,
        skillActivations: [{ name: "Giải Ách", seat: actor.seat }],
        description: `📜 <b>${actor.generalName}</b> kích hoạt [Giải Ách], thoát khỏi Bãi Cọc Bạch Đằng và rút 1 lá bài!`
      });
    }

    if (continuation?.type === "BORROW_SWORD_SLASH") {
      return resolveBorrowSwordSlash(state, continuation);
    }

    return handlePlayCard(
      state,
      actorSeat,
      continuation?.actionCardId,
      continuation?.actionTargetSeat || 0,
      {
        ...(continuation?.actionPayload || {}),
        _baiCocResolved: true,
        baiCocJudgeCard: { id: judgeCard.id, suit: judgeCard.suit, rank: judgeCard.rank, name: judgeCard.name || "Bài Phán Xét" }
      }
    );
  }

  if (continuation?.type === "BORROW_SWORD_SLASH") {
    return resolveBorrowSwordSlash(state, continuation);
  }

  return handlePlayCard(
    state,
    actorSeat,
    continuation?.actionCardId,
    continuation?.actionTargetSeat || 0,
    continuation?.actionPayload || { _baiCocResolved: true }
  );
}

function resolveCanceledNullifyChain(state, chain) {
  const rootCard = chain.rootCard;
  const continuation = chain.continuation;
  state.nullifyChain = null;

  if (["BAI_COC_ACTION", "BORROW_SWORD_SLASH"].includes(continuation?.type)) {
    return resolveBaiCocAction(state, continuation, true);
  }

  recordAction(state, {
    type: "EFFECT_CANCELED",
    casterSeat: chain.casterSeat,
    targetSeat: chain.targetSeat,
    cardId: rootCard?.id || "",
    cardName: getCardName(rootCard),
    description: `🚫 Mưu kế ${formatCardText(rootCard)} đã bị vô hiệu hóa hoàn toàn!`
  });

  if (continuation?.type === "TURN_JUDGEMENT") {
    const target = state.players.find((player) => player.seat === continuation.seat);
    const index = target?.judgements?.findIndex((card) => card.id === rootCard.id) ?? -1;
    if (index >= 0) {
      discardCard(state, target.judgements.splice(index, 1)[0]);
      if (heroHasSkill(target, "GIAI_ACH")) {
        drawCards(state, target.seat, 1);
        recordAction(state, {
          type: "GIAI_ACH_DRAW",
          casterSeat: target.seat,
          skillActivations: [{ name: "Giải Ách", seat: target.seat }],
          description: `📜 <b>${target.generalName}</b> kích hoạt [Giải Ách], thoát khỏi cẩm nang trì hoãn và rút 1 lá bài!`
        });
      }
    }
    return continueTurnStart(state);
  }
  if (continuation?.type === "CONTINUE_AOE") {
    beginNextAoeVictim(state);
    refreshLastDelta(state);
    return { success: true, state };
  }
  if (continuation?.type === "CONTINUE_HARVEST") {
    state.harvestPickers.shift();
    beginNextHarvestPicker(state);
    refreshLastDelta(state);
    return { success: true, state };
  }

  // Instant scrolls reach this branch still outside discard pile.
  discardCard(state, rootCard);
  resetWaitingState(state);
  return { success: true, state };
}

function drawJudgementCard(state) {
  if (state._deck.length === 0 && state._discard.length > 0) {
    state._deck = shuffle(state._discard);
    state._discard = [];
  }
  const card = state._deck.pop() || null;
  if (card) discardCard(state, card);
  state.deckCount = state._deck.length;
  return card;
}

function khienMayJudgementSucceeds(judgeCard) {
  return Boolean(judgeCard && Number(judgeCard.rank) > 4);
}

function tryKhienMayDefense(state, targetSeat, sourceDescription) {
  const target = state.players.find((player) => player.seat === targetSeat);
  const armor = getEquippedKhienMay(target);
  if (!armor) return false;

  const judgeCard = drawJudgementCard(state);
  if (!judgeCard) return false;
  const isRed = khienMayJudgementSucceeds(judgeCard);
  recordAction(state, {
    type: isRed ? "KHIEN_MAY_SUCCESS" : "KHIEN_MAY_FAILED",
    casterSeat: targetSeat,
    targetSeat,
    cardId: armor.id,
    cardName: armor.name || "Khiên Mây Bện",
    judgeCard: {
      id: judgeCard.id,
      name: judgeCard.name,
      suit: judgeCard.suit,
      rank: judgeCard.rank
    },
    description: isRed
      ? `🛡️ [Khiên Mây Bện] của ${target.generalName} lật bài ${judgeCard.suit} ${judgeCard.rank} và lớn hơn 4, coi như đã dùng Đỡ ${sourceDescription}!`
      : `🛡️ [Khiên Mây Bện] của ${target.generalName} lật bài ${judgeCard.suit} ${judgeCard.rank} và không lớn hơn 4, phán xét thất bại.`
  });
  return isRed;
}

function beginSlashAfterDodge(state, caster, targetSeat, defenseName = "Đỡ", defenseSkill = "") {
  if (state.activeCard?.doGiaSlash) discardCard(state, state.activeCard);
  recordSeatMatchStat(state, targetSeat, "dodgesPlayed");
  if (defenseName !== "Khiên Mây Bện") {
    recordSeatMatchStat(state, targetSeat, "cardsPlayed", 1);
  }
  const target = state.players.find((player) => player.seat === targetSeat);
  const activeCard = state.activeCard || {};
  if (caster && heroHasSkill(caster, "TRANG_KHI")) {
    drawCards(state, caster.seat, 1);
    recordAction(state, { type: "TRANG_KHI_DRAW", casterSeat: caster.seat, targetSeat,
      skillActivations: [{ name: "Tráng Khí", seat: caster.seat }],
      description: `💪 <b>${caster.generalName}</b> kích hoạt [Tráng Khí], Trảm bị Đỡ nên rút 1 lá.` });
  }
  if (activeCard.hongHocAllySeat) {
    const ally = state.players.find((x) => x.seat === Number(activeCard.hongHocAllySeat));
    if (isLivingPlayer(ally)) {
      drawCards(state, ally.seat, 1);
      recordAction(state, { type: "HONG_HOC_ALLY_DRAW", casterSeat: targetSeat, targetSeat: ally.seat,
        skillActivations: [{ name: "Hồng Hộc", seat: targetSeat }],
        description: `🦢 [Hồng Hộc] gánh đòn thành công, ${ally.generalName} rút 1 lá.` });
    }
  }
  if (state.bossId && targetSeat === 4 && caster?.pveRelics?.includes("arrow") && !activeCard.dodgesUsed) drawCards(state,caster.seat,1);
  const defenseCard = state.discardTop;
  const isTienThoaiDodge = heroHasSkill(target, "TIEN_THOAI") && (isSlash(defenseCard) || defenseSkill === "Tiến Thoái" || defenseName.includes("Tiến Thoái"));
  if (isTienThoaiDodge) defenseSkill = "Tiến Thoái";

  const requiredDodgeCount = Math.max(1, Number(activeCard.requiredDodgeCount) || 1);
  const dodgesUsed = Math.max(0, Number(activeCard.dodgesUsed) || 0) + 1;
  if (dodgesUsed < requiredDodgeCount) {
    state.activeCard = { ...activeCard, dodgesUsed };
    state.phase = "AWAIT_SLASH_DEFENSE";
    state.waitingTargetSeat = targetSeat;
    state.waitingReactionType = "DODGE";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "DODGE_PARTIAL",
      casterSeat: targetSeat,
      targetSeat,
      cardId:defenseName==='Khiên Mây Bện'||defenseSkill==='Ẩn Tích'?"":defenseCard?.id||"",
      card:defenseName==='Khiên Mây Bện'||defenseSkill==='Ẩn Tích'?null:defenseCard||null,
      cardName:defenseSkill==='Ẩn Tích'?"Ẩn Tích":isTienThoaiDodge?"Đỡ":defenseCard?.name,defenseSkill,
      tienThoaiConvert: isTienThoaiDodge ? { from: "Trảm", to: "Đỡ" } : null,
      originalCardName: isTienThoaiDodge ? (defenseCard?.name || "Trảm") : "",
      skillActivations: defenseSkill ? [{ name: defenseSkill, seat: targetSeat }] : [],
      description: `🛡️ ${target?.generalName || `Ghế ${targetSeat}`} đã dùng ${defenseName}; còn cần ${requiredDodgeCount - dodgesUsed} lá Đỡ để hóa giải Trảm [Dũng Nữ].`
    });
    return;
  }
  if (target?.s7180?.truyenNghe?.mode === "THU" && !target.s7180.truyenNghe.used) {
    target.s7180.truyenNghe.used = true;
    drawCards(state, targetSeat, 1);
    recordAction(state, { type: "TRUYEN_NGHE_THU", casterSeat: targetSeat,
      skillActivations: [{ name: "Truyền Nghệ", seat: targetSeat }],
      description: `🥋 Thế Thủ [Truyền Nghệ]: <b>${target.generalName}</b> dùng Đỡ lần đầu, rút 1 lá.` });
  }
  // Đồ Bàn: Trảm bị Đỡ -> bỏ 1 lá đánh tiếp cùng mục tiêu
  if (caster && heroHasSkill(caster, "DO_BAN") && !activeCard.doBanSecond
      && !caster.usedSkills?.DoBan && (caster.hand || []).some((c) => isSlash(c))
      && (caster.hand || []).length >= 2 && isLivingPlayer(target)) {
    caster.usedSkills = caster.usedSkills || {}; caster.usedSkills.DoBan = true;
    recordAction(state, { type: "DODGE_SUCCESS", casterSeat: targetSeat, targetSeat,
      cardId: defenseCard?.id || "", cardName: defenseCard?.name || defenseName, defenseSkill,
      description: `🛡️ ${target?.generalName || ""} đã dùng ${defenseName} hóa giải đòn Trảm!` });
    s7180Prompt(state, "DO_BAN", caster.seat, targetSeat,
      `⚔️ [Đồ Bàn] Trảm bị Đỡ! ${caster.generalName} có thể bỏ 1 lá để đánh thêm 1 Trảm vào ${target?.generalName || ""} (không tính giới hạn). Chọn lá Trảm đánh tiếp, rồi chọn lá bỏ. Nếu đòn thứ hai cũng bị Đỡ, mất 1 Máu. Hết giờ sẽ không đánh tiếp.`,
      { skillName: "Đồ Bàn", step: "SLASH", title: "⚔️ ĐỒ BÀN: CHỌN TRẢM ĐÁNH TIẾP", confirmText: "⚔️ DÙNG TRẢM NÀY", passText: "KHÔNG ĐÁNH TIẾP",
        options: [...(caster.hand || []).filter((c) => isSlash(c)).map((c) => ({ id: `SLASH:${c.id}`, label: `⚔️ Đánh [${s6170CardLabel(c)}]` })), { id: "DECLINE", label: "Không đánh tiếp" }] });
    return;
  }
  if (caster && activeCard.doBanSecond && isLivingPlayer(caster)) {
    recordAction(state, { type: "DO_BAN_PENALTY", casterSeat: caster.seat, targetSeat,
      skillActivations: [{ name: "Đồ Bàn", seat: caster.seat }],
      description: `⚔️ Đòn [Đồ Bàn] thứ hai cũng bị Đỡ, <b>${caster.generalName}</b> mất 1 Máu.` });
    // mất máu sau khi đóng prompt Đỡ ở cuối hàm qua cờ
    state._doBanPenaltySeat = caster.seat;
  }
  if (activeCard.capTapSlash && caster && isLivingPlayer(caster) && (caster.hand || []).length > 0) {
    enqueueChoice(state, { kind: "DISCARD_HAND", ownerSeat: caster.seat, casterSeat: caster.seat, remaining: 1,
      skillName: "Cấp Tập", actionType: "CAP_TAP_TIRED", title: "🐎 CẤP TẬP: CHỌN LÁ BỎ",
      desc: `🐎 Đòn [Cấp Tập] bị Đỡ, quân mệt: bạn phải bỏ thêm 1 lá trên tay. Chọn lá sẽ bỏ; hết giờ hệ thống tự bỏ lá ít giá trị nhất.`,
      doneDesc: `🐎 Đòn [Cấp Tập] của <b>${caster.generalName}</b> bị Đỡ, quân mệt phải bỏ thêm 1 lá tay.` });
  }
  if (!activeCard.doGiaSlash && caster && target && isLivingPlayer(target)) {
    const doGia = state.players.find((cand) => isLivingPlayer(cand) && cand.seat !== caster.seat && cand.seat !== targetSeat
      && heroHasSkill(cand, "DO_GIA") && !s6170Used(cand, "DoGia")
      && areTeammatesInState(state, cand.seat, caster.seat)
      && (cand.hand || []).some((c) => isSlash(c)));
    if (doGia) {
      state.activeCard = { ...activeCard, dodgesUsed };
      return s91100Prompt(state, "DO_GIA", doGia.seat, targetSeat,
        `⚔️ Trảm của đồng minh bị Đỡ: <b>${doGia.generalName}</b> có thể bỏ 1 lá Trảm kích hoạt [Đỗ Gia] tập hậu ${target.generalName}, ép Đỡ thêm lần nữa hoặc nhận 1 sát thương kỹ năng.`,
        { skillName: "Đỗ Gia", casterSeat: caster.seat, allySeat: caster.seat });
    }
  }
  const songCung = getEquippedWeapon(caster, "Song Cung");
  const namSonHook = firstEquipmentHook(caster, 'slashDodged', { target });
  const consumedSlashAllowance = state.activeCard?.countsTowardTurnSlashLimit !== false;

  if (namSonHook?.value?.refundSlashUse) {
    // Trường Đao restores the slash spent on the dodged attack; it does not create a follow-up attack.
    if (consumedSlashAllowance) {
      state.slashesUsedThisTurn = Math.max(0, (Number(state.slashesUsedThisTurn) || 0) - 1);
    }
    resetWaitingState(state);
    recordAction(state, {
      type: "DODGE_SUCCESS",
      casterSeat: targetSeat,
      targetSeat,
      cardId: defenseCard?.id || "",
      cardName: isTienThoaiDodge ? "Đỡ" : (defenseSkill || defenseCard?.name || defenseName),
      originalCardName: isTienThoaiDodge ? (defenseCard?.name || "Trảm") : "",
      tienThoaiConvert: isTienThoaiDodge ? { from: "Trảm", to: "Đỡ" } : null,
      defenseSkill,
      skillActivations: defenseSkill ? [{ name: defenseSkill, seat: targetSeat }] : [],
      description: isTienThoaiDodge
        ? `🛡️ <b>${target?.generalName || `Ghế ${targetSeat}`}</b> kích hoạt [Tiến Thoái], dùng ${formatCardText(defenseCard)} như Đỡ hóa giải đòn Trảm!`
        : `🛡️ ${target?.generalName || `Ghế ${targetSeat}`} đã dùng ${defenseName} hóa giải đòn Trảm!${consumedSlashAllowance ? " [Trường Đao Nam Sơn] xem như chưa sử dụng lượt Trảm." : ""}`
    });
    return;
  }

  const songCungId = songCung?.id;
  const songCungCostCount = caster.hand.length + (caster.equipments || []).filter((equipment) => equipment.id !== songCungId).length;
  if (songCung && songCungCostCount >= 2) {
    state.phase = "AWAIT_SONG_CUNG_FOLLOW_UP";
    state.waitingTargetSeat = caster.seat;
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.waitingReactionType = "DISCARD_TWO";
    state.activeCard = {
      ...(state.activeCard || {}),
      cardName: "Song Cung Mường Nhạ",
      songCungCardId: songCungId,
      casterSeat: caster.seat,
      targetSeat
    };
    recordAction(state, {
      type: "SONG_CUNG_PROMPT",
      casterSeat: caster.seat,
      targetSeat,
      skillActivations: [{ name: "Song Cung Mường Nhạ", seat: caster.seat }],
      description: `🏹 [Song Cung Mường Nhạ]: ${defenseName} đã hóa giải đòn đánh! ${caster.generalName} có thể bỏ 2 lá để bỏ qua Đỡ; Trảm vẫn gây ${Number(state.activeCard?.damage) || 1} sát thương. (40s)`
    });
    if(defenseCard&&defenseName!=="Khiên Mây Bện")tableCardResponse(state,{type:"DODGE_SUCCESS",casterSeat:targetSeat,defenseSkill,
      tienThoaiConvert:isTienThoaiDodge?{from:defenseCard.name,to:"Đỡ"}:null},defenseCard);
    return;
  }

  if (continueLienChau(state)) {
    if (defenseName !== "Khiên Mây Bện") {
      recordAction(state, {
        type: "DODGE_SUCCESS",
        casterSeat: targetSeat,
        targetSeat,
        cardId: defenseCard?.id || "",
        cardName: isTienThoaiDodge ? "Đỡ" : (defenseSkill || defenseCard?.name || defenseName),
        originalCardName: isTienThoaiDodge ? (defenseCard?.name || "Trảm") : "",
        tienThoaiConvert: isTienThoaiDodge ? { from: "Trảm", to: "Đỡ" } : null,
        defenseSkill,
        skillActivations: defenseSkill ? [{ name: defenseSkill, seat: targetSeat }] : [],
        description: isTienThoaiDodge
          ? `🛡️ <b>${target?.generalName || `Ghế ${targetSeat}`}</b> kích hoạt [Tiến Thoái], dùng ${formatCardText(defenseCard)} như Đỡ hóa giải đòn Trảm!`
          : `🛡️ ${target?.generalName || `Ghế ${targetSeat}`} đã dùng ${defenseName} hóa giải đòn Trảm!`
      });
    } else {
      refreshLastDelta(state);
    }
    return;
  }
  resetWaitingState(state);
  if (defenseName !== "Khiên Mây Bện") {
    recordAction(state, {
      type: "DODGE_SUCCESS",
      casterSeat: targetSeat,
      targetSeat,
      cardId: defenseCard?.id || "",
      cardName: isTienThoaiDodge ? "Đỡ" : (defenseSkill || defenseCard?.name || defenseName),
      originalCardName: isTienThoaiDodge ? (defenseCard?.name || "Trảm") : "",
      tienThoaiConvert: isTienThoaiDodge ? { from: "Trảm", to: "Đỡ" } : null,
      defenseSkill,
      skillActivations: defenseSkill ? [{ name: defenseSkill, seat: targetSeat }] : [],
      description: isTienThoaiDodge
        ? `🛡️ <b>${target?.generalName || `Ghế ${targetSeat}`}</b> kích hoạt [Tiến Thoái], dùng ${formatCardText(defenseCard)} như Đỡ hóa giải đòn Trảm!`
        : `🛡️ ${target?.generalName || `Ghế ${targetSeat}`} đã dùng ${defenseName} hóa giải đòn Trảm!`
    });
  } else {
    refreshLastDelta(state);
  }
  if (state._doBanPenaltySeat) {
    const seatPenalty = state._doBanPenaltySeat; state._doBanPenaltySeat = 0;
    applyDamageToPlayer(state, seatPenalty, 1, "Đồ Bàn", "NORMAL", false, { attackerSeat: seatPenalty });
  }
}

function beginNextAoeVictim(state) {
  while (state.aoeVictimsQueue && state.aoeVictimsQueue.length > 0) {
    const nextVictim = state.aoeVictimsQueue.shift();
    const victim = state.players.find((player) => player.seat === nextVictim);
    if (!victim || victim.hp <= 0) continue;
    // Hỏi Diệu Kế Phá Mưu trước khi bắt buộc nạn nhân Đỡ/Trảm
    if (state.activeCard && state.activeCard.cardName && !state.activeCard.bossWave) {
      const aoecard = { id: state.activeCard.cardId, name: state.activeCard.cardName, subType: state.activeCard.reqType === "DODGE" ? "ARROW_RAIN" : "BARBARIAN_INVASION" };
      return startNullifyChain(state, aoecard, state.activeCard.casterSeat, nextVictim, { type: "CONTINUE_AOE" });
    }

    if (!state.activeCard?.bossWave && state.activeCard?.reqType === "DODGE" && tryKhienMayDefense(state, nextVictim, "đòn diện rộng")) {
      continue;
    }

    state.phase = "AWAIT_AOE";
    state.waitingReactionType = state.activeCard?.reqType || "DODGE";
    state.waitingTargetSeat = nextVictim;
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    return true;
  }

  resetWaitingState(state);
  return false;
}

function beginNextHarvestPicker(state) {
  while (state.harvestPickers && state.harvestPickers.length > 0 && state.harvestPool.length > 0) {
    const nextPicker = state.harvestPickers[0];
    const player = state.players.find(p => p.seat === nextPicker);
    if (!player || player.hp <= 0) {
      state.harvestPickers.shift();
      continue;
    }

    // Nếu activeCard có cờ harvestNullifiedForSeat, nghĩa là mưu kế đã bị Diệu Kế phá giải cho ghế này
    // Cờ này được đặt ở nullify chain để bỏ qua nạn nhân, nhưng nếu không có cờ, ta sẽ hỏi Diệu Kế.
    if (state.activeCard && state.activeCard.cardName && state.activeCard.harvestNullifiedForSeat !== nextPicker) {
      const aoecard = { id: state.activeCard.cardId, name: state.activeCard.cardName, subType: CARD_SUBTYPES.HARVEST };
      return startNullifyChain(state, aoecard, state.activeCard.casterSeat, nextPicker, { type: "CONTINUE_HARVEST" });
    }

    state.phase = "AWAIT_HARVEST";
    state.waitingTargetSeat = nextPicker;
    state.waitingReactionType = "HARVEST";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();

    recordAction(state, {
      type: "HARVEST_PICK_START",
      targetSeat: nextPicker,
      description: `Đang tới lượt <b>${player.generalName}</b> chọn bài từ Kho Cứu Tế (40s)...`
    });
    return true;
  }

  // Finish Harvest
  if (state.harvestPool && state.harvestPool.length > 0) {
    for (const card of state.harvestPool) {
      discardCard(state, card);
    }
  }
  state.harvestPool = [];
  state.harvestDisplayPool = [];
  state.harvestPickedCardIds = [];
  state.harvestPickers = [];
  recordAction(state, {
    type: "HARVEST_EMPTY",
    description: "🍚 Mở Kho Cứu Tế đã chia xong, các lá còn dư được bỏ vào Mộ."
  });
  resetWaitingState(state);
  return false;
}


function buildTargetCardOptions(state, targetSeat, allowDelayed = true, includeHand = true, handEquipmentOnly = false) {
  const target = state.players.find((player) => player.seat === targetSeat);
  if (!target) return [];

  const options = [];
  if (includeHand) {
    for (let index = 0; index < (target.hand || []).length; index++) {
      const handCard = target.hand[index];
      if (handEquipmentOnly && Number(handCard?.category) !== CARD_CATEGORIES.EQUIPMENT) continue;
      options.push({
        token: `HAND:${index}`,
        zone: "HAND",
        label: "TRÊN TAY",
        card: null,
        ownerSeat: targetSeat,
        targetSeat
      });
    }
  }
  for (const equipment of target.equipments || []) {
    options.push({
      token: `EQUIPMENT:${equipment.id}`,
      zone: "EQUIPMENT",
      label: "TRANG BỊ",
      card: equipment,
      ownerSeat: targetSeat,
      targetSeat
    });
  }
  if (allowDelayed) {
    for (const judgement of target.judgements || []) {
      options.push({
        token: `JUDGEMENT:${judgement.id}`,
        zone: "JUDGEMENT",
        label: "TRÌ HOÃN",
        card: judgement,
        ownerSeat: targetSeat,
        targetSeat
      });
    }
  }
  return options;
}

function resetTargetCardSelection(state) {
  state.targetCardSelection = null;
  resetWaitingState(state);
}

function resumePendingSlash(state, slashCard, casterSeat, targetSeat, slashOptions = {}) {
  resetTargetCardSelection(state);
  checkGameOver(state);
  if (state.gameOver) return { success: true, state };
  const targetPlayer = state.players.find((p) => p.seat === Number(targetSeat));
  if (!targetPlayer || !isLivingPlayer(targetPlayer)) {
    continueLienChauAfterSkippedSlash(state, slashCard, casterSeat, slashOptions);
    return { success: true, state };
  }
  return startSlashResolution(state, slashCard, casterSeat, Number(targetSeat), slashOptions);
}

function startTargetCardSelection(state, card, casterSeat, targetSeat, selectionOptions = {}) {
  const allowDelayed = selectionOptions.allowDelayed !== undefined
    ? selectionOptions.allowDelayed !== false
    : card.subType === CARD_SUBTYPES.SNATCH || card.subType === CARD_SUBTYPES.DISMANTLE || card.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE;
  const includeHand = selectionOptions.includeHand !== undefined
    ? selectionOptions.includeHand !== false
    : [CARD_SUBTYPES.SNATCH, CARD_SUBTYPES.DISMANTLE].includes(card.subType);
  const caster = state.players.find((player) => player.seat === casterSeat);
  const target = state.players.find((player) => player.seat === targetSeat);
  const options = buildTargetCardOptions(state, targetSeat, allowDelayed, includeHand, selectionOptions.handEquipmentOnly === true);
  if (options.length === 0) {
    resetTargetCardSelection(state);
    recordAction(state, {
      type: "PLAY_SCROLL",
      casterSeat,
      targetSeat,
      cardId: card.id,
      cardName: card.name,
      description: `📜 <b>${caster ? caster.generalName : 'Người chơi'}</b> dùng ${formatCardText(card)} lên <b>${target ? target.generalName : 'mục tiêu'}</b>, nhưng mục tiêu không có bài để chọn.`
    });
    return { success: true, state };
  }

  const operation = selectionOptions.operation || (card.subType === CARD_SUBTYPES.SNATCH ? "STEAL" : "DESTROY");
  state.targetCardSelection = {
    selectionId: `TARGET_CARD:${casterSeat}:${targetSeat}:${card.id}:${state.version}:${Math.max(1, Number(selectionOptions.remainingCount) || 1)}`,
    chooserSeat: casterSeat,
    targetSeat,
    operation,
    cardId: card.id,
    cardName: card.name,
    options,
    effectType: selectionOptions.effectType || "TARGET_CARD",
    batNaSlash: selectionOptions.batNaSlash || null,
    uuThiepSlash: selectionOptions.uuThiepSlash || null,
    title: selectionOptions.title || "",
    description: selectionOptions.description || "",
    remainingCount: Math.max(1, Number(selectionOptions.remainingCount) || 1)
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = casterSeat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
    state.timerStartAt = Date.now();
  state.activeCard = {
    cardId: card.id,
    cardName: card.name,
    casterSeat,
    targetSeat,
    selectionOperation: operation
  };
  const selectionSkillNames = {
    TRINH_LIET: "Trinh Liệt",
    UU_THIEP: "Ưu Thiếp",
    BINH_SAN: "Bình Sạn"
  };
  const selectionSkillName = selectionOptions.skillName || selectionSkillNames[state.targetCardSelection.effectType];
  recordAction(state, {
    type: "TARGET_CARD_PROMPT",
    casterSeat,
    targetSeat,
    cardId: card.id,
    cardName: card.name,
    skillActivations: selectionSkillName ? [{ name: selectionSkillName, seat: casterSeat }] : [],
    description: `${operation === "STEAL" ? "🌾" : "🏚️"} <b>${caster ? caster.generalName : 'Người chơi'}</b> đang ${operation === "STEAL" ? "chọn 1 lá để cướp" : "chọn 1 lá để hủy"} từ <b>${target ? target.generalName : 'mục tiêu'}</b> (40s)...`
  });
  return { success: true, state };
}

function resolveTargetCardToken(state, selection, targetCardId) {
  if (!selection || !targetCardId) return null;
  const rawId = String(targetCardId).trim();
  let option = selection.options?.find((candidate) => candidate.token === rawId);
  if (!option && rawId) {
    let cleanId = rawId;
    if (cleanId.startsWith("EQUIPMENT:")) cleanId = cleanId.slice("EQUIPMENT:".length).split(":")[0];
    else if (cleanId.startsWith("JUDGEMENT:")) cleanId = cleanId.slice("JUDGEMENT:".length).split(":")[0];

    option = selection.options?.find((candidate) =>
      candidate.card?.id === rawId ||
      candidate.card?.name === rawId ||
      candidate.card?.id === cleanId ||
      candidate.card?.name === cleanId ||
      candidate.token === `EQUIPMENT:${rawId}` ||
      candidate.token?.startsWith(`EQUIPMENT:${rawId}:`) ||
      candidate.token === `EQUIPMENT:${cleanId}` ||
      candidate.token?.startsWith(`EQUIPMENT:${cleanId}:`) ||
      candidate.token === `JUDGEMENT:${rawId}` ||
      candidate.token?.startsWith(`JUDGEMENT:${rawId}:`) ||
      candidate.token === `JUDGEMENT:${cleanId}` ||
      candidate.token?.startsWith(`JUDGEMENT:${cleanId}:`)
    );
  }
  if (!option) return null;
  const targetSeat = option.ownerSeat || option.targetSeat || selection.targetSeat;
  const target = state.players.find((player) => player.seat === targetSeat);
  if (!target) return null;

  if (option.zone === "HAND") {
    const index = Number(rawId.startsWith("HAND:") ? rawId.slice("HAND:".length) : rawId);
    if (!Number.isInteger(index) || index < 0 || index >= target.hand.length) return null;
    return { target, option, index, card: target.hand[index] };
  }

  const prefix = option.zone === "EQUIPMENT" ? "EQUIPMENT:" : "JUDGEMENT:";
  let cardId = option.card?.id;
  let cardName = option.card?.name;
  if (!cardId && rawId.startsWith(prefix)) {
    cardId = rawId.slice(prefix.length).split(":")[0];
  }
  const cards = option.zone === "EQUIPMENT" ? target.equipments : target.judgements;
  let index = -1;
  if (option.card) {
    index = cards.indexOf(option.card);
  }
  if (index < 0) {
    index = cards.findIndex((card) =>
      (cardId && card.id === cardId) ||
      (cardName && card.name === cardName) ||
      card.id === rawId ||
      card.name === rawId
    );
  }
  if (index < 0) return null;
  return { target, option, index, card: cards[index] };
}

function getDuelRequiredSlashCount(state, respondentSeat) {
  const phungHungSeat = [state.duelCasterSeat, state.duelTargetSeat]
    .find((seat) => heroHasSkill(state.players.find((player) => player.seat === seat), "PHUC_HO"));
  return phungHungSeat && Number(respondentSeat) !== Number(phungHungSeat) ? 2 : 1;
}

function triggerKhuyenNong(state, healedSeat) {
  const healedPlayer = state.players.find((x) => x.seat === Number(healedSeat));
  for (const p of state.players) {
    if (!isLivingPlayer(p) || !heroHasSkill(p, "KHUYEN_NONG")) continue;
    state.khuyenNongQueue = state.khuyenNongQueue || [];
    state.khuyenNongQueue.push({ casterSeat: p.seat, healedSeat: Number(healedSeat) });
  }
  if (state.phase === "PLAY") startNextKhuyenNongPrompt(state);
}

function startNextKhuyenNongPrompt(state) {
  if (state.phase !== "PLAY" || state.khuyenNongPending || !(state.khuyenNongQueue || []).length) return false;
  while (state.khuyenNongQueue.length) {
    const pending = state.khuyenNongQueue.shift();
    const caster = state.players.find((p) => p.seat === pending.casterSeat);
    const healed = state.players.find((p) => p.seat === pending.healedSeat);
    if (!isLivingPlayer(caster) || !heroHasSkill(caster, "KHUYEN_NONG") || !isLivingPlayer(healed)) continue;
    state.khuyenNongPending = pending;
    state.phase = "AWAIT_KHUYEN_NONG";
    state.waitingTargetSeat = caster.seat;
    state.waitingReactionType = "KHUYEN_NONG";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "KHUYEN_NONG_PROMPT",
      casterSeat: caster.seat,
      targetSeat: healed.seat,
      skillActivations: [{ name: "Khuyến Nông", seat: caster.seat }],
      description: `🌾 ${caster.generalName} có muốn kích hoạt [Khuyến Nông] để bản thân và ${healed.generalName} mỗi người rút 1 lá không?`
    });
    return true;
  }
  return false;
}

function resolveKhuyenNong(state, accepted, respondentSeat) {
  const pending = state.khuyenNongPending;
  const caster = state.players.find((p) => p.seat === Number(respondentSeat));
  const healed = pending ? state.players.find((p) => p.seat === Number(pending.healedSeat)) : null;
  state.khuyenNongPending = null;
  if (!pending || !caster || !healed) return false;
  if (accepted) {
    drawCards(state, caster.seat, 1);
    if (healed.seat !== caster.seat) drawCards(state, healed.seat, 1);
  }
  recordAction(state, {
    type: accepted ? "KHUYEN_NONG_DRAW" : "KHUYEN_NONG_DECLINED",
    casterSeat: caster.seat,
    targetSeat: healed.seat,
    skillActivations: accepted ? [{ name: "Khuyến Nông", seat: caster.seat }] : [],
    description: accepted
      ? `🌾 ${caster.generalName} kích hoạt [Khuyến Nông], cùng ${healed.generalName} mỗi người rút 1 lá bài.`
      : `🌾 ${caster.generalName} từ chối kích hoạt [Khuyến Nông].`
  });
  state.phase = "PLAY";
  state.waitingTargetSeat = 0;
  state.waitingReactionType = "NONE";
  state.waitingTimer = 0;
  state.timerStartAt = Date.now();
  startNextKhuyenNongPrompt(state);
  return true;
}

/**
 * Kích hoạt kỹ năng Bao Lăm (Phạm Hạp): mỗi khi có người hồi máu, rút 1 lá cho mỗi máu được hồi.
 */
function triggerBaoLam(state, healedSeat, healedAmount = 1) {
  const draws = Math.max(0, Math.floor(Number(healedAmount) || 0));
  if (draws <= 0) return;
  for (const p of state.players) {
    const canActivate = p && p.isAlive !== false && (p.hp > 0 || p.seat === Number(healedSeat));
    if (canActivate && heroHasSkill(p, "BAO_LAM")) {
      drawCards(state, p.seat, draws);
      recordAction(state, {
        type: "BAO_LAM_DRAW",
        casterSeat: p.seat,
        targetSeat: Number(healedSeat),
        healedAmount: draws,
        drawCount: draws,
        skillActivations: [{ name: "Bao Lăm", seat: p.seat }],
        description: `🌿 ${p.generalName} kích hoạt [Bao Lăm], rút ${draws} lá khi ${p.seat === Number(healedSeat) ? "bản thân" : "có người"} hồi ${draws} máu.`
      });
    }
  }
}

/**
 * Hồi máu an toàn không vượt quá maxHp và tự động kích hoạt Bao Lăm theo số máu thực tế được hồi.
 */
function healPlayerHp(state, player, amount = 1, healerSeat = player?.seat) {
  if (!player) return 0;
  const maxHp = Number(player.maxHp || 4);
  const beforeHp = Number(player.hp ?? 0);
  const delta = Math.max(0, Math.floor(Number(amount) || 0));
  const nextHp = Math.min(maxHp, beforeHp + delta);
  const healedAmount = Math.max(0, nextHp - beforeHp);
  player.hp = nextHp;
  if (healedAmount > 0) {
    recordSeatMatchStat(state, healerSeat, "healingDone", healedAmount);
    triggerBaoLam(state, player.seat, healedAmount);
  }
  return healedAmount;
}

function triggerTanTrung(state, participantSeats) {
  for (const seat of (participantSeats || [])) {
    const p = state.players.find(x => x.seat === Number(seat));
    if (p && isLivingPlayer(p) && heroHasSkill(p, "TAN_TRUNG")) {
      p.usedSkills = p.usedSkills || {};
      if ((p.usedSkills.tanTrungCount || 0) < 3) { // final38: trần 3 lần/lượt
        p.usedSkills.tanTrungCount = (p.usedSkills.tanTrungCount || 0) + 1;
        drawCards(state, p.seat, 2); // Tan Trung buff 40/60
        recordAction(state, {
          type: "TAN_TRUNG_DRAW",
          casterSeat: p.seat,
          skillActivations: [{ name: "Tận Trung", seat: p.seat }],
          description: `⚔️ ${p.generalName} kích hoạt [Tận Trung], rút 2 lá sau khi Huyết Chiến kết thúc (${p.usedSkills.tanTrungCount}/3).`
        });
      }
    }
  }
}

function triggerLietChien(state, winnerSeat, participantSeats = []) {
  const rawSeats = Array.isArray(participantSeats) && participantSeats.length > 0
    ? participantSeats
    : [winnerSeat];
  const seats = [...new Set(rawSeats.map((seat) => Number(seat)).filter((seat) => seat > 0))];
  for (const seat of seats) {
    const participant = state.players.find((player) => player.seat === seat);
    if (!participant || !isLivingPlayer(participant) || !heroHasSkill(participant, "LIET_CHIEN")) continue;
    if (seat === Number(winnerSeat)) {
      healPlayerHp(state, participant, 1); drawCards(state, participant.seat, 2); if (true) {
        triggerKhuyenNong(state, participant.seat);
        recordAction(state, {
          type: "LIET_CHIEN_HEAL",
          casterSeat: participant.seat,
          skillActivations: [{ name: "Liệt Chiến", seat: participant.seat }],
          description: `⚔️ ${participant.generalName} kích hoạt [Liệt Chiến], thắng Huyết Chiến nên hồi 1 Máu và rút 2 lá.`
        });
      }
    } else {
      drawCards(state, participant.seat, 3); // Liet Chien buff 11 tuong
      recordAction(state, {
        type: "LIET_CHIEN_DRAW",
        casterSeat: participant.seat,
        skillActivations: [{ name: "Liệt Chiến", seat: participant.seat }],
        description: `⚔️ ${participant.generalName} kích hoạt [Liệt Chiến], không thắng Huyết Chiến nên rút 3 lá bài.`
      });
    }
  }
}

function phongDuyenColorKey(card) {
  const color = cardColor(card?.suit);
  return color || `SUIT:${String(card?.suit || "").trim().toLowerCase()}`;
}

function pickPhongDuyenDistinctColorIds(state, player, revealedCards = []) {
  const bestByColor = new Map();
  for (const card of revealedCards) {
    if (!card) continue;
    const colorKey = phongDuyenColorKey(card);
    const value = aiCardKeepValue(player, card, state);
    const prev = bestByColor.get(colorKey);
    if (!prev || value > prev.value) {
      bestByColor.set(colorKey, { card, value });
    }
  }
  return [...bestByColor.values()].map((entry) => entry.card.id);
}

/**
 * Start Phòng Duyện (Kiều Thuận) at end of turn when injured: flip up to 6 top
 * cards and let the player pick any subset with distinct 4-color suits.
 */
function tryStartPhongDuyenEndTurn(state, player) {
  if (!player || !isLivingPlayer(player) || !heroHasSkill(player, "PHONG_DUYEN")) return false;
  if (player.hp >= player.maxHp || player.usedSkills?.PhongDuyenResolved) return false;
  player.usedSkills = player.usedSkills || {};
  player.usedSkills.PhongDuyenResolved = true;

  const revealed = [];
  for (let i = 0; i < 6; i++) {
    ensureDrawPile(state);
    if (state._deck.length === 0) break;
    revealed.push(state._deck.pop());
  }
  if (revealed.length === 0) return false;

  state.pendingPhongDuyen = {
    casterSeat: player.seat,
    cards: revealed
  };
  state.phase = "AWAIT_PHONG_DUYEN";
  state.waitingTargetSeat = player.seat;
  state.waitingReactionType = "PHONG_DUYEN";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "PHONG_DUYEN_PROMPT",
    casterSeat: player.seat,
    cards: revealed.map(cardSummary),
    skillActivations: [{ name: "Phòng Duyện", seat: player.seat }],
    description: `🛡️ <b>${player.generalName}</b> đang mất máu (${player.hp}/${player.maxHp}), cuối lượt kích hoạt [Phòng Duyện] lật xem ${revealed.length} lá bài trên cùng.`
  });
  return true;
}

export function triggerDuongBinh(state, previousSeat) {
  const anyoneDamaged = !!state.anyDamageReceivedThisTurn || (state.players || []).some((p) => p.damageReceivedThisTurn);
  if (anyoneDamaged) return false;
  const duongBinhPlayers = (state.players || []).filter(
    (cand) => isLivingPlayer(cand) && cand.seat !== previousSeat && heroHasSkill(cand, "DUONG_BINH")
  );
  if (duongBinhPlayers.length === 0) return false;
  const prevPlayer = state.players.find((p) => p.seat === previousSeat);
  for (const player of duongBinhPlayers) {
    drawCards(state, player.seat, 1, true);
    recordAction(state, {
      type: "DUONG_BINH_DRAW",
      casterSeat: player.seat,
      skillActivations: [{ name: "Dưỡng Binh", seat: player.seat }],
      description: `🛡️ <b>${player.generalName}</b> kích hoạt [Dưỡng Binh] (lượt của ${prevPlayer?.generalName || "người khác"} không ai nhận sát thương), rút 1 lá bài.`
    });
  }
  return true;
}

function buildAnDanOptions(state) {
  const options = [];
  for (const source of state.players || []) {
    if (!isLivingPlayer(source)) continue;
    for (const card of source.judgements || []) {
      for (const destination of state.players || []) {
        if (!isLivingPlayer(destination) || destination.seat === source.seat) continue;
        if ((destination.judgements || []).some((judgement) => judgement.subType === card.subType)) continue;
        if (card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG && heroHasSkill(destination, "THUY_CHIEN")) continue;
        if (heroHasSkill(destination, "THIEN_CAM") && destination.hp <= 2) continue;
        options.push({
          token: `AN_DAN|${source.seat}|${card.id}|${destination.seat}`,
          zone: "JUDGEMENT",
          label: `${source.generalName} → ${destination.generalName}`,
          card
        });
      }
    }
  }
  return options;
}

function startAnDanSelection(state, player) {
  const options = buildAnDanOptions(state);
  if (options.length === 0) return continueTurnStart(state);
  state.targetCardSelection = {
    selectionId: `AN_DAN:${player.seat}:${state.version}`,
    chooserSeat: player.seat,
    targetSeat: player.seat,
    operation: "MOVE",
    cardId: "AN_DAN",
    cardName: "An Dân",
    effectType: "AN_DAN",
    options
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = player.seat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "AN_DAN_SELECT",
    casterSeat: player.seat,
    skillActivations: [{ name: "An Dân", seat: player.seat }],
    description: `🏘️ ${player.generalName} kích hoạt [An Dân], chọn 1 Cẩm Nang Trì Hoãn và người nhận mới.`
  });
  return { success: true, state };
}

function startXungVuongDiscardPrompt(state) {
  const pending = state.xungVuongDiscardQueue?.[0];
  if (!pending) {
    state.xungVuongDiscardQueue = null;
    resetWaitingState(state);
    return { success: true, state };
  }
  const target = state.players.find((player) => player.seat === pending.targetSeat);
  const options = [
    ...(target?.hand || []).map((card, index) => ({ token: `HAND:${index}`, zone: "HAND", label: "TRÊN TAY", card })),
    ...(target?.equipments || []).map((card) => ({ token: `EQUIPMENT:${card.id}`, zone: "EQUIPMENT", label: "TRANG BỊ", card }))
  ];
  if (!options.length) {
    state.xungVuongDiscardQueue.shift();
    return startXungVuongDiscardPrompt(state);
  }
  state.targetCardSelection = { selectionId: `XUNG_VUONG:${pending.targetSeat}:${state.version}`, chooserSeat: pending.targetSeat, ownerSeat: pending.ownerSeat, targetSeat: pending.targetSeat, operation: "DESTROY", effectType: "XUNG_VUONG_DISCARD", options };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = pending.targetSeat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, { type: "XUNG_VUONG_DISCARD_PROMPT", casterSeat: pending.ownerSeat, targetSeat: pending.targetSeat, skillActivations: [{ name: "Xưng Vương", seat: pending.ownerSeat }], description: `👑 ${state.players.find((player) => player.seat === pending.ownerSeat)?.generalName || "Dương Tam Kha"} yêu cầu ${target.generalName} tự bỏ 1 lá trên tay hoặc trang bị.` });
  return { success: true, state };
}

function startDanCauStealPrompt(state) {
  const pending = state.danCauStealPending;
  if (!pending) {
    resetWaitingState(state);
    return { success: true, state };
  }
  const target = state.players.find((player) => player.seat === pending.targetSeat);
  const owner = state.players.find((player) => player.seat === pending.ownerSeat);
  if (!target || !owner || pending.remaining <= 0) {
    state.danCauStealPending = null;
    resetWaitingState(state);
    return { success: true, state };
  }
  const options = [
    ...(target.hand || []).map((card, index) => ({ token: `HAND:${index}`, zone: "HAND", label: "TRÊN TAY", card: null })),
    ...(target.equipments || []).map((card) => ({ token: `EQUIPMENT:${card.id}`, zone: "EQUIPMENT", label: "TRANG BỊ", card })),
    ...(target.judgements || []).map((card) => ({ token: `JUDGEMENT:${card.id}`, zone: "JUDGEMENT", label: "TRÌ HOÃN", card }))
  ];
  if (!options.length) {
    state.danCauStealPending = null;
    resetWaitingState(state);
    recordAction(state, { type: "DAN_CAU_STEAL", casterSeat: owner.seat, targetSeat: target.seat, skillActivations: [{ name: "Dẫn Cầu", seat: owner.seat }], description: `🌉 ${owner.generalName} cướp ${pending.stolen.length} lá trong vùng chơi của ${target.generalName}.` });
    return { success: true, state };
  }
  state.targetCardSelection = {
    selectionId: `DAN_CAU:${owner.seat}:${target.seat}:${state.version}:${pending.remaining}`,
    chooserSeat: owner.seat,
    ownerSeat: owner.seat,
    targetSeat: target.seat,
    operation: "STEAL",
    effectType: "DAN_CAU_STEAL",
    cardName: "Dẫn Cầu",
    options,
    remainingCount: pending.remaining
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = owner.seat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, { type: "DAN_CAU_STEAL_PROMPT", casterSeat: owner.seat, targetSeat: target.seat, skillActivations: [{ name: "Dẫn Cầu", seat: owner.seat }], description: `🌉 ${owner.generalName} chọn lá thứ ${pending.stolen.length + 1} để cướp từ ${target.generalName}.` });
  return { success: true, state };
}

function completeTargetCardSelection(state, chooserSeat, targetCardId) {
  const selection = state.targetCardSelection;
  if (!selection || selection.chooserSeat !== chooserSeat) {
    return { error: "Không có lựa chọn bài mục tiêu đang chờ" };
  }

  if (selection.operation === "CHOOSE" && !selection.options.some(option => option.token === targetCardId)) return { error: "Lựa chọn không hợp lệ" };
  const token = targetCardId || selection.options[0]?.token;

  if (selection.effectType === "HOI_NGHI") {
    if (token === "DONE") finishHoiNghiOwner(state);
    else state.hoiNghiChosen.push(selection.options.find(option => option.token === token).targetSeat);
    return continueHoiNghi(state);
  }

  if (selection.effectType === "HICH_TUONG") {
    const pending = state.hichTuongPending;
    if (!pending || pending.seats[0] !== chooserSeat) return { error: "Không phải lượt góp Trảm" };
    if (token === "HICH_DONE") {
      pending.seats.shift();
    } else {
      const resolved = resolveTargetCardToken(state, selection, token);
      if (!resolved || resolved.target.seat !== chooserSeat || !isSlash(resolved.card)) return { error: "Chọn 1 lá Trảm trên tay để góp" };
      const card = resolved.target.hand.splice(resolved.index, 1)[0];
      discardCard(state, card);
      pending.total++;
      if (chooserSeat !== pending.casterSeat && card.subType !== CARD_SUBTYPES.ATTACK_NORMAL) pending.rewards[chooserSeat] = (pending.rewards[chooserSeat] || 0) + 1;
      recordAction(state, { type: "HICH_TUONG_DISCARD", casterSeat: chooserSeat, cardName: card.name,
        description: `⚔️ ${resolved.target.generalName} bỏ ${formatCardText(card)} góp [Hịch Tướng].` });
    }
    return startNextHichTuongPrompt(state);
  }

  if (selection.effectType === "THAI_BINH_EQUIP") {
    const owner = state.players.find(p => p.seat === chooserSeat);
    if (token !== "SKIP") {
      const index = state._discard.findIndex(card => `DISCARD:${card.id}` === token);
      if (index < 0) return { error: "Trang bị không còn trong xấp bỏ" };
      const equipment = state._discard.splice(index, 1)[0];
      const old = owner.equipments.findIndex(card => card.subType === equipment.subType);
      if (old >= 0) discardCard(state, owner.equipments.splice(old, 1)[0]);
      owner.equipments.push(equipment);
      state.discardCount = state._discard.length;
      recordAction(state, { type: "THAI_BINH_EQUIP", casterSeat: chooserSeat, cardId: equipment.id, skillActivations: [{ name: "Tu Lực", seat: chooserSeat }], description: `${owner.generalName} trang bị ${equipment.name} từ xấp bỏ.` });
    }
    state.targetCardSelection = null;
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    return finishTurnEndSkills(state, owner);
  }
  if (selection.effectType === "TRUC_THUYEN") {
    if (token !== "SKIP") {
      const selected = resolveTargetCardToken(state, selection, token);
      if (!selected || selected.option.zone !== "EQUIPMENT") return { error: "Trang bị không còn hợp lệ" };
      discardCard(state, selected.target.equipments.splice(selected.index, 1)[0]);
      recordAction(state, { type: "TRUC_THUYEN_DESTROY", casterSeat: chooserSeat, targetSeat: selection.targetSeat, cardId: selected.card.id, skillActivations: [{ name: "Trực Thuyền", seat: chooserSeat }], description: `Trực Thuyền phá ${selected.card.name} của ${selected.target.generalName}.` });
    }
    state.targetCardSelection = null;
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    return continueSlashDamageAfterUatKhi(state, selection.targetSeat, selection.finalDamage, chooserSeat);
  }

  if (selection.effectType === "DONG_HOA") {
    const pending = state.dongHoaPending;
    if (!pending || chooserSeat !== pending.targetSeat) return { error: "Đồng Hóa không còn hiệu lực" };
    if (token !== "SKIP") {
      const choice = resolveTargetCardToken(state, selection, token);
      const caster = state.players.find(player => player.seat === pending.casterSeat);
      if (!choice || !caster?.hand.length) return { error: "Không thể đổi hai lá bài" };
      const index = Math.floor(Math.random() * caster.hand.length);
      [choice.target.hand[choice.index], caster.hand[index]] = [caster.hand[index], choice.target.hand[choice.index]];
      drawCards(state, chooserSeat, 1);
      recordAction(state, { type: "DONG_HOA_TRIGGERED", casterSeat: chooserSeat, targetSeat: caster.seat, skillActivations: [{ name: "Đồng Hóa", seat: chooserSeat }], description: `${choice.target.generalName} đổi 1 lá với ${caster.generalName} và rút 1 lá.` });
    }
    state.dongHoaPending = null;
    state.targetCardSelection = null;
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    state.waitingReactionType = "NONE";
    return finishScrollEffect(state, pending.card, pending.casterSeat, pending.targetSeat, pending.payload);
  }

  if (selection.effectType === "BON_TOC" || selection.effectType === "BON_TOC_RETURN") {
    const resolved = resolveTargetCardToken(state, selection, token);
    if (!resolved || resolved.option.zone !== "HAND") return { error: "Lá bài Bổn Tộc không còn hợp lệ" };
    const caster = state.players.find(player => player.seat === chooserSeat);
    if (selection.effectType === "BON_TOC_RETURN") {
      const pending = state.bonTocPending;
      if (!pending || pending.casterSeat !== chooserSeat || resolved.target.seat !== chooserSeat) return { error: "Không phải lượt trả bài Bổn Tộc" };
      const recipient = state.players.find(player => player.seat === pending.recipientSeat);
      recipient.hand.push(caster.hand.splice(resolved.index, 1)[0]);
      return startBonTocReturn(state, chooserSeat, recipient.seat, pending.remaining - 1);
    }
    const stolen = resolved.target.hand.splice(resolved.index, 1)[0];
    caster.hand.push(stolen);
    recordAction(state, { type: "BON_TOC_TAKE", casterSeat: chooserSeat, targetSeat: resolved.target.seat,
      skillActivations: [{ name: "Bổn Tộc", seat: chooserSeat }],
      description: `👁️ ${caster.generalName} lấy 1 lá trên tay ${resolved.target.generalName} bằng [Bổn Tộc]${isPeach(stolen) ? " và phải trả 3 lá trên tay" : ""}.` });
    if (isPeach(stolen)) return startBonTocReturn(state, chooserSeat, resolved.target.seat);
    state.targetCardSelection = null;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (selection.effectType === "BAO_QUOC") {
    const pending = state.baoQuocPending;
    const option = selection.options.find(candidate => candidate.token === token);
    const target = state.players.find(player => player.seat === Number(option?.targetSeat));
    if (!pending || !isLivingPlayer(target)) return { error: "Bảo Quốc bắt buộc chọn 1 người còn sống" };
    for (const card of target.hand.splice(0)) discardCard(state, card, false);
    for (const card of target.equipments.splice(0)) discardCard(state, card);
    for (const card of target.judgements.splice(0)) discardCard(state, card);
    target.aoBaoCharges = 0;
    const healed = pending.ownerSeat === pending.victimSeat ? 0 : healPlayerHp(state, target, 1, pending.ownerSeat);
    if (healed) triggerKhuyenNong(state, target.seat);
    recordAction(state, { type: "BAO_QUOC_TRIGGERED", casterSeat: pending.ownerSeat, targetSeat: target.seat,
      skillActivations: [{ name: "Bảo Quốc", seat: pending.ownerSeat }],
      description: `🛡️ [Bảo Quốc] buộc ${target.generalName} bỏ toàn bộ bài trong vùng chơi${healed ? " và hồi 1 máu" : ""}.` });
    return resumeAfterBaoQuoc(state, pending);
  }

  if (selection.effectType === "AN_DAN") {
    if (state.turnStart?.seat !== chooserSeat) return { error: "An Dân không còn hiệu lực" };
    const option = selection.options?.find((candidate) => candidate.token === token);
    const [, rawSourceSeat, cardId, rawDestinationSeat] = String(token || "").split("|");
    const source = state.players.find((player) => player.seat === Number(rawSourceSeat));
    const destination = state.players.find((player) => player.seat === Number(rawDestinationSeat));
    const cardIndex = source?.judgements?.findIndex((card) => card.id === cardId) ?? -1;
    if (!option || !source || !destination || source.seat === destination.seat || cardIndex < 0
        || destination.judgements?.some((card) => card.subType === source.judgements[cardIndex].subType)
        || (source.judgements[cardIndex].subType === CARD_SUBTYPES.BAI_COC_BACH_DANG && heroHasSkill(destination, "THUY_CHIEN"))
        || (heroHasSkill(destination, "THIEN_CAM") && destination.hp <= 2)) {
      return { error: "Lựa chọn An Dân không còn hợp lệ" };
    }
    state.turnStart.skipDraw = true;
    const movedCard = source.judgements.splice(cardIndex, 1)[0];
    destination.judgements = destination.judgements || [];
    destination.judgements.push(movedCard);
    if (heroHasSkill(source, "GIAI_ACH")) {
      drawCards(state, source.seat, 1);
      recordAction(state, {
        type: "GIAI_ACH_DRAW",
        casterSeat: source.seat,
        skillActivations: [{ name: "Giải Ách", seat: source.seat }],
        description: `📜 <b>${source.generalName}</b> kích hoạt [Giải Ách], thoát khỏi cẩm nang trì hoãn và rút 1 lá bài!`
      });
    }
    const caster = state.players.find((player) => player.seat === chooserSeat);
    recordAction(state, {
      type: "AN_DAN_TRIGGERED",
      casterSeat: chooserSeat,
      targetSeat: destination.seat,
      cardId: movedCard.id,
      cardName: movedCard.name,
      skillActivations: [{ name: "An Dân", seat: chooserSeat }],
      description: `🏘️ ${caster?.generalName || "Phùng Hưng"} dùng [An Dân], chuyển [${movedCard.name}] từ ${source.generalName} sang ${destination.generalName} và bỏ qua rút bài.`
    });
    state.targetCardSelection = null;
    state.anDanDuelPending = { casterSeat: chooserSeat };
    state.phase = "AWAIT_AN_DAN_DUEL";
    state.waitingTargetSeat = chooserSeat;
    state.waitingReactionType = "AN_DAN_DUEL";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "AN_DAN_DUEL_PROMPT", casterSeat: chooserSeat, skillActivations: [{ name: "An Dân", seat: chooserSeat }], description: `🏘️ ${caster?.generalName || "Phùng Hưng"} có thể chọn 1 mục tiêu để xem như sử dụng [Huyết Chiến].` });
    return { success: true, state };
  }

  if (selection.effectType === "COT_KINH_DISCARD") {
    if (selection.targetSeat !== chooserSeat) return { error: "Người bị Cột Kinh chỉ được tự bỏ bài của mình" };
    const resolved = resolveTargetCardToken(state, selection, token);
    if (!resolved || resolved.option.zone !== "HAND") return { error: "Lá bài Cột Kinh không còn hợp lệ" };
    resolved.target.hand.splice(resolved.index, 1);
    discardCard(state, resolved.card);
    const owner = state.players.find((p) => p.seat === selection.ownerSeat);
    recordAction(state, {
      type: "COT_KINH_DISCARD",
      casterSeat: selection.ownerSeat,
      targetSeat: resolved.target.seat,
      cardId: resolved.card.id,
      cardName: resolved.card.name,
      skillActivations: [{ name: "Cột Kinh", seat: selection.ownerSeat }],
      card: cardSummary(resolved.card),
      cards: [cardSummary(resolved.card)],
      description: `🏛️ <b>${resolved.target.generalName}</b> đã bỏ [${formatCardText(resolved.card)}] theo hiệu ứng [Cột Kinh] của <b>${owner ? owner.generalName : 'Đinh Liễn'}</b>.`
    });
    const resumeType = selection.cotKinhResumeType;
    state.targetCardSelection = null;
    resetWaitingState(state, false);
    if (resumeType === "TURN_START") return continueTurnStart(state);
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (selection.effectType === "CO_LAU" && (token === "CO_LAU_DRAW" || token === "DRAW")) {
    drawCards(state, chooserSeat, 1);
    const caster = state.players.find((p) => p.seat === chooserSeat);
    recordAction(state, {
      type: "CO_LAU_DRAW",
      casterSeat: chooserSeat,
      targetSeat: selection.targetSeat,
      skillActivations: [{ name: "Cờ Lau", seat: chooserSeat }],
      description: `🎋 <b>${caster ? caster.generalName : 'Đinh Bộ Lĩnh'}</b> kích hoạt [Cờ Lau], chọn rút 1 lá bài.`
    });
    resetTargetCardSelection(state);
    checkGameOver(state);
    return { success: true, state };
  }

  if (selection.effectType === "XUNG_VUONG_DISCARD") {
    if (selection.targetSeat !== chooserSeat) return { error: "Người được Xưng Vương chỉ được tự bỏ bài của mình" };
    const resolved = resolveTargetCardToken(state, selection, token);
    if (!resolved) return { error: "Lá bài Xưng Vương không còn hợp lệ" };
    const cards = resolved.option.zone === "EQUIPMENT" ? resolved.target.equipments : resolved.target.hand;
    cards.splice(resolved.index, 1);
    discardCard(state, resolved.card);
    state.targetCardSelection = null;
    state.xungVuongDiscardQueue = (state.xungVuongDiscardQueue || []).slice(1);
    const pending = state.xungVuongPending;
    if (pending && pending.targets.length < 2) {
      const eligible = state.players.some((player) => isLivingPlayer(player) && player.seat !== pending.ownerSeat
        && !pending.targets.includes(player.seat) && ((player.hand || []).length + (player.equipments || []).length > 0));
      if (eligible) {
        state.phase = "AWAIT_XUNG_VUONG_TARGET";
        state.waitingTargetSeat = pending.ownerSeat;
        state.waitingReactionType = "XUNG_VUONG_TARGET";
        state.waitingTimer = 40;
        state.timerStartAt = Date.now();
        return { success: true, state };
      }
    }
    state.xungVuongPending = null;
    return startXungVuongDiscardPrompt(state);
  }

  if (selection.effectType === "DAN_CAU_STEAL") {
    if (selection.chooserSeat !== chooserSeat) return { error: "Chỉ Kiều Công Tiễn được chọn lá bị cướp" };
    const resolvedSteal = resolveTargetCardToken(state, selection, token);
    if (!resolvedSteal) return { error: "Lá bài Dẫn Cầu không còn hợp lệ" };
    const stolenCards = resolvedSteal.option.zone === "HAND" ? resolvedSteal.target.hand
      : resolvedSteal.option.zone === "EQUIPMENT" ? resolvedSteal.target.equipments
        : resolvedSteal.target.judgements;
    const stolen = stolenCards.splice(resolvedSteal.index, 1)[0];
    const owner = state.players.find((player) => player.seat === chooserSeat);
    const pending = state.danCauStealPending;
    owner.hand.push(stolen);
    pending.stolen.push(stolen);
    pending.remaining -= 1;
    state.targetCardSelection = null;
    if (pending.remaining > 0) return startDanCauStealPrompt(state);
    state.danCauStealPending = null;
    resetWaitingState(state);
    if (resolvedSteal.option.zone === "JUDGEMENT" && heroHasSkill(resolvedSteal.target, "GIAI_ACH")) {
      drawCards(state, resolvedSteal.target.seat, 1);
      recordAction(state, {
        type: "GIAI_ACH_DRAW",
        casterSeat: resolvedSteal.target.seat,
        skillActivations: [{ name: "Giải Ách", seat: resolvedSteal.target.seat }],
        description: `📜 <b>${resolvedSteal.target.generalName}</b> kích hoạt [Giải Ách], thoát khỏi cẩm nang trì hoãn và rút 1 lá bài!`
      });
    }
    recordAction(state, {
      type: "DAN_CAU_STEAL",
      casterSeat: owner.seat,
      targetSeat: resolvedSteal.target.seat,
      targetCardId: stolen.id,
      targetCardName: formatCardText(stolen),
      skillActivations: [{ name: "Dẫn Cầu", seat: owner.seat }],
      description: `🌉 ${owner.generalName} cướp ${pending.stolen.length} lá trong vùng chơi của ${resolvedSteal.target.generalName}.`
    });
    return { success: true, state };
  }

  if (selection.effectType === "VAN_SACH_KEEP") {
    if (selection.targetSeat !== chooserSeat) return { error: "Chỉ Tinh Thiều được chọn lá Văn Sách giữ lại" };
    const resolvedKeep = resolveTargetCardToken(state, selection, token);
    if (!resolvedKeep || resolvedKeep.option.zone !== "HAND" || resolvedKeep.target.seat !== chooserSeat) return { error: "Lá Văn Sách chọn bỏ không còn hợp lệ" };
    const caster = state.players.find((player) => player.seat === chooserSeat);
    const [discardedDrawn] = resolvedKeep.target.hand.splice(resolvedKeep.index, 1);
    discardCard(state, discardedDrawn);
    const keptCards = selection.options.map((option) => option.card).filter((card) => card && card.id !== discardedDrawn.id);
    recordAction(state, {
      type: "VAN_SACH_TRIGGERED",
      casterSeat: chooserSeat,
      cardId: discardedDrawn.id,
      cardName: discardedDrawn.name,
      keptCardIds: keptCards.map((card) => card.id),
      keptCardNames: keptCards.map((card) => card.name),
      skillActivations: [{ name: "Văn Sách", seat: chooserSeat }],
      choice: "DRAW",
      description: `📚 <b>${caster.generalName}</b> dùng [Văn Sách], giữ lại 2 lá tốt nhất và bỏ [${discardedDrawn.name}] trong 3 lá vừa rút.`
    });
    state.targetCardSelection = null;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (selection.effectType === "HOA_DAN") {
    const resolvedEquipment = resolveTargetCardToken(state, selection, token);
    if (!resolvedEquipment || resolvedEquipment.option.zone !== "EQUIPMENT" || !isLivingPlayer(resolvedEquipment.target) || !areTeammatesInState(state, chooserSeat, resolvedEquipment.target.seat)) return { error: "Trang bị Hóa Dân không còn hợp lệ" };
    const caster = state.players.find((player) => player.seat === chooserSeat);
    const [discardedEquipment] = resolvedEquipment.target.equipments.splice(resolvedEquipment.index, 1);
    discardCard(state, discardedEquipment, true);
    healPlayerHp(state, caster, 1);
    drawCards(state, chooserSeat, 3); // Hoa Dan buff 40/60
    triggerKhuyenNong(state, caster.seat);
    recordAction(state, {
      type: "HOA_DAN_TRIGGERED",
      casterSeat: chooserSeat,
      cardId: resolvedEquipment.card.id,
      cardName: resolvedEquipment.card.name,
      skillActivations: [{ name: "Hóa Dân", seat: chooserSeat }],
      description: `🌾 ${caster.generalName} dùng [Hóa Dân], bỏ [${resolvedEquipment.card.name}]${resolvedEquipment.target.seat === chooserSeat ? "" : ` của đồng minh ${resolvedEquipment.target.generalName}`}, hồi 1 Máu (${caster.hp}/${caster.maxHp}) và rút 3 lá bài.`
    });
    state.targetCardSelection = null;
    resetWaitingState(state);
    return handleEndTurn(state, chooserSeat);
  }

  const resolved = resolveTargetCardToken(state, selection, token);
  if (!resolved) return { error: "Lá bài mục tiêu không còn hợp lệ" };

  const { target, option, index, card } = resolved;
  const cards = option.zone === "HAND" ? target.hand
    : option.zone === "EQUIPMENT" ? target.equipments
      : target.judgements;
  cards.splice(index, 1);

  const caster = state.players.find((player) => player.seat === chooserSeat);
  if (selection.operation === "STEAL") {
    caster.hand.push(card);
  } else if (selection.operation === "RETURN") {
    target.hand.push(card);
  } else {
    discardCard(state, card, option.zone !== "HAND");

  }

  if (option.zone === "JUDGEMENT" && heroHasSkill(target, "GIAI_ACH")) {
    drawCards(state, target.seat, 1);
    recordAction(state, {
      type: "GIAI_ACH_DRAW",
      casterSeat: target.seat,
      skillActivations: [{ name: "Giải Ách", seat: target.seat }],
      description: `📜 <b>${target.generalName}</b> kích hoạt [Giải Ách], thoát khỏi cẩm nang trì hoãn và rút 1 lá bài!`
    });
  }

  const actionType = selection.effectType === "BINH_SAN" ? "BINH_SAN_DESTROY"
    : selection.effectType === "TRIEU_DANG" ? "TRIEU_DANG_DESTROY"
    : selection.effectType === "CO_LAU" ? "CO_LAU_DESTROY"
    : selection.effectType === "UU_THIEP" ? "UU_THIEP_STEAL"
    : selection.effectType === "THUONG_NGAU" ? "THUONG_NGAU_DESTROY"
    : selection.effectType === "DOAN_DAO" ? "DOAN_DAO_DESTROY"
    : selection.effectType === "BAT_NA" ? "BAT_NA_DESTROY"
    : selection.effectType === "TAU_VI" ? "TAU_VI_DISCARD_EQUIPMENT"
    : selection.effectType === "PHU_DE" ? "PHU_DE_RETURN_EQUIPMENT"
    : selection.effectType === "FLAWLESS_DEFENSE" ? "PLAY_FLAWLESS_DEFENSE"
    : selection.operation === "STEAL" ? "PLAY_SNATCH" : "PLAY_DISMANTLE";
  const actionVerb = selection.operation === "STEAL" ? "cướp" : selection.operation === "RETURN" ? "đưa về tay" : "phá hủy";
  const publicTargetName = option.zone === "HAND" ? "lá úp trên tay" : formatCardText(card);
  let desc = `${selection.operation === "STEAL" ? "🌾" : "🏚️"} <b>${caster ? caster.generalName : 'Người chơi'}</b> dùng [${selection.cardName}] ${actionVerb} [${publicTargetName}] của <b>${target.generalName}</b>!`;
  if (selection.effectType === "TRIEU_DANG") {
    desc = `🌊 <b>${caster ? caster.generalName : 'Người chơi'}</b> dùng kỹ năng <b>Triều Dâng</b> phá hủy trang bị [${publicTargetName}] của <b>${target.generalName}</b>!`;
  }
  if (selection.effectType === "BINH_SAN") {
    desc = `🪨 <b>${caster ? caster.generalName : 'Người chơi'}</b> dùng [Bình Sạn] phá hủy [${publicTargetName}] của <b>${target.generalName}</b>!`;
  }
  if (selection.effectType === "CO_LAU") {
    desc = `🎋 <b>${caster ? caster.generalName : 'Đinh Bộ Lĩnh'}</b> kích hoạt [Cờ Lau], phá hủy trang bị [${publicTargetName}] của <b>${target.generalName}</b>!`;
  }
  if (selection.effectType === "UU_THIEP") {
    desc = `🐎 <b>${caster ? caster.generalName : 'Lã Đường'}</b> kích hoạt [Ưu Thiếp], cướp [${publicTargetName}] của <b>${target.generalName}</b> trước khi Trảm!`;
  }
  if (selection.effectType === "BAT_NA") {
    desc = `🎭 <b>${caster ? caster.generalName : 'Vũ Thị Thục'}</b> kích hoạt [Bát Nạ], hủy [${publicTargetName}] của <b>${target.generalName}</b> trước khi Trảm!`;
  }
  const skillActs = selection.effectType === "BINH_SAN" ? [{ name: "Bình Sạn", seat: chooserSeat }]
    : selection.effectType === "CO_LAU" ? [{ name: "Cờ Lau", seat: chooserSeat }]
    : selection.effectType === "UU_THIEP" ? [{ name: "Ưu Thiếp", seat: chooserSeat }]
    : selection.effectType === "BAT_NA" ? [{ name: "Bát Nạ", seat: chooserSeat }]
    : [];
  recordAction(state, {
    type: actionType,
    casterSeat: chooserSeat,
    targetSeat: target.seat,
    cardId: selection.cardId,
    cardName: selection.cardName,
    selectionId: selection.selectionId || "",
    targetCardId: option.zone === "HAND" ? null : card.id,
    targetCardName: publicTargetName,
    targetCardZone: option.zone,
    targetCard: option.zone === "HAND" ? null : cardSummary(card),
    skillActivations: skillActs,
    description: desc
  });
  const remainingCount = Math.max(0, Number(selection.remainingCount) - 1);
  if (selection.effectType === "DOAN_DAO" && remainingCount > 0) {
    return startTargetCardSelection(state, { id: selection.cardId, name: selection.cardName, subType: CARD_SUBTYPES.DISMANTLE }, chooserSeat, target.seat, {
      allowDelayed: false,
      includeHand: true,
      operation: "DESTROY",
      effectType: "DOAN_DAO",
      remainingCount
    });
  }
  if (selection.effectType === "TAU_VI") {
    drawCards(state, chooserSeat, 2);
  }
  if (selection.effectType === "BINH_SAN") {
    drawCards(state, chooserSeat, 1);
    recordAction(state, {
      type: "BINH_SAN_DRAW",
      casterSeat: chooserSeat,
      targetSeat: target.seat,
      cardId: selection.cardId,
      cardName: selection.cardName,
      skillActivations: [{ name: "Bình Sạn", seat: chooserSeat }],
      description: `🪨 <b>${caster?.generalName || "Người chơi"}</b> kích hoạt [Bình Sạn], sau đó rút 1 lá bài!`
    });
  }
  if (selection.effectType === "PHU_DE") {
    drawCards(state, chooserSeat, 1);
    recordAction(state, {
      type: "PHU_DE_DRAW",
      casterSeat: chooserSeat,
      targetSeat: target.seat,
      cardId: selection.cardId,
      cardName: selection.cardName,
      description: `📜 <b>${caster?.generalName || "Người chơi"}</b> dùng [Phủ Để Trừu Tân], đưa trang bị về tay ${target.generalName} và rút 1 lá.`
    });
  }
  if (selection.effectType === "BAT_NA" && selection.batNaSlash) {
    const { slash, casterSeat, targetSeat: batNaTargetSeat, options: slashOptions } = selection.batNaSlash;
    return resumePendingSlash(state, slash, casterSeat, batNaTargetSeat, slashOptions);
  }
  if (selection.effectType === "UU_THIEP" && selection.uuThiepSlash) {
    const { slashCard, casterSeat, targetSeat: uuThiepTargetSeat, options: slashOptions } = selection.uuThiepSlash;
    return resumePendingSlash(state, slashCard, casterSeat, uuThiepTargetSeat, slashOptions);
  }
  if (state.tranPhapSecondTarget && state.tranPhapSecondTarget.cardId === selection.cardId
      && state.tranPhapSecondTarget.casterSeat === chooserSeat) {
    const secondSeat = state.tranPhapSecondTarget.secondSeat;
    state.tranPhapSecondTarget = null;
    const second = state.players.find((player) => player.seat === secondSeat);
    if (isLivingPlayer(second)) {
      return startTargetCardSelection(state,
        { id: selection.cardId, name: selection.cardName, subType: CARD_SUBTYPES.DISMANTLE },
        chooserSeat, secondSeat, { allowDelayed: true, includeHand: true, operation: "DESTROY" });
    }
  }
  resetTargetCardSelection(state);
  checkGameOver(state);
  return { success: true, state };
}

function cardSummary(card) {
  if (!card) return null;
  const normalized = normalizeCardRank(card);
  return {
    id: normalized.id,
    ...(card.waterWeaponConvert ? { waterWeaponConvert:true } : {}),
    name: getCardName(normalized),
    suit: normalized.suit,
    rank: normalized.rank,
    category: normalized.category,
    subType: normalized.subType,
    desc: normalized.desc || ""
  };
}

// Network snapshots may contain legacy card objects from persisted rooms. Keep
// every nested client-visible rank on the current 0..10 scale, including judge
// cards and fields carried by older action payloads.
function normalizeClientRanks(value) {
  if (Array.isArray(value)) {
    value.forEach(normalizeClientRanks);
    return value;
  }
  if (!value || typeof value !== "object") return value;
  for (const [key, child] of Object.entries(value)) {
    if (key === "rank") {
      value[key] = normalizeCardRank({ rank: child }).rank;
    } else {
      normalizeClientRanks(child);
    }
  }
  return value;
}

function finishHichSelection(state, reason = "") {
  const selection = state.hichSelection;
  const names = [];
  for (const seat of [selection?.casterSeat, selection?.targetSeat]) {
    const player = state.players.find((candidate) => candidate.seat === seat);
    if (player && isSucSoiActive(player)) names.push(player.generalName);
  }
  state.hichSelection = null;
  resetWaitingState(state);
  recordAction(state, {
    type: "HICH_TUONG_SI_COMPLETE",
    casterSeat: selection?.casterSeat || 0,
    targetSeat: selection?.targetSeat || 0,
    cardId: selection?.cardId || "",
    cardName: selection?.cardName || "Hịch Tướng Sĩ",
    description: `📣 Hịch Tướng Sĩ kết thúc${reason ? `: ${reason}` : "."} ${names.length ? `${names.join(", ")} nhận Sục Sôi.` : "Không ai bỏ bài để nhận Sục Sôi."}`
  });
  return { success: true, state };
}

function beginThuyTrieuRutTransfer(state, selection) {
  const giver = state.players.find((player) => player.seat === selection?.giverSeat);
  const receiver = state.players.find((player) => player.seat === selection?.receiverSeat);

  if (state.status === "FINISHED" || !isLivingPlayer(giver) || !isLivingPlayer(receiver) || !giver.hand.length) {
    state.thuyTrieuRutSelection = null;
    if (state.status !== "FINISHED") resetWaitingState(state);
    recordAction(state, {
      type: "THUY_TRIEU_RUT_TRANSFER_SKIPPED",
      casterSeat: selection?.casterSeat || 0,
      targetSeat: selection?.targetSeat || 0,
      cardId: selection?.cardId || "",
      cardName: selection?.cardName || "Thủy Triều Rút",
      description: "🌊 Thủy Triều Rút không thể chuyển bài vì một người chơi không còn đủ điều kiện."
    });
    return { success: true, state };
  }

  state.phase = "AWAIT_THUY_TRIEU_RUT_GIVE";
  state.waitingTargetSeat = giver.seat;
  state.waitingReactionType = "THUY_TRIEU_RUT_GIVE";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  state.activeCard = {
    cardId: selection.cardId,
    cardName: selection.cardName,
    casterSeat: selection.casterSeat,
    targetSeat: selection.targetSeat,
    giverSeat: giver.seat,
    receiverSeat: receiver.seat
  };
  recordAction(state, {
    type: "THUY_TRIEU_RUT_PROMPT_GIVE",
    casterSeat: selection.casterSeat,
    targetSeat: selection.targetSeat,
    cardId: selection.cardId,
    cardName: selection.cardName,
    giverSeat: giver.seat,
    receiverSeat: receiver.seat,
      description: `🌊 <b>${giver.generalName}</b> phải chọn 1 lá trên tay đưa cho <b>${receiver.generalName}</b>. Nếu lá đưa không phải Bài Cơ Bản, người ít bài hơn sau chuyển chịu 1 sát thương Thủy. (40s).`
  });
  return { success: true, state };
}

/**
 * Thực thi hiệu ứng cẩm nang sau khi chuỗi Diệu Kế kết thúc và không bị hóa giải
 */
export function executeCardEffect(state, card, casterSeat, targetSeat = 0, payload = {}) {
  return withCamLac(state, () => {
    if(!state.tableCards?.some(e=>e.pending&&e.card.id===card.id))putTableCard(state,card,casterSeat,cardTableTargets(state,card,casterSeat,targetSeat));
    return executeCardEffectWithSkills(state, card, casterSeat, targetSeat, payload);
  });
}

function executeCardEffectWithSkills(state, card, casterSeat, targetSeat = 0, payload = {}) {
  const caster = state.players.find(x => x.seat === casterSeat);
  const target = state.players.find(x => x.seat === targetSeat);

  const isScroll = card.category === CARD_CATEGORIES.INSTANT_SCROLL || card.category === CARD_CATEGORIES.DELAYED_SCROLL;
  if (!payload?._hanLamResolved && isScroll && !card.recast && !card.isReplay && heroHasSkill(caster, "VAN_SACH")) {
    if (!caster.usedSkills) caster.usedSkills = {};
    caster.usedSkills.CamNangUsedThisTurn = (caster.usedSkills.CamNangUsedThisTurn || 0) + 1;
    caster.usedSkills.VanSachLastScroll = {
      card: { ...card },
      targetSeat: targetSeat || 0,
      payload: { ...(payload || {}) }
    };
    if ([1, 3].includes(caster.usedSkills.CamNangUsedThisTurn)) caster.usedSkills.VanSachPending = true; // Van Sach buff 40/60
  }
  if (!payload?._hanLamResolved && isScroll && !card.recast && heroHasSkill(caster, "HAN_LAM")) {
    ensureDrawPile(state);
    const topCard = state._deck[state._deck.length - 1];
    if (topCard) {
      state.pendingHanLam = { casterSeat, targetSeat, card: { ...card }, payload: { ...payload } };
      state.phase = "AWAIT_HAN_LAM";
      state.waitingTargetSeat = casterSeat;
      state.waitingReactionType = "HAN_LAM";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      recordAction(state, {
        type: "HAN_LAM_PROMPT",
        casterSeat,
        skillActivations: [{ name: "Hán Lâm", seat: casterSeat }],
        revealedCard: cardSummary(topCard),
        description: `📖 ${caster.generalName} kích hoạt [Hán Lâm], xem lá trên cùng xấp rút và chọn giữ lại hoặc đặt xuống đáy.`
      });
      return { success: true, state };
    }
  }

  if (!payload?._thuPhucResolved && isScroll && !card.recast && heroHasSkill(caster, "THU_PHUC")) {
    const thuPhucUses = caster.thuPhucCountThisTurn || 0;
    if (thuPhucUses < 2) {
      const thuPhucCandidates = state.players.filter(p => isLivingPlayer(p) && p.seat !== casterSeat && p.hp >= caster.hp && (p.hand || []).length > 0);
      if (thuPhucCandidates.length > 0) {
        state.pendingThuPhuc = { casterSeat, targetSeat, card: { ...card }, payload: { ...payload } };
        state.phase = "AWAIT_THU_PHUC";
        state.waitingTargetSeat = casterSeat;
        state.waitingReactionType = "THU_PHUC";
        state.waitingTimer = 40;
        state.timerStartAt = Date.now();
        recordAction(state, {
          type: "THU_PHUC_PROMPT",
          casterSeat,
          candidateSeats: thuPhucCandidates.map(c => c.seat),
          skillActivations: [{ name: "Thu Phục", seat: casterSeat }],
          description: `👑 ${caster.generalName} có thể kích hoạt [Thu Phục] (${thuPhucUses + 1}/2), chỉ định 1 người có số Máu không ít hơn bạn đưa 1 lá ngẫu nhiên trên tay.`
        });
        return { success: true, state };
      }
    }
  }

  if ([CARD_SUBTYPES.BLOOD_BATTLE, CARD_SUBTYPES.DUEL, CARD_SUBTYPES.SNATCH].includes(card.subType)
      && isLivingPlayer(target) && heroHasSkill(target, "DONG_HOA") && target.hand.length && caster?.hand.length) {
    state.dongHoaPending = { card, casterSeat, targetSeat, payload };
    const options = target.hand.map((ownCard, index) => ({ token: `HAND:${index}`, zone: "HAND", card: ownCard, label: "Đổi lá này" }));
    options.push({ token: "SKIP", zone: "CHOICE", label: "Bỏ qua" });
    return setSkillSelection(state, targetSeat, targetSeat, "DONG_HOA", options);
  }
  return finishScrollEffect(state, card, casterSeat, targetSeat, payload);
}

function finishScrollEffect(state, card, casterSeat, targetSeat, payload) {
  const caster = state.players.find(player => player.seat === casterSeat);
  const target = state.players.find(player => player.seat === targetSeat);
  const isScroll = card.category === CARD_CATEGORIES.INSTANT_SCROLL || card.category === CARD_CATEGORIES.DELAYED_SCROLL;

  if (card.subType === CARD_SUBTYPES.KHO_NHUC_KE) {
    discardCard(state, card);
    const damageResult = applyDamageToPlayer(state, casterSeat, 1, "Khổ Nhục Kế");
    recordAction(state, {
      type: "PLAY_KHO_NHUC_KE",
      casterSeat,
      cardId: card.id,
      cardName: card.name,
      description: `🩸 ${caster.generalName} dùng [Khổ Nhục Kế], nhận 1 sát thương rồi rút 3 lá.`
    });
    if (damageResult.enteredNearDeath) {
      state.pendingAfterNearDeath = { type: "KHO_NHUC_KE", casterSeat };
      return { success: true, state };
    }
    if (["AWAIT_UAT_KHI", "AWAIT_NGHIA_TU", "AWAIT_DOAN_MENH"].includes(state.phase)) {
      state.pendingAfterUatKhi = { type: "KHO_NHUC_KE", casterSeat };
      return { success: true, state };
    }
    drawCards(state, casterSeat, 3);
    if (continueLienChau(state)) return;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (card.subType === CARD_SUBTYPES.TAU_VI_THUONG_SACH) {
    discardCard(state, card);
    return startTargetCardSelection(state, card, casterSeat, casterSeat, {
      allowDelayed: false,
      includeHand: true,
      handEquipmentOnly: true,
      operation: "DESTROY",
      effectType: "TAU_VI"
    });
  }

  if (card.subType === CARD_SUBTYPES.PHU_DE_TRUU_TAN) {
    discardCard(state, card);
    return startTargetCardSelection(state, card, casterSeat, targetSeat, {
      allowDelayed: false,
      includeHand: false,
      operation: "RETURN",
      effectType: "PHU_DE"
    });
  }

  // 0. XÍCH TÂM TỎA (Iron Chain - Hỗ trợ chọn tối đa 2 mục tiêu)
  if (card.subType === CARD_SUBTYPES.IRON_CHAIN) {
    const ironChainTargets = collectIronChainTargets(state, card, targetSeat, payload);
    if (ironChainTargets.error) return ironChainTargets;
    const seatsToChain = ironChainTargets.seats;

    discardCard(state, card);
    if ((ironChainTargets.recast || card.recast === true) && !card.isReplay) {
      const drawn = drawCards(state, casterSeat, 1);
      resetWaitingState(state);
      recordAction(state, {
        type: "RECAST_IRON_CHAIN",
        casterSeat,
        cardId: card.id,
        cardName: card.name,
        description: `⛓️ <b>${caster ? caster.generalName : "Người chơi"}</b> đổi [Xích Tâm Tỏa] để rút 1 lá bài.`,
        drawnCount: drawn.length
      });
      refreshLastDelta(state);
      return { success: true, state };
    }
    const changedDescs = [];
    for (const s of seatsToChain) {
      const p = state.players.find(x => x.seat === s);
      if (p && p.hp > 0) {
        p.isChained = !p.isChained;
        changedDescs.push(`<b>${p.generalName}</b> (${p.isChained ? "⛓️ Trói" : "🔓 Gỡ"})`);
      }
    }
    resetWaitingState(state);
    recordAction(state, {
      type: "PLAY_IRON_CHAIN",
      casterSeat,
      targetSeats: seatsToChain,
      cardId: card.id,
      cardName: card.name,
      description: `⛓️ <b>${caster ? caster.generalName : 'Người chơi'}</b> dùng [Xích Tâm Tỏa] lên ${changedDescs.join(", ")}!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  // 1. THỦY TRIỀU RÚT: mục tiêu đưa người dùng 1 lá; lá không cơ bản mới so bài và gây sát thương Thủy.
  if (card.subType === CARD_SUBTYPES.THUY_TRIEU_RUT) {
    if (!caster || !target || !target.hand.length) {
      resetWaitingState(state);
      discardCard(state, card);
      return { error: "Mục tiêu Thủy Triều Rút phải có ít nhất 1 lá trên tay" };
    }
    discardCard(state, card);

    const selection = {
      cardId: card.id,
      cardName: card.name,
      casterSeat,
      targetSeat,
      giverSeat: target.seat,
      receiverSeat: caster.seat
    };
    state.thuyTrieuRutSelection = selection;
    state.activeCard = { ...selection };
    recordAction(state, {
      type: "PLAY_THUY_TRIEU_RUT",
      casterSeat,
      targetSeat,
      cardId: card.id,
      cardName: card.name,
      giverSeat: target.seat,
      receiverSeat: caster.seat,
      description: `🌊 ${caster.generalName} dùng Thủy Triều Rút. ${target.generalName} phải đưa 1 lá cho ${caster.generalName}; chỉ khi lá đó không phải Bài Cơ Bản mới so số bài và gây sát thương Thủy.`
    });
    return beginThuyTrieuRutTransfer(state, selection);
  }

  // 1.1. MỞ YẾN TIỆC
  if (card.subType === CARD_SUBTYPES.MO_YEN_TIEC) {
    discardCard(state, card);
    const healed = [];
    for (const player of state.players) {
      if (isLivingPlayer(player) && healPlayerHp(state, player, 1, casterSeat) > 0) {
        healed.push(player.generalName);
      }
    }
    resetWaitingState(state);
    recordAction(state, {
      type: "PLAY_MO_YEN_TIEC",
      casterSeat,
      cardId: card.id,
      cardName: card.name,
      description: `🍽️ ${caster.generalName} mở Yến Tiệc. ${healed.length ? healed.join(", ") + " được hồi 1 Máu." : "Không ai cần hồi Máu."}`
    });
    return { success: true, state };
  }

  // 1.2. HỊCH TƯỚNG SĨ
  if (card.subType === CARD_SUBTYPES.HICH_TUONG_SI && card.recast === true && !card.isReplay) {
    discardCard(state, card);
    const drawn = drawCards(state, casterSeat, 1);
    resetWaitingState(state);
    recordAction(state, {
      type: "RECAST_HICH_TUONG_SI",
      casterSeat,
      cardId: card.id,
      cardName: card.name,
      drawnCount: drawn.length,
      description: `📣 ${caster ? caster.generalName : "Người chơi"} đổi [Hịch Tướng Sĩ] để rút 1 lá bài khác.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }
  if (card.subType === CARD_SUBTYPES.HICH_TUONG_SI) {
    const hichTarget = collectHichTarget(state, casterSeat, targetSeat, card, payload);
    if (hichTarget.error) {
      discardCard(state, card);
      resetWaitingState(state);
      return hichTarget;
    }
    discardCard(state, card);
    targetSeat = hichTarget.targetSeat;
    state.hichSelection = {
      cardId: card.id,
      cardName: card.name,
      casterSeat,
      targetSeat,
      casterDiscarded: false,
      targetDiscarded: false
    };
    state.phase = "AWAIT_HICH_CASTER_DISCARD";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "HICH_DISCARD";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = {
      cardId: card.id,
      cardName: card.name,
      casterSeat,
      targetSeat,
      duelRequiredSlashes: getDuelRequiredSlashCount(state, targetSeat),
      duelSlashesUsed: 0
    };
    recordAction(state, {
      type: "HICH_TUONG_SI_PROMPT",
      casterSeat,
      targetSeat,
      cardId: card.id,
      cardName: card.name,
      description: `📣 ${caster.generalName} phát Hịch Tướng Sĩ. ${caster.generalName} chọn 1 lá trên tay để bỏ và nhận Sục Sôi; sau đó hỏi Ghế ${targetSeat}.`
    });
    return { success: true, state };
  }

  // 1.3. MƯỢN GƯƠM DIỆT ĐỊCH: ép chủ vũ khí đánh mục tiêu khác.
  if (card.subType === CARD_SUBTYPES.MUON_GUOM_DIET_DICH) {
    const borrowValidation = validateBorrowSwordTargets(state, targetSeat, card.targetSeat2);
    if (borrowValidation.error) {
      discardCard(state, card);
      resetWaitingState(state);
      return borrowValidation;
    }
    const weaponOwner = borrowValidation.weaponOwner;
    const weapon = borrowValidation.weapon;
    const forcedTargetSeat = borrowValidation.forcedTargetSeat;
    discardCard(state, card);
    state.phase = "AWAIT_BORROW_SWORD";
    state.waitingTargetSeat = targetSeat;
    state.waitingReactionType = "SLASH";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = { cardId: card.id, cardName: card.name, casterSeat, targetSeat, forcedTargetSeat, weaponId: weapon.id };
    recordAction(state, {
      type: "PLAY_MUON_GUOM_DIET_DICH",
      casterSeat,
      targetSeat,
      targetSeat2: forcedTargetSeat,
      cardId: card.id,
      cardName: card.name,
      description: `🗡️ ${caster.generalName} buộc ${weaponOwner.generalName} dùng vũ khí đánh Ghế ${forcedTargetSeat}. Không đánh sẽ mất vũ khí.`
    });
    return { success: true, state };
  }

  // 2. DỤNG BINH NHƯ THẦN (Ex Nihilo)
  if (card.subType === CARD_SUBTYPES.EX_NIHILO) {
    if (heroHasSkill(caster, "BACH_DANG_PHU")) {
      const drawnBdp = drawCards(state, casterSeat, 3);
      discardCard(state, card);
      recordAction(state, { type: "BACH_DANG_PHU_DRAW", casterSeat, cardsDrawn: drawnBdp.length,
        skillActivations: [{ name: "Bạch Đằng Phú", seat: casterSeat }],
        description: `🌊 <b>${caster.generalName}</b> kích hoạt [Bạch Đằng Phú], dùng Dụng Binh Như Thần rút 3 lá!` });
      resetWaitingState(state);
      return { success: true, state };
    }
    discardCard(state, card);
    const drawn = drawCards(state, casterSeat, 2);
    resetWaitingState(state);
    recordAction(state, {
      type: "PLAY_EX_NIHILO",
      casterSeat,
      cardId: card.id,
      cardName: card.name,
      description: `📜 <b>${caster ? caster.generalName : 'Người chơi'}</b> dùng ${formatCardText(card)} rút thêm 2 lá bài vào tay!`
    });
    return { success: true, state };
  }

  // 2. MỞ KHO CỨU TẾ (Harvest)
  if (card.subType === CARD_SUBTYPES.HARVEST) {
    discardCard(state, card);
    return startHarvestEffect(state, casterSeat, card);
  }

    // 3. DIỆN RỘNG (Mưa Tên / Giặc Tới)
    if (card.subType === CARD_SUBTYPES.ARROW_RAIN || card.subType === CARD_SUBTYPES.BARBARIAN_INVASION) {
    discardCard(state, card);
    const reqType = (card.subType === CARD_SUBTYPES.ARROW_RAIN) ? "DODGE" : "SLASH";
    const reqName = (card.subType === CARD_SUBTYPES.ARROW_RAIN) ? "Đỡ" : "Trảm";
    const victims = [];
    for (const nextSeat of getSeatsAfter(state, casterSeat)) {
      if (nextSeat === casterSeat) continue;
      const v = state.players.find(x => x.seat === nextSeat);
      if (v && v.hp > 0) victims.push(nextSeat);
    }

    if (victims.length > 0) {
      state.aoeVictimsQueue = victims;
      if (heroHasSkill(caster, "TIEP_LO") && String(card.name || "").includes("Giặc")) {
        const skipped = [...victims.filter((seat) => areTeammatesInState(state, casterSeat, seat)),
          ...victims.filter((seat) => !areTeammatesInState(state, casterSeat, seat))].slice(0, 2);
        state.aoeVictimsQueue = victims.filter((seat) => !skipped.includes(seat));
        if (skipped.length) recordAction(state, { type: "TIEP_LO_SKIP", casterSeat, skillActivations: [{ name: "Tiệp Lộ", seat: casterSeat }],
          description: `🛤️ <b>${caster.generalName}</b> kích hoạt [Tiệp Lộ], ${skipped.length} người không chịu ảnh hưởng Giặc Tới.` });
      }
      state.activeCard = { cardId: card.id, cardName: card.name, casterSeat, reqType, reqName };
      beginNextAoeVictim(state);
      const firstVictim = state.waitingTargetSeat || victims[0];
      recordAction(state, {
        type: "PLAY_AOE",
        casterSeat,
        targetSeat: firstVictim,
        cardId: card.id,
        cardName: card.name,
        description: `🏹 <b>${caster ? caster.generalName : 'Người chơi'}</b> thi triển ${formatCardText(card)}! Đang kiểm tra <b>Ghế ${firstVictim}</b> (cần [${reqName}] - 40s)...`
      });
    } else {
      resetWaitingState(state);
    }
    return { success: true, state };
  }

  // 4. THÁCH ĐẤU (Duel)
  if (card.subType === CARD_SUBTYPES.DUEL) {
    discardCard(state, card);
    state.phase = "AWAIT_DUEL";
    state.duelCasterSeat = casterSeat;
    state.duelTargetSeat = targetSeat;
    state.waitingTargetSeat = targetSeat;
    state.waitingReactionType = "SLASH";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = {
      cardId: card.id,
      cardName: card.name,
      casterSeat,
      targetSeat,
      duelRequiredSlashes: getDuelRequiredSlashCount(state, targetSeat),
      duelSlashesUsed: 0
    };
    const phucHoSeat = [casterSeat, targetSeat]
      .find((seat) => heroHasSkill(state.players.find((player) => player.seat === seat), "PHUC_HO"));
    recordAction(state, {
      type: "PLAY_DUEL",
      casterSeat,
      targetSeat,
      cardId: card.id,
      cardName: card.name,
      skillActivations: phucHoSeat ? [{ name: "Phục Hổ", seat: phucHoSeat }] : [],
      description: `⚔️ <b>${caster ? caster.generalName : 'Người chơi'}</b> phát động ${formatCardText(card)} nhắm vào <b>${target ? target.generalName : 'đối thủ'}</b>! (Có 40s để đáp trả Trảm)`
    });
    return { success: true, state };
  }

  // 5. CÁC LÁ CẨM NANG TRÌ HOÃN (Đại Hồng Thủy / Cắt Đường Lương / Trầm Ảo Sa Bẫy)
  if (card.category === CARD_CATEGORIES.DELAYED_SCROLL || card.subType === CARD_SUBTYPES.DAI_HONG_THUY || card.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE || card.subType === CARD_SUBTYPES.ACEDIA || card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG) {
    const attachTarget = (card.subType === CARD_SUBTYPES.DAI_HONG_THUY) ? caster : target;
    if (attachTarget && heroHasSkill(attachTarget, "THIEN_CAM") && attachTarget.hp <= 2) {
      discardCard(state, card);
      recordAction(state, { type: "THIEN_CAM_BLOCKED", casterSeat, targetSeat: attachTarget.seat,
        skillActivations: [{ name: "Thiên Cảm", seat: attachTarget.seat }],
        description: `🌙 ${attachTarget.generalName} kích hoạt [Thiên Cảm], không thể bị đặt Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.` });
      resetWaitingState(state);
      return { success: true, state };
    }
    if (attachTarget) {
      const canGianPlayer = state.players.find(p => isLivingPlayer(p) && heroHasSkill(p, "CAN_GIAN") && (p.hand || []).some(c => cardColor(c.suit) === "RED"));
      if (canGianPlayer) {
        state.pendingCanGian = { card, casterSeat, targetSeat: attachTarget.seat };
        state.phase = "AWAIT_CAN_GIAN";
        state.waitingTargetSeat = canGianPlayer.seat;
        state.waitingReactionType = "CAN_GIAN";
        state.waitingTimer = 40;
        state.timerStartAt = Date.now();
        recordAction(state, {
          type: "AWAIT_CAN_GIAN",
          targetSeat: canGianPlayer.seat,
          cardId: card.id,
          cardName: card.name,
          description: `📜 Chờ <b>${canGianPlayer.generalName}</b> quyết định kích hoạt [Can Gián] đối với cẩm nang ${formatCardText(card)}!`
        });
        return { success: true, state };
      }
      if (card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG && heroHasSkill(attachTarget, "THUY_CHIEN")) {
        discardCard(state, card);
        recordAction(state, {
          type: "BAI_COC_BLOCKED_THUY_CHIEN",
          casterSeat,
          targetSeat: attachTarget.seat,
          skillActivations: [{ name: "Thủy Chiến", seat: attachTarget.seat }],
          description: `🛡️ <b>${attachTarget.generalName}</b> có kỹ năng [Thủy Chiến], miễn nhiễm hoàn toàn với Bãi Cọc Bạch Đằng!`
        });
        resetWaitingState(state);
        return { success: true, state };
      }
      if (card.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE && caster && heroHasSkill(caster, "DOAT_LUONG")) {
        drawCards(state, caster.seat, 2);
        recordAction(state, {
          type: "DOAT_LUONG_DRAW",
          casterSeat: caster.seat,
          skillActivations: [{ name: "Đoạt Lương", seat: caster.seat }],
          description: `🌾 <b>${caster.generalName}</b> kích hoạt [Đoạt Lương], gài Cắt Đường Lương thành công và rút 2 lá bài!`
        });
      }
      if (!attachTarget.judgements) attachTarget.judgements = [];
      card.attachedBySeat = casterSeat;
      if (card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG) card.baiCocJudgementCount = 0;
      attachTarget.judgements.push(card);
      recordAction(state, {
        type: "DELAYED_SCROLL_ATTACHED",
        casterSeat,
        targetSeat: attachTarget.seat,
        cardId: card.id,
        cardName: card.name,
        description: `⚡ <b>${caster ? caster.generalName : 'Người chơi'}</b> đã gài cẩm nang trì hoãn ${formatCardText(card)} vào khu phán xét của <b>${attachTarget.generalName}</b>!`
      });
    }
    resetWaitingState(state);
    return { success: true, state };
  }

  // 6. CÁC LÁ CẨM NANG ĐƠN MỤC TIÊU (Vườn Không Nhà Trống, Đột Kích Trộm Lương...)
  if (card.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE) {
    discardCard(state, card);
    return startTargetCardSelection(state, card, casterSeat, targetSeat, {
      allowDelayed: true,
      operation: "DESTROY",
      effectType: "FLAWLESS_DEFENSE"
    });
  }
  discardCard(state, card);
  if (card.subType === CARD_SUBTYPES.DISMANTLE && heroHasSkill(state.players.find((p)=>p.seat===casterSeat), "BINH_DINH")) {
    const casterP = state.players.find((p)=>p.seat===casterSeat);
    const victim = state.players.find((p)=>p.seat===targetSeat);
    if (victim && (victim.hand || []).length > 0) {
      const worst = [...victim.hand].sort((a,b)=>aiCardKeepValue(victim,a,state)-aiCardKeepValue(victim,b,state))[0];
      discardCard(state, victim.hand.splice(victim.hand.findIndex((c)=>c.id===worst.id),1)[0]);
    }
    if (victim && (victim.equipments || []).length > 0) {
      const eq = [...victim.equipments].sort((a,b)=>aiEquipmentValue(victim,a)-aiEquipmentValue(victim,b))[0];
      discardCard(state, victim.equipments.splice(victim.equipments.findIndex((c)=>c.id===eq.id),1)[0]);
    }
    drawCards(state, casterSeat, 1);
    recordAction(state, { type: "BINH_DINH_TRIGGERED", casterSeat, targetSeat,
      skillActivations: [{ name: "Bình Định", seat: casterSeat }],
      description: `🏯 <b>${casterP.generalName}</b> kích hoạt [Bình Định]: ${victim?.generalName || "mục tiêu"} tự bỏ 1 lá tay và phá 1 trang bị (nếu có), ${casterP.generalName} rút 1 lá.` });
    resetWaitingState(state);
    return { success: true, state };
  }
  if (card.subType === CARD_SUBTYPES.DISMANTLE && heroHasSkill(caster, "TRAN_PHAP")) {
    const secondSeat = Number(card.targetSeat2 || payload?.targetSeat2
      || (Array.isArray(card.targetSeats) ? card.targetSeats.find((seat) => Number(seat) !== Number(targetSeat)) : 0)
      || (Array.isArray(payload?.targetSeats) ? payload.targetSeats.find((seat) => Number(seat) !== Number(targetSeat)) : 0)) || 0;
    const second = state.players.find((player) => player.seat === secondSeat);
    if (secondSeat && secondSeat !== Number(targetSeat) && isLivingPlayer(second)
        && ((second.hand || []).length + (second.equipments || []).length + (second.judgements || []).length) > 0) {
      state.tranPhapSecondTarget = { casterSeat, secondSeat, cardId: card.id, cardName: card.name };
      recordAction(state, {
        type: "TRAN_PHAP_TRIGGERED", casterSeat, targetSeat: secondSeat,
        skillActivations: [{ name: "Trận Pháp", seat: casterSeat }],
        description: `🏯 ${caster.generalName} kích hoạt [Trận Pháp], Vườn Không Nhà Trống chọn đồng thời 2 mục tiêu: ${target?.generalName || "mục tiêu 1"} và ${second.generalName}.`
      });
    }
  }
  return startTargetCardSelection(state, card, casterSeat, targetSeat, {
    allowDelayed: card.subType === CARD_SUBTYPES.SNATCH || card.subType === CARD_SUBTYPES.DISMANTLE || card.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE,
    includeHand: [CARD_SUBTYPES.SNATCH, CARD_SUBTYPES.DISMANTLE].includes(card.subType),
    title: card.subType === CARD_SUBTYPES.DISMANTLE ? `🌿 VƯỜN KHÔNG NHÀ TRỐNG: PHÁ HỦY BÀI CỦA ${state.players.find((player) => player.seat === targetSeat)?.generalName || "mục tiêu"}` : "",
    description: card.subType === CARD_SUBTYPES.DISMANTLE ? `💡 Hãy chọn 1 lá bài úp trên tay hoặc 1 trang bị đang mặc của ${state.players.find((player) => player.seat === targetSeat)?.generalName || "mục tiêu"}.` : ""
  });
}

function resolveSlashDamageAfterDefense(state, targetSeat) {
  const activeCard = state.activeCard || {};
  const target = state.players.find((player) => player.seat === targetSeat);
  if (!activeCard.thuMucResolved && !heroHasSkill(state.players.find(player => player.seat === activeCard.casterSeat), "QUY_NAM") && heroHasSkill(target, "THU_MUC") && target.hand?.some((card) => ["RED", "ORANGE"].includes(cardColor(card.suit)))) {
    state.phase = "AWAIT_THU_MUC";
    state.waitingTargetSeat = targetSeat;
    state.waitingReactionType = "THU_MUC";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "THU_MUC_PROMPT", casterSeat: targetSeat, targetSeat, skillActivations: [{ name: "Thủ Mục", seat: targetSeat }], description: `🛡️ ${target.generalName} có thể bỏ 1 lá bài Đỏ hoặc bài Cam kích hoạt [Thủ Mục], giảm 1 sát thương Trảm.` });
    return { success: true, state };
  }
  const rawDamage = Number(activeCard.damage);
  const damage = Number.isFinite(rawDamage) ? Math.max(0, rawDamage) : 1;
  let slashElement = activeCard.damageElement || "NORMAL";
  if (slashElement === "NORMAL" && (activeCard.subType === CARD_SUBTYPES.ATTACK_FIRE || String(activeCard.name || "").includes("Hỏa"))) slashElement = "FIRE";
  else if (slashElement === "NORMAL" && (activeCard.subType === CARD_SUBTYPES.ATTACK_WATER || String(activeCard.name || "").includes("Thủy"))) slashElement = "WATER";
  const damageResult = applyDamageToPlayer(state, targetSeat, damage, "đòn Trảm", slashElement, true);
  if (state.phase !== "PLAY") {
    state.pendingAfterUatKhi = {
      type: "SLASH_AFTER_DAMAGE",
      targetSeat,
      casterSeat: activeCard.casterSeat || state.turnSeat,
      finalDamage: damageResult?.finalDamage || 0
    };
    return { success: true, state };
  }
  return continueSlashDamageAfterUatKhi(state, targetSeat, damageResult?.finalDamage || 0, activeCard.casterSeat || state.turnSeat);
}

function triggerUuThiep(state, casterSeat, targetSeat, uuThiepSlash = null) {
  const caster = state.players.find((p) => p.seat === Number(casterSeat));
  const target = state.players.find((p) => p.seat === Number(targetSeat));
  if (!isLivingPlayer(caster) || !isLivingPlayer(target) || caster.seat === target.seat) return null;

  const targetOptions = buildTargetCardOptions(state, target.seat, true, true, false);
  if (targetOptions.length === 0) {
    recordAction(state, {
      type: "UU_THIEP_NO_CARDS",
      casterSeat: caster.seat,
      targetSeat: target.seat,
      description: `🐎 <b>${caster.generalName}</b> dùng Trảm, nhưng <b>${target.generalName}</b> không có bài để cướp theo [Ưu Thiếp].`
    });
    return null;
  }

  return startTargetCardSelection(state, {
    id: uuThiepSlash?.slashCard?.id || "UU_THIEP",
    name: "Ưu Thiếp",
    subType: CARD_SUBTYPES.SNATCH
  }, caster.seat, target.seat, {
    allowDelayed: true,
    includeHand: true,
    operation: "STEAL",
    effectType: "UU_THIEP",
    skillName: "Ưu Thiếp",
    uuThiepSlash,
    title: "🐎 [ƯU THIẾP] CHỌN 1 LÁ CỦA MỤC TIÊU ĐỂ CƯỚP",
    description: `🐎 [Ưu Thiếp] Có thể cướp 1 lá của ${target.generalName} trước khi Trảm có tác dụng`
  });
}

function triggerCoLau(state, casterSeat, targetSeat) {
  const caster = state.players.find((p) => p.seat === Number(casterSeat));
  const target = state.players.find((p) => p.seat === Number(targetSeat));
  if (!isLivingPlayer(caster) || caster.seat === Number(targetSeat)) return null;
  const victimEquipments = target?.equipments || [];
  if (victimEquipments.length === 0) {
    drawCards(state, caster.seat, 1);
    recordAction(state, {
      type: "CO_LAU_DRAW",
      casterSeat: caster.seat,
      targetSeat: Number(targetSeat),
      skillActivations: [{ name: "Cờ Lau", seat: caster.seat }],
      description: `🎋 <b>${caster.generalName}</b> kích hoạt [Cờ Lau], mục tiêu không có trang bị nên rút 1 lá bài.`
    });
    return null;
  }
  const equipOptions = victimEquipments.map((eq) => ({
    token: `EQUIPMENT:${eq.id}`,
    zone: "EQUIPMENT",
    label: "PHÁ TRANG BỊ",
    card: eq
  }));
  state.targetCardSelection = {
    selectionId: `CO_LAU:${caster.seat}:${target.seat}:${state.version}`,
    chooserSeat: caster.seat,
    targetSeat: target.seat,
    operation: "DESTROY",
    cardId: "CO_LAU",
    cardName: "Cờ Lau",
    options: [
      ...equipOptions,
      { token: "CO_LAU_DRAW", zone: "DRAW", label: "RÚT 1 LÁ", card: null }
    ],
    effectType: "CO_LAU",
    remainingCount: 1
  };
  state.phase = "AWAIT_TARGET_CARD";
  state.waitingTargetSeat = caster.seat;
  state.waitingReactionType = "TARGET_CARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "TARGET_CARD_PROMPT",
    casterSeat: caster.seat,
    targetSeat: target.seat,
    cardId: "CO_LAU",
    cardName: "Cờ Lau",
    skillActivations: [{ name: "Cờ Lau", seat: caster.seat }],
    description: `🎋 ${caster.generalName} kích hoạt [Cờ Lau]: chọn rút 1 lá bài HOẶC phá hủy 1 trang bị của ${target.generalName}.`
  });
  return { success: true, state };
}

function continueSlashDamageAfterUatKhi(state, targetSeat, finalDamage, fallbackCasterSeat) {
  const activeCard = state.activeCard || {};
  const casterSeat = fallbackCasterSeat ?? activeCard.casterSeat ?? state.turnSeat;
  const caster = state.players.find((player) => player.seat === Number(casterSeat));
  const target = state.players.find((player) => player.seat === Number(targetSeat));
  if (finalDamage > 0 && isLivingPlayer(caster) && heroHasSkill(caster, "COC_NGAM")
      && (activeCard.cocNgamConvert || activeCard.subType === CARD_SUBTYPES.ATTACK_WATER || activeCard.damageElement === "WATER")
      && !activeCard.cocNgamDrawResolved) {
    activeCard.cocNgamDrawResolved = true;
    drawCards(state, caster.seat, 1);
    recordAction(state, {
      type: "COC_NGAM_DRAW", casterSeat: caster.seat, targetSeat,
      skillActivations: [{ name: "Cọc Ngầm", seat: caster.seat }],
      description: `🌊 <b>${caster.generalName}</b> kích hoạt [Cọc Ngầm], Trảm Thủy gây sát thương nên rút 1 lá.`
    });
  }
  if (finalDamage > 0 && !activeCard.trucThuyenResolved && isLivingPlayer(target) && target.equipments.length
      && heroHasSkill(caster, "TRUC_THUYEN") && (activeCard.damageElement === "WATER" || activeCard.subType === CARD_SUBTYPES.ATTACK_WATER)) {
    activeCard.trucThuyenResolved = true;
    const options = target.equipments.map(card => ({ token: `EQUIPMENT:${card.id}`, zone: "EQUIPMENT", card, label: "Phá trang bị" }));
    options.push({ token: "SKIP", zone: "CHOICE", label: "Bỏ qua" });
    const result = setSkillSelection(state, casterSeat, targetSeat, "TRUC_THUYEN", options);
    state.targetCardSelection.finalDamage = finalDamage;
    return result;
  }
  const liemDao = firstEquipmentHook(caster, 'slashHitDrawOnce', { targetSeat })?.card;
  if (finalDamage > 0 && activeCard.liemDaoEligible && liemDao && !caster.usedSkills?.LiemDao) {
    if (!caster.usedSkills) caster.usedSkills = {};
    caster.usedSkills.LiemDao = true;
    drawCards(state, caster.seat, 1);
    recordAction(state, {
      type: "LIEM_DAO_DRAW",
      casterSeat: caster.seat,
      targetSeat,
      cardId: liemDao.id,
      cardName: liemDao.name,
      skillActivations: [{ name: "Liêm Đao", seat: caster.seat }],
      description: `🪓 ${caster.generalName} rút 1 lá nhờ [Liêm Đao Đống Đa].`
    });
  }
  if (finalDamage > 0 && target?.hp > 0 && heroHasSkill(target, "TRINH_LIET") && caster && caster.seat !== target.seat) {
    const trinhLiet = {
      id: "TRINH_LIET",
      name: "Trinh Liệt",
      subType: CARD_SUBTYPES.SNATCH
    };
    const selection = startTargetCardSelection(state, trinhLiet, target.seat, caster.seat, {
      allowDelayed: true,
      includeHand: true,
      operation: "STEAL",
      effectType: "TRINH_LIET"
    });
    if (state.phase === "AWAIT_TARGET_CARD") return selection;
  }
  const thuongNgau = getEquippedWeapon(caster, "Thương Ngâu");
  if (finalDamage > 0 && thuongNgau) {
    if (state.phase === "AWAIT_NEAR_DEATH") {
      state.pendingAfterNearDeath = { type: "THUONG_NGAU", casterSeat: caster.seat, targetSeat, weaponId: thuongNgau.id, weaponName: thuongNgau.name };
    } else {
      const target = state.players.find((player) => player.seat === targetSeat);
      if (target?.hp > 0) return startTargetCardSelection(state, thuongNgau, caster.seat, targetSeat, {
        allowDelayed: false, includeHand: true, operation: "DESTROY", effectType: "THUONG_NGAU"
      });
    }
  }
  if (finalDamage > 0 && isLivingPlayer(caster) && heroHasSkill(caster, "THAN_CHINH_LY_PHAT_MA")) {
    caster.usedSkills = caster.usedSkills || {};
    if (!caster.usedSkills.thanChinhSlashBonus) {
      caster.usedSkills.thanChinhSlashBonus = true;
      caster.extraSlashLimit = (caster.extraSlashLimit || 0) + 1;
      recordAction(state, {
        type: "THAN_CHINH_BONUS_SLASH",
        casterSeat: caster.seat,
        skillActivations: [{ name: "Thân Chinh", seat: caster.seat }],
        description: `🗡️ ${caster.generalName} kích hoạt [Thân Chinh], dùng Trảm gây sát thương thành công nên được đánh thêm 1 lá Trảm lượt này.`
      });
    }
  }

  if (finalDamage > 0 && activeCard.capTapSlash && isLivingPlayer(caster)) {
    drawCards(state, caster.seat, 1);
    recordAction(state, { type: "CAP_TAP_DRAW", casterSeat: caster.seat, targetSeat,
      skillActivations: [{ name: "Cấp Tập", seat: caster.seat }],
      description: `🐎 Đòn [Cấp Tập] thứ hai của <b>${caster.generalName}</b> gây sát thương, rút 1 lá.` });
  }
  if (finalDamage > 0 && !activeCard.capTapSlash && isLivingPlayer(caster) && heroHasSkill(caster, "CAP_TAP")
      && !s6170Used(caster, "CapTap") && state.turnSeat === caster.seat
      && (caster.hand || []).some((c) => isSlash(c))
      && state.players.some((x) => isLivingPlayer(x) && x.seat !== caster.seat && x.seat !== Number(targetSeat) && !areTeammatesInState(state, caster.seat, x.seat) && hasWeaponRange(state, caster.seat, x.seat))) {
    return s91100Prompt(state, "CAP_TAP", caster.seat, Number(targetSeat),
      `🐎 <b>${caster.generalName}</b> có thể bỏ 1 lá kích hoạt [Cấp Tập], dùng thêm 1 Trảm nhắm người khác không tính giới hạn. Chọn lá bỏ, rồi lá Trảm, rồi mục tiêu; hết giờ sẽ không kích hoạt.`,
      { skillName: "Cấp Tập", casterSeat: caster.seat, firstTargetSeat: Number(targetSeat), step: "COST",
        title: "🐎 CẤP TẬP: CHỌN LÁ BỎ", confirmText: "🐎 BỎ LÁ NÀY", passText: "KHÔNG KÍCH HOẠT",
        options: [...(caster.hand || []).filter((c) => !isSlash(c)).map((c) => ({ id: `COST:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })), { id: "DECLINE", label: "Không kích hoạt Cấp Tập" }] });
  }
  if (state.phase === "PLAY") {
    if (!continueLienChau(state)) resetWaitingState(state);
  }
  checkGameOver(state);
  return { success: true, state };
}

/**
 * Xử lý phản ứng từ người bị nhắm tới (Đỡ, Trảm, Bỏ qua / Hết giờ, Diệu Kế Phá Mưu, Chọn bài kho lương)
 */

/**
* KhÃ´i phá»¥c láº¡i luá»“ng game sau khi pha Háº¥p Há»“i (Near Death) káº¿t thÃºc (cá»©u sá»‘ng hoáº·c cháº¿t)
*/
function resolveNearDeathResume(state) {
    state.phase = "PLAY";
    state.waitingReactionType = "NONE";
    state.waitingTargetSeat = 0;
    state.waitingTimer = 0;
    state.nearDeathAskerQueue = [];
  state.nearDeathVictimSeat = 0;
  state.nearDeathAttackerSeat = 0;

    if (startPendingDamageSkillPrompt(state)) {
      if (!state.pendingAfterUatKhi) state.pendingAfterUatKhi = {
        type: "NEAR_DEATH_RESUME",
        activeCard: state.activeCard ? { ...state.activeCard } : null
      };
      refreshLastDelta(state);
      return { success: true, state };
    }

    if (state.pendingChainSpread) {
      const chainResult = continueChainSpread(state);
      if (state.phase !== "PLAY") return chainResult || { success: true, state };
    }

    if (state.turnStart) {
        return continueTurnStart(state);
    }

    if (state.pendingAfterNearDeath) {
        const pending = state.pendingAfterNearDeath;
        state.pendingAfterNearDeath = null;
        if (pending.type === "TARGET_NEAR_DEATH") {
          const victim = state.players.find((player) => player.seat === pending.targetSeat);
          if (victim && victim.hp <= 0 && victim.isAlive !== false) {
            if (enterNearDeathFlow(state, victim, pending)) {
              refreshLastDelta(state);
              return { success: true, state };
            }
            victim.hp = 0;
            state.deathKillerSeat = pending.attackerSeat;
            const deathSummary = finalizePlayerDeath(state, victim);
            recordAction(state, {
              type: "PLAYER_DIED",
              casterSeat: pending.attackerSeat,
              targetSeat: victim.seat,
              description: `☠️ Không ai cứu viện! <b>${victim.generalName}</b> đã tử trận!${deathSummary}`
            });
            triggerVanThang(state, pending.attackerSeat, victim.seat);
            clearTrungTietVictim(state, victim.seat);
            const tranTienRes = triggerTranTien(state, pending.attackerSeat, victim.seat);
            if (tranTienRes) return tranTienRes;
            clearTrungTietVictim(state, victim.seat);
            checkGameOver(state);
            if (state.status !== "FINISHED") {
              const uatKhiRes = triggerUatKhiDeath(state, victim.seat);
              if (uatKhiRes) return uatKhiRes;
              return resolveNearDeathResume(state);
            }
            refreshLastDelta(state);
            return { success: true, state };
          }
        }
        const target = state.players.find((player) => player.seat === pending.targetSeat);
        if (pending.type === "THUONG_NGAU" && target && target.hp > 0) {
            const weapon = state.players
              .find((player) => player.seat === pending.casterSeat)
              ?.equipments?.find((equipment) => equipment.id === pending.weaponId)
              || { id: pending.weaponId, name: pending.weaponName };
            return startTargetCardSelection(state, weapon, pending.casterSeat, pending.targetSeat, {
              allowDelayed: false,
              includeHand: true,
              operation: "DESTROY",
              effectType: "THUONG_NGAU"
            });
        }
        if (pending.type === "CO_LAU" && target && target.hp > 0) {
          const res = triggerCoLau(state, pending.casterSeat, pending.targetSeat);
          if (res) return res;
        }
        if (pending.type === "THUY_TRIEU_RUT") {
          return beginThuyTrieuRutTransfer(state, pending);
        }
        if (pending.type === "KHO_NHUC_KE") {
          const caster = state.players.find((player) => player.seat === pending.casterSeat);
          if (isLivingPlayer(caster)) drawCards(state, caster.seat, 3);
        }
        if (pending.type === "NGHIA_TU_RESUME") {
          return resumeNghiaTuDamage(state, pending.pending, 1);
        }
        if (pending.type === "DOAN_MENH_RESUME") {
          if (state.phase === "PLAY") {
            const resumed = resumeAfterUatKhi(state);
            if (!resumed) resetWaitingState(state);
          }
          refreshLastDelta(state);
          return { success: true, state };
        }
        if (pending.type === "BAO_NO_RESUME") {
          const resumePlayer = state.players.find((player) => player.seat === pending.casterSeat);
          if (state.status !== "FINISHED" && resumePlayer && isLivingPlayer(resumePlayer)) {
            return finishTurnEndSkills(state, resumePlayer);
          }
          if (state.status !== "FINISHED") {
            return advanceTurn(state);
          }
          refreshLastDelta(state);
          return { success: true, state };
        }
    }

    // Náº¿u Ä‘ang dá»Ÿ dang AOE (MÆ°a TÃªn / BÃ£i Cá»c), tiáº¿p tá»¥c há»i náº¡n nhÃ¢n káº¿ tiáº¿p
    if (state.pendingAfterUatKhi) {
      const resume = resumeAfterUatKhi(state);
      if (resume) return resume;
    }

    if (state.aoeVictimsQueue && state.aoeVictimsQueue.length > 0) {
        beginNextAoeVictim(state);
        refreshLastDelta(state);
        return { success: true, state };
    }

    if (continueLienChau(state)) {
      refreshLastDelta(state);
      return { success: true, state };
    }

    // Náº¿u Ä‘ang dá»Ÿ dang ThÃ¡ch Ä‘áº¥u, xá»a tráº¡ng thÃ¡i (vÃ¬ ngÆ°á»i bá»‹ thÆ°Æ¡ng Ä‘Ã£ thua cuá»™c Ä‘áº¥u)
    state.duelCasterSeat = 0;
    state.duelTargetSeat = 0;
    state.activeCard = null;
    resetWaitingState(state);
    const currentPlayer = state.players.find((player) => player.seat === state.turnSeat);
    if (!currentPlayer || currentPlayer.hp <= 0) {
      return advanceTurn(state);
    }
    refreshLastDelta(state);
    return { success: true, state };
}

function continueChainSpread(state) {
  const pending = state.pendingChainSpread;
  if (!pending) return null;

  if (state.status === "FINISHED") {
    state.pendingChainSpread = null;
    return null;
  }

  while (pending.targetSeats.length > 0) {
    if (state.status === "FINISHED") {
      state.pendingChainSpread = null;
      return null;
    }
    const peerSeat = pending.targetSeats.shift();
    const peer = state.players.find((player) => player.seat === peerSeat);
    if (!isLivingPlayer(peer) || !peer.isChained) continue;

    peer.isChained = false;
    recordAction(state, {
      type: "CHAIN_DAMAGE_SPREAD",
      sourceSeat: pending.sourceSeat,
      targetSeat: peer.seat,
      damage: pending.damage,
      element: pending.element,
      description: `⛓️🌊 <color=#FFD700><b>[XÍCH LIÊN HOÀN]</b></color>: Sát thương ${pending.element === "FIRE" ? "Hỏa" : "Thủy"} (${pending.damage} điểm) lan truyền sang <b>${peer.generalName}</b> và gỡ xích!`
    });

    const result = applyDamageToPlayer(state, peer.seat, pending.damage, "sát thương xích lan truyền", pending.element, false, {
      attackerSeat: pending.attackerSeat
    });
    if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
      state.pendingAfterUatKhi = { type: "CHAIN" };
      return { success: true, state };
    }
    if (state.phase !== "PLAY") {
      if (["AWAIT_NGHIA_TU", "AWAIT_DOAN_MENH"].includes(state.phase)) state.pendingAfterUatKhi = { type: "CHAIN" };
      return { success: true, state };
    }
  }

  state.pendingChainSpread = null;
  return null;
}

function resumeAfterUatKhi(state) {
  const pending = state.pendingAfterUatKhi;
  state.pendingAfterUatKhi = null;

  if (pending?.activeCard && !state.activeCard) {
    state.activeCard = pending.activeCard;
  }

  if (startPendingDamageSkillPrompt(state)) {
    state.pendingAfterUatKhi = pending;
    return { success: true, state };
  }

  if (state.pendingChainSpread) {
    const chainResult = continueChainSpread(state);
    if (state.phase !== "PLAY") {
      state.pendingAfterUatKhi = pending;
      return chainResult || { success: true, state };
    }
  }

  if (!pending) return null;
  if (pending.type === "SLASH_AFTER_DAMAGE") return continueSlashDamageAfterUatKhi(state, pending.targetSeat, pending.finalDamage, pending.casterSeat);
  if (pending.type === "KHO_NHUC_KE") {
    drawCards(state, pending.casterSeat, 3);
    if (!continueLienChau(state)) resetWaitingState(state);
    return { success: true, state };
  }
  if (pending.type === "AOE") {
    beginNextAoeVictim(state);
    return { success: true, state };
  }
  if (pending.type === "DUEL") {
    state.duelCasterSeat = 0;
    state.duelTargetSeat = 0;
    resetWaitingState(state);
    return { success: true, state };
  }
  if (pending.type === "HUNG_SUC") {
    resetWaitingState(state);
    return { success: true, state };
  }
  if (pending.type === "CHAIN") {
    const result = continueChainSpread(state);
    if (!result) resetWaitingState(state);
    return result || { success: true, state };
  }
  if (pending.type === "RESET_WAITING") {
    resetWaitingState(state);
    return { success: true, state };
  }
  if (pending.type === "TURN_START") return continueTurnStart(state);
  if (pending.type === "NEAR_DEATH_RESUME") return resolveNearDeathResume(state);
  return null;
}

function finalizePlayerDeath(state, victim) {
  c1CleanupDead(state, victim);
  s91100CleanupDead(state, victim);
  if (state.deathKillerSeat && Number(state.deathKillerSeat) !== victim.seat) { const _kb = state.players.find((p)=>p.seat===Number(state.deathKillerSeat)); if (_kb && isLivingPlayer(_kb) && heroHasSkill(_kb, "KHAI_BIEN") && victim.isAlive !== false) { healPlayerHp(state,_kb,1); drawCards(state,_kb.seat,2,true); recordAction(state,{type:"KHAI_BIEN_TRIGGERED",casterSeat:_kb.seat,targetSeat:victim.seat,skillActivations:[{name:"Khai Biên",seat:_kb.seat}],description:`🏯 <b>${_kb.generalName}</b> kích hoạt [Khai Biên], hạ gục đối thủ nên hồi 1 Máu và rút 2 lá.`}); } }

  if (!victim) return "";
  s8190OnDeath(state, victim);

  const killer = state.players.find((player) => player.seat === Number(state.deathKillerSeat));
  const isDynasty = String(state.modeId || "").startsWith("dynasty_");
  if (killer && killer !== victim && victim.isAlive !== false) recordSeatMatchStat(state, killer.seat, "kills");
  const killerRole = String(killer?.role || "");
  const victimRole = String(victim.role || "");
  let dynastyDeathSummary = "";

  // In Vương Triều, the King is punished for killing a Loyalist: all cards in
  // hand and equipment are discarded, while the judgement area is preserved.
  if (isDynasty && killer && killer.seat !== victim.seat
      && killerRole === "KING" && victimRole === "LOYALIST") {
    const handCount = (killer.hand || []).length;
    const equipmentCount = (killer.equipments || []).length;
    for (const eq of (killer.equipments || []).splice(0)) discardCard(state, eq, true);
    for (const card of (killer.hand || []).splice(0)) discardCard(state, card, false);
    recordAction(state, {
      type: "DYNASTY_KING_KILLED_LOYALIST",
      casterSeat: killer.seat,
      targetSeat: victim.seat,
      description: `⚖️ ${killer.generalName} (Vua) đã giết Trung Thần ${victim.generalName}: mất ${handCount} lá trên tay và ${equipmentCount} trang bị; khu vực phán xét được giữ nguyên.`
    });
    dynastyDeathSummary += " Vua đã mất toàn bộ bài trên tay và trang bị vì giết Trung Thần (khu vực phán xét được giữ nguyên).";
  }

  // Any player, including another Rebel and an AI-controlled player, draws
  // three cards for killing a Rebel.  Do not gate this on the killer still
  // having positive HP: the killer seat is the authoritative source recorded
  // when the fatal damage was dealt, and the reward must not disappear when a
  // chained/indirect resolution also puts that player into the death flow.
  if (isDynasty && killer && killer.seat !== victim.seat && victimRole === "REBEL") {
    drawCards(state, killer.seat, 3, true);
    recordAction(state, {
      type: "DYNASTY_REBEL_KILL_DRAW",
      casterSeat: killer.seat,
      targetSeat: victim.seat,
      skillActivations: [{ name: "Phản Tặc bị hạ", seat: killer.seat }],
      description: `⚔️ ${killer.generalName} hạ Phản Tặc ${victim.generalName}, rút 3 lá bài.`
    });
    dynastyDeathSummary += " Người hạ Phản Tặc đã rút 3 lá bài.";
  }


  const doatViOwner = state.players.find((player) => isLivingPlayer(player)
    && player.seat !== victim.seat && heroHasSkill(player, "DOAT_VI"));
  const doatVi = !!doatViOwner;
  const doatQuyenOwner = state.players.find((player) => isLivingPlayer(player) && player.seat !== victim.seat && heroHasSkill(player, "DOAT_QUYEN"));
  if (doatQuyenOwner && (victim.equipments || []).length > 0) {
    const doatQuyenEquip = victim.equipments.splice(0, 1)[0];
    equipCard(state, doatQuyenOwner, doatQuyenEquip);
    recordAction(state, {
      type: "DOAT_QUYEN_STEAL",
      casterSeat: doatQuyenOwner.seat,
      targetSeat: victim.seat,
      cardId: doatQuyenEquip.id,
      cardName: doatQuyenEquip.name,
      skillActivations: [{ name: "Đoạt Quyền", seat: doatQuyenOwner.seat }],
      description: `👑 <b>${doatQuyenOwner.generalName}</b> kích hoạt [Đoạt Quyền], thu lấy trang bị ${formatCardText(doatQuyenEquip)} của <b>${victim.generalName}</b> đặt vào vùng trang bị của mình!`
    });
  }
  // Anh Linh: bài tay thành Di Chiếu úp cho đồng minh
  let anhLinhTaken = false;
  if (heroHasSkill(victim, "ANH_LINH") && (victim.hand || []).length > 0 && !doatVi) {
    state.diChieu = { ownerSeat: victim.seat, cards: [...victim.hand] };
    victim.hand = [];
    anhLinhTaken = true;
    recordAction(state, { type: "ANH_LINH_DI_CHIEU", casterSeat: victim.seat,
      skillActivations: [{ name: "Anh Linh", seat: victim.seat }],
      description: `🕯️ <b>${victim.generalName}</b> để lại Di Chiếu [Anh Linh] gồm ${state.diChieu.cards.length} lá úp cho đồng minh.` });
  }
  // Kế Nghiệp: đồng minh cùng thế lực chết -> thu bài tay + trang bị
  const keNghiepOwner = state.players.find((x) => x.seat !== victim.seat && isLivingPlayer(x)
    && heroHasSkill(x, "KE_NGHIEP") && areTeammatesInState(state, x.seat, victim.seat));
  let keNghiepTaken = false;
  if (keNghiepOwner && !doatVi && !anhLinhTaken) {
    keNghiepOwner.hand.push(...(victim.hand || []), ...(victim.equipments || []));
    victim.hand = []; victim.equipments = [];
    keNghiepTaken = true;
    recordAction(state, { type: "KE_NGHIEP_TAKE", casterSeat: keNghiepOwner.seat, targetSeat: victim.seat,
      skillActivations: [{ name: "Kế Nghiệp", seat: keNghiepOwner.seat }],
      description: `📜 <b>${keNghiepOwner.generalName}</b> kích hoạt [Kế Nghiệp], thu toàn bộ bài tay và trang bị của <b>${victim.generalName}</b>.` });
  }
  const discardedCount = (doatVi || anhLinhTaken || keNghiepTaken) ? 0 : (victim.hand || []).length;
  const equipmentCount = (doatVi || keNghiepTaken) ? 0 : (victim.equipments || []).length;
  const judgementCount = (victim.judgements || []).length;
  if (doatVi) doatViOwner.hand.push(...(victim.hand || []), ...(victim.equipments || []));
  else {
    for (const card of victim.hand || []) discardCard(state, card, false);
    for (const card of victim.equipments || []) discardCard(state, card, true);
  }
  for (const card of victim.judgements || []) discardCard(state, card, true);
  victim.hand = [];
  victim.equipments = [];
  victim.judgements = [];
  state.baoQuocQueue = state.baoQuocQueue || [];
  for (const owner of state.players) {
    if ((isLivingPlayer(owner) || owner.seat === victim.seat) && heroHasSkill(owner, "BAO_QUOC")) state.baoQuocQueue.push({ ownerSeat: owner.seat, victimSeat: victim.seat });
  }
  victim.isAlive = false;
  victim.isChained = false;
  victim.isWineBuffActive = false;
  victim.wineUsedThisTurn = false;
  victim.aoBaoCharges = 0;

  state.deathKillerSeat = 0;

  // 2v2 consolation: when a player dies, their living teammate draws 1 card
  // (once per death; not when the teammate is also dead).
  let allyDrawSummary = "";
  if ((state.modeId === "2v2" || state.modeId === "brawl_weekly") && !victim.allyDeathDrawDone) {
    victim.allyDeathDrawDone = true;
    const ally = state.players.find((player) => player.seat !== victim.seat
      && isLivingPlayer(player) && areTeammatesInState(state, player.seat, victim.seat));
    if (ally && state.status !== "FINISHED") {
      const drawn = drawCards(state, ally.seat, 1);
      if (drawn.length > 0) {
        recordAction(state, {
          type: "ALLY_DEATH_DRAW",
          casterSeat: ally.seat,
          targetSeat: victim.seat,
          description: `🕯️ ${victim.generalName} đã ngã xuống; đồng minh ${ally.generalName} rút 1 lá bài.`
        });
        allyDrawSummary = ` Đồng minh ${ally.generalName} rút 1 lá bài.`;
      }
    }
  }
  if (doatVi) return " [Đoạt Vị] thu toàn bộ bài tay và trang bị của nạn nhân." + allyDrawSummary;
  const discardedTotal = discardedCount + equipmentCount + judgementCount;
  const victimDeathSummary = discardedTotal > 0
    ? ` Đã bỏ ${discardedCount} lá trên tay, ${equipmentCount} lá trang bị và ${judgementCount} lá trì hoãn của nạn nhân.`
    : "";
  return `${victimDeathSummary}${dynastyDeathSummary}${allyDrawSummary}`;
}

function triggerTranTien(state, killerSeat, victimSeat, options = {}) {
  const baoQuoc = startNextBaoQuocPrompt(state, { killerSeat, victimSeat, ...options });
  if (baoQuoc) return baoQuoc;
  const killer = state.players.find((player) => player.seat === Number(killerSeat));
  if (!isLivingPlayer(killer) || killer.seat === Number(victimSeat) || !heroHasSkill(killer, "TRAN_TIEN")) return null;
  if (state.status === "FINISHED") return null;

  if (killer.hp >= killer.maxHp) {
    drawCards(state, killer.seat, 2);
    recordAction(state, {
      type: "TRAN_TIEN_DRAW",
      casterSeat: killer.seat,
      targetSeat: Number(victimSeat),
      skillActivations: [{ name: "Trận Tiền", seat: killer.seat }],
      description: `⚔️ <b>${killer.generalName}</b> kích hoạt [Trận Tiền], đã đầy Máu nên tự động rút 2 lá sau khi hạ gục đối thủ.`
    });
    return null;
  }

  state.tranTienPending = {
    killerSeat: killer.seat,
    victimSeat: Number(victimSeat),
    continueChainSpread: !!options.continueChainSpread
  };
  state.phase = "AWAIT_TRAN_TIEN";
  state.waitingTargetSeat = killer.seat;
  state.waitingReactionType = "TRAN_TIEN_CHOICE";
  state.waitingTimer = 20;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "TRAN_TIEN_PROMPT",
    casterSeat: killer.seat,
    targetSeat: Number(victimSeat),
    skillActivations: [{ name: "Trận Tiền", seat: killer.seat }],
    description: `⚔️ <b>${killer.generalName}</b> kích hoạt [Trận Tiền], chọn rút 2 lá bài hoặc hồi 1 Máu sau khi hạ gục đối thủ.`
  });
  return { success: true, state };
}

function finishTranTienChoice(state) {
  const pending = state.tranTienPending;
  state.tranTienPending = null;
  resetWaitingState(state);
  checkGameOver(state);
  if (state.status === "FINISHED") return { success: true, state };

  if (pending?.victimSeat) {
    const uatKhiRes = triggerUatKhiDeath(state, pending.victimSeat, { continueChainSpread: pending.continueChainSpread });
    if (uatKhiRes) return uatKhiRes;
  }

  if (pending?.continueChainSpread) {
    const chainResult = continueChainSpread(state);
    if (state.phase === "AWAIT_NEAR_DEATH") return chainResult;
    return { success: true, state };
  }

  return resolveNearDeathResume(state);
}

function resolveTrungTietSurvived(state, victimSeat) {
  if (!state.trungTietHelpers || !Array.isArray(state.trungTietHelpers)) return;
  const helpers = state.trungTietHelpers.filter(h => h.victimSeat === Number(victimSeat));
  state.trungTietHelpers = state.trungTietHelpers.filter(h => h.victimSeat !== Number(victimSeat));
  for (const h of helpers) {
    const helper = state.players.find(p => p.seat === h.helperSeat);
    if (helper && isLivingPlayer(helper) && heroHasSkill(helper, "TRUNG_TIET")) {
      drawCards(state, helper.seat, 1);
      recordAction(state, {
        type: "TRUNG_TIET_BONUS_DRAW",
        casterSeat: helper.seat,
        targetSeat: Number(victimSeat),
        skillActivations: [{ name: "Trung Tiết", seat: helper.seat }],
        description: `🛡️ <b>${helper.generalName}</b> nhận thêm 1 lá bài từ [Trung Tiết] do nạn nhân đã sống sót!`
      });
    }
  }
}

function clearTrungTietVictim(state, victimSeat) {
  if (!state.trungTietHelpers || !Array.isArray(state.trungTietHelpers)) return;
  state.trungTietHelpers = state.trungTietHelpers.filter(h => h.victimSeat !== Number(victimSeat));
}

function triggerVanThang(state, killerSeat, victimSeat) {
  const killer = state.players.find((player) => player.seat === Number(killerSeat));
  const victim = state.players.find((player) => player.seat === Number(victimSeat));
  if (!isLivingPlayer(killer) || killer.seat === Number(victimSeat) || !heroHasSkill(killer, "VAN_THANG")) return;
  drawCards(state, killer.seat, 2);
  const isWarlord = isTwelveWarlords(victim);
  let healText = "";
  if (isWarlord && healPlayerHp(state, killer, 1) > 0) {
    healText = ` và hồi 1 Máu (${killer.hp}/${killer.maxHp}) vì hạ gục một trong 12 Sứ Quân (${victim?.generalName || "Sứ Quân"})`;
  }
  recordAction(state, {
    type: "VAN_THANG_TRIGGERED",
    casterSeat: killer.seat,
    targetSeat: Number(victimSeat),
    skillActivations: [{ name: "Vạn Thắng", seat: killer.seat }],
    description: `🚩 <b>${killer.generalName}</b> kích hoạt [Vạn Thắng], rút 2 lá${healText} sau khi tiêu diệt ${victim ? victim.generalName : 'đối thủ'}.`
  });
}


function lowestHpAllySeat(state, casterSeat) {
  const allies = state.players.filter((p) => isLivingPlayer(p) && p.seat !== Number(casterSeat)
    && areTeammatesInState(state, casterSeat, p.seat));
  allies.sort((a,b) => a.hp - b.hp || (a.hand?.length||0) - (b.hand?.length||0) || a.seat - b.seat);
  return allies[0]?.seat || 0;
}
function startNextUatKhiPreselect(state) {
  state.uatKhiPreselectQueue = (state.uatKhiPreselectQueue || []).filter((seat) => {
    const p = state.players.find((x) => x.seat === Number(seat));
    return p && isLivingPlayer(p) && heroHasSkill(p, "UAT_KHI") && lowestHpAllySeat(state, seat) > 0
      && !state.uatKhiPreselectedTargets?.[String(seat)];
  });
  const seat = Number(state.uatKhiPreselectQueue[0]) || 0;
  if (!seat) return false;
  const caster = state.players.find((p) => p.seat === seat);
  state.phase = "AWAIT_UAT_KHI_PRESELECT";
  state.waitingTargetSeat = seat;
  state.waitingReactionType = "UAT_KHI_PRESELECT";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, { type:"UAT_KHI_PRESELECT_PROMPT", casterSeat:seat,
    skillActivations:[{name:"Uất Khí",seat}],
    description:`💢 Trước khi mọi người hành động, <b>${caster.generalName}</b> chọn 1 người cho [Uất Khí] (40 giây; hết giờ tự chọn đồng minh ít máu nhất).` });
  return true;
}
function resolveUatKhiPreselect(state, casterSeat, targetSeat, automatic=false) {
  const caster = state.players.find((p) => p.seat === Number(casterSeat));
  let target = state.players.find((p) => p.seat === Number(targetSeat));
  if (!caster || !target || !isLivingPlayer(target) || target.seat === caster.seat) {
    const fallback = lowestHpAllySeat(state, casterSeat);
    target = state.players.find((p) => p.seat === fallback);
    automatic = true;
  }
  if (!caster || !target) return { error:"Uất Khí không có đồng minh hợp lệ để chọn" };
  state.uatKhiPreselectedTargets = state.uatKhiPreselectedTargets || {};
  state.uatKhiPreselectedTargets[String(caster.seat)] = target.seat;
  state.uatKhiPreselectQueue = (state.uatKhiPreselectQueue || []).filter((seat) => Number(seat) !== caster.seat);
  recordAction(state, { type:"UAT_KHI_PRESELECTED", casterSeat:caster.seat, targetSeat:target.seat,
    skillActivations:[{name:"Uất Khí",seat:caster.seat}],
    description:`💢 <b>${caster.generalName}</b> ${automatic ? "hết giờ, hệ thống tự chọn" : "chọn"} <b>${target.generalName}</b> cho [Uất Khí].` });
  if (startNextUatKhiPreselect(state)) return { success:true, state };
  resetWaitingState(state);
  return { success:true, state };
}
function triggerUatKhiDeath(state, victimSeat, options = {}) {
  const victim = state.players.find((p) => p.seat === Number(victimSeat));
  if (!victim || !heroHasSkill(victim, "UAT_KHI")) return null;
  if (state.status === "FINISHED") return null;

  const candidateTargets = state.players.filter(
    (p) => isLivingPlayer(p) && p.seat !== victim.seat
  );
  if (candidateTargets.length === 0) return null;
  const preselectedSeat = Number(state.uatKhiPreselectedTargets?.[String(victim.seat)]) || 0;
  if (preselectedSeat) {
    let target = state.players.find((p) => p.seat === preselectedSeat && isLivingPlayer(p));
    if (!target) target = state.players.find((p) => p.seat === lowestHpAllySeat(state, victim.seat));
    if (target) {
      healPlayerHp(state, target, 1, victim.seat);
      triggerKhuyenNong(state, target.seat);
      drawCards(state, target.seat, 2);
      recordAction(state, { type:"UAT_KHI_TRIGGERED", casterSeat:victim.seat, targetSeat:target.seat,
        skillActivations:[{name:"Uất Khí",seat:victim.seat}],
        description:`💢 <b>${victim.generalName}</b> tử trận, [Uất Khí] kích hoạt lên <b>${target.generalName}</b> đã chọn trước: hồi 1 máu (${target.hp}/${target.maxHp}) và rút 2 lá bài!` });
      state.uatKhiPending = { casterSeat: victim.seat, targets:[target.seat], maxTargets:1, continueChainSpread: !!options.continueChainSpread };
      return finishUatKhiTargetSelection(state);
    }
    return null;
  }

  state.uatKhiPending = {
    casterSeat: victim.seat,
    targets: [],
    maxTargets: 2,
    continueChainSpread: !!options.continueChainSpread
  };
  state.phase = "AWAIT_UAT_KHI_TARGET";
  state.waitingTargetSeat = victim.seat;
  state.waitingReactionType = "UAT_KHI_TARGET";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "UAT_KHI_TARGET_PROMPT",
    casterSeat: victim.seat,
    skillActivations: [{ name: "Uất Khí", seat: victim.seat }],
    description: `💢 <b>${victim.generalName}</b> kích hoạt [Uất Khí], chọn tối đa 2 người: mỗi người hồi 1 máu và rút 2 lá bài.`
  });
  return { success: true, state };
}

function finishUatKhiTargetSelection(state) {
  const pending = state.uatKhiPending;
  state.uatKhiPending = null;
  resetWaitingState(state);
  checkGameOver(state);
  if (state.status === "FINISHED") return { success: true, state };

  if (pending?.continueChainSpread) {
    const chainResult = continueChainSpread(state);
    if (state.phase === "AWAIT_NEAR_DEATH") return chainResult;
    return { success: true, state };
  }

  return resolveNearDeathResume(state);
}

function resolveDoanMenhDamage(state, pending, accepted) {
  const target = state.players.find((player) => player.seat === pending?.targetSeat);
  const thiSach = state.players.find((player) => player.seat === pending?.helperSeat);
  let result = { finalDamage: 0, enteredNearDeath: false };
  if (accepted && thiSach && isLivingPlayer(thiSach)) {
    recordAction(state, {
      type: "DOAN_MENH_TRIGGERED",
      casterSeat: thiSach.seat,
      targetSeat: pending.targetSeat,
      damage: pending.damage,
      skillActivations: [{ name: "Đoản Mệnh", seat: thiSach.seat }],
      description: `🛡️ ${thiSach.generalName} kích hoạt [Đoản Mệnh], nhận thay toàn bộ ${pending.damage} sát thương cho ${target?.generalName || "đồng đội"}!`
    });
    result = applyDamageToPlayer(state, thiSach.seat, pending.damage, "Đoản Mệnh", pending.damageElement, pending.isDirectSlashDamage, {
      ...pending.options,
      skipDoanMenh: true,
      skipDamageBonuses: true
    });
  } else {
    if (thiSach) {
      recordAction(state, {
        type: "DOAN_MENH_DECLINED",
        casterSeat: thiSach.seat,
        targetSeat: pending.targetSeat,
        skillActivations: [{ name: "Đoản Mệnh", seat: thiSach.seat }],
        description: `🛡️ ${thiSach.generalName} không kích hoạt [Đoản Mệnh] cho ${target?.generalName || "mục tiêu"}.`
      });
    }
    result = applyDamageToPlayer(state, pending.targetSeat, pending.damage, pending.sourceDescription, pending.damageElement, pending.isDirectSlashDamage, {
      ...pending.options,
      skipDoanMenh: true,
      skipDamageBonuses: true,
      ignoreArmor: true
    });
  }
  if (["AWAIT_NEAR_DEATH", "AWAIT_HICH_NGHIA_REVIVE", "AWAIT_TRUNG_KIEN"].includes(state.phase)) {
    if (!state.pendingAfterNearDeath) state.pendingAfterNearDeath = { type: "DOAN_MENH_RESUME", pending };
    return { success: true, state, damageResult: result };
  }
  if (state.phase === "PLAY") {
    const resumed = resumeAfterUatKhi(state);
    if (!resumed) resetWaitingState(state);
  }
  return { success: true, state, damageResult: result };
}

function resumeNghiaTuDamage(state, pending, preventedDamage = 0) {
  const remainingDamage = Math.max(0, Number(pending?.damage) - Number(preventedDamage));
  let result = { finalDamage: 0, enteredNearDeath: false };
  if (remainingDamage > 0) {
    result = applyDamageToPlayer(
      state,
      pending.targetSeat,
      remainingDamage,
      pending.sourceDescription,
      pending.damageElement,
      pending.isDirectSlashDamage,
      pending.options
    );
  }
  if (state.pendingAfterUatKhi?.type === "SLASH_AFTER_DAMAGE") {
    state.pendingAfterUatKhi.finalDamage = result.finalDamage || 0;
  }
  if (state.phase === "PLAY") {
    const resumed = resumeAfterUatKhi(state);
    if (!resumed) resetWaitingState(state);
  }
  return { success: true, state, damageResult: result };
}

export function getAvailableThangMocScrolls(state, seat) {
  const player = state.players.find(p => p.seat === Number(seat));
  if (!player) return [];
  const candidateScrolls = [
    { subType: CARD_SUBTYPES.DAI_HONG_THUY, name: "Đại Hồng Thủy", icon: "🌊", desc: "Phán xét: Lật bài Đen từ 1 đến 6 chịu 3 sát thương Thủy" },
    { subType: CARD_SUBTYPES.SUPPLY_SHORTAGE, name: "Cắt Đường Lương", icon: "🌾", desc: "Phán xét: Bỏ qua giai đoạn rút bài" },
    { subType: CARD_SUBTYPES.ACEDIA, name: "Trầm Ảo Sa Bẫy", icon: "🕸️", desc: "Phán xét: Bỏ qua giai đoạn ra bài" },
    { subType: CARD_SUBTYPES.BAI_COC_BACH_DANG, name: "Bãi Cọc Bạch Đằng", icon: "🪵", desc: "Phán xét: Chịu 1 ST & bỏ trang bị" }
  ];
  const existingSubTypes = new Set((player.judgements || []).map((j) => j.subType));
  return candidateScrolls.filter((s) => !existingSubTypes.has(s.subType));
}

function executeReplayedScroll(state, card, casterSeat, preferredTargetSeat = 0, payload = {}) {
  state.pendingVanSach = null;
  state.phase = "PLAY";
  state.waitingTargetSeat = 0;
  state.waitingReactionType = "NONE";
  state.activeCard = null;

  const isTargeted = [
    CARD_SUBTYPES.SNATCH,
    CARD_SUBTYPES.DISMANTLE,
    CARD_SUBTYPES.DUEL,
    CARD_SUBTYPES.BLOOD_BATTLE,
    CARD_SUBTYPES.THUY_TRIEU_RUT,
    CARD_SUBTYPES.HICH_TUONG_SI,
    CARD_SUBTYPES.MUON_GUOM_DIET_DICH,
    CARD_SUBTYPES.SUPPLY_SHORTAGE,
    CARD_SUBTYPES.ACEDIA,
    CARD_SUBTYPES.BAI_COC_BACH_DANG,
    CARD_SUBTYPES.DAI_HONG_THUY
  ].includes(card.subType) || card.category === CARD_CATEGORIES.DELAYED_SCROLL;

  let targetSeat = preferredTargetSeat;
  if (isTargeted) {
    if (card.subType === CARD_SUBTYPES.DAI_HONG_THUY) {
      targetSeat = casterSeat;
    } else {
      let t = state.players.find(p => p.seat === targetSeat && isLivingPlayer(p) && p.seat !== casterSeat);
      if (card.subType === CARD_SUBTYPES.SNATCH || card.subType === CARD_SUBTYPES.DISMANTLE) {
        const hasCards = (p) => ((p.hand || []).length > 0 || (p.equipments || []).length > 0 || (p.judgements || []).length > 0);
        if (!t || !hasCards(t)) {
          const cand = state.players.find(p => isLivingPlayer(p) && p.seat !== casterSeat && hasCards(p) && !areTeammatesInState(state, casterSeat, p.seat))
                    || state.players.find(p => isLivingPlayer(p) && p.seat !== casterSeat && hasCards(p));
          targetSeat = cand ? cand.seat : 0;
        }
      } else {
        if (!t) {
          const cand = state.players.find(p => isLivingPlayer(p) && p.seat !== casterSeat && !areTeammatesInState(state, casterSeat, p.seat))
                    || state.players.find(p => isLivingPlayer(p) && p.seat !== casterSeat);
          targetSeat = cand ? cand.seat : 0;
        }
      }
    }
  }

  // If a targeted scroll has no valid target anywhere:
  if (isTargeted && targetSeat === 0 && card.subType !== CARD_SUBTYPES.DAI_HONG_THUY) {
    drawCards(state, casterSeat, 1);
    recordAction(state, {
      type: "VAN_SACH_NO_TARGET",
      casterSeat,
      skillActivations: [{ name: "Văn Sách", seat: casterSeat }],
      description: `📚 [${card.name}] không có mục tiêu hợp lệ, chuyển thành rút 1 lá.`
    });
    resetWaitingState(state);
    return { success: true, state };
  }

  if (card.category === CARD_CATEGORIES.DELAYED_SCROLL || card.subType === CARD_SUBTYPES.DAI_HONG_THUY || card.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE || card.subType === CARD_SUBTYPES.ACEDIA || card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG) {
    return executeCardEffect(state, card, casterSeat, targetSeat, payload);
  }
  if (card.subType === CARD_SUBTYPES.ARROW_RAIN || card.subType === CARD_SUBTYPES.BARBARIAN_INVASION || card.subType === CARD_SUBTYPES.HARVEST) {
    return executeCardEffect(state, card, casterSeat, targetSeat, payload);
  }
  return startNullifyChain(state, card, casterSeat, targetSeat);
}

export function resumeAfterThangMoc(state, originalTurnSeat) {
  resetWaitingState(state);
  if (originalTurnSeat) {
    state.turnSeat = originalTurnSeat;
  }
  const nextThangMoc = state.players.find((cand) =>
    isLivingPlayer(cand) && cand.seat !== originalTurnSeat && heroHasSkill(cand, "THANG_MOC") && !cand.usedSkills?.ThangMocTurnResolved
    && getAvailableThangMocScrolls(state, cand.seat).length > 0
  );
  if (nextThangMoc) {
    nextThangMoc.usedSkills = nextThangMoc.usedSkills || {};
    nextThangMoc.usedSkills.ThangMocTurnResolved = true;
    state.phase = "AWAIT_THANG_MOC";
    state.waitingTargetSeat = nextThangMoc.seat;
    state.waitingReactionType = "THANG_MOC";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.thangMocCasterSeat = originalTurnSeat;
    state.pendingThangMoc = {
      casterSeat: originalTurnSeat,
      targetSeat: nextThangMoc.seat,
      availableScrolls: getAvailableThangMocScrolls(state, nextThangMoc.seat)
    };
    recordAction(state, {
      type: "THANG_MOC_PROMPT",
      casterSeat: nextThangMoc.seat,
      skillActivations: [{ name: "Thang Mộc", seat: nextThangMoc.seat }],
      description: `📜 <b>${nextThangMoc.generalName}</b> có thể kích hoạt [Thang Mộc] vào cuối lượt của ${state.players.find((p) => p.seat === originalTurnSeat)?.generalName || originalTurnSeat}: rút 2 lá bài và tự gài 1 Cẩm Nang Trì Hoãn lên bản thân.`
    });
    return { success: true, state };
  }
  return advanceTurn(state);
}

export function handleRespondAction(state, respondentSeat, accepted, cardId, targetCardId = null, cardIds = null, targetSeat = null, payload = null) {
  return withCamLac(state, () => handleRespondActionWithSkills(state, respondentSeat, accepted, cardId, targetCardId, cardIds, targetSeat, payload));
}

function handleRespondActionWithSkills(state, respondentSeat, accepted, cardId, targetCardId = null, cardIds = null, targetSeat = null, payload = null) {
  if (state.status === "FINISHED") return { error: "Trận đấu đã kết thúc" };
  respondentSeat = Number(respondentSeat);
  if (state.waitingTargetSeat !== respondentSeat) {
    return { error: "Không phải lượt phản ứng của bạn" };
  }

  const respondent = state.players.find(x => x.seat === respondentSeat);
  if (!respondent) return { error: "Người chơi không hợp lệ" };
  if (state.phase === "AWAIT_SKILL_6170") {
    const pending = state.pendingSkill6170;
    if (!pending || pending.ownerSeat !== respondentSeat) return { error: "Kỹ năng không còn hiệu lực" };
    const casterP = state.players.find((x) => x.seat === pending.casterSeat);
    if (["SAT_THAT_MARK", "KHAC_BIA_COLLECT", "KHAC_BIA_USE", "CHIEU_DU_PENALTY", "CHOICE_QUEUE", "DOI_NAN_PAY"].includes(pending.skill)) {
      const choice = String(payload?.choice || cardId || targetCardId || "");
      const decline = accepted === false || choice === "DECLINE";
      if (pending.skill === "CHOICE_QUEUE") {
        const item = { ...pending, kind: pending.choiceKind || pending.kind };
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        applyChoiceItem(state, item, choice, choice === "DECLINE");
        resetWaitingState(state);
        if (state.phase === "PLAY" && state.turnStart) return continueTurnStart(state);
        return { success: true, state };
      }
      if (pending.skill === "DOI_NAN_PAY") {
        const resume = pending.resumePending || {};
        const needColor = pending.needColor;
        const matches = (respondent.hand || []).filter((c) => cardColor(c.suit) === needColor);
        const wantedId = choice.startsWith("HAND:") ? choice.slice(5) : choice;
        const paid = matches.find((c) => c.id === wantedId) || choiceCheapest(state, respondent, matches);
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        if (paid) {
          discardCard(state, respondent.hand.splice(respondent.hand.findIndex((c) => c.id === paid.id), 1)[0]);
          recordAction(state, { type: "DOI_NAN_PAID", casterSeat: pending.doiNanOwnerSeat, targetSeat: respondentSeat,
            skillActivations: [{ name: "Đối Nan", seat: pending.doiNanOwnerSeat }],
            description: `🎭 [Đối Nan]: ${respondent.generalName} bỏ lá cùng màu để đòn tiếp tục.` });
          if (pending.isScroll) {
            resetWaitingState(state);
            return handlePlayCard(state, state.turnSeat, resume.playCardId, resume.playTargetSeat, resume.playPayload);
          }
          return s6170ResumeSlash(state, resume, resume.targetSeat, { skipDoiNan: true });
        }
        resetWaitingState(state);
        return { success: true, state };
      }
      if (pending.skill === "SAT_THAT_MARK") {
        const target = state.players.find((x) => x.seat === pending.targetSeat);
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        if (target && isLivingPlayer(target) && (target.hand || []).length) {
          const chosen = !decline && target.hand.some((c) => c.id === choice) ? choice
            : [...target.hand].sort((a, b) => aiCardKeepValue(target, b, state) - aiCardKeepValue(target, a, state))[0].id;
          s6170(respondent).satThatMark = { targetSeat: target.seat, cardId: chosen };
          recordAction(state, { type: "SAT_THAT_MARK", casterSeat: respondentSeat, targetSeat: target.seat,
            skillActivations: [{ name: "Sát Thát", seat: respondentSeat }],
            description: `🗡️ <b>${respondent.generalName}</b> vào trại địch kích hoạt [Sát Thát], bí mật đánh dấu 1 lá trên tay ${target.generalName}.` });
        }
        resetWaitingState(state);
        return { success: true, state };
      }
      if (pending.skill === "KHAC_BIA_COLLECT") {
        const card = pending.card;
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        if (!decline && choice !== "DECLINE" && card && s6170(respondent).khacBia.length < 2) {
          s6170(respondent).khacBia.push(card);
          recordAction(state, { type: "KHAC_BIA_COLLECT", casterSeat: respondentSeat,
            skillActivations: [{ name: "Khắc Bia", seat: respondentSeat }],
            description: `🪨 <b>${respondent.generalName}</b> kích hoạt [Khắc Bia], khắc lá [${card.name}] thành Bia úp (${s6170(respondent).khacBia.length}/2).` });
        } else if (card && !state._discard.some((c) => c.id === card.id)) {
          state._discard.push(card);
          recordAction(state, { type: "KHAC_BIA_DECLINED", casterSeat: respondentSeat,
            skillActivations: [{ name: "Khắc Bia", seat: respondentSeat }],
            description: `🪨 <b>${respondent.generalName}</b> bỏ qua [Khắc Bia], lá [${card.name}] vào chồng bỏ.` });
        }
        resetWaitingState(state);
        return { success: true, state };
      }
      if (pending.skill === "KHAC_BIA_USE") {
        const bia = s6170(respondent).khacBia;
        const useIdx = !decline && bia.some((c) => c.id === choice) ? bia.findIndex((c) => c.id === choice) : 0;
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        if (bia.length < 2) { resetWaitingState(state); return { success: true, state }; }
        const useCard = bia.splice(useIdx, 1)[0];
        const costBia = bia.splice(0, 1)[0];
        discardCard(state, costBia);
        recordAction(state, { type: "KHAC_BIA_USE", casterSeat: respondentSeat, targetSeat: Number(pending.useTargetSeat) || 0,
          skillActivations: [{ name: "Khắc Bia", seat: respondentSeat }],
          description: `🪨 <b>${respondent.generalName}</b> bỏ 1 Bia, dùng Bia còn lại như [${useCard.name}] theo [Khắc Bia]!` });
        respondent.hand.push(useCard);
        resetWaitingState(state);
        return handlePlayCard(state, respondentSeat, useCard.id, pending.useTargetSeat,
          { ...(pending.usePayload || {}), _doiNanResolved: true, _hamTuResolved: true });
      }
      // CHIEU_DU_PENALTY: người phá Chiêu Dụ tự chọn từng lá / trang bị
      const owner = state.players.find((x) => x.seat === pending.casterSeat) || respondent;
      if (decline || !choice) {
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        // Mặc định hết giờ/bỏ chọn: bỏ phần còn lại theo cách ít thiệt nhất.
        const remaining = Math.max(1, Number(pending.remaining) || 2);
        if (pending.first) s6170ApplyChieuDuPenaltyAuto(state, owner, respondent);
        else {
          const sorted = [...(respondent.hand || [])].sort((a, b) => aiCardKeepValue(respondent, a, state) - aiCardKeepValue(respondent, b, state));
          for (const c of sorted.slice(0, remaining)) {
            const idx = respondent.hand.findIndex((x) => x.id === c.id);
            if (idx >= 0) discardCard(state, respondent.hand.splice(idx, 1)[0]);
          }
          recordAction(state, { type: "CHIEU_DU_PENALTY", casterSeat: owner.seat, targetSeat: respondentSeat,
            skillActivations: [{ name: "Chiêu Dụ", seat: owner.seat }],
            description: `🕊️ <b>${respondent.generalName}</b> đã trả giá phá [Chiêu Dụ] của ${owner.generalName}.` });
        }
        resetWaitingState(state);
        return { success: true, state };
      }
      if (choice.startsWith("EQUIP:")) {
        const eqId = choice.slice(6);
        const idx = (respondent.equipments || []).findIndex((c) => c.id === eqId);
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        if (idx >= 0) discardCard(state, respondent.equipments.splice(idx, 1)[0]);
        else s6170ApplyChieuDuPenaltyAuto(state, owner, respondent);
        if (idx >= 0) recordAction(state, { type: "CHIEU_DU_PENALTY", casterSeat: owner.seat, targetSeat: respondentSeat,
          skillActivations: [{ name: "Chiêu Dụ", seat: owner.seat }],
          description: `🕊️ <b>${respondent.generalName}</b> bỏ 1 trang bị trả giá phá [Chiêu Dụ] của ${owner.generalName}.` });
        resetWaitingState(state);
        return { success: true, state };
      }
      const handId = choice.startsWith("HAND:") ? choice.slice(5) : choice;
      const hIdx = (respondent.hand || []).findIndex((c) => c.id === handId);
      if (hIdx < 0) return { error: "Lá đã chọn không còn trên tay" };
      discardCard(state, respondent.hand.splice(hIdx, 1)[0]);
      const remaining = Math.max(0, (Number(pending.remaining) || 2) - 1);
      state.pendingSkill6170 = null; state.skill6170Prompt = null;
      if (remaining > 0 && (respondent.hand || []).length) {
        resetWaitingState(state);
        if (state.phase === "PLAY") s6170OpenChieuDuPenalty(state, owner, respondent, remaining, false);
        return { success: true, state };
      }
      recordAction(state, { type: "CHIEU_DU_PENALTY", casterSeat: owner.seat, targetSeat: respondentSeat,
        skillActivations: [{ name: "Chiêu Dụ", seat: owner.seat }],
        description: `🕊️ <b>${respondent.generalName}</b> bỏ bài tay trả giá phá [Chiêu Dụ] của ${owner.generalName}.` });
      resetWaitingState(state);
      return { success: true, state };
    }
    const discardFromHand = (pred) => {
      let idx = cardId ? respondent.hand.findIndex((c) => c.id === cardId && pred(c)) : -1;
      if (idx < 0) idx = respondent.hand.findIndex(pred);
      if (idx < 0) return null;
      const c = respondent.hand.splice(idx, 1)[0];
      discardCard(state, c);
      return c;
    };
  
  if (["DO_GIA","DA_VU","DA_VU_SCROLL","CAP_TAP","NGHIEM_HINH_CHOICE","AI_LAO_CHOICE","DU_HANG_OPEN","MAT_VU_PLACE"].includes(pending.skill)) {
    const accepted = payload?.accept !== false && payload?.choice !== "DECLINE" && cardId !== "DECLINE";
    const choice = String(payload?.choice || cardId || "");
    if (pending.skill === "MAT_VU_PLACE") {
      state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
      if (accepted) {
        const idx = respondent.hand.findIndex((c) => c.id === cardId);
        const pick = idx >= 0 ? respondent.hand.splice(idx, 1)[0] : respondent.hand.splice(respondent.hand.length - 1, 1)[0];
        if (pick) { s91100(respondent).matVu = pick;
          recordAction(state, { type: "MAT_VU_PLACED", casterSeat: respondentSeat, skillActivations: [{ name: "Mật Vũ", seat: respondentSeat }],
            description: `🌫️ <b>${respondent.generalName}</b> đặt úp 1 lá làm [Mật Vũ].` }); }
      }
      return handleEndTurnWithSkills(state, respondentSeat);
    }
    if (pending.skill === "NGHIEM_HINH_CHOICE") {
      const target = state.players.find((p) => p.seat === pending.targetSeat);
      state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
      if (target && isLivingPlayer(target)) {
        if (choice === "GIVE_ONE" && (target.hand || []).length) {
          enqueueChoice(state, { kind: "GIVE_HAND", ownerSeat: target.seat, casterSeat: respondentSeat, remaining: 1,
            skillName: "Nghiêm Hình", actionType: "NGHIEM_HINH_GIVE", title: "⚖️ NGHIÊM HÌNH: CHỌN LÁ GIAO",
            desc: `⚖️ Bạn giao 1 lá cho ${respondent.generalName} thay niêm phong [Nghiêm Hình]. Chọn đúng lá sẽ giao; hết giờ hệ thống tự giao lá ít giá trị nhất.`,
            doneDesc: `⚖️ ${target.generalName} giao 1 lá cho <b>${respondent.generalName}</b> thay niêm phong [Nghiêm Hình].` });
          if (state.phase === "PLAY") maybeStartQueued6170Prompt(state);
        } else {
          const kind = choice.replace("SEAL_", "") || pending.kinds?.[0] || "BASIC";
          s91100(target).seal = { kind, ownerSeat: respondentSeat };
          recordAction(state, { type: "NGHIEM_HINH_SEAL", casterSeat: respondentSeat, targetSeat: target.seat, skillActivations: [{ name: "Nghiêm Hình", seat: respondentSeat }],
            description: `⚖️ <b>${respondent.generalName}</b> niêm phong loại bài ${kind === "BASIC" ? "cơ bản" : kind === "SCROLL" ? "Cẩm Nang" : "trang bị"} của ${target.generalName} tới đầu lượt sau (Đỡ/Diệu Kế vẫn dùng được).` });
        }
      }
      return { success: true, state };
    }
    if (pending.skill === "AI_LAO_CHOICE") {
      const revealed = pending.revealed || [];
      state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
      let pick = revealed.find((c) => c.id === choice) || revealed.find((c) => ["SCROLL","EQUIPMENT"].includes(s91100CardKind(c)));
      for (const c of revealed) { if (pick && c.id === pick.id) respondent.hand.push(c); else state._deck.unshift(c); }
      recordAction(state, { type: "AI_LAO_PICK", casterSeat: respondentSeat, skillActivations: [{ name: "Ai Lao", seat: respondentSeat }],
        description: `🐘 <b>${respondent.generalName}</b> nhận viện binh [Ai Lao]: lấy 1 lá Cẩm Nang/trang bị, còn lại xuống đáy chồng bài.` });
      return { success: true, state };
    }
    if (pending.skill === "DU_HANG_OPEN") {
      const finishOpen = () => {
        respondent.s91100.hangMarks = 0; respondent.s91100.hangOwnerSeat = 0; respondent.s91100.hangPenaltyDue = false;
        drawCards(state, respondentSeat, 1);
        recordAction(state, { type: "DU_HANG_OPENED", casterSeat: pending.casterSeat, targetSeat: respondentSeat, skillActivations: [{ name: "Dụ Hàng", seat: pending.casterSeat }],
          description: `🏳️ <b>${respondent.generalName}</b> mở cửa thành hàng, gỡ hết dấu Hàng và rút 1 lá.` });
        state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state);
        return continueTurnStart(state);
      };
      if (choice === "DECLINE" || accepted === false) {
        state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state);
        recordAction(state, { type: "DU_HANG_HELD", casterSeat: pending.casterSeat, targetSeat: respondentSeat, skillActivations: [{ name: "Dụ Hàng", seat: pending.casterSeat }],
          description: `🏳️ <b>${respondent.generalName}</b> quyết giữ thành, vẫn mang dấu Hàng.` });
        return continueTurnStart(state);
      }
      if (pending.step === "HAND2") {
        const firstId = pending.firstHandId;
        const secondId = choice.startsWith("HAND:") ? choice.slice(5) : choice;
        const ids = [firstId, secondId].filter(Boolean);
        for (const id of ids) {
          let idx = respondent.hand.findIndex((c) => c.id === id);
          if (idx < 0) { const c = choiceCheapest(state, respondent, respondent.hand); idx = c ? respondent.hand.findIndex((x) => x.id === c.id) : -1; }
          if (idx >= 0) discardCard(state, respondent.hand.splice(idx, 1)[0]);
        }
        return finishOpen();
      }
      if (choice.startsWith("EQUIP:")) {
        const eqId = choice.slice(6);
        let idx = (respondent.equipments || []).findIndex((c) => c.id === eqId);
        if (idx < 0 && (respondent.equipments || []).length) idx = respondent.equipments.findIndex((c) => c.id === [...respondent.equipments].sort((a,b)=>aiEquipmentValue(respondent,a)-aiEquipmentValue(respondent,b))[0].id);
        if (idx >= 0) { discardCard(state, respondent.equipments.splice(idx, 1)[0]); return finishOpen(); }
      }
      if (choice.startsWith("HAND:") && (respondent.hand || []).length >= 2) {
        const firstId = choice.slice(5);
        if (respondent.hand.some((c) => c.id === firstId)) {
          return s91100Prompt(state, "DU_HANG_OPEN", respondentSeat, pending.casterSeat,
            `🏳️ Đã chọn lá thứ nhất để mở thành. Chọn lá tay thứ hai sẽ bỏ; hết giờ hệ thống tự bỏ lá ít giá trị nhất còn lại.`,
            { skillName: "Dụ Hàng", casterSeat: pending.casterSeat, resumeTurnStart: true, step: "HAND2", firstHandId: firstId,
              title: "🏳️ DỤ HÀNG: CHỌN LÁ THỨ HAI", confirmText: "🏳️ BỎ LÁ NÀY MỞ THÀNH", passText: "ĐỂ HỆ THỐNG TỰ BỎ",
              options: (respondent.hand || []).filter((c) => c.id !== firstId).map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}] (lá 2/2)` })) });
        }
      }
      // AI / hết giờ / lựa chọn cũ: mở thành bằng cách ít thiệt nhất.
      if ((respondent.equipments || []).length && choice !== "DISCARD2") {
        const eq = [...respondent.equipments].sort((a,b)=>aiEquipmentValue(respondent,a)-aiEquipmentValue(respondent,b))[0];
        discardCard(state, respondent.equipments.splice(respondent.equipments.findIndex((c)=>c.id===eq.id),1)[0]);
      } else {
        for (let i = 0; i < 2 && respondent.hand.length; i++) {
          const worst = choiceCheapest(state, respondent, respondent.hand);
          discardCard(state, respondent.hand.splice(respondent.hand.findIndex((c)=>c.id===worst.id),1)[0]);
        }
      }
      return finishOpen();
    }
    if (pending.skill === "DA_VU" || pending.skill === "DA_VU_SCROLL") {
      const daVuChoice = String(payload?.choice || cardId || "");
      if (pending.step !== "EQUIP" && (daVuChoice === "DECLINE" || accepted === false || !respondent.hand.length)) {
        if (pending.skill === "DA_VU") return s6170ResumeSlash(state, pending, pending.targetSeat, { skipDaVu: true });
        state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
        return handlePlayCardWithSkills(state, pending.casterSeat, pending.playCardId, pending.playTargetSeat, pending.playPayload || {});
      }
      if (pending.step !== "EQUIP" && s6170IsHuman(respondent) && (respondent.equipments || []).length > 1) {
        const wantedId = daVuChoice.startsWith("HAND:") ? daVuChoice.slice(5) : daVuChoice;
        const costCard = respondent.hand.find((c) => c.id === wantedId) || choiceCheapest(state, respondent, respondent.hand);
        return s91100Prompt(state, pending.skill, respondentSeat, pending.targetSeat,
          `🌧️ Đã chọn lá tay [${costCard.name}] để lẩn mưa. Chọn trang bị sẽ bỏ thêm; hết giờ hệ thống tự bỏ trang bị ít giá trị nhất.`,
          { ...pending, step: "EQUIP", daVuCostId: costCard.id,
            title: "🌧️ DẠ VŨ: CHỌN TRANG BỊ BỎ", confirmText: "🌧️ BỎ TRANG BỊ NÀY", passText: "ĐỂ HỆ THỐNG TỰ BỎ",
            options: (respondent.equipments || []).map((e) => ({ id: `EQUIP:${e.id}`, label: `🛡️ Bỏ trang bị [${e.name}]` })) });
      }
      const costId = pending.daVuCostId || (daVuChoice.startsWith("HAND:") ? daVuChoice.slice(5) : daVuChoice);
      let idx = respondent.hand.findIndex((c) => c.id === costId);
      if (idx < 0) { const c = choiceCheapest(state, respondent, respondent.hand); idx = c ? respondent.hand.findIndex((x) => x.id === c.id) : -1; }
      if (idx >= 0) discardCard(state, respondent.hand.splice(idx, 1)[0]);
      if ((respondent.equipments || []).length) {
        const eqId = daVuChoice.startsWith("EQUIP:") ? daVuChoice.slice(6) : "";
        let eqIdx = respondent.equipments.findIndex((c) => c.id === eqId);
        if (eqIdx < 0) { const eq = [...respondent.equipments].sort((a,b)=>aiEquipmentValue(respondent,a)-aiEquipmentValue(respondent,b))[0]; eqIdx = respondent.equipments.findIndex((c)=>c.id===eq.id); }
        if (eqIdx >= 0) discardCard(state, respondent.equipments.splice(eqIdx,1)[0]);
      }
      s6170MarkUsed(respondent, "DaVu"); s91100(respondent).daVuHidden = true;
      state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
      recordAction(state, { type: "DA_VU_TRIGGERED", casterSeat: respondentSeat, targetSeat: pending.casterSeat, skillActivations: [{ name: "Dạ Vũ", seat: respondentSeat }],
        description: `🌧️ <b>${respondent.generalName}</b> bỏ 1 lá và 1 trang bị (nếu có) kích hoạt [Dạ Vũ], lẩn vào mưa đêm vô hiệu lá nhắm mình, mất dấu tới đầu lượt sau.` });
      return { success: true, state };
    }
    if (pending.skill === "DO_GIA") {
      const target = state.players.find((p) => p.seat === pending.targetSeat);
      if (!accepted || !target || !isLivingPlayer(target)) {
        state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
        return { success: true, state };
      }
      const idx = respondent.hand.findIndex((c) => c.id === cardId && isSlash(c));
      const cost = idx >= 0 ? respondent.hand.splice(idx, 1)[0] : respondent.hand.splice(respondent.hand.findIndex((c)=>isSlash(c)), 1)[0];
      if (!cost) { state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY"; return { success: true, state }; }
      s6170MarkUsed(respondent, "DoGia");
      state.pendingSkill6170 = null; state.skill6170Prompt = null;
      recordAction(state, { type: "DO_GIA_TRIGGERED", casterSeat: respondentSeat, targetSeat: target.seat, skillActivations: [{ name: "Đỗ Gia", seat: respondentSeat }],
        description: `⚔️ <b>${respondent.generalName}</b> bỏ 1 Trảm kích hoạt [Đỗ Gia] tập hậu ${target.generalName}: phải Đỡ thêm lần nữa hoặc nhận 1 sát thương kỹ năng.` });
      state.activeCard = { ...cost, name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL, element: "NORMAL", doGiaSlash: true, dodgesUsed: 0, casterSeat: respondentSeat, targetSeat: target.seat, damage: 1, requiredDodgeCount: 1, countsTowardTurnSlashLimit: false };
      state.phase = "AWAIT_SLASH_DEFENSE"; state.waitingTargetSeat = target.seat; state.waitingReactionType = "SLASH_DEFENSE";
      state.waitingTimer = 40; state.timerStartAt = Date.now();
      state.slashAttackerSeat = respondentSeat; state.slashTargetSeat = target.seat;
      return { success: true, state };
    }
    if (pending.skill === "CAP_TAP") {
      const capChoice = String(payload?.choice || cardId || "");
      if (capChoice === "DECLINE" || accepted === false) {
        state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
        return { success: true, state };
      }
      const capTargets = () => state.players.filter((x) => isLivingPlayer(x) && x.seat !== respondentSeat && x.seat !== pending.firstTargetSeat && !areTeammatesInState(state, respondentSeat, x.seat) && hasWeaponRange(state, respondentSeat, x.seat));
      if (pending.step === "COST" && capChoice.startsWith("COST:")) {
        const costId = capChoice.slice(5);
        if (!respondent.hand.some((c) => c.id === costId && !isSlash(c))) return { error: "Lá bỏ Cấp Tập không còn hợp lệ" };
        return s91100Prompt(state, "CAP_TAP", respondentSeat, pending.firstTargetSeat,
          `🐎 Đã chọn lá bỏ. Chọn lá Trảm đánh thêm; hết giờ hệ thống tự chọn Trảm ít giá trị nhất.`,
          { ...pending, step: "SLASH", capTapCostId: costId, title: "🐎 CẤP TẬP: CHỌN TRẢM", confirmText: "🐎 DÙNG TRẢM NÀY", passText: "ĐỂ HỆ THỐNG TỰ CHỌN",
            options: (respondent.hand || []).filter((c) => isSlash(c)).map((c) => ({ id: `SLASH:${c.id}`, label: `⚔️ Đánh [${s6170CardLabel(c)}]` })) });
      }
      if (pending.step === "SLASH") {
        const slashId = capChoice.startsWith("SLASH:") ? capChoice.slice(6) : (respondent.hand.find((c) => isSlash(c))?.id || "");
        if (!respondent.hand.some((c) => c.id === slashId && isSlash(c))) return { error: "Lá Trảm Cấp Tập không còn hợp lệ" };
        return s91100Prompt(state, "CAP_TAP", respondentSeat, pending.firstTargetSeat,
          `🐎 Đã chọn lá bỏ và lá Trảm. Chọn mục tiêu địch trong tầm; hết giờ hệ thống tự chọn địch yếu nhất trong tầm.`,
          { ...pending, step: "TARGET", capTapSlashId: slashId, title: "🐎 CẤP TẬP: CHỌN MỤC TIÊU", confirmText: "🐎 TRẢM MỤC TIÊU NÀY", passText: "ĐỂ HỆ THỐNG TỰ CHỌN",
            options: capTargets().map((x) => ({ id: `SEAT:${x.seat}`, label: `🎯 Trảm ${x.generalName} (${x.hp}/${x.maxHp} Máu)` })) });
      }
      state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state); state.phase = "PLAY";
      const costId = pending.capTapCostId || cardId;
      let costIdx = respondent.hand.findIndex((c) => c.id === costId && !isSlash(c));
      if (costIdx < 0) { const c = choiceCheapest(state, respondent, (respondent.hand || []).filter((x) => !isSlash(x))); costIdx = c ? respondent.hand.findIndex((x) => x.id === c.id) : -1; }
      const slashId = pending.capTapSlashId || "";
      let slashCard = respondent.hand.find((c) => c.id === slashId && isSlash(c)) || choiceCheapest(state, respondent, (respondent.hand || []).filter((c) => isSlash(c) && c.id !== respondent.hand[costIdx]?.id));
      if (costIdx < 0 || !slashCard) return { success: true, state };
      const wantedSeat = capChoice.startsWith("SEAT:") ? Number(capChoice.slice(5)) : Number(payload?.targetSeat || payload?.capTapTargetSeat || targetSeat) || 0;
      const targetSeat2 = capTargets().some((x) => x.seat === wantedSeat) ? wantedSeat
        : (capTargets().sort((a,b)=>a.hp-b.hp || a.seat-b.seat)[0]?.seat || 0);
      const target2 = state.players.find((p) => p.seat === targetSeat2);
      if (!target2 || !isLivingPlayer(target2)) return { success: true, state };
      const cost = respondent.hand.splice(costIdx, 1)[0]; discardCard(state, cost);
      slashCard = respondent.hand.find((c) => c.id === slashCard.id);
      if (!slashCard) return { success: true, state };
      s6170MarkUsed(respondent, "CapTap");
      recordAction(state, { type: "CAP_TAP_TRIGGERED", casterSeat: respondentSeat, targetSeat: targetSeat2, skillActivations: [{ name: "Cấp Tập", seat: respondentSeat }],
        description: `🐎 <b>${respondent.generalName}</b> bỏ 1 lá kích hoạt [Cấp Tập], hành quân cấp tốc Trảm thêm ${target2.generalName} không tính giới hạn.` });
      return handlePlayCardWithSkills(state, respondentSeat, slashCard.id, targetSeat2, { capTapSlash: true, anBinh: false });
    }
  }
  if (pending.skill === "HONG_HOC") {
      if (!accepted) return s6170ResumeSlash(state, pending, pending.targetSeat, { skipHongHoc: true });
      const cost = discardFromHand((c) => cardColor(c.suit) === "BLACK");
      if (!cost) return { error: "Hồng Hộc cần bỏ 1 lá Đen" };
      s6170MarkUsed(respondent, "HongHoc");
      recordAction(state, { type: "HONG_HOC_TRIGGERED", casterSeat: respondentSeat, targetSeat: pending.targetSeat,
        skillActivations: [{ name: "Hồng Hộc", seat: respondentSeat }],
        description: `🦢 <b>${respondent.generalName}</b> bỏ lá Đen kích hoạt [Hồng Hộc], gánh đòn Trảm thay đồng minh!` });
      return s6170ResumeSlash(state, pending, respondentSeat,
        { skipHongHoc: true, hongHocRedirected: true, inheritedActiveCard: { ...(pending.options.inheritedActiveCard || {}), hongHocAllySeat: pending.targetSeat } });
    }
    if (pending.skill === "THUYET_KHACH") {
      if (!accepted) return s6170ResumeSlash(state, pending, pending.targetSeat, { skipThuyetKhach: true });
      const cost = discardFromHand((c) => [CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(c.category));
      if (!cost) return { error: "Thuyết Khách cần bỏ 1 lá Cẩm Nang" };
      state.pendingSkill6170 = null; state.skill6170Prompt = null;
      recordAction(state, { type: "THUYET_KHACH_TRIGGERED", casterSeat: respondentSeat,
        skillActivations: [{ name: "Thuyết Khách", seat: respondentSeat }],
        description: `🗣️ <b>${respondent.generalName}</b> bỏ Cẩm Nang kích hoạt [Thuyết Khách], vô hiệu đòn Trảm!` });
      resetWaitingState(state);
      return { success: true, state };
    }
    if (pending.skill === "THIEN_BINH") {
      if (!accepted) return s6170ResumeSlash(state, pending, pending.targetSeat, { skipThienBinh: true });
      const nomen = s6170(respondent).thienBinh.shift();
      if (!nomen) return s6170ResumeSlash(state, pending, pending.targetSeat, { skipThienBinh: true });
      const isRed = cardColor(nomen.suit) === "RED";
      discardCard(state, nomen);
      recordAction(state, { type: isRed ? "THIEN_BINH_SUCCESS" : "THIEN_BINH_FAILED", casterSeat: respondentSeat,
        skillActivations: [{ name: "Thiên Binh", seat: respondentSeat }],
        description: isRed
          ? `👻 <b>${respondent.generalName}</b> lật Hình Nộm [Thiên Binh] ra bài Đỏ, hủy đòn Trảm!`
          : `👻 <b>${respondent.generalName}</b> lật Hình Nộm [Thiên Binh] không phải Đỏ, nộm vỡ, đòn Trảm tiếp tục.` });
      if (isRed) {
        state.pendingSkill6170 = null; state.skill6170Prompt = null;
        resetWaitingState(state);
        return { success: true, state };
      }
      return s6170ResumeSlash(state, pending, pending.targetSeat, { skipThienBinh: true });
    }
    if (pending.skill === "DOI_NAN" || pending.skill === "DOI_NAN_SCROLL") {
      const isScroll = pending.skill === "DOI_NAN_SCROLL";
      if (!accepted) {
        if (isScroll) {
          state.pendingSkill6170 = null; state.skill6170Prompt = null;
          resetWaitingState(state);
          return handlePlayCard(state, pending.casterSeat || state.turnSeat, pending.playCardId, pending.playTargetSeat, pending.playPayload);
        }
        return s6170ResumeSlash(state, pending, pending.targetSeat, { skipDoiNan: true });
      }
      const doiChoice = String(payload?.choice || cardId || "");
      if (doiChoice === "DECLINE") {
        if (isScroll) {
          state.pendingSkill6170 = null; state.skill6170Prompt = null; resetWaitingState(state);
          return handlePlayCard(state, pending.casterSeat || state.turnSeat, pending.playCardId, pending.playTargetSeat, pending.playPayload);
        }
        return s6170ResumeSlash(state, pending, pending.targetSeat, { skipDoiNan: true });
      }
      const wantedCostId = doiChoice.startsWith("HAND:") ? doiChoice.slice(5) : doiChoice;
      let costIdxDn = respondent.hand.findIndex((c) => c.id === wantedCostId);
      if (costIdxDn < 0) { const c = choiceCheapest(state, respondent, respondent.hand); costIdxDn = c ? respondent.hand.findIndex((x) => x.id === c.id) : -1; }
      if (costIdxDn < 0) return { error: "Đối Nan cần bỏ 1 lá" };
      const cost = respondent.hand.splice(costIdxDn, 1)[0]; discardCard(state, cost);
      s6170MarkUsed(respondent, "DoiNan");
      const needColor = cardColor(cost.suit);
      const casterHand = casterP?.hand || [];
      const matchesDn = casterHand.filter((c) => cardColor(c.suit) === needColor);
      if (matchesDn.length > 1 && casterP && s6170IsHuman(casterP)) {
        const resumePending = { ...pending, options: pending.slashOptions || pending.options };
        return s6170Prompt(state, "DOI_NAN_PAY", casterP.seat, respondentSeat,
          `🎭 [Đối Nan] ${respondent.generalName} đã bỏ lá màu ${needColor}. Bạn phải bỏ 1 lá cùng màu để đòn tiếp tục. Chọn đúng lá sẽ bỏ; hết giờ hệ thống tự bỏ lá cùng màu ít giá trị nhất.`,
          { skillName: "Đối Nan", casterSeat: casterP.seat, doiNanOwnerSeat: respondentSeat, needColor, isScroll, resumePending,
            title: "🎭 ĐỐI NAN: CHỌN LÁ CÙNG MÀU BỎ", confirmText: "🎭 BỎ LÁ NÀY", passText: "ĐỂ HỆ THỐNG TỰ BỎ",
            options: matchesDn.map((c) => ({ id: `HAND:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })) });
      }
      const matchCard = choiceCheapest(state, casterP, matchesDn);
      const matchIdx = matchCard ? casterHand.findIndex((c) => c.id === matchCard.id) : -1;
      if (matchIdx >= 0) {
        const paid = casterHand.splice(matchIdx, 1)[0];
        discardCard(state, paid);
        recordAction(state, { type: "DOI_NAN_PAID", casterSeat: respondentSeat, targetSeat: pending.casterSeat,
          skillActivations: [{ name: "Đối Nan", seat: respondentSeat }],
          description: `🎭 [Đối Nan]: ${casterP.generalName} bỏ lá cùng màu để đòn tiếp tục.` });
        if (isScroll) {
          state.pendingSkill6170 = null; state.skill6170Prompt = null;
          resetWaitingState(state);
          return handlePlayCard(state, state.turnSeat, pending.playCardId, pending.playTargetSeat, pending.playPayload);
        }
        return s6170ResumeSlash(state, pending, pending.targetSeat, { skipDoiNan: true });
      }
      recordAction(state, { type: "DOI_NAN_TRIGGERED", casterSeat: respondentSeat, targetSeat: pending.casterSeat,
        skillActivations: [{ name: "Đối Nan", seat: respondentSeat }],
        description: `🎭 <b>${respondent.generalName}</b> kích hoạt [Đối Nan], đối thủ không có lá cùng màu, đòn bị vô hiệu!` });
      state.pendingSkill6170 = null; state.skill6170Prompt = null;
      if (isScroll) {
        const caster2 = state.players.find((x) => x.seat === state.turnSeat);
        const idx2 = caster2?.hand.findIndex((c) => c.id === pending.playCardId);
        if (idx2 >= 0) discardCard(state, caster2.hand.splice(idx2, 1)[0]);
      }
      resetWaitingState(state);
      return { success: true, state };
    }
    if (pending.skill === "HAM_TU") {
      const play = { cardId: pending.playCardId, targetSeat: pending.playTargetSeat, payload: pending.playPayload };
      const casterSeat2 = state.turnSeat;
      state.pendingSkill6170 = null; state.skill6170Prompt = null;
      if (!accepted) {
        resetWaitingState(state);
        return handlePlayCard(state, casterSeat2, play.cardId, play.targetSeat, play.payload);
      }
      const trap = respondent.s6170?.hamTu;
      if (!trap) { resetWaitingState(state); return handlePlayCard(state, casterSeat2, play.cardId, play.targetSeat, play.payload); }
      respondent.s6170.hamTu = null;
      state.pendingHamTuPlay = { casterSeat: casterSeat2, ...play };
      recordAction(state, { type: "HAM_TU_TRIGGERED", casterSeat: respondentSeat, targetSeat: pending.targetSeat,
        skillActivations: [{ name: "Hàm Tử", seat: respondentSeat }],
        description: `⚔️ <b>${respondent.generalName}</b> lật Phục Binh [Hàm Tử] Trảm ${casterP?.generalName || "địch"}!` });
      resetWaitingState(state);
      return startSlashResolution(state, { ...trap }, respondentSeat, pending.targetSeat,
        { countsTowardTurnSlashLimit: false, hamTuResumePlay: true });
    }
    return { error: "Kỹ năng không xác định" };
  }

  if (state.phase === "AWAIT_SKILL_7180") {
    const pending = state.pendingSkill7180;
    if (!pending || pending.ownerSeat !== respondentSeat) return { error: "Kỹ năng không còn hiệu lực" };
    state.pendingSkill7180 = null; state.skill7180Prompt = null;
    if (pending.skill === "DO_BAN") {
      const doBanChoice = String(payload?.choice || cardId || "");
      if (doBanChoice === "DECLINE" || accepted === false) { resetWaitingState(state); return { success: true, state }; }
      if (pending.step === "SLASH" && doBanChoice.startsWith("SLASH:")) {
        const slashId = doBanChoice.slice(6);
        if (!respondent.hand.some((c) => c.id === slashId && isSlash(c))) return { error: "Lá Trảm Đồ Bàn không còn hợp lệ" };
        return s7180Prompt(state, "DO_BAN", respondentSeat, pending.targetSeat,
          `⚔️ Đã chọn Trảm đánh tiếp. Chọn lá sẽ bỏ để kích hoạt [Đồ Bàn]; hết giờ hệ thống tự bỏ lá ít giá trị nhất còn lại.`,
          { skillName: "Đồ Bàn", step: "COST", doBanSlashId: slashId, title: "⚔️ ĐỒ BÀN: CHỌN LÁ BỎ", confirmText: "⚔️ BỎ LÁ NÀY ĐÁNH TIẾP", passText: "ĐỂ HỆ THỐNG TỰ BỎ",
            options: (respondent.hand || []).filter((c) => c.id !== slashId).map((c) => ({ id: `COST:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}]` })) });
      }
      const ids = parseSkillCardIds(cardId);
      let slashIdx = respondent.hand.findIndex((c) => c.id === pending.doBanSlashId && isSlash(c));
      if (slashIdx < 0) slashIdx = respondent.hand.findIndex((c) => ids.includes(c.id) && isSlash(c));
      if (slashIdx < 0) { const c = choiceCheapest(state, respondent, (respondent.hand || []).filter((x) => isSlash(x))); slashIdx = c ? respondent.hand.findIndex((x) => x.id === c.id) : -1; }
      const wantedCostId = doBanChoice.startsWith("COST:") ? doBanChoice.slice(5) : "";
      let costIdx = respondent.hand.findIndex((c, i) => i !== slashIdx && c.id === wantedCostId);
      if (costIdx < 0) costIdx = respondent.hand.findIndex((c, i) => i !== slashIdx && ids.includes(c.id));
      if (costIdx < 0) { const c = choiceCheapest(state, respondent, (respondent.hand || []).filter((x, i) => i !== slashIdx)); costIdx = c ? respondent.hand.findIndex((x) => x.id === c.id) : -1; }
      if (slashIdx < 0 || costIdx < 0) { resetWaitingState(state); return { error: "Đồ Bàn cần bỏ 1 lá và đánh thêm 1 Trảm" }; }
      const slashCard = respondent.hand[slashIdx];
      const cost = respondent.hand[costIdx];
      respondent.hand = respondent.hand.filter((c) => c.id !== slashCard.id && c.id !== cost.id);
      discardCard(state, cost);
      recordAction(state, { type: "DO_BAN_TRIGGERED", casterSeat: respondentSeat, targetSeat: pending.targetSeat,
        skillActivations: [{ name: "Đồ Bàn", seat: respondentSeat }],
        description: `⚔️ <b>${respondent.generalName}</b> bỏ 1 lá kích hoạt [Đồ Bàn], Trảm tiếp cùng mục tiêu!` });
      resetWaitingState(state);
      return startSlashResolution(state, { ...slashCard }, respondentSeat, pending.targetSeat,
        { countsTowardTurnSlashLimit: false, inheritedActiveCard: { doBanSecond: true } });
    }
    if (pending.skill === "MAT_HIEU") {
      const mh = respondent.s7180?.matHieu;
      if (!mh) { resetWaitingState(state); return continueTurnStart(state); }
      if (accepted) {
        resetWaitingState(state);
        s7180FireMatHieu(state, respondent);
      } else {
        mh.due = false; mh.hoan = true;
        recordAction(state, { type: "MAT_HIEU_DELAY", casterSeat: respondentSeat, targetSeat: mh.targetSeat,
          skillActivations: [{ name: "Mật Hiệu", seat: respondentSeat }],
          description: `🎆 <b>${respondent.generalName}</b> do dự, hoãn [Mật Hiệu] thêm 1 vòng.` });
        resetWaitingState(state);
      }
      if (state.turnStart) return continueTurnStart(state);
      return { success: true, state };
    }
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_SKILL_8190") {
    return s8190Respond(state, respondentSeat, Boolean(accepted), cardId, targetCardId, cardIds, targetSeat, payload);
  }
  if (state.phase === "AWAIT_UAT_KHI_PRESELECT") {
    const chosen = Number(targetSeat || cardId || targetCardId || payload?.targetSeat) || 0;
    if (!accepted || !chosen) return resolveUatKhiPreselect(state, respondentSeat, lowestHpAllySeat(state, respondentSeat), true);
    const target = state.players.find((p) => p.seat === chosen);
    if (!target || !isLivingPlayer(target) || target.seat === respondentSeat) return { error:"Hãy chọn 1 người còn sống cho Uất Khí" };
    return resolveUatKhiPreselect(state, respondentSeat, chosen, false);
  }

  if (state.phase === "AWAIT_WATER_WEAPON") {
    const pending = state.pendingWaterSlash;
    if (!pending || pending.casterSeat !== respondentSeat) return { error:"Đòn Trảm chờ kích hoạt không còn hợp lệ" };
    state.pendingWaterSlash = null;
    const slash = { ...pending.slashCard, waterWeaponResolved:true };
    if (accepted && firstEquipmentHook(respondent, 'optionalWaterSlash', { slash })?.value) {
      Object.assign(slash, { name:"Trảm Thủy", subType:CARD_SUBTYPES.ATTACK_WATER, element:"WATER", waterWeaponConvert:true });
      const entry = state.tableCards?.findLast(e=>e.pending && e.card.id===slash.id);
      if (entry) Object.assign(entry.card, { name:slash.name, subType:slash.subType });
    }
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    state.activeCard = null;
    recordAction(state, { type:"WATER_WEAPON_CHOICE", casterSeat:respondentSeat, targetSeat:pending.targetSeat,
      description:slash.subType===CARD_SUBTYPES.ATTACK_WATER ? `🌊 ${respondent.generalName} kích hoạt [Thủy Kích Bạch Đằng]: Trảm Thủy!` : `${respondent.generalName} giữ đòn Trảm thường.` });
    return startSlashResolution(state, slash, pending.casterSeat, pending.targetSeat, pending.options);
  }

  // HEROES_41_50_RESPOND_ACTIONS_REAL
  if (state.phase === "AWAIT_DAI_VIET_COLOR") {
    const rawColor = String(targetCardId || payload?.targetCardId || payload?.color || cardId || "").trim().toUpperCase();
    const chosenColor = rawColor.replace(/^DAI_VIET:/, "");
    if (!accepted || !["RED", "ORANGE", "BLUE", "BLACK"].includes(chosenColor)) {
      return { error: "Đại Việt: hãy chọn màu Đỏ, Cam, Xanh Dương hoặc Đen" };
    }
    respondent.daiVietColor = chosenColor;
    respondent.turnPlayedColors = [];
    recordAction(state, {
      type: "DAI_VIET_COLOR_CHOSEN",
      casterSeat: respondentSeat,
      color: chosenColor,
      skillActivations: [{ name: "Đại Việt", seat: respondentSeat }],
      description: `👑 <b>${respondent.generalName}</b> chọn màu bài <b>${{RED:"Đỏ",ORANGE:"Cam",BLUE:"Xanh Dương",BLACK:"Đen"}[chosenColor]||chosenColor}</b> cho [Đại Việt] trong lượt này.`
    });
    resetWaitingState(state);
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_TARGET_CARD" && state.targetCardSelection?.effectType === "DAI_VIET_COLOR") {
    const token = targetCardId || cardId || payload?.targetCardId || "";
    const color = String(token).replace(/^DAI_VIET:/, "").toUpperCase();
    if (!accepted || !["RED", "ORANGE", "BLUE", "BLACK"].includes(color)) return { error: "Đại Việt: hãy chọn một màu bài" };
    respondent.daiVietColor = color;
    respondent.turnPlayedColors = [];
    state.targetCardSelection = null;
    resetWaitingState(state);
    recordAction(state, { type: "DAI_VIET_COLOR_CHOSEN", casterSeat: respondentSeat, color, skillActivations: [{ name: "Đại Việt", seat: respondentSeat }], description: `👑 <b>${respondent.generalName}</b> chọn màu <b>${{RED:"Đỏ",ORANGE:"Cam",BLUE:"Xanh Dương",BLACK:"Đen"}[color]||color}</b> cho [Đại Việt].` });
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_CAN_GIAN") {
    if (state.waitingTargetSeat !== respondentSeat) return { error: "Không phải lượt Can Gián của bạn" };
    const pending = state.pendingCanGian;
    if (accepted) {
      if (!cardId) {
        return { error: "Vui lòng chọn 1 lá bài màu Đỏ trên tay để Can Gián" };
      }
      const idx = (respondent.hand || []).findIndex((c) => (c.id === cardId || c.name === cardId));
      if (idx < 0) {
        return { error: "Không tìm thấy lá bài đã chọn trên tay" };
      }
      const chosenCard = respondent.hand[idx];
      if (cardColor(chosenCard.suit) !== "RED") {
        return { error: "Lá bài chọn để Can Gián phải là bài màu Đỏ" };
      }
      state.pendingCanGian = null;
      const discarded = respondent.hand.splice(idx, 1)[0];
      discardCard(state, discarded);
      if (pending?.card) discardCard(state, pending.card);
      recordAction(state, {
        type: "CAN_GIAN_TRIGGERED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Can Gián", seat: respondentSeat }],
        description: `📜 <b>${respondent.generalName}</b> kích hoạt [Can Gián], bỏ ${formatCardText(discarded)} để hủy bỏ hoàn toàn cẩm nang ${formatCardText(pending?.card)}!`
      });
      if (pending?.sourceType === "THANG_MOC") {
        return resumeAfterThangMoc(state, pending.originalTurnSeat);
      }
      resetWaitingState(state);
      return { success: true, state };
    }

    // Can Gián declined -> attach delayed scroll normally
    state.pendingCanGian = null;
    if (pending) {
      const attachTarget = state.players.find((p) => p.seat === pending.targetSeat);
      if (attachTarget && heroHasSkill(attachTarget, "THIEN_CAM") && attachTarget.hp <= 2) {
        discardCard(state, pending.card);
        recordAction(state, { type: "THIEN_CAM_BLOCKED", casterSeat: pending.casterSeat, targetSeat: attachTarget.seat,
          skillActivations: [{ name: "Thiên Cảm", seat: attachTarget.seat }],
          description: `🌙 ${attachTarget.generalName} kích hoạt [Thiên Cảm], không thể bị đặt Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.` });
      } else if (attachTarget) {
        attachTarget.judgements = attachTarget.judgements || [];
        pending.card.attachedBySeat = pending.casterSeat;
        attachTarget.judgements.push(pending.card);
        recordAction(state, {
          type: "DELAYED_SCROLL_ATTACHED",
          casterSeat: pending.casterSeat,
          targetSeat: attachTarget.seat,
          cardId: pending.card.id,
          cardName: pending.card.name,
          description: `⚡ <b>${respondent.generalName}</b> không can gián; cẩm nang trì hoãn ${formatCardText(pending.card)} đã gài vào khu phán xét của <b>${attachTarget.generalName}</b>!`
        });
      }
    }
    if (pending?.sourceType === "THANG_MOC") {
      return resumeAfterThangMoc(state, pending.originalTurnSeat);
    }
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_KHUYEN_NONG") {
    if (state.waitingTargetSeat !== respondentSeat) return { error: "Không phải lượt phản hồi Khuyến Nông của bạn" };
    if (!resolveKhuyenNong(state, accepted, respondentSeat)) return { error: "Khuyến Nông không còn hiệu lực" };
    return { success: true, state };
  }

  if (state.phase === "AWAIT_THU_PHAP_DISCARD") {
    const chosenId = cardId || (Array.isArray(cardIds) ? cardIds[0] : (Array.isArray(payload?.cardIds) ? payload.cardIds[0] : null));
    if (!chosenId) return { error: "Thủ Pháp yêu cầu bỏ đúng 1 lá bài" };
    return handleDiscardCards(state, respondentSeat, [chosenId]);
  }

  if (state.phase === "AWAIT_PHU_TRAN_DISCARD") {
    const chosenId = cardId || (Array.isArray(cardIds) ? cardIds[0] : (Array.isArray(payload?.cardIds) ? payload.cardIds[0] : null));
    if (!chosenId) return { error: "Phù Trấn yêu cầu bỏ đúng 1 lá bài" };
    return handleDiscardCards(state, respondentSeat, [chosenId]);
  }

  if (state.phase === "AWAIT_CHUYEN_CHE_RESPOND") {
    if (state.waitingTargetSeat !== respondentSeat) return { error: "Không phải lượt phản hồi Chuyên Chế của bạn" };
    if (accepted) {
      if (!cardId) return { error: "Cần chọn 1 lá Trảm để hóa giải Chuyên Chế" };
      const choice = findReactionSlashChoice(respondent, cardId);
      const consumed = consumeReactionSlashChoice(respondent, choice);
      if (!consumed) return { error: "Lá Trảm phản hồi Chuyên Chế không hợp lệ" };
      if (consumed) {
        const slashCard = consumed.card;
        discardCard(state, slashCard);
        recordSeatMatchStat(state, respondentSeat, "cardsPlayed", 1);
        recordAction(state, {
          type: "CHUYEN_CHE_SLASH_SUCCESS",
          casterSeat: respondentSeat,
          skillActivations: [{ name: "Chuyên Chế", seat: respondentSeat }],
          cardId: slashCard.id,
          cardName: slashCard.name,
          description: `⚔️ <b>${respondent.generalName}</b> đã đánh ra ${formatCardText(slashCard)} để hóa giải [Chuyên Chế]!`
        });
        state.chuyenCheSourceSeat = null;
        resetWaitingState(state);
        state.phase = "PLAY";
        return { success: true, state };
      }
    }
    // Declined or no slash -> lose 1 HP
    recordAction(state, {
      type: "CHUYEN_CHE_FAILED",
      casterSeat: respondentSeat,
      skillActivations: [{ name: "Chuyên Chế", seat: respondentSeat }],
      description: `⚔️ <b>${respondent.generalName}</b> không ra Trảm, tự mất 1 Máu từ [Chuyên Chế]!`
    });
    const attackerSeat = Number(state.chuyenCheSourceSeat) || Number(state.turnSeat) || 0;
    state.chuyenCheSourceSeat = null;
    state.phase = "PLAY";
    respondent.hp -= 1;
    recordDamageFeedback(state, respondentSeat, 1);
    if (heroHasSkill(respondent, "HUYNH_TRUONG")) (state.huynhTruongQueue ||= []).push({ seat: respondentSeat });
    if (heroHasSkill(respondent, "COT_KINH")) (state.cotKinhQueue ||= []).push({ seat: respondentSeat });
    if (respondent.hp <= 2 && heroHasSkill(respondent, "THIEN_CAM") && hasDelayedScroll(respondent)) {
      for (const card of respondent.judgements.splice(0)) discardCard(state, card, true);
      recordAction(state, { type: "THIEN_CAM_CLEARED", casterSeat: respondentSeat, skillActivations: [{ name: "Thiên Cảm", seat: respondentSeat }], description: `🌙 ${respondent.generalName} kích hoạt [Thiên Cảm], bỏ toàn bộ Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.` });
    }
    if (heroHasSkill(respondent, "AP_PHU")) {
      drawCards(state, respondentSeat, 1, true);
      const slashIndex = (state._discard || []).findIndex(isSlash);
      const recovered = slashIndex >= 0 ? state._discard.splice(slashIndex, 1)[0] : null;
      if (recovered) respondent.hand.push(recovered);
      recordAction(state, { type: "AP_PHU_TRIGGERED", casterSeat: respondentSeat, skillActivations: [{ name: "Ấp Phụ", seat: respondentSeat }], description: `📜 ${respondent.generalName} kích hoạt [Ấp Phụ], rút 1 lá${recovered ? ` và thu hồi ${formatCardText(recovered)} từ mộ bài` : ""}.` });
    }
    triggerHichNghiaHpLoss(state, respondentSeat);
    const loss = { targetSeat: respondentSeat, attackerSeat, finalDamage: 1 };
    if (state.phase !== "PLAY") {
      if (respondent.hp <= 0) state.pendingAfterNearDeath = { type: "TARGET_NEAR_DEATH", ...loss };
      return { success: true, state };
    }
    if (respondent.hp <= 0) {
      if (startHichNghiaRevivePrompt(state, respondent, loss)) return { success: true, state };
      if (respondent.hp <= 0 && enterNearDeathFlow(state, respondent, loss)) return { success: true, state };
    }
    if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
      state.pendingAfterUatKhi = { type: "RESET_WAITING" };
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (state.phase === "PLAY") resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_BON_PHAN") {
    if (state.waitingTargetSeat !== respondentSeat) return { error: "Không phải lượt Bổn Phận của bạn" };
    const destSeat = Number(targetSeat) || Number(targetCardId) || 0;
    if (accepted) {
      if (!cardId || !destSeat) {
        return { error: "Cần chọn 1 lá bài và 1 người chơi khác cho Bổn Phận" };
      }
      const normalizedCardToken = String(cardId).startsWith("EQUIPMENT:") ? String(cardId).slice("EQUIPMENT:".length) : String(cardId);
      const target = state.players.find((p) => p.seat === destSeat);
      if (!target || target.seat === respondentSeat || !isLivingPlayer(target)) {
        return { error: "Người nhận Bổn Phận không hợp lệ" };
      }
      const handIdx = (respondent.hand || []).findIndex((c) => c.id === normalizedCardToken || c.name === normalizedCardToken);
      const equipIdx = handIdx < 0
        ? (respondent.equipments || []).findIndex((c) => c.id === normalizedCardToken || c.name === normalizedCardToken)
        : -1;
      if (handIdx < 0 && equipIdx < 0) {
        return { error: "Lá bài trao cho Bổn Phận không còn hợp lệ" };
      }
      const givenFromEquip = equipIdx >= 0;
      const givenCard = givenFromEquip
        ? respondent.equipments.splice(equipIdx, 1)[0]
        : respondent.hand.splice(handIdx, 1)[0];
      target.hand = target.hand || [];
      target.hand.push(givenCard);
      recordAction(state, {
        type: "BON_PHAN_GIFT",
        casterSeat: respondentSeat,
        targetSeat: target.seat,
        fromEquipment: givenFromEquip,
        cardId: givenCard.id,
        cardName: givenCard.name,
        skillActivations: [{ name: "Bổn Phận", seat: respondentSeat }],
        description: `📜 <b>${respondent.generalName}</b> kích hoạt [Bổn Phận], trao ${formatCardText(givenCard)}${givenFromEquip ? " (đang trang bị)" : ""} cho <b>${target.generalName}</b>!`
      });

      const flippedCard = drawJudgementCard(state);
      if (flippedCard) {
        const rawRank = flippedCard.rank;
        const rankNum = (rawRank !== undefined && rawRank !== null && rawRank !== "") ? Number(rawRank) : NaN;
        let outcomeText = "không kích hoạt thêm hiệu ứng";
        if (Number.isFinite(rankNum) && rankNum > 5) {
          drawCards(state, respondentSeat, 3);
          outcomeText = "lớn hơn 5 -> rút 3 lá bài";
        } else if (Number.isFinite(rankNum) && rankNum < 3) {
          const healed = healPlayerHp(state, respondent, 1);
          if (healed > 0) {
            triggerKhuyenNong(state, respondentSeat);
            outcomeText = `nhỏ hơn 3 -> hồi 1 Máu (${respondent.hp}/${respondent.maxHp})`;
          } else {
            outcomeText = "nhỏ hơn 3 (đã đầy Máu nên không hồi thêm)";
          }
        }
        recordAction(state, {
          type: "BON_PHAN_FLIP",
          casterSeat: respondentSeat,
          cardId: flippedCard.id,
          cardName: flippedCard.name,
          judgeCard: cardSummary(flippedCard),
          skillActivations: [{ name: "Bổn Phận", seat: respondentSeat }],
          description: `📜 <b>${respondent.generalName}</b> lật ${formatCardText(flippedCard)} theo [Bổn Phận]: ${outcomeText}!`
        });
      }
    }
    resetWaitingState(state);
    state.phase = "PLAY";
    return handleEndTurn(state, respondentSeat);
  }

  if (state.phase === "AWAIT_THANG_MOC") {
    if (state.waitingTargetSeat !== respondentSeat) return { error: "Không phải lượt Thang Mộc của bạn" };
    const originalTurnSeat = state.thangMocCasterSeat || state.turnSeat;
    state.thangMocCasterSeat = null;
    state.pendingThangMoc = null;
    if (accepted) {
      drawCards(state, respondentSeat, 2);
      const available = getAvailableThangMocScrolls(state, respondentSeat);
      if (available.length > 0) {
        const chosenSub = cardId || targetCardId || payload?.subType || payload?.cardId;
        const chosen = (chosenSub ? available.find((s) => s.subType === Number(chosenSub) || s.name === chosenSub || String(s.subType) === String(chosenSub)) : null) || available[0];
        const delayCard = {
          id: `THANG_MOC_${respondentSeat}_${Date.now()}`,
          name: chosen.name,
          suit: "Đen",
          rank: 9,
          category: CARD_CATEGORIES.DELAYED_SCROLL,
          subType: chosen.subType,
          attachedBySeat: respondentSeat,
          desc: chosen.name
        };

        const canGianPlayer = state.players.find(p => isLivingPlayer(p) && heroHasSkill(p, "CAN_GIAN") && (p.hand || []).some(c => cardColor(c.suit) === "RED"));
        if (canGianPlayer) {
          state.pendingCanGian = {
            card: delayCard,
            casterSeat: respondentSeat,
            targetSeat: respondentSeat,
            sourceType: "THANG_MOC",
            originalTurnSeat
          };
          state.phase = "AWAIT_CAN_GIAN";
          state.waitingTargetSeat = canGianPlayer.seat;
          state.waitingReactionType = "CAN_GIAN";
          state.waitingTimer = 40;
          state.timerStartAt = Date.now();
          recordAction(state, {
            type: "THANG_MOC_ATTACH_PROMPT",
            casterSeat: respondentSeat,
            cardId: delayCard.id,
            cardName: delayCard.name,
            skillActivations: [{ name: "Thang Mộc", seat: respondentSeat }],
            description: `📜 <b>${respondent.generalName}</b> kích hoạt [Thang Mộc], rút 2 lá bài và chọn gài <b>${delayCard.name}</b>!`
          });
          recordAction(state, {
            type: "AWAIT_CAN_GIAN",
            targetSeat: canGianPlayer.seat,
            cardId: delayCard.id,
            cardName: delayCard.name,
            description: `📜 Chờ <b>${canGianPlayer.generalName}</b> quyết định kích hoạt [Can Gián] đối với cẩm nang ${formatCardText(delayCard)}!`
          });
          return { success: true, state };
        }

        respondent.judgements = respondent.judgements || [];
        if (heroHasSkill(respondent, "THIEN_CAM") && respondent.hp <= 2) {
          recordAction(state, { type: "THIEN_CAM_BLOCKED", casterSeat: respondentSeat, targetSeat: respondentSeat,
            skillActivations: [{ name: "Thiên Cảm", seat: respondentSeat }],
            description: `🌙 ${respondent.generalName} kích hoạt [Thiên Cảm], không thể bị đặt Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.` });
          return continueTurnStart(state);
        }
        respondent.judgements.push(delayCard);
        recordAction(state, {
          type: "THANG_MOC_ATTACHED",
          casterSeat: respondentSeat,
          cardId: delayCard.id,
          cardName: delayCard.name,
          skillActivations: [{ name: "Thang Mộc", seat: respondentSeat }],
          description: `📜 <b>${respondent.generalName}</b> kích hoạt [Thang Mộc], rút 2 lá bài và tự gài <b>${delayCard.name}</b> vào khu phán xét của mình!`
        });
      }
    } else {
      recordAction(state, {
        type: "THANG_MOC_DECLINED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Thang Mộc", seat: respondentSeat }],
        description: `📜 ${respondent.generalName} không kích hoạt [Thang Mộc].`
      });
    }
    return resumeAfterThangMoc(state, originalTurnSeat);
  }

  if (state.phase === "AWAIT_DAN_CAU") {
    const active = state.activeCard || {};
    const targetSeat = Number(active.forcedTargetSeat) || 0;
    if (accepted && cardId) {
      const choice = findReactionSlashChoice(respondent, cardId);
      if (!choice) return { error: "Dẫn Cầu cần đánh một lá Trảm hợp lệ" };
      const consumed = consumeReactionSlashChoice(respondent, choice);
      let slash = consumed.card;
      if (consumed.isSonChien) {
        slash = { ...slash, name: "Trảm Hỏa", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_FIRE, element: "FIRE", sonChienConvert: true };
      } else if (consumed.isThanChinh) {
        slash = { ...slash, name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL, element: "NORMAL", thanChinhConvert: true };
      } else if (consumed.isTienThoai) {
        slash = { ...slash, name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL, element: "NORMAL", originalCardName: "Đỡ", tienThoaiConvert: { from: "Đỡ", to: "Trảm" } };
      } else if (consumed.isCocNgam) {
        slash = { ...slash, name: "Trảm Thủy", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_WATER, element: "WATER", cocNgamConvert: true };
      }
      recordSeatMatchStat(state, respondentSeat, "cardsPlayed", 1);
      recordAction(state, {
        type: "DAN_CAU_SLASH_CONFIRMED",
        casterSeat: respondentSeat,
        targetSeat: targetSeat,
        cardName: slash.name,
        skillActivations: [{ name: "Dẫn Cầu", seat: Number(active.casterSeat) || respondentSeat }],
        description: `⚔️ ${respondent.generalName} dùng [${slash.name}] Trảm ${state.players.find((p) => p.seat === targetSeat)?.generalName || "mục tiêu"} theo Dẫn Cầu.`
      });
      return startSlashResolution(state, slash, respondentSeat, targetSeat, {
        countsTowardTurnSlashLimit: false,
        actionType: "DAN_CAU_SLASH"
      });
    }
    const owner = state.players.find((player) => player.seat === Number(active.casterSeat));
    recordAction(state, {
      type: "DAN_CAU_REFUSED",
      casterSeat: respondentSeat,
      targetSeat: owner?.seat || 0,
      skillActivations: owner?.seat ? [{ name: "Dẫn Cầu", seat: owner.seat }] : [],
      description: `🌉 ${respondent.generalName} không đánh Trảm, để ${owner?.generalName || "Kiều Công Tiễn"} cướp 2 lá trong vùng chơi.`
    });
    state.danCauStealPending = { ownerSeat: owner?.seat || 0, targetSeat: respondentSeat, remaining: 2, stolen: [] };
    return startDanCauStealPrompt(state);
  }

  if (state.phase === "AWAIT_DOAN_MENH") {
    const pending = state.pendingDoanMenh;
    if (!pending || pending.helperSeat !== respondentSeat || !heroHasSkill(respondent, "DOAN_MENH")) {
      return { error: "Đoản Mệnh không còn hiệu lực" };
    }
    state.pendingDoanMenh = null;
    return resolveDoanMenhDamage(state, pending, Boolean(accepted));
  }

  if (state.phase === "AWAIT_NGHIA_TU") {
    const pending = state.pendingNghiaTu;
    if (!pending || pending.helperSeats?.[0] !== respondentSeat || !heroHasSkill(respondent, "NGHIA_TU")) {
      return { error: "Nghĩa Tử không còn hiệu lực" };
    }
    pending.helperSeats.shift();
    if (accepted) {
      const rawIds = Array.isArray(cardIds) && cardIds.length > 0 ? cardIds : (cardId ? [cardId] : []);
      const selectedIds = [...new Set(rawIds.filter(Boolean))];
      if (selectedIds.length !== 1) {
        pending.helperSeats.unshift(respondentSeat);
        return { error: "Nghĩa Tử cần chọn đúng 1 lá bài trên tay" };
      }
      const indexes = selectedIds.map((id) => respondent.hand.findIndex((card) => card.id === id));
      if (indexes.some((index) => index < 0)) {
        pending.helperSeats.unshift(respondentSeat);
        return { error: "Lá bài dùng cho Nghĩa Tử không còn hợp lệ" };
      }
      const discarded = indexes.sort((left, right) => right - left).map((index) => respondent.hand.splice(index, 1)[0]);
      for (const card of discarded) discardCard(state, card);
      respondent.usedSkills = respondent.usedSkills || {};
      respondent.usedSkills.NghiaTuRound = true;
      state.pendingNghiaTu = null;
      const helperDamage = applyDamageToPlayer(state, respondentSeat, 1, "Nghĩa Tử", "NORMAL", false, {
        attackerSeat: Number(pending.attackerSeat) || Number(state.activeCard?.casterSeat) || Number(state.turnSeat) || 0,
        skipNghiaTu: true
      });
      drawCards(state, respondentSeat, 2, true); // Nghia Tu nerf 40/60
      const skillActivations = [{ name: "Nghĩa Tử", seat: respondentSeat }];
      recordAction(state, {
        type: "NGHIA_TU_TRIGGERED",
        casterSeat: respondentSeat,
        targetSeat: pending.targetSeat,
        skillActivations,
        description: `🛡️ ${respondent.generalName} bỏ 1 lá kích hoạt [Nghĩa Tử], chịu thay 1 sát thương cho ${state.players.find((p) => p.seat === pending.targetSeat)?.generalName || "đồng đội"} và rút 2 lá bài.`
      });
      if (helperDamage.enteredNearDeath || state.phase === "AWAIT_TRUNG_KIEN") {
        state.pendingAfterNearDeath = { type: "NGHIA_TU_RESUME", pending };
        return { success: true, state };
      }
      return resumeNghiaTuDamage(state, pending, 1);
    }
    const nextSeat = pending.helperSeats[0];
    if (nextSeat) {
      state.waitingTargetSeat = nextSeat;
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      return { success: true, state };
    }
    state.pendingNghiaTu = null;
    return resumeNghiaTuDamage(state, pending, 0);
  }

  if (state.phase === "AWAIT_NGHICH_Y") {
    if (accepted) return { error: "Nghịch Ý cần chọn mục tiêu và lá bỏ" };
    const pending = state.pendingNghichY;
    if (!pending) return { error: "Nghịch Ý không còn đòn Trảm đang chờ" };
    state.pendingNghichY = null;
    return startSlashResolution(state, pending.slashCard, pending.casterSeat, respondentSeat, pending.options);
  }

  if (state.phase === "AWAIT_AN_TICH") {
    if (!heroHasSkill(respondent, "AN_TICH")) return { error: "Ẩn Tích không còn hiệu lực" };
    if ((respondent.anTichCards || []).length >= 3) return { error: "Ẩn Tích chỉ tích tối đa 3 lá Ẩn" };
    if (accepted) {
      const index = respondent.hand.findIndex((card) => card.id === cardId);
      if (index < 0) return { error: "Ẩn Tích cần chọn 1 lá trên tay" };
      respondent.anTichCards = respondent.anTichCards || [];
      respondent.anTichCards.push(respondent.hand.splice(index, 1)[0]);
      recordAction(state, { type: "AN_TICH_HIDDEN", casterSeat: respondentSeat, skillActivations: [{ name: "Ẩn Tích", seat: respondentSeat }], description: `🌫️ ${respondent.generalName} đặt úp 1 lá làm [Ẩn] (${respondent.anTichCards.length}/3).` });
    }
    respondent.usedSkills = respondent.usedSkills || {};
    respondent.usedSkills.AnTichResolved = true;
    resetWaitingState(state);
    return handleEndTurn(state, respondentSeat);
  }

  if (state.phase === "AWAIT_CHINH_THONG_TARGET") {
    if (!state.turnStart || state.turnStart.seat !== respondentSeat || !heroHasSkill(respondent, "CHINH_THONG")) {
      return { error: "Chính Thống không còn hiệu lực" };
    }
    if (accepted) return { error: "Hãy chọn 1 người chơi khác cho Chính Thống" };
    recordAction(state, { type: "CHINH_THONG_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "Chính Thống", seat: respondentSeat }], description: `📜 ${respondent.generalName} không kích hoạt [Chính Thống].` });
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_CHINH_THONG_GIVE") {
    const selection = state.chinhThongSelection;
    if (!selection || selection.targetSeat !== respondentSeat) return { error: "Chính Thống không còn hiệu lực" };
    const owner = state.players.find((player) => player.seat === selection.ownerSeat);
    if (!isLivingPlayer(owner)) return { error: "Người dùng Chính Thống không còn hợp lệ" };
    if (accepted) {
      const index = respondent.hand.findIndex((card) => card.id === cardId);
      if (index < 0) return { error: "Cần chọn 1 lá trên tay để giao" };
      const given = respondent.hand.splice(index, 1)[0];
      owner.hand.push(given);
      recordAction(state, {
        type: "CHINH_THONG_GIVE",
        casterSeat: owner.seat,
        targetSeat: respondentSeat,
        cardId: given.id,
        cardName: given.name,
        skillActivations: [{ name: "Chính Thống", seat: owner.seat }],
        description: `📜 ${respondent.generalName} giao 1 lá cho ${owner.generalName} theo [Chính Thống].`
      });
    } else {
      state.chinhThongReveal = { viewerSeat: owner.seat, targetSeat: respondentSeat, cards: respondent.hand.map(cardSummary) };
      recordAction(state, {
        type: "CHINH_THONG_REVEAL",
        casterSeat: owner.seat,
        targetSeat: respondentSeat,
        skillActivations: [{ name: "Chính Thống", seat: owner.seat }],
        description: `📜 ${respondent.generalName} lộ toàn bộ ${respondent.hand.length} lá trên tay cho ${owner.generalName} theo [Chính Thống].`
      });
    }
    state.chinhThongSelection = null;
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_KHOAN_HOA") {
    if (state.turnSeat !== respondentSeat || !heroHasSkill(respondent, "KHOAN_HOA")) return { error: "Khoan Hòa không còn hiệu lực" };
    if (!(state.khoanHoaTargets || []).length) drawCards(state, respondentSeat, 1);
    recordAction(state, { type: "KHOAN_HOA_DRAW", casterSeat: respondentSeat, skillActivations: [{ name: "Khoan Hòa", seat: respondentSeat }], description: `🤝 ${respondent.generalName} kích hoạt [Khoan Hòa] và rút 1 lá.` });
    state.khoanHoaTargets = null;
    resetWaitingState(state);
    return finishTurnEndSkills(state, respondent);
  }

  if (state.phase === "AWAIT_AN_DAN") {
    if (!state.turnStart || state.turnStart.seat !== respondentSeat || !heroHasSkill(respondent, "AN_DAN")) {
      return { error: "An Dân không còn hiệu lực" };
    }
    state.turnStart.anDanResolved = true;
    if (accepted) return startAnDanSelection(state, respondent);
    recordAction(state, { type: "AN_DAN_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "An Dân", seat: respondentSeat }], description: `🏘️ ${respondent.generalName} không kích hoạt [An Dân].` });
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_DA_TRACH_DISCARD") {
    if (state.turnSeat !== respondentSeat || !heroHasSkill(respondent, "DA_TRACH")) return { error: "Dạ Trạch không còn hiệu lực" };
    respondent.usedSkills = respondent.usedSkills || {};
    respondent.usedSkills.DaTrachDiscardResolved = true;
    if (accepted) {
      const index = respondent.hand.findIndex((card) => card.id === cardId);
      if (index < 0) return { error: "Dạ Trạch cần chọn 1 lá trên tay để bỏ" };
      const discarded = respondent.hand.splice(index, 1)[0];
      discardCard(state, discarded);
      recordAction(state, {
        type: "DA_TRACH_DISCARD",
        casterSeat: respondentSeat,
        cardId: discarded.id,
        cardName: discarded.name,
        skillActivations: [{ name: "Dạ Trạch", seat: respondentSeat }],
        card: cardSummary(discarded),
        cards: [cardSummary(discarded)],
        description: `🌙 <b>${respondent.generalName}</b> bỏ ${formatCardText(discarded)} theo [Dạ Trạch].`
      });
    }
    resetWaitingState(state);
    return handleEndTurn(state, respondentSeat);
  }

  if (state.phase === "AWAIT_AN_DAN_DUEL") {
    const pending = state.anDanDuelPending;
    if (!pending || pending.casterSeat !== respondentSeat || !heroHasSkill(respondent, "AN_DAN")) return { error: "An Dân không còn hiệu lực" };
    state.anDanDuelPending = null;
    const selectedTargetSeat = Number(cardId) || 0;
    if (accepted && selectedTargetSeat) {
      const target = state.players.find((player) => player.seat === selectedTargetSeat);
      if (!target || !isLivingPlayer(target) || target.seat === respondentSeat) return { error: "An Dân cần chọn 1 mục tiêu khác còn sống" };
      state.duelCasterSeat = respondentSeat;
      state.duelTargetSeat = target.seat;
      state.phase = "AWAIT_DUEL";
      state.waitingTargetSeat = target.seat;
      state.waitingReactionType = "SLASH";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      state.activeCard = {
        cardId: "AN_DAN_DUEL",
        cardName: "Huyết Chiến",
        casterSeat: respondentSeat,
        targetSeat: target.seat,
        duelRequiredSlashes: getDuelRequiredSlashCount(state, target.seat),
        duelSlashesUsed: 0
      };
      recordAction(state, { type: "AN_DAN_DUEL", casterSeat: respondentSeat, targetSeat: target.seat, skillActivations: [{ name: "An Dân", seat: respondentSeat }], description: `🏘️ ${respondent.generalName} tiếp tục [An Dân], xem như sử dụng [Huyết Chiến] lên ${target.generalName}.` });
      triggerCatCuForInstantSingleScroll(state, { id: "AN_DAN_DUEL", name: "Huyết Chiến", subType: CARD_SUBTYPES.DUEL, category: CARD_CATEGORIES.INSTANT_SCROLL }, respondentSeat, target.seat);
      return { success: true, state };
    }
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_XUNG_VUONG_TARGET") {
    const pending = state.xungVuongPending;
    if (!pending || pending.ownerSeat !== respondentSeat || !heroHasSkill(respondent, "XUNG_VUONG")) return { error: "Xưng Vương không còn hiệu lực" };
    if (!accepted) {
      state.xungVuongDiscardQueue = null;
      state.xungVuongPending = null;
      resetWaitingState(state);
      return state.turnStart ? continueTurnStart(state) : { success: true, state };
    }
    const target = state.players.find((candidate) => candidate.seat === Number(cardId));
    if (!target || !isLivingPlayer(target) || target.seat === respondentSeat || pending.targets.includes(target.seat)) return { error: "Xưng Vương cần chọn người chơi khác chưa được chọn" };
    pending.targets.push(target.seat);
    state.xungVuongDiscardQueue = [{ ownerSeat: respondentSeat, targetSeat: target.seat }];
    startXungVuongDiscardPrompt(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_HOA_DAN") {
    if (!heroHasSkill(respondent, "HOA_DAN") || state.turnSeat !== respondentSeat) return { error: "Hóa Dân không còn hiệu lực" };
    if (!accepted) {
      recordAction(state, { type: "HOA_DAN_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "Hóa Dân", seat: respondentSeat }], description: `🌾 ${respondent.generalName} không kích hoạt [Hóa Dân].` });
      resetWaitingState(state);
      return handleEndTurn(state, respondentSeat);
    }
    const hoaDanOwners = state.players.filter((player) => isLivingPlayer(player) && areTeammatesInState(state, respondentSeat, player.seat) && (player.equipments || []).length > 0);
    const hoaDanOptions = hoaDanOwners.flatMap((owner) => (owner.equipments || []).map((equipment) => ({
      token: `EQUIPMENT:${equipment.id}:${owner.seat}`,
      zone: "EQUIPMENT",
      label: owner.seat === respondentSeat ? "TRANG BỊ CỦA BẠN" : `TRANG BỊ CỦA ${owner.generalName}`,
      card: equipment,
      ownerSeat: owner.seat,
      targetSeat: owner.seat
    })));
    if (!hoaDanOptions.length) return { error: "Hóa Dân không còn trang bị của bạn hoặc đồng minh để bỏ" };
    state.targetCardSelection = {
      selectionId: `HOA_DAN:${respondentSeat}:${state.version}`,
      chooserSeat: respondentSeat,
      targetSeat: respondentSeat,
      operation: "DESTROY",
      cardId: "HOA_DAN",
      cardName: "Hóa Dân",
      options: hoaDanOptions,
      effectType: "HOA_DAN",
      title: "HÓA DÂN: CHỌN TRANG BỊ ĐỂ BỎ",
      description: "Chọn 1 trang bị của bạn hoặc đồng minh để bỏ, hồi 1 máu và rút 2 lá.",
      skillName: "Hóa Dân",
      remainingCount: 1
    };
    state.phase = "AWAIT_TARGET_CARD";
    state.waitingTargetSeat = respondentSeat;
    state.waitingReactionType = "TARGET_CARD";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = { cardId: "HOA_DAN", cardName: "Hóa Dân", casterSeat: respondentSeat, targetSeat: respondentSeat, selectionOperation: "DESTROY" };
    recordAction(state, {
      type: "TARGET_CARD_PROMPT",
      casterSeat: respondentSeat,
      targetSeat: respondentSeat,
      cardId: "HOA_DAN",
      cardName: "Hóa Dân",
      skillActivations: [{ name: "Hóa Dân", seat: respondentSeat }],
      description: `🌾 <b>${respondent.generalName}</b> đang chọn 1 trang bị của mình hoặc đồng minh để bỏ theo [Hóa Dân] (40s)...`
    });
    return { success: true, state };
  }

  if (state.phase === "AWAIT_DUNG_NUOC") {
    if (!state.turnStart || state.turnStart.seat !== respondentSeat || !heroHasSkill(respondent, "DUNG_NUOC")) {
      return { error: "Dựng Nước không còn hiệu lực" };
    }
    if (accepted) {
      state.turnStart.skipDraw = true;
      healPlayerHp(state, respondent, 1);
      const heart = takeRandomCard(state._discard, (card) => card.suit === "Đỏ");
      if (heart) respondent.hand.push(heart);
      state.discardCount = state._discard.length;
      recordAction(state, {
        type: "DUNG_NUOC_TRIGGERED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Dựng Nước", seat: respondentSeat }],
        cardId: heart?.id || "",
        cardName: heart?.name || "",
        description: `🏯 ${respondent.generalName} kích hoạt [Dựng Nước], bỏ qua rút bài, hồi 1 Máu${heart ? ` và lấy [${heart.name}] bài Đỏ từ xấp bỏ.` : "; xấp bỏ không có lá Đỏ."}`
      });
    } else {
      recordAction(state, { type: "DUNG_NUOC_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "Dựng Nước", seat: respondentSeat }], description: `🏯 ${respondent.generalName} không kích hoạt [Dựng Nước].` });
    }
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_HAN_LAM") {
    const pending = state.pendingHanLam;
    if (!pending || pending.casterSeat !== respondentSeat || !heroHasSkill(respondent, "HAN_LAM")) {
      return { error: "Hán Lâm không còn hiệu lực" };
    }
    ensureDrawPile(state);
    const topCard = state._deck.pop() || null;
    if (topCard) {
      if (accepted) state._deck.push(topCard);
      else state._deck.unshift(topCard);
    }
    const drawn = drawCards(state, respondentSeat, 1)[0] || null;
    state.pendingHanLam = null;
    state.deckCount = state._deck.length;
    recordAction(state, {
      type: accepted ? "HAN_LAM_KEEP" : "HAN_LAM_BOTTOM",
      casterSeat: respondentSeat,
      cardId: topCard?.id || "",
      cardName: topCard?.name || "",
      description: accepted
        ? `📖 ${respondent.generalName} dùng [Hán Lâm], để lá đã xem trên cùng xấp rút, sau đó rút 1 lá.`
        : `📖 ${respondent.generalName} dùng [Hán Lâm], đặt lá đã xem xuống đáy xấp rút, sau đó rút 1 lá.`
    });
    const result = executeCardEffect(state, pending.card, pending.casterSeat, pending.targetSeat, { ...(pending.payload || {}), _hanLamResolved: true });
    maybeStartVanSachPrompt(state);
    return result;
  }

  if (state.phase === "AWAIT_VAN_SACH") {
    if (!respondent?.usedSkills || state.waitingTargetSeat !== respondentSeat || !heroHasSkill(respondent, "VAN_SACH")) {
      return { error: "Văn Sách không còn hiệu lực" };
    }
    if (accepted) {
      const rawChoice = String(payload?.choice || (typeof cardIds === "string" ? cardIds : "") || (payload?.recast ? "RECAST" : "DRAW")).toUpperCase();
      const isRecast = rawChoice === "RECAST" || rawChoice === "REPLAY" || payload?.recast === true;

      let selectedId = cardId;
      if (Array.isArray(cardIds) && cardIds.length > 0) {
        selectedId = cardIds.find(id => id && id !== "DRAW" && id !== "RECAST" && id !== "REPLAY") || selectedId;
      }
      if (!selectedId && payload?.discardCardId) {
        selectedId = payload.discardCardId;
      }

      const index = respondent.hand.findIndex((card) => card.id === selectedId);
      if (index < 0) return { error: "Văn Sách cần chọn 1 lá trên tay để bỏ" };
      const discarded = respondent.hand.splice(index, 1)[0];
      discardCard(state, discarded);

      const lastScrollInfo = state.pendingVanSach?.lastScroll || respondent.usedSkills?.VanSachLastScroll;
      if (isRecast && lastScrollInfo?.card) {
        const replayedCard = {
          ...lastScrollInfo.card,
          id: `VAN_SACH_REPLAY_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          virtual: true,
          isVirtual: true,
          recast: lastScrollInfo.card.recast === true,
          isReplay: true,
          vanSachReplay: true
        };
        const preferredTarget = Number(targetSeat) > 0 ? Number(targetSeat) : (Number(lastScrollInfo.targetSeat) > 0 ? Number(lastScrollInfo.targetSeat) : 0);
        recordAction(state, {
          type: "VAN_SACH_TRIGGERED",
          casterSeat: respondentSeat,
          cardId: discarded.id,
          cardName: discarded.name,
          replayedCardId: replayedCard.id,
          replayedCardName: replayedCard.name,
          skillActivations: [{ name: "Văn Sách", seat: respondentSeat }],
          choice: "RECAST",
          targetSeat: preferredTarget,
          description: `📚 <b>${respondent.generalName}</b> dùng [Văn Sách], bỏ [${discarded.name}] để sử dụng lại cẩm nang [${replayedCard.name}]!`
        });
        return executeReplayedScroll(state, replayedCard, respondentSeat, preferredTarget, lastScrollInfo.payload || {});
      } else {
        const drawnCards = drawCards(state, respondentSeat, 3);
        if (drawnCards.length >= 3) {
          const drawnIds = drawnCards.map((card) => card.id);
          state.pendingVanSach = null;
          state.targetCardSelection = {
            selectionId: `VAN_SACH_KEEP:${respondentSeat}:${state.version}:${drawnIds.join(",")}`,
            chooserSeat: respondentSeat,
            targetSeat: respondentSeat,
            operation: "DESTROY",
            cardId: discarded.id,
            cardName: "Văn Sách",
            effectType: "VAN_SACH_KEEP",
            title: "VĂN SÁCH: GIỮ 2 LÁ TỐT NHẤT",
            description: "Chọn 1 trong 3 lá vừa rút để bỏ; 2 lá còn lại là 2 lá tốt nhất được giữ trên tay.",
            skillName: "Văn Sách",
            remainingCount: 1,
            options: drawnCards.map((card) => ({
              token: `HAND:${respondent.hand.findIndex((handCard) => handCard.id === card.id)}`,
              zone: "HAND",
              label: "LÁ VỪA RÚT",
              card,
              ownerSeat: respondentSeat,
              targetSeat: respondentSeat
            }))
          };
          state.phase = "AWAIT_TARGET_CARD";
          state.waitingTargetSeat = respondentSeat;
          state.waitingReactionType = "TARGET_CARD";
          state.waitingTimer = 40;
          state.timerStartAt = Date.now();
          state.activeCard = { cardId: discarded.id, cardName: "Văn Sách", casterSeat: respondentSeat, targetSeat: respondentSeat, selectionOperation: "DESTROY" };
          recordAction(state, {
            type: "VAN_SACH_KEEP_PROMPT",
            casterSeat: respondentSeat,
            cardId: discarded.id,
            cardName: discarded.name,
            skillActivations: [{ name: "Văn Sách", seat: respondentSeat }],
            choice: "DRAW",
            description: `📚 <b>${respondent.generalName}</b> dùng [Văn Sách], bỏ [${discarded.name}], rút 3 lá và chọn bỏ 1 lá, giữ lại 2 lá tốt nhất.`
          });
          return { success: true, state };
        }
        recordAction(state, {
          type: "VAN_SACH_TRIGGERED",
          casterSeat: respondentSeat,
          cardId: discarded.id,
          cardName: discarded.name,
          skillActivations: [{ name: "Văn Sách", seat: respondentSeat }],
          choice: "DRAW",
          description: `📚 <b>${respondent.generalName}</b> dùng [Văn Sách], bỏ [${discarded.name}] và rút ${drawnCards.length} lá bài, giữ lại toàn bộ vì xấp bài không đủ 3 lá.`
        });
      }
    } else {
      recordAction(state, { type: "VAN_SACH_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "Văn Sách", seat: respondentSeat }], description: `📚 ${respondent.generalName} không kích hoạt [Văn Sách].` });
    }
    state.pendingVanSach = null;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_THU_PHUC") {
    const pending = state.pendingThuPhuc;
    if (!pending || pending.casterSeat !== respondentSeat || !heroHasSkill(respondent, "THU_PHUC")) {
      return { error: "Thu Phục không còn hiệu lực" };
    }
    state.pendingThuPhuc = null;
    resetWaitingState(state);
    const chosenTargetSeat = Number(targetSeat) || Number(cardId) || 0;
    if (accepted && chosenTargetSeat) {
      const target = state.players.find(p => p.seat === chosenTargetSeat);
      if (target && isLivingPlayer(target) && target.hp >= respondent.hp && (target.hand || []).length > 0 && (respondent.thuPhucCountThisTurn || 0) < 2) {
        respondent.thuPhucCountThisTurn = (respondent.thuPhucCountThisTurn || 0) + 1;
        const randIdx = Math.floor(Math.random() * target.hand.length);
        const [stolenCard] = target.hand.splice(randIdx, 1);
        respondent.hand.push(stolenCard);
        recordAction(state, {
          type: "THU_PHUC_TRIGGERED",
          casterSeat: respondentSeat,
          targetSeat: target.seat,
          cardId: stolenCard.id,
          cardName: stolenCard.name,
          skillActivations: [{ name: "Thu Phục", seat: respondentSeat }],
          description: `👑 ${respondent.generalName} kích hoạt [Thu Phục] (${respondent.thuPhucCountThisTurn}/2), lấy 1 lá bài ngẫu nhiên từ tay của ${target.generalName}.`
        });
      }
    } else {
      recordAction(state, {
        type: "THU_PHUC_DECLINED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Thu Phục", seat: respondentSeat }],
        description: `👑 ${respondent.generalName} không kích hoạt [Thu Phục].`
      });
    }
    return executeCardEffect(state, pending.card, pending.casterSeat, pending.targetSeat, { ...(pending.payload || {}), _thuPhucResolved: true });
  }

  if (state.phase === "AWAIT_PHO_TA") {
    if (!state.turnStart || state.turnStart.seat !== respondentSeat || !heroHasSkill(respondent, "PHO_TA")) {
      return { error: "Phò Tá không còn hiệu lực" };
    }
    const chosenTargetSeat = Number(targetSeat) || Number(cardId) || 0;
    if (accepted && chosenTargetSeat) {
      const target = state.players.find(p => p.seat === chosenTargetSeat);
      if (target && isLivingPlayer(target) && target.seat !== respondentSeat) {
        state.turnStart.skipDraw = true;
        drawCards(state, target.seat, 2);
        drawCards(state, respondentSeat, 1);
        recordAction(state, {
          type: "PHO_TA_TRIGGERED",
          casterSeat: respondentSeat,
          targetSeat: target.seat,
          skillActivations: [{ name: "Phò Tá", seat: respondentSeat }],
          description: `📜 ${respondent.generalName} kích hoạt [Phò Tá]: cho ${target.generalName} rút 2 lá thay bản thân, bản thân rút 1 lá.`
        });
      } else {
        recordAction(state, { type: "PHO_TA_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "Phò Tá", seat: respondentSeat }], description: `📜 ${respondent.generalName} không kích hoạt [Phò Tá].` });
      }
    } else {
      recordAction(state, { type: "PHO_TA_DECLINED", casterSeat: respondentSeat, skillActivations: [{ name: "Phò Tá", seat: respondentSeat }], description: `📜 ${respondent.generalName} không kích hoạt [Phò Tá].` });
    }
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_THAN_CHINH_LE_HOAN") {
    const pending = state.pendingThanChinhLeHoan;
    if (!pending || pending.targetSeat !== respondentSeat) {
      return { error: "Thân Chinh không còn hiệu lực" };
    }
    const caster = state.players.find(p => p.seat === pending.casterSeat);
    const idx = respondent.hand.findIndex(card => card.id === cardId);
    if (accepted && (idx < 0 || !isLivingPlayer(caster))) return { error: "Chọn một lá trên tay để giao cho Lê Hoàn" };
    state.pendingThanChinhLeHoan = null;
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    if (accepted) {
      const givenCard = respondent.hand.splice(idx, 1)[0];
      caster.hand.push(givenCard);
      recordAction(state, { type: "THAN_CHINH_LE_HOAN_TRIGGERED", casterSeat: pending.casterSeat, targetSeat: respondentSeat,
        cardId: givenCard.id, cardName: givenCard.name, skillActivations: [{ name: "Thân Chinh", seat: pending.casterSeat }],
        description: `${respondent.generalName} giao ${formatCardText(givenCard)} cho ${caster.generalName}.` });
    } else {
      applyDamageToPlayer(state, respondentSeat, 1, "Thân Chinh", "NORMAL", false, { attackerSeat: pending.casterSeat, skipThanChinh: true });
    }
    if (state.phase === "PLAY" && state.status !== "FINISHED") {
      const resumed = resumeAfterUatKhi(state);
      if (resumed) return resumed;
      resetWaitingState(state);
    }
    return { success: true, state };
  }

  if (state.phase === "AWAIT_TRAO_BAO_EQUIP") {
    const pending = state.pendingTraoBao;
    if (!pending || pending.targetSeat !== respondentSeat) {
      return { error: "Không trong lượt nhận trang bị từ Trao Bào" };
    }
    const caster = state.players.find(p => p.seat === pending.casterSeat);
    const receiver = respondent;
    const eqCard = pending.card;

    if (accepted) {
      equipCard(state, receiver, eqCard);
    } else {
      receiver.hand = receiver.hand || [];
      receiver.hand.push(eqCard);
    }

    healPlayerHp(state, receiver, 1, pending.casterSeat);
    triggerKhuyenNong(state, receiver.seat);
    drawCards(state, pending.casterSeat, 2); // final38: Trao Bào rút 2 lá

    const choiceText = accepted ? "chọn <b>ĐEO NGAY</b>" : "chọn <b>GIỮ TRÊN TAY</b>";
    recordAction(state, {
      type: "TRAO_BAO_RESOLVED",
      casterSeat: pending.casterSeat,
      targetSeat: receiver.seat,
      accepted: Boolean(accepted),
      cardId: eqCard.id,
      cardName: eqCard.name,
      description: `👑 <b>${receiver.generalName}</b> nhận ${formatCardText(eqCard)} từ [Trao Bào] và ${choiceText}, hồi 1 Máu (${receiver.hp}/${receiver.maxHp}), <b>${caster ? caster.generalName : "Dương Vân Nga"}</b> rút 2 lá.`
    });

    state.phase = "PLAY";
    state.turnSeat = pending.casterSeat;
    resetWaitingState(state);
    delete state.pendingTraoBao;
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_MUU_DINH_CHOICE") {
    const pending = state.pendingMuuDinh;
    if (!pending || pending.casterSeat !== respondentSeat) {
      return { error: "Không trong lượt chọn Mưu Định" };
    }
    const caster = respondent;
    const cards = pending.cards || [];
    const finalTargetSeat = targetSeat || (cardId && String(cardId).includes("|") ? Number(String(cardId).split("|")[1]) : null);
    const finalCardId = (cardId && String(cardId).includes("|") ? String(cardId).split("|")[0] : cardId);

    let chosenCard = cards.find(c => String(c.id) === String(finalCardId));
    if (!chosenCard && accepted === false) chosenCard = cards[Math.floor(Math.random() * cards.length)] || null;
    if (!chosenCard) chosenCard = cards[0] || null;
    const remainingCard = cards.find(c => c !== chosenCard) || (cards.length > 1 ? cards[1] : null);

    if (remainingCard) {
      state._deck.push(remainingCard);
    }

    let target = state.players.find(p => p.seat === Number(finalTargetSeat) && isLivingPlayer(p)) || caster;
    if (chosenCard) {
      target.hand = target.hand || [];
      target.hand.push(chosenCard);
    }

    recordAction(state, {
      type: "MUU_DINH_TRIGGERED",
      casterSeat: caster.seat,
      targetSeat: target.seat,
      cardId: chosenCard ? chosenCard.id : "",
      cardName: chosenCard ? chosenCard.name : "",
      skillActivations: [{ name: "Mưu Định", seat: caster.seat }],
      description: `📜 <b>${caster.generalName}</b> kích hoạt [Mưu Định], xem 2 lá đầu xấp bài, trao ${chosenCard ? formatCardText(chosenCard) : "1 lá"} cho <b>${target.generalName}</b> và đặt lá còn lại về đầu xấp bài.`
    });

    state.phase = "PLAY";
    state.turnSeat = caster.seat;
    resetWaitingState(state);
    delete state.pendingMuuDinh;
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_PHONG_DUYEN") {
    const pending = state.pendingPhongDuyen;
    if (!pending || pending.casterSeat !== respondentSeat || !heroHasSkill(respondent, "PHONG_DUYEN")) {
      return { error: "Phòng Duyện không còn hiệu lực" };
    }
    const revealed = Array.isArray(pending.cards) ? pending.cards : [];
    const rawIds = Array.isArray(cardIds) && cardIds.length > 0
      ? cardIds
      : (typeof cardId === "string" && cardId.length > 0 ? String(cardId).split("|") : []);
    const chosenIds = [...new Set(rawIds.map((id) => String(id).trim()).filter(Boolean))];

    if (!accepted) {
      for (const card of revealed) {
        discardCard(state, card, true);
      }
      delete state.pendingPhongDuyen;
      recordAction(state, {
        type: "PHONG_DUYEN_DECLINED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Phòng Duyện", seat: respondentSeat }],
        description: `🛡️ ${respondent.generalName} không chọn lấy lá nào từ [Phòng Duyện], đưa ${revealed.length} lá vào xấp bài bỏ.`
      });
      resetWaitingState(state);
      state.phase = "PLAY";
      return finishTurnEndSkills(state, respondent);
    }

    if (chosenIds.length === 0) {
      return { error: "Hãy chọn ít nhất 1 lá khác màu nhau hoặc bấm Bỏ qua" };
    }

    const chosenCards = [];
    const seenColors = new Set();
    for (const chosenId of chosenIds) {
      const found = revealed.find((c) => String(c.id) === chosenId);
      if (!found) {
        return { error: "Lá bài chọn cho Phòng Duyện không nằm trong số lá đã lật" };
      }
      const colorKey = phongDuyenColorKey(found);
      if (seenColors.has(colorKey)) {
        return { error: "Phòng Duyện chỉ được lấy các lá khác màu nhau (Đỏ / Cam / Xanh Dương / Đen)" };
      }
      seenColors.add(colorKey);
      chosenCards.push(found);
    }

    const chosenSet = new Set(chosenCards);
    respondent.hand = respondent.hand || [];
    for (const card of chosenCards) {
      respondent.hand.push(card);
    }
    const discardedCards = revealed.filter((card) => !chosenSet.has(card));
    for (const card of discardedCards) {
      discardCard(state, card, true);
    }
    delete state.pendingPhongDuyen;

    recordAction(state, {
      type: "PHONG_DUYEN_TRIGGERED",
      casterSeat: respondentSeat,
      cards: chosenCards.map(cardSummary),
      revealedCards: revealed.map(cardSummary),
      cardId: chosenCards[0]?.id || "",
      cardName: chosenCards[0]?.name || "",
      skillActivations: [{ name: "Phòng Duyện", seat: respondentSeat }],
      description: `🛡️ <b>${respondent.generalName}</b> kích hoạt [Phòng Duyện], lấy ${chosenCards.length} lá khác màu (${chosenCards.map(formatCardText).join(", ")}) và đưa ${discardedCards.length} lá còn lại vào xấp bài bỏ.`
    });

    resetWaitingState(state);
    state.phase = "PLAY";
    return finishTurnEndSkills(state, respondent);
  }

  if (state.phase === "AWAIT_NHIEP_CHINH") {
    const queue = state.nhiepChinhQueue || [];
    if (!queue.length || queue[0].seat !== respondentSeat || !heroHasSkill(respondent, "NHIEP_CHINH")) {
      return { error: "Nhiếp Chính không còn hiệu lực" };
    }
    const currentPrompt = queue.shift();
    if (!accepted) {
      recordAction(state, {
        type: "NHIEP_CHINH_DECLINED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Nhiếp Chính", seat: respondentSeat }],
        description: `👑 ${respondent.generalName} không kích hoạt [Nhiếp Chính].`
      });
      resetWaitingState(state, false);
      const resume = resumeAfterUatKhi(state);
      if (resume) return resume;
      resetWaitingState(state);
      return { success: true, state };
    }

    const duelTargetSeat = Number(targetSeat) || (payload?.duelTargetSeat ? Number(payload.duelTargetSeat) : 0);
    const opponent = state.players.find(p => p.seat === duelTargetSeat && isLivingPlayer(p) && p.seat !== respondentSeat && (p.hand || []).length > 0);
    const chosenCard = (respondent.hand || []).find(c => c.id === cardId);
    if (!opponent || !chosenCard) {
      queue.unshift(currentPrompt);
      return { error: "Vui lòng chọn 1 lá bài trên tay và 1 người chơi có bài trên tay để đấu điểm" };
    }

    const dvnCardIdx = respondent.hand.findIndex(c => c.id === chosenCard.id);
    const dvnCard = respondent.hand.splice(dvnCardIdx, 1)[0];

    state.pendingNhiepChinhDuel = {
      dvnSeat: respondentSeat,
      opponentSeat: opponent.seat,
      dvnCard: dvnCard
    };
    state.phase = "AWAIT_NHIEP_CHINH_DUEL_OPPONENT";
    state.waitingTargetSeat = opponent.seat;
    state.waitingReactionType = "NHIEP_CHINH_DUEL_OPPONENT";
    state.waitingTimer = 20;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "NHIEP_CHINH_TRIGGERED",
      casterSeat: respondentSeat,
      targetSeat: opponent.seat,
      skillActivations: [{ name: "Nhiếp Chính", seat: respondentSeat }],
      description: `👑 <b>${respondent.generalName}</b> kích hoạt [Nhiếp Chính], chọn đấu điểm với <b>${opponent.generalName}</b>! Chờ đối phương chọn 1 lá bài.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_NHIEP_CHINH_DUEL_OPPONENT") {
    const pending = state.pendingNhiepChinhDuel;
    if (!pending || pending.opponentSeat !== respondentSeat) {
      return { error: "Lượt đấu điểm không hợp lệ" };
    }
    const opponent = respondent;
    const dvnPlayer = state.players.find(p => p.seat === pending.dvnSeat);
    let oppCard = (opponent.hand || []).find(c => c.id === cardId);
    if (!oppCard && (opponent.hand || []).length > 0) {
      oppCard = opponent.hand[0];
    }
    if (!oppCard) {
      return { error: "Người chơi không còn bài trên tay để đấu điểm" };
    }
    const oppIdx = opponent.hand.findIndex(c => c.id === oppCard.id);
    opponent.hand.splice(oppIdx, 1);

    discardCard(state, pending.dvnCard);
    discardCard(state, oppCard);

    const dvnRank = Number(pending.dvnCard.rank || 0);
    const oppRank = Number(oppCard.rank || 0);
    const dvnWon = dvnRank >= oppRank; // final38: hòa điểm cũng thắng

    recordAction(state, {
      type: "NHIEP_CHINH_DUEL_RESULT",
      casterSeat: pending.dvnSeat,
      targetSeat: opponent.seat,
      dvnGeneralName: dvnPlayer ? dvnPlayer.generalName : "Dương Vân Nga",
      oppGeneralName: opponent.generalName || `Ghế ${opponent.seat}`,
      dvnCard: {
        id: pending.dvnCard.id,
        name: pending.dvnCard.name,
        rank: pending.dvnCard.rank,
        suit: pending.dvnCard.suit,
        category: pending.dvnCard.category,
        subType: pending.dvnCard.subType,
        desc: pending.dvnCard.desc
      },
      oppCard: {
        id: oppCard.id,
        name: oppCard.name,
        rank: oppCard.rank,
        suit: oppCard.suit,
        category: oppCard.category,
        subType: oppCard.subType,
        desc: oppCard.desc
      },
      dvnRank,
      oppRank,
      dvnWon,
      skillActivations: [{ name: "Nhiếp Chính", seat: pending.dvnSeat }],
      description: `👑 <b>ĐẤU ĐIỂM [Nhiếp Chính]</b>: <b>${dvnPlayer ? dvnPlayer.generalName : "Dương Vân Nga"}</b> ra ${formatCardText(pending.dvnCard)} (Điểm ${dvnRank}), <b>${opponent.generalName}</b> ra ${formatCardText(oppCard)} (Điểm ${oppRank}) → ${dvnWon ? "👑 DƯƠNG VÂN NGA THẮNG (điểm không thấp hơn)!" : "❌ THẤT BẠI (Điểm thấp hơn)!"}`
    });

    if (!dvnWon) {
      delete state.pendingNhiepChinhDuel;
      resetWaitingState(state, false);
      const resume = resumeAfterUatKhi(state);
      if (resume) return resume;
      resetWaitingState(state);
      return { success: true, state };
    }

    const injuredPlayers = state.players.filter(p => isLivingPlayer(p) && p.hp < p.maxHp);
    if (injuredPlayers.length === 0) {
      recordAction(state, {
        type: "NHIEP_CHINH_NO_HEAL_TARGET",
        description: `👑 Không có người chơi nào đang mất máu để hồi phục.`
      });
      delete state.pendingNhiepChinhDuel;
      resetWaitingState(state, false);
      const resume = resumeAfterUatKhi(state);
      if (resume) return resume;
      resetWaitingState(state);
      return { success: true, state };
    }

    if (injuredPlayers.length === 1) {
      const healTarget = injuredPlayers[0];
      healPlayerHp(state, healTarget, 1, pending.dvnSeat);
      triggerKhuyenNong(state, healTarget.seat);
      recordAction(state, {
        type: "NHIEP_CHINH_HEALED",
        casterSeat: pending.dvnSeat,
        targetSeat: healTarget.seat,
        skillActivations: [{ name: "Nhiếp Chính", seat: pending.dvnSeat }],
        description: `👑 [Nhiếp Chính]: <b>${dvnPlayer ? dvnPlayer.generalName : "Dương Vân Nga"}</b> giúp <b>${healTarget.generalName}</b> hồi 1 Máu (${healTarget.hp}/${healTarget.maxHp})!`
      });
      delete state.pendingNhiepChinhDuel;
      resetWaitingState(state, false);
      const resume = resumeAfterUatKhi(state);
      if (resume) return resume;
      resetWaitingState(state);
      return { success: true, state };
    }

    state.phase = "AWAIT_NHIEP_CHINH_HEAL";
    state.waitingTargetSeat = pending.dvnSeat;
    state.waitingReactionType = "NHIEP_CHINH_HEAL";
    state.waitingTimer = 20;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "NHIEP_CHINH_AWAIT_HEAL_TARGET",
      casterSeat: pending.dvnSeat,
      skillActivations: [{ name: "Nhiếp Chính", seat: pending.dvnSeat }],
      description: `👑 [Nhiếp Chính] Thắng đấu điểm! Chờ <b>${dvnPlayer ? dvnPlayer.generalName : "Dương Vân Nga"}</b> chọn 1 người mất máu để hồi 1 Máu.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_NHIEP_CHINH_HEAL") {
    const pending = state.pendingNhiepChinhDuel;
    if (!pending || pending.dvnSeat !== respondentSeat) {
      return { error: "Lượt chọn hồi máu không hợp lệ" };
    }
    const healSeat = Number(targetSeat) || Number(payload?.healTargetSeat) || 0;
    let healTarget = state.players.find(p => p.seat === healSeat && isLivingPlayer(p) && p.hp < p.maxHp);
    if (!healTarget) {
      healTarget = state.players.filter(p => isLivingPlayer(p) && p.hp < p.maxHp).sort((a, b) => a.hp - b.hp)[0];
    }
    if (healTarget) {
      healPlayerHp(state, healTarget, 1, respondentSeat);
      triggerKhuyenNong(state, healTarget.seat);
      recordAction(state, {
        type: "NHIEP_CHINH_HEALED",
        casterSeat: respondentSeat,
        targetSeat: healTarget.seat,
        skillActivations: [{ name: "Nhiếp Chính", seat: respondentSeat }],
        description: `👑 [Nhiếp Chính]: <b>${respondent.generalName}</b> chọn giúp <b>${healTarget.generalName}</b> hồi 1 Máu (${healTarget.hp}/${healTarget.maxHp})!`
      });
    }
    delete state.pendingNhiepChinhDuel;
    resetWaitingState(state, false);
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    return { success: true, state };
  }


  if (state.phase === "AWAIT_HICH_NGHIA_REVIVE") {
    const pending = state.pendingHichNghiaRevive;
    const target = state.players.find((player) => player.seat === pending?.targetSeat);
    if (!pending || !target || target.seat !== respondentSeat || !heroHasSkill(target, "HICH_NGHIA")) {
      return { error: "Hịch Nghĩa không còn hiệu lực" };
    }
    state.pendingHichNghiaRevive = null;
    if (accepted) {
      applyHichNghiaRevive(state, target);
      return resolveNearDeathResume(state);
    }
    if (enterNearDeathFlow(state, target, pending)) {
      refreshLastDelta(state);
      return { success: true, state };
    }
    target.hp = 0;
    state.deathKillerSeat = pending.attackerSeat;
    const deathSummary = finalizePlayerDeath(state, target);
    recordAction(state, { type: "PLAYER_DIED", casterSeat: pending.attackerSeat, targetSeat: target.seat, description: `☠️ Không ai cứu viện! <b>${target.generalName}</b> đã tử trận!${deathSummary}` });
    triggerVanThang(state, pending.attackerSeat, target.seat);
    clearTrungTietVictim(state, target.seat);
    const tranTienRes = triggerTranTien(state, pending.attackerSeat, target.seat);
    if (tranTienRes) return tranTienRes;
    checkGameOver(state);
    if (state.status !== "FINISHED") {
      const uatKhiRes = triggerUatKhiDeath(state, target.seat);
      if (uatKhiRes) return uatKhiRes;
      return resolveNearDeathResume(state);
    }
    return { success: true, state };
  }

  if (state.phase === "AWAIT_TRUNG_KIEN") {
    const pending = state.pendingNearDeath;
    const target = state.players.find((player) => player.seat === pending?.targetSeat);
    if (!pending || !target || state.trungKienQueue?.[0] !== respondentSeat || !heroHasSkill(respondent, "TRUNG_KIEN")) {
      return { error: "Trung Kiên không còn hiệu lực" };
    }
    state.trungKienQueue.shift();
    if (accepted) {
      respondent.hp -= 1;
      recordDamageFeedback(state, respondent.seat, 1);
      triggerHichNghiaHpLoss(state, respondent.seat);
      const beforeHp = target.hp;
      target.hp = 1;
      const healedAmount = Math.max(0, target.hp - beforeHp);
      if (healedAmount > 0) {
        recordSeatMatchStat(state, respondentSeat, "healingDone", healedAmount);
        triggerBaoLam(state, target.seat, healedAmount);
      }
      triggerKhuyenNong(state, target.seat);
      drawCards(state, respondent.seat, 3, true);
      state.pendingNearDeath = null;
      state.trungKienQueue = [];
      recordAction(state, {
        type: "TRUNG_KIEN_TRIGGERED",
        casterSeat: respondentSeat,
        targetSeat: target.seat,
        skillActivations: [{ name: "Trung Kiên", seat: respondentSeat }],
        description: `🛡️ ${respondent.generalName} tự giảm 1 Máu kích hoạt [Trung Kiên], giúp ${target.generalName} hồi đến 1 Máu và rút 3 lá bài.`
      });
      if (respondent.hp <= 0) {
        if (startNearDeathRescue(state, respondent, 0, 1)) return { success: true, state };
        respondent.hp = 0;
        const deathSummary = finalizePlayerDeath(state, respondent);
        recordAction(state, {
          type: "PLAYER_DIED",
          casterSeat: 0,
          targetSeat: respondent.seat,
          description: `☠️ <b>${respondent.generalName}</b> hy sinh sau khi phát động [Trung Kiên]!${deathSummary}`
        });
        const baoQuoc = startNextBaoQuocPrompt(state, { victimSeat: respondent.seat });
        if (baoQuoc) return baoQuoc;
        checkGameOver(state);
        if (state.status !== "FINISHED") {
          const uatKhiRes = triggerUatKhiDeath(state, respondent.seat);
          if (uatKhiRes) return uatKhiRes;
          return resolveNearDeathResume(state);
        }
        return { success: true, state };
      }
      return resolveNearDeathResume(state);
    }
    const nextSeat = state.trungKienQueue[0];
    if (nextSeat) {
      state.waitingTargetSeat = nextSeat;
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      return { success: true, state };
    }
    state.pendingNearDeath = null;
    triggerTrungTiet(state, target);
    if (startNearDeathRescue(state, target, pending.attackerSeat, pending.finalDamage, pending.armorEffect, pending.armorChargesRemaining, pending.armorExpired)) {
      return { success: true, state };
    }
    target.hp = 0;
    state.deathKillerSeat = pending.attackerSeat;
    const deathSummary = finalizePlayerDeath(state, target);
    recordAction(state, { type: "PLAYER_DIED", casterSeat: pending.attackerSeat, targetSeat: target.seat, description: `☠️ Không ai cứu viện! <b>${target.generalName}</b> đã tử trận!${deathSummary}` });
    triggerVanThang(state, pending.attackerSeat, target.seat);
    clearTrungTietVictim(state, target.seat);
    const tranTienRes = triggerTranTien(state, pending.attackerSeat, target.seat);
    if (tranTienRes) return tranTienRes;
    checkGameOver(state);
    if (state.status !== "FINISHED") {
      const uatKhiRes = triggerUatKhiDeath(state, target.seat);
      if (uatKhiRes) return uatKhiRes;
      return resolveNearDeathResume(state);
    }
    return { success: true, state };
  }

  if (state.phase === "AWAIT_CAN_VE") {
    if (state.waitingTargetSeat !== respondentSeat) return { error: "Không phải lượt phản hồi Cận Vệ của bạn" };
    const guard = respondent;
    const active = state.activeCard || {};
    const originalTargetSeat = active.canVeOriginalTargetSeat || active.targetSeat;
    const originalTarget = state.players.find((p) => p.seat === originalTargetSeat);
    const caster = state.players.find((p) => p.seat === active.casterSeat);
    let effectiveTarget = originalTarget;
    if (accepted) {
      drawCards(state, guard.seat, 2);
      effectiveTarget = guard;
      active.targetSeat = guard.seat;
      recordAction(state, {
        type: "CAN_VE_TRIGGERED",
        casterSeat: guard.seat,
        targetSeat: originalTargetSeat,
        skillActivations: [{ name: "Cận Vệ", seat: guard.seat }],
        description: `🛡️ <b>${guard.generalName}</b> kích hoạt [Cận Vệ], rút 2 lá bài và thay đổi mục tiêu bị Trảm của <b>${originalTarget ? originalTarget.generalName : 'người chơi'}</b> thành bản thân!`
      });
      const slashShape = { subType: active.subType, suit: active.suit };
      const hasThuanThien = Boolean(active.ignoreArmor || getEquippedWeapon(caster, "Thuận Thiên"));
      const giapTaySonBlock = !hasThuanThien && firstEquipmentHook(guard, "blockSlash", { slash: slashShape });
      const giapDongBlock = !hasThuanThien && active.damageElement === "NORMAL"
        && (guard.equipments || []).some((equipment) => equipment.subType === CARD_SUBTYPES.ARMOR && equipment.name?.includes("Giáp Đồng"));
      if (giapTaySonBlock || giapDongBlock) {
        const queuedLienChau = active.lienChauTargets?.length ? [...active.lienChauTargets] : [];
        const queuedIsVanKiep = Boolean(active.isVanKiep);
        const queuedCardMeta = {
          cardId: active.cardId,
          cardName: active.cardName,
          subType: active.subType,
          category: active.category,
          suit: active.suit,
          dienHongBonus: active.dienHongBonus,
          waterWeaponResolved: active.waterWeaponResolved,
          waterWeaponConvert: active.waterWeaponConvert,
          oaiNhuocTrigger: active.oaiNhuocTrigger === true,
          casterSeat: active.casterSeat
        };
        resetWaitingState(state);
        recordAction(state, {
          type: giapTaySonBlock ? "SLASH_BLOCKED_BY_GIAP_TAY_SON" : "SLASH_BLOCKED_BY_ARMOR",
          casterSeat: active.casterSeat,
          targetSeat: guard.seat,
          cardId: active.cardId,
          cardName: active.cardName,
          skillActivations: [{ name: giapTaySonBlock ? "Giáp Tây Sơn" : "Giáp Đồng Sơn Vi", seat: guard.seat }],
          description: giapTaySonBlock
            ? `🛡️ [Giáp Tây Sơn] của ${guard.generalName} đã vô hiệu hóa đòn Trảm sau khi [Cận Vệ].`
            : `🛡️ [Giáp Đồng Sơn Vi] của ${guard.generalName} đã vô hiệu hóa đòn Trảm sau khi [Cận Vệ].`
        });
        if (queuedLienChau.length > 0) {
          state.activeCard = { ...queuedCardMeta, lienChauTargets: queuedLienChau, isVanKiep: queuedIsVanKiep };
          continueLienChau(state);
        }
        return { success: true, state };
      }
    }
    const oaiNhuocRequired = !!active.oaiNhuocRequired;
    state.phase = oaiNhuocRequired ? "AWAIT_OAI_NHUOC" : "AWAIT_SLASH_DEFENSE";
    state.waitingTargetSeat = effectiveTarget.seat;
    state.waitingReactionType = oaiNhuocRequired ? "OAI_NHUOC_CHOICE" : "DODGE";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    active.targetSeat = effectiveTarget.seat;
    active.oaiNhuocResolved = !oaiNhuocRequired;
    active.requiredDodgeCount = heroHasSkill(caster, "DUNG_NU") ? 2 : 1;
    active.dodgesUsed = 0;
    active.liemDaoEligible = !!firstEquipmentHook(caster, 'slashHitDrawOnce', { target: effectiveTarget });

    const isThoBinh = heroHasSkill(caster, "THO_BINH") && getDistance(state, active.casterSeat, effectiveTarget.seat) <= 2;
    active.thoBinhActive = isThoBinh;
    if (active.phaTongActive || active.tienPhongActive || active.tranNamActive || hasThuongTuong(caster)) {
      active.requiredDodgeCount = 0;
      return resolveSlashDamageAfterDefense(state, effectiveTarget.seat);
    }

    const cannon = getEquippedWeapon(caster, "Súng Thần Công");
    const requiredDodges = active.requiredDodgeCount;
    const thoBinhText = isThoBinh ? " (do [Thổ Binh], không thể dùng lá Đỡ từ 0 đến 5)" : "";
    const requiredDodgeText = `${requiredDodges > 1 ? ` (cần ${requiredDodges} lá Đỡ do [Dũng Nữ])` : ""}${cannon ? " (chỉ được dùng lá Đỡ từ 5 trở lên)" : ""}${thoBinhText}`;
    const slashCard = { id: active.cardId, name: active.cardName, subType: active.subType, suit: active.suit };
    const skillActivations = [];
    if (isThoBinh) skillActivations.push({ name: "Thổ Binh", seat: active.casterSeat });
    recordAction(state, {
      type: "PLAY_SLASH",
      casterSeat: active.casterSeat,
      targetSeat: effectiveTarget.seat,
      cardId: active.cardId,
      cardName: active.cardName,
      damage: active.damage,
      element: active.damageElement,
      isWineBuff: active.isWineBuff,
      skillActivations,
      description: `🗡️ <b>${caster ? caster.generalName : 'Người chơi'}</b> tung chiêu ${formatCardText(slashCard)}${active.isWineBuff ? " <color=#FFD700><b>(kèm hiệu ứng Miếng Trầu: +1 Sát thương)</b></color>" : ""} nhắm vào <b>${effectiveTarget.generalName}</b>! (${oaiNhuocRequired ? "[Oai Nhược] mục tiêu chọn bỏ đúng 2 lá, gồm 1 lá Đỡ, hoặc chịu sát thương" : `Mục tiêu có 40s để Đỡ${requiredDodgeText}`})`
    });
    return { success: true, state };
  }

  if (state.phase === "AWAIT_TRU_QUAN") {
    if (state.waitingTargetSeat !== respondentSeat || !heroHasSkill(respondent, "TRU_QUAN")) {
      return { error: "Không phải lượt phản hồi Trữ Quân của bạn" };
    }
    const turnStart = state.turnStart;
    if (!turnStart) return { error: "Giai đoạn bắt đầu lượt không còn hiệu lực" };
    turnStart.truQuanResolved = true;
    if (accepted) {
      respondent.hp -= 1;
      recordDamageFeedback(state, respondent.seat, 1);
      triggerHichNghiaHpLoss(state, respondent.seat);
      turnStart.drawCount = (Number(turnStart.drawCount) || 2) + 4; // Tru Quan buff 40/60
      recordAction(state, {
        type: "TRU_QUAN_TRIGGERED",
        casterSeat: respondent.seat,
        skillActivations: [{ name: "Trữ Quân", seat: respondent.seat }],
        description: `👑 <b>${respondent.generalName}</b> kích hoạt [Trữ Quân], tự giảm 1 Máu (${respondent.hp}/${respondent.maxHp}) để được rút thêm 4 lá bài.`
      });
      turnStart.truQuanPaid = true;
      if (state.phase === "AWAIT_HICH_NGHIA_REVIVE") return { success: true, state };
    }
    return continueTurnStart(state);
  }

  if (state.phase === "AWAIT_COT_KINH_TARGET") {
    const pending = state.cotKinhQueue?.[0];
    if (state.waitingTargetSeat !== respondentSeat || !pending || pending.seat !== respondentSeat || !heroHasSkill(respondent, "COT_KINH")) {
      return { error: "Không phải lượt kích hoạt Cột Kinh của bạn" };
    }
    state.cotKinhQueue.shift();
    const resumeType = pending.resumeType;
    const chosenSeat = Number(targetCardId || cardId);
    if (accepted && chosenSeat) {
      const chosenTarget = state.players.find((p) => p.seat === chosenSeat);
      if (!chosenTarget || !isLivingPlayer(chosenTarget) || chosenTarget.seat === respondent.seat) {
        state.cotKinhQueue.unshift(pending);
        return { error: "Cột Kinh cần chọn 1 người chơi khác" };
      }
      recordAction(state, {
        type: "COT_KINH_TARGET_CHOSEN",
        casterSeat: respondent.seat,
        targetSeat: chosenTarget.seat,
        skillActivations: [{ name: "Cột Kinh", seat: respondent.seat }],
        description: `🏛️ <b>${respondent.generalName}</b> kích hoạt [Cột Kinh], chỉ định <b>${chosenTarget.generalName}</b> phải bỏ 1 lá trên tay.`
      });
      const handCards = chosenTarget.hand || [];
      if (handCards.length === 0) {
        recordAction(state, {
          type: "COT_KINH_EMPTY_HAND",
          casterSeat: respondent.seat,
          targetSeat: chosenTarget.seat,
          description: `🏛️ <b>${chosenTarget.generalName}</b> không có lá bài nào trên tay để bỏ theo [Cột Kinh].`
        });
        resetWaitingState(state, false);
        if (resumeType === "TURN_START") return continueTurnStart(state);
        const resume = resumeAfterUatKhi(state);
        if (resume) return resume;
        resetWaitingState(state);
        return { success: true, state };
      }
      const options = handCards.map((card, index) => ({
        token: `HAND:${index}`,
        zone: "HAND",
        label: "TRÊN TAY",
        card
      }));
      state.targetCardSelection = {
        selectionId: `COT_KINH:${respondent.seat}:${chosenTarget.seat}:${state.version}`,
        chooserSeat: chosenTarget.seat,
        ownerSeat: respondent.seat,
        targetSeat: chosenTarget.seat,
        operation: "DESTROY",
        effectType: "COT_KINH_DISCARD",
        cotKinhResumeType: resumeType,
        title: `🏛️ CỘT KINH - ${respondent.generalName.toUpperCase()}`,
        description: `💡 [Cột Kinh]: Bạn bị ${respondent.generalName} chỉ định sau khi mất máu, bắt buộc phải chọn 1 lá bài trên tay để tự bỏ.`,
        options
      };
      state.phase = "AWAIT_TARGET_CARD";
      state.waitingTargetSeat = chosenTarget.seat;
      state.waitingReactionType = "TARGET_CARD";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      recordAction(state, {
        type: "COT_KINH_DISCARD_PROMPT",
        casterSeat: respondent.seat,
        targetSeat: chosenTarget.seat,
        skillActivations: [{ name: "Cột Kinh", seat: respondent.seat }],
        description: `🏛️ <b>${chosenTarget.generalName}</b> phải chọn 1 lá trên tay để tự bỏ theo [Cột Kinh] của <b>${respondent.generalName}</b>.`
      });
      return { success: true, state };
    }
    // Declined
    recordAction(state, {
      type: "COT_KINH_DECLINED",
      casterSeat: respondent.seat,
      skillActivations: [{ name: "Cột Kinh", seat: respondent.seat }],
      description: `🏛️ <b>${respondent.generalName}</b> không phát động [Cột Kinh].`
    });
    resetWaitingState(state, false);
    if (resumeType === "TURN_START") return continueTurnStart(state);
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_KHOI_BINH") {
    const pending = state.khoiBinhQueue?.[0];
    if (!pending || pending.seat !== respondentSeat) return { error: "Khởi Binh không còn hiệu lực" };
    state.khoiBinhQueue.shift();
    const source = state.players.find((player) => player.seat === pending.sourceSeat);
    if (accepted && isLivingPlayer(source)) {
      respondent.khoiBinhUsedThisTurn = true;
      const sourceIsAlly = source.seat !== respondentSeat && areTeammatesInState(state, respondentSeat, source.seat); // final38: Khởi Binh không tặng bài cho địch
      if (sourceIsAlly) {
        drawCards(state, source.seat, 1);
      }
      const respondentCards = [];
      while (respondentCards.length < 2) { // Khoi Binh nerf 40/60: tran chuoi do 2 la
        const drawn = drawCards(state, respondentSeat, 1);
        if (!drawn || drawn.length === 0) break;
        respondentCards.push(drawn[0]);
        if (!isRedCardSuit(drawn[0].suit)) break;
      }
      const desc = sourceIsAlly
        ? `⚔️ ${respondent.generalName} kích hoạt [Khởi Binh], cho đồng minh ${source.generalName} rút 1 lá và bản thân rút ${respondentCards.length} lá.`
        : `⚔️ ${respondent.generalName} kích hoạt [Khởi Binh], bản thân rút ${respondentCards.length} lá.`;
      recordAction(state, {
        type: "KHOI_BINH_DRAW",
        casterSeat: respondentSeat,
        targetSeat: source.seat,
        cardsDrawn: respondentCards.length,
        skillActivations: [{ name: "Khởi Binh", seat: respondentSeat }],
        description: desc
      });
    } else {
      recordAction(state, { type: "KHOI_BINH_DECLINED", casterSeat: respondentSeat, targetSeat: source?.seat, skillActivations: [{ name: "Khởi Binh", seat: respondentSeat }], description: `⚔️ ${respondent.generalName} từ chối kích hoạt [Khởi Binh].` });
    }
    resetWaitingState(state, false);
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_HUYNH_TRUONG") {
    const pending = state.huynhTruongQueue?.[0];
    if (state.waitingTargetSeat !== respondentSeat || !pending || pending.seat !== respondentSeat) {
      return { error: "Không phải lượt kích hoạt Huynh Trưởng của bạn" };
    }
    state.huynhTruongQueue.shift();
    if (accepted && (cardId || targetCardId) && targetSeat) {
      const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
      const cardIndex = respondent.hand.findIndex((card) => card.id === (cardId || targetCardId));
      if (!target || !isLivingPlayer(target) || target.seat === respondentSeat || cardIndex < 0) {
        state.huynhTruongQueue.unshift(pending);
        return { error: "Huynh Trưởng cần chọn 1 người khác và 1 lá trên tay để đưa" };
      }
      const givenCard = respondent.hand.splice(cardIndex, 1)[0];
      target.hand.push(givenCard);
      drawCards(state, respondentSeat, 2);
      recordAction(state, {
        type: "HUYNH_TRUONG_TRIGGERED",
        casterSeat: respondentSeat,
        targetSeat: target.seat,
        cardId: givenCard.id,
        cardName: givenCard.name,
        skillActivations: [{ name: "Huynh Trưởng", seat: respondentSeat }],
        description: `🤝 ${respondent.generalName} kích hoạt [Huynh Trưởng], đưa 1 lá cho ${target.generalName} rồi rút 2 lá.`
      });
    } else {
      recordAction(state, {
        type: "HUYNH_TRUONG_DECLINED",
        casterSeat: respondentSeat,
        skillActivations: [{ name: "Huynh Trưởng", seat: respondentSeat }],
        description: `🤝 ${respondent.generalName} từ chối kích hoạt [Huynh Trưởng].`
      });
    }
    resetWaitingState(state, false);
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_NAM_QUOC_SON_HA") {
    const pending = state.namQuocSonHaQueue?.[0];
    if (state.waitingTargetSeat !== respondentSeat || !pending || pending.seat !== respondentSeat || !heroHasSkill(respondent, "NAM_QUOC_SON_HA")) {
      return { error: "Không phải lượt kích hoạt Nam Quốc Sơn Hà của bạn" };
    }
    state.namQuocSonHaQueue.shift();
    if (accepted) {
      let targetSeatsList = [];
      if (Array.isArray(cardIds) && cardIds.length > 0) {
        targetSeatsList = cardIds.map(Number).filter(n => isSeatInState(state, n));
      } else if (typeof cardId === "string" && cardId.includes(",")) {
        targetSeatsList = cardId.split(",").map(s => Number(s.trim())).filter(n => isSeatInState(state, n));
      } else if (Number(targetCardId || cardId) > 0) {
        targetSeatsList = [Number(targetCardId || cardId)];
      } else if (Number(targetSeat) > 0) {
        targetSeatsList = [Number(targetSeat)];
      }

      if (targetSeatsList.length === 0 || cardId === "all" || cardId === "allies") {
        const allies = state.players.filter(p => isLivingPlayer(p) && p.seat !== respondent.seat && areTeammatesInState(state, respondent.seat, p.seat)); // final37
        targetSeatsList = allies.map(p => p.seat);
      }

      const validBuffed = [];
      for (const seatNum of new Set(targetSeatsList)) {
        const p = state.players.find(cand => cand.seat === seatNum && isLivingPlayer(cand));
        if (p && p.seat !== respondent.seat) { // final37: khong tu buff, khong cong don
          p.namQuocSonHaRangeBuff = Math.min(1, (Number(p.namQuocSonHaRangeBuff) || 0) + 1);
          validBuffed.push(p);
        }
      }

      if (validBuffed.length > 0) {
        recordAction(state, {
          type: "NAM_QUOC_SON_HA_BUFF",
          casterSeat: respondent.seat,
          targetSeats: validBuffed.map(p => p.seat),
          skillActivations: [{ name: "Nam Quốc Sơn Hà", seat: respondent.seat }],
          description: `⚔️ <b>${respondent.generalName}</b> kích hoạt [Nam Quốc Sơn Hà], tăng 1 tầm đánh cho ${validBuffed.map(p => p.generalName).join(", ")} trong 1 lượt!`
        });
      }
    } else {
      recordAction(state, {
        type: "NAM_QUOC_SON_HA_DECLINED",
        casterSeat: respondent.seat,
        skillActivations: [{ name: "Nam Quốc Sơn Hà", seat: respondent.seat }],
        description: `⚔️ <b>${respondent.generalName}</b> không chọn tăng tầm đánh theo [Nam Quốc Sơn Hà].`
      });
    }

    resetWaitingState(state, false);
    if (startPendingDamageSkillPrompt(state)) {
      refreshLastDelta(state);
      return { success: true, state };
    }
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    refreshLastDelta(state);
    return { success: true, state };
  }

  // --- 0. PHẢN HỒI CHUỖI DIỆU KẾ PHÁ MƯU (AWAIT_NULLIFY) ---
  if (state.phase === "AWAIT_NULLIFY" && state.nullifyChain) {
    const chain = state.nullifyChain;
    const rootCard = chain.rootCard;

    if (accepted && cardId) {
      const idx = respondent.hand.findIndex(c => (c.id === cardId || c.name === cardId)
        && (c.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE
          || (c.name && c.name.includes("Diệu Kế"))));
      if (idx < 0) return { error: "Lá Diệu Kế Phá Mưu không còn hợp lệ" };
      {
        const counteredSeat=Number(chain.whoUsedLast)||chain.casterSeat;
        const counteredCardId=chain.lastCardId||rootCard.id;
        const counteredTableKey=state.tableCards?.findLast(e=>e.pending&&e.card.id===counteredCardId)?.key||0;
        const nullifyCard = respondent.hand.splice(idx, 1)[0];
        discardCard(state, nullifyCard);
        triggerCatCuForInstantSingleScroll(state, nullifyCard, respondentSeat, 0);

        chain.isCanceled = !chain.isCanceled;
        chain.whoUsedLast = respondentSeat;
        chain.lastCardId=nullifyCard.id;
        state.activeCard = {
          ...state.activeCard,
          isCanceled: chain.isCanceled
        };

        // Bắt đầu vòng hỏi mới cho 3 người chơi còn lại (tuyệt đối KHÔNG hỏi lại người vừa dùng Diệu Kế)
        const newQuerySeats = [];
        for (const s of getSeatsAfter(state, respondentSeat)) {
          if (s === respondentSeat) continue;
          const p = state.players.find(x => x.seat === s);
          if (p && p.hp > 0) {
            const hasNullify = p.hand && p.hand.some(c => c.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE || (c.name && c.name.includes("Diệu Kế")));
            if (hasNullify) newQuerySeats.push(s);
          }
        }
        state.activeCard = {
          ...state.activeCard,
          nullifyRound: (Number(state.activeCard?.nullifyRound) || 0) + 1,
          nullifyBySeat: respondentSeat
        };
        recordSeatMatchStat(state, respondentSeat, "cardsPlayed", 1);
        recordSeatMatchStat(state, respondentSeat, "scrollsPlayed");

        if (newQuerySeats.length > 0) {
            chain.querySeats = newQuerySeats;
            chain.currentIdx = 0;
            state.waitingTargetSeat = newQuerySeats[0];
            state.waitingTimer = 40;
    state.timerStartAt = Date.now();

            recordAction(state, {
              type: "NULLIFY_PLAYED",
              casterSeat: respondentSeat,
              targetSeat:counteredSeat,counteredCardId,counteredTableKey,
              cardId: nullifyCard.id,
              cardName: nullifyCard.name,
              description: `🛡️ <b>${respondent.generalName}</b> đã tung <color=#55FF55><b>[Diệu Kế Phá Mưu]</b></color>! Trạng thái mưu kế ${formatCardText(rootCard)}: ${chain.isCanceled ? '<color=#FF5555>BỊ VÔ HIỆU HÓA</color>' : '<color=#55FF55>ĐƯỢC BẢO VỆ THÀNH CÔNG</color>'}. Đang chờ người chơi phản hồi tiếp theo (40s)...`
            });
            return { success: true, state };
        } else {
            recordAction(state, {
              type: "NULLIFY_PLAYED",
              casterSeat: respondentSeat,
              targetSeat:counteredSeat,counteredCardId,counteredTableKey,
              cardId: nullifyCard.id,
              cardName: nullifyCard.name,
              description: `🛡️ <b>${respondent.generalName}</b> đã tung <color=#55FF55><b>[Diệu Kế Phá Mưu]</b></color>! Trạng thái mưu kế ${formatCardText(rootCard)}: ${chain.isCanceled ? '<color=#FF5555>BỊ VÔ HIỆU HÓA</color>' : '<color=#55FF55>ĐƯỢC BẢO VỆ THÀNH CÔNG</color>'}. Không ai khác có Diệu Kế, tiến hành thực thi.`
            });

            if (chain.isCanceled) {
                return resolveCanceledNullifyChain(state, chain);
            } else {
                const cont = chain.continuation;
                const effCard = chain.rootCard;
                const target = chain.targetSeat;
                const effCaster = chain.casterSeat;
                state.nullifyChain = null;

                if (["BAI_COC_ACTION", "BORROW_SWORD_SLASH"].includes(cont?.type)) {
                  return resolveBaiCocAction(state, cont, false);
                }
                if (cont?.type === "TURN_JUDGEMENT") {
                  resolveJudgementCard(state, effCard, cont.seat);
                  if (state.phase === "AWAIT_NEAR_DEATH") return { success: true, state };
                  refreshLastDelta(state);
                  return { success: true, state };
                }
                if (cont?.type === "CONTINUE_AOE") {
                  const nextVictim = target;
                  if (!state.activeCard?.bossWave && state.activeCard?.reqType === "DODGE" && tryKhienMayDefense(state, nextVictim, "đòn diện rộng")) {
                     beginNextAoeVictim(state);
                  } else {
                     state.phase = "AWAIT_AOE";
                     state.waitingReactionType = state.activeCard?.reqType || "DODGE";
                     state.waitingTargetSeat = nextVictim;
                     state.waitingTimer = 40;
                     state.timerStartAt = Date.now();
                     refreshLastDelta(state);
                  }
                  return { success: true, state };
                }
                if (cont?.type === "CONTINUE_HARVEST") {
                  state.phase = "AWAIT_HARVEST";
                  state.waitingTargetSeat = target;
                  state.waitingTimer = 40;
    state.timerStartAt = Date.now();
                  recordAction(state, {
                    type: "AWAIT_HARVEST",
                    casterSeat: target,
                    description: `Kho Cứu Tế: Đang chờ <b>${state.players.find(p=>p.seat===target)?.generalName}</b> chọn bài (40s)...`
                  });
                  return { success: true, state };
                }
                return executeCardEffect(state, effCard, effCaster, target);
            }
        }
      }
    }

    if (accepted) return { error: "Cần chọn một lá Diệu Kế Phá Mưu hợp lệ" };

    // Nếu không dùng Diệu Kế (hoặc hết giờ):
    chain.currentIdx++;
    if (chain.currentIdx < chain.querySeats.length) {
      const nextSeat = chain.querySeats[chain.currentIdx];
      const nextGen = state.players.find(x => x.seat === nextSeat);
      state.waitingTargetSeat = nextSeat;
      state.waitingTimer = 40;
    state.timerStartAt = Date.now();
      recordAction(state, {
        type: "NULLIFY_PASS",
        casterSeat: respondentSeat,
        description: `⏭️ <b>${respondent.generalName}</b> không dùng Diệu Kế Phá Mưu. Đang hỏi <b>${nextGen ? nextGen.generalName : 'Ghế ' + nextSeat}</b> (40s)...`
      });
      return { success: true, state };
    }

    // ĐÃ HỎI HẾT CẢ VÒNG MÀ KHÔNG AI PHÁ TIẾP:
    if (chain.isCanceled) {
      return resolveCanceledNullifyChain(state, chain);
    }

    // Mưu kế được thực thi thành công!
    const { casterSeat, targetSeat } = chain;
    state.nullifyChain = null;
    if (["BAI_COC_ACTION", "BORROW_SWORD_SLASH"].includes(chain.continuation?.type)) {
      return resolveBaiCocAction(state, chain.continuation, false);
    }
    if (chain.continuation?.type === "TURN_JUDGEMENT") {
      resolveJudgementCard(state, rootCard, chain.continuation.seat);
      if (state.phase === "AWAIT_NEAR_DEATH") return { success: true, state };
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (chain.continuation?.type === "CONTINUE_AOE") {
      // Mưu kế diện rộng không bị hóa giải cho mục tiêu này -> Bắt đầu chờ Đỡ/Trảm từ nạn nhân
      const nextVictim = chain.targetSeat;
      if (!state.activeCard?.bossWave && state.activeCard?.reqType === "DODGE" && tryKhienMayDefense(state, nextVictim, "đòn diện rộng")) {
         beginNextAoeVictim(state);
      } else {
         state.phase = "AWAIT_AOE";
         state.waitingReactionType = state.activeCard?.reqType || "DODGE";
         state.waitingTargetSeat = nextVictim;
         state.waitingTimer = 40;
    state.timerStartAt = Date.now();
         refreshLastDelta(state);
      }
      return { success: true, state };
    }
    if (chain.continuation?.type === "CONTINUE_HARVEST") {
      // Mưu kế diện rộng không bị hóa giải cho mục tiêu này -> Bắt đầu chờ nạn nhân chọn bài
      const nextVictim = chain.targetSeat;
      state.phase = "AWAIT_HARVEST";
      state.waitingReactionType = "HARVEST";
      state.waitingTargetSeat = nextVictim;
      state.waitingTimer = 40;
    state.timerStartAt = Date.now();
      refreshLastDelta(state);
      return { success: true, state };
    }
    return executeCardEffect(state, rootCard, casterSeat, targetSeat);
  }

  if (state.phase === "AWAIT_HICH_CASTER_DISCARD" || state.phase === "AWAIT_HICH_TARGET_DISCARD") {
    const selection = state.hichSelection;
    const isCaster = state.phase === "AWAIT_HICH_CASTER_DISCARD";
    const expectedSeat = isCaster ? selection?.casterSeat : selection?.targetSeat;
    if (!selection || respondentSeat !== expectedSeat) return { error: "Hịch Tướng Sĩ không còn hiệu lực" };

    if (accepted && cardId) {
      const index = respondent.hand.findIndex((candidate) => candidate.id === cardId || candidate.name === cardId);
      if (index < 0) return { error: "Lá bài bỏ cho Hịch Tướng Sĩ không còn hợp lệ" };
      const discarded = respondent.hand.splice(index, 1)[0];
      discardCard(state, discarded);
      if (isCaster) {
        selection.casterDiscarded = true;
        respondent.sucSoiTurnsRemaining = Math.max(1, Number(respondent.sucSoiTurnsRemaining) || 0);
      } else {
        selection.targetDiscarded = true;
        respondent.sucSoiTurnsRemaining = Math.max(1, Number(respondent.sucSoiTurnsRemaining) || 0);
      }
      recordAction(state, {
        type: "HICH_TUONG_SI_DISCARD",
        casterSeat: selection.casterSeat,
        targetSeat: selection.targetSeat,
        cardId: discarded.id,
        cardName: discarded.name,
        card: cardSummary(discarded),
        cards: [cardSummary(discarded)],
        description: `📣 <b>${respondent.generalName}</b> đã tự chọn và bỏ ${formatCardText(discarded)} để nhận Sục Sôi.`
      });
    } else if (accepted) {
      return { error: "Cần chọn 1 lá bài để bỏ" };
    }

    if (isCaster && selection.targetSeat > 0) {
      const target = state.players.find((player) => player.seat === selection.targetSeat);
      if (target && isLivingPlayer(target) && target.hand.length > 0) {
        state.phase = "AWAIT_HICH_TARGET_DISCARD";
        state.waitingTargetSeat = target.seat;
        state.waitingReactionType = "HICH_DISCARD";
        state.waitingTimer = 40;
        state.timerStartAt = Date.now();
        recordAction(state, {
          type: "HICH_TUONG_SI_PROMPT_TARGET",
          casterSeat: selection.casterSeat,
          targetSeat: target.seat,
          description: `📣 ${target.generalName} được hỏi: có muốn bỏ 1 lá để nhận Sục Sôi không? Có thể Bỏ qua (40s).`
        });
        refreshLastDelta(state);
        return { success: true, state };
      }
    }
    return finishHichSelection(state, "đã xử lý lựa chọn bỏ bài");
  }

  if (state.phase === "AWAIT_THUY_TRIEU_RUT_GIVE") {
    const selection = state.thuyTrieuRutSelection;
    if (!selection || respondentSeat !== selection.giverSeat) return { error: "Không phải lượt đưa bài cho Thủy Triều Rút" };
    const giver = state.players.find((player) => player.seat === selection.giverSeat);
    const receiver = state.players.find((player) => player.seat === selection.receiverSeat);
    const index = accepted && cardId
      ? giver?.hand?.findIndex((candidate) => candidate.id === cardId) ?? -1
      : -1;
    if (!accepted || !cardId) return { error: "Cần chọn 1 lá trên tay để đưa" };
    if (index < 0) return { error: "Lá đưa không còn nằm trên tay" };
    if (!receiver || !isLivingPlayer(receiver)) return { error: "Người nhận không còn hợp lệ" };

    const given = giver.hand.splice(index, 1)[0];
    receiver.hand.push(given);
    state.thuyTrieuRutSelection = null;
    const isBasicGivenCard = given.category === CARD_CATEGORIES.BASIC;
    const handCountsAreEqual = giver.hand.length === receiver.hand.length;
    const victim = !isBasicGivenCard && !handCountsAreEqual
      ? (giver.hand.length < receiver.hand.length ? giver : receiver)
      : null;
    recordAction(state, {
      type: "THUY_TRIEU_RUT_GIVE",
      casterSeat: selection.casterSeat,
      targetSeat: selection.targetSeat,
      cardId: selection.cardId,
      cardName: selection.cardName,
      givenCard: cardSummary(given),
      giverSeat: giver.seat,
      receiverSeat: receiver.seat,
      description: isBasicGivenCard
        ? `🌊 ${giver.generalName} đưa [${given.name}] cho ${receiver.generalName}. Đây là Bài Cơ Bản nên không so số bài, không gây sát thương Thủy.`
        : handCountsAreEqual
          ? `🌊 ${giver.generalName} đưa [${given.name}] cho ${receiver.generalName}. Lá không phải Bài Cơ Bản, nhưng hai bên bằng số bài nên không ai chịu sát thương Thủy.`
          : `🌊 ${giver.generalName} đưa [${given.name}] cho ${receiver.generalName}. Lá không phải Bài Cơ Bản; ${victim.generalName} ít bài hơn sau chuyển và chịu 1 sát thương Thủy.`
    });
    if (victim) {
      state.phase = "PLAY";
      state.waitingTargetSeat = 0;
      state.waitingReactionType = "NONE";
      state.waitingTimer = 0;
      const damageResult = applyDamageToPlayer(state, victim.seat, 1, "Thủy Triều Rút", "WATER", false, {
        attackerSeat: Number(selection.casterSeat) || 0,
        singleTargetScrollCasterSeat: Number(selection.casterSeat) || 0
      });
      if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
        state.pendingAfterUatKhi = { type: "RESET_WAITING" };
        refreshLastDelta(state);
        return { success: true, state };
      }
      if (["AWAIT_NGHIA_TU", "AWAIT_DOAN_MENH"].includes(state.phase)) state.pendingAfterUatKhi = { type: "RESET_WAITING" };
      if (state.phase !== "PLAY") return { success: true, state };
    }
    resetWaitingState(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_DRUM_CHOICE") {
    const selection = state.drumSelection;
    if (!selection || respondentSeat !== selection.targetSeat) return { error: "Không phải lượt phản hồi Điểm Trống" };
    const target = state.players.find((player) => player.seat === selection.targetSeat);
    const owner = state.players.find((player) => player.seat === selection.ownerSeat);
    if (!target || target.hand.length === 0) {
      state.drumSelection = null;
      resetWaitingState(state);
      return { success: true, state };
    }
    if (accepted && cardId) {
      const index = target.hand.findIndex((candidate) => candidate.id === cardId || candidate.name === cardId);
      if (index < 0) return { error: "Lá bỏ cho Điểm Trống không còn hợp lệ" };
      const discarded = target.hand.splice(index, 1)[0];
      discardCard(state, discarded);
      state.drumSelection = null;
      resetWaitingState(state);
      recordAction(state, {
        type: "DRUM_DISCARD",
        casterSeat: selection.ownerSeat,
        targetSeat: selection.targetSeat,
        cardId: discarded.id,
        cardName: discarded.name,
        skillActivations: [{ name: "Điểm Trống", seat: selection.ownerSeat }],
        card: cardSummary(discarded),
        cards: [cardSummary(discarded)],
        description: `🥁 <b>${target.generalName}</b> chọn bỏ ${formatCardText(discarded)} theo Điểm Trống của <b>${owner?.generalName || "người dùng Trống Đồng"}</b>.`
      });
      return { success: true, state };
    }
    state.drumReveal = {
      viewerSeat: selection.ownerSeat,
      targetSeat: selection.targetSeat,
      cards: target.hand.map(cardSummary)
    };
    state.drumSelection = null;
    resetWaitingState(state);
    recordAction(state, {
      type: "DRUM_REVEAL",
      casterSeat: selection.ownerSeat,
      targetSeat: selection.targetSeat,
      description: `🥁 ${target.generalName} chọn lộ toàn bộ bài trên tay cho ${owner?.generalName || "người dùng Trống Đồng"} xem đến hết lượt.`
    });
    return { success: true, state };
  }

  if (state.phase === "AWAIT_TARGET_CARD") {
    if (!accepted && state.targetCardSelection?.effectType === "HICH_TUONG") return completeTargetCardSelection(state, respondentSeat, "HICH_DONE");
    if (!accepted) {
      if (state.targetCardSelection?.effectType === "AN_DAN") {
        if (state.targetCardSelection.chooserSeat !== respondentSeat || state.turnStart?.seat !== respondentSeat) {
          return { error: "An Dân không còn hiệu lực" };
        }
        // Older pending selections already set skipDraw when opening the picker.
        state.turnStart.skipDraw = false;
        resetTargetCardSelection(state);
        return continueTurnStart(state);
      }
      if (state.targetCardSelection?.effectType === "UU_THIEP") {
        const chooser = state.players.find((p) => p.seat === respondentSeat);
        const uuThiepSlash = state.targetCardSelection.uuThiepSlash || null;
        recordAction(state, {
          type: "UU_THIEP_SKIPPED",
          casterSeat: respondentSeat,
          targetSeat: uuThiepSlash?.targetSeat || state.targetCardSelection.targetSeat || 0,
          skillActivations: [{ name: "Ưu Thiếp", seat: respondentSeat }],
          description: `🐎 <b>${chooser ? chooser.generalName : "Lã Đường"}</b> không kích hoạt [Ưu Thiếp].`
        });
        if (uuThiepSlash?.slashCard) {
          return resumePendingSlash(
            state,
            uuThiepSlash.slashCard,
            uuThiepSlash.casterSeat,
            uuThiepSlash.targetSeat,
            uuThiepSlash.options || { skipUuThiep: true, skipSlashInit: true }
          );
        }
        resetTargetCardSelection(state);
        return { success: true, state };
      }
      return { error: "Cần chọn một lá bài mục tiêu" };
    }
    const chosenToken = (cardIds && typeof cardIds === "object" && cardIds.targetCardId)
      || (payload && typeof payload === "object" && payload.targetCardId)
      || (typeof targetCardId === "string" ? targetCardId : null)
      || (typeof cardId === "string" ? cardId : null);
    return completeTargetCardSelection(state, respondentSeat, chosenToken);
  }

  if (state.phase === "AWAIT_TRAN_TIEN") {
    const pending = state.tranTienPending;
    if (!pending || respondentSeat !== pending.killerSeat) {
      return { error: "Không phải lượt chọn Trận Tiền" };
    }
    const killer = state.players.find((p) => p.seat === pending.killerSeat);
    const chooseHeal = Boolean(accepted && cardId !== "DRAW" && cardId !== "DRAW_2");
    if (chooseHeal) {
      healPlayerHp(state, killer, 1);
      triggerKhuyenNong(state, killer.seat);
      recordAction(state, {
        type: "TRAN_TIEN_HEAL",
        casterSeat: killer.seat,
        targetSeat: pending.victimSeat,
        skillActivations: [{ name: "Trận Tiền", seat: killer.seat }],
        description: `⚔️ <b>${killer.generalName}</b> kích hoạt [Trận Tiền], chọn hồi 1 Máu sau khi hạ gục đối thủ.`
      });
    } else {
      drawCards(state, killer.seat, 2);
      recordAction(state, {
        type: "TRAN_TIEN_DRAW",
        casterSeat: killer.seat,
        targetSeat: pending.victimSeat,
        skillActivations: [{ name: "Trận Tiền", seat: killer.seat }],
        description: `⚔️ <b>${killer.generalName}</b> kích hoạt [Trận Tiền], chọn rút 2 lá bài sau khi hạ gục đối thủ.`
      });
    }
    return finishTranTienChoice(state);
  }

  if (state.phase === "AWAIT_UAT_KHI_TARGET") {
    const pending = state.uatKhiPending;
    if (!pending || pending.casterSeat !== respondentSeat) {
      return { error: "Không có Uất Khí đang chờ chọn mục tiêu" };
    }
    const victim = state.players.find((p) => p.seat === respondentSeat);

    if (!accepted || (!cardId && !targetCardId)) {
      if (pending.targets.length === 0) {
        recordAction(state, {
          type: "UAT_KHI_DECLINED",
          casterSeat: respondentSeat,
          skillActivations: [{ name: "Uất Khí", seat: respondentSeat }],
          description: `💢 <b>${victim?.generalName || "Thi Sách"}</b> không chọn ai cho [Uất Khí].`
        });
      }
      return finishUatKhiTargetSelection(state);
    }

    const rawTarget = targetCardId || cardId;
    let chosenSeats = [];
    if (typeof rawTarget === "string" && rawTarget.includes(",")) {
      chosenSeats = rawTarget.split(",").map((s) => Number(s.trim())).filter((s) => Number.isInteger(s) && s > 0);
    } else if (Array.isArray(rawTarget)) {
      chosenSeats = rawTarget.map(Number);
    } else {
      const singleSeat = Number(rawTarget);
      if (Number.isInteger(singleSeat) && singleSeat > 0) chosenSeats = [singleSeat];
    }

    if (chosenSeats.length === 0) {
      return { error: "Mục tiêu Uất Khí không hợp lệ" };
    }

    for (const seat of chosenSeats) {
      if (pending.targets.length >= pending.maxTargets) break;
      if (pending.targets.includes(seat)) continue;
      const target = state.players.find((p) => p.seat === seat);
      if (!target || !isLivingPlayer(target) || target.seat === respondentSeat) continue;

      healPlayerHp(state, target, 1, respondentSeat);
      triggerKhuyenNong(state, target.seat);
      drawCards(state, target.seat, 2);
      pending.targets.push(target.seat);
      recordAction(state, {
        type: "UAT_KHI_TRIGGERED",
        casterSeat: respondentSeat,
        targetSeat: target.seat,
        skillActivations: [{ name: "Uất Khí", seat: respondentSeat }],
        description: `💢 <b>${victim?.generalName || "Thi Sách"}</b> chọn <b>${target.generalName}</b> kích hoạt [Uất Khí]: hồi 1 máu (${target.hp}/${target.maxHp}) và rút 2 lá bài!`
      });
    }

    const remainingCandidates = state.players.filter(
      (p) => isLivingPlayer(p) && p.seat !== respondentSeat && !pending.targets.includes(p.seat)
    );
    const remainingAllies = state.players.filter(
      (p) => isLivingPlayer(p) && p.seat !== respondentSeat && areTeammatesInState(state, respondentSeat, p.seat) && !pending.targets.includes(p.seat)
    );

    if (
      pending.targets.length >= pending.maxTargets ||
      remainingCandidates.length === 0 ||
      ((victim?.isAI || victim?.isAiTakeover || victim?.isDisconnected) && remainingAllies.length === 0)
    ) {
      return finishUatKhiTargetSelection(state);
    }

    state.waitingTargetSeat = respondentSeat;
    state.waitingReactionType = "UAT_KHI_TARGET";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "UAT_KHI_TARGET_PROMPT",
      casterSeat: respondentSeat,
      description: `💢 <b>${victim?.generalName || "Thi Sách"}</b> có thể chọn thêm 1 người nữa cho [Uất Khí] hoặc Bỏ qua.`
    });
    return { success: true, state };
  }

  // --- 0.5. PHẢN HỒI CHỌN BÀI KHO LƯƠNG (AWAIT_HARVEST) ---
  if (state.phase === "AWAIT_HARVEST" && state.harvestPool) {
    let pickedCard = null;
    if (cardId) {
      const idx = state.harvestPool.findIndex(c => c.id === cardId);
      if (idx < 0) return { error: "Lá Kho Cứu Tế không còn hợp lệ" };
      pickedCard = state.harvestPool.splice(idx, 1)[0];
    }
    if (!pickedCard && state.harvestPool.length > 0) {
      pickedCard = state.harvestPool.shift(); // Tự động lấy lá đầu nếu không chọn hoặc hết giờ
    }

    if (pickedCard) {
      respondent.hand.push(pickedCard);
      state.harvestPickedCardIds = [...(state.harvestPickedCardIds || []), pickedCard.id];
      recordAction(state, {
        type: "HARVEST_PICKED",
        casterSeat: respondentSeat,
        cardId: pickedCard.id,
        cardName: pickedCard.name,
        description: `🍚 <b>${respondent.generalName}</b> đã chọn lá [<b>${pickedCard.name}</b>] từ Kho Cứu Tế!`
      });
    }

    // Chuyển sang người chọn tiếp theo
    if (state.harvestPickers && state.harvestPickers.length > 0) {
      state.harvestPickers.shift(); // Bỏ người vừa chọn
    }

    // Continue to next picker (this will check for Nullify again)
    const hasMore = beginNextHarvestPicker(state);
    if (!hasMore && state.harvestPickers && state.harvestPickers.length === 0 && (!state.harvestPool || state.harvestPool.length === 0)) {
        state.phase = "PLAY";
        state.waitingTargetSeat = 0;
        state.waitingReactionType = null;
        state.activeCard = null;
    }
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (state.phase === "AWAIT_DOAN_DAO_CHOICE") {
    const activeCard = state.activeCard || {};
    const target = state.players.find((player) => player.seat === activeCard.targetSeat);
    const doanDao = firstEquipmentHook(respondent, 'slashHitReplacement')?.card;
    if (accepted && doanDao && target && buildTargetCardOptions(state, target.seat, false, true).length >= 2) {
      return startTargetCardSelection(state, doanDao, respondent.seat, target.seat, {
        allowDelayed: false,
        includeHand: true,
        operation: "DESTROY",
        effectType: "DOAN_DAO",
        remainingCount: 2
      });
    }
    return resolveSlashDamageAfterDefense(state, activeCard.targetSeat);
  }

  if (state.phase === "AWAIT_OAI_NHUOC") {
    if (accepted) {
      const selectedIds = Array.isArray(cardIds) ? cardIds.map(String) : [];
      if (selectedIds.length !== 2 || new Set(selectedIds).size !== 2) {
        return { error: "[Oai Nhược] cần chọn đúng 2 lá khác nhau" };
      }
      const selectedIndexes = selectedIds.map((selectedId) =>
        respondent.hand.findIndex((card) => String(card.id) === selectedId || String(card.name) === selectedId));
      if (selectedIndexes.some((index) => index < 0) || new Set(selectedIndexes).size !== 2) {
        return { error: "[Oai Nhược] bài đã chọn không còn hợp lệ" };
      }
      const caster = state.players.find((player) => player.seat === state.activeCard?.casterSeat);
      const selectedCards = selectedIndexes.map((index) => respondent.hand[index]);
      const dodgeCard = selectedCards.find((card) => canUseCardAsDodgeAgainstSlash(respondent, card, caster, state.activeCard));
      if (!dodgeCard) return { error: "[Oai Nhược] 2 lá phải có 1 lá Đỡ hợp lệ" };
      const costCard = selectedCards.find((card) => card !== dodgeCard);
      respondent.hand.splice(respondent.hand.indexOf(costCard), 1);
      discardCard(state, costCard);
      respondent.hand.splice(respondent.hand.indexOf(dodgeCard), 1);
      discardCard(state, dodgeCard);
      recordAction(state, {
        type: "OAI_NHUOC_DISCARD",
        casterSeat: state.activeCard.casterSeat,
        targetSeat: respondentSeat,
        skillActivations: [{ name: "Oai Nhược", seat: respondentSeat }],
        cardId: costCard.id,
        cardName: costCard.name,
        card: cardSummary(costCard),
        cards: [cardSummary(costCard), cardSummary(dodgeCard)],
        cardIds: [costCard.id, dodgeCard.id],
        description: `🐘 <b>${respondent.generalName}</b> bỏ ${formatCardText(costCard)} và dùng ${formatCardText(dodgeCard)} để hóa giải [Oai Nhược].`
      });
      beginSlashAfterDodge(state, caster, respondentSeat, formatCardText(dodgeCard));
      return { success: true, state };
    }

    const slashDamage = Math.max(0, Number(state.activeCard?.damage) || 1);
    recordAction(state, {
      type: "OAI_NHUOC_HP_LOSS",
      casterSeat: state.activeCard.casterSeat,
      targetSeat: respondentSeat,
      skillActivations: [{ name: "Oai Nhược", seat: respondentSeat }],
      damage: slashDamage,
      description: `💥 ${respondent.generalName} chọn chịu ${slashDamage} sát thương của đòn Trảm do [Oai Nhược].`
    });
    return resolveSlashDamageAfterDefense(state, respondentSeat);
  }

  if (state.phase === "AWAIT_THU_MUC") {
    const activeCard = state.activeCard || {};
    if (accepted) {
      const index = respondent.hand.findIndex((card) => card.id === cardId && ["RED", "ORANGE"].includes(cardColor(card.suit)));
      if (index < 0) return { error: "Thủ Mục cần bỏ 1 lá bài Đỏ hoặc bài Cam trên tay" };
      const discarded = respondent.hand.splice(index, 1)[0];
      discardCard(state, discarded);
      const currentDamage = Number(activeCard.damage);
      state.activeCard = { ...activeCard, damage: Math.max(0, (Number.isFinite(currentDamage) ? currentDamage : 1) - 1), thuMucResolved: true };
      drawCards(state, respondentSeat, 1);
      recordAction(state, { type: "THU_MUC_REDUCED", casterSeat: respondentSeat, targetSeat: respondentSeat, cardId: discarded.id, cardName: discarded.name, skillActivations: [{ name: "Thủ Mục", seat: respondentSeat }], description: `🛡️ ${respondent.generalName} kích hoạt [Thủ Mục], giảm 1 sát thương Trảm và rút 1 lá bài.` });
    } else {
      state.activeCard = { ...activeCard, thuMucResolved: true };
    }
    return resolveSlashDamageAfterDefense(state, respondentSeat);
  }

  if (state.phase === "AWAIT_SLASH_DEFENSE") {
    if (accepted && (cardId === "MAT_VU" || payload?.matVu) && respondent.s91100?.matVu) {
      const mv = respondent.s91100.matVu; respondent.s91100.matVu = null; discardCard(state, mv);
      recordAction(state, { type: "MAT_VU_DODGE", casterSeat: respondentSeat, targetSeat: state.activeCard?.casterSeat,
        skillActivations: [{ name: "Mật Vũ", seat: respondentSeat }],
        description: `🌫️ <b>${respondent.generalName}</b> lật [Mật Vũ] như 1 lá Đỡ.` });
      beginSlashAfterDodge(state, state.players.find((x)=>x.seat===state.activeCard?.casterSeat), respondentSeat, "Mật Vũ", "Mật Vũ");
      return { success: true, state };
    }
    if (accepted && cardId) {
      if (cardId === "AN_TICH" || String(cardId).startsWith("AN_TICH:")) {
        respondent.anTichCards = respondent.anTichCards || [];
        if (!respondent.anTichCards.length) return { error: "Không có lá Ẩn" };
        const hiddenId = String(cardId).startsWith("AN_TICH:") ? String(cardId).slice("AN_TICH:".length) : "";
        const hiddenIndex = hiddenId
          ? respondent.anTichCards.findIndex((card) => card.id === hiddenId)
          : respondent.anTichCards.length - 1;
        if (hiddenIndex < 0) return { error: "Lá Ẩn đã chọn không còn hợp lệ" };
        const hidden = respondent.anTichCards.splice(hiddenIndex, 1)[0];
        discardCard(state, hidden);
        drawCards(state, respondentSeat, 2);
        recordAction(state, { type: "AN_TICH_DRAW", casterSeat: respondentSeat, targetSeat: respondentSeat,
          skillActivations: [{ name: "Ẩn Tích", seat: respondentSeat }],
          description: `🌫️ <b>${respondent.generalName}</b> dùng lá [Ẩn] như Đỡ nhờ [Ẩn Tích], rút 2 lá.` });
        beginSlashAfterDodge(state, state.players.find((player) => player.seat === state.activeCard?.casterSeat), respondentSeat, "Ẩn Tích", "Ẩn Tích");
        return { success: true, state };
      }
      if (String(cardId).startsWith("TRUYEN_DAO")) {
        const owner = state.players.find((x) => x.s6170?.truyenDaoBook?.allySeat === respondentSeat);
        if (!owner) return { error: "Không có Sách Truyền Đạo" };
        const book = owner.s6170.truyenDaoBook.card;
        owner.s6170.truyenDaoBook = null;
        discardCard(state, book);
        if (!isDodge(book) && (respondent.hand || []).length > 0) {
          enqueueChoice(state, { kind: "DISCARD_HAND", ownerSeat: respondentSeat, casterSeat: owner.seat, remaining: 1,
            skillName: "Truyền Đạo", actionType: "TRUYEN_DAO_DISCARD", title: "📖 TRUYỀN ĐẠO: CHỌN LÁ BỎ",
            desc: `📖 Sách [Truyền Đạo] không phải Đỡ: bạn phải bỏ 1 lá trên tay. Chọn lá sẽ bỏ; hết giờ hệ thống tự bỏ lá ít giá trị nhất.` });
        }
        const casterTd = state.players.find((x) => x.seat === (state.activeCard ? state.activeCard.casterSeat : 0));
        recordAction(state, { type: "TRUYEN_DAO_DODGE", casterSeat: owner.seat, targetSeat: respondentSeat,
          skillActivations: [{ name: "Truyền Đạo", seat: owner.seat }],
          description: `📖 <b>${respondent.generalName}</b> lật Sách [Truyền Đạo] của ${owner.generalName} dùng như Đỡ!` });
        beginSlashAfterDodge(state, casterTd, respondentSeat, "Truyền Đạo", "Truyền Đạo");
        return { success: true, state };
      }
      if (heroHasSkill(respondent, "TRAN_THU")) {
        const eqIdx = (respondent.equipments || []).findIndex(e => e.id === cardId || e.name === cardId);
        if (eqIdx >= 0) {
          const caster = state.players.find(x => x.seat === (state.activeCard ? state.activeCard.casterSeat : 0));
          const eqCard = respondent.equipments.splice(eqIdx, 1)[0];
          discardCard(state, eqCard);
          recordAction(state, {
            type: "TRAN_THU_TRIGGERED",
            casterSeat: respondentSeat,
            cardId: eqCard.id,
            cardName: eqCard.name,
            skillActivations: [{ name: "Trấn Thủ", seat: respondentSeat }],
            description: `🛡️ ${respondent.generalName} bỏ trang bị [${eqCard.name}] kích hoạt [Trấn Thủ] để Đỡ đòn Trảm.`
          });
          beginSlashAfterDodge(state, caster, respondentSeat, `Trấn Thủ (${eqCard.name})`, "Trấn Thủ");
          return { success: true, state };
        }
      }
      if (cardId === "KHIEN_MAY" || cardId === "KHIEN_MAY_BEN" || cardId === "khien_may") {
        const caster = state.players.find(x => x.seat === (state.activeCard ? state.activeCard.casterSeat : 0));
        const hasThuanThien = getEquippedWeapon(caster, "Thuận Thiên") || Boolean(state.activeCard?.ignoreArmor);
        if (hasThuanThien) {
          return { error: state.activeCard?.ignoreArmor ? "Đòn Trảm bỏ qua Trang bị Giáp!" : "Đối phương trang bị Kiếm Thuận Thiên, đòn Trảm bỏ qua Trang bị Giáp!" };
        }
        const armor = getEquippedKhienMay(respondent);
        if (!armor) return { error: "Không có Khiên Mây Bện để phán xét" };
        const judgeCard = drawJudgementCard(state);
        const isRed = khienMayJudgementSucceeds(judgeCard);
        recordAction(state, {
          type: isRed ? "KHIEN_MAY_SUCCESS" : "KHIEN_MAY_FAILED",
          casterSeat: respondentSeat,
          targetSeat: respondentSeat,
          cardId: armor.id,
          cardName: armor.name || "Khiên Mây Bện",
          judgeCard: judgeCard ? { id: judgeCard.id, name: judgeCard.name, suit: judgeCard.suit, rank: judgeCard.rank } : null,
          description: isRed
            ? `🛡️ [Khiên Mây Bện] của ${respondent.generalName} lật bài ${judgeCard.suit} ${judgeCard.rank} và lớn hơn 4, coi như đã dùng Đỡ hóa giải đòn Trảm!`
            : `🛡️ [Khiên Mây Bện] của ${respondent.generalName} lật bài ${judgeCard.suit} ${judgeCard.rank} và không lớn hơn 4, phán xét thất bại.`
        });
        if (isRed) {
          const caster = state.players.find(x => x.seat === (state.activeCard ? state.activeCard.casterSeat : 0));
          beginSlashAfterDodge(state, caster, respondentSeat, "Khiên Mây Bện");
          return { success: true, state };
        } else {
          if (!state.activeCard) state.activeCard = {};
          if (!state.activeCard.khienMayFailedSeats) state.activeCard.khienMayFailedSeats = [];
          state.activeCard.khienMayFailedSeats.push(respondentSeat);
          refreshLastDelta(state);
          return { success: true, state };
        }
      }

      const caster = state.players.find(x => x.seat === (state.activeCard ? state.activeCard.casterSeat : 0));
      const handIdx = respondent.hand.findIndex(c => (c.id === cardId || c.name === cardId || ((cardId === "DO" || cardId === "do") && isDodge(c))) && canUseCardAsDodgeAgainstSlash(respondent, c, caster, state.activeCard, state));
      const equipmentIdx = handIdx < 0
        ? (respondent.equipments || []).findIndex(c => (c.id === cardId || c.name === cardId) && canUseCardAsDodgeAgainstSlash(respondent, c, caster, state.activeCard, state))
        : -1;
      if (handIdx < 0 && equipmentIdx < 0) {
        if (caster && heroHasSkill(caster, "THO_BINH") && getDistance(state, caster.seat, respondent.seat) <= 2) {
          const cardCandidate = respondent.hand.find(c => c.id === cardId || c.name === cardId) || (respondent.equipments || []).find(c => c.id === cardId || c.name === cardId);
          if (cardCandidate && isThoBinhBlockedRank(cardCandidate)) {
            return { error: "Do kỹ năng [Thổ Binh] của Tông Đản (Cự ly ≤ 2), không thể dùng lá Đỡ từ 0 đến 5!" };
          }
        }
        return { error: "Lá Đỡ hoặc trang bị không còn hợp lệ cho đòn Trảm này" };
      }
      {
        const dodgeCard = handIdx >= 0 ? respondent.hand.splice(handIdx, 1)[0] : respondent.equipments.splice(equipmentIdx, 1)[0];
        discardCard(state, dodgeCard);
        const isTienThoai = heroHasSkill(respondent, "TIEN_THOAI") && isSlash(dodgeCard);
        beginSlashAfterDodge(state, caster, respondentSeat, isTienThoai ? "Trảm (Tiến Thoái)" : formatCardText(dodgeCard), isTienThoai ? "Tiến Thoái" : "");
        return { success: true, state };
      }
    }

    if (accepted) return { error: "Cần chọn một lá Đỡ hợp lệ" };
    if (state.activeCard?.doGiaSlash) {
      const attackerSeat = state.activeCard.casterSeat; const victimSeat = respondentSeat;
      discardCard(state, state.activeCard);
      state.activeCard = null; resetWaitingState(state); state.phase = "PLAY";
      applyDamageToPlayerWithSkills(state, victimSeat, 1, "Đỗ Gia", "NORMAL", false, { attackerSeat });
      checkGameOver(state);
      return { success: true, state };
    }

    // Không né hoặc hết giờ: Đoản Đao cho người gây sát thương quyền chọn thay thế sát thương.
    const activeCard = state.activeCard || {};
    const caster = state.players.find((player) => player.seat === activeCard.casterSeat);
    const doanDao = firstEquipmentHook(caster, 'slashHitReplacement')?.card;
    if (doanDao && buildTargetCardOptions(state, respondentSeat, false, true).length >= 2) {
      state.phase = "AWAIT_DOAN_DAO_CHOICE";
      state.waitingTargetSeat = caster.seat;
      state.waitingReactionType = "DOAN_DAO_CHOICE";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      recordAction(state, {
        type: "DOAN_DAO_CHOICE",
        casterSeat: caster.seat,
        targetSeat: respondentSeat,
        skillActivations: [{ name: "Đoạn Đao", seat: caster.seat }],
        cardId: doanDao.id,
        cardName: doanDao.name,
        description: `🗡️ ${caster.generalName} chọn: gây sát thương hoặc dùng [Đoản Đao Lam Sơn] hủy 2 lá của ${respondent.generalName}.`
      });
      return { success: true, state };
    }
    return resolveSlashDamageAfterDefense(state, respondentSeat);
  }

  if (state.phase === "AWAIT_SONG_CUNG_FOLLOW_UP") {
    const caster = respondent;
    const targetSeat = state.activeCard?.targetSeat || 0;
    const requestedIds = Array.isArray(cardIds) ? cardIds : [];
    if (accepted) {
      const distinctIds = [...new Set(requestedIds.filter(Boolean))];
      if (distinctIds.length !== 2) return { error: "Cần chọn đúng 2 lá để kích hoạt Song Cung" };
      const selected = distinctIds.map((id) => {
        const handIndex = caster.hand.findIndex((card) => card.id === id);
        if (handIndex >= 0) return { source: "HAND", index: handIndex, card: caster.hand[handIndex] };
        const equipmentIndex = (caster.equipments || []).findIndex((card) => card.id === id);
        if (equipmentIndex >= 0 && caster.equipments[equipmentIndex].id === state.activeCard?.songCungCardId) return null;
        if (equipmentIndex >= 0) return { source: "EQUIPMENT", index: equipmentIndex, card: caster.equipments[equipmentIndex] };
        return null;
      });
      if (selected.some((entry) => !entry)) return { error: "Lá bỏ cho Song Cung không còn hợp lệ" };
      // Hand and equipment each have their own index space. Removing by the
      // shared numeric index can delete Song Cung itself when one cost comes
      // from each zone, so resolve each selected card by id in its own zone.
      const cards = [];
      for (const entry of selected) {
        const zone = entry.source === "HAND" ? caster.hand : caster.equipments;
        const removeIndex = zone.findIndex((card) => card.id === entry.card.id);
        if (removeIndex < 0) return { error: "Lá bỏ cho Song Cung không còn hợp lệ" };
        cards.push(zone.splice(removeIndex, 1)[0]);
      }
      for (const card of cards) discardCard(state, card);
      recordAction(state, {
        type: "SONG_CUNG_TRIGGERED",
        casterSeat: caster.seat,
        targetSeat,
        skillActivations: [{ name: "Song Cung Mường Nhạ", seat: caster.seat }],
        description: `🏹 <b>${caster.generalName}</b> bỏ 2 lá kích hoạt [Song Cung Mường Nhạ], bỏ qua Đỡ để Trảm gây ${Number(state.activeCard?.damage) || 1} sát thương!`
      });
      state.activeCard = { ...state.activeCard, songCungBypassDodge: true };
      return resolveSlashDamageAfterDefense(state, targetSeat);
    }

    resetWaitingState(state);
    recordAction(state, {
      type: "SONG_CUNG_PASSED",
      casterSeat: caster.seat,
      targetSeat,
      description: `🏹 ${caster.generalName} không kích hoạt Song Cung Mường Nhạ. Mục tiêu né Trảm thành công.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  // Migrate states created by the old follow-up prompt.
  if (state.phase === "AWAIT_NAM_SON_FOLLOW_UP") {
    const caster = respondent;
    const targetSeat = Number(state.activeCard?.targetSeat) || 0;
    const target = state.players.find(x => x.seat === targetSeat);
    if (state.activeCard?.countsTowardTurnSlashLimit !== false) {
      state.slashesUsedThisTurn = Math.max(0, (Number(state.slashesUsedThisTurn) || 0) - 1);
    }
    resetWaitingState(state);
    recordAction(state, {
      type: "DODGE_SUCCESS",
      casterSeat: caster.seat,
      targetSeat,
      description: `🛡️ ${target?.generalName || `Ghế ${targetSeat}`} đã né đòn. [Trường Đao Nam Sơn] xem như chưa sử dụng lượt Trảm.`
    });
    return { success: true, state };
  }

  if (state.phase === "AWAIT_BORROW_SWORD") {
    const weapon = respondent.equipments?.find((equipment) => equipment.id === state.activeCard?.weaponId);
    if (accepted && cardId) {
      if (!weapon) {
        return { error: "Mục tiêu Mượn Gươm không còn hợp lệ" };
      }
      return beginBorrowSwordSlash(state, respondent, cardId);
    }
    if (accepted) return { error: "Cần chọn một lá Trảm hợp lệ để Mượn Gươm" };

    const borrowCard = state.activeCard;
    if (weapon) {
      respondent.equipments = respondent.equipments.filter((equipment) => equipment.id !== weapon.id);
      const owner = state.players.find((player) => player.seat === borrowCard?.casterSeat);
      if (owner) owner.hand.push(weapon);
    }
    resetWaitingState(state);
    recordAction(state, {
      type: "BORROW_SWORD_PASSED",
      casterSeat: borrowCard?.casterSeat || 0,
      targetSeat: respondentSeat,
      description: `🗡️ ${respondent.generalName} không đánh Trảm. Vũ khí đã về tay người dùng Mượn Gươm.`
    });
    return { success: true, state };
  }

  // --- 2. PHẢN HỒI CẨM NANG DIỆN RỘNG (Mưa Tên / Giặc Tới) ---
  if (state.phase === "AWAIT_AOE") {
    const isArrow = state.waitingReactionType === "DODGE"
      || state.activeCard?.reqType === "DODGE";
    const aoeName = state.activeCard?.cardName || "";
    let satisfied = false;
    let responseCard = null;

    if (accepted && (cardId === "KHIEN_MAY" || cardId === "KHIEN_MAY_BEN")) {
      if (!isArrow) return { error: "Khiên Mây Bện chỉ có tác dụng khi cần Đỡ (Né)" };
      if (state.activeCard?.bossWave) return { error: "Sóng Dữ chỉ nhận Đỡ hoặc Trang bị trên tay" };
      const armor = getEquippedKhienMay(respondent);
      if (!armor) return { error: "Không có Khiên Mây Bện để phán xét" };
      const judgeCard = drawJudgementCard(state);
      const isRed = khienMayJudgementSucceeds(judgeCard);
      recordAction(state, {
          type: isRed ? "KHIEN_MAY_SUCCESS" : "KHIEN_MAY_FAILED",
          casterSeat: respondentSeat,
          targetSeat: respondentSeat,
        cardId: armor.id,
        cardName: armor.name || "Khiên Mây Bện",
        judgeCard: judgeCard ? { id: judgeCard.id, name: judgeCard.name, suit: judgeCard.suit, rank: judgeCard.rank } : null,
        description: isRed
          ? `🛡️ [Khiên Mây Bện] của ${respondent.generalName} lật bài ${judgeCard.suit} ${judgeCard.rank} và lớn hơn 4, coi như đã dùng Đỡ né đòn diện rộng!`
          : `🛡️ [Khiên Mây Bện] của ${respondent.generalName} lật bài ${judgeCard.suit} ${judgeCard.rank} và không lớn hơn 4, phán xét thất bại.`
      });
      if (isRed) {
        recordSeatMatchStat(state, respondentSeat, "dodgesPlayed");
        beginNextAoeVictim(state);
        refreshLastDelta(state);
        checkGameOver(state);
        return { success: true, state };
      } else {
        if (!state.activeCard) state.activeCard = {};
        if (!state.activeCard.khienMayFailedSeats) state.activeCard.khienMayFailedSeats = [];
        state.activeCard.khienMayFailedSeats.push(respondentSeat);
        refreshLastDelta(state);
        return { success: true, state };
      }
    }

    if (accepted && cardId) {
      let c = null;
      let isTienThoai = false;
      let isSonChien = false;
      let isCocNgam = false;
      let isThanChinh = false;
      if (isArrow) {
        const idx = respondent.hand.findIndex(cand => (cand.id === cardId || cand.name === cardId) && (canUseCardAsDodge(respondent, cand) || (state.activeCard?.bossWave && cand.category === CARD_CATEGORIES.EQUIPMENT)));
        if (idx < 0) return { error: "Lá Đỡ không còn hợp lệ" };
        c = respondent.hand.splice(idx, 1)[0];
        isTienThoai = heroHasSkill(respondent, "TIEN_THOAI") && isSlash(c);
      } else {
        const choice = findReactionSlashChoice(respondent, cardId);
        const consumed = consumeReactionSlashChoice(respondent, choice);
        if (!consumed) return { error: "Lá Trảm không còn hợp lệ" };
        c = consumed.card;
        isTienThoai = consumed.isTienThoai;
        isSonChien = consumed.isSonChien;
        isCocNgam = consumed.isCocNgam;
        isThanChinh = consumed.isThanChinh;
      }
      // Keep the exact response card in the public action. The card may no
      // longer be discoverable from the discard pile after the next AOE
      // victim is advanced, which previously made remote clients render no
      // card for Giặc Tới/Mưa Tên responses.
      responseCard = c;
      discardCard(state, c);
      satisfied = true;
      if (isArrow && canUseCardAsDodge(respondent,c)) recordSeatMatchStat(state, respondentSeat, "dodgesPlayed");
      recordSeatMatchStat(state, respondentSeat, "cardsPlayed", 1);
      if (isTienThoai) {
        state._lastTienThoaiAOE = {
          from: isArrow ? "Trảm" : "Đỡ",
          to: isArrow ? "Đỡ" : "Trảm"
        };
      } else if (isCocNgam) {
        state._lastCocNgamAOE = true;
      } else if (isSonChien) {
        state._lastSonChienAOE = true;
      } else if (isThanChinh) {
        state._lastThanChinhAOE = true;
      }
    }

    if (accepted && !cardId) {
      return { error: `Cần chọn một lá ${isArrow ? "Đỡ" : "Trảm"} hợp lệ` };
    }

    let aoeDamageResult = { finalDamage: 0, armorEffect: "", armorChargesRemaining: -1, armorExpired: false };
    if (!satisfied) {
      aoeDamageResult = applyDamageToPlayer(state, respondentSeat, 1, "đòn diện rộng", state.activeCard?.bossWave ? "WATER" : "NORMAL");
      if (["AWAIT_NEAR_DEATH", "AWAIT_TRUNG_KIEN", "AWAIT_HICH_NGHIA_REVIVE"].includes(state.phase)) {
        return { success: true, state };
      }
      if (state.phase !== "PLAY" && !["AWAIT_NEAR_DEATH", "AWAIT_TRUNG_KIEN", "AWAIT_HICH_NGHIA_REVIVE"].includes(state.phase)) {
        state.pendingAfterUatKhi = {
          type: "AOE",
          activeCard: state.activeCard ? { ...state.activeCard } : null
        };
        return { success: true, state };
      }
    }

    const tienThoaiAoe = state._lastTienThoaiAOE || null;
    delete state._lastTienThoaiAOE;
    const isCocNgamAoe = state._lastCocNgamAOE || false;
    delete state._lastCocNgamAOE;
    const isSonChienAoe = state._lastSonChienAOE || false;
    delete state._lastSonChienAOE;
    const isThanChinhAoe = state._lastThanChinhAOE || false;
    delete state._lastThanChinhAOE;
    const aoeSkillActivations = [];
    if (tienThoaiAoe) aoeSkillActivations.push({ name: "Tiến Thoái", seat: respondentSeat });
    if (isCocNgamAoe) aoeSkillActivations.push({ name: "Cọc Ngầm", seat: respondentSeat });
    if (isSonChienAoe) aoeSkillActivations.push({ name: "Sơn Chiến", seat: respondentSeat });
    if (isThanChinhAoe) aoeSkillActivations.push({ name: "Ngự Giá", seat: respondentSeat });
    recordAction(state, {
      type: satisfied ? "AOE_DEFENDED" : "AOE_HIT",
      casterSeat: respondentSeat,
      targetSeat: respondentSeat,
      cardId: satisfied ? (responseCard?.id || state.discardTop?.id || "") : "",
      cardName: satisfied ? (isArrow ? "Đỡ" : (isCocNgamAoe ? "Trảm Thủy" : (isSonChienAoe ? "Trảm Hỏa" : "Trảm"))) : "",
      card: satisfied ? responseCard : null,
      originalCardName: tienThoaiAoe ? tienThoaiAoe.from : ((isCocNgamAoe || isSonChienAoe || isThanChinhAoe) ? (responseCard?.name || "") : (state.discardTop?.name || "")),
      tienThoaiConvert: tienThoaiAoe ? { from: tienThoaiAoe.from, to: tienThoaiAoe.to } : null,
      cocNgamConvert: isCocNgamAoe ? { from: responseCard?.name, to: "Trảm Thủy" } : null,
      skillActivations: aoeSkillActivations,
      aoeName,
      armorEffect: aoeDamageResult.armorEffect || "",
      armorChargesRemaining: Number.isFinite(Number(aoeDamageResult.armorChargesRemaining)) ? aoeDamageResult.armorChargesRemaining : -1,
      armorExpired: aoeDamageResult.armorExpired === true,
      description: tienThoaiAoe
        ? `🛡️ <b>${respondent.generalName}</b> kích hoạt [Tiến Thoái], dùng lá ${tienThoaiAoe.from} như ${tienThoaiAoe.to} né đòn diện rộng thành công!`
        : (isCocNgamAoe
          ? `🌊 <b>${respondent.generalName}</b> kích hoạt [Cọc Ngầm], dùng ${formatCardText(responseCard)} như Trảm Thủy né đòn diện rộng thành công!`
          : (isSonChienAoe
            ? `🔥 <b>${respondent.generalName}</b> kích hoạt [Sơn Chiến], dùng ${formatCardText(responseCard)} như Trảm Hỏa né đòn diện rộng thành công!`
            : (isThanChinhAoe
              ? `⚔️ <b>${respondent.generalName}</b> kích hoạt [Ngự Giá], dùng ${formatCardText(responseCard)} như Trảm né đòn diện rộng thành công!`
              : (satisfied
                ? `🛡️ ${respondent.generalName} đã né đòn diện rộng thành công!`
                : `💥 ${respondent.generalName} không ra bài né, bị mất 1 máu (${respondent.hp}/${respondent.maxHp})!`))))
    });

    if (!satisfied && state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
      state.pendingAfterUatKhi = {
        type: "AOE",
        activeCard: state.activeCard ? { ...state.activeCard } : null
      };
      refreshLastDelta(state);
      return { success: true, state };
    }

    // Chuyển sang nạn nhân kế tiếp nếu còn
    beginNextAoeVictim(state);
    refreshLastDelta(state);

    checkGameOver(state);
    return { success: true, state };
  }

  // --- 3. PHẢN HỒI THÁCH ĐẤU ---
  if (state.phase === "AWAIT_DUEL") {
    if (accepted && cardId) {
      const slashChoice = findReactionSlashChoice(respondent, cardId);
      if (!slashChoice) return { error: "Lá Trảm đáp trả không còn hợp lệ" };
      {
        const consumed = consumeReactionSlashChoice(respondent, slashChoice);
        const s = consumed.card;
        const { isTienThoai, isSonChien, isCocNgam, isThanChinh } = consumed;
        const duelSkillActivations = [];
        if (isTienThoai) duelSkillActivations.push({ name: "Tiến Thoái", seat: respondentSeat });
        if (isSonChien) duelSkillActivations.push({ name: "Sơn Chiến", seat: respondentSeat });
        if (isCocNgam) duelSkillActivations.push({ name: "Cọc Ngầm", seat: respondentSeat });
        if (isThanChinh) duelSkillActivations.push({ name: "Ngự Giá", seat: respondentSeat });
        discardCard(state, s);
        recordSeatMatchStat(state, respondentSeat, "cardsPlayed", 1);

        const required = Math.max(1, Number(state.activeCard?.duelRequiredSlashes) || getDuelRequiredSlashCount(state, respondentSeat));
        const used = Math.max(0, Number(state.activeCard?.duelSlashesUsed) || 0) + 1;
        if (used < required) {
          state.activeCard = { ...state.activeCard, duelRequiredSlashes: required, duelSlashesUsed: used };
          state.waitingTimer = 40;
          state.timerStartAt = Date.now();
          recordAction(state, {
            type: "DUEL_RESPOND_PARTIAL",
            casterSeat: respondentSeat,
            cardId: s.id,
            cardName: isTienThoai ? "Trảm" : (isSonChien ? "Trảm Hỏa" : (isCocNgam ? "Trảm Thủy" : (isThanChinh ? "Trảm" : s.name))),
            originalCardName: isTienThoai ? "Đỡ" : ((isSonChien || isCocNgam || isThanChinh) ? (s.name || "") : ""),
            tienThoaiConvert: isTienThoai ? { from: "Đỡ", to: "Trảm" } : null,
            sonChienConvert: isSonChien ? { from: s.name, to: "Trảm Hỏa" } : null,
            cocNgamConvert: isCocNgam ? { from: s.name, to: "Trảm Thủy" } : null,
            thanChinhConvert: isThanChinh ? { from: s.name, to: "Trảm" } : null,
            skillActivations: duelSkillActivations,
            description: `🐯 ${respondent.generalName} đã ra ${used}/${required} lá Trảm cần thiết do [Phục Hổ].`
          });
          return { success: true, state };
        }

        // Đổi lượt sang đối phương
        const otherSeat = (respondentSeat === state.duelCasterSeat) ? state.duelTargetSeat : state.duelCasterSeat;
        state.waitingTargetSeat = otherSeat;
        state.waitingTimer = 40;
        state.timerStartAt = Date.now();
        state.activeCard = {
          ...state.activeCard,
          duelRequiredSlashes: getDuelRequiredSlashCount(state, otherSeat),
          duelSlashesUsed: 0
        };
        refreshLastDelta(state);
        recordAction(state, {
          type: "DUEL_RESPOND",
          casterSeat: respondentSeat,
          cardId: s.id,
          cardName: isTienThoai ? "Trảm" : (isSonChien ? "Trảm Hỏa" : (isCocNgam ? "Trảm Thủy" : (isThanChinh ? "Trảm" : (s.name || "Trảm")))),
          originalCardName: isTienThoai ? "Đỡ" : (s.name || ""),
          tienThoaiConvert: isTienThoai ? { from: "Đỡ", to: "Trảm" } : null,
          sonChienConvert: isSonChien ? { from: s.name, to: "Trảm Hỏa" } : null,
          cocNgamConvert: isCocNgam ? { from: s.name, to: "Trảm Thủy" } : null,
          thanChinhConvert: isThanChinh ? { from: s.name, to: "Trảm" } : null,
          skillActivations: duelSkillActivations,
          description: isTienThoai
            ? `⚔️ <b>${respondent.generalName}</b> kích hoạt [Tiến Thoái], dùng ${formatCardText(s)} như Trảm đáp trả trong Huyết Chiến!`
            : (isSonChien
              ? `🔥 <b>${respondent.generalName}</b> kích hoạt [Sơn Chiến], dùng ${formatCardText(s)} như Trảm Hỏa đáp trả trong Huyết Chiến!`
              : (isCocNgam
                ? `🌊 <b>${respondent.generalName}</b> kích hoạt [Cọc Ngầm], dùng ${formatCardText(s)} như Trảm Thủy đáp trả trong Huyết Chiến!`
                : (isThanChinh
                  ? `⚔️ <b>${respondent.generalName}</b> kích hoạt [Ngự Giá], dùng ${formatCardText(s)} như Trảm đáp trả trong Huyết Chiến!`
                  : `⚔️ ${respondent.generalName} đáp trả 1 lá ${formatCardText(s)} trong Huyết Chiến!`)))
        });
        return { success: true, state };
      }
    }

    if (accepted) return { error: "Cần chọn một lá Trảm hợp lệ để đáp trả" };

    // Trinh Tiết: mục tiêu Huyết Chiến không ra Trảm mà không mất Máu,
    // kẻ phát động phải bỏ 1 lá tay (tự bỏ lá rẻ nhất).
    if (respondentSeat === state.duelTargetSeat && heroHasSkill(respondent, "TRINH_TIET")) {
      const initiator = state.players.find((player) => player.seat === state.duelCasterSeat);
      triggerLietChien(state, state.duelCasterSeat, [state.duelCasterSeat, state.duelTargetSeat]);
      triggerTanTrung(state, [state.duelCasterSeat, state.duelTargetSeat]);
      let discardedDesc = "không còn bài tay để bỏ";
      if (initiator && (initiator.hand || []).length > 0) {
        const dropped = s8190DiscardFromHand(state, initiator, 1);
        discardedDesc = `bỏ ${formatCardText(dropped[0])}`;
      }
      recordAction(state, {
        type: "TRINH_TIET_TRIGGERED", casterSeat: respondentSeat, targetSeat: state.duelCasterSeat,
        skillActivations: [{ name: "Trinh Tiết", seat: respondentSeat }],
        description: `🌸 ${respondent.generalName} kích hoạt [Trinh Tiết], không ra Trảm trong Huyết Chiến mà không mất Máu; ${initiator?.generalName || "kẻ phát động"} phải ${discardedDesc}.`
      });
      state.duelCasterSeat = 0;
      state.duelTargetSeat = 0;
      resetWaitingState(state);
      checkGameOver(state);
      return { success: true, state };
    }

    // Không ra Trảm -> Nhận thua Huyết Chiến và mất 1 Máu
    const duelWinnerSeat = respondentSeat === state.duelCasterSeat ? state.duelTargetSeat : state.duelCasterSeat;
    triggerLietChien(state, duelWinnerSeat, [state.duelCasterSeat, state.duelTargetSeat]);
    triggerTanTrung(state, [state.duelCasterSeat, state.duelTargetSeat]);
    applyDamageToPlayer(state, respondentSeat, 1, "Huyết Chiến", "NORMAL", false, {
      // The player who refuses/loses the duel is the victim; the other
      // duelist is the actual attacker, even when the original card caster
      // lost the duel.
      attackerSeat: duelWinnerSeat,
      singleTargetScrollCasterSeat: Number(state.activeCard?.casterSeat) || Number(state.duelCasterSeat) || 0
    });
    if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
      state.pendingAfterUatKhi = { type: "DUEL" };
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (state.phase !== "PLAY" && state.phase !== "AWAIT_NEAR_DEATH") {
      state.pendingAfterUatKhi = { type: "DUEL" };
    } else if (state.phase !== "AWAIT_NEAR_DEATH") {
      state.duelCasterSeat = 0;
      state.duelTargetSeat = 0;
      resetWaitingState(state);
    }
    checkGameOver(state);
    return { success: true, state };
  }

  // --- 4. PHẢN HỒI CỨU HẤP HỐI (Bánh Chưng / Miếng Trầu) ---
  if (state.phase === "AWAIT_NEAR_DEATH") {
    const victim = state.players.find(x => x.seat === state.nearDeathVictimSeat);
    if (victim && respondent.isAI === true && respondent.seat !== victim.seat && !areTeammatesInState(state, respondent.seat, victim.seat)) {
      accepted = false;
      cardId = null;
    }
    if (accepted && victim) {
      if (!cardId) return { error: "Cần chọn Bánh Chưng hoặc Miếng Trầu hợp lệ để cứu" };
      const costIds = Array.isArray(cardIds) ? cardIds : payload?.cardIds;
      if (cardId === "THIEN_TAM" || payload?.skill === "THIEN_TAM" || String(cardId).includes(",")) {
        const ids = Array.isArray(costIds) && costIds.length ? costIds : String(cardId).split(",").map(id => id.trim());
        if (respondentSeat !== victim.seat || !heroHasSkill(respondent, "THIEN_TAM") || ids.length !== 2
            || new Set(ids).size !== 2 || !ids.every(id => respondent.hand.some(card => card.id === id))) {
          return { error: "Thiền Tâm cần chọn đúng 2 lá khác nhau trên tay để tự cứu" };
        }
        for (const id of ids) discardCard(state, respondent.hand.splice(respondent.hand.findIndex(card => card.id === id), 1)[0]);
        healPlayerHp(state, victim, 1);
        triggerKhuyenNong(state, victim.seat);

        if (victim.hp > 0) {
          state.phase = "PLAY";
          state.waitingTargetSeat = 0;
          state.waitingTimer = 0;
          recordAction(state, {
            type: "THIEN_TAM_SUCCESS",
            casterSeat: respondentSeat,
            targetSeat: victim.seat,
            skillActivations: [{ name: "Thiền Tâm", seat: respondent.seat }],
            description: `🧘 <b>${respondent.generalName}</b> kích hoạt [Thiền Tâm], bỏ 2 lá bài tự cứu sống bản thân (${victim.hp}/${victim.maxHp})!`
          });
          resolveTrungTietSurvived(state, victim.seat);
          const resume = resolveNearDeathResume(state);
          refreshLastDelta(state);
          return resume;
        } else {
          state.waitingTimer = 40;
          state.timerStartAt = Date.now();
          recordAction(state, {
            type: "THIEN_TAM_ATTEMPT",
            casterSeat: respondentSeat,
            targetSeat: victim.seat,
            skillActivations: [{ name: "Thiền Tâm", seat: respondent.seat }],
            description: `🧘 <b>${respondent.generalName}</b> kích hoạt [Thiền Tâm] tự cứu nhưng vẫn còn (${victim.hp}/${victim.maxHp}) Máu; cần tiếp tục cứu.`
          });
          refreshLastDelta(state);
          return { success: true, state };
        }
      }
      const canTracLacWine = respondentSeat === victim.seat && heroHasSkill(respondent, "TRAC_LAC") && victim.hp <= 2;
      const idx = respondent.hand.findIndex(c => (c.id === cardId || c.name === cardId || cardId === "banh_chung" || cardId === "ruou") && (isPeach(c) || ((isWine(c) || (canTracLacWine && cardColor(c.suit) === "BLACK")) && respondentSeat === victim.seat)));
      if (idx < 0) return { error: "Lá cứu không còn hợp lệ" };
      const rescueCard = respondent.hand.splice(idx, 1)[0];
      discardCard(state, rescueCard);
      if (state.bossId === "THOAT_HOAN" && bossPhaseTwo(state) && isPeach(rescueCard)) drawCards(state,4,1);
      recordSeatMatchStat(state, respondentSeat, "cardsPlayed", 1);
      const isTracLacUsed = canTracLacWine && cardColor(rescueCard.suit) === "BLACK" && !isWine(rescueCard);

      healPlayerHp(state, victim, 1, respondentSeat);
      triggerKhuyenNong(state, victim.seat);

      if (victim.hp > 0) {
        state.phase = "PLAY";
        state.waitingTargetSeat = 0;
        state.waitingTimer = 0;
        recordAction(state, {
          type: "RESCUE_SUCCESS",
          casterSeat: respondentSeat,
          targetSeat: victim.seat,
          cardId: rescueCard.id,
          cardName: rescueCard.name,
          skillActivations: isTracLacUsed ? [{ name: "Trác Lạc", seat: respondent.seat }] : [],
          description: isTracLacUsed
            ? `🍶 <b>${respondent.generalName}</b> kích hoạt [Trác Lạc], dùng lá Đen ${formatCardText(rescueCard)} như Miếng Trầu tự cứu sống bản thân (${victim.hp}/${victim.maxHp})!`
            : `💮 <b>${respondent.generalName}</b> đã dùng ${formatCardText(rescueCard)} cứu sống <b>${victim.generalName}</b> (${victim.hp}/${victim.maxHp})!`
        });

        resolveTrungTietSurvived(state, victim.seat);

        const resume = resolveNearDeathResume(state);
        refreshLastDelta(state);
        return resume;
      } else {
        state.waitingTimer = 40;
        state.timerStartAt = Date.now();
        recordAction(state, {
          type: "RESCUE_ATTEMPT",
          casterSeat: respondentSeat,
          targetSeat: victim.seat,
          cardId: rescueCard.id,
          cardName: rescueCard.name,
          description: `💮 <b>${respondent.generalName}</b> đã dùng ${formatCardText(rescueCard)} cứu <b>${victim.generalName}</b> nhưng vẫn còn (${victim.hp}/${victim.maxHp}) Máu; cần tiếp tục cứu.`
        });
        refreshLastDelta(state);
        return { success: true, state };
      }
    }

    // Nếu người này không cứu -> Hỏi người tiếp theo trong danh sách cứu viện
    if (state.nearDeathAskerQueue && state.nearDeathAskerQueue.length > 0) {
      const nextAsker = state.nearDeathAskerQueue.shift();
      state.waitingTargetSeat = nextAsker;
      state.waitingTimer = 40;
    state.timerStartAt = Date.now();
      recordAction(state, {
        type: "NEAR_DEATH_PROMPT",
        casterSeat: nextAsker,
        targetSeat: victim ? victim.seat : 0,
        description: `🆘 Đang hỏi Ghế ${nextAsker} có muốn dùng ${nextAsker === victim?.seat ? "Bánh Chưng hoặc Miếng Trầu" : "Bánh Chưng"} cứu <b>${victim ? victim.generalName : "người chơi"}</b> (${victim?.hp ?? 0} Máu; cần ${Math.max(1, 1 - (victim?.hp ?? 0))} lá, 40s)...`
      });
      refreshLastDelta(state);
      return { success: true, state };
    } else {
      // Không ai cứu -> Tử trận
      const killerSeat = Number(state.nearDeathAttackerSeat) || Number(state.activeCard?.casterSeat) || Number(state.turnSeat) || 0;
      state.phase = "PLAY";
      state.waitingTargetSeat = 0;
      state.waitingTimer = 0;
      if (victim) victim.hp = 0;
      state.deathKillerSeat = killerSeat;
      const deathSummary = finalizePlayerDeath(state, victim);
      recordAction(state, {
        type: "PLAYER_DIED",
        targetSeat: victim ? victim.seat : 0,
        description: `☠️ Không ai cứu viện! <b>${victim ? victim.generalName : 'Người chơi'}</b> đã tử trận!${deathSummary}`
      });
      triggerVanThang(state, killerSeat, victim?.seat || 0);
      clearTrungTietVictim(state, victim?.seat || 0);
      const tranTienRes = triggerTranTien(state, killerSeat, victim?.seat || 0);
      if (tranTienRes) return tranTienRes;
      clearTrungTietVictim(state, victim?.seat || 0);
      checkGameOver(state);
      if (state.status !== "FINISHED") {
        const uatKhiRes = triggerUatKhiDeath(state, victim?.seat || 0);
        if (uatKhiRes) return uatKhiRes;
        return resolveNearDeathResume(state);
      }
      return { success: true, state };
    }
  }

  return { error: "Giai đoạn không hỗ trợ phản hồi này" };
}

function startNearDeathRescue(state, target, attackerSeat, finalDamage, armorEffect = "", armorChargesRemaining = -1, armorExpired = false) {
  const askers = [];
  for (const seat of getSeatsAfter(state, state.turnSeat || 1, true)) {
    const player = state.players.find((candidate) => candidate.seat === seat);
    if (player && (isLivingPlayer(player) || seat === target.seat)) askers.push(seat);
  }

  if (askers.length === 0) return false;
  const firstAsker = askers.shift();
  state.phase = "AWAIT_NEAR_DEATH";
  state.nearDeathVictimSeat = target.seat;
  state.nearDeathAttackerSeat = attackerSeat;
  state.nearDeathAskerQueue = askers;
  state.waitingTargetSeat = firstAsker;
  state.waitingReactionType = "PEACH";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "NEAR_DEATH",
    targetSeat: target.seat,
    casterSeat: attackerSeat,
    damage: finalDamage,
    armorEffect,
    armorChargesRemaining,
    armorExpired,
    description: `🆘 <b>${target.generalName}</b> trúng đòn bị mất ${finalDamage} máu và rơi vào trạng thái Hấp Hối (${target.hp} Máu; cần ${Math.max(1, 1 - target.hp)} lá cứu)! Đang chờ Ghế ${firstAsker} cứu viện (40s)...`
  });
  return true;
}

function startTrungKienPrompt(state, target, context) {
  state.trungKienQueue = state.players
    .filter((player) => player.seat !== target.seat && isLivingPlayer(player) && heroHasSkill(player, "TRUNG_KIEN"))
    .map((player) => player.seat);
  if (state.trungKienQueue.length === 0) return false;
  state.pendingNearDeath = { ...context, targetSeat: target.seat };
  const helperSeat = state.trungKienQueue[0];
  const helper = state.players.find((player) => player.seat === helperSeat);
  state.phase = "AWAIT_TRUNG_KIEN";
  state.waitingTargetSeat = helperSeat;
  state.waitingReactionType = "TRUNG_KIEN";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "TRUNG_KIEN_PROMPT",
    casterSeat: helperSeat,
    targetSeat: target.seat,
    skillActivations: [{ name: "Trung Kiên", seat: helperSeat }],
    description: `🛡️ ${helper?.generalName || "Triệu Túc"} có thể tự giảm 1 Máu kích hoạt [Trung Kiên], giúp ${target.generalName} hồi đến 1 Máu và rút 3 lá bài.`
  });
  return true;
}

function triggerTrungTiet(state, target) {
  if (!target) return false;
  const helpers = state.players.filter(
    (player) => player.seat !== target.seat && isLivingPlayer(player) && heroHasSkill(player, "TRUNG_TIET")
  );
  if (helpers.length === 0) return false;
  state.trungTietHelpers = state.trungTietHelpers || [];
  for (const helper of helpers) {
    drawCards(state, helper.seat, 3);
    state.trungTietHelpers.push({ helperSeat: helper.seat, victimSeat: target.seat });
    recordAction(state, {
      type: "TRUNG_TIET_TRIGGERED",
      casterSeat: helper.seat,
      targetSeat: target.seat,
      skillActivations: [{ name: "Trung Tiết", seat: helper.seat }],
      description: `🛡️ <b>${helper.generalName}</b> kích hoạt [Trung Tiết], rút 3 lá bài!`
    });
  }
  return true;
}

function enterNearDeathFlow(state, target, context) {
  if (startTrungKienPrompt(state, target, context)) {
    return true;
  }
  triggerTrungTiet(state, target);
  return startNearDeathRescue(
    state,
    target,
    context.attackerSeat,
    context.finalDamage,
    context.armorEffect,
    context.armorChargesRemaining,
    context.armorExpired
  );
}
export function applyHichNghiaRevive(state, target) {
  if (!target) return;
  const targetHp = Math.min(target.maxHp || 4, 4);
  const beforeHp = Math.max(0, Number(target.hp || 0));
  target.hp = targetHp;
  const healedAmount = Math.max(0, target.hp - beforeHp);
  target.hichNghiaLost = true;
  target.hichNghiaRevived = true;
  target.lostSkills = Array.isArray(target.lostSkills) ? target.lostSkills : [];
  if (!target.lostSkills.includes("HICH_NGHIA")) target.lostSkills.push("HICH_NGHIA");
  target.skills = (target.skills || []).filter((s) => s !== "HICH_NGHIA");
  target.permanentHandLimit = 4;
  target.usedSkills = target.usedSkills || {};
  target.usedSkills.HichNghiaLost = true;
  if (healedAmount > 0) {
    recordSeatMatchStat(state, target.seat, "healingDone", healedAmount);
    triggerBaoLam(state, target.seat, healedAmount);
  }
  recordAction(state, {
    type: "HICH_NGHIA_REVIVE",
    casterSeat: target.seat,
    targetSeat: target.seat,
    skillActivations: [{ name: "Hịch Nghĩa", seat: target.seat }],
    description: `✨ <b>${target.generalName}</b> kích hoạt <color=#FFD700><b>[Hịch Nghĩa]</b></color>: Máu về 0, hồi phục lên 4 Máu (${target.hp}/${target.maxHp}) và mất kỹ năng này! Giới hạn trữ bài vĩnh viễn là 4.`
  });
}

function startHichNghiaRevivePrompt(state, target, context = {}) {
  if (!heroHasSkill(target, "HICH_NGHIA")) return false;
  if (target.isAI || target.isAiTakeover || target.isDisconnected) {
    applyHichNghiaRevive(state, target);
    return false;
  }
  state.pendingHichNghiaRevive = { ...context, targetSeat: target.seat };
  state.phase = "AWAIT_HICH_NGHIA_REVIVE";
  state.waitingTargetSeat = target.seat;
  state.waitingReactionType = "HICH_NGHIA_REVIVE";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: "HICH_NGHIA_PROMPT",
    casterSeat: target.seat,
    targetSeat: target.seat,
    skillActivations: [{ name: "Hịch Nghĩa", seat: target.seat }],
    description: `✨ <b>${target.generalName}</b> có thể chọn kích hoạt <color=#FFD700><b>[Hịch Nghĩa]</b></color>: Máu về 0, hồi lên 4 Máu và mất kỹ năng này (giới hạn trữ bài vĩnh viễn là 4).`
  });
  return true;
}

export function triggerHichNghiaHpLoss(state, damagedSeat, options = {}) {
  if (options?.isHichNghiaSelfDamage) return;
  const livingPlayers = (state.players || []).filter(
    (p) => isLivingPlayer(p) && heroHasSkill(p, "HICH_NGHIA") && p.hp > 0
  );
  for (const player of livingPlayers) {
    player.hp -= 1;
    recordDamageFeedback(state, player.seat, 1);
    drawCards(state, player.seat, 3, true);
    recordAction(state, {
      type: "HICH_NGHIA_TRIGGERED",
      casterSeat: player.seat,
      damagedSeat,
      skillActivations: [{ name: "Hịch Nghĩa", seat: player.seat }],
      description: `🩸 <b>${player.generalName}</b> kích hoạt <color=#FFD700><b>[Hịch Nghĩa]</b></color>: Có người mất máu, tự mất 1 Máu (${player.hp}/${player.maxHp}) và rút 3 lá bài!`
    });

    if (player.hp <= 0) {
      if (player.isAI || player.isAiTakeover || player.isDisconnected) {
        applyHichNghiaRevive(state, player);
      } else {
        if (state.phase !== "AWAIT_HICH_NGHIA_REVIVE") {
          startHichNghiaRevivePrompt(state, player, {
            attackerSeat: damagedSeat,
            finalDamage: 1,
            options: { isHichNghiaSelfDamage: true }
          });
        }
      }
    }
  }
}


/**
 * Áp dụng sát thương lên người chơi và kích hoạt pha Hấp Hối (Near Death) nếu HP <= 0
 */
function recordDamageFeedback(state, targetSeat, damage, element = "NORMAL", isMajorDamage = false) {
  if (!(damage > 0)) return;
  const events = state.damageEvents ||= [];
  events.push({ seq:(state.damageSeq=(state.damageSeq||0)+1), targetSeat, damage, isMajorDamage,
    element:element === "LIGHTNING" ? "WATER" : ["FIRE","WATER"].includes(element) ? element : "NORMAL" });
  if (events.length > 32) events.splice(0, events.length-32);
}

export function applyDamageToPlayer(state, targetSeat, damage, sourceDescription = "", damageElement = "NORMAL", isDirectSlashDamage = false, options = {}) {
  return withCamLac(state, () => applyDamageToPlayerWithSkills(state, targetSeat, damage, sourceDescription, damageElement, isDirectSlashDamage, options));
}

// Skill lính đồn trú tỉnh thành cấp cao (chiến dịch): Phó Tướng Uy Áp,
// Đại Tướng Luyện Binh. Kích hoạt khi lính gây hoặc nhận sát thương thật
// và còn sống sau đòn đó; mỗi sự kiện sát thương chỉ kích hoạt một lần.
function triggerGarrisonSoldierSkills(state, attacker, target, finalDamage) {
  if (state.modeId !== "campaign_1v1" || finalDamage <= 0) return;
  const soldiers = [...new Set([attacker, target].filter(Boolean))];
  for (const soldier of soldiers) {
    if (!isLivingPlayer(soldier) || soldier.hp <= 0) continue;
    if (heroHasSkill(soldier, "UY_AP")) {
      const victim = state.players.find(p => p.seat !== soldier.seat && isLivingPlayer(p) && (p.hand || []).length > 0);
      if (victim) {
        const discarded = victim.hand.splice(Math.floor(Math.random() * victim.hand.length), 1)[0];
        discardCard(state, discarded);
        recordAction(state, {
          type: "PHO_TUONG_UY_AP",
          casterSeat: soldier.seat,
          targetSeat: victim.seat,
          skillActivations: [{ name: "Uy Áp", seat: soldier.seat }],
          description: `⚔️ <b>${soldier.generalName}</b> kích hoạt [Uy Áp], ${victim.generalName} tự hủy 1 lá bài trên tay!`
        });
      }
    }
    if (heroHasSkill(soldier, "LUYEN_BINH")) {
      drawCards(state, soldier.seat, 1, true);
      const deck = state._deck || [];
      const equipmentIndexes = deck.map((card, index) => ({ card, index }))
        .filter(({ card }) => Number(card?.category) === CARD_CATEGORIES.EQUIPMENT)
        .map(({ index }) => index);
      let equipped = null;
      if (equipmentIndexes.length) {
        const pick = equipmentIndexes[Math.floor(Math.random() * equipmentIndexes.length)];
        equipped = deck.splice(pick, 1)[0];
        state.deckCount = deck.length;
        equipCard(state, soldier, equipped);
      }
      recordAction(state, {
        type: "DAI_TUONG_LUYEN_BINH",
        casterSeat: soldier.seat,
        targetSeat: soldier.seat,
        skillActivations: [{ name: "Luyện Binh", seat: soldier.seat }],
        description: equipped
          ? `🛡️ <b>${soldier.generalName}</b> kích hoạt [Luyện Binh], rút 1 lá và đeo ${formatCardText(equipped)} từ chồng bài rút!`
          : `🛡️ <b>${soldier.generalName}</b> kích hoạt [Luyện Binh], rút 1 lá bài!`
      });
    }
  }
}

function applyDamageToPlayerWithSkills(state, targetSeat, damage, sourceDescription = "", damageElement = "NORMAL", isDirectSlashDamage = false, options = {}) {
  damageElement = damageElement === "LIGHTNING" ? "WATER" : ["FIRE","WATER"].includes(damageElement) ? damageElement : "NORMAL";
  const target = state.players.find(x => x.seat === targetSeat);
  if (!target || target.hp <= 0) return { finalDamage: 0, enteredNearDeath: false };

  if (sourceDescription === "Bãi Cọc Bạch Đằng" && heroHasSkill(target, "THAU_THUY")) {
    damage = 0;
  }
  const rawDamage = Math.max(0, Number(damage) || 0);
  let finalDamage = rawDamage;
  let armorEffect = "";
  let armorChargesRemaining = -1;
  let armorExpired = false;
  const armorIndex = target.equipments.findIndex((equipment) =>
    equipment.subType === CARD_SUBTYPES.ARMOR && equipment.name?.includes("Áo Bào")
  );
  // Preserve an explicit source through delayed/indirect damage. Falling back
  // to the current turn can credit a Dynasty kill to the wrong player.
  const attackerSeat = Number(options?.attackerSeat)
    || Number(options?.singleTargetScrollCasterSeat)
    || Number(state.activeCard?.casterSeat)
    || Number(state.turnSeat)
    || 0;
  const attacker = state.players.find(p => p.seat === attackerSeat);
  if (attacker?.s6170?.lanTrai && attackerSeat !== targetSeat && attacker.s6170.lanTrai.targetSeat !== targetSeat && finalDamage > 0) {
    recordAction(state, { type: "LAN_TRAI_BLOCK", casterSeat: attackerSeat, targetSeat,
      skillActivations: [{ name: "Lẫn Trại", seat: attackerSeat }],
      description: `🎭 [Lẫn Trại] khiến <b>${attacker.generalName}</b> chỉ có thể gây sát thương cho mục tiêu đã lẫn trại.` });
    if (["AWAIT_AOE","AWAIT_SLASH_DEFENSE","AWAIT_DUEL","AWAIT_DOAN_DAO_CHOICE","AWAIT_THU_MUC","AWAIT_OAI_NHUOC"].includes(state.phase)) { state.phase = "PLAY"; state.waitingTargetSeat = 0; state.waitingReactionType = "NONE"; }
    return { finalDamage: 0, enteredNearDeath: false };
  }
  if (state.bossId && finalDamage > 0) {
    if (attackerSeat === 4 && attacker?.weakenNextHit) { finalDamage--; attacker.weakenNextHit = false; }
    if (targetSeat === 4 && isDirectSlashDamage && attacker?.pveRelics?.includes("drum") && !attacker.drumUsed) { finalDamage++; attacker.drumUsed = true; }
    if (sourceDescription === "đòn diện rộng" && target.pveRelics?.includes("armor") && !target.relicArmorUsed) { finalDamage = Math.max(0, finalDamage - 1); target.relicArmorUsed = true; }
  }
  finalDamage = s7180OnDamageBefore(state, target, attacker, finalDamage);
  const attackerHasThuanThien = isDirectSlashDamage && getEquippedWeapon(attacker, "Thuận Thiên");

  const attackerHasQuyNam = isDirectSlashDamage && attacker && heroHasSkill(attacker, "QUY_NAM");
  if (attackerHasQuyNam || Boolean(options?.ignoreArmor || state.activeCard?.ignoreArmor)) {
    options.ignoreArmor = true;
  }
  if (finalDamage > 0 && isDirectSlashDamage && damageElement === "NORMAL" && heroHasSkill(target, "TRAN_TAY") && !(target.equipments || []).length && !attackerHasQuyNam) {
    finalDamage = Math.max(0, finalDamage - 1);
    recordAction(state, { type: "TRAN_TAY_REDUCED", casterSeat: attackerSeat, targetSeat,
      skillActivations: [{ name: "Trấn Tây", seat: target.seat }],
      description: `🏯 <b>${target.generalName}</b> kích hoạt [Trấn Tây], vùng trang bị trống nên giảm 1 sát thương Trảm thường.` });
  }
  if (finalDamage > 0 && heroHasSkill(target, "HOI_HO") && !attackerHasQuyNam && target.hoiHoShieldActive) {
    finalDamage = Math.max(0, finalDamage - 1);
    target.hoiHoShieldActive = false;
    recordAction(state, {
      type: "HOI_HO_REDUCED",
      casterSeat: attackerSeat,
      targetSeat,
      skillActivations: [{ name: "Hồi Hồ", seat: target.seat }],
      description: `🛡️ ${target.generalName} kích hoạt [Hồi Hồ], giảm 1 sát thương nhận.`
    });
  }

  if (isDirectSlashDamage && !options.skipDamageBonuses && (options?.phaCuongDichBonus || state.activeCard?.phaCuongDichBonus)) {
    finalDamage += 1;
  }
  if (isDirectSlashDamage && !options.skipDamageBonuses && attacker && heroHasSkill(attacker, "DAN_PHU") && attacker.usedDismantleThisTurn) {
    finalDamage += 1;
  }
  if (armorIndex >= 0 && rawDamage > 0 && !attackerHasThuanThien && !options.ignoreArmor) {
    target.aoBaoCharges = Number.isFinite(Number(target.aoBaoCharges))
      ? Math.max(0, Math.min(2, Number(target.aoBaoCharges)))
      : 2;
    if (target.aoBaoCharges > 0) {
      const absorbedDamage = Math.min(finalDamage, target.aoBaoCharges);
      target.aoBaoCharges -= absorbedDamage;
      finalDamage -= absorbedDamage;
      armorEffect = "AO_BAO_HOANG_TOC";
      armorChargesRemaining = target.aoBaoCharges;
      if (target.aoBaoCharges === 0) {
        const expiredArmor = target.equipments.splice(armorIndex, 1)[0];
        discardCard(state, expiredArmor);
        armorExpired = true;
      }
    }
  }

  // Skill 81-90 chặn sát thương: Chí Linh / Liều Thân+Áo Bào / Mắng Giặc.
  const s8190DamagePrompt = s8190MaybeDamagePrompt(state, target, finalDamage, sourceDescription, damageElement, isDirectSlashDamage, options, attackerSeat);
  if (s8190DamagePrompt) return { ...s8190DamagePrompt, armorEffect, armorChargesRemaining, armorExpired };

  // Đoản Mệnh (Thi Sách): trước khi sát thương có hiệu lực, Thi Sách có thể nhận thay toàn bộ.
  if (finalDamage > 0 && !options.skipDoanMenh) {
    const thiSach = state.players.find((player) => player.seat !== targetSeat
      && isLivingPlayer(player) && heroHasSkill(player, "DOAN_MENH"));
    if (thiSach) {
      const pending = {
        targetSeat,
        attackerSeat,
        damage: finalDamage,
        sourceDescription,
        damageElement,
        isDirectSlashDamage,
        options: { ...options, attackerSeat, skipDoanMenh: true, skipDamageBonuses: true },
        helperSeat: thiSach.seat,
        armorEffect,
        armorChargesRemaining,
        armorExpired
      };
      if (thiSach.isAI || thiSach.isAiTakeover || thiSach.isDisconnected) {
        const targetIsAlly = areTeammatesInState(state, thiSach.seat, targetSeat);
        const aiAccepts = targetIsAlly && (target.hp <= finalDamage || thiSach.hp > finalDamage);
        return resolveDoanMenhDamage(state, pending, aiAccepts);
      }
      state.pendingDoanMenh = pending;
      state.phase = "AWAIT_DOAN_MENH";
      state.waitingTargetSeat = thiSach.seat;
      state.waitingReactionType = "DOAN_MENH";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      recordAction(state, {
        type: "DOAN_MENH_PROMPT",
        casterSeat: thiSach.seat,
        targetSeat,
        damage: finalDamage,
        skillActivations: [{ name: "Đoản Mệnh", seat: thiSach.seat }],
        description: `🛡️ ${thiSach.generalName} có thể kích hoạt [Đoản Mệnh], nhận thay toàn bộ ${finalDamage} sát thương cho ${target.generalName}.`
      });
      return { finalDamage: 0, enteredNearDeath: false, pendingDoanMenh: true, armorEffect, armorChargesRemaining, armorExpired };
    }
  }

  if (finalDamage > 0 && !options.skipNghiaTu) {
    const helpers = state.players.filter((player) => player.seat !== targetSeat
      && isLivingPlayer(player) && heroHasSkill(player, "NGHIA_TU") && !player.usedSkills?.NghiaTuRound && (player.hand || []).length >= 1);
    if (helpers.length > 0) {
      state.pendingNghiaTu = {
        targetSeat,
        attackerSeat,
        damage: finalDamage,
        sourceDescription,
        damageElement,
        isDirectSlashDamage,
        options: { ...options, attackerSeat, skipNghiaTu: true, ignoreArmor: true },
        helperSeats: helpers.map((player) => player.seat),
        armorEffect,
        armorChargesRemaining,
        armorExpired
      };
      state.phase = "AWAIT_NGHIA_TU";
      state.waitingTargetSeat = helpers[0].seat;
      state.waitingReactionType = "NGHIA_TU";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      recordAction(state, {
        type: "NGHIA_TU_PROMPT",
        casterSeat: helpers[0].seat,
        targetSeat,
        skillActivations: [{ name: "Nghĩa Tử", seat: helpers[0].seat }],
        description: `🛡️ ${helpers[0].generalName} có thể bỏ 1 lá kích hoạt [Nghĩa Tử], chịu thay 1 sát thương cho ${target.generalName}.`
      });
      return { finalDamage: 0, enteredNearDeath: false, pendingNghiaTu: true, armorEffect, armorChargesRemaining, armorExpired };
    }
  }

  if (targetSeat === 4 && state.bossId === "THOAT_HOAN" && damageElement !== "FIRE") finalDamage = Math.min(2, finalDamage);
  finalDamage = c1BeforeDamage(state, target, attacker, finalDamage, isDirectSlashDamage, options);
  if (finalDamage <= 0) {
    // Sát thương bị khiên chữa-skill/Thủ Mục giảm về 0: đóng pha prompt
    // đang chờ như đuôi chung của applyDamage, tránh kẹt AWAIT_THU_MUC/
    // AWAIT_NGHIA_TU/AWAIT_DOAN_MENH với pending đã xóa.
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    state.waitingTimer = 0;
    return { finalDamage: 0, enteredNearDeath: false, armorEffect, armorChargesRemaining, armorExpired };
  }
  if (finalDamage > 0 && isDirectSlashDamage && attackerSeat > 0) {
    state.khoiBinhQueue = state.khoiBinhQueue || [];
    for (const player of state.players) if (isLivingPlayer(player) && heroHasSkill(player, "KHOI_BINH") && !player.khoiBinhUsedThisTurn && !state.khoiBinhQueue.some((pending) => pending.seat === player.seat && pending.sourceSeat === attackerSeat)) state.khoiBinhQueue.push({ seat: player.seat, sourceSeat: attackerSeat });
  }
  if (finalDamage > 0 && !options.skipDamageTriggers && heroHasSkill(target, "HUYNH_TRUONG")) {
    state.huynhTruongQueue = state.huynhTruongQueue || [];
    if (!state.huynhTruongQueue.some((pending) => pending.seat === target.seat)) state.huynhTruongQueue.push({ seat: target.seat });
  }
  if (finalDamage > 0 && !options.skipDamageTriggers && heroHasSkill(target, "COT_KINH") && target.hp > 0) {
    state.cotKinhQueue = state.cotKinhQueue || [];
    if (!state.cotKinhQueue.some((pending) => pending.seat === target.seat)) state.cotKinhQueue.push({ seat: target.seat });
  }
  if (finalDamage > 0 && !options.skipDamageTriggers) {
    state.nhiepChinhQueue = state.nhiepChinhQueue || [];
    for (const player of state.players) {
      if (player.seat !== target.seat && isLivingPlayer(player) && heroHasSkill(player, "NHIEP_CHINH") && (player.hand || []).length > 0 && !state.nhiepChinhQueue.some((pending) => pending.seat === player.seat)) {
        state.nhiepChinhQueue.push({ seat: player.seat, damagedSeat: target.seat });
      }
    }
  }

  const exposedToThanChinh = finalDamage > 0 && !options.skipThanChinh && isLivingPlayer(attacker)
    && attacker !== target && heroHasSkill(attacker, "THAN_CHINH_LE_HOAN")
    && !heroHasSkill(target, "CHIEN_TUONG") && !target.equipments.some(e => [CARD_SUBTYPES.ARMOR, CARD_SUBTYPES.DEFENSIVE_HORSE].includes(e.subType))
    && !(armorIndex >= 0 && armorExpired);
  if (exposedToThanChinh) {
    (state.thanChinhQueue ||= []).push({ casterSeat: attackerSeat, targetSeat });
  }
  target.hp -= finalDamage;
  recordDamageFeedback(state, targetSeat, finalDamage, damageElement, options.isMajorDamage === true);
  if (targetSeat === 4 && state.bossId === "TO_DINH" && finalDamage > 0 && bossPhaseTwo(state)) {
    const living = state.players.filter(p => p.seat !== bossSeatOf(state) && isLivingPlayer(p));
    const taxed = living[Math.floor(Math.random() * living.length)];
    if (taxed?.hand.length) discardCard(state, taxed.hand.splice(Math.floor(Math.random()*taxed.hand.length),1)[0]);
    else if (taxed) {
      taxed.hp--;
      recordDamageFeedback(state, taxed.seat, 1);
      triggerHichNghiaHpLoss(state, taxed.seat);
      if (taxed.hp <= 0) {
        const loss = { targetSeat: taxed.seat, attackerSeat: 4, finalDamage: 1 };
        if (state.phase === "AWAIT_HICH_NGHIA_REVIVE") state.pendingAfterNearDeath = { type: "TARGET_NEAR_DEATH", ...loss };
        else if (!startHichNghiaRevivePrompt(state, taxed, loss) && taxed.hp <= 0) enterNearDeathFlow(state, taxed, loss);
      }
    }
    if (taxed) recordAction(state,{type:"BOSS_TAX",casterSeat:bossSeatOf(state),targetSeat:taxed.seat,description:"Tô Định thu thuế của " + taxed.generalName});
  }
  if (target.hp <= 2 && heroHasSkill(target, "THIEN_CAM") && hasDelayedScroll(target)) {
    for (const card of target.judgements.splice(0)) discardCard(state, card, true);
    recordAction(state, { type: "THIEN_CAM_CLEARED", casterSeat: target.seat, skillActivations: [{ name: "Thiên Cảm", seat: target.seat }], description: `🌙 ${target.generalName} kích hoạt [Thiên Cảm], bỏ toàn bộ Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.` });
  }
  if (finalDamage > 0) {
    target.damageReceivedThisTurn = true;
    state.anyDamageReceivedThisTurn = true;
    if (attackerSeat > 0 && attackerSeat !== targetSeat) {
      recordSeatMatchStat(state, attackerSeat, "damageDealt", finalDamage);
      if (String(state.modeId).startsWith("dynasty_") && ["KING", "REBEL"].includes(target.role)) recordSeatMatchStat(state, attackerSeat, "roleDamage", finalDamage);
    }
  }
  triggerGarrisonSoldierSkills(state, attacker, target, finalDamage);
    s6170OnDamage(state, attackerSeat, targetSeat, finalDamage);
    s7180OnDamage(state, attackerSeat, targetSeat, finalDamage, damageElement, isDirectSlashDamage);
    s91100OnDamage(state, attackerSeat, targetSeat, finalDamage, isDirectSlashDamage);
    c1OnDamage(state, attackerSeat, targetSeat, finalDamage, options);
    if (finalDamage > 0 && heroHasSkill(target, "THAC_BINH") && isLivingPlayer(target)) {
      ensureDrawPile(state);
      const peek = [];
      for (let i = 0; i < 2 && state._deck.length; i++) peek.push(state._deck.pop());
      if (peek.length) {
        target.hand.push(peek[0]);
        if (peek[1]) state._deck.unshift(peek[1]);
        state.deckCount = state._deck.length;
        recordAction(state, { type: "THAC_BINH_DRAW", casterSeat: target.seat,
          skillActivations: [{ name: "Thác Binh", seat: target.seat }],
          description: `🌊 <b>${target.generalName}</b> kích hoạt [Thác Binh], xem 2 lá trên cùng, lấy 1 lá vào tay.` });
      }
    }
    if (options?.hongHocAllySeat && finalDamage <= 0) {
      const ally = state.players.find((x) => x.seat === Number(options.hongHocAllySeat));
      if (isLivingPlayer(ally)) drawCards(state, ally.seat, 1);
    }
  // Vây Thành phá vây: địch gây sát thương cho Đặng Tất thì gỡ hết dấu Vây của mình.
  if (finalDamage > 0 && attacker && attacker.seat !== target.seat && heroHasSkill(target, "VAY_THANH")
      && s8190(attacker).vayMarks.includes(target.seat)) {
    s8190(attacker).vayMarks = s8190(attacker).vayMarks.filter((seat) => seat !== target.seat);
    recordAction(state, {
      type: "VAY_THANH_BROKEN", casterSeat: target.seat, targetSeat: attacker.seat,
      skillActivations: [{ name: "Vây Thành", seat: target.seat }],
      description: `🏯 ${attacker.generalName} gây sát thương cho ${target.generalName}, phá vây gỡ hết dấu [Vây] của mình.`
    });
  }
  if (finalDamage > 0 && !options.skipTurnDamageCredit && attackerSeat === state.turnSeat && attackerSeat !== targetSeat) {
    state.turnDamageDealt = true;
    state.turnDamageDealtAmount = (Number(state.turnDamageDealtAmount) || 0) + finalDamage;
    if (!state.turnStart && state.phase !== "DISCARD" && isLivingPlayer(attacker) && heroHasSkill(attacker, "PHAT_CHAM")) {
      attacker.playPhaseDamageDealt = (attacker.playPhaseDamageDealt || 0) + finalDamage;
      if (attacker.playPhaseDamageDealt >= 2 && !attacker.usedSkills?.phatChamTriggered) {
        (attacker.usedSkills ||= {}).phatChamTriggered = true;
        if (healPlayerHp(state, attacker, 1) > 0) {
          triggerKhuyenNong(state, attackerSeat);
          recordAction(state, { type: "PHAT_CHAM_HEAL", casterSeat: attackerSeat, skillActivations: [{ name: "Phạt Chăm", seat: attackerSeat }],
            description: `${attacker.generalName} hồi 1 Máu nhờ Phạt Chăm sau khi gây đủ 2 sát thương.` });
        }
      }
    }
  }
  if (finalDamage > 0 && options.singleTargetScrollCasterSeat) {
    triggerDeNghiep(state, options.singleTargetScrollCasterSeat, targetSeat);
  }

  // HEROES_45_47_50_DAMAGE_TRIGGERS
  if (finalDamage > 0 && heroHasSkill(target, "DONG_PHUC")) {
    const drawn = drawCards(state, target.seat, 2, true);
    const hasBasicCard = drawn.some((card) => Number(card?.category) === CARD_CATEGORIES.BASIC);
    const extraDrawn = (drawn.length > 0 && !hasBasicCard) ? drawCards(state, target.seat, 1, true) : [];
    const totalDrawn = drawn.length + extraDrawn.length;
    recordAction(state, {
      type: "DONG_PHUC_DRAW",
      casterSeat: target.seat,
      skillActivations: [{ name: "Động Phục", seat: target.seat }],
      description: extraDrawn.length > 0
        ? `📜 <b>${target.generalName}</b> kích hoạt [Động Phục], chịu sát thương rút ${drawn.length} lá (không có lá Cơ Bản) nên rút thêm ${extraDrawn.length} lá!`
        : `📜 <b>${target.generalName}</b> kích hoạt [Động Phục], chịu sát thương và rút ${totalDrawn} lá bài!`
    });
  }

  if (finalDamage > 0 && attacker && attacker.seat !== target.seat && heroHasSkill(attacker, "NAM_QUOC_SON_HA")) {
    if (attacker.isAI) {
      const buffed = state.players.filter(p => isLivingPlayer(p) && p.seat !== attacker.seat && areTeammatesInState(state, attacker.seat, p.seat)); // final37
      for (const p of buffed) {
        p.namQuocSonHaRangeBuff = Math.min(1, (Number(p.namQuocSonHaRangeBuff) || 0) + 1);
      }
      recordAction(state, {
        type: "NAM_QUOC_SON_HA_BUFF",
        casterSeat: attacker.seat,
        targetSeats: buffed.map(p => p.seat),
        skillActivations: [{ name: "Nam Quốc Sơn Hà", seat: attacker.seat }],
        description: `⚔️ <b>${attacker.generalName}</b> kích hoạt [Nam Quốc Sơn Hà], tăng 1 tầm đánh cho ${buffed.map(p => p.generalName).join(", ")} trong 1 lượt!`
      });
    } else {
      state.namQuocSonHaQueue = state.namQuocSonHaQueue || [];
      state.namQuocSonHaQueue.push({ seat: attacker.seat });
    }
  }
  if (finalDamage > 0 && attacker && attacker !== target && heroHasSkill(target, "AP_PHU")) {
    drawCards(state, target.seat, 1, true);
    let retrievedSlash = null;
    const discardSlashIdx = (state._discard || []).findIndex(c => isSlash(c));
    if (discardSlashIdx >= 0) {
      retrievedSlash = state._discard.splice(discardSlashIdx, 1)[0];
      target.hand.push(retrievedSlash);
    }
    recordAction(state, {
      type: "AP_PHU_TRIGGERED",
      casterSeat: target.seat,
      skillActivations: [{ name: "Ấp Phụ", seat: target.seat }],
      description: `📜 <b>${target.generalName}</b> kích hoạt [Ấp Phụ], rút 1 lá bài${retrievedSlash ? ` và thu hồi ${formatCardText(retrievedSlash)} từ mộ bài` : ""}!`
    });
  }

  if (finalDamage > 0) {
    triggerHichNghiaHpLoss(state, targetSeat, options);
  }

  if (["AWAIT_HICH_NGHIA_REVIVE", "AWAIT_NEAR_DEATH", "AWAIT_TRUNG_KIEN"].includes(state.phase)) {
    if (target.hp <= 0 && target.seat !== state.waitingTargetSeat) {
      state.pendingAfterNearDeath = {
        type: "TARGET_NEAR_DEATH",
        targetSeat,
        attackerSeat,
        finalDamage,
        armorEffect,
        armorChargesRemaining,
        armorExpired
      };
    }
    return { finalDamage, enteredNearDeath: true, armorEffect, armorChargesRemaining, armorExpired };
  }

  // XỬ LÝ LAN TRUYỀN SÁT THƯƠNG XÍCH LIÊN HOÀN (HỎA / THỦY)
  const isElemental = (damageElement === "FIRE" || damageElement === "WATER");
  const wasTargetChained = Boolean(target.isChained);
  if (isElemental && wasTargetChained) {
    target.isChained = false; // Gỡ xích người chịu đòn đầu tiên
  }
  if (isElemental && wasTargetChained && finalDamage > 0) {
    state.pendingChainSpread = {
      sourceSeat: targetSeat,
      // Preserve the original attacker when elemental damage jumps through
      // chained players so Dynasty kill rewards go to the real killer.
      attackerSeat,
      damage: finalDamage,
      element: damageElement,
      targetSeats: getSeatsAfter(state, targetSeat)
        .map((seat) => state.players.find((player) => player.seat === seat))
        .filter((player) => isLivingPlayer(player) && player.isChained)
        .map((player) => player.seat),
    };
  }

  if (target.hp <= 0) {
    const nearDeathContext = { attackerSeat, finalDamage, armorEffect, armorChargesRemaining, armorExpired };
    if (heroHasSkill(target, "HICH_NGHIA") && (target.isAI || target.isAiTakeover || target.isDisconnected)) {
      // Hồi sinh tự động: KHÔNG return sớm. Phải đi xuống đuôi chung để reset
      // phase/waiting (pha đang chờ có thể là AWAIT_NGHIA_TU/AWAIT_DOAN_MENH
      // với pending đã xóa), ghi DAMAGE_TAKEN và chạy prompt chờ/lan xích.
      // Return sớm ở đây từng làm kẹt pha AWAIT_NGHIA_TU vĩnh viễn.
      applyHichNghiaRevive(state, target);
    } else if (heroHasSkill(target, "HICH_NGHIA") && startHichNghiaRevivePrompt(state, target, nearDeathContext)) {
      return { finalDamage, enteredNearDeath: true, armorEffect, armorChargesRemaining, armorExpired };
    } else {

    // Máu có thể âm khi sát thương lớn hơn máu hiện tại
    // target.hp = 0; // KHÔNG SET VỀ 0 NẾU ÂM! Để dành cho Bánh Chưng cộng dồn

    if (enterNearDeathFlow(state, target, nearDeathContext)) {
      return { finalDamage, enteredNearDeath: true, armorEffect, armorChargesRemaining, armorExpired };
    } else {
      // Không còn ai có thể cứu
      target.hp = 0;
      state.phase = "PLAY";
      state.waitingTargetSeat = 0;
      state.waitingTimer = 0;
      state.deathKillerSeat = attackerSeat;
      const deathSummary = finalizePlayerDeath(state, target);
      recordAction(state, {
        type: "PLAYER_DIED",
        casterSeat: attackerSeat,
        targetSeat,
        armorEffect,
        armorChargesRemaining,
        armorExpired,
        description: `☠️ <b>${target.generalName}</b> đã tử trận!${deathSummary}`
      });
      triggerVanThang(state, attackerSeat, targetSeat);
      clearTrungTietVictim(state, targetSeat);
      const tranTienRes = triggerTranTien(state, attackerSeat, targetSeat, { continueChainSpread: true });
      if (tranTienRes) return tranTienRes;
      clearTrungTietVictim(state, targetSeat);
      checkGameOver(state);
      if (state.status === "FINISHED") state.pendingChainSpread = null;
      if (state.status !== "FINISHED") {
        const uatKhiRes = triggerUatKhiDeath(state, targetSeat, { continueChainSpread: true });
        if (uatKhiRes) return uatKhiRes;
      }
      const chainResult = continueChainSpread(state);
      if (state.phase === "AWAIT_NEAR_DEATH") return chainResult;
      return { finalDamage, enteredNearDeath: false, armorEffect, armorChargesRemaining, armorExpired };
    }
    }
  }

  state.phase = "PLAY";
  state.waitingTargetSeat = 0;
  state.waitingTimer = 0;
  if (!options.skipRecordDamageTaken) {
    recordAction(state, {
      type: "DAMAGE_TAKEN",
      casterSeat: attackerSeat,
      targetSeat,
      damage: finalDamage,
      element: damageElement,
      isMajorDamage: options?.isMajorDamage === true,
      armorEffect,
      armorChargesRemaining,
      armorExpired,
      description: `💥 <b>${target.generalName}</b> bị mất ${finalDamage} đóa sen máu (${target.hp}/${target.maxHp})!`
    });
  }

  if (startPendingDamageSkillPrompt(state)) {
    return { finalDamage, enteredNearDeath: false, armorEffect, armorChargesRemaining, armorExpired };
  }

  if (state.pendingChainSpread) {
    const chainResult = continueChainSpread(state);
    if (["AWAIT_NEAR_DEATH", "AWAIT_UAT_KHI", "AWAIT_TRUNG_KIEN", "AWAIT_HICH_NGHIA_REVIVE"].includes(state.phase)) return chainResult;
  }
  return { finalDamage, enteredNearDeath: false, armorEffect, armorChargesRemaining, armorExpired };
}

function startThuPhap(state, player) {
  if (!heroHasSkill(player, "THU_PHAP") || player.usedSkills?.ThuPhapResolved
      || (player.turnPlayedColors?.length || 0) < 3) return false;
  player.usedSkills = player.usedSkills || {};
  player.usedSkills.ThuPhapResolved = true;
  drawCards(state, player.seat, 3);
  recordAction(state, {
    type: "THU_PHAP_DRAW",
    casterSeat: player.seat,
    skillActivations: [{ name: "Thủ Pháp", seat: player.seat }],
    description: `📜 <b>${player.generalName}</b> kích hoạt [Thủ Pháp] (đã đánh ${player.turnPlayedColors.length} màu bài), rút 3 lá và bỏ 1 lá.`
  });
  state.phase = "AWAIT_THU_PHAP_DISCARD";
  state.waitingTargetSeat = player.seat;
  state.waitingReactionType = "DISCARD";
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  return true;
}

/**
 * Kết thúc lượt đánh (Chuyển sang bỏ bài nếu thừa, hoặc rút bài cho người kế tiếp)
 */
export function handleEndTurn(state, casterSeat) {
  return withCamLac(state, () => handleEndTurnWithSkills(state, casterSeat));
}

function handleEndTurnWithSkills(state, casterSeat) {
  if (state.status === "FINISHED") return { error: "Trận đấu đã kết thúc" };
  const _epC1 = state.players.find((p) => p.seat === Number(casterSeat));
  if (_epC1 && state.turnSeat === _epC1.seat && state.phase === "PLAY") c1EndTurn(state, _epC1);
  casterSeat = Number(casterSeat);
  const isPlayPhase = (state.phase === "PLAY" && state.turnSeat === casterSeat);
  const isDiscardPhase = (state.phase === "DISCARD" && (state.waitingTargetSeat === casterSeat || state.turnSeat === casterSeat));
  if (!isPlayPhase && !isDiscardPhase) {
    return { error: "Chưa tới lượt hoặc đang trong pha phản ứng" };
  }

  const caster = state.players.find(x => x.seat === casterSeat);
  if (!caster || caster.hp <= 0) return { error: "Người chơi không hợp lệ" };
  const skipHandLimitCheck = state.skipHandLimitCheckSeat === casterSeat;
  if (skipHandLimitCheck) delete state.skipHandLimitCheckSeat;
  caster.isWineBuffActive = false;
  state.isWineBuffActive = false;
  if (state.drumReveal?.viewerSeat === casterSeat) state.drumReveal = null;

  const hoaDanHasEquipment = state.players.some((player) => isLivingPlayer(player) && areTeammatesInState(state, casterSeat, player.seat) && (player.equipments || []).length > 0);
  if (isPlayPhase && heroHasSkill(caster, "HOA_DAN") && caster.hp < caster.maxHp
      && hoaDanHasEquipment && !caster.usedSkills?.HoaDanResolved) {
    if (!caster.usedSkills) caster.usedSkills = {};
    caster.usedSkills.HoaDanResolved = true;
    state.phase = "AWAIT_HOA_DAN";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "HOA_DAN";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "HOA_DAN_PROMPT",
      casterSeat,
      skillActivations: [{ name: "Hóa Dân", seat: casterSeat }],
      description: `🌾 ${caster.generalName} có thể bỏ 1 Trang bị của mình hoặc đồng minh để kích hoạt [Hóa Dân], hồi 1 Máu và rút 2 lá bài.`
    });
    return { success: true, state };
  }

  if (isPlayPhase && heroHasSkill(caster, "TUNG_NGHIA") && hasHorseOrArmor(caster) && !caster.usedSkills?.TungNghia) {
    if (!caster.usedSkills) caster.usedSkills = {};
    caster.usedSkills.TungNghia = true;
    drawCards(state, casterSeat, 1);
    recordAction(state, {
      type: "TUNG_NGHIA_DRAW",
      casterSeat,
      skillActivations: [{ name: "Tùng Nghĩa", seat: casterSeat }],
      description: `🐎 ${caster.generalName} kích hoạt [Tùng Nghĩa], cuối lượt rút 1 lá và được tăng 1 giới hạn trữ bài.`
    });
  }

  if (isPlayPhase && heroHasSkill(caster, "AN_TICH") && !caster.usedSkills?.AnTichResolved
      && (caster.anTichCards || []).length < 3 && !state.turnDamageDealt && caster.hand.length) {
    state.phase = "AWAIT_AN_TICH";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "AN_TICH";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "AN_TICH_PROMPT", casterSeat, skillActivations: [{ name: "Ẩn Tích", seat: casterSeat }], description: `🌫️ ${caster.generalName} có thể đặt úp 1 lá làm [Ẩn] (tối đa 3 lá), dùng như Đỡ sau này.` });
    return { success: true, state };
  }

  if (isPlayPhase && heroHasSkill(caster, "AN_BINH") && !caster.usedSlashInOwnTurn && !caster.usedSkills?.AnBinhMark) {
    caster.usedSkills = caster.usedSkills || {}; caster.usedSkills.AnBinhMark = true;
    s91100(caster).theMarks = Math.min(2, s91100(caster).theMarks + 1);
    recordAction(state, { type: "AN_BINH_MARK", casterSeat, skillActivations: [{ name: "Án Binh", seat: casterSeat }],
      description: `🛡️ <b>${caster.generalName}</b> án binh không dùng Trảm, nhận 1 dấu Thế (${s91100(caster).theMarks}/2).` });
  }
  if (isPlayPhase && heroHasSkill(caster, "MAT_VU") && !caster.usedSkills?.MatVuResolved && !s91100(caster).matVu && caster.hand.length) {
    caster.usedSkills = caster.usedSkills || {}; caster.usedSkills.MatVuResolved = true;
    state.phase = "AWAIT_SKILL_6170";
    state.pendingSkill6170 = { skill: "MAT_VU_PLACE", ownerSeat: casterSeat, targetSeat: casterSeat, skillName: "Mật Vũ" };
    state.skill6170Prompt = { skill: "MAT_VU_PLACE", ownerSeat: casterSeat, targetSeat: casterSeat, description: `🌫️ <b>${caster.generalName}</b> có thể đặt úp 1 lá làm [Mật Vũ], lật như Đỡ khi bị Trảm.` };
    state.waitingTargetSeat = casterSeat; state.waitingReactionType = "MAT_VU_PLACE"; state.waitingTimer = 40; state.timerStartAt = Date.now();
    recordAction(state, { type: "MAT_VU_PROMPT", casterSeat, skillActivations: [{ name: "Mật Vũ", seat: casterSeat }],
      description: `🌫️ <b>${caster.generalName}</b> có thể đặt úp 1 lá làm [Mật Vũ].` });
    return { success: true, state };
  }
  // Không được kết thúc lượt khi vẫn còn bài thừa. Chỉ DISCARD_CARDS mới được
  // xác nhận số bài đã bỏ và chuyển lượt sau khi số bài trên tay hợp lệ.
  if (isDiscardPhase) {
    return { error: "Cần bỏ đủ bài thừa trước khi kết thúc lượt" };
  }

  // Nếu đang ở PLAY phase: Kiểm tra bài thừa so với máu
  const handLimit = getHandLimit(caster);
  const excess = caster.hand.length - handLimit;
  if (!skipHandLimitCheck && excess > 0 && caster.hp > 0) {
    state.phase = "DISCARD";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "DISCARD";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "DISCARD_PHASE",
      casterSeat,
      excess,
      description: `⚠️ ${caster.generalName} có ${caster.hand.length} lá, giới hạn giữ là ${handLimit}. Cần bỏ ${excess} lá thừa (40s)!`
    });
    return { success: true, state };
  }

  if (isPlayPhase && heroHasSkill(caster, "KHOAN_HOA") && !caster.usedSkills?.KhoanHoaResolved) {
    if (!caster.usedSkills) caster.usedSkills = {};
    caster.usedSkills.KhoanHoaResolved = true;
    state.phase = "AWAIT_KHOAN_HOA";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "KHOAN_HOA";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "KHOAN_HOA_PROMPT",
      casterSeat,
      skillActivations: [{ name: "Khoan Hòa", seat: casterSeat }],
      description: `🤝 ${caster.generalName} kích hoạt [Khoan Hòa]: có thể chọn thêm 1 người khác cùng rút 1 lá, hoặc chỉ bản thân rút.`
    });
    return { success: true, state };
  }

  if (isPlayPhase && heroHasSkill(caster, "DA_TRACH") && caster.hand.length > 0 && !caster.usedSkills?.DaTrachDiscardResolved) {
    if (!caster.usedSkills) caster.usedSkills = {};
    state.phase = "AWAIT_DA_TRACH_DISCARD";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "DA_TRACH_DISCARD";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "DA_TRACH_DISCARD_PROMPT", casterSeat, skillActivations: [{ name: "Dạ Trạch", seat: casterSeat }], description: `🌙 ${caster.generalName} có thể bỏ thêm 1 lá trên tay theo [Dạ Trạch].` });
    return { success: true, state };
  }

  if (isPlayPhase && tryResolveBaoNoEndTurn(state, caster)) {
    refreshLastDelta(state);
    return { success: true, state };
  }

  // Lập Làng và Xưng Đế rút sau khi đã bỏ bài. Các lá được nhận sau cùng không bị tính
  // vào giới hạn bài trên tay của lượt vừa kết thúc.
  if (isPlayPhase) {
    triggerPostDiscardEndTurnDraws(state, caster);
  } else {
    triggerLapLang(state, caster);
    triggerXungDe(state, caster);
    triggerKhoanGianAfterDiscard(state, caster);
  }
  if (isPlayPhase && startThaiBinhEquip(state, caster)) return { success: true, state };
  if (isPlayPhase && startThuPhap(state, caster)) return { success: true, state };
  if (isPlayPhase && tryStartPhongDuyenEndTurn(state, caster)) return { success: true, state };

  if (isPlayPhase && heroHasSkill(caster, "BON_PHAN") && !caster.usedSkills?.BonPhanResolved && hasBonPhanCard(caster)) {
    caster.usedSkills = caster.usedSkills || {};
    caster.usedSkills.BonPhanResolved = true;
    state.phase = "AWAIT_BON_PHAN";
    state.waitingTargetSeat = casterSeat;
    state.waitingReactionType = "BON_PHAN";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "BON_PHAN_PROMPT",
      casterSeat,
      skillActivations: [{ name: "Bổn Phận", seat: casterSeat }],
      description: `📜 <b>${caster.generalName}</b> có thể chọn trao 1 lá trên tay hoặc đang đeo cho người chơi khác theo [Bổn Phận].`
    });
    return { success: true, state };
  }

  const thangMocUser = state.players.find((p) =>
    isLivingPlayer(p) && p.seat !== casterSeat && heroHasSkill(p, "THANG_MOC") && !p.usedSkills?.ThangMocTurnResolved
    && getAvailableThangMocScrolls(state, p.seat).length > 0
  );
  if (thangMocUser) {
    thangMocUser.usedSkills = thangMocUser.usedSkills || {};
    thangMocUser.usedSkills.ThangMocTurnResolved = true;
    state.phase = "AWAIT_THANG_MOC";
    state.waitingTargetSeat = thangMocUser.seat;
    state.waitingReactionType = "THANG_MOC";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.thangMocCasterSeat = casterSeat;
    state.pendingThangMoc = {
      casterSeat,
      targetSeat: thangMocUser.seat,
      availableScrolls: getAvailableThangMocScrolls(state, thangMocUser.seat)
    };
    recordAction(state, {
      type: "THANG_MOC_PROMPT",
      casterSeat: thangMocUser.seat,
      description: `📜 <b>${thangMocUser.generalName}</b> có thể kích hoạt [Thang Mộc] vào cuối lượt của ${caster.generalName}: rút 2 lá bài và tự gài 1 Cẩm Nang Trì Hoãn lên bản thân.`
    });
    return { success: true, state };
  }

  // Chuyển sang lượt người tiếp theo
  return advanceTurn(state);
}

/**
 * Xử lý bỏ bài thừa
 */
export function handleDiscardCards(state, seat, cardIds) {
  return withCamLac(state, () => handleDiscardCardsWithSkills(state, seat, cardIds));
}

function handleDiscardCardsWithSkills(state, seat, cardIds) {
  seat = Number(seat);
  if (state.phase === "AWAIT_PHU_TRAN_DISCARD") {
    if (state.waitingTargetSeat !== seat) return { error: "Không phải lượt bỏ bài của bạn" };
    const p = state.players.find(x => x.seat === seat);
    if (!p) return { error: "Người chơi không hợp lệ" };
    const pending = state.pendingPhuTranDiscard;
    if (!pending || pending.casterSeat !== seat) return { error: "Phù Trấn không còn hiệu lực" };
    const requestedIds = Array.isArray(cardIds) ? [...new Set(cardIds.filter(Boolean))] : [];
    if (requestedIds.length !== 1) return { error: "Phù Trấn yêu cầu bỏ đúng 1 lá bài" };
    const idx = p.hand.findIndex(c => c.id === requestedIds[0] || c.name === requestedIds[0]);
    if (idx < 0) return { error: "Không tìm thấy lá bài cần bỏ" };
    const discarded = p.hand.splice(idx, 1)[0];
    discardCard(state, discarded);
    recordAction(state, {
      type: "PHU_TRAN_DISCARD",
      casterSeat: seat,
      targetSeat: pending.targetSeat,
      cardId: discarded.id,
      cardName: discarded.name,
      skillActivations: [{ name: "Phù Trấn", seat }],
      card: cardSummary(discarded),
      cards: [cardSummary(discarded)],
      description: `🏹 <b>${p.generalName}</b> hoàn thành [Phù Trấn], đã bỏ ${formatCardText(discarded)}.`
    });
    state.pendingPhuTranDiscard = null;
    resetWaitingState(state);
    return startSlashResolution(state, pending.slashCard, pending.casterSeat, pending.targetSeat, pending.options);
  }
  if (state.phase === "AWAIT_THU_PHAP_DISCARD") {
    if (state.waitingTargetSeat !== seat) return { error: "Không phải lượt bỏ bài của bạn" };
    const p = state.players.find(x => x.seat === seat);
    if (!p) return { error: "Người chơi không hợp lệ" };
    const requestedIds = Array.isArray(cardIds) ? [...new Set(cardIds.filter(Boolean))] : [];
    if (requestedIds.length !== 1) return { error: "Thủ Pháp yêu cầu bỏ đúng 1 lá bài" };
    const idx = p.hand.findIndex(c => c.id === requestedIds[0] || c.name === requestedIds[0]);
    if (idx < 0) return { error: "Không tìm thấy lá bài cần bỏ" };
    const discarded = p.hand.splice(idx, 1)[0];
    discardCard(state, discarded);
    recordAction(state, {
      type: "THU_PHAP_DISCARD",
      casterSeat: seat,
      cardId: discarded.id,
      cardName: discarded.name,
      skillActivations: [{ name: "Thủ Pháp", seat }],
      card: cardSummary(discarded),
      cards: [cardSummary(discarded)],
      description: `📜 <b>${p.generalName}</b> hoàn thành [Thủ Pháp], đã bỏ ${formatCardText(discarded)}.`
    });
    resetWaitingState(state);
    state.phase = "PLAY";
    state.skipHandLimitCheckSeat = seat;
    return handleEndTurn(state, seat);
  }
  const isDiscardPhase = (state.phase === "DISCARD" && (state.waitingTargetSeat === seat || state.turnSeat === seat));
  const isPlayPhase = (state.phase === "PLAY" && state.turnSeat === seat);
  if (!isDiscardPhase && !isPlayPhase) {
    return { error: "Không trong giai đoạn bỏ bài" };
  }

  const p = state.players.find(x => x.seat === seat);
  if (!p) return { error: "Người chơi không hợp lệ" };

  const handLimit = getHandLimit(p);
  const excess = Math.max(0, p.hand.length - handLimit);
  const requestedIds = Array.isArray(cardIds) ? [...new Set(cardIds.filter(Boolean))] : [];
  if (requestedIds.length > excess) {
    return { error: `Chỉ được bỏ tối đa ${excess} lá bài thừa` };
  }

  const discardedCards = [];
  for (const id of requestedIds) {
    const idx = p.hand.findIndex(c => c.id === id || c.name === id);
    if (idx >= 0) {
      const discarded = p.hand.splice(idx, 1)[0];
      discardCard(state, discarded, true);
      discardedCards.push(discarded);
    }
  }

  settleCamLac(state);
  if (discardedCards.length > 0) s91100OnDiscardPhase(state, seat, discardedCards.length);
  const cardSummaries = discardedCards.map(cardSummary);
  const cardNames = discardedCards.map(formatCardText).join(", ");

  recordAction(state, {
    type: "DISCARD_CARDS",
    casterSeat: seat,
    discardedCount: requestedIds.length,
    cardId: discardedCards[0]?.id || "",
    cardName: discardedCards[0]?.name || "",
    card: cardSummaries[0] || null,
    cards: cardSummaries,
    description: cardNames.length > 0
      ? (p.hand.length > handLimit
          ? `🗑️ <b>${p.generalName}</b> đã bỏ bài: ${cardNames} (còn phải bỏ ${p.hand.length - handLimit} lá bài thừa).`
          : `🗑️ <b>${p.generalName}</b> đã bỏ bài: ${cardNames}.`)
      : `🗑️ <b>${p.generalName}</b> đã bỏ bài thừa và hoàn thành lượt.`
  });

  if (p.hand.length > handLimit) {
    state.phase = "DISCARD";
    state.waitingTargetSeat = seat;
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (heroHasSkill(p, "DA_TRACH") && p.hand.length > 0 && !p.usedSkills?.DaTrachDiscardResolved) {
    if (!p.usedSkills) p.usedSkills = {};
    state.phase = "AWAIT_DA_TRACH_DISCARD";
    state.waitingTargetSeat = seat;
    state.waitingReactionType = "DA_TRACH_DISCARD";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "DA_TRACH_DISCARD_PROMPT", casterSeat: seat, skillActivations: [{ name: "Dạ Trạch", seat }], description: `🌙 ${p.generalName} có thể bỏ thêm 1 lá trên tay theo [Dạ Trạch].` });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (heroHasSkill(p, "KHOAN_HOA") && !p.usedSkills?.KhoanHoaResolved) {
    if (!p.usedSkills) p.usedSkills = {};
    p.usedSkills.KhoanHoaResolved = true;
    state.phase = "AWAIT_KHOAN_HOA";
    state.waitingTargetSeat = seat;
    state.waitingReactionType = "KHOAN_HOA";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, { type: "KHOAN_HOA_PROMPT", casterSeat: seat, skillActivations: [{ name: "Khoan Hòa", seat }], description: `🤝 ${p.generalName} kích hoạt [Khoan Hòa]: có thể chọn thêm 1 người khác cùng rút 1 lá, hoặc chỉ bản thân rút.` });
    refreshLastDelta(state);
    return { success: true, state };
  }

  return finishTurnEndSkills(state, p);
}

function tryResolveBaoNoEndTurn(state, p) {
  if (!p || !isLivingPlayer(p) || !heroHasSkill(p, "BAO_NO")) return false;
  if (p.usedSkills?.BaoNoResolved || state.turnDamageDealt) return false;
  const living = state.players.filter(isLivingPlayer);
  if (living.length === 0) return false;
  const maxHp = Math.max(...living.map((cand) => cand.hp));
  if (p.hp < maxHp) return false;

  p.usedSkills = p.usedSkills || {};
  p.usedSkills.BaoNoResolved = true;

  p.hp -= 1;
  recordDamageFeedback(state, p.seat, 1);
  if (p.isAlive !== false && state.status !== "FINISHED") {
    drawCards(state, p.seat, 2, true);
  }
  recordAction(state, {
    type: "BAO_NO_DAMAGE",
    casterSeat: p.seat,
    skillActivations: [{ name: "Bạo Nộ", seat: p.seat }],
    description: `🔥 <b>${p.generalName}</b> kích hoạt [Bạo Nộ]: không gây sát thương và là một trong những người nhiều máu nhất nên tự mất 1 Máu (${p.hp}/${p.maxHp})${p.isAlive !== false ? " và rút 2 lá bài" : ""}!`
  });

  triggerHichNghiaHpLoss(state, p.seat);
  if (state.status === "FINISHED") return true;

  if (p.hp <= 0) {
    if (state.phase !== "PLAY") {
      state.pendingAfterNearDeath = {
        type: "TARGET_NEAR_DEATH",
        targetSeat: p.seat,
        attackerSeat: 0,
        finalDamage: 1
      };
      return true;
    }
    if (enterNearDeathFlow(state, p, { attackerSeat: 0, finalDamage: 1 })) {
      state.pendingAfterNearDeath = { type: "BAO_NO_RESUME", casterSeat: p.seat };
      return true;
    }
    p.hp = 0;
    const deathSummary = finalizePlayerDeath(state, p);
    recordAction(state, {
      type: "PLAYER_DIED",
      casterSeat: 0,
      targetSeat: p.seat,
      description: `☠️ <b>${p.generalName}</b> đã tử trận sau khi kích hoạt [Bạo Nộ]!${deathSummary}`
    });
    triggerVanThang(state, 0, p.seat);
    clearTrungTietVictim(state, p.seat);
    const tranTienRes = triggerTranTien(state, 0, p.seat, { turnEnd: true });
    if (tranTienRes) return true;
    checkGameOver(state);
    if (state.status !== "FINISHED") {
      const uatKhiRes = triggerUatKhiDeath(state, p.seat);
      if (uatKhiRes) return true;
      advanceTurn(state);
      return true;
    }
    return true;
  }

  if (state.phase !== "PLAY") {
    if (!state.pendingAfterNearDeath) {
      state.pendingAfterNearDeath = { type: "BAO_NO_RESUME", casterSeat: p.seat };
    }
    return true;
  }
  return false;
}

function startThaiBinhEquip(state, player) {
  if (!heroHasSkill(player, "THAI_BINH_TRAN_QUANG_KHAI") || player.usedSkills?.TramUsedThisTurn || player.usedSkills?.ThaiBinhEquipped) return false;
  const options = state._discard.filter(card => [CARD_SUBTYPES.ARMOR, CARD_SUBTYPES.OFFENSIVE_HORSE, CARD_SUBTYPES.DEFENSIVE_HORSE].includes(card.subType))
    .map(card => ({ token: `DISCARD:${card.id}`, zone: "DISCARD", card, label: "Trang bị" }));
  if (!options.length) return false;
  player.usedSkills ||= {};
  player.usedSkills.ThaiBinhEquipped = true;
  options.push({ token: "SKIP", zone: "CHOICE", label: "Bỏ qua" });
  setSkillSelection(state, player.seat, player.seat, "THAI_BINH_EQUIP", options);
  return true;
}

export function finishTurnEndSkills(state, p) {
  if (state.phase === "DISCARD") {
    resetWaitingState(state);
    state.phase = "PLAY";
  }
  if (tryResolveBaoNoEndTurn(state, p)) {
    refreshLastDelta(state);
    return { success: true, state };
  }
  const seat = p.seat;
  p.thaiBinhBuff = 0;
  p.extraSlashLimit = 0;

  triggerPostDiscardEndTurnDraws(state, p);
  if (startThaiBinhEquip(state, p)) return { success: true, state };

  // Thủ Pháp là kỹ năng cuối lượt: chỉ kích hoạt sau khi đã bỏ hết bài thừa.
  if (startThuPhap(state, p)) {
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (tryStartPhongDuyenEndTurn(state, p)) {
    refreshLastDelta(state);
    return { success: true, state };
  }

  // HERO_41_46_50_AFTER_DISCARD
  if (heroHasSkill(p, "BON_PHAN") && !p.usedSkills?.BonPhanResolved && hasBonPhanCard(p)) {
    p.usedSkills = p.usedSkills || {};
    p.usedSkills.BonPhanResolved = true;
    state.phase = "AWAIT_BON_PHAN";
    state.waitingTargetSeat = seat;
    state.waitingReactionType = "BON_PHAN";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "BON_PHAN_PROMPT",
      casterSeat: seat,
      skillActivations: [{ name: "Bổn Phận", seat }],
      description: `📜 <b>${p.generalName}</b> có thể chọn trao 1 lá trên tay hoặc đang đeo cho người chơi khác theo [Bổn Phận].`
    });
    return { success: true, state };
  }

  const thangMocUserAfterDiscard = state.players.find((cand) =>
    isLivingPlayer(cand) && cand.seat !== seat && heroHasSkill(cand, "THANG_MOC") && !cand.usedSkills?.ThangMocTurnResolved
    && getAvailableThangMocScrolls(state, cand.seat).length > 0
  );
  if (thangMocUserAfterDiscard) {
    thangMocUserAfterDiscard.usedSkills = thangMocUserAfterDiscard.usedSkills || {};
    thangMocUserAfterDiscard.usedSkills.ThangMocTurnResolved = true;
    state.phase = "AWAIT_THANG_MOC";
    state.waitingTargetSeat = thangMocUserAfterDiscard.seat;
    state.waitingReactionType = "THANG_MOC";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.thangMocCasterSeat = seat;
    state.pendingThangMoc = {
      casterSeat: seat,
      targetSeat: thangMocUserAfterDiscard.seat,
      availableScrolls: getAvailableThangMocScrolls(state, thangMocUserAfterDiscard.seat)
    };
    recordAction(state, {
      type: "THANG_MOC_PROMPT",
      casterSeat: thangMocUserAfterDiscard.seat,
      skillActivations: [{ name: "Thang Mộc", seat: thangMocUserAfterDiscard.seat }],
      description: `📜 <b>${thangMocUserAfterDiscard.generalName}</b> có thể kích hoạt [Thang Mộc] vào cuối lượt của ${p.generalName}: rút 2 lá bài và tự gài 1 Cẩm Nang Trì Hoãn lên bản thân.`
    });
    return { success: true, state };
  }

  return advanceTurn(state);
}

function findNextJudgementRecipient(state, currentSeat, subType) {
  for (const seat of getSeatsAfter(state, currentSeat)) {
    const player = state.players.find((candidate) => candidate.seat === seat);
    if (player?.hp > 0 && !(player.judgements || []).some((card) => card.subType === subType)) {
      return player;
    }
  }
  return null;
}

function resolveJudgementCard(state, judgementCard, targetSeat) {
  const target = state.players.find((player) => player.seat === targetSeat);
  if (!target || !judgementCard) return;
  const judgeCard = drawJudgementCard(state) || { suit: "Đỏ", rank: 9, name: "Bài Phán Xét", id: "JUDGECARD" };

  let isHit = false;
  let triggered = false;
  let actionType = "";
  let description = "";
  let nextRecipient = 0;

  if (judgementCard.subType === CARD_SUBTYPES.DAI_HONG_THUY) {
    isHit = judgeCard.suit === "Đen" && judgeCard.rank >= 1 && judgeCard.rank <= 6;
    actionType = isHit ? "DAI_HONG_THUY_HIT" : "DAI_HONG_THUY_PASSED";
    const recipient = !isHit ? findNextJudgementRecipient(state, targetSeat, CARD_SUBTYPES.DAI_HONG_THUY) : null;
    nextRecipient = recipient ? recipient.seat : 0;
    description = isHit
      ? "🌊🌊🌊 [Đại Hồng Thủy] phán xét bài Đen " + judgeCard.rank + ": <b>" + target.generalName + "</b> chuẩn bị chịu 3 sát thương Thủy!"
      : (recipient ? "🌊 [Đại Hồng Thủy] phán xét bài " + judgeCard.suit + " " + judgeCard.rank + " không trúng, chuẩn bị chuyển sang <b>" + recipient.generalName + "</b>." : "🌊 [Đại Hồng Thủy] không trúng và không còn vùng phán xét hợp lệ, lá bài bị bỏ.");
  } else if (judgementCard.subType === CARD_SUBTYPES.SUPPLY_SHORTAGE) {
    triggered = judgeCard.suit !== "Xanh Dương";
    actionType = triggered ? "SUPPLY_SHORTAGE_TRIGGERED" : "SUPPLY_SHORTAGE_PASSED";
    description = triggered ? "🌾❌ <b>" + target.generalName + "</b> phán xét bài " + judgeCard.suit + " " + judgeCard.rank + (state.bossId && targetSeat === 4 ? ", giảm 1 lá rút trong lượt này." : ", chuẩn bị bỏ qua Giai đoạn Rút bài.") : "🌾✅ <b>" + target.generalName + "</b> phán xét ra bài Xanh Dương, hóa giải Cắt Đường Lương.";
  } else if (judgementCard.subType === CARD_SUBTYPES.ACEDIA && heroHasSkill(target, "BAO_THU")) {
    triggered = false;
    actionType = "BAO_THU_IMMUNE";
    description = `🛡️ [Bảo Thủ] giúp ${target.generalName} miễn nhiễm Trầm Ảo Sa Bẫy.`;
  } else if (judgementCard.subType === CARD_SUBTYPES.ACEDIA) {
    triggered = judgeCard.suit !== "Đỏ";
    actionType = triggered ? "ACEDIA_TRIGGERED" : "ACEDIA_PASSED";
    description = triggered ? "🕸️❌ <b>" + target.generalName + "</b> phán xét bài " + judgeCard.suit + " " + judgeCard.rank + (state.bossId && targetSeat === 4 ? ", đòn kế tiếp giảm 1 sát thương." : ", chuẩn bị bỏ qua Giai đoạn Ra bài.") : "🕸️✅ <b>" + target.generalName + "</b> phán xét ra bài Đỏ, thoát khỏi Sa Bẫy.";
  }

  state.phase = "AWAIT_JUDGEMENT";
  state.waitingTargetSeat = 0;
  state.waitingTimer = 3;
  state.timerStartAt = Date.now();
  state.pendingJudgement = {
    actionType,
    targetSeat,
    judgeCardId: judgeCard.id,
    judgementCardId: judgementCard.id,
    judgementCardType: judgementCard.subType,
    isHit,
    triggered,
    nextRecipient
  };

  recordAction(state, {
    type: actionType,
    targetSeat,
    cardId: judgeCard.id,
    judgeCard: cardSummary(judgeCard),
    element: actionType === "DAI_HONG_THUY_HIT" ? "WATER" : "NORMAL",
    description
  });
}

function applyPendingJudgement(state) {
  const pending = state.pendingJudgement;
  if (!pending) {
     return continueTurnStart(state);
  }
  const { actionType, targetSeat, judgementCardId, judgementCardType, isHit, triggered, nextRecipient } = pending;
  const target = state.players.find(p => p.seat === targetSeat);
  state.pendingJudgement = null;
  state.phase = "PLAY";
  state.waitingTimer = 0;

  if (!target) return continueTurnStart(state);

  const judgementCard = target.judgements?.find(c => c.id === judgementCardId);
  if (judgementCard) {
      target.judgements = target.judgements.filter(c => c.id !== judgementCardId);
  }

  const cardObj = judgementCard || { id: judgementCardId, subType: judgementCardType };

  if (judgementCardType === CARD_SUBTYPES.DAI_HONG_THUY) {
    if (isHit) {
      discardCard(state, cardObj);
      applyDamageToPlayer(state, targetSeat, 3, "Đại Hồng Thủy", "WATER", false, {
        attackerSeat: Number(cardObj.attachedBySeat) || 0,
        singleTargetScrollCasterSeat: Number(cardObj.attachedBySeat) || 0,
        isMajorDamage: true
      });
      if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
        state.pendingAfterUatKhi = { type: "TURN_START" };
        return;
      }
      if (state.phase === "AWAIT_NEAR_DEATH") return;
      if (state.phase !== "PLAY") {
        state.pendingAfterUatKhi = { type: "TURN_START" };
        return;
      }
    } else {
      if (nextRecipient > 0) {
        const recipient = state.players.find(p => p.seat === nextRecipient);
        if (recipient && heroHasSkill(recipient, "THIEN_CAM") && recipient.hp <= 2) {
          discardCard(state, cardObj);
          recordAction(state, { type: "THIEN_CAM_BLOCKED", casterSeat: targetSeat, targetSeat: recipient.seat,
            skillActivations: [{ name: "Thiên Cảm", seat: recipient.seat }],
            description: `🌙 ${recipient.generalName} kích hoạt [Thiên Cảm], không thể bị đặt Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống.` });
        } else if (recipient) {
           recipient.judgements = recipient.judgements || [];
           recipient.judgements.push(cardObj);
        } else {
           discardCard(state, cardObj);
        }
      } else {
        discardCard(state, cardObj);
      }
      if (heroHasSkill(target, "GIAI_ACH")) {
        drawCards(state, target.seat, 1);
        recordAction(state, {
          type: "GIAI_ACH_DRAW",
          casterSeat: target.seat,
          skillActivations: [{ name: "Giải Ách", seat: target.seat }],
          description: `📜 <b>${target.generalName}</b> kích hoạt [Giải Ách], thoát khỏi Đại Hồng Thủy và rút 1 lá bài!`
        });
      }
    }
  } else {
    discardCard(state, cardObj);
    if (!triggered && heroHasSkill(target, "GIAI_ACH")) {
      drawCards(state, target.seat, 1);
      recordAction(state, {
        type: "GIAI_ACH_DRAW",
        casterSeat: target.seat,
        skillActivations: [{ name: "Giải Ách", seat: target.seat }],
        description: `📜 <b>${target.generalName}</b> kích hoạt [Giải Ách], thoát khỏi cẩm nang trì hoãn và rút 1 lá bài!`
      });
    }
    if (judgementCardType === CARD_SUBTYPES.SUPPLY_SHORTAGE && triggered) {
      if (state.turnStart && target.seat === bossSeatOf(state) && state.bossId) state.turnStart.drawCount = Math.max(0, state.turnStart.drawCount - 1);
      else if (state.turnStart) state.turnStart.skipDraw = true;
    } else if (judgementCardType === CARD_SUBTYPES.ACEDIA && triggered) {
      if (target.seat === bossSeatOf(state) && state.bossId) target.weakenNextHit = true;
      else if (state.turnStart) state.turnStart.skipPlay = true;
    }
  }

  return continueTurnStart(state);
}

function hasBonPhanCard(player) {
  return Boolean(player && (((player.hand || []).length > 0) || ((player.equipments || []).length > 0)));
}

function startHarvestEffect(state, casterSeat, card, { isVirtual = false } = {}) {
  const caster = state.players.find((p) => p.seat === casterSeat);
  const living = [];
  for (const s of getSeatsAfter(state, casterSeat, true)) {
    const p = state.players.find(x => x.seat === s);
    if (p && p.hp > 0) living.push(p);
  }
  const pool = [];
  for (let i = 0; i < living.length; i++) {
    if (state._deck.length === 0) {
      if (state._discard.length > 0) {
        state._deck = shuffle(state._discard);
        state._discard = [];
      }
    }
    const c = state._deck.pop();
    if (c) pool.push(c);
  }
  state.deckCount = state._deck.length;
  state.harvestPool = pool;
  state.harvestDisplayPool = pool.slice();
  state.harvestPickedCardIds = [];
  state.harvestPickers = living.slice(0, pool.length).map(p => p.seat);

  state.activeCard = { cardId: card.id, cardName: card.name, casterSeat };
  recordAction(state, {
    type: "HARVEST_START",
    casterSeat,
    cardId: card.id,
    cardName: card.name,
    harvestPool: pool,
    description: isVirtual
      ? `🌾 <b>${caster ? caster.generalName : 'Người chơi'}</b> xem như sử dụng [Mở Kho Cứu Tế], lật ${pool.length} lá bài công khai!`
      : `🌾 <b>${caster ? caster.generalName : 'Người chơi'}</b> ${formatCardText(card)} lật ${pool.length} lá bài công khai!`
  });

  state.hoiNghiOwners = living.filter(player => heroHasSkill(player, "HOI_NGHI")).map(player => player.seat);
  state.hoiNghiChosen = [];
  return continueHoiNghi(state);
}

function continueHoiNghi(state) {
  while (state.hoiNghiOwners?.length) {
    const seat = state.hoiNghiOwners[0];
    const chosen = state.hoiNghiChosen;
    const candidates = state.players.filter(player => isLivingPlayer(player) && player.seat !== seat && !chosen.includes(player.seat));
    if (candidates.length) {
      const options = candidates.map(player => ({ token: "GENERAL:" + player.seat, targetSeat: player.seat, zone: "GENERAL", label: player.generalName }));
      options.push({ token: "DONE", zone: "CHOICE", label: "Hoàn tất" });
      return setSkillSelection(state, seat, seat, "HOI_NGHI", options, chosen.length + 1);
    }
    finishHoiNghiOwner(state);
  }
  state.targetCardSelection = null;
  delete state.hoiNghiChosen;
  delete state.hoiNghiOwners;
  if (state.harvestPool.length === 0 || state.harvestPickers.length === 0) {
    state.harvestPool = [];
    state.harvestPickers = [];
    resetWaitingState(state);
    refreshLastDelta(state);
    return { success: true, state };
  }

  const hasMore = beginNextHarvestPicker(state);
  if (!hasMore && state.harvestPickers && state.harvestPickers.length === 0 && (!state.harvestPool || state.harvestPool.length === 0)) {
    state.phase = "PLAY";
    state.waitingTargetSeat = 0;
    state.waitingReactionType = null;
    state.activeCard = null;
  }
  refreshLastDelta(state);
  return { success: true, state };
}

function finishHoiNghiOwner(state) {
  const seat = state.hoiNghiOwners.shift();
  for (const targetSeat of [seat, ...state.hoiNghiChosen]) drawCards(state, targetSeat, 1);
  recordAction(state, { type: "HOI_NGHI_TRIGGERED", casterSeat: seat, targetSeats: [seat, ...state.hoiNghiChosen],
    skillActivations: [{ name: "Hội Nghị", seat }], description: "Hội Nghị: mỗi người được chỉ định rút 1 lá." });
  state.hoiNghiChosen = [];
}

function resolveCuongKyTurnStart(state, player, turnStart) {
  if (!player || !isLivingPlayer(player) || !heroHasSkill(player, "CUONG_KY")) return;
  const drawn = drawCards(state, player.seat, 1);
  const firstCard = drawn[0] || null;
  const rawRank = firstCard?.rank;
  const rankNum = (rawRank !== undefined && rawRank !== null && rawRank !== "") ? Number(rawRank) : NaN;
  const qualifiesExtraDraw = Number.isFinite(rankNum) && rankNum >= 0 && rankNum <= 5;
  if (turnStart) {
    turnStart.cuongKyExtraDraw = qualifiesExtraDraw ? 1 : 0;
  }
  recordAction(state, {
    type: "CUONG_KY_TURN_START",
    casterSeat: player.seat,
    cardId: firstCard?.id || "",
    cardName: firstCard?.name || "",
    qualifiesExtraDraw,
    skillActivations: [{ name: "Cương Kỷ", seat: player.seat }],
    description: firstCard
      ? `📜 <b>${player.generalName}</b> kích hoạt [Cương Kỷ] đầu lượt, rút 1 lá (${Number.isFinite(rankNum) ? rankNum : "?"}): ${qualifiesExtraDraw ? "giá trị 0–5 nên rút thêm 1 lá trong giai đoạn rút bài" : "ngoài 0–5 nên không rút thêm trong giai đoạn rút bài"}.`
      : `📜 <b>${player.generalName}</b> kích hoạt [Cương Kỷ] đầu lượt nhưng hết bài để rút.`
  });
}

function tryTriggerEndTurnCuongKy(state, player) {
  if (!player || !isLivingPlayer(player) || !heroHasSkill(player, "CUONG_KY")) return;
  if (player.usedSkills?.CuongKyEndTurnResolved) return;
  player.usedSkills = player.usedSkills || {};
  player.usedSkills.CuongKyEndTurnResolved = true;
  if (!getEquippedWeapon(player) || !getEquippedArmor(player)) return;
  drawCards(state, player.seat, 1);
  recordAction(state, {
    type: "CUONG_KY_END_TURN_DRAW",
    casterSeat: player.seat,
    skillActivations: [{ name: "Cương Kỷ", seat: player.seat }],
    description: `🛡️ <b>${player.generalName}</b> kích hoạt [Cương Kỷ] (đang trang bị cả Vũ Khí và Áo Giáp), cuối lượt rút 1 lá bài!`
  });
}

function triggerTrucLamEndTurn(state, caster) {
  if (!caster || !isLivingPlayer(caster) || !heroHasSkill(caster, "TRUC_LAM")) return;
  if (caster.usedSkills?.TrucLamResolved) return;
  caster.usedSkills = caster.usedSkills || {};
  caster.usedSkills.TrucLamResolved = true;

  const livingPlayers = state.players.filter((candidate) => isLivingPlayer(candidate));
  const minHandCount = livingPlayers.length > 0
    ? Math.min(...livingPlayers.map((candidate) => (candidate.hand || []).length))
    : (caster.hand || []).length;
  const condLeastHand = (caster.hand || []).length <= minHandCount;
  const condNoDamageCards = !(caster.hand || []).some(isDamageCard);
  const condNoWeaponOrHorse = !getEquippedWeapon(caster) && !hasHorse(caster);

  const satisfiedCount = (condLeastHand ? 1 : 0) + (condNoDamageCards ? 1 : 0) + (condNoWeaponOrHorse ? 1 : 0);
  if (satisfiedCount <= 0) return;

  drawCards(state, caster.seat, satisfiedCount);
  const reasons = [];
  if (condLeastHand) reasons.push("bài ít nhất");
  if (condNoDamageCards) reasons.push("không có bài gây sát thương");
  if (condNoWeaponOrHorse) reasons.push("không đeo vũ khí/chiến mã");
  recordAction(state, {
    type: "TRUC_LAM_DRAW",
    casterSeat: caster.seat,
    draws: satisfiedCount,
    skillActivations: [{ name: "Trúc Lâm", seat: caster.seat }],
    description: `🎋 <b>${caster.generalName}</b> kích hoạt [Trúc Lâm] (thỏa ${satisfiedCount}/3 mục: ${reasons.join(", ")}), rút ${satisfiedCount} lá bài!`
  });
}

function triggerPostDiscardEndTurnDraws(state, caster) {
  triggerLapLang(state, caster);
  triggerXungDe(state, caster);
  triggerKhoanGianAfterDiscard(state, caster);
  tryTriggerEndTurnCuongKy(state, caster);
  triggerTrucLamEndTurn(state, caster);
}

export function continueTurnStart(state) {
  const turnStart = state.turnStart;
  if (!turnStart) return { success: true, state };
  turnStart.judgementCards = Array.isArray(turnStart.judgementCards) ? turnStart.judgementCards : [];
  turnStart.judgementIndex = Math.max(0, Number(turnStart.judgementIndex) || 0);
  turnStart.drawCount = Number.isFinite(Number(turnStart.drawCount)) ? Number(turnStart.drawCount) : 2;
  const player = state.players.find((candidate) => candidate.seat === turnStart.seat);
  if (player && heroHasSkill(player, "MAT_HIEU") && player.s7180?.matHieu && !turnStart.matHieuResolved) {
    const mh = player.s7180.matHieu;
    if (mh.placedTurnSeat !== turnStart.seat || mh.hoan) {
      turnStart.matHieuResolved = true;
      return s7180Prompt(state, "MAT_HIEU", player.seat, mh.targetSeat,
        `🎆 Đầu lượt: ${player.generalName} phát hiệu [Mật Hiệu] ngay hay hoãn thêm 1 vòng?`,
        { skillName: "Mật Hiệu" });
    }
  }
  if (turnStart.truQuanPaid && player && player.isAlive !== false) {
    delete turnStart.truQuanPaid;
    if (player.hp <= 0) {
      if (startNearDeathRescue(state, player, 0, 1)) return { success: true, state };
      player.hp = 0;
      const deathSummary = finalizePlayerDeath(state, player);
      recordAction(state, {
        type: "PLAYER_DIED",
        casterSeat: 0,
        targetSeat: player.seat,
        description: `☠️ <b>${player.generalName}</b> hy sinh sau khi kích hoạt [Trữ Quân]!${deathSummary}`
      });
      const baoQuoc = startNextBaoQuocPrompt(state, { victimSeat: player.seat });
      if (baoQuoc) return baoQuoc;
      checkGameOver(state);
      if (state.status !== "FINISHED") {
        const uatKhiRes = triggerUatKhiDeath(state, player.seat);
        if (uatKhiRes) return uatKhiRes;
        return resolveNearDeathResume(state);
      }
      return { success: true, state };
    }
    if (heroHasSkill(player, "COT_KINH") && isLivingPlayer(player)) {
      state.cotKinhQueue = state.cotKinhQueue || [];
      state.cotKinhQueue.push({ seat: player.seat, resumeType: "TURN_START" });
      if (startNextCotKinhPrompt(state)) return { success: true, state };
    }
  }
  if (!player || player.hp <= 0) {
    state.turnStart = null;
    return advanceTurn(state);
  }

  if (!turnStart.skill8190Resolved) {
    turnStart.skill8190Resolved = true;
    const s8190PromptResult = s8190TurnStart(state, player);
    if (s8190PromptResult) return s8190PromptResult;
  }

  if (!turnStart.cuongKyResolved && heroHasSkill(player, "CUONG_KY")) {
    turnStart.cuongKyResolved = true;
    resolveCuongKyTurnStart(state, player, turnStart);
  }

  if (!turnStart.anDanResolved && !turnStart.skipDraw && heroHasSkill(player, "AN_DAN") && buildAnDanOptions(state).length > 0) {
    turnStart.anDanResolved = true;
    state.phase = "AWAIT_AN_DAN";
    state.waitingTargetSeat = player.seat;
    state.waitingReactionType = "AN_DAN";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "AN_DAN_PROMPT",
      casterSeat: player.seat,
      skillActivations: [{ name: "An Dân", seat: player.seat }],
      description: `🏘️ ${player.generalName} có thể bỏ qua rút bài để chuyển 1 Cẩm Nang Trì Hoãn sang người khác.`
    });
    return { success: true, state };
  }

  while (turnStart.judgementIndex < turnStart.judgementCards.length) {
    const judgementCard = turnStart.judgementCards[turnStart.judgementIndex++];
    if (!(player.judgements || []).some((card) => card.id === judgementCard.id)) continue;
    const attachedBySeat = Number(judgementCard.attachedBySeat) || turnStart.seat;
    return startNullifyChain(state, judgementCard, attachedBySeat, turnStart.seat, {
      type: "TURN_JUDGEMENT",
      seat: turnStart.seat
    });
  }

  if (!turnStart.daiVietResolved && heroHasSkill(player, "DAI_VIET")) {
    turnStart.daiVietResolved = true;
    player.daiVietColor = "";
    player.turnPlayedColors = [];
    startDaiVietColorChoice(state, player);
    recordAction(state, {
      type: "DAI_VIET_PROMPT",
      casterSeat: player.seat,
      skillActivations: [{ name: "Đại Việt", seat: player.seat }],
      description: `👑 <b>${player.generalName}</b> chọn màu cho [Đại Việt]: Đỏ / Cam / Xanh Dương / Đen. Chọn một ô màu và xác nhận để bắt đầu lượt.`
    });
    return { success: true, state };
  }

  if (!turnStart.chinhThongResolved && heroHasSkill(player, "CHINH_THONG")) {
    turnStart.chinhThongResolved = true;
    state.phase = "AWAIT_CHINH_THONG_TARGET";
    state.waitingTargetSeat = player.seat;
    state.waitingReactionType = "CHINH_THONG_TARGET";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "CHINH_THONG_PROMPT",
      casterSeat: player.seat,
      skillActivations: [{ name: "Chính Thống", seat: player.seat }],
      description: `📜 ${player.generalName} có thể kích hoạt [Chính Thống], chọn 1 người khác giao 1 lá hoặc lộ toàn bộ bài trên tay.`
    });
    return { success: true, state };
  }

  if (!turnStart.dungNuocResolved && !turnStart.skipDraw && heroHasSkill(player, "DUNG_NUOC")) {
    turnStart.dungNuocResolved = true;
    state.phase = "AWAIT_DUNG_NUOC";
    state.waitingTargetSeat = player.seat;
    state.waitingReactionType = "DUNG_NUOC";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "DUNG_NUOC_PROMPT",
      casterSeat: player.seat,
      skillActivations: [{ name: "Dựng Nước", seat: player.seat }],
      description: `🏯 ${player.generalName} có thể bỏ qua rút 2 lá để hồi 1 Máu và lấy ngẫu nhiên 1 lá bài Đỏ từ xấp bỏ nếu có.`
    });
    return { success: true, state };
  }

  if (!turnStart.truQuanResolved && !turnStart.skipDraw && heroHasSkill(player, "TRU_QUAN") && player.hp >= 1) {
    turnStart.truQuanResolved = true;
    state.phase = "AWAIT_TRU_QUAN";
    state.waitingTargetSeat = player.seat;
    state.waitingReactionType = "TRU_QUAN";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "TRU_QUAN_PROMPT",
      casterSeat: player.seat,
      skillActivations: [{ name: "Trữ Quân", seat: player.seat }],
      description: `👑 ${player.generalName} có thể tự giảm 1 Máu để được rút thêm 4 lá bài.`
    });
    return { success: true, state };
  }

  if (!turnStart.phoTaResolved && !turnStart.skipDraw && heroHasSkill(player, "PHO_TA")) {
    turnStart.phoTaResolved = true;
    state.phase = "AWAIT_PHO_TA";
    state.waitingTargetSeat = player.seat;
    state.waitingReactionType = "PHO_TA";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "PHO_TA_PROMPT",
      casterSeat: player.seat,
      skillActivations: [{ name: "Phò Tá", seat: player.seat }],
      description: `📜 ${player.generalName} có thể kích hoạt [Phò Tá]: cho 1 người chơi khác rút bài thay bản thân (bản thân rút 1 lá).`
    });
    return { success: true, state };
  }

  if (!turnStart.chua1Resolved) { turnStart.chua1Resolved = true; c1TurnStart(state, player); player.c1FirstCardDone = false; }
  const skipDraw = turnStart.skipDraw;
  const skipPlay = turnStart.skipPlay;
  state.turnStart = null;
  if (continueLienChau(state)) return;
  resetWaitingState(state);
  const rawTurnDrawCount = turnStart.drawCount;
  const cuongKyExtraDraw = Number(turnStart.cuongKyExtraDraw) || 0;
  const drawCount = (rawTurnDrawCount !== undefined && rawTurnDrawCount !== null && Number.isFinite(Number(rawTurnDrawCount)))
    ? Math.max(0, Number(rawTurnDrawCount))
    : 2;
  const drawResult = executeDrawPhaseDraws(state, player, drawCount, {
    skipDraw,
    allowInteractivePrompts: true,
    cuongKyExtraDraw
  });
  if (drawResult.interrupted) {
    return { success: true, state };
  }
  const { extraThaiBinh, totalDrawn } = drawResult;

  if (skipPlay) {
    const excess = player.hand.length - getHandLimit(player);
    if (excess > 0 && player.hp > 0) {
      state.phase = "DISCARD";
      state.waitingTargetSeat = player.seat;
      state.waitingReactionType = "DISCARD";
      state.waitingTimer = 40;
    state.timerStartAt = Date.now();
      recordAction(state, {
        type: "DISCARD_PHASE",
        casterSeat: player.seat,
        excess,
        description: `⚠️ <b>${player.generalName}</b> bị khóa Giai đoạn Ra bài và cần bỏ ${excess} lá thừa (40s).`
      });
      return { success: true, state };
    }
    if (tryStartPhongDuyenEndTurn(state, player)) {
      refreshLastDelta(state);
      return { success: true, state };
    }
    return advanceTurn(state);
  }

  const turnStartActivations = [];
  if (extraThaiBinh > 0) turnStartActivations.push({ name: "Thái Bình", seat: player.seat });

  recordAction(state, {
    type: "TURN_START",
    turnSeat: player.seat,
    skillActivations: turnStartActivations,
    description: `👉 Lượt của <b>${player.generalName}</b>! ${skipDraw ? '🌾 Bị Cắt Đường Lương tước quyền rút bài' : (extraThaiBinh > 0 ? `Kích hoạt [Thái Bình], đã rút ${totalDrawn} lá bài và giới hạn giữ bài +2` : `Đã rút ${totalDrawn} lá bài`)} (40s).`
  });
  if (state.bossId === "O_MA_NHI" && player.seat === bossSeatOf(state) && bossPhaseTwo(state)) {
    state.aoeVictimsQueue = state.players.filter(p=>p.seat!==bossSeatOf(state) && isLivingPlayer(p)).map(p=>p.seat);
    state.activeCard = { cardName:"Sóng Dữ", casterSeat:4, reqType:"DODGE", reqName:"Đỡ hoặc Trang bị", bossWave:true };
    beginNextAoeVictim(state);
  }
  checkGameOver(state);
  return { success: true, state };
}

/**
 * Resolve Draw-Phase card draws (base draw + Draw-Phase hero bonuses) for both
 * normal turns and seat 1's opening turn so multi-draw heroes keep bonus draws.
 */
function executeDrawPhaseDraws(state, player, rawDrawCount, options = {}) {
  const skipDraw = Boolean(options.skipDraw);
  const allowInteractivePrompts = options.allowInteractivePrompts !== false;
  const firstHeroTurn = Math.max(0, Number(player.turnsTaken) || 0) === 0;
  const level2FirstTurn = Number(player.heroLevel) >= 2 && firstHeroTurn;
  player.turnsTaken = Math.max(0, Number(player.turnsTaken) || 0) + 1;
  player.level2HandLimitBonus = level2FirstTurn ? 1 : 0;
  const drawCount = Math.max(0, Number(rawDrawCount) || 0) + (state.modeId === "campaign_1v1" && !player.isAI ? Math.max(Number(player.campaignMilestone?.intellect?.bonusDrawPerTurnNpc)||0, firstHeroTurn ? (Number(player.campaignMilestone?.intellect?.bonusFirstTurnDraw)||0) : 0) : 0);
  const livingPlayers = state.players.filter((candidate) => isLivingPlayer(candidate));
  const mostCards = livingPlayers.every((candidate) => (player.hand || []).length >= (candidate.hand || []).length);
  const leastCards = livingPlayers.every((candidate) => (player.hand || []).length <= (candidate.hand || []).length);
  let extraDaTrach = 0;
  let extraThaiBinh = 0;
  let extraDraw43to48 = 0;
  let extraLucDich = 0;
  let extraXungVuong = 0;
  let extraLevel2 = 0;
  const initActivations = [];

  if (!skipDraw) {
    if (level2FirstTurn) extraLevel2 = 1;
    if (heroHasSkill(player, "DA_TRACH") && (player.hand || []).length === 0) {
      extraDaTrach = 1;
      drawCards(state, player.seat, 1);
      recordAction(state, { type: "DA_TRACH_DRAW", casterSeat: player.seat, skillActivations: [{ name: "Dạ Trạch", seat: player.seat }], description: `🌙 ${player.generalName} kích hoạt [Dạ Trạch], không có bài trên tay nên rút thêm 1 lá.` });
    }
    if (heroHasSkill(player, "THAI_BINH_LY_CONG_UAN")) {
      const noOneLost2Hp = livingPlayers.every((candidate) => ((candidate.maxHp || 4) - candidate.hp) < 2);
      if (noOneLost2Hp) {
        extraThaiBinh = 2;
        player.thaiBinhBuff = 2;
        initActivations.push({ name: "Thái Bình", seat: player.seat });
        recordAction(state, {
          type: "THAI_BINH_TRIGGERED",
          casterSeat: player.seat,
          skillActivations: [{ name: "Thái Bình", seat: player.seat }],
          description: `🕊️ ${player.generalName} kích hoạt [Thái Bình], không ai mất từ 2 Máu trở lên nên rút thêm 2 lá và giới hạn giữ bài +2 lượt này.`
        });
      }
    }
    // HERO_43_48_EXTRA_DRAW
    player.namQuocSonHaRangeBuff = 0;
    if (heroHasSkill(player, "NHIEP_CHINH_Y_LAN")) extraDraw43to48 += 1;
    if (heroHasSkill(player, "PHUC_HUNG") && player.hp <= 2) extraDraw43to48 += 1;
    const cuongKyBonus = Math.max(0, Number(options.cuongKyExtraDraw) || 0);
    if (cuongKyBonus > 0) {
      extraDraw43to48 += cuongKyBonus;
      initActivations.push({ name: "Cương Kỷ", seat: player.seat });
    }
    // Lực Địch (Phùng Hải): phần rút thêm chỉ kích khi đã mất máu (hp < maxHp);
    // đầu trận đầy máu không còn lợi thế bài. Tối đa 1 theo số ô Trang bị trống (nerf luật 40/60).
    if (heroHasSkill(player, "LUC_DICH") && Number(player.hp) < Number(player.maxHp || 4)) {
      extraLucDich = Math.min(1, Math.max(0, 4 - (player.equipments || []).length)); // Luc Dich nerf 40/60
      if (extraLucDich > 0) {
        initActivations.push({ name: "Lực Địch", seat: player.seat });
        recordAction(state, {
          type: "LUC_DICH_DRAW",
          casterSeat: player.seat,
          skillActivations: [{ name: "Lực Địch", seat: player.seat }],
          description: `💪 <b>${player.generalName}</b> đã mất máu, kích hoạt [Lực Địch], chưa mang ${extraLucDich} ô Trang bị nên rút thêm ${extraLucDich} lá bài.`
        });
      }
    }
    const eliteDraw = state.modeId === "campaign_1v1" && player.seat === 2 && player.elite === true ? 1 : 0;
    const coreDraw = drawCount + extraLevel2 + extraThaiBinh + extraDraw43to48 + extraLucDich + eliteDraw;
    drawCards(state, player.seat, coreDraw);
  }
  if (!skipDraw && heroHasSkill(player, "XUNG_VUONG") && mostCards) {
    extraXungVuong = 1;
    drawCards(state, player.seat, 1);
    initActivations.push({ name: "Xưng Vương", seat: player.seat });
    recordAction(state, { type: "XUNG_VUONG_DRAW", casterSeat: player.seat, skillActivations: [{ name: "Xưng Vương", seat: player.seat }], description: `👑 ${player.generalName} kích hoạt [Xưng Vương], rút thêm 1 lá vì đang có nhiều bài nhất.` });
  }
  // Chế Nỏ (Cao Lỗ): sau toàn bộ giai đoạn rút bài, rút bù tới khi đủ 2 lá Đen, tối đa rút thêm 2 lá.
  let extraCheNo = 0;
  if (!skipDraw && heroHasSkill(player, "CHE_NO")) {
    while (extraCheNo < 2 && (player.hand || []).filter((card) => cardColor(card.suit) === "BLACK").length < 2) {
      const drawnCheNo = drawCards(state, player.seat, 1);
      if (drawnCheNo.length === 0) break;
      extraCheNo += 1;
    }
    if (extraCheNo > 0) {
      initActivations.push({ name: "Chế Nỏ", seat: player.seat });
      recordAction(state, { type: "CHE_NO_EXTRA_DRAW", casterSeat: player.seat, skillActivations: [{ name: "Chế Nỏ", seat: player.seat }], description: `🎯 ${player.generalName} kích hoạt [Chế Nỏ], trên tay dưới 2 lá bài Đen nên rút bù ${extraCheNo} lá bài.` });
    }
  }
  const totalDrawn = skipDraw
    ? 0
    : drawCount + extraLevel2 + extraDaTrach + extraThaiBinh + extraDraw43to48 + extraLucDich + extraXungVuong + extraCheNo + (state.modeId === "campaign_1v1" && player.seat === 2 && player.elite === true ? 1 : 0);
  if (allowInteractivePrompts && !skipDraw && heroHasSkill(player, "XUNG_VUONG") && leastCards) {
    const eligible = state.players.some((candidate) => isLivingPlayer(candidate) && candidate.seat !== player.seat && ((candidate.hand || []).length + (candidate.equipments || []).length > 0));
    if (eligible) {
      state.xungVuongPending = { ownerSeat: player.seat, targets: [] };
      state.phase = "AWAIT_XUNG_VUONG_TARGET";
      state.waitingTargetSeat = player.seat;
      state.waitingReactionType = "XUNG_VUONG_TARGET";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      recordAction(state, { type: "XUNG_VUONG_TARGET_PROMPT", casterSeat: player.seat, skillActivations: [{ name: "Xưng Vương", seat: player.seat }], description: `👑 ${player.generalName} kích hoạt [Xưng Vương], chọn tối đa 2 người yêu cầu bỏ 1 lá.` });
      return { interrupted: true, extraThaiBinh, totalDrawn, turnStartActivations: initActivations };
    }
  }
  return { interrupted: false, extraThaiBinh, totalDrawn, turnStartActivations: initActivations };
}

function continueLienChau(state) {
  const activeCard = state.activeCard || {};
  const nextTarget = activeCard.lienChauTargets?.shift();
  if (!nextTarget) return false;
  const caster = state.players.find((player) => player.seat === activeCard.casterSeat);
  if (!caster || !isLivingPlayer(state.players.find((player) => player.seat === nextTarget))) return continueLienChau(state);
  const slash = { id: activeCard.cardId, name: activeCard.cardName, subType: activeCard.subType, category: activeCard.category, suit: activeCard.suit, dienHongBonus: activeCard.dienHongBonus, waterWeaponResolved:activeCard.waterWeaponResolved, waterWeaponConvert:activeCard.waterWeaponConvert };
  startSlashResolution(state, slash, caster.seat, nextTarget, { countsTowardTurnSlashLimit: false, discardSlash: false, inheritedActiveCard: { lienChauTargets: activeCard.lienChauTargets, isVanKiep: activeCard.isVanKiep, oaiNhuocTrigger: activeCard.oaiNhuocTrigger === true }, actionType: activeCard.isVanKiep ? "VAN_KIEP_SLASH" : "LIEN_CHAU_SLASH", description: activeCard.isVanKiep ? `⚔️ ${caster.generalName} dùng [Vạn Kiếp] Trảm tiếp mục tiêu thứ hai!` : `🏹 ${caster.generalName} dùng [Liên Châu] Trảm tiếp mục tiêu thứ hai!` });
  return true;
}

function continueLienChauAfterSkippedSlash(state, slashCard, casterSeat, options) {
  const remainingTargets = options.inheritedActiveCard?.lienChauTargets;
  if (!remainingTargets?.length) return false;
  state.activeCard = {
    ...options.inheritedActiveCard,
    cardId: slashCard.id,
    cardName: slashCard.name,
    name: slashCard.name,
    subType: slashCard.subType,
    category: slashCard.category,
    suit: slashCard.suit,
    casterSeat,
    isVanKiep: options.inheritedActiveCard?.isVanKiep
  };
  return continueLienChau(state);
}

/**
 * Chuyển sang lượt kế tiếp; mọi phán xét và rút bài đều do server tiếp tục điều phối.
 */
function advanceTurn(state) {
  const previousSeat = state.turnSeat;
  if (isLivingPlayer(state.players.find(p => p.seat === previousSeat))) recordSeatMatchStat(state, previousSeat, "turnsSurvived");
  const nextSeat = getNextAliveSeat(state, state.turnSeat);
  state.turnSeat = nextSeat;
  state.hoPhuTransfers = (state.hoPhuTransfers || []).filter((transfer) => transfer.ownerSeat !== nextSeat);
  state.turnTimer = 40;
  state.slashesUsedThisTurn = 0;
  state.turnDamageDealt = false;
  state.turnDamageDealtAmount = 0;
  state.isWineBuffActive = false;
  for (const player of state.players) {
    player.thuPhucCountThisTurn = 0;
    player.khoiBinhUsedThisTurn = false;
    player.noDinhFreeSlashUsedThisTurn = false;
    if (player.usedSkills) delete player.usedSkills.tanTrungCount;
  }
  triggerDuongBinh(state, previousSeat);
  s6170ExpireAtTurnStart(state, nextSeat);
  s7180ExpireAtTurnStart(state, nextSeat);
  for (const p of state.players) { if (p.s7180?.truyenNghe?.allySeat === previousSeat && p.s7180.truyenNghe.activeTurn) p.s7180.truyenNghe = null; if (p.seat === previousSeat && p.s7180) p.s7180.noSlashThisTurn = false; }
  const previousPlayer = state.players.find((player) => player.seat === previousSeat);
  if (previousPlayer) {
    previousPlayer.damageReceivedThisTurn = false;
    previousPlayer.isWineBuffActive = false;
    previousPlayer.wineUsedThisTurn = false;
    previousPlayer.extraSlashLimit = 0;
    previousPlayer.hoiHoShieldActive = heroHasSkill(previousPlayer, "HOI_HO") && !previousPlayer.usedSlashInOwnTurn;
    previousPlayer.usedSlashInOwnTurn = false;
    previousPlayer.oaiNhuocUsedThisTurn = false;
    previousPlayer.usedDismantleThisTurn = false;
    previousPlayer.usedSkills = {};
    if (previousPlayer.s91100) previousPlayer.s91100.hangPromptedThisTurn = false;
    if (previousPlayer.sucSoiTurnsRemaining > 0) previousPlayer.sucSoiTurnsRemaining--;
    if (previousPlayer.activeSkills && previousPlayer.activeSkills["Chế Nỏ"]) {
      delete previousPlayer.activeSkills["Chế Nỏ"];
      if (previousPlayer.hand) {
        previousPlayer.hand.forEach(c => {
          if (c.orig_name) {
            c.name = c.orig_name;
            c.subType = c.orig_subType;
            c.category = c.orig_category;
            c.desc = c.orig_desc;
            delete c.orig_name; delete c.orig_subType; delete c.orig_category; delete c.orig_desc;
          }
        });
      }
    }
  }
  state.anyDamageReceivedThisTurn = false;
  for (const player of state.players) {
    player.damageReceivedThisTurn = false;
    player.playPhaseDamageDealt = 0;
    if (player.usedSkills) delete player.usedSkills.ThangMocTurnResolved;
  }
  state.pendingAfterNearDeath = null;
  delete state.pendingPhongDuyen;
  if (state.drumReveal?.targetSeat === previousSeat) state.drumReveal = null;
  if (state.chinhThongReveal?.viewerSeat === previousSeat) state.chinhThongReveal = null;
  resetWaitingState(state);

  const nextPlayer = state.players.find((player) => player.seat === nextSeat);
  if (!nextPlayer || nextPlayer.hp <= 0) {
    checkGameOver(state);
    refreshLastDelta(state);
    return { success: true, state };
  }
  if (state.bossId && nextSeat <= previousSeat) for (const p of state.players) { p.drumUsed = false; p.relicArmorUsed = false; }
  beginBrawlTurn(state);
  nextPlayer.hoiHoShieldActive = false;
  nextPlayer.usedSlashInOwnTurn = false;
  nextPlayer.oaiNhuocUsedThisTurn = false;
  state.turnStart = {
    seat: nextSeat,
    judgementCards: [...(nextPlayer.judgements || [])]
      .filter((card) => card.subType !== CARD_SUBTYPES.BAI_COC_BACH_DANG)
      .sort((left, right) => {
      const priority = {
        [CARD_SUBTYPES.DAI_HONG_THUY]: 0,
        [CARD_SUBTYPES.SUPPLY_SHORTAGE]: 1,
        [CARD_SUBTYPES.ACEDIA]: 2
      };
      return (priority[left.subType] ?? 99) - (priority[right.subType] ?? 99);
      }),
    judgementIndex: 0,
    skipDraw: false,
    skipPlay: false,
    drawCount: nextSeat === 4 && state.bossId === "TO_DINH" ? 3 : nextSeat === 4 && state.bossId === "THOAT_HOAN" && bossPhaseTwo(state) ? 4 : state.mutatorId === "VAN_TIEN" ? 3 : 2,
    chinhThongResolved: false,
    anDanResolved: false,
    dungNuocResolved: false,
    daiVietResolved: false,
    cuongKyResolved: false,
    cuongKyExtraDraw: 0
  };
  const _duHangPrompt = s91100ExpireAtTurnStart(state, nextSeat);
  if (_duHangPrompt) return _duHangPrompt;
  // Quét từng lá phán xét theo thứ tự ưu tiên; mỗi lá được gỡ khỏi judgements khi phán xét xong
  return continueTurnStart(state);
}

/**
 * Kiểm tra xem trận đấu đã ngã ngũ chưa (1 trong 2 đội bị hạ gục hết)
 * Lưu ý: Người đang trong Hấp Hối (hp=0 nhưng chưa tử trận) không được tính là đã chết
 */
function finishMatch(state, winningRole, winningTeamId, winnerLabel, winningSeats) {
  state.status = "FINISHED";
  state.winningRole = winningRole;
  state.rewardDisconnectedSeats = state.players.filter(p => p.isDisconnected).map(p => p.seat);
  for (const p of state.players) state.matchStatsBySeat[p.seat].wonByRole = winningRole && winningSeats.includes(p.seat) ? winningRole : "";
  state.winningTeamId = winningTeamId;
  state.result = {
    matchId: state.matchId || state.roomId,
    winningRole, winningTeamId, winnerLabel, winningSeats,
    statsBySeat: buildPublicMatchStats(state),
    finishedAt: Date.now(),
  };
  state.waitingTargetSeat = 0;
  state.waitingTimer = 0;
  state.turnTimer = 0;
  recordAction(state, {
    type: "GAME_OVER", winningRole, winningTeamId, winningTeam: winnerLabel,
    description: `🏆 <b>TRẬN ĐẤU KẾT THÚC!</b> ${winnerLabel} chiến thắng!`,
  });
}

export function getMatchResult(state, requestingSeat) {
  if (state?.status !== "FINISHED" || !state.result) return null;
  const player = state.players.find((p) => p.seat === Number(requestingSeat));
  if (!player) return null;
  const isWinner = state.result.winningSeats.includes(player.seat);
  if (state.modeId === "campaign_1v1") return { ...state.result, isWinner, silver: 0, exp: isWinner?20:12, lootEligible: !player.abandoned, masteryXP: isWinner?35:15, lootDrops: [] };
  const modeRewardFactor = state.modeId === "dynasty_5" ? 1.5 : state.modeId === "dynasty_8" ? 2 : 1;
  const allStats = Object.values(ensureMatchStatsBySeat(state));
  const own = ensureMatchStatsBySeat(state)[player.seat] || {};
  const contrib = st => (Number(st.damageDealt)||0) + (Number(st.healingDone)||0) + (Number(st.kills)||0)*2 + (Number(st.cardsPlayed)||0)*0.25;
  const avgContrib = allStats.length ? allStats.reduce((a,st)=>a+contrib(st),0)/allStats.length : 0;
  const maxTurns = Math.max(1, ...allStats.map(st=>Number(st.turnsSurvived)||0));
  const afk = (Number(own.cardsPlayed)||0) < 2 && (Number(own.damageDealt)||0) < 1;
  const participationFactor = modeRewardFactor === 1 ? 1 : afk ? 0.2
    : 0.4 + 0.6 * Math.min(1, 0.4 * Math.min(1,(Number(own.turnsSurvived)||0)/maxTurns) + 0.6 * Math.min(1.2, avgContrib ? contrib(own)/avgContrib : 0));
  const rewardFactor = modeRewardFactor * participationFactor;
  const silver = Math.ceil((isWinner ? 150 : 75) * rewardFactor);
  const exp = Math.ceil((isWinner ? 20 : 12) * rewardFactor);
  const statsBySeat = buildPublicMatchStats(state);
  const ownStats = ensureMatchStatsBySeat(state)[player.seat];
  const bossEligible = !state.rewardDisconnectedSeats?.includes(player.seat) && (ownStats.cardsPlayed >= 2 || ownStats.damageDealt >= 1 || ownStats.turnsSurvived >= 2);
  return {
    ...state.result,
    heroId: player.heroId,
    ...(state.modeId === "boss_coop" && state.bossId && player.seat !== bossSeatOf(state) ? {bossId:state.bossId, bossPoints:!bossEligible ? 0 : isWinner ? 50 : 10} : {}),
    rewardStats: { ...ensureMatchStatsBySeat(state)[String(player.seat)], roleDamage: undefined, wonByRole: undefined },
    statsBySeat,
    isWinner,
    silver,
    exp,
    ...buildMatchRewards({ matchId: state.result.matchId, seat: player.seat, modeId: state.modeId,
      stats: ensureMatchStatsBySeat(state)[String(player.seat)], bounty: player.bounty, isWinner,
      isAlive: isLivingPlayer(player), isDisconnected: state.rewardDisconnectedSeats?.includes(player.seat) ?? (player.isDisconnected === true),
      isMvp: statsBySeat[player.seat]?.isMvp, finishedAt: state.result.finishedAt, rewardFactor }),
    modeRewardFactor, participationFactor: Math.round(participationFactor*100)/100, contributionScore: Math.round(contrib(own)*10)/10,
  };
}

function checkGameOver(state) {
  if (state.status === "FINISHED" || state.baoQuocQueue?.length || state.baoQuocPending) return;
  // Nếu đang trong pha Hấp Hối, chưa kết thúc được
  if (state.players.some((player) => player.hp <= 0 && player.isAlive !== false)) return;

  const modeRules = getModeRulesForState(state);
  if (modeRules.victory === "DYNASTY_ROLES") {
    const king = state.players.find((player) => player.role === "KING");
    const living = state.players.filter(isLivingPlayer);
    const livingKing = !!king && isLivingPlayer(king);
    const livingRebels = living.filter((player) => player.role === "REBEL");
    const livingSpy = living.filter((player) => player.role === "SPY");
    const outcome = !livingKing
      ? (livingSpy.length === 1 && living.filter((player) => player.role !== "SPY").length === 0 ? "SPY" : "REBELS")
      : (livingRebels.length === 0 && livingSpy.length === 0 ? "KING" : "")
    if (outcome) {
      const winningRoles = outcome === "KING" ? ["KING", "LOYALIST"] : [outcome === "REBELS" ? "REBEL" : "SPY"];
      const winnerLabel = outcome === "KING" ? "VUA và Trung Thần" : (outcome === "REBELS" ? "Phản Tặc" : "Nội Gián");
      finishMatch(state, outcome, "", winnerLabel, state.players.filter((p) => winningRoles.includes(p.role)).map((p) => p.seat));
    }
    return;
  }
  const aliveTeams = new Map();
  for (const player of state.players) {
    if (!isLivingPlayer(player)) continue;
    const teamId = player.teamId || modeRules.teamForSeat(player.seat);
    if (!aliveTeams.has(teamId)) aliveTeams.set(teamId, player);
  }

  if (aliveTeams.size <= 1) {
    const [winningTeamId, winner] = aliveTeams.entries().next().value || ["", null];
    const winningTeam = modeRules.victory === "LAST_PLAYER_STANDING"
      ? (winner?.generalName || "Không có người sống sót")
      : (modeRules.teamLabel(winningTeamId) || "Không có đội chiến thắng");
    const winningSeats = state.players.filter((p) => (p.teamId || modeRules.teamForSeat(p.seat)) === winningTeamId).map((p) => p.seat);
    finishMatch(state, "", winningTeamId, winningTeam, winningSeats);
  }
}

function shouldFastForwardAiBattle(state) {
  if (!state || state.status === "FINISHED") return false;
  if (state.fastForwardAiRequested === true) return true;
  if (state.modeId === "campaign_1v1") return false;
  const allInitialPlayersAI = state.players.length > 0 && state.players.every((player) => isAiPlayerSlot(player));
  return allInitialPlayersAI;
}

export function isAiPlayerSlot(player) {
  if (!player) return false;
  if (player.isAI === true || player.isAiTakeover === true || player.isDisconnected === true) return true;
  const uid = String(player.userId || "").toLowerCase().trim();
  if (uid.startsWith("bot_") || uid.startsWith("ai_") || uid === "empty" || uid === "") return true;
  const name = String(player.userName || "").toLowerCase().trim();
  if (name.startsWith("ai ") || name.includes("(máy)") || name.includes("(bot)")) return true;
  return false;
}

function fastForwardAiBattle(state) {
  let changed = false;
  let consecutiveStalls = 0;
  for (let step = 0; step < 2000 && state.status !== "FINISHED"; step++) {
    const beforeVersion = state.version || 0;
    if (resumeOrphanedNearDeath(state)) {
      changed = true;
      consecutiveStalls = 0;
      state.timerStartAt = Date.now();
      continue;
    }
    if (state.phase === "AWAIT_JUDGEMENT") {
      applyPendingJudgement(state);
    } else if (state.waitingTargetSeat > 0) {
      const waiting = state.players.find((player) => player.seat === state.waitingTargetSeat);
      const result = waiting ? handleAIReaction(state, waiting.seat) : null;
      if (!result || result.error) {
        executeFallbackReactionForSeat(state, state.waitingTargetSeat, waiting);
      }
    } else if (state.phase === "DISCARD") {
      const current = state.players.find((player) => player.seat === state.turnSeat);
      const discardCount = Math.max(0, (current?.hand?.length || 0) - getHandLimit(current));
      handleDiscardCards(state, state.turnSeat, (current?.hand || []).slice(0, discardCount).map((card) => card.id));
    } else if (state.phase === "PLAY") {
      const current = state.players.find((player) => player.seat === state.turnSeat);
      if (!current || !isLivingPlayer(current)) {
        advanceTurn(state);
      } else {
        const result = handleAIStep(state, current.seat);
        if (!result || result.error) handleEndTurn(state, current.seat);
      }
    } else {
      if (state.turnSeat > 0) {
        advanceTurn(state);
      } else {
        break;
      }
    }
    checkGameOver(state);
    const stepChanged = (state.version || 0) !== beforeVersion || state.status === "FINISHED";
    changed = changed || stepChanged;
    if (!stepChanged) {
      consecutiveStalls++;
      if (consecutiveStalls >= 3) {
        if (state.waitingTargetSeat > 0) {
          const waiting = state.players.find((player) => player.seat === state.waitingTargetSeat);
          executeFallbackReactionForSeat(state, state.waitingTargetSeat, waiting);
        } else {
          advanceTurn(state);
        }
      }
      if (consecutiveStalls >= 8) {
        checkGameOver(state);
        break;
      }
    } else {
      consecutiveStalls = 0;
    }
    state.timerStartAt = Date.now();
  }
  return { changed, important: changed };
}

/**
 * Trọng tài AI tự động chọn lá bài tối ưu nhất để đánh hoặc kết thúc lượt
 */
export function handleAIStep(state, aiSeat) {
  if (state.status === "FINISHED") return { error: "Trận đấu đã kết thúc" };
  aiSeat = Number(aiSeat);
  const ai = state.players.find((p) => p.seat === aiSeat);
  if (!isLivingPlayer(ai)) return { error: "Người chơi không hợp lệ" };
  if (state.turnSeat !== aiSeat) return { error: "Không phải lượt của AI này" };
  if (state.phase !== "PLAY") return { error: "AI đang chờ phản ứng" };
  ai.usedSkills ||= {};
  const tienPhongEnemies = state.players.filter((p) => isLivingPlayer(p)
    && !aiKnownTeammates(state, aiSeat, aiSeat, p.seat));
  if (heroHasSkill(ai, "TIEN_PHONG") && !ai.tienPhongUsed
    && ((ai.hp <= 2 && !(ai.hand || []).some(isPeach))
      || (ai.hand || []).filter(isSlash).length >= 2
      || ((Number(ai.turnsTaken) || 0) >= 3 && tienPhongEnemies.some((p) => p.hp <= 2)))) {
    return handleUseSkill(state, aiSeat, "Tiên Phong", 0);
  }
  // Bound exchange/setup cycles without changing the rules for human players.
  ai.usedSkills.aiDecisionCount = (ai.usedSkills.aiDecisionCount || 0) + 1;
  if (!ai.usedSkills.aiChuaSkillDone) {
    ai.usedSkills.aiChuaSkillDone = true;
    const enemy = state.players.filter((x) => isLivingPlayer(x) && x.seat !== aiSeat && !areTeammatesInState(state, aiSeat, x.seat))
      .sort((a, b) => a.hp - b.hp)[0];
    const trySkill = (name, tgt, cardId = null, extra = null) => {
      const preview = structuredClone({ ...state, actionHistory: [] });
      const trial = handleUseSkill(preview, aiSeat, name, tgt, cardId, extra);
      if (trial && !trial.error) return handleUseSkill(state, aiSeat, name, tgt, cardId, extra);
      return null;
    };
    let aiRes = null;
    if (heroHasSkill(ai, "CHAN_LUONG") && enemy) aiRes = trySkill("Chặn Lương", enemy.seat);
    if (!aiRes && heroHasSkill(ai, "TAM_TICH") && ai.hand.length >= 3) aiRes = trySkill("Tam Tích", 0);
    if (!aiRes && heroHasSkill(ai, "DEM_MO") && ai.chua1?.cong && ai.hand.length >= 3) aiRes = trySkill("Đêm Mở", 0);
    if (!aiRes && heroHasSkill(ai, "MO_DAT") && (ai.chua1?.bai?.length || 0) < 3 && ai.hand.length >= 4) aiRes = trySkill("Mở Đất", 0);
    if (aiRes && !aiRes.error) return aiRes;
  }
  if (ai.usedSkills.aiDecisionCount > 64) return handleEndTurn(state, aiSeat);
  const living = state.players.filter(isLivingPlayer);
  const enemies = living.filter((p) => !aiKnownTeammates(state, aiSeat, aiSeat, p.seat))
    .sort((a, b) => aiTargetScore(state, ai, b) - aiTargetScore(state, ai, a));
  const asSlash = (card) => canUseCardAsSlash(ai, card) && !isSlash(card)
    ? { ...card, category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL } : card;
  const plans = buildAiTurnPlans(state, ai, {
    friends: living.filter((p) => aiKnownTeammates(state, aiSeat, aiSeat, p.seat)), enemies,
    distance: (a, b) => getDistance(state, a.seat, b.seat),
    inRange: (a, b) => hasWeaponRange(state, a.seat, b.seat) && !isDaTrachSlashBlocked(b, { subType: CARD_SUBTYPES.ATTACK_NORMAL }),
    slashAllowed: hasEquippedZhuge(ai) || isSucSoiActive(ai)
      || state.slashesUsedThisTurn < getBaseMaxSlashes(state, ai),
    canSlashWith: (card) => canUseCardAsSlash(ai, card),
    targetScore: (target, purpose) => aiTargetScore(state, ai, target, purpose),
    validTarget: (card, target) => !validateTarget(state, aiSeat, target.seat, bossSlash(state, brawlSlash(state, asSlash(card), aiSeat), aiSeat)),
  });
  const apply = (board, plan) => plan.kind === "card"
    ? handlePlayCard(board, aiSeat, plan.cardId, plan.targetSeat, plan.extra)
    : handleUseSkill(board, aiSeat, plan.kind, plan.targetSeat, plan.cardId, plan.extra);
  const boardSignature = (board) => JSON.stringify([
    board.phase, board.turnSeat, board.waitingTargetSeat, board.status,
    board._deck?.length, board._discard?.length, board.actionHistory?.length,
    board.players.map((p) => [p.hp, p.hand?.map((c) => c.id + ":" + c.name), p.equipments?.map((c) => c.id),
      p.judgements?.map((c) => c.id), p.activeSkills, p.usedSkills]),
  ]);
  for (const plan of plans.slice(0, 64)) {
    // Some legal checks have side effects in card/skill handlers. Validate on
    // an isolated board so a rejected choice cannot spend a card or end a turn.
    const preview = structuredClone({ ...state, actionHistory: [] });
    const before = boardSignature(preview);
    const trial = apply(preview, plan);
    if (!trial || trial.error || trial.blocked) continue;
    // Handler skill bị động/mặc định có thể trả success mà không đổi bàn cờ;
    // bỏ qua để AI không lặp vô hạn cùng một plan.
    if (boardSignature(preview) === before) continue;
    const result = apply(state, plan);
    if (result && !result.error) {
      if (plan.kind === "Cơ Biến") ai.usedSkills.coBienCount = (ai.usedSkills.coBienCount || 0) + 1;
      return result;
    }
  }
  return handleEndTurn(state, aiSeat);
}

/**
 * AI tự động phản ứng khi bị nhắm tới (Đỡ, Trảm, Bỏ qua)
 */
export function handleAIReaction(state, aiSeat) {
  return withCamLac(state, () => handleAIReactionWithSkills(state, aiSeat));
}

function handleAIReactionWithSkills(state, aiSeat) {
  if (state.status === "FINISHED") return { error: "Trận đấu đã kết thúc" };
  aiSeat = Number(aiSeat);
  const ai = state.players.find(x => x.seat === aiSeat);
  if (!ai || (ai.hp <= 0 && !(state.phase === "AWAIT_TARGET_CARD" && state.targetCardSelection?.effectType === "BAO_QUOC") && !["AWAIT_NEAR_DEATH", "AWAIT_UAT_KHI_TARGET", "AWAIT_HICH_NGHIA_REVIVE"].includes(state.phase))) return { error: "Người chơi không hợp lệ" };

  const friends = state.players.filter((p) => isLivingPlayer(p) && aiKnownTeammates(state, aiSeat, aiSeat, p.seat));
  const allies = friends.filter((p) => p.seat !== aiSeat).sort((a, b) => (a.hp * 2 + a.hand.length) - (b.hp * 2 + b.hand.length));
  const enemies = state.players.filter((p) => isLivingPlayer(p) && !aiKnownTeammates(state, aiSeat, aiSeat, p.seat));
  const cheapest = (cards) => [...(cards || [])].sort((a, b) => aiCardKeepValue(ai, a, state) - aiCardKeepValue(ai, b, state));

  if (state.phase === "AWAIT_SKILL_8190" && state.waitingTargetSeat === aiSeat) {
    return s8190AiRespond(state, aiSeat);
  }
  if (state.phase === "AWAIT_UAT_KHI_PRESELECT" && state.waitingTargetSeat === aiSeat) {
    return resolveUatKhiPreselect(state, aiSeat, lowestHpAllySeat(state, aiSeat), true);
  }
  if (state.phase === "AWAIT_UAT_KHI" && state.waitingTargetSeat === aiSeat) {
    const target = [...friends].sort((a, b) => a.hand.length - b.hand.length || a.hp - b.hp)[0];
    return handleUseSkill(state, aiSeat, "Uất Khí", target?.seat || 0);
  }
  if (state.phase === "AWAIT_KHOI_BINH" && state.waitingTargetSeat === aiSeat) {
    const sourceSeat = state.khoiBinhQueue?.[0]?.sourceSeat;
    return handleRespondAction(state, aiSeat, true, null); // final38: địch gây sát thương không còn được rút bài
  }
  if (state.phase === "AWAIT_HUYNH_TRUONG" && state.waitingTargetSeat === aiSeat) {
    const ally = allies[0];
    const cost = cheapest(ai.hand).find((card) => !isPeach(card) && aiCardKeepValue(ai, card, state) < 62) || null;
    return ally && cost ? handleRespondAction(state, aiSeat, true, cost.id, null, null, ally.seat)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_AN_TICH" && state.waitingTargetSeat === aiSeat) {
    const cost = cheapest(ai.hand).find((card) => !isPeach(card)
      && !(isDodge(card) && ai.hand.filter(isDodge).length <= 1)
      && aiCardKeepValue(ai, card, state) < 62) || null;
    return cost
      ? handleRespondAction(state, aiSeat, true, cost.id)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_DAI_VIET_COLOR" && state.waitingTargetSeat === aiSeat) {
    const colors = ["RED", "ORANGE", "BLUE", "BLACK"];
    colors.sort((left, right) => (ai.hand || []).filter((card) => cardColor(card.suit) === right).length - (ai.hand || []).filter((card) => cardColor(card.suit) === left).length);
    return handleRespondAction(state, aiSeat, true, colors[0]);
  }

  if (state.phase === "AWAIT_THU_PHAP_DISCARD" && state.waitingTargetSeat === aiSeat) {
    if (!ai.isAI && !ai.isAiTakeover && !ai.isDisconnected) {
      return { error: "Chờ người chơi tự bỏ bài theo Thủ Pháp" };
    }
    const card = cheapest(ai.hand)[0];
    return card
      ? handleDiscardCards(state, aiSeat, [card.id])
      : handleEndTurn(state, aiSeat);
  }

  if (state.phase === "AWAIT_PHU_TRAN_DISCARD" && state.waitingTargetSeat === aiSeat) {
    if (!ai.isAI && !ai.isAiTakeover && !ai.isDisconnected) {
      return { error: "Chờ người chơi tự bỏ bài theo Phù Trấn" };
    }
    const card = cheapest(ai.hand)[0];
    return card
      ? handleDiscardCards(state, aiSeat, [card.id])
      : { error: "Không còn lá để bỏ theo Phù Trấn" };
  }

  if (state.phase === "AWAIT_KHUYEN_NONG" && state.waitingTargetSeat === aiSeat) {
    return handleRespondAction(state, aiSeat, true, null);
  }

  if (state.phase === "AWAIT_CAN_GIAN" && state.waitingTargetSeat === aiSeat) {
    if (!ai.isAI && !ai.isAiTakeover && !ai.isDisconnected) {
      return handleRespondAction(state, aiSeat, false, null);
    }
    const pending = state.pendingCanGian;
    const isAllyOrSelf = pending && aiKnownTeammates(state, aiSeat, pending.targetSeat, aiSeat);
    const targetPlayer = state.players.find((player) => player.seat === pending?.targetSeat);
    const cost = isAllyOrSelf ? cheapest(ai.hand).find((card) => cardColor(card.suit) === "RED"
      && (!isPeach(card) || (targetPlayer?.hp || 99) <= 1)) : null;
    return cost
      ? handleRespondAction(state, aiSeat, true, cost.id)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_CHUYEN_CHE_RESPOND" && state.waitingTargetSeat === aiSeat) {
    const choice = findReactionSlashChoice(ai, null);
    return choice
      ? handleRespondAction(state, aiSeat, true, choice.card.id)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_BON_PHAN" && state.waitingTargetSeat === aiSeat) {
    const giftCard = cheapest(ai.hand || []).find((card) => !isPeach(card) && aiCardKeepValue(ai, card, state) < 62)
      || [...(ai.equipments || [])].sort((a, b) => aiEquipmentValue(ai, a) - aiEquipmentValue(ai, b))[0];
    const target = allies[0];
    return giftCard && target
      ? handleRespondAction(state, aiSeat, true, giftCard.id, null, null, target.seat)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_THANG_MOC" && state.waitingTargetSeat === aiSeat) {
    if (!ai.isAI && !ai.isAiTakeover && !ai.isDisconnected) {
      return { error: "Chờ người chơi phản hồi Thang Mộc" };
    }
    const available = getAvailableThangMocScrolls(state, aiSeat);
    const preferred = [CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_SUBTYPES.ACEDIA, CARD_SUBTYPES.BAI_COC_BACH_DANG]
      .map((subType) => available.find((c) => c.subType === subType)).find(Boolean);
    return preferred
      ? handleRespondAction(state, aiSeat, true, preferred.subType)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_TRAN_TIEN" && state.waitingTargetSeat === aiSeat) {
    const chooseHeal = ai.hp <= 2;
    return handleRespondAction(state, aiSeat, chooseHeal, chooseHeal ? "HEAL_1" : "DRAW_2");
  }

  if (state.phase === "AWAIT_UAT_KHI_TARGET" && state.waitingTargetSeat === aiSeat) {
    const pending = state.uatKhiPending;
    const livingAllies = state.players.filter(
      (p) => isLivingPlayer(p) && p.seat !== aiSeat && aiKnownTeammates(state, aiSeat, aiSeat, p.seat) && !pending?.targets?.includes(p.seat)
    );
    if (livingAllies.length > 0) {
      livingAllies.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp) || (a.hand?.length || 0) - (b.hand?.length || 0));
      const needed = Math.min(livingAllies.length, (pending?.maxTargets || 2) - (pending?.targets?.length || 0));
      const targetSeats = livingAllies.slice(0, needed).map((a) => a.seat).join(",");
      const result = handleRespondAction(state, aiSeat, true, targetSeats);
      return !result.error && state.phase === "AWAIT_UAT_KHI_TARGET"
        ? handleRespondAction(state, aiSeat, false, null) : result;
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_CHINH_THONG_TARGET" && state.waitingTargetSeat === aiSeat) {
    const target = [...enemies].sort((a, b) => b.hand.length - a.hand.length)[0];
    return target ? handleUseSkill(state, aiSeat, "Chính Thống", target.seat) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_CHINH_THONG_GIVE" && state.waitingTargetSeat === aiSeat) {
    const firstCard = cheapest(ai.hand)[0];
    const owner = state.chinhThongSelection?.ownerSeat;
    return firstCard && (friends.some((p) => p.seat === owner) || aiCardKeepValue(ai, firstCard, state) < 45)
      ? handleRespondAction(state, aiSeat, true, firstCard.id) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_KHOAN_HOA" && state.waitingTargetSeat === aiSeat) {
    const selected = state.khoanHoaTargets || [];
    const ally = state.players.find((player) => player.seat !== aiSeat && isLivingPlayer(player) && !selected.includes(player.seat) && aiKnownTeammates(state, aiSeat, aiSeat, player.seat));
    return ally ? handleUseSkill(state, aiSeat, "Khoan Hòa", ally.seat) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_AN_DAN_DUEL" && state.waitingTargetSeat === aiSeat) {
    const target = selectBestAiTarget(state, ai, enemies);
    return target ? handleRespondAction(state, aiSeat, true, String(target.seat)) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_XUNG_VUONG_TARGET" && state.waitingTargetSeat === aiSeat) {
    const pending = state.xungVuongPending;
    const target = selectBestAiTarget(state, ai, enemies.filter((p) => !pending?.targets?.includes(p.seat) && p.hand.length + p.equipments.length > 0), "disrupt");
    return target ? handleRespondAction(state, aiSeat, true, String(target.seat)) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_DOAN_MENH" && state.waitingTargetSeat === aiSeat) {
    const pending = state.pendingDoanMenh;
    const targetSeat = Number(pending?.targetSeat) || 0;
    const target = state.players.find((p) => p.seat === targetSeat);
    const damage = Number(pending?.damage) || 0;
    const accepts = aiKnownTeammates(state, aiSeat, aiSeat, targetSeat)
      && (target?.hp || 0) <= damage && ai.hp > damage;
    return handleRespondAction(state, aiSeat, accepts, null);
  }

  if (state.phase === "AWAIT_NGHIA_TU" && state.waitingTargetSeat === aiSeat) {
    const targetSeat = Number(state.pendingNghiaTu?.targetSeat) || 0;
    const costs = cheapest(ai.hand).filter((card) => !isPeach(card) && aiCardKeepValue(ai, card, state) < 68).slice(0, 1);
    const target = state.players.find((p) => p.seat === targetSeat);
    return aiKnownTeammates(state, aiSeat, aiSeat, targetSeat) && costs.length === 1 && (ai.hp >= 2 || target?.role === "KING")
      ? handleRespondAction(state, aiSeat, true, null, null, costs.map((card) => card.id))
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_OAI_NHUOC" && state.waitingTargetSeat === aiSeat) {
    const caster = state.players.find((player) => player.seat === state.activeCard?.casterSeat);
    const dodge = cheapest(ai.hand).find((card) => canUseCardAsDodgeAgainstSlash(ai, card, caster, state.activeCard, state));
    const cost = cheapest(ai.hand).find((card) => card !== dodge);
    const damage = Number(state.activeCard?.damage) || 1;
    const worth = ai.hp <= damage || ai.hp <= 2 || (cost && aiCardKeepValue(ai, cost, state) < 34);
    return dodge && cost && worth
      ? handleRespondAction(state, aiSeat, true, null, null, [cost.id, dodge.id])
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_AN_DAN" && state.waitingTargetSeat === aiSeat) {
    const useful = buildAnDanOptions(state).some((option) => {
      const [, from, , to] = option.token.split("|");
      return friends.some((p) => p.seat === Number(from)) && enemies.some((p) => p.seat === Number(to));
    });
    return handleRespondAction(state, aiSeat, useful, null);
  }

  if (state.phase === "AWAIT_DA_TRACH_DISCARD" && state.waitingTargetSeat === aiSeat) {
    const cost = ai.hand.length === 1 ? ai.hand[0] : null;
    return handleRespondAction(state, aiSeat, !!cost && !isPeach(cost), cost?.id || null);
  }

  if (state.phase === "AWAIT_HOA_DAN" && state.waitingTargetSeat === aiSeat) {
    const hoaDanCosts = state.players
      .filter((player) => isLivingPlayer(player) && aiKnownTeammates(state, aiSeat, aiSeat, player.seat))
      .flatMap((player) => (player.equipments || []).map((equipment) => aiEquipmentValue(player, equipment)));
    const cheapestHoaDanCost = hoaDanCosts.length ? Math.min(...hoaDanCosts) : Infinity;
    const hoaDanWorthIt = ai.hp < ai.maxHp && (cheapestHoaDanCost <= 42 || (ai.hp <= 2 && cheapestHoaDanCost <= 55));
    return handleRespondAction(state, aiSeat, hoaDanWorthIt, null);
  }

  if (state.phase === "AWAIT_DUNG_NUOC" && state.waitingTargetSeat === aiSeat) {
    const hasHeartDiscard = state._discard.some((card) => card.suit === "Đỏ");
    return handleRespondAction(state, aiSeat, ai.hp < ai.maxHp && (ai.hp <= 2 || hasHeartDiscard), null);
  }

  if (state.phase === "AWAIT_THU_MUC" && state.waitingTargetSeat === aiSeat) {
    const damage = Number(state.activeCard?.damage) || 1;
    const cost = cheapest(ai.hand).find((card) => ["RED", "ORANGE"].includes(cardColor(card.suit))
      && (!isPeach(card) || ai.hp <= damage));
    return cost && (ai.hp <= damage || ai.hp <= 2 || aiCardKeepValue(ai, cost, state) < 42)
      ? handleRespondAction(state, aiSeat, true, cost.id)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_HAN_LAM" && state.waitingTargetSeat === aiSeat) {
    const revealed = state._deck?.at(-1);
    const threshold = ai.hp <= 1 || allies.some((ally) => ally.hp <= 1) ? 48 : ai.hand.length <= 1 ? 24 : 34;
    return handleRespondAction(state, aiSeat, !revealed || aiCardKeepValue(ai, revealed, state) >= threshold, null);
  }

  if (state.phase === "AWAIT_VAN_SACH" && state.waitingTargetSeat === aiSeat) {
    if (!ai.hand?.length) return handleRespondAction(state, aiSeat, false, null);
    const discard = cheapest(ai.hand)[0];
    const lastScroll = state.pendingVanSach?.lastScroll?.card || ai.usedSkills?.VanSachLastScroll?.card;
    const lastTarget = state.pendingVanSach?.lastScroll?.targetSeat || ai.usedSkills?.VanSachLastScroll?.targetSeat || 0;
    const beneficial = lastScroll && [CARD_SUBTYPES.EX_NIHILO].includes(lastScroll.subType) || (lastScroll.subType === CARD_SUBTYPES.IRON_CHAIN && lastScroll.recast === true);
    const replayHarmful = [CARD_SUBTYPES.ARROW_RAIN, CARD_SUBTYPES.BARBARIAN_INVASION, CARD_SUBTYPES.HARVEST, CARD_SUBTYPES.MO_YEN_TIEC].includes(lastScroll?.subType)
      && allies.some((ally) => ally.hp <= 1);
    if (lastScroll && !replayHarmful && aiCardKeepValue(ai, discard, state) < 68
      && (beneficial || enemies.some((p) => p.seat === lastTarget))) {
      const preview = structuredClone({ ...state, actionHistory: [] });
      const trial = handleRespondAction(preview, aiSeat, true, discard.id, "RECAST", null, lastTarget, { choice: "RECAST", recast: true });
      if (trial && !trial.error) return handleRespondAction(state, aiSeat, true, discard.id, "RECAST", null, lastTarget, { choice: "RECAST", recast: true });
    }
    return aiCardKeepValue(ai, discard, state) < 62
      ? handleRespondAction(state, aiSeat, true, discard.id, "DRAW", null, 0, { choice: "DRAW" }) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_HICH_NGHIA_REVIVE" && state.waitingTargetSeat === aiSeat) {
    return handleRespondAction(state, aiSeat, true, null);
  }

  if (state.phase === "AWAIT_TRUNG_KIEN" && state.waitingTargetSeat === aiSeat) {
    const victimSeat = Number(state.pendingNearDeath?.targetSeat) || 0;
    const victim = state.players.find((p) => p.seat === victimSeat);
    const canSurvive = ai.hp > 1 || ai.hand.some((c) => isPeach(c) || isWine(c));
    return handleRespondAction(state, aiSeat, aiKnownTeammates(state, aiSeat, aiSeat, victimSeat) && (canSurvive || victim?.role === "KING"), null);
  }

  if (state.phase === "AWAIT_TRU_QUAN" && state.waitingTargetSeat === aiSeat) {
    return handleRespondAction(state, aiSeat, ai.hp >= 2, null);
  }

  if (state.phase === "AWAIT_COT_KINH_TARGET" && state.waitingTargetSeat === aiSeat) {
    const enemies = state.players.filter(p => !aiKnownTeammates(state, aiSeat, aiSeat, p.seat) && isLivingPlayer(p));
    const targetWithHand = selectBestAiTarget(state, ai, enemies.filter((enemy) => (enemy.hand || []).length > 0), "disrupt")
      || selectBestAiTarget(state, ai, enemies, "disrupt");
    if (targetWithHand) {
      return handleRespondAction(state, aiSeat, true, String(targetWithHand.seat));
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_NGHICH_Y" && state.waitingTargetSeat === aiSeat) {
    const active = state.activeCard || {};
    const slashCaster = active.casterSeat || state.turnSeat;
    const enemiesInRange = state.players.filter((p) =>
      isLivingPlayer(p) && p.seat !== aiSeat && p.seat !== slashCaster &&
      !aiKnownTeammates(state, aiSeat, aiSeat, p.seat) && hasWeaponRange(state, aiSeat, p.seat)
      && !isDaTrachSlashBlocked(p, { subType: CARD_SUBTYPES.ATTACK_NORMAL })
    );
    const hand = ai.hand || [];
    const incomingDamage = Number(active.damage) || 1;
    const costCard = cheapest(hand).find((card) => aiCardKeepValue(ai, card, state) < 68
      && (!isPeach(card) || ai.hp <= incomingDamage)) || null;

    if (enemiesInRange.length > 0 && costCard) {
      const target = selectBestAiTarget(state, ai, enemiesInRange, "attack");
      return handleUseSkill(state, aiSeat, "Nghịch Ý", target?.seat || 0, costCard.id);
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_WATER_WEAPON" && state.waitingTargetSeat === aiSeat) {
    return handleRespondAction(state, aiSeat, true, null);
  }

  if (state.phase === "AWAIT_CAN_VE" && state.waitingTargetSeat === aiSeat) {
    const active = state.activeCard || {};
    const originalTargetSeat = active.canVeOriginalTargetSeat || active.targetSeat;
    const casterSeat = active.casterSeat || 0;
    const caster = state.players.find((p) => p.seat === casterSeat);
    const isAlly = aiKnownTeammates(state, aiSeat, aiSeat, originalTargetSeat);
    const casterIsAlly = casterSeat > 0 && aiKnownTeammates(state, aiSeat, aiSeat, casterSeat);
    const originalTarget = state.players.find((p) => p.seat === originalTargetSeat);
    const slashShape = { subType: active.subType, suit: active.suit };
    const hasThuanThien = Boolean(active.ignoreArmor || getEquippedWeapon(caster, "Thuận Thiên"));
    const armorBlocks = !hasThuanThien && (
      Boolean(firstEquipmentHook(ai, "blockSlash", { slash: slashShape }))
      || (active.damageElement === "NORMAL" && (ai.equipments || []).some((e) => e.subType === CARD_SUBTYPES.ARMOR && e.name?.includes("Giáp Đồng")))
    );
    const hasDodge = (ai.hand || []).some((c) => canUseCardAsDodge(ai, c)) || (ai.anTichCards || []).length > 0;
    const shouldGuard = !casterIsAlly && (isAlly
      ? (armorBlocks || hasDodge || ai.hp > 1 || (originalTarget && originalTarget.hp <= 1))
      : (armorBlocks || hasDodge));
    return handleRespondAction(state, aiSeat, shouldGuard, null);
  }

  if (state.phase === "AWAIT_SLASH_DEFENSE" && state.waitingTargetSeat === aiSeat) {
    const caster = state.players.find((player) => player.seat === state.activeCard?.casterSeat);
    const hasThuanThien = !!getEquippedWeapon(caster, "Thuận Thiên") || Boolean(state.activeCard?.ignoreArmor);
    const hasKhienMay = !hasThuanThien && !!getEquippedKhienMay(ai);
    const alreadyFailed = state.activeCard?.khienMayFailedSeats?.includes(aiSeat);
    if (hasKhienMay && !alreadyFailed) {
      return handleRespondAction(state, aiSeat, true, "KHIEN_MAY");
    }
    const dodge = cheapest(ai.hand).find(c => canUseCardAsDodgeAgainstSlash(ai, c, caster, state.activeCard, state));
    if ((ai.anTichCards || []).length > 0) {
      return handleRespondAction(state, aiSeat, true, "AN_TICH");
    } else if (dodge) {
      return handleRespondAction(state, aiSeat, true, dodge.id);
    } else if (false) {
      return handleRespondAction(state, aiSeat, true, "AN_TICH");
    } else if (heroHasSkill(ai, "TRAN_THU") && (ai.equipments || []).length > 0) {
      return handleRespondAction(state, aiSeat, true, ai.equipments[0].id);
    } else {
      return handleRespondAction(state, aiSeat, false, null);
    }
  }

  if (state.phase === "AWAIT_THU_PHUC" && state.waitingTargetSeat === aiSeat) {
    const enemies = state.players.filter(p => isLivingPlayer(p) && p.seat !== aiSeat && p.hp >= ai.hp && (p.hand || []).length > 0 && !aiKnownTeammates(state, aiSeat, aiSeat, p.seat));
    const target = selectBestAiTarget(state, ai, enemies, "disrupt");
    return target
      ? handleRespondAction(state, aiSeat, true, String(target.seat), null, null, target.seat)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_PHO_TA" && state.waitingTargetSeat === aiSeat) {
    const ally = allies[0];
    return ally
      ? handleRespondAction(state, aiSeat, true, String(ally.seat), null, null, ally.seat)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_THAN_CHINH_LE_HOAN" && state.waitingTargetSeat === aiSeat) {
    const card = cheapest(ai.hand)[0];
    if (card) {
      return handleRespondAction(state, aiSeat, true, card.id);
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_NHIEP_CHINH" && state.waitingTargetSeat === aiSeat) {
    const highestCard = [...(ai.hand || [])].sort((a, b) => (b.rank || 0) - (a.rank || 0))[0];
    const enemies = state.players.filter(p => isLivingPlayer(p) && p.seat !== aiSeat && !aiKnownTeammates(state, aiSeat, aiSeat, p.seat) && (p.hand || []).length > 0);
    const opponent = selectBestAiTarget(state, ai, enemies, "attack");
    const damagedAlly = [...friends].filter((p) => p.hp < p.maxHp).sort((a, b) => a.hp - b.hp)[0];
    if (highestCard && opponent && damagedAlly && Number(highestCard.rank) >= (damagedAlly.hp <= 1 ? 5 : 8)) {
      return handleRespondAction(state, aiSeat, true, highestCard.id, null, null, opponent.seat, {
        duelTargetSeat: opponent.seat,
        healTargetSeat: damagedAlly.seat
      });
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_TRAO_BAO_EQUIP" && state.waitingTargetSeat === aiSeat) {
    const incoming = state.pendingTraoBao?.card;
    const existing = ai.equipments?.find((e) => e.subType === incoming?.subType);
    return handleRespondAction(state, aiSeat, !existing || aiEquipmentValue(ai, incoming) > aiEquipmentValue(ai, existing), null);
  }

  if (state.phase === "AWAIT_MUU_DINH_CHOICE" && state.waitingTargetSeat === aiSeat) {
    const cards = state.pendingMuuDinh?.cards || [];
    const ally = [...friends].sort((a, b) => a.hand.length - b.hand.length || a.hp - b.hp)[0] || ai;
    const bestCard = [...cards].sort((a, b) => aiCardKeepValue(ally, b, state) - aiCardKeepValue(ally, a, state))[0];
    return handleRespondAction(state, aiSeat, true, bestCard ? bestCard.id : null, null, null, ally.seat);
  }

  if (state.phase === "AWAIT_PHONG_DUYEN" && state.waitingTargetSeat === aiSeat) {
    const revealed = state.pendingPhongDuyen?.cards || [];
    const pickedIds = pickPhongDuyenDistinctColorIds(state, ai, revealed);
    if (pickedIds.length > 0) {
      return handleRespondAction(state, aiSeat, true, pickedIds[0], null, pickedIds);
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_NHIEP_CHINH_DUEL_OPPONENT" && state.waitingTargetSeat === aiSeat) {
    const card = [...(ai.hand || [])].sort((a, b) => (b.rank || 0) - (a.rank || 0))[0] || (ai.hand || [])[0];
    return handleRespondAction(state, aiSeat, true, card ? card.id : null);
  }

  if (state.phase === "AWAIT_NHIEP_CHINH_HEAL" && state.waitingTargetSeat === aiSeat) {
    const ally = [...friends].filter((p) => p.hp < p.maxHp).sort((a, b) => a.hp - b.hp)[0];
    return handleRespondAction(state, aiSeat, true, null, null, null, ally ? ally.seat : aiSeat);
  }

  if (state.phase === "AWAIT_NAM_QUOC_SON_HA" && state.waitingTargetSeat === aiSeat) {
    return handleRespondAction(state, aiSeat, true, friends.map((p) => p.seat).join(","));
  }

  if (state.phase === "AWAIT_BORROW_SWORD" && state.waitingTargetSeat === aiSeat) {
    const forcedTargetSeat = Number(state.activeCard?.forcedTargetSeat) || 0;
    const forcedTarget = state.players.find((player) => player.seat === forcedTargetSeat);
    const weapon = ai.equipments?.find((equipment) => equipment.id === state.activeCard?.weaponId);
    const canSlashForced = forcedTarget && !isDaTrachSlashBlocked(forcedTarget, { subType: CARD_SUBTYPES.ATTACK_NORMAL });
    const slash = cheapest(ai.hand).find((card) => isSlash(card)
      && weapon && forcedTargetSeat > 0 && canSlashForced && !aiKnownTeammates(state, aiSeat, aiSeat, forcedTargetSeat)
      && hasWeaponRange(state, aiSeat, forcedTargetSeat));
    return slash
      ? handleRespondAction(state, aiSeat, true, slash.id)
      : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_DAN_CAU" && state.waitingTargetSeat === aiSeat) {
    const forcedTargetSeat = Number(state.activeCard?.forcedTargetSeat) || 0;
    const forcedTarget = state.players.find((player) => player.seat === forcedTargetSeat);
    const canSlashForced = forcedTarget && isLivingPlayer(forcedTarget) && !isDaTrachSlashBlocked(forcedTarget, { subType: CARD_SUBTYPES.ATTACK_NORMAL });
    const isTargetAlly = forcedTarget && aiKnownTeammates(state, aiSeat, aiSeat, forcedTargetSeat);
    const slashChoice = findReactionSlashChoice(ai, null);

    if (slashChoice && canSlashForced && !isTargetAlly) {
      return handleRespondAction(state, aiSeat, true, slashChoice.card.id);
    } else {
      return handleRespondAction(state, aiSeat, false, null);
    }
  }

  if (state.phase === "AWAIT_AOE" && state.waitingTargetSeat === aiSeat) {
    const reqType = state.waitingReactionType;
    const isArrow = reqType === "DODGE" || state.activeCard?.reqType === "DODGE";
    const hasKhienMay = !!getEquippedKhienMay(ai);
    const alreadyFailed = state.activeCard?.khienMayFailedSeats?.includes(aiSeat);
    if (isArrow && !state.activeCard?.bossWave && hasKhienMay && !alreadyFailed) {
      return handleRespondAction(state, aiSeat, true, "KHIEN_MAY");
    }
    let matchingCard = null;
    if (reqType === "DODGE") matchingCard = cheapest(ai.hand).find(c => canUseCardAsDodge(ai, c) || (state.activeCard?.bossWave && c.category === CARD_CATEGORIES.EQUIPMENT));
    else if (reqType === "SLASH") {
      matchingCard = cheapest(ai.hand).find(c => canUseCardAsSlash(ai, c));
      if (!matchingCard && heroHasSkill(ai, "SON_CHIEN")) {
        matchingCard = (ai.equipments || []).find(c => c.category === CARD_CATEGORIES.EQUIPMENT) || null;
      }
    }

    const preserveDodge = isArrow && ai.hp >= 4 && matchingCard && isDodge(matchingCard)
      && ai.hand.filter(isDodge).length === 1 && enemies.length >= 2;
    if (matchingCard && !preserveDodge) {
      return handleRespondAction(state, aiSeat, true, matchingCard.id);
    } else {
      return handleRespondAction(state, aiSeat, false, null);
    }
  }

  if (state.phase === "AWAIT_DUEL" && state.waitingTargetSeat === aiSeat) {
    let slash = cheapest(ai.hand).find(c => canUseCardAsSlash(ai, c));
    if (!slash && heroHasSkill(ai, "SON_CHIEN")) {
      slash = (ai.equipments || []).find(c => c.category === CARD_CATEGORIES.EQUIPMENT) || null;
    }
    const opponentSeat = state.duelCasterSeat === aiSeat ? state.duelTargetSeat : state.duelCasterSeat;
    const opponent = state.players.find((player) => player.seat === opponentSeat);
    const preserveSlash = ai.hp >= 3 && ai.hand.filter(isSlash).length === 1
      && (opponent?.hand?.length || 0) >= 4 && (opponent?.hp || 0) > 1;
    if (slash && !preserveSlash) {
      return handleRespondAction(state, aiSeat, true, slash.id);
    } else {
      return handleRespondAction(state, aiSeat, false, null);
    }
  }

  if (state.phase === "AWAIT_NAM_SON_FOLLOW_UP" && state.waitingTargetSeat === aiSeat) {
    const slash = ai.hand.find(c => isSlash(c));
    if (slash) {
      return handleRespondAction(state, aiSeat, true, slash.id);
    } else {
      return handleRespondAction(state, aiSeat, false, null);
    }
  }

  if (state.phase === "AWAIT_NEAR_DEATH" && state.waitingTargetSeat === aiSeat) {
    const isSelf = (aiSeat === state.nearDeathVictimSeat);
    const victim = state.players.find((player) => player.seat === state.nearDeathVictimSeat);
    if (!isSelf && victim && !aiKnownTeammates(state, aiSeat, aiSeat, victim.seat)) {
      return handleRespondAction(state, aiSeat, false, null);
    }
    const peach = ai.hand.find(c => isPeach(c));
    const wine = isSelf ? (
      ai.hand.find(c => isWine(c)) ||
      (heroHasSkill(ai, "TRAC_LAC") && ai.hp <= 2 ? ai.hand.find(c => cardColor(c.suit) === "BLACK") : null)
    ) : null;
    const saveCard = peach || wine;

    if (saveCard) {
      return handleRespondAction(state, aiSeat, true, saveCard.id);
    } else if (isSelf && heroHasSkill(ai, "THIEN_TAM") && ai.hand.length >= 2) {
      return handleRespondAction(state, aiSeat, true, "THIEN_TAM", null, cheapest(ai.hand).slice(0, 2).map(card => card.id));
    } else {
      return handleRespondAction(state, aiSeat, false, null);
    }
  }

  if (state.phase === "AWAIT_NULLIFY" && state.waitingTargetSeat === aiSeat) {
    const chain = state.nullifyChain;
    const flawless = ai.hand.find(c => c.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE || (c.name && c.name.includes("Diệu Kế")));
    if (flawless && chain) {
      const caster = state.players.find(x => x.seat === chain.casterSeat);
      const target = state.players.find((p) => p.seat === chain.targetSeat) || caster;
      const beneficial = [CARD_SUBTYPES.EX_NIHILO, CARD_SUBTYPES.HARVEST, CARD_SUBTYPES.MO_YEN_TIEC,
        CARD_SUBTYPES.HICH_TUONG_SI, CARD_SUBTYPES.KHO_NHUC_KE].includes(chain.rootCard?.subType);
      let helpsTeam = target && (beneficial === aiKnownTeammates(state, aiSeat, aiSeat, target.seat));
      if ([CARD_SUBTYPES.SNATCH, CARD_SUBTYPES.DISMANTLE].includes(chain.rootCard?.subType)
        && target?.judgements?.length && aiKnownTeammates(state, aiSeat, aiSeat, target.seat)
        && aiKnownTeammates(state, aiSeat, aiSeat, caster?.seat)) helpsTeam = true;
      const rootType = chain.rootCard?.subType;
      const highImpact = [CARD_SUBTYPES.ARROW_RAIN, CARD_SUBTYPES.BARBARIAN_INVASION, CARD_SUBTYPES.DUEL,
        CARD_SUBTYPES.ACEDIA, CARD_SUBTYPES.SUPPLY_SHORTAGE, CARD_SUBTYPES.BAI_COC_BACH_DANG,
        CARD_SUBTYPES.EX_NIHILO, CARD_SUBTYPES.SNATCH, CARD_SUBTYPES.DISMANTLE].includes(rootType)
        || target?.hp <= 1 || allies.some((ally) => ally.hp <= 1);
      const shouldNullify = target && highImpact && (chain.isCanceled ? helpsTeam : !helpsTeam);
      if (shouldNullify) {
        return handleRespondAction(state, aiSeat, true, flawless.id);
      }
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_SONG_CUNG_FOLLOW_UP" && state.waitingTargetSeat === aiSeat) {
    const target = state.players.find((p) => p.seat === state.activeCard?.targetSeat);
    const costs = cheapest([...ai.hand, ...(ai.equipments || [])].filter((card) => card.id !== state.activeCard?.songCungCardId));
    if (target && !aiKnownTeammates(state, aiSeat, aiSeat, target.seat) && costs.length >= 2
      && (target.hp <= 1 || costs.slice(0, 2).reduce((sum, c) => sum + aiCardKeepValue(ai, c, state), 0) < 75)) {
      return handleRespondAction(state, aiSeat, true, null, null, costs.slice(0, 2).map((card) => card.id));
    }
    return handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_TARGET_CARD" && state.waitingTargetSeat === aiSeat) {
    const selection = state.targetCardSelection;
    const optionValue = (option) => {
      if (selection.effectType === "HICH_TUONG") {
        if (option.zone === "CHOICE") return 0;
        if (!aiKnownTeammates(state, aiSeat, aiSeat, state.hichTuongPending.casterSeat)) return -1;
        return aiSeat === state.hichTuongPending.casterSeat || option.card.subType !== CARD_SUBTYPES.ATTACK_NORMAL ? 1 : -1;
      }
      if (selection.effectType === "DONG_HOA") return option.zone === "CHOICE" ? -100 : -aiCardKeepValue(ai, option.card, state);
      if (selection.effectType === "THAI_BINH_EQUIP") {
        if (!option.card) return 0;
        const old = ai.equipments.find(e => e.subType === option.card.subType);
        return aiEquipmentValue(ai, option.card) - (old ? aiEquipmentValue(ai, old) : 0);
      }
      if (selection.effectType === "TRUC_THUYEN") {
        if (!option.card) return 0;
        return aiKnownTeammates(state, aiSeat, aiSeat, selection.targetSeat) ? -1 : aiEquipmentValue(ai, option.card) + 1;
      }
      if (selection.effectType === "HOI_NGHI") return option.zone === "CHOICE" ? 0 : aiKnownTeammates(state, aiSeat, aiSeat, option.targetSeat) ? 1 : -1;
      if (selection.effectType === "BON_TOC_RETURN") return -aiCardKeepValue(ai, option.card, state);
      if (selection.effectType === "BON_TOC") return aiCardKeepValue(ai, option.card, state) - (isPeach(option.card) ? 100 : 0);
      if (selection.effectType === "BAO_QUOC") {
        const player = state.players.find(p => p.seat === option.targetSeat);
        const heal = state.baoQuocPending.ownerSeat !== state.baoQuocPending.victimSeat && player.hp < player.maxHp;
        const loss = player.hand.length + player.equipments.length * 2 - player.judgements.length - (heal ? 2 : 0);
        return aiKnownTeammates(state, aiSeat, aiSeat, player.seat) ? -loss : loss;
      }
      if (selection.effectType === "AN_DAN") {
        const [, from, , to] = option.token.split('|');
        return (aiKnownTeammates(state, aiSeat, aiSeat, Number(from)) ? 100 : -100)
          + (aiKnownTeammates(state, aiSeat, aiSeat, Number(to)) ? -100 : 100);
      }
      const owner = state.players.find((p) => p.seat === (option.ownerSeat || option.targetSeat || selection.targetSeat));
      const friendly = owner && aiKnownTeammates(state, aiSeat, aiSeat, owner.seat);
      const ownCost = owner?.seat === aiSeat && selection.operation === "DESTROY";
      const card = option.card || (ownCost && option.zone === "HAND" ? ai.hand[Number(option.token.split(':')[1])] : null);
      const value = option.zone === "EQUIPMENT" ? aiEquipmentValue(owner || ai, card, aiSeat, state) : card ? aiCardKeepValue(owner || ai, card, state) : 30;
      if (ownCost) return -value;
      if (option.zone === "JUDGEMENT") return friendly ? 200 : -100;
      return friendly ? -200 - value : value;
    };
    let chosenOption = [...(selection?.options || [])].sort((a, b) => optionValue(b) - optionValue(a))[0];
    if (selection?.effectType === "UU_THIEP" && (!chosenOption || optionValue(chosenOption) < 0)) {
      return handleRespondAction(state, aiSeat, false, null);
    }
    if (selection?.effectType === "DAI_VIET_COLOR") {
      const colors = ["RED", "ORANGE", "BLUE", "BLACK"];
      const colorValue = (color) => (ai.hand || []).filter((card) => cardColor(card.suit) === color)
        .reduce((sum, card) => sum + (isDodge(card) ? 0.1 : isPeach(card) && ai.hp === ai.maxHp ? 0.2 : 1), 0);
      colors.sort((left, right) => colorValue(right) - colorValue(left));
      chosenOption = selection.options?.find((option) => option.token === `DAI_VIET:${colors[0]}`) || chosenOption;
    }
    const token = chosenOption?.token || null;
    return handleRespondAction(state, aiSeat, true, null, token);
  }

  if (state.phase === "AWAIT_DOAN_DAO_CHOICE" && state.waitingTargetSeat === aiSeat) {
    const target = state.players.find((player) => player.seat === state.activeCard?.targetSeat);
    return handleRespondAction(state, aiSeat, !!(target?.equipments || []).length, null);
  }

  if (state.phase === "AWAIT_HICH_CASTER_DISCARD" && state.waitingTargetSeat === aiSeat) {
    const card = cheapest(ai.hand)[0];
    return card ? handleRespondAction(state, aiSeat, true, card.id) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_HICH_TARGET_DISCARD" && state.waitingTargetSeat === aiSeat) {
    const card = cheapest(ai.hand)[0];
    return card ? handleRespondAction(state, aiSeat, true, card.id) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_THUY_TRIEU_RUT_GIVE" && state.waitingTargetSeat === aiSeat) {
    const card = cheapest(ai.hand)[0];
    return card ? handleRespondAction(state, aiSeat, true, card.id) : { error: "Không còn lá để đưa cho Thủy Triều Rút" };
  }

  if (state.phase === "AWAIT_DRUM_CHOICE" && state.waitingTargetSeat === aiSeat) {
    const card = cheapest(ai.hand)[0];
    return card ? handleRespondAction(state, aiSeat, true, card.id) : handleRespondAction(state, aiSeat, false, null);
  }

  if (state.phase === "AWAIT_HARVEST" && state.waitingTargetSeat === aiSeat) {
    const pickedCard = [...(state.harvestPool || [])].sort((a, b) => aiCardKeepValue(ai, b, state) - aiCardKeepValue(ai, a, state))[0];
    return handleRespondAction(state, aiSeat, true, pickedCard ? pickedCard.id : null);
  }

  if (state.phase === "DISCARD" && state.waitingTargetSeat === aiSeat) {
    const excess = ai.hand.length - getHandLimit(ai);
    const ids = excess > 0 ? cheapest(ai.hand).slice(0, excess).map((card) => card.id) : [];
    return handleDiscardCards(state, aiSeat, ids);
  }

  if (state.phase === "AWAIT_SKILL_7180" && state.waitingTargetSeat === aiSeat) {
    const pending = state.pendingSkill7180;
    if (pending?.skill === "MAT_HIEU") {
      const mh = ai.s7180?.matHieu;
      const target = state.players.find((player) => player.seat === mh?.targetSeat);
      const color = mh?.card ? cardColor(mh.card.suit) : "";
      const targetIsAlly = target && aiKnownTeammates(state, aiSeat, aiSeat, target.seat);
      // Đen gây sát thương, Đỏ cho mục tiêu rút bài. Phát hiệu đúng phe;
      // nếu sai màu thì hoãn thay vì tặng bài cho địch/gây hại đồng minh.
      const fire = Boolean(mh && target && ((color === "BLACK" && !targetIsAlly)
        || (color === "RED" && targetIsAlly)));
      return handleRespondAction(state, aiSeat, fire, null);
    }
    if (pending?.skill === "DO_BAN") {
      const target = state.players.find((player) => player.seat === pending.targetSeat);
      const slashes = cheapest(ai.hand).filter(isSlash);
      const cost = cheapest(ai.hand).find((card) => !slashes.includes(card)
        && !isPeach(card) && aiCardKeepValue(ai, card, state) < 62);
      const worth = target && slashes.length && cost
        && (target.hp <= 1 || target.hand.length <= 1 || ai.hp >= 3);
      return worth
        ? handleRespondAction(state, aiSeat, true, `${slashes[0].id}|${cost.id}`)
        : handleRespondAction(state, aiSeat, false, null);
    }
    return handleRespondAction(state, aiSeat, true, null);
  }
  if (state.phase === "AWAIT_SKILL_6170" && state.waitingTargetSeat === aiSeat) {
    const pending = state.pendingSkill6170;
    const skill = pending?.skill;
    const damage = Number(pending?.slashCard?.damage || state.activeCard?.damage) || 1;
    const cheapestCost = (pred = () => true) => cheapest(ai.hand).find((card) => pred(card)
      && (!isPeach(card) || ai.hp <= damage) && aiCardKeepValue(ai, card, state) < 78);
    if (skill === "SAT_THAT_MARK") {
      const target = state.players.find((player) => player.seat === pending.targetSeat);
      // Skill đã cho xem bài: chọn lá vừa quý vừa dễ rời tay (Trảm/Cẩm Nang/
      // trang bị trùng), không chỉ lá quý nhất có thể bị giữ tới cuối trận.
      const chosen = [...(target?.hand || [])].sort((a, b) => {
        const leaveScore = (card) => aiCardKeepValue(target, card, state)
          + (isSlash(card) ? 22 : 0)
          + ([CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(card.category) ? 18 : 0)
          + (card.category === CARD_CATEGORIES.EQUIPMENT ? 14 : 0)
          - (isPeach(card) ? 18 : 0) - (isDodge(card) ? 8 : 0);
        return leaveScore(b) - leaveScore(a);
      })[0];
      return handleRespondAction(state, aiSeat, true, chosen?.id || null, null, null, null,
        chosen ? { choice: chosen.id } : null);
    }
    if (skill === "KHAC_BIA_COLLECT") {
      const collect = aiShouldCollectKhacBia(ai, pending.card, state);
      return handleRespondAction(state, aiSeat, collect, collect ? pending.card?.id : "DECLINE", null, null, null,
        { choice: collect ? pending.card?.id : "DECLINE" });
    }
    if (skill === "KHAC_BIA_USE") {
      const chosen = aiChooseRevealedCard(ai, ai.s6170?.khacBia || [], state);
      return handleRespondAction(state, aiSeat, true, chosen?.id || null, null, null, null,
        chosen ? { choice: chosen.id } : null);
    }
    if (skill === "CHIEU_DU_PENALTY") {
      const remaining = Math.max(1, Number(pending.remaining) || 2);
      const handCosts = cheapest(ai.hand).slice(0, remaining);
      const handCost = handCosts.reduce((sum, card) => sum + aiCardKeepValue(ai, card, state), 0);
      const equip = [...(ai.equipments || [])]
        .sort((a, b) => aiEquipmentValue(ai, a) - aiEquipmentValue(ai, b))[0];
      if (pending.first && equip && ai.hand.length >= 2 && aiEquipmentValue(ai, equip) < handCost * 0.72) {
        return handleRespondAction(state, aiSeat, true, `EQUIP:${equip.id}`, null, null, null,
          { choice: `EQUIP:${equip.id}` });
      }
      const chosen = handCosts[0] || equip;
      const choice = chosen ? (ai.hand.some((card) => card.id === chosen.id) ? `HAND:${chosen.id}` : `EQUIP:${chosen.id}`) : null;
      return handleRespondAction(state, aiSeat, Boolean(choice), choice, null, null, null,
        choice ? { choice } : null);
    }
    if (skill === "NGHIEM_HINH_CHOICE") {
      const target = state.players.find((player) => player.seat === pending.targetSeat);
      const kindOf = (card) => card.category === CARD_CATEGORIES.EQUIPMENT ? "EQUIPMENT"
        : [CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(card.category) ? "SCROLL" : "BASIC";
      const scores = {};
      for (const card of target?.hand || []) {
        const kind = kindOf(card);
        // Đỡ/Diệu Kế vẫn dùng được khi bị nhắm, nên không tính full giá trị.
        const value = isDodge(card) || card.subType === CARD_SUBTYPES.FLAWLESS_DEFENSE
          ? aiCardKeepValue(target, card, state) * 0.25 : aiCardKeepValue(target, card, state);
        scores[kind] = (scores[kind] || 0) + value;
      }
      const kind = (pending.kinds || []).sort((a, b) => (scores[b] || 0) - (scores[a] || 0))[0];
      return handleRespondAction(state, aiSeat, true, kind ? `SEAL_${kind}` : null, null, null, null,
        kind ? { choice: `SEAL_${kind}` } : null);
    }
    if (skill === "AI_LAO_CHOICE") {
      const goods = (pending.revealed || []).filter((card) =>
        [CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL, CARD_CATEGORIES.EQUIPMENT].includes(card.category));
      const chosen = aiChooseRevealedCard(ai, goods, state);
      return handleRespondAction(state, aiSeat, true, chosen?.id || null, null, null, null,
        chosen ? { choice: chosen.id } : null);
    }
    if (skill === "DU_HANG_OPEN") {
      const marks = ai.s91100?.hangMarks || 0;
      const handCosts = cheapest(ai.hand).slice(0, 2);
      const handCost = handCosts.reduce((sum, card) => sum + aiCardKeepValue(ai, card, state), 0);
      const equip = [...(ai.equipments || [])]
        .sort((a, b) => aiEquipmentValue(ai, a) - aiEquipmentValue(ai, b))[0];
      const equipCost = equip ? aiEquipmentValue(ai, equip) : Infinity;
      const open = marks >= 2 || Math.min(handCost, equipCost) < 58;
      const choice = equipCost < handCost ? "EQUIP" : "DISCARD2";
      return handleRespondAction(state, aiSeat, open, choice, null, null, null, { choice });
    }
    if (skill === "MAT_VU_PLACE") {
      const cost = cheapest(ai.hand).find((card) => !isPeach(card)
        && !(isDodge(card) && ai.hand.filter(isDodge).length <= 1)
        && aiCardKeepValue(ai, card, state) < 62);
      return handleRespondAction(state, aiSeat, Boolean(cost), cost?.id || null);
    }
    if (skill === "CAP_TAP") {
      const cost = cheapest(ai.hand).find((card) => !isSlash(card) && !isPeach(card)
        && aiCardKeepValue(ai, card, state) < 62);
      const slash = cheapest(ai.hand).find((card) => isSlash(card) && card.id !== cost?.id);
      const target = selectBestAiTarget(state, ai, enemies.filter((enemy) =>
        enemy.seat !== pending.firstTargetSeat && hasWeaponRange(state, aiSeat, enemy.seat)));
      const worth = cost && slash && target && (target.hp <= 1 || ai.hp >= 2);
      return worth
        ? handleRespondAction(state, aiSeat, true, cost.id, null, null, target.seat,
            { targetSeat: target.seat, capTapTargetSeat: target.seat })
        : handleRespondAction(state, aiSeat, false, null);
    }
    if (skill === "HONG_HOC") {
      const ally = state.players.find((player) => player.seat === pending.targetSeat);
      const cost = cheapestCost((card) => cardColor(card.suit) === "BLACK");
      const worth = cost && ally && (ally.hp <= damage || ai.hp > damage + 1
        || (ai.equipments || []).some((e) => e.subType === CARD_SUBTYPES.ARMOR));
      return handleRespondAction(state, aiSeat, Boolean(worth), cost?.id || null);
    }
    if (skill === "THUYET_KHACH") {
      const cost = cheapest(ai.hand).find((card) =>
        [CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(card.category)
        && aiScrollValue(ai, card, state) < 66);
      const worth = cost && (ai.hp <= damage || ai.hp <= 2 || damage >= 2);
      return handleRespondAction(state, aiSeat, Boolean(worth), cost?.id || null);
    }
    if (skill === "DOI_NAN" || skill === "DOI_NAN_SCROLL") {
      const cost = cheapestCost();
      const worth = cost && (ai.hp <= damage || ai.hp <= 2 || damage >= 2
        || aiCardKeepValue(ai, cost, state) < 34);
      return handleRespondAction(state, aiSeat, Boolean(worth), cost?.id || null);
    }
    if (skill === "DO_GIA") {
      const target = state.players.find((player) => player.seat === pending.targetSeat);
      const slash = cheapest(ai.hand).find(isSlash);
      const worth = slash && target && (target.hp <= 1 || ai.hand.filter(isSlash).length >= 2);
      return handleRespondAction(state, aiSeat, Boolean(worth), slash?.id || null);
    }
    if (skill === "DA_VU" || skill === "DA_VU_SCROLL") {
      const cost = cheapestCost();
      const equipCost = (ai.equipments || []).length
        ? Math.min(...ai.equipments.map((e) => aiEquipmentValue(ai, e))) : 0;
      const worth = cost && (ai.hp <= damage || (damage >= 2 && equipCost < 55));
      return handleRespondAction(state, aiSeat, Boolean(worth), cost?.id || null);
    }
    const accept = skill === "THIEN_BINH" || skill === "HAM_TU" || skill === "CHOICE_QUEUE" || skill === "DOI_NAN_PAY";
    return handleRespondAction(state, aiSeat, Boolean(accept), null);
  }
  return { error: "Không có phản ứng nào đang chờ AI này" };
}

/**
 * Nhịp đếm thời gian và tự động hành động trên Server (Authoritative Server Loop)
 * Chạy mỗi giây (1000ms) trên Server In-Memory
 */
export function executeFallbackReactionForSeat(state, waitingSeat, waitingPlayer) {
  if (state.phase === "AWAIT_SKILL_8190") {
    const res = s8190AiRespond(state, waitingSeat);
    if (res && !res.error) return res;
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_DAI_VIET_COLOR") {
    return handleAIReaction(state, waitingSeat);
  } else if (state.phase === "AWAIT_SKILL_7180" || state.phase === "AWAIT_SKILL_6170") {
    let res = handleAIReaction(state, waitingSeat);
    // Chiêu Dụ phạt bỏ từng lá: mặc định hết giờ phải trả đủ 2 lá trong
    // một lần fallback, không để tick lặp prompt.
    for (let i = 0; i < 2 && res && !res.error
      && state.phase === "AWAIT_SKILL_6170"
      && state.pendingSkill6170?.skill === "CHIEU_DU_PENALTY"
      && state.waitingTargetSeat === waitingSeat; i++) {
      res = handleAIReaction(state, waitingSeat);
    }
    return res && !res.error ? res : handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_SLASH_DEFENSE") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_BORROW_SWORD") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_NULLIFY") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_TARGET_CARD" && state.targetCardSelection?.effectType === "DAI_VIET_COLOR") {
    return handleAIReaction(state, waitingSeat);
  } else if (state.phase === "AWAIT_THU_PHAP_DISCARD") {
    const card = [...(waitingPlayer?.hand || [])]
      .sort((a, b) => aiCardKeepValue(waitingPlayer, a, state) - aiCardKeepValue(waitingPlayer, b, state))[0];
    return card ? handleDiscardCards(state, waitingSeat, [card.id]) : { error: "Không còn lá để bỏ theo Thủ Pháp" };
  } else if (state.phase === "AWAIT_PHU_TRAN_DISCARD") {
    const card = [...(waitingPlayer?.hand || [])]
      .sort((a, b) => aiCardKeepValue(waitingPlayer, a, state) - aiCardKeepValue(waitingPlayer, b, state))[0];
    return card ? handleDiscardCards(state, waitingSeat, [card.id]) : { error: "Không còn lá để bỏ theo Phù Trấn" };
  } else if (state.phase === "AWAIT_KHUYEN_NONG") {
    return handleAIReaction(state, waitingSeat);
  } else if (state.phase === "AWAIT_PHONG_DUYEN") {
    return handleAIReaction(state, waitingSeat);
  } else if (state.phase === "AWAIT_TARGET_CARD") {
    const selection = state.targetCardSelection;
    if (selection?.effectType === "VAN_SACH_KEEP") {
      const worst = [...(selection.options || [])].sort((a, b) => aiCardKeepValue(waitingPlayer, a.card, state) - aiCardKeepValue(waitingPlayer, b.card, state))[0];
      return worst ? handleRespondAction(state, waitingSeat, true, null, worst.token) : { error: "Không còn lá Văn Sách để chọn" };
    }
    if (selection?.effectType === "UU_THIEP") {
      return handleRespondAction(state, waitingSeat, false, null);
    }
    const aiRes = handleAIReaction(state, waitingSeat);
    if (aiRes && !aiRes.error) return aiRes;
    const token = selection?.options?.[0]?.token || null;
    const res = token ? handleRespondAction(state, waitingSeat, true, null, token) : null;
    if (!res || res.error) {
      resetTargetCardSelection(state);
    }
    return { success: true, state };
  } else if (state.phase === "AWAIT_DOAN_DAO_CHOICE") {
    return handleRespondAction(state, waitingSeat, true, null);
  } else if (state.phase === "AWAIT_HICH_CASTER_DISCARD" || state.phase === "AWAIT_HICH_TARGET_DISCARD"
    || state.phase === "AWAIT_DRUM_CHOICE") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_THUY_TRIEU_RUT_GIVE") {
    const card = [...(waitingPlayer?.hand || [])]
      .sort((a, b) => aiCardKeepValue(waitingPlayer, a, state) - aiCardKeepValue(waitingPlayer, b, state))[0];
    if (card) return handleRespondAction(state, waitingSeat, true, card.id);
    else {
      state.thuyTrieuRutSelection = null;
      resetWaitingState(state);
      return { success: true, state };
    }
  } else if (state.phase === "AWAIT_AOE") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_DUEL") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_HARVEST") {
    return handleRespondAction(state, waitingSeat, true, null);
  } else if (state.phase === "AWAIT_NEAR_DEATH") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_NAM_SON_FOLLOW_UP") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_WATER_WEAPON") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_SONG_CUNG_FOLLOW_UP") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_UAT_KHI") {
    return handleUseSkill(state, waitingSeat, "Uất Khí", 0);
  } else if (state.phase === "AWAIT_KHOI_BINH") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_HUYNH_TRUONG") {
    return handleUseSkill(state, waitingSeat, "Huynh Trưởng", 0);
  } else if (state.phase === "AWAIT_THU_MUC") {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "AWAIT_HICH_NGHIA_REVIVE") {
    return handleRespondAction(state, waitingSeat, true, null);
  } else if (["AWAIT_AN_TICH", "AWAIT_OAI_NHUOC", "AWAIT_CHUYEN_CHE_RESPOND", "AWAIT_BON_PHAN", "AWAIT_NAM_QUOC_SON_HA",
    "AWAIT_DAN_CAU", "AWAIT_AN_DAN", "AWAIT_AN_DAN_DUEL", "AWAIT_XUNG_VUONG_TARGET", "AWAIT_DA_TRACH_DISCARD", "AWAIT_HOA_DAN", "AWAIT_DUNG_NUOC", "AWAIT_HAN_LAM", "AWAIT_VAN_SACH", "AWAIT_CAN_GIAN", "AWAIT_THANG_MOC", "AWAIT_TRUNG_KIEN",
    "AWAIT_CHINH_THONG_TARGET", "AWAIT_CHINH_THONG_GIVE", "AWAIT_KHOAN_HOA", "AWAIT_NGHIA_TU", "AWAIT_DOAN_MENH",
    "AWAIT_TRU_QUAN", "AWAIT_COT_KINH_TARGET", "AWAIT_CAN_VE", "AWAIT_UAT_KHI_TARGET", "AWAIT_UAT_KHI_PRESELECT", "AWAIT_TRAN_TIEN",
    "AWAIT_THU_PHUC", "AWAIT_PHO_TA", "AWAIT_THAN_CHINH_LE_HOAN", "AWAIT_NHIEP_CHINH", "AWAIT_NHIEP_CHINH_DUEL_OPPONENT", "AWAIT_NHIEP_CHINH_HEAL", "AWAIT_TRAO_BAO_EQUIP", "AWAIT_MUU_DINH_CHOICE", "AWAIT_NGHICH_Y"].includes(state.phase)) {
    return handleRespondAction(state, waitingSeat, false, null);
  } else if (state.phase === "DISCARD") {
    const discardCount = Math.max(0, (waitingPlayer?.hand?.length || 0) - getHandLimit(waitingPlayer));
    const discardIds = [...(waitingPlayer?.hand || [])]
      .sort((a, b) => aiCardKeepValue(waitingPlayer, a, state) - aiCardKeepValue(waitingPlayer, b, state))
      .slice(0, discardCount).map((card) => card.id);
    return handleDiscardCards(state, waitingSeat, discardIds);
  }
  return { error: "Không có phản ứng dự phòng cho giai đoạn đang chờ" };
}

// Campaign exhaustion is HP loss, not damage: armor cannot prevent it.
// Resolve one queued loss at a time so resurrection/rescue prompts stay intact.
export function applyCampaignFatigue(state) {
  return withCamLac(state, () => applyCampaignFatigueWithSkills(state));
}

function applyCampaignFatigueWithSkills(state) {
  if (state.modeId !== "campaign_1v1" || state.status !== "PLAYING" || state.phase !== "PLAY") return;
  while (state.campaignFatigueSeats?.length && state.phase === "PLAY" && state.status === "PLAYING") {
    const seat = state.campaignFatigueSeats.shift();
    const target = state.players.find(p => p.seat === seat);
    if (!target || target.isAlive === false) continue;
    const cards = [];
    for (let i = 0; i < 2 && target.hand.length + target.equipments.length > 0; i++) {
      const index = Math.floor(Math.random() * (target.hand.length + target.equipments.length));
      const zone = index < target.hand.length ? target.hand : target.equipments;
      const card = zone.splice(zone === target.hand ? index : index - target.hand.length, 1)[0];
      discardCard(state, card);
      cards.push(cardSummary(card));
    }
    target.hp--;
    recordDamageFeedback(state, target.seat, 1);
    recordAction(state,{type:"CAMPAIGN_FATIGUE",casterSeat:seat,targetSeat:seat,discardedCount:cards.length,cards,
      description:`${target.generalName} · Liên Trảm: tự mất 1 máu và mất ngẫu nhiên ${cards.length} lá trên tay hoặc trang bị khi bắt đầu trận.`});
    triggerHichNghiaHpLoss(state,seat);
    if (target.hp > 0) continue;
    const loss = {targetSeat:seat,attackerSeat:0,finalDamage:1};
    if (state.phase !== "PLAY") {state.pendingAfterNearDeath={type:"TARGET_NEAR_DEATH",...loss};return;}
    if (startHichNghiaRevivePrompt(state,target,loss)) return;
    if (target.hp > 0) continue;
    if (enterNearDeathFlow(state,target,loss)) return;
    target.hp=0;
    state.campaignFatigueDeathSeat=seat;
    const summary=finalizePlayerDeath(state,target);
    recordAction(state,{type:"PLAYER_DIED",casterSeat:0,targetSeat:seat,description:target.generalName+" kiệt sức."+summary});
    checkGameOver(state);
  }
}

export function tickGameState(state, connectedSeats = null) {
  if (state?.modeId === "campaign_1v1") applyCampaignFatigue(state);
  return withCamLac(state, () => tickGameStateWithSkills(state, connectedSeats));
}

// Khôi phục luồng hấp hối bị mồ côi: người hp<=0 chưa tử trận nhưng pha đã
// về PLAY (prompt Khởi Binh/Huynh Trưởng/Hịch Nghĩa chen ngang rồi ghi đè pha,
// hoặc pendingAfterNearDeath TARGET_NEAR_DEATH không ai gọi resume vì
// pendingAfterUatKhi đã bị luồng Trảm chiếm). Không khôi phục thì
// checkGameOver bị chặn vĩnh viễn bởi người hp=0 còn isAlive và trận treo.
// Chỉ chạy khi pha PLAY (không prompt nào đang chờ) nên không chen ngang
// chuỗi prompt đang xử lý dở; prompt sát thương còn xếp hàng sẽ được
// resolveNearDeathResume mở tiếp sau khi xét cứu xong.
function resumeOrphanedNearDeath(state) {
  if (!state || state.status === "FINISHED" || state.phase !== "PLAY") return false;
  const finalizeOrphanDeath = (victim, attackerSeat) => {
    victim.hp = 0;
    state.deathKillerSeat = attackerSeat;
    const deathSummary = finalizePlayerDeath(state, victim);
    recordAction(state, {
      type: "PLAYER_DIED",
      casterSeat: attackerSeat,
      targetSeat: victim.seat,
      description: `☠️ Không ai cứu viện! <b>${victim.generalName}</b> đã tử trận!${deathSummary}`
    });
    triggerVanThang(state, attackerSeat, victim.seat);
    clearTrungTietVictim(state, victim.seat);
    if (triggerTranTien(state, attackerSeat, victim.seat)) return true;
    clearTrungTietVictim(state, victim.seat);
    checkGameOver(state);
    if (state.status !== "FINISHED") {
      if (triggerUatKhiDeath(state, victim.seat)) return true;
      resolveNearDeathResume(state);
    }
    return true;
  };
  const pending = state.pendingAfterNearDeath;
  if (pending?.type === "TARGET_NEAR_DEATH") {
    const victim = state.players.find((player) => player.seat === pending.targetSeat);
    if (!victim || victim.hp > 0 || victim.isAlive === false) {
      state.pendingAfterNearDeath = null;
    } else {
      state.pendingAfterNearDeath = null;
      if (enterNearDeathFlow(state, victim, pending)) return true;
      return finalizeOrphanDeath(victim, pending.attackerSeat);
    }
  }
  const markedSeat = Number(state.nearDeathVictimSeat) || 0;
  const victim = (markedSeat && state.players.find((player) => player.seat === markedSeat && player.hp <= 0 && player.isAlive !== false))
    || state.players.find((player) => player.hp <= 0 && player.isAlive !== false);
  if (!victim) {
    if (markedSeat) { state.nearDeathVictimSeat = 0; state.nearDeathAskerQueue = []; }
    return false;
  }
  const attackerSeat = victim.seat === markedSeat ? (Number(state.nearDeathAttackerSeat) || 0) : 0;
  if (startNearDeathRescue(state, victim, attackerSeat, 1)) return true;
  return finalizeOrphanDeath(victim, attackerSeat);
}

function tickGameStateWithSkills(state, connectedSeats = null) {
  if (!state || state.status === "FINISHED") return { changed: false, important: false };
  if (resumeOrphanedNearDeath(state)) {
    state.timerStartAt = Date.now();
    return { changed: true, important: true };
  }
  checkGameOver(state);
  if (state.status === "FINISHED") return { changed: true, important: true };
  if (shouldFastForwardAiBattle(state)) return fastForwardAiBattle(state);
  // Dạ Vũ có thể trả phase về PLAY trong lúc prompt Mã Yên 81-90 đang chờ;
  // khôi phục đúng phase để AI/người chơi còn trả lời được, tránh treo trận.
  if (state.phase === "PLAY" && state.waitingTargetSeat > 0 && state.pendingSkill8190) {
    state.phase = "AWAIT_SKILL_8190";
    state.waitingTargetSeat = Number(state.pendingSkill8190.ownerSeat) || state.waitingTargetSeat;
    state.waitingReactionType = state.pendingSkill8190.skill || state.waitingReactionType;
  }
  if (state.phase === "PLAY" && state.waitingTargetSeat > 0 && state.pendingSkill6170) {
    state.phase = "AWAIT_SKILL_6170";
    state.waitingTargetSeat = Number(state.pendingSkill6170.ownerSeat) || state.waitingTargetSeat;
    state.waitingReactionType = state.pendingSkill6170.skill || state.waitingReactionType;
  }
  // Cứu trận đã kẹt từ trước bản sửa: pha chờ Nghĩa Tử/Đoản Mệnh mà pending
  // đã bị xóa (sát thương đã áp xong) thì không ai phản ứng được nữa.
  if (state.pendingSkill8190 && state.phase === "PLAY") {
    state.phase = "AWAIT_SKILL_8190";
    state.waitingTargetSeat = Number(state.pendingSkill8190.ownerSeat) || state.waitingTargetSeat;
    state.waitingReactionType = state.pendingSkill8190.skill || "MA_YEN";
    state.timerStartAt = Date.now();
    return { changed: true, important: true };
  }
  if ((state.phase === "AWAIT_NGHIA_TU" && !state.pendingNghiaTu)
    || (state.phase === "AWAIT_DOAN_MENH" && !state.pendingDoanMenh)) {
    resetWaitingState(state);
    state.timerStartAt = Date.now();
    return { changed: true, important: true };
  }
  let changed = false;
  let important = false;
  const startingVersion = state.version || 0;

  if (!state.timerStartAt) {
      state.timerStartAt = Date.now();
      changed = true;
  }
  if (state.phase === "PLAY" && ((state.choiceQueue || []).length || (state.khacBiaOfferQueue || []).length || (state.chieuDuPenaltyQueue || []).length)) {
    if (maybeStartQueued6170Prompt(state)) {
      state.timerStartAt = Date.now();
      return { changed: true, important: true };
    }
  }
  const elapsedMs = Date.now() - state.timerStartAt;
  const elapsed = Math.floor(elapsedMs / 1000);
  const timerSeat = state.waitingTargetSeat > 0 ? state.waitingTargetSeat : state.turnSeat;
  const timerPlayer = state.players.find(p => p.seat === timerSeat);
  const timerLimit = (timerPlayer?.afkStreak || 0) >= 1 ? 15 : 40;
  const newTimer = Math.max(0, timerLimit - elapsed);

  // Giai đoạn chờ lật bài phán xét (AWAIT_JUDGEMENT)
  if (state.phase === "AWAIT_JUDGEMENT") {
    if (elapsedMs >= 1500) {
      applyPendingJudgement(state);
      important = true;
      state.timerStartAt = Date.now();
      return { changed: true, important };
    }
    return { changed, important };
  }

  if (state.waitingTargetSeat > 0) {
    if (state.waitingTimer !== newTimer) {
       state.waitingTimer = newTimer;
       changed = true;
       important = true; // Đồng bộ mỗi giây cho cả 4 người chơi
    }
    const waitingSeat = state.waitingTargetSeat;
    const waitingPlayer = state.players.find(p => p.seat === waitingSeat);



    if (elapsed >= ((waitingPlayer?.afkStreak || 0) >= 1 ? 15 : 40)) {
      if (waitingPlayer && !waitingPlayer.isAI) { waitingPlayer.afkStreak = (waitingPlayer.afkStreak || 0) + 1;
        if (waitingPlayer.afkStreak >= 2) { waitingPlayer.isAiTakeover = true; waitingPlayer.afkTakeover = true; } }
      // Hết giờ phản ứng: Cho AI phản ứng giúp người chơi (chống mất máu / tránh chết oan)
      recordAction(state, {
        type: "TIMEOUT_AI_REACTION",
        casterSeat: waitingSeat,
        description: `⏰ <b>${waitingPlayer ? waitingPlayer.generalName : 'Người chơi'}</b> hết 40s: AI tự động phản ứng hỗ trợ!`
      });
      const aiRes = (state.phase === "AWAIT_CAN_GIAN" && !waitingPlayer?.isAI)
        ? handleRespondAction(state, waitingSeat, false, null)
        : ((state.phase === "AWAIT_THANG_MOC" && !waitingPlayer?.isAI)
          ? handleRespondAction(state, waitingSeat, false, null)
          : handleAIReaction(state, waitingSeat));
      if (!aiRes || aiRes.error) {
        executeFallbackReactionForSeat(state, waitingSeat, waitingPlayer);
      }
      important = true;
      state.timerStartAt = Date.now();
      return { changed: true, important };
    }

    const isDisconnectedOrAway = waitingPlayer && (
      waitingPlayer.isDisconnected === true ||
      waitingPlayer.isAiTakeover === true ||
      (Array.isArray(connectedSeats) && !connectedSeats.map(Number).includes(Number(waitingSeat)))
    );
    const isAISlot = waitingPlayer && (waitingPlayer.isAI === true || isDisconnectedOrAway);
    const canAIReact = isAISlot
      && (waitingPlayer.hp > 0 || (state.phase === "AWAIT_TARGET_CARD" && state.targetCardSelection?.effectType === "BAO_QUOC") || ["AWAIT_NEAR_DEATH", "AWAIT_UAT_KHI_TARGET", "AWAIT_HICH_NGHIA_REVIVE"].includes(state.phase));
    if (canAIReact && elapsedMs >= AI_THINK_DELAY_MS && elapsed < 40) {
      const res = handleAIReaction(state, waitingSeat);
      const reaction = res && !res.error ? res : executeFallbackReactionForSeat(state, waitingSeat, waitingPlayer);
      if (reaction && !reaction.error) {
        important = true;
        state.timerStartAt = Date.now();
        return { changed: true, important };
      }
    }
  }
  else if (state.phase === "PLAY" && state.turnSeat > 0) {
    if (maybeStartQueued6170Prompt(state)) {
      return { changed: true, important: true };
    }
    if (state.turnTimer !== newTimer) {
       state.turnTimer = newTimer;
       changed = true;
       important = true; // Đồng bộ mỗi giây cho cả 4 người chơi
    }
    const turnPlayer = state.players.find(p => p.seat === state.turnSeat);

    const afkLimit = (turnPlayer?.afkStreak || 0) >= 1 ? 15 : 40;
    if (elapsed >= afkLimit) {
      if (turnPlayer && !turnPlayer.isAI) { turnPlayer.afkStreak = (turnPlayer.afkStreak || 0) + 1;
        if (turnPlayer.afkStreak >= 2) { turnPlayer.isAiTakeover = true; turnPlayer.afkTakeover = true; } }
      if (!turnPlayer || turnPlayer.hp <= 0) {
        advanceTurn(state);
      } else {
        // Hết 40s ra bài: AI hành động giúp người chơi
        recordAction(state, {
          type: "TIMEOUT_AI_ASSIST",
          casterSeat: state.turnSeat,
          description: `⏰ <b>${turnPlayer.generalName}</b> hết 40s: AI tự động ra bài hỗ trợ!`
        });
        const res = handleAIStep(state, state.turnSeat);
        if (!res || res.error) {
          handleEndTurn(state, state.turnSeat);
        }
      }
      important = true;
      state.timerStartAt = Date.now();
      return { changed: true, important };
    }

    const isDisconnectedTurn = turnPlayer && (
      turnPlayer.isDisconnected === true ||
      turnPlayer.isAiTakeover === true ||
      (Array.isArray(connectedSeats) && !connectedSeats.map(Number).includes(Number(state.turnSeat)))
    );
    const isAITurn = turnPlayer && (turnPlayer.isAI || isDisconnectedTurn);
    if ((!turnPlayer || !isLivingPlayer(turnPlayer)) && elapsedMs >= AI_THINK_DELAY_MS) {
      advanceTurn(state);
      return { changed: true, important: true };
    }
    if (isAITurn && turnPlayer.hp > 0 && elapsedMs >= AI_THINK_DELAY_MS && elapsed < 40) {
      const res = handleAIStep(state, state.turnSeat);
      if (res && res.error) {
        console.log("[AI STEP ERROR]", res.error, state.turnSeat);
        handleEndTurn(state, state.turnSeat);
      }
      important = true;
      state.timerStartAt = Date.now();
      return { changed: true, important };
    }
  }

  if (state.version !== startingVersion) {
    important = true;
  }

  return { changed, important };
}

export function fastForwardMatchForDeadPlayer(state, requesterSeat, connectedSeats = null) {
  const requester = state?.players?.find((player) => player.seat === Number(requesterSeat));
  if (!requester || requester.isAlive !== false || state.phase === "AWAIT_NEAR_DEATH") return { error: "Chỉ người đã tử trận mới được tua nhanh" };
  if (state.status === "FINISHED") return { success: true, changed: false };
  const isAiSlot = (player) => {
    if (player.isAI === true || player.abandoned === true || player.isAiTakeover === true) return true;
    const uid = String(player.userId || "").toLowerCase().trim();
    if (uid.startsWith("bot_") || uid.startsWith("ai_") || uid === "empty" || uid === "") return true;
    // Người rớt mạng trong ân hạn 120s: không tua, không chốt trận thay họ.
    if (player.isDisconnected && player.disconnectedAt && Date.now() - player.disconnectedAt > 120000) return true;
    return false;
  };
  const living = state.players.filter((player) => player.isAlive !== false);
  if (living.length === 0 || !living.every(isAiSlot)) {
    return { error: "Chỉ tua nhanh khi những người còn sống đều là AI" };
  }
  state.fastForwardAiRequested = true;
  const result = fastForwardAiBattle(state);
  return { success: true, changed: result.changed || result.important, fastForwarded: true };
}

/**
 * Format GameState an toàn để gửi về client (ẩn bài của đối thủ nếu cần hoặc gửi công khai 4 tay)
 */
function sanitizeTargetCardSelection(selection, requestingSeat) {
  const viewerSeat = Number(requestingSeat);
  if (!selection || selection.chooserSeat !== viewerSeat) return null;
  return {
    chooserSeat: selection.chooserSeat,
    ownerSeat: selection.ownerSeat,
    targetSeat: selection.targetSeat,
    operation: selection.operation,
    effectType: selection.effectType || "TARGET_CARD",
    cardId: selection.cardId,
    cardName: selection.cardName,
    selectionId: selection.selectionId || "",
    title: selection.title || "",
    description: selection.description || "",
    compact: selection.compact === true,
    avoidHandOverlap: selection.avoidHandOverlap === true,
    panelSize: selection.panelSize || "",
    placement: selection.placement || "",
    promptKind: selection.promptKind || "",
    skillName: selection.skillName || "",
    skillDescription: selection.skillDescription || "",
    maxWidth: Number(selection.maxWidth) || 0,
    ui: selection.ui && typeof selection.ui === "object" ? { ...selection.ui } : null,
    effectType: selection.effectType || "TARGET_CARD",
    remainingCount: selection.remainingCount !== undefined ? selection.remainingCount : 1,
    options: (selection.options || []).map((option) => ({
      token: option.token,
      zone: option.zone,
      label: option.label,
      ownerSeat: option.ownerSeat,
      targetSeat: option.targetSeat,
      card: (option.zone === "HAND" && selection.chooserSeat !== selection.targetSeat && selection.effectType !== "BON_TOC") || !option.card ? null : {
        id: option.card.id,
        name: option.card.name,
        suit: option.card.suit,
        rank: option.card.rank,
        category: option.card.category,
        subType: option.card.subType,
        desc: option.card.desc || "",
        attackRange: option.card.range || 1,
        distMod: option.card.distMod || 0
      }
    }))
  };
}

function sanitizePrivateNullifyAction(action) {
  if (!action || ![
    "NULLIFY_START",
    "NULLIFY_PASS",
    "NULLIFY_PLAYED",
    "NULLIFY_SUCCEEDED"
  ].includes(action.type)) {
    return action;
  }

  // A played Diệu Kế is a public response; clients need its seat and card to
  // show the card and play the correct general's voice.
  if (action.type === "NULLIFY_PLAYED") return action;

  return {
    ...action,
    casterSeat: 0,
    description: action.type === "NULLIFY_START"
      ? "📜 Đang hỏi một người chơi có muốn dùng Diệu Kế Phá Mưu không..."
      : action.type === "NULLIFY_PASS"
        ? "📜 Người chơi được hỏi đã bỏ qua Diệu Kế Phá Mưu. Đang hỏi người tiếp theo..."
        : action.type === "NULLIFY_PLAYED"
          ? "📜 Một người chơi đã dùng Diệu Kế Phá Mưu. Đang kiểm tra phản ứng tiếp theo..."
          : "📜 Diệu Kế Phá Mưu đã hoàn tất xử lý mưu kế."
  };
}

function sanitizeNullifyChainForClient(chain) {
  if (!chain) return null;
  const { querySeats, currentIdx, whoUsedLast, ...safeChain } = chain;
  return safeChain;
}

function sanitizeDeltaForClient(delta, requestingSeat) {
  if (!delta) return null;
  // The full delta is also nested inside STATE_UPDATE.state. Keep only the
  // event payload here; history and player snapshots are already present in
  // the sanitized state and would otherwise be sent twice.
  const { actionHistory: _actionHistory, playerDeltas: _playerDeltas, ...eventDelta } = delta;
  const sanitized = sanitizePrivateNullifyAction({
    ...eventDelta,
    targetCardSelection: sanitizeTargetCardSelection(delta.targetCardSelection, requestingSeat),
    drumReveal: delta.drumReveal?.viewerSeat === Number(requestingSeat) ? delta.drumReveal : null
  });
  if (sanitized?.type === "HAN_LAM_PROMPT" && Number(sanitized.casterSeat) !== Number(requestingSeat)) {
    return { ...sanitized, revealedCard: null };
  }
  if (sanitized?.description?.length > 512) sanitized.description = `${sanitized.description.slice(0, 509)}...`;
  return sanitized;
}

function sanitizeActionForClient(action, requestingSeat) {
  const sanitized = sanitizePrivateNullifyAction(action);
  if (sanitized?.type === "HAN_LAM_PROMPT" && Number(sanitized.casterSeat) !== Number(requestingSeat)) {
    return { ...sanitized, revealedCard: null };
  }
  if (sanitized?.description?.length > 512) sanitized.description = `${sanitized.description.slice(0, 509)}...`;
  if (sanitized && sanitized.type === "DAMAGE_TAKEN") {
    sanitized.element = sanitized.element || sanitized.damageElement || "NORMAL";
    sanitized.damage = Number(sanitized.damage) || 0;
    sanitized.isMajorDamage = sanitized.isMajorDamage === true;
  }
  return sanitized;
}

function dynastyRoleLabel(role) {
  return {
    KING: "VUA",
    LOYALIST: "Trung Thần",
    REBEL: "Phản Tặc",
    SPY: "Nội Gián"
  }[String(role || "")] || "";
}

const MAX_CLIENT_STATE_BYTES = 24576;
const MIN_CLIENT_HISTORY_ENTRIES = 5;

export function sanitizeGameStateForClient(state, requestingSeat = 0) {
  if (!state) return null;
  const viewerSeat = Number(requestingSeat);
  const isDynastyMode = String(state.modeId || "").startsWith("dynasty_");
  const elapsed = state.timerStartAt ? Math.floor((Date.now() - state.timerStartAt) / 1000) : 0;
  const remaining = Math.max(0, 40 - elapsed);

  const clientPhase = state.phase === "AWAIT_KHUYEN_NONG" ? "AWAIT_TRAO_BAO_EQUIP"
    : state.phase;
  const clientState = {
    version: state.version,
    roomId: state.roomId,
    modeId: state.modeId,
    mutatorId: state.mutatorId || "",
    bossId: state.bossId || "",
    status: state.status,
    winningRole: state.winningRole || "",
    winningTeamId: state.winningTeamId || "",
    result: getMatchResult(state, viewerSeat),
    turnSeat: state.turnSeat,
    phase: clientPhase,
    maxSlashesAllowed: getBaseMaxSlashes(state, state.players.find(p => p.seat === state.turnSeat)),
    turnTimer: (state.phase === "PLAY") ? remaining : 0,
    waitingTargetSeat: state.phase === "AWAIT_NULLIFY" && viewerSeat !== state.waitingTargetSeat
      ? 0
      : state.waitingTargetSeat,
    waitingReactionType: state.waitingReactionType,
    waitingTimer: (state.waitingTargetSeat > 0) ? remaining : 0,
    nghiaTuTargetSeat: state.phase === "AWAIT_NGHIA_TU"
      ? Number(state.pendingNghiaTu?.targetSeat) || 0
      : 0,
    doanMenhTargetSeat: state.phase === "AWAIT_DOAN_MENH"
      ? Number(state.pendingDoanMenh?.targetSeat) || 0
      : 0,
    doanMenhDamage: state.phase === "AWAIT_DOAN_MENH"
      ? Number(state.pendingDoanMenh?.damage) || 0
      : 0,
    hanLamRevealedCard: state.phase === "AWAIT_HAN_LAM" && viewerSeat === state.waitingTargetSeat
      ? cardSummary(state._deck?.[state._deck.length - 1])
      : null,
    nearDeathVictimSeat: state.nearDeathVictimSeat,
    nearDeathAskerQueue: state.nearDeathAskerQueue || [],
    aoeVictimsQueue: state.aoeVictimsQueue || [],
    harvestPickers: state.harvestPickers || [],
    slashesUsedThisTurn: state.slashesUsedThisTurn || 0,
    duelCasterSeat: state.duelCasterSeat || 0,
    duelTargetSeat: state.duelTargetSeat || 0,
    activeCard: state.phase === "AWAIT_NULLIFY" && state.activeCard
      ? Object.fromEntries(Object.entries(state.activeCard).filter(([key]) => key !== "nullifyBySeat"))
      : state.activeCard,
    tableCards: settleTableCards(state),
    damageEvents: state.damageEvents || [],
    harvestPool: (state.harvestPool || []).map(c => ({
      id: c.id,
      name: getCardName(c),
      suit: c.suit,
      rank: c.rank,
      category: c.category,
      subType: c.subType,
      desc: c.desc || ""
    })),
    harvestDisplayPool: (state.harvestDisplayPool || state.harvestPool || []).map(c => ({
      id: c.id,
      name: getCardName(c),
      suit: c.suit,
      rank: c.rank,
      category: c.category,
      subType: c.subType,
      desc: c.desc || ""
    })),
    harvestPickedCardIds: state.harvestPickedCardIds || [],
    nullifyChain: sanitizeNullifyChainForClient(state.nullifyChain),
    pendingJudgement: state.pendingJudgement || null,
    targetCardSelection: sanitizeTargetCardSelection(state.targetCardSelection, requestingSeat),
    daiVietColorChoices: (state.phase === "AWAIT_DAI_VIET_COLOR"
      || (state.phase === "AWAIT_TARGET_CARD" && state.targetCardSelection?.effectType === "DAI_VIET_COLOR"))
      && viewerSeat === state.waitingTargetSeat
      ? daiVietColorChoices().map(cardSummary)
      : [],
    hichSelection: state.hichSelection || null,
    thuyTrieuRutSelection: state.thuyTrieuRutSelection || null,
    uatKhiQueue: state.uatKhiQueue || [],
    uatKhiPending: state.uatKhiPending || null,
    uatKhiPreselectQueue: state.uatKhiPreselectQueue || [],
    uatKhiPreselectedTargets: state.uatKhiPreselectedTargets || {},
    drumSelection: state.drumSelection || null,
      drumReveal: state.drumReveal?.viewerSeat === viewerSeat ? {
        viewerSeat: state.drumReveal.viewerSeat,
        targetSeat: state.drumReveal.targetSeat,
        cards: (state.drumReveal.cards || []).map((card) => ({
          id: card.id,
          name: card.name,
          suit: card.suit,
          rank: card.rank,
          category: card.category,
          subType: card.subType,
          desc: card.desc || ""
        }))
      } : null,
    chinhThongSelection: state.chinhThongSelection || null,
    chinhThongReveal: state.chinhThongReveal?.viewerSeat === viewerSeat ? state.chinhThongReveal : null,
    muuDinhCards: (state.phase === "AWAIT_MUU_DINH_CHOICE" && viewerSeat === state.waitingTargetSeat)
      ? (state.pendingMuuDinh?.cards || []).map(cardSummary)
      : [],
    pendingMuuDinh: (state.phase === "AWAIT_MUU_DINH_CHOICE" && viewerSeat === state.waitingTargetSeat)
      ? {
          casterSeat: state.pendingMuuDinh?.casterSeat,
          cards: (state.pendingMuuDinh?.cards || []).map(cardSummary)
        }
      : null,
    pendingPhongDuyen: (state.phase === "AWAIT_PHONG_DUYEN" && state.pendingPhongDuyen)
      ? {
          casterSeat: state.pendingPhongDuyen.casterSeat,
          cards: (state.pendingPhongDuyen.cards || []).map(cardSummary)
        }
      : null,
    pendingTraoBao: (state.phase === "AWAIT_TRAO_BAO_EQUIP")
      ? {
          casterSeat: state.pendingTraoBao?.casterSeat,
          targetSeat: state.pendingTraoBao?.targetSeat,
          card: cardSummary(state.pendingTraoBao?.card)
        }
      : null,
    pendingCanGian: (state.phase === "AWAIT_CAN_GIAN")
      ? {
          casterSeat: state.pendingCanGian?.casterSeat,
          targetSeat: state.pendingCanGian?.targetSeat,
          card: cardSummary(state.pendingCanGian?.card)
        }
      : null,
    pendingThangMoc: (state.phase === "AWAIT_THANG_MOC")
      ? {
          casterSeat: state.pendingThangMoc?.casterSeat || state.thangMocCasterSeat || state.turnSeat,
          targetSeat: state.waitingTargetSeat,
          availableScrolls: getAvailableThangMocScrolls(state, state.waitingTargetSeat)
        }
      : null,
    skill8190Prompt: state.phase === "AWAIT_SKILL_8190" ? (viewerSeat === state.waitingTargetSeat ? state.skill8190Prompt : { ...(state.skill8190Prompt || {}), options: [] }) : null,
    pendingVanSach: (state.phase === "AWAIT_VAN_SACH")
      ? {
          seat: state.waitingTargetSeat,
          lastScroll: state.pendingVanSach?.lastScroll
            ? {
                card: cardSummary(state.pendingVanSach.lastScroll.card),
                targetSeat: state.pendingVanSach.lastScroll.targetSeat || 0
              }
            : null
        }
      : null,
    skill6170Prompt: state.phase === "AWAIT_SKILL_6170" ? (viewerSeat === state.waitingTargetSeat ? state.skill6170Prompt : { ...(state.skill6170Prompt || {}), options: [] }) : null,
    skill7180Prompt: state.phase === "AWAIT_SKILL_7180" ? (viewerSeat === state.waitingTargetSeat ? state.skill7180Prompt : { ...(state.skill7180Prompt || {}), options: [] }) : null,
    matchStatsBySeat: buildPublicMatchStats(state),
    lastAction: sanitizeActionForClient(state.lastAction, viewerSeat),
    // Keep the recent log bounded so a long match cannot exceed the client's
    // WebSocket packet limit. The authoritative server history stays intact.
    actionHistory: (state.actionHistory || []).slice(-20).map((action) => sanitizeActionForClient(action, viewerSeat)),
    discardTop: state.discardTop,
    deckCount: state._deck ? state._deck.length : state.deckCount,
    discardCount: state._discard ? state._discard.length : state.discardCount,
    players: state.players.map(p => ({
      seat: p.seat,
      userId: p.userId,
      userName: p.userName || "",
      heroId: p.heroId,
      heroLevel: Math.max(1, Math.min(2, Number(p.heroLevel) || 1)),
      ...(state.bossId ? {pveRelics:p.pveRelics||[]} : {}),
      ...masteryDisplay(p),
      skinId: normalizeHeroSkinId(p.skinId),
      bounty: viewerSeat === p.seat ? evaluateBounty(p.bounty, buildPublicMatchStats(state)[p.seat], { isAlive: isLivingPlayer(p), isMvp: buildPublicMatchStats(state)[p.seat]?.isMvp }) : null,
      generalName: isDynastyMode && p.isAlive === false && dynastyRoleLabel(p.role)
        ? `${p.generalName} · ${dynastyRoleLabel(p.role)}`
        : p.generalName,
      maxHp: p.maxHp,
      hp: p.hp,
      turnsTaken: Math.max(0, Number(p.turnsTaken) || 0),
      ...(state.modeId === "campaign_1v1" ? { hichNghiaLost: p.hichNghiaLost === true, permanentHandLimit: p.permanentHandLimit ?? null } : {}),
      level2HandLimitBonus: Math.max(0, Number(p.level2HandLimitBonus) || 0),
      extraSlashLimit: Math.max(0, Number(p.extraSlashLimit) || 0),
      dienHongBuff: Math.max(0, Number(p.dienHongBuff) || 0),
      isAlly: p.isAlly === true,
      // Living roles stay private until the match ends; fallen roles are public.
      // Team modes (2v2) do not have Dynasty roles.  The engine keeps a
      // legacy fallback role internally for compatibility, but never expose
      // it to clients or it will be rendered as “Phản Tặc”.
      role: isDynastyMode && (state.status === "FINISHED" || viewerSeat === p.seat || p.isAlive === false)
        ? (p.role || "")
        : "",
      isAI: p.isAI,
      ...(state.modeId === "campaign_1v1" ? { elite: p.elite === true, campaignAttributes:p.campaignAttributes, campaignCommandBonus:p.campaignCommandBonus||0, campaignMilestone:p.campaignMilestone||null } : {}),
      isDisconnected: p.isDisconnected === true,
      isAiTakeover: p.isAiTakeover === true,
      isAlive: p.isAlive !== false,
      sucSoiTurnsRemaining: Math.max(0, Number(p.sucSoiTurnsRemaining) || 0),
      namQuocSonHaRangeBuff: Math.max(0, Number(p.namQuocSonHaRangeBuff) || 0),
      isWineBuffActive: !!p.isWineBuffActive,
      wineUsedThisTurn: !!p.wineUsedThisTurn,
      hasAnTich: (p.anTichCards || []).length > 0,
      anTichCount: (p.anTichCards || []).length,
      anTichCards: viewerSeat === p.seat
        ? (p.anTichCards || []).map(cardSummary)
        : [],
      chua1Public: c1Public(p, viewerSeat),
      s7180Public: {
        mamVangCount: p.s7180?.mamVang?.length || 0,
        mamVangCards: viewerSeat === p.seat ? (p.s7180?.mamVang || []).map(cardSummary) : [],
        trangSachCount: p.s7180?.trangSach?.length || 0,
        trangSachCards: viewerSeat === p.seat ? (p.s7180?.trangSach || []).map(cardSummary) : [],
        nhip: p.s7180?.nhip || 0,
        lapQuanOwnerSeat: p.s7180?.lapQuanMark?.ownerSeat || 0,
        matHieuOwnerSeat: p.s7180?.matHieu?.ownerSeat || 0,
        matHieuTargetSeat: p.s7180?.matHieu?.targetSeat || 0,
        datMoiOwnerSeat: p.s7180?.datMoi?.ownerSeat || 0,
        truyenNgheMode: p.s7180?.truyenNghe?.mode || "",
        tayDoTargetSeat: p.s7180?.tayDo?.targetSeat || 0,
        diChieuCount: state.diChieu?.ownerSeat === p.seat ? state.diChieu.cards.length : 0
      },
      s6170Public: {
        thienBinhCount: p.s6170?.thienBinh?.length || 0,
        hamTuPlaced: Boolean(p.s6170?.hamTu),
        khacBiaCount: p.s6170?.khacBia?.length || 0,
        khacBiaCards: viewerSeat === p.seat ? (p.s6170?.khacBia || []).map(cardSummary) : [],
        truyenDaoAllySeat: p.s6170?.truyenDaoBook?.allySeat || 0,
        lanTraiTargetSeat: p.s6170?.lanTrai?.targetSeat || 0,
        chieuDuTargetSeat: p.s6170?.chieuDu?.targetSeat || 0,
        satThatTargetSeat: p.s6170?.satThatMark?.targetSeat || 0,
        theMarks: p.s91100?.theMarks || 0,
        danMarks: p.s91100?.danMarks || 0,
        hangMarks: p.s91100?.hangMarks || 0,
        hangOwnerSeat: p.s91100?.hangOwnerSeat || 0,
        sealKind: p.s91100?.seal?.kind || "",
        baseCount: p.s91100?.bases?.length || 0,
        boatAllySeat: p.s91100?.boat?.allySeat || 0,
        matVuPlaced: Boolean(p.s91100?.matVu),
        daVuHidden: Boolean(p.s91100?.daVuHidden)
      },
      isChained: !!p.isChained,
      skillState8190: s8190Sanitize(p, viewerSeat),
      aoBaoCharges: Number.isFinite(Number(p.aoBaoCharges))
        ? Math.max(0, Math.min(2, Number(p.aoBaoCharges)))
        : 2,
      skills: [],
        activeSkillsKeys: p.activeSkills ? Object.keys(p.activeSkills) : [],
        activeSkillsValues: p.activeSkills ? Object.values(p.activeSkills) : [],
        usedSkillsKeys: p.usedSkills ? Object.keys(p.usedSkills) : [],
        usedSkillsValues: p.usedSkills ? Object.values(p.usedSkills) : [],
      daiVietColor: p.daiVietColor || "",
      handCount: p.hand ? p.hand.length : 0,
      // Đồng minh cùng đội công khai (2v2/brawl/boss/4v4) thấy bài nhau để phối hợp;
      // địch vẫn ẩn. Vương Triều vai bí mật nên không mở (lộ bài = lộ vai).
      hand: (viewerSeat > 0 && (viewerSeat === p.seat || (["2v2","brawl_weekly","boss_coop","guild_boss_solo","4v4","quoc_chien"].includes(String(state.modeId || "2v2")) && areTeammatesInState(state, viewerSeat, p.seat))))
        ? (p.hand || []).map(c => ({
            id: c.id,
            name: getCardName(c),
            suit: c.suit,
            rank: c.rank,
            category: c.category,
            subType: c.subType,
            desc: c.desc || "",
            attackRange: c.range || 1,
            distMod: c.distMod || 0
          }))
        : (p.hand || []).map(() => ({ id: "HIDDEN", name: "Ẩn" })),
      equipments: (p.equipments || []).map(e => ({
        id: e.id,
        name: getCardName(e),
        suit: e.suit,
        rank: e.rank,
        category: e.category,
        subType: e.subType,
        desc: e.desc || "",
        attackRange: e.range || 1,
        distMod: e.distMod || 0
      })),
      judgements: (p.judgements || []).map(j => ({
        id: j.id,
        name: getCardName(j),
        suit: j.suit,
        rank: j.rank,
        category: j.category,
        subType: j.subType,
        desc: j.desc || ""
      }))
    })),
    delta: sanitizeDeltaForClient(state.lastDelta, requestingSeat)
  };

  // Keep a safety margin below common WebSocket frame limits even when an
  // action description or skill payload is unusually large.
  while (clientState.actionHistory.length > MIN_CLIENT_HISTORY_ENTRIES
      && new TextEncoder().encode(JSON.stringify(clientState)).length > MAX_CLIENT_STATE_BYTES) {
    clientState.actionHistory.shift();
  }
  return normalizeClientRanks(clientState);
}













// ===== Skill tướng 81-90 (Mài Kiếm/Dạ Tập ... Tráng Tiết/Mã Yên) =====
// Trạng thái bền vững nằm trong player.skillState8190 (JSON persist được):
// dấu Lửa/Vây/Dụ Hàng/Hầm gắn trên người bị đánh dấu (công khai), Mật Lệnh
// (Khu Mật) và Phục Binh (Mã Yên) là lá úp của chủ skill (sanitize ẩn với
// người khác). Mọi prompt phản ứng dùng phase AWAIT_SKILL_8190 +
// state.skill8190Prompt {skill, ownerSeat, targetSeat, description}, trong đó
// ownerSeat là người phải trả lời; chi tiết chờ nằm ở state.pendingSkill8190.
const S8190_NAMES = {
  MAI_KIEM: "Mài Kiếm", DA_TAP: "Dạ Tập", TRAN_PHAP: "Trận Pháp", VAY_THANH: "Vây Thành",
  THUY_BINH: "Thủy Binh", KHU_MAT: "Khu Mật", KY_CHIEN: "Kỵ Chiến", MANG_GIAC: "Mắng Giặc",
  TRINH_TIET: "Trinh Tiết", CAU_PHONG: "Cầu Phong", KHOI_NGHIA: "Khởi Nghĩa", CHI_LINH: "Chí Linh",
  BINH_NGO: "Bình Ngô", TAM_CONG: "Tâm Công", LIEU_THAN: "Liều Thân", AO_BAO: "Áo Bào",
  THUY_KE: "Thủy Kế", DIA_DAO: "Địa Đạo", TRANG_TIET: "Tráng Tiết", MA_YEN: "Mã Yên"
};
function s8190Default() {
  return {
    fireMark: null, vayMarks: [], duHangMarks: [], ham: null,
    khuMat: null, maYen: null, chiLinhDraw: false,
    mangGiacUsed: false, aoBaoUsed: false
  };
}
function s8190(player) {
  if (!player.skillState8190 || typeof player.skillState8190 !== "object" || Array.isArray(player.skillState8190)) {
    player.skillState8190 = s8190Default();
  }
  const s = player.skillState8190;
  if (!Array.isArray(s.vayMarks)) s.vayMarks = [];
  if (!Array.isArray(s.duHangMarks)) s.duHangMarks = [];
  if (s.fireMark !== null && (typeof s.fireMark !== "object" || !s.fireMark.equipId)) s.fireMark = null;
  if (s.ham !== null && (typeof s.ham !== "object" || !Number(s.ham.ownerSeat))) s.ham = null;
  if (s.khuMat !== null && (typeof s.khuMat !== "object" || !s.khuMat.card)) s.khuMat = null;
  if (s.maYen !== null && (typeof s.maYen !== "object" || !s.maYen.card)) s.maYen = null;
  s.chiLinhDraw = s.chiLinhDraw === true;
  s.mangGiacUsed = s.mangGiacUsed === true;
  s.aoBaoUsed = s.aoBaoUsed === true;
  return s;
}
function s8190Hydrate(raw) {
  const s = s8190({ skillState8190: raw && typeof raw === "object" ? { ...raw } : null });
  if (s.khuMat) {
    const card = hydrateCard(s.khuMat.card);
    s.khuMat = card ? { card, allySeat: Number(s.khuMat.allySeat) || 0 } : null;
  }
  if (s.maYen) {
    const card = hydrateCard(s.maYen.card);
    s.maYen = card ? { card } : null;
  }
  if (s.fireMark) s.fireMark = { ownerSeat: Number(s.fireMark.ownerSeat) || 0, equipId: String(s.fireMark.equipId) };
  if (s.ham) s.ham = { ownerSeat: Number(s.ham.ownerSeat) || 0 };
  s.vayMarks = s.vayMarks.map(Number).filter((seat) => seat > 0).slice(0, 2);
  s.duHangMarks = s.duHangMarks.map(Number).filter((seat) => seat > 0).slice(0, 3);
  return s;
}
function s8190IsScroll(card) {
  return Number(card?.category) === CARD_CATEGORIES.INSTANT_SCROLL
    || Number(card?.category) === CARD_CATEGORIES.DELAYED_SCROLL;
}
function s8190Used(player, key) { return Boolean(player.usedSkills?.[key]); }
function s8190MarkUsed(player, key) { player.usedSkills = player.usedSkills || {}; player.usedSkills[key] = true; }
function s8190Player(state, seat) { return state.players.find((p) => p.seat === Number(seat)) || null; }
function s8190IsEnemy(state, seat, otherSeat) {
  return Number(seat) !== Number(otherSeat) && !areTeammatesInState(state, seat, otherSeat);
}
function s8190Cheapest(state, player, cards) {
  return [...(cards || [])].sort((a, b) =>
    aiCardKeepValue(player, a, state) - aiCardKeepValue(player, b, state)
    || String(a.id).localeCompare(String(b.id)));
}
// Bỏ đúng count lá: ưu tiên cardIds người chơi chọn, thiếu thì bù lá rẻ nhất.
function s8190DiscardFromHand(state, player, count, cardIds = null) {
  const discarded = [];
  const wanted = Array.isArray(cardIds) ? [...new Set(cardIds.filter(Boolean))] : [];
  for (const id of wanted) {
    if (discarded.length >= count) break;
    const idx = (player.hand || []).findIndex((c) => c.id === id);
    if (idx >= 0) discarded.push(player.hand.splice(idx, 1)[0]);
  }
  while (discarded.length < count && (player.hand || []).length > 0) {
    const card = s8190Cheapest(state, player, player.hand)[0];
    discarded.push(player.hand.splice(player.hand.findIndex((c) => c.id === card.id), 1)[0]);
  }
  for (const card of discarded) discardCard(state, card);
  return discarded;
}
function s8190Prompt(state, skill, ownerSeat, targetSeat, description, pending = {}) {
  const old8190 = state.pendingSkill8190;
  if (old8190?.card?.id && old8190.kind !== pending.kind
      && !(state._discard || []).some((c) => c.id === old8190.card.id)
      && !(state.players || []).some((pl) => (pl.hand || []).some((c) => c.id === old8190.card.id))) {
    state._discard = Array.isArray(state._discard) ? state._discard : [];
    state._discard.push(old8190.card);
    state.discardCount = state._discard.length;
  }
  state.pendingSkill8190 = { skill, ownerSeat: Number(ownerSeat), targetSeat: Number(targetSeat) || 0, ...pending };
  state.skill8190Prompt = { skill, ownerSeat: Number(ownerSeat), targetSeat: Number(targetSeat) || 0, description, options: pending.options || [], title: pending.title || "", confirmText: pending.confirmText || "", passText: pending.passText || "" };
  state.phase = "AWAIT_SKILL_8190";
  state.waitingTargetSeat = Number(ownerSeat);
  state.waitingReactionType = skill;
  state.waitingTimer = 40;
  state.timerStartAt = Date.now();
  recordAction(state, {
    type: `${skill}_PROMPT`, casterSeat: Number(ownerSeat), targetSeat: Number(targetSeat) || 0,
    skillActivations: [{ name: S8190_NAMES[skill] || skill, seat: Number(ownerSeat) }],
    description
  });
  return { success: true, state };
}
function s8190ClearPrompt(state) {
  state.pendingSkill8190 = null;
  state.skill8190Prompt = null;
}
// Sau khi một prompt 81-90 xong: còn hàng đợi đầu lượt thì hỏi tiếp, còn
// không thì trả về luồng đang chờ (đầu lượt / sau sát thương / ra bài).
function s8190AfterPrompt(state, resumeHint = "") {
  const queue = Array.isArray(state.skill8190Queue) ? state.skill8190Queue : [];
  while (queue.length > 0) {
    const next = queue.shift();
    const prompt = s8190StartQueuedPrompt(state, next);
    if (prompt) return prompt;
  }
  state.skill8190Queue = [];
  if (resumeHint === "TURN_START" || state.turnStart) return continueTurnStart(state);
  if (state.phase === "PLAY") {
    const resumed = resumeAfterUatKhi(state);
    if (resumed) return resumed;
    resetWaitingState(state);
  }
  return { success: true, state };
}
function s8190StartQueuedPrompt(state, item) {
  if (!item) return null;
  if (item.kind === "DA_TAP_BURN") {
    const victim = s8190Player(state, item.victimSeat);
    const owner = s8190Player(state, item.ownerSeat);
    const mark = victim ? s8190(victim).fireMark : null;
    if (!isLivingPlayer(victim) || !mark || mark.ownerSeat !== item.ownerSeat) return null;
    const equip = (victim.equipments || []).find((e) => e.id === mark.equipId);
    if (!equip) { s8190(victim).fireMark = null; return null; }
    return s8190Prompt(state, "DA_TAP", victim.seat, item.ownerSeat,
      `🔥 Dấu [Lửa] của ${owner?.generalName || "Đặng Dung"} trên ${formatCardText(equip)} sắp cháy: ${victim.generalName} bỏ 2 lá tay để dập lửa giữ trang bị, hoặc để trang bị bị đốt bỏ. Chọn từng lá sẽ bỏ; hết giờ trang bị sẽ cháy.`,
      { kind: "DA_TAP_BURN", resume: "TURN_START", title: "🔥 DẠ TẬP: DẬP LỬA HAY ĐỂ CHÁY?", confirmText: "🔥 BỎ LÁ NÀY DẬP LỬA", passText: "ĐỂ TRANG BỊ CHÁY",
        options: [...((victim.hand || []).length >= 2 ? (victim.hand || []).map((c) => ({ id: `DOUSE:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}] dập lửa (lá 1/2)` })) : []),
          { id: "DECLINE", label: `Để ${equip.name} bị đốt bỏ` }] });
  }
  if (item.kind === "TAM_CONG_TURN") {
    const marked = s8190Player(state, item.markedSeat);
    if (!isLivingPlayer(marked)) return null;
    const marks = s8190(marked).duHangMarks;
    if (!marks.length) return null;
    const ownerSeat = marks[0];
    const owner = s8190Player(state, ownerSeat);
    if (marks.length >= 3) {
      return s8190Prompt(state, "TAM_CONG", marked.seat, ownerSeat,
        `📜 ${marked.generalName} đủ 3 dấu [Dụ Hàng] của ${owner?.generalName || "Nguyễn Trãi"}: phải giao 1 trang bị hoặc 2 lá tay cho ${owner?.generalName || "Nguyễn Trãi"}, rồi gỡ hết dấu. Chọn đúng trang bị/lá sẽ giao; hết giờ hệ thống tự giao cách ít thiệt nhất.`,
        { kind: "TAM_CONG_GIVE", resume: "TURN_START", title: "📜 TÂM CÔNG: CHỌN GIÁ GIAO", confirmText: "📜 GIAO LỰA CHỌN NÀY", passText: "ĐỂ HỆ THỐNG TỰ GIAO",
          options: [...(marked.equipments || []).map((e) => ({ id: `EQUIP:${e.id}`, label: `🛡️ Giao trang bị [${e.name}]` })),
            ...((marked.hand || []).length >= 2 ? (marked.hand || []).map((c) => ({ id: `GIVE:${c.id}`, label: `🖐️ Giao [${s6170CardLabel(c)}] (lá 1/2)` })) : [])] });
    }
    return s8190Prompt(state, "TAM_CONG", marked.seat, ownerSeat,
      `📜 Đầu lượt, ${marked.generalName} có ${marks.length} dấu [Dụ Hàng]: với mỗi dấu chọn bỏ 1 lá tay để gỡ dấu, hoặc giữ dấu. Chọn từng lá sẽ bỏ; hết giờ sẽ giữ dấu.`,
      { kind: "TAM_CONG_TURN", resume: "TURN_START", title: "📜 TÂM CÔNG: GỠ DẤU HAY GIỮ?", confirmText: "📜 BỎ LÁ NÀY GỠ 1 DẤU", passText: "GIỮ DẤU",
        options: [...(marked.hand || []).map((c) => ({ id: `DISCARD:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}] gỡ 1 dấu` })),
          { id: "KEEP", label: `Giữ ${marks.length} dấu Dụ Hàng` }] });
  }
  return null;
}
// Hiệu ứng đầu lượt của người sắp tới lượt (gọi trong continueTurnStart).
// Trả về prompt nếu cần chờ trả lời, ngược lại null.
function s8190TurnStart(state, player) {
  const queue = [];
  // Dạ Tập: dấu Lửa do người này đặt cháy vào đầu lượt của họ.
  if (heroHasSkill(player, "DA_TAP")) {
    for (const victim of state.players) {
      if (victim.seat !== player.seat && s8190(victim).fireMark?.ownerSeat === player.seat) {
        queue.push({ kind: "DA_TAP_BURN", ownerSeat: player.seat, victimSeat: victim.seat });
      }
    }
  }
  // Vây Thành (buff luật 40/60): dấu Vây không còn tự gỡ đầu lượt;
  // chỉ mất khi địch gây sát thương cho Đặng Tất (xem applyDamageToPlayerWithSkills).
  // Khu Mật / Mã Yên chưa dùng: đầu lượt sau của chủ thu về tay.
  const own = s8190(player);
  if (own.khuMat) {
    player.hand.push(own.khuMat.card);
    own.khuMat = null;
    recordAction(state, {
      type: "KHU_MAT_RETURN", casterSeat: player.seat,
      skillActivations: [{ name: "Khu Mật", seat: player.seat }],
      description: `📜 ${player.generalName} thu [Mật Lệnh] chưa dùng về tay.`
    });
  }
  if (own.maYen) {
    player.hand.push(own.maYen.card);
    own.maYen = null;
    recordAction(state, {
      type: "MA_YEN_RETURN", casterSeat: player.seat,
      skillActivations: [{ name: "Mã Yên", seat: player.seat }],
      description: `🐎 ${player.generalName} thu [Phục Binh] chưa kích hoạt về tay.`
    });
  }
  // Chí Linh: rút 1 lá vào đầu lượt sau khi rút lui.
  if (own.chiLinhDraw) {
    own.chiLinhDraw = false;
    drawCards(state, player.seat, 1);
    recordAction(state, {
      type: "CHI_LINH_DRAW", casterSeat: player.seat,
      skillActivations: [{ name: "Chí Linh", seat: player.seat }],
      description: `⛰️ ${player.generalName} rút 1 lá chờ thời theo [Chí Linh].`
    });
  }
  // Khởi Nghĩa: đầu lượt thu Kiếm Thuận Thiên từ chồng rút/bỏ nếu chưa có.
  if (heroHasSkill(player, "KHOI_NGHIA")) {
    const held = [...(player.hand || []), ...(player.equipments || [])]
      .some((c) => String(c.name || "").includes("Thuận Thiên"));
    if (!held) {
      let sword = null;
      let fromDiscard = false;
      const deckIdx = (state._deck || []).findIndex((c) => String(c.name || "").includes("Thuận Thiên"));
      if (deckIdx >= 0) sword = state._deck.splice(deckIdx, 1)[0];
      else {
        const discardIdx = (state._discard || []).findIndex((c) => String(c.name || "").includes("Thuận Thiên"));
        if (discardIdx >= 0) { sword = state._discard.splice(discardIdx, 1)[0]; fromDiscard = true; }
      }
      if (sword) {
        player.hand.push(sword);
        state.deckCount = (state._deck || []).length;
        state.discardCount = (state._discard || []).length;
        recordAction(state, {
          type: "KHOI_NGHIA_FETCH", casterSeat: player.seat, cardId: sword.id, cardName: sword.name,
          skillActivations: [{ name: "Khởi Nghĩa", seat: player.seat }],
          description: `⚔️ Đầu lượt, ${player.generalName} kích hoạt [Khởi Nghĩa], thu ${formatCardText(sword)} từ ${fromDiscard ? "chồng bài bỏ" : "chồng bài rút"} về tay.`
        });
      }
    }
  }
  // Tâm Công: đầu lượt người bị đánh dấu.
  if (s8190(player).duHangMarks.length > 0) {
    queue.push({ kind: "TAM_CONG_TURN", markedSeat: player.seat });
  }
  state.skill8190Queue = [...(Array.isArray(state.skill8190Queue) ? state.skill8190Queue : []), ...queue];
  while (state.skill8190Queue.length > 0) {
    const prompt = s8190StartQueuedPrompt(state, state.skill8190Queue.shift());
    if (prompt) return prompt;
  }
  return null;
}
// Người chết: lá úp của họ vào chồng bỏ, dấu họ đặt/gánh đều gỡ (bảo toàn bài).
function s8190OnDeath(state, victim) {
  if (!victim) return;
  const own = s8190(victim);
  if (own.khuMat) { discardCard(state, own.khuMat.card, false); own.khuMat = null; }
  if (own.maYen) { discardCard(state, own.maYen.card, false); own.maYen = null; }
  own.fireMark = null; own.vayMarks = []; own.duHangMarks = []; own.ham = null; own.chiLinhDraw = false;
  for (const p of state.players || []) {
    if (p.seat === victim.seat) continue;
    const s = s8190(p);
    if (s.fireMark?.ownerSeat === victim.seat) s.fireMark = null;
    s.vayMarks = s.vayMarks.filter((seat) => seat !== victim.seat);
    s.duHangMarks = s.duHangMarks.filter((seat) => seat !== victim.seat);
    if (s.ham?.ownerSeat === victim.seat) s.ham = null;
    if (s.khuMat?.allySeat === victim.seat) s.khuMat.allySeat = p.seat;
  }
  if (state.pendingSkill8190?.ownerSeat === victim.seat) s8190ClearPrompt(state);
}
// Trảm kết thúc: Hầm sập, xét Mã Yên (prompt nếu đủ điều kiện và đang rảnh).
function s8190SlashEnded(state) {
  const pending = state.s8190SlashPending;
  if (!pending) return false;
  state.s8190SlashPending = null;
  const attacker = s8190Player(state, pending.attackerSeat);
  const target = s8190Player(state, pending.targetSeat);
  if (target && s8190(target).ham?.ownerSeat === pending.attackerSeat) {
    s8190(target).ham = null;
    recordAction(state, {
      type: "DIA_DAO_COLLAPSE", casterSeat: pending.attackerSeat, targetSeat: pending.targetSeat,
      skillActivations: [{ name: "Địa Đạo", seat: pending.attackerSeat }],
      description: `🕳️ [Hầm] dưới ${target.generalName} sập sau đòn Trảm của ${attacker?.generalName || "Trần Nguyên Hãn"}.`
    });
  }
  if (state.status === "FINISHED" || state.turnSeat !== pending.turnSeat) return false;
  const owner = (state.players || []).find((p) => isLivingPlayer(p)
    && heroHasSkill(p, "MA_YEN") && s8190(p).maYen
    && attacker && isLivingPlayer(attacker) && s8190IsEnemy(state, p.seat, attacker.seat)
    && (pending.targetSeat === p.seat
      || (areTeammatesInState(state, p.seat, pending.targetSeat) && getDistance(state, p.seat, pending.targetSeat) <= 1))
    && getDistance(state, p.seat, attacker.seat) <= 2);
  if (!owner) return false;
  state.skill8190MaYenQueue = [...(state.skill8190MaYenQueue || []),
    { ownerSeat: owner.seat, attackerSeat: attacker.seat, targetSeat: pending.targetSeat, turnSeat: pending.turnSeat }];
  return s8190TryMaYenPrompt(state);
}
function s8190TryMaYenPrompt(state) {
  if (state.phase !== "PLAY" || state.status === "FINISHED") return false;
  const queue = state.skill8190MaYenQueue || [];
  while (queue.length > 0) {
    const item = queue[0];
    const owner = s8190Player(state, item.ownerSeat);
    const attacker = s8190Player(state, item.attackerSeat);
    if (!isLivingPlayer(owner) || !s8190(owner).maYen || !isLivingPlayer(attacker)
        || state.turnSeat !== item.turnSeat) { queue.shift(); continue; }
    queue.shift();
    s8190Prompt(state, "MA_YEN", owner.seat, attacker.seat,
      `🐎 ${attacker.generalName} vừa dùng Trảm nhắm ${item.targetSeat === owner.seat ? owner.generalName : "đồng minh kề " + owner.generalName}: ${owner.generalName} có thể lật [Phục Binh] gây 1 sát thương cho ${attacker.generalName}.`,
      { kind: "MA_YEN_TRIGGER" });
    return true;
  }
  return false;
}
// Khu Mật: đồng minh được chọn bị Trảm chỉ định (trước giai đoạn Đỡ).
function s8190MaybeKhuMatPrompt(state, slashCard, casterSeat, targetSeat, options, isWine, wineBonus) {
  if (options?.skipKhuMat8190) return null;
  const owner = (state.players || []).find((p) => isLivingPlayer(p)
    && heroHasSkill(p, "KHU_MAT") && s8190(p).khuMat
    && s8190(p).khuMat.allySeat === Number(targetSeat)
    && p.seat !== Number(casterSeat));
  if (!owner) return null;
  return s8190Prompt(state, "KHU_MAT", owner.seat, targetSeat,
    `📜 ${s8190Player(state, targetSeat)?.generalName || "Đồng minh"} bị Trảm chỉ định: ${owner.generalName} có thể lật [Mật Lệnh]. Nếu là Đỡ/Diệu Kế thì dùng như lá đó, nếu không đồng minh rút 1 lá rồi bỏ Mật Lệnh.`,
    {
      kind: "KHU_MAT_FLIP", casterSeat: Number(casterSeat),
      slashCard: { ...slashCard, waterWeaponResolved: true },
      options: { ...options, skipSlashInit: true, skipUuThiep: true, skipKhuMat8190: true, precomputedWineBuff: isWine, precomputedWineBonus: wineBonus }
    });
}
// Chặn sát thương cho Chí Linh / Liều Thân+Áo Bào / Mắng Giặc. Trả về kết quả
// prompt nếu đã chặn, ngược lại null để sát thương đi tiếp bình thường.
function s8190MaybeDamagePrompt(state, target, finalDamage, sourceDescription, damageElement, isDirectSlashDamage, options, attackerSeat) {
  if (finalDamage <= 0 || options?.skip8190) return null;
  const damage = {
    targetSeat: target.seat, damage: finalDamage, sourceDescription, damageElement,
    isDirectSlashDamage, attackerSeat,
    options: { ...options, attackerSeat, skipDamageBonuses: true }
  };
  const lethal = target.hp - finalDamage <= 0;
  // Chí Linh: tự rút lui, không dùng khi hấp hối (đòn chí tử).
  if (!options?.skipChiLinh8190 && !lethal && heroHasSkill(target, "CHI_LINH")
      && (target.hand || []).length >= 1 && (target.hand || []).length <= 2
      && !s8190Used(target, "ChiLinh8190")) {
    s8190Prompt(state, "CHI_LINH", target.seat, attackerSeat,
      `⛰️ ${target.generalName} sắp nhận ${finalDamage} sát thương và bài tay không quá 2: có thể kích hoạt [Chí Linh] bỏ 1 lá, giảm sát thương đó 1, rồi rút 1 lá vào đầu lượt sau.`,
      { kind: "CHI_LINH", damage });
    return { finalDamage: 0, enteredNearDeath: false, pendingSkill8190: true };
  }
  // Liều Thân / Áo Bào: đồng minh khác sắp chết vì sát thương.
  if (!options?.skipLieuThan8190 && lethal) {
    const lai = (state.players || []).find((p) => p.seat !== target.seat && isLivingPlayer(p)
      && heroHasSkill(p, "LIEU_THAN") && areTeammatesInState(state, p.seat, target.seat));
    if (lai) {
      const aoBaoReady = heroHasSkill(lai, "AO_BAO") && !s8190(lai).aoBaoUsed;
      s8190Prompt(state, "LIEU_THAN", lai.seat, target.seat,
        `🧥 ${target.generalName} sắp chết vì ${finalDamage} sát thương: ${lai.generalName} có thể [Liều Thân] tự giảm 1 Máu gánh toàn bộ sát thương thay đồng minh${aoBaoReady ? ", hoặc [Áo Bào] (1 lần/trận) chuyển toàn bộ sát thương sang mình, đồng minh hồi 1 máu và rút 1 lá" : ""}. Hết giờ sẽ không gánh thay.`,
        { kind: "LIEU_THAN", damage, aoBaoReady, title: "🧥 LIỀU THÂN / ÁO BÀO: GÁNH THAY?", confirmText: "🧥 GÁNH THAY ĐỒNG MINH", passText: "KHÔNG GÁNH THAY",
          options: [...(aoBaoReady ? [{ id: "AO_BAO", label: "🧥 Áo Bào: chuyển sát thương, đồng minh hồi 1 + rút 1" }] : []),
            { id: "LIEU_THAN", label: "🧥 Liều Thân: tự giảm 1 Máu gánh toàn bộ" },
            { id: "DECLINE", label: "Không gánh thay" }] });
      return { finalDamage: 0, enteredNearDeath: false, pendingSkill8190: true };
    }
  }
  // Mắng Giặc: sát thương của người khác khiến mình hấp hối.
  if (!options?.skipMangGiac8190 && lethal && heroHasSkill(target, "MANG_GIAC")
      && !s8190(target).mangGiacUsed && attackerSeat > 0 && attackerSeat !== target.seat) {
    const attacker = s8190Player(state, attackerSeat);
    if (isLivingPlayer(attacker)) {
      s8190(target).mangGiacUsed = true;
      s8190Prompt(state, "MANG_GIAC", attacker.seat, target.seat,
        `🗣️ ${target.generalName} kích hoạt [Mắng Giặc]: ${attacker.generalName} phải chọn bỏ toàn bộ bài tay, hoặc nhận 1 sát thương không thể Đỡ. Sau đó ${target.generalName} vẫn xét cứu như thường.`,
        { kind: "MANG_GIAC", damage, mangGiacSeat: target.seat });
      return { finalDamage: 0, enteredNearDeath: false, pendingSkill8190: true };
    }
  }
  return null;
}
function s8190ApplyPendingDamage(state, damage, overrides = {}) {
  return applyDamageToPlayer(state, damage.targetSeat, damage.damage, damage.sourceDescription,
    damage.damageElement, damage.isDirectSlashDamage,
    { ...damage.options, ignoreArmor: true, ...overrides });
}
function s8190FinishDamagePrompt(state, result) {
  if (["AWAIT_NEAR_DEATH", "AWAIT_HICH_NGHIA_REVIVE", "AWAIT_TRUNG_KIEN"].includes(state.phase)) {
    return { success: true, state, damageResult: result };
  }
  if (state.phase === "PLAY") return s8190AfterPrompt(state);
  return { success: true, state, damageResult: result };
}
// Trả lời prompt AWAIT_SKILL_8190 (handleRespondAction gọi vào đây).
function s8190Respond(state, respondentSeat, accepted, cardId, targetCardId, cardIds, targetSeat, payload) {
  const pending = state.pendingSkill8190;
  if (!pending || pending.ownerSeat !== Number(respondentSeat)) {
    return { error: "Prompt kỹ năng 81-90 không còn hiệu lực" };
  }
  const respondent = s8190Player(state, respondentSeat);
  let chosenIds = Array.isArray(cardIds) && cardIds.length ? cardIds
    : (Array.isArray(payload?.cardIds) && payload.cardIds.length ? payload.cardIds
      : (cardId ? String(cardId).split("|").map((id) => id.trim()).filter(Boolean) : []));
  const choice8190 = String(payload?.choice || cardId || "");
  // Lựa chọn nhiều bước của người thật (options): chọn từng lá/trang bị.
  if (pending.kind === "DA_TAP_BURN" && choice8190.startsWith("DOUSE:") && !pending.firstDouseId) {
    const firstId = choice8190.slice(6);
    if ((respondent.hand || []).some((c) => c.id === firstId) && (respondent.hand || []).length >= 2) {
      return s8190Prompt(state, "DA_TAP", respondentSeat, pending.targetSeat,
        `🔥 Đã chọn lá thứ nhất dập lửa. Chọn lá tay thứ hai sẽ bỏ; hết giờ hệ thống tự bỏ lá ít giá trị nhất còn lại.`,
        { ...pending, firstDouseId: firstId, title: "🔥 DẠ TẬP: CHỌN LÁ DẬP LỬA THỨ HAI", confirmText: "🔥 BỎ LÁ NÀY DẬP LỬA", passText: "ĐỂ HỆ THỐNG TỰ BỎ",
          options: (respondent.hand || []).filter((c) => c.id !== firstId).map((c) => ({ id: `DOUSE:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}] dập lửa (lá 2/2)` })) });
    }
  }
  if (pending.kind === "DA_TAP_BURN" && pending.firstDouseId) {
    const secondId = choice8190.startsWith("DOUSE:") ? choice8190.slice(6) : "";
    chosenIds = [pending.firstDouseId, secondId].filter(Boolean);
    accepted = true;
  }
  if (pending.kind === "DA_TAP_BURN" && choice8190 === "DECLINE") accepted = false;
  if (pending.kind === "TAM_CONG_TURN" && choice8190.startsWith("DISCARD:")) {
    const discardId = choice8190.slice(8);
    const idx = (respondent.hand || []).findIndex((c) => c.id === discardId);
    if (idx >= 0 && s8190(respondent).duHangMarks.length > 0) {
      discardCard(state, respondent.hand.splice(idx, 1)[0]);
      s8190(respondent).duHangMarks = s8190(respondent).duHangMarks.slice(1);
      recordAction(state, { type: "TAM_CONG_DISCARD", casterSeat: pending.targetSeat, targetSeat: respondentSeat,
        skillActivations: [{ name: "Tâm Công", seat: pending.targetSeat }],
        description: `📜 ${respondent.generalName} bỏ 1 lá tay gỡ 1 dấu [Dụ Hàng] (còn ${s8190(respondent).duHangMarks.length}).` });
      if (s8190(respondent).duHangMarks.length > 0 && (respondent.hand || []).length > 0) {
        return s8190Prompt(state, "TAM_CONG", respondentSeat, pending.targetSeat,
          `📜 Còn ${s8190(respondent).duHangMarks.length} dấu [Dụ Hàng]: bỏ thêm 1 lá tay để gỡ tiếp, hoặc giữ dấu còn lại. Hết giờ sẽ giữ dấu.`,
          { ...pending, title: "📜 TÂM CÔNG: GỠ TIẾP HAY GIỮ?", confirmText: "📜 BỎ LÁ NÀY GỠ 1 DẤU", passText: "GIỮ DẤU CÒN LẠI",
            options: [...(respondent.hand || []).map((c) => ({ id: `DISCARD:${c.id}`, label: `🖐️ Bỏ [${s6170CardLabel(c)}] gỡ 1 dấu` })),
              { id: "KEEP", label: `Giữ ${s8190(respondent).duHangMarks.length} dấu còn lại` }] });
      }
      s8190ClearPrompt(state); state.phase = "PLAY"; state.waitingTargetSeat = 0; state.waitingReactionType = "NONE"; state.waitingTimer = 0;
      return s8190AfterPrompt(state, pending.resume);
    }
  }
  if (pending.kind === "TAM_CONG_TURN" && (choice8190 === "KEEP" || choice8190 === "DECLINE")) accepted = false;
  if (pending.kind === "TAM_CONG_GIVE" && choice8190.startsWith("GIVE:") && !pending.firstGiveId) {
    const firstId = choice8190.slice(5);
    if ((respondent.hand || []).some((c) => c.id === firstId) && (respondent.hand || []).length >= 2) {
      return s8190Prompt(state, "TAM_CONG", respondentSeat, pending.targetSeat,
        `📜 Đã chọn lá thứ nhất sẽ giao. Chọn lá tay thứ hai; hết giờ hệ thống tự giao lá ít giá trị nhất còn lại.`,
        { ...pending, firstGiveId: firstId, title: "📜 TÂM CÔNG: CHỌN LÁ GIAO THỨ HAI", confirmText: "📜 GIAO LÁ NÀY", passText: "ĐỂ HỆ THỐNG TỰ GIAO",
          options: (respondent.hand || []).filter((c) => c.id !== firstId).map((c) => ({ id: `GIVE:${c.id}`, label: `🖐️ Giao [${s6170CardLabel(c)}] (lá 2/2)` })) });
    }
  }
  if (pending.kind === "TAM_CONG_GIVE" && pending.firstGiveId) {
    const secondId = choice8190.startsWith("GIVE:") ? choice8190.slice(5) : "";
    chosenIds = [pending.firstGiveId, secondId].filter(Boolean); accepted = true;
  }
  if (pending.kind === "TAM_CONG_GIVE" && choice8190.startsWith("EQUIP:")) {
    targetCardId = choice8190.slice(6); chosenIds = [targetCardId]; accepted = true;
  }
  if (pending.kind === "CAU_PHONG" && choice8190.startsWith("ACCEPT_RETURN:")) {
    accepted = true; chosenIds = [choice8190.slice("ACCEPT_RETURN:".length)];
  }
  if (pending.kind === "CAU_PHONG" && choice8190.startsWith("REFUSE_DISCARD:")) {
    accepted = false; chosenIds = [choice8190.slice("REFUSE_DISCARD:".length)];
  }
  if (pending.kind === "CAU_PHONG" && choice8190 === "ACCEPT") accepted = true;
  if (pending.kind === "CAU_PHONG" && choice8190 === "REFUSE") accepted = false;
  if (pending.kind === "LIEU_THAN" && choice8190 === "DECLINE") accepted = false;
  if (pending.kind === "LIEU_THAN" && (choice8190 === "AO_BAO" || choice8190 === "LIEU_THAN")) accepted = true;
  s8190ClearPrompt(state);
  state.phase = "PLAY";
  state.waitingTargetSeat = 0;
  state.waitingReactionType = "NONE";
  state.waitingTimer = 0;

  if (pending.kind === "DA_TAP_BURN") {
    const victim = respondent;
    const mark = s8190(victim).fireMark;
    const equipIdx = mark ? (victim.equipments || []).findIndex((e) => e.id === mark.equipId) : -1;
    s8190(victim).fireMark = null;
    if (accepted && (victim.hand || []).length >= 2) {
      s8190DiscardFromHand(state, victim, 2, chosenIds);
      recordAction(state, {
        type: "DA_TAP_DOUSED", casterSeat: victim.seat, targetSeat: pending.targetSeat,
        skillActivations: [{ name: "Dạ Tập", seat: victim.seat }],
        description: `🔥 ${victim.generalName} bỏ 2 lá tay dập lửa [Dạ Tập], giữ lại trang bị.`
      });
    } else if (equipIdx >= 0) {
      const burned = victim.equipments.splice(equipIdx, 1)[0];
      discardCard(state, burned);
      recordAction(state, {
        type: "DA_TAP_BURNED", casterSeat: pending.targetSeat, targetSeat: victim.seat, cardId: burned.id, cardName: burned.name,
        skillActivations: [{ name: "Dạ Tập", seat: pending.targetSeat }],
        description: `🔥 Dấu [Lửa] [Dạ Tập] đốt bỏ ${formatCardText(burned)} của ${victim.generalName}!`
      });
    }
    return s8190AfterPrompt(state, pending.resume);
  }

  if (pending.kind === "TAM_CONG_TURN" || pending.kind === "TAM_CONG_GIVE") {
    const marked = respondent;
    const owner = s8190Player(state, pending.targetSeat);
    const marks = s8190(marked).duHangMarks;
    if (pending.kind === "TAM_CONG_GIVE") {
      const equipId = targetCardId || payload?.equipId || (String(payload?.choice || "").startsWith("EQUIP:") ? String(payload.choice).slice(6) : (chosenIds.length === 1 && (marked.equipments || []).some((e) => e.id === chosenIds[0]) ? chosenIds[0] : null));
      const equipIdx = equipId ? (marked.equipments || []).findIndex((e) => e.id === equipId) : -1;
      let givenDesc = "";
      if (equipIdx >= 0 && owner) {
        const equip = marked.equipments.splice(equipIdx, 1)[0];
        owner.hand.push(equip);
        givenDesc = `giao trang bị ${formatCardText(equip)}`;
      } else if (owner) {
        const giveCount = Math.min(2, (marked.hand || []).length);
        const wanted = chosenIds.filter((id) => (marked.hand || []).some((c) => c.id === id));
        const sorted = s8190Cheapest(state, marked, marked.hand);
        const giveIds = [...new Set([...wanted, ...sorted.map((c) => c.id)])].slice(0, giveCount);
        for (const id of giveIds) {
          owner.hand.push(marked.hand.splice(marked.hand.findIndex((c) => c.id === id), 1)[0]);
        }
        givenDesc = `giao ${giveCount} lá tay`;
      }
      s8190(marked).duHangMarks = [];
      recordAction(state, {
        type: "TAM_CONG_GIVE", casterSeat: pending.targetSeat, targetSeat: marked.seat,
        skillActivations: [{ name: "Tâm Công", seat: pending.targetSeat }],
        description: `📜 ${marked.generalName} đủ 3 dấu [Dụ Hàng], ${givenDesc} cho ${owner?.generalName || "Nguyễn Trãi"} và gỡ hết dấu.`
      });
    } else if (accepted && marks.length > 0 && (marked.hand || []).length > 0) {
      const discardCount = Math.min(marks.length, marked.hand.length,
        chosenIds.length ? chosenIds.length : marks.length);
      s8190DiscardFromHand(state, marked, discardCount, chosenIds);
      s8190(marked).duHangMarks = marks.slice(discardCount);
      recordAction(state, {
        type: "TAM_CONG_DISCARD", casterSeat: pending.targetSeat, targetSeat: marked.seat,
        skillActivations: [{ name: "Tâm Công", seat: pending.targetSeat }],
        description: `📜 ${marked.generalName} bỏ ${discardCount} lá tay gỡ ${discardCount} dấu [Dụ Hàng] (còn ${s8190(marked).duHangMarks.length}).`
      });
    } else {
      recordAction(state, {
        type: "TAM_CONG_KEEP", casterSeat: pending.targetSeat, targetSeat: marked.seat,
        skillActivations: [{ name: "Tâm Công", seat: pending.targetSeat }],
        description: `📜 ${marked.generalName} giữ ${marks.length} dấu [Dụ Hàng].`
      });
    }
    return s8190AfterPrompt(state, pending.resume);
  }

  if (pending.kind === "CAU_PHONG") {
    const enemy = respondent;
    const owner = s8190Player(state, pending.casterSeat);
    const letter = pending.card;
    if (!owner || !letter) { if (letter) discardCard(state, letter, false); return s8190AfterPrompt(state); }
    if (accepted) {
      enemy.hand.push(letter);
      if (s8190IsScroll(letter) || Number(letter.category) === CARD_CATEGORIES.EQUIPMENT) {
        drawCards(state, owner.seat, 2);
        recordAction(state, {
          type: "CAU_PHONG_ACCEPTED", casterSeat: owner.seat, targetSeat: enemy.seat, cardId: letter.id, cardName: letter.name,
          skillActivations: [{ name: "Cầu Phong", seat: owner.seat }],
          description: `✉️ ${enemy.generalName} nhận [Quốc Thư], lật ra ${formatCardText(letter)} và giữ lá; ${owner.generalName} rút 2 lá.`
        });
      } else {
        const returnId = chosenIds.find((id) => id !== letter.id && (enemy.hand || []).some((c) => c.id === id));
        const candidates = (enemy.hand || []).filter((c) => c.id !== letter.id);
        const returned = returnId
          ? enemy.hand.splice(enemy.hand.findIndex((c) => c.id === returnId), 1)[0]
          : (candidates.length ? enemy.hand.splice(enemy.hand.findIndex((c) => c.id === s8190Cheapest(state, enemy, candidates)[0].id), 1)[0] : null);
        if (returned) owner.hand.push(returned);
        recordAction(state, {
          type: "CAU_PHONG_BASIC", casterSeat: owner.seat, targetSeat: enemy.seat, cardId: letter.id, cardName: letter.name,
          skillActivations: [{ name: "Cầu Phong", seat: owner.seat }],
          description: `✉️ ${enemy.generalName} nhận [Quốc Thư], lật ra bài cơ bản ${formatCardText(letter)} nên phải trả ${owner.generalName} 1 lá tay.`
        });
      }
    } else {
      if ((enemy.hand || []).length > 0) s8190DiscardFromHand(state, enemy, 1, chosenIds);
      owner.hand.push(letter);
      recordAction(state, {
        type: "CAU_PHONG_REFUSED", casterSeat: owner.seat, targetSeat: enemy.seat,
        skillActivations: [{ name: "Cầu Phong", seat: owner.seat }],
        description: `✉️ ${enemy.generalName} từ chối [Quốc Thư], bỏ 1 lá tay; ${owner.generalName} thu Quốc Thư về.`
      });
    }
    return s8190AfterPrompt(state);
  }

  if (pending.kind === "KHU_MAT_FLIP") {
    const owner = respondent;
    const ally = s8190Player(state, pending.targetSeat);
    const matLenh = s8190(owner).khuMat;
    if (accepted && matLenh) {
      s8190(owner).khuMat = null;
      const card = matLenh.card;
      discardCard(state, card);
      if (isDodge(card) || Number(card.subType) === CARD_SUBTYPES.FLAWLESS_DEFENSE) {
        recordAction(state, {
          type: "KHU_MAT_NEGATE", casterSeat: owner.seat, targetSeat: pending.targetSeat, cardId: card.id, cardName: card.name,
          skillActivations: [{ name: "Khu Mật", seat: owner.seat }],
          description: `📜 ${owner.generalName} lật [Mật Lệnh] là ${formatCardText(card)}, dùng như lá đó hóa giải đòn Trảm nhắm ${ally?.generalName || "đồng minh"}!`
        });
        s8190SlashEnded(state);
        if (state.phase === "PLAY") {
          if (!continueLienChau(state)) resetWaitingState(state);
        }
        return { success: true, state };
      }
      if (ally && isLivingPlayer(ally)) drawCards(state, ally.seat, 1);
      recordAction(state, {
        type: "KHU_MAT_DRAW", casterSeat: owner.seat, targetSeat: pending.targetSeat, cardId: card.id, cardName: card.name,
        skillActivations: [{ name: "Khu Mật", seat: owner.seat }],
        description: `📜 ${owner.generalName} lật [Mật Lệnh] là ${formatCardText(card)} (không phải Đỡ/Diệu Kế): ${ally?.generalName || "đồng minh"} rút 1 lá, Mật Lệnh bị bỏ.`
      });
    }
    return startSlashResolution(state, pending.slashCard, pending.casterSeat, pending.targetSeat, pending.options);
  }

  if (pending.kind === "MA_YEN_TRIGGER") {
    const owner = respondent;
    const attacker = s8190Player(state, pending.targetSeat);
    const phucBinh = s8190(owner).maYen;
    if (accepted && phucBinh && isLivingPlayer(attacker)) {
      s8190(owner).maYen = null;
      discardCard(state, phucBinh.card);
      recordAction(state, {
        type: "MA_YEN_TRIGGERED", casterSeat: owner.seat, targetSeat: attacker.seat, cardId: phucBinh.card.id, cardName: phucBinh.card.name,
        skillActivations: [{ name: "Mã Yên", seat: owner.seat }],
        description: `🐎 ${owner.generalName} lật [Phục Binh] ${formatCardText(phucBinh.card)} kích hoạt [Mã Yên], gây 1 sát thương cho ${attacker.generalName}!`
      });
      const result = applyDamageToPlayer(state, attacker.seat, 1, "Mã Yên", "NORMAL", false,
        { attackerSeat: owner.seat, skip8190: true });
      return s8190FinishDamagePrompt(state, result);
    }
    return s8190AfterPrompt(state);
  }

  if (pending.kind === "CHI_LINH") {
    const damage = pending.damage;
    if (accepted && (respondent.hand || []).length > 0) {
      s8190MarkUsed(respondent, "ChiLinh8190");
      s8190DiscardFromHand(state, respondent, 1, chosenIds);
      s8190(respondent).chiLinhDraw = true;
      recordAction(state, {
        type: "CHI_LINH_TRIGGERED", casterSeat: respondent.seat, targetSeat: damage.attackerSeat,
        skillActivations: [{ name: "Chí Linh", seat: respondent.seat }],
        description: `⛰️ ${respondent.generalName} kích hoạt [Chí Linh], bỏ 1 lá rút lui giảm sát thương đi 1 và sẽ rút 1 lá đầu lượt sau.`
      });
      const reduced = Math.max(0, damage.damage - 1);
      if (reduced <= 0) return s8190AfterPrompt(state);
      const result = s8190ApplyPendingDamage(state, { ...damage, damage: reduced }, { skipChiLinh8190: true });
      return s8190FinishDamagePrompt(state, result);
    }
    const result = s8190ApplyPendingDamage(state, damage, { skipChiLinh8190: true });
    return s8190FinishDamagePrompt(state, result);
  }

  if (pending.kind === "LIEU_THAN") {
    const damage = pending.damage;
    const ally = s8190Player(state, damage.targetSeat);
    const wantAoBao = accepted && (cardId === "AO_BAO" || payload?.choice === "AO_BAO" || payload?.skill === "AO_BAO" || payload?.aoBao === true);
    if (wantAoBao && pending.aoBaoReady && !s8190(respondent).aoBaoUsed) {
      s8190(respondent).aoBaoUsed = true;
      recordAction(state, {
        type: "AO_BAO_TRIGGERED", casterSeat: respondent.seat, targetSeat: damage.targetSeat,
        skillActivations: [{ name: "Áo Bào", seat: respondent.seat }],
        description: `🧥 ${respondent.generalName} kích hoạt [Áo Bào], khoác bào thay ${ally?.generalName || "đồng minh"}: chuyển toàn bộ ${damage.damage} sát thương chí tử sang mình, đồng minh hồi 1 máu và rút 1 lá.`
      });
      if (ally && isLivingPlayer(ally)) {
        if (healPlayerHp(state, ally, 1, respondent.seat) > 0) triggerKhuyenNong(state, ally.seat);
        drawCards(state, ally.seat, 1);
      }
      const result = applyDamageToPlayer(state, respondent.seat, damage.damage, "Áo Bào",
        damage.damageElement, damage.isDirectSlashDamage,
        { ...damage.options, skipLieuThan8190: true, skipDamageBonuses: true });
      return s8190FinishDamagePrompt(state, result);
    }
    if (accepted) {
      recordAction(state, {
        type: "LIEU_THAN_TRIGGERED", casterSeat: respondent.seat, targetSeat: damage.targetSeat,
        skillActivations: [{ name: "Liều Thân", seat: respondent.seat }],
        description: `🧥 ${respondent.generalName} kích hoạt [Liều Thân], tự giảm 1 Máu gánh toàn bộ ${damage.damage} sát thương thay ${ally?.generalName || "đồng minh"}!`
      });
      const result = applyDamageToPlayer(state, respondent.seat, damage.damage + 1, "Liều Thân",
        damage.damageElement, damage.isDirectSlashDamage,
        { ...damage.options, skipLieuThan8190: true, skipDamageBonuses: true, ignoreArmor: true });
      return s8190FinishDamagePrompt(state, result);
    }
    const result = s8190ApplyPendingDamage(state, damage, { skipLieuThan8190: true });
    return s8190FinishDamagePrompt(state, result);
  }

  if (pending.kind === "MANG_GIAC") {
    const damage = pending.damage;
    const attacker = respondent;
    if (accepted) {
      const count = (attacker.hand || []).length;
      for (const card of (attacker.hand || []).splice(0)) discardCard(state, card, false);
      recordAction(state, {
        type: "MANG_GIAC_DISCARD_ALL", casterSeat: pending.mangGiacSeat, targetSeat: attacker.seat,
        skillActivations: [{ name: "Mắng Giặc", seat: pending.mangGiacSeat }],
        description: `🗣️ ${attacker.generalName} chọn bỏ toàn bộ ${count} lá bài tay trước [Mắng Giặc].`
      });
    } else {
      recordAction(state, {
        type: "MANG_GIAC_TAKE_DAMAGE", casterSeat: pending.mangGiacSeat, targetSeat: attacker.seat,
        skillActivations: [{ name: "Mắng Giặc", seat: pending.mangGiacSeat }],
        description: `🗣️ ${attacker.generalName} chọn nhận 1 sát thương không thể Đỡ từ [Mắng Giặc].`
      });
      applyDamageToPlayer(state, attacker.seat, 1, "Mắng Giặc", "NORMAL", false,
        { attackerSeat: pending.mangGiacSeat, skip8190: true, ignoreArmor: true });
      if (state.phase !== "PLAY") {
        // Nguồn sát thương hấp hối trước: sát thương gốc vẫn giáng sau khi
        // luồng cứu của họ xong (pendingAfterNearDeath do engine xử lý tiếp
        // qua s8190ResumeAfterNearDeath nếu còn).
        state.s8190DeferredDamage = damage;
        return { success: true, state };
      }
    }
    const result = s8190ApplyPendingDamage(state, damage, { skipMangGiac8190: true });
    return s8190FinishDamagePrompt(state, result);
  }

  return s8190AfterPrompt(state);
}
// Sát thương gốc bị hoãn vì nguồn sát thương hấp hối bởi Mắng Giặc.
function s8190ResumeDeferredDamage(state) {
  const damage = state.s8190DeferredDamage;
  if (!damage || state.phase !== "PLAY" || state.status === "FINISHED") { state.s8190DeferredDamage = null; return null; }
  state.s8190DeferredDamage = null;
  const result = s8190ApplyPendingDamage(state, damage, { skipMangGiac8190: true });
  return s8190FinishDamagePrompt(state, result);
}
// Kỹ năng chủ động 81-90 qua handleUseSkill. Trả null nếu không phải skill này.
function s8190UseSkill(state, player, norm, targetSeat, cardId, extraData) {
  const seat = player.seat;
  const aliases = {
    MAI_KIEM: ["mai_kiem", "mài kiếm", "mai kiem"], DA_TAP: ["da_tap", "dạ tập", "da tap"],
    VAY_THANH: ["vay_thanh", "vây thành", "vay thanh"], KHU_MAT: ["khu_mat", "khu mật", "khu mat"],
    CAU_PHONG: ["cau_phong", "cầu phong", "cau phong"], BINH_NGO: ["binh_ngo", "bình ngô", "binh ngo"],
    TAM_CONG: ["tam_cong", "tâm công", "tam cong"], THUY_KE: ["thuy_ke", "thủy kế", "thuy ke"],
    DIA_DAO: ["dia_dao", "địa đạo", "dia dao"], MA_YEN: ["ma_yen", "mã yên", "ma yen"]
  };
  const skill = Object.keys(aliases).find((id) => aliases[id].includes(norm));
  if (!skill) return null;
  const name = S8190_NAMES[skill];
  if (skill !== "DIA_DAO" && !heroHasSkill(player, skill)) return { error: `Bạn không có kỹ năng ${name}` };
  if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: `${name} chỉ dùng trong Giai đoạn Ra bài của bạn` };
  const target = s8190Player(state, targetSeat);
  const extra = extraData && typeof extraData === "object" ? extraData : {};
  const cardIds = Array.isArray(extra.cardIds) ? extra.cardIds
    : (cardId ? String(cardId).split("|").map((id) => id.trim()).filter(Boolean) : []);
  const findHand = (predicate) => {
    const byId = (player.hand || []).findIndex((c) => cardIds.includes(c.id) && predicate(c));
    if (byId >= 0) return byId;
    if (cardId) return -1;
    return (player.hand || []).findIndex(predicate);
  };
  const enemyTarget = () => {
    if (!isLivingPlayer(target) || !s8190IsEnemy(state, seat, target.seat)) {
      return { error: `${name} cần chọn 1 địch còn sống` };
    }
    return null;
  };

  if (skill === "MAI_KIEM") {
    const err = enemyTarget(); if (err) return err;
    if (!hasWeaponRange(state, seat, target.seat)) return { error: "Mục tiêu ngoài tầm đánh" };
    if (state.slashesUsedThisTurn >= getBaseMaxSlashes(state, player) && !hasEquippedZhuge(player)) {
      return { error: "Đã dùng hết lượt Trảm trong lượt" };
    }
    const idx = findHand((c) => isWine(c));
    if (idx < 0) return { error: "Mài Kiếm cần 1 lá Miếng Trầu trên tay" };
    const wine = player.hand.splice(idx, 1)[0];
    const slash = { ...wine, name: "Trảm", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_NORMAL, element: "NORMAL", maiKiemUnblockable: true };
    recordAction(state, {
      type: "MAI_KIEM_TRIGGERED", casterSeat: seat, targetSeat: target.seat, cardId: wine.id,
      skillActivations: [{ name, seat }],
      description: `🗡️ ${player.generalName} kích hoạt [Mài Kiếm], dùng Miếng Trầu như Trảm Thường không thể Đỡ nhắm ${target.generalName}!`
    });
    drawCards(state, seat, 2); return startSlashResolution(state, slash, seat, target.seat, {});
  }

  if (skill === "DA_TAP") {
    const err = enemyTarget(); if (err) return err;
    if (s8190Used(player, "DaTap8190")) return { error: "Dạ Tập chỉ dùng 1 lần mỗi lượt" };
    if (getDistance(state, seat, target.seat) > 3) return { error: "Dạ Tập chỉ nhắm địch trong khoảng cách 3" };
    if (s8190(target).fireMark) return { error: "Địch đã có dấu Lửa" };
    if (!(target.equipments || []).length) return { error: "Địch không có trang bị để đặt dấu Lửa" };
    const idx = findHand((c) => s8190IsScroll(c));
    if (idx < 0) return { error: "Dạ Tập cần bỏ 1 lá Cẩm Nang" };
    const equipId = extra.equipId || extra.targetCardId || null;
    const equip = (target.equipments || []).find((e) => e.id === equipId)
      || [...target.equipments].sort((a, b) => aiCardKeepValue(target, b, state) - aiCardKeepValue(target, a, state))[0];
    s8190MarkUsed(player, "DaTap8190");
    discardCard(state, player.hand.splice(idx, 1)[0]);
    s8190(target).fireMark = { ownerSeat: seat, equipId: equip.id }; drawCards(state, seat, 1);
    recordAction(state, {
      type: "DA_TAP_MARK", casterSeat: seat, targetSeat: target.seat,
      skillActivations: [{ name, seat }],
      description: `🌙 ${player.generalName} bỏ 1 Cẩm Nang kích hoạt [Dạ Tập], bí mật đặt dấu [Lửa] lên 1 trang bị của ${target.generalName}. Đầu lượt sau của ${player.generalName} trang bị đó sẽ cháy.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (skill === "VAY_THANH") {
    const err = enemyTarget(); if (err) return err;
    if (s8190Used(player, "VayThanh8190")) return { error: "Vây Thành chỉ dùng 1 lần mỗi lượt" };
    if (s8190(target).vayMarks.length >= 3) return { error: "Địch đã có tối đa 3 dấu Vây" };
    const idx = findHand(() => true);
    if (idx < 0) return { error: "Vây Thành cần bỏ 1 lá bài" };
    s8190MarkUsed(player, "VayThanh8190");
    discardCard(state, player.hand.splice(idx, 1)[0]);
    s8190(target).vayMarks.push(seat); drawCards(state, seat, 1);
    recordAction(state, {
      type: "VAY_THANH_MARK", casterSeat: seat, targetSeat: target.seat,
      skillActivations: [{ name, seat }],
      description: `🏯 ${player.generalName} bỏ 1 lá kích hoạt [Vây Thành], đặt dấu [Vây] lên ${target.generalName} (${s8190(target).vayMarks.length}/3): giới hạn trữ bài -1/dấu, đồng minh của ${player.generalName} tới gần hơn 1/dấu.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (skill === "KHU_MAT") {
    if (s8190(player).khuMat) return { error: "Đã có 1 Mật Lệnh đang úp" };
    const ally = targetSeat ? target : player;
    if (!isLivingPlayer(ally) || !areTeammatesInState(state, seat, ally.seat)) {
      return { error: "Khu Mật cần chọn 1 đồng minh (kể cả mình)" };
    }
    const idx = findHand(() => true);
    if (idx < 0) return { error: "Khu Mật cần đặt 1 lá bài úp" };
    const card = player.hand.splice(idx, 1)[0];
    s8190(player).khuMat = { card, allySeat: ally.seat };
    recordAction(state, {
      type: "KHU_MAT_PLACE", casterSeat: seat, targetSeat: ally.seat,
      skillActivations: [{ name, seat }],
      description: `📜 ${player.generalName} đặt 1 lá úp làm [Mật Lệnh] cho ${ally.generalName}.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (skill === "CAU_PHONG") {
    const err = enemyTarget(); if (err) return err;
    if (s8190Used(player, "CauPhong8190")) return { error: "Cầu Phong chỉ dùng 1 lần mỗi lượt" };
    const idx = findHand(() => true);
    if (idx < 0) return { error: "Cầu Phong cần đưa 1 lá bài úp" };
    s8190MarkUsed(player, "CauPhong8190");
    const card = player.hand.splice(idx, 1)[0];
    return s8190Prompt(state, "CAU_PHONG", target.seat, seat,
      `✉️ ${player.generalName} đưa 1 lá úp làm [Quốc Thư] cho ${target.generalName}: nhận thư (lật lá; nếu là bài cơ bản phải trả 1 lá tay bạn chọn) hay từ chối (bỏ 1 lá tay bạn chọn, Quốc Thư trả về)? Hết giờ hệ thống tự quyết ít thiệt nhất.`,
      { kind: "CAU_PHONG", casterSeat: seat, card, title: "✉️ CẦU PHONG: NHẬN QUỐC THƯ?", confirmText: "✉️ XÁC NHẬN LỰA CHỌN NÀY", passText: "ĐỂ HỆ THỐNG TỰ QUYẾT",
        options: (target.hand || []).length ? [
          ...(target.hand || []).map((c) => ({ id: `ACCEPT_RETURN:${c.id}`, label: `✉️ Nhận thư; nếu cơ bản trả [${s6170CardLabel(c)}]` })),
          ...(target.hand || []).map((c) => ({ id: `REFUSE_DISCARD:${c.id}`, label: `🚫 Từ chối, bỏ [${s6170CardLabel(c)}]` })),
        ] : [{ id: "ACCEPT", label: "✉️ Nhận Quốc Thư" }, { id: "REFUSE", label: "🚫 Từ chối Quốc Thư" }] });
  }

  if (skill === "BINH_NGO" || skill === "TAM_CONG") {
    const err = enemyTarget(); if (err) return err;
    if (s8190Used(player, "BinhNgo8190") || s8190Used(player, "TamCong8190")) {
      return { error: "Lượt dùng Bình Ngô thì không dùng Tâm Công và ngược lại" };
    }
    if (skill === "TAM_CONG") {
      if (s8190(target).duHangMarks.length >= 3) return { error: "Địch đã có tối đa 3 dấu Dụ Hàng" };
      s8190MarkUsed(player, "TamCong8190");
      s8190(target).duHangMarks.push(seat);
      recordAction(state, {
        type: "TAM_CONG_MARK", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name, seat }],
        description: `📜 ${player.generalName} kích hoạt [Tâm Công], đặt dấu [Dụ Hàng] lên ${target.generalName} (${s8190(target).duHangMarks.length}/3).`
      });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (!(target.hand || []).length) return { error: "Mục tiêu không có bài trên tay" };
    const scrollIndexes = [];
    for (const id of cardIds) {
      const idx = (player.hand || []).findIndex((c, i) => c.id === id && s8190IsScroll(c) && !scrollIndexes.includes(i));
      if (idx >= 0) scrollIndexes.push(idx);
    }
    if (scrollIndexes.length < 2 && !cardId) {
      (player.hand || []).forEach((c, i) => {
        if (scrollIndexes.length < 2 && s8190IsScroll(c) && !scrollIndexes.includes(i)) scrollIndexes.push(i);
      });
    }
    if (scrollIndexes.length < 2) return { error: "Bình Ngô cần bỏ 2 lá Cẩm Nang trên tay" };
    s8190MarkUsed(player, "BinhNgo8190");
    const costs = scrollIndexes.sort((a, b) => b - a).map((i) => player.hand.splice(i, 1)[0]);
    for (const card of costs) discardCard(state, card);
    const dropped = (target.hand || []).splice(0);
    for (const card of dropped) discardCard(state, card, false);
    recordAction(state, {
      type: "BINH_NGO_TRIGGERED", casterSeat: seat, targetSeat: target.seat,
      skillActivations: [{ name, seat }],
      description: `📜 ${player.generalName} bỏ 2 Cẩm Nang kích hoạt [Bình Ngô], ${target.generalName} phải bỏ toàn bộ ${dropped.length} lá bài trên tay!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (skill === "THUY_KE") {
    const idx = findHand((c) => cardColor(c.suit) === "ORANGE");
    if (idx < 0) return { error: "Thủy Kế cần 1 lá bài Cam trên tay" };
    const white = player.hand.splice(idx, 1)[0];
    const giacToi = { ...white, name: "Giặc Tới", category: CARD_CATEGORIES.INSTANT_SCROLL, subType: CARD_SUBTYPES.GIAC_TOI, desc: "Ép tất cả người chơi khác phải đánh 1 Trảm hoặc chịu 1 sát thương" };
    recordAction(state, {
      type: "THUY_KE_TRIGGERED", casterSeat: seat, cardId: white.id,
      skillActivations: [{ name, seat }],
      description: `🌊 ${player.generalName} kích hoạt [Thủy Kế], dùng 1 lá Cam như [Giặc Tới] và rút 2 lá bài!`
    });
    drawCards(state, seat, 2); // Thuy Ke buff 11 tuong
    return executeCardEffect(state, giacToi, seat, 0, {});
  }

  if (skill === "DIA_DAO") {
    // Người có Hầm dưới mình: bỏ 1 Cẩm Nang trong lượt của họ để lấp Hầm.
    if (s8190(player).ham && !heroHasSkill(player, "DIA_DAO")) {
      const idx = findHand((c) => s8190IsScroll(c));
      if (idx < 0) return { error: "Lấp Hầm cần bỏ 1 lá Cẩm Nang" };
      discardCard(state, player.hand.splice(idx, 1)[0]);
      s8190(player).ham = null;
      recordAction(state, {
        type: "DIA_DAO_FILL", casterSeat: seat,
        skillActivations: [{ name, seat }],
        description: `🕳️ ${player.generalName} bỏ 1 Cẩm Nang lấp [Hầm] dưới mình.`
      });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (!heroHasSkill(player, "DIA_DAO")) return { error: "Bạn không có kỹ năng Địa Đạo" };
    if (!isLivingPlayer(target) || target.seat === seat) return { error: "Địa Đạo cần chọn 1 người khác còn sống" };
    if (getDistance(state, seat, target.seat) > 2) return { error: "Địa Đạo chỉ đào Hầm dưới người trong khoảng cách 2" };
    if (s8190(target).ham) return { error: "Người này đã có Hầm" };
    const tunnels = state.players.filter((p) => s8190(p).ham?.ownerSeat === seat).length;
    if (tunnels >= 2) return { error: "Đã có tối đa 2 Hầm trên sân" };
    const idx = findHand(() => true);
    if (idx < 0) return { error: "Địa Đạo cần bỏ 1 lá bài để đào Hầm" };
    discardCard(state, player.hand.splice(idx, 1)[0]);
    s8190(target).ham = { ownerSeat: seat };
    recordAction(state, {
      type: "DIA_DAO_DIG", casterSeat: seat, targetSeat: target.seat,
      skillActivations: [{ name, seat }],
      description: `🕳️ ${player.generalName} bỏ 1 lá kích hoạt [Địa Đạo], đào [Hầm] dưới ${target.generalName} (${tunnels + 1}/2). Trảm của ${player.generalName} nhắm ${target.generalName} bỏ qua khoảng cách và Giáp.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (skill === "MA_YEN") {
    if (s8190(player).maYen) return { error: "Đã có 1 Phục Binh đang úp" };
    if (s8190Used(player, "MaYen8190")) return { error: "Mã Yên chỉ dùng 1 lần mỗi vòng" };
    const idx = findHand((c) => isSlash(c));
    if (idx < 0) return { error: "Mã Yên cần đặt 1 lá Trảm úp làm Phục Binh" };
    s8190MarkUsed(player, "MaYen8190");
    const card = player.hand.splice(idx, 1)[0];
    s8190(player).maYen = { card };
    recordAction(state, {
      type: "MA_YEN_PLACE", casterSeat: seat,
      skillActivations: [{ name, seat }],
      description: `🐎 ${player.generalName} đặt 1 lá Trảm úp làm [Phục Binh] [Mã Yên].`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  return null;
}
// AI trả lời prompt 81-90 (handleAIReaction + fallback timeout dùng chung).
function s8190AiRespond(state, aiSeat) {
  const pending = state.pendingSkill8190;
  const ai = s8190Player(state, aiSeat);
  if (!pending || !ai) return { error: "Không có prompt 81-90" };
  const cheapestIds = (count, cards = ai.hand) => s8190Cheapest(state, ai, cards).slice(0, count).map((c) => c.id);
  switch (pending.kind) {
    case "DA_TAP_BURN": {
      const mark = s8190(ai).fireMark;
      const equip = (ai.equipments || []).find((e) => e.id === mark?.equipId);
      const equipValue = equip ? aiCardKeepValue(ai, equip, state) + 25 : 0;
      const douseCost = s8190Cheapest(state, ai, ai.hand).slice(0, 2)
        .reduce((sum, c) => sum + aiCardKeepValue(ai, c, state), 0);
      const douse = (ai.hand || []).length >= 2 && equipValue > douseCost;
      return handleRespondAction(state, aiSeat, douse, null, null, douse ? cheapestIds(2) : null);
    }
    case "TAM_CONG_TURN": {
      const marks = s8190(ai).duHangMarks.length;
      // Bỏ bài rẻ để gỡ dấu khi sắp đủ 3 hoặc tay nhiều bài rẻ.
      const cheap = s8190Cheapest(state, ai, ai.hand).filter((c) => aiCardKeepValue(ai, c, state) < 40);
      const discardCount = Math.min(marks, cheap.length, marks >= 2 ? marks : Math.max(0, cheap.length - 1));
      return handleRespondAction(state, aiSeat, discardCount > 0, null, null,
        discardCount > 0 ? cheapestIds(discardCount) : null);
    }
    case "TAM_CONG_GIVE": {
      const equip = [...(ai.equipments || [])].sort((a, b) =>
        aiCardKeepValue(ai, a, state) - aiCardKeepValue(ai, b, state))[0];
      const handCost = s8190Cheapest(state, ai, ai.hand).slice(0, 2)
        .reduce((sum, c) => sum + aiCardKeepValue(ai, c, state), 0);
      if (equip && ((ai.hand || []).length < 2 || aiCardKeepValue(ai, equip, state) + 20 < handCost)) {
        return handleRespondAction(state, aiSeat, true, null, equip.id);
      }
      return handleRespondAction(state, aiSeat, true, null, null, cheapestIds(2));
    }
    case "CAU_PHONG": {
      // Nhận thư khi tay ít bài (kỳ vọng Cẩm Nang/trang bị hoặc đổi bài),
      // từ chối khi tay nhiều bài tốt và chỉ phải bỏ 1 lá rẻ.
      const accept = (ai.hand || []).length <= 3;
      return handleRespondAction(state, aiSeat, accept, null, null, accept ? null : cheapestIds(1));
    }
    case "KHU_MAT_FLIP": {
      const card = s8190(ai).khuMat?.card;
      const ally = s8190Player(state, pending.targetSeat);
      const negates = card && (isDodge(card) || Number(card.subType) === CARD_SUBTYPES.FLAWLESS_DEFENSE);
      const allyHandPublic = !String(state.modeId || "").startsWith("dynasty_") || ally?.seat === aiSeat;
      const allyHasDodge = allyHandPublic ? (ally?.hand || []).some((c) => isDodge(c))
        : (ally?.hand?.length || 0) >= 4;
      const flip = Boolean(negates && (!allyHasDodge || (ally && ally.hp <= 1)))
        || Boolean(!negates && ally && ally.hp <= 1 && !allyHasDodge);
      return handleRespondAction(state, aiSeat, flip, null);
    }
    case "MA_YEN_TRIGGER":
      return handleRespondAction(state, aiSeat, true, null);
    case "CHI_LINH":
      return handleRespondAction(state, aiSeat, true, null, null, cheapestIds(1));
    case "LIEU_THAN": {
      const damage = pending.damage?.damage || 1;
      if (pending.aoBaoReady && ai.hp > damage) {
        return handleRespondAction(state, aiSeat, true, "AO_BAO");
      }
      const survive = ai.hp > damage + 1;
      const ally = s8190Player(state, pending.damage?.targetSeat);
      const accept = survive || (ai.hp > 1 && ally && ally.hp <= 1 && (ai.hand || []).some((c) => isPeach(c)));
      return handleRespondAction(state, aiSeat, Boolean(accept), null);
    }
    case "MANG_GIAC": {
      const handValue = (ai.hand || []).reduce((sum, c) => sum + aiCardKeepValue(ai, c, state), 0);
      const discardAll = ai.hp <= 1 || handValue < 45;
      return handleRespondAction(state, aiSeat, discardAll, null);
    }
    default:
      return handleRespondAction(state, aiSeat, false, null);
  }
}
// Sanitize skillState8190: dấu công khai, lá úp chỉ chủ thấy.
function s8190Sanitize(player, viewerSeat) {
  const s = s8190(player);
  const own = Number(viewerSeat) === player.seat;
  return {
    fireMark: s.fireMark ? { ownerSeat: s.fireMark.ownerSeat, equipId: Number(viewerSeat) === s.fireMark.ownerSeat ? s.fireMark.equipId : null } : null,
    vayMarks: [...s.vayMarks],
    duHangMarks: [...s.duHangMarks],
    ham: s.ham ? { ownerSeat: s.ham.ownerSeat } : null,
    khuMat: s.khuMat ? { allySeat: s.khuMat.allySeat, card: own ? cardSummary(s.khuMat.card) : { id: "HIDDEN", name: "Mật Lệnh" } } : null,
    maYen: s.maYen ? { card: own ? cardSummary(s.maYen.card) : { id: "HIDDEN", name: "Phục Binh" } } : null,
    chiLinhDraw: s.chiLinhDraw,
    mangGiacUsed: s.mangGiacUsed,
    aoBaoUsed: s.aoBaoUsed
  };
}


// ===== Chữa bệnh skill đợt 1 (10 tướng nhóm A) =====
// Cơ chế tối thiểu chạy được, không thêm pha prompt mới (tránh treo trận):
// lựa chọn của người chơi qua handleUseSkill (targetSeat/cardId/extraData),
// còn lại tự động theo mặc định ghi rõ trong mô tả skill (hết giờ = mặc định).
function c1(p) {
  if (!p.chua1 || typeof p.chua1 !== "object") p.chua1 = {};
  const s = p.chua1;
  s.luy = Array.isArray(s.luy) ? s.luy : [];
  s.bai = Array.isArray(s.bai) ? s.bai : [];
  s.kho = s.kho && typeof s.kho === "object" ? s.kho : {};
  s.giap = Array.isArray(s.giap) ? s.giap : [];
  s.luong = Array.isArray(s.luong) ? s.luong : [];
  s.guess = s.guess && typeof s.guess === "object" ? s.guess : {};
  s.stanceUsed = Array.isArray(s.stanceUsed) ? s.stanceUsed : [];
  s.taxedSeats = Array.isArray(s.taxedSeats) ? s.taxedSeats : [];
  return s;
}
function c1Owner(state, skill) {
  return (state.players || []).find((p) => isLivingPlayer(p) && heroHasSkill(p, skill)) || null;
}
function c1IsRed(card) { return ["RED", "ORANGE"].includes(cardColor(card?.suit)); }
function c1IsBlack(card) { return ["BLACK", "BLUE"].includes(cardColor(card?.suit)); }
function c1Kind(card) {
  if (isSlash(card)) return "SLASH";
  if (card?.category === CARD_CATEGORIES.EQUIPMENT) return "EQUIP";
  if ([CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(card?.category)) return "SCROLL";
  return "BASIC";
}
function c1CheapestIdx(state, player, pred = () => true, excludeId = "") {
  let best = -1, bestVal = Infinity;
  (player.hand || []).forEach((c, i) => {
    if (c.id === excludeId || !pred(c)) return;
    const v = aiCardKeepValue(player, c, state);
    if (v < bestVal) { bestVal = v; best = i; }
  });
  return best;
}
function c1DiscardCheapest(state, player, count = 1, excludeId = "") {
  let done = 0;
  while (done < count && (player.hand || []).length) {
    const idx = c1CheapestIdx(state, player, () => true, excludeId);
    if (idx < 0) break;
    discardCard(state, player.hand.splice(idx, 1)[0]);
    done++;
  }
  return done;
}
function c1TakeCheapest(state, player, pred = () => true) {
  const idx = c1CheapestIdx(state, player, pred);
  return idx < 0 ? null : player.hand.splice(idx, 1)[0];
}
function c1Log(state, type, casterSeat, targetSeat, skillName, description) {
  recordAction(state, { type, casterSeat, targetSeat,
    skillActivations: skillName ? [{ name: skillName, seat: casterSeat }] : [], description });
}
function c1Enemies(state, seat) {
  return state.players.filter((p) => isLivingPlayer(p) && p.seat !== seat && !areTeammatesInState(state, seat, p.seat));
}
function c1Allies(state, seat, includeSelf = false) {
  return state.players.filter((p) => isLivingPlayer(p) && (includeSelf || p.seat !== seat) && areTeammatesInState(state, seat, p.seat));
}
function c1HiddenCards(p) {
  const s = p.chua1 || {};
  return [...(s.luy || []).map((x) => x.card), ...(s.bai || []),
    ...(s.cong?.card ? [s.cong.card] : []),
    ...Object.values(s.kho || {}).filter(Boolean),
    ...(s.luong || []).map((x) => x.card)].filter(Boolean);
}
function c1Init(state) {
  for (const p of state.players) {
    if (!isLivingPlayer(p)) continue;
    if (heroHasSkill(p, "LAP_TRIEU")) {
      const allies = c1Allies(state, p.seat);
      c1(p).anVanSeat = allies[0]?.seat || 0;
      c1(p).anVoSeat = allies[1]?.seat || 0;
      c1Log(state, "LAP_TRIEU_INIT", p.seat, p.seat, "Lập Triều",
        `🏯 <b>${p.generalName}</b> [Lập Triều] phong chức Quan Văn ghế ${c1(p).anVanSeat || 'trống tại triều'}, chức Quan Võ ghế ${c1(p).anVoSeat || 'trống tại triều'}.`);
    }
    if (heroHasSkill(p, "GIAP_XA")) {
      const others = state.players.filter((x) => isLivingPlayer(x) && x.seat !== p.seat)
        .sort((a, b) => (areTeammatesInState(state, p.seat, b.seat) ? 1 : 0) - (areTeammatesInState(state, p.seat, a.seat) ? 1 : 0));
      c1(p).giap = [p.seat, ...(others[0] ? [others[0].seat] : [])];
      c1Log(state, "GIAP_XA_INIT", p.seat, p.seat, "Giáp Xã",
        `📜 <b>${p.generalName}</b> [Giáp Xã] đặt dấu Giáp lên ghế ${c1(p).giap.join(", ")}.`);
    }
    if (heroHasSkill(p, "CAI_CONG")) c1PlaceCong(state, p);
  }
}
function c1PlaceCong(state, p, targetSeat = 0, cardId = null) {
  const s = c1(p);
  if (s.cong || !(p.hand || []).length) return false;
  const enemies = c1Enemies(state, p.seat);
  const target = state.players.find((x) => x.seat === Number(targetSeat) && isLivingPlayer(x) && x.seat !== p.seat)
    || enemies.sort((a, b) => b.hand.length - a.hand.length)[0]
    || state.players.find((x) => isLivingPlayer(x) && x.seat !== p.seat);
  if (!target) return false;
  let card = null;
  if (cardId) { const i = p.hand.findIndex((c) => c.id === cardId); if (i >= 0) card = p.hand.splice(i, 1)[0]; }
  if (!card) card = c1TakeCheapest(state, p);
  if (!card) return false;
  s.cong = { card, targetSeat: target.seat };
  c1Log(state, "CAI_CONG_PLACE", p.seat, target.seat, "Cài Cổng",
    `🚪 <b>${p.generalName}</b> [Cài Cổng] đặt 1 lá úp trước <b>${target.generalName}</b>.`);
  return true;
}
function c1PlaceLuy(state, dao, contributor, cardId = null) {
  const s = c1(dao);
  if (s.luy.length >= 3 || s.tuChien > 0 || !(contributor.hand || []).length) return false;
  let card = null;
  if (cardId) { const i = contributor.hand.findIndex((c) => c.id === cardId); if (i >= 0) card = contributor.hand.splice(i, 1)[0]; }
  if (!card) {
    const di = contributor.hand.findIndex((c) => isDodge(c));
    card = di >= 0 ? contributor.hand.splice(di, 1)[0] : c1TakeCheapest(state, contributor);
  }
  if (!card) return false;
  s.luy.push({ card, ownerSeat: contributor.seat });
  c1Log(state, "GIU_LANG_PLACE", contributor.seat, dao.seat, "Giữ Làng",
    `🧱 <b>${contributor.generalName}</b> góp 1 lá úp vào Lũy [Giữ Làng] của <b>${dao.generalName}</b> (${s.luy.length}/3).`);
  return true;
}
function c1DeclareTuChien(state, dao) {
  const s = c1(dao);
  if (s.tuChienUsed || s.tuChien > 0) return false;
  s.tuChienUsed = true; s.tuChien = 2;
  c1Log(state, "TU_CHIEN_DECLARE", dao.seat, dao.seat, "Tử Chiến",
    `⚔️ <b>${dao.generalName}</b> tuyên bố [Tử Chiến]: Trảm không giới hạn khoảng cách, bị Đỡ thì mục tiêu bỏ thêm 1 lá, không hồi máu/đặt Lũy.`);
  return true;
}
function c1BinhThue(state, khuc, richSeat = 0, poorSeat = 0) {
  const s = c1(khuc);
  const round = Math.floor((state.turnNumber || state.turnIndex || 0) / Math.max(1, state.players.length));
  if (s.binhThueRound === round) return false;
  const living = state.players.filter(isLivingPlayer);
  let rich = living.find((p) => p.seat === Number(richSeat));
  let poor = living.find((p) => p.seat === Number(poorSeat));
  if (!rich || !poor || rich.hand.length - poor.hand.length < 2) {
    // Mặc định an toàn cân bằng (kể cả 1v1): chỉ thu từ địch giàu sang đội mình nghèo,
    // hoặc tự san cho đồng minh nghèo; không bao giờ thuế đồng minh sang địch.
    const richEnemies = c1Enemies(state, khuc.seat).sort((a, b) => b.hand.length - a.hand.length);
    const poorTeam = c1Allies(state, khuc.seat, true).sort((a, b) => a.hand.length - b.hand.length);
    rich = richEnemies[0]; poor = poorTeam[0];
    if (!rich || !poor || rich.hand.length - poor.hand.length < 2) {
      rich = khuc; poor = c1Allies(state, khuc.seat).sort((a, b) => a.hand.length - b.hand.length)[0];
      if (!poor || rich.hand.length - poor.hand.length < 2) return false;
    }
  }
  const count = Math.min(2, Math.floor((rich.hand.length - poor.hand.length) / 2));
  if (count <= 0) return false;
  s.binhThueRound = round;
  khuc.c1NoSlash = true;
  if (!s.taxedSeats.includes(rich.seat)) s.taxedSeats.push(rich.seat);
  if (s.taxedSeats.length >= 3) s.khoanGian = true;
  const moved = [];
  for (let i = 0; i < count; i++) { const c = c1TakeCheapest(state, rich); if (c) moved.push(c); }
  poor.hand.push(...moved);
  c1Log(state, "BINH_THUE_TAX", khuc.seat, poor.seat, "Bình Thuế",
    `📜 <b>${khuc.generalName}</b> [Bình Thuế]: <b>${rich.generalName}</b> chuyển ${moved.length} lá cho <b>${poor.generalName}</b>; lượt này ${khuc.generalName} không dùng Trảm.`);
  return true;
}
function c1DeclareDemMo(state, player) {
  const s = c1(player);
  if (s.demMoUsed || !s.cong) return false;
  const cong = s.cong; s.cong = null; s.demMoUsed = true; s.demMoActive = true; s.demMoKilled = false;
  const victim = state.players.find((p) => p.seat === cong.targetSeat);
  player.hand.push(cong.card);
  if (c1IsBlack(cong.card)) {
    c1Log(state, "DEM_MO_BLACK", player.seat, cong.targetSeat, "Đêm Mở",
      `🌙 Đầu lượt mình, <b>${player.generalName}</b> tuyên bố [Đêm Mở] lật Cổng Đen, <b>${victim?.generalName || ""}</b> mất 1 máu; nhận lá Cổng vào tay; lượt này mọi lá tay dùng như Trảm, không giới hạn, không bỏ thêm lá.`);
    if (victim) applyDamageToPlayer(state, victim.seat, 1, "Đêm Mở", "NORMAL", false, { attackerSeat: player.seat, c1NoHook: true });
  } else {
    if (victim) for (const eq of victim.equipments.splice(0)) discardCard(state, eq);
    c1Log(state, "DEM_MO_RED", player.seat, cong.targetSeat, "Đêm Mở",
      `🌙 Đầu lượt mình, <b>${player.generalName}</b> tuyên bố [Đêm Mở] lật Cổng Đỏ, <b>${victim?.generalName || ""}</b> bỏ toàn bộ trang bị; nhận lá Cổng vào tay; lượt này mọi lá tay dùng như Trảm, không giới hạn, không bỏ thêm lá.`);
  }
  return true;
}
function c1TurnStart(state, player) {
  if (!isLivingPlayer(player)) return;
  const s = c1(player);
  s.allyHpAtTurnStart = Object.fromEntries(c1Allies(state, player.seat, true).map((p) => [p.seat, p.hp]));
  s.dmgAtTurnStart = state.matchStatsBySeat?.[player.seat]?.damageDealt || 0;
  // Ngô Xương Văn: Nghịch / Ân đầu lượt người mang dấu (mặc định AI chọn ít thiệt)
  if ((s.nghich || 0) > 0) {
    const ngo = c1Owner(state, "PHAN_CHINH");
    if (player.hand.length >= 3 && s.nghich >= 1) {
      c1DiscardCheapest(state, player, 1); s.nghich -= 1;
      c1Log(state, "PHAN_CHINH_PAY", player.seat, ngo?.seat || 0, "Phản Chính",
        `🔁 <b>${player.generalName}</b> bỏ 1 lá gỡ 1 dấu Nghịch [Phản Chính] (còn ${s.nghich}).`);
    } else {
      s.noSlashVsNgo = true; const n = s.nghich; s.nghich = 0;
      c1Log(state, "PHAN_CHINH_ABSTAIN", player.seat, ngo?.seat || 0, "Phản Chính",
        `🔁 <b>${player.generalName}</b> không dùng Trảm vào đội ${ngo?.generalName || ""} lượt này, gỡ hết ${n} dấu Nghịch.`);
    }
  }
  if ((s.an || 0) > 0) {
    const ngo = c1Owner(state, "KHOAN_THA");
    if (player.hand.length >= 2) {
      const gift = c1TakeCheapest(state, player);
      if (gift && ngo) ngo.hand.push(gift);
      c1Log(state, "KHOAN_THA_DEBT", player.seat, ngo?.seat || 0, "Khoan Tha",
        `🕊️ <b>${player.generalName}</b> đưa 1 lá trả Ân [Khoan Tha] cho <b>${ngo?.generalName || ""}</b>.`);
    } else {
      s.noScrollThisTurn = true;
      c1Log(state, "KHOAN_THA_DEBT", player.seat, ngo?.seat || 0, "Khoan Tha",
        `🕊️ <b>${player.generalName}</b> lượt này không dùng Cẩm Nang vì Ân [Khoan Tha].`);
    }
    s.an = 0;
  }
  // Lã Đường: chuộc Lương đầu lượt chủ cũ (mặc định chuộc khi còn >=4 lá)
  const la = c1Owner(state, "CHAN_LUONG");
  if (la && la.seat !== player.seat) {
    const idx = c1(la).luong.findIndex((x) => x.ownerSeat === player.seat);
    if (idx >= 0 && player.hand.length >= 4) {
      c1DiscardCheapest(state, player, 2);
      const [item] = c1(la).luong.splice(idx, 1);
      player.hand.push(item.card);
      c1Log(state, "CHAN_LUONG_REDEEM", player.seat, la.seat, "Chặn Lương",
        `🌾 <b>${player.generalName}</b> bỏ 2 lá chuộc lại Lương [Chặn Lương] từ <b>${la.generalName}</b>.`);
    }
  }
  // Đỗ Cảnh Thạc đoán lá đầu tiên của địch
  for (const doP of state.players.filter((p) => isLivingPlayer(p) && heroHasSkill(p, "DOC_NHI") && p.seat !== player.seat
      && !areTeammatesInState(state, p.seat, player.seat))) {
    const ds = c1(doP);
    ds.guess[player.seat] = (player.equipments || []).length === 0 && player.hand.length >= 5 ? "EQUIP"
      : ((state.turnNumber || 0) % 3 === 2 ? "SCROLL" : "SLASH");
    ds.guessTaxed = ds.guessTaxed || {};
    delete ds.guessTaxed[player.seat];
  }
  // Lê Chân An Biên / Tụ Dân
  const le = c1Owner(state, "AN_BIEN");
  if (le) {
    const ls = c1(le);
    if (le.seat === player.seat && ls.bai.length >= 3 && !ls.anBien) {
      ls.anBien = true; le.maxHp = Math.max(1, le.maxHp - 1); le.hp = Math.min(le.hp, le.maxHp);
      c1Log(state, "AN_BIEN_AWAKEN", le.seat, le.seat, "An Biên",
        `🌊 <b>${le.generalName}</b> giác tỉnh [An Biên], giảm 1 máu tối đa, nhận Tụ Dân.`);
    }
    if (ls.anBien && ls.bai.length > 0 && player.hand.length < ls.bai.length
        && (areTeammatesInState(state, le.seat, player.seat) || le.seat === player.seat)) {
      const card = ls.bai.shift();
      player.hand.push(card);
      if (le.seat === player.seat && state.players.filter(isLivingPlayer).length <= 2) player.c1NoSlash = true;
      else player.c1AnBienTurn = true;
      c1Log(state, "AN_BIEN_TUDAN", le.seat, player.seat, "An Biên",
        `🌊 [Tụ Dân] <b>${player.generalName}</b> nhận 1 Bãi của <b>${le.generalName}</b> vào tay.`);
    }
  }
  const lyOwner = c1Owner(state, "LAP_TRIEU");
  if (lyOwner && lyOwner.seat !== player.seat && c1(lyOwner).namDe && player.hand.length >= 3) {
    if (c1(lyOwner).anVanSeat === player.seat && c1(lyOwner).anVanFlipped) {
      const gift = c1TakeCheapest(state, player); if (gift) lyOwner.hand.push(gift);
      c1(lyOwner).anVanFlipped = false;
      c1Log(state, "NAM_DE_REOPEN", player.seat, lyOwner.seat, "Nam Đế",
        `👑 <b>${player.generalName}</b> đưa 1 lá cho <b>${lyOwner.generalName}</b> lật ngửa lại chức Quan Văn.`);
    } else if (c1(lyOwner).anVoSeat === player.seat && c1(lyOwner).anVoFlipped) {
      const gift = c1TakeCheapest(state, player); if (gift) lyOwner.hand.push(gift);
      c1(lyOwner).anVoFlipped = false;
      c1Log(state, "NAM_DE_REOPEN", player.seat, lyOwner.seat, "Nam Đế",
        `👑 <b>${player.generalName}</b> đưa 1 lá cho <b>${lyOwner.generalName}</b> lật ngửa lại chức Quan Võ.`);
    }
  }
  // Lý Bí Nam Đế: chuyển Ấn miễn phí đầu lượt
  if (heroHasSkill(player, "NAM_DE") && s.namDe) {
    const allies = c1Allies(state, player.seat);
    if (allies.length) { s.anVanSeat = allies[0].seat; if (!allies.some((a) => a.seat === s.anVoSeat)) s.anVoSeat = allies[0].seat; }
  }
  if (heroHasSkill(player, "MO_DAT")) for (const x of state.players) if (x.c1MoDatPenaltySeat === player.seat) x.c1MoDatPenaltySeat = 0;
  if (heroHasSkill(player, "LAP_TRIEU")) { s.anVanUsedRound = false; s.anVoUsedRound = false; s.anVanFlipped = false; s.anVoFlipped = false; }
  if (heroHasSkill(player, "GIU_LANG")) c1PlaceLuy(state, player, player);
  if (heroHasSkill(player, "DEM_MO") && s.cong && !s.demMoUsed) {
    const victim = state.players.find((x) => x.seat === s.cong.targetSeat);
    const slashCount = player.hand.length;
    if (slashCount >= 3 || (c1IsBlack(s.cong.card) && victim && victim.hp <= 1)) c1DeclareDemMo(state, player);
  }
  if (heroHasSkill(player, "CAI_CONG")) c1PlaceCong(state, player);
  if (heroHasSkill(player, "BINH_THUE")) c1BinhThue(state, player);
  const khuc = c1Owner(state, "GIAP_XA");
  if (khuc && khuc.seat !== player.seat && c1(khuc).khoanGian) c1BinhThue(state, khuc);
  if (heroHasSkill(player, "CO_LAU")) {
    const order = ["CONG", "THU", "MU"];
    const teamLow = c1Allies(state, player.seat, true).some((p) => p.hp <= 1);
    let stance = teamLow ? "THU" : (player.hand.some((c) => isSlash(c)) ? "CONG" : "MU");
    if (stance === s.stance) stance = order.find((x) => x !== s.stance) || "CONG";
    s.stance = stance;
    if (!s.stanceUsed.includes(stance)) s.stanceUsed.push(stance);
    s.stanceShieldUsed = {};
    const label = { CONG: "Công", THU: "Thủ", MU: "Mưu" }[stance];
    c1Log(state, "CO_LAU_STANCE", player.seat, player.seat, "Cờ Lau",
      `🚩 <b>${player.generalName}</b> [Cờ Lau] chọn thế ${label} cho đội tới đầu lượt sau.`);
    if (!s.dinhQuoc && ["CONG", "THU", "MU"].every((x) => s.stanceUsed.includes(x))) {
      s.dinhQuoc = true; player.maxHp = Math.max(1, player.maxHp - 1); player.hp = Math.min(player.hp, player.maxHp);
      c1Log(state, "DINH_QUOC_AWAKEN", player.seat, player.seat, "Định Quốc",
        `🚩 <b>${player.generalName}</b> giác tỉnh [Định Quốc], giảm 1 máu tối đa.`);
    }
  }
}
function c1EndTurn(state, player) {
  const s = c1(player);
  if (heroHasSkill(player, "MO_DAT") && s.bai.length < 3 && player.hand.length) {
    const dealt = (state.matchStatsBySeat?.[player.seat]?.damageDealt || 0) > (s.dmgAtTurnStart || 0);
    const allyHurt = c1Allies(state, player.seat).some((p) => p.hp < (s.allyHpAtTurnStart?.[p.seat] ?? p.hp));
    if (dealt || allyHurt) {
      const card = c1TakeCheapest(state, player);
      if (card) { s.bai.push(card);
        c1Log(state, "MO_DAT_PLACE", player.seat, player.seat, "Mở Đất",
          `🌊 <b>${player.generalName}</b> [Mở Đất] đặt 1 lá úp thành Bãi (${s.bai.length}/3).`); }
    }
  }
  if (s.tuChien > 0) {
    s.tuChien -= 1;
    if (s.tuChien === 0 && isLivingPlayer(player)) {
      player.maxHp = Math.max(1, player.maxHp - 1); player.hp = Math.min(player.hp, player.maxHp);
      c1Log(state, "TU_CHIEN_END", player.seat, player.seat, "Tử Chiến",
        `⚔️ [Tử Chiến] kết thúc, <b>${player.generalName}</b> mất 1 máu tối đa.`);
    }
  }
  if (s.demMoActive && !s.demMoKilled && isLivingPlayer(player)) {
    player.hp -= 1;
    for (const card of player.hand.splice(0)) discardCard(state, card);
    c1Log(state, "DEM_MO_PENALTY", player.seat, player.seat, "Đêm Mở",
      `🌙 [Đêm Mở] chưa hạ gục ai, <b>${player.generalName}</b> mất 1 máu và bỏ toàn bộ bài trên tay còn lại.`);
    if (player.hp <= 0) { player.hp = 0; startNearDeathRescue(state, player, player.seat, 1); }
  }
  s.demMoActive = false; s.demMoKilled = false;
  player.c1NoSlash = false; player.c1AnBienTurn = false;
  s.noSlashVsNgo = false; s.noScrollThisTurn = false;
}
function c1BeforePlay(state, caster, card, targetSeat, payload) {
  if (!card || state.phase !== "PLAY" || state.turnSeat !== caster.seat) return { targetSeat };
  const kind = c1Kind(card);
  if (isSlash(card) && caster.c1NoSlash) return { error: "Lượt này không dùng Trảm (Bình Thuế/An Biên)" };
  if (!isSlash(card) && heroHasSkill(caster, "DEM_MO") && c1(caster).demMoActive && Number(targetSeat) > 0
      && !areTeammatesInState(state, caster.seat, Number(targetSeat))) {
    card.orig_name = card.name; card.orig_subType = card.subType;
    card.orig_category = card.category; card.orig_desc = card.desc;
    card.name = "Trảm"; card.subType = CARD_SUBTYPES.ATTACK_NORMAL; card.category = CARD_CATEGORIES.BASIC;
    card.demMoConvert = true;
    c1Log(state, "DEM_MO_CONVERT", caster.seat, Number(targetSeat), "Đêm Mở",
      `🌙 [Đêm Mở] <b>${caster.generalName}</b> dùng 1 lá tay như Trảm, không bỏ thêm lá.`);
  }
  if (isSlash(card) && caster.c1MoDatPenaltySeat && Number(targetSeat) === caster.c1MoDatPenaltySeat)
    return { error: "Mở Đất: tới đầu lượt sau của Lê Chân, không dùng Trảm nhắm Lê Chân" };
  if (isSlash(card) && c1(caster).noSlashVsNgo) {
    const ngo = c1Owner(state, "PHAN_CHINH");
    if (ngo && areTeammatesInState(state, ngo.seat, Number(targetSeat))) return { error: "Phản Chính: lượt này không dùng Trảm vào đội Ngô Xương Văn" };
  }
  if ([CARD_CATEGORIES.INSTANT_SCROLL, CARD_CATEGORIES.DELAYED_SCROLL].includes(card.category) && c1(caster).noScrollThisTurn)
    return { error: "Khoan Tha: lượt này không dùng Cẩm Nang vì Ân" };
  // Trấn Nam: kho đủ 3 loại chặn Cẩm Nang đơn mục tiêu từ khoảng cách >1
  const pham = c1Owner(state, "TRAN_NAM");
  if (pham && !c1(pham).tranNamLost && ["coc", "ye", "khi"].every((k) => c1(pham).kho[k])
      && card.category === CARD_CATEGORIES.INSTANT_SCROLL && Number(targetSeat) > 0) {
    const protectedSeats = [pham.seat, ...state.players.filter((p) => isLivingPlayer(p)
      && areTeammatesInState(state, pham.seat, p.seat) && getDistance(state, pham.seat, p.seat) <= 1).map((p) => p.seat)];
    if (protectedSeats.includes(Number(targetSeat)) && getDistance(state, caster.seat, Number(targetSeat)) > 1)
      return { error: "Trấn Nam: kho đủ 3 loại, không chọn được mục tiêu này bằng Cẩm Nang từ khoảng cách trên 1" };
  }
  // Đỗ Động đủ 3 Thành: Trảm xa cần bỏ 1 lá
  const target = state.players.find((p) => p.seat === Number(targetSeat));
  if (isSlash(card) && target && heroHasSkill(target, "DO_DONG") && (c1(target).thanh || 0) >= 3
      && getDistance(state, caster.seat, target.seat) > 1) {
    if (!c1DiscardCheapest(state, caster, 1, card.id)) return { error: "Đỗ Động đủ 3 Thành: Trảm từ xa cần bỏ thêm 1 lá" };
    c1Log(state, "DO_DONG_TAX", caster.seat, target.seat, "Đỗ Động",
      `🏰 [Đỗ Động] đủ 3 Thành, <b>${caster.generalName}</b> bỏ 1 lá mới tuyên bố Trảm từ xa vào <b>${target.generalName}</b>.`);
  }
  // Độc Nhĩ: lá đầu tiên trong lượt của địch
  if (!caster.c1FirstCardDone) {
    caster.c1FirstCardDone = true;
    for (const doP of state.players.filter((p) => isLivingPlayer(p) && heroHasSkill(p, "DOC_NHI")
        && p.seat !== caster.seat && !areTeammatesInState(state, p.seat, caster.seat))) {
      const ds = c1(doP);
      const guess = ds.guess?.[caster.seat];
      if (!guess || ds.guessTaxed?.[caster.seat]) continue;
      state._c1GuessStats = state._c1GuessStats || { total: 0, correct: 0 };
      state._c1GuessStats.total++;
      if (guess === kind) {
        state._c1GuessStats.correct++;
        ds.guessTaxed = ds.guessTaxed || {}; ds.guessTaxed[caster.seat] = true;
        ds.thanh = Math.min(3, (ds.thanh || 0) + 1);
        if (!c1DiscardCheapest(state, caster, 1, card.id)) {
          c1Log(state, "DOC_NHI_CANCEL", doP.seat, caster.seat, "Độc Nhĩ",
            `👂 <b>${doP.generalName}</b> [Độc Nhĩ] đoán đúng, <b>${caster.generalName}</b> không bỏ thêm được lá nên [${card.name}] bị hủy.`);
          const idx = caster.hand.findIndex((c) => c.id === card.id);
          if (idx >= 0) discardCard(state, caster.hand.splice(idx, 1)[0]);
          return { error: "Độc Nhĩ đoán đúng: lá bị hủy vì không bỏ thêm được 1 lá", c1Cancelled: true };
        }
        c1Log(state, "DOC_NHI_TAX", doP.seat, caster.seat, "Độc Nhĩ",
          `👂 <b>${doP.generalName}</b> [Độc Nhĩ] đoán đúng loại lá, <b>${caster.generalName}</b> bỏ thêm 1 lá; ${doP.generalName} nhận 1 Thành (${ds.thanh}/3).`);
      }
    }
  }
  // Cài Cổng: chuyển mục tiêu khi cùng màu
  const nang = c1Owner(state, "CAI_CONG");
  if (nang && nang.seat !== caster.seat && c1(nang).cong?.targetSeat === caster.seat
      && Number(targetSeat) > 0 && (card.category === CARD_CATEGORIES.BASIC || card.category === CARD_CATEGORIES.INSTANT_SCROLL)) {
    const cong = c1(nang).cong; c1(nang).cong = null;
    if (sameCardColor(cong.card.suit, card.suit)) {
      const alternatives = state.players.filter((p) => isLivingPlayer(p) && p.seat !== Number(targetSeat) && p.seat !== caster.seat);
      const redirected = alternatives.find((p) => !areTeammatesInState(state, nang.seat, p.seat)) || alternatives[0];
      nang.hand.push(cong.card);
      if (!redirected) return { error: "Cài Cổng: lá mất tác dụng vì không còn mục tiêu hợp lệ", c1Cancelled: true };
      c1Log(state, "CAI_CONG_REDIRECT", nang.seat, redirected.seat, "Cài Cổng",
        `🚪 <b>${nang.generalName}</b> lật [Cài Cổng] cùng màu, chuyển mục tiêu [${card.name}] sang <b>${redirected.generalName}</b>.`);
      return { targetSeat: redirected.seat };
    }
    discardCard(state, cong.card);
    state.c1CongSteal = { cardId: card.id, seat: nang.seat };
    c1Log(state, "CAI_CONG_MISS", nang.seat, caster.seat, "Cài Cổng",
      `🚪 <b>${nang.generalName}</b> lật [Cài Cổng] khác màu, lá của <b>${caster.generalName}</b> xử lý bình thường rồi vào tay ${nang.generalName} thay vì chồng bỏ.`);
  }
  // chức Quan Văn (bản sửa): lật úp chức tới đầu lượt sau của Lý Bí, chọn thêm mục tiêu
  const ly = c1Owner(state, "LAP_TRIEU");
  if (ly && (c1(ly).anVanSeat === caster.seat || (c1(ly).anVanSeat === 0 && caster.seat === ly.seat && !c1(ly).anVoUsedRound && caster.hand.length >= 2))
      && card.category === CARD_CATEGORIES.INSTANT_SCROLL
      && Number(targetSeat) > 0 && !c1(ly).anVanFlipped && !state.c1AnVanExtra) {
    const extra = c1Enemies(state, ly.seat).filter((x) => x.seat !== Number(targetSeat))
      .sort((a, b) => a.hp - b.hp)[0];
    if (extra) {
      if (c1(ly).anVanSeat === 0) c1DiscardCheapest(state, caster, 1, card.id);
      c1(ly).anVanFlipped = true;
      c1(ly).anVanUsedRound = true;
      if (c1(ly).anVoUsedRound) c1AwakenNamDe(state, ly);
      state.c1AnVanExtra = { casterSeat: caster.seat, extraSeat: extra.seat, card: { ...card } };
      c1Log(state, "LAP_TRIEU_VAN", ly.seat, extra.seat, "Lập Triều",
        `🏯 chức Quan Văn [Lập Triều] lật úp tới đầu lượt sau của <b>${ly.generalName}</b>: [${card.name}] của <b>${caster.generalName}</b> tác dụng thêm lên <b>${extra.generalName}</b>.`);
    }
  }
  return { targetSeat };
}
function c1AwakenNamDe(state, ly) {
  const s = c1(ly);
  if (s.namDe) {
    healPlayerHp(state, ly, 1, ly.seat);
    c1Log(state, "NAM_DE_HEAL", ly.seat, ly.seat, "Nam Đế",
      `👑 Hai chức cùng kích hoạt vòng này, <b>${ly.generalName}</b> [Nam Đế] chỉ hồi 1 máu, không tăng máu tối đa nữa.`);
    return;
  }
  s.namDe = true; ly.maxHp += 1;
  healPlayerHp(state, ly, 1, ly.seat);
  c1Log(state, "NAM_DE_AWAKEN", ly.seat, ly.seat, "Nam Đế",
    `👑 <b>${ly.generalName}</b> giác tỉnh [Nam Đế], tăng 1 máu tối đa (một lần duy nhất), hồi 1 máu; mỗi chức ngửa địch tới ông +1 khoảng cách, trữ bài +1.`);
}
function c1ExtraDodges(state, caster, target) {
  let extra = 0;
  const bac = c1Owner(state, "CO_LAU");
  if (bac && c1(bac).stance === "CONG" && areTeammatesInState(state, bac.seat, caster.seat)
      && c1DiscardCheapest(state, caster, 1)) {
    extra++;
    c1Log(state, "CO_LAU_CONG", caster.seat, target.seat, "Cờ Lau",
      `🚩 Thế Công [Cờ Lau]: <b>${caster.generalName}</b> bỏ 1 lá, <b>${target.generalName}</b> phải Đỡ thêm 1 lần.`);
  }
  const ly = c1Owner(state, "LAP_TRIEU");
  if (ly && (c1(ly).anVoSeat === caster.seat || (c1(ly).anVoSeat === 0 && caster.seat === ly.seat && !c1(ly).anVanUsedRound))
      && !c1(ly).anVoFlipped && caster.hand.length >= (c1(ly).anVoSeat === 0 ? 2 : 1)
      && c1DiscardCheapest(state, caster, c1(ly).anVoSeat === 0 ? 2 : 1)) {
    extra++;
    c1(ly).anVoUsedRound = true; c1(ly).anVoFlipped = true;
    if (c1(ly).anVanUsedRound) c1AwakenNamDe(state, ly);
    c1Log(state, "LAP_TRIEU_VO", caster.seat, target.seat, "Lập Triều",
      `🏯 chức Quan Võ [Lập Triều]: <b>${caster.generalName}</b> bỏ 1 lá, <b>${target.generalName}</b> phải Đỡ thêm 1 lần.`);
  }
  if (heroHasSkill(caster, "TU_CHIEN") && c1(caster).tuChien > 0) extra++;
  return extra;
}
function c1BeforeDamage(state, target, attacker, damage, isDirectSlashDamage, options) {
  if (damage <= 0 || options?.c1NoHook) return damage;
  // Khoan Tha: Trảm trúng người có Nghịch, có trang bị thì Tha thay sát thương (mặc định)
  if (isDirectSlashDamage && attacker && heroHasSkill(attacker, "KHOAN_THA")
      && (c1(target).nghich || 0) > 0 && (target.equipments || []).length) {
    const eq = target.equipments.splice(0, 1)[0];
    const ally = c1Allies(state, attacker.seat)[0] || attacker;
    equipCard(state, ally, eq);
    c1(target).nghich = 0; c1(target).an = 1;
    c1Log(state, "KHOAN_THA_THA", attacker.seat, target.seat, "Khoan Tha",
      `🕊️ <b>${attacker.generalName}</b> [Khoan Tha] tha <b>${target.generalName}</b>, lấy trang bị đưa <b>${ally.generalName}</b>, đặt Ân.`);
    return 0;
  }
  // Đoạt Trại: lật Lương của mục tiêu khi Trảm gây sát thương
  if (isDirectSlashDamage && attacker && heroHasSkill(attacker, "DOAT_TRAI")) {
    const ls = c1(attacker);
    const idx = ls.luong.findIndex((x) => x.ownerSeat === target.seat);
    if (idx >= 0) {
      const [item] = ls.luong.splice(idx, 1);
      if (c1IsRed(item.card)) {
        discardCard(state, item.card); damage += 1;
        c1Log(state, "DOAT_TRAI_RED", attacker.seat, target.seat, "Đoạt Trại",
          `🌾 <b>${attacker.generalName}</b> lật Lương Đỏ [Đoạt Trại], sát thương +1.`);
      } else {
        attacker.hand.push(item.card);
        if ((target.equipments || []).length) discardCard(state, target.equipments.splice(0, 1)[0]);
        else c1DiscardCheapest(state, target, 1);
        c1Log(state, "DOAT_TRAI_BLACK", attacker.seat, target.seat, "Đoạt Trại",
          `🌾 <b>${attacker.generalName}</b> lật Lương Đen [Đoạt Trại], nhận Lương vào tay, <b>${target.generalName}</b> bỏ 1 trang bị/lá.`);
      }
    }
  }
  // Giữ Làng: lật Lũy khi đội Đào Hãn bị Trảm
  const dao = c1Owner(state, "GIU_LANG");
  if (isDirectSlashDamage && dao && areTeammatesInState(state, dao.seat, target.seat) && c1(dao).luy.length) {
    const item = c1(dao).luy.shift();
    if (isDodge(item.card)) {
      discardCard(state, item.card);
      c1Log(state, "GIU_LANG_DODGE", dao.seat, target.seat, "Giữ Làng",
        `🧱 Lũy [Giữ Làng] lật ra Đỡ, hóa giải Trảm vào <b>${target.generalName}</b>.`);
      damage = 0;
    } else if (isSlash(item.card)) {
      discardCard(state, item.card);
      if (attacker && c1DiscardCheapest(state, attacker, 1)) {
        c1Log(state, "GIU_LANG_SLASH", dao.seat, attacker.seat, "Giữ Làng",
          `🧱 Lũy [Giữ Làng] lật ra Trảm, <b>${attacker.generalName}</b> bỏ 1 lá để đòn tiếp tục.`);
      } else {
        damage = 0;
        c1Log(state, "GIU_LANG_SLASH", dao.seat, attacker?.seat || 0, "Giữ Làng",
          `🧱 Lũy [Giữ Làng] lật ra Trảm, kẻ tấn công không bỏ được lá nên Trảm không gây sát thương.`);
      }
    } else {
      discardCard(state, item.card); damage = Math.max(0, damage - 1);
      c1Log(state, "GIU_LANG_BLOCK", dao.seat, target.seat, "Giữ Làng",
        `🧱 Lũy [Giữ Làng] giảm 1 sát thương cho <b>${target.generalName}</b>.`);
    }
    if (!c1(dao).luy.length) c1DeclareTuChien(state, dao);
    if (damage <= 0) return 0;
  }
  // Mở Đất (bản sửa): bỏ Bãi chắc chắn giảm 1, địch không phủ quyết;
  // kẻ gây chọn bỏ trang bị/lá, không bỏ thì tới đầu lượt sau của Lê Chân
  // khoảng cách tới Lê Chân +1 và không dùng Trảm nhắm Lê Chân.
  if (heroHasSkill(target, "MO_DAT") && c1(target).bai.length && damage > 0) {
    discardCard(state, c1(target).bai.shift());
    damage = Math.max(0, damage - 1);
    if (attacker && attacker.hand.length >= 2) {
      c1DiscardCheapest(state, attacker, 1);
      c1Log(state, "MO_DAT_BLOCK", target.seat, attacker.seat, "Mở Đất",
        `🌊 <b>${target.generalName}</b> bỏ 1 Bãi [Mở Đất] chắc chắn giảm 1 sát thương, <b>${attacker.generalName}</b> bỏ 1 lá.`);
    } else if (attacker && (attacker.equipments || []).length && attacker.hand.length >= 1) {
      c1DiscardCheapest(state, attacker, 1);
      c1Log(state, "MO_DAT_BLOCK", target.seat, attacker.seat, "Mở Đất",
        `🌊 <b>${target.generalName}</b> bỏ 1 Bãi [Mở Đất] chắc chắn giảm 1 sát thương, <b>${attacker.generalName}</b> bỏ 1 lá.`);
    } else if (attacker) {
      attacker.c1MoDatPenaltySeat = target.seat;
      c1Log(state, "MO_DAT_PENALTY", target.seat, attacker.seat, "Mở Đất",
        `🌊 <b>${target.generalName}</b> bỏ 1 Bãi [Mở Đất] chắc chắn giảm 1 sát thương; <b>${attacker.generalName}</b> không bỏ trang bị/lá nên tới đầu lượt sau của ${target.generalName}, khoảng cách tới ${target.generalName} +1 và không dùng Trảm nhắm ${target.generalName}.`);
    }
  }
  // Tam Tích Cốc / Đỗ Động Thành / Cờ Lau Thủ / Nam Đế Ấn
  const pham = c1Owner(state, "TAM_TICH");
  if (damage > 0 && pham && areTeammatesInState(state, pham.seat, target.seat) && c1(pham).kho.coc) {
    discardCard(state, c1(pham).kho.coc); c1(pham).kho.coc = null;
    damage = Math.max(0, damage - 1);
    c1Log(state, "TAM_TICH_COC", pham.seat, target.seat, "Tam Tích",
      `🏯 <b>${pham.generalName}</b> bỏ Cốc [Tam Tích] giảm 1 sát thương cho <b>${target.generalName}</b>.`);
  }
  if (damage > 0 && heroHasSkill(target, "DO_DONG") && (c1(target).thanh || 0) >= 2 && !c1(target).thanhUsedRound) {
    c1(target).thanh -= 2; c1(target).thanhUsedRound = true;
    damage = Math.max(0, damage - 1);
    c1Log(state, "DO_DONG_BLOCK", target.seat, target.seat, "Đỗ Động",
      `🏰 <b>${target.generalName}</b> bỏ 2 Thành [Đỗ Động] giảm 1 sát thương.`);
  }
  const bac = c1Owner(state, "CO_LAU");
  if (damage > 0 && isDirectSlashDamage && bac && c1(bac).stance === "THU"
      && areTeammatesInState(state, bac.seat, target.seat) && !c1(bac).stanceShieldUsed?.[target.seat]) {
    c1(bac).stanceShieldUsed = c1(bac).stanceShieldUsed || {};
    c1(bac).stanceShieldUsed[target.seat] = true;
    if (target.hand.length) c1DiscardCheapest(state, target, 1);
    damage = Math.max(0, damage - 1);
    c1Log(state, "CO_LAU_THU", bac.seat, target.seat, "Cờ Lau",
      `🚩 Thế Thủ [Cờ Lau] giảm 1 sát thương Trảm cho <b>${target.generalName}</b> (bỏ 1 lá nếu có).`);
  }
  const ly = c1Owner(state, "LAP_TRIEU");
  if (damage > 0 && ly && target.seat === ly.seat && c1(ly).namDe
      && (!c1(ly).anVanFlipped || !c1(ly).anVoFlipped)) {
    const flipVan = !c1(ly).anVanFlipped;
    const holderSeat = flipVan ? c1(ly).anVanSeat : c1(ly).anVoSeat;
    if (!(holderSeat === 0 && ly.hand.length < 2)) {
    if (flipVan) c1(ly).anVanFlipped = true; else c1(ly).anVoFlipped = true;
    const holder = state.players.find((x) => x.seat === holderSeat);
    if (holderSeat === 0) c1DiscardCheapest(state, ly, 2);
    else if (holder && holder.hand.length) c1DiscardCheapest(state, holder, 1);
    damage = Math.max(0, damage - 1);
    c1Log(state, "NAM_DE_SHIELD", ly.seat, ly.seat, "Nam Đế",
      `👑 [Nam Đế] <b>${ly.generalName}</b> lật úp 1 chức giảm 1 sát thương; người giữ chức <b>${holder?.generalName || ""}</b> bỏ 1 lá nếu có, chức ngửa lại đầu lượt sau của ${ly.generalName}.`);
    }
  }
  return Math.max(0, damage);
}
function c1OnDamage(state, attackerSeat, targetSeat, finalDamage, options) {
  if (finalDamage <= 0 || options?.c1NoHook) return;
  const attacker = state.players.find((p) => p.seat === attackerSeat);
  const target = state.players.find((p) => p.seat === targetSeat);
  if (!attacker || !target) return;
  const ngo = c1Owner(state, "PHAN_CHINH");
  if (ngo && attacker.seat !== ngo.seat && !areTeammatesInState(state, ngo.seat, attacker.seat)
      && areTeammatesInState(state, ngo.seat, target.seat)) {
    c1(attacker).nghich = Math.min(2, (c1(attacker).nghich || 0) + 1);
    c1Log(state, "PHAN_CHINH_MARK", ngo.seat, attacker.seat, "Phản Chính",
      `🔁 <b>${attacker.generalName}</b> nhận dấu Nghịch [Phản Chính] (${c1(attacker).nghich}/2).`);
    if (c1(attacker).noSlashVsNgo && attacker.hand.length) {
      const gift = c1TakeCheapest(state, attacker);
      if (gift) ngo.hand.push(gift);
    }
  }
  if (heroHasSkill(attacker, "DO_DONG") && c1(attacker).dongChu && getDistance(state, attacker.seat, target.seat) <= 1) {
    if ((target.equipments || []).length) discardCard(state, target.equipments.splice(0, 1)[0]);
    else c1DiscardCheapest(state, target, 1);
    c1Log(state, "DO_DONG_CHU", attacker.seat, target.seat, "Đỗ Động",
      `🏰 [Động Chủ] <b>${target.generalName}</b> bỏ 1 trang bị/lá.`);
  }
  if (heroHasSkill(target, "DO_DONG") && c1(target).thanh > 0 && !c1(target).dongChu
      && (target.hp <= 1 || !(target.equipments || []).length)) {
    c1(target).thanh = 0; c1(target).dongChu = true;
    target.maxHp = Math.max(1, target.maxHp - 1);
    healPlayerHp(state, target, 1, target.seat);
    target.hp = Math.min(target.hp, target.maxHp);
    c1Log(state, "DO_DONG_AWAKEN", target.seat, target.seat, "Đỗ Động",
      `🏰 <b>${target.generalName}</b> bỏ toàn bộ Thành, hồi 1 máu, giảm 1 máu tối đa, nhận Động Chủ.`);
  }
  const nang = c1Owner(state, "DEM_MO");
  if (nang && c1(nang).demMoActive && target.hp <= 0) c1(nang).demMoKilled = true;
}
function c1CleanupDead(state, victim) {
  const s = c1(victim);
  for (const item of s.luy) discardCard(state, item.card);
  s.luy = [];
  for (const card of s.bai) discardCard(state, card);
  s.bai = [];
  if (s.cong) { discardCard(state, s.cong.card); s.cong = null; }
  for (const k of Object.keys(s.kho)) { if (s.kho[k]) discardCard(state, s.kho[k]); s.kho[k] = null; }
  for (const item of s.luong) {
    const owner = state.players.find((p) => p.seat === item.ownerSeat);
    if (owner && isLivingPlayer(owner)) owner.hand.push(item.card); else discardCard(state, item.card);
  }
  s.luong = [];
  for (const p of state.players) {
    const ps = c1(p);
    const idx = ps.luong.findIndex((x) => x.ownerSeat === victim.seat);
    if (idx >= 0) { const [item] = ps.luong.splice(idx, 1); discardCard(state, item.card); }
  }
}
function c1UseSkill(state, player, norm, targetSeat, cardId, extraData) {
  const MAP = {
    "giữ làng": "GIU_LANG", "giu lang": "GIU_LANG", "giu_lang": "GIU_LANG",
    "tử chiến": "TU_CHIEN", "tu chien": "TU_CHIEN", "tu_chien": "TU_CHIEN",
    "mở đất": "MO_DAT", "mo dat": "MO_DAT", "mo_dat": "MO_DAT",
    "cài cổng": "CAI_CONG", "cai cong": "CAI_CONG", "cai_cong": "CAI_CONG",
    "đêm mở": "DEM_MO", "dem mo": "DEM_MO", "dem_mo": "DEM_MO",
    "lập triều": "LAP_TRIEU", "lap trieu": "LAP_TRIEU", "lap_trieu": "LAP_TRIEU", "phong quan": "LAP_TRIEU",
    "tam tích": "TAM_TICH", "tam tich": "TAM_TICH", "tam_tich": "TAM_TICH",
    "bình thuế": "BINH_THUE", "binh thue": "BINH_THUE", "binh_thue": "BINH_THUE",
    "giáp xã": "GIAP_XA", "giap xa": "GIAP_XA", "giap_xa": "GIAP_XA",
    "khoan tha": "KHOAN_THA", "khoan_tha": "KHOAN_THA",
    "độc nhĩ": "DOC_NHI", "doc nhi": "DOC_NHI", "doc_nhi": "DOC_NHI",
    "chặn lương": "CHAN_LUONG", "chan luong": "CHAN_LUONG", "chan_luong": "CHAN_LUONG",
    "cờ lau": "CO_LAU", "co lau": "CO_LAU", "co_lau": "CO_LAU"
  };
  const skill = MAP[norm];
  if (!skill) return null;
  if (!heroHasSkill(player, skill)) {
    // Đồng đội góp Lũy cho Đào Hãn
    if (skill === "GIU_LANG") {
      const dao = c1Owner(state, "GIU_LANG");
      if (dao && areTeammatesInState(state, dao.seat, player.seat) && state.phase === "PLAY" && state.turnSeat === player.seat) {
        if (!c1PlaceLuy(state, dao, player, cardId)) return { error: "Lũy đã đủ 3 hoặc không có lá góp" };
        refreshLastDelta(state); return { success: true, state };
      }
    }
    return { error: "Tướng không có kỹ năng này" };
  }
  const s = c1(player);
  const target = state.players.find((p) => p.seat === Number(targetSeat));
  if (skill === "TU_CHIEN") {
    if (!c1DeclareTuChien(state, player)) return { error: "Tử Chiến đã dùng" };
    refreshLastDelta(state); return { success: true, state };
  }
  if (skill === "DOC_NHI") {
    const kind = String(extraData?.kind || cardId || "SLASH").toUpperCase();
    if (target) s.guess[target.seat] = ["SLASH", "SCROLL", "EQUIP"].includes(kind) ? kind : "SLASH";
    refreshLastDelta(state); return { success: true, state };
  }
  if (state.phase !== "PLAY" || state.turnSeat !== player.seat) return { error: "Kỹ năng chỉ dùng trong Giai đoạn Ra bài của bạn" };
  if (skill === "GIU_LANG") {
    if (!c1PlaceLuy(state, player, player, cardId)) return { error: "Lũy đã đủ 3, đang Tử Chiến hoặc không có lá" };
  } else if (skill === "MO_DAT") {
    if (s.bai.length >= 3 || !player.hand.length) return { error: "Bãi đã đủ 3 hoặc không có lá" };
    const card = cardId ? player.hand.splice(player.hand.findIndex((c) => c.id === cardId), 1)[0] : c1TakeCheapest(state, player);
    if (!card) return { error: "Lá đã chọn không hợp lệ" };
    s.bai.push(card);
    c1Log(state, "MO_DAT_PLACE", player.seat, player.seat, "Mở Đất",
      `🌊 <b>${player.generalName}</b> [Mở Đất] đặt 1 lá úp thành Bãi (${s.bai.length}/3).`);
  } else if (skill === "CAI_CONG") {
    if (!c1PlaceCong(state, player, targetSeat, cardId)) return { error: "Đã có Cổng hoặc không có lá/mục tiêu" };
  } else if (skill === "DEM_MO") {
    if (!c1DeclareDemMo(state, player)) return { error: "Đêm Mở đã dùng hoặc chưa có Cổng trên người khác" };
  } else if (skill === "LAP_TRIEU") {
    if (!target || target.seat === player.seat || !areTeammatesInState(state, player.seat, target.seat)) return { error: "Lập Triều cần phong chức cho đồng đội khác, không phong chính mình" };
    if (!c1DiscardCheapest(state, player, 1)) return { error: "Lập Triều cần bỏ 1 lá đổi người giữ chức" };
    if (String(extraData?.seal || "VO").toUpperCase() === "VAN") s.anVanSeat = target.seat; else s.anVoSeat = target.seat;
    c1Log(state, "LAP_TRIEU_MOVE", player.seat, target.seat, "Lập Triều",
      `🏯 <b>${player.generalName}</b> [Lập Triều] phong chức sang <b>${target.generalName}</b>.`);
  } else if (skill === "TAM_TICH") {
    if (extraData?.use === "KHI" && s.kho.khi) {
      discardCard(state, s.kho.khi); s.kho.khi = null; player.c1KhiBuff = true;
      c1Log(state, "TAM_TICH_KHI", player.seat, player.seat, "Tam Tích",
        `🏯 <b>${player.generalName}</b> bỏ Khí [Tam Tích]: Trảm lượt này bỏ qua khoảng cách, trúng thì mục tiêu bỏ 1 trang bị.`);
    } else {
      const card = cardId ? player.hand.splice(player.hand.findIndex((c) => c.id === cardId), 1)[0] : c1TakeCheapest(state, player,
        (c) => !s.kho[c.category === CARD_CATEGORIES.BASIC ? "coc" : c.category === CARD_CATEGORIES.EQUIPMENT ? "khi" : "ye"]);
      if (!card) return { error: "Tam Tích cần lá thuộc loại kho còn trống" };
      const key = card.category === CARD_CATEGORIES.BASIC ? "coc" : card.category === CARD_CATEGORIES.EQUIPMENT ? "khi" : "ye";
      if (s.kho[key]) { player.hand.push(card); return { error: "Loại kho này đã có lá" }; }
      s.kho[key] = card;
      c1Log(state, "TAM_TICH_STORE", player.seat, player.seat, "Tam Tích",
        `🏯 <b>${player.generalName}</b> [Tam Tích] tích ${key === "coc" ? "Cốc" : key === "ye" ? "Y" : "Khí"} vào kho.`);
    }
  } else if (skill === "BINH_THUE") {
    if (!c1BinhThue(state, player, extraData?.richSeat || 0, extraData?.poorSeat || targetSeat))
      return { error: "Bình Thuế: chưa đủ chênh lệch 2 lá hoặc đã dùng vòng này" };
  } else if (skill === "GIAP_XA") {
    if (!target || target.seat === player.seat) return { error: "Giáp Xã cần chọn người nhận dấu Giáp" };
    if (!c1DiscardCheapest(state, player, 1)) return { error: "Giáp Xã cần bỏ 1 lá chuyển dấu" };
    s.giap = [...new Set([player.seat, target.seat])].slice(0, 2);
    c1Log(state, "GIAP_XA_MOVE", player.seat, target.seat, "Giáp Xã",
      `📜 <b>${player.generalName}</b> [Giáp Xã] chuyển dấu Giáp sang <b>${target.generalName}</b>.`);
  } else if (skill === "KHOAN_THA") {
    if (!target || (c1(target).nghich || 0) <= 0) return { error: "Khoan Tha cần mục tiêu có dấu Nghịch" };
    if (target.hp <= 1) {
      target.hp = 1; c1(target).nghich = 0;
      for (const eq of target.equipments.splice(0)) discardCard(state, eq);
      s.nhan = (s.nhan || 0) + 1;
      c1Log(state, "KHOAN_THA_SPARE", player.seat, target.seat, "Khoan Tha",
        `🕊️ <b>${player.generalName}</b> [Khoan Tha] tha <b>${target.generalName}</b> hồi về 1 máu, mất trang bị; nhận Nhân.`);
    } else return { error: "Khoan Tha tự kích hoạt khi Trảm trúng người có Nghịch và có trang bị" };
  } else if (skill === "CHAN_LUONG") {
    if (s.luong.length >= 3) return { error: "Đã giữ đủ 3 Lương" };
    const victim = target && target.seat !== player.seat ? target
      : c1Enemies(state, player.seat).sort((a, b) => b.hand.length - a.hand.length)[0];
    if (!victim || (victim.hand.length < 2 && !(victim.equipments || []).length))
      return { error: "Chặn Lương cần mục tiêu có ít nhất 2 lá tay hoặc trang bị" };
    if (victim.hand.length >= 2) {
      const card = c1TakeCheapest(state, victim);
      s.luong.push({ card, ownerSeat: victim.seat });
      c1Log(state, "CHAN_LUONG_TAKE", player.seat, victim.seat, "Chặn Lương",
        `🌾 <b>${player.generalName}</b> [Chặn Lương] giữ 1 lá úp của <b>${victim.generalName}</b> làm Lương (${s.luong.length}/3).`);
    } else {
      discardCard(state, victim.equipments.splice(0, 1)[0]);
      c1Log(state, "CHAN_LUONG_EQUIP", player.seat, victim.seat, "Chặn Lương",
        `🌾 <b>${victim.generalName}</b> bỏ 1 trang bị thay nộp Lương [Chặn Lương].`);
    }
    if (s.luong.length >= 3) s.khoLuong = true;
  } else if (skill === "CO_LAU") {
    const stance = String(extraData?.stance || cardId || "").toUpperCase();
    if (!["CONG", "THU", "MU"].includes(stance) || stance === s.stance) return { error: "Cờ Lau cần chọn thế khác thế trước (CONG/THU/MU)" };
    s.stance = stance;
    if (!s.stanceUsed.includes(stance)) s.stanceUsed.push(stance);
    s.stanceShieldUsed = {};
    c1Log(state, "CO_LAU_STANCE", player.seat, player.seat, "Cờ Lau",
      `🚩 <b>${player.generalName}</b> [Cờ Lau] đổi thế ${{ CONG: "Công", THU: "Thủ", MU: "Mưu" }[stance]}.`);
  }
  refreshLastDelta(state);
  return { success: true, state };
}
function c1Public(p, viewerSeat) {
  const s = p.chua1 || {};
  return {
    luyCount: (s.luy || []).length,
    tuChien: s.tuChien || 0,
    baiCount: (s.bai || []).length,
    anBien: Boolean(s.anBien),
    congTargetSeat: s.cong?.targetSeat || 0,
    anVanSeat: s.anVanSeat || 0,
    anVoSeat: s.anVoSeat || 0,
    namDe: Boolean(s.namDe),
    khoKinds: Object.keys(s.kho || {}).filter((k) => s.kho[k]),
    giapSeats: s.giap || [],
    khoanGian: Boolean(s.khoanGian),
    nghich: s.nghich || 0,
    an: s.an || 0,
    nhan: s.nhan || 0,
    thanh: s.thanh || 0,
    dongChu: Boolean(s.dongChu),
    luongCount: (s.luong || []).length,
    luongOwners: (s.luong || []).map((x) => x.ownerSeat),
    stance: s.stance || "",
    dinhQuoc: Boolean(s.dinhQuoc)
  };
}
function c1Hydrate(raw) {
  if (!raw || typeof raw !== "object") return {};
  return { ...raw,
    luy: (raw.luy || []).map((x) => ({ ...x, card: hydrateCard(x.card) })).filter((x) => x.card),
    bai: hydrateCardList(raw.bai),
    cong: raw.cong ? { ...raw.cong, card: hydrateCard(raw.cong.card) } : null,
    kho: Object.fromEntries(Object.entries(raw.kho || {}).map(([k, v]) => [k, v ? hydrateCard(v) : null])),
    luong: (raw.luong || []).map((x) => ({ ...x, card: hydrateCard(x.card) })).filter((x) => x.card)
  };
}


export function handleUseSkill(state, seat, skillId, targetSeat = 0, cardId = null, extraData = null) {
  return withCamLac(state, () => handleUseSkillWithSkills(state, seat, skillId, targetSeat, cardId, extraData));
}

function handleUseSkillWithSkills(state, seat, skillId, targetSeat = 0, cardId = null, extraData = null) {
  if (state.status === "FINISHED") return { error: "Trận đấu đã kết thúc" };
  seat = Number(seat);
  const player = state.players.find(p => p.seat === seat);
  if (!player || player.hp <= 0) return { error: "Người chơi không hợp lệ" };

  const norm = String(skillId || "").trim().toLowerCase();
  const s8190SkillResult = s8190UseSkill(state, player, norm, targetSeat, cardId, extraData);
  if (s8190SkillResult) return s8190SkillResult;
  const chua1Result = c1UseSkill(state, player, norm, targetSeat, cardId, extraData);
  if (chua1Result) return chua1Result;

  // ===== Active skill 71-80 =====
  const SK7180 = {
    "lập quân": "LAP_QUAN", "lap quan": "LAP_QUAN", "lap_quan": "LAP_QUAN",
    "mật hiệu": "MAT_HIEU", "mat hieu": "MAT_HIEU", "mat_hieu": "MAT_HIEU",
    "giấu vàng": "GIAU_VANG", "giau vang": "GIAU_VANG", "giau_vang": "GIAU_VANG",
    "truyền nghệ": "TRUYEN_NGHE", "truyen nghe": "TRUYEN_NGHE", "truyen_nghe": "TRUYEN_NGHE",
    "tây đô": "TAY_DO", "tay do": "TAY_DO", "tay_do": "TAY_DO",
    "khai hoang": "KHAI_HOANG", "khai_hoang": "KHAI_HOANG",
    "mộng lục": "MONG_LUC", "mong luc": "MONG_LUC", "mong_luc": "MONG_LUC",
    "cải chế": "CAI_CHE", "cai che": "CAI_CHE", "cai_che": "CAI_CHE",
    "thần cơ": "THAN_CO", "than co": "THAN_CO", "than_co": "THAN_CO",
    "tiền giấy": "TIEN_GIAY", "tien giay": "TIEN_GIAY", "tien_giay": "TIEN_GIAY",
    "trống trận": "TRONG_TRAN", "trong tran": "TRONG_TRAN", "trong_tran": "TRONG_TRAN",
    "anh linh": "ANH_LINH", "anh_linh": "ANH_LINH"
  };
  const skill7180 = SK7180[norm];
  if (skill7180) {
    const matHieuMarked = skill7180 === "MAT_HIEU" && state.players.some((x) => x.s7180?.matHieu?.targetSeat === seat);
    if (!heroHasSkill(player, skill7180) && !matHieuMarked) return { error: "Tướng không có kỹ năng này" };
    // Mật Hiệu: mục tiêu bỏ trang bị gỡ (ngoài lượt)
    if (skill7180 === "MAT_HIEU" && player.s7180?.matHieu === undefined) {}
    const target7180 = state.players.find((x) => x.seat === Number(targetSeat));
    if (skill7180 === "MAT_HIEU" && state.players.some((x) => x.s7180?.matHieu?.targetSeat === seat)
        && state.phase === "PLAY") {
      const owner = state.players.find((x) => x.s7180?.matHieu?.targetSeat === seat);
      if (!(player.equipments || []).length) return { error: "Cần bỏ 1 trang bị để gỡ Mật Hiệu" };
      const eqIdx = (player.equipments || []).findIndex((e) => e.id === cardId);
      if (cardId && eqIdx < 0) return { error: "Trang bị đã chọn để gỡ Mật Hiệu không còn hợp lệ" };
      const idx = eqIdx >= 0 ? eqIdx : (player.equipments || []).findIndex((e) => e.id === [...player.equipments].sort((a,b)=>aiEquipmentValue(player,a)-aiEquipmentValue(player,b))[0].id);
      discardCard(state, player.equipments.splice(idx, 1)[0]);
      const mhCard = owner.s7180.matHieu.card; owner.s7180.matHieu = null; discardCard(state, mhCard);
      recordAction(state, { type: "MAT_HIEU_REMOVED", casterSeat: seat, targetSeat: owner.seat,
        skillActivations: [{ name: "Mật Hiệu", seat }],
        description: `🎆 <b>${player.generalName}</b> bỏ 1 trang bị gỡ [Mật Hiệu] của ${owner.generalName}.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Kỹ năng chỉ dùng trong Giai đoạn Ra bài của bạn" };
    const s7180p = s7180(player);
    const takeHand = (pred = () => true) => {
      let idx = cardId ? player.hand.findIndex((c) => c.id === cardId && pred(c)) : -1;
      if (idx < 0) idx = player.hand.findIndex(pred);
      if (idx < 0) return null;
      return player.hand.splice(idx, 1)[0];
    };
    if (skill7180 === "LAP_QUAN") {
      if (s7180p.roundUsed.LapQuan) return { error: "Lập Quân chỉ dùng 1 lần mỗi vòng" };
      if (!target7180 || target7180.seat === seat || !isLivingPlayer(target7180)) return { error: "Lập Quân cần chọn 1 người khác" };
      const gift = takeHand(); if (!gift) return { error: "Lập Quân cần đưa 1 lá" };
      s7180p.roundUsed.LapQuan = true;
      target7180.hand.push(gift);
      s7180(target7180).lapQuanMark = { ownerSeat: seat, dealt: false, taken: false };
      recordAction(state, { type: "LAP_QUAN_START", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Lập Quân", seat }],
        description: `👑 <b>${player.generalName}</b> [Lập Quân] đưa 1 lá, đặt dấu Tân Quân lên <b>${target7180.generalName}</b>.` });
    } else if (skill7180 === "MAT_HIEU") {
      if (s7180p.matHieu) return { error: "Mật Hiệu đang chờ phát hiệu" };
      if (!target7180 || target7180.seat === seat || !isLivingPlayer(target7180)) return { error: "Mật Hiệu cần chọn 1 người khác" };
      if (getDistance(state, seat, target7180.seat) > 2) return { error: "Mật Hiệu chỉ đặt dưới người trong khoảng cách 2" };
      const card = takeHand(); if (!card) return { error: "Mật Hiệu cần đặt 1 lá úp" };
      s7180p.matHieuUsed = true;
      s7180p.matHieu = { ownerSeat: seat, targetSeat: target7180.seat, card, placedTurnSeat: seat, hoan: false };
      recordAction(state, { type: "MAT_HIEU_PLACE", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Mật Hiệu", seat }],
        description: `🎆 <b>${player.generalName}</b> đặt [Mật Hiệu] úp dưới <b>${target7180.generalName}</b>, chờ đầu lượt sau phát hiệu.` });
    } else if (skill7180 === "GIAU_VANG") {
      if (extraData?.reorder || extraData?.mamCardId) {
        const mamId = extraData?.mamCardId || cardId;
        const mamIdx = s7180p.mamVang.findIndex((c) => c.id === mamId);
        if (mamIdx < 0) return { error: "Mâm Vàng đã chọn không còn hợp lệ" };
        const [mam] = s7180p.mamVang.splice(mamIdx, 1); s7180p.mamVang.unshift(mam);
        recordAction(state, { type: "GIAU_VANG_REORDER", casterSeat: seat,
          skillActivations: [{ name: "Giấu Vàng", seat }],
          description: `🪙 <b>${player.generalName}</b> đổi thứ tự Mâm Vàng [Giấu Vàng], mâm đã chọn sẽ lật trước khi nhận sát thương.` });
        refreshLastDelta(state); return { success: true, state };
      }
      const ids = parseSkillCardIds(cardId);
      let placed = 0;
      for (const id of ids) {
        if (s7180p.mamVang.length >= 2) break;
        const idx = player.hand.findIndex((c) => c.id === id);
        if (idx >= 0) { s7180p.mamVang.push(player.hand.splice(idx,1)[0]); placed++; }
      }
      while (placed === 0 && s7180p.mamVang.length < 2 && player.hand.length > 0) {
        const sorted = [...player.hand].sort((a,b) => aiCardKeepValue(player,a,state)-aiCardKeepValue(player,b,state));
        const idx = player.hand.findIndex((c) => c.id === sorted[0].id);
        s7180p.mamVang.push(player.hand.splice(idx,1)[0]); placed++;
        if (placed >= 2) break;
      }
      if (!placed) return { error: "Giấu Vàng cần đặt lá úp làm Mâm Vàng (tối đa 2)" };
      recordAction(state, { type: "GIAU_VANG_PLACE", casterSeat: seat,
        skillActivations: [{ name: "Giấu Vàng", seat }],
        description: `🪙 <b>${player.generalName}</b> giấu ${placed} Mâm Vàng úp xuống (${s7180p.mamVang.length}/2).` });
    } else if (skill7180 === "TRUYEN_NGHE") {
      if (s7180p.roundUsed.TruyenNghe) return { error: "Truyền Nghệ chỉ dùng 1 lần mỗi vòng" };
      if (!target7180 || target7180.seat === seat || !isLivingPlayer(target7180)
          || !areTeammatesInState(state, seat, target7180.seat)) return { error: "Truyền Nghệ cần chọn đồng minh" };
      const mode = String(extraData?.mode || cardId || "CONG").toUpperCase().includes("THU") ? "THU" : "CONG";
      s7180p.roundUsed.TruyenNghe = true;
      s7180p.noSlashThisTurn = false; // Truyen Nghe buff
      s7180(target7180).truyenNghe = { ownerSeat: seat, allySeat: target7180.seat, mode, used: false, activeTurn: false };
      recordAction(state, { type: "TRUYEN_NGHE_START", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Truyền Nghệ", seat }],
        description: `🥋 <b>${player.generalName}</b> [Truyền Nghệ] dạy thế ${mode === "CONG" ? "Công (+1 tầm Trảm đầu tiên)" : "Thủ (Đỡ đầu tiên rút 1 lá)"} cho <b>${target7180.generalName}</b>; vẫn dùng Trảm bình thường.` });
    } else if (skill7180 === "TAY_DO") {
      if (s7180p.roundUsed.TayDo) return { error: "Tây Đô chỉ dùng 1 lần mỗi vòng" };
      if (!target7180 || target7180.seat === seat || !isLivingPlayer(target7180)) return { error: "Tây Đô cần chọn 1 người khác" };
      const cost = takeHand(); if (!cost) return { error: "Tây Đô cần bỏ 1 lá" };
      discardCard(state, cost);
      s7180p.roundUsed.TayDo = true;
      s7180p.tayDo = { ownerSeat: seat, targetSeat: target7180.seat };
      recordAction(state, { type: "TAY_DO_START", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Tây Đô", seat }],
        description: `🏯 <b>${player.generalName}</b> bỏ 1 lá [Tây Đô], đổi vị trí tính khoảng cách với <b>${target7180.generalName}</b> đến đầu lượt sau.` });
    } else if (skill7180 === "KHAI_HOANG") {
      if (player.usedSkills?.KhaiHoang) return { error: "Khai Hoang chỉ dùng 1 lần mỗi lượt" };
      if (!target7180 || !isLivingPlayer(target7180)) return { error: "Khai Hoang cần chọn 1 người" };
      if (s7180(target7180).datMoi) return { error: "Người này đã có Đất Mới" };
      const card = takeHand(); if (!card) return { error: "Khai Hoang cần đặt 1 lá úp" };
      player.usedSkills = player.usedSkills || {}; player.usedSkills.KhaiHoang = true;
      s7180(target7180).datMoi = { ownerSeat: seat, card };
      recordAction(state, { type: "KHAI_HOANG_PLACE", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Khai Hoang", seat }],
        description: `🌾 <b>${player.generalName}</b> đặt Đất Mới [Khai Hoang] trước <b>${target7180.generalName}</b>: yên ổn đến đầu lượt sau thì rút 2 lá.` });
    } else if (skill7180 === "MONG_LUC") {
      if (s7180p.trangSach.length < 2) return { error: "Mộng Lục cần ít nhất 2 Trang Sách để lật" };
      const ids = parseSkillCardIds(cardId);
      let pair = s7180p.trangSach.filter((c) => ids.includes(c.id)).slice(0,2);
      if (pair.length < 2) pair = s7180p.trangSach.slice(0,2);
      s7180p.trangSach = s7180p.trangSach.filter((c) => !pair.some((x) => x.id === c.id));
      const same = cardColor(pair[0].suit) === cardColor(pair[1].suit);
      for (const c of pair) discardCard(state, c);
      drawCards(state, seat, same ? 2 : 1);
      recordAction(state, { type: "MONG_LUC_FLIP", casterSeat: seat,
        skillActivations: [{ name: "Mộng Lục", seat }],
        description: `📖 <b>${player.generalName}</b> lật 2 Trang Sách [Mộng Lục] ${same ? "cùng màu, rút 2 lá" : "khác màu, bỏ cả hai và rút 1 lá"}.` });
    } else if (skill7180 === "CAI_CHE") {
      if (player.usedSkills?.CaiChe) return { error: "Cải Chế chỉ dùng 1 lần mỗi lượt" };
      const cost = takeHand(); if (!cost) return { error: "Cải Chế cần bỏ 1 lá" };
      discardCard(state, cost);
      const idx = (state._discard || []).findIndex((c) => isSlash(c) || isDodge(c));
      if (idx < 0) return { error: "Xấp bỏ không có Trảm hoặc Đỡ" };
      player.usedSkills = player.usedSkills || {}; player.usedSkills.CaiChe = true;
      const got = state._discard.splice(idx,1)[0];
      player.hand.push(got);
      state.discardCount = state._discard.length;
      recordAction(state, { type: "CAI_CHE_TAKE", casterSeat: seat, cardId: got.id, cardName: got.name,
        skillActivations: [{ name: "Cải Chế", seat }],
        description: `🪙 <b>${player.generalName}</b> [Cải Chế] bỏ 1 lá, lấy ${formatCardText(got)} từ xấp bỏ vào tay.` });
    } else if (skill7180 === "THAN_CO") {
      if (!target7180 || target7180.seat === seat || !isLivingPlayer(target7180)) return { error: "Thần Cơ cần chọn mục tiêu Trảm Hỏa" };
      const idx = cardId ? player.hand.findIndex((c) => c.id === cardId && cardColor(c.suit) === "BLACK")
        : player.hand.findIndex((c) => cardColor(c.suit) === "BLACK");
      if (idx < 0) return { error: "Thần Cơ cần 1 lá Đen trên tay" };
      const card = player.hand.splice(idx,1)[0];
      const fire = { ...card, name: "Trảm Hỏa", category: CARD_CATEGORIES.BASIC, subType: CARD_SUBTYPES.ATTACK_FIRE, element: "FIRE", originalCardName: card.name };
      recordAction(state, { type: "THAN_CO_FIRE", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Thần Cơ", seat }],
        description: `🔥 <b>${player.generalName}</b> dùng lá Đen như Trảm Hỏa [Thần Cơ] nhắm <b>${target7180.generalName}</b>.` });
      return startSlashResolution(state, fire, seat, target7180.seat, {});
    } else if (skill7180 === "TRONG_TRAN") {
      if (s7180p.nhip < 3) return { error: "Trống Trận cần đủ 3 Nhịp để gõ" };
      if (!target7180 || target7180.seat === seat || !isLivingPlayer(target7180) || !areTeammatesInState(state, seat, target7180.seat)) return { error: "Trống Trận cần chọn 1 đồng minh" };
      s7180p.nhip = 0; drawCards(state, target7180.seat, 1);
      recordAction(state, { type: "TRONG_TRAN_BEAT", casterSeat: seat, targetSeat: target7180.seat,
        skillActivations: [{ name: "Trống Trận", seat }],
        description: `🥁 <b>${player.generalName}</b> gõ đủ 3 Nhịp [Trống Trận], <b>${target7180.generalName}</b> rút 1 lá.` });
    } else if (skill7180 === "ANH_LINH") {
      return { error: "Anh Linh tự hỏi đồng minh đầu lượt lấy Di Chiếu" };
    } else if (skill7180 === "TIEN_GIAY") {
      return { error: "Tiền Giấy tự kích hoạt ở giai đoạn bỏ bài: lá phải bỏ được trao cho người khác" };
    }
    refreshLastDelta(state);
    return { success: true, state };
  }


  const SK91100 = { "nghiêm hình":"NGHIEM_HINH","nghiem hinh":"NGHIEM_HINH","nghiem_hinh":"NGHIEM_HINH","dụ hàng":"DU_HANG","du hang":"DU_HANG","du_hang":"DU_HANG","ai lao":"AI_LAO","ai_lao":"AI_LAO","nghệ an":"NGHE_AN","nghe an":"NGHE_AN","nghe_an":"NGHE_AN","thuận hóa":"THUAN_HOA","thuan hoa":"THUAN_HOA","thuan_hoa":"THUAN_HOA","tiếp lương":"TIEP_LUONG","tiep luong":"TIEP_LUONG","tiep_luong":"TIEP_LUONG","án binh":"AN_BINH","an binh":"AN_BINH","an_binh":"AN_BINH" };
  const skill91100 = SK91100[norm];
  if (skill91100) { if (!heroHasSkill(player, skill91100)) return { error: "Tướng không có kỹ năng này" }; if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Kỹ năng chỉ dùng trong Giai đoạn Ra bài của bạn" };
  const ok91100 = (description, targetSeat2=0) => { recordAction(state, { type: "SKILL_91100", casterSeat: seat, targetSeat: targetSeat2, description }); refreshLastDelta(state); return { success: true, state }; };

  if (skill91100 === "AN_BINH") {
    player.anBinhEnabled = extraData?.enabled !== false;
    recordAction(state, { type: "AN_BINH_TOGGLE", casterSeat: seat,
      skillActivations: [{ name: "Án Binh", seat }],
      description: `🛡️ <b>${player.generalName}</b> ${player.anBinhEnabled ? "bật" : "tắt"} tiêu dấu [Án Binh]: ${player.anBinhEnabled ? "Trảm kế tiếp đủ dấu sẽ tiêu 2 dấu Thế không thể Đỡ" : "giữ dấu Thế, Trảm thường không tiêu dấu"}.` });
    refreshLastDelta(state); return { success: true, state };
  }
  const table91100 = {
    NGHIEM_HINH: () => {
      if (!heroHasSkill(player, "NGHIEM_HINH") || s6170Used(player, "NghiemHinh")) return { error: "Nghiêm Hình chỉ dùng 1 lần mỗi lượt" };
      const target = state.players.find((x) => x.seat === Number(targetSeat));
      if (!target || !isLivingPlayer(target) || target.seat === seat || areTeammatesInState(state, seat, target.seat)) return { error: "Nghiêm Hình cần chọn 1 địch" };
      const costIdx = player.hand.findIndex((c) => c.id === cardId && cardColor(c.suit) === "BLACK");
      if (costIdx < 0) return { error: "Nghiêm Hình cần bỏ 1 lá Đen" };
      discardCard(state, player.hand.splice(costIdx, 1)[0]);
      s6170MarkUsed(player, "NghiemHinh");
      const kinds = [...new Set((target.hand || []).map(s91100CardKind).filter(Boolean))];
      const options = kinds.map((k) => ({ id: "SEAL_" + k, label: "Niêm phong " + (k === "BASIC" ? "cơ bản" : k === "SCROLL" ? "Cẩm Nang" : "trang bị") }));
      if (kinds.length === 1 && (target.hand || []).length > 0) options.push({ id: "GIVE_ONE", label: "Để địch giao 1 lá thay niêm phong" });
      if (!options.length) { drawCards(state, seat, 1); return ok91100(`⚖️ <b>${player.generalName}</b> thẩm vấn ${target.generalName} nhưng tay địch trống, rút lại 1 lá.`); }
      state.phase = "AWAIT_SKILL_6170";
      state.pendingSkill6170 = { skill: "NGHIEM_HINH_CHOICE", ownerSeat: seat, targetSeat: target.seat, skillName: "Nghiêm Hình", kinds };
      state.skill6170Prompt = { skill: "NGHIEM_HINH_CHOICE", ownerSeat: seat, targetSeat: target.seat,
        description: `⚖️ Tay của ${target.generalName}: ${(target.hand||[]).map((c)=>s6170CardLabel(c)).join(", ") || "(trống)"}. Chọn loại bài niêm phong tới đầu lượt sau của bạn (Đỡ/Diệu Kế khi bị nhắm vẫn dùng được). Hết giờ hệ thống tự niêm phong loại đầu tiên.`,
        title: "⚖️ NGHIÊM HÌNH: CHỌN LOẠI BÀI NIÊM PHONG", confirmText: "⚖️ NIÊM PHONG LOẠI NÀY", passText: "ĐỂ HỆ THỐNG TỰ CHỌN",
        options };
      state.waitingTargetSeat = seat; state.waitingReactionType = "NGHIEM_HINH_CHOICE"; state.waitingTimer = 40; state.timerStartAt = Date.now();
      recordAction(state, { type: "NGHIEM_HINH_PROMPT", seat, targetSeat: target.seat, skillActivations: [{ name: "Nghiêm Hình", seat: seat }],
        description: `⚖️ <b>${player.generalName}</b> bỏ 1 lá Đen kích hoạt [Nghiêm Hình], lật toàn bộ bài tay của ${target.generalName} để thẩm vấn.` });
      return { success: true, state };
    },
    DU_HANG: () => {
      if (!heroHasSkill(player, "DU_HANG") || s6170Used(player, "DuHang")) return { error: "Dụ Hàng chỉ dùng 1 lần mỗi lượt" };
      const target = state.players.find((x) => x.seat === Number(targetSeat));
      if (!target || !isLivingPlayer(target) || target.seat === seat || areTeammatesInState(state, seat, target.seat)) return { error: "Dụ Hàng cần chọn 1 địch" };
      if ((target.s91100?.hangMarks || 0) >= 2) return { error: "Địch đã đủ 2 dấu Hàng" };
      s6170MarkUsed(player, "DuHang");
      const ts = s91100(target); ts.hangMarks = Math.min(2, ts.hangMarks + 1); ts.hangOwnerSeat = seat;
      return ok91100(`🏳️ <b>${player.generalName}</b> kích hoạt [Dụ Hàng], đặt dấu Hàng lên ${target.generalName} (${ts.hangMarks}/2): đồng minh đánh gần hơn, đầu lượt họ có thể mở cửa thành.`, target.seat);
    },
    AI_LAO: () => {
      if (!heroHasSkill(player, "AI_LAO") || s6170Used(player, "AiLao")) return { error: "Ai Lao chỉ dùng 1 lần mỗi lượt" };
      const costIdx = player.hand.findIndex((c) => c.id === cardId);
      if (costIdx < 0) return { error: "Ai Lao cần bỏ 1 lá" };
      discardCard(state, player.hand.splice(costIdx, 1)[0]);
      s6170MarkUsed(player, "AiLao");
      ensureDrawPile(state);
      const revealed = [];
      for (let i = 0; i < 3; i++) { ensureDrawPile(state); if (state._deck.length) revealed.push(state._deck.pop()); }
      const goods = revealed.filter((c) => ["SCROLL", "EQUIPMENT"].includes(s91100CardKind(c)));
      if (!goods.length) {
        for (const c of revealed) state._deck.unshift(c);
        drawCards(state, seat, 1);
        return ok91100(`🐘 <b>${player.generalName}</b> bỏ 1 lá cầu viện [Ai Lao]: cả 3 lá đều cơ bản, chỉ rút 1 lá.`);
      }
      state.phase = "AWAIT_SKILL_6170";
      state.pendingSkill6170 = { skill: "AI_LAO_CHOICE", ownerSeat: seat, targetSeat: seat, skillName: "Ai Lao", revealed };
      state.skill6170Prompt = { skill: "AI_LAO_CHOICE", ownerSeat: seat, targetSeat: seat,
        description: `🐘 Viện binh Ai Lao tới: chọn 1 lá Cẩm Nang/trang bị lấy lên tay, các lá còn lại xuống đáy chồng bài. Hết giờ hệ thống tự lấy lá đầu tiên.`,
        title: "🐘 AI LAO: CHỌN VIỆN BINH", confirmText: "🐘 LẤY LÁ NÀY", passText: "ĐỂ HỆ THỐNG TỰ LẤY",
        options: goods.map((c) => ({ id: c.id, label: s6170CardLabel(c) })) };
      state.waitingTargetSeat = seat; state.waitingReactionType = "AI_LAO_CHOICE"; state.waitingTimer = 40; state.timerStartAt = Date.now();
      recordAction(state, { type: "AI_LAO_PROMPT", seat, skillActivations: [{ name: "Ai Lao", seat: seat }],
        description: `🐘 <b>${player.generalName}</b> bỏ 1 lá cầu viện [Ai Lao], lật 3 lá trên cùng chờ chọn viện binh.` });
      return { success: true, state };
    },
    NGHE_AN: () => {
      if (!heroHasSkill(player, "NGHE_AN")) return { error: "Bạn không có Nghệ An" };
      const cs = s91100(player);
      if (extraData?.ngheAnExpand || cs.bases.length >= 3) {
        if (cs.bases.length < 3) return { error: "Nghệ An cần đủ 3 Căn Cứ để mở rộng" };
        for (const c of cs.bases.splice(0)) discardCard(state, c);
        drawCards(state, seat, 3);
        const ally = state.players.find((x) => x.seat === Number(targetSeat) && isLivingPlayer(x) && x.seat !== seat && areTeammatesInState(state, seat, x.seat))
          || state.players.find((x) => isLivingPlayer(x) && x.seat !== seat && areTeammatesInState(state, seat, x.seat));
        if (ally) drawCards(state, ally.seat, 3);
        return ok91100(`🏯 <b>${player.generalName}</b> bỏ 3 Căn Cứ mở rộng [Nghệ An]: mình rút 3${ally ? `, ${ally.generalName} rút 3` : ""}.`, ally?.seat || 0);
      }
      if (cs.bases.length >= 3) return { error: "Nghệ An đã đủ 3 Căn Cứ, hãy mở rộng" };
      const idx = player.hand.findIndex((c) => c.id === cardId);
      if (idx < 0) return { error: "Nghệ An cần đặt úp 1 lá làm Căn Cứ" };
      cs.bases.push(player.hand.splice(idx, 1)[0]);
      return ok91100(`🏯 <b>${player.generalName}</b> đặt úp 1 lá làm Căn Cứ [Nghệ An] (${cs.bases.length}/3), trữ bài +${cs.bases.length}.`);
    },
    THUAN_HOA: () => {
      if (!heroHasSkill(player, "THUAN_HOA")) return { error: "Bạn không có Thuận Hóa" };
      const cs = s91100(player);
      if (cs.danMarks < 3) return { error: "Thuận Hóa cần tiêu 3 dấu Dân" };
      const target = state.players.find((x) => x.seat === Number(targetSeat));
      const mode = String(extraData?.mode || "").toUpperCase();
      if (mode === "HEAL" && !(target && isLivingPlayer(target) && target.seat !== seat && areTeammatesInState(state, seat, target.seat) && target.hp < target.maxHp)) {
        return { error: "Thuận Hóa hồi máu cần chọn đồng minh đang thiếu máu" };
      }
      cs.danMarks -= 3;
      if (mode !== "DRAW" && target && isLivingPlayer(target) && target.seat !== seat && areTeammatesInState(state, seat, target.seat) && target.hp < target.maxHp) {
        healPlayerHp(state, target, 1);
        return ok91100(`🌾 <b>${player.generalName}</b> tiêu 3 dấu Dân [Thuận Hóa], hồi 1 Máu cho ${target.generalName} (${target.hp}/${target.maxHp}).`, target.seat);
      }
      drawCards(state, seat, 2);
      return ok91100(`🌾 <b>${player.generalName}</b> tiêu 3 dấu Dân [Thuận Hóa], rút 2 lá.`);
    },
    TIEP_LUONG: () => {
      if (!heroHasSkill(player, "TIEP_LUONG")) return { error: "Bạn không có Tiếp Lương" };
      const cs = s91100(player);
      if (cs.boat) return { error: "Đã có 1 Thuyền Lương đang đi" };
      const ally = state.players.find((x) => x.seat === Number(targetSeat));
      if (!ally || !isLivingPlayer(ally) || ally.seat === seat || !areTeammatesInState(state, seat, ally.seat)) return { error: "Tiếp Lương cần chọn 1 đồng minh" };
      const idx = player.hand.findIndex((c) => c.id === cardId);
      if (idx < 0) return { error: "Tiếp Lương cần đặt úp 1 lá làm Thuyền Lương" };
      cs.boat = { allySeat: ally.seat, card: player.hand.splice(idx, 1)[0] };
      return ok91100(`⛵ <b>${player.generalName}</b> đặt úp 1 lá làm Thuyền Lương [Tiếp Lương] chở tới ${ally.generalName}, đầu lượt họ nhận lá.`, ally.seat);
    },
  };
  if (table91100[skill91100]) return table91100[skill91100]();
  }
  // ===== Active skill 61-70 =====
  const SK6170 = {
    "sát thát": "SAT_THAT", "sat that": "SAT_THAT", "sat_that": "SAT_THAT",
    "thiên binh": "THIEN_BINH", "thien binh": "THIEN_BINH", "thien_binh": "THIEN_BINH",
    "lẫn trại": "LAN_TRAI", "lan trai": "LAN_TRAI", "lan_trai": "LAN_TRAI",
    "hàm tử": "HAM_TU", "ham tu": "HAM_TU", "ham_tu": "HAM_TU",
    "dự chấn": "DU_CHAN", "du chan": "DU_CHAN", "du_chan": "DU_CHAN",
    "truyền đạo": "TRUYEN_DAO", "truyen dao": "TRUYEN_DAO", "truyen_dao": "TRUYEN_DAO",
    "khắc bia": "KHAC_BIA", "khac bia": "KHAC_BIA", "khac_bia": "KHAC_BIA",
    "chiêu dụ": "CHIEU_DU", "chieu du": "CHIEU_DU", "chieu_du": "CHIEU_DU",
    "thất trảm": "THAT_TRAM", "that tram": "THAT_TRAM", "that_tram": "THAT_TRAM",
    "sứ giả": "SU_GIA", "su gia": "SU_GIA", "su_gia": "SU_GIA"
  };
  const skill6170 = SK6170[norm];
  if (skill6170) {
    if (!heroHasSkill(player, skill6170)) return { error: "Tướng không có kỹ năng này" };
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Kỹ năng chỉ dùng trong Giai đoạn Ra bài của bạn" };
    const target = state.players.find((x) => x.seat === Number(targetSeat));
    const costIdx = cardId ? player.hand.findIndex((c) => c.id === cardId) : -1;
    const payCost = (pred = () => true) => {
      let idx = costIdx >= 0 && pred(player.hand[costIdx]) ? costIdx : player.hand.findIndex(pred);
      if (idx < 0) return null;
      const c = player.hand.splice(idx, 1)[0];
      discardCard(state, c);
      return c;
    };
    if (skill6170 === "SAT_THAT") {
      if (s6170Used(player, "SatThat")) return { error: "Sát Thát chỉ dùng 1 lần mỗi vòng" };
      if (!target || target.seat === seat || !isLivingPlayer(target) || areTeammatesInState(state, seat, target.seat)) return { error: "Sát Thát cần chọn 1 địch" };
      if (!(target.hand || []).length) return { error: "Địch không có bài trên tay" };
      if (!payCost()) return { error: "Sát Thát cần bỏ 1 lá" };
      s6170MarkUsed(player, "SatThat");
      if (!extraData?.markCardId && s6170IsHuman(player)) {
        return s6170Prompt(state, "SAT_THAT_MARK", seat, target.seat,
          `🗡️ [Sát Thát] Bạn đã xem bài tay của ${target.generalName}. Chọn bí mật 1 lá để đánh dấu: nếu địch dùng/bỏ lá đó trước đầu lượt sau của bạn, bạn rút 2 lá. Hết giờ hệ thống tự đánh dấu lá giá trị cao nhất.`,
          { skillName: "Sát Thát", title: `🗡️ SÁT THÁT: ĐÁNH DẤU BÀI ${target.generalName.toUpperCase()}`,
            confirmText: "🗡️ ĐÁNH DẤU LÁ NÀY", passText: "ĐỂ HỆ THỐNG TỰ ĐÁNH DẤU",
            options: s6170CardOptions(target.hand) });
      }
      const markId = extraData?.markCardId && target.hand.some((c) => c.id === extraData.markCardId)
        ? extraData.markCardId
        : [...target.hand].sort((a, b) => aiCardKeepValue(target, b, state) - aiCardKeepValue(target, a, state))[0].id;
      s6170(player).satThatMark = { targetSeat: target.seat, cardId: markId };
      recordAction(state, { type: "SAT_THAT_MARK", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name: "Sát Thát", seat }],
        description: `🗡️ <b>${player.generalName}</b> vào trại địch kích hoạt [Sát Thát], bí mật đánh dấu 1 lá trên tay ${target.generalName}.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "THIEN_BINH") {
      if (s6170(player).thienBinh.length >= 2) return { error: "Đã có tối đa 2 Hình Nộm" };
      ensureDrawPile(state);
      const top = state._deck.pop();
      if (!top) return { error: "Chồng bài đã cạn" };
      state.deckCount = state._deck.length;
      s6170(player).thienBinh.push(top);
      recordAction(state, { type: "THIEN_BINH_PLACE", casterSeat: seat,
        skillActivations: [{ name: "Thiên Binh", seat }],
        description: `👻 <b>${player.generalName}</b> đan Hình Nộm [Thiên Binh] úp xuống (${s6170(player).thienBinh.length}/2).` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "LAN_TRAI") {
      if (s6170(player).lanTrai) return { error: "Đang Lẫn Trại rồi" };
      if (!target || target.seat === seat || !isLivingPlayer(target) || areTeammatesInState(state, seat, target.seat)) return { error: "Lẫn Trại cần chọn 1 địch" };
      if (!payCost()) return { error: "Lẫn Trại cần bỏ 1 lá" };
      s6170(player).lanTrai = { targetSeat: target.seat, damaged: false };
      recordAction(state, { type: "LAN_TRAI_START", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name: "Lẫn Trại", seat }],
        description: `🎭 <b>${player.generalName}</b> giả cờ áo giặc [Lẫn Trại] vào trại ${target.generalName}: khoảng cách hai chiều là 1, chỉ gây sát thương cho địch này.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "HAM_TU") {
      if (s6170(player).hamTu) return { error: "Đã có Phục Binh" };
      let idx = costIdx >= 0 && isSlash(player.hand[costIdx]) ? costIdx : player.hand.findIndex((c) => isSlash(c));
      if (idx < 0) return { error: "Hàm Tử cần đặt 1 lá Trảm úp xuống" };
      s6170(player).hamTu = player.hand.splice(idx, 1)[0];
      recordAction(state, { type: "HAM_TU_PLACE", casterSeat: seat,
        skillActivations: [{ name: "Hàm Tử", seat }],
        description: `⚔️ <b>${player.generalName}</b> đặt Phục Binh [Hàm Tử] úp xuống chờ địch dùng trang bị/Cẩm Nang.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "DU_CHAN") {
      if (s6170Used(player, "DuChan")) return { error: "Dự Chấn chỉ dùng 1 lần mỗi lượt" };
      const guessRaw = String(extraData?.color || targetSeat || "RED").toUpperCase();
      const guess = { WHITE: "ORANGE", YELLOW: "BLUE" }[guessRaw] || guessRaw;
    if (!["RED", "BLACK", "ORANGE", "BLUE"].includes(guess)) return { error: "Dự Chấn cần đoán màu Đỏ/Đen/Cam/Xanh Dương" };
      // Du Chan buff 40/60: khong con phi bo 1 la;
      s6170MarkUsed(player, "DuChan");
      ensureDrawPile(state);
      const top = state._deck[state._deck.length - 1];
      if (!top) return { error: "Chồng bài đã cạn" };
      const actual = cardColor(top.suit);
      if (actual === guess) {
        drawCards(state, seat, 2);
        recordAction(state, { type: "DU_CHAN_SUCCESS", casterSeat: seat,
          skillActivations: [{ name: "Dự Chấn", seat }],
          description: `🔮 <b>${player.generalName}</b> bói [Dự Chấn] đoán đúng màu ${guess}, rút 2 lá!` });
      } else {
        state._deck.unshift(state._deck.pop());
        recordAction(state, { type: "DU_CHAN_FAIL", casterSeat: seat,
          skillActivations: [{ name: "Dự Chấn", seat }],
          description: `🔮 <b>${player.generalName}</b> bói [Dự Chấn] đoán sai (lá trên cùng màu ${actual}), đưa lá đó xuống đáy chồng bài.` });
      }
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "TRUYEN_DAO") {
      if (s6170(player).truyenDaoBook) return { error: "Đã đặt Sách rồi" };
      if (!target || target.seat === seat || !isLivingPlayer(target) || !areTeammatesInState(state, seat, target.seat)) return { error: "Truyền Đạo cần chọn đồng minh" };
      let idx = costIdx >= 0 ? costIdx : (player.hand.length ? 0 : -1);
      if (idx < 0) return { error: "Truyền Đạo cần đặt 1 lá trên tay" };
      const book = player.hand.splice(idx, 1)[0];
      s6170(player).truyenDaoBook = { card: book, allySeat: target.seat };
      recordAction(state, { type: "TRUYEN_DAO_PLACE", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name: "Truyền Đạo", seat }],
        description: `📖 <b>${player.generalName}</b> đặt Sách [Truyền Đạo] úp trước ${target.generalName}.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "KHAC_BIA") {
      const bia = s6170(player).khacBia;
      if (bia.length < 2) return { error: "Khắc Bia cần đủ 2 Bia (bỏ 1, dùng 1)" };
      if (!extraData?.biaCardId && s6170IsHuman(player)) {
        return s6170Prompt(state, "KHAC_BIA_USE", seat, Number(targetSeat) || 0,
          `🪨 [Khắc Bia] Chọn Bia sẽ dùng như lá Cẩm Nang gốc; Bia còn lại bị bỏ. Hết giờ hệ thống tự dùng Bia đầu tiên.`,
          { skillName: "Khắc Bia", useTargetSeat: Number(targetSeat) || 0,
            usePayload: extraData?.payload || {},
            title: "🪨 KHẮC BIA: CHỌN BIA ĐỂ DÙNG",
            confirmText: "🪨 DÙNG BIA NÀY", passText: "ĐỂ HỆ THỐNG TỰ CHỌN",
            options: s6170CardOptions(bia) });
      }
      const useIdx = extraData?.biaCardId ? bia.findIndex((c) => c.id === extraData.biaCardId) : 0;
      if (useIdx < 0) return { error: "Bia đã chọn không còn" };
      const useCard = bia.splice(useIdx, 1)[0];
      const costBia = bia.splice(0, 1)[0];
      discardCard(state, costBia);
      recordAction(state, { type: "KHAC_BIA_USE", casterSeat: seat, targetSeat: Number(targetSeat) || 0,
        skillActivations: [{ name: "Khắc Bia", seat }],
        description: `🪨 <b>${player.generalName}</b> bỏ 1 Bia, dùng Bia còn lại như [${useCard.name}] theo [Khắc Bia]!` });
      player.hand.push(useCard);
      return handlePlayCard(state, seat, useCard.id, targetSeat, { ...(extraData?.payload || {}), _doiNanResolved: true, _hamTuResolved: true });
    }
    if (skill6170 === "CHIEU_DU") {
      if (s6170(player).chieuDu || player.usedSkills?.ChieuDuThisTurn) return { error: "Chiêu Dụ chỉ dùng 1 lần mỗi vòng" };
      if (!target || target.seat === seat || !isLivingPlayer(target) || areTeammatesInState(state, seat, target.seat)) return { error: "Chiêu Dụ cần chọn 1 địch" };
      if (!payCost()) return { error: "Chiêu Dụ cần bỏ 1 lá" };
      player.usedSkills = player.usedSkills || {}; player.usedSkills.ChieuDuThisTurn = true; s6170(player).chieuDu = { targetSeat: target.seat, damaged: false };
      recordAction(state, { type: "CHIEU_DU_START", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name: "Chiêu Dụ", seat }],
        description: `🕊️ <b>${player.generalName}</b> phát [Chiêu Dụ] tới ${target.generalName}: nhịn gây sát thương thì cả hai rút bài, gây sát thương thì phải bỏ bài/trang bị.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "THAT_TRAM") {
      const used = Number(player.usedSkills?.ThatTramCount) || 0;
      if (used >= 2) return { error: "Thất Trảm chỉ dùng 2 lần mỗi lượt" };
      if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Thất Trảm cần chọn người khác" };
      const ids = parseSkillCardIds(cardId);
      let pair = null;
      if (ids.length >= 2) {
        const a = player.hand.find((c) => c.id === ids[0]);
        const b = player.hand.find((c) => c.id === ids[1]);
        if (a && b && cardColor(a.suit) === cardColor(b.suit)) pair = [a, b];
      }
      if (!pair) {
        outer: for (let i = 0; i < player.hand.length; i++) for (let j = i + 1; j < player.hand.length; j++) {
          if (cardColor(player.hand[i].suit) === cardColor(player.hand[j].suit)) { pair = [player.hand[i], player.hand[j]]; break outer; }
        }
      }
      if (!pair) return { error: "Thất Trảm cần bỏ 2 lá cùng màu" };
      const zones = ["equipments", "judgements", "hand"];
      let destroyed = null;
      const chosenZone = zones.includes(extraData?.destroyZone) ? extraData.destroyZone : null;
      if (chosenZone && extraData?.destroyCardId) {
        const idx = (target[chosenZone] || []).findIndex((c) => c.id === extraData.destroyCardId);
        if (idx >= 0) destroyed = target[chosenZone].splice(idx, 1)[0];
      }
      if (!destroyed && chosenZone === "hand" && (target.hand || []).length) {
        // Bài tay địch là úp: chọn vị trí mù, không đọc exact lá để phá.
        destroyed = target.hand.splice(Math.floor(Math.random() * target.hand.length), 1)[0];
      }
      if (!destroyed) {
        for (const zone of zones) {
          if ((target[zone] || []).length) { destroyed = target[zone].splice(0, 1)[0]; break; }
        }
      }
      if (!destroyed) return { error: "Mục tiêu không có bài trong vùng chơi" };
      for (const c of pair) discardCard(state, player.hand.splice(player.hand.findIndex((x) => x.id === c.id), 1)[0]);
      discardCard(state, destroyed);
      player.usedSkills = player.usedSkills || {};
      player.usedSkills.ThatTramCount = used + 1;
      drawCards(state, seat, 1);
      recordAction(state, { type: "THAT_TRAM_TRIGGERED", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name: "Thất Trảm", seat }],
        description: `📜 <b>${player.generalName}</b> dâng [Thất Trảm], bỏ 2 lá cùng màu phá hủy 1 lá của ${target.generalName}, rút 1 lá.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
    if (skill6170 === "SU_GIA") {
      if (s6170Used(player, "SuGia")) return { error: "Sứ Giả chỉ dùng 1 lần mỗi lượt" };
      if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Sứ Giả cần chọn người khác" };
      if (!(target.equipments || []).length) return { error: "Mục tiêu không có trang bị" };
      let idx = costIdx >= 0 ? costIdx : (player.hand.length ? 0 : -1);
      if (idx < 0) return { error: "Sứ Giả cần đưa 1 lá trên tay" };
      const given = player.hand.splice(idx, 1)[0];
      target.hand.push(given);
      const takenIdx = extraData?.takeEquipmentId
        ? target.equipments.findIndex((c) => c.id === extraData.takeEquipmentId) : 0;
      const taken = target.equipments.splice(takenIdx >= 0 ? takenIdx : 0, 1)[0];
      player.hand.push(taken);
      drawCards(state, seat, 2); s6170MarkUsed(player, "SuGia");
      recordAction(state, { type: "SU_GIA_TRIGGERED", casterSeat: seat, targetSeat: target.seat,
        skillActivations: [{ name: "Sứ Giả", seat }],
        description: `✉️ <b>${player.generalName}</b> dùng [Sứ Giả], đưa 1 lá cho ${target.generalName} lấy 1 trang bị về tay, rút 2 lá.` });
      refreshLastDelta(state);
      return { success: true, state };
    }
  }

  if (norm.includes("tiên phong") || norm.includes("tien phong") || norm === "tien_phong") {
    if (!heroHasSkill(player, "TIEN_PHONG")) return { error: "Chỉ Nàng Nội mới có kỹ năng Tiên Phong" };
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Tiên Phong chỉ kích hoạt trong lượt của bạn" };
    if (player.tienPhongUsed) return { error: "Tiên Phong là Hạn Định Kỹ, chỉ dùng một lần trong cả trận" };
    player.tienPhongUsed = true;
    player.extraSlashLimit = (Number(player.extraSlashLimit) || 0) + 99;
    const drawn = drawCards(state, seat, 4);
    recordAction(state, {
      type: "TIEN_PHONG_TRIGGERED",
      casterSeat: seat,
      cardsDrawn: drawn.length,
      skillActivations: [{ name: "Tiên Phong", seat }],
      description: `⚔️ <b>${player.generalName}</b> kích hoạt Hạn Định Kỹ [Tiên Phong], rút thêm ${drawn.length} lá bài và Trảm không giới hạn trong lượt này!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  // HEROES_41_50_ACTIVE_SKILLS
  if (norm.includes("diên hồng") || norm.includes("dien hong")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "DIEN_HONG")) {
      return { error: "Diên Hồng chỉ dùng trong Giai đoạn Ra bài của bạn" };
    }
    const scrollIdx = (player.hand || []).findIndex(c => (c.id === cardId || c.name === cardId) && (c.category === CARD_CATEGORIES.INSTANT_SCROLL || c.category === CARD_CATEGORIES.DELAYED_SCROLL));
    if (scrollIdx < 0) return { error: "Cần chọn 1 lá Cẩm Nang trên tay để bỏ" };
    const target = state.players.find(cand => cand.seat === Number(targetSeat));
    if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Mục tiêu Diên Hồng không hợp lệ" };

    const costCard = player.hand.splice(scrollIdx, 1)[0];
    discardCard(state, costCard);
    target.dienHongBuff = (Number(target.dienHongBuff) || 0) + 1;
    recordAction(state, {
      type: "DIEN_HONG_TRIGGERED",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: costCard.id,
      cardName: costCard.name,
      skillActivations: [{ name: "Diên Hồng", seat }],
      description: `📜 <b>${player.generalName}</b> kích hoạt [Diên Hồng], bỏ ${formatCardText(costCard)} tăng +1 sát thương cho đòn Trảm kế tiếp của <b>${target.generalName}</b>!`
    });
    return startHarvestEffect(state, seat, {
      id: `DIEN_HONG_HARVEST_${seat}_${Date.now()}`,
      name: "Mở Kho Cứu Tế",
      suit: costCard.suit,
      rank: costCard.rank,
      category: CARD_CATEGORIES.INSTANT_SCROLL,
      subType: CARD_SUBTYPES.HARVEST
    }, { isVirtual: true });
  }

  if (norm.includes("can gián") || norm.includes("can gian")) {
    if (state.phase !== "AWAIT_CAN_GIAN") return { error: "Không phải thời điểm dùng Can Gián" };
    return handleRespondAction(state, seat, true, cardId);
  }

  if (norm.includes("thủ pháp") || norm.includes("thu phap")) {
    if (state.phase !== "AWAIT_THU_PHAP_DISCARD") return { error: "Không phải thời điểm bỏ bài theo Thủ Pháp" };
    return handleDiscardCards(state, seat, [cardId]);
  }

  if (norm.includes("thang mộc") || norm.includes("thang moc") || norm.includes("thang_moc") || norm === "thang_moc") {
    if (state.phase !== "AWAIT_THANG_MOC") return { error: "Không phải thời điểm dùng Thang Mộc" };
    return handleRespondAction(state, seat, true, cardId);
  }

  if (norm.includes("tiến thoái") || norm.includes("tien thoai") || norm === "tien_thoai") {
    if (!heroHasSkill(player, "TIEN_THOAI")) return { error: "Chỉ Lý Thường Kiệt mới có kỹ năng Tiến Thoái" };
    recordAction(state, {
      type: "TIEN_THOAI_ACTIVATED",
      casterSeat: seat,
      skillActivations: [{ name: "Tiến Thoái", seat }],
      description: `⚡ <b>${player.generalName}</b> kích hoạt [Tiến Thoái], hoán đổi Trảm ⟷ Đỡ!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("nam quốc sơn hà") || norm.includes("nam quoc son ha") || norm === "nam_quoc_son_ha") {
    if (!heroHasSkill(player, "NAM_QUOC_SON_HA")) return { error: "Chỉ Lý Thường Kiệt mới có kỹ năng Nam Quốc Sơn Hà" };
    if (state.phase === "AWAIT_NAM_QUOC_SON_HA" && state.waitingTargetSeat === seat) {
      let targetsStr = String(targetSeat || "");
      if (extraData?.targetSeats && Array.isArray(extraData.targetSeats)) {
        targetsStr = extraData.targetSeats.join(",");
      }
      return handleRespondAction(state, seat, true, targetsStr);
    }
    return { error: "Nam Quốc Sơn Hà chỉ kích hoạt khi bạn gây sát thương" };
  }

  if (norm.includes("cơ biến") || norm.includes("co bien") || norm === "co_bien") {
    if (!heroHasSkill(player, "CO_BIEN")) return { error: "Chỉ tướng có Cơ Biến mới có thể dùng kỹ năng này" };
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Cơ Biến chỉ dùng trong Giai đoạn Ra bài của bạn" };

    let handIndex = (player.hand || []).findIndex(
      (card) => (card.id === cardId || String(card.id) === String(cardId) || card.name === cardId) && isBlackCardSuit(card.suit)
    );
    let equipIndex = -1;
    if (handIndex < 0) {
      equipIndex = (player.equipments || []).findIndex(
        (card) => (card.id === cardId || String(card.id) === String(cardId) || card.name === cardId) && isBlackCardSuit(card.suit)
      );
    }
    if (handIndex < 0 && equipIndex < 0) {
      if (!cardId) {
        handIndex = (player.hand || []).findIndex((card) => isBlackCardSuit(card.suit));
        if (handIndex < 0) {
          equipIndex = (player.equipments || []).findIndex((card) => isBlackCardSuit(card.suit));
        }
      }
    }
    if (handIndex < 0 && equipIndex < 0) {
      return { error: "Cơ Biến cần chọn 1 lá bài Đen trên tay hoặc đang trang bị" };
    }

    const exchanged = handIndex >= 0
      ? player.hand.splice(handIndex, 1)[0]
      : player.equipments.splice(equipIndex, 1)[0];

    if (exchanged.orig_name) {
      exchanged.name = exchanged.orig_name;
      exchanged.subType = exchanged.orig_subType;
      exchanged.category = exchanged.orig_category;
      exchanged.desc = exchanged.orig_desc;
      delete exchanged.orig_name;
      delete exchanged.orig_subType;
      delete exchanged.orig_category;
      delete exchanged.orig_desc;
    }

    discardCard(state, exchanged);
    drawCards(state, seat, 1);
    recordAction(state, {
      type: "CO_BIEN_TRIGGERED",
      casterSeat: seat,
      cardId: exchanged.id,
      cardName: exchanged.name,
      skillActivations: [{ name: "Cơ Biến", seat }],
      description: `🔄 <b>${player.generalName}</b> kích hoạt [Cơ Biến], đổi lá Đen [${exchanged.name}] lấy 1 lá mới!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("phù trấn") || norm.includes("phu tran") || norm === "phu_tran") {
    if (!heroHasSkill(player, "PHU_TRAN")) return { error: "Chỉ tướng có Phù Trấn mới có thể dùng kỹ năng này" };
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Phù Trấn chỉ dùng trong Giai đoạn Ra bài của bạn" };

    const isWeaponCard = (c) => {
      if (!c) return false;
      if (c.subType === CARD_SUBTYPES.WEAPON || c.subType === 6) return true;
      const name = String(c.name || "").toLowerCase();
      return name.includes("thuận thiên") || name.includes("song cung") || name.includes("nỏ thần")
        || name.includes("trường đao") || name.includes("thương ngâu") || name.includes("súng thần công")
        || name.includes("hỏa mai") || name.includes("liêm đao") || name.includes("đoản đao");
    };

    let handIndex = (player.hand || []).findIndex(
      (card) => (card.id === cardId || String(card.id) === String(cardId) || card.name === cardId) && isWeaponCard(card)
    );
    let equipIndex = -1;
    if (handIndex < 0) {
      equipIndex = (player.equipments || []).findIndex(
        (card) => (card.id === cardId || String(card.id) === String(cardId) || card.name === cardId) && isWeaponCard(card)
      );
    }
    if (handIndex < 0 && equipIndex < 0) {
      if (!cardId) {
        handIndex = (player.hand || []).findIndex(isWeaponCard);
        if (handIndex < 0) {
          equipIndex = (player.equipments || []).findIndex(isWeaponCard);
        }
      }
    }
    if (handIndex < 0 && equipIndex < 0) {
      return { error: "Phù Trấn cần chọn 1 lá Vũ Khí trên tay hoặc đang trang bị để đổi" };
    }

    const exchanged = handIndex >= 0
      ? player.hand.splice(handIndex, 1)[0]
      : player.equipments.splice(equipIndex, 1)[0];

    if (exchanged.orig_name) {
      exchanged.name = exchanged.orig_name;
      exchanged.subType = exchanged.orig_subType;
      exchanged.category = exchanged.orig_category;
      exchanged.desc = exchanged.orig_desc;
      delete exchanged.orig_name;
      delete exchanged.orig_subType;
      delete exchanged.orig_category;
      delete exchanged.orig_desc;
    }

    discardCard(state, exchanged);
    drawCards(state, seat, 1);
    recordAction(state, {
      type: "PHU_TRAN_EXCHANGE",
      casterSeat: seat,
      cardId: exchanged.id,
      cardName: exchanged.name,
      skillActivations: [{ name: "Phù Trấn", seat }],
      description: `🏹 <b>${player.generalName}</b> kích hoạt [Phù Trấn], đổi vũ khí [${exchanged.name}] lấy 1 lá mới!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("hịch tướng") || norm.includes("hich tuong")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "HICH_TUONG")) return { error: "Hịch Tướng chỉ dùng trong Giai đoạn Ra bài của bạn" };
    if (player.usedSkills?.HichTuong) return { error: "Hịch Tướng chỉ dùng 1 lần mỗi lượt" };
    const ids = cardId ? String(cardId).split(",").map(id => id.trim()).filter(Boolean) : [];
    if (new Set(ids).size !== ids.length || ids.some(id => !player.hand.some(card => card.id === id && isSlash(card)))) return { error: "Chỉ được chọn các lá Trảm của chính bạn" };
    player.usedSkills = player.usedSkills || {};
    player.usedSkills.HichTuong = true;
    state.hichTuongPending = { casterSeat: seat, seats: getModeSeatOrder(state).filter(value => value !== seat), total: 0, rewards: {} };
    if (!ids.length) state.hichTuongPending.seats.unshift(seat);
    for (const id of ids) {
      discardCard(state, player.hand.splice(player.hand.findIndex(card => card.id === id), 1)[0]);
      state.hichTuongPending.total++;
    }
    return startNextHichTuongPrompt(state);
  }

  if (norm.includes("bổn tộc") || norm.includes("bon toc")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "BON_TOC")) return { error: "Bổn Tộc chỉ dùng trong Giai đoạn Ra bài của bạn" };
    const target = state.players.find(candidate => candidate.seat === Number(targetSeat));
    if (!isLivingPlayer(target) || target.seat === seat || getDistance(state, seat, target.seat) > 1) return { error: "Bổn Tộc cần người khác trong tầm ngựa 1" };
    if (!target.hand.length) return { error: "Mục tiêu không có bài trên tay" };
    const key = `BonToc_${target.seat}`;
    if (player.usedSkills?.BonTocUsed) return { error: "Bổn Tộc chỉ dùng tối đa 1 lần trong mỗi giai đoạn ra bài" }; // final37 nerf
    if (player.usedSkills?.[key]) return { error: "Mỗi người chỉ được chọn bằng Bổn Tộc 1 lần trong giai đoạn ra bài" };
    player.usedSkills = player.usedSkills || {};
    player.usedSkills[key] = true;
    player.usedSkills.BonTocUsed = true; // final37
    recordAction(state, { type: "BON_TOC_REVEAL", casterSeat: seat, targetSeat: target.seat,
      skillActivations: [{ name: "Bổn Tộc", seat }], description: `👁️ ${player.generalName} xem bài của ${target.generalName} bằng [Bổn Tộc] để lấy 1 lá.` });
    return setSkillSelection(state, seat, target.seat, "BON_TOC",
      target.hand.map((card, index) => ({ token: `HAND:${index}`, zone: "HAND", card, label: "LẤY LÁ NÀY" })));
  }

  if (norm === "thấu thủy" || norm === "thau thuy") {
    if (!heroHasSkill(player, "THAU_THUY") || !player.hand.some(card => card.id === cardId && isSlash(card))) return { error: "Thấu Thủy cần một lá Trảm trên tay" };
    return handlePlayCard(state, seat, cardId, targetSeat, { thauThuyConvert: true });
  }
  if (norm.includes("dũng tướng") || norm.includes("dung tuong")) {
    if (!heroHasSkill(player, "DUNG_TUONG") || !player.hand.some(card => card.id === cardId && cardColor(card.suit) === "BLACK")) return { error: "Dũng Tướng cần 1 lá Đen trên tay" };
    return handlePlayCard(state, seat, cardId, targetSeat, { useSkill: "DUNG_TUONG" });
  }
  if (norm.includes("chế nỏ") || norm.includes("che no")) {
    return handleToggleSkill(state, seat, "Chế Nỏ");
  }
  if (norm.includes("phục kích") || norm.includes("phuc kich")) {
    if (!player.hand.some(card => card.id === cardId)) return { error: "Phục Kích cần chọn một lá trên tay" };
    return handlePlayCard(state, seat, cardId, targetSeat, { useSkill: "PHUC_KICH" });
  }
  if (norm.includes("vân đồn") || norm.includes("van don")) {
    if (!heroHasSkill(player, "VAN_DON")) return { error: "Bạn không có Vân Đồn" };
    const equipment = [...player.hand, ...player.equipments].find(card => card.id === cardId && card.category === CARD_CATEGORIES.EQUIPMENT);
    if (!equipment || !Number(targetSeat) || Number(targetSeat) === seat) return { error: "Vân Đồn cần 1 trang bị và 1 người khác" };
    return handlePlayCard(state, seat, equipment.id, targetSeat, { useSkill: "VAN_DON" });
  }

  if (norm.includes("định triều") || norm.includes("dinh trieu")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "DINH_TRIEU")) {
      return { error: "Định Triều chỉ dùng trong lượt của bạn" };
    }
    if (player.usedSkills?.DinhTrieu) return { error: "Định Triều chỉ dùng 1 lần mỗi lượt" };
    const scrollIdx = (player.hand || []).findIndex((c) => (c.id === cardId || c.name === cardId) && (c.category === CARD_CATEGORIES.INSTANT_SCROLL || c.category === CARD_CATEGORIES.DELAYED_SCROLL));
    if (scrollIdx < 0) return { error: "Cần chọn 1 lá Bài Cẩm Nang trên tay để trao" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Mục tiêu Định Triều không hợp lệ" };

    player.usedSkills = player.usedSkills || {};
    player.usedSkills.DinhTrieu = true;
    const scrollCard = player.hand.splice(scrollIdx, 1)[0];
    target.hand.push(scrollCard);
    drawCards(state, seat, 2); // final36 buff nho: Dinh Trieu rut 1->2
    recordAction(state, {
      type: "DINH_TRIEU_RESOLVED",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: scrollCard.id,
      cardName: scrollCard.name,
      skillActivations: [{ name: "Định Triều", seat }],
      description: `📜 <b>${player.generalName}</b> dùng [Định Triều], trao cẩm nang ${formatCardText(scrollCard)} cho <b>${target.generalName}</b> và rút 2 lá bài!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if ((norm.includes("thùy liêm") || norm.includes("thuy liem") || norm.includes("nhiếp chính") || norm.includes("nhiep chinh")) && heroHasSkill(player, "NHIEP_CHINH_Y_LAN")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Thùy Liêm chỉ dùng trong lượt của bạn" };
    if (player.usedSkills?.NhiepChinhGift) return { error: "Thùy Liêm chỉ tặng bài 1 lần mỗi lượt" };
    const cardIdx = (player.hand || []).findIndex((c) => c.id === cardId || c.name === cardId);
    if (cardIdx < 0) return { error: "Cần chọn 1 lá bài trên tay để tặng" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Mục tiêu tặng bài không hợp lệ" };

    player.usedSkills = player.usedSkills || {};
    player.usedSkills.NhiepChinhGift = true;
    const gifted = player.hand.splice(cardIdx, 1)[0];
    target.hand.push(gifted);
    recordAction(state, {
      type: "NHIEP_CHINH_GIFT",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: gifted.id,
      cardName: gifted.name,
      skillActivations: [{ name: "Thùy Liêm", seat }],
      description: `👑 <b>${player.generalName}</b> dùng [Thùy Liêm], tặng 1 lá bài cho <b>${target.generalName}</b>!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("chuyên chế") || norm.includes("chuyen che")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "CHUYEN_CHE")) {
      return { error: "Chuyên Chế chỉ dùng trong Giai đoạn Ra bài của bạn" };
    }
    const cardIdx = (player.hand || []).findIndex((c) => c.id === cardId || c.name === cardId);
    if (cardIdx < 0) return { error: "Cần chọn 1 lá bài trên tay để bỏ" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Mục tiêu Chuyên Chế không hợp lệ" };
    if (!target.equipments || target.equipments.length === 0) return { error: "Mục tiêu không có trang bị để hủy" };

    const rawEquipId = (extraData && typeof extraData === "object"
      ? (extraData.targetEquipId || extraData.targetCardId || extraData.target_equip_id || extraData.extraData?.targetEquipId)
      : extraData);
    let equipIdx = -1;
    if (rawEquipId) {
      const cleanEquip = String(rawEquipId).replace(/^EQUIPMENT:/, "").trim();
      equipIdx = target.equipments.findIndex((e) =>
        e.id === cleanEquip ||
        e.name === cleanEquip ||
        String(e.id) === cleanEquip ||
        e.name === rawEquipId ||
        ("EQUIPMENT:" + e.name) === rawEquipId ||
        ("EQUIPMENT:" + e.id) === rawEquipId
      );
      if (equipIdx < 0) return { error: "Trang bị Chuyên Chế đã chọn không còn hợp lệ" };
    }
    if (equipIdx < 0) equipIdx = 0;
    const costCard = player.hand.splice(cardIdx, 1)[0];
    discardCard(state, costCard);
    const destroyedEquip = target.equipments.splice(equipIdx, 1)[0];
    discardCard(state, destroyedEquip);

    state.phase = "AWAIT_CHUYEN_CHE_RESPOND";
    state.waitingTargetSeat = target.seat;
    state.waitingReactionType = "SLASH";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.chuyenCheSourceSeat = seat;
    recordAction(state, {
      type: "CHUYEN_CHE_PROMPT",
      casterSeat: seat,
      targetSeat: target.seat,
      destroyedCard: cardSummary(destroyedEquip),
      skillActivations: [{ name: "Chuyên Chế", seat }],
      description: `⚔️ <b>${player.generalName}</b> dùng [Chuyên Chế], bỏ 1 lá hủy ${formatCardText(destroyedEquip)} của <b>${target.generalName}</b>! Mục tiêu phải ra 1 lá Trảm hoặc tự mất 1 Máu.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("nghịch ý") || norm.includes("nghich y")) {
    const active = state.activeCard || {};
    if (state.phase !== "AWAIT_NGHICH_Y" || state.waitingTargetSeat !== seat || active.targetSeat !== seat || !heroHasSkill(player, "NGHICH_Y")) return { error: "Nghịch Ý không còn hiệu lực" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    const costIndex = player.hand.findIndex((card) => card.id === cardId);
    const slashCasterSeat = active.casterSeat || state.turnSeat;
    if (!target || !isLivingPlayer(target) || target.seat === seat || target.seat === slashCasterSeat || !hasWeaponRange(state, seat, target.seat)) return { error: "Nghịch Ý cần chọn 1 người khác trong tầm đánh" };
    if (isDaTrachSlashBlocked(target, active)) return { error: "Dạ Trạch: mục tiêu không có bài trên tay nên không thể bị Trảm chỉ định" };
    if (costIndex < 0) return { error: "Nghịch Ý cần bỏ 1 lá trên tay" };
    const pending = state.pendingNghichY;
    if (!pending) return { error: "Nghịch Ý không còn đòn Trảm đang chờ" };
    discardCard(state, player.hand.splice(costIndex, 1)[0]);
    active.targetSeat = target.seat;
    recordAction(state, { type: "NGHICH_Y_TRIGGERED", casterSeat: seat, targetSeat: target.seat, skillActivations: [{ name: "Nghịch Ý", seat }], description: `🌀 ${player.generalName} bỏ 1 lá kích hoạt [Nghịch Ý], chuyển Trảm sang ${target.generalName}.` });
    state.pendingNghichY = null;
    return startSlashResolution(state, pending.slashCard, pending.casterSeat, target.seat, pending.options);
  }

  if (norm.includes("dẫn cầu") || norm.includes("dan cau")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "DAN_CAU")) return { error: "Dẫn Cầu chỉ dùng trong lượt của bạn" };
    if (player.usedSkills?.DanCau) return { error: "Dẫn Cầu chỉ dùng 1 lần mỗi lượt" };
    const parts = String(cardId || "").split("|");
    const costIndex = player.hand.findIndex((card) => card.id === parts[0]);
    const forced = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    const forcedTarget = state.players.find((candidate) => candidate.seat === Number(parts[1] || 0));
    if (costIndex < 0) return { error: "Dẫn Cầu cần trao 1 lá trên tay" };
    if (!forced || !isLivingPlayer(forced) || forced.seat === seat) return { error: "Dẫn Cầu cần chọn người bị ép" };
    if (!forcedTarget || !isLivingPlayer(forcedTarget) || forcedTarget.seat === forced.seat || !hasWeaponRange(state, forced.seat, forcedTarget.seat)) return { error: "Mục tiêu Trảm không hợp lệ: phải chọn người trong tầm của người được chọn đánh" };
    if (!player.usedSkills) player.usedSkills = {};
    player.usedSkills.DanCau = true;
    forced.hand.push(player.hand.splice(costIndex, 1)[0]);
    state.phase = "AWAIT_DAN_CAU";
    state.waitingTargetSeat = forced.seat;
    state.waitingReactionType = "SLASH";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = { cardName: "Dẫn Cầu", casterSeat: seat, forcedTargetSeat: forcedTarget.seat };
    recordAction(state, { type: "DAN_CAU_PROMPT", casterSeat: seat, targetSeat: forced.seat, targetSeat2: forcedTarget.seat, skillActivations: [{ name: "Dẫn Cầu", seat }], description: `🌉 ${player.generalName} trao 1 lá cho ${forced.generalName}, ép Trảm ${forcedTarget.generalName} hoặc cướp 2 lá vùng chơi.` });
    return { success: true, state };
  }

  if (norm.includes("bình sạn") || norm.includes("binh san")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "BINH_SAN")) return { error: "Bình Sạn chỉ dùng trong lượt của bạn" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Bình Sạn cần chọn 1 mục tiêu khác" };
    const handIndex = player.hand.findIndex((card) => card.id === cardId && card.category === CARD_CATEGORIES.EQUIPMENT);
    const equipIndex = player.equipments.findIndex((card) => card.id === cardId);
    if (handIndex < 0 && equipIndex < 0) return { error: "Bình Sạn cần bỏ 1 lá trang bị" };
    if ((target.hand || []).length === 0 && (target.equipments || []).length === 0 && (target.judgements || []).length === 0) {
      return { error: "Mục tiêu không có bài trong vùng chơi để Bình Sạn" };
    }
    const cost = handIndex >= 0 ? player.hand.splice(handIndex, 1)[0] : player.equipments.splice(equipIndex, 1)[0];
    discardCard(state, cost);
    return startTargetCardSelection(state, { id: `BINH_SAN_${seat}_${Date.now()}`, name: "Bình Sạn", subType: CARD_SUBTYPES.DISMANTLE }, seat, target.seat, { allowDelayed: true, includeHand: true, operation: "DESTROY", effectType: "BINH_SAN" });
  }

  if (norm.includes("tây phu") || norm.includes("tay phu")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "TAY_PHU")) return { error: "Tây Phu chỉ dùng trong lượt của bạn" };
    if (player.usedSkills?.TayPhuThisTurn) return { error: "Tây Phu chỉ dùng 1 lần mỗi lượt" };
    const ids = parseSkillCardIds(cardId);
    if (ids.length !== 1 || ids.some((id) => !player.hand.some((card) => card.id === id))) return { error: "Tây Phu cần chọn đúng 1 lá trên tay" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Tây Phu cần chọn 1 mục tiêu bất kỳ" };
    for (const id of ids) { const index = player.hand.findIndex((card) => card.id === id); discardCard(state, player.hand.splice(index, 1)[0]); }
    player.usedSkills = player.usedSkills || {}; player.usedSkills.TayPhuThisTurn = true;
    const duel = { id: `TAY_PHU_${seat}_${Date.now()}`, name: "Huyết Chiến", subType: CARD_SUBTYPES.DUEL, category: CARD_CATEGORIES.INSTANT_SCROLL };
    recordAction(state, { type: "TAY_PHU_TRIGGERED", casterSeat: seat, targetSeat: target.seat, skillActivations: [{ name: "Tây Phu", seat }], description: `⚔️ ${player.generalName} bỏ 1 lá kích hoạt [Tây Phu], xem như sử dụng Huyết Chiến lên ${target.generalName}.` });
    return startNullifyChain(state, duel, seat, target.seat);
  }

  if (norm.includes("thủy chiến") || norm.includes("thuy chien")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "THUY_CHIEN")) return { error: "Thủy Chiến chỉ dùng trong lượt của bạn" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    const index = player.hand.findIndex((card) => card.id === cardId && ["Cam", "Xanh Dương"].includes(card.suit));
    if (index < 0) return { error: "Thủy Chiến cần 1 lá bài Cam hoặc bài Xanh Dương trên tay" };
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Thủy Chiến cần chọn 1 người khác" };
    if (heroHasSkill(target, "THUY_CHIEN")) return { error: "Thủy Chiến: mục tiêu không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng" };
    if (heroHasSkill(target, "THIEN_CAM") && target.hp <= 2) return { error: "Thiên Cảm: mục tiêu không thể nhận Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống" };
    if ((target.judgements || []).some((card) => card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG)) return { error: "Mục tiêu đã có Bãi Cọc Bạch Đằng" };
    const source = player.hand.splice(index, 1)[0];
    const virtual = { id: `THUY_CHIEN_${seat}_${Date.now()}`, name: "Bãi Cọc Bạch Đằng", suit: source.suit, rank: source.rank, category: CARD_CATEGORIES.DELAYED_SCROLL, subType: CARD_SUBTYPES.BAI_COC_BACH_DANG, attachedBySeat: seat, desc: "Bãi Cọc Bạch Đằng" };
    drawCards(state, seat, 1);
    recordAction(state, { type: "THUY_CHIEN_TRIGGERED", casterSeat: seat, targetSeat: target.seat, skillActivations: [{ name: "Thủy Chiến", seat }], description: `🌊 ${player.generalName} dùng 1 lá ${source.suit} như Bãi Cọc Bạch Đằng lên ${target.generalName} và rút 1 lá.` });
    return startNullifyChain(state, virtual, seat, target.seat);
  }

  if ((norm.includes("ngự giá") || norm.includes("ngu gia") || norm.includes("thân chinh") || norm.includes("than chinh") || norm === "than_chinh_ly_phat_ma") && heroHasSkill(player, "THAN_CHINH_LY_PHAT_MA")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat) {
      return { error: "Ngự Giá chỉ dùng lá bài trên tay như Trảm trong Giai đoạn Ra bài của bạn" };
    }
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) {
      return { error: "Ngự Giá cần chọn 1 người chơi khác làm mục tiêu" };
    }
    const handIdx = resolveCardInHand(player.hand, cardId);
    if (handIdx < 0) {
      return { error: "Ngự Giá cần chọn 1 lá bài trên tay" };
    }
    return handlePlayCard(state, seat, cardId, target.seat, { thanChinhConvert: true, fromSkill: "Ngự Giá" });
  }

  if (norm.includes("sơn chiến") || norm.includes("son chien") || norm === "son_chien") {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "SON_CHIEN")) {
      return { error: "Sơn Chiến chỉ dùng trong Giai đoạn Ra bài của bạn" };
    }
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) {
      return { error: "Sơn Chiến cần chọn 1 người chơi khác làm mục tiêu" };
    }
    const inHand = (player.hand || []).some((card) => (card.id === cardId || String(card.id) === String(cardId) || card.name === cardId) && card.category === CARD_CATEGORIES.EQUIPMENT);
    const inEquip = (player.equipments || []).some((card) => (card.id === cardId || String(card.id) === String(cardId) || card.name === cardId) && card.category === CARD_CATEGORIES.EQUIPMENT);
    if (!inHand && !inEquip) {
      return { error: "Sơn Chiến cần chọn 1 lá Trang Bị trên tay hoặc đang đeo" };
    }
    return handlePlayCard(state, seat, cardId, target.seat, { sonChienConvert: true, fromSkill: "Sơn Chiến" });
  }

  if (norm.includes("cọc ngầm") || norm.includes("coc ngam")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "COC_NGAM")) {
      return { error: "Cọc Ngầm chỉ dùng trong Giai đoạn Ra bài của bạn" };
    }
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) {
      return { error: "Cọc Ngầm cần chọn 1 người chơi khác làm mục tiêu" };
    }
    const cardIndex = player.hand.findIndex((card) => card.id === cardId && cardColor(card.suit) === "BLACK");
    if (cardIndex < 0) {
      return { error: "Cọc Ngầm cần chọn 1 lá bài Đen trên tay" };
    }
    return handlePlayCard(state, seat, cardId, target.seat, { isWaterSlash: true, cocNgamConvert: true });
  }

  if (norm.includes("thiên cảm") || norm.includes("thien cam")) {
    if (!heroHasSkill(player, "THIEN_CAM") || state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Thiên Cảm chỉ dùng trong lượt của bạn" };
    const index = player.hand.findIndex((card) => card.id === cardId && card.category === CARD_CATEGORIES.DELAYED_SCROLL);
    if (index < 0) return { error: "Thiên Cảm cần chọn 1 Cẩm Nang Trì Hoãn trên tay" };
    discardCard(state, player.hand.splice(index, 1)[0]);
    drawCards(state, seat, 2);
    recordAction(state, { type: "THIEN_CAM_RECAST", casterSeat: seat, skillActivations: [{ name: "Thiên Cảm", seat }], description: `🌙 ${player.generalName} đổi 1 Cẩm Nang Trì Hoãn trên tay thành 2 lá mới.` });
    return { success: true, state };
  }

  if (norm.includes("chính thống") || norm.includes("chinh thong")) {
    if (state.phase !== "AWAIT_CHINH_THONG_TARGET" || state.waitingTargetSeat !== seat || !heroHasSkill(player, "CHINH_THONG")) {
      return { error: "Chính Thống không còn hiệu lực" };
    }
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Chính Thống cần chọn 1 người chơi khác" };
    state.chinhThongSelection = { ownerSeat: seat, targetSeat: target.seat };
    state.phase = "AWAIT_CHINH_THONG_GIVE";
    state.waitingTargetSeat = target.seat;
    state.waitingReactionType = "CHINH_THONG_GIVE";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    recordAction(state, {
      type: "CHINH_THONG_TARGETED",
      casterSeat: seat,
      targetSeat: target.seat,
      skillActivations: [{ name: "Chính Thống", seat }],
      description: `📜 ${player.generalName} dùng [Chính Thống] lên ${target.generalName}: giao 1 lá hoặc lộ toàn bộ bài trên tay.`
    });
    return { success: true, state };
  }

  if (norm.includes("khoan hòa") || norm.includes("khoan hoa")) {
    if (state.phase !== "AWAIT_KHOAN_HOA" || state.waitingTargetSeat !== seat || !heroHasSkill(player, "KHOAN_HOA")) {
      return { error: "Khoan Hòa không còn hiệu lực" };
    }
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Khoan Hòa cần chọn 1 người chơi khác" };
    state.khoanHoaTargets = state.khoanHoaTargets || [];
    if (state.khoanHoaTargets.includes(target.seat)) return { error: "Khoan Hòa không thể chọn trùng mục tiêu" };
    if (state.khoanHoaTargets.length === 0) drawCards(state, seat, 1);
    state.khoanHoaTargets.push(target.seat);
    drawCards(state, target.seat, 1);
    recordAction(state, {
      type: "KHOAN_HOA_DRAW",
      casterSeat: seat,
      targetSeat: target.seat,
      skillActivations: [{ name: "Khoan Hòa", seat }],
      description: `🤝 ${player.generalName} kích hoạt [Khoan Hòa], ${target.generalName} rút 1 lá${state.khoanHoaTargets.length < 2 ? "; có thể chọn thêm 1 người." : "."}`
    });
    const more = state.khoanHoaTargets.length < 2 && state.players.some((candidate) => isLivingPlayer(candidate) && candidate.seat !== seat && !state.khoanHoaTargets.includes(candidate.seat));
    if (more) {
      state.phase = "AWAIT_KHOAN_HOA";
      state.waitingTargetSeat = seat;
      state.waitingReactionType = "KHOAN_HOA";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();
      return { success: true, state };
    }
    state.khoanHoaTargets = null;
    resetWaitingState(state);
    return finishTurnEndSkills(state, player);
  }

  if (norm.includes("uất khí") || norm.includes("uat khi")) {
    if (state.phase === "AWAIT_UAT_KHI_TARGET" && state.waitingTargetSeat === seat) {
      const chosen = Number(targetSeat);
      return handleRespondAction(state, seat, Boolean(chosen), chosen ? String(chosen) : null);
    }
    const pendingIndex = (state.uatKhiQueue || []).findIndex((pending) => pending.seat === seat);
    if (state.phase !== "AWAIT_UAT_KHI" || state.waitingTargetSeat !== seat || pendingIndex < 0 || !heroHasSkill(player, "UAT_KHI")) return { error: "Bạn không có Uất Khí đang chờ chọn" };
    state.uatKhiQueue.splice(pendingIndex, 1);
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!Number(targetSeat)) {
      recordAction(state, { type: "UAT_KHI_DECLINED", casterSeat: seat, skillActivations: [{ name: "Uất Khí", seat }], description: `💢 ${player.generalName} từ chối phát động [Uất Khí].` });
    } else if (!target || !isLivingPlayer(target)) {
      state.uatKhiQueue.splice(pendingIndex, 0, { seat });
      return { error: "Uất Khí cần chọn 1 mục tiêu còn sống" };
    } else {
      drawCards(state, target.seat, 1);
      recordAction(state, { type: "UAT_KHI_DRAW", casterSeat: seat, targetSeat: target.seat, skillActivations: [{ name: "Uất Khí", seat }], description: `💢 ${player.generalName} phát động [Uất Khí], cho ${target.generalName} rút 1 lá.` });
    }
    if (!startNextUatKhiPrompt(state)) {
      const resume = resumeAfterUatKhi(state);
      if (resume) {
        refreshLastDelta(state);
        return resume;
      }
      if (state.phase !== "AWAIT_NEAR_DEATH" && (state.phase !== "AWAIT_UAT_KHI" || state.uatKhiQueue.length === 0)) resetWaitingState(state);
    }
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("huynh trưởng") || norm.includes("huynh truong")) {
    const pending = state.huynhTruongQueue?.[0];
    if (state.phase !== "AWAIT_HUYNH_TRUONG" || state.waitingTargetSeat !== seat || !pending || pending.seat !== seat || !heroHasSkill(player, "HUYNH_TRUONG")) return { error: "Bạn không có Huynh Trưởng đang chờ chọn" };
    state.huynhTruongQueue.shift();
    if (Number(targetSeat)) {
      const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
      const cardIndex = player.hand.findIndex((card) => card.id === cardId);
      if (!target || !isLivingPlayer(target) || target.seat === seat || cardIndex < 0) { state.huynhTruongQueue.unshift(pending); return { error: "Huynh Trưởng cần chọn 1 người khác và 1 lá trên tay để đưa" }; }
      const givenCard = player.hand.splice(cardIndex, 1)[0];
      target.hand.push(givenCard);
      drawCards(state, seat, 2);
      recordAction(state, {
        type: "HUYNH_TRUONG_TRIGGERED",
        casterSeat: seat,
        targetSeat: target.seat,
        skillActivations: [{ name: "Huynh Trưởng", seat }],
        cardId: givenCard.id,
        cardName: givenCard.name,
        description: `🤝 ${player.generalName} kích hoạt [Huynh Trưởng], đưa 1 lá cho ${target.generalName} rồi rút 2 lá.`
      });
    }
    resetWaitingState(state, false);
    const resume = resumeAfterUatKhi(state);
    if (resume) return resume;
    resetWaitingState(state);
    return { success: true, state };
  }

  if (norm.includes("trữ quân") || norm.includes("tru quan")) {
    if (state.phase === "AWAIT_TRU_QUAN" && state.waitingTargetSeat === seat && heroHasSkill(player, "TRU_QUAN")) {
      return handleRespondAction(state, seat, true, null);
    }
    return { error: "Trữ Quân tự kích hoạt ở đầu giai đoạn rút bài của bạn" };
  }

  if (norm.includes("cột kinh") || norm.includes("cot kinh")) {
    if (state.phase === "AWAIT_COT_KINH_TARGET" && state.waitingTargetSeat === seat && heroHasSkill(player, "COT_KINH")) {
      return handleRespondAction(state, seat, true, targetSeat || cardId);
    }
    return { error: "Cột Kinh chỉ phát động khi bạn mất máu" };
  }

  if (norm.includes("trung tiết") || norm.includes("trung tiet")) {
    return { error: "Trung Tiết tự kích hoạt khi người chơi khác vào trạng thái Cận Tử" };
  }

  if (norm.includes("cận vệ") || norm.includes("can ve")) {
    if (state.phase === "AWAIT_CAN_VE" && state.waitingTargetSeat === seat && heroHasSkill(player, "CAN_VE")) {
      return handleRespondAction(state, seat, true, null);
    }
    return { error: "Cận Vệ chỉ phát động khi có người bị tấn công bởi Trảm" };
  }
  if (norm.includes("văn sách") || norm.includes("van sach")) {
    if (state.phase === "AWAIT_VAN_SACH" && state.waitingTargetSeat === seat) {
      const selectedId = cardId || (typeof targetSeat === "string" && isNaN(Number(targetSeat)) ? targetSeat : null);
      const tgt = Number(targetSeat) > 0 ? Number(targetSeat) : 0;
      return handleRespondAction(state, seat, true, selectedId, null, null, tgt, extraData);
    }
    return { error: "Văn Sách tự kích hoạt sau khi bạn sử dụng Cẩm Nang thứ hai trong lượt" };
  }

  if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Chỉ được dùng kỹ năng trong lượt của bạn" };

  if (norm.includes("vạn an") || norm.includes("van an")) {
    if (!heroHasSkill(player, "VAN_AN")) return { error: "Chỉ Mai Thúc Loan mới có thể dùng Vạn An" };
    const vanAnUses = player.usedSkills?.VanAnCount || 0;
    if (vanAnUses >= 2) return { error: "Vạn An chỉ dùng tối đa 2 lần mỗi lượt" };
    const selectedIds = parseSkillCardIds(cardId);
    if (selectedIds.length !== 2) return { error: "Vạn An cần chọn đúng 2 lá bài trên tay" };
    const selectedCards = selectedIds.map((id) => player.hand.find((card) => card.id === id));
    if (selectedCards.some((card) => !card)) return { error: "Vạn An chỉ dùng được 2 lá bài trên tay" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Vạn An cần chọn 1 người chơi khác" };
    if (heroHasSkill(target, "THUY_CHIEN")) return { error: "Thủy Chiến: mục tiêu không thể trở thành mục tiêu của Bãi Cọc Bạch Đằng" };
    if (heroHasSkill(target, "THIEN_CAM") && target.hp <= 2) return { error: "Thiên Cảm: mục tiêu không thể nhận Cẩm Nang Trì Hoãn khi còn 2 Máu trở xuống" };
    if ((target.judgements || []).some((card) => card.subType === CARD_SUBTYPES.BAI_COC_BACH_DANG)) return { error: "Mục tiêu đã có Bãi Cọc Bạch Đằng" };
    for (const id of selectedIds) {
      const index = player.hand.findIndex((card) => card.id === id);
      discardCard(state, player.hand.splice(index, 1)[0]);
    }
    if (!player.usedSkills) player.usedSkills = {};
    player.usedSkills.VanAnCount = vanAnUses + 1;
    player.usedSkills.VanAnDraw = true;
    drawCards(state, seat, 1);
    const virtualCard = {
      id: `VAN_AN_${seat}_${Date.now()}`,
      name: "Bãi Cọc Bạch Đằng",
      suit: "Đen",
      rank: 9,
      category: CARD_CATEGORIES.DELAYED_SCROLL,
      subType: CARD_SUBTYPES.BAI_COC_BACH_DANG,
      attachedBySeat: seat,
      desc: "Khi mục tiêu dùng Trảm hoặc Chiến Mã, phán xét: Xanh Dương hoặc Đen hủy hành động và chịu 1 sát thương; Đỏ hoặc Cam tiếp tục."
    };
    recordAction(state, {
      type: "VAN_AN_TRIGGERED",
      casterSeat: seat,
      targetSeat: target.seat,
      skillActivations: [{ name: "Vạn An", seat }],
      description: `🏯 ${player.generalName} bỏ 2 lá trên tay kích hoạt [Vạn An], xem như sử dụng Bãi Cọc Bạch Đằng lên ${target.generalName} và rút 1 lá bài.`
    });
    return startNullifyChain(state, virtualCard, seat, target.seat);
  }

  if (norm.includes("cải cách") || norm.includes("cai cach")) {
    if (!heroHasSkill(player, "CAI_CACH")) return { error: "Chỉ Khúc Hạo mới có thể dùng Cải Cách" };
    if (player.usedSkills?.CaiCach) return { error: "Cải Cách chỉ dùng 1 lần mỗi lượt" };
    const selectedIds = parseSkillCardIds(cardId);
    if (selectedIds.length !== 3) return { error: "Cải Cách cần chọn đúng 3 lá bài" }; // final37 nerf cost+1
    if (selectedIds.some((id) => !player.hand.some((card) => card.id === id) && !player.equipments.some((card) => card.id === id))) return { error: "Lá bài dùng cho Cải Cách không còn hợp lệ" };
    for (const id of selectedIds) {
      const handIndex = player.hand.findIndex((card) => card.id === id);
      const equipmentIndex = player.equipments.findIndex((card) => card.id === id);
      const exchanged = handIndex >= 0
        ? player.hand.splice(handIndex, 1)[0]
        : player.equipments.splice(equipmentIndex, 1)[0];
      discardCard(state, exchanged);
    }
    if (!player.usedSkills) player.usedSkills = {};
    player.usedSkills.CaiCach = true;
    drawCards(state, seat, 2);
    recordAction(state, {
      type: "CAI_CACH_TRIGGERED",
      casterSeat: seat,
      skillActivations: [{ name: "Cải Cách", seat }],
      description: `🔄 ${player.generalName} kích hoạt [Cải Cách], đổi 3 lá bài lấy 2 lá mới.`
    });
    return { success: true, state };
  }

  if (norm.includes("hùng sức") || norm.includes("hung suc")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Hùng Sức chỉ dùng trong Giai đoạn ra bài của bạn" };
    if (!heroHasSkill(player, "HUNG_SUC")) return { error: "Chỉ Phùng Hải mới có thể dùng Hùng Sức" };
    if (player.usedSkills?.HungSuc) return { error: "Hùng Sức chỉ dùng 1 lần trong Giai đoạn ra bài" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat || getDistance(state, seat, target.seat) > 1) {
      return { error: "Hùng Sức cần chọn 1 mục tiêu khác trong Tầm 1" };
    }
    const handWeaponIndex = player.hand.findIndex((card) => card.id === cardId
      && card.category === CARD_CATEGORIES.EQUIPMENT && card.subType === CARD_SUBTYPES.WEAPON);
    const equipmentWeaponIndex = player.equipments.findIndex((card) => card.id === cardId
      && card.category === CARD_CATEGORIES.EQUIPMENT && card.subType === CARD_SUBTYPES.WEAPON);
    if (handWeaponIndex < 0 && equipmentWeaponIndex < 0) return { error: "Hùng Sức cần chọn 1 lá Vũ Khí trên tay hoặc đang trang bị" };
    if (!player.usedSkills) player.usedSkills = {};
    player.usedSkills.HungSuc = true;
    const weaponSource = handWeaponIndex >= 0 ? "HAND" : "EQUIPMENT";
    const weapon = handWeaponIndex >= 0 ? player.hand.splice(handWeaponIndex, 1)[0] : player.equipments.splice(equipmentWeaponIndex, 1)[0];
    discardCard(state, weapon);
    state.activeCard = { cardId: weapon.id, cardName: "Hùng Sức", casterSeat: seat, targetSeat: target.seat };
    const damageResult = applyDamageToPlayer(state, target.seat, 1, "Hùng Sức", "NORMAL", false);
    drawCards(state, seat, 1);
    recordAction(state, {
      type: "HUNG_SUC_TRIGGERED",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: weapon.id,
      cardName: weapon.name,
      skillActivations: [{ name: "Hùng Sức", seat }],
      weaponSource,
      finalDamage: Number(damageResult?.finalDamage) || 0,
      armorEffect: damageResult?.armorEffect || "",
      armorChargesRemaining: Number.isFinite(Number(damageResult?.armorChargesRemaining)) ? Number(damageResult.armorChargesRemaining) : -1,
      armorExpired: damageResult?.armorExpired === true,
      description: `💪 ${player.generalName} bỏ [${weapon.name}]${weaponSource === "EQUIPMENT" ? " đang trang bị" : " trên tay"} kích hoạt [Hùng Sức], gây 1 sát thương lên ${target.generalName} rồi rút 1 lá.`
    });
    if (state.phase === "PLAY" && startPendingDamageSkillPrompt(state)) {
      state.pendingAfterUatKhi = { type: "HUNG_SUC" };
    } else if (state.phase !== "PLAY" && state.phase !== "AWAIT_NEAR_DEATH") {
      state.pendingAfterUatKhi = { type: "HUNG_SUC" };
    } else if (state.phase !== "AWAIT_NEAR_DEATH") {
      resetWaitingState(state);
    }
    checkGameOver(state);
    return { success: true, state, damageResult };
  }

  if (norm.includes("bát nạ") || norm.includes("bat na")) {
    if (!heroHasSkill(player, "BAT_NA")) return { error: "Chỉ Vũ Thị Thục mới có thể dùng Bát Nạ" };
    if (player.usedSkills?.BatNa) return { error: "Bát Nạ chỉ dùng 1 lần mỗi lượt" };
    let cardIndex = player.hand.findIndex((card) => card.id === cardId);
    let sourceCard = null;
    let fromEquip = false;
    if (cardIndex >= 0) {
      sourceCard = player.hand.splice(cardIndex, 1)[0];
    } else {
      const equipIndex = player.equipments?.findIndex((card) => card.id === cardId);
      if (equipIndex >= 0) {
        sourceCard = player.equipments.splice(equipIndex, 1)[0];
        fromEquip = true;
      }
    }
    if (!sourceCard) return { error: "Bát Nạ cần chọn 1 lá bài trên tay hoặc trang bị" };

    const isBasic = sourceCard.category === CARD_CATEGORIES.BASIC;
    const isScroll = sourceCard.category === CARD_CATEGORIES.INSTANT_SCROLL || sourceCard.category === CARD_CATEGORIES.DELAYED_SCROLL;
    const isWeapon = sourceCard.category === CARD_CATEGORIES.EQUIPMENT && sourceCard.subType === CARD_SUBTYPES.WEAPON;
    const isArmor = sourceCard.category === CARD_CATEGORIES.EQUIPMENT && sourceCard.subType === CARD_SUBTYPES.ARMOR;

    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    const restoreCard = () => {
      if (fromEquip) {
        player.equipments = player.equipments || [];
        player.equipments.push(sourceCard);
      } else {
        player.hand.splice(cardIndex, 0, sourceCard);
      }
    };

    if (!target || !isLivingPlayer(target) || target.seat === seat) {
      restoreCard();
      return { error: "Bát Nạ cần chọn 1 người chơi khác còn sống" };
    }

    if (!isWeapon && !hasWeaponRange(state, seat, target.seat)) {
      restoreCard();
      return { error: "Bát Nạ cần chọn 1 mục tiêu khác trong tầm đánh (hoặc dùng bài Vũ Khí để không giới hạn tầm)" };
    }

    const slash = {
      ...sourceCard,
      name: "Trảm",
      subType: CARD_SUBTYPES.ATTACK_NORMAL,
      category: CARD_CATEGORIES.BASIC,
      ignoreArmor: isArmor
    };

    if (isDaTrachSlashBlocked(target, slash)) {
      restoreCard();
      recordAction(state, {
        type: "DA_TRACH_TRIGGERED",
        casterSeat: seat,
        targetSeat: target.seat,
        cardId: slash.id,
        cardName: slash.name,
        skillActivations: [{ name: "Dạ Trạch", seat: target.seat }],
        description: `🌙 ${target.generalName} kích hoạt [Dạ Trạch], không thể trở thành mục tiêu của Trảm khi không có bài trên tay.`
      });
      return { success: true, state, blocked: true };
    }

    if (!player.usedSkills) player.usedSkills = {};
    player.usedSkills.BatNa = true;

    let bonusDesc = "";
    if (isBasic) bonusDesc = ", rút 2 lá"; // final36 buff nho: Bat Na la co ban rut 1->2
    else if (isScroll) bonusDesc = ", hủy 1 lá của mục tiêu";
    else if (isWeapon) bonusDesc = ", không giới hạn khoảng cách";
    else if (isArmor) bonusDesc = ", bỏ qua Giáp mục tiêu";

    recordAction(state, {
      type: "BAT_NA_TRIGGERED",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: slash.id,
      cardName: slash.name,
      skillActivations: [{ name: "Bát Nạ", seat }],
      description: `🎭 <b>${player.generalName}</b> dùng [Bát Nạ] với ${formatCardText(sourceCard)} thành Trảm không tính giới hạn lượt${bonusDesc}.`
    });

    if (isBasic) {
      drawCards(state, seat, 2);
      recordAction(state, {
        type: "BAT_NA_DRAW",
        casterSeat: seat,
        cardId: slash.id,
        description: `🎭 <b>${player.generalName}</b> kích hoạt hiệu ứng Bát Nạ (Lá Cơ Bản), rút 2 lá bài.`
      });
      return startSlashResolution(state, slash, seat, target.seat, { countsTowardTurnSlashLimit: false, ignoreArmor: isArmor });
    }

    if (isScroll) {
      const targetOptions = buildTargetCardOptions(state, target.seat, true, true, false);
      if (targetOptions.length > 0) {
        return startTargetCardSelection(state, { id: slash.id, name: "Bát Nạ", subType: CARD_SUBTYPES.DISMANTLE }, seat, target.seat, {
          allowDelayed: true,
          includeHand: true,
          operation: "DESTROY",
          effectType: "BAT_NA",
          batNaSlash: { slash, casterSeat: seat, targetSeat: target.seat, options: { countsTowardTurnSlashLimit: false, ignoreArmor: isArmor } },
          title: "🎭 [BÁT NẠ] CHỌN 1 LÁ CỦA MỤC TIÊU ĐỂ HỦY",
          description: `🎭 [Bát Nạ] Hủy 1 lá của ${target.generalName} trước khi Trảm có tác dụng`
        });
      }
      recordAction(state, {
        type: "BAT_NA_NO_TARGET_CARDS",
        casterSeat: seat,
        targetSeat: target.seat,
        description: `🎭 [Bát Nạ] <b>${target.generalName}</b> không có bài để hủy, đòn Trảm phát động trực tiếp.`
      });
      return startSlashResolution(state, slash, seat, target.seat, { countsTowardTurnSlashLimit: false, ignoreArmor: isArmor });
    }

    return startSlashResolution(state, slash, seat, target.seat, { countsTowardTurnSlashLimit: false, ignoreArmor: isArmor });
  }

  if (norm.includes("hổ phù") || norm.includes("ho phu")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Hổ Phù Trần Triều chỉ dùng trong Giai đoạn ra bài của bạn" };
    const hoPhu = player.equipments?.find(isHoPhuEquipment);
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!hoPhu) return { error: "Bạn chưa trang bị Hổ Phù Trần Triều" };
    if (player.usedSkills?.HoPhu) return { error: "Hổ Phù Trần Triều chỉ dùng 1 lần mỗi lượt" };
    if (!target || !isLivingPlayer(target) || target.seat === seat) return { error: "Cần chọn một người khác còn sống" };
    const cardIndex = player.hand.findIndex((card) => card.id === cardId);
    if (cardIndex < 0) return { error: "Cần chọn một lá trên tay để giao" };
    const givenCard = player.hand.splice(cardIndex, 1)[0];
    target.hand.push(givenCard);
    if (!player.usedSkills) player.usedSkills = {};
    player.usedSkills.HoPhu = true;
    state.hoPhuTransfers = (state.hoPhuTransfers || []).filter((transfer) => transfer.ownerSeat !== seat);
    state.hoPhuTransfers.push({ ownerSeat: seat, recipientSeat: target.seat, cardId: givenCard.id });
    recordAction(state, {
      type: "HO_PHU_GIVE",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: givenCard.id,
      cardName: givenCard.name,
      skillActivations: [{ name: "Hổ Phù", seat }],
      description: `🐯 ${player.generalName} dùng [Hổ Phù Trần Triều] đưa 1 lá cho ${target.generalName}.`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("trác lạc") || norm.includes("trac lac")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "TRAC_LAC")) {
      return { error: "Trác Lạc chỉ dùng trong giai đoạn ra bài của bạn" };
    }
    if (player.hp > 2) {
      return { error: "Trác Lạc chỉ dùng khi bạn còn <= 2 Máu" };
    }
    if (player.wineUsedThisTurn && !heroHasSkill(player, "BAO_NO")) {
      return { error: "Mỗi lượt chỉ được dùng 1 Miếng Trầu để tăng sát thương" };
    }
    let index = player.hand.findIndex(c => (c.id === cardId || String(c.id) === String(cardId) || c.name === cardId) && cardColor(c.suit) === "BLACK");
    if (index < 0 && !cardId) {
      index = player.hand.findIndex(c => cardColor(c.suit) === "BLACK");
    }
    if (index < 0) return { error: "Trác Lạc cần 1 lá bài Đen trên tay" };
    const sourceCard = player.hand.splice(index, 1)[0];
    discardCard(state, sourceCard);
    recordSeatMatchStat(state, seat, "cardsPlayed", 1);
    player.isWineBuffActive = true;
    player.wineUsedThisTurn = true;
    if (heroHasSkill(player, "BAO_NO")) {
      player.wineBonusDamage = (player.wineBonusDamage || 0) + 1;
    }
    state.isWineBuffActive = true;
    recordAction(state, {
      type: "TRAC_LAC_WINE",
      casterSeat: seat,
      cardId: sourceCard.id,
      cardName: sourceCard.name,
      skillActivations: [{ name: "Trác Lạc", seat }],
      description: `🍶 <b>${player.generalName}</b> kích hoạt [Trác Lạc] (<=2 Máu), dùng lá Đen ${formatCardText(sourceCard)} xem như Miếng Trầu: Đòn Trảm kế tiếp được +1 sát thương!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("định quốc") || norm.includes("dinh quoc")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "DINH_QUOC")) {
      return { error: "Định Quốc chỉ dùng trong giai đoạn ra bài của bạn" };
    }
    const target = state.players.find(p => p.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) {
      return { error: "Định Quốc cần chọn 1 người chơi khác còn sống" };
    }
    const index = player.hand.findIndex(c => c.id === cardId && cardColor(c.suit) === "BLACK");
    if (index < 0) return { error: "Định Quốc cần 1 lá bài Đen trên tay" };
    const sourceCard = player.hand.splice(index, 1)[0];
    discardCard(state, sourceCard);
    const duelCard = {
      id: `DINH_QUOC_${seat}_${Date.now()}`,
      name: "Huyết Chiến",
      suit: sourceCard.suit,
      rank: sourceCard.rank,
      category: CARD_CATEGORIES.INSTANT_SCROLL,
      subType: CARD_SUBTYPES.DUEL,
      desc: "Huyết Chiến (Định Quốc)"
    };
    recordAction(state, {
      type: "DINH_QUOC_TRIGGERED",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: sourceCard.id,
      cardName: sourceCard.name,
      skillActivations: [{ name: "Định Quốc", seat }],
      description: `⚔️ <b>${player.generalName}</b> dùng lá Đen ${formatCardText(sourceCard)} kích hoạt [Định Quốc], phát động [Huyết Chiến] lên <b>${target.generalName}</b>.`
    });
    return startNullifyChain(state, duelCard, seat, target.seat);
  }

  if (norm.includes("trao bào") || norm.includes("trao bao")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "TRAO_BAO")) {
      return { error: "Trao Bào chỉ dùng trong giai đoạn ra bài của bạn" };
    }
    const target = state.players.find(p => p.seat === Number(targetSeat));
    if (!target || !isLivingPlayer(target) || target.seat === seat) {
      return { error: "Trao Bào cần chọn 1 người chơi khác còn sống" };
    }
    const handEqIdx = player.hand.findIndex(c => c.id === cardId && c.category === CARD_CATEGORIES.EQUIPMENT);
    let eqIdx = (player.equipments || []).findIndex(c => c.id === cardId || ("EQUIPMENT:" + c.id) === cardId);
    if (handEqIdx < 0 && eqIdx < 0 && (player.equipments || []).length > 0) {
      const slotMap = {
        LOCAL_EQUIP_equipped_weapon: CARD_SUBTYPES.WEAPON,
        LOCAL_EQUIP_equipped_armor: CARD_SUBTYPES.ARMOR,
        LOCAL_EQUIP_equipped_def_horse: CARD_SUBTYPES.DEFENSIVE_HORSE,
        LOCAL_EQUIP_equipped_off_horse: CARD_SUBTYPES.OFFENSIVE_HORSE,
        LOCAL_EQUIP_equipped_treasure: CARD_SUBTYPES.BRONZE_DRUM
      };
      if (cardId && slotMap[cardId] !== undefined) {
        const targetSubtype = slotMap[cardId];
        eqIdx = player.equipments.findIndex(c => c.subType === targetSubtype);
      }
      if (eqIdx < 0 && cardId) {
        const cleanId = String(cardId).replace(/^EQUIPMENT:/i, "").trim().toLowerCase();
        eqIdx = player.equipments.findIndex(c =>
          (c.name && c.name.toLowerCase() === cleanId) ||
          (c.id && c.id.toLowerCase() === cleanId)
        );
      }
    }
    if (handEqIdx < 0 && eqIdx < 0) {
      return { error: "Trao Bào cần chọn 1 lá trang bị trên tay hoặc đang đeo" };
    }
    const eqCard = handEqIdx >= 0 ? player.hand.splice(handEqIdx, 1)[0] : player.equipments.splice(eqIdx, 1)[0];

    state.phase = "AWAIT_TRAO_BAO_EQUIP";
    state.waitingTargetSeat = target.seat;
    state.waitingReactionType = "TRAO_BAO_EQUIP";
    state.waitingTimer = 20;
    state.timerStartAt = Date.now();
    state.pendingTraoBao = {
      casterSeat: seat,
      targetSeat: target.seat,
      card: eqCard
    };

    recordAction(state, {
      type: "TRAO_BAO_OFFERED",
      casterSeat: seat,
      targetSeat: target.seat,
      cardId: eqCard.id,
      cardName: eqCard.name,
      skillActivations: [{ name: "Trao Bào", seat }],
      description: `👑 <b>${player.generalName}</b> dùng [Trao Bào], trao trang bị ${formatCardText(eqCard)} cho <b>${target.generalName}</b>. Chờ đối phương chọn có muốn ĐEO NGAY hay không!`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("mưu định") || norm.includes("muu dinh")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "MUU_DINH")) {
      return { error: "Mưu Định chỉ dùng trong giai đoạn ra bài của bạn" };
    }
    if (player.usedSkills?.muuDinhUsed) {
      return { error: "Mưu Định chỉ được dùng 1 lần mỗi lượt" };
    }
    player.usedSkills = player.usedSkills || {};
    player.usedSkills.muuDinhUsed = true;
    ensureDrawPile(state);
    const cardA = state._deck.pop();
    ensureDrawPile(state);
    const cardB = state._deck.length > 0 ? state._deck.pop() : null;

    const numTargetSeat = Number(targetSeat);
    if (numTargetSeat > 0) {
      let target = state.players.find(p => p.seat === numTargetSeat && isLivingPlayer(p)) || player;
      let givenCard = cardA;
      let returnedCard = cardB;
      if (cardB && String(cardB.id) === String(cardId)) {
        givenCard = cardB;
        returnedCard = cardA;
      }
      if (returnedCard) {
        state._deck.push(returnedCard);
      }
      if (givenCard) {
        target.hand.push(givenCard);
      }
      recordAction(state, {
        type: "MUU_DINH_TRIGGERED",
        casterSeat: seat,
        targetSeat: target.seat,
        cardId: givenCard?.id || "",
        cardName: givenCard?.name || "",
        skillActivations: [{ name: "Mưu Định", seat }],
        description: `📜 <b>${player.generalName}</b> kích hoạt [Mưu Định], xem 2 lá đầu xấp bài, trao ${givenCard ? formatCardText(givenCard) : "1 lá"} cho <b>${target.generalName}</b> và đặt lá còn lại về đầu xấp bài.`
      });
      refreshLastDelta(state);
      return { success: true, state };
    }

    state.phase = "AWAIT_MUU_DINH_CHOICE";
    state.waitingTargetSeat = seat;
    state.waitingReactionType = "MUU_DINH_CHOICE";
    state.waitingTimer = 30;
    state.timerStartAt = Date.now();
    state.pendingMuuDinh = {
      casterSeat: seat,
      cards: [cardA, cardB].filter(Boolean)
    };

    recordAction(state, {
      type: "MUU_DINH_PROMPT",
      casterSeat: seat,
      skillActivations: [{ name: "Mưu Định", seat }],
      description: `📜 <b>${player.generalName}</b> kích hoạt [Mưu Định], đang xem 2 lá đầu xấp bài...`
    });
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("dời đô") || norm.includes("doi do")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat || !heroHasSkill(player, "DOI_DO")) {
      return { error: "Dời Đô chỉ dùng trong giai đoạn ra bài của bạn" };
    }
    if (player.usedSkills?.doiDoUsed) {
      return { error: "Dời Đô chỉ được dùng 1 lần mỗi lượt" };
    }
    player.usedSkills = player.usedSkills || {};
    player.usedSkills.doiDoUsed = true;
    const discardedCount = (player.hand || []).length;
    while (player.hand && player.hand.length > 0) {
      const card = player.hand.pop();
      discardCard(state, card);
    }
    drawCards(state, seat, discardedCount + 1);

    let chosenSeats = [];
    let isDeclined = false;
    if (Array.isArray(extraData?.targetSeats)) {
      chosenSeats = extraData.targetSeats.map(Number).filter(s => s > 0 && s <= 8);
    } else if (typeof cardId === "string") {
      const trimmed = cardId.trim().toUpperCase();
      if (trimmed === "DECLINE" || trimmed === "NONE" || trimmed === "TU_CHOI" || trimmed === "0") {
        isDeclined = true;
      } else if (trimmed.length > 0) {
        chosenSeats = trimmed.split(/[,|;]/).map(Number).filter(s => Number.isInteger(s) && s > 0 && s <= 8);
      }
    } else if (Number(targetSeat) > 0) {
      chosenSeats = [Number(targetSeat)];
    } else if (extraData?.declined === true || targetSeat === -1) {
      isDeclined = true;
    }

    if (!isDeclined && chosenSeats.length > 0) {
      const uniqueSeats = Array.from(new Set(chosenSeats)).slice(0, 4);
      const validSeats = uniqueSeats.filter(s => {
        const p = state.players.find(pl => pl.seat === s);
        return p && isLivingPlayer(p);
      });
      for (const s of validSeats) {
        drawCards(state, s, 1);
      }
      const targetNames = validSeats.map(s => state.players.find(pl => pl.seat === s)?.generalName || `Ghế ${s}`).join(", ");
      recordAction(state, {
        type: "DOI_DO_TRIGGERED",
        casterSeat: seat,
        skillActivations: [{ name: "Dời Đô", seat }],
        description: `🏯 <b>${player.generalName}</b> kích hoạt [Dời Đô], bỏ ${discardedCount} lá trên tay để rút ${discardedCount + 1} lá, và cho ${targetNames} mỗi người rút 1 lá.`
      });
    } else {
      recordAction(state, {
        type: "DOI_DO_TRIGGERED",
        casterSeat: seat,
        skillActivations: [{ name: "Dời Đô", seat }],
        description: `🏯 <b>${player.generalName}</b> kích hoạt [Dời Đô], bỏ ${discardedCount} lá trên tay để rút ${discardedCount + 1} lá (không cho ai thêm bài).`
      });
    }
    refreshLastDelta(state);
    return { success: true, state };
  }

  if (norm.includes("phá tống") || norm.includes("pha tong")) {
    if (!heroHasSkill(player, "PHA_TONG")) return { error: "Chỉ Lê Hoàn mới có thể dùng Phá Tống" };
    const ids = parseSkillCardIds(cardId);
    if (ids.length >= 2) {
      const slashCard = player.hand.find(c => c.id === ids[0] && isSlash(c));
      const costCard = player.hand.find(c => c.id === ids[1]);
      if (slashCard && costCard) {
        return handlePlayCard(state, seat, slashCard.id, targetSeat, { phaTongCardId: costCard.id });
      }
    }
    return { error: "Phá Tống tự kích hoạt khi đánh Trảm kèm 1 lá điểm thấp hơn" };
  }

  if (norm.includes("thu phục") || norm.includes("thu phuc")) {
    if (state.phase === "AWAIT_THU_PHUC" && state.waitingTargetSeat === seat && heroHasSkill(player, "THU_PHUC")) {
      return handleRespondAction(state, seat, true, cardId, null, null, targetSeat);
    }
    return { error: "Thu Phục tự kích hoạt sau khi bạn dùng thành công Cẩm Nang" };
  }

  if (norm.includes("phò tá") || norm.includes("pho ta")) {
    if (state.phase === "AWAIT_PHO_TA" && state.waitingTargetSeat === seat && heroHasSkill(player, "PHO_TA")) {
      return handleRespondAction(state, seat, true, cardId, null, null, targetSeat);
    }
    return { error: "Phò Tá tự kích hoạt ở đầu giai đoạn rút bài của bạn" };
  }

  if (norm.includes("nhiếp chính") || norm.includes("nhiep chinh")) {
    if (state.phase === "AWAIT_NHIEP_CHINH" && state.waitingTargetSeat === seat && heroHasSkill(player, "NHIEP_CHINH")) {
      return handleRespondAction(state, seat, true, cardId, null, null, targetSeat);
    }
    return { error: "Nhiếp Chính tự kích hoạt khi người chơi khác nhận sát thương" };
  }

  // 1. Chế Nỏ (Cao Lỗ) - Nếu client gọi action là USE_SKILL thay vì TOGGLE_SKILL
  if (norm.includes("chế nỏ") || norm.includes("che no") || norm === "1") {
    return handleToggleSkill(state, seat, "Chế Nỏ");
  }

  // 2. Triều Dâng (Lê Chân)
  if (norm.includes("triều dâng") || norm.includes("trieu dang") || norm === "4") {
      if (!heroHasSkill(player, "TRIEU_DANG")) return { error: "Chỉ Lê Chân mới có thể dùng Triều Dâng" };
      if (player.usedSkills && (player.usedSkills["Triều Dâng"] || player.usedSkills["trieu_dang"])) {
        return { error: "Kỹ năng Triều Dâng chỉ được dùng 1 lần mỗi lượt" };
      }

      const target = state.players.find(p => p.seat === Number(targetSeat));
      if (!target) return { error: "Mục tiêu không hợp lệ" };
      if (target.seat === seat) return { error: "Không thể chọn bản thân" };

      if (!target.equipments || target.equipments.length === 0) return { error: "Mục tiêu không có trang bị để hủy" };

      if (!player.usedSkills) player.usedSkills = {};
      player.usedSkills["Triều Dâng"] = true;

      // Nếu client đã chỉ định cardId hoặc đối phương chỉ có 1 trang bị -> Hủy trực tiếp ngay lập tức
      let equipToDestroy = null;
      if (cardId) {
        const idx = target.equipments.findIndex(c => c.id === cardId || ("EQUIPMENT:" + c.id) === cardId);
        if (idx >= 0) equipToDestroy = target.equipments.splice(idx, 1)[0];
      } else if (target.equipments.length === 1) {
        equipToDestroy = target.equipments.splice(0, 1)[0];
      }
      if (equipToDestroy) {
        discardCard(state, equipToDestroy);
        recordAction(state, {
          type: "TRIEU_DANG_DESTROY",
          casterSeat: seat,
          targetSeat: target.seat,
          cardId: equipToDestroy.id,
          cardName: equipToDestroy.name,
          skillActivations: [{ name: "Triều Dâng", seat }],
          description: `🌊 <b>${player.generalName}</b> dùng [Triều Dâng] phá hủy ${formatCardText(equipToDestroy)} của <b>${target.generalName}</b>!`
        });
        refreshLastDelta(state);
        return { success: true, state };
      }

      const options = target.equipments.map(c => ({
        token: "EQUIPMENT:" + c.id,
        zone: "EQUIPMENT",
        label: "TRANG BỊ",
        card: c
      }));

      state.phase = "AWAIT_TARGET_CARD";
      state.targetCardSelection = {
        selectionId: `TRIEU_DANG:${seat}:${target.seat}:${state.version}`,
        chooserSeat: seat,
        targetSeat: target.seat,
        operation: "DESTROY",
        effectType: "TRIEU_DANG",
        options: options
      };
      state.waitingTargetSeat = seat;
      state.waitingReactionType = "TARGET_CARD";
      state.waitingTimer = 40;
      state.timerStartAt = Date.now();

      recordAction(state, {
        type: "TRIEU_DANG_PROMPT",
        casterSeat: seat,
        targetSeat: target.seat,
        skillActivations: [{ name: "Triều Dâng", seat }],
        description: "🌊 <b>" + player.generalName + "</b> phát động [Triều Dâng] nhằm vào <b>" + target.generalName + "</b>!"
      });
      refreshLastDelta(state);
      return { success: true, state };
  }

  if (norm.includes("điểm trống") || norm.includes("diem trong") || norm.includes("trống đồng") || norm.includes("trong dong")) {
    if (state.phase !== "PLAY" || state.turnSeat !== seat) return { error: "Điểm Trống chỉ dùng trong Giai đoạn ra bài của bạn" };
    const hasDrum = player.equipments?.some(isBronzeDrumEquipment);
    if (!hasDrum) return { error: "Bạn chưa trang bị Trống Đồng Đông Sơn" };
    if (player.usedSkills?.DiemTrong) return { error: "Điểm Trống chỉ dùng 1 lần mỗi lượt" };
    const target = state.players.find((candidate) => candidate.seat === Number(targetSeat));
    if (!target || target.seat === seat || !isLivingPlayer(target)) return { error: "Mục tiêu Điểm Trống không hợp lệ" };
    if (!target.hand?.length) return { error: "Mục tiêu không có bài trên tay" };
    player.usedSkills = player.usedSkills || {};
    player.usedSkills.DiemTrong = true;
    state.drumSelection = {
      ownerSeat: seat,
      targetSeat: target.seat
    };
    state.phase = "AWAIT_DRUM_CHOICE";
    state.waitingTargetSeat = target.seat;
    state.waitingReactionType = "DRUM_CHOICE";
    state.waitingTimer = 40;
    state.timerStartAt = Date.now();
    state.activeCard = { cardName: "Điểm Trống", casterSeat: seat, targetSeat: target.seat };
    recordAction(state, {
      type: "DRUM_PROMPT",
      casterSeat: seat,
      targetSeat: target.seat,
      skillId: "Điểm Trống",
      description: `🥁 ${player.generalName} dùng Điểm Trống lên ${target.generalName}. Mục tiêu phải chọn: bỏ 1 lá hoặc lộ toàn bộ bài cho người dùng Trống Đồng xem.`
    });
    return { success: true, state };
  }

  // Mặc định trả về thành công nếu là kỹ năng xem hướng dẫn / bị động
  refreshLastDelta(state);
  return { success: true, state };
}

export function handleToggleSkill(state, seat, skillId) {
  seat = Number(seat);
  const player = state.players.find(p => p.seat === seat);
  if (!player || player.hp <= 0) return { error: "Người chơi không hợp lệ" };

  const norm = String(skillId || "").trim().toLowerCase();
  const canonicalSkill = (norm.includes("chế nỏ") || norm.includes("che no") || norm === "1") ? "Chế Nỏ" : skillId;
  if (canonicalSkill === "Chế Nỏ" && !heroHasSkill(player, "CHE_NO")) return { error: "Chỉ Cao Lỗ mới có thể dùng Chế Nỏ" };

  if (!player.activeSkills) player.activeSkills = {};
  player.activeSkills[canonicalSkill] = !player.activeSkills[canonicalSkill];
  const isActive = !!player.activeSkills[canonicalSkill];

  if (canonicalSkill === "Chế Nỏ") {
    if (isActive) {
      if (player.hand) {
        player.hand.forEach(c => {
          if (cardColor(c.suit) === "BLACK" && c.name !== "Nỏ Thần Kim Quy") {
            c.originalCardId = c.id;
            c.orig_name = c.name;
            c.orig_subType = c.subType;
            c.orig_category = c.category;
            c.orig_desc = c.desc;
            c.name = "Nỏ Thần Kim Quy";
            c.subType = CARD_SUBTYPES.WEAPON;
            c.category = CARD_CATEGORIES.EQUIPMENT;
            c.desc = "Tầm 1. Không giới hạn số Trảm trong lượt";
          }
        });
      }
    } else {
      if (player.hand) {
        player.hand.forEach(c => {
          if (c.orig_name) {
            c.name = c.orig_name;
            c.subType = c.orig_subType;
            c.category = c.orig_category;
            c.desc = c.orig_desc;
            delete c.orig_name; delete c.orig_subType; delete c.orig_category; delete c.orig_desc;
          }
        });
      }
    }
  }

  recordAction(state, {
    type: "TOGGLE_SKILL",
    casterSeat: seat,
    skillActivations: isActive ? [{ name: canonicalSkill, seat }] : [],
    description: "⚔️ <b>" + player.generalName + "</b> " + (isActive ? "bật" : "tắt") + " tuyệt kỹ <b>[" + canonicalSkill + "]</b>."
  });

  refreshLastDelta(state);
  return { success: true, state };
}

