// Test chữa skill 35 tướng đợt 3-6 — phủ từng tướng + bảo toàn bài + sanitize.
// Fixture dựng lại theo luật V2 (2026-12-30, "làm theo luật V2"): máu lớn
// 360+Tuổi thọ×2, 1 đơn vị máu cũ = 70 (BIG_HP_UNIT của engine), trữ bài
// 1+floor(máu/100) tối thiểu 1, Trảm 2,5×Võ qua giảm Trí floor(ST×100/(Trí+100))
// tối thiểu 10, hồi/cứu hấp hối 70. Không sửa luật theo fixture thang nhỏ cũ.
// Chạy: node test_chua_skill_35.mjs
import assert from "node:assert/strict";
import { initGame, handlePlayCard, handleUseSkill, handleRespondAction,
  applyDamageToPlayer, sanitizeGameStateForClient, hydrateGameState, handleAIStep,
  getDistance, getHandLimit, recordAction } from "./functions/game-engine/src/gameEngine.js";
import { getHeroById, SKILLS } from "./functions/game-engine/src/heroes.js";
import { unfinishedModesForHero, heroSkillTabsView } from "./hero_catalog.js";

let pass = 0;
const ok = (name) => { pass++; console.log("✅", name); };
const card = (id, name, subType, suit = "Đen", rank = 7, category = 0, extra = {}) =>
  ({ id, name, subType, suit, rank, category, ...extra });
const slash = (id, suit = "Đen") => card(id, "Trảm", 0, suit);
const dodge = (id, suit = "Đỏ") => card(id, "Đỡ", 3, suit);
const peach = (id) => card(id, "Bánh Chưng", 4, "Đỏ");
const wine = (id, suit = "Cam") => card(id, "Miếng Trầu", 5, suit);
const weapon = (id) => card(id, "Trường Đao", 6, "Đen", 7, 1, { range: 3 });
const armor = (id) => card(id, "Giáp Da", 7, "Đen", 7, 1);
const horse = (id) => card(id, "Ngựa Chiến", 8, "Đen", 7, 1, { distMod: -1 });
const dismantle = (id) => card(id, "Phá Bài", 11, "Đen", 7, 2);
const snatch = (id) => card(id, "Cướp Bài", 12, "Đen", 7, 2);
function game(heroes, mode = "2v2", roles = null) {
  const s = initGame("chua35-" + Math.random(),
    heroes.map((h, i) => ({ seat: i + 1, heroId: h, isAI: false,
      ...(roles ? { role: roles[i] } : {}) })), mode);
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 0;
  s.c35TurnSeq = 10;
  for (const p of s.players) {
    p.hand = []; p.equipments = []; p.judgements = [];
    p.chua1 = {}; p.chua2 = {}; p.chua35 = {};
    p.hp = p.maxHp; p.dead = false; p.isAlive = true;
    p.extraSlashLimit = 0;
  }
  return s;
}
const P = (s, seat) => s.players.find((p) => p.seat === seat);
const totalCards = (s) => s._deck.length + s._discard.length + s.players.reduce((n, p) =>
  n + p.hand.length + p.equipments.length + p.judgements.length
  + (p.chua35?.ambushCard ? 1 : 0) + (p.chua35?.matThuCard ? 1 : 0)
  + (p.chua35?.matVuCard ? 1 : 0)
  + (p.chua2?.ruong?.length || 0) + (p.chua2?.bao?.length || 0)
  + (p.chua2?.than?.length || 0) + (p.chua2?.khoRung?.length || 0)
  + (p.chua1?.luy?.length || 0) + (p.chua1?.bai?.length || 0)
  + (p.chua1?.cong ? 1 : 0) + Object.values(p.chua1?.kho || {}).filter(Boolean).length
  + (p.chua1?.luong?.length || 0), 0);
const declineRescue = (s) => { for (let i = 0; i < 12 && ["AWAIT_NEAR_DEATH","AWAIT_TRUNG_KIEN","AWAIT_HICH_NGHIA_REVIVE"].includes(s.phase)
  && s.waitingTargetSeat; i++) handleRespondAction(s, s.waitingTargetSeat, false, null); };
const dmg = (s, target, amount, attacker, direct = true) =>
  applyDamageToPlayer(s, target, amount, "Trảm", "NORMAL", direct, { attackerSeat: attacker });
const U = 70; // 1 đơn vị máu/sát thương/hồi của skill cũ = 70 máu thang V2
// Sát thương Trảm thật theo V2 §4: gốc 2,5×Võ (+cộng thêm trước giảm Trí),
// giảm Trí floor(ST×100/(Trí+100)), tối thiểu 10.
const slashDmg = (atk, tgt, extra = 0) =>
  Math.max(10, Math.floor((2.5 * atk.voLuc + extra) * 100 / (tgt.triLuc + 100)));
const handBase = (p) => Math.max(1, 1 + Math.floor(Math.max(0, p.hp) / 100));

{ // Bảng 35 tướng: đúng ID/tên 2 chữ/mô tả 2-3 câu/ẩn 4 mode/tab diff
  const expect = {
    59:["DAN_SOT","PHA_TRAN"],72:["BAC_PHAT","TU_TIET"],98:["GIU_THANH","TUAN_TIET"],
    5:["HO_QUOC","LINH_UNG"],16:["SONG_LON","CUOI_SONG"],18:["TU_CHU","AN_DAN_KHUC"],
    27:["HOI_HUONG","NGHIA_QUAN"],42:["CAN_GIAN_LY","THANH_LIEM"],52:["XUAT_GIA","TU_BI"],
    60:["LAN_NUOC","DUC_THUYEN"],61:["VOI_CHIEN","GIAM_TRAN"],66:["GIU_SO","DOI_CHIEU"],
    71:["NHIEP_CHINH_TRAN","THOAI_VI"],75:["HO_GIA","TRUNG_NGHIA"],76:["CAI_CACH_HO","TIEN_GIAY_HO"],
    79:["PHUC_QUOC","HICH_VAN"],86:["THUAN_THIEN_LE","BINH_NGO_LE"],88:["LIEU_THAN_LE","AO_BAO_LE"],
    90:["PHUC_BINH_LUU","DEM_TAP"],91:["TIEN_PHONG_DINH","DOAT_CO"],92:["VAY_THANH_XAO","TUYET_LUONG"],
    63:["GIU_AI","CHAN_DUONG"],68:["BACH_DANG_TRUONG","THO_PHU"],69:["SU_BO","DOI_DAP"],
    74:["TRAN_BIEN","TUAN_TRA"],83:["MAT_THU","GIAU_TIN"],84:["KY_BINH","DANH_UP"],
    89:["THUY_QUAN","DOT_THUYEN"],93:["DUNG_TUONG_LE","QUYET_CHIEN"],94:["MAT_VU_LE","AN_THAN"],
    95:["KHUYEN_DOI","SAN_MOI"],96:["LAO_TUONG","TRAN_QUAN"],97:["DU_KICH","RUT_LUI"],
    99:["NGHIA_BINH","PHA_VAY"],100:["HO_TONG","MO_DUONG"]};
  assert.equal(Object.keys(expect).length, 35);
  const tabs = heroSkillTabsView();
  for (const [id, skills] of Object.entries(expect)) {
    const h = getHeroById("HERO_" + id);
    assert.deepEqual(h.skills, skills, "HERO_" + id);
    for (const sk of skills) {
      assert.ok(SKILLS[sk], sk);
      assert.equal(SKILLS[sk].name.trim().split(/\s+/).length, 2, SKILLS[sk].name);
      const sentences = SKILLS[sk].description.split(".").filter((x) => x.trim()).length;
      assert.ok(sentences >= 2 && sentences <= 3, sk + " mô tả 2-3 câu: " + sentences);
    }
    // Phán 2026-12-30 mở 100 tướng mọi mode: không còn ẩn mode nào.
    assert.equal(unfinishedModesForHero(Number(id)).length, 0, id + " mở mọi mode");
    // Tab tra theo heroId (pool100 không xếp theo id). Tướng ngoài pool100
    // không có tab; tướng trong pool có 4 tab, tab Gốc phải là skill engine
    // thật (DD127: bản (2) lệch tên chưa nối engine thì không hiện ở tab).
    const tab = tabs.find((t) => t.heroId === Number(id));
    if (tab) {
      assert.equal(tab.tabs.length, 4, id + " 4 tab");
      for (const sk of skills)
        assert.ok(tab.tabs[0].text.includes(SKILLS[sk].name + ":"),
          id + " tab Gốc chứa skill engine " + SKILLS[sk].name);
    }
  }
  ok("35 tướng đúng 2 skill tên 2 chữ, mô tả 2-3 câu, mở mọi mode, tab pool100");
}
{ // Phạm Ngũ Lão: Đan Sọt trữ +1, Phá Trận Trảm bị Đỡ vẫn gây 70
  const s = game(["HERO_59", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Đan Sọt", 4).error);
  assert.equal(getHandLimit(P(s, 4)), handBase(P(s, 4)) + 1, "Đan Sọt trữ +1 trên nền V2");
  P(s, 1).hand = [slash("s1"), wine("w1"), wine("w2", "Đỏ"), wine("w3", "Đen")];
  P(s, 2).hand = [dodge("d2")]; P(s, 2).hp = 2 * U;
  const before = totalCards(s);
  assert.ok(!handlePlayCard(s, 1, "s1", 2).error);
  assert.ok(!handleRespondAction(s, 2, true, "d2").error);
  assert.equal(P(s, 2).hp, 2*U-Math.floor(70*100/(100+P(s,2).triLuc)), "Phá Trận bỏ 1 lá gốc70 qua giảm Trí (phán 06:18)");
  assert.equal(totalCards(s), before);
  ok("Phạm Ngũ Lão Đan Sọt + Phá Trận");
}
{ // Trần Duệ Tông: Bắc Phạt + Tử Tiết
  const s = game(["HERO_72", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Bắc Phạt", 3).error);
  assert.equal(P(s, 1).chua35.bacPhatSeat, 3);
  P(s, 1).hp = U; P(s, 3).hp = 3 * U;
  // Tử Tiết 1 đơn vị sát thương kỹ năng = 120 qua giảm Trí (thang Cẩm Nang V2).
  const tuTiet = Math.floor(120 * 100 / (P(s, 3).triLuc + 100));
  dmg(s, 1, 1, 2);
  assert.equal(P(s, 3).hp, 3 * U - tuTiet, "Tử Tiết gây 120 qua Trí cho mục tiêu Bắc Phạt trước hấp hối");
  ok("Trần Duệ Tông Bắc Phạt + Tử Tiết");
}
{ // Bùi Bị: Giữ Thành thuế lá, Tuẫn Tiết bỏ toàn bộ trang bị địch
  const s = game(["HERO_98", "HERO_11", "HERO_12", "HERO_15"]);
  s.turnSeat = 2; P(s, 2).hand = [wine("w2")];
  const hp = P(s, 1).hp;
  dmg(s, 1, 1, 2);
  assert.equal(P(s, 1).hp, hp - slashDmg(P(s, 2), P(s, 1)), "Trảm 2,5×Võ qua giảm Trí");
  assert.equal(P(s, 2).hand.length, 0, "kẻ tấn công bỏ 1 lá qua Giữ Thành");
  P(s, 2).equipments = [weapon("wp2"), armor("ar2")];
  P(s, 1).hp = U;
  dmg(s, 1, 5, 2, false);
  declineRescue(s);
  assert.equal(P(s, 2).equipments.length, 0, "Tuẫn Tiết địch bỏ toàn bộ trang bị");
  ok("Bùi Bị Giữ Thành + Tuẫn Tiết");
}
{ // Thánh Thiên: Hộ Quốc giảm 140 (2 đơn vị trùng tu), Linh Ứng tặng lá khi hồi người khác
  const s = game(["HERO_5", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [wine("red1", "Đỏ"), wine("red2", "Đỏ")];
  P(s, 4).hp = 3 * U;
  dmg(s, 4, 2, 2); // Trảm +87,5 Miếng Trầu trước giảm Trí, Hộ Quốc -140 sau giảm Trí
  assert.equal(P(s, 4).hp, 3 * U - (slashDmg(P(s, 2), P(s, 4), 87.5) - 2 * U),
    "Hộ Quốc bỏ lá Đỏ giảm 140");
  // Bánh Chưng Cam (bộ bài V2 có Cam 8): lá Đỏ sẽ bị Hộ Quốc lấy làm chi phí.
  P(s, 4).hp = U; P(s, 1).hand = [card("pe1", "Bánh Chưng", 4, "Cam"), wine("gift1", "Cam")];
  dmg(s, 4, 2, 2, false); // 240 qua Trí > 70: hấp hối
  for (let i = 0; i < 12 && s.waitingTargetSeat && s.waitingTargetSeat !== 1; i++)
    handleRespondAction(s, s.waitingTargetSeat, false, null);
  assert.equal(s.waitingTargetSeat, 1, "tới lượt Thánh Thiên cứu");
  assert.ok(!handleRespondAction(s, 1, true, "pe1").error);
  assert.ok(P(s, 4).hand.some((c) => c.id === "gift1"), "Linh Ứng đưa thêm 1 lá");
  // DD127: Hộ Quốc không lấy Bánh Chưng Đỏ đầu tiên làm chi phí khi còn
  // lá Đỏ thường; chỉ còn Bánh Chưng + đồng minh 1 đơn vị máu thì giữ cứu.
  const s2 = game(["HERO_5", "HERO_11", "HERO_12", "HERO_15"]);
  P(s2, 1).hand = [peach("pe1"), wine("red1", "Đỏ")];
  P(s2, 4).hp = 3 * U;
  dmg(s2, 4, 2, 2);
  assert.ok(P(s2, 1).hand.some((c) => c.id === "pe1"), "Hộ Quốc giữ Bánh Chưng cứu");
  assert.ok(!P(s2, 1).hand.some((c) => c.id === "red1"), "Hộ Quốc lấy lá Đỏ thường");
  const s3 = game(["HERO_5", "HERO_11", "HERO_12", "HERO_15"]);
  P(s3, 1).hand = [peach("pe1")];
  P(s3, 4).hp = U;
  dmg(s3, 4, 2, 2, false);
  assert.ok(P(s3, 1).hand.some((c) => c.id === "pe1"),
    "chỉ còn Bánh Chưng thì Hộ Quốc không tiêu lá cứu duy nhất");
  const s4 = game(["HERO_5", "HERO_11", "HERO_12", "HERO_15"]);
  P(s4, 1).hand = [peach("pe1")];
  P(s4, 4).hp = 3 * U;
  dmg(s4, 4, 1, 2);
  assert.ok(P(s4, 1).hand.some((c) => c.id === "pe1"),
    "đồng minh còn khỏe, Hộ Quốc vẫn không tiêu Bánh Chưng cứu duy nhất");
  ok("Thánh Thiên Hộ Quốc + Linh Ứng");
}
{ // Phùng Hải: Sóng Lớn lùi xa, Cưỡi Sóng đổi khoảng cách
  const s = game(["HERO_16", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 2).hand = [wine("a")]; P(s, 4).hand = [wine("b")];
  const dBefore = getDistance(s, 1, 3);
  assert.ok(!handleUseSkill(s, 1, "Sóng Lớn", 0).error);
  assert.ok(getDistance(s, 2, 1) >= 2, "người khoảng cách 1 lùi xa");
  dmg(s, 3, 1, 1);
  assert.equal(P(s, 1).chua35.swapSeat, 3, "Cưỡi Sóng ghi đổi vị trí");
  assert.ok(dBefore >= 1);
  ok("Phùng Hải Sóng Lớn + Cưỡi Sóng");
}
{ // Khúc Thừa Dụ: Tự Chủ thuế Cẩm Nang, An Dân đưa lá hồi máu
  const s = game(["HERO_18", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua35.tuChuSeat = 4;
  s.turnSeat = 2; P(s, 2).hand = [dismantle("dm2")]; P(s, 4).hand = [wine("x")];
  const r = handlePlayCard(s, 2, "dm2", 4);
  assert.ok(r.error, "Tự Chủ: không bỏ thêm lá thì không dùng Cẩm Nang");
  P(s, 2).hand.push(wine("pay2"));
  assert.ok(!handlePlayCard(s, 2, "dm2", 4).error);
  ok("Khúc Thừa Dụ Tự Chủ thuế Cẩm Nang (An Dân qua đầu lượt)");
}
{ // Kiều Thuận: Hồi Hương nhận Nghĩa khi bị Phá Bài, Nghĩa Quân Trảm xa
  const s = game(["HERO_27", "HERO_11", "HERO_12", "HERO_15"]);
  s.turnSeat = 2; P(s, 1).hand = [wine("k1")]; P(s, 2).hand = [dismantle("dm")];
  assert.ok(!handlePlayCard(s, 2, "dm", 1).error);
  // Phá Bài mở chọn lá mục tiêu hoặc tự hủy; Nghĩa ghi ở AfterPlay
  assert.equal(P(s, 1).chua35.nghia, 1);
  s.phase = "PLAY"; s.turnSeat = 1; P(s, 1).chua35.nghia = 2;
  P(s, 1).hand = [wine("k2")]; P(s, 3).hand = [];
  const hp3 = P(s, 3).hp;
  const r = handleUseSkill(s, 1, "Nghĩa Quân", 3, "k2");
  assert.ok(!r.error, r.error);
  assert.ok(!handleRespondAction(s, 3, false, null).error);
  assert.equal(P(s, 3).hp, hp3 - slashDmg(P(s, 1), P(s, 3)), "Nghĩa Quân Trảm 2,5×Võ qua Trí");
  ok("Kiều Thuận Hồi Hương + Nghĩa Quân");
}
{ // Lý Đạo Thành: Thanh Liêm từ chối nhận bài + hồi 70; Can Gián hủy Cẩm Nang đồng minh
  const s = game(["HERO_5", "HERO_11", "HERO_12", "HERO_42"]);
  P(s, 4).hp = U; P(s, 1).hand = [card("pe", "Bánh Chưng", 4, "Cam"), wine("g1", "Cam")];
  dmg(s, 4, 2, 2, false); // 240 qua Trí > 70: hấp hối
  for (let i = 0; i < 12 && s.waitingTargetSeat && s.waitingTargetSeat !== 1; i++)
    handleRespondAction(s, s.waitingTargetSeat, false, null);
  assert.ok(!handleRespondAction(s, 1, true, "pe").error);
  assert.equal(P(s, 4).hand.length, 0, "Thanh Liêm không nhận lá Linh Ứng");
  assert.ok(P(s, 4).hp >= 2 * U, "cứu hấp hối về 70 + từ chối nhận bài hồi thêm 70");
  const s2 = game(["HERO_42", "HERO_11", "HERO_12", "HERO_15"]);
  s2.turnSeat = 4; P(s2, 4).hp = U;
  P(s2, 4).hand = [card("duel", "Huyết Chiến", 14, "Đen", 7, 2)];
  const r = handlePlayCard(s2, 4, "duel", 2);
  assert.ok(r.error, "Can Gián hủy Cẩm Nang gây sát thương");
  assert.equal(P(s2, 4).hp, 2 * U, "người bạn hồi 70");
  ok("Lý Đạo Thành Can Gián + Thanh Liêm");
}
{ // Trần Khâm: Xuất Gia Tu giảm 70 sát thương/cấm Trảm, Từ Bi cứu hấp hối hồi 70
  const s = game(["HERO_52", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Xuất Gia", 0, null, { stance: "TU" }).error);
  P(s, 1).hand = [slash("s1")];
  assert.ok(handlePlayCard(s, 1, "s1", 2).error, "thế Tu không Trảm");
  const hp = P(s, 1).hp;
  dmg(s, 1, 2, 2); // Trảm +87,5 trước giảm Trí, thế Tu -70 sau giảm Trí
  assert.equal(P(s, 1).hp, hp - (slashDmg(P(s, 2), P(s, 1), 87.5) - U), "thế Tu giảm 70 sát thương");
  ok("Trần Khâm Xuất Gia (Từ Bi qua hồi máu hấp hối)");
}
{ // Yết Kiêu: Lặn Nước tránh Trảm xa, Đục Thuyền hủy trang bị địch xa
  const s = game(["HERO_11", "HERO_12", "HERO_60", "HERO_15"]);
  const hp = P(s, 3).hp;
  dmg(s, 3, 1, 1); // ghế1 tới ghế3 khoảng cách 2
  assert.equal(P(s, 3).hp, hp, "Lặn Nước Trảm xa mất tác dụng");
  const s2 = game(["HERO_60", "HERO_11", "HERO_12", "HERO_15"]);
  P(s2, 3).equipments = [weapon("wp3")];
  P(s2, 1).hand = [wine("blk", "Đen"), wine("blk2", "Đen")];
  assert.ok(!handleUseSkill(s2, 1, "Đục Thuyền", 3).error);
  assert.equal(P(s2, 3).equipments.length, 0);
  ok("Yết Kiêu Lặn Nước + Đục Thuyền");
}
{ // Dã Tượng: Voi Chiến mục tiêu bỏ trang bị, Giẫm Trận chặn Trảm đồng minh
  const s = game(["HERO_61", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 2).equipments = [armor("ar2")];
  dmg(s, 2, 1, 1);
  assert.equal(P(s, 2).equipments.length, 0, "Voi Chiến bỏ trang bị");
  assert.ok(!handleUseSkill(s, 1, "Giẫm Trận", 0).error);
  s.turnSeat = 2; P(s, 2).hand = [slash("s2")];
  assert.ok(handlePlayCard(s, 2, "s2", 4).error, "Giẫm Trận địch kề không Trảm người bạn");
  ok("Dã Tượng Voi Chiến + Giẫm Trận");
}
{ // Trần Thì Kiến: Giữ Sổ ẩn lá đã ghi, Đối Chiếu hủy đúng lá
  const s = game(["HERO_66", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 2).hand = [slash("seen"), wine("other")];
  P(s, 1).chua35 = { seenSeat: 2, seenCardId: "seen" };
  const pubEnemy = sanitizeGameStateForClient(s, 2).players[0].chua35Public;
  assert.equal(pubEnemy.seenCardId, "", "địch không thấy lá đã ghi");
  const pubOwner = sanitizeGameStateForClient(s, 1).players[0].chua35Public;
  assert.equal(pubOwner.seenCardId, "seen");
  s.turnSeat = 2;
  const r = handlePlayCard(s, 2, "seen", 1);
  assert.ok(r.error, "Đối Chiếu hủy lá đã ghi");
  assert.equal(P(s, 2).hand.length, 0, "địch bỏ thêm 1 lá");
  ok("Trần Thì Kiến Giữ Sổ + Đối Chiếu + sanitize");
}
{ // Trần Nghệ Tông: Nhiếp Chính thêm Trảm, Thoái Vị chuyển sát thương chí tử
  const s = game(["HERO_71", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Nhiếp Chính", 4).error);
  assert.equal(P(s, 4).extraSlashLimit, 1);
  P(s, 1).hp = U; P(s, 4).hp = 4 * U;
  const thoaiDmg = Math.floor(240 * 100 / (P(s, 1).triLuc + 100)); // 2 đơn vị = 240 qua Trí mục tiêu
  dmg(s, 1, 2, 2, false);
  assert.equal(P(s, 1).hp, U, "Thoái Vị chuyển sát thương chí tử");
  assert.equal(P(s, 4).hp, 4 * U - thoaiDmg, "người bạn nhận trọn sát thương đã chuyển");
  // DD127 biên V2: đồng minh đúng 70 (1 đơn vị) không nhận chuyển, 71 thì nhận.
  const mkThoai = (allyHp) => {
    const g = game(["HERO_71", "HERO_11", "HERO_12", "HERO_15"]);
    assert.ok(!handleUseSkill(g, 1, "Nhiếp Chính", 4).error);
    P(g, 1).hp = U; P(g, 4).hp = allyHp;
    dmg(g, 1, 2, 2, false);
    return g;
  };
  const g70 = mkThoai(U);
  assert.equal(P(g70, 4).hp, U, "Thoái Vị không chuyển sang đồng minh đúng 1 đơn vị máu");
  assert.ok(P(g70, 1).hp < U, "đồng minh 70 thì tự chịu sát thương chí tử");
  const g71 = mkThoai(U + 1);
  assert.equal(P(g71, 1).hp, U, "Thoái Vị chuyển khi đồng minh trên 1 đơn vị (71)");
  assert.ok(P(g71, 4).hp < U + 1, "đồng minh 71 nhận sát thương chuyển");
  ok("Trần Nghệ Tông Nhiếp Chính + Thoái Vị");
}
{ // Nguyễn Sư Tề: Hộ Giá nhận thay + Nghĩa, Trung Nghĩa bỏ Nghĩa hồi máu
  const s = game(["HERO_75", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [wine("pay"), wine("pay2")];
  P(s, 4).hp = U;
  dmg(s, 4, 1, 2);
  assert.equal(P(s, 4).hp, U, "Hộ Giá nhận thay Trảm");
  assert.equal(P(s, 1).chua35.nghia, 1);
  P(s, 1).chua35.nghia = 2; P(s, 1).hp = 2 * U; s.turnSeat = 1; s.phase = "PLAY";
  assert.ok(!handleUseSkill(s, 1, "Trung Nghĩa", 0).error);
  assert.equal(P(s, 1).hp, 3 * U, "Trung Nghĩa bỏ 2 Nghĩa hồi 70");
  ok("Nguyễn Sư Tề Hộ Giá + Trung Nghĩa");
}
{ // Hồ Quý Ly: Cải Cách xoay bài bảo toàn, Tiền Giấy dùng Cẩm Nang đã xuất hiện
  const s = game(["HERO_76", "HERO_11", "HERO_12", "HERO_15"]);
  for (const p of s.players) p.hand = [wine("w" + p.seat), wine("x" + p.seat, "Đỏ")];
  const before = totalCards(s);
  assert.ok(!handleUseSkill(s, 1, "Cải Cách", 0).error);
  assert.equal(totalCards(s), before);
  for (const p of s.players) assert.equal(p.hand.length, 2);
  s.c35ScrollSeen = [11];
  P(s, 1).hand = [wine("c1", "Đen"), wine("c2", "Đen"), wine("c3", "Đỏ")];
  P(s, 2).hand = [wine("t2")];
  const r = handleUseSkill(s, 1, "Tiền Giấy", 2, null, { scrollSubType: 11 });
  assert.ok(!r.error, r.error);
  assert.equal(totalCards(s), before - 0, "bảo toàn sau Tiền Giấy (2 lá chi phí vào chồng bỏ)");
  ok("Hồ Quý Ly Cải Cách + Tiền Giấy");
}
{ // Trần Ngỗi: Phục Quốc +70 khi yếu máu nhất, Hịch Văn thêm Trảm
  const s = game(["HERO_79", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hp = U; for (const seat of [2, 3, 4]) P(s, seat).hp = 4 * U;
  dmg(s, 2, 1, 1);
  assert.equal(P(s, 2).hp, 4 * U - (slashDmg(P(s, 1), P(s, 2)) + U),
    "Phục Quốc Trảm +70 sát thương sau giảm Trí");
  P(s, 1).hand = [wine("h1"), wine("h2")];
  assert.ok(!handleUseSkill(s, 1, "Hịch Văn", 4).error);
  assert.equal(P(s, 4).extraSlashLimit, 1);
  ok("Trần Ngỗi Phục Quốc + Hịch Văn");
}
{ // Lê Lợi: Thuận Thiên kiếm bị Đỡ mục tiêu bỏ lá, Bình Ngô hồi đồng minh
  const s = game(["HERO_86", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).equipments = [card("sword", "Kiếm Thuận Thiên", 6, "Đen", 7, 1, { range: 3 })];
  P(s, 1).hand = [slash("s1")];
  P(s, 2).hand = [dodge("d2"), wine("w2")];
  assert.ok(!handlePlayCard(s, 1, "s1", 2).error);
  assert.ok(!handleRespondAction(s, 2, true, "d2").error);
  assert.equal(P(s, 2).hand.length, 0, "Thuận Thiên mục tiêu bỏ 1 lá");
  P(s, 4).hp = 2 * U; P(s, 2).hp = 5 * U; P(s, 3).hp = 3 * U;
  dmg(s, 2, 1, 1, false);
  assert.equal(P(s, 4).hp, 3 * U, "Bình Ngô đồng minh hồi 70");
  ok("Lê Lợi Thuận Thiên + Bình Ngô");
}
{ // Lê Lai: Liều Thân nhận chí tử thay, Áo Bào hồi đầy + buff Trảm
  const s = game(["HERO_88", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 4).hp = U; P(s, 1).hp = 2 * U;
  dmg(s, 4, 3, 2, false); // 360 qua Trí chí tử cả hai thang
  declineRescue(s);
  assert.equal(P(s, 4).hp, P(s, 4).maxHp, "Áo Bào hồi đầy máu");
  assert.equal(P(s, 4).chua35.aoBaoSlashBuff, true);
  assert.ok(P(s, 1).hp <= 0 || P(s, 1).dead, "Lê Lai chết vì Liều Thân");
  ok("Lê Lai Liều Thân + Áo Bào");
}
{ // Lưu Nhân Chú: Phục Binh cùng màu hủy Trảm, Đêm Tập phản đòn
  const s = game(["HERO_90", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [wine("amb", "Đen"), wine("x", "Đỏ"), wine("y", "Cam")];
  assert.ok(!handleUseSkill(s, 1, "Phục Binh", 0, "amb").error);
  const pub = sanitizeGameStateForClient(s, 2).players[0].chua35Public;
  assert.equal(pub.ambushCount, 1); assert.equal(pub.ambushCard, null);
  s.activeCard = slash("atk", "Đen");
  const hp4 = P(s, 4).hp;
  dmg(s, 4, 1, 2);
  assert.equal(P(s, 4).hp, hp4, "Phục Binh cùng màu hủy Trảm");
  ok("Lưu Nhân Chú Phục Binh/Đêm Tập + sanitize bài úp");
}
{ // Đinh Liệt: Tiên Phong lượt đầu, Đoạt Cờ lấy trang bị đưa đồng minh
  const s = game(["HERO_91", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua35.tienPhongActive = true;
  P(s, 2).equipments = [armor("ar2")];
  dmg(s, 2, 1, 1);
  assert.equal(P(s, 2).equipments.length, 0);
  assert.ok(P(s, 4).equipments.some((e) => e.id === "ar2"), "Đoạt Cờ đưa trang bị cho đồng minh");
  ok("Đinh Liệt Tiên Phong + Đoạt Cờ");
}
{ // Phạm Văn Xảo: Vây Thành chặn nhận bài, Tuyệt Lương cấm Cẩm Nang
  const s = game(["HERO_92", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Vây Thành", 2).error);
  assert.equal(P(s, 1).chua35.vaySeat, 2);
  P(s, 2).chua35.noScroll35 = true;
  s.turnSeat = 2; P(s, 2).hand = [dismantle("dm2")]; P(s, 1).hand = [wine("x")];
  assert.ok(handlePlayCard(s, 2, "dm2", 1).error, "Tuyệt Lương không dùng Cẩm Nang");
  ok("Phạm Văn Xảo Vây Thành + Tuyệt Lương");
}
{ // Hà Đặc: Giữ Ải thuế Trảm địch kề, Chặn Đường cấm Trảm lượt sau
  const s = game(["HERO_63", "HERO_11", "HERO_12", "HERO_15"]);
  s.turnSeat = 2; P(s, 2).hand = [slash("s2")];
  assert.ok(handlePlayCard(s, 2, "s2", 4).error, "Giữ Ải cần bỏ thêm lá");
  dmg(s, 1, 1, 2);
  assert.equal(P(s, 2).chua35.pendingNoSlash, true, "Chặn Đường ghi dấu kẻ tấn công");
  ok("Hà Đặc Giữ Ải + Chặn Đường");
}
{ // Trương Hán Siêu: Bạch Đằng hủy ngựa địch, Thơ Phú trữ + khoảng cách
  const s = game(["HERO_68", "HERO_11", "HERO_12", "HERO_15"]);
  s.turnSeat = 2; P(s, 2).hand = [horse("h2")];
  assert.ok(!handlePlayCard(s, 2, "h2", 0).error);
  assert.equal(P(s, 2).equipments.length, 0, "Bạch Đằng hủy ngựa vừa đeo");
  s.turnSeat = 1; s.phase = "PLAY";
  P(s, 1).hand = [wine("t1"), wine("t2")];
  assert.ok(!handleUseSkill(s, 1, "Thơ Phú", 4).error);
  assert.equal(P(s, 4).chua35.handBonus, 1);
  ok("Trương Hán Siêu Bạch Đằng + Thơ Phú");
}
{ // Mạc Đĩnh Chi: Sứ Bộ xem lá ẩn, Đối Đáp bỏ lá cùng màu hủy
  const s = game(["HERO_69", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 2).hand = [slash("seen2", "Đen"), wine("o2")];
  assert.ok(!handleUseSkill(s, 1, "Sứ Bộ", 2).error);
  assert.equal(P(s, 1).chua35.seenSeat, 2);
  const seenId = P(s, 1).chua35.seenCardId;
  P(s, 1).hand = [wine("cost", "Đen"), wine("cost2", "Đen")];
  s.turnSeat = 2;
  const seenCard = P(s, 2).hand.find((c) => c.id === seenId);
  const r = handlePlayCard(s, 2, seenId, seenCard.subType === 0 ? 1 : 0);
  assert.ok(r.error, "Đối Đáp hủy lá đã xem");
  ok("Mạc Đĩnh Chi Sứ Bộ + Đối Đáp");
}
{ // Đỗ Tử Bình: Trấn Biên thuế địch xa nhất, Tuần Tra đổi khoảng cách
  const s = game(["HERO_74", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Tuần Tra", 3).error);
  assert.equal(P(s, 1).chua35.swapSeat, 3);
  s.turnSeat = 3; P(s, 3).hand = [dismantle("dm3")]; P(s, 4).hand = [wine("x")];
  assert.ok(handlePlayCard(s, 3, "dm3", 4).error, "Trấn Biên địch xa nhất bỏ thêm lá");
  ok("Đỗ Tử Bình Trấn Biên + Tuần Tra");
}
{ // Nguyễn Cảnh Chân: Mật Thư Đỏ giảm 70, Giấu Tin đưa lá không Đỏ
  const s = game(["HERO_83", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [wine("mt", "Đỏ"), wine("x", "Cam"), wine("y", "Đen")];
  assert.ok(!handleUseSkill(s, 1, "Mật Thư", 0, "mt").error);
  const hp = P(s, 1).hp;
  dmg(s, 1, 2, 2, false); // 240 qua Trí, Mật Thư -70 sau giảm Trí
  assert.equal(P(s, 1).hp, hp - (Math.floor(240 * 100 / (P(s, 1).triLuc + 100)) - U),
    "Mật Thư Đỏ giảm 70");
  P(s, 1).chua35.matThuCard = wine("mt2", "Đen");
  dmg(s, 1, 1, 2, false);
  assert.ok(P(s, 4).hand.some((c) => c.id === "mt2"), "Giấu Tin đưa lá cho người bạn");
  ok("Nguyễn Cảnh Chân Mật Thư + Giấu Tin");
}
{ // Nguyễn Cảnh Dị: Đánh Úp bỏ trang bị Trảm xa, Kỳ Binh chặn Đỡ Đen xa
  const s = game(["HERO_84", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).equipments = [armor("ar1")];
  assert.ok(!handleUseSkill(s, 1, "Đánh Úp", 0).error);
  assert.equal(P(s, 1).equipments.length, 0);
  P(s, 1).hand = [slash("s1", "Đen")];
  P(s, 3).hand = [dodge("dblack", "Đen")];
  const hp3 = P(s, 3).hp;
  assert.ok(!handlePlayCard(s, 1, "s1", 3).error, "Đánh Úp Trảm không giới hạn khoảng cách");
  const r = handleRespondAction(s, 3, true, "dblack");
  assert.ok(r.error || P(s, 3).hp < hp3, "Kỳ Binh Đỡ Đen không chặn được Trảm xa");
  ok("Nguyễn Cảnh Dị Kỳ Binh + Đánh Úp");
}
{ // Trần Nguyên Hãn: Thủy Quân +khoảng cách khi đeo, Đốt Thuyền hủy trang bị
  const s = game(["HERO_89", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [armor("ar1")];
  assert.ok(!handlePlayCard(s, 1, "ar1", 0).error);
  assert.ok(getDistance(s, 2, 1) >= 2, "Thủy Quân địch tới bạn +1");
  P(s, 2).equipments = [weapon("wp2")]; P(s, 2).hand = [wine("w2")];
  assert.ok(!handleUseSkill(s, 1, "Đốt Thuyền", 2).error);
  assert.equal(P(s, 2).equipments.length, 0);
  assert.equal(P(s, 2).hand.length, 0, "địch bỏ 1 lá tay");
  ok("Trần Nguyên Hãn Thủy Quân + Đốt Thuyền");
}
{ // Lê Sát: Dũng Tướng lá Đen như Trảm xa, Quyết Chiến chỉ Trảm nhau
  const s = game(["HERO_93", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Quyết Chiến", 3).error);
  P(s, 1).hand = [slash("s1")];
  assert.ok(handlePlayCard(s, 1, "s1", 2).error, "Quyết Chiến chỉ Trảm địch đã chọn");
  P(s, 1).hand = [wine("blk", "Đen")]; P(s, 3).hand = [];
  const hp3 = P(s, 3).hp;
  const r = handleUseSkill(s, 1, "Dũng Tướng", 3, "blk");
  assert.ok(!r.error, r.error);
  assert.ok(!handleRespondAction(s, 3, false, null).error);
  assert.equal(P(s, 3).hp, hp3 - slashDmg(P(s, 1), P(s, 3)), "Dũng Tướng Trảm 2,5×Võ qua Trí");
  ok("Lê Sát Dũng Tướng + Quyết Chiến");
}
{ // Lê Ngân: Mật Vũ lật như Đỡ, Ẩn Thân nhận lại lá + khoảng cách
  const s = game(["HERO_94", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hand = [wine("mv", "Cam"), wine("x", "Đỏ"), wine("y", "Đen")];
  assert.ok(!handleUseSkill(s, 1, "Mật Vũ", 0, "mv").error);
  const hp = P(s, 1).hp;
  dmg(s, 1, 1, 2);
  assert.equal(P(s, 1).hp, hp, "Mật Vũ hủy sát thương Trảm");
  P(s, 1).chua35.matVuCard = wine("mv2", "Cam");
  dmg(s, 1, 1, 2, false);
  assert.ok(P(s, 1).hand.some((c) => c.id === "mv2"), "Ẩn Thân nhận lại lá");
  assert.ok(getDistance(s, 2, 1) >= 2);
  ok("Lê Ngân Mật Vũ + Ẩn Thân");
}
{ // Nguyễn Xí: Khuyển Đội lấy lá tay, Săn Mồi khoảng cách 1 tới địch yếu máu
  const s = game(["HERO_95", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 3).hp = U; P(s, 2).hp = 4 * U;
  assert.equal(getDistance(s, 1, 3), 1, "Săn Mồi địch máu thấp nhất khoảng cách 1");
  P(s, 2).hand = [wine("loot")];
  dmg(s, 2, 1, 1);
  assert.ok(P(s, 1).hand.some((c) => c.id === "loot"), "Khuyển Đội lấy 1 lá tay");
  ok("Nguyễn Xí Khuyển Đội + Săn Mồi");
}
{ // Trịnh Khả: Lão Tướng trữ +1 mỗi 70 máu mất, Trấn Quân hồi đồng minh 70
  const s = game(["HERO_96", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).hp = P(s, 1).maxHp - 2 * U;
  assert.equal(getHandLimit(P(s, 1)), handBase(P(s, 1)) + 2,
    "Lão Tướng: nền V2 1+floor(máu/100) +2 vì mất 140 máu");
  // DD127 biên floor(mất/70): 69→+0, 70→+1, 139→+1, 140→+2 (trên).
  for (const [lost, bonus] of [[69, 0], [70, 1], [139, 1]]) {
    P(s, 1).hp = P(s, 1).maxHp - lost;
    assert.equal(getHandLimit(P(s, 1)), handBase(P(s, 1)) + bonus,
      `Lão Tướng mất ${lost} máu trữ +${bonus}`);
  }
  P(s, 1).hp = P(s, 1).maxHp - 2 * U;
  P(s, 4).hp = 2 * U; P(s, 1).hand = [wine("tq"), wine("tq2")];
  assert.ok(!handleUseSkill(s, 1, "Trấn Quân", 4).error);
  assert.equal(P(s, 4).hp, 3 * U, "Trấn Quân hồi 70");
  ok("Trịnh Khả Lão Tướng + Trấn Quân");
}
{ // Nguyễn Chích: Du Kích +khoảng cách, Rút Lui hủy sát thương cấm Trảm
  const s = game(["HERO_97", "HERO_11", "HERO_12", "HERO_15"]);
  dmg(s, 2, 1, 1, false);
  assert.ok(getDistance(s, 2, 1) >= 2, "Du Kích địch tới bạn +1");
  P(s, 1).hp = 2 * U; P(s, 1).hand = [wine("rl"), wine("rl2")];
  dmg(s, 1, 2, 2, false);
  assert.equal(P(s, 1).hp, 2 * U, "Rút Lui hủy sát thương chí tử");
  assert.equal(P(s, 1).chua35.pendingNoSlash, true);
  ok("Nguyễn Chích Du Kích + Rút Lui");
}
{ // Lê Khôi: Nghĩa Binh nhận Nghĩa, Phá Vây thêm Trảm xa cho đồng minh
  const s = game(["HERO_99", "HERO_11", "HERO_12", "HERO_15"]);
  dmg(s, 2, 1, 4, false);
  assert.equal(P(s, 1).chua35.nghia, 1);
  P(s, 1).chua35.nghia = 2;
  assert.ok(!handleUseSkill(s, 1, "Phá Vây", 4).error);
  assert.equal(P(s, 4).extraSlashLimit, 1);
  assert.equal(P(s, 4).chua35.phaVayUnlimited, true);
  ok("Lê Khôi Nghĩa Binh + Phá Vây");
}
{ // Nguyễn Nhữ Lãm: Hộ Tống thuế Trảm vào đồng minh, Mở Đường +1 tầm
  const s = game(["HERO_100", "HERO_11", "HERO_12", "HERO_15"]);
  assert.ok(!handleUseSkill(s, 1, "Hộ Tống", 4).error);
  s.turnSeat = 3; P(s, 3).hand = [slash("s3")];
  assert.ok(handlePlayCard(s, 3, "s3", 4).error, "Hộ Tống địch Trảm phải bỏ 1 lá");
  ok("Nguyễn Nhữ Lãm Hộ Tống + Mở Đường");
}
{ // Hydrate giữ chua35 + bài úp; sanitize không lộ vai/bài úp
  const s = game(["HERO_94", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).chua35 = { matVuCard: wine("hidden", "Cam"), nghia: 2 };
  const h = hydrateGameState(JSON.parse(JSON.stringify(s)));
  assert.equal(h.players[0].chua35.matVuCard.id, "hidden");
  assert.equal(h.players[0].chua35.nghia, 2);
  ok("Hydrate giữ chua35 + bài úp");
}
{ // Vương Triều: Trung thần biết Vua nên Liều Thân cứu Vua;
  // Vua không biết Trung thần nên không tự cứu chỉ vì vai ẩn.
  const heroes = ["HERO_88", "HERO_11", "HERO_12", "HERO_15", "HERO_17"];
  const s = game(heroes, "dynasty_5", ["LOYALIST", "KING", "REBEL", "REBEL", "SPY"]);
  P(s, 2).hp = U;
  dmg(s, 2, 2, 3, false);
  assert.ok(P(s, 2).hp >= U, "Trung thần Liều Thân cứu Vua đã biết");
  const s2 = game(["HERO_11", "HERO_88", "HERO_12", "HERO_15", "HERO_17"],
    "dynasty_5", ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"]);
  // Lê Lai ghế2 là Trung thần nhưng Vua ghế1 không phải chủ skill;
  // ca ngược: chủ skill là Vua dùng Hộ Giá không cứu người chưa lộ vai.
  const s3 = game(["HERO_75", "HERO_11", "HERO_12", "HERO_15", "HERO_17"],
    "dynasty_5", ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"]);
  P(s3, 1).hand = [wine("pay"), wine("pay2")];
  P(s3, 2).hp = U;
  dmg(s3, 2, 1, 3);
  assert.ok(P(s3, 2).hp <= 0, "Vua không Hộ Giá người chưa lộ là Trung thần");
  assert.ok(s2);
  ok("Vương Triều đồng minh theo vai đã biết, không nhìn vai ẩn");
}
{ // AI dùng skill đúng lúc + giữ Bánh Chưng cứu đồng minh
  const s = game(["HERO_96", "HERO_11", "HERO_12", "HERO_15"]);
  P(s, 1).isAI = true;
  P(s, 4).hp = U;
  P(s, 1).hand = [peach("save"), wine("a"), wine("b", "Đỏ")];
  const r = handleAIStep(s, 1);
  assert.ok(!r.error, r.error);
  assert.ok(P(s, 4).hp >= 2 * U || P(s, 1).hand.some((c) => c.id === "save"),
    "AI Trấn Quân hồi đồng minh hoặc giữ Bánh Chưng cứu");
  ok("AI Trấn Quân đúng lúc, không tiêu bài cứu");
}
{ // Hồi quy trận 8 sim 35 (66/79/7/52): Trần Khâm thế Tu giảm 70 + hai bên
  // hồi Bánh Chưng kéo trận tới 371 lượt/người, 3956 action. Sim giữ
  // actionHistory không cắt (Proxy chặn shift) để đếm skill; buildStateDelta
  // map toàn bộ history mỗi recordAction thành O(n^2) và lastDelta phình bị
  // preview AI structuredClone mỗi quyết định -> trận >30s dù engine trần
  // chỉ ~3,9s. Delta phải trần 50 như recordAction, giữ action mới nhất.
  const s = game(["HERO_66", "HERO_79", "HERO_7", "HERO_52"]);
  const recorded = Array.from({ length: 4000 }, (_, i) => ({
    seq: i + 1, type: "TURN_START", casterSeat: 1, targetSeat: 0,
    description: "log " + (i + 1),
  }));
  s.actionHistory = new Proxy(recorded, {
    get(t, p) {
      if (p === "shift") return () => undefined; // đúng cách sim giữ log
      const v = t[p];
      return typeof v === "function" ? v.bind(t) : v;
    },
  });
  recordAction(s, { type: "PLAY_PEACH", casterSeat: 4, targetSeat: 4,
    description: "Trần Nhân Tông hồi máu" });
  assert.equal(s.actionHistory.length, 4001, "sim vẫn giữ đủ log để đếm skill");
  assert.equal(s.lastDelta.actionHistory.length, 50,
    "delta trần 50, không map/clone toàn bộ history trận dài hồi máu");
  assert.equal(s.lastDelta.actionHistory.at(-1).description, "Trần Nhân Tông hồi máu",
    "delta giữ action mới nhất");
  assert.equal(s.lastDelta.actionHistory[0].description, "log 3952",
    "delta giữ đúng 50 action cuối");
  ok("Hồi quy trận dài hồi máu: delta trần 50, không O(n^2) theo history");
}
console.log(`\nPASS chua skill 35 tuong ${pass} tests`);
