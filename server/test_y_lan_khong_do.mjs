// Hồi quy 2027-01-02: Lạc Long Quân Trảm NPC Ỷ Lan, trận kẹt AWAIT_SLASH_DEFENSE.
// Gốc: applyDamageToPlayerWithSkills dùng `isV11` (dòng Hồ Tinh +5) trước khi
// `const isV11` được khai báo -> ReferenceError (TDZ) mỗi khi Trảm trúng thật
// trong bigStats; room loop nuốt lỗi, tick lặp vô hạn, client đứng ở Đỡ 0s.
import { initGame, handlePlayCard, tickGameState, hydrateGameState } from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES, CARD_SUBTYPES } from './functions/game-engine/src/deck.js';

const card = (id, name, subType, category, suit = 'Đen', rank = 5) =>
  ({ id, name, subType, category, suit, rank, range: 1, distMod: 0 });
let passed = 0, failed = 0;
const check = (name, cond, extra = '') => {
  if (cond) { passed++; console.log('PASS', name); }
  else { failed++; console.log('FAIL', name, extra); }
};

function makeSlashState({ yLanHand, yLanIsAI = true, mutate = null } = {}) {
  const players = [
    { seat: 1, userId: 'human_1', userName: 'Thành Hydro', heroId: 'HERO_101', teamId: 'A', isAlly: true, isAI: false, actor_kind: 'human' },
    { seat: 2, userId: 'bot_npc_1', userName: 'NPC · Liễu Phong Trần', heroId: 'HERO_43', teamId: 'B', isAlly: false, isAI: yLanIsAI, actor_kind: 'npc' },
    { seat: 3, userId: 'bot_npc_2', userName: 'NPC · Dương Kim Chung', heroId: 'HERO_76', teamId: 'B', isAlly: false, isAI: true, actor_kind: 'npc' },
    { seat: 4, userId: 'bot_npc_3', userName: 'NPC · Bạch Ngọc Trâm', heroId: 'HERO_47', teamId: 'A', isAlly: true, isAI: true, actor_kind: 'npc' },
  ];
  const s = initGame('y_lan_khong_do', players, '2v2');
  s.phase = 'PLAY'; s.turnSeat = 1; s.roundNumber = 1; s.slashesUsedThisTurn = 0;
  const slash = card('slash_diamond_2', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, 'Đỏ', 2);
  s.players[0].hand = [slash];
  s.players[0].hp = 491;
  s.players[1].hand = yLanHand;
  s.players[1].equipments = [];
  if (mutate) mutate(s);
  const r = handlePlayCard(s, 1, slash.id, 2);
  if (r?.error) throw new Error('handlePlayCard: ' + r.error);
  return s;
}
const tickAfter = (s, ageMs) => { s.timerStartAt = Date.now() - ageMs; return tickGameState(s, [1]); };
const dodgeHand = () => [card('dodge_1', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 7)];
const noDodgeHand = () => [card('x1', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, 'Đen', 6)];

// 1) Ỷ Lan có Đỡ: NPC tự Đỡ sau ~2,5s, không mất máu.
{
  const s = makeSlashState({ yLanHand: dodgeHand() });
  check('1a vào pha chờ Đỡ', s.phase === 'AWAIT_SLASH_DEFENSE' && s.waitingTargetSeat === 2);
  tickAfter(s, 3000);
  check('1b NPC Đỡ, về PLAY', s.phase === 'PLAY' && s.waitingTargetSeat === 0 && s.players[1].hp === 504,
    `phase=${s.phase} hp=${s.players[1].hp}`);
}
// 2) Ỷ Lan không có Đỡ: Trảm trúng thật — ca kẹt gốc. 2,5×88=220, Trí 90 -> 115.
{
  const s = makeSlashState({ yLanHand: noDodgeHand() });
  let threw = null;
  try { tickAfter(s, 3000); } catch (e) { threw = e; }
  check('2a tick không throw', !threw, threw?.stack || '');
  check('2b Ỷ Lan chịu 115, về PLAY', s.phase === 'PLAY' && s.waitingTargetSeat === 0 && s.players[1].hp === 389,
    `phase=${s.phase} hp=${s.players[1].hp}`);
}
// 3) Hồ Tinh (+5 ST Trảm, nhánh isV11): (220+5)×100/190 = 118.
{
  const s = makeSlashState({ yLanHand: noDodgeHand(), mutate: (st) => { st.players[1].yeuTinhType = 'HO'; } });
  tickAfter(s, 3000);
  check('3 Hồ Tinh chịu 118', s.phase === 'PLAY' && s.players[1].hp === 386,
    `phase=${s.phase} hp=${s.players[1].hp}`);
}
// 4) Thoát/vào lại: hydrate state đang chờ Đỡ (không Đỡ) rồi tick vẫn thoát kẹt.
{
  const s = makeSlashState({ yLanHand: noDodgeHand() });
  const h = hydrateGameState(JSON.parse(JSON.stringify(s)));
  tickAfter(h, 3000);
  check('4 hydrate + tick thoát kẹt', h.phase === 'PLAY' && h.players[1].hp === 389,
    `phase=${h.phase} hp=${h.players[1].hp}`);
}
// 5) Người thật hết 40s không Đỡ: timeout tự xử lý, không treo.
{
  const s = makeSlashState({ yLanHand: noDodgeHand(), yLanIsAI: false });
  tickAfter(s, 45000);
  check('5 timeout 40s thoát kẹt', s.phase === 'PLAY' && s.players[1].hp === 389,
    `phase=${s.phase} hp=${s.players[1].hp}`);
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
