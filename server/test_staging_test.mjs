// Test thẻ #38: staging chỉ bật khi an toàn tuyệt đối, production tắt.
import assert from "node:assert/strict";
import { resolveStagingConfig, mintStagingToken, verifyStagingToken, createMemoryGuildDb } from "./staging_test.js";

const env = (o) => (k) => o[k];
const good = { DVC_STAGING_TEST: "1", BIND_HOST: "127.0.0.1", DVC_STAGING_TEST_SECRET: "0123456789abcdef" };

// Production mặc định: không đặt cờ -> tắt, không lỗi.
assert.equal(resolveStagingConfig(env({})).enabled, false);
assert.equal(resolveStagingConfig(env({ BIND_HOST: "0.0.0.0" })).enabled, false);
// Đủ điều kiện -> bật.
assert.equal(resolveStagingConfig(env(good)).enabled, true);
// Bind ngoài loopback -> từ chối.
let c = resolveStagingConfig(env({ ...good, BIND_HOST: "0.0.0.0" }));
assert.equal(c.enabled, false); assert.ok(c.errors.length);
// Thiếu BIND_HOST (server mặc định 0.0.0.0) -> từ chối.
assert.equal(resolveStagingConfig(env({ DVC_STAGING_TEST: "1", DVC_STAGING_TEST_SECRET: good.DVC_STAGING_TEST_SECRET })).enabled, false);
// Dấu hiệu production Render -> từ chối dù loopback.
for (const k of ["RENDER", "RENDER_GIT_COMMIT", "RENDER_EXTERNAL_URL"]) {
  c = resolveStagingConfig(env({ ...good, [k]: "x" }));
  assert.equal(c.enabled, false, k); assert.ok(c.errors.length, k);
}
// Secret ngắn/thiếu -> từ chối.
assert.equal(resolveStagingConfig(env({ ...good, DVC_STAGING_TEST_SECRET: "ngan" })).enabled, false);
assert.equal(resolveStagingConfig(env({ ...good, DVC_STAGING_TEST_SECRET: "" })).enabled, false);

// Token: đúng secret qua, sai secret/hết hạn/sub thật bị chặn, không admin.
const secret = good.DVC_STAGING_TEST_SECRET;
const tok = await mintStagingToken(secret, "staging_u1");
const acc = await verifyStagingToken(secret, tok);
assert.equal(acc.$id, "staging_u1");
assert.deepEqual(acc.labels, []);
assert.ok(!acc.email.endsWith("@gmail.com"));
assert.equal(await verifyStagingToken("secret-khac-0123456789", tok), null);
assert.equal(await verifyStagingToken(secret, tok.slice(0, -2) + "xx"), null);
assert.equal(await verifyStagingToken(secret, "khong-phai-jwt"), null);
const expired = await mintStagingToken(secret, "staging_u1", -10);
assert.equal(await verifyStagingToken(secret, expired), null);
await assert.rejects(() => mintStagingToken(secret, "vdthanh221@gmail.com"));
await assert.rejects(() => mintStagingToken(secret, "user_that_123"));

// Kho RAM: get/put/transaction rollback + đếm writes.
const db = createMemoryGuildDb();
await db.put("guild_members", "staging_u1", { silver: 5 });
assert.equal((await db.get("guild_members", "staging_u1")).silver, 5);
await db.transaction(async (tx) => {
  const m = await tx.get("guild_members", "staging_u1"); m.silver = 9;
  await tx.put("guild_members", "staging_u1", m);
});
assert.equal((await db.get("guild_members", "staging_u1")).silver, 9);
await assert.rejects(() => db.transaction(async (tx) => {
  await tx.put("guild_members", "staging_u1", { silver: 0 });
  throw new Error("rollback");
}));
assert.equal((await db.get("guild_members", "staging_u1")).silver, 9, "rollback giữ nguyên");
assert.ok(db.stats.writes >= 3 && db.stats.transactions === 2 && db.stats.writeBytes > 0);
assert.equal((await db.listMembers()).length, 1);

console.log("test_staging_test: PASS");
