import { createDeck, CARD_SUBTYPES as S } from "./deck.js";

export const WEEKLY_MUTATORS = Object.freeze({
  VAN_TIEN: { name: "Vạn Tiễn Tề Phát", desc: "Rút 3 lá mỗi lượt (lượt đầu 2 lá). Tối đa 2 Trảm/lượt từ lượt 2 (lượt đầu 1 Trảm). Bộ bài thêm 3 Mưa Tên Liên Châu." },
  MUA_CAM_NANG: { name: "Mưu Lược Kỳ Môn", desc: "Gấp đôi Dụng Binh, Vườn Không, Thủy Triều Rút, Xích và Mượn Gươm. Giữ nguyên số lá." },
  HUYET_CHIEN: { name: "Huyết Chiến 3 Phút", desc: "Giảm 1 máu và máu tối đa. Khởi đầu thêm 1 Trảm Hỏa và 1 Miếng Trầu." },
  LIEN_HOAN_NGU_HANH: { name: "Thủy Hỏa Liên Hoàn", desc: "Đầu lượt xích 2 người ngẫu nhiên. Trảm thường hóa Thủy ở ghế lẻ, Hỏa ở ghế chẵn." },
  KHO_BAU_HOANG_THANH: { name: "Kho Báu Trang Bị", desc: "Giảm 1 máu tối đa. Khởi đầu mang sẵn 1 Vũ khí và 1 Giáp hoặc Ngựa." },
});

export function getActiveWeeklyMutator(nowMs = Date.now()) {
  const date = new Date(nowMs + 7 * 3600000);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return Object.keys(WEEKLY_MUTATORS)[(week - 1) % 5];
}

export function createBrawlDeck(mutatorId, size = 80) {
  const deck = createDeck(size);
  if (mutatorId === "VAN_TIEN") {
    const arrowRain = deck.find(c => c.category === 2 && c.subType === S.ARROW_RAIN);
    if (arrowRain) {
      for (const [i, color] of ["Black", "Yellow", "White"].entries()) {
        const index = deck.findIndex(c => c.category === 0 && c.subType === S.ATTACK_NORMAL);
        if (index < 0) break;
        deck[index] = { ...arrowRain, suit: color, id: `${arrowRain.id}:vt${i + 1}` };
      }
    }
    return deck;
  }
  if (mutatorId !== "MUA_CAM_NANG") return deck;
  // Match the current card catalog by subtype, including renamed water cards.
  const boosted = new Set([S.EX_NIHILO, S.DISMANTLE, S.THUY_TRIEU_RUT, S.IRON_CHAIN, S.MUON_GUOM_DIET_DICH]);
  const copies = deck.filter(c => c.category === 2 && boosted.has(c.subType));
  for (const card of copies) {
    const index = deck.findIndex(c => c.category === 0 && c.subType === S.ATTACK_NORMAL);
    if (index < 0) break;
    deck[index] = { ...card, id: card.id + ":weekly" };
  }
  return deck;
}

export function prepareBrawlPlayers(state) {
  const take = predicate => {
    const index = state._deck.findIndex(predicate);
    return index < 0 ? null : state._deck.splice(index, 1)[0];
  };
  for (const p of state.players) {
    if (state.mutatorId === "HUYET_CHIEN") {
      p.maxHp = Math.max(1, p.maxHp - 1);
      p.hp = Math.max(1, p.hp - 1);
      p.startingHp = Math.max(1, p.startingHp - 1);
      for (const type of [S.ATTACK_FIRE, S.WINE]) {
        const card = take(c => c.subType === type);
        if (card) p.hand.push(card);
      }
    } else if (state.mutatorId === "KHO_BAU_HOANG_THANH") {
      p.maxHp = Math.max(1, p.maxHp - 1);
      for (const types of [[S.WEAPON], [S.ARMOR, S.OFFENSIVE_HORSE, S.DEFENSIVE_HORSE]]) {
        const choices = state._deck.filter(c => c.category === 1 && types.includes(c.subType));
        const chosen = choices[Math.floor(Math.random() * choices.length)];
        const card = chosen && take(c => c.id === chosen.id);
        if (card) p.equipments.push(card);
      }
    }
    p.hp = Math.min(p.hp, p.maxHp);
    p.startingHp = Math.min(p.startingHp, p.maxHp);
  }
  state.deckCount = state._deck.length;
}

export function beginBrawlTurn(state) {
  if (state.mutatorId !== "LIEN_HOAN_NGU_HANH") return;
  // The mutator defines two fresh chained players at the start of every turn.
  // Clear the previous turn's marks first so chains cannot accumulate across
  // turns when nobody triggers elemental damage.
  for (const player of state.players) player.isChained = false;
  const living = state.players.filter(p => p.isAlive !== false && p.hp > 0);
  for (let i = 0; i < Math.min(2, living.length); i++) {
    const index = i + Math.floor(Math.random() * (living.length - i));
    [living[i], living[index]] = [living[index], living[i]];
    living[i].isChained = true;
  }
}

export function brawlSlash(state, card, seat) {
  if (state.mutatorId !== "LIEN_HOAN_NGU_HANH" || card.category !== 0 || card.subType !== S.ATTACK_NORMAL) return card;
  return { ...card, name: seat % 2 ? "Trảm Thủy" : "Trảm Hỏa", subType: seat % 2 ? S.ATTACK_WATER : S.ATTACK_FIRE, element: seat % 2 ? "WATER" : "FIRE" };
}

