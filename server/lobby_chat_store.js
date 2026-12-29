export const LOBBY_CHAT_HISTORY_LIMIT = 50;
export const LOBBY_CHAT_DOCUMENT_TYPE = "LOBBY_CHAT_MESSAGE_V1";

// The existing Appwrite collection also holds namespaced leaderboard records.
// A distinct userId keeps chat outside matchmaking queries and room cleanup.
export function createLobbyChatStore({ request, documentsPath, limit = LOBBY_CHAT_HISTORY_LIMIT,
  documentType = LOBBY_CHAT_DOCUMENT_TYPE, onCleanupError = () => {} }) {
  let queue = Promise.resolve();
  let knownTotal = null;
  const serial = (operation) => {
    const pending = queue.then(operation);
    queue = pending.catch(() => {});
    return pending;
  };
  const call = (path, options = {}) => request(path, { signal: AbortSignal.timeout(5000), ...options });
  const query = (method, attribute, values) => ({ method, ...(attribute ? { attribute } : {}), ...(values ? { values } : {}) });

  async function listPage(offset = 0) {
    const queries = [query("equal", "userId", [documentType]), query("orderDesc", "timestamp"),
      query("orderDesc", "$sequence"), query("limit", null, [limit]), query("offset", null, [offset])];
    const search = queries.map((value, i) => `queries[${i}]=${encodeURIComponent(JSON.stringify(value))}`).join("&");
    const response = await call(`${documentsPath}?${search}`);
    if (!response?.ok) throw new Error(`Cannot read lobby history (${response?.status || "offline"})`);
    const body = await response.json();
    if (!Array.isArray(body.documents)) throw new Error("Invalid lobby history response");
    const total = Number.isFinite(Number(body.total)) ? Number(body.total) : null;
    if (total !== null) knownTotal = total;
    return { total, documents: body.documents };
  }

  async function list(offset = 0) {
    return (await listPage(offset)).documents;
  }

  function decode(document) {
    if (document.userId !== documentType) return null;
    try {
      const value = JSON.parse(document.userName);
      if (typeof value.id !== "string" || !value.id || value.channel !== "lobby" || value.roomId !== ""
        || typeof value.userId !== "string" || typeof value.userName !== "string"
        || typeof value.text !== "string" || !value.text.trim() || Array.from(value.text).length > 280
        || !Number.isFinite(value.timestamp)) return null;
      const normalized = { id: value.id, channel: "lobby", roomId: "", userId: value.userId,
        userName: value.userName, text: value.text, timestamp: value.timestamp };
      // Keep the public profile fields with durable messages when a client
      // sends them, while retaining compatibility with older stored records.
      for (const key of ["title", "profileBg", "profileBgSkinId", "avatarFrame", "level", "rankIndex", "rankStars", "rankAcc", "militaryPoints", "wins", "losses", "generalsCount", "exp"]) {
        if (Object.prototype.hasOwnProperty.call(value, key)) normalized[key] = value[key];
      }
      // Danh hiệu sở hữu phải sống qua lưu trữ: thiếu trường này lịch sử sau
      // restart khác bản realtime (test lịch sử chat đỏ) và badge biến mất.
      if (typeof normalized.title === "string" && isFakeAdminTitle(normalized.title)) normalized.title = "";
      if (Array.isArray(value.titles)) {
        normalized.titles = value.titles
          .filter((title) => typeof title === "string" && title.length <= 64 && !isFakeAdminTitle(title))
          .slice(0, 64);
      }
      return normalized;
    } catch { return null; }
  }

  async function documentId(id) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(id));
    return `lc_${Array.from(new Uint8Array(digest)).map((n) => n.toString(16).padStart(2, "0")).join("").slice(0, 32)}`;
  }

  async function prune() {
    if (knownTotal !== null && knownTotal <= limit) return;
    // Re-read the overflow page after each batch: deleting a page shifts offsets.
    for (let page = 0; page < 10; page++) {
      const { documents: overflow } = await listPage(limit);
      if (!overflow.length) {
        knownTotal = knownTotal !== null ? Math.min(knownTotal, limit) : limit;
        return;
      }
      for (const document of overflow) {
        if (document.userId !== documentType || !String(document.$id).startsWith("lc_")) continue;
        const response = await call(`${documentsPath}/${encodeURIComponent(document.$id)}`, { method: "DELETE" });
        if (!response?.ok && response?.status !== 404) throw new Error(`Cannot trim lobby history (${response?.status || "offline"})`);
        if (knownTotal !== null) knownTotal = Math.max(0, knownTotal - 1);
      }
      // Avoid a trailing empty Appwrite query once the last overflow page has fewer than `limit` docs.
      if (overflow.length < limit) {
        knownTotal = limit;
        return;
      }
    }
  }

  async function saveMessages(messages, cleanup = true) {
    const normalizedMessages = [];
    for (const message of messages) {
      const normalized = decode({ userId: documentType, userName: JSON.stringify(message) });
      if (!normalized) throw new Error("Invalid lobby message");
      normalizedMessages.push(normalized);
    }
    for (const normalized of normalizedMessages) {
      const id = await documentId(normalized.id);
      const data = { userId: documentType, userName: JSON.stringify(normalized), rankPoints: 0, timestamp: normalized.timestamp };
      const response = await call(documentsPath, { method: "POST", body: JSON.stringify({
        documentId: id, data, permissions: ['read("any")'],
      }) });
      if (response?.status === 409) {
        const existing = await call(`${documentsPath}/${id}`);
        if (!existing?.ok || JSON.stringify(decode(await existing.json())) !== JSON.stringify(normalized)) {
          throw new Error("Lobby message id conflicts with another message");
        }
      } else if (!response?.ok) {
        throw new Error(`Cannot save lobby message (${response?.status || "offline"})`);
      } else if (knownTotal !== null) {
        knownTotal += 1;
      }
    }
    // Skip prune reads entirely while stored count is within `limit`.
    if (cleanup && (knownTotal === null || knownTotal > limit)) {
      try { await prune(); } catch (error) { onCleanupError(error); }
    }
    return normalizedMessages;
  }

  return {
    history: () => serial(async () => (await list()).map(decode).filter(Boolean).reverse()),
    append: (message) => serial(async () => (await saveMessages([message]))[0]),
    appendMany: (messages) => serial(async () => saveMessages(messages)),
  };
}

// Chat sảnh: cấp/hạng/danh hiệu phía server, streak có cửa sổ, đông người thật.
import { levelForExp } from "./account_level_store.js";
import { filterServerTitles, isFakeAdminTitle } from "./chat_title_guard.js";
export function serverChatProfile(member, isAdmin = false) {
  const level = levelForExp(Math.max(0, Number(member?.accountExp) || 0)).level;
  return { level, exp: Math.max(0, Number(member?.accountExp) || 0),
    rankIndex: Math.max(0, Number(member?.pvpRank) || 0),
    titles: filterServerTitles([member?.title, ...(Array.isArray(member?.ownedTitles)?member.ownedTitles:[]), ...(Array.isArray(member?.titles)?member.titles:[])], isAdmin) };
}
export function lobbyCooldownMs(level, activeChatters, isAdmin=false) {
  if (isAdmin) return 1000;
  const lv = Math.min(80, Math.max(1, Number(level) || 1));
  const active = Math.max(1, Number(activeChatters) || 1);
  return Math.min(90000, Math.max(3000, 30000 * (1 + (active - 1) * 0.1) / (1 + (lv - 1) * 0.15)));
}
export const STREAK_WINDOW_MS = 5 * 60000;
export function activeChatterCount(lastMap, now, windowMs = 2 * 60000) {
  let n = 0; for (const [k, t] of lastMap) if (!k.startsWith("battle:") && now - t < windowMs) n++;
  return Math.max(1, n);
}
export function reportMuteMs(muteCount) {
  return [10, 30, 60, 1440][Math.min(3, Math.max(0, Number(muteCount) || 0))] * 60000;
}
export function cappedMuteUntil(now, muteCount, firstAt) {
  return Math.min(now + reportMuteMs(muteCount), (Number.isFinite(Number(firstAt)) && firstAt !== undefined && firstAt !== null ? Number(firstAt) : now) + 24 * 3600000);
}
export function reportWeight(member) {
  const lv = serverChatProfile(member).level;
  return lv >= 10 ? 1 : lv >= 5 ? 0.5 : 0.25;
}
