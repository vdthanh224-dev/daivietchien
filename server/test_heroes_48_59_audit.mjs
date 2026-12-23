import assert from 'node:assert/strict';
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill, sanitizeGameStateForClient, applyDamageToPlayer } from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';

const card = (id, subType = S.ATTACK_NORMAL, category = C.BASIC, name = 'Trảm') => ({ id, subType, category, name, suit: 'Heart', rank: 5 });
function game(hero = 'SOLDIER', targetHero = 'SOLDIER') {
  const state = initGame('audit48_59', [hero, targetHero, 'SOLDIER', 'SOLDIER'].map((heroId, index) => ({ seat: index + 1, team: index % 2 + 1, heroId })));
  for (const p of state.players) Object.assign(p, { hand: [], equipments: [], judgements: [], usedSkills: {}, hp: p.maxHp });
  Object.assign(state, { phase: 'PLAY', turnSeat: 1, activeCard: null, slashesUsedThisTurn: 0, _deck: [], _discard: [] });
  return state;
}
let failures = 0;
function check(name, fn) {
  try { fn(); console.log(`PASS ${name}`); }
  catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
}
function play(state, seat, id, target, payload = {}) {
  assert.equal(handlePlayCard(state, seat, id, target, payload).success, true);
}
function decline(state, seat) { assert.equal(handleRespondAction(state, seat, false, null).success, true); }
function chuyenChe(targetHero = 'SOLDIER') {
  const s = game('HERO_49', targetHero);
  s.players[0].hand = [card('cost', S.DODGE)];
  s.players[1].equipments = [card('weapon', S.WEAPON, C.EQUIPMENT, 'Trường Thương'), card('robe', S.ARMOR, C.EQUIPMENT, 'Áo Bào Hoàng Tộc')];
  s.players[1].aoBaoCharges = 2;
  assert.equal(handleUseSkill(s, 1, 'Chuyên Chế', 2, 'cost', { targetEquipId: 'weapon' }).success, true);
  return s;
}

check('Diên Hồng is spent by a dodged Slash', () => {
  const s = game(); const [p, t] = s.players;
  p.dienHongBuff = 1; p.hand = [card('first'), card('second')]; t.hand = [card('dodge', S.DODGE)];
  play(s, 1, 'first', 2);
  assert.equal(handleRespondAction(s, 2, true, 'dodge').success, true);
  assert.equal(p.dienHongBuff, 0);
  s.slashesUsedThisTurn = 0;
  play(s, 1, 'second', 2); decline(s, 2);
  assert.equal(t.hp, t.maxHp - 1);
});
check('Diên Hồng is spent by an armor-blocked Slash', () => {
  const s = game(); const [p, t] = s.players;
  p.dienHongBuff = 1; p.hand = [card('slash')];
  t.equipments = [card('armor', S.ARMOR, C.EQUIPMENT, 'Giáp Đồng Sơn Vi')];
  play(s, 1, 'slash', 2);
  assert.equal(s.phase, 'PLAY'); assert.equal(t.hp, t.maxHp); assert.equal(p.dienHongBuff, 0);
});
check('Diên Hồng buffs both targets of one Vạn Kiếp Slash', () => {
  const s = game('HERO_53'); const p = s.players[0];
  p.dienHongBuff = 1; p.hand = [card('slash')]; p.equipments = [{ ...card('weapon', S.WEAPON, C.EQUIPMENT, 'Trường Thương'), range: 3 }];
  play(s, 1, 'slash', 2, { vanKiepTargetSeat: 4 });
  decline(s, 2); decline(s, 4);
  assert.equal(s.players[1].hp, s.players[1].maxHp - 2);
  assert.equal(s.players[3].hp, s.players[3].maxHp - 2);
  assert.equal(p.dienHongBuff, 0);
});
check('Diên Hồng is preserved for the second target when first has armor', () => {
  const s = game('HERO_53'); const p = s.players[0];
  p.dienHongBuff = 2; p.hand = [card('slash')]; p.equipments = [{ ...card('weapon', S.WEAPON, C.EQUIPMENT, 'Trường Thương'), range: 3 }];
  s.players[1].equipments = [card('armor', S.ARMOR, C.EQUIPMENT, 'Giáp Đồng Sơn Vi')];
  play(s, 1, 'slash', 2, { vanKiepTargetSeat: 4 }); decline(s, 4);
  assert.equal(s.players[1].hp, s.players[1].maxHp);
  assert.equal(s.players[3].hp, s.players[3].maxHp - 3);
  assert.equal(p.dienHongBuff, 0);
});
check('Diên Hồng buff is included in the network snapshot', () => {
  const s = game(); s.players[0].dienHongBuff = 2;
  assert.equal(sanitizeGameStateForClient(s, 2).players[0].dienHongBuff, 2);
});
check('Chuyên Chế loses HP through Áo Bào without damage credit', () => {
  const s = chuyenChe(); const t = s.players[1];
  decline(s, 2);
  assert.equal(t.hp, t.maxHp - 1); assert.equal(t.aoBaoCharges, 2);
  assert.equal(Boolean(t.damageReceivedThisTurn), false); assert.equal(Boolean(s.turnDamageDealt), false);
  assert.equal(s.phase, 'PLAY'); assert.equal(s.chuyenCheSourceSeat, null);
});
check('Chuyên Chế preserves Hồi Hồ and does not activate Động Phục', () => {
  const s = chuyenChe('HERO_45'); const t = s.players[1];
  t.skills = [...t.skills, 'HOI_HO']; t.hoiHoShieldActive = true;
  s._deck = [card('draw1'), card('draw2')];
  decline(s, 2);
  assert.equal(t.hp, t.maxHp - 1); assert.equal(t.hoiHoShieldActive, true); assert.equal(t.hand.length, 0);
});
check('Chuyên Chế activates Ấp Phụ for HP lost through another player', () => {
  const s = chuyenChe('HERO_50'); const t = s.players[1];
  s._deck = [card('draw', S.DODGE)]; s._discard.push(card('recovered'));
  decline(s, 2);
  assert.equal(t.hp, t.maxHp - 1); assert.deepEqual(t.hand.map(c => c.id).sort(), ['draw', 'recovered']);
});
check('Chuyên Chế queues Cột Kinh on HP loss', () => {
  const s = chuyenChe('HERO_31'); decline(s, 2);
  assert.equal(s.players[1].hp, s.players[1].maxHp - 1); assert.equal(s.phase, 'AWAIT_COT_KINH_TARGET');
});
check('Chuyên Chế enters rescue and returns to play after healing', () => {
  const s = chuyenChe(); s.players[1].hp = 1; s.players[0].hand = [card('peach', S.PEACH, C.BASIC, 'Bánh Chưng')];
  decline(s, 2); assert.equal(s.phase, 'AWAIT_NEAR_DEATH');
  assert.equal(handleRespondAction(s, s.waitingTargetSeat, true, 'peach').success, true);
  assert.equal(s.players[1].hp, 1); assert.equal(s.phase, 'PLAY');
});
check('Chuyên Chế permits an elemental Slash response without HP loss', () => {
  const s = chuyenChe(); const t = s.players[1]; t.hand = [card('fire', S.ATTACK_FIRE)];
  assert.equal(handleRespondAction(s, 2, true, 'fire').success, true);
  assert.equal(t.hp, t.maxHp); assert.equal(t.aoBaoCharges, 2); assert.equal(s.phase, 'PLAY');
});
check('Chuyên Chế rejects a stale equipment selection without spending its cost', () => {
  const s = game('HERO_49'); const [p, t] = s.players;
  p.hand = [card('cost')]; t.equipments = [card('weapon', S.WEAPON, C.EQUIPMENT, 'Trường Thương')];
  assert.ok(handleUseSkill(s, 1, 'Chuyên Chế', 2, 'cost', { targetEquipId: 'missing' }).error);
  assert.deepEqual(p.hand.map(c => c.id), ['cost']); assert.deepEqual(t.equipments.map(c => c.id), ['weapon']);
  assert.equal(s.phase, 'PLAY');
});
check('Đoạt Quyền equips a stolen Áo Bào with full charges', () => {
  const s = game('HERO_49'); const [p, t] = s.players;
  p.aoBaoCharges = 0; t.hp = 1;
  t.equipments = [card('robe', S.ARMOR, C.EQUIPMENT, 'Áo Bào Hoàng Tộc')]; t.aoBaoCharges = 0;
  applyDamageToPlayer(s, 2, 1, 'lethal', 'NORMAL', false, { attackerSeat: 1, ignoreArmor: true });
  for (let i = 0; s.phase === 'AWAIT_NEAR_DEATH' && i < 10; i++) decline(s, s.waitingTargetSeat);
  assert.equal(t.isAlive, false); assert.equal(p.equipments[0].id, 'robe'); assert.equal(p.aoBaoCharges, 2);
});
assert.equal(failures, 0, `${failures} hero48–59 audit checks failed`);
