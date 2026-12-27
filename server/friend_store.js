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
