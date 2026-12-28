// Phạt bỏ draft/khóa/đếm ngược (2026-12-28): khóa ngay 5/15/30, biên lai
// không đếm đôi, count/rankDelta thật, PvE không phạt.
// Chạy: node server/test_phat_bo.mjs
import assert from "node:assert/strict";
import { applyAbandonPenalty, penaltyView, abandonCountToday, PVP_MODES } from "./abandon_store.js";

const now = Date.UTC(2026, 11, 28, 3, 0, 0); // 10:00 Việt Nam
{
  const m = { pvpRank: 100 };
  const first = applyAbandonPenalty(m, { receiptKey: "r1:1", modeId: "2v2", now });
  assert.equal(first.applied, true);
  assert.equal(first.lockMinutes, 5);
  assert.equal(first.abandonCount, 1);
  assert.equal(first.rankDelta, -10);
  assert.equal(first.until, now + 5 * 60000);
  assert.equal(first.remainingMs, 5 * 60000);
  assert.equal(first.locked, true);
  // Settle trùng biên lai không đếm đôi, không gia hạn khóa.
  const dup = applyAbandonPenalty(m, { receiptKey: "r1:1", modeId: "2v2", now: now + 60000 });
  assert.equal(dup.applied, false);
  assert.equal(dup.abandonCount, 1);
  assert.equal(m.pvpLockUntil, now + 5 * 60000);
  // Lần 2/3 trong ngày leo thang 15/30 phút.
  const second = applyAbandonPenalty(m, { receiptKey: "r2:1", modeId: "quoc_chien", now: now + 360000 });
  assert.equal(second.lockMinutes, 15);
  assert.equal(second.abandonCount, 2);
  const third = applyAbandonPenalty(m, { receiptKey: "r3:1", modeId: "1v1", now: now + 720000 });
  assert.equal(third.lockMinutes, 30);
  assert.equal(third.abandonCount, 3);
}
// rankDelta theo sàn hạng thật; count hỏng/ngày cũ chuẩn hóa.
{
  const m = { pvpRank: 4, abandonDay: { day: "2026-12-27", count: 9 }, pvpLockUntil: now + 60000 };
  const view = penaltyView(m, now);
  assert.equal(view.rankDelta, -4);
  assert.equal(view.abandonCount, 0, "count ngày cũ không hiện");
  assert.equal(abandonCountToday({ abandonDay: { day: "2026-12-28", count: "x" } }, now), 0);
  assert.equal(abandonCountToday({ abandonDay: { day: "2026-12-28", count: -3 } }, now), 0);
  const applied = applyAbandonPenalty(m, { receiptKey: "r9:2", modeId: "2v2", now });
  assert.equal(applied.abandonCount, 1);
  assert.equal(applied.lockMinutes, 5);
}
// PvE không phạt; biên lai mảng cũ reset sạch.
for (const mode of ["boss_coop", "guild_boss_solo", "campaign_1v1"]) {
  assert.equal(PVP_MODES.has(mode), false);
  const m = { pvpRank: 50 };
  assert.equal(applyAbandonPenalty(m, { receiptKey: "x:1", modeId: mode, now }).applied, false);
  assert.equal(m.pvpLockUntil, undefined);
}
{
  const m = { pvpRank: 50, abandonReceipts: ["cũ"] };
  assert.equal(applyAbandonPenalty(m, { receiptKey: "r1:1", modeId: "2v2", now }).applied, true);
  assert.equal(typeof m.abandonReceipts, "object");
}
console.log("PASS phat bo: khoa ngay 5/15/30, bien lai khong dem doi, PvE mien");
