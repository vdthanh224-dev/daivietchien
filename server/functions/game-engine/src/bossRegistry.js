import { isSlash, CARD_SUBTYPES as S } from "./deck.js";

export const BOSSES = {
  TO_DINH: { name: "Tô Định", hp: 16 }, O_MA_NHI: { name: "Ô Mã Nhi", hp: 18 }, THOAT_HOAN: { name: "Thoát Hoan", hp: 20 }
};
export const GUILD_BOSSES = {
  HO_YEU:{name:"Hổ Yêu",hp:12,tier:1,rage:4}, GIAO_LONG:{name:"Giao Long",hp:14,tier:2,rage:5},
  KY_LAN:{name:"Kỳ Lân",hp:16,tier:3,rage:6}, PHUNG_HOANG:{name:"Phụng Hoàng",hp:18,tier:4,rage:7},
  LONG_VUONG:{name:"Long Vương",hp:20,tier:5,rage:8}
};
export const ALL_BOSSES = {...BOSSES,...GUILD_BOSSES};
export const RELICS = { armor:0, herb:0, arrow:100, book:200, seal:300, drum:400 };
export function activeBoss(now = Date.now()) {
  const weeks = Math.floor((now - Date.UTC(2026,11,6,17)) / 604800000);
  return Object.keys(BOSSES)[((weeks % 3) + 3) % 3];
}
export function selectRelics(input, points = 0) {
  return [...new Set(Array.isArray(input) ? input : [])].filter(id => typeof id === "string" && Object.hasOwn(RELICS,id) && RELICS[id] <= points).slice(0,2);
}
export function bossPhaseTwo(state) {
  const boss = state.players.find(p => p.seat === 4);
  return !!state.bossId && boss?.hp > 0 && boss.hp * 2 <= boss.maxHp;
}
export function bossSlash(state, card, seat) {
  return state.bossId === "O_MA_NHI" && seat === 4 && isSlash(card)
    ? {...card, subType:S.ATTACK_WATER, element:"WATER", name:"Trảm Thủy"} : card;
}
