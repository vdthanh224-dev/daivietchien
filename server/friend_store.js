import { createHash } from "node:crypto";
export const friendStateId = uid => "fr_" + createHash("sha256").update("friends|"+uid).digest("hex").slice(0,24);
export async function loadFriends(db, uid) {
  if (!db) return { friends: [], incoming: [], blocked: [] };
  const row = await db.transaction(tx => tx.get("guilds", friendStateId(uid))).catch(() => null);
  return row && Array.isArray(row.friends) ? row : { friends: [], incoming: [], blocked: [] };
}
export async function saveFriends(db, uid, state) {
  if (!db) return;
  await db.transaction(async tx => {
    const old = await tx.get("guilds", friendStateId(uid)).catch(() => null) || {};
    // Không gửi trường = bảo toàn; gửi trường (kể cả rỗng) = ghi đè thật (bỏ chặn/từ chối).
    // Hợp nhất nguyên tử: mặc định union với bản bền (restart chưa nạp không ghi đè mất bạn cũ);
    // exact=true khi hủy bạn/chặn mới ghi đúng danh sách đã xóa. Lệch một chiều không tự khôi phục phía kia.
    await tx.put("guilds", friendStateId(uid), {
      friends: [...new Set(state.exact ? state.friends : [...(old.friends || []), ...state.friends])],
      incoming: (state.incoming === undefined ? (old.incoming || []) : state.incoming).slice(-100),
      blocked: [...new Set(state.blocked === undefined ? (old.blocked || []) : state.blocked)] }); });
}

// ── DD08 (CT0008): quyết định mời bạn vào phòng ─────────────────────────
// Bệ hạ chuẩn y gói đề xuất spec DD08 + chốt rủi ro cụm7:
//  · status mời có "in_room"; bạn "searching" vẫn delivered;
//  · thứ tự quan hệ -> phòng -> cooldown -> presence -> delivered,
//    cooldown 60s/cặp CHỈ đặt khi delivered (mời hỏng không đốt);
//  · claim cooldown NGUYÊN TỬ: decide() đồng bộ trọn vẹn, không await giữa
//    kiểm và đặt, nên hai lời mời cùng cặp đua nhau chỉ một delivered;
//    gửi socket thất bại -> execute() gỡ claim + trả status thật;
//  · đúng MỘT reply cho mọi request kể cả rác/lỗi nội bộ (client hẹn 10s);
//  · rate-limit riêng chống spam/dò trạng thái, tách khỏi cooldown;
//  · chặn hai phía và chưa-kết-bạn dùng CHUNG code + thông báo
//    (không lộ ai chặn ai qua code, cụm7 R5);
//  · auth: người mời phải từ JWT (main truyền authenticated), xét trước
//    quan hệ. Logic thuần + RAM một instance (cooldown mất khi restart
//    chỉ gây một popup sớm, spec mục 5).
import { derivePresenceStatus, PRESENCE_STATUSES } from "./presence_store.js";

export const INVITE_RESULT_STATUSES = [
  "delivered", "offline", "in_battle", "in_room", "room_invalid", "cooldown",
];
export const CLIENT_INVITE_TIMEOUT_SEC = 10;
export const INVITE_COOLDOWN_MS = 60000;
export const INVITE_VALIDITY_MS = 60000;
export const INVITE_RATE_LIMIT = { max: 30, windowMs: 60000 };

const cleanId = (v) => (typeof v === "string" ? v.trim().slice(0, 128) : "");
const cleanName = (v) => {
  const s = typeof v === "string" ? v.trim().slice(0, 64) : "";
  return s || "Người chơi"; // targetUserName bắt buộc mọi nhánh kết quả
};
const saneNow = (v) => (Number.isFinite(v) && v > 0 ? Math.trunc(v) : Date.now());

function socialErrorReply(code, error, extra = {}) {
  return { type: "SOCIAL_ERROR", code, error, ...extra };
}
function inviteResultReply(status, target, extra = {}) {
  return {
    type: "FRIEND_INVITE_RESULT", status,
    targetUserId: target.userId, targetUserName: target.userName, ...extra,
  };
}

// Kiểm payload kết quả mời gửi người mời (nghiệm thu payload thật).
export function validateInviteResult(r) {
  const errs = [];
  if (!r || typeof r !== "object") return ["not an object"];
  if (r.type === "SOCIAL_ERROR") {
    if (!r.error) errs.push("SOCIAL_ERROR missing error");
    return errs;
  }
  if (r.type !== "FRIEND_INVITE_RESULT" && r.type !== "FRIEND_INVITE_SENT") {
    errs.push(`unexpected type: ${r.type}`);
  }
  if (!INVITE_RESULT_STATUSES.includes(r.status)) {
    errs.push(`status missing/not in enum: ${r.status} (thiếu status -> client timeout 10s)`);
  }
  if (!r.targetUserId) errs.push("missing targetUserId");
  if (!r.targetUserName) errs.push("missing targetUserName");
  if (r.status === "cooldown"
      && !(Number.isInteger(r.retryAfterSec) && r.retryAfterSec >= 1 && r.retryAfterSec <= 60)) {
    errs.push("cooldown must carry retryAfterSec in 1..60");
  }
  return errs;
}

export function createFriendInviteEngine({
  nowFn = () => Date.now(),
  idFn = null,
  rateLimit = INVITE_RATE_LIMIT,
  maxPairs = 10000,
} = {}) {
  const cooldowns = new Map(); // "inviter>target" -> {untilMs, inviteId}
  const attempts = new Map(); // inviterId -> {startMs, count}
  let seq = 0;
  const rlMax = Math.max(1, Math.floor(Number(rateLimit?.max)) || INVITE_RATE_LIMIT.max);
  const rlWindow = Math.max(1000, Math.floor(Number(rateLimit?.windowMs)) || INVITE_RATE_LIMIT.windowMs);

  const pairKey = (a, b) => a + ">" + b;
  function prune(now) {
    if (cooldowns.size > maxPairs) {
      for (const [k, v] of cooldowns) if (v.untilMs <= now) cooldowns.delete(k);
      while (cooldowns.size > maxPairs) cooldowns.delete(cooldowns.keys().next().value);
    }
    if (attempts.size > maxPairs) {
      for (const [k, v] of attempts) if (now - v.startMs >= rlWindow) attempts.delete(k);
      while (attempts.size > maxPairs) attempts.delete(attempts.keys().next().value);
    }
  }
  // Đếm mọi lượt mời của một người (kể cả hỏng) trong cửa sổ cố định.
  function rateCheck(inviterId, now) {
    let entry = attempts.get(inviterId);
    if (!entry || now - entry.startMs >= rlWindow) {
      entry = { startMs: now, count: 0 };
      attempts.set(inviterId, entry);
    }
    entry.count += 1;
    if (entry.count > rlMax) {
      return Math.min(60, Math.max(1, Math.ceil((entry.startMs + rlWindow - now) / 1000)));
    }
    return 0;
  }
  function nextInviteId() {
    seq += 1;
    if (typeof idFn === "function") {
      const custom = String(idFn(seq) || "").trim().slice(0, 64);
      if (custom) return custom;
    }
    return "inv-" + seq.toString(36) + "-" + Math.floor(Math.random() * 1e9).toString(36);
  }

  // ctx: { authenticated, inviter:{userId,userName}, target:{userId,userName}|null,
  //        isFriend, blockedEitherWay,
  //        room:{roomId,code,state,inviterInRoom,targetInRoom,hasFreeSeat}|null,
  //        requestRoomId, requestCode,
  //        targetPresence:{online,inBattle,inRoomWaiting,inMatchmaking}|{status} }
  // Trả { reply, deliverToTarget|null, inviteId|null, cooldownUntilMs|null,
  //       decisionMs } — đồng bộ, không bao giờ ném, đúng một reply.
  function decide(ctx) {
    const started = Date.now();
    const done = (reply, extra = {}) => ({
      reply, deliverToTarget: null, inviteId: null, cooldownUntilMs: null,
      decisionMs: Math.max(0, Date.now() - started), ...extra,
    });
    try {
      const now = saneNow(nowFn());
      prune(now);
      const c = ctx && typeof ctx === "object" ? ctx : {};
      const inviter = { userId: cleanId(c.inviter?.userId), userName: cleanName(c.inviter?.userName) };
      // 0. Auth từ JWT trước mọi xét khác; không tin userId client tự khai.
      if (c.authenticated !== true || !inviter.userId) {
        return done(socialErrorReply("auth", "Cần đăng nhập xác thực để dùng bạn bè"));
      }
      // Rate-limit trước quan hệ để chặn dò trạng thái bằng mời hỏng hàng loạt.
      const retryAfterSec = rateCheck(inviter.userId, now);
      if (retryAfterSec > 0) {
        return done(socialErrorReply("rate_limited", "Mời quá nhanh, chờ một chút rồi thử lại", { retryAfterSec }));
      }
      const target = { userId: cleanId(c.target?.userId), userName: cleanName(c.target?.userName) };
      // 1. Quan hệ. Chặn/chưa bạn chung một code + một câu (không lộ phía chặn).
      if (!target.userId) return done(socialErrorReply("not_friend", "Không mời được người này"));
      if (target.userId === inviter.userId) {
        return done(socialErrorReply("self_invite", "Không tự mời chính mình"));
      }
      if (c.isFriend !== true || c.blockedEitherWay === true) {
        return done(socialErrorReply("not_friend", "Không mời được người này"));
      }
      // 2. Phòng thật phía server; không tin roomId/code client tự khai.
      const room = c.room && typeof c.room === "object" ? c.room : null;
      const requestRoomId = typeof c.requestRoomId === "string" ? c.requestRoomId.trim().slice(0, 128) : "";
      const requestCode = typeof c.requestCode === "string" ? c.requestCode.trim().slice(0, 16) : "";
      const roomReason =
        !room ? "room_not_found"
        : cleanId(room.roomId) !== requestRoomId || String(room.code ?? "").trim() !== requestCode
            || !requestRoomId || !requestCode ? "code_mismatch"
        : room.state !== "WAITING" ? "room_not_waiting"
        : room.inviterInRoom !== true ? "inviter_not_in_room"
        : room.targetInRoom === true ? "already_in_room"
        : room.hasFreeSeat !== true ? "room_full"
        : null;
      if (roomReason) {
        return done(inviteResultReply("room_invalid", target, { reason: roomReason }));
      }
      // 3. Cooldown cặp còn hạn: không popup trùng, không gia hạn mốc cũ.
      const key = pairKey(inviter.userId, target.userId);
      const claim = cooldowns.get(key);
      if (claim && claim.untilMs > now) {
        return done(inviteResultReply("cooldown", target, {
          retryAfterSec: Math.min(60, Math.max(1, Math.ceil((claim.untilMs - now) / 1000))),
        }), { cooldownUntilMs: claim.untilMs });
      }
      // 4. Presence của bạn (idle/searching đi tiếp; searching delivered
      //    theo đề xuất đã chuẩn y, popup có thể bị client đích ẩn).
      const tp = c.targetPresence && typeof c.targetPresence === "object" ? c.targetPresence : {};
      const status = PRESENCE_STATUSES.includes(tp.status) && tp.online !== false
        ? tp.status : derivePresenceStatus(tp);
      if (status === "offline" || status === "in_battle" || status === "in_room") {
        return done(inviteResultReply(status, target));
      }
      // 5. Delivered: claim cooldown NGAY trong cùng lượt đồng bộ này,
      //    trước khi main gửi socket — mời đua thứ hai chắc chắn cooldown.
      const inviteId = nextInviteId();
      const cooldownUntilMs = now + INVITE_COOLDOWN_MS;
      cooldowns.set(key, { untilMs: cooldownUntilMs, inviteId });
      return done(inviteResultReply("delivered", target, { inviteId }), {
        inviteId, cooldownUntilMs,
        deliverToTarget: {
          type: "FRIEND_ROOM_INVITE",
          fromUserId: inviter.userId, fromUserName: inviter.userName,
          roomId: cleanId(room.roomId), code: String(room.code).trim(),
          inviteId, expiresAt: now + INVITE_VALIDITY_MS,
        },
      });
    } catch {
      // Biên rác bất ngờ (getter ném, ctx dị dạng...): vẫn đúng một reply
      // trong hạn 10s, không treo, không đặt cooldown.
      return done(socialErrorReply("internal_error", "Máy chủ gặp lỗi, thử mời lại"));
    }
  }

  // Gỡ claim khi gửi socket thất bại; chỉ gỡ đúng claim của inviteId đó
  // (không xóa claim mới hơn của lượt mời khác).
  function releaseClaim(inviteId) {
    const id = typeof inviteId === "string" ? inviteId : "";
    if (!id) return false;
    for (const [key, claim] of cooldowns) {
      if (claim.inviteId === id) { cooldowns.delete(key); return true; }
    }
    return false;
  }

  // Đường main nên dùng: quyết định + gửi popup + đúng một reply.
  // sendToTarget(deliverToTarget) đồng bộ, trả true khi đã gửi vào socket
  // bạn; trả false/ném (socket vừa đóng...) -> gỡ claim, reply "offline"
  // (trạng thái thật lúc gửi), mời lại ngay được, không cháy cooldown.
  function execute(ctx, sendToTarget) {
    const result = decide(ctx);
    if (!result.deliverToTarget) return { ...result, delivered: false };
    let sent = false;
    try { sent = typeof sendToTarget === "function" && sendToTarget(result.deliverToTarget) === true; }
    catch { sent = false; }
    if (sent) return { ...result, delivered: true };
    releaseClaim(result.inviteId);
    return {
      ...result, delivered: false, deliverToTarget: null, cooldownUntilMs: null,
      reply: inviteResultReply("offline",
        { userId: result.reply.targetUserId, userName: result.reply.targetUserName },
        { reason: "send_failed" }),
    };
  }

  return {
    decide, execute, releaseClaim,
    cooldownRemainingMs: (inviterId, targetId) => {
      const claim = cooldowns.get(pairKey(cleanId(inviterId), cleanId(targetId)));
      return claim ? Math.max(0, claim.untilMs - saneNow(nowFn())) : 0;
    },
    _sizes: () => ({ cooldowns: cooldowns.size, attempts: attempts.size }),
  };
}
