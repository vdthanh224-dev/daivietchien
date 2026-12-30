// Lan07 tang-toc20: Quoc Chien cua choi that — hang cho 8 ghe, phe le Rong/chan Phuong,
// NPC tu lap khong hoi khi STARTED, khong doi luat/ti le/thuong.
import assert from "node:assert/strict";
import { createMatchmakingQueue, MM_MODES, mmSeatCount } from "./matchmaking_queue_store.js";

let pass = 0;
const ok = (c, l) => { assert.ok(c, l); pass++; console.log("PASS", l); };

ok(MM_MODES.has("quoc_chien"), "MM_MODES co quoc_chien");
ok(mmSeatCount("quoc_chien") === 8, "quoc_chien 8 ghe");
ok(!MM_MODES.has("campaign_1v1"), "campaign_1v1 (Chien Dich da tach) van dong");

let now = 1_700_000_000_000;
const q = createMatchmakingQueue({ nowFn: () => now, requiredHumans: () => 8 });
const host = { $id: "u_host", name: "Chu Phong" };
const slots = Array.from({ length: 8 }, (_, i) => i === 0
  ? { seatNumber: 1, userId: "u_host", userName: "Chu Phong", isEmpty: false }
  : { seatNumber: i + 1, userId: "empty", isEmpty: true });
const enq = q.action(host, { action: "mm_enqueue", room: { roomId: "qc_room_1", modeId: "quoc_chien", hostUserId: "u_host", slots } }, { name: "Chu Phong", rank: 100 });
ok(enq.ok && enq.room.modeId === "quoc_chien" && enq.room.slots.length === 8, "enqueue quoc_chien 8 ghe");
ok(enq.room.npcFill.auto === true && enq.room.npcFill.prompt === null && enq.room.npcFill.hoiChoThem === false, "NPC tu lap khong hoi");
const expectDragon = [true, false, true, false, true, false, true, false];
ok(JSON.stringify(enq.room.slots.map(s => s.isDragon)) === JSON.stringify(expectDragon),
  "phe ghe le Rong/chan Phuong: " + enq.room.slots.map(s => s.isDragon ? "R" : "P").join(""));

// Khach that join ghe 2 (Phuong), poll xac thuc.
const guest = { $id: "u_guest", name: "Khach" };
const join = q.action(guest, { action: "mm_join", roomId: "qc_room_1", partyMembers: [{ userId: "u_guest", userName: "Khach" }] }, { name: "Khach", rank: 90 });
ok(join.ok && join.room.slots[1].userId === "u_guest" && join.room.slots[1].isDragon === false, "khach ghe 2 phe Phuong");
const poll = q.action(guest, { action: "mm_poll", roomId: "qc_room_1" }, { name: "Khach", rank: 90 });
ok(poll.ok && poll.room.slots[1].verified === true, "khach poll xac thuc ghe");

// Chu phong STARTED sau ngan sach cho: 6 ghe trong tu lap NPC ten rieng + huy hieu.
now += 9000;
q.action(host, { action: "mm_poll", roomId: "qc_room_1" }, { name: "Chu Phong", rank: 100 });
const started = q.action(host, { action: "mm_update", room: { roomId: "qc_room_1", status: "STARTED" } }, { name: "Chu Phong", rank: 100 });
ok(started.ok && started.room.status === "STARTED", "STARTED quoc_chien");
const ss = started.room.slots;
ok(ss.length === 8 && ss.every(s => !s.isEmpty), "8/8 ghe day sau tu lap");
ok(JSON.stringify(ss.map(s => s.isDragon)) === JSON.stringify(expectDragon), "STARTED giu phe 4 Rong/4 Phuong");
const npcs = ss.filter(s => s.isAI);
ok(npcs.length === 6 && npcs.every(s => s.badge && s.userName && s.actor_kind === "npc"), "6 NPC ten rieng + huy hieu");
ok(new Set(npcs.map(s => s.npc_id)).size === 6, "NPC khong trung danh tinh");
const roster = q.startedRoster("qc_room_1");
ok(roster && roster.modeId === "quoc_chien" && roster.slots.filter(s => s.isDragon).length === 4, "roster draft 4 Rong/4 Phuong");

// Hoi quy nhanh cac mode khac khong doi phe.
for (const [mode, count, dragon] of [
  ["2v2", 4, [true, false, true, false]],
  ["dynasty_8", 8, [null, null, null, null, null, null, null, null]],
  ["boss_coop", 4, [true, true, true, false]],
  ["ffa_8", 8, [false, false, false, false, false, false, false, false]],
]) {
  const qq = createMatchmakingQueue({ nowFn: () => now });
  const r = qq.action(host, { action: "mm_enqueue", room: { roomId: "r_" + mode, modeId: mode, hostUserId: "u_host",
    slots: Array.from({ length: count }, (_, i) => i === 0 ? { seatNumber: 1, userId: "u_host", isEmpty: false } : { seatNumber: i + 1, userId: "empty", isEmpty: true }) } }, { name: "Chu Phong" });
  ok(r.ok && JSON.stringify(r.room.slots.map(s => s.isDragon)) === JSON.stringify(dragon), "hoi quy phe " + mode);
}
console.log(pass + " PASS");
