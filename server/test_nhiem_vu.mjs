// Nhiệm vụ claim/arena/số (2026-12-28).
// Chạy: node server/test_nhiem_vu.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkinAction, normalizeQuestProgress, vnDay } from "./checkin_store.js";

const now = Date.UTC(2026, 11, 28, 3, 0, 0);
const day = vnDay(now);
function fakeDb(member) {
  return { transaction: async (fn) => fn({
    get: async () => member,
    put: async (_t, _id, value) => { Object.assign(member, value); },
  }) };
}
// Tiến độ rác/khổng lồ/thập phân = 0, ngày rác bỏ.
assert.deepEqual(normalizeQuestProgress({
  [day]: { play1: 999, win1: 1e308, play3: 1.9, win3: "3" },
  "2027-02-30": { play1: 1 }, rac: { play1: 1 },
}), { [day]: { play1: 0, win1: 0, play3: 0, win3: 0, checkin: 0 } });
assert.deepEqual(normalizeQuestProgress({ [day]: { play1: true, win3: [3] } })[day].win3, 0);
// Claim tiến độ hỏng bị chặn; đã claim thì duplicate không lỗi.
{
  const m = { silver: "x", expBonusDay: { [day]: "999" }, accountExp: "5",
    questProgress: { [day]: { play1: 999 } }, receipts: {} };
  await assert.rejects(() => checkinAction(fakeDb(m), { $id: "u" },
    { action: "daily_quest_claim", questId: "play1" }, now), /Chưa hoàn thành/);
  m.receipts["dailyquest:" + day + ":play1"] = now;
  const r = await checkinAction(fakeDb(m), { $id: "u" },
    { action: "daily_quest_claim", questId: "play1" }, now);
  assert.equal(r.duplicate, true);
  assert.equal(m.silver, 0); assert.equal(m.expBonusDay[day], 30); assert.equal(m.accountExp, 5); // tài sản chuỗi giữ phần nguyên, EXP phụ kẹp trần 30
}
// Ghi tiến độ thật tăng tới trần, claim cộng số sạch trần EXP phụ 30.
{
  const m = { silver: 10, expBonusDay: { [day]: 29 }, accountExp: 0, questProgress: {}, receipts: {} };
  for (let i = 0; i < 3; i++)
    await checkinAction(fakeDb(m), { $id: "u" },
      { action: "quest_progress", matchId: "m" + i, won: true, pvpReal: true }, now);
  assert.deepEqual(m.questProgress[day], { play1: 1, win1: 1, play3: 3, win3: 3, checkin: 0 });
  const r = await checkinAction(fakeDb(m), { $id: "u" },
    { action: "daily_quest_claim", questId: "win3" }, now);
  assert.equal(r.granted.silver, 150);
  assert.equal(r.granted.exp, 1, "trần EXP phụ 30/ngày");
  assert.equal(m.silver, 160);
}
// Arena ghi nhiệm vụ ngày; PvP thật mọi địch người thật, matchId thật.
const campaign = readFileSync(new URL("./campaign_store.js", import.meta.url), "utf8");
assert.match(campaign, /checkinAction\(db,\{ \$id: entry\.uid \},\{action:"quest_progress"/);
const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(server, /pvpReal:opponents\.length>0&&opponentSeats\.length===opponents\.length/);
console.log("PASS nhiem vu: so sach mot chuan, duplicate truoc, arena ghi tien do, PvP that");
