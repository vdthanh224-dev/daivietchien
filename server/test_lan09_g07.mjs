// Tang-toc25 lan09 G07 DD97/DD108/DD114 staging candidate.
import assert from "node:assert/strict";
import { buildMeritLadder, meritAction, meritWeekKey, meritPrevWeekKey }
  from "./war_merit_store.js";
import { sanitizeEntries, evaluateMeritPayout, reconcileGateResult,
  DeferredPayoutQueue, OneLedger, DEFAULT_CONFIG }
  from "./g07-dormant-bundle.mjs";
let pass = 0; const t = (name, fn) => { fn(); pass++; console.log("PASS", name); };
const ta = async (name, fn) => { await fn(); pass++; console.log("PASS", name); };
const H = (points, o = {}) => ({ actor_kind: "human", points, wins: 1, reachedAt: 1, ...o });
const humans = (n, base = 10000) => Object.fromEntries(
  Array.from({ length: n }, (_, i) => [`u${i + 1}`, H(base - i)]));

t("sach 120 nguoi: thang/tong suat A 14050 khong doi", () => {
  const b = buildMeritLadder(humans(120));
  assert.equal(b.ladder.length, 120); assert.equal(b.hold_required, false);
  assert.equal(b.ladder.slice(0, 100).reduce((s, r) => s + r.rewardSilver, 0), 14050);
  assert.equal(b.ladder[0].rewardSilver, 1000); assert.equal(b.ladder[100].rewardSilver, 0);
});
t("DD97 co chuoi/so/null cach ly, khong thanh nguoi/NPC ro co", () => {
  for (const v of ["true", "false", 1, 0, null, {}]) {
    const b = buildMeritLadder({ u1: H(999, { is_npc: v }), u2: H(10) });
    assert.equal(b.ladder.length, 1); assert.equal(b.quarantined_count, 1);
    assert.equal(b.hold_required, true); // thang chua du 100
  }
});
t("DD108 uid ban/actor chet/score-wins-reachedAt rac loai khoi thang", () => {
  const b = buildMeritLadder({ " u1": H(999), u2: H(900, { status: "deleted" }),
    u3: H(800, { actorAlive: false }), u4: H(NaN), u5: H(700, { wins: "9" }),
    u6: H(600, { reachedAt: "x" }), u7: H(10) });
  assert.deepEqual(b.ladder.map((r) => r.userId), ["u7"]);
  assert.equal(b.npc_filtered_count, 2); assert.equal(b.quarantined_count, 4);
});
t("NPC ro co dau bang loc nhu cu, khong giu phat", () => {
  const b = buildMeritLadder({ bot_1: H(99999), u1: H(10),
    u2: { actor_kind: "npc", points: 8888 } });
  assert.deepEqual(b.ladder.map((r) => r.userId), ["u1"]);
  assert.equal(b.hold_required, false);
});
t("co rac ngoai vung suat (du 100 sach, diem thap) khong chan oan", () => {
  const e = humans(100); e.rac = H(1, { isAI: "yes" });
  const b = buildMeritLadder(e);
  assert.equal(b.quarantined_count, 1); assert.equal(b.hold_required, false);
});
t("bundle DD97 co hang rac fatal HOLD; mac dinh cong tat phat 0", () => {
  assert.equal(sanitizeEntries([{ userId: "u1", ...H(5, { isAI: "true" }) }]).fatal,
    "FLAG_VALUE_NOT_BOOLEAN");
  const r = evaluateMeritPayout({ entries: [{ userId: "u1", ...H(5) }] });
  assert.equal(r.decision, "HOLD"); assert.equal(r.totalPaid, 0);
  assert.equal(r.burnReceipt, false); assert.equal(DEFAULT_CONFIG.enabled, false);
  assert.equal(evaluateMeritPayout({ entries: [], config: null }).decision, "HOLD");
});
t("DD114 doi soat bat held trung/am/hang rac/tong rac/decision la", () => {
  const bad = reconcileGateResult({ decision: "PAY", capApplied: false, burnReceipt: true,
    payout: [{ userId: "u1", rank: 1, silver: 1000 }],
    held: [{ userId: "u1", proposedRank: 1, proposedSilver: -1000 }],
    totalPaid: 1000, totalHeld: -1000, totalProposed: 0 });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.includes("HELD_SILVER_INVALID"));
  assert.equal(reconcileGateResult({ decision: "PAY_NOW", capApplied: false,
    burnReceipt: false, payout: [], held: [], totalPaid: 0, totalHeld: 0,
    totalProposed: 0 }).ok, false);
});
t("DD114 hang doi conflict nguyen tu, khong ghi do dang", () => {
  const q = new DeferredPayoutQueue();
  const r1 = { decision: "PAY", capApplied: false, burnReceipt: true,
    payout: [{ userId: "u1", rank: 1, silver: 1000 }, { userId: "u2", rank: 2, silver: 700 }],
    held: [], totalPaid: 1700, totalHeld: 0, totalProposed: 1700 };
  assert.equal(q.enqueue(r1, "W1").ok, true);
  const r2 = { ...r1, payout: [{ userId: "u3", rank: 3, silver: 500 },
    { userId: "u1", rank: 2, silver: 700 }], totalPaid: 1200, totalProposed: 1200 };
  assert.equal(q.enqueue(r2, "W1").error, "RECEIPT_CONFLICT");
  assert.deepEqual([...q.items.keys()], ["merit:W1:u1", "merit:W1:u2"]);
});
t("DD114 so doi soat rac tra loi khong nem, lech bao dung khong cat tran", () => {
  const led = new OneLedger();
  assert.equal(led.reconcile("silver", 0n, "rac").error, "RECONCILE_INPUT_INVALID");
  led.append({ receipt: "r1", currency: "silver", delta: 10n ** 15n });
  const r = led.reconcile("silver", 0n, 10n ** 15n - 7n);
  assert.equal(r.diff, "7"); assert.equal(r.capApplied, false);
});

// --- meritAction voi db gia ---
function fakeDb(store) {
  return { transaction: async (fn) => fn({
    get: async (c, id) => store[`${c}/${id}`] ?? null,
    put: async (c, id, v) => { store[`${c}/${id}`] = v; },
  }) };
}
const NOW = Date.UTC(2026, 11, 31, 5, 0, 0);
const prev = meritPrevWeekKey(NOW);
async function claim(board, member = { silver: 5000, receipts: {} }, uid = "u1") {
  const store = { [`guild_members/${uid}`]: member };
  if (board !== null) store[`guilds/merit_board_${prev}`] = board;
  const r = await meritAction(fakeDb(store), { $id: uid, name: uid },
    { action: "merit_claim" }, NOW);
  return { r, member, store };
}
await ta("claim sach hang1 +1000, bien lai 1 lan, replay khong cong doi", async () => {
  const board = { entries: humans(120) };
  const { r, member } = await claim(board);
  assert.equal(r.ok, true); assert.equal(r.reward.silver, 1000);
  assert.equal(member.silver, 6000); assert.ok(member.receipts[`merit:${prev}`]);
  const again = await claim(board, member);
  assert.equal(again.r.duplicate, true); assert.equal(member.silver, 6000);
});
await ta("claim so du rat lon khong tran/cat", async () => {
  const { r, member } = await claim({ entries: humans(3) },
    { silver: 10 ** 12, receipts: {} });
  assert.equal(r.reward.silver, 1000); assert.equal(member.silver, 10 ** 12 + 1000);
});
await ta("DD97 envelope bang rac/mau thuan hoan, khong bien lai/Bac", async () => {
  for (const extra of [{ bot_ladder_enabled: "true" }, { flags: ["pay_now"] },
    { bot_ladder_enabled: true, human_only_attested: true }]) {
    const { r, member } = await claim({ entries: humans(3), ...extra });
    assert.equal(r.code, "merit_board_envelope_garbage");
    assert.equal(member.silver, 5000); assert.deepEqual(member.receipts, {});
  }
});
await ta("hang co rac trong vung suat hoan; sua bang xong claim duoc cung ky", async () => {
  const entries = humans(3); entries.rac = H(99999, { is_npc: "false" });
  const member = { silver: 5000, receipts: {} };
  const bad = await claim({ entries }, member);
  assert.equal(bad.r.code, "merit_board_quarantine_hold");
  assert.deepEqual(member.receipts, {});
  delete entries.rac;
  const good = await claim({ entries }, member);
  assert.equal(good.r.reward.silver, 1000); assert.equal(member.silver, 6000);
});
await ta("bang mat co dau vet choi hoan khong bien lai; 404 khong dau vet giu CT0007", async () => {
  const played = { silver: 5000, receipts: {},
    meritPrev: { week: prev, points: 500, rank: 1 } };
  const miss = await claim(null, played);
  assert.equal(miss.r.code, "merit_board_unavailable");
  assert.deepEqual(played.receipts, {});
  const member = { silver: 5000, receipts: {} };
  const z = await claim(null, member);
  assert.equal(z.r.reward.silver, 0); assert.ok(member.receipts[`merit:${prev}`]);
  const dup = await claim({ entries: humans(3) }, member);
  assert.equal(dup.r.duplicate, true); assert.equal(member.silver, 5000);
});
await ta("vi Bac rac hoan khong clamp/xoa len, khong bien lai", async () => {
  const { r, member } = await claim({ entries: humans(3) },
    { silver: "5000", receipts: {} });
  assert.equal(r.code, "merit_wallet_garbage"); assert.equal(member.silver, "5000");
  assert.deepEqual(member.receipts, {});
});
await ta("merit_match co actor rac tu choi, khong ghi bang/bien lai tran", async () => {
  const member = { silver: 5000, receipts: {} };
  const store = { "guild_members/u1": member };
  const r = await meritAction(fakeDb(store), { $id: "u1", name: "u1" },
    { action: "merit_match", matchId: "m1", won: true, kind: "pvp", isAI: "false" }, NOW);
  assert.equal(r.code, "merit_actor_flag_garbage");
  assert.equal(store[`guilds/merit_board_${meritWeekKey(NOW)}`], undefined);
});
console.log(`\n${pass} PASS, 0 FAIL`);
