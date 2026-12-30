// Test cong egress kill-switch staging lan09 — chay: node test_egress_kill_switch_staging.mjs
import assert from 'node:assert/strict';
import {
  TIERS, ROLLBACK_ORDER, createState, configFromEnv, active, canEnable,
  enableTier, raiseLegacyStage, enableSubstep, canStrip, evaluateThresholds,
  raiseCohort, tripKillSwitch, tripSubKill, clearKillSwitch, harnessReductionPct,
} from './egress-kill-switch-staging.mjs';

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log('PASS', name); };

const EV = {
  measure: { schemaChecked: true, noForbiddenLog: true, dailyAggregateStore: true },
  poll: { wsPushOnMatch: true, baselinePeakHour: true },
  caps_request: { clientHandlesCapsRequest: true, updateChannelWeakDevices: true },
  delta: { mixedRoomTested: true, realStateMeasured: true, cpuRamMeasured: true, clientDecodeVerified: true, qaPlayed: true },
  binary: { clientBinaryVerified: true, deltaBytesPerTurn: 853 },
  legacy_lock: { updateChannelWeakDevices: true, separateApproval: true, measuredDays: 7, legacyEgressNegligible: false },
};
const full = () => {
  const s = createState();
  for (const tier of TIERS) assert.equal(enableTier(s, tier, EV[tier]).ok, true, tier);
  return s;
};

t('mac dinh tat het, duong cu', () => {
  const s = createState();
  for (const tier of TIERS) assert.equal(active(s, tier), false);
});
t('thu tu 6 nac DD53/DD224 + rollback nguoc', () => {
  assert.deepEqual(TIERS, ['measure', 'poll', 'caps_request', 'delta', 'binary', 'legacy_lock']);
  assert.deepEqual(ROLLBACK_ORDER, [...TIERS].reverse());
});
t('khong nhay nac: delta truoc measure/poll/caps bi chan', () => {
  const s = createState();
  const r = enableTier(s, 'delta', EV.delta);
  assert.equal(r.ok, false); assert.ok(r.reasons.length >= 3);
});
t('evidence truthy rac ("true"/1) khong qua cong', () => {
  const s = createState();
  assert.equal(enableTier(s, 'measure', { schemaChecked: 'true', noForbiddenLog: 1, dailyAggregateStore: true }).ok, false);
});
t('poll thieu WS day tran bi chan du da do', () => {
  const s = createState(); enableTier(s, 'measure', EV.measure);
  assert.equal(enableTier(s, 'poll', { baselinePeakHour: true }).ok, false);
});
t('delta thieu client decode bi chan (nghen lan18)', () => {
  const s = createState();
  for (const tier of ['measure', 'poll', 'caps_request']) enableTier(s, tier, EV[tier]);
  const { clientDecodeVerified, ...rest } = EV.delta;
  assert.equal(enableTier(s, 'delta', rest).ok, false);
});
t('di du thu tu toi legacy soft khi binary can (853>=800)', () => {
  const s = full();
  assert.equal(s.legacyStage, 'soft_pvp');
  assert.equal(s.cohortPct.delta, 5);
});
t('binary hoan khi delta <800 + egress thap + khong cohort moi', () => {
  const s = createState();
  for (const tier of ['measure', 'poll', 'caps_request', 'delta']) enableTier(s, tier, EV[tier]);
  assert.equal(enableTier(s, 'binary', { clientBinaryVerified: true, deltaBytesPerTurn: 750, projectedEgressGbMonth: 40 }).ok, false);
  assert.equal(enableTier(s, 'binary', { clientBinaryVerified: true, deltaBytesPerTurn: NaN, projectedEgressGbMonth: '999' }).ok, false);
});
t('binary mo khi egress >100GB hoac cohort moi co binary', () => {
  const mk = () => { const s = createState(); for (const tier of ['measure', 'poll', 'caps_request', 'delta']) enableTier(s, tier, EV[tier]); return s; };
  assert.equal(enableTier(mk(), 'binary', { clientBinaryVerified: true, projectedEgressGbMonth: 101 }).ok, true);
  assert.equal(enableTier(mk(), 'binary', { clientBinaryVerified: true, newClientBinaryCohort: true }).ok, true);
});
t('cohort nang mot bac, can gio cao diem + du so do', () => {
  const s = full();
  assert.equal(raiseCohort(s, 'delta', { peakHourPassed: 'yes', resyncPct: 1, p95Ms: 100 }).ok, false);
  assert.equal(raiseCohort(s, 'delta', { peakHourPassed: true }).ok, false); // thieu so -> fail-closed
  assert.equal(raiseCohort(s, 'delta', { peakHourPassed: true, resyncPct: NaN, p95Ms: 100 }).ok, false);
  const r = raiseCohort(s, 'delta', { peakHourPassed: true, resyncPct: 1, p95Ms: 100 });
  assert.equal(r.cohortPct, 25);
});
t('nguong tat: resync>5 ben / sai hien thi / p95>300 ben', () => {
  assert.equal(evaluateThresholds('delta', { resyncPct: 6, p95Ms: 100, sustainedPeakHour: true }).trip, true);
  assert.equal(evaluateThresholds('delta', { resyncPct: 6, p95Ms: 100 }).trip, false); // chua ben: canh bao, chua tat
  assert.equal(evaluateThresholds('delta', { resyncPct: 0, p95Ms: 100, confirmedDisplayError: true }).trip, true);
  assert.equal(evaluateThresholds('delta', null).trip, true);
});
t('nguong binary: draft/catalog/thieu mo ta/dich >=800', () => {
  const base = { resyncPct: 0, p95Ms: 100, draftResyncPct: 0, catalogMismatchJoinPct: 0, targetBytesPerTurn: 421 };
  assert.equal(evaluateThresholds('binary', base).trip, false);
  assert.equal(evaluateThresholds('binary', { ...base, catalogMismatchJoinPct: 1.1 }).trip, true);
  assert.equal(evaluateThresholds('binary', { ...base, missingDescConfirmed: true }).trip, true);
  assert.equal(evaluateThresholds('binary', { ...base, targetBytesPerTurn: 800 }).trip, true);
});
t('kill-switch tat nac do + nac sau + nac con, giu nac truoc', () => {
  const s = full();
  enableSubstep(s, 'draft_delta', { draftMixedTested: true });
  tripKillSwitch(s, 'delta');
  assert.equal(active(s, 'caps_request'), true);
  for (const tier of ['delta', 'binary', 'legacy_lock']) assert.equal(active(s, tier), false);
  assert.equal(s.subEnabled.draft_delta, false);
  assert.equal(enableTier(s, 'delta', EV.delta).ok, false); // kill con bat
});
t('go kill can dieu tra + gio cao diem sach, bat lai tu 5%', () => {
  const s = full(); raiseCohort(s, 'delta', { peakHourPassed: true, resyncPct: 0, p95Ms: 50 });
  tripKillSwitch(s, 'delta');
  assert.equal(clearKillSwitch(s, 'delta', { rootCauseFixed: true }).ok, false);
  assert.equal(clearKillSwitch(s, 'delta', { rootCauseFixed: true, cleanPeakHour: true }).ok, true);
  assert.equal(active(s, 'delta'), false); // khong tu bat lai
  assert.equal(enableTier(s, 'delta', EV.delta).cohortPct, 5);
});
t('strip cong catalog 5 dieu kien + subKill rieng', () => {
  const s = full();
  const cat = { catalogCoversAllIds: true, onlyTrulyStaticStripped: true, catalogVerHandshake: true, missingDescPlaceholderCounted: true, domainSwitchFullResync: true };
  assert.equal(enableSubstep(s, 'strip', { ...cat, catalogVerHandshake: false }).ok, false);
  assert.equal(enableSubstep(s, 'strip', cat).ok, true);
  tripSubKill(s, 'strip');
  assert.equal(s.subEnabled.strip, false);
  assert.equal(active(s, 'binary'), true); // tat strip khong tat binary
  assert.equal(canStrip(null).ok, false);
});
t('legacy: 7 ngay + duyet rieng + egress dang ke, len hard mot bac', () => {
  const s = createState();
  for (const tier of TIERS.slice(0, 5)) enableTier(s, tier, EV[tier]);
  assert.equal(enableTier(s, 'legacy_lock', { ...EV.legacy_lock, measuredDays: 6 }).ok, false);
  assert.equal(enableTier(s, 'legacy_lock', { ...EV.legacy_lock, legacyEgressNegligible: true }).ok, false);
  assert.equal(enableTier(s, 'legacy_lock', { ...EV.legacy_lock, legacyEgressNegligible: undefined }).ok, false);
  assert.equal(enableTier(s, 'legacy_lock', EV.legacy_lock).ok, true);
  assert.equal(raiseLegacyStage(s, { separateApproval: true, churnUpAfterSoftLock: false }).ok, false);
  assert.equal(raiseLegacyStage(s, { separateApproval: true, churnUpAfterSoftLock: false, legacyShareStillHigh: false }).ok, true);
  assert.equal(s.legacyStage, 'hard');
});
t('env: tien to lien tuc, kill thang, legacy thieu duyet khong khoa', () => {
  let r = configFromEnv({ G10_EGRESS_TIERS: 'measure,delta' }); // nhay poll/caps
  assert.equal(active(r.state, 'measure'), true); assert.equal(active(r.state, 'delta'), false);
  r = configFromEnv({ G10_EGRESS_TIERS: 'measure,poll', G10_EGRESS_KILL: 'poll' });
  assert.equal(active(r.state, 'poll'), false);
  r = configFromEnv({ G10_EGRESS_TIERS: TIERS.join(',') });
  assert.equal(active(r.state, 'legacy_lock'), false); assert.ok(r.errors.length);
  r = configFromEnv({ G10_EGRESS_TIERS: TIERS.join(','), G10_LEGACY_LOCK_APPROVED: '1' });
  assert.equal(active(r.state, 'legacy_lock'), true);
});
t('env token la (go nham kill) -> tat het fail-closed', () => {
  const r = configFromEnv({ G10_EGRESS_TIERS: 'measure,poll', G10_EGRESS_KILL: 'pol' });
  assert.ok(r.errors.length);
  for (const tier of TIERS) assert.equal(active(r.state, tier), false);
  assert.equal(configFromEnv(null).errors.length > 0, true);
  assert.equal(configFromEnv({ G10_EGRESS_TIERS: 123 }).errors.length > 0, true);
});
t('ke toan chong cong trung khop DD53/DD67', () => {
  const near = (a, b) => Math.abs(a - b) < 0.15;
  assert.ok(near(harnessReductionPct({ routeReductionPct: 79.4, capsSharePct: 100 }), 66.5));
  assert.ok(near(harnessReductionPct({ routeReductionPct: 88.4, capsSharePct: 100 }), 74.0));
  assert.ok(near(harnessReductionPct({ routeReductionPct: 88.4, capsSharePct: 90 }), 66.6));
  assert.ok(near(harnessReductionPct({ routeReductionPct: 88.4, capsSharePct: 50 }), 37.0));
  assert.throws(() => harnessReductionPct({ routeReductionPct: NaN, capsSharePct: 100 }));
});
t('state rac fail-closed, khong TypeError bat nac', () => {
  assert.equal(canEnable(null, 'measure', EV.measure).ok, false);
  assert.equal(active(null, 'measure'), false);
  assert.equal(raiseCohort(null, 'delta', {}).ok, false);
  assert.throws(() => tripKillSwitch(null, 'delta'));
});

console.log(`\n${pass} PASS, 0 FAIL`);
