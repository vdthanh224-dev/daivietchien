// Thẻ #18: legacy 144 khóa bề mặt, chữ Trầu/Đỡ đúng V2, bỏ hao lính /30,
// Chính Trị xét sau hấp hối (chốt tạm Tể Tướng theo V2).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createDeck, createDeck144, createDeck168 } from "./functions/game-engine/src/deck.js";
import { initGame, applyDamageToPlayer, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";

// Bộ theo chế độ không còn đường 144/số 0; legacy chỉ còn import trực tiếp cho test cũ.
for (const size of [104, 130, 208]) {
  const d = createDeck(size);
  assert.equal(d.length, size);
  assert.ok(d.every(c => c.rank >= 1 && c.rank <= 10), `bộ ${size} không số 0`);
}
assert.notEqual(createDeck(144).length, 144, "createDeck(144) không còn mở bộ legacy");
// Bộ 130 cân màu 33/33/32/32 (xác suất phán xét gần 25% mỗi màu), giữ tỉ lệ loại.
{
  const d = createDeck(130);
  const cnt = (suit) => d.filter(c => c.suit === suit).length;
  assert.deepEqual([cnt("Đỏ"), cnt("Cam"), cnt("Đen"), cnt("Xanh Dương")], [33, 33, 32, 32]);
  assert.equal(d.filter(c => [0, 1, 2].includes(c.subType)).length, 43, "Trảm 43");
  assert.equal(d.filter(c => c.subType === 3).length, 18, "Đỡ 18");
  assert.equal(new Set(d.map(c => c.id)).size, 130, "id duy nhất");
  for (let r = 1; r <= 10; r++) assert.ok(d.some(c => c.rank === r), `có số ${r}`);
}
assert.equal(createDeck144().length, 144, "legacy giữ cho test/tương thích trực tiếp");

// Desc Đỡ chặn Trảm + Mưa Tên ở mọi bảng còn lộ (104/168/144).
for (const [name, deck] of [["104", createDeck(104)], ["168", createDeck168()], ["144", createDeck144()]]) {
  const dodges = deck.filter(c => c.subType === 3);
  assert.ok(dodges.length > 0, name);
  assert.ok(dodges.every(c => /Trảm/.test(c.desc) && /Mưa Tên/.test(c.desc)), `desc Đỡ bộ ${name}: ${dodges[0].desc}`);
  const wines = deck.filter(c => c.subType === 5);
  assert.ok(wines.every(c => /87,5/.test(c.desc) && !/\+1/.test(c.desc)), `desc Trầu bộ ${name}: ${wines[0]?.desc}`);
}

// Chữ người chơi thấy: log Trầu +87,5, không còn +1; desc TRAC_LAC thang mới.
const engineSrc = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.ok(!engineSrc.includes("Miếng Trầu: +1"), "log kèm Miếng Trầu không +1");
assert.ok(!engineSrc.includes("xem như Miếng Trầu: Đòn Trảm kế tiếp được +1"), "log Trác Lạc không +1");
assert.ok(engineSrc.includes("Miếng Trầu: +87,5"), "log Trầu +87,5");
const catalogSrc = readFileSync(new URL("./hero_catalog.js", import.meta.url), "utf8");
const tracLac = catalogSrc.match(/TRAC_LAC:\[.*?\]/s)?.[0] || "";
assert.ok(/87,5/.test(tracLac) && !/\+1 sát thương/.test(tracLac), `desc TRAC_LAC: ${tracLac}`);

// Hao lính V2 mới dòng72: đủ 30 sát thương thật mất 1 lính, dư cộng dồn.
assert.ok(engineSrc.includes("_soldierDmgRemainder"), "có hao lính theo sát thương thật /30");

const mk = () => {
  const s = initGame("the18-" + Math.random(), [1, 2, 9, 10].map((n, i) =>
    ({ seat: i + 1, heroId: `HERO_${n}`, userId: "u" + i, isAI: false })), "2v2", { firstTeamId: "dragon" });
  for (const p of s.players) { p.hand = []; p.equipments = []; p.skills = []; p.triLuc = 0; p.soldiersRemaining = 50; p.soldiersTemp = 0; }
  s.players[0].chinhTri = 0; s.players[1].chinhTri = 100; // chênh 100 -> chắc chắn rút nếu được xét
  s.players[1].hp = 50; s.turnSeat = 1; s.phase = "PLAY";
  return s;
};
const slashLethal = (s) => applyDamageToPlayer(s, 2, 100, "Trảm", "NORMAL", true, { attackerSeat: 1, bigScaled: true, skipTriReduction: true });
const chinhDraws = (s) => (s.actionHistory || []).filter(a => a.type === "CHINH_TRI_DRAW").length;

// Hao lính: 90 sát thương thật mất 3 lính.
{
  const s = mk(); s.players[1].hp = 500;
  applyDamageToPlayer(s, 2, 90, "Trảm", "NORMAL", true, { attackerSeat: 1, bigScaled: true });
  assert.equal(s.players[1].soldiersRemaining, 47, "90 ST thật hao 3 lính");
}

// Cứu sống: Chính Trị xét sau hấp hối, người được cứu (Chính cao) rút 1.
{
  const s = mk();
  s.players[1].hand = [{ id: "peach-the18", name: "Bánh Chưng", suit: "Đỏ", rank: 5, category: 0, subType: 4, desc: "" }];
  slashLethal(s);
  assert.equal(s.phase, "AWAIT_NEAR_DEATH");
  assert.equal(chinhDraws(s), 0, "chưa xét Chính Trị khi đang hấp hối");
  let guard = 0;
  while (s.phase === "AWAIT_NEAR_DEATH" && guard++ < 10) {
    const seat = s.waitingTargetSeat;
    const peach = s.players.find(p => p.seat === seat)?.hand.find(c => c.subType === 4);
    handleRespondAction(s, seat, !!peach, peach?.id || null);
  }
  assert.ok(s.players[1].hp > 0, "được cứu sống");
  assert.equal(chinhDraws(s), 1, "cứu sống xong mới xét Chính Trị rút bài");
}

// Chết hẳn: người chết Chính cao không rút.
{
  const s = mk();
  slashLethal(s);
  let guard = 0;
  while (s.phase === "AWAIT_NEAR_DEATH" && guard++ < 10) handleRespondAction(s, s.waitingTargetSeat, false, null);
  assert.ok(s.players[1].hp <= 0 && s.players[1].isAlive === false, "chết hẳn");
  assert.equal(chinhDraws(s), 0, "người chết không rút Chính Trị");
}
console.log("PASS the18 engine/bo bai/chu/hao linh/Chinh Tri");
