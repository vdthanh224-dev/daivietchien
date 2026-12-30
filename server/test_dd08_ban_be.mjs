// DD08 (CT0008) — test logic THẬT trong friend_store.js + presence_store.js.
// Chạy: node server/test_dd08_ban_be.mjs  (không chạm server deploy/tài khoản thật)
import assert from "node:assert/strict";
import {
  createFriendInviteEngine, validateInviteResult,
  INVITE_RESULT_STATUSES, INVITE_COOLDOWN_MS,
} from "./friend_store.js";
import {
  derivePresenceStatus, buildSocialProfile, validateSocialProfile,
  createPresenceTracker, sanitizeLastSeenAt,
  loadLastSeenAt, saveLastSeenAt, lastSeenStateId, PRESENCE_STATUSES,
} from "./presence_store.js";

let pass = 0;
const ok = (cond, label) => { assert.ok(cond, label); pass++; console.log("PASS", label); };
const eq = (a, b, label) => { assert.equal(a, b, `${label} (got ${JSON.stringify(a)})`); pass++; console.log("PASS", label); };

const NOW = 1_767_000_000_000;
let clock = NOW;
const engine = (over = {}) => createFriendInviteEngine({ nowFn: () => clock, ...over });
const inviter = { userId: "u1", userName: "Người Mời" };
const target = { userId: "u2", userName: "Bạn Bè" };
const goodRoom = { roomId: "r1", code: "123456", state: "WAITING", inviterInRoom: true, targetInRoom: false, hasFreeSeat: true };
const ctx = (over = {}) => ({
  authenticated: true, inviter, target, isFriend: true, blockedEitherWay: false,
  room: { ...goodRoom }, requestRoomId: "r1", requestCode: "123456",
  targetPresence: { online: true }, ...over,
});

// ── Presence: 5 trạng thái + ưu tiên cờ chồng ──────────────────────────
eq(derivePresenceStatus({ online: true }), "idle", "presence idle");
eq(derivePresenceStatus({ online: true, inMatchmaking: true }), "searching", "presence searching");
eq(derivePresenceStatus({ online: true, inRoomWaiting: true, inMatchmaking: true }), "in_room", "in_room > searching");
eq(derivePresenceStatus({ online: true, inBattle: true, inRoomWaiting: true }), "in_battle", "in_battle > in_room");
eq(derivePresenceStatus({ online: false, inBattle: true }), "offline", "offline bỏ cờ cũ");
eq(derivePresenceStatus({ online: "true", inBattle: "yes" }), "offline", "cờ rác chuỗi không bật presence giả");
eq(derivePresenceStatus(null), "offline", "presence null -> offline");
assert.deepEqual(PRESENCE_STATUSES, ["idle", "searching", "in_room", "in_battle", "offline"]); pass++;
assert.deepEqual(INVITE_RESULT_STATUSES, ["delivered", "offline", "in_battle", "in_room", "room_invalid", "cooldown"]); pass++;
console.log("PASS enum khớp contract DD08");

// ── socialProfile ───────────────────────────────────────────────────────
{
  const user = { userId: "u2", userName: "Bạn Bè", nameCode: "BB", level: 12 };
  const on = buildSocialProfile(user, { status: "searching", lastSeenAt: NOW - 5000 }, { nowMs: NOW });
  eq(on.status, "searching", "profile searching");
  eq(on.online, true, "profile online khớp status");
  eq(on.lastSeenAt, null, "đang online lastSeenAt null");
  assert.deepEqual(validateSocialProfile(on, NOW), []); pass++; console.log("PASS validator profile online");

  const off = buildSocialProfile(user, { status: "offline", lastSeenAt: NOW - 3600000 }, { nowMs: NOW });
  eq(off.lastSeenAt, NOW - 3600000, "bạn offline thấy lastSeenAt ms");
  const stranger = buildSocialProfile(user, { status: "offline", lastSeenAt: NOW - 3600000 }, { isFriend: false, nowMs: NOW });
  eq(stranger.lastSeenAt, null, "search người lạ ẩn lastSeenAt (đề xuất 3)");
  eq(stranger.status, "offline", "người lạ vẫn thấy status");
  const unknown = buildSocialProfile(user, { status: "offline" }, { nowMs: NOW });
  eq(unknown.lastSeenAt, null, "chưa biết lastSeenAt -> null");
  eq(buildSocialProfile(null, { online: true }), null, "profile user null -> null, không ném (R6)");
  eq(buildSocialProfile({}, {}), null, "profile thiếu userId -> null");
  const noName = buildSocialProfile({ userId: "u9" }, { online: true }, { nowMs: NOW });
  ok(noName.userName.length > 0, "thiếu tên -> tên dự phòng, không rỗng (R6)");
  const stale = buildSocialProfile(user, { status: "in_battle", online: false, lastSeenAt: NOW - 1000 }, { nowMs: NOW });
  eq(stale.status, "offline", "online=false thắng status cũ sót");
  const future = buildSocialProfile(user, { status: "offline", lastSeenAt: NOW + 999999999 }, { nowMs: NOW });
  eq(future.lastSeenAt, NOW, "lastSeenAt tương lai bị kẹp về now (R6)");
  eq(sanitizeLastSeenAt(Math.floor((NOW - 60000) / 1000), NOW), NOW - 60000, "lastSeenAt giây cũ -> ms");
  eq(sanitizeLastSeenAt(NaN, NOW), null, "lastSeenAt NaN -> null");
  ok(validateSocialProfile({ userId: "u2", userName: "x", online: true, level: 1 }, NOW)
    .some((e) => e.includes("status")), "validator bắt payload server cũ thiếu status/lastSeenAt");
}

// ── Presence tracker: đa socket, lastSeenAt, debounce đẩy ──────────────
{
  clock = NOW;
  const pushes = [];
  const tr = createPresenceTracker({ nowFn: () => clock, debounceMs: 1500, onChange: (ids) => pushes.push(ids) });
  const s1 = {}, s2 = {};
  eq(tr.attach("u2", s1).status, "idle", "tracker socket đầu -> idle");
  eq(tr.attach("u2", s2).changed, false, "socket thứ hai không đổi status");
  eq(tr.setFlags("u2", { inMatchmaking: true }).status, "searching", "tracker searching");
  eq(tr.setFlags("u2", { inRoomWaiting: true }).status, "in_room", "tracker in_room ưu tiên hơn searching");
  clock = NOW + 10000;
  const d1 = tr.detach("u2", s1);
  eq(d1.online, true, "đóng 1/2 socket vẫn online");
  eq(d1.lastSocketClosed, false, "chưa phải socket cuối");
  clock = NOW + 20000;
  const d2 = tr.detach("u2", s2);
  eq(d2.status, "offline", "socket cuối đóng -> offline");
  eq(d2.lastSocketClosed, true, "báo socket cuối để main lưu DB");
  eq(d2.lastSeenAt, NOW + 20000, "lastSeenAt = lúc socket cuối đóng");
  eq(tr.get("u2").lastSeenAt, NOW + 20000, "get offline kèm lastSeenAt");
  tr.attach("u2", s1);
  eq(tr.get("u2").status, "idle", "cờ cũ bị xóa khi offline, nối lại là idle");
  eq(tr.get("u2").lastSeenAt, null, "online lại -> lastSeenAt null");
  // Debounce: nhiều đổi dồn dập -> một lần đẩy gộp.
  tr.flushPending(); pushes.length = 0;
  tr.setFlags("u2", { inBattle: true });
  tr.setFlags("u2", { inBattle: false, inMatchmaking: true });
  tr.attach("u3", {});
  ok(pushes.length === 0, "debounce chưa đẩy ngay");
  const flushed = tr.flushPending();
  eq(pushes.length, 1, "debounce gộp thành một lần đẩy (đề xuất 4)");
  assert.deepEqual([...flushed].sort(), ["u2", "u3"]); pass++; console.log("PASS đẩy gộp đủ user đổi status");
  // Hydrate từ DB.
  const tr2 = createPresenceTracker({ nowFn: () => clock });
  eq(tr2.hydrateLastSeen("u7", NOW - 5000).lastSeenAt, NOW - 5000, "hydrate lastSeenAt từ DB");
  eq(tr2.hydrateLastSeen("u7", NOW - 9000).lastSeenAt, NOW - 5000, "hydrate mốc cũ hơn không lùi");
  eq(tr.get("").status, "offline", "tracker user rác -> offline, không ném");
  eq(tr.get("khong-ton-tai").status, "offline", "tracker user lạ -> offline");
  tr.dispose(); tr2.dispose();
}

// ── lastSeenAt lưu DB: bền qua restart, không lùi ──────────────────────
{
  const rows = new Map();
  const db = { transaction: async (fn) => fn({
    get: async (c, id) => rows.get(c + ":" + id) || null,
    put: async (c, id, v) => rows.set(c + ":" + id, v),
  }) };
  eq(await loadLastSeenAt(db, "u2", NOW), null, "DB chưa có lastSeenAt -> null");
  eq(await saveLastSeenAt(db, "u2", NOW - 1000), NOW - 1000, "lưu lastSeenAt DB");
  eq(await loadLastSeenAt(db, "u2", NOW), NOW - 1000, "đọc lại lastSeenAt (sau restart)");
  eq(await saveLastSeenAt(db, "u2", NOW - 5000), NOW - 1000, "ghi mốc cũ không lùi");
  ok(rows.has("guilds:" + lastSeenStateId("u2")), "bản ghi nằm collection guilds như friend_store");
  eq(await saveLastSeenAt(null, "u2", NOW), null, "không db -> null, không ném");
  eq(await saveLastSeenAt(db, "u2", NaN), null, "mốc NaN -> không ghi");
}

// ── Mời: delivered idle + searching (đề xuất 1, 2) ─────────────────────
{
  clock = NOW;
  const e = engine();
  const sent = [];
  const r = e.execute(ctx(), (msg) => { sent.push(msg); return true; });
  eq(r.reply.type, "FRIEND_INVITE_RESULT", "reply đúng một FRIEND_INVITE_RESULT");
  eq(r.reply.status, "delivered", "mời bạn idle delivered");
  eq(r.reply.targetUserName, "Bạn Bè", "reply kèm targetUserName");
  eq(sent.length, 1, "popup gửi đúng một lần");
  eq(sent[0].type, "FRIEND_ROOM_INVITE", "popup FRIEND_ROOM_INVITE");
  eq(sent[0].expiresAt, NOW + 60000, "popup hết hạn +60s");
  eq(r.cooldownUntilMs, NOW + INVITE_COOLDOWN_MS, "cooldown đặt khi delivered");
  assert.deepEqual(validateInviteResult(r.reply), []); pass++; console.log("PASS validator reply delivered");

  const e2 = engine();
  const r2 = e2.execute(ctx({ targetPresence: { online: true, inMatchmaking: true } }), () => true);
  eq(r2.reply.status, "delivered", "bạn searching vẫn delivered (đề xuất 2)");
}

// ── Mời: presence chặn + phòng hỏng + quan hệ, không đốt cooldown ──────
{
  clock = NOW;
  for (const [presence, status] of [
    [{ online: false }, "offline"],
    [{ online: true, inBattle: true }, "in_battle"],
    [{ online: true, inRoomWaiting: true }, "in_room"],
  ]) {
    const e = engine();
    const r = e.execute(ctx({ targetPresence: presence }), () => { throw new Error("không được gửi"); });
    eq(r.reply.status, status, `mời bạn ${status} -> ${status}${status === "in_room" ? " (đề xuất 1)" : ""}`);
    eq(e.cooldownRemainingMs("u1", "u2"), 0, `${status} không đốt cooldown`);
    eq(e.execute(ctx(), () => true).reply.status, "delivered", `sau ${status} mời lại ngay được`);
  }
  for (const [over, reason] of [
    [{ room: null }, "room_not_found"],
    [{ requestCode: "999999" }, "code_mismatch"],
    [{ requestRoomId: "r-khac" }, "code_mismatch"],
    [{ room: { ...goodRoom, state: "MATCHMAKING" } }, "room_not_waiting"],
    [{ room: { ...goodRoom, inviterInRoom: false } }, "inviter_not_in_room"],
    [{ room: { ...goodRoom, targetInRoom: true } }, "already_in_room"],
    [{ room: { ...goodRoom, hasFreeSeat: false } }, "room_full"],
    [{ requestCode: "" }, "code_mismatch"],
    [{ room: "rac" }, "room_not_found"],
  ]) {
    const e = engine();
    const r = e.execute(ctx(over), () => true);
    eq(r.reply.status, "room_invalid", `phòng hỏng ${reason} -> room_invalid`);
    eq(r.reply.reason, reason, `reason ${reason}`);
    eq(e.cooldownRemainingMs("u1", "u2"), 0, `phòng hỏng ${reason} không đốt cooldown`);
  }
  // Quan hệ: chặn và chưa bạn CHUNG code + câu (R5); tự mời riêng; auth trước hết.
  const e = engine();
  const notFriend = e.decide(ctx({ isFriend: false }));
  const blocked = e.decide(ctx({ blockedEitherWay: true }));
  eq(notFriend.reply.type, "SOCIAL_ERROR", "chưa bạn -> SOCIAL_ERROR");
  eq(blocked.reply.code, notFriend.reply.code, "chặn/chưa bạn chung code, không lộ phía chặn (R5)");
  eq(blocked.reply.error, notFriend.reply.error, "chặn/chưa bạn chung thông báo");
  eq(e.decide(ctx({ target: { ...inviter } })).reply.code, "self_invite", "tự mời -> self_invite");
  eq(e.decide(ctx({ authenticated: false, isFriend: false })).reply.code, "auth", "auth xét trước quan hệ (R6)");
  eq(e.decide(ctx({ inviter: null })).reply.code, "auth", "thiếu inviter JWT -> auth");
  eq(e.cooldownRemainingMs("u1", "u2"), 0, "lỗi quan hệ không đốt cooldown");
}

// ── Thứ tự quyết định + cooldown biên ───────────────────────────────────
{
  clock = NOW;
  const e = engine();
  eq(e.execute(ctx(), () => true).reply.status, "delivered", "lần đầu delivered");
  clock = NOW + 10000; // client timeout 10s rồi mời lại
  const retry = e.execute(ctx({ targetPresence: { online: false } }), () => true);
  eq(retry.reply.status, "cooldown", "mời lại trong cooldown -> cooldown (trước presence)");
  eq(retry.reply.retryAfterSec, 50, "retryAfterSec đúng 50");
  eq(retry.delivered, false, "cooldown không popup trùng");
  eq(e.execute(ctx({ room: null }), () => true).reply.status, "room_invalid", "phòng hỏng xét trước cooldown");
  clock = NOW + 59999;
  eq(e.decide(ctx()).reply.retryAfterSec, 1, "còn 1ms -> retryAfterSec 1");
  clock = NOW + 60000;
  eq(e.execute(ctx(), () => true).reply.status, "delivered", "hết đúng mốc cooldown mời lại được");
  // Cặp khác không ảnh hưởng.
  eq(e.execute(ctx({ target: { userId: "u3", userName: "Người Khác" } }), () => true).reply.status,
    "delivered", "cooldown theo cặp, mời người khác không khóa");
}

// ── Atomic: hai mời cùng cặp đua nhau, đúng một delivered (R3) ─────────
{
  clock = NOW;
  const e = engine();
  let popups = 0;
  const attempt = async () => {
    await Promise.resolve(); // mô phỏng main await JWT/DB trước khi quyết định
    return e.execute(ctx(), () => { popups++; return true; });
  };
  const [a, b] = await Promise.all([attempt(), attempt(), attempt()]);
  const statuses = [a, b].map((r) => r.reply.status).sort().join(",");
  eq(statuses, "cooldown,delivered", "mời đôi cùng cặp: một delivered một cooldown");
  eq(popups, 1, "mời đôi chỉ một popup");
}

// ── Gửi socket thất bại: gỡ claim, status thật, mời lại ngay (R3) ──────
{
  clock = NOW;
  const e = engine();
  const fail = e.execute(ctx(), () => false); // socket bạn vừa đóng
  eq(fail.reply.status, "offline", "gửi thất bại -> offline thật");
  eq(fail.reply.reason, "send_failed", "reason send_failed cho log");
  eq(e.cooldownRemainingMs("u1", "u2"), 0, "gửi thất bại gỡ claim, không cháy cooldown");
  eq(e.execute(ctx(), () => true).reply.status, "delivered", "mời lại ngay sau gửi thất bại");
  const e2 = engine();
  eq(e2.execute(ctx(), () => { throw new Error("socket chết"); }).reply.status, "offline",
    "send ném exception -> vẫn một reply offline");
  eq(e2.cooldownRemainingMs("u1", "u2"), 0, "send ném -> claim đã gỡ");
  // releaseClaim chỉ gỡ đúng inviteId của nó.
  const e3 = engine();
  const d = e3.decide(ctx());
  eq(e3.releaseClaim("inv-khac"), false, "releaseClaim sai id không gỡ");
  ok(e3.cooldownRemainingMs("u1", "u2") > 0, "claim còn nguyên sau release sai id");
  eq(e3.releaseClaim(d.inviteId), true, "releaseClaim đúng id gỡ claim");
}

// ── Rate limit chống spam mời hỏng/dò trạng thái (R5) ──────────────────
{
  clock = NOW;
  const e = engine({ rateLimit: { max: 3, windowMs: 60000 } });
  for (let i = 0; i < 3; i++) e.decide(ctx({ room: null })); // mời hỏng liên tục
  const limited = e.decide(ctx());
  eq(limited.reply.type, "SOCIAL_ERROR", "vượt rate limit -> SOCIAL_ERROR một reply");
  eq(limited.reply.code, "rate_limited", "code rate_limited");
  ok(limited.reply.retryAfterSec >= 1 && limited.reply.retryAfterSec <= 60, "rate limit kèm retryAfterSec 1..60");
  eq(e.decide(ctx({ inviter: { userId: "u9", userName: "Khác" } })).reply.status,
    "delivered", "rate limit theo người mời, người khác không bị khóa");
  clock = NOW + 60000;
  eq(e.execute(ctx(), () => true).reply.status, "delivered", "hết cửa sổ rate limit mời lại được");
}

// ── Biên rác: đúng một reply hợp lệ, không ném, không NaN (R6) ─────────
{
  clock = NOW;
  const e = engine();
  const garbage = [
    null, undefined, 42, "rac", [], {},
    ctx({ target: null }), ctx({ target: { userId: "u2" } }), // thiếu tên đích
    ctx({ target: { userId: 123, userName: null } }),
    ctx({ room: { roomId: {}, code: [], state: 1 } }),
    ctx({ targetPresence: "online" }),
    ctx({ requestRoomId: null, requestCode: undefined }),
    ctx({ inviter: { userId: "u1".repeat(500), userName: "x".repeat(5000) } }),
  ];
  for (const g of garbage) {
    const r = e.execute(g, () => true);
    ok(r && r.reply && r.reply.type, `rác ${JSON.stringify(g)?.slice(0, 40)} vẫn có reply`);
    assert.deepEqual(validateInviteResult(r.reply), [], JSON.stringify(r.reply)); pass++;
    ok(!JSON.stringify(r.reply).includes("NaN"), "reply không chứa NaN");
  }
  console.log("PASS mọi đầu vào rác: đúng một reply hợp lệ");
  // Getter ném giữa chừng -> internal_error, không treo.
  const evil = ctx();
  Object.defineProperty(evil, "room", { get() { throw new Error("boom"); } });
  eq(engine().decide(evil).reply.code, "internal_error", "ctx getter ném -> SOCIAL_ERROR internal_error");
  // Đồng hồ rác NaN -> vẫn delivered với expiresAt hữu hạn.
  const nanClock = createFriendInviteEngine({ nowFn: () => NaN });
  const r = nanClock.execute(ctx(), () => true);
  eq(r.reply.status, "delivered", "nowFn NaN vẫn quyết định được");
  ok(Number.isFinite(r.deliverToTarget.expiresAt), "expiresAt hữu hạn khi đồng hồ rác");
  // Thiếu tên đích: reply vẫn có targetUserName dự phòng.
  const noName = engine().decide(ctx({ target: { userId: "u2" }, targetPresence: { online: false } }));
  ok(noName.reply.targetUserName.length > 0, "đích thiếu tên -> targetUserName dự phòng (R6)");
  // Quyết định đồng bộ nhanh xa dưới hạn 10s (đề xuất 5: p95 <= 2s).
  const t0 = Date.now();
  const eFast = engine({ rateLimit: { max: 100000, windowMs: 60000 } });
  for (let i = 0; i < 1000; i++) eFast.decide(ctx({ target: { userId: "u" + i, userName: "x" } }));
  ok(Date.now() - t0 < 2000, "1000 quyết định < 2s (đồng bộ, xa dưới timeout 10s)");
}

console.log(`\nDD08: ${pass} PASS, 0 FAIL`);
