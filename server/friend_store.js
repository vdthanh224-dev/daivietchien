import { createHash } from "node:crypto";
export const friendStateId = uid => "fr_" + createHash("sha256").update("friends|"+uid).digest("hex").slice(0,24);
export async function loadFriends(db, uid) {
  if (!db) return { friends: [], incoming: [] };
  const row = await db.transaction(tx => tx.get("guilds", friendStateId(uid))).catch(() => null);
  return row && Array.isArray(row.friends) ? row : { friends: [], incoming: [] };
}
export async function saveFriends(db, uid, state) {
  if (!db) return;
  await db.transaction(async tx => {
    const old = await tx.get("guilds", friendStateId(uid)).catch(() => null) || {};
    const incoming = [...(old.incoming || []), ...(state.incoming || [])];
    const seen = new Set(); const merged = incoming.filter(r => { const k = r.requestId || r.fromUserId; if (seen.has(k)) return false; seen.add(k); return true; });
    await tx.put("guilds", friendStateId(uid),
      { friends: [...new Set(state.friends)], incoming: merged.slice(-100),
        blocked: [...new Set([...(old.blocked || []), ...(state.blocked || [])])] }); });
}
