// Làn06B tăng-tốc23 — ca biên bổ sung ngoài 14 ca làn15 tăng-tốc22.
// Chạy: node test/test_lan06b_edge.mjs
import assert from "node:assert/strict";
import { aiSuspicionTestHooks, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";
const { aiSuspicionScore, aiSuspicionEvidence, noteAiSuspicionAction } = aiSuspicionTestHooks;
let n = 0; const check = (name, fn) => { fn(); n++; console.log(`PASS ${name}`); };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
function mk(round = 1) {
  const roles = ["KING","LOYALIST","REBEL","REBEL","SPY","LOYALIST","REBEL","REBEL"];
  return { modeId: "dynasty_8", roundNumber: round, actionHistory: [], aiSuspicionLedger: {},
    players: roles.map((role, i) => ({ seat: i + 1, role, isAlive: true, hp: 4, maxHp: 4, hand: [], equipments: [], judgements: [], generalName: `G${i+1}` })) };
}
const P = (s, seat) => s.players[seat - 1];
const feed = (s, acts) => acts.forEach(a => noteAiSuspicionAction(s, a));

check("2 Trảm trúng Vua cùng vòng = +520, 2 sự kiện (không nuốt đòn hai)", () => {
  const s = mk();
  feed(s, [
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 },
    { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 2 },
  ]);
  near(aiSuspicionScore(s, P(s,2), P(s,3)), 520);
  assert.equal(aiSuspicionEvidence(s, P(s,2), P(s,3)).hostileEvents, 2);
});
check("phai đúng 0.8/vòng: 260 -> 208 -> 166.4 -> 133.12; đọc không đột biến sổ", () => {
  const s = mk(1);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1 }]);
  const before = JSON.stringify(s.aiSuspicionLedger);
  for (const [round, want] of [[2,208],[3,166.4],[4,133.12]]) { s.roundNumber = round; near(aiSuspicionScore(s, P(s,2), P(s,3)), want); }
  assert.equal(JSON.stringify(s.aiSuspicionLedger), before);
});
check("ghi vòng sau vật chất hoá phai rồi cộng mới: 260*0.8+260=468", () => {
  const s = mk(1);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  s.roundNumber = 2;
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1 }]);
  near(aiSuspicionScore(s, P(s,2), P(s,3)), 468);
});
check("ý đồ bị Đỡ vòng1 không nuốt DAMAGE_TAKEN skill vòng2", () => {
  const s = mk(1);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  s.roundNumber = 2;
  feed(s, [{ type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1 }]);
  near(aiSuspicionScore(s, P(s,2), P(s,3)), 260 * 0.8 + 260);
  assert.equal(aiSuspicionEvidence(s, P(s,2), P(s,3)).hostileEvents, 2);
});
check("sổ bền: 200 hành động đệm + history cắt 50 vẫn giữ điểm; trần cặp <=56", () => {
  const s = mk(1);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1 }]);
  for (let i = 0; i < 200; i++) {
    const a = { type: "DRAW", casterSeat: (i % 8) + 1, targetSeat: ((i + 1) % 8) + 1 };
    s.actionHistory.push(a); if (s.actionHistory.length > 50) s.actionHistory.shift();
    noteAiSuspicionAction(s, a);
  }
  near(aiSuspicionScore(s, P(s,2), P(s,3)), 260);
  assert.ok(Object.keys(s.aiSuspicionLedger).length <= 56);
});
check("sổ không lộ ra client qua sanitizeGameStateForClient", () => {
  const s = mk(1);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }]);
  const out = sanitizeGameStateForClient(s, 2);
  assert.ok(!JSON.stringify(out).includes("aiSuspicionLedger"), "ledger leaked");
});
check("JSON round-trip giữ nguyên điểm (bền qua serialize/restart)", () => {
  const s = mk(1);
  feed(s, [{ type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 }, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1 }]);
  const s2 = JSON.parse(JSON.stringify(s)); s2.roundNumber = 3;
  near(aiSuspicionScore(s2, P(s2,2), P(s2,3)), 166.4);
});
console.log(`\nLAN06B EDGE ${n}/${n} PASS`);
