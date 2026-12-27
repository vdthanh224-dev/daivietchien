// Test chữa bệnh skill đợt 1 (10 tướng nhóm A) + sáu cảnh báo Mặc Hành:
// Bình Thuế 1v1, Độc Nhĩ đoán, Cờ Lau Thủ toàn đội, Khoan Tha trang bị,
// Cài Cổng chuyển mục tiêu, Chặn Lương giữ bài.
// Chạy: node test_chua_skill_dot1.mjs
import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleUseSkill, applyDamageToPlayer,
  sanitizeGameStateForClient, hydrateGameState } from "./functions/game-engine/src/gameEngine.js";
import { getHeroById, SKILLS } from "./functions/game-engine/src/heroes.js";

let pass = 0;
const ok = (name) => { pass++; console.log("✅", name); };
const card = (id, name, subType, suit = "Spade", rank = 7, category = 0, extra = {}) =>
  ({ id, name, subType, suit, rank, category, ...extra });
const slash = (id, suit = "Spade") => card(id, "Trảm", 0, suit);
const dodge = (id) => card(id, "Đỡ", 3, "Heart");
const peach = (id) => card(id, "Bánh Chưng", 4, "Heart");
const weapon = (id) => card(id, "Trường Đao", 6, "Spade", 7, 1, { range: 3 });
function game(heroes) {
  const s = initGame("chua1-" + Math.random(),
    heroes.map((h, i) => ({ seat: i + 1, heroId: h, isAI: false })));
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 0;
  for (const p of s.players) { p.hand = []; p.equipments = []; p.judgements = []; p.chua1 = {}; }
  return s;
}
const P = (s, seat) => s.players.find((p) => p.seat === seat);
const totalCards = (s) => s._deck.length + s._discard.length + s.players.reduce((n, p) =>
  n + p.hand.length + p.equipments.length + p.judgements.length
  + (p.chua1?.luy?.length || 0) + (p.chua1?.bai?.length || 0)
  + (p.chua1?.cong ? 1 : 0) + Object.values(p.chua1?.kho || {}).filter(Boolean).length
  + (p.chua1?.luong?.length || 0), 0);

// 10 tướng đúng skill mới, tên hai chữ, không trùng tên skill
{
  const expect = {
    HERO_2: ["GIU_LANG", "TU_CHIEN"], HERO_4: ["MO_DAT", "AN_BIEN"],
    HERO_7: ["CAI_CONG", "DEM_MO"], HERO_10: ["LAP_TRIEU", "NAM_DE"],
    HERO_13: ["TAM_TICH", "TRAN_NAM"], HERO_19: ["BINH_THUE", "GIAP_XA"],
    HERO_25: ["PHAN_CHINH", "KHOAN_THA"], HERO_26: ["DOC_NHI", "DO_DONG"],
    HERO_29: ["CHAN_LUONG", "DOAT_TRAI"], HERO_33: ["CO_LAU", "DINH_QUOC"]
  };
  for (const [id, skills] of Object.entries(expect)) {
    assert.deepEqual(getHeroById(id).skills, skills, id);
    for (const sk of skills) {
      assert.ok(SKILLS[sk], sk + " có trong SKILLS");
      assert.equal(SKILLS[sk].name.trim().split(/\s+/).length, 2, SKILLS[sk].name + " hai chữ");
    }
  }
  const names = Object.values(SKILLS).map((x) => x.name);
  // Đợt 3-6: 12 tên trùng có chủ đích với skill tướng cũ (client đã chốt tên),
  // dispatch theo ID sở hữu nên không cướp skill nhau.
  const dupAllow = ["An Dân","Can Gián","Nhiếp Chính","Cải Cách","Tiền Giấy","Bình Ngô","Liều Thân","Áo Bào","Tiên Phong","Vây Thành","Dũng Tướng","Mật Vũ"];
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  assert.ok(dup.every((n) => dupAllow.includes(n)), "trùng tên ngoài allowlist: " + dup.join(","));
  ok("10 tướng skill mới, tên hai chữ, không trùng");
}
// Bình Thuế 1v1: thu từ địch giàu sang mình, không thuế ngược, cấm Trảm lượt đó
{
  const s = game(["HERO_19", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("k1")];
  P(s, 2).hand = [slash("e1"), slash("e2"), dodge("e3"), slash("e4"), slash("e5")];
  P(s, 3).hand = [slash("a1"), slash("a2"), slash("a3"), slash("a4")];
  P(s, 4).hand = [slash("b1"), slash("b2"), slash("b3"), slash("b4")];
  const before = totalCards(s);
  const r = handleUseSkill(s, 1, "Bình Thuế", 0);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).hand.length, 3, "chênh 4 -> chuyển 2 lá cho Khúc Hạo");
  assert.equal(P(s, 2).hand.length, 3);
  assert.equal(totalCards(s), before, "không tạo/mất bài");
  const r2 = handlePlayCard(s, 1, "k1", 2);
  assert.ok(r2.error, "lượt Bình Thuế không dùng Trảm");
  const s9 = game(["HERO_19", "HERO_11", "HERO_12", "HERO_15"]);
  P(s9, 1).hand = [slash("k9")];
  P(s9, 2).hand = [peach("p9"), slash("e9"), slash("e8"), slash("e7")];
  const r9 = handleUseSkill(s9, 1, "Bình Thuế", 0);
  assert.equal(r9.success, true, r9.error);
  assert.equal(P(s9, 2).hand.length, 2, "địch có Bánh Chưng vẫn nộp thuế, không lộ bài chặn");
  ok("Bình Thuế 1v1 an toàn + cấm Trảm + không lộ bài chặn thuế");
}
// Độc Nhĩ: đoán đúng Trảm thì bỏ thêm 1 lá, nhận Thành
{
  const s = game(["HERO_11", "HERO_26", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("s1"), slash("s2"), dodge("d1")];
  P(s, 2).chua1 = { guess: { 1: "SLASH" } };
  const r = handlePlayCard(s, 1, "s1", 2);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 2).chua1.thanh, 1, "đoán đúng nhận 1 Thành");
  assert.equal(P(s, 1).hand.length, 1, "bỏ thêm 1 lá thuế Độc Nhĩ");
  ok("Độc Nhĩ đoán đúng thu thuế + Thành");
}
// Cờ Lau Thủ: chỉ lần đầu mỗi người, giảm 1, bỏ 1 lá
{
  const s = game(["HERO_33", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua1 = { stance: "THU", stanceShieldUsed: {} };
  P(s, 4).hand = [slash("x1"), slash("x2")];
  const hp3 = P(s, 4).hp;
  applyDamageToPlayer(s, 4, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(s, 4).hp, hp3, "Thủ giảm sát thương Trảm đầu tiên");
  assert.equal(P(s, 4).hand.length, 1, "bỏ 1 lá giá Thủ");
  applyDamageToPlayer(s, 4, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(s, 4).hp, hp3 - 1, "lần hai không giảm nữa");
  ok("Cờ Lau Thủ toàn đội có trần + giá");
}
// Khoan Tha: Trảm trúng người có Nghịch + trang bị -> lấy trang bị, không sát thương
{
  const s = game(["HERO_25", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 2).chua1 = { nghich: 1 };
  P(s, 2).equipments = [weapon("w1")];
  const hp2 = P(s, 2).hp;
  applyDamageToPlayer(s, 2, 1, "Trảm", "NORMAL", true, { attackerSeat: 1 });
  assert.equal(P(s, 2).hp, hp2, "Tha thay sát thương");
  assert.equal(P(s, 2).equipments.length, 0);
  assert.ok(P(s, 4).equipments.some((e) => e.id === "w1"), "trang bị đưa đồng đội ghế 4");
  assert.equal(P(s, 2).chua1.an, 1, "đặt Ân");
  assert.equal(P(s, 2).chua1.nghich, 0);
  ok("Khoan Tha lấy trang bị có giá bỏ sát thương");
}
// Cài Cổng: cùng màu chuyển mục tiêu, khác màu giữ nguyên
{
  const s = game(["HERO_11", "HERO_7", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("s1", "Spade"), slash("s2", "Heart")];
  P(s, 2).chua1 = { cong: { card: slash("g1", "Club"), targetSeat: 1 } };
  // Spade/Club đều họ Đen? sameCardColor theo màu hiển thị: Spade=Đen, Club=Xanh -> khác
  let r = handlePlayCard(s, 1, "s1", 2);
  assert.equal(r.success, true, r.error);
  assert.equal(s.activeCard?.targetSeat, 2, "khác màu mục tiêu giữ nguyên");
  const s2 = game(["HERO_11", "HERO_7", "HERO_12", "HERO_15"]);
  P(s2, 1).hand = [slash("s1", "Spade"), slash("s9")];
  P(s2, 2).chua1 = { cong: { card: slash("g1", "Spade"), targetSeat: 1 } };
  r = handlePlayCard(s2, 1, "s1", 2);
  assert.equal(r.success, true, r.error);
  assert.equal(s2.activeCard?.targetSeat, 4, "cùng màu chuyển mục tiêu sang địch của Nàng Nội");
  ok("Cài Cổng chuyển mục tiêu cùng màu / khác màu giữ nguyên");
}
// Chặn Lương: giữ tối đa 3, bảo toàn bài, hydrate giữ Lương
{
  const s = game(["HERO_29", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 2).hand = [slash("e1"), slash("e2"), slash("e3")];
  const before = totalCards(s);
  const r = handleUseSkill(s, 1, "Chặn Lương", 2);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).chua1.luong.length, 1);
  assert.equal(P(s, 1).chua1.luong[0].ownerSeat, 2);
  assert.equal(totalCards(s), before, "bảo toàn tổng bài");
  const view = sanitizeGameStateForClient(s, 3);
  const pub = view.players.find((p) => p.seat === 1).chua1Public;
  assert.equal(pub.luongCount, 1);
  assert.equal(pub.luongOwners[0], 2);
  const h = hydrateGameState(JSON.parse(JSON.stringify(s)));
  assert.equal(h.players.find((p) => p.seat === 1).chua1.luong.length, 1, "reconnect giữ Lương");
  ok("Chặn Lương giữ bài + hydrate/sanitize");
}
// Giữ Làng: Lũy Đỡ hóa giải, hết Lũy tuyên Tử Chiến
{
  const s = game(["HERO_2", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua1 = { luy: [{ card: dodge("l1"), ownerSeat: 1 }] };
  const hp3 = P(s, 4).hp;
  applyDamageToPlayer(s, 4, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(s, 4).hp, hp3, "Lũy Đỡ hóa giải Trảm vào đồng đội");
  assert.equal(P(s, 1).chua1.tuChien, 2, "Lũy cuối bị lật -> Tử Chiến");
  ok("Giữ Làng + Tử Chiến");
}
// Tam Tích + Trấn Nam kho đủ 3 loại
{
  const s = game(["HERO_13", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("c1"), card("y1", "Diệu Kế Phá Mưu", 15, "Heart", 7, 2), weapon("k1")];
  for (let i = 0; i < 3; i++) {
    const r = handleUseSkill(s, 1, "Tam Tích", 0);
    assert.equal(r.success, true, r.error);
  }
  assert.deepEqual(Object.keys(P(s, 1).chua1.kho).filter((k) => P(s, 1).chua1.kho[k]).sort(), ["coc", "khi", "ye"]);
  ok("Tam Tích tích đủ Cốc/Y/Khí");
}
// Phong Quan đầu trận đặt Ấn; Mở Đất Bãi giảm sát thương
{
  const s = initGame("chua1-init-" + Math.random(), [
    { seat: 1, heroId: "HERO_10", isAI: false }, { seat: 2, heroId: "HERO_11", isAI: false },
    { seat: 3, heroId: "HERO_12", isAI: false }, { seat: 4, heroId: "HERO_15", isAI: false }]);
  const ly = P(s, 1);
  assert.equal(ly.chua1.anVanSeat, 4, "Quan Văn phong đồng đội ghế 4");
  assert.equal(ly.chua1.anVoSeat, 0, "2v2 chỉ một đồng đội nên Quan Võ trống tại triều, không phong chính mình");
  const s2 = game(["HERO_4", "HERO_11", "HERO_12", "HERO_15"]);
  P(s2, 1).chua1 = { bai: [slash("bai1")] };
  P(s2, 2).hand = [slash("atk1"), slash("atk2")];
  const hp1 = P(s2, 1).hp;
  applyDamageToPlayer(s2, 1, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(s2, 1).hp, hp1, "Bãi giảm sát thương");
  assert.equal(P(s2, 2).hand.length, 1, "kẻ gây bỏ 1 lá");
  const s3 = game(["HERO_4", "HERO_11", "HERO_12", "HERO_15"]);
  P(s3, 1).chua1 = { bai: [slash("bai9")] };
  P(s3, 2).hand = [slash("atk9")];
  const hpLe = P(s3, 1).hp;
  applyDamageToPlayer(s3, 1, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(s3, 1).hp, hpLe, "Bãi chắc chắn giảm 1 dù địch không bỏ");
  assert.equal(P(s3, 2).c1MoDatPenaltySeat, 1, "không bỏ -> phạt khoảng cách/cấm Trảm Lê Chân");
  s3.phase = "PLAY"; s3.turnSeat = 2;
  const rb = handlePlayCard(s3, 2, "atk9", 1);
  assert.ok(rb.error, "bị phạt không Trảm Lê Chân được");
  ok("Lập Triều phong chức + Mở Đất Bãi chắc chắn giảm/phạt");
}
// Đêm Mở kinh tế mới: nhận lá Cổng, mọi lá tay như Trảm không bỏ thêm
{
  const s = game(["HERO_7", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [slash("n1"), dodge("n2")];
  P(s, 2).equipments = [weapon("eq9")];
  P(s, 1).chua1 = { cong: { card: slash("g9", "Heart"), targetSeat: 2 } };
  const r = handleUseSkill(s, 1, "Đêm Mở", 0);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 2).equipments.length, 0, "Cổng Đỏ bỏ toàn bộ trang bị");
  assert.ok(P(s, 1).hand.some((c) => c.id === "g9"), "nhận lá Cổng vào tay");
  let rp = handlePlayCard(s, 1, "n1", 2);
  assert.equal(rp.success, true, rp.error);
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 1;
  rp = handlePlayCard(s, 1, "n2", 2);
  assert.equal(rp.success, true, rp.error);
  assert.equal(P(s, 1).hand.length, 1, "Đỡ dùng như Trảm, không bỏ thêm lá (còn lá Cổng)");
  ok("Đêm Mở nhận Cổng + mọi lá như Trảm không bỏ thêm");
}
// Lý Bí bản sửa: Ấn Văn lật úp chọn thêm mục tiêu; Nam Đế người giữ đưa bài
{
  const s = game(["HERO_10", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua1 = { anVanSeat: 4, anVoSeat: 4, namDe: true };
  P(s, 4).hand = [card("sn1", "Đột Kích Trộm Lương", 12, "Spade", 7, 2)];
  P(s, 2).hand = [slash("v1")]; P(s, 3).hand = [slash("v2")];
  s.phase = "PLAY"; s.turnSeat = 4;
  const r = handlePlayCard(s, 4, "sn1", 3);
  assert.equal(r.success, true, r.error);
  assert.equal(P(s, 1).chua1.anVanFlipped, true, "chức Quan Văn lật úp");
  assert.ok(P(s, 4).hand.length >= 1 || s.phase !== "PLAY", "Cẩm Nang tác dụng mục tiêu đầu (hoặc đang prompt chọn lá)");
  // Nam Đế bản mới: Lý Bí lật Ấn giảm sát thương, người giữ bỏ 1 lá
  P(s, 1).chua1.anVanFlipped = false; P(s, 1).chua1.anVoFlipped = false;
  P(s, 4).hand = [slash("g1"), slash("g2")];
  const hpLy = P(s, 1).hp;
  applyDamageToPlayer(s, 1, 1, "Trảm", "NORMAL", true, { attackerSeat: 2 });
  assert.equal(P(s, 1).hp, hpLy, "Nam Đế lật Ấn giảm 1 sát thương cho Lý Bí");
  assert.equal(P(s, 1).chua1.anVanFlipped, true, "lật úp Ấn Văn");
  assert.equal(P(s, 4).hand.length, 1, "người giữ Ấn bỏ 1 lá");
  ok("Quan Văn thêm mục tiêu + Nam Đế lật chức che vua");
}
console.log(`PASS chua skill dot1 ${pass} tests`);
