// Công Huân restart/reconnect/rank (2026-12-28): lịch sử ngắt/AFK bền,
// ân hạn 120 giây, restart không xóa dấu vết.
// Chạy: node server/test_cong_huan_presence.mjs
import assert from "node:assert/strict";
import { markDisconnected, markReconnected, markTakeover, presencePenalty } from "./presence_store.js";
import { applyAbandonPenalty, reduceAbandonWarning, abandonCountToday } from "./abandon_store.js";
import { serializeRoom, deserializeRoom } from "./battle_store.js";

const t0 = 1_700_000_000_000;
// Ngắt 1 giây quay lại: không phạt.
{
  const p = { seat: 1 };
  markDisconnected(p, t0);
  markReconnected(p, t0 + 1000);
  assert.equal(p.everDisconnected, true);
  assert.equal(p.disconnectedMs, 1000);
  assert.equal(presencePenalty(p, t0 + 1000), false);
}
// Vắng quá 120 giây rồi về phút chót: phạt, dấu vết không bị reconnect xóa.
{
  const p = { seat: 1 };
  markDisconnected(p, t0);
  markReconnected(p, t0 + 121000);
  assert.equal(presencePenalty(p, t0 + 121000), true);
  assert.equal(p.everDisconnected, true);
}
// Ân hạn TỪNG LẦN NGẮT: nhiều đợt ngắn trong 120 giây không cộng dồn
// thành phạt; mỗi lần về trong ân hạn giảm 1 bậc cảnh báo (sàn 0).
{
  const p = { seat: 1, disconnectWarningLevel: 2 };
  markDisconnected(p, t0); markReconnected(p, t0 + 70000);
  assert.equal(p.disconnectWarningLevel, 1, "về trong ân hạn giảm 1 bậc");
  assert.ok(p.pendingWarningReliefKey, "có biên lai giảm bậc cho sổ member");
  markDisconnected(p, t0 + 80000); markReconnected(p, t0 + 140000);
  assert.equal(p.disconnectedMs, 130000, "lịch sử tổng vắng vẫn giữ");
  assert.equal(p.disconnectWarningLevel, 0);
  assert.equal(p.graceReconnects, 2);
  assert.equal(presencePenalty(p, t0 + 140000), false, "đợt ngắn không cộng dồn phạt");
  // Đúng biên 120 giây: trong ân hạn. 120001ms: quá hạn, tăng bậc + phạt.
  const q = { seat: 2 };
  markDisconnected(q, t0); markReconnected(q, t0 + 120000);
  assert.equal(presencePenalty(q, t0 + 120000), false, "đúng 120s trong ân hạn");
  markDisconnected(q, t0 + 200000);
  assert.equal(presencePenalty(q, t0 + 320000), false, "đợt đang dở đúng 120s chưa phạt");
  assert.equal(presencePenalty(q, t0 + 320001), true, "đợt đang dở quá 120s phạt");
  markReconnected(q, t0 + 320001);
  assert.equal(q.disconnectWarningLevel, 1, "quá ân hạn tăng 1 bậc");
  assert.equal(presencePenalty(q, t0 + 320001), true);
  // Về trong ân hạn sau đó giảm bậc nhưng không xóa lịch sử quá hạn.
  markDisconnected(q, t0 + 400000); markReconnected(q, t0 + 410000);
  assert.equal(q.disconnectWarningLevel, 0);
  assert.equal(presencePenalty(q, t0 + 410000), true, "lịch sử quá hạn giữ nguyên");
}
// Giảm bậc cảnh báo bỏ trận trong sổ member: count tụt 1, biên lai từng
// đợt chống giảm trùng, sàn 0, khóa đang chạy không bị rút ngắn.
{
  const m = { pvpRank: 100 };
  applyAbandonPenalty(m, { receiptKey: "m1:1", modeId: "2v2", now: t0 });
  applyAbandonPenalty(m, { receiptKey: "m2:1", modeId: "2v2", now: t0 + 1000 });
  assert.equal(abandonCountToday(m, t0 + 1000), 2);
  const lockUntil = m.pvpLockUntil;
  const r1 = reduceAbandonWarning(m, { receiptKey: "m3:1:ep1", now: t0 + 2000 });
  assert.equal(r1.applied, true);
  assert.equal(abandonCountToday(m, t0 + 2000), 1, "giảm 1 bậc cảnh báo");
  assert.equal(m.pvpLockUntil, lockUntil, "không rút ngắn khóa đang chạy");
  const rDup = reduceAbandonWarning(m, { receiptKey: "m3:1:ep1", now: t0 + 3000 });
  assert.equal(rDup.applied, false, "biên lai trùng không giảm hai lần");
  assert.equal(abandonCountToday(m, t0 + 3000), 1);
  reduceAbandonWarning(m, { receiptKey: "m4:1:ep2", now: t0 + 4000 });
  assert.equal(abandonCountToday(m, t0 + 4000), 0);
  const rFloor = reduceAbandonWarning(m, { receiptKey: "m5:1:ep3", now: t0 + 5000 });
  assert.equal(rFloor.applied, false, "sàn 0 không âm");
  assert.equal(abandonCountToday(m, t0 + 5000), 0);
  // Lần bỏ kế tiếp sau khi giảm bậc khóa lại từ bậc thấp.
  const again = applyAbandonPenalty(m, { receiptKey: "m6:1", modeId: "2v2", now: t0 + 6000 });
  assert.equal(again.lockMinutes, 5);
}
// AI takeover rồi IM_BACK/reconnect: vẫn phạt.
{
  const p = { seat: 1, afkTakeover: true, isAiTakeover: true, afkStreak: 2 };
  markReconnected(p, t0);
  p.afkTakeover = false; p.afkStreak = 0; // IM_BACK
  assert.equal(p.afkTakeoverEver, true);
  assert.equal(presencePenalty(p, t0), true);
  const q = { seat: 2 };
  markTakeover(q);
  assert.equal(presencePenalty(q, t0), true);
}
// Restart: lịch sử trước restart giữ nguyên; ngắt do restart trong ân hạn
// không phạt, vắng quá ân hạn sau restart thì phạt.
{
  const room = {
    lastActivity: t0,
    draft: { slots: [{ seat: 1 }, { seat: 2 }] },
    state: { status: "PLAYING", players: [
      { seat: 1, userId: "u1", isDisconnected: true, disconnectedAt: t0 - 100000, everDisconnected: true, disconnectedMs: 50000 },
      { seat: 2, userId: "u2", afkTakeover: true, isAiTakeover: true },
      { seat: 3, userId: "u3" },
    ] },
  };
  const record = serializeRoom("room1", room, t0);
  const restored = deserializeRoom(record, { now: t0 + 5000 });
  const [p1, p2, p3] = restored.state.players;
  assert.equal(p1.disconnectedMs, 150000, "cộng phần vắng trước restart");
  assert.equal(p1.disconnectEpisodeMs, 100000, "đợt ngắt đóng băng qua restart");
  assert.equal(p1.everDisconnected, true);
  // Đợt đang dở 100s trước restart + 5s sau = 105s, còn trong ân hạn từng
  // đợt (tổng lịch sử 150s không cộng dồn phạt); vắng thêm quá 120s phạt.
  assert.equal(presencePenalty(p1, t0 + 5000), false);
  assert.equal(presencePenalty(p1, t0 + 25000), false, "đợt qua restart đúng 120s chưa phạt");
  assert.equal(presencePenalty(p1, t0 + 25001), true, "đợt qua restart quá 120s phạt");
  // Restart lần hai trong lúc vẫn vắng: không cộng vắng oan, ân hạn đợt
  // giữ nguyên (phần vắng trước lưu đóng băng, downtime không tính).
  const record2 = serializeRoom("room1", restored, t0 + 10000);
  const restored2 = deserializeRoom(record2, { now: t0 + 90000 });
  const p1b = restored2.state.players[0];
  assert.equal(p1b.disconnectEpisodeMs, 105000, "restart hai lần không cộng oan");
  markReconnected(p1b, t0 + 95000);
  assert.equal(p1b.lastReconnectWithinGrace, true, "về trong ân hạn đợt sau restart hai lần");
  assert.equal(presencePenalty(p1b, t0 + 95000), false);
  assert.equal(p2.afkTakeoverEver, true);
  assert.equal(p2.isAiTakeover, true, "AFK takeover không bị restart xóa");
  assert.equal(presencePenalty(p2, t0 + 5000), true);
  // Ghế đang chơi bình thường, restart ngắt 60 giây rồi về: không phạt,
  // giảm bậc cảnh báo.
  p3.disconnectWarningLevel = 1;
  markReconnected(p3, t0 + 65000);
  assert.equal(presencePenalty(p3, t0 + 65000), false);
  assert.equal(p3.disconnectWarningLevel, 0, "restart về trong ân hạn giảm bậc");
  assert.ok(p3.pendingWarningReliefKey);
  // Ghế vắng 200 giây sau restart mới về: phạt.
  const room2 = deserializeRoom(record, { now: t0 + 5000 });
  const late = room2.state.players[2];
  markReconnected(late, t0 + 205000);
  assert.equal(presencePenalty(late, t0 + 205000), true);
}
console.log("PASS cong huan presence: an han tung lan ngat 120s, ve trong han giam bac canh bao, qua han/takeover phat, restart giu lich su");
