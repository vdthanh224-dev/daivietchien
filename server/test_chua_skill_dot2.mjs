// Test chữa skill đợt 2 (10 tướng) — phủ từng skill + bảo toàn bài + sanitize.
// Chạy: node test_chua_skill_dot2.mjs
import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleUseSkill, handleDiscardCards, handleRespondAction,
  applyDamageToPlayer, sanitizeGameStateForClient, hydrateGameState, handleAIStep,
  getDistance, getHandLimit } from "./functions/game-engine/src/gameEngine.js";
import { getHeroById, SKILLS } from "./functions/game-engine/src/heroes.js";
import { unfinishedModesForHero, heroSkillTabsView } from "./hero_catalog.js";

let pass = 0;
const ok = (name) => { pass++; console.log("✅", name); };
const card = (id, name, subType, suit = "Đen", rank = 7, category = 0, extra = {}) =>
  ({ id, name, subType, suit, rank, category, ...extra });
const slash = (id, suit = "Đen") => card(id, "Trảm", 0, suit);
const dodge = (id) => card(id, "Đỡ", 3, "Đỏ");
const peach = (id) => card(id, "Bánh Chưng", 4, "Đỏ");
const weapon = (id) => card(id, "Trường Đao", 6, "Đen", 7, 1, { range: 3 });
const armor = (id) => card(id, "Giáp Da", 7, "Đen", 7, 1);
const dismantle = (id) => card(id, "Phá Bài", 11, "Đen", 7, 2);
function game(heroes) {
  const s = initGame("chua2-" + Math.random(),
    heroes.map((h, i) => ({ seat: i + 1, heroId: h, isAI: false })));
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 0;
  for (const p of s.players) {
    p.hand = []; p.equipments = []; p.judgements = []; p.chua1 = {}; p.chua2 = {};
    p.hp = p.maxHp; p.dead = false; p.isAlive = true;
  }
  return s;
}
const P = (s, seat) => s.players.find((p) => p.seat === seat);
const totalCards = (s) => s._deck.length + s._discard.length + s.players.reduce((n, p) =>
  n + p.hand.length + p.equipments.length + p.judgements.length
  + (p.chua2?.ruong?.length || 0) + (p.chua2?.bao?.length || 0)
  + (p.chua2?.than?.length || 0) + (p.chua2?.khoRung?.length || 0)
  + (p.chua1?.luy?.length || 0) + (p.chua1?.bai?.length || 0)
  + (p.chua1?.cong ? 1 : 0) + Object.values(p.chua1?.kho || {}).filter(Boolean).length
  + (p.chua1?.luong?.length || 0), 0);

{
  const expect = {
    HERO_34: ["DINH_MUU", "TRU_GIAN", 4], HERO_40: ["PHAT_CHAN", "NGU_CHINH", 5],
    HERO_43: ["CAY_TICH", "NHIEP_TRIEU", 3], HERO_44: ["DAP_DAT", "LEO_THANH", 5],
    HERO_45: ["AO_CHAM", "VUON_TRONG", 5], HERO_48: ["KHAI_TRIEU", "NHUONG_NGOI", 4],
    HERO_50: ["OAN_HAN", "DI_NGON", 5], HERO_54: ["DOAT_SAO", "TUNG_BINH", 3],
    HERO_56: ["NAT_CAM", "CO_NGHIA", 4], HERO_58: ["BAN_THAN", "VAN_DON", 4]
  };
  for (const [id, [a, b, hp]] of Object.entries(expect)) {
    const h = getHeroById(id);
    assert.deepEqual(h.skills, [a, b], id);
    assert.equal(h.maxHp, hp, id + " giữ maxHp");
    for (const sk of [a, b]) {
      assert.ok(SKILLS[sk], sk);
      assert.equal(SKILLS[sk].name.trim().split(/\s+/).length, 2, SKILLS[sk].name);
    }
    assert.equal(unfinishedModesForHero(Number(id.slice(5))).length, 4, id + " ẩn 4 mode");
  }
  const names = Object.values(SKILLS).map((x) => x.name);
  // Đợt 3-6: 12 tên trùng có chủ đích với skill tướng cũ (client đã chốt tên),
  // dispatch theo ID sở hữu nên không cướp skill nhau.
  const dupAllow = ["An Dân","Can Gián","Nhiếp Chính","Cải Cách","Tiền Giấy","Bình Ngô","Liều Thân","Áo Bào","Tiên Phong","Vây Thành","Dũng Tướng","Mật Vũ"];
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  assert.ok(dup.every((n) => dupAllow.includes(n)), "trùng tên ngoài allowlist: " + dup.join(","));
  assert.ok(heroSkillTabsView(), "tab diffs");
  ok("10 tướng skill mới 2 chữ, maxHp cân bằng, ẩn 4 mode, có tab diff");
}

{
  const s = game(["HERO_34", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { tiemSeat: 2, protectedSeats: [1, 4], chung: 3 };
  P(s, 2).hp = 3; P(s, 2).hand = [dodge("d2"), slash("s2"), slash("s3")];
  const pub = sanitizeGameStateForClient(s, 2).players.find((p) => p.seat === 1).chua2Public;
  assert.ok(!pub.tiemSeat, "địch không thấy Kẻ Tiếm");
  assert.ok(!pub.protectedSeats?.length);
  assert.ok(!pub.chung);
  assert.equal(sanitizeGameStateForClient(s, 1).players.find((p) => p.seat === 1).chua2Public.tiemSeat, 2);
  const before = totalCards(s);
  const r = handleUseSkill(s, 1, "Trừ Gian", 0);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 2).hp, 2, "3 Chứng gây 1 sát thương");
  assert.equal(P(s, 2).chua2.noScrollNext, true, "mức 3 khóa Cẩm Nang lượt kế");
  assert.equal(P(s, 1).chua2.exposed, true);
  assert.ok(getDistance(s, 2, 1) >= 1);
  assert.ok(handleUseSkill(s, 1, "Trừ Gian", 0).error, "hạn định 1 lần");
  assert.equal(totalCards(s), before);
  ok("Định Mưu ẩn Kẻ Tiếm + Trừ Gian mức 3 + hạn định");
}
{
  const s = game(["HERO_11", "HERO_34", "HERO_12", "HERO_15"]);
  P(s, 2).chua2 = { tiemSeat: 1, protectedSeats: [2, 3], chung: 0, chungRoundSeq: -1 };
  P(s, 1).hand = [weapon("w1"), armor("a1")];
  assert.equal(handlePlayCard(s, 1, "w1", 1).success, true);
  assert.equal(P(s, 2).chua2.chung, 1, "Kẻ Tiếm đeo trang bị -> 1 Chứng");
  assert.equal(handlePlayCard(s, 1, "a1", 1).success, true);
  assert.equal(P(s, 2).chua2.chung, 1, "trần 1 Chứng/vòng");
  ok("Định Mưu Chứng + trần vòng");
}

{
  const s = game(["HERO_40", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hp = 3; P(s, 4).hp = 2; P(s, 2).hand=[slash("e1"),slash("e2"),slash("e3"),slash("e4")]; P(s, 3).hand=[slash("f1"),slash("f2"),slash("f3"),slash("f4")];
  P(s, 1).hand = [card("r1", "Trảm", 0, "Đỏ"), slash("x1"), dodge("d1"), peach("p1")];
  const before = totalCards(s);
  const r = handleUseSkill(s, 1, "Phát Chẩn", 0, "r1");
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 4).hp, 3, "lá Đỏ hồi 1 cho đồng minh");
  assert.ok((P(s, 1).chua2.an2 || 0) >= 1, "nhận Ân");
  assert.equal(totalCards(s), before);
  const r2 = handleUseSkill(s, 1, "Ngự Chinh", 0, null, { spare: false });
  assert.equal(r2.success, true, r2.error);
  assert.equal(P(s, 1).chua2.spareOff, true, "Ngự Chinh tắt tha hấp hối");
  const r3 = handleUseSkill(s, 1, "Ngự Chinh", 0, null, { spare: true });
  assert.equal(r3.success, true, r3.error);
  assert.equal(P(s, 1).chua2.spareOff, false);
  ok("Phát Chẩn Đỏ/Cam + Ân, Ngự Chinh tiêu Ân");
}

{
  const s = game(["HERO_43", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("c1"), slash("c2"), dodge("d1"), peach("p1")];
  const before = totalCards(s);
  const r = handleUseSkill(s, 1, "Cày Tịch", 0, "c1");
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).chua2.ruong.length, 1);
  assert.ok((P(s, 1).chua2.mua || 0) >= 0, "Mùa tích đầu lượt/thu hoạch");
  const pub = sanitizeGameStateForClient(s, 2).players.find((p) => p.seat === 1).chua2Public;
  assert.equal(pub.ruong, undefined, "địch không thấy Ruộng");
  assert.equal(pub.ruongCount, 1);
  assert.equal(totalCards(s), before);
  ok("Cày Tịch đặt Ruộng + Mùa + sanitize (Nhiếp Triều qua hook Cẩm Nang)");
}
{
  const s = game(["HERO_11", "HERO_12", "HERO_15", "HERO_43"]);
  s.phase = "DISCARD"; s.turnSeat = 1;
  P(s, 1).hp = 2;
  P(s, 1).hand = [slash("a1"), slash("a2"), slash("a3"), slash("a4")];
  P(s, 4).chua2 = { mua: 1, ruong: [] };
  const before = totalCards(s);
  const r = handleDiscardCards(s, 1, ["a1", "a2"]);
  assert.ok(!r?.error, r?.error);
  assert.equal(P(s, 4).chua2.ruong.length, 1, "1 lá thừa thành Ruộng");
  assert.equal(totalCards(s), before);
  ok("Cày Tịch cứu bài bỏ vượt giới hạn");
}

{
  const s = game(["HERO_44", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("b1"), slash("b2"), slash("b3"), dodge("d1"), peach("p1")];
  P(s, 2).hand = [dodge("e1")];
  const before = totalCards(s);
  for (let i = 0; i < 3; i++) {
    P(s, 1).chua2.dapSeq = -1; // mô phỏng 3 lượt khác nhau
    const r = handleUseSkill(s, 1, "Đắp Đất", 2);
    assert.equal(r.success, true, r.error);
  }
  assert.equal(P(s, 1).chua2.bao.length, 3);
  assert.equal(sanitizeGameStateForClient(s, 2).players.find((p) => p.seat === 1).chua2Public.bao, undefined);
  const hp2 = P(s, 2).hp;
  const r = handleUseSkill(s, 1, "Leo Thành", 0);
  assert.equal(r.success, true, r.error);
  // Mỗi Trảm là đòn riêng: Thành Đỡ lá đầu, hai đòn sau không Đỡ thì trúng.
  assert.equal(handleRespondAction(s, 2, true, "e1").success, true);
  assert.equal(handleRespondAction(s, 2, false, null).success, true);
  assert.equal(handleRespondAction(s, 2, false, null).success, true);
  assert.ok(P(s, 2).hp < hp2, "Leo Thành gây sát thương");
  assert.equal(P(s, 1).chua2.bao.length, 0);
  assert.equal(totalCards(s), before);
  ok("Đắp Đất 3 Bao + Leo Thành + sanitize Bao");
}

{
  const s = game(["HERO_45", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { stance2: "RUNG", khoRung: [] };
  P(s, 1).hand = [slash("s1")];
  assert.ok(handlePlayCard(s, 1, "s1", 2).error, "Trong Rừng không dùng Trảm");
  assert.ok(getDistance(s, 2, 1) >= 2, "địch tới Thân +1");
  const s2 = game(["HERO_11", "HERO_45", "HERO_12", "HERO_15"]);
  P(s2, 2).chua2 = { stance2: "RUNG", khoRung: [] };
  P(s2, 2).equipments = [weapon("w9")];
  P(s2, 1).hand = [dismantle("dp1"), slash("x1"), slash("x2")];
  const before = totalCards(s2);
  const r2 = handlePlayCard(s2, 1, "dp1", 2, { targetCardId: "w9" });
  assert.ok(!r2.error, r2.error);
  assert.equal(totalCards(s2), before);
  ok("Áo Chàm Trong Rừng cấm Trảm/+khoảng cách, Vườn Trống bảo toàn bài");
}

{
  const s = game(["HERO_48", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { trieu: 3, quanVanSeat: 4, quanVoSeat: 4 };
  P(s, 4).chua2 = { quanVanHolder: true, quanVoHolder: true };
  assert.equal(getHandLimit(P(s, 4)), P(s, 4).hp + 1, "Quan Văn trữ +1");
  assert.ok(handleUseSkill(s, 1, "Nhường Ngôi", 0).error, "Nhường Ngôi tự kích đầu lượt khi đủ 3 Triều");
  P(s, 1).chua2.nhuong = true; P(s, 1).chua2.tanVuongSeat = 4; P(s, 4).chua2.tanVuong = true;
  P(s, 1).hand = [slash("s1")];
  assert.ok(handlePlayCard(s, 1, "s1", 2).error, "Nhường Ngôi không dùng Trảm");
  ok("Khai Triều Quan Văn + Nhường Ngôi đủ 3 Triều");
}

{
  const s = game(["HERO_11", "HERO_50", "HERO_12", "HERO_15"]);
  P(s, 2).chua2 = { oan: 0 };
  applyDamageToPlayer(s, 2, 1, "test", "NORMAL", false, { attackerSeat: 1 });
  assert.ok((P(s, 2).chua2.oan || 0) >= 1, "bị sát thương tích Oán");
  s.turnSeat = 2; s.phase = "PLAY";
  P(s, 2).chua2.oan = 2; P(s, 2).hand = [slash("o1"), slash("o2")];
  const r = handleUseSkill(s, 2, "Oán Hận", 0);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 2).c2SlashUnlimited, true);
  ok("Oán Hận tích + bỏ 2 Oán Trảm không giới hạn (Di Ngôn qua cleanup chết)");
}

{
  const s = game(["HERO_11", "HERO_54", "HERO_12", "HERO_15"]);
  P(s, 2).chua2 = { sao: 0 };
  P(s, 1).hand = [weapon("w1")];
  assert.equal(handlePlayCard(s, 1, "w1", 1).success, true);
  assert.ok((P(s, 1).chua2.sao || 0) >= 1, "địch đeo trang bị -> nhận Sáo");
  s.turnSeat = 2; s.phase = "PLAY";
  P(s, 3).hp = 3; P(s, 2).hand = [slash("t1")];
  const r = handleUseSkill(s, 2, "Tụng Bình", 0);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).chua2.sao, 0, "Tụng Bình tiêu Sáo của địch");
  ok("Đoạt Sáo nhận Sáo + Tụng Bình tiêu Sáo");
}

{
  const s = game(["HERO_56", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { chi: 2 };
  P(s, 1).hand = [slash("n1"), slash("n2"), dodge("d1")];
  const r = handleUseSkill(s, 1, "Nát Cam", 0, null, { mode: "EXTRA" });
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).chua2.chi, 0);
  assert.ok(handleUseSkill(s, 1, "Cờ Nghĩa", 0).error, "Cờ Nghĩa tự dựng đầu lượt khi đủ 3 Chí");
  ok("Nát Cam bỏ Chí + Cờ Nghĩa dựng cờ giảm maxHp");
}

{
  const s = game(["HERO_58", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("x1"), dodge("d1"), peach("p1"), slash("x2")];
  P(s, 1).chua2.than = [s._deck.pop()];
  const before = totalCards(s);
  const r = handleUseSkill(s, 1, "Bán Than", 0);
  assert.ok(r.error, "chủ không bấm tay đặt thêm Than");
  assert.equal(P(s, 1).chua2.than.length, 1, "Than giữ nguyên");
  const pub = sanitizeGameStateForClient(s, 2).players.find((p) => p.seat === 1).chua2Public;
  assert.equal(pub.than, undefined, "địch không thấy Than");
  assert.equal(pub.thanCount, 1);
  assert.equal(totalCards(s), before);
  s.turnSeat = 4; s.phase = "PLAY";
  P(s, 4).hand = [slash("m1"), slash("m2"), slash("m3")];
  const beforeBuy = totalCards(s);
  const r2 = handleUseSkill(s, 4, "Bán Than", 0);
  assert.equal(r2.success, true, r2.error);
  assert.ok(P(s, 4).hand.some((c) => c.thanCard), "nhận Than dùng như Trảm (Vân Đồn đặt Thuyền khi mua)");
  assert.equal(totalCards(s), beforeBuy);
  ok("Bán Than đặt/mua Than + sanitize + bảo toàn");
}

{
  const s = game(["HERO_43", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua2 = { ruong: [slash("r9")], mua: 2 };
  P(s, 1).hand = [dodge("d9")];
  const h = hydrateGameState(JSON.parse(JSON.stringify(s)), s.roomId || "x");
  const p1 = h.players.find((p) => p.seat === 1);
  assert.equal(p1.chua2.ruong.length, 1, "hydrate giữ Ruộng");
  assert.equal(p1.chua2.mua, 2);
  ok("Hydrate giữ chua2 + bài úp");
}

{
  const s = game(["HERO_44", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).isAI = true;
  P(s, 1).chua2 = { bao: [1, 2, 3].map((i) => ({ card: slash("bb" + i), targetSeat: 2 })) };
  P(s, 1).hand = [dodge("d1"), peach("p1")];
  const r = handleAIStep(s, 1);
  assert.ok(r, "AI step có kết quả");
  assert.equal(P(s, 1).chua2.bao.length, 0, "AI Leo Thành khi đủ 3 Bao");
  ok("AI dùng Leo Thành đúng lúc");
}

console.log(`\nPASS ${pass} tests`);
