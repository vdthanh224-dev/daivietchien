import assert from 'node:assert/strict';
import { initGame, handleAIStep, handleAIReaction } from './functions/game-engine/src/gameEngine.js';
import { CARD_CATEGORIES as C, CARD_SUBTYPES as S } from './functions/game-engine/src/deck.js';
import { aiShouldCollectKhacBia } from './functions/game-engine/src/aiPolicy.js';

const card = (id, subType, category = C.BASIC, suit = "Đỏ", extra = {}) =>
  ({ id, name: id, subType, category, suit, rank: 9, ...extra });
function board(hero = 2, mode = '2v2') {
  const size = mode === 'dynasty_5' ? 5 : 4;
  const state = initGame('quan-su-ai', Array.from({ length: size }, (_, i) => ({
    seat: i + 1,
    heroId: `HERO_${i === 0 ? hero : 2}`,
    isAI: i === 0,
    ...(mode === 'dynasty_5' ? { role: ['KING', 'LOYALIST', 'REBEL', 'REBEL', 'SPY'][i] } : {}),
  })), mode);
  for (const p of state.players) {
    p.hand = []; p.equipments = []; p.judgements = []; p.usedSkills = {};
    p.hp = p.maxHp; p.isAlive = true; p.s6170 = {}; p.s7180 = {}; p.s91100 = {};
  }
  state.turnSeat = 1; state.phase = 'PLAY'; state.waitingTargetSeat = 0;
  state.activeCard = null; state.slashesUsedThisTurn = 0; state.actionHistory = [];
  state._discard = [];
  state._deck = Array.from({ length: 60 }, (_, i) => card(`draw-${i}`, S.DODGE));
  return state;
}
const ok = (r) => assert.equal(r?.success, true, r?.error);

// Giữ Đào cứu đồng minh 1 máu; không tiêu Đào làm cost/plan sai luật.
{
  const state = board();
  state.players[3].hp = 1; state.players[1].hp = 1;
  state.players[0].hand = [card('peach', S.PEACH), card('slash', S.ATTACK_NORMAL, C.BASIC, "Đen")];
  ok(handleAIStep(state, 1));
  assert(state.players[0].hand.some((c) => c.id === 'peach'), 'Đào chỉ tự hồi trong pha ra bài; AI phải giữ Đào cứu đồng minh hấp hối');
}

// AOE không được tự hại đội mình khi lợi ích không đủ.
{
  const state = board();
  state.players[0].hp = 1; state.players[3].hp = 1;
  state.players[0].hand = [card('aoe', S.ARROW_RAIN, C.INSTANT_SCROLL)];
  ok(handleAIStep(state, 1));
  assert(state.players[0].hand.some((c) => c.id === 'aoe'), 'AI không xả Mưa Tên hại đội');
}

// Mật Hiệu: đặt lá Đen dưới địch, không tặng lá Đỏ.
{
  const state = board(73);
  state.players[1].hp = 2;
  state.players[0].hand = [card('red-wine', S.WINE, C.BASIC, "Đỏ"),
    card('black-slash', S.ATTACK_NORMAL, C.BASIC, "Đen")];
  state.slashesUsedThisTurn = 1;
  ok(handleAIStep(state, 1));
  assert.equal(state.players[0].s7180.matHieu?.card?.id, 'black-slash');
  assert.equal(state.players[0].s7180.matHieu?.targetSeat, 2);
}

// Truyền Nghệ chọn Thủ cho đồng minh 1 máu; có đòn kết liễu thì Trảm trước.
{
  const state = board(75);
  state.players[3].hp = 1;
  ok(handleAIStep(state, 1));
  assert.equal(state.players[3].s7180.truyenNghe?.mode, 'THU');

  const lethal = board(75);
  lethal.players[1].hp = 1;
  lethal.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, "Đen")];
  ok(handleAIStep(lethal, 1));
  assert.equal(lethal.activeCard?.targetSeat, 2, 'Không dùng Truyền Nghệ chặn đòn kết liễu');
}

// Tây Phu không Huyết Chiến địch đầy bài khi chỉ có 1 Trảm; đánh địch ít bài.
{
  const state = board(28);
  state.players[1].hand = Array.from({ length: 5 }, (_, i) => card(`enemy-${i}`, S.DODGE));
  state.players[2].hand = Array.from({ length: 5 }, (_, i) => card(`enemy3-${i}`, S.DODGE));
  state.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, "Đen"),
    card('wine-a', S.WINE, C.BASIC, "Xanh Dương"), card('wine-b', S.WINE, C.BASIC, "Cam")];
  state.slashesUsedThisTurn = 1;
  ok(handleAIStep(state, 1));
  assert.notEqual(state.phase, 'AWAIT_DUEL');

  const weak = board(28);
  weak.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, "Đen"),
    card('wine-a', S.WINE, C.BASIC, "Xanh Dương"), card('wine-b', S.WINE, C.BASIC, "Cam")];
  weak.slashesUsedThisTurn = 1;
  ok(handleAIStep(weak, 1));
  assert.equal(weak.phase, 'AWAIT_DUEL');
}

// Thiên Cảm không đổi mất Trầm Ảo đang dùng tốt lên địch.
{
  const state = board(24);
  state.players[0].hand = [card('acedia', S.ACEDIA, C.DELAYED_SCROLL)];
  ok(handleAIStep(state, 1));
  assert(state.players.some((p) => p.judgements.some((c) => c.id === 'acedia')));
}

// Sát Thát trả cost rẻ, giữ Đào/Đỡ.
{
  const state = board(62);
  state.players[1].hand = [card('e1', S.DODGE), card('e2', S.ATTACK_NORMAL), card('e3', S.EX_NIHILO, C.INSTANT_SCROLL)];
  state.players[0].hand = [card('peach', S.PEACH), card('dodge', S.DODGE), card('wine', S.WINE, C.BASIC, "Xanh Dương")];
  ok(handleAIStep(state, 1));
  assert(state.players[0].hand.some((c) => c.id === 'peach'));
  assert(state.players[0].hand.some((c) => c.id === 'dodge'));
  assert(!state.players[0].hand.some((c) => c.id === 'wine'));
  assert(state.players[0].s6170.satThatMark?.targetSeat === 2);
}

// Khắc Bia: không nhặt lá yếu khi chưa có Bia; dùng Bia tốt nhất.
{
  const state = board(68);
  const weak = card('weak', S.DAI_HONG_THUY, C.DELAYED_SCROLL, "Xanh Dương");
  const strong = card('strong', S.EX_NIHILO, C.INSTANT_SCROLL);
  assert.equal(aiShouldCollectKhacBia(state.players[0], weak, state), false);
  assert.equal(aiShouldCollectKhacBia(state.players[0], strong, state), true);
  state.players[0].s6170.khacBia = [card('bia-acedia', S.ACEDIA, C.DELAYED_SCROLL), strong];
  ok(handleAIStep(state, 1));
  assert(state.actionHistory.some((a) => a.type === 'KHAC_BIA_USE' && a.description.includes('strong')));
}

// Chiêu Dụ nhắm địch sắp hành động và nhiều bài, không chỉ địch ít máu.
{
  const state = board(70);
  state.players[1].hand = Array.from({ length: 4 }, (_, i) => card(`threat-${i}`, S.ATTACK_NORMAL));
  state.players[2].hp = 1;
  state.players[0].hand = [card('peach', S.PEACH), card('wine', S.WINE, C.BASIC, "Xanh Dương")];
  ok(handleAIStep(state, 1));
  assert.equal(state.players[0].s6170.chieuDu?.targetSeat, 2);
  assert(state.players[0].hand.some((c) => c.id === 'peach'));
}

// Sứ Giả đưa lá rẻ, lấy trang bị giá trị cao.
{
  const state = board(70);
  state.players[0].usedSkills.SuGia = false;
  state.players[1].equipments = [
    card('armor', S.ARMOR, C.EQUIPMENT, "Xanh Dương"),
    { ...card('gun', S.WEAPON, C.EQUIPMENT, "Đen"), name: 'Súng Thần Công Hồ Triều', range: 5 },
  ];
  state.players[0].hand = [card('peach', S.PEACH), card('wine', S.WINE, C.BASIC, "Xanh Dương")];
  ok(handleAIStep(state, 1));
  assert(state.players[0].hand.some((c) => c.id === 'gun'));
  assert(state.players[0].hand.some((c) => c.id === 'peach'));
  assert(state.players[1].hand.some((c) => c.id === 'wine'));
}

// Trận Pháp chọn mục tiêu thứ hai.
{
  const state = board(82);
  state.players[1].equipments = [card('eq2', S.ARMOR, C.EQUIPMENT, "Xanh Dương")];
  state.players[2].equipments = [card('eq3', S.WEAPON, C.EQUIPMENT, "Đen")];
  state.players[0].hand = [card('dismantle', S.DISMANTLE, C.INSTANT_SCROLL, "Xanh Dương")];
  ok(handleAIStep(state, 1));
  assert(state.tranPhapSecondTarget?.secondSeat === 2 || state.tranPhapSecondTarget?.secondSeat === 3);
  assert(state.actionHistory.some((a) => a.type === 'TRAN_PHAP_TRIGGERED'));
}

// Vương Triều: hoán đổi vai ẩn không đổi quyết định; Vua công khai vẫn ưu tiên.
{
  const decisions = [];
  for (const roles of [
    ['KING', 'LOYALIST', 'REBEL', 'REBEL', 'SPY'],
    ['KING', 'SPY', 'REBEL', 'REBEL', 'LOYALIST'],
  ]) {
    const state = board(2, 'dynasty_5');
    state.players.forEach((p, i) => { p.role = roles[i]; });
    state.turnSeat = 3;
    state.players[2].isAI = true;
    state.players[0].hp = 4; state.players[1].hp = 1;
    state.players[2].equipments = [{ ...card('bow', S.WEAPON, C.EQUIPMENT, "Đen"), range: 5 }];
    state.players[2].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, "Đen")];
    ok(handleAIStep(state, 3));
    decisions.push(state.activeCard?.targetSeat);
  }
  assert.deepEqual(decisions, [1, 1]);

  const kingDecisions = [];
  for (const roles of [
    ['KING', 'REBEL', 'LOYALIST', 'REBEL', 'SPY'],
    ['KING', 'LOYALIST', 'REBEL', 'REBEL', 'SPY'],
  ]) {
    const state = board(2, 'dynasty_5');
    state.players.forEach((p, i) => { p.role = roles[i]; });
    state.players[1].hp = 1; state.players[2].hp = 4;
    state.players[0].hand = [card('slash', S.ATTACK_NORMAL, C.BASIC, "Đen")];
    ok(handleAIStep(state, 1));
    kingDecisions.push(state.activeCard?.targetSeat);
  }
  assert.deepEqual(kingDecisions, [2, 2], 'Vua AI không được biết exact vai ẩn');
}

// Prompt Mật Hiệu: lá Đỏ dưới địch thì hoãn, lá Đen thì phát.
{
  for (const [suit, shouldFire] of [["Đỏ", false], ["Đen", true]]) {
    const state = board(73);
    state.phase = 'AWAIT_SKILL_7180'; state.waitingTargetSeat = 1;
    state.players[0].s7180.matHieu = { ownerSeat: 1, targetSeat: 2, card: card('mh', S.WINE, C.BASIC, suit), hoan: false, due: true };
    state.pendingSkill7180 = { skill: 'MAT_HIEU', ownerSeat: 1, targetSeat: 2 };
    const before = state.players[1].hp;
    ok(handleAIReaction(state, 1));
    assert.equal(state.players[1].hp < before, shouldFire);
  }
}

// Prompt Nghiêm Hình niêm phong loại bài giá trị cao.
{
  const state = board(93);
  state.phase = 'AWAIT_SKILL_6170'; state.waitingTargetSeat = 1;
  state.players[1].hand = [card('slash', S.ATTACK_NORMAL), card('draw', S.EX_NIHILO, C.INSTANT_SCROLL),
    card('aoe', S.ARROW_RAIN, C.INSTANT_SCROLL)];
  state.pendingSkill6170 = { skill: 'NGHIEM_HINH_CHOICE', ownerSeat: 1, targetSeat: 2, kinds: ['BASIC', 'SCROLL'] };
  ok(handleAIReaction(state, 1));
  assert.equal(state.players[1].s91100.seal?.kind, 'SCROLL');
}

// Dũng Tướng là đổi lá Đen thành Huyết Chiến, không phải skill no-op gây treo.
{
  const state = board(93);
  state.players[1].hand = [];
  state.players[0].hand = [card('black-wine', S.WINE, C.BASIC, "Đen"),
    card('slash', S.ATTACK_NORMAL, C.BASIC, "Đỏ")];
  ok(handleAIStep(state, 1));
  assert.notEqual(state.phase, 'PLAY', 'Dũng Tướng phải mở Huyết Chiến/Diệu Kế, không đứng yên');
  assert(!state.players[0].hand.some((c) => c.id === 'black-wine'));
}

// Chế Nỏ toggle thật qua handleUseSkill/AI plan, không success no-op.
{
  const state = board(1);
  state.players[0].hand = [card('black-wine', S.WINE, C.BASIC, "Đen")];
  ok(handleAIStep(state, 1));
  assert.equal(state.players[0].activeSkills?.['Chế Nỏ'], true);
}


console.log('PASS: Quân Sư AI priority decisions and dynasty fairness');
