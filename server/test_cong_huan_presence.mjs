// Công Huân restart/reconnect/rank (2026-12-28): lịch sử ngắt/AFK bền,
// ân hạn 120 giây, restart không xóa dấu vết.
// Chạy: node server/test_cong_huan_presence.mjs
import assert from "node:assert/strict";
import { markDisconnected, markReconnected, markTakeover, presencePenalty } from "./presence_store.js";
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
// Nhiều lần ngắt ngắn cộng dồn quá ân hạn: phạt.
{
  const p = { seat: 1 };
  markDisconnected(p, t0); markReconnected(p, t0 + 70000);
  markDisconnected(p, t0 + 80000); markReconnected(p, t0 + 140000);
  assert.equal(p.disconnectedMs, 130000);
  assert.equal(presencePenalty(p, t0 + 140000), true);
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
  assert.equal(p1.everDisconnected, true);
  assert.equal(presencePenalty(p1, t0 + 5000), true);
  assert.equal(p2.afkTakeoverEver, true);
  assert.equal(p2.isAiTakeover, true, "AFK takeover không bị restart xóa");
  assert.equal(presencePenalty(p2, t0 + 5000), true);
  // Ghế đang chơi bình thường, restart ngắt 60 giây rồi về: không phạt.
  markReconnected(p3, t0 + 65000);
  assert.equal(presencePenalty(p3, t0 + 65000), false);
  // Ghế vắng 200 giây sau restart mới về: phạt.
  const room2 = deserializeRoom(record, { now: t0 + 5000 });
  const late = room2.state.players[2];
  markReconnected(late, t0 + 205000);
  assert.equal(presencePenalty(late, t0 + 205000), true);
}
console.log("PASS cong huan presence: an han 120s, vang qua han/takeover phat, restart giu dau vet");
