// Giftcode server: mã lưu hash, hạn/lượt, sổ redeem uid, ví delta. Client chỉ gửi mã.
import { createHash } from "node:crypto";
export const giftHash = code => createHash("sha256").update("gift|" + String(code || "").trim().toUpperCase()).digest("hex");
export async function giftcodeAction(db, user, input, now = Date.now()) {
  if (input.action !== "giftcode_redeem") throw new Error("Thao tác không hợp lệ.");
  const h = giftHash(input.code);
  return db.transaction(async tx => {
    const state = await tx.get("guilds", "giftcodes_v1") || { codes: {} };
    const entry = (state.codes || {})[h];
    if (!entry) throw new Error("Mã quà không đúng.");
    if (entry.expiresAt && now > entry.expiresAt) throw new Error("Mã quà đã hết hạn.");
    entry.redeemedBy = entry.redeemedBy || [];
    if (entry.redeemedBy.includes(user.$id)) return { ok: true, duplicate: true, granted: {} };
    if (entry.maxUses && entry.redeemedBy.length >= entry.maxUses) throw new Error("Mã quà đã hết lượt.");
    entry.redeemedBy.push(user.$id);
    const m = await tx.get("guild_members", user.$id) || {};
    const g = entry.grant || {};
    m.silver = (m.silver || 0) + Math.min(1000000, Math.max(0, Number(g.silver) || 0));
    m.gold = (m.gold || 0) + Math.min(100000, Math.max(0, Number(g.gold) || 0));
    m.tickets = (m.tickets || 0) + Math.min(1000, Math.max(0, Number(g.tickets) || 0));
    await tx.put("guilds", "giftcodes_v1", state);
    await tx.put("guild_members", user.$id, m);
    return { ok: true, granted: g, walletDelta: { silver: g.silver || 0, gold: g.gold || 0, tickets: g.tickets || 0 } };
  });
}
