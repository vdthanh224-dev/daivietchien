import { CARD_CATEGORIES as C, CARD_SUBTYPES as S, isSlash, isDodge, isPeach } from './deck.js';
const hpUnits = (p) => (!p ? 0 : p.maxHp > 50 ? p.hp / 70 : p.hp);
import { heroHasSkill } from './heroes.js';

// Policy uses only the AI's cards and public board information. Legality and
// effects still go through the same engine handlers used by human players.
export function aiCardColor(card) {
  return { 'Đỏ': 'RED', Heart: 'RED', 'Đen': 'BLACK', Spade: 'BLACK', Cam: 'ORANGE', Diamond: 'ORANGE', 'Xanh Dương': 'BLUE', Club: 'BLUE' }[card?.suit] || '';
}

export function aiScrollValue(player, card, state = null) {
  if (!card) return 0;
  const values = {
    [S.EX_NIHILO]: 68, [S.FLAWLESS_DEFENSE]: 58, [S.ARROW_RAIN]: 52,
    [S.BARBARIAN_INVASION]: 52, [S.DUEL]: 48, [S.SNATCH]: 50,
    [S.DISMANTLE]: 50, [S.MUON_GUOM_DIET_DICH]: 46, [S.THUY_TRIEU_RUT]: 44,
    [S.MO_YEN_TIEC]: 42, [S.HICH_TUONG_SI]: 40, [S.IRON_CHAIN]: 34,
    [S.HARVEST]: 36, [S.KHO_NHUC_KE]: hpUnits(player) >= 3 ? 42 : 12,
    [S.TAU_VI_THUONG_SACH]: 34, [S.PHU_DE_TRUU_TAN]: 40,
    [S.ACEDIA]: 48, [S.SUPPLY_SHORTAGE]: 46, [S.BAI_COC_BACH_DANG]: 44,
    [S.DAI_HONG_THUY]: 8,
  };
  let value = values[card.subType] ?? 30;
  if (heroHasSkill(player, 'VAN_SACH') || heroHasSkill(player, 'HAN_LAM')) value += 16;
  if (heroHasSkill(player, 'BO_CAU') && [S.SNATCH, S.SUPPLY_SHORTAGE].includes(card.subType)) value += 12;
  if (heroHasSkill(player, 'TRAN_PHAP') && card.subType === S.DISMANTLE) value += 18;
  if (heroHasSkill(player, 'BACH_DANG_PHU') && card.subType === S.EX_NIHILO) value += 14;
  return value;
}

function sameTeam(state, player, other) {
  if (!player || !other || player.seat === other.seat) return false;
  if (String(state?.modeId || '').startsWith('dynasty_')) {
    // Chỉ vai mình + Vua công khai + hành động công khai; teamId suy từ vai
    // ẩn nên tuyệt đối không đọc trong Vương Triều.
    if (other.role === 'KING') return ['KING', 'LOYALIST', 'SPY'].includes(player.role);
    if (player.role === 'KING' && other.isAlive === false) return other.role === 'LOYALIST';
    let sus = 0;
    const king = (state.players || []).find((x) => x.role === 'KING');
    for (const a of state.actionHistory || []) {
      if (Number(a.casterSeat || a.seat || 0) !== other.seat) continue;
      const t = String(a.type || ''); const tgt = Number(a.targetSeat || 0);
      const hostile = /DAMAGE|SLASH|DUEL|AOE|DISMANTLE|SNATCH/.test(t);
      const helpful = /HEAL|PEACH|GIFT|TRAO/.test(t);
      if (king && tgt === king.seat && hostile) sus += 260;
      if (king && tgt === king.seat && helpful) sus -= 220;
      if (tgt === player.seat && hostile) sus += 150;
      if (tgt === player.seat && helpful) sus -= 140;
    }
    if (['KING', 'LOYALIST'].includes(player.role)) return sus <= -100;
    if (player.role === 'REBEL') return sus >= 150;
    return false;
  }
  if (player.teamId && other.teamId) return player.teamId === other.teamId;
  return [1, 4].includes(player.seat) === [1, 4].includes(other.seat);
}

export function aiEquipmentValue(player, card, viewerSeat = null, state = null) {
  if (!card) return 0;
  player = player || { hand: [], hp: 4, equipments: [] };
  let value = 28;
  if (card.subType === S.WEAPON) {
    value += (Number(card.range) || 1) * 5;
    if (card.name?.includes('Nỏ Thần')) {
      const hiddenHand = viewerSeat && Number(viewerSeat) !== Number(player.seat)
        && String(state?.modeId || '').startsWith('dynasty_');
      const slashEstimate = hiddenHand ? (player.hand || []).length * 0.42
        : (player.hand || []).filter(isSlash).length;
      value += slashEstimate * 14;
    }
    if (card.name?.includes('Thuận Thiên')) value += heroHasSkill(player, 'THUAN_THIEN_LE') ? 42 : 12;
  }
  if (card.subType === S.ARMOR) value += (hpUnits(player) <= 2 ? 36 : 20) + (heroHasSkill(player, 'CHAN_GIAP') ? 24 : 0);
  if (card.subType === S.DEFENSIVE_HORSE) value += hpUnits(player) <= 2 ? 18 : 8;
  if (heroHasSkill(player, 'DONG_PHUC') || heroHasSkill(player, 'PHO_VUONG')) value += 12;
  if (heroHasSkill(player, 'THUY_QUAN')) value += hpUnits(player) <= 2 ? 20 : 12;
  if (heroHasSkill(player, 'CUONG_KY') && [S.WEAPON, S.ARMOR].includes(card.subType)) value += 18;
  return value;
}

export function aiCardKeepValue(player, card, state = null) {
  if (!card) return 0;
  const hand = player.hand || [];
  const allies = state ? (state.players || []).filter((p) => p.hp > 0 && sameTeam(state, player, p)) : [];
  const allyDying = allies.some((p) => hpUnits(p) <= 1);
  const allyHurt = allies.some((p) => p.hp < p.maxHp);
  if (isPeach(card)) {
    if (hpUnits(player) <= 1 || allyDying) return 125;
    if (hpUnits(player) <= 2 || allies.some((p) => hpUnits(p) <= 2)) return 105;
    return allyHurt || player.hp < player.maxHp ? 78 : 68;
  }
  const dodgeLike = isDodge(card)
    || (heroHasSkill(player, 'TIEN_THOAI') && isSlash(card))
    || (heroHasSkill(player, 'THUY_BINH') && aiCardColor(card) === 'BLUE');
  if (dodgeLike) {
    const count = hand.filter((c) => isDodge(c)
      || (heroHasSkill(player, 'TIEN_THOAI') && isSlash(c))
      || (heroHasSkill(player, 'THUY_BINH') && aiCardColor(c) === 'BLUE')).length;
    const danger = hpUnits(player) <= 1 || allyDying ? 28 : hpUnits(player) <= 2 ? 16 : 0;
    return 62 + danger - Math.max(0, count - 1) * 13;
  }
  if ([C.INSTANT_SCROLL, C.DELAYED_SCROLL].includes(card.category)) {
    let value = aiScrollValue(player, card, state);
    if (heroHasSkill(player, 'THIEN_CAM') && card.category === C.DELAYED_SCROLL) value = Math.min(value, 34);
    if (heroHasSkill(player, 'THUY_KE') && aiCardColor(card) === 'ORANGE') value = Math.max(value, 42);
    return value;
  }
  if (card.category === C.EQUIPMENT) {
    const existing = (player.equipments || []).find((e) => e.subType === card.subType);
    const own = existing ? Math.max(10, aiEquipmentValue(player, card) - aiEquipmentValue(player, existing))
      : aiEquipmentValue(player, card);
    // Sứ Giả/Hóa Dân có thể biến trang bị thừa thành tài nguyên, nhưng không
    // được định giá thấp tới mức AI đưa trang bị tốt cho địch.
    return heroHasSkill(player, 'SU_GIA') || heroHasSkill(player, 'HOA_DAN') ? Math.max(own, 30) : own;
  }
  if (isSlash(card)) {
    const count = hand.filter(isSlash).length;
    const spent = state?.turnSeat === player.seat && state.slashesUsedThisTurn >= 1 + (player.extraSlashLimit || 0)
      && !(player.equipments || []).some((e) => e.name?.includes('Nỏ Thần'));
    let value = spent ? 18 : Math.max(20, 50 - Math.max(0, count - 1) * 10);
    if (heroHasSkill(player, 'TRAN_NAM') && card.subType === S.ATTACK_NORMAL
      && ['BLACK', 'BLUE'].includes(aiCardColor(card))) value += 18;
    if (heroHasSkill(player, 'HOA_PHAO') && card.subType === S.ATTACK_FIRE) value += 16;
    if (heroHasSkill(player, 'LIET_CHIEN') || heroHasSkill(player, 'TAY_PHU')) value += 8;
    return value;
  }
  if (card.subType === S.WINE) {
    if (hpUnits(player) <= 1) return 82;
    return heroHasSkill(player, 'MAI_KIEM') ? 58 : 28;
  }
  if (heroHasSkill(player, 'THUY_KE') && aiCardColor(card) === 'ORANGE' && !isSlash(card) && !isDodge(card)) return 42;
  if (heroHasSkill(player, 'DUNG_TUONG_LE') && aiCardColor(card) === 'BLACK') return 44;
  if (heroHasSkill(player, 'DUC_THUYEN') && aiCardColor(card) === 'BLACK') return 38;
  if (heroHasSkill(player, 'HO_QUOC') && card?.suit === 'Đỏ' && allies.some((x) => hpUnits(x) <= 2)) return 58;
  if (heroHasSkill(player, 'THAN_CO') && aiCardColor(card) === 'BLACK') return 40;
  return 28;
}

export function buildAiTurnPlans(state, ai, rules) {
  const { friends, enemies, distance, inRange, slashAllowed, targetScore, canSlashWith, validTarget } = rules;
  const plans = [];
  const hand = ai.hand || [];
  const used = ai.usedSkills || {};
  const keep = (card) => aiCardKeepValue(ai, card, state);
  const cheap = [...hand].sort((a, b) => keep(a) - keep(b) || String(a.id).localeCompare(String(b.id)));
  const allies = friends.filter((p) => p.seat !== ai.seat)
    .sort((a, b) => (a.hp - b.hp) || (a.hand.length - b.hand.length) || a.seat - b.seat);
  // Keep one defensive card and, when a teammate is dying, one rescue card.
  // Cost plans must not silently spend the card that keeps the team alive.
  const reserveDodge = [...hand].reverse().find((c) => isDodge(c)
    || (heroHasSkill(ai, 'TIEN_THOAI') && isSlash(c))
    || (heroHasSkill(ai, 'THUY_BINH') && aiCardColor(c) === 'BLUE'));
  const reservePeach = (hpUnits(ai) <= 2 || allies.some((p) => hpUnits(p) <= 1))
    ? [...hand].reverse().find(isPeach) : null;
  const spare = cheap.filter((c) => c !== reserveDodge && c !== reservePeach && keep(c) < 55);
  const spareExcluding = (...excluded) => spare.filter((c) => !excluded.some((x) => x && c.id === x.id));
  const turnStepsTo = (target) => {
    const seats = (state.players || []).filter((p) => p.hp > 0).map((p) => p.seat).sort((a, b) => a - b);
    const from = seats.indexOf(ai.seat); const to = seats.indexOf(target.seat);
    return from < 0 || to < 0 ? 99 : (to - from + seats.length) % seats.length;
  };
  const enemyActsBefore = (target) => enemies.some((enemy) => turnStepsTo(enemy) < turnStepsTo(target));
  const chieuDuOwner = (state.players || []).find((p) => p.s6170?.chieuDu?.targetSeat === ai.seat && !p.s6170.chieuDu.damaged);
  const lanTraiTargetSeat = ai.s6170?.lanTrai?.targetSeat || 0;
  const dynastyRolePriority = (target) => {
    if (!String(state.modeId || '').startsWith('dynasty_')) return 0;
    const targetIsKing = target.role === 'KING';
    if (ai.role === 'REBEL') return targetIsKing ? 6000 : 0;
    if (ai.role === 'KING' || ai.role === 'LOYALIST') return targetIsKing ? -6000 : 0;
    if (ai.role === 'SPY') {
      const livingOthers = state.players.filter((player) =>
        player && player.isAlive !== false && player.hp > 0 && player.seat !== ai.seat && player.role !== 'KING'
      ).length;
      return targetIsKing ? (livingOthers > 0 ? -6000 : 6000) : 0;
    }
    return 0;
  };
  const attackScore = (target, damage = 1, options = {}) => {
    let score = 58 + targetScore(target) / 15 + dynastyRolePriority(target)
      + (hpUnits(target) <= damage ? 800 : 0)
      - Math.min(target.hand?.length || 0, 5) * 3;
    // Focus fire: an enemy already wounded by the teammate is worth finishing
    // before opening a second healthy target.
    if (hpUnits(target) <= 2) score += 28;
    if (allies.some((ally) => hpUnits(ally) <= 1) && turnStepsTo(target) <= 2) score += 24;
    if (lanTraiTargetSeat && target.seat !== lanTraiTargetSeat) score -= 5000;
    // Breaking Chiêu Dụ costs 3 hand cards or an equipment. Only pay it for
    // a kill (or an overwhelming dynasty objective), not a routine hit.
    if (chieuDuOwner && !options.ignoreChieuDu && target.hp > damage) score -= 260;
    return score;
  };
  const aoeBenefit = (kind) => {
    const victimValue = (p, friendly) => {
      const responseCards = kind === 'dodge' ? 0.28 : 0.42;
      const likelyHit = Math.max(0.12, 1 - Math.min(0.82, (p.hand?.length || 0) * responseCards));
      const base = hpUnits(p) <= 1 ? 620 : hpUnits(p) <= 2 ? 150 : 52;
      return base * likelyHit * (friendly ? 1.25 : 1);
    };
    return enemies.reduce((v, p) => v + victimValue(p, false), 0)
      - allies.reduce((v, p) => v + victimValue(p, true), 0)
      - victimValue(ai, true) * 0.35;
  };
  const duelScore = (target, extraSlashValue = 0) => {
    const ownSlash = slashes.length;
    const enemySlashEstimate = Math.ceil((target.hand?.length || 0) * 0.42);
    const reserve = ownSlash - enemySlashEstimate;
    let score = attackScore(target) + extraSlashValue + reserve * 36 - (reserve < 0 ? 72 : 0);
    if (hpUnits(target) <= 1) score += 120;
    if (hpUnits(ai) <= 1 && reserve < 1) score -= 500;
    if (allies.some((ally) => hpUnits(ally) <= 1) && hpUnits(target) > 1) score -= 80;
    return score;
  };
  const add = (kind, score, cardId, targetSeat = 0, extra = {}) => {
    if (Number.isFinite(score) && score > 0) plans.push({ kind, score, cardId, targetSeat, extra });
  };
  const play = (card, target, score, extra = {}) => add('card', score, card.id, target?.seat || 0, extra);
  const skill = (name, target, cost, score, extra = {}) => add(name, score, cost?.id ?? cost ?? null, target?.seat || 0, extra);

  const slashes = hand.filter(canSlashWith);
  const slashTargets = (card) => enemies.filter((p) => validTarget(card, p));
  const offensiveSlash = slashAllowed && slashes.some((c) => slashTargets(c).length);
  for (const card of hand) {
    if (isPeach(card) && ai.hp < ai.maxHp) play(card, ai, hpUnits(ai) <= 1 ? 1500 : hpUnits(ai) <= 2 ? 220 : 100);
    if (card.subType === S.EX_NIHILO) play(card, ai, 90);
    if (card.subType === S.KHO_NHUC_KE && hpUnits(ai) >= 3) play(card, ai, 50 + (heroHasSkill(ai, 'HICH_NGHIA') ? 20 : 0));
    if (card.category === C.EQUIPMENT) {
      const equipped = (ai.equipments || []).filter((e) => e.subType === card.subType);
      const secondWeapon = card.subType === S.WEAPON && heroHasSkill(ai, 'LUC_DICH') && equipped.length < 2;
      const oldValue = equipped.length && !secondWeapon ? Math.min(...equipped.map((e) => aiEquipmentValue(ai, e))) : 0;
      const upgrade = aiEquipmentValue(ai, card) - oldValue;
      if (upgrade > 0 || (heroHasSkill(ai, 'KHAI_SANG') && ai.hp < ai.maxHp && card.subType === S.ARMOR)) { // final36: Khai Sang chi Ao Giap
        play(card, ai, 48 + upgrade + (heroHasSkill(ai, 'KHAI_SANG') && ai.hp < ai.maxHp && card.subType === S.ARMOR ? 35 : 0));
      }
    }
    if (canSlashWith(card) && slashAllowed) {
      const convertedAsThanChinh = !isSlash(card) && heroHasSkill(ai, 'THAN_CHINH_LY_PHAT_MA');
      const convertedAsSonChien = !isSlash(card) && heroHasSkill(ai, 'SON_CHIEN') && card.category === C.EQUIPMENT;
      const slashExtra = convertedAsSonChien
        ? { sonChienConvert: true }
        : (convertedAsThanChinh ? { thanChinhConvert: true } : {});
      for (const target of slashTargets(card)) {
        const fire = card.subType === S.ATTACK_FIRE || convertedAsSonChien;
        const elemental = fire || card.subType === S.ATTACK_WATER;
        const normalBlocked = (target.equipments || []).some((e) => e.name === 'Giáp Tây Sơn') && ["Đen", "Xanh Dương"].includes(card.suit)
          && !(ai.equipments || []).some((e) => e.name?.includes('Thuận Thiên')) && !fire;
        if (normalBlocked) continue;
        let damage = 1 + (ai.isWineBuffActive ? 1 : 0) + (Number(ai.dienHongBuff) || 0);
        if (heroHasSkill(ai, 'CHIEN_TUONG')) damage += 1;
        if (heroHasSkill(ai, 'PHA_CUONG_DICH') && !(ai.equipments || []).some((e) => e.subType === S.WEAPON)
          && !(state.slashesUsedThisTurn > 0)) damage += 1;
        if (heroHasSkill(ai, 'COC_NGAM') && card.subType === S.ATTACK_WATER
          && target.judgements?.some((j) => j.subType === S.BAI_COC_BACH_DANG)) damage += 1;
        let score = attackScore(target, damage);
        const unblockable = (heroHasSkill(ai, 'TRAN_NAM') && card.subType === S.ATTACK_NORMAL
            && ['BLACK', 'BLUE'].includes(aiCardColor(card)))
          || (heroHasSkill(ai, 'DUNG_HAN') && target.hp > ai.hp)
          || (heroHasSkill(ai, 'THUONG_TUONG') && (ai.equipments || []).some((e) => e.subType === S.OFFENSIVE_HORSE)
            && (ai.equipments || []).some((e) => e.subType === S.DEFENSIVE_HORSE));
        if (unblockable) score += target.hand.length >= 2 || target.equipments?.some((e) => e.subType === S.ARMOR) ? 42 : 8;
        if (heroHasSkill(ai, 'TRAN_NAM') && unblockable && target.hp > damage && target.hand.length <= 1
          && hand.some((c) => c.id !== card.id && canSlashWith(c))) score -= 18;
        if (heroHasSkill(ai, 'HOA_PHAO') && fire) score += target.hand.length ? 30 : 18;
        if (heroHasSkill(ai, 'KHUYEN_DOI') && target.hand.length) score += 14;
        if (convertedAsThanChinh) score -= keep(card) * 0.85;
        else if (convertedAsSonChien) score -= keep(card) * 0.55;
        if (elemental && target.isChained) {
          score += state.players.filter((p) => p.hp > 0 && p.isChained && p.seat !== target.seat)
            .reduce((total, p) => total + (friends.includes(p) ? -(p.hp <= damage ? 1000 : 90) : 60), 0);
        }
        if (heroHasSkill(ai, 'DUNG_NU')) score += 18;
        if (heroHasSkill(target, 'LAN_NUOC') && distance(ai, target) > 1 && !unblockable) score -= 500;
        if (heroHasSkill(ai, 'VOI_CHIEN')) score += Math.min(30, (target.hand.length + (target.equipments?.length || 0) * 2) * 5);
        if (heroHasSkill(ai, 'BINH_NGO_LE') && allies.some((a) => a.hp < a.maxHp)
            && target.hp >= Math.max(...enemies.map((e) => e.hp))) score += 34;
        if (heroHasSkill(ai, 'THUAN_THIEN_LE') && (ai.equipments || []).some((e) => e.name?.includes('Thuận Thiên'))
            && (target.hand.length >= 2 || target.equipments?.some((e) => e.subType === S.ARMOR))) score += 22;
        if (heroHasSkill(ai, 'PHA_TRAN') && hpUnits(target) <= 2) score += 20;
        if (target.hb?.longNgongFrom && target.hb.longNgongFrom !== ai.seat) score += 18;
        if (heroHasSkill(ai, 'OAI_NHUOC') && !ai.oaiNhuocUsedThisTurn && (target.hand || []).length >= 2) score += 15; // final37 Oai Nhuoc >=2
        if (heroHasSkill(ai, 'CHIEN_TUONG')) score += 15;
        { // Hồng Bàng Iter6C: bonus cộng vào Võ, ưu tiên đòn đầu lượt/mục tiêu hạ được
          const hb = ai.hb || {};
          let hbBonus = (hb.lenNuiFrom ? 40 : 0) + (hb.vanLangFrom ? 35 : 0) + (hb.duaBonus ? 60 : 0);
          if ((hb.slashCountTurn || 0) === 0 && hb.tanVien) hbBonus += 85;
          if ((hb.slashCountTurn || 0) === 0 && hb.nguaSat) hbBonus += 140;
          if (heroHasSkill(ai, 'CHAN_TINH') && target.hp >= ai.hp) hbBonus += 80;
          if (hbBonus) score += hbBonus / 3 + (target.hp <= (Number(ai.voLuc) || 70) + hbBonus ? 160 : 0);
          if (card.subType === S.ATTACK_NORMAL
              && (target.equipments || []).some((e) => e.name?.includes('Giáp Đồng'))
              && !(ai.equipments || []).some((e) => e.name?.includes('Thuận Thiên'))) score -= 220;
          if (target.hb?.coLoaFrom && !target.hb?.coLoaUsed) score -= 6;
        }
        play(card, target, score, slashExtra);
        if (isSlash(card) && heroHasSkill(ai, 'LIEN_CHAU')
            && ai.equipments?.some((e) => e.name?.includes('Nỏ Thần'))) {
          const second = slashTargets(card).filter((p) => p.seat !== target.seat && inRange(ai, p)
            && !(heroHasSkill(p, 'LAN_NUOC') && distance(ai, p) > 1))
            .sort((a, b) => attackScore(b) - attackScore(a))[0];
          const cost = cheap.find((c) => c.id !== card.id && c !== reservePeach && c !== reserveDodge
            && !isPeach(c) && keep(c) < 72);
          if (second && cost) play(card, target, score + attackScore(second) * 0.55 - keep(cost) / 2,
            { targetSeats: [target.seat, second.seat], lienChauCardId: cost.id });
        }
        if (isSlash(card) && heroHasSkill(ai, 'VAN_KIEP') && ai.equipments?.some(e => e.subType === S.WEAPON)) {
          const second = slashTargets(card).filter(p => p.seat !== target.seat && inRange(ai, p))
            .sort((a, b) => attackScore(b) - attackScore(a))[0];
          if (second) play(card, target, score + 35, { targetSeats: [target.seat, second.seat] });
        }
        if (heroHasSkill(ai, 'PHA_TONG')) {
          const cost = spare.find((c) => c.id !== card.id && Number(c.rank) < Number(card.rank));
          if (cost && (target.hp <= damage || target.hand.length >= 2)) {
            play(card, target, score + 32 - keep(cost) / 2, { ...slashExtra, phaTongCardId: cost.id });
          }
        }
      }
    }
    if (card.subType === S.WINE && offensiveSlash && !ai.isWineBuffActive && (!ai.wineUsedThisTurn || heroHasSkill(ai, 'BAO_NO'))) {
      const lethalSetup = enemies.some((p) => hpUnits(p) === 2 && slashes.some((c) => validTarget(c, p)));
      if (hpUnits(ai) > 1 || lethalSetup) play(card, ai, lethalSetup ? 175 : 66);
    }
    if (card.subType === S.IRON_CHAIN) {
      const chainedFriend = friends.find((p) => p.isChained);
      const elementalReady = hand.some((c) => [S.ATTACK_FIRE, S.ATTACK_WATER].includes(c.subType))
        || heroHasSkill(ai, 'THAN_CO') || heroHasSkill(ai, 'COC_NGAM');
      if (chainedFriend) play(card, chainedFriend, 92, { targetSeats: friends.filter((p) => p.isChained).slice(0, 2).map((p) => p.seat) });
      else if (elementalReady && enemies.length >= 2) {
        const targets = [...enemies].sort((a, b) => a.hp - b.hp).slice(0, 2);
        play(card, targets[0], 78, { targetSeats: targets.map((p) => p.seat) });
      } else play(card, null, 38, { recast: true });
    }
    if (card.subType === S.HICH_TUONG_SI) {
      const ally = allies.find((p) => p.hand.length > 1);
      if (ally && offensiveSlash && slashes.length >= 2 && spare.some((c) => c.id !== card.id)) play(card, ally, 80);
      else play(card, null, 36, { recast: true });
    }
    if (card.subType === S.MO_YEN_TIEC) {
      const balance = state.players.filter((p) => p.hp > 0 && p.hp < p.maxHp)
        .reduce((total, p) => total + (friends.includes(p) ? (hpUnits(p) <= 1 ? 8 : 3) : -2), 0);
      if (balance > 0) play(card, null, 65 + balance * 10);
    }
    if ([S.ARROW_RAIN, S.BARBARIAN_INVASION].includes(card.subType)) {
      const benefit = aoeBenefit(card.subType === S.ARROW_RAIN ? 'dodge' : 'slash');
      if (benefit > 18) play(card, null, benefit);
    }
    if (card.subType === S.HARVEST) {
      const need = friends.reduce((v, p) => v + (hpUnits(p) <= 1 ? 3 : p.hand.length <= 1 ? 2 : 1), 0)
        - enemies.reduce((v, p) => v + (hpUnits(p) <= 1 ? 2 : 1), 0);
      if (need >= 0) play(card, null, 34 + need * 12);
    }
    if (card.subType === S.TAU_VI_THUONG_SACH && ai.equipments?.length) {
      const eq = [...ai.equipments].sort((a, b) => aiEquipmentValue(ai, a) - aiEquipmentValue(ai, b))[0];
      if (aiEquipmentValue(ai, eq) < 40) play(card, ai, 42, { targetCardId: eq.id });
    }
    if ([S.SNATCH, S.DISMANTLE].includes(card.subType)) {
      for (const ally of allies) {
        if (ally.judgements?.length && validTarget(card, ally)) {
          const worst = Math.max(...ally.judgements.map((j) => j.subType === S.ACEDIA ? 150 : j.subType === S.SUPPLY_SHORTAGE ? 125 : 90));
          play(card, ally, worst);
        }
      }
      if (card.subType === S.DISMANTLE && heroHasSkill(ai, 'TRAN_PHAP')) {
        const targets = enemies.filter((enemy) => validTarget(card, enemy)
          && (enemy.hand.length || enemy.equipments?.length || enemy.judgements?.length))
          .sort((a, b) => targetScore(b, 'disrupt') - targetScore(a, 'disrupt'));
        if (targets.length >= 2) {
          play(card, targets[0], 118 + targetScore(targets[0], 'disrupt') / 35
            + targetScore(targets[1], 'disrupt') / 45, { targetSeat2: targets[1].seat, targetSeats: [targets[0].seat, targets[1].seat] });
        }
      }
    }
    for (const enemy of enemies) {
      if ([S.SNATCH, S.DISMANTLE, S.PHU_DE_TRUU_TAN, S.THUY_TRIEU_RUT].includes(card.subType) && validTarget(card, enemy)) {
        const couldHitSelf = card.subType === S.THUY_TRIEU_RUT && hand.length < enemy.hand.length - 1;
        if (!couldHitSelf || hpUnits(ai) >= 3) play(card, enemy, 55 + targetScore(enemy, 'disrupt') / 40 - (couldHitSelf ? 30 : 0));
      }
      if ([S.SUPPLY_SHORTAGE, S.ACEDIA, S.BAI_COC_BACH_DANG].includes(card.subType)
        && !enemy.judgements?.some((j) => j.subType === card.subType) && validTarget(card, enemy)) {
        play(card, enemy, 62 + targetScore(enemy) / 35);
      }
      if (card.subType === S.DUEL && validTarget(card, enemy)) {
        const score = duelScore(enemy);
        if (score > 42) play(card, enemy, score);
      }
      if (card.subType === S.MUON_GUOM_DIET_DICH) {
        for (const owner of state.players.filter((p) => p.hp > 0 && p.seat !== ai.seat && p.seat !== enemy.seat && p.equipments?.some((e) => e.subType === S.WEAPON))) {
          if (inRange(owner, enemy)) play(card, owner, 65 + targetScore(enemy) / 40, { targetSeat2: enemy.seat });
        }
      }
    }
  }

  const foe = [...enemies].sort((left, right) => targetScore(right, 'disrupt') - targetScore(left, 'disrupt') || left.seat - right.seat)[0];
  if (heroHasSkill(ai, 'HICH_TUONG') && !used.HichTuong && (allies.some(p => p.hand.length) || slashes.length > 1)) {
    skill('Hịch Tướng', null, null, 57);
  }
  for (const enemy of enemies) {
    const attack = attackScore(enemy);
    if (heroHasSkill(ai, 'BON_TOC') && !used.BonTocUsed && !used['BonToc_' + enemy.seat] && distance(ai, enemy) <= 1 && enemy.hand.length) { // final37 1 lan/luot
      skill('Bổn Tộc', enemy, null, 95 + Math.min(5, enemy.hand.length));
    }
    if (heroHasSkill(ai, 'PHUC_KICH') && !used.PhucKichUsed) {
      const cost = spare.find(c => c.suit === "Đen");
      if (cost && validTarget({ ...cost, category: C.INSTANT_SCROLL, subType: S.SNATCH }, enemy)) {
        skill('Phục Kích', enemy, cost, 75 - keep(cost) / 3);
      }
    }
    if (heroHasSkill(ai, 'TRIEU_DANG') && !used['Triều Dâng'] && !used.trieu_dang && enemy.equipments?.length) {
      const eq = [...enemy.equipments].sort((a, b) => aiEquipmentValue(enemy, b) - aiEquipmentValue(enemy, a))[0];
      skill('Triều Dâng', enemy, eq, 100 + aiEquipmentValue(enemy, eq, ai.seat, state));
    }
    if (heroHasSkill(ai, 'BAT_NA') && !used.BatNa) {
      const candidates = [...hand, ...(ai.equipments || [])].filter((c) => {
        const isWeapon = c.category === C.EQUIPMENT && c.subType === S.WEAPON;
        return isWeapon || inRange(ai, enemy);
      });
      if (candidates.length > 0) {
        const pickScore = (c) => {
          let score = attack - keep(c) / 3;
          if (c.category === C.BASIC) score += 32; // final36: Bat Na la co ban rut 2 la
          else if (c.category === C.INSTANT_SCROLL || c.category === C.DELAYED_SCROLL) {
            if (enemy.hand?.length || enemy.equipments?.length) score += 25;
          } else if (c.category === C.EQUIPMENT && c.subType === S.ARMOR) {
            if (enemy.equipments?.some((e) => e.subType === S.ARMOR)) score += 35;
          }
          return score;
        };
        const bestCandidate = candidates.sort((a, b) => pickScore(b) - pickScore(a))[0];
        if (bestCandidate && pickScore(bestCandidate) > 30) {
          skill('Bát Nạ', enemy, bestCandidate, pickScore(bestCandidate));
        }
      }
    }
    if (heroHasSkill(ai, 'HUNG_SUC') && !used.HungSuc && distance(ai, enemy) <= 1) {
      const cost = [...hand, ...(ai.equipments || [])].filter((c) => c.subType === S.WEAPON).sort((a, b) => aiEquipmentValue(ai, a) - aiEquipmentValue(ai, b))[0];
      if (cost) skill('Hùng Sức', enemy, cost, attack + 15);
    }
    if (heroHasSkill(ai, 'SON_CHIEN') && slashAllowed && (ai.equipments || []).length > 0) {
      for (const eq of ai.equipments) {
        if (eq.category === C.EQUIPMENT && validTarget({ ...eq, category: C.BASIC, subType: S.ATTACK_FIRE }, enemy)) {
          const dmg = 1 + (ai.isWineBuffActive ? 1 : 0) + (Number(ai.dienHongBuff) || 0);
          const scScore = attackScore(enemy, dmg) - aiEquipmentValue(ai, eq);
          if (scScore > 0) play(eq, enemy, scScore, { sonChienConvert: true });
        }
      }
    }
    if (heroHasSkill(ai, 'THUY_CHIEN') && !enemy.judgements?.some((c) => c.subType === S.BAI_COC_BACH_DANG)) {
      const cost = spare.find((c) => ["Cam", "Xanh Dương"].includes(c.suit));
      if (cost) skill('Thủy Chiến', enemy, cost, 85 + targetScore(enemy) / 40 - keep(cost) / 2); // đặt cọc được rút bù 1 lá
    }
    if (heroHasSkill(ai, 'VAN_AN') && (used.VanAnCount || 0) < 2 && spare.length >= 2 && !enemy.judgements?.some((c) => c.subType === S.BAI_COC_BACH_DANG)) {
      skill('Vạn An', enemy, spare.slice(0, 2).map((c) => c.id).join('|'), 55 + targetScore(enemy) / 50);
    }
    if (heroHasSkill(ai, 'BINH_SAN') && (enemy.hand.length || enemy.equipments?.length)) {
      const cost = spare.find((c) => c.category === C.EQUIPMENT);
      if (cost) skill('Bình Sạn', enemy, cost, 58 + targetScore(enemy, 'disrupt') / 40);
    }
    if (heroHasSkill(ai, 'TAY_PHU') && spare.length >= 1 && slashes.length > 0) {
      const costs = spare.filter((c) => !canSlashWith(c)).slice(0, 1);
      if (costs.length === 1) {
        const lietChienValue = ai.hp < ai.maxHp ? 34 : 18;
        const score = duelScore(enemy, lietChienValue) - costs.reduce((v, c) => v + keep(c), 0) / 4;
        if (score > 62) skill('Tây Phu', enemy, costs.map((c) => c.id).join('|'), score);
      }
    }
    if (heroHasSkill(ai, 'DINH_QUOC') && (slashes.length > 0 || enemy.hand.length <= 2 || hpUnits(enemy) <= 2)) { // final38: Tận Trung hoàn bài sau Huyết Chiến
      const cost = spare.find((c) => c.suit === "Đen");
      if (cost) skill('Định Quốc', enemy, cost, attack - keep(cost) / 2);
    }
    if (heroHasSkill(ai, 'CHUYEN_CHE') && enemy.equipments?.length && spare.length) {
      skill('Chuyên Chế', enemy, spare[0], attack + 35 - keep(spare[0]));
    }
    if (heroHasSkill(ai, 'DAN_CAU') && !used.DanCau && spare.length) {
      const forced = enemies.find((p) => p.seat !== enemy.seat && inRange(p, enemy));
      if (forced) skill('Dẫn Cầu', forced, `${spare[0].id}|${enemy.seat}`, 66 + targetScore(enemy) / 40);
    }
  }
  if (heroHasSkill(ai, 'PHU_TRAN') && (used.phuTranCount || 0) < 2) {
    const isWp = (c) => c && (c.subType === 6 || (c.category === 1 && c.subType === 6));
    const eqWp = (ai.equipments || []).find(isWp);
    const handWp = hand.find(isWp);
    const cost = eqWp || handWp;
    if (cost) skill('Phù Trấn', null, cost, 65);
  }
  if (heroHasSkill(ai, 'CO_BIEN') && (used.coBienCount || 0) < 2) {
    const cost = spare.find((c) => c.suit === "Đen" && (!offensiveSlash || !canSlashWith(c)));
    if (cost) skill('Cơ Biến', null, cost, 32);
  }
  if (heroHasSkill(ai, 'THIEN_CAM')) {
    const costs = hand.filter((c) => c.category === C.DELAYED_SCROLL)
      .sort((a, b) => aiScrollValue(ai, a, state) - aiScrollValue(ai, b, state));
    const cost = costs[0];
    if (cost) {
      const delayedValue = aiScrollValue(ai, cost, state);
      const need = hand.length <= 2 || hpUnits(ai) <= 2 || !reserveDodge ? 28 : 0;
      const score = 64 + need - delayedValue / 2;
      const playableDelayed = cost.subType === S.ACEDIA && enemies.length > 0;
      if (score > 42 && (!playableDelayed || hpUnits(ai) <= 1)) {
        skill('Thiên Cảm', null, cost, score);
      }
    }
  }
  if (heroHasSkill(ai, 'CAI_CACH') && !used.CaiCach && spare.length >= 3) skill('Cải Cách', null, spare.slice(0, 3).map((c) => c.id).join('|'), 38); // final37 doi 3 lay 2
  if (heroHasSkill(ai, 'TRAC_LAC') && hpUnits(ai) <= 2 && !ai.isWineBuffActive && !ai.wineUsedThisTurn && offensiveSlash) {
    const cost = spare.find((c) => c.suit === "Đen" && !canSlashWith(c));
    if (cost) skill('Trác Lạc', null, cost, 72);
  }
  if (heroHasSkill(ai, 'MUU_DINH') && !used.muuDinhUsed) skill('Mưu Định', null, null, 92);
  if (heroHasSkill(ai, 'DOI_DO') && !used.doiDoUsed && (hand.length <= 2 || (spare.length >= 3 && spare.length === hand.length))) {
    const seats = friends.slice(0, 4).map((p) => p.seat);
    skill('Dời Đô', null, seats.join(','), 78, { targetSeats: seats });
  }
  for (const ally of allies) {
    if (heroHasSkill(ai, 'TRAO_BAO') && ally.hp < ally.maxHp) {
      const cost = hand.find((c) => c.category === C.EQUIPMENT) || (ai.equipments || []).find((c) => aiEquipmentValue(ai, c) < 50);
      if (cost) skill('Trao Bào', ally, cost, hpUnits(ally) <= 1 ? 300 : 115);
    }
    if (heroHasSkill(ai, 'DINH_TRIEU') && !used.DinhTrieu) {
      const cost = spare.find((c) => c.category === C.INSTANT_SCROLL || c.category === C.DELAYED_SCROLL);
      if (cost) skill('Định Triều', ally, cost, 67 + (ally.hand.length <= 1 ? 35 : 0) - keep(cost) / 4); // final36: Dinh Trieu rut 2 la
    }
    if (heroHasSkill(ai, 'NHIEP_CHINH_Y_LAN') && !used.NhiepChinhGift && hand.length > 1) {
      const cost = hand.find((c) => isPeach(c) && ally.hp < ally.maxHp && ai.hp >= ai.maxHp) || spare[0];
      if (cost) skill('Thùy Liêm', ally, cost, isPeach(cost) && hpUnits(ally) <= 1 ? 200 : 34);
    }
    if (heroHasSkill(ai, 'DIEN_HONG') && !ally.dienHongBuff) {
      const cost = spare.find((c) => c.category === C.INSTANT_SCROLL || c.category === C.DELAYED_SCROLL);
      if (cost) skill('Diên Hồng', ally, cost, 64 - keep(cost) / 2);
    }
  }
  const isBronzeDrum = (c) => c?.subType === S.BRONZE_DRUM
    && !String(c?.name || '').includes('Hổ Phù')
    && !String(c?.id || '').includes('HoPhu');
  // Skill 71-80 chủ động
  const s7180ai = ai.s7180 || {};
  if (heroHasSkill(ai, 'LAP_QUAN') && !s7180ai.roundUsed?.LapQuan && spare.length && allies.length) {
    const ally = [...allies].sort((a, b) => (a.hand.length - b.hand.length) || a.hp - b.hp)[0];
    skill('Lập Quân', ally, spare[0], 58 - keep(spare[0]) / 4 + (ally.hand.length <= 1 ? 18 : 0));
  }
  if (heroHasSkill(ai, 'MAT_HIEU') && !s7180ai.matHieu) {
    // Lá Đen dưới địch = sát thương không thể Đỡ; lá Đỏ dưới đồng minh = rút bài.
    // Không bao giờ đặt Đỏ dưới địch để tặng bài, và giữ skill 1 lần/vòng
    // cho mục tiêu đáng giá thay vì xả ngay khi có lá spare.
    const blackCosts = spare.filter((c) => aiCardColor(c) === 'BLACK');
    for (const enemy of enemies.filter((p) => distance(ai, p) <= 2)) {
      const cost = blackCosts[0];
      if (!cost) continue;
      const lethal = hpUnits(enemy) <= 1;
      const valuable = hpUnits(enemy) <= 2 || enemy.equipments?.length >= 2 || enemies.length === 1;
      if (lethal || valuable) {
        skill('Mật Hiệu', enemy, cost, (lethal ? 760 : 150) + targetScore(enemy) / 30 - keep(cost) / 3);
      }
    }
    const redCosts = spare.filter((c) => aiCardColor(c) === 'RED');
    const ally = allies.filter((p) => distance(ai, p) <= 2).sort((a, b) => a.hand.length - b.hand.length)[0];
    if (redCosts[0] && ally && ally.hand.length <= 1 && !blackCosts.length) {
      skill('Mật Hiệu', ally, redCosts[0], 92 - keep(redCosts[0]) / 3);
    }
  }
  if (heroHasSkill(ai, 'GIAU_VANG') && (s7180ai.mamVang?.length || 0) < 2 && spare.length) {
    const equipment = spare.filter((c) => c.category === C.EQUIPMENT);
    const chosen = [...equipment, ...spare.filter((c) => c.category !== C.EQUIPMENT)].slice(0, 2);
    skill('Giấu Vàng', null, chosen.map((c) => c.id).join('|'), 52 + equipment.length * 18);
  }
  if (heroHasSkill(ai, 'TRUYEN_NGHE') && !s7180ai.roundUsed?.TruyenNghe && allies.length) {
    const ownLethal = enemies.some((enemy) => hpUnits(enemy) <= 1 && slashes.some((c) => validTarget(c, enemy)));
    if (!ownLethal && (!offensiveSlash || allies.some((ally) => hpUnits(ally) <= 1))) {
      for (const ally of allies) {
        const allyTurnSoon = turnStepsTo(ally) <= 2;
        const needsDefense = hpUnits(ally) <= 1 || (hpUnits(ally) <= 2 && enemyActsBefore(ally));
        const canAttackSoon = allyTurnSoon && (ally.hand?.length || 0) >= 2;
        const mode = needsDefense ? 'THU' : 'CONG';
        const score = hpUnits(ally) <= 1 ? 150 : needsDefense ? 64 : canAttackSoon ? 40 : 0;
        skill('Truyền Nghệ', ally, mode, score, { mode });
      }
    }
  }
  if (heroHasSkill(ai, 'TAY_DO') && !s7180ai.roundUsed?.TayDo && foe && spare.length) {
    skill('Tây Đô', foe, spare[0], 44 - keep(spare[0]) / 4);
  }
  if (heroHasSkill(ai, 'KHAI_HOANG') && !used.KhaiHoang && spare.length) {
    const target = [...friends].filter((p) => !p.s7180?.datMoi)
      .sort((a, b) => (b.hp - a.hp) || (a.hand.length - b.hand.length))[0];
    if (target) skill('Khai Hoang', target, spare[0], 60 - keep(spare[0]) / 4);
  }
  if (heroHasSkill(ai, 'MONG_LUC') && (s7180ai.trangSach?.length || 0) >= 2) {
    const pages = s7180ai.trangSach;
    let bestPair = null;
    for (let i = 0; i < pages.length; i++) for (let j = i + 1; j < pages.length; j++) {
      const same = aiCardColor(pages[i]) === aiCardColor(pages[j]);
      const score = same ? 86 : 52;
      if (!bestPair || score > bestPair.score) bestPair = { pair: [pages[i], pages[j]], score };
    }
    if (bestPair) skill('Mộng Lục', null, bestPair.pair.map((c) => c.id).join('|'), bestPair.score);
  }
  if (heroHasSkill(ai, 'CAI_CHE') && !used.CaiChe && spare.length) {
    const discard = state._discard || [];
    const wanted = !reserveDodge ? discard.find(isDodge) : !slashes.length ? discard.find(isSlash) : discard.find((c) => isSlash(c) || isDodge(c));
    if (wanted) skill('Cải Chế', null, spare[0], 66 - keep(spare[0]) / 4);
  }
  if (heroHasSkill(ai, 'THAN_CO') && slashAllowed) {
    for (const enemy of enemies.filter((p) => inRange(ai, p))) {
      const black = spare.find((c) => aiCardColor(c) === 'BLACK' && !isSlash(c))
        || hand.find((c) => aiCardColor(c) === 'BLACK' && !isSlash(c) && keep(c) < 55);
      if (black) skill('Thần Cơ', enemy, black, attackScore(enemy) + 18 - keep(black) / 3);
    }
  }
  if (foe && ai.equipments?.some(isBronzeDrum) && !used.DiemTrong && foe.hand.length) skill('Điểm Trống', foe, null, 25);
  // ===== Skill chủ động tướng 81-90 =====
  const s8190 = ai.skillState8190 || {};
  const scrollCost = spare.find((c) => c.category === C.INSTANT_SCROLL || c.category === C.DELAYED_SCROLL);
  for (const enemy of enemies) {
    const attack = attackScore(enemy);
    if (heroHasSkill(ai, 'MAI_KIEM') && slashAllowed && inRange(ai, enemy)) {
      const wine = hand.find((c) => c.subType === S.WINE);
      const reserveWine = hpUnits(ai) <= 1 && hpUnits(enemy) > 1;
      if (wine && !reserveWine) {
        const bypassValue = enemy.hand.length >= 2 || enemy.equipments?.some((e) => e.subType === S.ARMOR) ? 46 : 16;
        skill('MAI_KIEM', enemy, wine, attack + bypassValue);
      }
    }
    if (heroHasSkill(ai, 'DA_TAP') && !used.DaTap8190 && scrollCost && enemy.equipments?.length
      && !(enemy.skillState8190?.fireMark) && distance(ai, enemy) <= 3) {
      const bestEquip = Math.max(...enemy.equipments.map((e) => aiEquipmentValue(enemy, e, ai.seat, state)));
      const canDamp = (enemy.hand?.length || 0) >= 4 ? 24 : (enemy.hand?.length || 0) >= 2 ? 10 : 0;
      const score = 38 + bestEquip - canDamp - keep(scrollCost) / 2;
      if (score > 42) skill('DA_TAP', enemy, scrollCost, score);
    }
    if (heroHasSkill(ai, 'VAY_THANH') && !used.VayThanh8190 && spare.length
      && (enemy.skillState8190?.vayMarks?.length || 0) < 2) {
      const marks = enemy.skillState8190?.vayMarks?.length || 0;
      const overflow = Math.max(0, (enemy.hand?.length || 0) - enemy.hp);
      const allyReach = allies.some((ally) => distance(ally, enemy) === 2) ? 18 : 0;
      skill('VAY_THANH', enemy, spare[0], 48 + overflow * 14 + allyReach + marks * 12 - keep(spare[0]) / 3);
    }
    if (heroHasSkill(ai, 'CAU_PHONG') && !used.CauPhong8190 && spare.length) {
      // Đưa lá Cẩm Nang/trang bị rẻ: địch nhận thì mình rút 2, từ chối địch mất 1 lá.
      const letter = spare.find((c) => c.category !== C.BASIC) || spare[0];
      skill('CAU_PHONG', enemy, letter, 58 - keep(letter) / 3);
    }
    if (heroHasSkill(ai, 'TAM_CONG') && !used.TamCong8190 && !used.BinhNgo8190
      && (enemy.skillState8190?.duHangMarks?.length || 0) < 3) {
      skill('TAM_CONG', enemy, null, 66 + (enemy.skillState8190?.duHangMarks?.length || 0) * 16);
    }
    if (heroHasSkill(ai, 'BINH_NGO') && !used.BinhNgo8190 && !used.TamCong8190 && enemy.hand.length >= 3) {
      const scrolls = spare.filter((c) => c.category === C.INSTANT_SCROLL || c.category === C.DELAYED_SCROLL).slice(0, 2);
      if (scrolls.length === 2) {
        skill('BINH_NGO', enemy, scrolls.map((c) => c.id).join('|'),
          100 + enemy.hand.length * 14 - scrolls.reduce((sum, c) => sum + keep(c), 0) / 3);
      }
    }
    if (heroHasSkill(ai, 'DIA_DAO') && distance(ai, enemy) <= 2 && !enemy.skillState8190?.ham && spare.length
      && state.players.filter((p) => p.skillState8190?.ham?.ownerSeat === ai.seat).length < 2) {
      const canExploit = slashes.length > 0 || allies.some((ally) => turnStepsTo(ally) <= 2);
      const score = 42 + (enemy.equipments?.some((e) => e.subType === S.ARMOR) ? 28 : 0)
        + (canExploit ? 24 : -18) + (hpUnits(enemy) <= 2 ? 18 : 0) - keep(spare[0]) / 3;
      if (score > 44) skill('DIA_DAO', enemy, spare[0], score);
    }
  }
  if (heroHasSkill(ai, 'THUY_KE')) {
    const white = spare.find((c) => aiCardColor(c) === 'ORANGE' && !isSlash(c) && !isDodge(c));
    const benefit = aoeBenefit('slash') + 26; // rút bù 1 lá sau khi dùng
    if (white && benefit > 24) skill('THUY_KE', null, white, benefit - keep(white) / 4);
  }
  if (heroHasSkill(ai, 'KHU_MAT') && !s8190.khuMat && hand.length >= 2) {
    const ally = [...friends].sort((a, b) => a.hp - b.hp)[0] || ai;
    const duplicateDodge = hand.filter(isDodge).length >= 2 ? hand.find(isDodge) : null;
    const matLenh = duplicateDodge || spare[0];
    if (matLenh) skill('KHU_MAT', ally, matLenh, hpUnits(ally) <= 1 ? 95 : 55);
  }
  if (heroHasSkill(ai, 'MA_YEN') && !s8190.maYen && !used.MaYen8190) {
    const slash = cheap.find((c) => isSlash(c));
    if (slash && (!slashAllowed || hand.filter(isSlash).length >= 2)) skill('MA_YEN', null, slash, 62);
  }
  if (s8190.ham && spare.length) {
    const scroll = spare.find((c) => c.category === C.INSTANT_SCROLL || c.category === C.DELAYED_SCROLL);
    if (scroll) skill('DIA_DAO', null, scroll, 48 - keep(scroll) / 3);
  }
  // ===== Skill từng bị preempt đầu lượt: nay chấm điểm cùng Trảm/hồi máu =====
  const s6170ai = ai.s6170 || {};
  const s91100ai = ai.s91100 || {};
  if (heroHasSkill(ai, 'CHE_NO') && !ai.activeSkills?.['Chế Nỏ'] && slashAllowed) {
    const black = spare.find((c) => aiCardColor(c) === 'BLACK' && !isSlash(c));
    if (black && enemies.some((enemy) => inRange(ai, enemy))) skill('Chế Nỏ', null, null, 76);
  }
  if (heroHasSkill(ai, 'DUNG_TUONG_LE') && slashAllowed) {
    for (const enemy of enemies) {
      const black = spare.find((c) => aiCardColor(c) === 'BLACK' && !isSlash(c));
      if (black) {
        const score = 62 + targetScore(enemy, 'slash') / 4 - keep(black) / 3;
        if (score > 46) play(black, enemy, score, { useSkill: 'DUNG_TUONG_LE' });
      }
    }
  }
  if (heroHasSkill(ai, 'THIEN_BINH') && (s6170ai.thienBinh?.length || 0) < 2) {
    skill('Thiên Binh', null, null, hpUnits(ai) <= 2 ? 82 : 58);
  }
  if (heroHasSkill(ai, 'HAM_TU') && !s6170ai.hamTu) {
    const slashCost = cheap.find((c) => isSlash(c) && c !== reserveDodge
      && (!slashAllowed || slashes.length >= 2 || !offensiveSlash));
    if (slashCost) skill('Hàm Tử', null, slashCost, 64 - keep(slashCost) / 5);
  }
  if (heroHasSkill(ai, 'SAT_THAT') && !used.SatThat && spare.length) {
    for (const enemy of enemies.filter((p) => p.hand.length >= 2)) {
      const overflow = Math.max(0, enemy.hand.length - enemy.hp);
      const soon = turnStepsTo(enemy) <= 2 ? 16 : 0;
      const score = 54 + Math.min(5, enemy.hand.length) * 5 + overflow * 10 + soon - keep(spare[0]) / 3;
      skill('Mật Dấu', enemy, spare[0], score);
    }
  }
  if (heroHasSkill(ai, 'DU_CHAN') && !used.DuChan) {
    const colors = ['RED', 'BLACK', 'ORANGE', 'BLUE'];
    const seen = Object.fromEntries(colors.map((color) => [color, 0]));
    for (const card of [...(state._discard || []), ...hand]) {
      const color = aiCardColor(card);
      if (color in seen) seen[color]++;
    }
    for (const player of state.players || []) {
      for (const card of [...(player.equipments || []), ...(player.judgements || [])]) {
        const color = aiCardColor(card);
        if (color in seen) seen[color]++;
      }
    }
    const guess = colors.sort((a, b) => seen[a] - seen[b])[0];
    skill('Dự Chấn', null, null, 56, { color: guess });
  }
  if (heroHasSkill(ai, 'TRUYEN_DAO') && !s6170ai.truyenDaoBook && allies.length) {
    const ally = [...allies].sort((a, b) => a.hp - b.hp || a.hand.length - b.hand.length)[0];
    const duplicateDodge = hand.filter(isDodge).length >= 2 ? hand.find(isDodge) : null;
    const book = duplicateDodge || spare[0];
    if (book) skill('Truyền Đạo', ally, book, (hpUnits(ally) <= 1 ? 128 : hpUnits(ally) <= 2 ? 88 : 56) - keep(book) / 5);
  }
  if (heroHasSkill(ai, 'CHIEU_DU') && !s6170ai.chieuDu && spare.length) {
    for (const enemy of enemies) {
      const threat = (enemy.hand.length >= 2 ? 22 : 0) + (enemy.equipments?.length ? 10 : 0)
        + (turnStepsTo(enemy) <= 2 ? 24 : 0) + (allies.some((ally) => hpUnits(ally) <= 1) ? 34 : 0);
      const score = 42 + threat - keep(spare[0]) / 3 - (hpUnits(enemy) <= 1 ? 28 : 0);
      if (score > 44) skill('Chiêu Dụ', enemy, spare[0], score);
    }
  }
  if (heroHasSkill(ai, 'LAN_TRAI') && !s6170ai.lanTrai && spare.length && slashes.length) {
    for (const enemy of enemies) {
      const otherDying = enemies.some((p) => p.seat !== enemy.seat && hpUnits(p) <= 1);
      if (otherDying) continue;
      const score = attackScore(enemy) - 18 - keep(spare[0]) / 3;
      if (score > 48) skill('Lẫn Trại', enemy, spare[0], score);
    }
  }
  if (heroHasSkill(ai, 'KHAC_BIA') && (s6170ai.khacBia?.length || 0) >= 2) {
    const bia = [...s6170ai.khacBia].sort((a, b) => aiScrollValue(ai, b, state) - aiScrollValue(ai, a, state));
    // Diệu Kế không dùng được trong pha ra bài; đừng để nó đứng đầu làm kẹt cả cặp Bia.
    const useCard = bia.find((c) => c.subType !== S.FLAWLESS_DEFENSE) || bia[0];
    const value = aiScrollValue(ai, useCard, state);
    let target = null; let score = value;
    if ([S.DISMANTLE, S.SNATCH, S.DUEL, S.SUPPLY_SHORTAGE, S.ACEDIA, S.BAI_COC_BACH_DANG].includes(useCard.subType)) {
      target = [...enemies].sort((a, b) => targetScore(b, 'disrupt') - targetScore(a, 'disrupt'))[0];
      score += target ? targetScore(target, 'disrupt') / 45 : -100;
    } else if ([S.ARROW_RAIN, S.BARBARIAN_INVASION].includes(useCard.subType)) {
      score += aoeBenefit(useCard.subType === S.ARROW_RAIN ? 'dodge' : 'slash');
    } else if (useCard.subType === S.EX_NIHILO) score += 28;
    else if (useCard.subType === S.FLAWLESS_DEFENSE) score = 0;
    if (score > 30) skill('Khắc Bia', target, null, score, { biaCardId: useCard.id });
  }
  if (heroHasSkill(ai, 'THAT_TRAM') && (used.ThatTramCount || 0) < 2) {
    let bestPair = null;
    for (let i = 0; i < spare.length; i++) for (let j = i + 1; j < spare.length; j++) {
      if (aiCardColor(spare[i]) !== aiCardColor(spare[j])) continue;
      const cost = keep(spare[i]) + keep(spare[j]);
      if (!bestPair || cost < bestPair.cost) bestPair = { pair: [spare[i], spare[j]], cost };
    }
    if (bestPair) {
      for (const enemy of enemies) {
        const options = [
          ...(enemy.equipments || []).map((card) => ({ card, zone: 'equipments', value: aiEquipmentValue(enemy, card) })),
          ...(enemy.judgements || []).map((card) => ({ card, zone: 'judgements', value: 54 })),
          ...(enemy.hand.length ? [{ card: null, zone: 'hand', value: 34 }] : []),
        ].sort((a, b) => b.value - a.value);
        const chosen = options[0];
        if (!chosen) continue;
        const score = 44 + chosen.value - bestPair.cost / 3;
        if (score > 46) {
          skill('Thất Trảm', enemy, bestPair.pair.map((c) => c.id).join('|'), score,
            { destroyCardId: chosen.card?.id || null, destroyZone: chosen.zone });
        }
      }
    }
  }
  if (heroHasSkill(ai, 'SU_GIA') && !used.SuGia && spare.length) {
    const gift = spare[0];
    for (const target of state.players.filter((p) => p.hp > 0 && p.seat !== ai.seat && p.equipments?.length)) {
      const isAlly = friends.includes(target);
      const taken = [...target.equipments].sort((a, b) => aiEquipmentValue(ai, b) - aiEquipmentValue(ai, a))[0];
      const takenValue = aiEquipmentValue(ai, taken, ai.seat, state);
      const score = takenValue + (isAlly ? -18 : 44) - keep(gift) / 2
        + (hpUnits(target) <= 1 && !isAlly ? -12 : 0);
      if (score > 42) skill('Sứ Giả', target, gift, score, { takeEquipmentId: taken.id });
    }
  }
  if (heroHasSkill(ai, 'NGHIEM_HINH') && !used.NghiemHinh) {
    const cost = spare.find((c) => aiCardColor(c) === 'BLACK');
    if (cost) {
      for (const enemy of enemies.filter((p) => p.hand.length >= 2)) {
        const score = 52 + Math.min(6, enemy.hand.length) * 7 + (turnStepsTo(enemy) <= 2 ? 18 : 0) - keep(cost) / 3;
        skill('Nghiêm Hình', enemy, cost, score);
      }
    }
  }
  if (heroHasSkill(ai, 'DU_HANG') && !used.DuHang) {
    for (const enemy of enemies.filter((p) => (p.s91100?.hangMarks || 0) < 2)) {
      const marks = enemy.s91100?.hangMarks || 0;
      const allyReach = allies.some((ally) => distance(ally, enemy) === 2) ? 18 : 0;
      skill('Dụ Hàng', enemy, null, 58 + marks * 24 + allyReach + targetScore(enemy, 'disrupt') / 60);
    }
  }
  if (heroHasSkill(ai, 'AI_LAO') && !used.AiLao && spare.length) {
    skill('Ai Lao', null, spare[0], 60 - keep(spare[0]) / 3 + (hand.length <= 2 ? 14 : 0));
  }
  if (heroHasSkill(ai, 'NGHE_AN')) {
    const bases = s91100ai.bases?.length || 0;
    if (bases >= 3) {
      const ally = [...allies].sort((a, b) => a.hand.length - b.hand.length || a.hp - b.hp)[0];
      const storageNeed = hand.length > ai.hp + 2;
      skill('Nghệ An', ally || null, null, storageNeed && (!ally || ally.hand.length > 1) ? 54 : 104,
        { ngheAnExpand: true });
    } else if (spare.length && (hand.length >= 3 || bases >= 2)) {
      skill('Nghệ An', null, spare[0], 50 + bases * 14 - keep(spare[0]) / 4);
    }
  }
  if (heroHasSkill(ai, 'THUAN_HOA') && (s91100ai.danMarks || 0) >= 3) {
    const ally = allies.filter((p) => p.hp < p.maxHp).sort((a, b) => a.hp - b.hp)[0];
    if (ally) skill('Thuận Hóa', ally, null, hpUnits(ally) <= 1 ? 520 : 150);
    else skill('Thuận Hóa', null, null, hand.length <= 2 ? 88 : 64);
  }
  if (heroHasSkill(ai, 'TIEP_LUONG') && !s91100ai.boat && allies.length && hand.length >= 2) {
    const ally = [...allies].sort((a, b) => a.hp - b.hp || a.hand.length - b.hand.length)[0];
    const gift = spare.find((c) => isDodge(c) || isSlash(c) || c.category === C.EQUIPMENT) || spare[0];
    if (gift) {
      skill('Tiếp Lương', ally, gift, (hpUnits(ally) <= 1 ? 150 : ally.hand.length <= 1 ? 92 : 56) - keep(gift) / 5);
    }
  }

  // --- Chữa skill đợt 2: plan chủ động, không nhìn bài úp/vai ẩn.
  // Kẻ Tiếm chỉ đọc khi chính AI là Phạm Hạp (chua2 của mình).
  const c2 = ai.chua2 || {};
  if (heroHasSkill(ai, 'TRU_GIAN')) {
    const tiem = (state.players || []).find((x) => x.seat === c2.tiemSeat);
    if ((c2.chung || 0) >= 3 || ((c2.chung || 0) >= 2 && tiem && hpUnits(tiem) <= 1 && !tiem.dead))
      skill('Trừ Gian', null, null, 130);
  }
  if (heroHasSkill(ai, 'LEO_THANH') && (c2.bao || []).length >= 3) skill('Leo Thành', null, null, 125);
  if (heroHasSkill(ai, 'DAP_DAT') && foe && spare.length && hand.length >= 3)
    skill('Đắp Đất', foe, spare[0], 66 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'CAY_TICH') && (c2.ruong || []).length < 3 && spare.length && hand.length >= 4)
    skill('Cày Tịch', null, spare[0], 62 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'PHAT_CHAN') && spare.length && hand.length >= 4) {
    const target = allies.filter((x) => hpUnits(x) <= 2 || x.hand.length === 0)
      .sort((a, b) => a.hp - b.hp)[0];
    if (target) skill('Phát Chẩn', target, spare[0], 74 - keep(spare[0]) / 4,
      { mode: target.hp < target.maxHp ? 'HEAL' : 'GIVE' });
  }
  if (heroHasSkill(ai, 'NGU_CHINH')) {
    const wantSpare = !(ai.role === 'REBEL');
    if (Boolean(c2.spareOff) === wantSpare)
      skill('Ngự Chinh', null, null, 46, { spare: wantSpare });
  }
  if (heroHasSkill(ai, 'OAN_HAN') && (c2.oan || 0) >= 2) skill('Oán Hận', null, null, 68);
  if (heroHasSkill(ai, 'TUNG_BINH')) {
    const saoFoe = enemies.filter((x) => (x.chua2?.sao || 0) > 0)
      .sort((a, b) => (b.chua2.sao - a.chua2.sao) || a.hp - b.hp)[0];
    if (saoFoe) {
      const hurtAlly = allies.some((x) => x.hp < x.maxHp);
      skill('Tụng Bình', saoFoe, null, hurtAlly ? 96 : 78,
        { mode: !hurtAlly && saoFoe.equipments?.length ? 'EQUIP' : 'HEAL' });
    }
  }
  if (heroHasSkill(ai, 'NAT_CAM') && (c2.chi || 0) >= 2 && hand.some((c) => isSlash(c))
      && ((c2.chi || 0) >= 4 || c2.coNghia || enemies.some((x) => hpUnits(x) <= 1 && inRange(ai, x))))
    skill('Nát Cam', null, null, 69, { mode: 'EXTRA' });
  {
    const thanOwner = (state.players || []).find((x) => x.hp > 0 && x.seat !== ai.seat
      && heroHasSkill(x, 'BAN_THAN') && (x.chua2?.than || []).length);
    if (thanOwner && spare.length && hand.length >= 4 && !hand.some((c) => isSlash(c))
        && enemies.some((x) => inRange(ai, x)))
      skill('Bán Than', thanOwner, spare[0], 72 - keep(spare[0]) / 4);
  }
  if (heroHasSkill(ai, 'AO_CHAM') && !c2.aoChamLost) {
    const wantBia = hand.some((c) => isSlash(c)) && (ai.hp >= 3 || enemies.some((x) => (x.chua2?.bay || 0) > 0));
    skill('Áo Chàm', null, null, 30, { stance: wantBia ? 'BIA' : 'RUNG' });
  }
  // --- Chữa skill 35 tướng: plan chủ động, friends/enemies đã lọc theo
  // aiKnownTeammates; chỉ đọc chua35 của chính AI, giữ Đỡ/Bánh Chưng cứu.
  const c35s = ai.chua35 || {};
  const allyLow = allies[0] || null;
  if (heroHasSkill(ai, 'TRAN_QUAN') && allyLow && hpUnits(allyLow) <= 2 && spare.length)
    skill('Trấn Quân', allyLow, spare[0], 120 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'TRUNG_NGHIA') && (c35s.nghia || 0) >= 2 && hpUnits(ai) <= 2)
    skill('Trung Nghĩa', null, null, 115);
  if (heroHasSkill(ai, 'NGHIA_QUAN') && (c35s.nghia || 0) >= 2 && foe && slashAllowed)
    skill('Nghĩa Quân', foe, null, 78);
  if (heroHasSkill(ai, 'PHA_VAY') && (c35s.nghia || 0) >= 2 && allyLow && allyLow.hand.length >= 2)
    skill('Phá Vây', allyLow, null, 82);
  if (heroHasSkill(ai, 'BAC_PHAT') && foe) skill('Bắc Phạt', foe, null, 74);
  if (heroHasSkill(ai, 'VAY_THANH_XAO') && foe) skill('Siết Vây', foe, null, 70);
  if (heroHasSkill(ai, 'QUYET_CHIEN') && foe && hand.some((c) => isSlash(c)))
    skill('Quyết Chiến', foe, null, 72);
  if (heroHasSkill(ai, 'HO_TONG') && allyLow) skill('Hộ Tống', allyLow, null, 68);
  if (heroHasSkill(ai, 'DAN_SOT') && allyLow) skill('Đan Sọt', allyLow, null, 60);
  if (heroHasSkill(ai, 'NHIEP_CHINH_TRAN') && allyLow && allyLow.hand.length >= 2)
    skill('Trao Quyền', allyLow, null, 76);
  if (heroHasSkill(ai, 'HICH_VAN') && allyLow && allyLow.hand.length >= 2 && spare.length)
    skill('Hịch Văn', allyLow, spare[0], 72 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'GIAM_TRAN') && allyLow) skill('Giẫm Trận', null, null, 66);
  if (heroHasSkill(ai, 'SONG_LON') && foe) skill('Sóng Lớn', null, null, 64);
  if (heroHasSkill(ai, 'SU_BO')) {
    const threat = [...enemies].filter((x) => x.hand.length >= 2)
      .sort((a, b) => (b.hand.length + (b.equipments?.length || 0)) - (a.hand.length + (a.equipments?.length || 0)))[0];
    if (threat) skill('Sứ Bộ', threat, null, 66 + threat.hand.length * 4);
  }
  if (heroHasSkill(ai, 'TUAN_TRA') && foe) skill('Tuần Tra', foe, null, 58);
  if (heroHasSkill(ai, 'THO_PHU') && allyLow && spare.length && hand.length >= 3)
    skill('Thơ Phú', allyLow, spare[0], 63 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'DUC_THUYEN') && spare.some((c) => aiCardColor(c) === 'BLACK')
      && enemies.some((x) => (x.equipments || []).length))
    skill('Đục Thuyền', null, null, 80);
  if (heroHasSkill(ai, 'DOT_THUYEN') && enemies.some((x) => (x.equipments || []).length))
    skill('Đốt Thuyền', null, null, 84);
  if (heroHasSkill(ai, 'DANH_UP') && (ai.equipments || []).length
      && hand.some((c) => isSlash(c)) && foe && !inRange(ai, foe))
    skill('Đánh Úp', null, null, 77);
  if (heroHasSkill(ai, 'CAI_CACH_HO') && hand.length >= 5) skill('Cải Cách', null, null, 56);
  if (heroHasSkill(ai, 'TIEN_GIAY_HO') && hand.length >= 4 && foe)
    skill('Tản Tài', foe, null, 71);
  if (heroHasSkill(ai, 'PHUC_BINH_LUU') && !c35s.ambushCard && hand.length >= 4 && spare.length)
    skill('Phục Binh', null, spare[0], 67 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'MAT_THU') && !c35s.matThuCard && hand.length >= 4 && spare.length)
    skill('Mật Thư', null, spare[0], 65 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'MAT_VU_LE') && !c35s.matVuCard && hand.length >= 4 && spare.length)
    skill('Mật Vũ', null, spare[0], 69 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'XUAT_GIA') && hpUnits(ai) <= 2 && c35s.stance35 !== 'TU')
    skill('Xuất Gia', null, null, 59, { stance: 'TU' });
  { // Hồng Bàng Iter6C: Nỏ Thần bắn địch ít máu trong khoảng cách 3; Tre Ngà khi hết Trảm
    const hb = ai.hb || {};
    if (heroHasSkill(ai, 'NO_THAN') && !hb.noThanUsedTurn && spare.length) {
      for (const enemy of enemies.filter((e) => distance(ai, e) <= 3)) {
        const shed = (enemy.equipments || []).length && (enemy.hp <= 85
          || Math.min(...enemy.equipments.map((e) => aiEquipmentValue(enemy, e))) < 35);
        const amount = shed ? 50 : 85;
        skill('Nỏ Thần', enemy, spare[0],
          62 + amount / 2 + (enemy.hp <= amount ? 320 : 0) + targetScore(enemy) / 40 - keep(spare[0]) / 3);
      }
    }
    if (heroHasSkill(ai, 'BACH_VIET')) skill('Bách Việt', allyLow||ai, null, 66);
    if (heroHasSkill(ai, 'BOC_TRUNG')) skill('Trăm Trứng', allyLow||ai, null, 60);
    if (heroHasSkill(ai, 'VAN_LANG')) skill('Văn Lang', allyLow||ai, null, 64);
    if (heroHasSkill(ai, 'DANG_NUI') && spare.length) skill('Dâng Núi', allyLow||ai, spare[0], 62);
    if (heroHasSkill(ai, 'DANG_LU') && foe) skill('Dâng Lũ', foe, null, 68);
    if (heroHasSkill(ai, 'NGUA_SAT')) skill('Ngựa Sắt', null, null, 72);
    if (heroHasSkill(ai, 'TIEN_DUNG')) skill('Tiên Dung', allyLow||ai, null, 63);
    if (heroHasSkill(ai, 'DUA_HAU')) skill('Dưa Hấu', allyLow||ai, null, 65);
    if (heroHasSkill(ai, 'CHAN_TINH') && foe) skill('Chằn Tinh', foe, null, 61);
    if (heroHasSkill(ai, 'CO_LOA')) skill('Cổ Loa', null, null, 64);
    if (heroHasSkill(ai, 'DIET_YEU') && foe) skill('Diệt Yêu', foe, null, 70);
    if (heroHasSkill(ai, 'LEN_NUI')) skill('Lên Núi', allyLow||ai, null, 58);
    if (heroHasSkill(ai, 'TRONG_DONG')) skill('Trống Đồng', null, null, 63);
    if (heroHasSkill(ai, 'TAN_VIEN') && foe) skill('Tản Viên', foe, null, 66);
    if (heroHasSkill(ai, 'TRANH_HON') && foe) skill('Tranh Hôn', foe, null, 64);
    if (heroHasSkill(ai, 'GAY_NON')) skill('Gậy Non', allyLow||ai, null, 57);
    if (heroHasSkill(ai, 'DAO_HOANG')) skill('Đảo Hoang', allyLow||ai, null, 59);
    if (heroHasSkill(ai, 'DAN_THAN')) skill('Đàn Thần', allyLow||ai, null, 62);
    if (heroHasSkill(ai, 'TRE_NGA') && !hand.some((c) => isSlash(c))
        && (hb.treNgaCountTurn || 0) < 2 && spare.length) {
      for (const enemy of enemies.filter((e) => inRange(ai, e) || hb.nguaSat)) {
        const firstBonus = (hb.slashCountTurn || 0) === 0 && hb.nguaSat ? 140 : 0;
        const total = (Number(ai.voLuc) || 99) + 80 + firstBonus;
        skill('Tre Ngà', enemy, spare[0],
          70 + total / 3 + (enemy.hp <= total ? 300 : 0) + targetScore(enemy) / 40 - keep(spare[0]) / 3);
      }
    }
  }
  // Quân Sư thẻ #4: plan chủ động cho tướng mới, friends/enemies đã lọc vai đã biết.
  const c1s = ai.chua1 || {};
  if (heroHasSkill(ai, 'TU_CHU') && allyLow && c35s.tuChuSeat !== allyLow.seat)
    skill('Tự Chủ', allyLow, null, hpUnits(allyLow) <= 2 ? 84 : 52);
  if (heroHasSkill(ai, 'KHAI_TRIEU') && !c2.nhuong && allies.length) {
    const van = [...allies].sort((a, b) => b.hand.length - a.hand.length)[0];
    const vo = [...allies].sort((a, b) => (b.hand.filter((c) => isSlash(c)).length) - (a.hand.filter((c) => isSlash(c)).length))[0];
    if (van && c2.quanVanSeat !== van.seat && van.hand.length >= 3)
      skill('Khai Triều', van, null, 58, { seal: 'VAN' });
    else if (vo && c2.quanVoSeat !== vo.seat && vo.hand.length >= 2)
      skill('Khai Triều', vo, null, 56, { seal: 'VO' });
  }
  if (heroHasSkill(ai, 'LAP_TRIEU') && allies.length && spare.length) {
    const van = [...allies].sort((a, b) => b.hand.length - a.hand.length)[0];
    if (van && c1s.anVanSeat !== van.seat && van.hand.length >= 3)
      skill('Lập Triều', van, spare[0], 57 - keep(spare[0]) / 4, { seal: 'VAN' });
  }
  if (heroHasSkill(ai, 'GIAP_XA') && allyLow && spare.length
      && !(c1s.giap || []).includes(allyLow.seat))
    skill('Giáp Xã', allyLow, spare[0], 54 - keep(spare[0]) / 4,
      { seats: [ai.seat, allyLow.seat] });
  if (heroHasSkill(ai, 'CO_LAU')) {
    const group = [ai.seat, ...allies.slice(0, 2).map((x) => x.seat)];
    const teamLow = [ai, ...allies].some((x) => hpUnits(x) <= 1);
    const want = teamLow ? 'THU' : (hand.some((c) => isSlash(c)) ? 'CONG' : 'MU');
    if (want !== c1s.stance) skill('Cờ Lau', null, null, 60, { stance: want, seats: group });
    else if (JSON.stringify(c1s.coLauSeats || []) !== JSON.stringify(group))
      skill('Cờ Lau', null, null, 44, { seats: group });
  }
  if (heroHasSkill(ai, 'BINH_THUE') && foe && allyLow
      && foe.hand.length - allyLow.hand.length >= 4)
    skill('Bình Thuế', allyLow, null, 62, { richSeat: foe.seat, poorSeat: allyLow.seat });
  if (heroHasSkill(ai, 'MO_DAT') && (c1s.bai?.length || 0) < 3 && spare.length && hand.length >= 4)
    skill('Mở Đất', null, spare[0], 55 - keep(spare[0]) / 4);
  // Hồng Bàng 111-113: Mất Nỏ giữ token tới đòn kết liễu/đáng giá, Trưng Vương
  // buff người nhiều lính, Cẩm Khê giữ đất khi yếu máu/địch có Trảm trong tầm.
  if (heroHasSkill(ai, 'MAT_NO') && ai.hb?.matNoToken) {
    const t = enemies.filter((x) => distance(ai, x) <= 3)
      .sort((a, b) => a.hp - b.hp)[0];
    if (t && (t.hp <= 90 || (t.hp <= 160 && hand.length >= 5)))
      skill('Mất Nỏ', t, null, t.hp <= 90 ? 118 : 76);
  }
  if (heroHasSkill(ai, 'TRUNG_VUONG') && !ai.hb?.hbUsedTurn?.TRUNG_VUONG) {
    const pick = [ai, ...allies].sort((a, b) => (b.stats?.thong || 0) - (a.stats?.thong || 0))[0];
    if (pick) skill('Trưng Vương', pick, null, 52);
  }
  if (heroHasSkill(ai, 'CAM_KHE') && !ai.hb?.hbUsedTurn?.CAM_KHE
      && (hpUnits(ai) <= 3 || enemies.some((x) => inRange(x, ai) && x.hand.length >= 2)))
    skill('Cẩm Khê', null, null, hpUnits(ai) <= 2 ? 82 : 58);
  if (heroHasSkill(ai, 'HONG_DUC_LUAT') && foe && foe.hand.length >= 3)
    skill('Hồng Đức Luật', foe, null, 64 + foe.hand.length * 3);
  if ((heroHasSkill(ai, 'TAO_DAN_THI') || heroHasSkill(ai, 'TOAN_THU_SU')) && spare.length && hand.length >= 3)
    skill(heroHasSkill(ai, 'TAO_DAN_THI') ? 'Tao Đàn Thi' : 'Toàn Thư Sử', null, spare[0], 56 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'LE_NHAC_TRIEU')) {
    const pick = [ai, ...allies].filter((x) => x.hand.some((c) => isSlash(c)))
      .sort((a, b) => (a.stats?.thong || 0) - (b.stats?.thong || 0))[0];
    if (pick) skill('Lễ Nhạc Triều', pick, null, 60);
  }
  if (heroHasSkill(ai, 'THOAI_VI_TRUYEN') && !ai.hb?.thoaiViUsed && allies.length
      && (hpUnits(ai) <= 2 || hand.length >= 6)) {
    const pick = [...allies].sort((a, b) => (b.stats?.thong || 0) - (a.stats?.thong || 0))[0];
    skill('Thoái Vị Truyền', pick, null, hpUnits(ai) <= 2 ? 92 : 66);
  }
  if (heroHasSkill(ai, 'CHUA_TRINH_DAU')) {
    const pick = [ai, ...allies].sort((a, b) => a.hp - b.hp)[0];
    if (pick) skill('Chúa Trịnh Đầu', pick, null, 54);
  }
  if (heroHasSkill(ai, 'BINH_AN_VUONG') && spare.length) {
    const pick = [ai, ...allies].filter((x) => x.hp < x.maxHp).sort((a, b) => a.hp - b.hp)[0];
    if (pick) skill('Bình An Vương', pick, spare[0], 72 - keep(spare[0]) / 4);
  }
  if (heroHasSkill(ai, 'MY_LUONG') && foe && spare.length)
    skill('Mỹ Lương', foe, spare[0], 66 - keep(spare[0]) / 4);
  if (heroHasSkill(ai, 'DOT_TAU') && foe) {
    const red = spare.find((c) => ['Đỏ', 'Cam'].includes(c.suit)) || hand.find((c) => ['Đỏ', 'Cam'].includes(c.suit) && c.subType !== 'BANDAGE');
    if (red) skill('Đốt Tàu', foe, red, 84 - keep(red) / 4);
  }
  if (heroHasSkill(ai, 'CANH_TAN') && (ai.equipments || []).length >= 2 && hpUnits(ai) <= 4)
    skill('Canh Tân', null, null, 62);
  if (heroHasSkill(ai, 'THAI_TONG_THINH') && allies.length) {
    const pick = [...allies].sort((a, b) => a.hand.length - b.hand.length)[0];
    skill('Thái Tông Thịnh', pick, null, 58);
  }
  return plans.sort((a, b) => b.score - a.score);
}

export function aiShouldCollectKhacBia(player, card, state = null) {
  const biaCount = player?.s6170?.khacBia?.length || 0;
  if (biaCount >= 2) return false;
  const value = aiScrollValue(player, card, state);
  // Đã có một Bia thì lá thứ hai mở khóa dùng ngay; chưa có Bia thì không
  // đốt quota 1 lần/vòng cho Cẩm Nang yếu nếu còn cơ hội nhặt lá tốt hơn.
  return biaCount === 1 ? value >= 20 : value >= 32;
}

export function aiChooseRevealedCard(player, cards, state = null) {
  return [...(cards || [])].sort((a, b) =>
    aiCardKeepValue(player, b, state) - aiCardKeepValue(player, a, state)
    || String(a.id).localeCompare(String(b.id)))[0] || null;
}
