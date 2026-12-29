import assert from 'node:assert/strict';
import { initGame, handleAIStep, handleUseSkill, applyDamageToPlayer, handlePlayCard } from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';
import { HEROES } from './functions/game-engine/src/heroes.js';
import { AI_SKILL_IDS } from './ai_skill_ids.js';
import { ENGINE_SKILL_IDS } from './engine_skill_ids.js';

const TARGETS = [1,3,4,10,18,19,40,43,42,33,45,48,52,54,56,58,59,60,61,68,69,86,88,89,90];
const card = (id, subType, category = C.BASIC, suit = 'Đen', extra = {}) =>
  ({ id, name: id, subType, category, suit, rank: 9, ...extra });
function board(hero = 2, mode = '2v2', heroes = null) {
  const size = mode === 'dynasty_5' ? 5 : 4;
  const state = initGame('quan-su-25', Array.from({ length: size }, (_, i) => ({
    seat: i + 1,
    heroId: `HERO_${heroes ? heroes[i] : (i === 0 ? hero : 2)}`,
    isAI: i === 0,
    ...(mode === 'dynasty_5' ? { role: ['KING', 'LOYALIST', 'REBEL', 'REBEL', 'SPY'][i] } : {}),
  })), mode);
  for (const p of state.players) {
    p.hand = []; p.equipments = []; p.judgements = []; p.usedSkills = {};
    p.hp = p.maxHp; p.isAlive = true;
  }
  state.turnSeat = 1; state.phase = 'PLAY'; state.waitingTargetSeat = 0;
  state.activeCard = null; state.slashesUsedThisTurn = 0; state.actionHistory = [];
  state._discard = [];
  state._deck = Array.from({ length: 80 }, (_, i) => card(`draw-${i}`, S.DODGE));
  return state;
}
const ok = (r) => assert.equal(r?.success, true, r?.error);

// 1. Cả 25 tướng đủ 2 skill, mọi skill có AI + engine thật đã đăng ký.
for (const h of TARGETS) {
  const hero = HEROES[`HERO_${h}`];
  assert(hero, `HERO_${h}`);
  assert(hero.skills.length >= 2, `${hero.name} thiếu skill thứ hai: ${hero.skills}`); // Cao Lỗ chờ gán LIEN_CHAU sau Hồng Bàng
  for (const sk of hero.skills) {
    assert(AI_SKILL_IDS.has(sk), `${hero.name} skill ${sk} thiếu AI id`);
    assert(ENGINE_SKILL_IDS.has(sk), `${hero.name} skill ${sk} thiếu engine id`);
  }
}
assert.deepEqual(HEROES.HERO_1.skills, ['CHE_NO', 'LIEN_CHAU']);

// 2. Cao Lỗ Liên Châu: AI có Nỏ Thần + Trảm + lá spare giữ Bánh Chưng,
//    Trảm hai địch trong tầm, cost là lá spare không phải bài cứu.
{
  const state = board(1, 'dynasty_5', [1, 2, 2, 2, 2]); // Nỏ Thần tầm 1: hai mục tiêu kề hai bên
  const ai = state.players[0];
  ai.equipments = [card('no-than', S.WEAPON, C.EQUIPMENT, 'Đen', { name: 'Nỏ Thần Kim Quy', range: 3 })];
  ai.hand = [card('slash', S.ATTACK_NORMAL), card('peach', S.PEACH, C.BASIC, 'Đỏ'),
    card('spare', S.WINE, C.BASIC, 'Xanh Dương')];
  state.players[1].hp = 200; state.players[4].hp = 200;
  ok(handleAIStep(state, 1));
  const hist = state.actionHistory.map((a) => a.type);
  assert(hist.includes('LIEN_CHAU_TRIGGERED'), `AI Cao Lỗ phải dùng Liên Châu, log=${hist}`);
  assert(ai.hand.some((c) => c.id === 'peach'), 'Liên Châu không được trả Bánh Chưng cứu');
  assert(!ai.hand.some((c) => c.id === 'spare'), 'Liên Châu trả lá spare');
}

// 3. Liều Thân không nhân thang lần nữa: đồng minh 50 máu nhận 100 chí tử,
//    Lê Lai 500 máu chỉ mất đúng 100 (trước sửa xuống -5600).
{
  const state = board(88, '2v2', [88, 2, 2, 2]);
  const lai = state.players[0]; const ally = state.players[3];
  lai.hp = 500; lai.maxHp = 500; ally.hp = 50; ally.maxHp = 500;
  applyDamageToPlayer(state, ally.seat, 100, 'test', 'NORMAL', false,
    { attackerSeat: 2, bigScaled: true, skipTriReduction: true });
  assert.equal(ally.hp, 50, 'Liều Thân chắn toàn bộ cho đồng minh');
  assert.equal(lai.hp, 400, `Lê Lai mất đúng 100, thực tế hp=${lai.hp}`);
  assert.equal(lai.chua35?.lieuThanForSeat || 0, 0, 'Sống sót thì xóa dấu Liều Thân');
}

// 4. Phá Trận gây đúng 1 đơn vị lớn (70), không phải Trảm đầy đủ.
{
  const state = board(59, '2v2', [59, 2, 2, 2]);
  const ai = state.players[0]; const foe = state.players[1];
  foe.hp = 140; foe.maxHp = 500; foe.hand = [card('dodge', S.DODGE)];
  ai.hand = [card('slash', S.ATTACK_NORMAL), card('spare', S.WINE, C.BASIC, 'Xanh Dương'),
    card('spare2', S.WINE, C.BASIC, 'Cam')];
  ok(handlePlayCard(state, 1, 'slash', 2));
  // Đỡ đòn
  const { handleRespondAction } = await import('./functions/game-engine/src/gameEngine.js');
  ok(handleRespondAction(state, 2, true, 'dodge'));
  assert.equal(foe.hp, 70, `Phá Trận gây 70 sau Đỡ, thực tế hp=${foe.hp}`);
}

// 5. Lặn Nước: Trảm từ xa không mở prompt Đỡ, Yết Kiêu không phí Đỡ.
{
  const state = board(2, '2v2', [2, 2, 60, 2]);
  const caster = state.players[0]; const yet = state.players[2];
  yet.hand = [card('dodge', S.DODGE)];
  caster.hand = [card('slash', S.ATTACK_NORMAL)];
  caster.equipments = [card('bow', S.WEAPON, C.EQUIPMENT, 'Đen', { name: 'Cung', range: 3 })];
  const hpBefore = yet.hp;
  ok(handlePlayCard(state, 1, 'slash', 3));
  assert.notEqual(state.phase, 'AWAIT_SLASH_DEFENSE', 'Lặn Nước không được prompt Đỡ');
  assert.equal(yet.hp, hpBefore, 'Lặn Nước hủy sát thương Trảm xa');
  assert(yet.hand.some((c) => c.id === 'dodge'), 'Yết Kiêu giữ Đỡ');
}

// 6. Vương Triều: người chơi tự chọn đất tự chủ / Quan cho bất kỳ người sống,
//    handler không validate vai ẩn (không thành máy dò vai).
{
  const state = board(18, 'dynasty_5', [18, 2, 2, 2, 2]);
  state.players[0].isAI = false;
  // ghế 3 là REBEL ẩn; Khúc Thừa Dụ (LOYALIST) tự chọn vẫn phải được.
  const r = handleUseSkill(state, 1, 'Tự Chủ', 3);
  ok(r);
  assert.equal(state.players[0].chua35?.tuChuSeat, 3);
}
{
  const state = board(48, 'dynasty_5', [48, 2, 2, 2, 2]);
  state.players[0].isAI = false;
  const r = handleUseSkill(state, 1, 'Khai Triều', 4, null, { seal: 'VAN' });
  ok(r);
  assert.equal(state.players[0].chua2?.quanVanSeat, 4);
}

// 7. Mở Đất cardId sai không lấy lá cuối tay; chưa đủ điều kiện thì lỗi rõ.
{
  const state = board(4, '2v2', [4, 2, 2, 2]);
  state.players[0].isAI = false;
  state.players[0].hand = [card('a', S.WINE), card('b', S.WINE)];
  const r = handleUseSkill(state, 1, 'Mở Đất', 0, 'khong-ton-tai');
  assert(r?.error, 'Mở Đất phải báo lỗi khi chưa đủ điều kiện/cardId sai');
  assert.equal(state.players[0].hand.length, 2, 'Không được lấy lá cuối tay khi cardId sai');
}

// 8. Cờ Lau: nhóm do chọn, đổi thế khóa 1 lần/lượt.
{
  const state = board(33, '2v2', [33, 2, 2, 2]);
  state.players[0].isAI = false;
  ok(handleUseSkill(state, 1, 'Cờ Lau', 0, null, { stance: 'CONG', seats: [1, 4] }));
  assert.deepEqual(state.players[0].chua1?.coLauSeats, [1, 4]);
  const again = handleUseSkill(state, 1, 'Cờ Lau', 0, null, { stance: 'THU' });
  assert(again?.error, 'Cờ Lau đổi thế lần hai trong lượt phải bị chặn');
}


// 9. Hoán vị vai ẩn Vương Triều: hành động công khai không đổi thì AI không đổi mục tiêu.
{
  const run = (roles) => {
    const state = board(2, 'dynasty_5', [2, 2, 2, 2, 2]);
    state.players.forEach((p, i) => { p.role = roles[i]; p.hp = 300; p.maxHp = 400; });
    const ai = state.players[2]; ai.isAI = true;
    ai.hand = [card('slash', S.ATTACK_NORMAL)];
    state.turnSeat = 3; state.phase = 'PLAY';
    handleAIStep(state, 3);
    return state.actionHistory.map((a) => `${a.type}:${a.targetSeat || 0}`).join('|');
  };
  const a = run(['KING', 'LOYALIST', 'REBEL', 'REBEL', 'SPY']);
  const b = run(['KING', 'SPY', 'REBEL', 'LOYALIST', 'REBEL']);
  assert.equal(a, b, `AI đổi hành vi khi hoán vị vai ẩn: ${a} vs ${b}`);
}

console.log('test_ai_quan_su_25: OK');
