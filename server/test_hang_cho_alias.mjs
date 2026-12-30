// Hàng chờ alias/STARTED (2026-12-28): alias chỉ chủ đặt, retire đích hợp lệ,
// STARTED kiểm roster, ghế party giả hết hạn, find ưu tiên chờ lâu.
// Chạy: node server/test_hang_cho_alias.mjs
import assert from "node:assert/strict";
import { createMatchmakingQueue } from "./matchmaking_queue_store.js";

let now = 1_000_000;
const q = createMatchmakingQueue({ nowFn: () => now, rankOf: () => 100 });
const A = { $id: "a" }, B = { $id: "b" }, C = { $id: "c" }, D = { $id: "d" };
const room = (id, host, slots) => ({ roomId: id, modeId: "2v2", hostUserId: host, status: "WAITING",
  slots: slots || [0, 1, 2, 3].map((i) => ({ seatNumber: i + 1, userId: i === 0 ? host : "empty",
    userName: i === 0 ? host : "", isDragon: i === 0 || i === 2, isEmpty: i !== 0 })) });
const ctx = (name) => ({ name, rank: 100 });

// Enqueue không ghi đè phòng người khác, kể cả STARTED; chủ cũng không reset STARTED.
assert.ok(q.action(A, { action: "mm_enqueue", room: room("r_a", "a") }, ctx("A")).ok);
assert.ok(q.action(B, { action: "mm_enqueue", room: room("r_b", "b") }, ctx("B")).ok);
assert.equal(q.action(B, { action: "mm_enqueue", room: room("r_a", "b") }, ctx("B")).code, "room_exists");

// Alias qua previousRoomId: người ngoài không chiếm được phòng nạn nhân.
assert.ok(q.action(B, { action: "mm_join", roomId: "r_a", previousRoomId: "r_a",
  partyMembers: [{ userId: "b", userName: "B" }] }, ctx("B")).ok);
assert.equal(q.resolveAlias("r_a"), "r_a", "B không phải chủ r_a nên không đặt alias được");
// Chủ phòng gộp sang phòng mình đã vào thì alias hợp lệ.
assert.ok(q.action(A, { action: "mm_join", roomId: "r_b", partyMembers: [{ userId: "a", userName: "A" }] }, ctx("A")).ok);
assert.ok(q.action(A, { action: "mm_retire", roomId: "r_a", targetRoomId: "r_b" }, ctx("A")).ok);
assert.equal(q.resolveAlias("r_a"), "r_b");
assert.equal(q.action(A, { action: "mm_poll", roomId: "r_a" }, ctx("A")).room.roomId, "r_b");

// Retire đích không tồn tại / tự vòng / chủ chưa có ghế đích đều bị chặn.
assert.ok(q.action(C, { action: "mm_enqueue", room: room("r_c", "c") }, ctx("C")).ok);
assert.equal(q.action(C, { action: "mm_retire", roomId: "r_c", targetRoomId: "khong_co" }, ctx("C")).code, "bad_retire_target");
assert.equal(q.action(C, { action: "mm_retire", roomId: "r_c", targetRoomId: "r_c" }, ctx("C")).code, "bad_retire_target");
assert.equal(q.action(C, { action: "mm_retire", roomId: "r_c", targetRoomId: "r_b" }, ctx("C")).code, "bad_retire_target");

// STARTED bỏ slots: ghế chưa xác thực bị chặn; ghế trống NPC tự lấp
// không hỏi (CT0006/DD241); trùng người bị chặn;
// isDragon do server suy, client lật không vào roster.
{
  const slots = [
    { seatNumber: 1, userId: "c", userName: "C", isDragon: false, isEmpty: false },
    { seatNumber: 2, userId: "d", userName: "D", isDragon: true, isEmpty: false },
    { seatNumber: 3, userId: "bot_1", userName: "Bot", isAI: true, isDragon: false, isEmpty: false },
    { seatNumber: 4, userId: "empty", userName: "", isDragon: true, isEmpty: true },
  ];
  // d là party chưa xác thực, ghế 4 trống.
  assert.ok(q.action(C, { action: "mm_enqueue", room: room("r_d", "c", slots), party: true }, ctx("C")).ok);
  assert.equal(q.action(C, { action: "mm_update", room: { roomId: "r_d", status: "STARTED" } }, ctx("C")).code, "unverified_slot");
  assert.ok(q.action(D, { action: "mm_poll", roomId: "r_d" }, ctx("D")).room);
  // Trùng người vẫn bị chặn trước khi tự lấp.
  const dup = slots.map((s, i) => i === 3 ? { ...s, userId: "d", isEmpty: false } : s);
  assert.equal(q.action(C, { action: "mm_update", room: { roomId: "r_d", status: "STARTED", slots: dup } }, ctx("C")).code, "dup_slot");
  // Ghế 4 trống: NPC tự lấp không hỏi, STARTED qua, roster đủ 4 ghế.
  const started = q.action(C, { action: "mm_update", room: { roomId: "r_d", status: "STARTED" } }, ctx("C"));
  assert.ok(started.room.slots.every((s) => !s.isEmpty), "NPC tự lấp ghế trống");
  assert.equal(started.room.slots[3].badge, "NPC");
  assert.match(started.room.slots[3].userName, /^NPC · /);
  assert.ok(started.ok, JSON.stringify(started));
  assert.deepEqual(q.startedRoster("r_d").slots.map((s) => s.isDragon), [true, false, true, false],
    "isDragon ghế 1/3 do server suy");
  assert.equal(q.action(D, { action: "mm_enqueue", room: room("r_d", "d") }, ctx("D")).code, "room_exists");
  assert.equal(q.action(C, { action: "mm_enqueue", room: room("r_d", "c") }, ctx("C")).code, "room_started");
}

// Ghế party giả chưa xác thực quá 15 giây tự trống.
{
  const slots = [
    { seatNumber: 1, userId: "a", userName: "A", isDragon: true, isEmpty: false },
    { seatNumber: 2, userId: "ghost", userName: "Ma", isDragon: false, isEmpty: false },
    { seatNumber: 3, userId: "empty", userName: "", isDragon: true, isEmpty: true },
    { seatNumber: 4, userId: "empty", userName: "", isDragon: false, isEmpty: true },
  ];
  assert.ok(q.action(A, { action: "mm_enqueue", room: room("r_ghost", "a", slots), party: true }, ctx("A")).ok);
  now += 16000;
  const polled = q.action(A, { action: "mm_poll", roomId: "r_ghost" }, ctx("A")).room;
  assert.equal(polled.slots[1].isEmpty, true, "ghế ma tự trống sau 15s");
}

// mm_find ưu tiên phòng chờ lâu hơn phòng mới ngang người.
{
  const q2 = createMatchmakingQueue({ nowFn: () => now, rankOf: () => 100 });
  assert.ok(q2.action(A, { action: "mm_enqueue", room: room("r_old", "a") }, ctx("A")).ok);
  now += 20000;
  // Chủ phòng cũ vẫn poll/heartbeat nên ghế verified còn tươi, phòng chờ
  // 31 giây vẫn sống để được ưu tiên; vắng quá 30 giây thì thành ghế ma.
  q2.action(A, { action: "mm_heartbeat", roomId: "r_old" }, ctx("A"));
  now += 11000;
  assert.ok(q2.action(B, { action: "mm_enqueue", room: room("r_new", "b") }, ctx("B")).ok);
  // Phòng mới có thêm 1 người thật nhưng phòng cũ chờ 31s vẫn được ưu tiên.
  assert.ok(q2.action(C, { action: "mm_join", roomId: "r_new", partyMembers: [{ userId: "c", userName: "C" }] }, ctx("C")).ok);
  const found = q2.action(D, { action: "mm_find", modeId: "2v2" }, ctx("D"));
  assert.equal(found.room.roomId, "r_old");
}
// Alias hết hạn khi phòng đích hết hạn.
{
  now += 200000;
  q.action(A, { action: "mm_poll", roomId: "r_b" }, ctx("A")); // kích expire
  assert.equal(q.resolveAlias("r_a"), "r_a");
}
console.log("PASS hang cho alias: chu alias, retire hop le, STARTED kiem roster, ghe ma het han, find cho lau");
