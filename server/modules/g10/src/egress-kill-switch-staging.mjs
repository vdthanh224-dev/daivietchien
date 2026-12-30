// Lan09/20 tang-toc21 (2026-12-31) — G10 DD53/DD67/DD224
// Cong thu tu cat egress + kill-switch staging, hop nhat:
//   DD53 (thu tu do->poll->caps->delta->binary khi can->khoa legacy cuoi)
//   DD67 (so DD36: dich 421 B/luot -88,4%; draft-delta; strip cong catalog)
//   DD224 (egress-sequence.mjs: 6 nac, cohort 5/25/50/100, nguong tat khan)
//   lan18 tang-toc20 (g10_egress.js: env G10_EGRESS_TIERS/KILL, legacy duyet rieng)
// Chi staging: KHONG push, KHONG ghi dich, KHONG cap CT, KHONG bat nac that.
// Mac dinh tat het = duong cu full text, 0 doi hanh vi.
//
// Lo da va so ban cu:
// 1. Env la (go nham ten nac trong KILL) ban lan18 bo qua -> kill khong an
//    (fail-open). Ban nay: token la bat ky o TIERS/KILL -> tat het + bao loi.
// 2. Evidence/metrics truthy rac ("false", NaN, thieu so) ban DD224 co the
//    qua cong / khong trip nguong. Ban nay: boolean phai ===true, so phai
//    finite; thieu so do lien quan khi nang cohort -> dung nang (fail-closed).
// 3. legacy_lock ban DD224 chua khoa bac soft_pvp->hard khi enable. Ban nay:
//    chi len mot bac/lan, moi bac duyet rieng.
// 4. Nac con draft_delta/strip (DD67) gan vao cong binary + kill rieng,
//    strip phai qua cong catalog 5 dieu kien DD67 3.1.
// 5. Go kill-switch phai co dieu tra xong + qua gio cao diem; khong tu mo lai.

export const TIERS = ['measure', 'poll', 'caps_request', 'delta', 'binary', 'legacy_lock'];
export const SUBSTEPS = ['draft_delta', 'strip']; // nac con cua binary (DD67)
export const COHORT_LADDER = [5, 25, 50, 100];
export const LEGACY_STAGES = ['none', 'soft_pvp', 'hard'];

const idx = (t) => TIERS.indexOf(t);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function createState() {
  return {
    enabled: Object.fromEntries(TIERS.map((t) => [t, false])),
    cohortPct: Object.fromEntries(TIERS.map((t) => [t, 0])),
    kill: Object.fromEntries(TIERS.map((t) => [t, false])),
    subEnabled: Object.fromEntries(SUBSTEPS.map((s) => [s, false])),
    subKill: Object.fromEntries(SUBSTEPS.map((s) => [s, false])),
    legacyStage: 'none',
  };
}

function validState(s) {
  return isObj(s) && isObj(s.enabled) && isObj(s.kill) && isObj(s.cohortPct)
    && isObj(s.subEnabled) && isObj(s.subKill) && LEGACY_STAGES.includes(s.legacyStage);
}

// ---- Env (lan18) nhung fail-closed tuyet doi ----
export function configFromEnv(env = {}) {
  const state = createState();
  const errors = [];
  if (!isObj(env)) return { state, errors: ['env khong hop le - tat het'] };
  const parse = (raw, label) => {
    if (raw === undefined || raw === '') return [];
    if (typeof raw !== 'string') { errors.push(`${label} khong phai chuoi`); return null; }
    const toks = raw.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    for (const t of toks) if (!TIERS.includes(t)) errors.push(`${label} token la: ${t}`);
    return toks;
  };
  const tiers = parse(env.G10_EGRESS_TIERS, 'G10_EGRESS_TIERS');
  const kills = parse(env.G10_EGRESS_KILL, 'G10_EGRESS_KILL');
  if (errors.length) return { state, errors }; // token la -> tat het, ke ca kill go nham
  for (const t of kills) state.kill[t] = true;
  // Chi tien to lien tuc tu measure moi co hieu luc (khong nhay nac qua env).
  for (const t of TIERS) {
    if (!tiers.includes(t) || state.kill[t]) break;
    state.enabled[t] = true;
    state.cohortPct[t] = t === 'measure' ? 100 : COHORT_LADDER[0];
  }
  if (state.enabled.legacy_lock && env.G10_LEGACY_LOCK_APPROVED !== '1') {
    state.enabled.legacy_lock = false; state.cohortPct.legacy_lock = 0;
    errors.push('legacy_lock thieu G10_LEGACY_LOCK_APPROVED=1 - khong khoa');
  }
  return { state, errors };
}

export function active(state, tier) {
  if (!validState(state) || !TIERS.includes(tier)) return false;
  for (const t of TIERS.slice(0, idx(tier) + 1))
    if (state.enabled[t] !== true || state.kill[t] === true) return false;
  return true;
}

// ---- Tien quyet tung nac (DD53/DD67/DD224), evidence boolean chat ----
const EVIDENCE = {
  measure: [
    ['schemaChecked', 'chua doi chieu CLIENT_CAPS/diem gui/build that (DD35)'],
    ['noForbiddenLog', 'chua chung minh khong log JWT/IP/tai khoan'],
    ['dailyAggregateStore', 'chua co luu tong hop ngay+TTL qua restart'],
  ],
  poll: [
    ['wsPushOnMatch', 'chua xac nhan tran ghep xong day qua WS ngay (tien quyet cung DD41)'],
    ['baselinePeakHour', 'chua co so nen qua gio cao diem o nac do'],
  ],
  caps_request: [
    ['clientHandlesCapsRequest', 'client chua xu ly CAPS_REQUEST/nhac khong chan choi'],
    ['updateChannelWeakDevices', 'chua chot kenh cap nhat may yeu'],
  ],
  delta: [
    ['mixedRoomTested', 'chua test mixed room delta+legacy'],
    ['realStateMeasured', 'chua do B/luot tren state that da khu thong tin'],
    ['cpuRamMeasured', 'chua do CPU/RAM diff tren runtime that'],
    ['clientDecodeVerified', 'client chua decode delta (lan18 nghan 1)'],
    ['qaPlayed', 'chua choi that nick that qua tran (DD17 hang 1)'],
  ],
  binary: [
    ['clientBinaryVerified', 'chua kiem client that nhan/decode khung binary G10B1'],
  ],
  legacy_lock: [
    ['updateChannelWeakDevices', 'chua co kenh cap nhat may yeu'],
    ['separateApproval', 'khoa legacy can duyet rieng tung bac, duyet thu tu khong thay the'],
  ],
};

export function canEnable(state, tier, evidence = {}) {
  if (!validState(state) || !isObj(evidence))
    return { ok: false, reasons: ['state/evidence khong hop le - fail-closed'] };
  if (!TIERS.includes(tier)) return { ok: false, reasons: [`nac la: ${tier}`] };
  const reasons = [];
  if (state.kill[tier]) reasons.push(`kill-switch ${tier} dang bat`);
  for (const prev of TIERS.slice(0, idx(tier)))
    if (!active(state, prev)) reasons.push(`chua bat nac truoc: ${prev}`);
  for (const [key, msg] of EVIDENCE[tier])
    if (evidence[key] !== true) reasons.push(msg);
  if (tier === 'binary') {
    const needed = (isNum(evidence.deltaBytesPerTurn) && evidence.deltaBytesPerTurn >= 800)
      || (isNum(evidence.projectedEgressGbMonth) && evidence.projectedEgressGbMonth > 100)
      || evidence.newClientBinaryCohort === true;
    if (!needed) reasons.push('binary chua can: delta <800, egress du phong <=100GB/thang, khong cohort moi co binary -> hoan (DD53/DD67)');
  }
  if (tier === 'legacy_lock') {
    if (!isNum(evidence.measuredDays) || evidence.measuredDays < 7)
      reasons.push('chua do du 7 ngay % legacy (DD17/DD35)');
    if (evidence.legacyEgressNegligible === true)
      reasons.push('egress legacy khong dang ke -> dung o nhac, khong khoa (DD53)');
    if (evidence.legacyEgressNegligible !== false && evidence.legacyEgressNegligible !== true)
      reasons.push('chua co so do egress legacy dang ke hay khong - fail-closed');
  }
  return { ok: reasons.length === 0, reasons };
}

export function enableTier(state, tier, evidence = {}) {
  const gate = canEnable(state, tier, evidence);
  if (!gate.ok) return { ok: false, reasons: gate.reasons };
  state.enabled[tier] = true;
  state.cohortPct[tier] = tier === 'measure' ? 100 : COHORT_LADDER[0];
  if (tier === 'legacy_lock' && state.legacyStage === 'none') state.legacyStage = 'soft_pvp';
  return { ok: true, cohortPct: state.cohortPct[tier], reasons: [] };
}

// Khoa legacy len bac hard: mot bac/lan, duyet rieng lai, so do sau soft.
export function raiseLegacyStage(state, evidence = {}) {
  if (!validState(state) || !isObj(evidence)) return { ok: false, reasons: ['state/evidence khong hop le'] };
  if (!active(state, 'legacy_lock')) return { ok: false, reasons: ['legacy_lock chua bat'] };
  if (state.legacyStage !== 'soft_pvp') return { ok: false, reasons: [`bac hien tai ${state.legacyStage}, khong nhay bac`] };
  const reasons = [];
  if (evidence.separateApproval !== true) reasons.push('len khoa cung can duyet rieng bac hard');
  if (evidence.churnUpAfterSoftLock !== false) reasons.push('chua chung minh bo game khong tang sau khoa mem');
  if (evidence.legacyShareStillHigh !== false) reasons.push('chua chung minh % legacy da thap');
  if (reasons.length) return { ok: false, reasons };
  state.legacyStage = 'hard';
  return { ok: true, legacyStage: 'hard', reasons: [] };
}

// ---- Nac con draft_delta / strip (DD67 buoc 4-5) ----
export function canStrip(evidence = {}) {
  if (!isObj(evidence)) evidence = {};
  const req = [
    ['catalogCoversAllIds', 'catalog build chua bao phu het id/dinh nghia truoc tran'],
    ['onlyTrulyStaticStripped', 'chua tach truong tinh that vs bien the su kien/skin/server ghi de'],
    ['catalogVerHandshake', 'chua handshake catalogVer luc join/reconnect'],
    ['missingDescPlaceholderCounted', 'chua co placeholder+dem thieu, khong bia mo ta'],
    ['domainSwitchFullResync', 'doi mien tinh<->bo-tinh chua bat full resync mien moi'],
  ];
  const reasons = req.filter(([k]) => evidence[k] !== true).map(([, m]) => m);
  return { ok: reasons.length === 0, reasons };
}

export function enableSubstep(state, sub, evidence = {}) {
  if (!validState(state) || !SUBSTEPS.includes(sub) || !isObj(evidence))
    return { ok: false, reasons: ['state/nac con/evidence khong hop le - fail-closed'] };
  const reasons = [];
  if (!active(state, 'binary')) reasons.push('nac binary chua bat - nac con nam im');
  if (state.subKill[sub]) reasons.push(`kill-switch ${sub} dang bat`);
  if (sub === 'strip') reasons.push(...canStrip(evidence).reasons);
  if (sub === 'draft_delta' && evidence.draftMixedTested !== true)
    reasons.push('chua test mixed room draft delta + legacy');
  if (reasons.length) return { ok: false, reasons };
  state.subEnabled[sub] = true;
  return { ok: true, reasons: [] };
}

// ---- Nguong tat khan (DD53 muc 4 / DD67 muc 4), so thieu = dung nang ----
const REQUIRED_METRICS = {
  measure: [],
  poll: ['pollDetectP95DeltaSec'],
  caps_request: [],
  delta: ['resyncPct', 'p95Ms'],
  binary: ['resyncPct', 'p95Ms', 'draftResyncPct', 'catalogMismatchJoinPct', 'targetBytesPerTurn'],
  legacy_lock: [],
};

export function evaluateThresholds(tier, m = {}) {
  if (!TIERS.includes(tier) || !isObj(m))
    return { trip: true, reasons: ['nac/metrics khong hop le - dung nang fail-closed'] };
  const reasons = [];
  for (const k of REQUIRED_METRICS[tier])
    if (!isNum(m[k])) reasons.push(`thieu so do ${k} - dung nang fail-closed`);
  if (reasons.length) return { trip: true, reasons };
  const sustained = m.sustainedPeakHour === true;
  if (tier === 'measure' && (m.forbiddenFieldInReport === true || m.meterErrors === true))
    reasons.push('dem lo truong cam/gay loi -> countingEnabled=false');
  if (tier === 'poll' && (m.pollDetectP95DeltaSec > 3 || m.queueAbandonUp === true))
    reasons.push('tre phat hien tran p95 +>3s hoac bo hang tang -> nextPollMs=2000');
  if (tier === 'caps_request' && (m.remindMidMatch === true || m.capsMisclassifiedLegacy === true))
    reasons.push('nhac giua tran/khai dung van tinh legacy -> killSwitch=true');
  if (tier === 'delta' || tier === 'binary') {
    if (m.resyncPct > 5 && sustained) reasons.push('resync >5% ben qua gio cao diem -> tat cohort ve full');
    if (m.confirmedDisplayError === true) reasons.push('ca sai hien thi xac nhan do delta -> tat cohort ngay');
    if (m.p95Ms > 300 && sustained) reasons.push('p95 >300ms ben vung -> tat cohort');
  }
  if (tier === 'binary') {
    if (m.draftResyncPct > 5 || m.confirmedDraftError === true) reasons.push('resync draft >5%/sai picks-bans -> tat draft_delta');
    if (m.catalogMismatchJoinPct > 1) reasons.push('lech catalog >1% join -> dung mo rong bo tinh');
    if (m.missingDescConfirmed === true) reasons.push('o thieu mo ta xac nhan -> tat strip ngay, khong cho 1%');
    if (m.targetBytesPerTurn >= 800) reasons.push('dich do that khong duoi 800 B/luot -> dung mo rong, xet lai');
  }
  if (tier === 'legacy_lock' && (m.legacyShareStillHigh === true || m.churnUpAfterSoftLock === true))
    reasons.push('legacy con cao/bo game tang -> khong len khoa cung, xet go khoa mem');
  return { trip: reasons.length > 0, reasons };
}

export function raiseCohort(state, tier, metrics = {}) {
  if (!validState(state) || !TIERS.includes(tier) || !isObj(metrics))
    return { ok: false, reasons: ['state/nac/metrics khong hop le - fail-closed'] };
  if (!active(state, tier)) return { ok: false, reasons: [`${tier} chua bat hoac dang kill`] };
  const cur = COHORT_LADDER.indexOf(state.cohortPct[tier]);
  if (cur < 0 || cur === COHORT_LADDER.length - 1)
    return { ok: false, reasons: ['da o cohort toi da/khong hop le'] };
  if (metrics.peakHourPassed !== true)
    return { ok: false, reasons: ['chua qua it nhat mot gio cao diem o cohort hien tai'] };
  const stop = evaluateThresholds(tier, metrics);
  if (stop.trip) return { ok: false, reasons: stop.reasons };
  state.cohortPct[tier] = COHORT_LADDER[cur + 1]; // dung mot bac
  return { ok: true, cohortPct: state.cohortPct[tier], reasons: [] };
}

// ---- Kill-switch: tat nac do + nac sau phu thuoc, giu nac truoc ----
export function tripKillSwitch(state, tier) {
  if (!validState(state) || !TIERS.includes(tier))
    throw new Error('state/nac khong hop le - fail-closed');
  state.kill[tier] = true;
  for (const t of TIERS.slice(idx(tier))) { state.enabled[t] = false; state.cohortPct[t] = 0; }
  if (idx(tier) <= idx('binary')) for (const s of SUBSTEPS) state.subEnabled[s] = false;
  if (tier === 'legacy_lock') state.legacyStage = 'none';
  return state;
}

export function tripSubKill(state, sub) {
  if (!validState(state) || !SUBSTEPS.includes(sub)) throw new Error('state/nac con khong hop le');
  state.subKill[sub] = true; state.subEnabled[sub] = false;
  return state;
}

// Go kill: chi khi dieu tra xong + qua gio cao diem sach; bat lai tu cohort 5%.
export function clearKillSwitch(state, tier, evidence = {}) {
  if (!validState(state) || !TIERS.includes(tier) || !isObj(evidence))
    return { ok: false, reasons: ['state/nac/evidence khong hop le'] };
  const reasons = [];
  if (evidence.rootCauseFixed !== true) reasons.push('chua dieu tra/sua xong nguyen nhan trip');
  if (evidence.cleanPeakHour !== true) reasons.push('chua qua gio cao diem sach sau sua');
  if (reasons.length) return { ok: false, reasons };
  state.kill[tier] = false;
  return { ok: true, reasons: [] }; // khong tu bat lai; enableTier rieng tu 5%
}

// Thu tu rollback toan bo: nguoc nac, legacy_lock truoc tien.
export const ROLLBACK_ORDER = [...TIERS].reverse();

// Ke toan chong cong trung DD53/DD67: poll/draft tach be, khong cong vao state.
export function harnessReductionPct(input = {}) {
  const { stateSharePct = 83.7, routeReductionPct, capsSharePct } =
    isObj(input) ? input : {};
  for (const v of [stateSharePct, routeReductionPct, capsSharePct])
    if (!isNum(v) || v < 0 || v > 100) throw new Error('phan tram ngoai [0,100]');
  return (stateSharePct / 100) * (routeReductionPct / 100) * (capsSharePct / 100) * 100;
}
