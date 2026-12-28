// Xóa epoch logout phiên (2026-12-28): ân hạn 30 ngày, đăng nhập lại hủy xóa.
// Chạy: node server/test_xoa_epoch.mjs
import assert from "node:assert/strict";
import { accountDeletionAction, deletionGate } from "./account_deletion_store.js";

function memDb() {
  const rows = new Map();
  const tx = {
    get: async (c, id) => rows.get(c + ":" + id) || null,
    put: async (c, id, v) => rows.set(c + ":" + id, v),
    remove: async (c, id) => rows.delete(c + ":" + id),
  };
  return { rows, transaction: async fn => fn(tx) };
}
const now = Date.parse("2026-12-28T10:00:00+07:00");
const db = memDb();
const acct = iat => ({ $id: "u1", authIssuedAt: iat });
// logout_all JWT cũ bị chặn
let r = await accountDeletionAction(db, acct(now - 3600000), { action: "logout_all" }, now);
assert.equal(r.code, "reauth_required");
r = await accountDeletionAction(db, acct(now), { action: "logout_all" }, now);
assert.equal(r.ok, true);
assert.equal((await deletionGate(db, acct(now - 60000), "ws"))?.code, "session_revoked");
assert.equal(await deletionGate(db, acct(now + 60000), "ws"), null);
// yêu cầu xóa + hủy bằng JWT cấp trước yêu cầu bị chặn
r = await accountDeletionAction(db, acct(now + 120000), { action: "account_delete_request", confirmText: "XÓA TÀI KHOẢN" }, now + 120000);
assert.equal(r.ok, true);
assert.equal(r.deletion.deleteAt - r.deletion.requestedAt, 30 * 86400000);
r = await accountDeletionAction(db, acct(now + 60000), { action: "account_delete_cancel" }, now + 180000);
assert.equal(r.code, "reauth_required", "JWT trước yêu cầu không hủy được");
// đăng nhập lại sau yêu cầu hủy được; phiên lạ trong lúc khóa không hồi sinh
const cancelAt = now + 240000;
r = await accountDeletionAction(db, acct(cancelAt), { action: "account_delete_cancel" }, cancelAt + 1000);
assert.equal(r.cancelled, true);
assert.equal(await deletionGate(db, acct(cancelAt), "ws"), null, "JWT hủy sống");
assert.equal((await deletionGate(db, acct(now + 180000), "ws"))?.code, "session_revoked", "phiên lúc khóa chết");
assert.equal(await deletionGate(db, acct(cancelAt + 60000), "ws"), null, "đăng nhập mới sống");
console.log("PASS xoa epoch: 30 ngay, dang nhap lai huy, phien la chet, logout fresh");
