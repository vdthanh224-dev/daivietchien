import assert from "node:assert/strict";
import {
  initGame,
  handleUseSkill,
  handleEndTurn,
  handleRespondAction,
  hydrateGameState,
  sanitizeGameStateForClient,
} from "./functions/game-engine/src/gameEngine.js";
import { getHeroById, PDF400_V11_HERO_IDS } from "./functions/game-engine/src/heroes.js";

function make4(ids) {
  return ids.map((heroId, idx) => ({
    seat: idx + 1,
    heroId,
    isAI: false,
    userId: `u_${idx + 1}`,
    playerName: `P${idx + 1}`,
  }));
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS [${passed}]: ${name}`);
}

const origRandom = Math.random;
Math.random = () => 0.5;
try {
  // 1. Metadata & Round 1 Seat 1 start-of-turn mark (idempotent)
  test("Mai An Tiem metadata + Round 1 Seat 1 gets exactly 1 watermelon mark", () => {
    assert.ok(PDF400_V11_HERO_IDS.has("HERO_108"));
    const h = getHeroById("HERO_108");
    assert.equal(h.name, "Mai An Tiêm");
    assert.equal(h.skillTexts[0].name, "Dưa Hấu");
    assert.equal(h.skillTexts[1].name, "Đảo Hoang");
    const s = initGame("mat_1", make4(["HERO_108", "HERO_104", "HERO_107", "HERO_102"]), "2v2");
    const p1 = s.players[0];
    assert.equal(p1.matWatermelonMarks, 1);
  });

  // 2. Dưa Hấu consumes 1 mark, heals +45 HP, rejects full HP, rejects 0 marks, triggers Tranh Hôn
  test("Dua Hau eats 1 mark to heal +45 HP, rejects full HP & 0 marks, triggers Tranh Hon", () => {
    const s = initGame("mat_2", make4(["HERO_108", "HERO_105", "HERO_104", "HERO_102"]), "2v2");
    s.phase = "PLAY";
    s.turnSeat = 1;
    const mat = s.players[0];
    const ally = s.players[3];
    const tt = s.players[1];
    tt.hand = [{ id: "tt_c1", name: "Trảm", suit: "Đen", rank: 5, category: 0, subType: 1 }];
    ally.hp = ally.maxHp;
    assert.ok(handleUseSkill(s, 1, "Dưa Hấu", 4, null).error, "Full HP rejected");
    ally.hp = ally.maxHp - 100;
    const before = ally.hp;
    const r = handleUseSkill(s, 1, "Dưa Hấu", 4, null);
    assert.equal(r.success, true);
    assert.equal(ally.hp, before + 45);
    assert.equal(mat.matWatermelonMarks, 0);
    // Tranh Hôn prompt should fire for Thủy Tinh on the heal
    assert.equal(s.phase, "AWAIT_TRANH_HON");
    assert.equal(s.waitingTargetSeat, 2);
    handleRespondAction(s, 2, false, "");
    assert.equal(s.phase, "PLAY");
    assert.ok(handleUseSkill(s, 1, "Dưa Hấu", 4, null).error, "0 marks rejected");
  });

  // 3. Đảo Hoang requires 4 marks, spends 3 marks, draws 4 cards, leaves 1 mark
  test("Dao Hoang requires 4 marks, exchanges 3 marks for 4 cards leaving 1 mark", () => {
    const s = initGame("mat_3", make4(["HERO_108", "HERO_104", "HERO_107", "HERO_102"]), "2v2");
    s.phase = "PLAY";
    s.turnSeat = 1;
    const mat = s.players[0];
    mat.matWatermelonMarks = 3;
    assert.ok(handleUseSkill(s, 1, "Đảo Hoang", 0, null).error, "3 marks must fail");
    mat.matWatermelonMarks = 4;
    const handBefore = mat.hand.length;
    const r = handleUseSkill(s, 1, "Đảo Hoang", 0, null);
    assert.equal(r.success, true);
    assert.equal(mat.matWatermelonMarks, 1);
    assert.equal(mat.hand.length, handBefore + 4);
  });

  // 4. Old DAO_HOANG hooks neutralized in V11 (no +1 def distance, no end-turn +40 heal)
  test("Old DAO_HOANG end-turn +40 heal does NOT fire in V11 mode", () => {
    const s = initGame("mat_4", make4(["HERO_108", "HERO_104", "HERO_107", "HERO_102"]), "2v2");
    s.phase = "PLAY";
    s.turnSeat = 1;
    const mat = s.players[0];
    mat.equipments = [];
    mat.hp = 300;
    mat.hand = [];
    handleEndTurn(s, 1);
    if (s.phase === "AWAIT_THONG_SOAI_TARGET") handleRespondAction(s, 1, false, "");
    assert.equal(mat.hp, 300, "Old DAO_HOANG +40 heal must NOT trigger in V11");
  });

  // 5. Hydrate + sanitize preserve matWatermelonMarks and matLastMarkTurnKey
  test("Mai An Tiem state persists cleanly through hydrateGameState and sanitizeGameStateForClient", () => {
    const s = initGame("mat_5", make4(["HERO_108", "HERO_104", "HERO_107", "HERO_102"]), "2v2");
    const mat = s.players[0];
    mat.matWatermelonMarks = 3;
    mat.matLastMarkTurnKey = "2:5:1";
    const hydrated = hydrateGameState(JSON.parse(JSON.stringify(s)), "mat_5");
    assert.equal(hydrated.players[0].matWatermelonMarks, 3);
    assert.equal(hydrated.players[0].matLastMarkTurnKey, "2:5:1");
    const snap = sanitizeGameStateForClient(hydrated, 1);
    assert.equal(snap.players[0].matWatermelonMarks, 3);
    assert.equal(snap.players[0].matLastMarkTurnKey, "2:5:1");
  });

  console.log(`\nALL_MAI_AN_TIEM_TESTS_PASS (${passed}/${passed})`);
} finally {
  Math.random = origRandom;
}
