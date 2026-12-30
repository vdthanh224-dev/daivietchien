import assert from "node:assert";
import { createHash } from "node:crypto";
import {
  masteryAction, masteryClientRouteAllowed,
  CLIENT_MASTERY_ACTIONS, INTERNAL_MASTERY_ACTIONS,
} from "./mastery_store.js";

// Test #54 trên logic thật mastery_store.js (không mock gương):
// allowlist 2 lớp, mốc chạm 250, lý do phanh, miễn phanh NPC/Boss,
// claim_all, chống đôi hộp/biên lai, envelope.
const now = Date.parse("2026-12-29T10:00:00Z");
const mkDb = rows => ({ transaction: async fn => fn({
  get: async (c, id) => rows.has(c + "/" + id) ? structuredClone(rows.get(c + "/" + id)) : null,
  put: async (c, id, v) => rows.set(c + "/" + id, structuredClone(v)),
}) });
const sidOf = uid => "mh_" + createHash("sha256").update("mastery|" + uid).digest("hex").slice(0, 24);
const seed = (rows, uid, state, member) => {
  rows.set("guilds/" + sidOf(uid), state);
  if (member) rows.set("guild_members/" + uid, member);
};
const stateOf = (rows, uid) => rows.get("guilds/" + sidOf(uid));
const memberOf = (rows, uid) => rows.get("guild_members/" + uid);
const snapshot = rows => JSON.stringify([...rows.entries()].sort());
const internal = { internal: true };
const match = (db, user, input, at = now) =>
  masteryAction(db, user, { action: "mastery_match", ...input }, at, internal);

// 1) Allowlist: client gửi action nội bộ/lạ/khai internal trong JSON -> 403, state không đổi
{
  assert.deepEqual([...CLIENT_MASTERY_ACTIONS],
    ["mastery_view", "mastery_claim", "mastery_claim_all", "mastery_open_box"]);
  assert.deepEqual([...INTERNAL_MASTERY_ACTIONS], ["mastery_match_xp", "mastery_match"]);
  for (const a of CLIENT_MASTERY_ACTIONS) assert.equal(masteryClientRouteAllowed(a), true, a);
  for (const a of ["mastery_match", "mastery_match_xp", "mastery_hack", "", undefined, 1])
    assert.equal(masteryClientRouteAllowed(a), false, String(a));

  const rows = new Map(), db = mkDb(rows), user = { $id: "allow1", name: "T", prefs: {} };
  // Seed có retro đang chờ + hộp chờ thả: action bị chặn không được chạy retro/thả hộp/save.
  seed(rows, "allow1",
    { heroes: { "101": { matches2: 200, claimed: [3], post10Box2: 0 } },
      receipts: {}, shardBoxes: 0, shardBoxes60: 0, pendingRepeatBoxes: 1, boxesThisWeek: 0 },
    { name: "T", silver: 0, tickets: 0, shards: {}, materials: {} });
  const before = snapshot(rows);
  const forbidden = [
    { action: "mastery_match", matchId: "fake1", heroId: 101, won: true },
    { action: "mastery_match", matchId: "fake2", heroId: 101, won: true, internal: true, origin: "server" },
    { action: "mastery_match_xp", matchId: "fake3", heroId: 101, won: true },
    { action: "mastery_hack", heroId: 101 },
    { action: "mastery_", heroId: 101 },
    {},
    null,
  ];
  for (const input of forbidden) {
    await assert.rejects(() => masteryAction(db, user, input, now),
      e => e.code === "mastery_action_forbidden" && e.status === 403,
      JSON.stringify(input));
    assert.equal(snapshot(rows), before, "state không đổi khi bị chặn: " + JSON.stringify(input));
  }
  // Lớp 2: opts nội bộ cũng chỉ được action nội bộ, không mượn đường client.
  await assert.rejects(() => masteryAction(db, user, { action: "mastery_view" }, now, internal),
    e => e.code === "mastery_action_forbidden" && e.status === 403);
  assert.equal(snapshot(rows), before);
  console.log("PASS #54 allowlist 403 hai lớp + state không đổi");
}

// 2) Mốc chạm 250 + envelope + validator (bản lọc inPool)
{
  const rows = new Map(), db = mkDb(rows), user = { $id: "touch1", name: "T", prefs: {} };
  seed(rows, "touch1", { heroes: {
      "101": { matches2: 427, claimed: [], post10Box2: 0 },   // 213,5 trận
      "102": { matches2: 500, claimed: [], post10Box2: 0 },   // đúng 250
      "103": { matches2: 10000, claimed: [], post10Box2: 0 }, // trần 5.000
      "999": { matches2: 500, claimed: [], post10Box2: 0 },   // ngoài pool
    }, receipts: {}, shardBoxes: 0, shardBoxes60: 0 },
    { name: "T", silver: 0, tickets: 0, shards: {}, materials: {} });
  const v = await masteryAction(db, user, { action: "mastery_view" }, now);
  const h = v.mastery.heroes;
  assert.deepEqual(
    [h["101"].touchpointEvery, h["101"].touchpointsReached, h["101"].nextTouchpointAt, h["101"].matchesToTouchpoint],
    [250, 0, 250, 36.5], "213,5 còn 36,5");
  assert.deepEqual(
    [h["102"].touchpointsReached, h["102"].nextTouchpointAt, h["102"].matchesToTouchpoint],
    [1, 500, 250], "đúng 250 mốc kế 500");
  assert.deepEqual(
    [h["103"].touchpointsReached, h["103"].nextTouchpointAt, h["103"].matchesToTouchpoint],
    [20, null, null], "5.000 null/null");
  assert.equal(h["999"].inPool, false); assert.equal(h["999"].tier, 1);
  assert.equal(h["999"].touchpointsReached, 1, "ngoài pool vẫn tính mốc từ matches");
  // Envelope #54
  assert.equal(v.mastery.contractVersion, 1);
  assert.deepEqual(v.mastery.capabilities,
    { touchpoint: true, reasonText: true, npcBossBrakeExempt: true, claimAll: true });
  assert.equal(v.mastery.touchpointEvery, 250);
  assert.equal(v.mastery.rankPointsCap, 600);
  assert.equal(v.mastery.rankPointsCapIsTheoretical, true);
  assert.equal(v.mastery.rankPointsCapNote,
    "Trần 600 là trần lý thuyết; điểm thật cộng giảm dần theo số tướng đạt bậc.");
  assert.equal(v.mastery.masteryReason, ""); assert.equal(v.mastery.masteryReasonText, "");
  assert.equal(v.mastery.masteryReasonHeroId, 0);
  assert.equal(v.masteryReasonText, ""); assert.equal(v.masteryReasonHeroId, 0);
  // Validator độc lập, lọc inPool (row ngoài pool tier giữ 1 như cũ)
  const TH = [0, 25, 100, 250, 550, 1050, 1800, 2750, 3850, 5000];
  for (const [id, row] of Object.entries(h).filter(([, r]) => r.inPool)) {
    const m = Math.min(5000, row.matches), reached = Math.floor(m / 250);
    assert.equal(row.touchpointsReached, reached, id);
    assert.equal(row.nextTouchpointAt, m >= 5000 ? null : (reached + 1) * 250, id);
    assert.equal(row.matchesToTouchpoint, m >= 5000 ? null : (reached + 1) * 250 - m, id);
    let tier = 1; TH.forEach((t, i) => { if (m >= t) tier = i + 1; });
    assert.equal(row.tier, tier, id);
    assert.equal(row.matchesToNext, tier < 10 ? TH[tier] - m : 0, id);
  }
  console.log("PASS #54 mốc chạm 213,5/250/5000 + envelope");
}

// 3) Lý do phanh 4 mã + mã khác rỗng + HeroId đúng tướng + masteryGranted XP
{
  const rows = new Map(), db = mkDb(rows), user = { $id: "reason1", name: "T", prefs: {} };
  let v;
  for (let i = 1; i <= 7; i++)
    v = await match(db, user, { matchId: "rl-" + i, heroId: 101, won: false, opponentKind: "npc" });
  // trận thua thứ 7: phanh đủ
  assert.equal(v.masteryGain, 0); assert.equal(v.masteryReason, "loss_brake");
  assert.equal(v.masteryReasonText,
    "Thua lặp cùng tướng hôm nay đã tới giới hạn nên trận này không tính Công Huân.");
  assert.equal(v.masteryReasonHeroId, 101); assert.equal(v.masteryGranted, 0);
  assert.equal(v.mastery.masteryReasonText, v.masteryReasonText);
  assert.equal(v.mastery.masteryReasonHeroId, 101);

  const rows2 = new Map(), db2 = mkDb(rows2), user2 = { $id: "reason2", name: "T", prefs: {} };
  for (let i = 1; i <= 4; i++)
    v = await match(db2, user2, { matchId: "rlh-" + i, heroId: 102, won: false, opponentKind: "boss" });
  assert.equal(v.masteryGain, 0.5); assert.equal(v.masteryReason, "loss_brake_half");
  assert.equal(v.masteryReasonText,
    "Thua lặp cùng tướng hôm nay nên trận này chỉ tính nửa trận Công Huân.");
  assert.equal(v.masteryReasonHeroId, 102);
  assert.equal(v.masteryGranted, 12.5); assert.equal(v.grantedXP, 12.5, "alias grantedXP");
  for (let i = 1; i <= 4; i++)
    v = await match(db2, user2, { matchId: "roh-" + i, heroId: 103, won: true,
      opponentKind: "human", opponentKey: "oppR" });
  assert.equal(v.masteryReason, "repeat_opponent_half");
  assert.equal(v.masteryReasonText,
    "Thắng lặp cùng đối thủ hôm nay nên trận này chỉ tính nửa trận Công Huân.");
  assert.equal(v.masteryReasonHeroId, 103); assert.equal(v.masteryGranted, 12.5);
  for (let i = 5; i <= 7; i++)
    v = await match(db2, user2, { matchId: "roh-" + i, heroId: 103, won: true,
      opponentKind: "human", opponentKey: "oppR" });
  assert.equal(v.masteryReason, "repeat_opponent");
  assert.equal(v.masteryReasonText,
    "Thắng lặp cùng đối thủ hôm nay đã tới giới hạn nên trận này không tính Công Huân.");
  assert.ok(!v.masteryReasonText.includes("ngày mới"));
  // Mã khác: text rỗng, HeroId 0
  v = await match(db2, user2, { matchId: "roh-7", heroId: 103, won: true,
    opponentKind: "human", opponentKey: "oppR" });
  assert.equal(v.masteryReason, "duplicate");
  assert.equal(v.masteryReasonText, ""); assert.equal(v.masteryReasonHeroId, 0);
  assert.equal(v.masteryGranted, 0);
  v = await match(db2, user2, { matchId: "afk-1", heroId: 103, won: true, eligible: false, reason: "afk" });
  assert.equal(v.masteryReason, "afk"); assert.equal(v.masteryReasonText, "");
  assert.equal(v.masteryReasonHeroId, 0);
  v = await match(db2, user2, { matchId: "out-1", heroId: 999, won: true });
  assert.equal(v.masteryReason, "hero_outside_pool"); assert.equal(v.masteryReasonText, "");
  v = await match(db2, user2, { matchId: "", heroId: 103, won: true });
  assert.equal(v.masteryReason, "missing_match_id"); assert.equal(v.masteryReasonText, "");
  v = await match(db2, user2, { matchId: "co space", heroId: 103, won: true });
  assert.equal(v.masteryReason, "invalid_match_id"); assert.equal(v.masteryReasonText, "");
  v = await match(db2, user2, { matchId: "x".repeat(129), heroId: 103, won: true });
  assert.equal(v.masteryReason, "invalid_match_id");
  console.log("PASS #54 reasonText 4 mã + mã khác rỗng + HeroId + masteryGranted");
}

// 4) Miễn phanh NPC/Boss không tăng bộ đếm; kind rác/thiếu kind suy đúng
{
  const rows = new Map(), db = mkDb(rows), user = { $id: "exempt1", name: "T", prefs: {} };
  let v;
  for (let i = 1; i <= 8; i++) {
    v = await match(db, user, { matchId: "npc-" + i, heroId: 101, won: true,
      opponentKind: "npc", opponentKey: "shared" });
    assert.equal(v.masteryGain, 1); assert.equal(v.masteryReasonText, "");
    v = await match(db, user, { matchId: "boss-" + i, heroId: 102, won: true,
      opponentKind: "boss", opponentKey: "shared" });
    assert.equal(v.masteryGain, 1);
  }
  assert.equal(stateOf(rows, "exempt1").day?.opp?.shared, undefined,
    "thắng NPC/Boss không tăng bộ đếm lặp đối thủ");
  v = await match(db, user, { matchId: "human-shared-1", heroId: 101, won: true,
    opponentKind: "human", opponentKey: "shared" });
  assert.equal(v.masteryGain, 1, "bộ đếm người thật chưa bị NPC/Boss làm bẩn");
  // Thiếu kind + có opponentKey = human (phanh); thiếu cả hai = npc (miễn)
  let gains = [];
  for (let i = 1; i <= 4; i++) {
    v = await match(db, user, { matchId: "nokind-" + i, heroId: 103, won: true, opponentKey: "oppNK" });
    gains.push(v.masteryGain);
  }
  assert.deepEqual(gains, [1, 1, 1, 0.5], "thiếu kind có opponentKey = human");
  gains = [];
  for (let i = 1; i <= 8; i++) {
    v = await match(db, user, { matchId: "bare-" + i, heroId: 104, won: true });
    gains.push(v.masteryGain);
  }
  assert.deepEqual(gains, [1, 1, 1, 1, 1, 1, 1, 1], "thiếu cả hai = npc");
  // Kind rác = human fail-closed
  gains = [];
  for (let i = 1; i <= 4; i++) {
    v = await match(db, user, { matchId: "alien-" + i, heroId: 105, won: true,
      opponentKind: "alien", opponentKey: "oppAL" });
    gains.push(v.masteryGain);
  }
  assert.deepEqual(gains, [1, 1, 1, 0.5], "kind rác = human");
  console.log("PASS #54 miễn phanh NPC/Boss + suy opponentKind");
}

// 5) claim_all mọi tướng / một tướng / idempotent / heroId rác / bậc 10
{
  const rows = new Map(), db = mkDb(rows), user = { $id: "claimall1", name: "T", prefs: {} };
  seed(rows, "claimall1", { heroes: {
      "101": { matches2: 1100, claimed: [2], post10Box2: 0 },  // 550 trận bậc 5
      "102": { matches2: 200, claimed: [], post10Box2: 0 },    // 100 trận bậc 3
      "103": { matches2: 20, claimed: [], post10Box2: 0 },     // chưa đạt bậc 2
      "999": { matches2: 10000, claimed: [], post10Box2: 0 },  // ngoài pool, bỏ qua
    }, receipts: { "retro2:101:2": { at: now, granted: {} } },
    shardBoxes: 0, shardBoxes60: 0 },
    { name: "T", silver: 0, tickets: 0, skinTickets: 0, shards: {}, materials: {} });
  let v = await masteryAction(db, user, { action: "mastery_claim_all" }, now);
  assert.equal(v.duplicate, false);
  assert.deepEqual(v.claimedList.map(c => [c.heroId, c.tier]),
    [[101, 3], [101, 4], [101, 5], [102, 2], [102, 3]]);
  assert.deepEqual(v.granted, { silver: 7500, tickets: 1, heroShards: { "101": 45, "102": 20 } });
  assert.equal(v.wallet.silver, 7500); assert.equal(v.wallet.tickets, 1);
  assert.deepEqual(memberOf(rows, "claimall1").shards, { "101": 45, "102": 20 });
  assert.deepEqual(v.mastery.heroes["101"].claimed, [2, 3, 4, 5]);
  assert.deepEqual(v.mastery.heroes["101"].claimableTiers, []);
  // Idempotent + retro không cấp đôi
  v = await masteryAction(db, user, { action: "mastery_claim_all" }, now);
  assert.equal(v.duplicate, true); assert.deepEqual(v.claimedList, []); assert.deepEqual(v.granted, {});
  assert.equal(v.wallet.silver, 7500);
  v = await masteryAction(db, user, { action: "mastery_view" }, now);
  assert.equal(v.retroGranted, undefined, "retro không cấp đôi sau claim_all");
  assert.equal(v.wallet.silver, 7500);

  // Một tướng
  const rows2 = new Map(), db2 = mkDb(rows2), user2 = { $id: "claimall2", name: "T", prefs: {} };
  seed(rows2, "claimall2", { heroes: {
      "101": { matches2: 1100, claimed: [], post10Box2: 0 },
      "102": { matches2: 200, claimed: [], post10Box2: 0 },
    }, receipts: {}, shardBoxes: 0, shardBoxes60: 0 },
    { name: "T", silver: 0, tickets: 0, skinTickets: 0, shards: {}, materials: {} });
  v = await masteryAction(db2, user2, { action: "mastery_claim_all", heroId: 101 }, now);
  assert.deepEqual(v.claimedList.map(c => [c.heroId, c.tier]),
    [[101, 2], [101, 3], [101, 4], [101, 5]]);
  assert.deepEqual(v.mastery.heroes["102"].claimableTiers, [2, 3], "tướng khác không bị nhận hộ");
  // heroId dạng chuỗi hợp lệ, tướng pool chưa có sổ -> duplicate, không lỗi
  v = await masteryAction(db2, user2, { action: "mastery_claim_all", heroId: "106" }, now);
  assert.equal(v.duplicate, true); assert.deepEqual(v.claimedList, []);
  // heroId rác/ngoài pool -> lỗi như claim lẻ, state không đổi
  const before = snapshot(rows2);
  for (const heroId of [999, "abc", true, 0, 101.5, [101]]) {
    await assert.rejects(
      () => masteryAction(db2, user2, { action: "mastery_claim_all", heroId }, now),
      /Mốc Công Huân không hợp lệ\./, JSON.stringify(heroId));
    assert.equal(snapshot(rows2), before);
  }

  // Bậc 10: hộp 60 + vật liệu + vé trong granted gộp
  const rows3 = new Map(), db3 = mkDb(rows3), user3 = { $id: "claimall3", name: "T", prefs: {} };
  const receipts = {};
  for (let t = 2; t <= 9; t++) receipts[`retro2:101:${t}`] = { at: now, granted: {} };
  seed(rows3, "claimall3", { heroes: {
      "101": { matches2: 10000, claimed: [2, 3, 4, 5, 6, 7, 8, 9], post10Box2: 0 },
    }, receipts, shardBoxes: 0, shardBoxes60: 0 },
    { name: "T", silver: 0, tickets: 0, skinTickets: 0, shards: {}, materials: {} });
  v = await masteryAction(db3, user3, { action: "mastery_claim_all", heroId: 101 }, now);
  assert.deepEqual(v.claimedList.map(c => [c.heroId, c.tier]), [[101, 10]]);
  assert.deepEqual(v.granted, { silver: 30000, tickets: 3, shardBoxes60: 1,
    heroShards: { "101": 60 }, materials: { ngoc_ty: 3 } });
  assert.equal(v.mastery.shardBoxes60, 1); assert.equal(v.wallet.tickets, 3);
  console.log("PASS #54 claim_all mọi/một/idempotent/rác/bậc10");
}

// 6) Mở hộp retry cùng requestId không cấp đôi; boxSize/requestId rác fail-closed
{
  const rows = new Map(), db = mkDb(rows), user = { $id: "box1", name: "T", prefs: {} };
  seed(rows, "box1", { heroes: { "101": { matches2: 0, claimed: [], post10Box2: 0 } },
      receipts: {}, shardBoxes: 2, shardBoxes60: 1 },
    { name: "T", silver: 0, tickets: 0, shards: {}, materials: {} });
  let v = await masteryAction(db, user,
    { action: "mastery_open_box", heroId: 101, requestId: "req-1" }, now);
  assert.equal(v.duplicate, false); assert.deepEqual(v.granted, { shards: 20, heroId: 101 });
  assert.equal(v.mastery.shardBoxes, 1);
  v = await masteryAction(db, user,
    { action: "mastery_open_box", heroId: 101, requestId: "req-1" }, now);
  assert.equal(v.duplicate, true); assert.deepEqual(v.granted, { shards: 20, heroId: 101 });
  assert.equal(v.mastery.shardBoxes, 1, "retry không trừ hộp lần hai");
  assert.equal(memberOf(rows, "box1").shards["101"], 20, "retry không cấp mảnh lần hai");
  const before = snapshot(rows);
  await assert.rejects(() => masteryAction(db, user,
    { action: "mastery_open_box", heroId: 101, boxSize: 30, requestId: "req-2" }, now),
    /không hợp lệ/);
  await assert.rejects(() => masteryAction(db, user,
    { action: "mastery_open_box", heroId: 101, requestId: "co space" }, now),
    /không hợp lệ/);
  assert.equal(snapshot(rows), before, "hộp rác không đổi state");
  v = await masteryAction(db, user,
    { action: "mastery_open_box", heroId: 101, boxSize: 60, requestId: "req-60" }, now);
  assert.deepEqual(v.granted, { shards: 60, heroId: 101 });
  assert.equal(v.mastery.shardBoxes60, 0);
  assert.equal(memberOf(rows, "box1").shards["101"], 80);
  console.log("PASS #54 mở hộp chống đôi requestId + boxSize rác");
}

// 7) Biên lai: replay cũ chưa namespace, namespace không đè retro, >10.001 vẫn duplicate
{
  const rows = new Map(), db = mkDb(rows), user = { $id: "receipt1", name: "T", prefs: {} };
  seed(rows, "receipt1", { heroes: { "101": { matches2: 0, claimed: [], post10Box2: 0 } },
      receipts: { "old-match": now, "retro2:101:2": { at: now, granted: {} } },
      shardBoxes: 0, shardBoxes60: 0 },
    { name: "T", silver: 0, tickets: 0, shards: {}, materials: {} });
  let v = await match(db, user, { matchId: "old-match", heroId: 101, won: true });
  assert.equal(v.masteryGain, 0); assert.equal(v.masteryReason, "duplicate",
    "biên lai trận cũ dạng số vẫn duplicate");
  v = await match(db, user, { matchId: "retro2:101:2", heroId: 101, won: true });
  assert.equal(v.masteryGain, 1, "matchId trùng khóa retro không bị khóa oan nhờ namespace");
  assert.ok(stateOf(rows, "receipt1").receipts["match:retro2:101:2"]);

  const rows2 = new Map(), db2 = mkDb(rows2), user2 = { $id: "receipt2", name: "T", prefs: {} };
  const receipts = { "match:target": now };
  for (let i = 0; i < 10001; i++) receipts["match:old-" + i] = now + i;
  seed(rows2, "receipt2", { heroes: { "101": { matches2: 0, claimed: [], post10Box2: 0 } },
      receipts, shardBoxes: 0, shardBoxes60: 0 },
    { name: "T", silver: 0, tickets: 0, shards: {}, materials: {} });
  v = await match(db2, user2, { matchId: "target", heroId: 101, won: true });
  assert.equal(v.masteryReason, "duplicate", "qua 10.001 biên lai vẫn duplicate");
  v = await match(db2, user2, { matchId: "fresh-1", heroId: 101, won: true });
  assert.equal(v.masteryGain, 1);
  assert.ok(Object.keys(stateOf(rows2, "receipt2").receipts).length > 10001,
    "không tỉa biên lai cũ");
  assert.ok(stateOf(rows2, "receipt2").receipts["match:target"], "biên lai cũ còn nguyên");
  v = await match(db2, user2, { matchId: "target", heroId: 101, won: true });
  assert.equal(v.masteryReason, "duplicate", "replay sau trận mới vẫn duplicate");
  console.log("PASS #54 biên lai namespace + không tỉa trần");
}

console.log("PASS mastery #54 allowlist/touchpoint/reason/exempt/claim_all/box/receipt");
