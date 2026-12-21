import assert from "node:assert/strict";
import { estateAction } from "./estate_store.js";
import { fixture } from "./test_campaign.mjs";
import { campaignAction, playerId } from "./campaign_store.js";

const f = fixture(), { db, rows } = f;
let now = 1000000;
const user = { $id: "estate-owner", name: "Chủ Dinh Thự", prefs: { silver: 50000, workshop: "{}" } };
const run = input => estateAction(db, user, input, now);
const build = (building = "villa", expectedLevel = 0, fieldIndex = -1, requestId = "build_villa_0001") => ({ action: "estate_build", building, expectedLevel, fieldIndex, requestId });
let r = await run({ action: "estate_view" });
assert.equal(r.estate.villa.level, 0); assert.equal(r.estate.fields.length, 4); assert.equal(r.availableSilver, 50000);
assert.equal(f.writes, 0, "Empty estate reads should not write to Appwrite");
await assert.rejects(run(build("field", 0, 0, "field_locked_01")), /Biệt Viện Lv.1/);
const simultaneous = await Promise.allSettled([run(build()), run(build("villa", 0, -1, "another_request_1"))]);
assert.equal(simultaneous.filter(v => v.status === "fulfilled").length, 1);
r = simultaneous.find(v => v.status === "fulfilled").value;
assert.equal(r.estate.villa.level, 0); assert.equal(r.estate.villa.job.finishAt, now + 2000);
assert.equal(r.estate.villa.job.cost, 5000); assert.equal(r.wallet.silver, -5000); assert.equal(r.availableSilver, 45000);
r = await run(build()); assert.equal(r.wallet.silver, -5000, "Retry charged twice");
now += 1999;
r = await run({ action: "estate_view" }); assert.equal(r.estate.villa.level, 0);
await assert.rejects(run(build("field", 0, 0, "field_too_early")), /Biệt Viện Lv.1/);
now++;
r = await run({ action: "estate_view" }); assert.equal(r.estate.villa.level, 1); assert(!r.estate.villa.job);
r = await run(build()); assert.equal(r.estate.villa.level, 1); assert.equal(r.wallet.silver, -5000, "Completed request charged again");
await assert.rejects(run(build("villa", 0, -1, "stale_level_0001")), /Cấp công trình/);
r = await run(build("villa", 1, -1, "upgrade_villa_02"));
assert.equal(r.estate.villa.job.cost, 10000); assert.equal(r.estate.villa.job.level, 2); assert.equal(r.availableSilver, 35000);
for (let i = 0; i < 4; i++) {
  r = await run(build("field", 0, i, "build_field_" + i));
  assert.equal(r.estate.fields[i].job.cost, 2500); assert.equal(r.estate.fields[i].job.finishAt, now + 2000);
}
assert.equal(r.availableSilver, 25000);
await assert.rejects(run(build("field", 0, 4, "fifth_field_000")), /Công trình/);
await assert.rejects(run(build("field", 0, -1, "invalid_field_0")), /Công trình/);
await assert.rejects(run(build("field", 0, "0", "string_field_00")), /Công trình/);
await assert.rejects(run(build("other", 0, 0, "other_build_000")), /Công trình/);
await assert.rejects(run({ ...build(), requestId: "" }), /mã giao dịch/);
// Deadlines persist on server; a later call with a new account object completes offline builds.
now += 2000;
r = await estateAction(db, structuredClone(user), { action: "estate_view" }, now);
assert.equal(r.estate.villa.level, 2); assert(r.estate.fields.every(field => field.level === 1 && !field.job));
await assert.rejects(run(build("field", 1, 0, "upgrade_field_1")), /đã được xây/);
let writes = f.writes;
await run({ action: "estate_view" }); assert.equal(f.writes, writes, "Idle estate reads wrote to Appwrite");
// The wallet delta remains correct before and after the client saves its applied wallet.
user.prefs = { silver: 25000, workshop: JSON.stringify({ guildWallet: r.wallet }) };
r = await run({ action: "estate_view" }); assert.equal(r.availableSilver, 25000);
const before = structuredClone([...rows]);
f.failWrite = true;
await assert.rejects(run(build("villa", 2, -1, "write_failure_3")), /write unavailable/);
f.failWrite = false; assert.deepEqual([...rows], before, "Failed construction consumed silver or changed buildings");
r = await run(build("villa", 2, -1, "upgrade_villa_03")); assert.equal(r.estate.villa.job.cost, 15000); assert.equal(r.availableSilver, 10000);
now += 2000; await run({ action: "estate_view" });
await assert.rejects(run(build("villa", 3, -1, "no_silver_0004")), /Không đủ Bạc/);
const outsider = await estateAction(db, { $id: "another-owner", prefs: {} }, { action: "estate_view" }, now);
assert.equal(outsider.estate.villa.level, 0); assert.equal(outsider.availableSilver, 0);
const nullPrefs = await estateAction(db, { $id: "null-prefs", prefs: { workshop: "null", silver: 5000 } }, { action: "estate_view" }, now);
assert.equal(nullPrefs.availableSilver, 5000);
await assert.rejects(estateAction(db, { $id: "" }, { action: "estate_view" }, now), /không hợp lệ/);
await assert.rejects(run({ action: "estate_reset" }), /không hợp lệ/);
// Four fields produce 100 kg/hour, including offline time and fractional intervals.
const started = now - 2000;
now = started + 3600000;
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 100);
assert(r.estate.fields.every(field => field.riceAt === now));
writes = f.writes;
await Promise.all([run({ action: "estate_view" }), run({ action: "estate_view" })]);
assert.equal(f.writes, writes, "Repeated/concurrent reads duplicated rice or rewrote unchanged fields");
now += 72000;
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 100);
now += 72000;
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 104, "Frequent views lost partial production");
now += 24 * 3600000;
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 2504, "Offline production was lost");
const pid = await playerId(user.$id), estateId = "e" + pid.slice(1);
const player = rows.get("guilds/" + pid);
player.heroes = { 1: { hp: 1, maxHp: 4 } };
now += 3600000;
const healed = await campaignAction(db, user, { action: "campaign_heal", heroId: 1, amount: 1, requestId: "rice_healing_001" }, now, () => .99);
assert.equal(healed.player.foodKg, 2504, "Healing did not accrue rice before spending 100 kg");
assert.equal(healed.player.heroes[1].hp, 2);
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 2504, "Campaign and estate awarded the same rice twice");
// New fields accrue from actual completion, even if the first visit is much later.
const newUser = { $id: "offline-farmer", prefs: {} }, npid = await playerId(newUser.$id);
rows.set("guilds/e" + npid.slice(1), { villa: { level: 1 }, fields: [
  { level: 0, job: { level: 1, startedAt: now, finishAt: now + 2000, cost: 2500 } },
  { level: 0 }, { level: 0 }, { level: 0 }
] });
let farm = await estateAction(db, newUser, { action: "estate_view" }, now + 1999);
assert.equal(farm.foodKg, 0); assert.equal(farm.estate.fields[0].level, 0);
farm = await estateAction(db, newUser, { action: "estate_view" }, now + 2000 + 3600000);
assert.equal(farm.foodKg, 25); assert.equal(farm.estate.fields[0].level, 1);
// Legacy fields start on first sync; unbuilt fields never produce.
rows.set("guilds/e" + npid.slice(1), { villa: { level: 1 }, fields: [{ level: 1 }, { level: 0 }, { level: 0 }, { level: 0 }] });
farm = await estateAction(db, newUser, { action: "estate_view" }, now);
assert.equal(farm.foodKg, 25); assert.equal(farm.estate.fields[0].riceAt, now);
const beforeRice = structuredClone([...rows]);
f.failWrite = true;
await assert.rejects(estateAction(db, newUser, { action: "estate_view" }, now + 3600000), /write unavailable/);
f.failWrite = false;
assert.deepEqual([...rows], beforeRice, "Failed rice settlement moved the clock or lost food");
const [farmA, farmB] = await Promise.all([
  estateAction(db, newUser, { action: "estate_view" }, now + 3600000),
  campaignAction(db, newUser, { action: "campaign_view" }, now + 3600000, () => .99)
]);
assert.equal(farmA.foodKg, 50); assert.equal(farmB.player.foodKg, 50);
assert.equal((await run({ action: "estate_view" })).estate.fields.length, 4);
assert.equal(rows.get("guilds/" + pid).foodKg, 2504, "Other account's rice leaked to this estate");
assert.equal(rows.get("guilds/" + estateId).fields.length, 4);
console.log("PASS estate builds, prices, rice/hour, offline completion, fractional carry, campaign healing, concurrency and atomic rollback");
