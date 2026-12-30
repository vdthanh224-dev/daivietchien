// Hiện diện trong trận (2026-12-28): lịch sử ngắt kết nối/AFK phải bền qua
// reconnect, IM_BACK và restart server. Ân hạn tính TỪNG LẦN NGẮT: mỗi đợt
// ngắt quay lại trong 120 giây không cộng dồn thành phạt và giảm 1 bậc cảnh
// báo bỏ trận (pendingWarningReliefKey để server ghi sổ member, biên lai
// từng đợt chống trùng); một đợt vắng quá 120 giây thì tăng bậc cảnh báo,
// phần vắng đó vào disconnectExcessMs và mất hạng thắng/Công Huân/loot nhờ
// đồng đội. AFK/AI takeover vẫn phạt như cũ, reconnect không xóa lịch sử.
export const DISCONNECT_GRACE_MS = 120000;

const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
const level = (v) => Math.min(99, Math.floor(num(v)));

// Bản ghi cũ (trước ân hạn từng lần) chỉ có disconnectedMs cộng dồn: quá
// 120 giây cộng dồn vẫn phạt, không để đợt ngắt ngắn mới xóa lịch sử cũ.
function legacyExcessMs(player) {
  if (player?.disconnectExcessMs !== undefined) return num(player.disconnectExcessMs);
  return num(player?.disconnectedMs) > DISCONNECT_GRACE_MS ? num(player.disconnectedMs) : 0;
}

export function markDisconnected(player, now = Date.now()) {
  if (!player || player.isAI) return player;
  if (!player.disconnectedAt) {
    player.disconnectedAt = now;
    player.disconnectEpisodeMs = 0;
    player.disconnectEpisodes = level(player.disconnectEpisodes) + 1;
    if (player.disconnectExcessMs === undefined) player.disconnectExcessMs = legacyExcessMs(player);
    if (player.disconnectWarningLevel === undefined) player.disconnectWarningLevel = 0;
  }
  player.isDisconnected = true;
  player.everDisconnected = true;
  return player;
}

// Độ dài đợt ngắt hiện tại, gồm phần đã đóng băng qua restart
// (disconnectEpisodeMs) cộng phần vắng từ lúc server sống lại.
export function currentEpisodeMs(player, now = Date.now()) {
  if (!player?.disconnectedAt) return 0;
  return num(player.disconnectEpisodeMs) + Math.max(0, now - player.disconnectedAt);
}

export function markReconnected(player, now = Date.now()) {
  if (!player) return player;
  if (player.isAiTakeover || player.afkTakeover) player.takeoverEver = true;
  if (player.afkTakeover) player.afkTakeoverEver = true;
  if (player.disconnectedAt) {
    const episodeMs = currentEpisodeMs(player, now);
    if (player.disconnectExcessMs === undefined) player.disconnectExcessMs = legacyExcessMs(player);
    // disconnectedMs giữ làm lịch sử tổng vắng (hiển thị/đối chiếu), nhưng
    // phạt chỉ xét từng đợt qua disconnectExcessMs.
    player.disconnectedMs = num(player.disconnectedMs)
      + Math.max(0, now - player.disconnectedAt);
    player.disconnectWarningLevel = level(player.disconnectWarningLevel);
    if (episodeMs <= DISCONNECT_GRACE_MS) {
      // Về trong ân hạn: giảm 1 bậc cảnh báo; server tiêu
      // pendingWarningReliefKey để giảm bậc khóa bỏ trận trong sổ member.
      player.disconnectWarningLevel = Math.max(0, player.disconnectWarningLevel - 1);
      player.graceReconnects = level(player.graceReconnects) + 1;
      player.pendingWarningReliefKey = `${player.disconnectedAt}:${episodeMs}`;
      player.lastReconnectWithinGrace = true;
    } else {
      player.disconnectWarningLevel = Math.min(99, player.disconnectWarningLevel + 1);
      player.disconnectExcessMs = num(player.disconnectExcessMs) + episodeMs;
      player.overGraceEpisodes = level(player.overGraceEpisodes) + 1;
      player.everDisconnected = true;
      player.lastReconnectWithinGrace = false;
    }
    player.lastDisconnectEpisodeMs = episodeMs;
  }
  player.disconnectEpisodeMs = 0;
  player.restartDisconnected = false;
  player.isDisconnected = false;
  player.isAiTakeover = false;
  player.disconnectedAt = 0;
  return player;
}

export function markTakeover(player) {
  if (!player) return player;
  player.takeoverEver = true;
  if (player.afkTakeover) player.afkTakeoverEver = true;
  return player;
}

export function totalDisconnectedMs(player, now = Date.now()) {
  let total = num(player?.disconnectedMs);
  if (player?.disconnectedAt) total += Math.max(0, now - player.disconnectedAt);
  return total;
}

// true = có đợt vắng quá ân hạn 120 giây (hoặc AFK/takeover): không hạng
// thắng, không Công Huân/loot. Nhiều đợt ngắn trong ân hạn không phạt.
export function presencePenalty(player, now = Date.now()) {
  if (!player || player.isAI) return false;
  if (player.takeoverEver || player.afkTakeoverEver || player.afkTakeover) return true;
  if (player.isAiTakeover && !player.abandoned) return true;
  if ((Number(player.afkStreak) || 0) >= 2) return true;
  if (legacyExcessMs(player) > 0) return true;
  return currentEpisodeMs(player, now) > DISCONNECT_GRACE_MS;
}

// ── DD08 (CT0008): hiện diện bạn bè ─────────────────────────────────────
// Bệ hạ chuẩn y gói đề xuất spec DD08: status 5 giá trị, lastSeenAt epoch ms
// lưu DB khi socket cuối đóng (không ghi theo heartbeat), search người lạ
// ẩn lastSeenAt, đẩy FRIEND_LIST_UPDATE gộp/debounce 1–2s khi status đổi.
// Phần trên (ân hạn ngắt trận) giữ nguyên, không liên quan phần này.
import { createHash } from "node:crypto";

export const PRESENCE_STATUSES = ["idle", "searching", "in_room", "in_battle", "offline"];
export const PRESENCE_PUSH_DEBOUNCE_MS = 1500;

const cleanId = (v) => (typeof v === "string" ? v.trim().slice(0, 128) : "");
const cleanName = (v) => {
  const s = typeof v === "string" ? v.trim().slice(0, 64) : "";
  return s || "Người chơi";
};
const saneNow = (v) => (Number.isFinite(v) && v > 0 ? Math.trunc(v) : Date.now());

// Chuẩn hoá mốc lastSeenAt: nhận epoch ms (chuẩn server) hoặc giây (dữ liệu
// cũ), rác/âm/NaN -> null, tương lai xa -> kẹp về now (không hiện "online
// -5 phút trước"). Trả ms nguyên hoặc null.
export function sanitizeLastSeenAt(value, nowMs = Date.now()) {
  let n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n < 1e11) n *= 1000; // giây -> ms
  const now = saneNow(nowMs);
  if (n > now) n = now;
  return Math.trunc(n);
}

// Ưu tiên: offline > in_battle > in_room > searching > idle. Cờ phải đúng
// boolean true mới tính (chuỗi "false"/số rác không bật trạng thái giả);
// offline bỏ qua mọi cờ cũ còn sót.
export function derivePresenceStatus(flags = {}) {
  const f = flags && typeof flags === "object" ? flags : {};
  if (f.online !== true) return "offline";
  if (f.inBattle === true) return "in_battle";
  if (f.inRoomWaiting === true) return "in_room";
  if (f.inMatchmaking === true) return "searching";
  return "idle";
}

// socialProfile DD08: giữ trường cũ, thêm status + lastSeenAt.
// online === (status !== "offline") cho client cũ. Đang online ->
// lastSeenAt null; người lạ (isFriend=false, kết quả search) -> null
// (riêng tư); bạn bè offline -> mốc socket cuối đóng hoặc null nếu chưa biết.
// user rác/thiếu userId -> null (main lọc Boolean như hiện tại), không ném.
export function buildSocialProfile(user, presence, { isFriend = true, nowMs = Date.now() } = {}) {
  const userId = cleanId(user?.userId);
  if (!userId) return null;
  const p = presence && typeof presence === "object" ? presence : {};
  let status;
  if (p.online === false) status = "offline"; // cờ online thắng status cũ sót
  else if (PRESENCE_STATUSES.includes(p.status) && p.status !== "offline") status = p.status;
  else status = derivePresenceStatus(p);
  const online = status !== "offline";
  const levelRaw = Math.floor(Number(user?.level));
  return {
    userId,
    userName: cleanName(user?.userName),
    nameCode: typeof user?.nameCode === "string" ? user.nameCode.slice(0, 32) : null,
    previousName: typeof user?.previousName === "string" ? user.previousName.slice(0, 64) : null,
    isAdmin: user?.isAdmin === true,
    level: Number.isFinite(levelRaw) && levelRaw >= 1 ? Math.min(999, levelRaw) : 1,
    online,
    status,
    lastSeenAt: !online && isFriend === true ? sanitizeLastSeenAt(p.lastSeenAt, nowMs) : null,
  };
}

// Kiểm payload socialProfile đúng contract (nghiệm thu payload thật).
export function validateSocialProfile(p, nowMs = Date.now()) {
  const errs = [];
  if (!p || typeof p !== "object") return ["not an object"];
  if (!p.userId) errs.push("missing userId");
  if (!p.userName) errs.push("missing userName");
  if (typeof p.online !== "boolean") errs.push("online must be boolean");
  if (!PRESENCE_STATUSES.includes(p.status)) errs.push(`status not in enum: ${p.status}`);
  if (typeof p.online === "boolean" && PRESENCE_STATUSES.includes(p.status)
      && p.online !== (p.status !== "offline")) errs.push("online/status mismatch");
  if (!("lastSeenAt" in p)) errs.push("missing lastSeenAt");
  else if (p.lastSeenAt !== null
      && !(Number.isFinite(p.lastSeenAt) && p.lastSeenAt > 1e11)) {
    errs.push("lastSeenAt must be epoch milliseconds or null");
  } else if (p.lastSeenAt !== null && p.lastSeenAt > saneNow(nowMs) + 60000) {
    errs.push("lastSeenAt in the future");
  }
  if (p.online && p.lastSeenAt !== null) errs.push("online user must have lastSeenAt=null");
  return errs;
}

// Theo dõi hiện diện RAM (giả định một instance Render như spec R7):
// nhiều socket cùng tài khoản -> online khi còn >=1; lastSeenAt chỉ ghi
// khi socket CUỐI đóng. Status đổi -> gom vào hàng chờ, debounceMs sau mới
// gọi onChange(userIds) một lần (main gửi FRIEND_LIST_UPDATE cho bạn bè
// online của các user đó). Không tự gửi tin, không chạm DB.
export function createPresenceTracker({
  nowFn = () => Date.now(),
  debounceMs = PRESENCE_PUSH_DEBOUNCE_MS,
  onChange = null,
  maxUsers = 20000,
} = {}) {
  const users = new Map(); // userId -> {sockets:Set, inBattle, inRoomWaiting, inMatchmaking, lastSeenAt}
  const pending = new Set();
  let timer = null;
  const wait = Math.min(2000, Math.max(0, Number(debounceMs) || 0));

  const snapshot = (rec) => {
    const online = !!rec && rec.sockets.size > 0;
    return {
      online,
      status: derivePresenceStatus({
        online,
        inBattle: rec?.inBattle, inRoomWaiting: rec?.inRoomWaiting,
        inMatchmaking: rec?.inMatchmaking,
      }),
      lastSeenAt: online ? null : sanitizeLastSeenAt(rec?.lastSeenAt, saneNow(nowFn())),
    };
  };
  function schedule(userId) {
    pending.add(userId);
    if (timer || typeof onChange !== "function") return;
    timer = setTimeout(flushPending, wait);
    timer?.unref?.();
  }
  function flushPending() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!pending.size) return [];
    const ids = [...pending];
    pending.clear();
    if (typeof onChange === "function") {
      try { onChange(ids); } catch { /* main tự log; tracker không chết theo */ }
    }
    return ids;
  }
  function record(userId) {
    let rec = users.get(userId);
    if (!rec) {
      if (users.size >= maxUsers) { // trần RAM: dọn người offline cũ nhất trước
        for (const [id, r] of users) {
          if (users.size < maxUsers) break;
          if (r.sockets.size === 0) users.delete(id);
        }
      }
      rec = { sockets: new Set(), inBattle: false, inRoomWaiting: false, inMatchmaking: false, lastSeenAt: null };
      users.set(userId, rec);
    }
    return rec;
  }
  // Đổi trạng thái -> lên lịch đẩy; trả snapshot mới kèm cờ changed.
  function mutate(userId, fn) {
    const id = cleanId(userId);
    if (!id) return { online: false, status: "offline", lastSeenAt: null, changed: false };
    const rec = record(id);
    const before = snapshot(rec).status;
    fn(rec);
    const after = snapshot(rec);
    const changed = after.status !== before;
    if (changed) schedule(id);
    return { ...after, changed };
  }

  return {
    // socketRef: chính object socket (hoặc id duy nhất của kết nối).
    attach: (userId, socketRef) => mutate(userId, (rec) => {
      if (socketRef != null) rec.sockets.add(socketRef);
    }),
    // Trả thêm lastSocketClosed + lastSeenAt để main lưu DB đúng lúc đó.
    detach: (userId, socketRef) => {
      let lastSocketClosed = false;
      const out = mutate(userId, (rec) => {
        if (socketRef != null) rec.sockets.delete(socketRef);
        if (rec.sockets.size === 0) {
          lastSocketClosed = true;
          rec.lastSeenAt = saneNow(nowFn());
          rec.inBattle = rec.inRoomWaiting = rec.inMatchmaking = false; // cờ cũ không hồi sinh
        }
      });
      return { ...out, lastSocketClosed, lastSeenAt: out.lastSeenAt };
    },
    // Cập nhật cờ từng phần; chỉ khóa có mặt mới ghi, ép boolean thật.
    setFlags: (userId, flags = {}) => mutate(userId, (rec) => {
      const f = flags && typeof flags === "object" ? flags : {};
      if ("inBattle" in f) rec.inBattle = f.inBattle === true;
      if ("inRoomWaiting" in f) rec.inRoomWaiting = f.inRoomWaiting === true;
      if ("inMatchmaking" in f) rec.inMatchmaking = f.inMatchmaking === true;
    }),
    get: (userId) => snapshot(users.get(cleanId(userId))),
    // Nạp lastSeenAt từ DB (khởi động/đăng nhập): chỉ khi đang offline và
    // mốc mới hơn mốc RAM; không đẩy tin (chưa ai cần biết ngay).
    hydrateLastSeen: (userId, ms) => {
      const id = cleanId(userId);
      const clean = sanitizeLastSeenAt(ms, saneNow(nowFn()));
      if (!id || clean === null) return snapshot(users.get(id));
      const rec = record(id);
      if (rec.sockets.size === 0 && (rec.lastSeenAt === null || clean > rec.lastSeenAt)) {
        rec.lastSeenAt = clean;
      }
      return snapshot(rec);
    },
    flushPending,
    pendingUserIds: () => [...pending],
    dispose: () => { if (timer) clearTimeout(timer); timer = null; pending.clear(); },
    _size: () => users.size,
  };
}

// lastSeenAt bền qua restart: một bản ghi nhỏ/user trong collection guilds
// (cùng khuôn friend_store). Chỉ ghi lúc socket cuối đóng.
export const lastSeenStateId = (uid) =>
  "ls_" + createHash("sha256").update("lastseen|" + cleanId(uid)).digest("hex").slice(0, 24);

export async function loadLastSeenAt(db, uid, nowMs = Date.now()) {
  if (!db || !cleanId(uid)) return null;
  const row = await db.transaction((tx) => tx.get("guilds", lastSeenStateId(uid))).catch(() => null);
  return sanitizeLastSeenAt(row?.lastSeenAt, nowMs);
}

// Ghi mốc mới, không bao giờ lùi (hai disconnect đua nhau lấy mốc muộn hơn).
// Trả mốc đã lưu, hoặc null khi không có db/mốc rác. Lỗi DB ném ra cho
// main log (không nuốt lặng việc lưu bền).
export async function saveLastSeenAt(db, uid, ms) {
  const clean = sanitizeLastSeenAt(ms);
  if (!db || !cleanId(uid) || clean === null) return null;
  let stored = clean;
  await db.transaction(async (tx) => {
    const old = await tx.get("guilds", lastSeenStateId(uid)).catch(() => null);
    stored = Math.max(clean, sanitizeLastSeenAt(old?.lastSeenAt) || 0);
    await tx.put("guilds", lastSeenStateId(uid), { lastSeenAt: stored });
  });
  return stored;
}
