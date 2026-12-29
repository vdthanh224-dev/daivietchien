import { isSlash, CARD_SUBTYPES as S } from "./deck.js";

// Registry boss V2 một nguồn: máu lớn, bộ 4 Võ/Trí/Chính/Thống, lính = Thống.
export const BOSSES = {
  TO_DINH: { name: "Tô Định", hp: 1800, vo: 78, tri: 60, chinh: 55, thong: 70 },
  O_MA_NHI: { name: "Ô Mã Nhi", hp: 2100, vo: 84, tri: 65, chinh: 50, thong: 80 },
  THOAT_HOAN: { name: "Thoát Hoan", hp: 2400, vo: 90, tri: 70, chinh: 65, thong: 90 }
};
export const GUILD_BOSSES = {
  HO_YEU:{name:"Hổ Yêu",hp:700,vo:65,tri:50,chinh:40,thong:40,tier:1,rage:280},
  GIAO_LONG:{name:"Giao Long",hp:900,vo:70,tri:55,chinh:45,thong:50,tier:2,rage:350},
  KY_LAN:{name:"Kỳ Lân",hp:1100,vo:75,tri:60,chinh:55,thong:60,tier:3,rage:420},
  PHUNG_HOANG:{name:"Phụng Hoàng",hp:1300,vo:80,tri:65,chinh:60,thong:70,tier:4,rage:490},
  LONG_VUONG:{name:"Long Vương",hp:1500,vo:85,tri:70,chinh:65,thong:80,tier:5,rage:560}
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
