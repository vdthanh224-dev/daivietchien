import assert from "node:assert/strict";
import { accountLevelAction } from "./account_level_store.js";
import { clientCapsPolicy } from "./client_caps.js";
import { legalAction } from "./legal_store.js";
import { isInHeroPool100 } from "./hero_catalog.js";
let pass = 0; const ok = (c, l) => { assert.ok(c, l); pass++; console.log("PASS", l); };
const rows = new Map(); let lock = Promise.resolve();
const db = { async transaction(fn) { let rel; const prev = lock; lock = new Promise(r => rel = r); await prev;
  try { return await fn({ async get(t, id) { return structuredClone(rows.get(`${t}:${id}`) || null); },
    async put(t, id, v) { rows.set(`${t}:${id}`, structuredClone(v)); } }); } finally { rel(); } } };
const now = Date.parse("2026-12-29T01:00:00Z");
// --- pendingShards chỉ tiêu inPool100 ---
rows.set("guild_members:s", { accountExp: 0, expCurveV2: 1, pendingShards: 20, shards: {} });
let r = await accountLevelAction(db, { $id: "s" }, { action: "account_level_shard_spend", heroId: 2, amount: 5, requestId: "a1" }, now);
ok(r.code === "hero_not_in_pool" && rows.get("guild_members:s").pendingShards === 20, "tiêu mảnh tướng ngoài pool100 bị chặn, không trừ");
r = await accountLevelAction(db, { $id: "s" }, { action: "account_level_shard_spend", heroId: 9, amount: 5, requestId: "a2" }, now);
ok(r.granted.shards[9] === 5 && r.wallet.pendingShards === 15, "tiêu mảnh tướng inPool được");
r = await accountLevelAction(db, { $id: "s" }, { action: "account_level_shard_spend", heroId: 9, amount: 5, requestId: "a2" }, now);
ok(r.duplicate && rows.get("guild_members:s").pendingShards === 15, "gửi lại cùng requestId không trừ đôi");
r = await accountLevelAction(db, { $id: "s" }, { action: "account_level_shard_spend", heroId: 9, amount: 6, requestId: "a2" }, now);
ok(r.code === "request_mismatch", "requestId dùng sai số lượng bị chặn");
const [c1, c2] = await Promise.all([
  accountLevelAction(db, { $id: "s" }, { action: "account_level_shard_spend", heroId: 9, amount: 15, requestId: "a3" }, now),
  accountLevelAction(db, { $id: "s" }, { action: "account_level_shard_spend", heroId: 9, amount: 15, requestId: "a4" }, now)]);
ok([c1, c2].filter(x => x.granted?.shards).length === 1 && rows.get("guild_members:s").pendingShards === 0,
  "tiêu đồng thời chỉ một giao dịch thành công, không âm/hồi sinh");
rows.set("guild_members:dirty", { accountExp: 0, expCurveV2: 1, pendingShards: "20", shards: {} });
r = await accountLevelAction(db, { $id: "dirty" }, { action: "account_level_shard_spend", heroId: 9, amount: 5 }, now);
ok(r.code === "wallet_dirty" && rows.get("guild_members:dirty").pendingShards === "20", "sổ bẩn từ chối, không đặt về 0");
rows.set("guild_members:dirty2", { accountExp: 0, expCurveV2: 1, pendingShards: 20, shards: { 9: -3 } });
r = await accountLevelAction(db, { $id: "dirty2" }, { action: "account_level_shard_spend", heroId: 9, amount: 5 }, now);
ok(r.code === "wallet_dirty", "mảnh tướng âm là sổ bẩn");
// --- CLIENT_CAPS mềm ---
let ack = clientCapsPolicy({ timer: true, gzipState: true }, {});
ok(ack.timer && ack.gzipState && ack.update.status === "ok" && !ack.update.required, "client cũ không version, env trống: ok không khóa");
ack = clientCapsPolicy({ clientVersion: 1 }, { CLIENT_MIN_VERSION: "3", CLIENT_UPDATE_GRACE_UNTIL: String(now + 86400000), now });
ok(ack.update.status === "recommended" && !ack.update.required, "dưới min trong ân hạn: chỉ nhắc");
ack = clientCapsPolicy({ clientVersion: 1 }, { CLIENT_MIN_VERSION: "3", CLIENT_UPDATE_GRACE_UNTIL: String(now - 1), now });
ok(ack.update.status === "required" && ack.update.required, "hết ân hạn mới required (ACK, không ngắt kết nối)");
ack = clientCapsPolicy({ clientVersion: 5 }, { CLIENT_MIN_VERSION: "3", CLIENT_LATEST_VERSION: "6", now });
ok(ack.update.status === "recommended", "trên min dưới latest: nhắc mềm");
ack = clientCapsPolicy({ clientVersion: "x", timer: "yes" }, { CLIENT_MIN_VERSION: "3", now });
ok(ack.clientVersion === null && ack.timer === false && ack.update.status === "recommended", "version/caps rác chuẩn hóa an toàn");
// --- email_verification_send ---
const acct = { $id: "e1", email: "e@x.vn", emailVerification: false };
const opts = { now, secret: "s", isInPool: isInHeroPool100, verificationUrl: "https://daivietchien.onrender.com/verify" };
r = await legalAction(db, acct, { action: "email_verification_send", requestId: "r1" }, opts);
ok(r.ok && r.provider === "appwrite_client" && r.attemptsLeft === 4 && r.resendAfterSec === 60, "gửi lại lần 1: instruction Appwrite + trần/cooldown");
r = await legalAction(db, acct, { action: "email_verification_send", requestId: "r1" }, opts);
ok(r.duplicate && r.attemptsLeft === 4, "cùng requestId idempotent không đốt trần");
r = await legalAction(db, acct, { action: "email_verification_send", requestId: "r2" }, { ...opts, now: now + 30000 });
ok(r.code === "email_verify_cooldown" && r.resendAfterSec === 30, "cooldown 60s có đếm ngược");
r = await legalAction(db, acct, { action: "email_verification_send", requestId: "r1", deliveryFailed: true }, { ...opts, now: now + 30000 });
ok(r.released && r.attemptsLeft === 5, "Appwrite lỗi nhả chỗ không đốt trần");
r = await legalAction(db, acct, { action: "email_verification_send", requestId: "r3" }, { ...opts, now: now + 31000 });
ok(r.ok && r.attemptsLeft === 4, "sau nhả chỗ gửi lại ngay được");
for (let i = 0; i < 4; i++)
  r = await legalAction(db, acct, { action: "email_verification_send", requestId: "rx" + i }, { ...opts, now: now + 100000 + i * 61000 });
ok(r.ok && r.attemptsLeft === 0, "đủ 5 lần/ngày");
r = await legalAction(db, acct, { action: "email_verification_send", requestId: "r9" }, { ...opts, now: now + 400000 });
ok(r.code === "email_verify_daily_limit", "lần 6 bị trần ngày chặn");
r = await legalAction(db, { ...acct, emailVerification: true }, { action: "email_verification_send", requestId: "rz" }, opts);
ok(r.alreadyVerified, "đã xác thực không gửi lại");
r = await legalAction(db, { $id: "e2", email: "", emailVerification: false }, { action: "email_verification_send" }, opts);
ok(r.code === "email_missing", "thiếu email mã lỗi rõ");
console.log(`\nTổng ${pass} PASS`);
