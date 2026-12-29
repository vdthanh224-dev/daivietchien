// Thẻ #22 hệ 3: ledger mảnh Chiếu Chỉ idempotent.
// Chạy: node server/test_the22_chieu_chi_ledger.mjs
import assert from "node:assert/strict";
import { seasonAction, seasonId } from "./season_store.js";
function fakeDb() { const rows = new Map(); let q = Promise.resolve(); return { rows,
  get: async (c, id) => rows.get(c + "/" + id) ? structuredClone(rows.get(c + "/" + id)) : null,
  put: async (c, id, v) => rows.set(c + "/" + id, structuredClone(v)),
  transaction(w) { const run = q.then(() => w({ get: this.get, put: this.put })); q = run.catch(() => {}); return run; } }; }
const now = Date.now();
async function seed(memberShards, stateShards, claimed, extra = {}) {
  const db = fakeDb(); const user = { $id: "u" + Math.random(), name: "T" };
  await seasonAction(db, user, { action: "season_view" }, now);
  const stateKey = [...db.rows.keys()].find((k) => k.startsWith("guilds/"));
  const state = db.rows.get(stateKey);
  delete state.shardLedger; delete state.migratedShards;
  state.pendingShards = stateShards; state.claimed = claimed; state.seasonId = seasonId(now);
  Object.assign(state, extra.state || {});
  db.rows.set(stateKey, state);
  const member = db.rows.get("guild_members/" + user.$id) || {};
  delete member.seasonShardMig; member.pendingShards = memberShards;
  Object.assign(member, extra.member || {});
  db.rows.set("guild_members/" + user.$id, member);
  return { db, user, stateKey };
}
const bal = (db, user) => db.rows.get("guild_members/" + user.$id).pendingShards;
const entry = (db, key) => db.rows.get(key).shardLedger?.entries?.["mig:v1"];

// Ca bác: 7+25 claimed -> 32; gọi lại/restart không cộng đôi.
{ const { db, user, stateKey } = await seed(7, 25, [4, 8]);
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 32); assert.equal(entry(db, stateKey).amount, 25);
  assert.equal(db.rows.get("guild_members/" + user.$id).seasonShardMig.amount, 25);
  await seasonAction(db, user, { action: "season_view" }, now);
  await assert.rejects(() => seasonAction(db, user, { action: "season_claim", tier: 99 }, now), /Chưa đạt/);
  assert.equal(bal(db, user), 32, "duplicate/restart/lỗi không cộng đôi"); }
// 0+25 claimed 140 -> 25. 25.9 giữ nguyên.
{ const { db, user } = await seed(0, 25, [140], { member: { skins: [] }, state: { cosmetics: ["skin_ltk_nhu_nguyet"] } });
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 25);
  assert.ok(db.rows.get("guild_members/" + user.$id).skins.includes("skin_ltk_nhu_nguyet")); }
{ const { db, user } = await seed(0, 25.9, [4]);
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 25.9, "giữ phần lẻ"); }
// Claimed rỗng: state là gương, không hồi sinh mảnh đã tiêu.
{ const { db, user, stateKey } = await seed(2, 12, []);
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 2); assert.equal(entry(db, stateKey).evidence.rule, "mirror-no-claimed"); }
{ const { db, user } = await seed(0, 12, []);
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 0); }
// Migration bền qua đường lỗi/duplicate: action lạ throw vẫn ghi entry.
{ const { db, user, stateKey } = await seed(7, 25, [4]);
  await assert.rejects(() => seasonAction(db, user, { action: "khong_co" }, now), /không hợp lệ/);
  assert.equal(bal(db, user), 32); assert.ok(entry(db, stateKey), "entry bền qua throw");
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 32); }
// Hai sổ lệch: chỉ member có dấu -> không cộng, bù entry state.
{ const { db, user, stateKey } = await seed(32, 25, [4], { member: { seasonShardMig: { id: "mig:v1", amount: 25, at: 1 } } });
  await seasonAction(db, user, { action: "season_view" }, now);
  assert.equal(bal(db, user), 32); assert.equal(entry(db, stateKey).amount, 25); }
// Đồng thời: hai view song song chỉ cộng một lần (transaction tuần tự/409 retry).
{ const { db, user } = await seed(7, 25, [4]);
  await Promise.all([seasonAction(db, user, { action: "season_view" }, now),
                     seasonAction(db, user, { action: "season_view" }, now)]);
  assert.equal(bal(db, user), 32); }
// Claim mốc mảnh ghi entry, duplicate không sinh thêm; phần lẻ giữ khi claim.
{ const { db, user, stateKey } = await seed(25.9, 25.9, []);
  const st = db.rows.get(stateKey); st.xp = 400; db.rows.set(stateKey, st);
  const c = await seasonAction(db, user, { action: "season_claim", tier: 4 }, now);
  assert.equal(c.granted.shards, 5); assert.equal(bal(db, user), 30.9);
  const dup = await seasonAction(db, user, { action: "season_claim", tier: 4 }, now);
  assert.equal(dup.duplicate, true); assert.equal(bal(db, user), 30.9);
  assert.ok(db.rows.get(stateKey).shardLedger.entries["season:" + seasonId(now) + ":tier:4"]); }
console.log("PASS the22 chieu chi ledger: 7+25=32, 25.9, claimed rong, hai so/restart/duplicate/dong thoi");
