// Giftcode server: mã lưu hash, admin tạo/tắt, hạn/lượt, chống đổi trùng + dò mã.
// Trần Hộ Bộ mỗi mã/mỗi tài khoản; grant lạ/vượt trần từ chối tạo, không nuốt lặng.
import { createHash } from "node:crypto";
export const giftHash = code => createHash("sha256").update("gift|" + String(code || "").trim().toUpperCase()).digest("hex");
export const GIFT_CAPS = { silver: 10000, gold: 50, tickets: 5, skinTickets: 2 };
const DAY = 86400000;
const isAdmin = user => (Array.isArray(user?.labels) ? user.labels : []).some(l => String(l).trim().toLowerCase() === "admin");
const cleanCode = c => String(c || "").trim().toUpperCase();
const validCode = c => /^[A-Z0-9][A-Z0-9_-]{3,63}$/.test(c);
const summaryOf = g => [
  g.tickets ? `${g.tickets} Vé quay tướng` : "",
  g.skinTickets ? `${g.skinTickets} Vé trang phục` : "",
  g.gold ? `${g.gold} Kim Cương` : "",
  g.silver ? `${g.silver.toLocaleString("vi-VN")} Bạc` : "",
].filter(Boolean).join(", ") || "Phần quà đặc biệt";
function validateGrant(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const grant = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!(k in GIFT_CAPS)) return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > GIFT_CAPS[k]) return null;
    if (n > 0) grant[k] = n;
  }
  return Object.keys(grant).length ? grant : null;
}
const walletOf = m => ({
  silver: m.silver || 0, gold: m.gold || 0, tickets: m.tickets || 0,
  skinTickets: m.skinTickets || 0, shards: m.shards || {}, tokens: m.tokens || 0,
  materials: m.materials || {},
});
const metaOf = ([id, e], now) => ({
  id, grant: e.grant || {}, summary: summaryOf(e.grant || {}),
  used: (e.redeemedBy || []).length,
  maxUses: e.maxUses || 1000, expiresAt: e.expiresAt || 0,
  disabled: !!e.disabled || e.active === false, expired: !!(e.expiresAt && now > e.expiresAt),
  createdAt: e.createdAt || 0,
});
export async function giftcodeAction(db, user, input, now = Date.now()) {
  const action = String(input?.action || "");
  if (!["giftcode_redeem", "giftcode_admin_view", "giftcode_admin_set", "giftcode_admin_disable"].includes(action))
    return { ok: false, error: "invalid_action", message: "Thao tác không hợp lệ." };
  if (action.startsWith("giftcode_admin_") && !isAdmin(user))
    return { ok: false, error: "forbidden", message: "Chỉ quản trị viên mới quản lý được mã quà." };
  return db.transaction(async tx => {
    const state = await tx.get("guilds", "giftcodes_v1") || { codes: {} };
    state.codes = state.codes || {};
    state.attempts = state.attempts || {};
    state.receipts = state.receipts || {}; for(const k of Object.keys(state.receipts)) if(now-(state.receipts[k]?.at||0)>7*86400000) delete state.receipts[k]; for(const k of Object.keys(state.attempts)){const a=state.attempts[k]; a.fails=(a.fails||[]).filter(t=>now-t<10*60000); if(!a.fails.length&&!(a.lockedUntil>now)) delete state.attempts[k];}
    if (action === "giftcode_admin_view") {
      const codes = Object.entries(state.codes).map(e => metaOf(e, now))
        .sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
      return { ok: true, codes, caps: GIFT_CAPS };
    }
    if (action === "giftcode_admin_set") {
      const code = cleanCode(input.code);
      if (!validCode(code)) return { ok: false, error: "invalid_code", message: "Mã phải 4–64 ký tự chữ/số, gạch ngang hoặc gạch dưới." };
      let grant = validateGrant(input.grant);
      if (!grant && typeof input.reward === "string") {
        const t = input.reward.toLowerCase(), num = re => { const m = t.match(re); return m ? Number(m[1].replace(/[.,]/g, "")) : 0; };
        grant = validateGrant({ silver: num(/(\d[\d.,]*)\s*(?:bạc|silver)/), gold: num(/(\d[\d.,]*)\s*(?:kim cương|kc|gold)/), tickets: num(/(\d[\d.,]*)\s*(?:vé tướng|vé triệu hồi|ticket)/), skinTickets: num(/(\d[\d.,]*)\s*(?:vé skin|vé trang phục)/) });
      }
      if (!grant) return { ok: false, error: "invalid_grant", message: "Quà vượt trần hoặc ngoài danh mục (Bạc 10.000 · Kim Cương 50 · Vé tướng 5 · Vé trang phục 2)." };
      const h = giftHash(code);
      if (state.codes[h]) return { ok: false, error: "exists", message: "Mã này đã tồn tại, hãy tạo mã khác." };
      const maxUses = Math.min(1000, Math.max(1, Math.floor(Number(input.maxUses) || 1000)));
      const days = Math.min(30, Math.max(1, Math.floor(Number(input.expiresDays) || 30)));
      state.codes[h] = { grant, maxUses, expiresAt: now + days * DAY, redeemedBy: [], disabled: false, createdAt: now, createdBy: user.$id };
      await tx.put("guilds", "giftcodes_v1", state);
      return { ok: true, code: metaOf([h, state.codes[h]], now), summary: summaryOf(grant) };
    }
    if (action === "giftcode_admin_disable") {
      const id = String(input.id || "");
      const entry = state.codes[id] || state.codes[giftHash(input.code)];
      if (!entry) return { ok: false, error: "invalid", message: "Không tìm thấy mã quà." };
      entry.disabled = true;
      await tx.put("guilds", "giftcodes_v1", state);
      return { ok: true, disabled: true };
    }
    // redeem
    const uid = user.$id;
    const att = state.attempts[uid] || { fails: [], lockedUntil: 0 };
    att.fails = (att.fails || []).filter(t => now - t < 10 * 60000);
    if (att.lockedUntil && now < att.lockedUntil) {
      state.attempts[uid] = att;
      await tx.put("guilds", "giftcodes_v1", state);
      return { ok: false, error: "rate_limited", message: "Thử mã quá nhiều lần, hãy chờ 30 phút rồi thử lại.", retryAfterSec: Math.ceil((att.lockedUntil - now) / 1000) };
    }
    const code = cleanCode(input.code);
    const requestId = String(input.requestId || "").slice(0, 128);
    const h = giftHash(code);
    const receiptKey = requestId ? `${uid}:${requestId}` : "";
    if (receiptKey && state.receipts[receiptKey]?.hash === h) {
      const m = await tx.get("guild_members", uid) || {};
      return { ok: true, duplicate: true, duplicateRequest: true, granted: state.receipts[receiptKey].granted, summary: summaryOf(state.receipts[receiptKey].granted), wallet: walletOf(m) };
    }
    const fail = async (error, message, count = true) => {
      if (count) {
        att.fails.push(now);
        if (att.fails.length >= 5) att.lockedUntil = now + 30 * 60000;
      }
      state.attempts[uid] = att;
      await tx.put("guilds", "giftcodes_v1", state);
      return { ok: false, error: att.lockedUntil > now && count ? "rate_limited" : error, message: att.lockedUntil > now && count ? "Thử mã quá nhiều lần, hãy chờ 30 phút rồi thử lại." : message };
    };
    if (!validCode(code)) return fail("invalid", "Mã quà tặng không chính xác.");
    const entry = state.codes[h];
    if (!entry) return fail("invalid", "Mã quà tặng không chính xác.");
    if (entry.disabled || entry.active === false) return fail("disabled", "Mã quà tặng đã bị tắt.", false);
    if (entry.expiresAt && now > entry.expiresAt) return fail("expired", "Mã quà tặng đã hết hạn.", false);
    entry.redeemedBy = entry.redeemedBy || [];
    if (entry.redeemedBy.includes(uid)) return { ok: false, error: "already_redeemed", message: "Bạn đã đổi mã quà tặng này rồi.", duplicate: true, granted: {} };
    const maxUses = entry.maxUses || 1000;
    if (entry.redeemedBy.length >= maxUses) return fail("exhausted", "Mã quà tặng đã hết lượt đổi.", false);
    const grant = validateGrant(entry.grant);
    if (!grant) return fail("invalid_grant", "Mã quà tặng chưa sẵn sàng, hãy liên hệ quản trị.", false);
    entry.redeemedBy.push(uid);
    const m = await tx.get("guild_members", uid) || {};
    for (const k of Object.keys(GIFT_CAPS)) m[k] = (m[k] || 0) + (grant[k] || 0);
    delete state.attempts[uid];
    if (receiptKey) state.receipts[receiptKey] = { hash: h, granted: grant, at: now };
    await tx.put("guilds", "giftcodes_v1", state);
    await tx.put("guild_members", uid, m);
    return { ok: true, granted: grant, walletDelta: grant, summary: summaryOf(grant), wallet: walletOf(m) };
  });
}
