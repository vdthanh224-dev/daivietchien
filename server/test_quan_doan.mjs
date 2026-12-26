import assert from "node:assert/strict";
import { guildAction, guildBossSettle, recordGuildTaskEvent, GUILD_ECONOMY, guildCapacity } from "./guild_store.js";

// DB giả tuần tự hóa transaction như test_guilds (Appwrite thật retry 409).
function makeDb() {
  const records = new Map(); let queue = Promise.resolve();
  const db = { records, transaction(work) { const next = queue.then(async () => {
    const staged = new Map([...records].map(([k, v]) => [k, structuredClone(v)]));
    const out = await work({ get: async (c, id) => structuredClone(staged.get(c + "/" + id) || null),
      put: async (c, id, v) => staged.set(c + "/" + id, structuredClone(v)),
      remove: async (c, id) => staged.delete(c + "/" + id) });
    records.clear(); for (const [k, v] of staged) records.set(k, v); return out;
  }); queue = next.catch(() => {}); return next; } };
  return db;
}
const db = makeDb();
let now = Date.parse("2026-12-26T10:00:00+07:00");
const mk = (id, silver = 100000, gold = 1000) => ({ $id: id, name: "Người " + id, prefs: { silver, gold, heroShards: "{}", workshop: "{}" } });
const leader = mk("leader"), deputy = mk("deputy"), member = mk("member");
const run = (u, input, time = now) => guildAction(db, u, input, null, time);

let out = await run(leader, { action: "create", name: "Đông Sơn", tag: "DSON" });
assert.equal(out.guild.level, 1); assert.equal(out.guild.capacity, 10); assert.equal(out.guild.fund, 500);
await run(deputy, { action: "join", guild: "g_DSON" });
await run(member, { action: "join", guild: "g_DSON" });

// Phó: thành viên thường không triệu hồi/nâng cấp được; bổ nhiệm phó rồi triệu hồi được.
await assert.rejects(run(member, { action: "guild_boss_summon", tier: 1 }), /trưởng\/phó/);
await assert.rejects(run(member, { action: "guild_upgrade" }), /chỉ Quân đoàn trưởng/i);
await assert.rejects(run(deputy, { action: "guild_deputy_set", uid: "member", deputy: true }), /chỉ Quân đoàn trưởng/i);
out = await run(leader, { action: "guild_deputy_set", uid: "deputy", deputy: true });
assert.equal(out.members.find(x => x.id === "deputy").role, "DEPUTY");
// Trần phó Lv1 = 1
await assert.rejects(run(leader, { action: "guild_deputy_set", uid: "member", deputy: true }), /tối đa 1 phó/);

// Nộp Bạc: trừ ví nguyên tử, 1 mức/ngày, gửi đôi cùng requestId không trừ hai lần.
out = await run(leader, { action: "guild_donate_silver", tier: 600, requestId: "donate-1" });
assert.equal(out.contrib, 90); assert.equal(out.guild.fund, 540);
assert.equal(out.wallet.availableSilver, 100000 - 600);
out = await run(leader, { action: "guild_donate_silver", tier: 600, requestId: "donate-1" });
assert.equal(out.duplicate, true); assert.equal(out.wallet.availableSilver, 100000 - 600);
await assert.rejects(run(leader, { action: "guild_donate_silver", tier: 100 }), /đã nộp/);
await assert.rejects(run(member, { action: "guild_donate_silver", tier: 999 }), /không hợp lệ/);
// Sửa prefs sau seed không tăng số khả dụng.
const poor = mk("poor", 50, 0); await run(poor, { action: "join", guild: "g_DSON" });
poor.prefs.silver = 999999999;
await assert.rejects(run(poor, { action: "guild_donate_silver", tier: 100 }), /Không đủ Bạc/);
await run(poor, { action: "leave" });

// Nhiệm vụ: chỉ done từ sự kiện server; nhận tối đa 4/ngày.
await assert.rejects(run(member, { action: "guild_task_claim", taskId: "play_match" }), /chưa hoàn thành/);
await guildAction(db, member, { action: "match" }, { matchId: "m1", finishedAt: now, won: true, bossPoints: 0 }, now);
out = await run(member, { action: "guild_task_claim", taskId: "play_match" });
assert.equal(out.contrib, 15);
out = await run(member, { action: "guild_task_claim", taskId: "win_match" });
assert.equal(out.contrib, 30); assert.equal(out.guild.fund, 560);
await assert.rejects(run(member, { action: "guild_task_claim", taskId: "win_match" }), /đã nhận/);

// Boss: phó triệu hồi, race hai người cùng triệu hồi chỉ một boss/trừ quỹ một lần.
const [r1, r2] = await Promise.allSettled([
  run(deputy, { action: "guild_boss_summon", tier: 1, requestId: "summon-a" }),
  run(leader, { action: "guild_boss_summon", tier: 1, requestId: "summon-b" })]);
assert.equal([r1, r2].filter(r => r.status === "fulfilled").length, 1);
out = await run(leader, { action: "view" });
assert.equal(out.boss.state, "alive"); assert.equal(out.boss.hp, 108);
assert.equal(out.guild.fund, 560 - 500);
await assert.rejects(run(leader, { action: "guild_boss_summon", tier: 2 }), /Lv2|đang sống/);

// Lượt: 3 free, mua 500B/15KC/30KC, lượt mua thứ 4 chặn; mua khi còn free chặn.
await assert.rejects(run(member, { action: "guild_boss_buy_turn" }), /Còn lượt miễn phí/);
const attempts = [];
for (let i = 0; i < 3; i++) { const s = await run(member, { action: "guild_boss_start" }); attempts.push(s.attemptId); }
await assert.rejects(run(member, { action: "guild_boss_start" }), /Hết lượt/);
out = await run(member, { action: "guild_boss_buy_turn" }); assert.equal(out.wallet.availableSilver, 100000 - 500);
out = await run(member, { action: "guild_boss_buy_turn" }); assert.equal(out.wallet.availableGold, 1000 - 15);
out = await run(member, { action: "guild_boss_buy_turn" }); assert.equal(out.wallet.availableGold, 1000 - 45);
await assert.rejects(run(member, { action: "guild_boss_buy_turn" }), /đủ 3 lượt/);
for (let i = 0; i < 3; i++) { const s = await run(member, { action: "guild_boss_start" }); attempts.push(s.attemptId); }
await assert.rejects(run(member, { action: "guild_boss_start" }), /Hết lượt/);

// Chốt sát thương nội bộ: trần CHCN/lượt 30, idempotent attempt, vượt máu không in điểm.
let settle = await guildBossSettle(db, { uid: "member", attemptId: attempts[0], damage: 7, matchId: "b1" }, now);
assert.equal(settle.damage, 7); assert.equal(settle.contribGain, 21); assert.equal(settle.bossHp, 101);
settle = await guildBossSettle(db, { uid: "member", attemptId: attempts[0], damage: 999, matchId: "b1" }, now);
assert.equal(settle.duplicate, true); assert.equal(settle.bossHp, 101);
await assert.rejects(guildBossSettle(db, { uid: "leader", attemptId: attempts[1], damage: 5 }, now), /không hợp lệ/);
// Diệt boss: quỹ +800 (> chi 500), triệu hồi lại được ngay.
let killSettle = null;
for (let i = 1; i < attempts.length; i++) {
  settle = await guildBossSettle(db, { uid: "member", attemptId: attempts[i], damage: 30, matchId: "b" + i }, now);
  if (settle.killed) killSettle = settle;
}
assert.ok(killSettle, "boss chết trong các lượt"); assert.equal(killSettle.fundGain, 800);
out = await run(leader, { action: "view" });
assert.equal(out.boss.state, "dead"); assert.equal(out.guild.fund, 60 + 800);
out = await run(deputy, { action: "guild_boss_summon", tier: 1 });
assert.equal(out.boss.state, "alive"); assert.equal(out.guild.fund, 360);

// Hủy boss: trước 48h chặn; sau 48h trưởng hủy, cooldown 24h chặn triệu hồi.
await assert.rejects(run(leader, { action: "guild_boss_cancel" }), /48 giờ/);
now += 49 * 3600000;
out = await run(leader, { action: "guild_boss_cancel" });
assert.equal(out.boss.state, "cooldown");
await assert.rejects(run(deputy, { action: "guild_boss_summon", tier: 1 }), /chờ/);
now += 25 * 3600000;

// Shop: trừ CHCN, giới hạn tuần theo tài khoản, Lv mở khóa, choice validate.
out = await run(member, { action: "view" });
const contribBefore = out.contrib;
assert.ok(contribBefore >= 120, "member đủ CHCN mua vật liệu: " + contribBefore);
out = await run(member, { action: "guild_shop_buy", itemId: "material_common", choice: "dong_do" });
assert.equal(out.contrib, contribBefore - 120); assert.equal(out.wallet.materials.dong_do, 5);
await assert.rejects(run(member, { action: "guild_shop_buy", itemId: "material_common", choice: "ngoc_ty" }), /chọn loại/);
await assert.rejects(run(member, { action: "guild_shop_buy", itemId: "hero_ticket" }), /Lv2/);
await assert.rejects(run(member, { action: "guild_shop_buy", itemId: "skin_ticket" }), /Lv3/);

// Nâng cấp: chỉ trưởng, quỹ đủ đúng chi phí trừ về phần dư, sức chứa +5.
const g = db.records.get("guilds/g_DSON"); g.fund = 4200; db.records.set("guilds/g_DSON", g);
await assert.rejects(run(deputy, { action: "guild_upgrade" }), /chỉ Quân đoàn trưởng/i);
out = await run(leader, { action: "guild_upgrade" });
assert.equal(out.guild.level, 2); assert.equal(out.guild.capacity, 15); assert.equal(out.guild.fund, 0);

// Rời đoàn đóng băng CHCN; sang đoàn khác bắt đầu 0; quay lại tiêu tiếp.
const frozen = (await run(member, { action: "view" })).contrib;
await run(member, { action: "leave" });
await run(member, { action: "create", name: "Đoàn Hai", tag: "HAI" });
out = await run(member, { action: "view" }); assert.equal(out.contrib, 0);
await run(member, { action: "leave" });
out = await run(member, { action: "join", guild: "g_DSON" });
assert.equal(out.contrib, frozen);

// Gia nhập ghế cuối đồng thời: chỉ một người vào.
const g2 = db.records.get("guilds/g_DSON");
g2.members = [...g2.members, ...Array(11).fill("x")]; // 3 + 11 = 14/15
db.records.set("guilds/g_DSON", g2);
const [j1, j2] = await Promise.allSettled([
  run(mk("joiner1"), { action: "join", guild: "g_DSON" }),
  run(mk("joiner2"), { action: "join", guild: "g_DSON" })]);
assert.equal([j1, j2].filter(r => r.status === "fulfilled").length, 1);
assert.equal(db.records.get("guilds/g_DSON").members.length, 15);

// Migration đoàn cũ: 23 người -> Lv4 (25 chứa), quỹ 500, điểm tuần cũ đổi trần 2000.
const db2 = makeDb();
db2.records.set("guilds/g_OLD", { name: "Cũ", tag: "OLD", leader: "old1", week: 1, points: 9000,
  members: Array.from({ length: 23 }, (_, i) => "old" + (i + 1)), banner: "dong_son", createdAt: now });
db2.records.set("guild_members/old1", { name: "Cũ 1", guild: "g_OLD", role: "LEADER", week: 1, points: 5000,
  bossPoints: 0, day: -1, asked: 0, received: 0, claimed: [], silver: 0, shards: {} });
out = await guildAction(db2, mk("old1"), { action: "view" }, null, now);
assert.equal(out.guild.level, 4); assert.equal(out.guild.capacity, 25); assert.equal(out.guild.fund, 500);
assert.equal(out.contrib, 2000);
// Đoàn cũ vượt trần: 30 người Lv5 chứa 30; giả lập 31 người giữ nguyên, join bị khóa.
const old = db2.records.get("guilds/g_OLD"); old.members.push(...Array(8).fill("y")); old.level = 5;
db2.records.set("guilds/g_OLD", old);
await assert.rejects(guildAction(db2, mk("newbie"), { action: "join", guild: "g_OLD" }, null, now), /đã đầy/);

// Mô phỏng kinh tế Hộ Bộ: chăm chỉ = nộp 600 + 4 nhiệm vụ + 3 lượt boss sát thương 7.
// CHQĐ/người/ngày = 40 + 40 + lãi boss/lượt; boss1 lãi ròng 300/18 lượt.
function simulate(members, days, startFund, bossTier) {
  const t = GUILD_ECONOMY.bossTiers[bossTier - 1];
  const bossNetPerTurn = (t.rewardFund - t.cost) / (t.hp / 6); // sát thương trung vị 6/lượt
  return startFund + days * members * (40 + 40 + 3 * bossNetPerTurn);
}
assert.ok(simulate(10, 2, 500, 1) < 4200, "2 ngày chưa đủ Lv2");
assert.ok(simulate(10, 3, 500, 1) >= 4200, "ngày 3 đủ Lv2: " + simulate(10, 3, 500, 1));
assert.ok(simulate(15, 6, 0, 2) < 13500 && simulate(15, 7, 0, 2) >= 13500, "Lv2->3 khoảng 7 ngày");
assert.ok(simulate(20, 14, 0, 3) < 40000 && simulate(20, 15, 0, 3) >= 39000 && simulate(20, 16, 0, 3) >= 40000, "Lv3->4 khoảng 15 ngày (39750/40000 cuối ngày 15, đủ đầu ngày 16)");
// Farm tối đa (mua đủ 3 lượt) không vỡ nhịp: lãi/lượt mọi bậc gần bằng nhau.
for (const t of GUILD_ECONOMY.bossTiers) {
  const turnsToKill = t.hp / 6;
  const netPerTurn = (t.rewardFund - t.cost) / turnsToKill;
  assert.ok(netPerTurn > 15 && netPerTurn < 18, "lãi/lượt bậc " + t.tier + " = " + netPerTurn);
}
assert.equal(guildCapacity(10), 55);

// API bổ cho Hình Bộ: identity, thông báo, reset, ước nâng, picker
leader.prefs.avatar = "hero_47"; leader.prefs.title = "Vương"; leader.prefs.wings = "canh_vang"; leader.prefs.level = 12;
out = await run(leader, { action: "guild_announce", text: "Tối nay đánh boss bậc 1" });
assert.equal(out.guild.announcement.text, "Tối nay đánh boss bậc 1");
const me = out.members.find(x => x.id === "leader");
assert.equal(me.avatar, "hero_47"); assert.equal(me.title, "Vương"); assert.equal(me.wings, "canh_vang"); assert.equal(me.level, 12);
assert.ok(out.nextResetAt > now && out.secondsToReset > 0);
assert.ok(out.guild.upgradeEstimate.daysToUpgrade >= 0 && out.guild.upgradeEstimate.formula.includes("130"));
assert.deepEqual(out.shop.find(x => x.id === "hero_shards").heroChoiceRange, { min: 1, max: 100 });
assert.ok(out.wallet.availableSilver >= 0 && out.wallet.availableGold >= 0);
await assert.rejects(run(member, { action: "guild_announce", text: "giả" }), /trưởng\/phó/);

console.log("PASS quan-doan: phó/quyền, nộp Bạc idempotent+ví khóa prefs, nhiệm vụ server, boss race/lượt/mua/chốt/diệt/triệu hồi lại/hủy-cooldown, shop, nâng cấp, đóng băng CHCN, ghế cuối, migration, mô phỏng 3/7/15");
