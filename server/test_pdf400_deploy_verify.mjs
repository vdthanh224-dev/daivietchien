import assert from 'node:assert/strict';
import {
  initGame,
  hydrateGameState,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
  handleEndTurn,
  tickGameState,
  getHandLimit,
  getDistance,
  applyDamageToPlayer,
  soldiersRemainingOf,
  soldiersTempOf,
  sanitizeGameStateForClient,
} from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES, CARD_SUBTYPES, createDeck104 } from './functions/game-engine/src/deck.js';
import { HEROES, heroHasSkill } from './functions/game-engine/src/heroes.js';
import { ENABLED_MODE_IDS, getModeRules } from './functions/game-engine/src/modeRegistry.js';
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
    assert.ok(HEROES.HERO_101.skillTexts[0].desc.toLowerCase().includes('miễn sát thương thủy'));
    assert.equal(HEROES.HERO_101.skillTexts.length, 3, 'LLQ v12 must expose 3 skills');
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
    while (s.phase === 'AWAIT_NULLIFY' || s.phase === 'AWAIT_AOE') handleRespondAction(s, s.waitingTargetSeat, false, null);
    assert.ok(s.actionHistory.some((a) => a.type === 'AOE_BLOCKED_BY_ARMOR'), 'Expected AOE_BLOCKED_BY_ARMOR for Giặc Tới');
    assert.equal(p2.hp, hpBefore);
    assert.equal(s.phase, 'PLAY');
    const r2 = handlePlayCard(s, 1, aoe2.id, 0);
    assert.equal(r2.success, true);
    while (s.phase === 'AWAIT_NULLIFY' || s.phase === 'AWAIT_AOE') handleRespondAction(s, s.waitingTargetSeat, false, null);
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

  // 7. HERO_101 Lạc Long Quân (v12 thuần kỹ năng — 3 kỹ năng, 0 Đặc tính)
  test('HERO_101 Lạc Long Quân v12: Bách Việt (2 dấu Việt / lá Đen, +10 Thống), Diệt Yêu (Trảm-Thủy & Yêu Tinh), Trừ Yêu, 0 đặc tính', () => {
    const s = initGame('llq', make4(['HERO_101', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    assert.equal(handleRespondAction(s, 1, false, null).success, true);
    const p1 = s.players[0]; // LLQ
    assert.equal(p1.hand.length, 5, 'LLQ seat 1: 4 starting hand + 1 turn-1 draw = 5');
    assert.equal(heroHasSkill(p1, 'TRU_YEU'), true, 'LLQ must expose 3rd skill TRU_YEU');
    p1.hp = 250;
    assert.equal(getHandLimit(p1), 3, 'LLQ hand limit: 1 + floor(250/100) = 3');
    // Water immunity including Giáp Đồng equipped
    p1.equipments = [card('eq_gd', 'Giáp Đồng Sơn Ngự Chúng', CARD_SUBTYPES.ARMOR, CARD_CATEGORIES.EQUIPMENT)];
    s.phase = 'AWAIT_SLASH_DEFENSE'; s.waitingTargetSeat = 1;
    const resW = applyDamageToPlayer(s, 1, 200, 'Trảm Thủy', 'WATER', true, { attackerSeat: 3, bigScaled: true });
    assert.equal(resW.finalDamage, 0);
    assert.equal(s.phase, 'PLAY');
    // Bách Việt: spend 2 Việt marks -> grant Người Bách Việt (+10 temp soldiers/Thống)
    p1.llqVietMarks = 2;
    const beforeTemp = soldiersTempOf(p1);
    const bvRes = handleUseSkill(s, 1, 'Bách Việt', 1, '', { targetSeats: [1, 2] });
    assert.equal(bvRes.success, true);
    assert.equal(p1.llqVietMarks, 0);
    assert.equal(p1.bachVietActive, true);
    assert.equal(soldiersTempOf(p1), beforeTemp + 10);
    // Diệt Yêu rule (Bệ hạ chốt): when Người Bách Việt takes non-soldier dmg -> attaches Yêu Tinh mark to attacker
    applyDamageToPlayer(s, 1, 50, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.equal(s.phase, 'AWAIT_YEU_TINH_TYPE', 'Human LLQ must choose Yêu Tinh type');
    assert.equal(s.pendingYeuTinhType.targetSeat, 3);
    const ytRes = handleRespondAction(s, 1, true, 'HO');
    assert.equal(ytRes.success, true);
    assert.equal(s.players[2].yeuTinhType, 'HO', 'Attacker must receive chosen Yêu Tinh mark');
    assert.equal(s.phase, 'PLAY');
    if (s.players[2].yeuTinhType === 'HO') {
      s.players[2].hp = 250;
      assert.equal(getHandLimit(s.players[2]), 2, 'Hồ Tinh reduces hand limit by 1');
    }
    // Bách Việt draw when Người Bách Việt damages Yêu Tinh target
    const handBeforeDraw = p1.hand.length;
    applyDamageToPlayer(s, 3, 20, 'test_hit', 'NORMAL', false, { attackerSeat: 1, bigScaled: true });
    assert.equal(p1.hand.length, handBeforeDraw + 1, 'LLQ draws 1 when Người Bách Việt hits Yêu Tinh target');
    // Trừ Yêu: discard 1 card to remove Yêu Tinh mark and deal 5 Water dmg
    const tyCost = card('ty_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 4);
    p1.hand.push(tyCost);
    const tyRes = handleUseSkill(s, 1, 'Trừ Yêu', 3, tyCost.id);
    assert.equal(tyRes.success, true);
    assert.equal(s.players[2].yeuTinhType, '');
    // Diệt Yêu active: Black card as Water Slash ignoring range (1/round)
    s.phase = 'PLAY'; s.turnSeat = 1; s.slashesUsedThisTurn = 0; p1.llqLastDietYeuRound = 0;
    const blackCard = card('dy_blk', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đen', 6);
    p1.hand.push(blackCard);
    const dyRes = handleUseSkill(s, 1, 'Diệt Yêu', 4, blackCard.id);
    assert.equal(dyRes.success, true);
    assert.equal(s.phase, 'AWAIT_SLASH_DEFENSE');
  });

  // 8. HERO_102 Âu Cơ (v12): 100 eggs, Phát Trứng, Dòng máu (chỉ nở khi không hấp hối), Trứng Bách Việt, Mẹ Âu Cơ, Mẫu Nghi, Lên Núi (-30 ST), Con Rồng Cháu Tiên
  test('HERO_102 Âu Cơ v12: 100 eggs, Phát Trứng, Dòng máu (hp>0 only), Trứng Bách Việt, Mẹ Âu Cơ, Giác Tỉnh, Lên Núi -30, Con Rồng Cháu Tiên', () => {
    // Con Rồng Cháu Tiên when LLQ & Âu Cơ both present
    const scr = initGame('crct', make4(['HERO_102', 'HERO_101', 'HERO_105', 'HERO_106']), '2v2');
    assert.equal(scr.players[0].hand.length, 7, 'Âu Cơ seat 1: 4 + 2 (CRCT) + 1 turn-1 draw = 7');
    assert.equal(scr.players[1].hand.length, 6, 'LLQ seat 2: 4 + 2 (CRCT) = 6');
    assert.equal(scr.players[2].hand.length, 5, 'Other seat 3: 4 + 1 (CRCT) = 5');
    assert.equal(scr.players[3].hand.length, 6, 'Last seat 4: 5 + 1 (CRCT) = 6');

    const s = initGame('ac', make4(['HERO_102', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const ac = s.players[0];
    const ally = s.players[1];
    assert.equal(ac.auCoEggs, 100);
    assert.equal(ac.auCoEggsHeld, 100);
    // Phát Trứng: transfer up to 25 eggs to ally
    const ptRes = handleUseSkill(s, 1, 'Phát Trứng', 2, '', { amount: 25 });
    assert.equal(ptRes.success, true);
    assert.equal(ac.auCoEggsHeld, 75);
    assert.equal(ally.auCoEggsHeld, 25);
    assert.equal(ac.auCoEggs, 100);
    // Dòng máu Bách Việt: non-fatal dmg hatches 5 eggs from holder
    ally.hp = 300;
    applyDamageToPlayer(s, 2, 50, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true, skipTriReduction: true, skipDangNui: true });
    assert.equal(ally.auCoEggsHeld, 20, 'Non-fatal dmg hatches 5 eggs');
    assert.equal(ac.auCoHatched, 5);
    assert.equal(ac.auCoEggs, 95);
    // Trứng Bách Việt: fatal dmg burns ALL eggs held on that target (NO Dòng máu hatch!)
    ally.hp = 20;
    const fRes = applyDamageToPlayer(s, 2, 120, 'sát thương chuẩn', 'NORMAL', false, { isTrueDamage: true, attackerSeat: 3 });
    assert.equal(fRes.pendingTrungBachViet, true);
    assert.equal(ally.hp, 20, 'No HP or eggs are spent until Âu Cơ answers');
    assert.equal(ally.auCoEggsHeld, 20);
    assert.equal(handleRespondAction(s, 1, true, null).success, true);
    assert.equal(ally.auCoEggsHeld, 0);
    assert.equal(ac.auCoHatched, 5, 'Fatal block must NOT count into Trứng Nở');
    assert.equal(ac.auCoEggs, 75);
    // Awaken at start of Âu Cơ turn when 0 eggs remain on board
    ac.auCoEggsHeld = 0; ac.auCoEggs = 0;
    s.turnSeat = 4; s.phase = 'PLAY'; s.players[3].hand = [];
    handleEndTurn(s, 4);
    while (s.phase === 'AWAIT_THONG_SOAI_TARGET') handleRespondAction(s, s.waitingTargetSeat, false, null);
    assert.equal(ac.auCoAwakened, true);
    assert.equal(ac.maxHp, 460);
    // Lên Núi: 1/match after awaken, reduces first dmg/round by 30 for BOTH Âu Cơ and chosen target (NO +1 distance!)
    s.phase = 'PLAY'; s.turnSeat = 1;
    const baseDist = getDistance(s, 3, 2);
    const lnRes = handleUseSkill(s, 1, 'Lên Núi', 2, '');
    assert.equal(lnRes.success, true);
    assert.equal(getDistance(s, 3, 2), baseDist, 'v12 Lên Núi does NOT add +1 distance');
    assert.equal(ac.lenNuiRoundsLeft, 3);
    assert.equal(ally.lenNuiRoundsLeft, 3);
    ally.hp = 200;
    const hpBefore = ally.hp;
    applyDamageToPlayer(s, 2, 100, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true, skipTriReduction: true, skipDangNui: true });
    assert.equal(ally.hp, hpBefore - 70, 'Lên Núi reduces first dmg of round by 30');
    applyDamageToPlayer(s, 2, 40, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true, skipTriReduction: true });
    assert.equal(ally.hp, hpBefore - 110, 'Second hit in the same round is not reduced');
    assert.ok(handleUseSkill(s, 1, 'Lên Núi', 3).error);
    // Mẫu Nghi: heal capped at 32 OR soldier bonus 25% of hatched
    ac.auCoHatched = 90;
    const mnSol = handleUseSkill(s, 1, 'Mẫu Nghi', 2, 'soldier');
    assert.equal(mnSol.success, true);
    assert.equal(ally.mauNghiSolBonus, 22, 'floor(90 * 0.25) = 22');
  });

  // 9. HERO_103 Hùng Vương (v12 thuần kỹ năng): 0 traits, Văn Lang lowest ally +12 heal (cd 2) + Trống Đồng -43 (cd 1)
  test('HERO_103 Hùng Vương v12: 0 traits, Văn Lang lowest ally +12 heal, Trống Đồng -43', () => {
    const s = initGame('hv', make4(['HERO_103', 'HERO_107', 'HERO_106', 'HERO_105']), '2v2');
    const hv = s.players[0];
    assert.equal(hv.hand.length, 5, 'HV seat 1: 4 + 1 turn-1 draw = 5 (0 traits)');
    hv.hp = 250;
    assert.equal(getHandLimit(hv), 3, 'HV hand limit: 1 + floor(250/100) = 3 (0 traits)');
    const p4 = s.players[3]; // seat 4 is seat 1's teammate in 2v2 ([A, B, B, A])
    p4.hp = 100; // lowest ally
    const vlRes = handleUseSkill(s, 1, 'Văn Lang', 0, '');
    assert.equal(vlRes.success, true);
    assert.equal(p4.vanLangActive, true);
    assert.equal(p4.hp, 112, 'Văn Lang heals lowest ally 12 HP');
    // Trống Đồng -43 on direct Trảm after Trí
    const hpBefore = p4.hp;
    applyDamageToPlayer(s, 4, 100, 'Trảm', 'NORMAL', true, { attackerSeat: 3, bigScaled: true });
    const afterTri = Math.floor(100 * 100 / (100 + p4.triLuc));
    assert.equal(p4.hp, hpBefore - Math.max(0, afterTri - 43));
    // Văn Lang reactive prompt on IRON_CHAIN
    s.turnSeat = 4; s.phase = 'PLAY';
    const ic = card('ic_1', 'Xích Tâm Tỏa', CARD_SUBTYPES.IRON_CHAIN, CARD_CATEGORIES.INSTANT_SCROLL);
    p4.hand = [ic];
    hv.hand = [card('hv_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC)];
    const icRes = handlePlayCard(s, 4, ic.id, 3);
    assert.equal(icRes.success, true);
    assert.equal(s.phase, 'AWAIT_VAN_LANG_SCROLL');
    const addRes = handleRespondAction(s, 1, true, 'hv_cost', null, null, 2);
    assert.equal(addRes.success, true);
    while (s.phase === 'AWAIT_NULLIFY') handleRespondAction(s, s.waitingTargetSeat, false, null);
    assert.equal(s.players[2].isChained, true);
    assert.equal(s.players[1].isChained, true);
  });

  // 10. HERO_104 Sơn Tinh (v12): 0 traits, Tản Viên Fire immunity + Dâng Núi -102 prompt
  test('HERO_104 Sơn Tinh v12: 0 traits, Tản Viên Fire immunity + Dâng Núi -102', () => {
    const s = initGame('st', make4(['HERO_104', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const st = s.players[0];
    assert.equal(st.hand.length, 5, 'ST seat 1: 4 + 1 turn-1 draw = 5 (0 traits)');
    st.hp = 250;
    assert.equal(getHandLimit(st), 3, 'ST hand limit: 1 + floor(250/100) = 3 (0 traits)');
    s.phase = 'AWAIT_SLASH_DEFENSE'; s.waitingTargetSeat = 1;
    const fRes = applyDamageToPlayer(s, 1, 200, 'Trảm Hỏa', 'FIRE', true, { attackerSeat: 3, bigScaled: true });
    assert.equal(fRes.finalDamage, 0);
    assert.equal(s.phase, 'PLAY');
    // Dâng Núi prompt on non-true damage
    const p2 = s.players[1];
    const hpBefore = p2.hp;
    const dRes = applyDamageToPlayer(s, 2, 200, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.equal(dRes.pendingDangNui, true);
    assert.equal(s.phase, 'AWAIT_DANG_NUI');
    const afterTri = Math.floor(200 * 100 / (100 + p2.triLuc));
    const costId = st.hand[0].id;
    handleRespondAction(s, 1, true, costId);
    assert.equal(p2.hp, hpBefore - Math.max(0, afterTri - 102));
    // Hydration & client sanitize check
    const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), 'st');
    assert.equal(hydrated.players[0].stLastDangNuiRound, s.players[0].stLastDangNuiRound);
    const snap = sanitizeGameStateForClient(hydrated, 1);
    assert.equal(snap.players[0].stLastDangNuiRound, 1);
    assert.ok(snap.players[0].effectiveHandLimit !== undefined);
  });

  // 10b. HERO_105..108 v12 zero-trait + Tiên Dung 1-card + Dưa Hấu 81 check
  test('HERO_105..108 v12: 0 traits, Tiên Dung 1 card (+120), Gậy Nón -200, Dưa Hấu +81', () => {
    const s = initGame('hb58', make4(['HERO_105', 'HERO_106', 'HERO_107', 'HERO_108']), '2v2');
    const [tt, tg, cdt, mat] = s.players;
    assert.equal(tt.hand.length, 5, 'TT seat 1: 4 + 1 = 5 (0 traits)');
    assert.equal(tg.hand.length, 4, 'TG seat 2: 4 (0 traits)');
    assert.equal(cdt.hand.length, 4, 'CDT seat 3: 4 (0 traits)');
    assert.equal(mat.hand.length, 5, 'MAT seat 4: 5 (0 traits)');
    tt.hp = 250; tg.hp = 250; cdt.hp = 250; mat.hp = 250;
    assert.equal(getHandLimit(tt), 3);
    assert.equal(getHandLimit(tg), 3);
    assert.equal(getHandLimit(cdt), 3);
    assert.equal(getHandLimit(mat), 3);
    // Tiên Dung 1 card -> +120 HP
    s.phase = 'PLAY'; s.turnSeat = 3;
    const tdCost = card('td_1', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC);
    cdt.hand = [tdCost];
    const tdRes = handleUseSkill(s, 3, 'Tiên Dung', 3, tdCost.id);
    assert.equal(tdRes.success, true);
    assert.equal(cdt.hp, 370);
    // Dưa Hấu +81 HP
    s.phase = 'PLAY'; s.turnSeat = 4; mat.matWatermelonMarks = 1;
    const dhRes = handleUseSkill(s, 4, 'Dưa Hấu', 4, '');
    assert.equal(dhRes.success, true);
    assert.equal(mat.hp, 331);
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
    const p2 = s.players[1]; // Team B (seat 2)
    const p3 = s.players[2]; // Team B (seat 3)
    const hp2Before = p2.hp;
    const hp3Before = p3.hp;
    p1.hand = [];
    assert.equal(handleRespondAction(s, 1, false, null).success, true);
    const endRes = handleEndTurn(s, 1);
    assert.equal(endRes.success, true);
    assert.equal(s.phase, 'AWAIT_THONG_SOAI_TARGET');
    assert.equal(s.waitingTargetSeat, 1);
    assert.deepEqual(s.pendingThongSoai.options.sort(), [2, 3]);
    assert.equal(s.pendingThongSoai.prioritySeat, undefined, 'Bách Việt no longer targets the last attacker');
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


  // 13. LLQ/AuCo v12 choice validation: no cost paid on invalid choices
  test('Bách Việt watch/grant, Phát Trứng amount, Mẫu Nghi mode validate before cost', () => {
    const s = initGame('choice_validate', make4(['HERO_101', 'HERO_102', 'HERO_105', 'HERO_106']), '2v2');
    const llq = s.players[0];
    const watch = handleRespondAction(s, 1, true, null, null, null, null, { targetSeats: [3, 4] });
    assert.equal(watch.success, true);
    assert.deepEqual(llq.llqBvWatchSeats, [3, 4]);
    assert.ok(handleUseSkill(s, 1, 'Bách Việt Theo Dõi', 2, '', { targetSeats: [2] }).error);
    llq.llqVietMarks = 2;
    assert.ok(handleUseSkill(s, 1, 'Bách Việt', 0, '', { targetSeats: [] }).error);
    assert.equal(llq.llqVietMarks, 2, 'Invalid grant must not spend Việt marks');
    assert.ok(handleUseSkill(s, 1, 'Bách Việt', 0, '', { targetSeats: [1, 2, 3] }).error);
    assert.equal(llq.llqVietMarks, 2);
    s.turnSeat = 2;
    const ac = s.players[1];
    assert.ok(handleUseSkill(s, 2, 'Phát Trứng', 3, '', { amount: 26 }).error);
    assert.equal(ac.auCoEggsHeld, 100, 'Invalid Phát Trứng amount must not move eggs');
    const pt = handleUseSkill(s, 2, 'Phát Trứng', 3, '', { amount: 7 });
    assert.equal(pt.success, true);
    assert.equal(s.players[2].auCoEggsHeld, 7);
    ac.auCoAwakened = true; ac.auCoHatched = 40;
    assert.ok(handleUseSkill(s, 2, 'Mẫu Nghi', 3, '', { mode: 'bogus' }).error);
    assert.equal(ac.mauNghiTurnKey, '', 'Invalid Mẫu Nghi mode must not consume turn use');
    const mn = handleUseSkill(s, 2, 'Mẫu Nghi', 3, '', { mode: 'heal' });
    assert.equal(mn.success, true);
  });

  test('Bách Việt: start-of-turn selection, resume, skills and ownership in every enabled mode', () => {
    for (const mode of ENABLED_MODE_IDS) {
      const seats = getModeRules(mode).minPlayers;
      const players = make4([101, 109, 105, 106, 107, 108, 111, 110].slice(0, seats).map(id => `HERO_${id}`));
      for (const p of players) { delete p.teamId; delete p.isAlly; }
      let s = initGame(mode, players, mode);
      assert.equal(s.phase, 'AWAIT_BACH_VIET_WATCH', mode);
      assert.equal(s.waitingTargetSeat, 1, mode);
      const reply = targetSeats => handleRespondAction(s, 1, true, null, null, null, null, { targetSeats });
      for (const invalid of [[99], [1, 1], [1, 2, 3]]) assert.ok(reply(invalid).error, mode);
      assert.ok(handleRespondAction(s, 2, false, null).error, mode);
      s = hydrateGameState(JSON.parse(JSON.stringify(s)), mode);
      assert.equal(reply([1, 2]).success, true, mode);
      assert.deepEqual(s.players[0].llqBvWatchSeats, [1, 2], mode);
      assert.equal(s.phase, 'PLAY', mode);
      applyDamageToPlayer(s, 2, 20, 'test', 'NORMAL', false, { attackerSeat: 1, bigScaled: true });
      assert.equal(s.players[0].llqVietMarks, 1, mode);
      s.players[0].llqVietMarks = 2;
      assert.equal(handleUseSkill(s, 1, 'Bách Việt', 2, '', { targetSeats: [2] }).success, true, mode);
      assert.ok(handleUseSkill(s, 1, 'Bách Việt', 1, '', { targetSeats: [1] }).error, mode);
      const black = card('dy-black', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đen');
      s.players[0].hand.push(black);
      assert.equal(handleUseSkill(s, 1, 'Diệt Yêu', 2, black.id).success, true, mode);
      assert.equal(s.players[0].llqLastDietYeuRound, s.roundNumber || 1, mode);
      assert.ok(handleUseSkill(s, 2, 'Trừ Yêu', 1, 'bogus').error, mode);
    }
    const s = initGame('llq_timeout', make4(), '2v2');
    s.timerStartAt = Date.now() - 40_000;
    tickGameState(s);
    assert.equal(s.phase, 'PLAY');
    assert.deepEqual(s.players[0].llqBvWatchSeats, [1], 'timeout uses the bot fallback');
  });

  test('Trừ Yêu rewards the kill once after the rescue window and survives hydration', () => {
    const seats = make4(['HERO_101', 'HERO_109']).map(({ seat, userId, heroId }) => ({ seat, userId, heroId }));
    let s = initGame('llq_kill', seats, '1v1');
    handleRespondAction(s, 1, false, null);
    const [llq, target] = s.players;
    llq.hp -= 100;
    const hp = llq.hp;
    const hand = llq.hand.length;
    target.hp = 1;
    target.yeuTinhType = 'HO';
    assert.equal(handleUseSkill(s, 1, 'Trừ Yêu', 2, llq.hand[0].id).success, true);
    assert.equal(s.phase, 'AWAIT_NEAR_DEATH');
    assert.equal(llq.hp, hp, 'No reward before the rescue window closes');
    s = hydrateGameState(JSON.parse(JSON.stringify(s)), 'llq_kill');
    for (let i = 0; i < 4 && s.phase === 'AWAIT_NEAR_DEATH'; i++) {
      assert.equal(handleRespondAction(s, s.waitingTargetSeat, false, null).success, true);
    }
    assert.equal(s.players[1].isAlive, false);
    assert.equal(s.players[0].hp, hp + 17);
    assert.equal(s.players[0].hand.length, hand - 1 + 2);
    assert.equal(s.actionHistory.filter(a => a.type === 'TRU_YEU_KILL_BONUS').length, 1);
  });

  // 14. Reactive Trừ Yêu prompt, decline/cooldown and soldier-damage mark rule
  test('Reactive Trừ Yêu prompts once, executes 5 Water, cooldown blocks repeat; soldier dmg attaches no mark', () => {
    const s = initGame('tru_reactive', make4(['HERO_101', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    assert.equal(handleRespondAction(s, 1, false, null).success, true);
    s.phase = 'PLAY'; s.turnSeat = 3;
    const llq = s.players[0];
    const marked = s.players[2];
    marked.yeuTinhType = 'HO'; marked.yeuTinhSourceSeat = 1;
    const hpBefore = marked.hp;
    applyDamageToPlayer(s, 2, 30, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.equal(s.phase, 'AWAIT_TRU_YEU');
    assert.equal(s.pendingTruYeu.attackerSeat, 3);
    assert.deepEqual(s.pendingTruYeu.validTargets, [3]);
    const snap = sanitizeGameStateForClient(hydrateGameState(JSON.parse(JSON.stringify(s)), 'tru_reactive'), 1);
    assert.equal(snap.pendingTruYeu.attackerSeat, 3);
    const cost = card('tru_reactive_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 4);
    llq.hand.push(cost);
    const res = handleRespondAction(s, 1, true, cost.id, null, null, 3);
    assert.equal(res.success, true);
    assert.equal(marked.yeuTinhType, '');
    const expected = Math.floor(5 * 100 / (100 + marked.triLuc));
    assert.equal(marked.hp, hpBefore - expected);
    assert.equal(s.phase, 'PLAY');
    // Same round: marked again but cooldown ready=false -> no prompt
    marked.yeuTinhType = 'MOC';
    applyDamageToPlayer(s, 2, 30, 'test2', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.equal(s.phase, 'PLAY');
    // Soldier damage to Người Bách Việt attaches no new mark and opens no type prompt
    const s2 = initGame('yeu_soldier', make4(['HERO_101', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    assert.equal(handleRespondAction(s2, 1, false, null).success, true);
    s2.phase = 'PLAY'; s2.turnSeat = 3;
    s2.players[0].bachVietActive = true; s2.players[0].bachVietSourceSeat = 1;
    applyDamageToPlayer(s2, 1, 40, 'Binh lính', 'NORMAL', false, { attackerSeat: 3, bigScaled: true, hbSoldier: true });
    assert.equal(s2.players[2].yeuTinhType, '');
    assert.equal(s2.phase, 'PLAY');
    // Decline type choice attaches nothing
    applyDamageToPlayer(s2, 1, 40, 'test', 'NORMAL', false, { attackerSeat: 3, bigScaled: true });
    assert.equal(s2.phase, 'AWAIT_YEU_TINH_TYPE');
    const dec = handleRespondAction(s2, 1, false, null);
    assert.equal(dec.success, true);
    assert.equal(s2.players[2].yeuTinhType, '');
    assert.equal(s2.phase, 'PLAY');
  });

  // 15. Mẹ Âu Cơ human prompt: choose holder + optional discard for 20, decline path
  test('Mẹ Âu Cơ prompts human, hatches 20 with discard, decline hatches nothing', () => {
    const s = initGame('me_au_co', make4(['HERO_102', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const ac = s.players[0];
    const holder = s.players[1];
    ac.auCoEggsHeld = 75; holder.auCoEggsHeld = 25; ac.auCoEggs = 100; ac.auCoHatched = 0;
    const cost = card('me_cost', 'Đỡ', CARD_SUBTYPES.DODGE, CARD_CATEGORIES.BASIC, 'Đỏ', 4);
    ac.hand = [cost];
    s.phase = 'PLAY'; s.turnSeat = 1;
    let r = handleEndTurn(s, 1);
    assert.equal(r.success, true);
    while (s.phase === 'AWAIT_THONG_SOAI_TARGET') r = handleRespondAction(s, s.waitingTargetSeat, false, null);
    assert.equal(s.phase, 'AWAIT_ME_AU_CO');
    assert.deepEqual(s.pendingMeAuCo.validTargets.sort(), [1, 2]);
    const snap = sanitizeGameStateForClient(hydrateGameState(JSON.parse(JSON.stringify(s)), 'me_au_co'), 1);
    assert.deepEqual(snap.pendingMeAuCo.validTargets.sort(), [1, 2]);
    r = handleRespondAction(s, 1, true, cost.id, null, null, 2);
    assert.equal(r.success, true);
    assert.equal(holder.auCoEggsHeld, 5, 'Discard 1 card hatches 20');
    assert.equal(ac.auCoHatched, 20);
    assert.equal(s.turnSeat, 2);

    const s2 = initGame('me_au_co_decline', make4(['HERO_102', 'HERO_105', 'HERO_106', 'HERO_107']), '2v2');
    const ac2 = s2.players[0];
    ac2.hand = [];
    s2.phase = 'PLAY'; s2.turnSeat = 1;
    handleEndTurn(s2, 1);
    while (s2.phase === 'AWAIT_THONG_SOAI_TARGET') handleRespondAction(s2, s2.waitingTargetSeat, false, null);
    assert.equal(s2.phase, 'AWAIT_ME_AU_CO');
    const dec = handleRespondAction(s2, 1, false, null);
    assert.equal(dec.success, true);
    assert.equal(ac2.auCoEggsHeld, 100);
    assert.equal(ac2.auCoHatched, 0);
    assert.equal(s2.turnSeat, 2);
  });

  test('Âu Cơ can transfer, hatch and choose whether to block in every enabled mode', () => {
    for (const mode of ENABLED_MODE_IDS) {
      const players = make4([102, 109, 105, 106, 107, 108, 111, 110].slice(0, getModeRules(mode).minPlayers).map(id => `HERO_${id}`));
      for (const p of players) { delete p.teamId; delete p.isAlly; }
      let s = initGame(mode, players, mode);
      let [ac, holder] = s.players;
      assert.equal(ac.auCoEggsHeld, 100, mode);
      for (const bad of [0, 1.5, 26]) assert.ok(handleUseSkill(s, 1, 'Phát Trứng', 2, '', { amount: bad }).error, mode);
      assert.ok(handleUseSkill(s, 1, 'Phát Trứng', 1, '', { amount: 25 }).error, mode);
      assert.ok(handleUseSkill(s, 1, 'Lên Núi', 2).error, mode);
      assert.equal(handleUseSkill(s, 1, 'Phát Trứng', 2, '', { amount: 25 }).success, true, mode);
      assert.ok(handleUseSkill(s, 1, 'Phát Trứng', 2).error, mode);
      const options = { attackerSeat: 2, bigScaled: true, isTrueDamage: true };
      applyDamageToPlayer(s, 2, 10, 'test', 'NORMAL', false, options);
      assert.equal(holder.auCoEggsHeld, 20, mode);
      assert.equal(ac.auCoHatched, 5, mode);
      ac.soldiersRemaining = 0;
      assert.equal(handleEndTurn(s, 1).success, true, mode);
      while (s.phase === 'AWAIT_THONG_SOAI_TARGET') handleRespondAction(s, s.waitingTargetSeat, false, null);
      assert.equal(s.phase, 'AWAIT_ME_AU_CO', mode);
      assert.equal(handleRespondAction(s, 1, true, '', null, null, 2).success, true, mode);
      assert.equal(holder.auCoEggsHeld, 10, mode);
      assert.equal(ac.auCoHatched, 15, mode);
      holder.hp = 10;
      applyDamageToPlayer(s, 2, 15, 'test', 'NORMAL', false, options);
      assert.equal(s.phase, 'AWAIT_TRUNG_BACH_VIET', mode);
      s = hydrateGameState(JSON.parse(JSON.stringify(s)), mode);
      [ac, holder] = s.players;
      assert.deepEqual(sanitizeGameStateForClient(s, 1).pendingTrungBachViet, { targetSeat: 2, damage: 15 }, mode);
      assert.ok(handleRespondAction(s, 2, true, null).error, mode);
      assert.equal(handleRespondAction(s, 1, false, null).success, true, mode);
      assert.equal(s.phase, 'AWAIT_NEAR_DEATH', mode);
      assert.equal(holder.hp, -5, mode);
      assert.equal(holder.auCoEggsHeld, 10, mode);
      assert.equal(ac.auCoHatched, 15, mode);
    }
  });

  test('Trứng Bách Việt resumes Trảm/AOE and does not replay armor or block nonlethal Water damage', () => {
    const setup = () => initGame('ac_combat', make4(['HERO_109', 'HERO_109', 'HERO_102', 'HERO_109']), '2v2');
    for (const subtype of [CARD_SUBTYPES.ATTACK_NORMAL, CARD_SUBTYPES.ARROW_RAIN]) {
      for (const accept of [true, false]) {
        const s = setup();
        const [attacker, target] = s.players;
        target.hp = 1;
        target.auCoEggsHeld = 10;
        for (const p of s.players) p.hand = [];
        const hit = card('hit', subtype === CARD_SUBTYPES.ATTACK_NORMAL ? 'Trảm' : 'Mưa Tên Liên Châu', subtype,
          subtype === CARD_SUBTYPES.ATTACK_NORMAL ? CARD_CATEGORIES.BASIC : CARD_CATEGORIES.INSTANT_SCROLL);
        attacker.hand.push(hit);
        assert.equal(handlePlayCard(s, 1, hit.id, 2).success, true);
        for (let i = 0; s.phase === 'AWAIT_NULLIFY' && i < 8; i++) handleRespondAction(s, s.waitingTargetSeat, false, null);
        assert.equal(s.waitingTargetSeat, 2);
        assert.equal(handleRespondAction(s, 2, false, null).success, true);
        assert.equal(s.phase, 'AWAIT_TRUNG_BACH_VIET');
        assert.equal(target.hp, 1);
        assert.equal(handleRespondAction(s, 3, accept, null).success, true);
        for (let i = 0; s.phase === 'AWAIT_NEAR_DEATH' && i < 8; i++) handleRespondAction(s, s.waitingTargetSeat, false, null);
        assert.equal(target.isAlive, accept);
        assert.equal(target.auCoEggsHeld, 0);
        if (subtype === CARD_SUBTYPES.ATTACK_NORMAL) assert.equal(s.phase, 'PLAY');
        else assert.ok(s.waitingTargetSeat > 2, 'AOE proceeds to next target');
      }
    }
    const s = setup();
    const holder = s.players[1];
    holder.hp = 100;
    holder.auCoEggsHeld = 10;
    holder.equipments.push(createDeck104().find(c => c.id.includes('GiapDong')));
    applyDamageToPlayer(s, 2, 40, 'test', 'WATER', false, { attackerSeat: 1, bigScaled: true, skipTriReduction: true });
    assert.equal(s.phase, 'AWAIT_TRUNG_BACH_VIET');
    assert.equal(s.pendingTrungBachViet.damage, 90);
    assert.equal(handleRespondAction(s, 3, true, null).success, true);
    assert.equal(holder.hp, 60);
    assert.equal(holder.auCoEggsHeld, 0);

    const multi = setup();
    for (const seat of [1, 2]) {
      const target = multi.players[seat - 1];
      target.hp = 10;
      target.auCoEggsHeld = 5;
      applyDamageToPlayer(multi, seat, 20, 'test', 'NORMAL', false, { isTrueDamage: true, bigScaled: true, attackerSeat: 4 });
    }
    assert.equal(multi.pendingTrungBachViet.event.targetSeat, 1);
    assert.equal(handleRespondAction(multi, 3, true, null).success, true);
    assert.equal(multi.pendingTrungBachViet.event.targetSeat, 2);
    assert.equal(handleRespondAction(multi, 3, true, null).success, true);
    assert.equal(multi.phase, 'PLAY');
    assert.deepEqual(multi.players.slice(0, 2).map(p => [p.hp, p.auCoEggsHeld]), [[10, 0], [10, 0]]);
  });

  console.log(`\nALL_PDF400_DEPLOY_TESTS_PASS (${passed}/${passed})`);
} finally {
  Math.random = origRandom;
}
