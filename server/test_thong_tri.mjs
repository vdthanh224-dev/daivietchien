import assert from "node:assert/strict";
import { milestoneTotalCost, milestoneShardCost, milestoneRiceCost, attrSkillCostFor,
  attrSkillRiceCostFor, attrShardDrops, migrateAttrCurve, attrMilestoneEffects,
  attrTrainingView } from "./campaign_rules.js";
import { fixture, user } from "./test_campaign.mjs";
import { campaignAction, playerId } from "./campaign_store.js";

// Tổng mốc Hộ Bộ
assert.deepEqual(milestoneTotalCost(5), { shards: 60, rice: 1000 });
assert.deepEqual(milestoneTotalCost(12), { shards: 221, rice: 4500 });
assert.deepEqual(milestoneTotalCost(25), { shards: 608, rice: 17500 });
assert.deepEqual(milestoneTotalCost(50), { shards: 1627, rice: 62950 });
assert.equal(milestoneShardCost(1), 8); assert.equal(milestoneShardCost(26), 35);
assert.equal(milestoneShardCost(50), 47); assert.equal(milestoneRiceCost(50), 2000);
// Võ/Chính giá cũ không đổi
assert.equal(attrSkillCostFor("force", 0), 5);
assert.equal(attrSkillRiceCostFor("politics", 10), 1700);
assert.equal(attrSkillCostFor("command", 4), 16);
assert.equal(attrSkillRiceCostFor("intellect", 4), 300);

// Rơi mảnh: Thống thua hồi máu; cắt thừa Võ->Chính, focus không bị cắt
assert.deepEqual(attrShardDrops({ won: false, stats: { healingDone: 2 } }), { command: 1 });
assert.deepEqual(attrShardDrops({ won: false, stats: { healingDone: 5, scrollsPlayed: 2 }, focus: "command" }), { command: 1 });
assert.deepEqual(attrShardDrops({ won: false, stats: { scrollsPlayed: 1 } }), { intellect: 1 });
// Thắng rơi 5 loại: force2+intellect+command+politics -> cắt force, politics; giữ đích command
assert.deepEqual(attrShardDrops({ won: true, defending: true, focus: "command",
  stats: { kills: 1, scrollsPlayed: 2, healingDone: 2 } }), { intellect: 1, command: 1, politics: 1 });
// Focus là Võ: Võ 2 không bị cắt, cắt Chính rồi Trí
assert.deepEqual(attrShardDrops({ won: true, defending: true, focus: "force",
  stats: { kills: 1, scrollsPlayed: 2, healingDone: 2 } }), { force: 2, command: 1 });

// Hiệu quả mốc
assert.equal(attrMilestoneEffects({ attrSkills: { command: 4 } }).command.bonusHp, 0);
assert.equal(attrMilestoneEffects({ attrSkills: { command: 5 } }).command.bonusHp, 1);
assert.equal(attrMilestoneEffects({ attrSkills: { command: 25 } }).command.bonusHp, 3);
assert.equal(attrMilestoneEffects({ attrSkills: { command: 60 } }).command.bonusHp, 3);
assert.deepEqual(attrMilestoneEffects({ attrSkills: { intellect: 12 } }).intellect,
  { level: 12, npcOnly: true, bonusFirstTurnDraw: 1, bonusDrawPerTurnNpc: 0, bonusStartingCards: 1, prestige: false });
assert.equal(attrMilestoneEffects({ attrSkills: { intellect: 50 } }).intellect.bonusDrawPerTurnNpc, 2);

// Chuyển đổi người cũ: Lv5 hoàn 115, Lv10 hoàn 555, Lv12 hoàn 600 + 4580kg; một lần
for (const [level, shards, rice] of [[5, 115, 0], [10, 555, 0], [12, 600, 4580]]) {
  const p = { attrSkills: { command: level, intellect: 0 }, attrShards: { command: 7 }, foodKg: 100 };
  const refunds = migrateAttrCurve(p, 1000);
  assert.equal(refunds.command.shards, shards, "Lv" + level);
  assert.equal(refunds.command.rice, rice, "Lv" + level);
  assert.equal(p.attrShards.command, 7 + shards);
  assert.equal(p.foodKg, 100 + rice);
  assert.equal(migrateAttrCurve(p, 2000), null, "chỉ chạy một lần");
  assert.equal(p.attrShards.command, 7 + shards);
}

// API hiển thị
let now = Date.parse("2026-12-26T10:00:00+07:00");
const view = attrTrainingView({ attrSkills: { command: 3 }, attrShards: { command: 20 } }, now);
assert.equal(view.attrs.command.nextMilestone, 5);
assert.equal(view.attrs.command.toMilestone.shardsNeeded, 30); // Lv4 14 + Lv5 16
assert.equal(view.attrs.command.toMilestone.shardsShort, 10);
assert.equal(view.attrs.command.nextCost, 14);

// Tích hợp action: focus 1 lần/ngày, convert 2:1 trần 4, upgrade giá mới idempotent
const f = fixture(), { db, rows } = f;
const run = (uid, input, time = now) => campaignAction(db, user(uid), input, time, () => .99);
const pid = await playerId("tt"), person = () => rows.get("guilds/" + pid);
await run("tt", { action: "campaign_join", side: "trinh" });
let r = await run("tt", { action: "campaign_attr_focus", attr: "command" });
assert.equal(r.attrTraining.focus.key, "command");
await assert.rejects(run("tt", { action: "campaign_attr_focus", attr: "intellect" }), /đã đổi định hướng/);
now += 86400000;
r = await run("tt", { action: "campaign_attr_focus", attr: "intellect" });
assert.equal(r.attrTraining.focus.key, "intellect");
// Đổi sang đích 2:1 tối đa nhận 4/ngày; gửi đôi requestId không trừ hai lần
person().attrShards.force = 100;
for (let i = 0; i < 4; i++) r = await run("tt", { action: "campaign_attr_convert", from: "force", to: "intellect", requestId: "cv" + i });
assert.equal(person().attrShards.intellect, 4);
assert.equal(person().attrShards.force, 92);
r = await run("tt", { action: "campaign_attr_convert", from: "force", to: "intellect", requestId: "cv3" });
assert.equal(person().attrShards.force, 92, "gửi đôi không trừ lại");
await assert.rejects(run("tt", { action: "campaign_attr_convert", from: "force", to: "intellect", requestId: "cv9" }), /đủ 4 mảnh/);
// Đổi sang không đích 3:1
r = await run("tt", { action: "campaign_attr_convert", from: "force", to: "command" });
assert.equal(person().attrShards.command, 1);
// Nâng Trí Lv0->1 giá mới 8 mảnh + 100 lúa; gửi đôi không nâng hai cấp
person().attrShards.intellect = 20; person().foodKg = 5000;
r = await run("tt", { action: "campaign_attr_upgrade", attr: "intellect", requestId: "up1" });
assert.equal(r.player.attrSkills.intellect, 1);
assert.equal(person().attrShards.intellect, 12);
r = await run("tt", { action: "campaign_attr_upgrade", attr: "intellect", requestId: "up1" });
assert.equal(r.player.attrSkills.intellect, 1, "gửi đôi không nâng hai lần");

// Alias API Hình Bộ + cờ qua mốc
assert.equal(view.attrs.command.milestones.length, 4);
assert.equal(view.attrs.command.milestones[0].label, "+1 máu tối đa khi đấu NPC");
assert.deepEqual(view.attrs.command.next_cost, { shards: 14, rice: 250 });
assert.equal(view.attrs.command.current_effect.bonusHp, 0);
assert.equal(view.focus.expected_today, 6);
person().attrSkills.intellect = 4; person().attrShards.intellect = 100; person().foodKg = 5000;
r = await run("tt", { action: "campaign_attr_upgrade", attr: "intellect", requestId: "up-cross" });
assert.deepEqual(r.just_crossed_milestone, { attr: "intellect", level: 5 });
assert.equal(r.attrTraining.attrs.intellect.current_effect.bonusFirstTurnDraw, 1);

console.log("PASS thong-tri: tổng mốc, giá Võ/Chính cũ, rơi/cắt/focus, hiệu quả mốc, migration 115/555/600+4580, API, focus/convert/upgrade idempotent");
