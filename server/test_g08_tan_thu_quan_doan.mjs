// G08 test: router/settle/guildMeta/directory tan thu + Quan Doan.
// Chay: node server/test_g08_tan_thu_quan_doan.mjs (trong repo server).
import assert from "node:assert/strict";
import { newbie7Action, newbie7ServerEvent, guildQualifies } from "./newbie7_store.js";
import { guildMetaForMember, guildDirectoryCandidate, guildAction } from "./guild_store.js";
import { classifyGuild, THRESHOLDS } from "./guild_directory.js";

const DAY = 86400000;
const day1 = Date.parse("2026-12-30T03:00:00Z");
const day5 = day1 + 4 * DAY;
let n = 0; const ok = (name) => { n++; console.log("PASS", name); };
const mkDb = (rows) => ({
  get: async (c, id) => rows.get(c + "/" + id) || null,
  transaction: async (fn) => fn({
    get: async (c, id) => rows.get(c + "/" + id) || null,
    put: async (c, id, v) => rows.set(c + "/" + id, structuredClone(v)) }),
});
const user = (id, extra = {}) => ({ $id: id, $createdAt: new Date(day1).toISOString(), prefs: {}, ...extra });

// 1 Router client: event bi chan, view khong nhan guildMeta/online gia.
{
  const rows = new Map([["guild_members/atk", { accountCreatedAt: day1 }]]);
  const db = mkDb(rows);
  await assert.rejects(() => newbie7Action(db, user("atk"),
    { action: "newbie7_event", kind: "match", source: "settle" }, day1, {}), /allowlist/);
  const v = await newbie7Action(db, user("atk"),
    { action: "newbie7_view", guildMeta: { memberCount: 99, activeOthers7d: 99, joinedAt: day1 - 9 * DAY },
      onlineMinutesServer: 999, source: "settle" }, day1, {});
  assert.equal(v.newbie7.progress.onlineMinutes || 0, 0);
  assert.equal(rows.get("guild_members/atk").guildMeta, undefined);
  ok("router allowlist view/claim, client gia source/guildMeta/online bi bo");
}
// 2 Settle noi bo: cong tran, duplicate khong doi, opponent rong khong tinh.
{
  const rows = new Map([["guild_members/u1", { accountCreatedAt: day1 }]]);
  const db = mkDb(rows);
  const opts = { source: "settle", ownedHeroIds: ["101", "102"] };
  let v = await newbie7ServerEvent(db, user("u1"),
    { eventId: "m1", kind: "match", mode: "2v2", heroId: "101", opponentIds: ["oppA", "oppB"] }, day1, opts);
  assert.equal(v.newbie7.progress.matches, 1);
  v = await newbie7ServerEvent(db, user("u1"),
    { eventId: "m1", kind: "match", mode: "2v2", heroId: "101", opponentIds: ["oppA", "oppB"] }, day1, opts);
  assert.equal(v.duplicate, true); assert.equal(v.newbie7.progress.matches, 1);
  v = await newbie7ServerEvent(db, user("u1"),
    { eventId: "m2", kind: "match", mode: "2v2", heroId: "101", opponentIds: [] }, day1, opts);
  assert.equal(v.newbie7.progress.matches, 1);
  await assert.rejects(() => newbie7ServerEvent(db, user("u1"),
    { eventId: "m3", kind: "match", mode: "2v2", opponentIds: ["oppA"] }, day1, { source: "client" }), /allowlist/);
  ok("settle source=settle cong 1, duplicate/opponent rong/source gia fail-closed");
}
// 3 guildMeta tu so doan that: song du D2+tenure qua; ma khong cap; tenure ngan fail.
{
  const living = { name: "Doan Song", tag: "SONG", leader: "lead", deputies: [],
    members: ["u5", "a", "b", "c"], level: 3, migratedV2: true, welcomeNewcomers: true,
    memberActive: { u5: day5 - 3600000, a: day5 - DAY, b: day5 - 2 * DAY, c: day5 - 20 * DAY } };
  const ghost = { name: "Doan Ma", tag: "MAAA", leader: "x", members: ["u9"], level: 1,
    migratedV2: true, memberActive: { u9: day5 - 60 * DAY } };
  const rows = new Map([
    ["guild_members/u5", { accountCreatedAt: day1, guild: "g_SONG", joinedAt: day1 }],
    ["guild_members/u9", { accountCreatedAt: day1, guild: "g_MAAA", joinedAt: day1 }],
    ["guilds/g_SONG", living], ["guilds/g_MAAA", ghost]]);
  const db = mkDb(rows);
  const meta = await guildMetaForMember(db, "u5", day5);
  assert.equal(meta.memberCount, 4); assert.equal(meta.activeOthers7d, 2);
  assert.equal(guildQualifies({ guild: "g_SONG", guildMeta: meta }, day5), true);
  assert.equal(guildQualifies({ guild: "g_SONG",
    guildMeta: { ...meta, joinedAt: day5 - 3600000 } }, day5), false);
  assert.equal(await guildMetaForMember(db, "u9", day5), null);
  const cand = guildDirectoryCandidate("g_SONG", living, day5);
  assert.equal(classifyGuild(cand, day5).lifeStatus, "living");
  assert.equal(classifyGuild(guildDirectoryCandidate("g_MAAA", ghost, day5), day5).lifeStatus, "ghost");
  assert.equal(THRESHOLDS.ghostAfterDays, 30);
  assert.equal(THRESHOLDS.welcomeMinActiveReal7d, 2);
  ok("guildMeta so that D2+tenure24h qua, doan ma null, nguong DD225 dong bang");
}
// 4 Dong/Bac bat ky chuong + alt ngay5 (3 tran 2v2 + Quan Lenh tu ngay5).
{
  const rows = new Map([["guild_members/u5", { accountCreatedAt: day1,
    chronicleProgress: { "5": "bronze", "7": "silver" },
    receipts: { "dailyquest:2027-01-03:q1": 1 } }]]);
  const db = mkDb(rows);
  for (let i = 1; i <= 3; i++)
    await newbie7ServerEvent(db, user("u5"),
      { eventId: "a" + i, kind: "match", mode: "2v2", heroId: "101", opponentIds: ["o" + i] },
      day5, { source: "settle", ownedHeroIds: ["101"] });
  const v = await newbie7Action(db, user("u5"), { action: "newbie7_view" }, day5, {});
  assert.ok((v.newbie7.progress.chronicleBronze || 0) >= 1);
  assert.ok((v.newbie7.progress.chronicleSilver || 0) >= 1);
  assert.equal(v.newbie7.days[4].ready, true);
  assert.ok(v.newbie7.days[4].alt.includes("3 trận 2v2"));
  ok("Dong/Bac bat ky chuong + duong thay the ngay5 ready, alt text server cap");
}
// 5 Prefs legacy gia khong thanh tien do/online.
{
  const rows = new Map([["guild_members/u6", { accountCreatedAt: day1 }]]);
  const v = await newbie7Action(mkDb(rows),
    user("u6", { prefs: { newbie7: [15, 999], onlineMinutes: 999, onlineClaimedMinutes: [60] } }),
    { action: "newbie7_view" }, day1, {});
  assert.equal(v.newbie7.progress.onlineMinutes || 0, 0);
  ok("prefs legacy gia khong thanh tien do/online");
}
// 6 Co don tan thu tu nguyen: chi truong bat/tat duoc.
{
  const rows = new Map([
    ["guild_members/lead", { name: "Lead", guild: "g_SONG", role: "LEADER", joinedAt: day1, contrib: {} }],
    ["guild_members/mem", { name: "Mem", guild: "g_SONG", role: "MEMBER", joinedAt: day1, contrib: {} }],
    ["guilds/g_SONG", { name: "Doan Song", tag: "SONG", leader: "lead", deputies: [],
      members: ["lead", "mem"], level: 1, fund: 500, migratedV2: true, log: [],
      memberActive: { lead: day5, mem: day5 } }]]);
  const db = mkDb(rows);
  await guildAction(db, user("lead"), { action: "guild_welcome", enabled: true }, null, day5);
  assert.equal(rows.get("guilds/g_SONG").welcomeNewcomers, true);
  await assert.rejects(() => guildAction(db, user("mem"),
    { action: "guild_welcome", enabled: false }, null, day5), /trưởng/);
  ok("guild_welcome chi truong doi co don tan thu tu nguyen");
}
console.log(`PASS ${n}/${n} G08 tan thu/Quan Doan`);
