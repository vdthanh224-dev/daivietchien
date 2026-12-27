// Test khôi phục lựa chọn Sát Thát / Khắc Bia / Chiêu Dụ (Ngự Sử Đài bác).
// Chạy: node test_skill_choice_6170.mjs
import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleRespondAction, handleUseSkill,
  handleAIReaction, executeFallbackReactionForSeat, sanitizeGameStateForClient,
  tickGameState } from "./functions/game-engine/src/gameEngine.js";

let pass = 0;
const ok = (name) => { pass++; console.log("✅", name); };
function card(id, name, subType, suit = "Spade", rank = 7, category = 0) {
  return { id, name, subType, suit, rank, category };
}
const slash = (id) => card(id, "Trảm", 1, "Spade");
const dodge = (id) => card(id, "Đỡ", 2, "Heart");
function game(heroes, aiSeats = []) {
  const s = initGame("choice-" + Math.random(),
    heroes.map((h, i) => ({ seat: i + 1, heroId: h, isAI: aiSeats.includes(i + 1) })));
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 0;
  for (const p of s.players) { p.hand = []; p.equipments = []; p.judgements = []; }
  return s;
}
const P = (s, seat) => s.players.find((p) => p.seat === seat);

// Sát Thát: từ chối chọn -> mặc định đánh dấu lá giá trị cao nhất, không treo
{
  const s = game(["HERO_62", "HERO_10", "HERO_11", "HERO_15"]);
  P(s, 1).hand = [dodge("c1")];
  P(s, 2).hand = [slash("e1"), dodge("e2")];
  let r = handleUseSkill(s, 1, "Sát Thát", 2, null, {});
  assert.equal(r.success, true, r.error);
  assert.equal(s.pendingSkill6170.skill, "SAT_THAT_MARK");
  // Người khác không thấy options (bài tay địch)
  const viewOther = sanitizeGameStateForClient(s, 3);
  assert.equal(viewOther.skill6170Prompt.options.length, 0, "options bị lộ cho người khác");
  const viewOwner = sanitizeGameStateForClient(s, 1);
  assert.equal(viewOwner.skill6170Prompt.options.length, 2);
  r = handleRespondAction(s, 1, false, null);
  assert.equal(r.success, true, r.error);
  assert.equal(s.phase, "PLAY");
  assert.ok(P(s, 1).s6170.satThatMark.cardId, "mặc định vẫn đánh dấu");
  ok("Sát Thát chọn thật + ẩn options + mặc định khi từ chối");
}
// Sát Thát: AI tự đánh dấu ngay, không prompt
{
  const s = game(["HERO_62", "HERO_10", "HERO_11", "HERO_15"], [1]);
  P(s, 1).hand = [dodge("c1")];
  P(s, 2).hand = [slash("e1"), dodge("e2")];
  const r = handleUseSkill(s, 1, "Sát Thát", 2, null, {});
  assert.equal(r.success, true, r.error);
  assert.equal(s.phase, "PLAY");
  assert.ok(P(s, 1).s6170.satThatMark.cardId);
  ok("Sát Thát AI tự chọn hợp lệ");
}
// Khắc Bia: từ chối nhặt -> lá vào chồng bỏ, không thành Bia
{
  const s = game(["HERO_68", "HERO_10", "HERO_11", "HERO_15"]);
  P(s, 1).hand = [card("ex1", "Dụng Binh Như Thần", 13, "Heart", 7, 2)];
  let r = handlePlayCard(s, 1, "ex1", 0);
  assert.equal(r.success, true, r.error);
  assert.equal(s.pendingSkill6170?.skill, "KHAC_BIA_COLLECT");
  r = handleRespondAction(s, 1, true, "DECLINE");
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).s6170?.khacBia?.length || 0, 0);
  assert.ok(s._discard.some((c) => c.id === "ex1"), "lá phải vào chồng bỏ");
  assert.equal(s.phase, "PLAY");
  ok("Khắc Bia từ chối nhặt Bia");
}
// Khắc Bia: hết giờ (fallback) -> tự khắc, không treo
{
  const s = game(["HERO_68", "HERO_10", "HERO_11", "HERO_15"]);
  P(s, 1).hand = [card("ex1", "Dụng Binh Như Thần", 13, "Heart", 7, 2)];
  handlePlayCard(s, 1, "ex1", 0);
  assert.equal(s.pendingSkill6170?.skill, "KHAC_BIA_COLLECT");
  const r = executeFallbackReactionForSeat(s, 1, P(s, 1));
  assert.ok(!r?.error, r?.error);
  assert.equal(P(s, 1).s6170.khacBia.length, 1);
  assert.equal(s.phase, "PLAY");
  ok("Khắc Bia hết giờ tự khắc");
}
// Chiêu Dụ: địch người thật gây sát thương -> tự chọn bỏ trang bị
{
  const s = game(["HERO_70", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [dodge("c1")];
  let r = handleUseSkill(s, 1, "Chiêu Dụ", 2);
  assert.equal(r.success, true, r.error);
  // Địch (ghế 2) Trảm ghế 1 kề bên, gây sát thương -> phá Chiêu Dụ
  s.turnSeat = 2; s.phase = "PLAY";
  P(s, 2).hand = [slash("s1"), dodge("h1"), dodge("h2"), dodge("h3")];
  P(s, 2).equipments = [card("eq1", "Giáp Đồng Sơn Vi", 7, "Spade", 7, 1)];
  P(s, 1).hand = [];
  r = handlePlayCard(s, 2, "s1", 1);
  assert.equal(r.success, true, r.error);
  if (s.phase === "AWAIT_SLASH_DEFENSE") r = handleRespondAction(s, 1, false, null);
  tickGameState(s);
  assert.equal(s.pendingSkill6170?.skill, "CHIEU_DU_PENALTY", `phase=${s.phase}`);
  assert.equal(s.waitingTargetSeat, 2);
  const handBefore = P(s, 2).hand.length;
  r = handleRespondAction(s, 2, true, "EQUIP:eq1");
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 2).equipments.length, 0, "trang bị đã chọn bị bỏ");
  assert.equal(P(s, 2).hand.length, handBefore, "bài tay giữ nguyên");
  assert.equal(s.phase, "PLAY");
  ok("Chiêu Dụ địch tự chọn bỏ trang bị");
}
// Chiêu Dụ: địch tự chọn từng lá tay (2 lần, final38)
{
  const s = game(["HERO_70", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [dodge("c1")];
  handleUseSkill(s, 1, "Chiêu Dụ", 2);
  s.turnSeat = 2; s.phase = "PLAY";
  P(s, 2).hand = [slash("s1"), dodge("h1"), dodge("h2"), dodge("h3"), dodge("h4")];
  P(s, 1).hand = [];
  handlePlayCard(s, 2, "s1", 1);
  if (s.phase === "AWAIT_SLASH_DEFENSE") handleRespondAction(s, 1, false, null);
  tickGameState(s);
  assert.equal(s.pendingSkill6170?.skill, "CHIEU_DU_PENALTY");
  for (const id of ["h4", "h3"]) {
    const r = handleRespondAction(s, 2, true, `HAND:${id}`);
    assert.equal(r.success, true, r.error);
  }
  assert.deepEqual(P(s, 2).hand.map((c) => c.id), ["h1", "h2"], "chỉ còn lá không chọn");
  assert.equal(s.phase, "PLAY");
  ok("Chiêu Dụ địch tự chọn 2 lá tay");
}
// Chiêu Dụ: hết giờ -> tự bỏ 2 lá ít giá trị nhất, không treo
{
  const s = game(["HERO_70", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [dodge("c1")];
  handleUseSkill(s, 1, "Chiêu Dụ", 2);
  s.turnSeat = 2; s.phase = "PLAY";
  P(s, 2).hand = [slash("s1"), dodge("h1"), dodge("h2"), dodge("h3"), dodge("h4")];
  P(s, 1).hand = [];
  handlePlayCard(s, 2, "s1", 1);
  if (s.phase === "AWAIT_SLASH_DEFENSE") handleRespondAction(s, 1, false, null);
  tickGameState(s);
  assert.equal(s.pendingSkill6170?.skill, "CHIEU_DU_PENALTY");
  const r = executeFallbackReactionForSeat(s, 2, P(s, 2));
  assert.ok(!r?.error, r?.error);
  assert.equal(P(s, 2).hand.length, 2);
  assert.equal(s.phase, "PLAY");
  ok("Chiêu Dụ hết giờ mặc định");
}
// Chiêu Dụ: địch AI gây sát thương -> tự trả giá ngay, không prompt
{
  const s = game(["HERO_70", "HERO_11", "HERO_12", "HERO_15"], [2]);
  P(s, 1).hand = [dodge("c1")];
  handleUseSkill(s, 1, "Chiêu Dụ", 2);
  s.turnSeat = 2; s.phase = "PLAY";
  P(s, 2).hand = [slash("s1"), dodge("h1"), dodge("h2"), dodge("h3"), dodge("h4")];
  P(s, 1).hand = [];
  handlePlayCard(s, 2, "s1", 1);
  if (s.phase === "AWAIT_SLASH_DEFENSE") handleRespondAction(s, 1, false, null);
  tickGameState(s);
  assert.notEqual(s.pendingSkill6170?.skill, "CHIEU_DU_PENALTY");
  assert.equal(P(s, 2).hand.length, 2, "AI đã tự bỏ 2 lá");
  ok("Chiêu Dụ AI tự trả giá");
}
console.log(`PASS ${pass}`);
