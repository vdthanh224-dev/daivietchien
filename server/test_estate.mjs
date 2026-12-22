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
const firstBuild = { ...build(), requestId: r.estate.villa.lastRequestId };
assert.equal(r.estate.villa.level, 0); assert.equal(r.estate.villa.job.finishAt, now + 2000);
assert.equal(r.estate.villa.job.cost, 5000); assert.equal(r.wallet.silver, -5000); assert.equal(r.availableSilver, 45000);
r = await run(firstBuild); assert.equal(r.wallet.silver, -5000, "Retry charged twice");
now += 1999;
r = await run({ action: "estate_view" }); assert.equal(r.estate.villa.level, 0);
await assert.rejects(run(build("field", 0, 0, "field_too_early")), /Biệt Viện Lv.1/);
now++;
r = await run({ action: "estate_view" }); assert.equal(r.estate.villa.level, 1); assert(!r.estate.villa.job);
r = await run(firstBuild); assert.equal(r.estate.villa.level, 1); assert.equal(r.wallet.silver, -5000, "Completed request charged again");
await assert.rejects(run(build("villa", 0, -1, "stale_level_0001")), /Cấp công trình/);
r = await run(build("villa", 1, -1, "upgrade_villa_02"));
assert.equal(r.estate.villa.job.cost, 10000); assert.equal(r.estate.villa.job.level, 2); assert.equal(r.availableSilver, 35000);
assert.equal(r.estate.villa.job.finishAt - now, 60000);
const fieldsStarted = now + 2000;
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
now += 60000;
r = await estateAction(db, structuredClone(user), { action: "estate_view" }, now);
assert.equal(r.estate.villa.level, 2); assert(r.estate.fields.every(field => field.level === 1 && !field.job));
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
assert.equal(r.estate.villa.job.finishAt - now, 300000);
now += 300000; await run({ action: "estate_view" });
await assert.rejects(run(build("villa", 3, -1, "no_silver_0004")), /Không đủ Bạc/);
const outsider = await estateAction(db, { $id: "another-owner", prefs: {} }, { action: "estate_view" }, now);
assert.equal(outsider.estate.villa.level, 0); assert.equal(outsider.availableSilver, 0);
const nullPrefs = await estateAction(db, { $id: "null-prefs", prefs: { workshop: "null", silver: 5000 } }, { action: "estate_view" }, now);
assert.equal(nullPrefs.availableSilver, 5000);
await assert.rejects(estateAction(db, { $id: "" }, { action: "estate_view" }, now), /không hợp lệ/);
await assert.rejects(run({ action: "estate_reset" }), /không hợp lệ/);
// Four fields keep 100 kg/hour on the fields until explicitly harvested.
const harvest = (fieldIndex = -1, requestId = "harvest_all_0001") => ({ action: "estate_harvest", fieldIndex, requestId });
const pid = await playerId(user.$id), estateId = "e" + pid.slice(1);
await campaignAction(db, user, { action: "campaign_join", side: "trinh" }, now);
rows.get("guilds/" + pid).foodKg = 17; // Existing warehouse stock survives this update.
const started = fieldsStarted;
now = started + 3600000;
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 17);
assert(r.estate.fields.every(field => field.riceAt === now && field.storedKg === 25));
assert(!("harvestReceipts" in r.estate), "Internal receipts leaked into the public estate");
writes = f.writes;
await Promise.all([run({ action: "estate_view" }), run({ action: "estate_view" })]);
assert.equal(f.writes, writes, "Idle reads rewrote unchanged fields");
for (const fieldIndex of [-2, 4, "0", .5, null]) await assert.rejects(run(harvest(fieldIndex)), /Thửa ruộng/);
for (const requestId of ["", "short", "has spaces", "x".repeat(65), 123]) await assert.rejects(run(harvest(-1, requestId)), /mã giao dịch/);
r = await run(harvest(0, "harvest_first_01"));
assert.equal(r.harvestedKg, 25); assert.deepEqual(r.harvestedFields, [0]); assert.equal(r.foodKg, 42);
assert.equal(r.estate.fields[0].storedKg, 0); assert.equal(r.estate.fields[1].storedKg, 25);
r = await run(harvest()); assert.equal(r.harvestedKg, 75); assert.equal(r.foodKg, 117);
assert.deepEqual(r.harvestedFields, [1, 2, 3]);
await assert.rejects(run(harvest(0, "empty_field_0001")), /Chưa có lúa/);
writes = f.writes;
r = await run(harvest()); assert.equal(r.harvestedKg, 0); assert.equal(r.foodKg, 117);
assert.equal(f.writes, writes, "A duplicate receipt rewrote or awarded rice");
now += 72000;
r = await run({ action: "estate_view" }); assert.equal(r.estate.fields[0].storedKg, 0);
now += 72000;
r = await run({ action: "estate_view" }); assert(r.estate.fields.every(field => field.storedKg === 1));
r = await run(harvest()); assert.equal(r.harvestedKg, 0); assert.equal(r.foodKg, 117);
assert.equal(r.estate.fields[0].storedKg, 1, "A delayed retry harvested newly produced rice");
now += 24 * 3600000;
r = await run({ action: "estate_view" }); assert(r.estate.fields.every(field => field.storedKg === 601), "Offline or fractional production was lost");
const concurrentHarvest = await Promise.allSettled([run(harvest(-1, "concurrent_all_1")), run(harvest(-1, "concurrent_all_2"))]);
assert.equal(concurrentHarvest.filter(v => v.status === "fulfilled").length, 1);
assert.equal(rows.get("guilds/" + pid).foodKg, 2521);
rows.get("guilds/" + pid).heroes = { 1: { hp: 1, maxHp: 4 } };
now += 3600000;
const healed = await campaignAction(db, user, { action: "campaign_heal", heroId: 1, amount: 1, requestId: "rice_healing_001" }, now, () => .99);
assert.equal(healed.player.foodKg, 2421, "Healing must only spend rice already in the warehouse");
assert.equal(healed.player.heroes[1].hp, 2);
r = await run({ action: "estate_view" }); assert.equal(r.foodKg, 2421); assert.equal(r.estate.fields[0].storedKg, 25);
// The entire harvest rolls back if the warehouse write fails after the estate write.
const beforeHarvest = structuredClone([...rows]);
const failingDb = { transaction: work => db.transaction(tx => {
  let puts = 0;
  return work({ ...tx, put: async (...args) => { if (++puts === 2) throw Error("warehouse unavailable"); return tx.put(...args); } });
}) };
await assert.rejects(estateAction(failingDb, user, harvest(-1, "atomic_harvest_1"), now), /warehouse unavailable/);
assert.deepEqual([...rows], beforeHarvest, "Failed harvest removed rice or stored its receipt");
r = await run(harvest(-1, "atomic_harvest_1")); assert.equal(r.harvestedKg, 100); assert.equal(r.foodKg, 2521);
// New fields accrue from actual completion, even if the first visit is much later.
const newUser = { $id: "offline-farmer", prefs: {} }, npid = await playerId(newUser.$id);
rows.set("guilds/e" + npid.slice(1), { villa: { level: 1 }, fields: [
  { level: 0, job: { level: 1, startedAt: now, finishAt: now + 2000, cost: 2500 } },
  { level: 0 }, { level: 0 }, { level: 0 }
] });
let farm = await estateAction(db, newUser, { action: "estate_view" }, now + 1999);
assert.equal(farm.foodKg, 0); assert.equal(farm.estate.fields[0].level, 0);
farm = await estateAction(db, newUser, { action: "estate_view" }, now + 2000 + 3600000);
assert.equal(farm.foodKg, 0); assert.equal(farm.estate.fields[0].level, 1); assert.equal(farm.estate.fields[0].storedKg, 25);
await campaignAction(db, newUser, { action: "campaign_join", side: "nguyen" }, now);
rows.get("guilds/" + npid).heroes = { 1: { hp: 1, maxHp: 4 } };
await assert.rejects(campaignAction(db, newUser, { action: "campaign_heal", heroId: 1, amount: 1, requestId: "unharvested_rice" }, now + 4 * 3600000), /Không đủ lương thảo/);
// Legacy fields start on first sync; unbuilt fields never produce.
rows.set("guilds/e" + npid.slice(1), { villa: { level: 1 }, fields: [{ level: 1 }, { level: 0 }, { level: 0 }, { level: 0 }] });
farm = await estateAction(db, newUser, { action: "estate_view" }, now);
assert.equal(farm.foodKg, 0); assert.equal(farm.estate.fields[0].riceAt, now);
const beforeRice = structuredClone([...rows]);
f.failWrite = true;
await assert.rejects(estateAction(db, newUser, { action: "estate_view" }, now + 3600000), /write unavailable/);
f.failWrite = false;
assert.deepEqual([...rows], beforeRice, "Failed rice settlement moved the clock or lost food");
const [farmA, farmB] = await Promise.all([
  estateAction(db, newUser, { action: "estate_view" }, now + 3600000),
  campaignAction(db, newUser, { action: "campaign_view" }, now + 3600000, () => .99)
]);
assert.equal(farmA.foodKg, 0); assert.equal(farmB.player.foodKg || 0, 0); assert.equal(farmA.estate.fields[0].storedKg, 25);
farm = await estateAction(db, newUser, harvest(0, "other_farmer_01"), now + 3600000);
assert.equal(farm.foodKg, 25);
assert.equal((await run({ action: "estate_view" })).estate.fields.length, 4);
assert.equal(rows.get("guilds/" + pid).foodKg, 2521, "Other account's rice leaked to this estate");
assert.equal(rows.get("guilds/" + estateId).fields.length, 4);
// All fifteen levels, exact deadlines, increasing costs and authoritative caps.
const builder = { $id: "max-level-farmer", prefs: { silver: 10000000 } };
const expectedSeconds = [2, 60, 300, 900, 1800, 3600, 7200, 14400, 28800, 43200, 64800, 86400, 172800, 259200, 432000];
let buildNow = 1000000, lastCost = 0;
for (let level = 1; level <= 15; level++) {
  const b = await estateAction(db, builder, build("villa", level - 1, -1, "villa_level_" + level), buildNow);
  assert.deepEqual(b.buildSeconds, expectedSeconds);
  assert.equal(b.estate.villa.job.finishAt - buildNow, expectedSeconds[level - 1] * 1000);
  assert.equal(b.estate.villa.job.cost, 5000 * level); assert(b.estate.villa.job.cost > lastCost);
  lastCost = b.estate.villa.job.cost;
  buildNow = b.estate.villa.job.finishAt;
  const completed = await estateAction(db, builder, { action: "estate_view" }, buildNow);
  assert.equal(completed.estate.villa.level, level);
  await estateAction(db, builder, build("villa", level - 1, -1, "villa_level_" + level), buildNow); // No duplicate spend after completion.
}
await assert.rejects(estateAction(db, builder, build("villa", 15, -1, "villa_over_cap"), buildNow), /tối đa Lv.15/);
for (let level = 1; level <= 15; level++) {
  const b = await estateAction(db, builder, build("field", level - 1, 0, "field_level_" + level), buildNow);
  assert.equal(b.estate.fields[0].job.cost, 2500 * level);
  assert.equal(b.estate.fields[0].job.finishAt - buildNow, expectedSeconds[level - 1] * 1000);
  buildNow = b.estate.fields[0].job.finishAt;
  const completed = await estateAction(db, builder, { action: "estate_view" }, buildNow);
  assert.equal(completed.estate.fields[0].level, level);
  const prior = completed.estate.fields[0].storedKg || 0;
  const afterHour = await estateAction(db, builder, { action: "estate_view" }, buildNow + 3600000);
  assert.equal(afterHour.estate.fields[0].storedKg - prior, 25 + (level - 1) * 3);
  buildNow += 3600000;
}
await assert.rejects(estateAction(db, builder, build("field", 15, 0, "field_over_cap"), buildNow), /tối đa Lv.15/);
// Upgrading preserves fractional crop and uses the old rate until the exact deadline.
const bp = await playerId(builder.$id), bid = "guilds/e" + bp.slice(1);
rows.set(bid, { villa: { level: 1 }, fields: [{ level: 1, riceAt: buildNow, storedKg: 7 }, { level: 0 }, { level: 0 }, { level: 0 }] });
await assert.rejects(estateAction(db, builder, build("field", 1, 0, "gated_field_lv2"), buildNow), /Biệt Viện Lv.2/);
rows.get(bid).villa.level = 2;
let upgraded = await estateAction(db, builder, build("field", 1, 0, "fraction_field2"), buildNow + 60000);
assert.equal(upgraded.estate.fields[0].job.finishAt, buildNow + 120000);
upgraded = await estateAction(db, builder, { action: "estate_view" }, buildNow + 120000);
assert.equal(upgraded.estate.fields[0].storedKg, 7); assert.equal(upgraded.estate.fields[0].riceRemainder75, 225000000);
upgraded = await estateAction(db, builder, { action: "estate_view" }, buildNow + 180000);
assert.equal(upgraded.estate.fields[0].storedKg, 8); assert.equal(upgraded.estate.fields[0].riceRemainder75, 81000000);
const offline = await estateAction(db, builder, { action: "estate_view" }, buildNow + 120000 + 3600000);
assert.equal(offline.estate.fields[0].storedKg, 35);
rows.set(bid, { villa: { level: 2 }, fields: [{ level: 1, riceAt: buildNow, storedKg: 7, job: { level: 2, startedAt: buildNow + 60000, finishAt: buildNow + 120000, cost: 5000 } }, { level: 0 }, { level: 0 }, { level: 0 }] });
const offlineUpgrade = await estateAction(db, builder, { action: "estate_view" }, buildNow + 120000 + 3600000);
assert.equal(offlineUpgrade.estate.fields[0].storedKg, 35, "Offline upgrade used the new rate before its deadline");
assert.equal(offlineUpgrade.estate.fields[0].riceRemainder75, 225000000);
console.log("PASS estate Lv.1–15 deadlines, prices, field rates, upgrade gates, partial/offline production, harvesting, receipts and atomic rollback");
