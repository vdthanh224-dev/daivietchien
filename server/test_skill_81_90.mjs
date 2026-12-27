// Test skill tướng 81-90 (bản thật từ đợt triển khai 2026-12-26, đưa vào repo
// deploy theo lệnh sửa mục Ngự Sử Đài bác; trước đây test nằm ngoài repo nên
// commit 09f3453 thiếu test). Chạy: node test_skill_81_90.mjs
import assert from "node:assert";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.join(here, "functions/game-engine/src");
const engine = await import(pathToFileURL(path.join(serverDir, "gameEngine.js")).href);
const heroes = await import(pathToFileURL(path.join(serverDir, "heroes.js")).href);
const {
  initGame, handleUseSkill, handlePlayCard, handleRespondAction, handleAIStep,
  handleAIReaction, executeFallbackReactionForSeat, sanitizeGameStateForClient,
  hydrateGameState, getDistance, getHandLimit, continueTurnStart, applyDamageToPlayer
} = engine;

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`ok - ${name}`); }
  catch (err) { console.error(`FAIL - ${name}\n  ${err.stack}`); process.exitCode = 1; }
}
// category: 0 basic, 1 equipment, 2 instant scroll, 3 delayed scroll
// subType: 0 slash, 1 fire, 2 water, 3 dodge, 4 peach, 5 wine, 6 weapon,
// 7 armor, 10 dieu ke, 11 vuon khong, 14 huyet chien, 17 giac toi
let seq = 0;
const C = (name, suit, category, subType, extra = {}) =>
  ({ id: `T${++seq}_${name}`, name, suit, rank: 5, category, subType, desc: "", range: 1, distMod: 0, ...extra });
const slash = (suit = "Spade") => C("Trảm", suit, 0, 0);
const waterSlash = () => C("Trảm - Thủy", "Spade", 0, 2);
const dodge = () => C("Đỡ", "Heart", 0, 3);
const wine = () => C("Hủ Rượu", "Diamond", 0, 5);
const peach = () => C("Bánh Chưng", "Heart", 0, 4);
const scroll = (name = "Dụng Binh Như Thần", suit = "Heart") => C(name, suit, 2, 13);
const equip = (name = "Giáp Đồng Sơn Vi", subType = 7) => C(name, "Spade", 1, subType);

function makeGame(heroIds, opts = {}) {
  const teams = ["dragon", "phoenix", "phoenix", "dragon"];
  const state = initGame("test-room", heroIds.map((heroId, i) => ({
    seat: i + 1, heroId, teamId: teams[i], isAI: Boolean(opts.ai?.includes(i + 1))
  })), "2v2", { firstTeamId: "dragon" });
  state._deck = Array.from({ length: 40 }, () => C("Trảm", "Spade", 0, 0));
  state._discard = [];
  state.deckCount = state._deck.length;
  state.discardCount = 0;
  for (const p of state.players) { p.hand = []; p.equipments = []; p.judgements = []; }
  state.phase = "PLAY";
  state.turnSeat = 1;
  state.slashesUsedThisTurn = 0;
  return state;
}
const P = (state, seat) => state.players.find((p) => p.seat === seat);
function totalCards(state) {
  let n = state._deck.length + state._discard.length;
  for (const p of state.players) {
    n += p.hand.length + p.equipments.length + p.judgements.length;
    if (p.skillState8190?.khuMat) n += 1;
    if (p.skillState8190?.maYen) n += 1;
  }
  if (state.pendingSkill8190?.card) n += 1;
  return n;
}
function turnStart(state, seat) {
  state.turnSeat = seat;
  state.turnStart = { seat, judgementCards: [], judgementIndex: 0, skipDraw: false, skipPlay: false, drawCount: 2 };
  return continueTurnStart(state);
}

test("đăng ký tướng 81-90 + 20 skill", () => {
  const expect = {
    81: ["Đặng Dung", 5, "MAI_KIEM", "DA_TAP"], 82: ["Đặng Tất", 4, "TRAN_PHAP", "VAY_THANH"],
    83: ["Nguyễn Cảnh Chân", 5, "MAT_THU", "GIAU_TIN"], 84: ["Nguyễn Cảnh Dị", 6, "KY_BINH", "DANH_UP"],
    85: ["Nguyễn Biểu", 6, "TRINH_TIET", "CAU_PHONG"], 86: ["Lê Lợi", 3, "THUAN_THIEN_LE", "BINH_NGO_LE"],
    87: ["Nguyễn Trãi", 4, "BINH_NGO", "TAM_CONG"], 88: ["Lê Lai", 5, "LIEU_THAN_LE", "AO_BAO_LE"],
    89: ["Trần Nguyên Hãn", 6, "THUY_QUAN", "DOT_THUYEN"], 90: ["Lưu Nhân Chú", 5, "PHUC_BINH_LUU", "DEM_TAP"]
  };
  for (const [num, [name, hp, s1, s2]] of Object.entries(expect)) {
    const hero = heroes.HEROES[`HERO_${num}`];
    assert.equal(hero.name, name); assert.equal(hero.maxHp, hp);
    assert.deepEqual(hero.skills, [s1, s2]);
    assert.ok(heroes.SKILLS[s1] && heroes.SKILLS[s2], `${s1}/${s2} có mô tả`);
    assert.equal(heroes.normalizeHeroId(num), `HERO_${num}`);
    assert.equal(heroes.normalizeHeroId("", name), `HERO_${num}`);
  }
});

test("81 Mài Kiếm: Hủ Rượu như Trảm không thể Đỡ", () => {
  const st = makeGame(["HERO_81", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 1).hand = [wine()]; P(st, 2).hand = [dodge()];
  const before = totalCards(st);
  const res = handleUseSkill(st, 1, "MAI_KIEM", 2, P(st, 1).hand[0].id);
  assert.ok(!res.error, res.error);
  assert.equal(st.phase, "PLAY"); // không hỏi Đỡ
  assert.equal(P(st, 2).hp, 3);
  assert.equal(totalCards(st), before);
});

test("81 Dạ Tập: đặt dấu Lửa, đầu lượt sau dập lửa / đốt trang bị", () => {
  const st = makeGame(["HERO_81", "HERO_10", "HERO_10", "HERO_10"]);
  const armor = equip(); P(st, 2).equipments = [armor];
  P(st, 1).hand = [scroll()]; P(st, 2).hand = [slash(), slash(), slash()];
  let res = handleUseSkill(st, 1, "DA_TAP", 2, P(st, 1).hand[0].id);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 2).skillState8190.fireMark.equipId, armor.id);
  turnStart(st, 1);
  assert.equal(st.phase, "AWAIT_SKILL_8190");
  assert.equal(st.skill8190Prompt.skill, "DA_TAP");
  assert.equal(st.skill8190Prompt.ownerSeat, 2);
  res = handleRespondAction(st, 2, true, null); // bỏ 2 dập lửa
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 2).equipments.length, 1);
  assert.equal(P(st, 2).hand.length, 1);
  assert.equal(st.phase, "PLAY");
  // Lần 2: để cháy
  P(st, 1).usedSkills = {}; P(st, 1).hand = [scroll()];
  handleUseSkill(st, 1, "DA_TAP", 2, P(st, 1).hand[0].id);
  turnStart(st, 1);
  handleRespondAction(st, 2, false, null);
  assert.equal(P(st, 2).equipments.length, 0);
});

test("82 Trận Pháp: Vườn Không chọn 2 mục tiêu", () => {
  const st = makeGame(["HERO_82", "HERO_10", "HERO_10", "HERO_10"]);
  const vk = C("Vườn Không Nhà Trống", "Club", 2, 11);
  P(st, 1).hand = [vk]; P(st, 2).hand = [slash()]; P(st, 3).hand = [slash(), dodge()];
  let res = handlePlayCard(st, 1, vk.id, 2, { targetSeats: [2, 3] });
  assert.ok(!res.error, res.error);
  // Có thể qua chuỗi Diệu Kế: không ai có Diệu Kế nên vào chọn bài ngay
  assert.equal(st.phase, "AWAIT_TARGET_CARD", st.phase);
  assert.equal(st.targetCardSelection.targetSeat, 2);
  res = handleRespondAction(st, 1, true, null, st.targetCardSelection.options[0].token);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 2).hand.length, 0);
  assert.equal(st.phase, "AWAIT_TARGET_CARD");
  assert.equal(st.targetCardSelection.targetSeat, 3);
  handleRespondAction(st, 1, true, null, st.targetCardSelection.options[0].token);
  assert.equal(P(st, 3).hand.length, 1);
  assert.equal(st.phase, "PLAY");
});

test("82 Vây Thành: dấu Vây giảm trữ bài/khoảng cách, không tự gỡ (buff 40/60), phá vây", () => {
  const st = makeGame(["HERO_82", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 1).hand = [slash(), slash()];
  const limitBefore = getHandLimit(P(st, 3));
  const distBefore = getDistance(st, 4, 3); // đồng minh của 1 tới 3
  let res = handleUseSkill(st, 1, "VAY_THANH", 3, P(st, 1).hand[0].id);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 3).skillState8190.vayMarks.length, 1);
  assert.equal(getHandLimit(P(st, 3)), limitBefore - 1);
  assert.equal(getDistance(st, 4, 3), Math.max(1, distBefore - 1));
  // Buff luật 40/60 (sau đợt 81-90): dấu Vây KHÔNG còn tự gỡ đầu lượt.
  turnStart(st, 1);
  assert.equal(P(st, 3).skillState8190.vayMarks.length, 1);
  // Phá vây: địch gây sát thương cho Đặng Tất thì gỡ hết dấu của mình.
  P(st, 1).usedSkills = {};
  applyDamageToPlayer(st, 1, 1, "test", "NORMAL", false, { attackerSeat: 3 });
  assert.equal(P(st, 3).skillState8190.vayMarks.length, 0);
});

test("83 Mật Thư: lá úp Đỏ giảm 1 sát thương", () => {
  const st = makeGame(["HERO_83", "HERO_10", "HERO_10", "HERO_10"]);
  const mt = C("Miếng Trầu", "Đỏ", 0, 5);
  P(st, 1).hand = [mt, wine(), wine()];
  let res = handleUseSkill(st, 1, "Mật Thư", 0, mt.id);
  assert.ok(!res.error, res.error);
  const hp = P(st, 1).hp;
  applyDamageToPlayer(st, 1, 2, "test", "NORMAL", false, { attackerSeat: 2 });
  assert.equal(P(st, 1).hp, hp - 1);
});

test("83 Giấu Tin: lá úp không Đỏ đưa cho người bạn", () => {
  const st = makeGame(["HERO_83", "HERO_10", "HERO_10", "HERO_10"]);
  const mt = C("Miếng Trầu", "Đen", 0, 5);
  P(st, 1).chua35 = { matThuCard: mt };
  applyDamageToPlayer(st, 1, 1, "test", "NORMAL", false, { attackerSeat: 2 });
  assert.ok(P(st, 4).hand.some((c) => c.id === mt.id));
});

test("84 Kỳ Binh: Trảm xa không bị Đỡ bằng lá Đen", () => {
  const st = makeGame(["HERO_84", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 1).equipments = [equip("Giáp Da", 7)];
  let res = handleUseSkill(st, 1, "Đánh Úp", 0);
  assert.ok(!res.error, res.error);
  const s = slash(); P(st, 1).hand = [s];
  const dBlack = C("Đỡ", "Đen", 0, 3); P(st, 3).hand = [dBlack];
  const hp3 = P(st, 3).hp;
  res = handlePlayCard(st, 1, s.id, 3);
  assert.ok(!res.error, res.error);
  const r2 = handleRespondAction(st, 3, true, dBlack.id);
  assert.ok(r2.error || P(st, 3).hp < hp3);
});

test("84 Đánh Úp: bỏ trang bị, Trảm không giới hạn khoảng cách", () => {
  const st = makeGame(["HERO_84", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 1).equipments = [equip("Giáp Da", 7)];
  const res = handleUseSkill(st, 1, "Đánh Úp", 0);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 1).equipments.length, 0);
  const s = slash(); P(st, 1).hand = [s]; P(st, 3).hand = [];
  assert.ok(!handlePlayCard(st, 1, s.id, 3).error);
});

test("85 Trinh Tiết: bị Huyết Chiến không ra Trảm, kẻ phát động bỏ 1", () => {
  const st = makeGame(["HERO_10", "HERO_85", "HERO_10", "HERO_10"]);
  const duel = C("Huyết Chiến", "Diamond", 2, 14);
  P(st, 1).hand = [duel, slash(), dodge()];
  let res = handlePlayCard(st, 1, duel.id, 2);
  assert.ok(!res.error, res.error);
  assert.equal(st.phase, "AWAIT_DUEL");
  res = handleRespondAction(st, 2, false, null);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 2).hp, 6); // maxHp 6 final38, không mất máu
  assert.equal(P(st, 1).hand.length, 1);
  assert.equal(st.phase, "PLAY");
});

test("85 Cầu Phong: nhận Cẩm Nang rút 2 / nhận cơ bản trả 1 / từ chối", () => {
  const mk = (letter) => {
    const st = makeGame(["HERO_85", "HERO_10", "HERO_10", "HERO_10"]);
    P(st, 1).hand = [letter]; P(st, 2).hand = [slash(), dodge()];
    const res = handleUseSkill(st, 1, "CAU_PHONG", 2, letter.id);
    assert.ok(!res.error, res.error);
    assert.equal(st.phase, "AWAIT_SKILL_8190");
    return st;
  };
  let st = mk(scroll());
  handleRespondAction(st, 2, true, null);
  assert.equal(P(st, 2).hand.length, 3);
  assert.equal(P(st, 1).hand.length, 2);
  st = mk(slash());
  const giveBack = P(st, 2).hand[0].id;
  handleRespondAction(st, 2, true, giveBack);
  assert.equal(P(st, 1).hand.length, 1);
  assert.equal(P(st, 1).hand[0].id, giveBack);
  st = mk(scroll());
  const letterId = st.pendingSkill8190.card.id;
  handleRespondAction(st, 2, false, null);
  assert.equal(P(st, 2).hand.length, 1);
  assert.equal(P(st, 1).hand[0].id, letterId);
});

test("86 Thuận Thiên: Trảm bằng kiếm bị Đỡ, mục tiêu bỏ 1 lá", () => {
  const st = makeGame(["HERO_86", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 1).equipments = [C("Kiếm Thuận Thiên", "Đen", 1, 6, { range: 3 })];
  const s = slash(); P(st, 1).hand = [s];
  const d = dodge(); P(st, 2).hand = [d, wine()];
  assert.ok(!handlePlayCard(st, 1, s.id, 2).error);
  assert.ok(!handleRespondAction(st, 2, true, d.id).error);
  assert.equal(P(st, 2).hand.length, 0);
});

test("86 Bình Ngô: gây sát thương địch máu cao nhất, đồng minh hồi 1", () => {
  const st = makeGame(["HERO_86", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 4).hp = 2; P(st, 2).hp = 5; P(st, 3).hp = 3;
  applyDamageToPlayer(st, 2, 1, "test", "NORMAL", false, { attackerSeat: 1 });
  assert.equal(P(st, 4).hp, 3);
});

test("87 Bình Ngô + Tâm Công loại trừ, dấu Dụ Hàng đầu lượt/đủ 3", () => {
  const st = makeGame(["HERO_87", "HERO_10", "HERO_10", "HERO_10"]);
  const a = scroll(), b = scroll("Vườn Không Nhà Trống", "Club");
  b.subType = 11;
  P(st, 1).hand = [a, b]; P(st, 2).hand = [slash(), dodge(), peach()];
  let res = handleUseSkill(st, 1, "BINH_NGO", 2, `${a.id}|${b.id}`);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 2).hand.length, 0);
  res = handleUseSkill(st, 1, "TAM_CONG", 2, null);
  assert.ok(res.error, "Tâm Công bị chặn cùng lượt Bình Ngô");
  // Tâm Công + đầu lượt bỏ bài gỡ dấu
  const st2 = makeGame(["HERO_87", "HERO_10", "HERO_10", "HERO_10"]);
  handleUseSkill(st2, 1, "TAM_CONG", 2, null);
  assert.equal(P(st2, 2).skillState8190.duHangMarks.length, 1);
  P(st2, 2).hand = [slash(), dodge()];
  turnStart(st2, 2);
  assert.equal(st2.phase, "AWAIT_SKILL_8190");
  assert.equal(st2.skill8190Prompt.skill, "TAM_CONG");
  handleRespondAction(st2, 2, true, null);
  assert.equal(P(st2, 2).skillState8190.duHangMarks.length, 0);
  // Đủ 3 dấu: giao 2 lá tay
  const st3 = makeGame(["HERO_87", "HERO_10", "HERO_10", "HERO_10"]);
  P(st3, 2).skillState8190.duHangMarks = [1, 1, 1];
  P(st3, 2).hand = [slash(), dodge(), peach()];
  turnStart(st3, 2);
  assert.equal(st3.phase, "AWAIT_SKILL_8190");
  handleRespondAction(st3, 2, true, null);
  assert.equal(P(st3, 2).skillState8190.duHangMarks.length, 0);
  assert.equal(P(st3, 1).hand.length, 2);
});

test("88 Liều Thân gánh chí tử; Áo Bào hồi đầy + buff Trảm", () => {
  const st = makeGame(["HERO_88", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 4).hp = 1; P(st, 1).hp = 2;
  applyDamageToPlayer(st, 4, 3, "test", "NORMAL", false, { attackerSeat: 2 });
  for (let i = 0; i < 12 && st.waitingTargetSeat; i++)
    handleRespondAction(st, st.waitingTargetSeat, false, null);
  assert.equal(P(st, 4).hp, P(st, 4).maxHp);
  assert.equal(P(st, 4).chua35.aoBaoSlashBuff, true);
});

test("89 Thủy Quân: đeo trang bị địch tới bạn +1 khoảng cách", () => {
  const st = makeGame(["HERO_89", "HERO_10", "HERO_10", "HERO_10"]);
  const ar = equip("Giáp Da", 7); P(st, 1).hand = [ar];
  assert.ok(!handlePlayCard(st, 1, ar.id, 0).error);
  assert.ok(getDistance(st, 2, 1) >= 2);
});

test("89 Đốt Thuyền: hủy trang bị địch, địch bỏ 1 lá tay", () => {
  const st = makeGame(["HERO_89", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 2).equipments = [equip("Trường Đao", 6)];
  P(st, 2).hand = [wine()];
  const res = handleUseSkill(st, 1, "Đốt Thuyền", 2);
  assert.ok(!res.error, res.error);
  assert.equal(P(st, 2).equipments.length, 0);
  assert.equal(P(st, 2).hand.length, 0);
});

test("90 Phục Binh: lá úp cùng màu hủy Trảm vào đồng minh", () => {
  const st = makeGame(["HERO_90", "HERO_10", "HERO_10", "HERO_10"]);
  const amb = C("Miếng Trầu", "Đen", 0, 5);
  P(st, 1).hand = [amb, wine(), wine()];
  let res = handleUseSkill(st, 1, "Phục Binh", 0, amb.id);
  assert.ok(!res.error, res.error);
  st.activeCard = slash("Đen");
  const hp4 = P(st, 4).hp;
  applyDamageToPlayer(st, 4, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(st, 4).hp, hp4);
});

test("90 Đêm Tập: lá úp khác màu phản đòn kẻ tấn công", () => {
  const st = makeGame(["HERO_90", "HERO_10", "HERO_10", "HERO_10"]);
  P(st, 1).chua35 = { ambushCard: C("Miếng Trầu", "Đỏ", 0, 5) };
  st.activeCard = slash("Đen");
  const hp2 = P(st, 2).hp;
  applyDamageToPlayer(st, 4, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(st, 2).hp, hp2 - 1);
});

test("sanitize ẩn bài úp Mật Thư/Phục Binh của địch + hydrate roundtrip", () => {
  const st = makeGame(["HERO_83", "HERO_90", "HERO_10", "HERO_10"]);
  const secret = C("Miếng Trầu", "Đỏ", 0, 5); P(st, 1).hand = [secret, wine(), wine()];
  handleUseSkill(st, 1, "Mật Thư", 0, secret.id);
  st.turnSeat = 2; const ambush = C("Miếng Trầu", "Đen", 0, 5);
  P(st, 2).hand = [ambush, wine(), wine()];
  handleUseSkill(st, 2, "Phục Binh", 0, ambush.id);
  const viewEnemy = sanitizeGameStateForClient(st, 3);
  assert.equal(viewEnemy.players[0].chua35Public.matThuCard, null);
  assert.equal(viewEnemy.players[0].chua35Public.matThuCount, 1);
  assert.equal(viewEnemy.players[1].chua35Public.ambushCard, null);
  const viewOwner = sanitizeGameStateForClient(st, 1);
  assert.equal(viewOwner.players[0].chua35Public.matThuCard.id, secret.id);
  const restored = hydrateGameState(JSON.parse(JSON.stringify(st)), "test-room");
  assert.ok(restored);
  assert.equal(P(restored, 1).chua35.matThuCard.id, secret.id);
  assert.equal(P(restored, 2).chua35.ambushCard.id, ambush.id);
});

test("AI: dùng skill chủ động + trả lời prompt + fallback timeout", () => {
  const st = makeGame(["HERO_87", "HERO_10", "HERO_10", "HERO_10"], { ai: [1] });
  P(st, 1).isAI = true;
  P(st, 1).hand = [scroll(), scroll()];
  P(st, 2).hand = [slash(), dodge(), peach(), slash()];
  let res;
  for (let i = 0; i < 4 && st.phase === "PLAY" && st.turnSeat === 1; i++) {
    res = handleAIStep(st, 1);
    assert.ok(!res.error, res.error);
    if (P(st, 2).hand.length < 4 || P(st, 2).skillState8190.duHangMarks.length > 0) break;
  }
  assert.ok(P(st, 2).hand.length < 4 || P(st, 2).skillState8190.duHangMarks.length > 0,
    "AI Nguyễn Trãi dùng Bình Ngô hoặc Tâm Công");
  // AI trả lời prompt Cầu Phong
  const st2 = makeGame(["HERO_85", "HERO_10", "HERO_10", "HERO_10"], { ai: [2] });
  P(st2, 2).isAI = true;
  const letter = scroll(); P(st2, 1).hand = [letter]; P(st2, 2).hand = [slash()];
  handleUseSkill(st2, 1, "CAU_PHONG", 2, letter.id);
  assert.equal(st2.phase, "AWAIT_SKILL_8190");
  const res2 = handleAIReaction(st2, 2);
  assert.ok(!res2.error, res2.error);
  assert.equal(st2.phase, "PLAY");
  // Lê Lợi chữa skill: AI bước không treo, không prompt Chí Linh cũ
  const st3 = makeGame(["HERO_86", "HERO_10", "HERO_10", "HERO_10"], { ai: [1] });
  P(st3, 1).isAI = true;
  P(st3, 1).hand = [slash(), dodge()];
  const res3 = handleAIStep(st3, 1);
  assert.ok(!res3.error, res3.error);
  assert.notEqual(st3.phase, "AWAIT_SKILL_8190");
});

console.log(`\n${passed} tests passed${process.exitCode ? " (có FAIL)" : ""}`);
