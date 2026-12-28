// Áo Bào Hoàng Tộc quy đổi máu lớn (2026-12-28): chặn 2 máu cũ
// = 2 x BIG_HP_UNIT (140) sát thương gốc ở hệ máu lớn, hệ cũ giữ 2 điểm.
// Chạy: node server/test_ao_bao_mau_lon.mjs
import assert from "node:assert/strict";
import { initGame, applyDamageToPlayer, BIG_HP_UNIT } from "./functions/game-engine/src/gameEngine.js";
import { CARD_CATEGORIES, CARD_SUBTYPES, createDeck80, createDeck150 } from "./functions/game-engine/src/deck.js";

const robe = (id) => ({
  id, name: "Áo Bào Hoàng Tộc", suit: "Heart", rank: 1,
  category: CARD_CATEGORIES.EQUIPMENT, subType: CARD_SUBTYPES.ARMOR,
});

function bigGame() {
  const s = initGame("ao-bao-big", ["HERO_9", "HERO_1", "HERO_2", "HERO_10"]
    .map((heroId, i) => ({ seat: i + 1, heroId, isAI: true })), "2v2");
  assert.equal(s.bigStats, true);
  s.phase = "PLAY"; s.turnSeat = 1;
  const target = s.players[1]; // Cao Lỗ, Trí 88
  target.equipments = [robe("robe-big")];
  target.aoBaoCharges = 2;
  return [s, target];
}

const origRandom = Math.random;
Math.random = () => 0.99; // Chính Trị không rút bài, giữ test xác định
try {
  assert.equal(BIG_HP_UNIT, 70);

  // Đòn gốc 90: giáp chặn trọn, còn 50/140 sức chặn.
  {
    const [s, target] = bigGame();
    const hp = target.hp;
    applyDamageToPlayer(s, 2, 90, "Trảm", "NORMAL", true,
      { attackerSeat: 1, bigScaled: true });
    assert.equal(target.hp, hp, "90 sát thương gốc phải bị Áo Bào chặn trọn");
    assert.ok(Math.abs(target.aoBaoCharges - 50 / 70) < 1e-6,
      `charges còn ${target.aoBaoCharges}, chờ ${50 / 70}`);
    assert.ok(target.equipments.some((c) => c.id === "robe-big"), "chưa hết sức chặn thì chưa hủy");

    // Đòn gốc 90 nữa: chặn nốt 50, còn 40 qua giảm Trí 88 -> sàn Trảm 30.
    applyDamageToPlayer(s, 2, 90, "Trảm", "NORMAL", true,
      { attackerSeat: 1, bigScaled: true });
    assert.equal(hp - target.hp, 30);
    assert.equal(target.aoBaoCharges, 0);
    assert.ok(!target.equipments.some((c) => c.id === "robe-big"), "hết 140 sức chặn phải hủy Áo Bào");
    assert.ok(s._discard.some((c) => c.id === "robe-big"));
  }

  // Đòn gốc 141: chặn 140, còn 1 rồi sàn Trảm hiện hành nâng thành 30.
  {
    const [s, target] = bigGame();
    const hp = target.hp;
    applyDamageToPlayer(s, 2, 141, "Trảm", "NORMAL", true,
      { attackerSeat: 1, bigScaled: true });
    assert.equal(hp - target.hp, 30);
    assert.equal(target.aoBaoCharges, 0);
  }

  // Bỏ qua giáp: Áo Bào không chặn, không hao.
  {
    const [s, target] = bigGame();
    const hp = target.hp;
    applyDamageToPlayer(s, 2, 90, "Trảm", "NORMAL", true,
      { attackerSeat: 1, bigScaled: true, ignoreArmor: true });
    assert.equal(hp - target.hp, Math.floor(90 * 100 / 188)); // 47
    assert.equal(target.aoBaoCharges, 2);
    assert.ok(target.equipments.some((c) => c.id === "robe-big"));
  }

  // Hệ cũ giữ nguyên: chặn đúng 2 điểm.
  {
    const [s, target] = bigGame();
    s.bigStats = false;
    target.maxHp = 4; target.hp = 4;
    applyDamageToPlayer(s, 2, 1, "Trảm", "NORMAL", true, { attackerSeat: 1 });
    assert.equal(target.hp, 4);
    assert.equal(target.aoBaoCharges, 1);
    applyDamageToPlayer(s, 2, 2, "Trảm", "NORMAL", true, { attackerSeat: 1 });
    assert.equal(target.hp, 3);
    assert.equal(target.aoBaoCharges, 0);
    assert.ok(!target.equipments.some((c) => c.id === "robe-big"));
  }

  // Mô tả lá ở cả hai bộ bài khớp luật mới.
  for (const deck of [createDeck80(), createDeck150()]) {
    const cards = deck.filter((c) => c.name === "Áo Bào Hoàng Tộc");
    assert.ok(cards.length >= 1);
    for (const c of cards) assert.match(c.desc, /140 ở hệ máu lớn/);
  }
} finally {
  Math.random = origRandom;
}
console.log("PASS ao bao mau lon: 140 chan truoc Tri, hao dan, het huy, he cu 2 diem, ignoreArmor");
