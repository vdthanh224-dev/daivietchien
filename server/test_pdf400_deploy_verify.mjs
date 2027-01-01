import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
  handleEndTurn,
  getHandLimit,
  getDistance,
  applyDamageToPlayer,
  soldiersRemainingOf,
  soldiersTempOf,
  sanitizeGameStateForClient,
} from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES, CARD_SUBTYPES, createDeck104 } from './functions/game-engine/src/deck.js';
import { HEROES, heroHasSkill } from './functions/game-engine/src/heroes.js';
import { heroSkillTabsView } from './hero_catalog.js';

const origRandom = Math.random;
Math.random = () => 0.99; // keep Politics draw deterministic

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}]: ${name}`);
}

function make4(ids = ['HERO_101', 'HERO_102', 'HERO_103', 'HERO_104']) {
  return ids.map((heroId, i) => ({
    seat: i + 1,
    userId: `u_${i + 1}`,
    heroId,
    teamId: i < 2 ? 'A' : 'B',
    isAlly: i < 2,
    isAI: false,
  }));
}

function card(id, name, subType, category, suit = 'Đen', rank = 5) {
  return { id, name, subType, category, suit, rank, range: 1, distMod: 0 };
}

try {
  // 1. Deck 104 names & descriptions
  test('Deck 104 carries Giáp Đồng Sơn Ngự Chúng, Giáp Tây Sơn (<3), Áo Bào (100)', () => {
    const deck = createDeck104();
    assert.equal(deck.length, 104);
    const gd = deck.find((c) => c.id.includes('GiapDong'));
    const gts = deck.find((c) => c.id.includes('GiapTaySon'));
    const ab = deck.find((c) => c.id.includes('AoBao'));
    assert.equal(gd.name, 'Giáp Đồng Sơn Ngự Chúng');
    assert.ok(gd.desc.includes('đa mục tiêu') && gd.desc.includes('90'));
    assert.ok(gts.desc.includes('nhỏ hơn 3'));
    assert.ok(ab.desc.includes('100'));
  });

  // 2. 100-hero V11 skill texts wired in HEROES + heroSkillTabsView
  test('All 100 pool heroes expose V11 skillTexts, trait, origin', () => {
    const tabs = heroSkillTabsView();
    assert.equal(tabs.length, 100);
    for (const row of tabs) {
      assert.ok(Array.isArray(row.skillTexts) && row.skillTexts.length > 0, `Missing V11 skillTexts for ${row.heroId} ${row.heroName}`);
      assert.ok(row.tabs[0].text.length > 10, `Empty goc tab for ${row.heroId}`);
    }
    assert.ok(HEROES.HERO_101.skillTexts[0].desc.includes('miễn sát thương Thủy'));
    assert.ok(HEROES.HERO_102.skillTexts[0].desc.includes('100 Trứng'));
  });

  // 3. Giáp Đồng Sơn Ngự Chúng blocks BOTH Giặc Tới & Mưa Tên Liên Châu
  test('Giáp Đồng Sơn Ngự Chúng blocks Giặc Tới and Mưa Tên Liên Châu AoE', () => {
    const s = initGame('gd_aoe', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    s.phase = 'PLAY'; s.turnSeat = 1;
    const p1 = s.players[0];
    const p2 = s.players[1];
    p2.equipments = [card('eq_gd', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    const hpBefore = p2.hp;
    const aoe1 = card('aoe_gt', 'Giặc Tới', CARD_SUBTYPES.BARBARIAN_INVASION, CARD_CATEGORIES.INSTANT_SCROLL);
    const aoe2 = card('aoe_mt', 'Mưa Tên Liên Châu', CARD_SUBTYPES.ARROW_RAIN, CARD_CATEGORIES.INSTANT_SCROLL);
    p1.hand = [aoe1, aoe2];
    const r1 = handlePlayCard(s, 1, aoe1.id, 0);
    assert.equal(r1.success, true);
    assert.ok(s.actionHistory.some((a) => a.type === 'AOE_BLOCKED_BY_ARMOR'), 'Expected AOE_BLOCKED_BY_ARMOR for Giặc Tới');
    assert.equal(p2.hp, hpBefore);
    // Fast-finish remaining victims
    while (s.phase === 'AWAIT_AOE') handleRespondAction(s, s.waitingTargetSeat, false, null);
    assert.equal(s.phase, 'PLAY');
    const r2 = handlePlayCard(s, 1, aoe2.id, 0);
    assert.equal(r2.success, true);
    while (s.phase === 'AWAIT_AOE') handleRespondAction(s, s.waitingTargetSeat, false, null);
    assert.equal(p2.hp, hpBefore);
  });

  // 4. Giáp Đồng Sơn Ngự Chúng +90 true Water damage
  test('Giáp Đồng Sơn Ngự Chúng deals +90 true Water damage when hit by Water', () => {
    const s = initGame('gd_water', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    s.phase = 'PLAY'; s.turnSeat = 1;
    const p2 = s.players[1]; // Thánh Gióng, Trí 45
    p2.equipments = [card('eq_gd', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    const hpBefore = p2.hp;
    applyDamageToPlayer(s, 2, 100, 'test_water', 'WATER', false, { attackerSeat: 1, bigScaled: true });
    const afterTri = Math.floor(100 * 100 / (100 + p2.triLuc)); // 68
    assert.equal(p2.hp, hpBefore - afterTri - 90);
    assert.ok(s.actionHistory.some((a) => a.type === 'GIAP_DONG_WATER_PENALTY' && a.damage === 90));
  });

  // 5. Giáp Tây Sơn blocks rank < 3 ONLY
  test('Giáp Tây Sơn blocks rank < 3 and does NOT block rank >= 3', () => {
    const s = initGame('gts', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    s.phase = 'PLAY'; s.turnSeat = 1;
    const p1 = s.players[0];
    const p2 = s.players[1];
    p2.equipments = [card('eq_gts', 'Giáp Tây Sơn', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    const low = card('sl_low', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, 'Đỏ', 2);
    const high = card('sl_hi', 'Trảm', CARD_SUBTYPES.ATTACK_NORMAL, CARD_CATEGORIES.BASIC, 'Đen', 3);
    p1.hand = [low, high];
    handlePlayCard(s, 1, low.id, 2);
    assert.equal(s.phase, 'PLAY', 'rank 2 slash must be blocked immediately');
    assert.ok(s.actionHistory.some((a) => a.type === 'SLASH_BLOCKED_BY_GIAP_TAY_SON'));
    s.slashesUsedThisTurn = 0;
    handlePlayCard(s, 1, high.id, 2);
    assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE', 'rank 3 slash must NOT be blocked by Giáp Tây Sơn');
  });

  // 6. Áo Bào Hoàng Tộc blocks max 100 after Trí
  test('Áo Bào Hoàng Tộc blocks max 100 after Trí reduction and breaks', () => {
    const s = initGame('ab100', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    s.phase = 'PLAY'; s.turnSeat = 1;
    const p2 = s.players[1]; // Trí 45
    p2.equipments = [card('eq_ab', 'Áo Bào Hoàng Tộc', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    p2.aoBaoCharges = 2;
    const hpBefore = p2.hp;
    applyDamageToPlayer(s, 2, 100, 'test', 'NORMAL', false, { attackerSeat: 1, bigScaled: true });
    // afterTri = floor(100 * 100 / 145) = 68; remaining block = 32
    assert.equal(p2.hp, hpBefore, '68 should be fully absorbed by 100 block');
    applyDamageToPlayer(s, 2, 100, 'test', 'NORMAL', false, { attackerSeat: 1, bigScaled: true });
    // afterTri = 68; remaining block 32 absorbed -> 36 penetrates, armor breaks
    assert.equal(p2.hp, hpBefore - 36);
    assert.equal(p2.aoBaoCharges, 0);
    assert.equal(p2.equipments.length, 0);
  });

  // 7. HERO_101 Lạc Long Quân: trait, Water immunity, Bách Việt, Diệt Yêu
  test('HERO_101 Lạc Long Quân traits, Water immunity, Bách Việt, Diệt Yêu', () => {
    const s = initGame('llq', make4(['HERO_101', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const p1 = s.players[0]; // LLQ
    assert.equal(p1.hand.length, 3, 'LLQ trait: starting hand -1');
    p1.hp = 250;
    assert.equal(getHandLimit(p1), 1, 'LLQ trait: 1 + floor(250/100) - 2 = 1');
    p1.hp = 150;
    assert.equal(getHandLimit(p1), 0, 'LLQ trait: 1 + floor(150/100) - 2 = 0');
    // Water immunity including Giáp Đồng equipped
    p1.equipments = [card('eq_gd', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    s.phase = 'AWAIT_SLASH_DEFENSE'; s.waitingTargetSeat = 1;
    const resW = applyDamageToPlayer(s, 1, 200, 'Trảm Thủy', 'WATER', true, { attackerSeat: 3, bigScaled: true });
    assert.equal(resW.finalDamage, 0);
    assert.equal(s.phase, 'PLAY', 'Water immunity must reset phase to PLAY');
    // Bách Việt active (+1 temp soldier via soldiersTemp)
    const beforeTemp = soldiersTempOf(p1);
    const bvRes = handleUseSkill(s, 1, 'Bách Việt', 0, p1.hand[0].id);
    assert.equal(bvRes.success, true);
    assert.equal(p1.bachVietActive, true);
    assert.equal(soldiersTempOf(p1), beforeTemp + 1);
    // Damage to Bách Việt ally queues Diệt Yêu on seat 1
    applyDamageToPlayer(s, 1, 50, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.ok(s.dietYeuQueue.length >= 1 || s.phase === 'AWAIT_DIET_YEU');
  });

  // 8. HERO_102 Âu Cơ: 100 eggs (legend), hatch 50/round, Mẫu Nghi cap 20, awaken -100, Lên Núi
  test('HERO_102 Âu Cơ 100 eggs, fatal block, awaken, Lên Núi', () => {
    const s = initGame('ac', make4(['HERO_102', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const ac = s.players[0];
    assert.equal(ac.hand.length, 5, 'Au Co seat 1: 4 starting hand + 1 turn-1 draw = 5');
    const s2 = initGame('ac2', make4(['HERO_105', 'HERO_102', 'HERO_106', 'HERO_107']), '2v2');
    assert.equal(s2.players[1].hand.length, 4, 'Au Co seat 2: normal starting hand = 4');
    assert.equal(ac.auCoEggs, 100);
    assert.equal(heroHasSkill(ac, 'TRAM_TRUNG'), true);
    // Lên Núi +1 defense dist +1 hand limit
    const baseDist = getDistance(s, 3, 2);
    const baseHL = getHandLimit(s.players[1]);
    const lnRes = handleUseSkill(s, 1, 'Lên Núi', 2, ac.hand[0].id);
    assert.equal(lnRes.success, true);
    assert.equal(getDistance(s, 3, 2), baseDist + 1);
    assert.equal(getHandLimit(s.players[1]), baseHL + 1);
    // Fatal block consumes eggs & awakens at 0
    ac.hp = 20;
    const fRes = applyDamageToPlayer(s, 1, 120, 'sát thương chuẩn', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 3 });
    assert.equal(fRes.blockedByAuCoEggs, true);
    assert.equal(ac.auCoEggs, 0);
    assert.equal(ac.auCoAwakened, true);
    assert.equal(ac.maxHp, 460);
  });

  // 9. HERO_103 Hùng Vương: Văn Lang + IRON_CHAIN + Trống Đồng
  test('HERO_103 Hùng Vương Văn Lang scroll extra target + Trống Đồng -5', () => {
    const s = initGame('hv', make4(['HERO_103', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const hv = s.players[0];
    const p2 = s.players[1];
    p2.hp = 100; // lowest
    const vlRes = handleUseSkill(s, 1, 'Văn Lang', 0, hv.hand[0].id);
    assert.equal(vlRes.success, true);
    assert.equal(p2.vanLangActive, true);
    // Trống Đồng -5 on direct Trảm after Trí
    const hpBefore = p2.hp;
    applyDamageToPlayer(s, 2, 100, 'Trảm', 'NORMAL', true, { attackerSeat: 3, bigScaled: true });
    const afterTri = Math.floor(100 * 100 / (100 + p2.triLuc));
    assert.equal(p2.hp, hpBefore - (afterTri - 5));
    // Văn Lang reactive prompt on IRON_CHAIN
    s.turnSeat = 2; s.phase = 'PLAY';
    const ic = card('ic_1', 'Xích Tâm Tỏa', CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL);
    p2.hand = [ic];
    hv.hand = [card('hv_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    const icRes = handlePlayCard(s, 2, ic.id, 3);
    assert.equal(icRes.success, true);
    assert.equal(s.phase, 'AWAIT_VAN_LANG_SCROLL');
    const addRes = handleRespondAction(s, 1, true, 'hv_cost', null, null, 4);
    assert.equal(addRes.success, true);
    assert.equal(s.players[2].isChained, true);
    assert.equal(s.players[3].isChained, true);
  });

  // 10. HERO_104 Sơn Tinh: Tản Viên Fire immunity + Dâng Núi -17 prompt
  test('HERO_104 Sơn Tinh Tản Viên Fire immunity + Dâng Núi human prompt', () => {
    const s = initGame('st', make4(['HERO_104', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const st = s.players[0];
    s.phase = 'AWAIT_SLASH_DEFENSE'; s.waitingTargetSeat = 1;
    const fRes = applyDamageToPlayer(s, 1, 200, 'Trảm Hỏa', 'FIRE', true, { attackerSeat: 3, bigScaled: true });
    assert.equal(fRes.finalDamage, 0);
    assert.equal(s.phase, 'PLAY', 'Fire immunity must reset phase to PLAY');
    // Dâng Núi prompt on non-true damage
    const p2 = s.players[1];
    const hpBefore = p2.hp;
    const dRes = applyDamageToPlayer(s, 2, 100, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.equal(dRes.pendingDangNui, true);
    assert.equal(s.phase, 'AWAIT_DANG_NUI');
    const afterTri = Math.floor(100 * 100 / (100 + p2.triLuc));
    const costId = st.hand[0].id;
    handleRespondAction(s, 1, true, costId);
    assert.equal(p2.hp, hpBefore - Math.max(0, afterTri - 17));
    // Hydration & client sanitize check
    const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), 'st');
    assert.equal(hydrated.players[0].stLastDangNuiRound, s.players[0].stLastDangNuiRound);
    const snap = sanitizeGameStateForClient(hydrated, 1);
    assert.equal(snap.players[0].stLastDangNuiRound, 1);
    assert.ok(snap.players[0].effectiveHandLimit !== undefined);
  });

  // 11. Soldier loss every 30 cumulative damage
  test('Soldier loss every 30 cumulative damage (real first then temp)', () => {
    const s = initGame('sol30', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    const p2 = s.players[1];
    p2.soldiersRemaining = 2; p2.soldiersTemp = 3;
    applyDamageToPlayer(s, 2, 50, 'sát thương', 'NORMAL', false, { attackerSeat: 1, bigScaled: true, skipTriReduction: true });
    assert.equal(soldiersRemainingOf(p2), 1);
    assert.equal(soldiersTempOf(p2), 3);
    applyDamageToPlayer(s, 2, 40, 'sát thương', 'NORMAL', false, { attackerSeat: 1, bigScaled: true, skipTriReduction: true }); // acc=60 -> lose 2
    assert.equal(soldiersRemainingOf(p2), 0);
    assert.equal(soldiersTempOf(p2), 2);
  });

  // 12. Human end-of-turn soldier attack prompts AWAIT_THONG_SOAI_TARGET in 2v2
  test('2v2 human end-of-turn soldier attack prompts AWAIT_THONG_SOAI_TARGET and honors chosen target', () => {
    const s = initGame('ts_2v2', make4(['HERO_101', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    const p1 = s.players[0]; // LLQ (Team A, seat 1)
    p1.equipments = [...(Array.isArray(p1.equipments) ? p1.equipments : []).filter((e) => e.subType !== 6), { id: 'w_r2_ts', name: 'Đoản Đao Lam Sơn', category: 1, subType: 6, range: 2 }];
    p1.bachVietActive = true;
    p1.bachVietSourceSeat = 1;
    p1.llqLastDamagerSeat = 3;
    const p2 = s.players[1]; // Team B (seat 2)
    const p3 = s.players[2]; // Team B (seat 3)
    const hp2Before = p2.hp;
    const hp3Before = p3.hp;
    p1.hand = [];
    s.phase = 'PLAY'; s.turnSeat = 1;
    const endRes = handleEndTurn(s, 1);
    assert.equal(endRes.success, true);
    assert.equal(s.phase, 'AWAIT_THONG_SOAI_TARGET');
    assert.equal(s.waitingTargetSeat, 1);
    assert.deepEqual(s.pendingThongSoai.options.sort(), [2, 3]);
    assert.equal(s.pendingThongSoai.prioritySeat, 3);
    const snap = sanitizeGameStateForClient(hydrateGameState(JSON.parse(JSON.stringify(s)), 'ts_2v2'), 1);
    assert.deepEqual(snap.pendingThongSoai.options.sort(), [2, 3]);
    assert.equal(sanitizeGameStateForClient(s, 2).pendingThongSoai, null);
    // Player explicitly chooses seat 2 (non-priority) -> MUST hit seat 2, NOT seat 3!
    const r = handleRespondAction(s, 1, true, null, null, null, 2);
    assert.equal(r.success, true);
    assert.ok(p2.hp < hp2Before, 'Soldier attack must hit player-chosen seat 2');
    assert.equal(p3.hp, hp3Before, 'Seat 3 must NOT take soldier damage');
    assert.equal(s.turnSeat, 2);
  });

  console.log(`\nALL_PDF400_DEPLOY_TESTS_PASS (${passed}/${passed})`);
} finally {
  Math.random = origRandom;
}
