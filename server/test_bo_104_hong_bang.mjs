// Bộ 104 lá mới + skill 10 tướng Hồng Bàng Iter6C + AI (Bệ hạ chốt 2026-12-28).
// Chạy: node server/test_bo_104_hong_bang.mjs
import assert from "node:assert/strict";
import { createDeck, createDeck104 } from "./functions/game-engine/src/deck.js";
import { getModeRules } from "./functions/game-engine/src/modeRegistry.js";
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { heroPoolCounts, heroPoolView } from "./hero_pool_100.js";
import { availableHeroIds, heroSkillTabsView } from "./hero_catalog.js";
import {
  initGame, handlePlayCard, handleRespondAction, handleUseSkill, handleEndTurn,
  handleDiscardCards, handleAIStep, handleAIReaction, applyDamageToPlayer,
  getDistance, getHandLimit, thongSoaiSoldierCount, hbProcessQueues, hbSlashBonus,
  tickGameState
} from "./functions/game-engine/src/gameEngine.js";

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log("PASS", name); };
const noRandom = (fn) => { const o = Math.random; Math.random = () => 0.99; try { return fn(); } finally { Math.random = o; } };

// ---------- Bộ bài 104 lá đúng file Excel ----------
ok("bộ 104: 104 lá, 44 loại, 26 lá/màu, số 1-10 không số 0", () => {
  const d = createDeck104();
  assert.equal(d.length, 104);
  assert.equal(new Set(d.map((c) => c.name)).size, 44);
  assert.equal(new Set(d.map((c) => c.id)).size, 104);
  for (const suit of ["Đỏ", "Cam", "Đen", "Xanh Dương"])
    assert.equal(d.filter((c) => c.suit === suit).length, 26, suit);
  assert.ok(d.every((c) => c.rank >= 1 && c.rank <= 10));
  const byName = {};
  for (const c of d) (byName[c.name] ||= []).push(`${c.suit}${c.rank}`);
  const expect = {
    "Trảm": 22, "Trảm - Thủy": 6, "Trảm - Hỏa": 6, "Đỡ": 14, "Bánh Chưng": 6, "Miếng Trầu": 4,
    "Kiếm Thuận Thiên": 1, "Song Cung Mường Nhạ": 2, "Nỏ Thần Kim Quy": 1, "Trường Đao Nam Sơn": 1,
    "Thương Ngâu Lãng Bạc": 1, "Súng Thần Công Hồ Triều": 1, "Thủy Kích Bạch Đằng": 1,
    "Liêm Đao Đống Đa": 1, "Đoản Đao Lam Sơn": 1, "Giáp Đồng Sơn Vi": 1, "Khiên Mây Bện": 1,
    "Áo Bào Hoàng Tộc": 1, "Giáp Tây Sơn": 1, "Voi Chiến Đại Việt": 2, "Ngựa Trắng Thuần Nông": 2,
    "Thuyền Bạch Đằng": 1, "Xích Tâm Tỏa": 2, "Trống Đồng Đông Sơn": 1, "Hổ Phù Trần Triều": 1,
    "Diệu Kế Phá Mưu": 1, "Vườn Không Nhà Trống": 1, "Đột Kích Trộm Lương": 1, "Dụng Binh Như Thần": 1,
    "Huyết Chiến": 1, "Mở Kho Cứu Tế": 1, "Giặc Tới": 1, "Mưa Tên Liên Châu": 1, "Thủy Triều Rút": 3,
    "Mượn Gươm Diệt Địch": 2, "Mở Yến Tiệc": 1, "Hịch Tướng Sĩ": 1, "Khổ Nhục Kế": 1,
    "Tẩu Vi Thượng Sách": 1, "Phủ Để Trừu Tân": 1, "Đại Hồng Thủy": 1, "Cắt Đường Lương": 1,
    "Trầm Ảo Sa Bẫy": 1, "Bãi Cọc Bạch Đằng": 2
  };
  assert.deepEqual(Object.fromEntries(Object.entries(byName).map(([k, v]) => [k, v.length])), expect);
  // Màu/số từng loại đúng sheet 104_La_Chi_Tiet (mẫu khóa cứng + nhóm cơ bản).
  assert.deepEqual(byName["Trảm - Thủy"].sort(), ["Xanh Dương2", "Xanh Dương3", "Xanh Dương4", "Xanh Dương6", "Xanh Dương6", "Xanh Dương7"]);
  assert.deepEqual(byName["Trảm - Hỏa"].sort(), ["Đỏ3", "Đỏ3", "Đỏ4", "Đỏ5", "Đỏ6", "Đỏ8"]);
  assert.deepEqual(byName["Đỡ"].sort(), ["Cam1", "Cam10", "Cam2", "Cam4", "Cam4", "Cam5", "Cam6", "Cam7", "Cam8", "Cam9", "Đỏ2", "Đỏ5", "Đỏ7", "Đỏ9"].sort());
  assert.deepEqual(byName["Bánh Chưng"].sort(), ["Cam8", "Đỏ10", "Đỏ5", "Đỏ7", "Đỏ8", "Đỏ8"].sort());
  assert.deepEqual(byName["Miếng Trầu"].sort(), ["Cam6", "Xanh Dương7", "Đen7", "Đỏ6"].sort());
  assert.deepEqual(byName["Diệu Kế Phá Mưu"], ["Đen10"]);
  assert.deepEqual(byName["Nỏ Thần Kim Quy"], ["Xanh Dương10"]);
  assert.deepEqual(byName["Áo Bào Hoàng Tộc"], ["Đỏ10"]);
  assert.deepEqual(byName["Giáp Đồng Sơn Vi"], ["Xanh Dương9"]);
  assert.deepEqual(byName["Thủy Kích Bạch Đằng"], ["Xanh Dương8"]);
  assert.deepEqual(byName["Liêm Đao Đống Đa"], ["Đỏ6"]);
  assert.deepEqual(byName["Đoản Đao Lam Sơn"], ["Đen6"]);
  assert.deepEqual(byName["Thuyền Bạch Đằng"], ["Xanh Dương8"]);
  assert.deepEqual(byName["Trống Đồng Đông Sơn"], ["Đen6"]);
  assert.deepEqual(byName["Hổ Phù Trần Triều"], ["Cam5"]);
  assert.deepEqual(byName["Hịch Tướng Sĩ"], ["Đỏ9"]);
  assert.deepEqual(byName["Khổ Nhục Kế"], ["Đen4"]);
  assert.deepEqual(byName["Tẩu Vi Thượng Sách"], ["Xanh Dương5"]);
  assert.deepEqual(byName["Phủ Để Trừu Tân"], ["Xanh Dương3"]);
  assert.deepEqual(byName["Đại Hồng Thủy"], ["Xanh Dương9"]);
  assert.deepEqual(byName["Bãi Cọc Bạch Đằng"].sort(), ["Xanh Dương7", "Đen7"].sort());
  const range = Object.fromEntries(d.map((c) => [c.name, c.range]));
  assert.deepEqual([range["Kiếm Thuận Thiên"], range["Nỏ Thần Kim Quy"], range["Trường Đao Nam Sơn"],
    range["Thương Ngâu Lãng Bạc"], range["Súng Thần Công Hồ Triều"], range["Thủy Kích Bạch Đằng"],
    range["Liêm Đao Đống Đa"], range["Đoản Đao Lam Sơn"]], [2, 1, 3, 4, 5, 4, 2, 2]);
  assert.ok(d.find((c) => c.name === "Áo Bào Hoàng Tộc").desc.includes("140"));
  assert.ok(d.find((c) => c.name === "Miếng Trầu").desc.includes("35"));
  assert.ok(d.find((c) => c.name === "Đại Hồng Thủy").desc.includes("210"));
});
ok("quy mô chế độ: 2v2/1v1 104, Vương Triều 5 = 130, 8 người = 208", () => {
  assert.equal(getModeRules("2v2").deckSize, 104);
  assert.equal(getModeRules("1v1").deckSize, 104);
  assert.equal(getModeRules("dynasty_5").deckSize, 130);
  assert.equal(getModeRules("dynasty_8").deckSize, 208);
  assert.equal(getModeRules("quoc_chien").deckSize, 208);
  for (const n of [104, 130, 208]) {
    const d = createDeck(n);
    assert.equal(d.length, n);
    assert.equal(new Set(d.map((c) => c.id)).size, n);
  }
});

// ---------- Tướng + chỉ số ----------
const TABLE = {
  101: ["Lạc Long Quân", 560, 88, 85, 95, 98], 102: ["Âu Cơ", 560, 45, 90, 95, 80],
  103: ["Hùng Vương", 560, 70, 75, 92, 90], 104: ["Sơn Tinh", 560, 95, 70, 60, 85],
  105: ["Thủy Tinh", 560, 95, 65, 45, 90], 106: ["Thánh Gióng", 384, 99, 45, 40, 60],
  107: ["Chử Đồng Tử", 560, 40, 88, 75, 35], 108: ["Mai An Tiêm", 480, 55, 80, 65, 40],
  109: ["Thạch Sanh", 460, 92, 55, 60, 45], 110: ["An Dương Vương", 520, 75, 78, 82, 88]
};
ok("10 tướng Hồng Bàng: chỉ số/máu đúng Iter6C, 2 skill mỗi tướng, nối bể 100", () => {
  for (const [id, [name, hp, vo, tri, chinh, thong]] of Object.entries(TABLE)) {
    const h = HEROES[`HERO_${id}`];
    assert.equal(h.name, name);
    assert.deepEqual(h.stats, { hp, vo, tri, chinh, thong });
    assert.equal(h.skills.length, 2);
    for (const sk of h.skills) assert.ok(SKILLS[sk]?.description?.length > 20, sk);
  }
  assert.deepEqual(availableHeroIds("2v2").filter((i) => i > 100),
    [101, 102, 103, 104, 105, 106, 107, 108, 109, 110]);
  assert.equal(heroPoolView().slice(0, 10).every((e, i) => e.heroId === 101 + i && e.playable), true);
  assert.equal(heroPoolCounts().find((c) => c.faction === "HONG_BANG").playable, 22);
  const tabs = heroSkillTabsView();
  assert.equal(tabs.length, 110);
  assert.ok(tabs[104].tabs[0].text.includes("Tranh Hôn"));
  assert.ok(tabs[109].tabs[2].text.includes("không làm lộ vai"));
});

// ---------- Khung trận ----------
const mk = (ids, opts = {}) => {
  const s = initGame("hb-test", ids.map((n, i) => ({
    seat: i + 1, heroId: `HERO_${n}`, isAI: opts.humanSeat !== i + 1,
    ...(opts.roles ? { role: opts.roles[i] } : {})
  })), opts.mode || "2v2", { firstTeamId: "dragon" });
  s.phase = "PLAY"; s.waitingTargetSeat = 0;
  return s;
};
const P = (s, seat) => s.players.find((p) => p.seat === seat);
const give = (s, seat, name) => {
  let idx = s._deck.findIndex((c) => c.name === name);
  let card = idx >= 0 ? s._deck.splice(idx, 1)[0] : null;
  if (!card) for (const p of s.players) {
    idx = p.hand.findIndex((c) => c.name === name);
    if (idx >= 0) { card = p.hand.splice(idx, 1)[0]; break; }
  }
  assert.ok(card, `còn lá ${name}`);
  P(s, seat).hand.push(card);
  return card;
};
const direct = (s, src, tgt, amount) => noRandom(() =>
  applyDamageToPlayer(s, tgt, amount, "Test", "NORMAL", false,
    { attackerSeat: src, bigScaled: true, skipTriReduction: true, hbDirect: true }));
const slashHit = (s, casterSeat, targetSeat) => noRandom(() => {
  const card = give(s, casterSeat, "Trảm");
  s.turnSeat = casterSeat; s.phase = "PLAY"; s.slashesUsedThisTurn = 0;
  const r = handlePlayCard(s, casterSeat, card.id, targetSeat);
  assert.equal(r?.success, true, r?.error);
  if (s.phase === "AWAIT_SLASH_DEFENSE") handleRespondAction(s, targetSeat, false, null);
});

ok("T1 Lạc Long Quân: Bách Việt +10 Thống/+20 binh, Diệt Yêu +55 xếp hàng", () => {
  const s = mk([101, 105, 106, 110]);
  assert.equal(P(s, 1).hb.bachVietFrom, 1);
  assert.equal(P(s, 4).hb.bachVietFrom, 1);
  assert.equal(thongSoaiSoldierCount(P(s, 4)), Math.ceil((88 + 10) / 10));
  P(s, 1).hand = P(s, 1).hand.slice(0, 3);
  const hp2 = P(s, 2).hp;
  direct(s, 2, 4, 30); // địch đánh người Bách Việt
  assert.equal((s.hbDietYeuQueue || []).length, 1);
  hbProcessQueues(s);
  assert.equal(s.phase, "AWAIT_SLASH_DEFENSE");
  noRandom(() => handleRespondAction(s, 2, false, null));
  const expected = Math.floor((88 + 55) * 100 / (65 + 100)); // Võ+55 qua Trí Thủy Tinh 65
  assert.equal(hp2 - P(s, 2).hp, expected);
});
ok("T2 Âu Cơ: Bọc Trứng chặn chí tử còn 1+35, phản 50; Lên Núi +40/khoảng cách/trữ bài", () => {
  const s = mk([102, 105, 106, 110]);
  assert.equal([1, 4].filter((seat) => P(s, seat).hb.trung).length, 2);
  P(s, 4).hp = 30;
  P(s, 2).hand = []; // cô lập khỏi Tranh Hôn của Thủy Tinh
  const hp2 = P(s, 2).hp;
  direct(s, 2, 4, 100);
  assert.equal(P(s, 4).hp, 36);
  assert.equal(hp2 - P(s, 2).hp, 50);
  assert.equal(P(s, 4).hb.trung, false);
  // Lên Núi: Âu Cơ đầu lượt đã chọn (AI) một người; kiểm bonus + trữ bài + khoảng cách
  const chosen = s.players.find((p) => p.hb.lenNuiFrom === 1);
  assert.ok(chosen, "có người Lên Núi");
  assert.ok(hbSlashBonus(s, chosen, P(s, 2), {}, null) >= 40);
  assert.equal(getHandLimit(chosen) >= 1, true);
});
ok("T3 Hùng Vương: Văn Lang +35, Trống Đồng phản 60 + ép bỏ lá", () => {
  const s = mk([103, 105, 106, 110]);
  assert.equal(P(s, 1).hb.vanLangFrom, 1);
  assert.equal(hbSlashBonus(s, P(s, 1), P(s, 2), {}, null), 35);
  P(s, 1).hand = P(s, 1).hand.slice(0, 3);
  P(s, 2).hand = [give(s, 2, "Đỡ"), give(s, 2, "Trảm"), give(s, 2, "Đỡ")];
  const hp2 = P(s, 2).hp, hand2 = P(s, 2).hand.length;
  slashHit(s, 2, 1); // địch Trảm dân Văn Lang ghế 1
  assert.equal(hp2 - P(s, 2).hp, 60, "phản chấn Trống Đồng 60 trực tiếp");
  assert.ok(P(s, 2).hand.length < hand2, "kẻ Trảm bỏ thêm lá");
});
ok("T4 Sơn Tinh: Dâng Núi ngưỡng 20 giảm 35 phản 65 đẩy xa; Tản Viên +85", () => {
  const s = mk([104, 105, 106, 110]);
  assert.equal(P(s, 1).hb.tanVien, true);
  assert.equal(hbSlashBonus(s, P(s, 1), P(s, 2), {}, null), 85);
  assert.equal(getDistance(s, 2, 1), 2, "địch tới Sơn Tinh +1");
  P(s, 1).hand = P(s, 1).hand.slice(0, 3);
  const hp1 = P(s, 1).hp, hp2 = P(s, 2).hp;
  direct(s, 2, 1, 19); // dưới ngưỡng 20: không kích
  assert.equal(hp1 - P(s, 1).hp, 19);
  assert.equal(P(s, 2).hp, hp2);
  direct(s, 2, 1, 100);
  assert.equal(hp1 - 19 - P(s, 1).hp, 65, "giảm 35");
  assert.equal(hp2 - P(s, 2).hp, 65, "đá lăn phản 65");
  assert.equal(P(s, 2).hb.pushedFarFrom, 1);
});
ok("T5 Thủy Tinh: Dâng Lũ cuối lượt 55 + trữ bài -1; Tranh Hôn chỉ địch hồi máu", () => {
  const s = mk([105, 106, 109, 110]); // Thủy ghế1 đội 1-4, địch ghế2,3
  s.turnSeat = 1; s.phase = "PLAY";
  for (const p of s.players) p.hand = [];
  const hp2 = P(s, 2).hp;
  handleEndTurn(s, 1);
  assert.ok(P(s, 2).hp < hp2 || P(s, 3).hp < 460, "Dâng Lũ gây sát thương địch gần nhất/yếu nhất");
  const victim = [P(s, 2), P(s, 3)].find((p) => p.hb.handLimitPenalty);
  assert.ok(victim, "nạn nhân Dâng Lũ bị trữ bài -1");
  // Tranh Hôn
  const s2 = mk([105, 106, 109, 110]);
  P(s2, 1).hand = P(s2, 1).hand.slice(0, 3);
  P(s2, 4).hp = 400; P(s2, 2).hp = 300; P(s2, 1).hp = 400;
  give(s2, 4, "Bánh Chưng");
  const peachAlly = P(s2, 4).hand.find((c) => c.name === "Bánh Chưng");
  s2.turnSeat = 4; s2.phase = "PLAY";
  noRandom(() => handlePlayCard(s2, 4, peachAlly.id, 4));
  assert.equal(P(s2, 1).hb.tranhHonUsed, false, "đồng minh hồi máu không kích Tranh Hôn");
  give(s2, 2, "Bánh Chưng");
  const peachFoe = P(s2, 2).hand.find((c) => c.name === "Bánh Chưng");
  s2.turnSeat = 2; s2.phase = "PLAY";
  const hp1 = P(s2, 1).hp;
  noRandom(() => handlePlayCard(s2, 2, peachFoe.id, 2));
  assert.equal(P(s2, 1).hb.tranhHonUsed, true);
  assert.equal(P(s2, 1).hp, hp1 + 20, "Thủy Tinh hồi 20");
  assert.equal(P(s2, 2).hp, 300 + 70 - 5, "Tranh Hôn 40 trực tiếp qua Ngựa Sắt giảm 35 còn 5");
});
ok("T6 Thánh Gióng: Ngựa Sắt giảm 35 ngưỡng/cap, Tre Ngà xếp chồng +220", () => {
  const s = mk([106, 105, 109, 110]);
  assert.equal(P(s, 1).hb.nguaSat, true);
  assert.equal(getDistance(s, 1, 3), 1, "khoảng cách tới mọi địch là 1");
  const hp1 = P(s, 1).hp;
  direct(s, 2, 1, 34);
  assert.equal(hp1 - P(s, 1).hp, 34, "dưới 35 không giảm");
  direct(s, 2, 1, 100);
  assert.equal(hp1 - 34 - P(s, 1).hp, 65, "giảm 35 lần 1");
  direct(s, 2, 1, 100);
  direct(s, 2, 1, 100);
  assert.equal(P(s, 1).hb.nguaSatReduceCount, 2, "cap 2 lần/vòng");
  // Tre Ngà đầu lượt: +140 +80 = +220 vào Võ 99
  const s2 = mk([106, 105, 109, 110]);
  P(s2, 1).hand = P(s2, 1).hand.filter((c) => c.name !== "Trảm" && !c.name.startsWith("Trảm -"));
  if (!P(s2, 1).hand.length) give(s2, 1, "Đỡ");
  const cost = P(s2, 1).hand[0];
  s2.turnSeat = 1; s2.phase = "PLAY";
  const hp2 = P(s2, 2).hp;
  const r = noRandom(() => handleUseSkill(s2, 1, "Tre Ngà", 2, cost.id));
  assert.equal(r?.success, true, r?.error);
  assert.equal(s2.phase, "AWAIT_SLASH_DEFENSE");
  noRandom(() => handleRespondAction(s2, 2, false, null));
  assert.equal(hp2 - P(s2, 2).hp, Math.floor((99 + 220) * 100 / (65 + 100)));
});
ok("T7 Chử Đồng Tử: Tiên Dung hồi lan 25 + đầu lượt 25; Gậy Nón ngưỡng 15", () => {
  const s = mk([107, 105, 109, 110]);
  const partner = s.players.find((p) => p.hb.tienDungFrom === 1);
  assert.ok(partner, "có người kết duyên");
  P(s, 1).hp = 400; partner.hp = 400;
  give(s, 1, "Bánh Chưng");
  const peach = P(s, 1).hand.find((c) => c.name === "Bánh Chưng");
  s.turnSeat = 1; s.phase = "PLAY";
  noRandom(() => handlePlayCard(s, 1, peach.id, 1));
  assert.equal(partner.hp, 425, "người kết duyên hồi 25");
  const s2 = mk([107, 105, 109, 110]);
  P(s2, 1).hand = P(s2, 1).hand.slice(0, 3);
  const hp1 = P(s2, 1).hp, hp2 = P(s2, 2).hp, hand1 = P(s2, 1).hand.length;
  direct(s2, 2, 1, 14);
  assert.equal(hp1 - P(s2, 1).hp, 14, "dưới 15 không kích Gậy Nón");
  direct(s2, 2, 1, 100);
  assert.equal(hp1 - 14 - P(s2, 1).hp, 65, "giảm 35");
  assert.equal(hp2 - P(s2, 2).hp, 40, "phản 40");
  assert.equal(P(s2, 1).hand.length, hand1, "bỏ 1 rút 1");
  direct(s2, 2, 1, 100);
  assert.equal(P(s2, 1).hb.gayNonUsed, true, "1 lần/vòng");
});
ok("T8 Mai An Tiêm: Dưa ngưỡng 45%, Đảo Hoang hai nhánh cuối lượt", () => {
  const s = mk([108, 105, 109, 110]);
  const duaSeat = s.players.find((p) => p.hb.duaFrom === 1)?.seat;
  assert.ok(duaSeat, "đã trồng Dưa");
  // Đảo Hoang không gây sát thương: hồi 20 khi dưới 50% + 35 lên địch nhiều máu nhất
  s.turnSeat = 1; s.phase = "PLAY";
  for (const p of s.players) p.hand = [];
  P(s, 1).hp = 200;
  const hpFoe = Math.max(P(s, 2).hp, P(s, 3).hp);
  handleEndTurn(s, 1);
  assert.equal(P(s, 1).hp, 220, "hồi 20 dưới 50%");
  assert.ok(s.actionHistory.some((a) => a.type === "HB_DAO_HOANG_DMG"), "gây 35 lên địch nhiều máu nhất");
  assert.equal(getDistance(s, 2, 1) >= 2, true, "không trang bị: địch tới +1");
});
ok("T9 Thạch Sanh: Chằn Tinh +80/hạ gục hồi 40 rút 1; Đàn Thần hủy Cẩm Nang + cuối lượt 35", () => {
  const s = mk([109, 105, 106, 110]);
  assert.equal(hbSlashBonus(s, P(s, 1), P(s, 2), {}, null), 80, "địch máu >= mình");
  P(s, 2).hp = 50; P(s, 1).hp = 400;
  const hand1 = P(s, 1).hand.length;
  slashHit(s, 1, 2);
  assert.ok(P(s, 2).hp <= 0 || s.phase === "AWAIT_NEAR_DEATH", "hạ gục địch");
  assert.ok(P(s, 1).hp >= 400, "hồi 40 khi hạ gục (trần maxHp)");
  // Đàn Thần
  const s2 = mk([109, 105, 106, 110]);
  const scroll = give(s2, 2, "Vườn Không Nhà Trống");
  P(s2, 1).equipments = [give(s2, 1, "Kiếm Thuận Thiên")];
  s2.turnSeat = 2; s2.phase = "PLAY";
  const hp2 = P(s2, 2).hp;
  const r = noRandom(() => handlePlayCard(s2, 2, scroll.id, 1));
  assert.equal(r?.success, true, r?.error);
  assert.equal(P(s2, 1).equipments.length, 1, "Cẩm Nang bị Đàn Thần hủy");
  assert.equal(hp2 - P(s2, 2).hp, 50, "người dùng chịu 50 trực tiếp");
  assert.equal(P(s2, 1).hb.danThanFired, true);
});
ok("T10 An Dương Vương: Cổ Loa -10 một lần/vòng; Nỏ Thần 85/50 bỏ trang bị", () => {
  const s = mk([110, 105, 106, 109]);
  assert.equal(P(s, 1).hb.coLoaFrom, 1);
  const hp1 = P(s, 1).hp;
  direct(s, 2, 1, 50);
  assert.equal(hp1 - P(s, 1).hp, 40, "giảm 10 lần đầu");
  direct(s, 2, 1, 50);
  assert.equal(hp1 - 40 - P(s, 1).hp, 50, "lần hai không giảm");
  // Nỏ Thần
  const s2 = mk([110, 105, 106, 109]);
  s2.turnSeat = 1; s2.phase = "PLAY";
  P(s2, 2).equipments = [];
  const hp2 = P(s2, 2).hp;
  let r = noRandom(() => handleUseSkill(s2, 1, "Nỏ Thần", 2, P(s2, 1).hand[0].id));
  assert.equal(r?.success, true, r?.error);
  assert.equal(hp2 - P(s2, 2).hp, 85);
  r = handleUseSkill(s2, 1, "Nỏ Thần", 2, P(s2, 1).hand[0]?.id);
  assert.ok(r?.error, "1 lần/lượt");
  const s3 = mk([110, 105, 106, 109]);
  s3.turnSeat = 1; s3.phase = "PLAY";
  P(s3, 2).hp = 80;
  P(s3, 2).equipments = [give(s3, 2, "Ngựa Trắng Thuần Nông")];
  r = noRandom(() => handleUseSkill(s3, 1, "Nỏ Thần", 2, P(s3, 1).hand[0].id));
  assert.equal(r?.success, true, r?.error);
  assert.equal(P(s3, 2).hp, 30, "bỏ trang bị chỉ nhận 50");
  assert.equal(P(s3, 2).equipments.length, 0);
});
ok("người thật tự chọn mục tiêu qua prompt (không tự ý chọn thay)", () => {
  const s = mk([101, 105, 106, 110], { humanSeat: 1 });
  assert.ok((s.choiceQueue || []).some((i) => i.kind === "HB_PICK" && i.hbSkill === "BACH_VIET"),
    "xếp hàng prompt chọn Bách Việt");
  tickGameState(s, [1, 2, 3, 4]);
  assert.equal(s.phase, "AWAIT_SKILL_6170");
  assert.equal(s.waitingTargetSeat, 1);
  handleRespondAction(s, 1, true, "SEAT:4", null, null, null, { choice: "SEAT:4" });
  tickGameState(s, [1, 2, 3, 4]);
  if (s.phase === "AWAIT_SKILL_6170")
    handleRespondAction(s, 1, true, "SEAT:1", null, null, null, { choice: "SEAT:1" });
  assert.equal(P(s, 4).hb.bachVietFrom, 1);
  assert.equal(P(s, 1).hb.bachVietFrom, 1);
});
ok("Vương Triều: AI chọn người không lộ vai ẩn (chỉ mình + Vua công khai)", () => {
  const s = mk([110, 101, 105, 106, 109], {
    mode: "dynasty_5", roles: ["LOYALIST", "KING", "REBEL", "REBEL", "SPY"]
  });
  const picked = s.players.filter((p) => p.hb.coLoaFrom === 1).map((p) => p.seat);
  assert.ok(picked.length >= 1 && picked.every((seat) => [1, 2].includes(seat)),
    `Cổ Loa chọn ${picked} phải trong {mình, Vua}`);
});

// ---------- Mô phỏng AI nhỏ (không kết luận cân bằng ngoài docx) ----------
ok("AI smoke sim 2v2 Hồng Bàng: trận kết thúc, không treo", () => {
  const heroes = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110];
  const wins = Object.fromEntries(heroes.map((h) => [h, 0]));
  const games = Object.fromEntries(heroes.map((h) => [h, 0]));
  let finished = 0;
  const GAMES = 24;
  for (let g = 0; g < GAMES; g++) {
    const ids = [heroes[g % 10], heroes[(g + 3) % 10], heroes[(g + 6) % 10], heroes[(g + 1) % 10]];
    const s = mk(ids);
    let steps = 0;
    while (s.status !== "FINISHED" && steps++ < 3000) {
      if (s.phase === "PLAY") {
        const r = handleAIStep(s, s.turnSeat);
        if (!r || r.error) handleEndTurn(s, s.turnSeat);
      } else if (s.phase === "DISCARD") {
        const cur = P(s, s.turnSeat);
        const excess = Math.max(0, cur.hand.length - getHandLimit(cur));
        handleDiscardCards(s, s.turnSeat, cur.hand.slice(0, excess).map((c) => c.id));
      } else if (s.waitingTargetSeat) {
        const r = handleAIReaction(s, s.waitingTargetSeat);
        if (!r || r.error) tickGameState(s, [1, 2, 3, 4]);
      } else tickGameState(s, [1, 2, 3, 4]);
    }
    if (s.status === "FINISHED") {
      finished++;
      const alive = s.players.filter((p) => p.hp > 0);
      const winTeam = alive[0]?.teamId;
      ids.forEach((h, i) => { games[h]++; if (P(s, i + 1).teamId === winTeam) wins[h]++; });
    }
  }
  console.log(`AI smoke: ${finished}/${GAMES} trận kết thúc`);
  console.table(heroes.map((h) => ({ hero: TABLE[h][0], games: games[h], wins: wins[h],
    winRate: games[h] ? `${Math.round(wins[h] / games[h] * 100)}%` : "-" })));
  assert.ok(finished >= GAMES * 0.8, `chỉ ${finished}/${GAMES} trận kết thúc`);
});
console.log(`\nPASS ${passed} nhóm kiểm tra bộ 104 + Hồng Bàng Iter6C`);
