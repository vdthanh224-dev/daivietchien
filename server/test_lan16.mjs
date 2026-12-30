// Test làn16 tăng-tốc23 G07 dormant. Policy/ngưỡng bật = FIXTURE, không phải phán.
import {
  evaluateMeritPayout, sanitizeEntries, validateEnvelope, probeGate,
  reconcileGateResult, OneLedger, DeferredPayoutQueue, passThroughUncapped,
  suatA, SUAT_A_TIERS, SUAT_A_TOTAL_MAX, DEFAULT_CONFIG,
} from "./g07-dormant-bundle.mjs";

let pass = 0, fail = 0;
const t = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}`); };
const humans = (n, extra = () => ({})) => Array.from({ length: n }, (_, i) => ({
  userId: `u${i + 1}`, actor_kind: "human", points: 10000 - i * 10,
  wins: 50, reachedAt: 1000 + i, ...extra(i),
}));
const FIX = (policyId, more = {}) => ({ ...DEFAULT_CONFIG, enabled: true,
  policyId, humanOnlySourceVerified: true, ...more });

// Kinh tế đã phán
t("suat A tong 14050", SUAT_A_TIERS.reduce((s, x) => s + x.silver * (x.den - x.tu + 1), 0) === SUAT_A_TOTAL_MAX);
t("hang1=1000 hang100=75 hang101=0", suatA(1) === 1000 && suatA(100) === 75 && suatA(101) === 0);
t("DD21/DD114 bo tran 1e12 qua nguyen", passThroughUncapped(1e12) === 1e12);

// DD70 cổng tắt / probe
t("DEFAULT khoa cong tat/chua phan/nguong null",
  DEFAULT_CONFIG.enabled === false && DEFAULT_CONFIG.policyId === null
  && DEFAULT_CONFIG.humanOnlySourceVerified === false
  && DEFAULT_CONFIG.minAccountAgeDays === null && DEFAULT_CONFIG.minDistinctOpponents === null);
t("probe mac dinh dormant, dispatch cam, khong tran",
  probeGate().dormant && !probeGate().dispatchAllowed && probeGate().capApplied === false);
const off = evaluateMeritPayout({ envelope: { weekKey: "W1", entries: humans(120) } });
t("mac dinh HOLD phat0 giu14050 khong dot bien lai",
  off.decision === "HOLD" && off.totalPaid === 0 && off.totalHeld === 14050 && off.burnReceipt === false);
t("bat ma chua phan policy HOLD",
  evaluateMeritPayout({ entries: humans(120), config: { ...DEFAULT_CONFIG, enabled: true } }).reason === "POLICY_NOT_APPROVED");
t("co policy ma nguon nguoi-that chua noi HOLD",
  evaluateMeritPayout({ entries: humans(120), config: { ...DEFAULT_CONFIG, enabled: true, policyId: "A_cluster_one_suat" } }).reason === "HUMAN_SOURCE_UNVERIFIED");
t("B thieu nguong phan HOLD, khong tu bia",
  evaluateMeritPayout({ entries: humans(120), config: FIX("B_age_activity") }).reason === "THRESHOLDS_NOT_APPROVED");

// DD97/DD108 biên rác
t("envelope co rac HOLD", evaluateMeritPayout({ envelope: { weekKey: "W1", flags: ["pay_now"], entries: humans(5) } }).reason === "ENVELOPE_FLAGS_GARBAGE");
t("envelope flag hop le shadow/probe ok", validateEnvelope({ weekKey: "W1", flags: ["shadow", "probe"], entries: [] }).ok);
t("weekKey khoang trang rac", !validateEnvelope({ weekKey: " W1", entries: [] }).ok);
const dirty = sanitizeEntries([
  { userId: " u1", actor_kind: "human", points: 99999 },
  { userId: "bot_9", actor_kind: "human", points: 99998 },
  { userId: "dead1", actor_kind: "human", points: 99997, actorAlive: false },
  { userId: "nan1", actor_kind: "human", points: NaN },
  { userId: "str1", actor_kind: "human", points: "9999" },
  { userId: "npc1", actor_kind: "npc", points: 99996 },
  { userId: "ok1", actor_kind: "human", points: 10 },
]);
t("DD108 khoa trang/actor chet/score rac/NPC loai, khong trim-gop",
  dirty.rows.length === 1 && dirty.rows[0].userId === "ok1" && dirty.rejected.length === 6 && !dirty.fatal);
t("DD97 co nghi ngo rac fatal HOLD",
  evaluateMeritPayout({ entries: humans(5, () => ({ suspiciousFlags: ["hack"] })), config: FIX("C_review_hold") }).reason === "SUSPICIOUS_FLAGS_GARBAGE");
t("co nghi ngo khong phai mang fatal",
  sanitizeEntries([{ userId: "u1", actor_kind: "human", points: 1, suspiciousFlags: "win_trade_pair" }]).fatal === "SUSPICIOUS_FLAGS_GARBAGE");

// DD220 hợp nhất bản sao + trường hoãn DD117
const dupSame = sanitizeEntries([
  { userId: "u1", actor_kind: "human", points: 100, wins: 3, suspiciousFlags: [], deferredUntilWeek: "W2" },
  { userId: "u1", actor_kind: "human", points: 100, wins: 3, suspiciousFlags: ["afk_farm_suspect"] },
]);
t("DD220 ban sao giong gop1, hop co+truong hoan",
  dupSame.rows.length === 1 && dupSame.rows[0].suspiciousFlags.length === 1
  && dupSame.rows[0].deferredUntilWeek === "W2");
t("DD220 ban sao xung dot diem fatal HOLD",
  sanitizeEntries([
    { userId: "u1", actor_kind: "human", points: 100 },
    { userId: "u1", actor_kind: "human", points: 200 },
  ]).fatal === "DUPLICATE_CONFLICT");
t("truong hoan rac fatal", sanitizeEntries([
  { userId: "u1", actor_kind: "human", points: 1, deferredUntilWeek: " W2" }]).fatal === "DEFERRED_FIELD_GARBAGE");
const def = evaluateMeritPayout({
  envelope: { weekKey: "W1", entries: humans(101, (i) => i === 0 ? { deferredUntilWeek: "W1" } : {}) },
  config: FIX("C_review_hold") });
t("DD117 hoan hang1 giu1000, u101 khong don thay hang1, doi soat khop",
  def.held.some((h) => h.userId === "u1" && h.proposedSilver === 1000 && h.holdReason === "DEFERRED_DD117")
  && def.payout[0].rank === 2 && def.totalPaid === 13050 && reconcileGateResult(def).ok);

// A/B/C fixture
const alt = humans(102, (i) => ({ verifiedHuman: true, identityClusterId: i === 1 ? "c0" : `c${i}` }));
const a = evaluateMeritPayout({ entries: alt, config: FIX("A_cluster_one_suat") });
t("A alt cung cum loai, u101 don, tong14050",
  !a.payout.some((p) => p.userId === "u2") && a.payout.some((p) => p.userId === "u101") && a.totalPaid === 14050);
const b = evaluateMeritPayout({
  entries: humans(102, (i) => ({ accountAgeDays: i === 0 ? 0 : 30, distinctOpponentCount: 20 })),
  config: FIX("B_age_activity", { minAccountAgeDays: 7, minDistinctOpponents: 5 }) });
t("B(fixture) tai khoan 0 ngay loai, tong14050", !b.payout.some((p) => p.userId === "u1") && b.totalPaid === 14050);
const c = evaluateMeritPayout({
  entries: humans(101, (i) => ({ suspiciousFlags: i === 0 ? ["win_trade_pair"] : [] })),
  config: FIX("C_review_hold") });
t("C hang1 nghi ngo giu1000, khong don thay, proposed=paid+held",
  c.totalPaid === 13050 && c.totalHeld === 1000 && c.totalProposed === 14050
  && !c.payout.some((p) => p.userId === "u101"));

// DD114 đối soát không trần + chống sửa lén
t("doi soat HOLD/A/B/C deu khop", [off, a, b, c].every((r) => reconcileGateResult(r).ok));
t("doi soat bat sua len tong", !reconcileGateResult({ ...a, totalPaid: a.totalPaid + 1 }).ok);
t("doi soat bat bac sai thang", !reconcileGateResult({ ...c,
  payout: c.payout.map((p, i) => i === 0 ? { ...p, silver: 9999 } : p) }).ok);
t("doi soat cam capApplied", reconcileGateResult({ ...a, capApplied: true }).errors.includes("CAP_APPLIED_FORBIDDEN"));
t("doi soat HOLD ma phat/dot bien lai bi bat",
  !reconcileGateResult({ ...off, burnReceipt: true }).ok);

// DD21 một sổ không trần, biên lai một lần
const led = new OneLedger();
t("so cong vuot moi tran cu khong cat",
  led.append({ receipt: "r1", currency: "bac", delta: 10n ** 15n }).ok
  && led.append({ receipt: "r2", currency: "bac", delta: 14050 }).ok
  && led.balance("bac") === 10n ** 15n + 14050n);
t("so trung bien lai cung van tay no-op",
  led.append({ receipt: "r1", currency: "bac", delta: 10n ** 15n }).duplicate === true
  && led.balance("bac") === 10n ** 15n + 14050n);
t("so trung bien lai khac so conflict, khong ghi",
  led.append({ receipt: "r1", currency: "bac", delta: 1 }).error === "RECEIPT_CONFLICT"
  && led.balance("bac") === 10n ** 15n + 14050n);
t("so thieu bien lai/ban tu choi",
  !led.append({ receipt: " r9", currency: "bac", delta: 1 }).ok
  && !led.append({ receipt: "", currency: "bac", delta: 1 }).ok);
const rec = led.reconcile("bac", 0n, 10n ** 15n + 14050n);
t("doi soat so khop, capApplied=false", rec.ok && rec.capApplied === false && rec.diff === "0");
const recBad = led.reconcile("bac", 0n, 0n);
t("doi soat lech bao dung diff, khong sua len", !recBad.ok && recBad.diff === (10n ** 15n + 14050n).toString());
const led2 = OneLedger.restore(JSON.parse(JSON.stringify(led.snapshot())));
t("so snapshot/restore replay van no-op",
  led2 && led2.append({ receipt: "r2", currency: "bac", delta: 14050 }).duplicate === true);
t("so snapshot trung bien lai fail-closed",
  OneLedger.restore({ version: 1, entries: [
    { receipt: "x", currency: "bac", delta: "1" },
    { receipt: "x", currency: "bac", delta: "1" }] }) === null);

// DD62 hàng đợi bền / biên lai bù hoãn, dormant dispatch 0
const q = new DeferredPayoutQueue();
const enq = q.enqueue(off, "W1");
t("hang doi HOLD: 100 bien lai HELD, khong dot",
  enq.ok && enq.added === 100 && enq.burnReceipt === false);
t("hang doi enqueue lai trung = duplicate, khong nhan doi",
  q.enqueue(off, "W1").duplicate === 100 && q.items.size === 100);
const dispOff = q.dispatch(); // mặc định dormant
t("dispatch mac dinh 0, hang giu nguyen 100 cho phan",
  dispOff.totalDispatched === 0 && dispOff.pending === 100 && dispOff.reason === "GATE_DORMANT");
const q2 = DeferredPayoutQueue.restore(JSON.parse(JSON.stringify(q.snapshot())));
t("hang doi snapshot/restore giu 100, dispatch van 0",
  q2 && q2.items.size === 100 && q2.dispatch().totalDispatched === 0);
t("hang doi snapshot rac/trung fail-closed",
  DeferredPayoutQueue.restore({ version: 1, items: [
    { receipt: "merit:W1:u1", weekKey: "W1", userId: "u1", silver: 1000, status: "HELD" },
    { receipt: "merit:W1:u1", weekKey: "W1", userId: "u1", silver: 1000, status: "HELD" }] }) === null
  && DeferredPayoutQueue.restore({ version: 1, items: [
    { receipt: "merit:W1: u1", weekKey: "W1", userId: " u1", silver: 1000, status: "HELD" }] }) === null);
// Fixture PAY: dispatch một lần, replay 0 (chứng minh cơ chế, không phải bật thật)
const qp = new DeferredPayoutQueue();
qp.enqueue(a, "W9");
const d1 = qp.dispatch(FIX("A_cluster_one_suat"));
const d2 = qp.dispatch(FIX("A_cluster_one_suat"));
t("fixture dispatch 14050 mot lan, replay 0",
  d1.totalDispatched === 14050 && d2.totalDispatched === 0 && d2.pending === 0);
t("hang doi conflict cung bien lai khac Bac bi tu choi",
  qp.enqueue({ decision: "PAY", reason: "A_cluster_one_suat", capApplied: false,
    burnReceipt: true, payout: [{ userId: "u1", rank: 2, silver: 700 }], held: [],
    totalPaid: 700, totalHeld: 0, totalProposed: 700 }, "W9").error === "RECEIPT_CONFLICT");
const qc = new DeferredPayoutQueue();
qc.enqueue(c, "W8");
t("hang doi C: paid13050 queued + held1000, dispatch fixture chi queued",
  qc.dispatch(FIX("C_review_hold")).totalDispatched === 13050
  && [...qc.items.values()].filter((i) => i.status === "HELD").length === 1);

// Stress đối soát: 52 tuần HOLD, không tuần nào phát/đốt, tổng giữ đúng
let stressOk = true;
for (let w = 0; w < 52; w++) {
  const r = evaluateMeritPayout({ envelope: { weekKey: `W${w}`, entries: humans(150) } });
  if (r.totalPaid !== 0 || r.totalHeld !== 14050 || r.burnReceipt || !reconcileGateResult(r).ok) stressOk = false;
}
t("stress 52 tuan cong tat: 0 phat, giu 14050/tuan, doi soat khop", stressOk);

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
