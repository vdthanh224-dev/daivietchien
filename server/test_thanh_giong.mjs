import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handleRespondAction,
  handleUseSkill,
  getHandLimit,
  applyDamageToPlayer,
  sanitizeGameStateForClient,
} from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES, CARD_SUBTYPES } from './functions/game-engine/src/deck.js';
import { HEROES, heroHasSkill } from './functions/game-engine/src/heroes.js';

const origRandom = Math.random;
Math.random = () => 0.99;

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}]: ${name}`);
}

function make4(ids = ['HERO_106', 'HERO_105', 'HERO_107', 'HERO_108'], aiFlags = [false, false, false, false]) {
  return ids.map((heroId, i) => ({
    seat: i + 1,
    userId: `u_${i + 1}`,
    heroId,
    isAI: aiFlags[i],
  }));
}

function card(id, name, subType, category, suit = 'Đen', rank = 5) {
  return { id, name, subType, category, suit, rank, range: 1, distMod: 0 };
}

try {
  // 1. Metadata & traits (+1 start hand, +1 hand limit)
  test('Thanh Giong metadata, starting hand +1, hand limit +1', () => {
    const s = initGame('tg_trait', make4(), '2v2');
    const tg = s.players[0]; // seat 1
    assert.equal(heroHasSkill(tg, 'NGUA_SAT'), true);
    assert.equal(heroHasSkill(tg, 'TRE_NGA'), true);
    assert.ok(HEROES.HERO_106.skills.includes('NGUA_SAT') && HEROES.HERO_106.skills.includes('TRE_NGA'));
    assert.equal(tg.hand.length, 6, 'Seat 1 starts with 5 (4+1 trait) + 1 turn-1 draw = 6');
    const s2 = initGame('tg_s2', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    assert.equal(s2.players[1].hand.length, 5, 'Seat 2 starts with 4+1 = 5');
    tg.hp = 250;
    assert.equal(getHandLimit(tg), 4, '1 + floor(250/100) + 1 = 4');
  });

  // 2. Ngựa Sắt converts Black card -> Trảm Hỏa, rejects Red card
  test('Ngua Sat converts Black card into Fire Slash and rejects non-Black cards', () => {
    const s = initGame('tg_ns', make4(), '2v2');
    const tg = s.players[0];
    const p2 = s.players[1]; // enemy
    tg.hand = [
      card('c_red', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 5),
      card('c_blk', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đen', 6),
    ];
    p2.hand = [];
    s.phase = 'PLAY'; s.turnSeat = 1;
    const bad = handleUseSkill(s, 1, 'Ngựa Sắt', 2, 'c_red');
    assert.ok(bad.error, 'Non-Black card must be rejected');
    const good = handleUseSkill(s, 1, 'Ngựa Sắt', 2, 'c_blk');
    assert.equal(good.success, true);
    assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
    assert.equal(s.activeCard.damageElement, 'FIRE');
  });

  // 3. Fire Slash hit bonus +200, heal +160, draw +1, +1 Phù Đổng mark, capped 3/round
  test('Ngua Sat Fire Slash hit grants +200 dmg, +160 heal, +1 draw, +1 mark, capped 3/round', () => {
    const s = initGame('tg_hit', make4(['HERO_106', 'HERO_108', 'HERO_107', 'HERO_105']), '2v2');
    const tg = s.players[0]; // vo 99, maxHp 384
    const foe = s.players[1]; // Mai An Tiêm, tri 80
    tg.hp = 100;
    tg.hand = [];
    s.phase = 'PLAY'; s.turnSeat = 1;
    for (let i = 1; i <= 4; i++) {
      foe.hp = 500;
      const beforeFoe = foe.hp;
      const beforeHand = tg.hand.length;
      const beforeHp = tg.hp;
      applyDamageToPlayer(s, 2, 1, 'Trảm - Hỏa', 'FIRE', true, { attackerSeat: 1 });
      if (i <= 3) {
        const expected = Math.max(10, Math.floor((2.5 * tg.voLuc + 200) * 100 / (100 + foe.triLuc)));
        assert.equal(foe.hp, beforeFoe - expected, `Hit ${i} must include +200 before Trí`);
        assert.equal(tg.hand.length, beforeHand + 1, `Hit ${i} must draw 1`);
        assert.equal(tg.tgPhuDongMarks, i);
        if (i === 1) assert.equal(tg.hp, beforeHp + 160, 'Hit 1 must heal +160');
      } else {
        const expected = Math.max(10, Math.floor((2.5 * tg.voLuc) * 100 / (100 + foe.triLuc)));
        assert.equal(foe.hp, beforeFoe - expected, 'Hit 4 in same round must NOT gain +200');
        assert.equal(tg.tgPhuDongMarks, 3, 'Hit 4 in same round must NOT add mark');
      }
    }
  });

  // 4. Fire immunity (Sơn Tinh Tản Viên) blocks Ngua Sat trigger
  test('Fire Slash against Son Tinh (Tan Vien) deals 0 and grants NO Phu Dong mark', () => {
    const s = initGame('tg_st', make4(['HERO_106', 'HERO_104', 'HERO_107', 'HERO_105']), '2v2');
    const tg = s.players[0];
    tg.tgPhuDongMarks = 0; tg.hp = 200;
    const res = applyDamageToPlayer(s, 2, 1, 'Trảm - Hỏa', 'FIRE', true, { attackerSeat: 1 });
    assert.equal(res.finalDamage, 0);
    assert.equal(tg.tgPhuDongMarks, 0);
    assert.equal(tg.hp, 200);
  });

  // 5. Tre Nga: only when NO Slash in hand, 1/turn, NO -20 self HP loss
  test('Tre Nga converts any card into normal Slash when no Slash in hand, 1/turn, no HP cost', () => {
    const s = initGame('tg_tn', make4(), '2v2');
    const tg = s.players[0];
    const hp0 = tg.hp;
    tg.hand = [
      card('sl_1', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, 'Đen', 5),
      card('bc_1', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 5),
    ];
    s.phase = 'PLAY'; s.turnSeat = 1;
    assert.ok(handleUseSkill(s, 1, 'Tre Ngà', 2, 'bc_1').error, 'Must reject while holding a Slash');
    tg.hand = [
      card('bc_1', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 5),
      card('bc_2', 'Bánh Chưng', CARD_SUBTYPES.PEACH, CARD_CATEGORIES.BASIC, 'Đỏ', 6),
    ];
    const ok1 = handleUseSkill(s, 1, 'Tre Ngà', 2, 'bc_1');
    assert.equal(ok1.success, true);
    assert.equal(tg.hp, hp0, 'V11 Tre Ngà must NOT cost 20 HP');
    assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
    s.phase = 'PLAY';
    assert.ok(handleUseSkill(s, 1, 'Tre Ngà', 2, 'bc_2').error, 'Tre Ngà must be 1/turn');
  });

  // 6. Phu Dong Awaken at 9 marks in 2v2: ally draws 5 & heals 300, enemies take 260 Fire, TG leaves board & match continues
  test('Phu Dong Awaken at 9 marks buffs ally (+5 draw, +300 heal), hits enemies (260 Fire), TG leaves & match continues', () => {
    const s = initGame('tg_awk', make4(['HERO_106', 'HERO_108', 'HERO_107', 'HERO_105']), '2v2');
    const tg = s.players[0];    // Team A seat 1
    const ally4 = s.players[3]; // Team A seat 4 (Thủy Tinh, immune to Fire)
    const foe2 = s.players[1];  // Team B seat 2 (Mai An Tiêm)
    const foe3 = s.players[2];  // Team B seat 3 (Chử Đồng Tử)
    tg.tgPhuDongMarks = 8;
    ally4.hp = 100; ally4.hand = [];
    foe2.hp = 480; foe3.hp = 480;
    s.phase = 'PLAY'; s.turnSeat = 1;
    applyDamageToPlayer(s, 2, 1, 'Trảm - Hỏa', 'FIRE', true, { attackerSeat: 1 });
    assert.equal(tg.tgAwakened, true);
    assert.equal(tg.tgAscended, true);
    assert.equal(tg.isAlive, false);
    assert.equal(tg.hp, 0);
    assert.equal(ally4.hp, 400, 'Ally must heal +300 HP');
    assert.equal(ally4.hand.length, 5, 'Ally must draw 5 cards');
    assert.ok(foe2.hp < 480 - 150 && foe3.hp < 480, 'Enemies must take 260 normal Fire damage');
    assert.notEqual(s.status, 'FINISHED', 'Remaining teammates must keep playing!');
    assert.equal(s.turnSeat, 2, 'Turn must advance off ascended Thánh Gióng');
  });

  // 7. Hydration & client sanitize
  test('Thanh Giong state persists through hydrateGameState and sanitizeGameStateForClient', () => {
    const s = initGame('tg_ser', make4(), '2v2');
    s.players[0].tgPhuDongMarks = 4;
    s.players[0].tgNguaSatHitRound = 2;
    s.players[0].tgNguaSatHitsThisRound = 2;
    const h = hydrateGameState(JSON.parse(JSON.stringify(s)), 'tg_ser');
    assert.equal(h.players[0].tgPhuDongMarks, 4);
    assert.equal(h.players[0].tgNguaSatHitsThisRound, 2);
    const snap = sanitizeGameStateForClient(h, 1);
    assert.equal(snap.players[0].tgPhuDongMarks, 4);
    assert.equal(snap.players[0].tgNguaSatHitsThisRound, 2);
  });

  console.log(`\nALL_THANH_GIONG_TESTS_PASS (${passed}/${passed})`);
} finally {
  Math.random = origRandom;
}
