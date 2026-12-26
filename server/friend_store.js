import { createHash } from "node:crypto";
export const friendStateId = uid => "fr_" + createHash("sha256").update("friends|"+uid).digest("hex").slice(0,24);
export async function loadFriends(db, uid) {
  if (!db) return { friends: [], incoming: [] };
  const row = await db.transaction(tx => tx.get("guilds", friendStateId(uid))).catch(() => null);
  return row && Array.isArray(row.friends) ? row : { friends: [], incoming: [] };
}
export async function saveFriends(db, uid, state) {
  if (!db) return;
  await db.transaction(async tx => { await tx.put("guilds", friendStateId(uid),
    { friends: [...new Set(state.friends)], incoming: state.incoming.slice(-100), blocked: [...new Set(state.blocked || [])] }); });
}
