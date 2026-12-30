// G06 dong dau probe mo rong (goi-tiep2 lan02, staging, khong ghi/push)
// Kiem: phong VT8 day, roi phong ha preview, start payload, doi mode,
// va AN HAN GIU CHO 60s khi ngat ket noi phong hen (DD211/DD43/DD29).
import assert from "node:assert";
import { createCustomRoomStore } from "./custom_room_store.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log("PASS", m); };
const sock = () => ({ readyState: 1, send() {} });
const member = (id) => ({ userId: id, userName: id, socket: sock() });

let now = 10_000_000;
const store = createCustomRoomStore({ nowFn: () => now });

// VT8: day 8 nguoi preview 35, nguoi thu 9 bi chan, trung join khong nhan doi ghe
const host = member("host8");
const r8 = store.createRoom(host, "dynasty_8");
ok(r8.ok, "tao phong dynasty_8");
const code8 = r8.room.code;
for (let i = 2; i <= 8; i++) ok(store.joinRoom(code8, member("g" + i)).ok, "khach " + i + " vao VT8");
let view = store.serializeRoom(store.getRoom(code8));
ok(view.rewardPreview?.amountCurrent === 35 && view.dynastyHumans === 8 && view.graceSec === 60,
  "VT8 day 8/8: preview 35 Bac + an han 60s");
ok(store.joinRoom(code8, member("g9")).ok === false, "nguoi thu 9 bi chan phong day");
ok(store.joinRoom(code8, member("g2")).ok && store.serializeRoom(store.getRoom(code8)).dynastyHumans === 8,
  "join trung cung user khong nhan doi ghe/preview");
for (let i = 2; i <= 8; i++) store.setReady(code8, "g" + i, true);
const started = store.startRoom(code8, "host8");
ok(started.ok && started.matchRoom.rewardPreview?.amountCurrent === 35 && started.matchRoom.graceSec === 60,
  "start VT8: payload tran mang preview 35 + grace 60");

// Roi phong chu dong: preview ha ngay (khong an han cho leave)
const s2 = createCustomRoomStore({ nowFn: () => now });
const r5 = s2.createRoom(member("h5"), "dynasty_5");
s2.joinRoom(r5.room.code, member("a5"));
ok(s2.serializeRoom(s2.getRoom(r5.room.code)).rewardPreview.amountCurrent === 15, "VT5 2/5 preview 15");
s2.leaveRoom("a5", r5.room.code);
view = s2.serializeRoom(s2.getRoom(r5.room.code));
ok(view.rewardPreview.amountCurrent === 10 && view.dynastyHumans === 1, "roi phong chu dong: preview ha 15->10 ngay");

// Doi mode VT5->VT8: tiers/preview theo mode moi; boss khong hua thuong
ok(s2.setMode(r5.room.code, "h5", "dynasty_8").ok, "chu phong doi VT5->VT8");
view = s2.serializeRoom(s2.getRoom(r5.room.code));
ok(view.rewardPreview.amountFull === 35 && view.rewardPreview.tiers.length === 8, "doi mode: preview full 35, 8 bac");
const rb = s2.createRoom(member("hb"), "boss_coop");
ok(!("rewardPreview" in s2.serializeRoom(rb.room)), "phong boss_coop khong hua thuong Vuong Trieu");

// AN HAN: ngat ket noi phong hen dynasty phai GIU CHO 60s (DD211)
const s3 = createCustomRoomStore({ nowFn: () => now });
const h3 = member("h3"), a3 = member("a3");
const r3 = s3.createRoom(h3, "dynasty_5");
s3.joinRoom(r3.room.code, a3);
const disc = s3.handleDisconnect(a3.socket);
view = s3.serializeRoom(s3.getRoom(r3.room.code));
ok(disc && disc.held === true && view.dynastyHumans === 2 && view.rewardPreview.amountCurrent === 15,
  "ngat ket noi VT5: giu cho, preview giu 15 trong an han");
const heldSlot = view.slots.find((s) => s.userId === "a3");
ok(heldSlot && heldSlot.disconnected === true && heldSlot.graceDeadlineAt === now + 60000,
  "ghe giu cho mang disconnected + graceDeadlineAt = ngat+60s");
ok(s3.joinRoom(r3.room.code, member("x3")).ok, "nguoi moi van vao ghe trong khac khi dang giu cho");
now += 59000;
view = s3.serializeRoom(s3.getRoom(r3.room.code));
ok(view.slots.some((s) => s.userId === "a3"), "sau 59s ghe an han con nguyen");
const rejoin = s3.joinRoom(r3.room.code, member("a3"));
view = s3.serializeRoom(s3.getRoom(r3.room.code));
ok(rejoin.ok && view.slots.find((s) => s.userId === "a3")?.disconnected === false,
  "noi lai trong 60s: lay lai dung ghe, het disconnected");

// Het han 60s: ghe tu trong, preview ha, chu phong ngat het han thi chuyen chu
now = 20_000_000;
const s4 = createCustomRoomStore({ nowFn: () => now });
const h4 = member("h4"), a4 = member("a4");
const r4 = s4.createRoom(h4, "dynasty_5");
s4.joinRoom(r4.room.code, a4);
s4.handleDisconnect(a4.socket);
now += 60001;
view = s4.serializeRoom(s4.getRoom(r4.room.code));
ok(!view.slots.some((s) => s.userId === "a4") && view.rewardPreview.amountCurrent === 10,
  "het 60s: ghe tu trong, preview ha 15->10");
const s5 = createCustomRoomStore({ nowFn: () => now });
const h5b = member("h5b"), a5b = member("a5b");
const r5b = s5.createRoom(h5b, "dynasty_5");
s5.joinRoom(r5b.room.code, a5b);
s5.handleDisconnect(h5b.socket);
now += 60001;
view = s5.serializeRoom(s5.getRoom(r5b.room.code));
ok(view.hostUserId === "a5b" && view.dynastyHumans === 1, "chu phong ngat het an han: chuyen chu cho nguoi con lai");

// Phong khong dynasty: ngat la roi ngay nhu cu (an han DD211 chi Vuong Trieu)
const s6 = createCustomRoomStore({ nowFn: () => now });
const h6 = member("h6"), a6 = member("a6");
const r6 = s6.createRoom(h6, "2v2");
s6.joinRoom(r6.room.code, a6);
const d6 = s6.handleDisconnect(a6.socket);
ok(d6?.removed === true && s6.serializeRoom(s6.getRoom(r6.room.code)).memberCount === 1,
  "phong 2v2 ngat ket noi roi ngay nhu cu");


// Het an han qua pruneIdle (vong quet 250ms server): phai co su kien de
// server broadcast chuyen chu/preview ha cho nguoi con lai, khong ghe ma.
const s7 = createCustomRoomStore({ nowFn: () => now });
const h7 = member("h7"), a7 = member("a7");
const r7 = s7.createRoom(h7, "dynasty_5");
s7.joinRoom(r7.room.code, a7);
s7.handleDisconnect(h7.socket);
now += 61_000;
const pruned = s7.pruneIdle();
const graceEvt = pruned.find((e) => e.graceExpired && e.code === r7.room.code);
ok(!!graceEvt && graceEvt.graceRemoved.includes("h7"), "pruneIdle het an han: su kien graceExpired cho broadcast");
ok(s7.serializeRoom(s7.getRoom(r7.room.code)).hostUserId === "a7", "pruneIdle het an han: chu phong chuyen a7");
ok(s7.pruneIdle().filter((e) => e.graceExpired).length === 0, "pruneIdle lan sau khong phat lai su kien an han");

// Va sot lan17: socket nua mo phong hen/sanh phai bi dong heartbeat de
// an han 60s bat dau (truoc day chi socket trong tran duoc quet).
import { readFileSync } from "node:fs";
const serverSrc = readFileSync(new URL("./server.js", import.meta.url), "utf8");
ok(serverSrc.includes("for (const ws of capsSockets.values())") &&
   serverSrc.includes("_nowHb - ws.lastSeenAt > 35000") &&
   serverSrc.includes('ws.close(1001, "Heartbeat timeout")'),
  "quet heartbeat moi socket im >35s dong 1001 (ke phong hen/sanh)");
ok(serverSrc.includes("socket.lastSeenAt = Date.now(); // G06"),
  "moc lastSeenAt tu luc mo socket, socket chua gui tin cung bi quet");
ok(serverSrc.indexOf("capsSockets.values()") < serverSrc.indexOf("if (rooms.size === 0) return;"),
  "quet heartbeat chay ca khi khong co tran nao");

console.log(`\nG06 DONG DAU PROBE: ${n} PASS`);
