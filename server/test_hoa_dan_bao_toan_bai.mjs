import assert from "node:assert/strict";
import { initGame, handleEndTurn, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";

const totalCards = (s) => (s._deck?.length || 0) + (s._discard?.length || 0)
  + s.players.reduce((n, p) => n + (p.hand?.length || 0) + (p.equipments?.length || 0) + (p.judgements?.length || 0), 0);

const players = [1, 2, 3, 4].map((seat) => ({
  seat, userId: `u${seat}`, generalName: `T${seat}`,
  heroId: seat === 1 ? "HERO_13" : `HERO_${seat + 4}`, maxHp: 4, isAI: false,
}));
const s = initGame("hoa-dan", players, "2v2", { firstTeamId: "dragon" });
const phamTu = s.players.find((p) => p.seat === 1);
// Move an armor from the deck onto Phạm Tu (conserving total).
const armorIdx = s._deck.findIndex((c) => String(c.subType).includes("ARMOR") || /giáp/i.test(c.name || ""));
assert.ok(armorIdx >= 0, "deck has an armor");
const [armor] = s._deck.splice(armorIdx, 1);
phamTu.equipments = [armor];
phamTu.hp = 2; phamTu.maxHp = 4;
s.phase = "PLAY"; s.turnSeat = 1;
const before = totalCards(s);
const discardBefore = s._discard.length;

let r = handleEndTurn(s, 1);
assert.ok(!r.error, r.error);
assert.equal(s.phase, "AWAIT_HOA_DAN");
r = handleRespondAction(s, 1, true, null);
assert.ok(!r.error, r.error);
assert.ok(s.targetCardSelection, "equipment selection started");
const token = s.targetCardSelection.options?.[0]?.token || s.targetCardSelection.options?.[0]?.id;
assert.ok(token, JSON.stringify(s.targetCardSelection).slice(0, 300));
// Selection resolution goes through handleRespondAction with the token as cardId.
r = handleRespondAction(s, 1, true, token);
assert.ok(!r.error, r.error);
assert.equal(phamTu.equipments.length, 0, "equipment removed");
assert.equal(phamTu.hp, 3, "healed 1");
assert.ok(s._discard.some((c) => c.id === armor.id), "discarded equipment is in discard pile");
assert.ok(s._discard.length > discardBefore);
assert.equal(totalCards(s), before, "total cards conserved");
console.log("test_hoa_dan_bao_toan_bai PASS", { before, after: totalCards(s) });
