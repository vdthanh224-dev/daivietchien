// DD93 test — diễn tập kill-switch/No-Go epoch tuần chủ đề (staging thuần).
// Căn cứ DD84 (G0–G9, lùi nguyên tuần, sau T0 kill-switch không dời ngược)
// + contract DD64. Roster đọc trực tiếp CSV DD48, không gõ tay mã/phe.
// Epoch 2027-01-04 + epochApproved=true CHỈ là fixture diễn tập để chạy
// kịch bản sau T0; không phải phán chốt epoch (G0/G9 chờ Bệ hạ/Tể Tướng).
import { readFileSync } from "node:fs";
import { createWeeklyTheme, REQUIRED_CAP } from "../DD64/weekly-theme.mock.mjs";
import {
  GATES, evaluateGates, shiftEpochConfig, decideBeforeT0, compareSchedules,
  handleIncident, reopenAfterKillSwitch, attemptReward, epochStartMs,
} from "./kill-switch-nogo.sim.mjs";

let pass = 0, fail = 0;
function ok(name, cond, extra = "") {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
}
function throwsCode(name, code, fn) {
  try { fn(); ok(name, false, "không ném lỗi"); }
  catch (e) { ok(name, e.code === code, `code=${e.code} msg=${e.message}`); }
}
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const DD48 = new URL("../DD48/", import.meta.url);
function csv(file) {
  const lines = readFileSync(new URL(file, DD48), "utf8").trim().split(/\r?\n/);
  const head = lines[0].split(",");
  return lines.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [head[i], v])));
}
const FACTION_ID = { "Hồng Bàng": "hong-bang", "Thăng Long": "thang-long", "Đông A": "dong-a", "Cận Đại": "can-dai" };
const pheChuong = csv("bang-anh-xa-phe-chuong.csv");
const tuong = csv("bang-anh-xa-tuong-100.csv").sort((a, b) => +a.poolIndex - +b.poolIndex);
const factions = pheChuong.map((r) => ({
  factionId: FACTION_ID[r.faction],
  factionName: r.faction,
  chapters: [+r.chapter_thuong, +r.chapter_ha],
  heroes: tuong.filter((t) => t.faction === r.faction)
    .map((t) => ({ heroId: +t.heroId, chapter: +t.chapter })),
}));

const baseCfg = {
  epochMonday: "2027-01-04", // fixture đề xuất DD48/DD84 kịch bản A, CHƯA phán
  epochApproved: true, // chỉ trong diễn tập; thật chờ G0/G9
  timezone: "Asia/Bangkok", configVersion: 1, chronicleVersion: 2,
  enabled: true, rewardBudgetRef: null, factions,
};
const allPass = Object.fromEntries(GATES.map((g) => [g.id, true]));
const T0 = epochStartMs(baseCfg.epochMonday);
const HOUR = 3600_000;

// 1) Đủ cổng -> GO giữ epoch; thiếu từng cổng một -> No-Go lùi +7.
const go = decideBeforeT0(baseCfg, allPass);
ok("du-g0-g9-go-giu-epoch", go.decision === "GO" && go.action === "GO_KEEP_EPOCH" &&
  go.epochShiftDays === 0 && go.config.epochMonday === "2027-01-04" &&
  go.config.configVersion === 1 && go.missing.length === 0);
for (const g of GATES) {
  const d = decideBeforeT0(baseCfg, { ...allPass, [g.id]: false });
  ok(`thieu-${g.id.toLowerCase()}-nogo-lui-7-ngay`,
    d.decision === "NO_GO" && eq(d.missing, [g.id]) &&
    d.action === "NO_GO_SHIFT_PLUS_7D" && d.epochShiftDays === 7 &&
    d.config.epochMonday === "2027-01-11" && d.config.configVersion === 2 &&
    d.requiresReapproval === true);
}
// Fail-closed: không khai bằng chứng = chưa đạt; khóa lạ không tính cổng.
const empty = evaluateGates({});
ok("khong-khai-bang-chung-fail-closed-nogo", empty.decision === "NO_GO" &&
  empty.missing.length === 10 && empty.passed.length === 0);
const weird = evaluateGates({ ...allPass, G1: "yes", GX: true });
ok("bang-chung-khong-phai-true-va-khoa-la-khong-dat", weird.decision === "NO_GO" &&
  eq(weird.missing, ["G1"]) && eq(weird.unknown, ["GX"]));
const multi = decideBeforeT0(baseCfg, { ...allPass, G1: false, G6: false, G8: undefined });
ok("thieu-nhieu-cong-liet-ke-du-van-chi-lui-mot-vong", eq(multi.missing, ["G1", "G6", "G8"]) &&
  multi.config.epochMonday === "2027-01-11" && multi.config.configVersion === 2);

// 2) Lùi +7 giữ nguyên phe/mã/chương/mốc cả 20 tuần, chỉ ngày + weekKey đổi.
const shiftedCfg = decideBeforeT0(baseCfg, { ...allPass, G1: false }).config;
const cmp = compareSchedules(baseCfg, shiftedCfg, 20);
ok("lui-7-ngay-lich-dich-dung-7", cmp.shiftDays === 7 &&
  cmp.rows.every((r) => r.startsShiftDays === 7 && r.endsShiftDays === 7));
ok("lui-7-ngay-giu-phe-ma-chuong-moc-20-tuan", cmp.rows.length === 20 && cmp.rows.every((r) =>
  r.sameWeekId && r.sameFaction && r.sameFeaturedHeroIds && r.sameChapters &&
  r.sameMilestones && r.weekKeyChanged && r.rewardNull));
const w0a = createWeeklyTheme(baseCfg).weekByIndex(0);
const w0b = createWeeklyTheme(shiftedCfg).weekByIndex(0);
ok("tuan-dau-sau-lui-van-hong-bang-101-110", w0b.factionId === "hong-bang" &&
  eq(w0b.featuredHeroIds, [101, 102, 103, 104, 105, 106, 107, 108, 109, 110]) &&
  w0b.startsAt === "2027-01-11T00:00:00+07:00" && w0a.weekKey === "1:GT06-W000" &&
  w0b.weekKey === "2:GT06-W000");
// Lùi vòng hai (vẫn thiếu cổng ở mốc mới): +7 nữa thành 2027-01-18, lịch giữ.
const twice = decideBeforeT0(shiftedCfg, { ...allPass, G2: false }).config;
const cmp2 = compareSchedules(baseCfg, twice, 20);
ok("lui-vong-hai-2027-01-18-giu-lich", twice.epochMonday === "2027-01-18" &&
  twice.configVersion === 3 && cmp2.shiftDays === 14 &&
  cmp2.rows.every((r) => r.sameFaction && r.sameFeaturedHeroIds && r.weekKeyChanged));
// Cấm lùi nửa tuần/lùi ngược qua shift.
throwsCode("cam-lui-nua-tuan", "SHIFT_WEEKS", () => shiftEpochConfig(baseCfg, 0.5));
throwsCode("cam-lui-nguoc", "SHIFT_WEEKS", () => shiftEpochConfig(baseCfg, -1));
throwsCode("epoch-khong-thu-hai-bi-tu-choi", "EPOCH_NOT_MONDAY",
  () => shiftEpochConfig({ ...baseCfg, epochMonday: "2027-01-05" }, 1));

// 3) Lỗi sau T0 -> kill-switch, không dời ngược, giữ weekKey tiến độ.
const nowAfterT0 = T0 + 9 * HOUR; // thứ Hai 09:00 giờ VN tuần W000
const incident = handleIncident(baseCfg,
  { nowMs: nowAfterT0, severity: "severe", caps: [REQUIRED_CAP] });
ok("loi-nang-sau-t0-kill-switch-khong-doi-epoch",
  incident.phase === "after_t0" && incident.action === "KILL_SWITCH_NO_ROLLBACK" &&
  incident.killSwitch === true && incident.epochShiftDays === 0 &&
  incident.rollbackForbidden === true &&
  incident.config.epochMonday === "2027-01-04" &&
  incident.config.configVersion === 1 && incident.config.enabled === false);
ok("kill-switch-an-toan-bo-le-man-tuan",
  incident.current.state === "disabled" && incident.current.week === null &&
  incident.current.ceremony === null &&
  incident.current.ceremonyDecision.reason === "KILL_SWITCH" &&
  incident.current.rewardBudgetRef === null);
ok("kill-switch-giu-weekkey-tien-do-tuan-dang-chay",
  incident.preservedWeekKey === "1:GT06-W000");
// Ngay tại T0 đã là phía sau mốc: kill-switch, không còn đường lùi.
const atT0 = handleIncident(baseCfg, { nowMs: T0, severity: "severe", caps: [REQUIRED_CAP] });
ok("dung-t0-la-sau-moc-kill-switch", atT0.phase === "after_t0" &&
  atT0.action === "KILL_SWITCH_NO_ROLLBACK" && atT0.epochShiftDays === 0);
// 1ms trước T0 vẫn là No-Go lùi nguyên tuần.
const justBefore = handleIncident(baseCfg,
  { nowMs: T0 - 1, severity: "severe", caps: [REQUIRED_CAP] });
ok("truoc-t0-1ms-van-nogo-lui-7", justBefore.phase === "before_t0" &&
  justBefore.action === "NO_GO_SHIFT_PLUS_7D" && justBefore.killSwitch === false &&
  justBefore.config.epochMonday === "2027-01-11" && justBefore.config.configVersion === 2);
// Lỗi nhẹ sau T0: theo dõi, không kill, không dời lịch, lễ vẫn theo caps.
const minor = handleIncident(baseCfg,
  { nowMs: nowAfterT0, severity: "minor", caps: [REQUIRED_CAP] });
ok("loi-nhe-sau-t0-theo-doi-khong-kill-khong-doi",
  minor.action === "MONITOR_NO_SHIFT" && minor.killSwitch === false &&
  minor.epochShiftDays === 0 && minor.config.enabled === true &&
  minor.current.ceremonyDecision.reason === "NEW_WEEK_WITH_CAPS");
throwsCode("severity-la-bi-tu-choi", "SEVERITY",
  () => handleIncident(baseCfg, { nowMs: nowAfterT0, severity: "critical" }));
// Tuần sau (W001) lỗi nặng: weekKey giữ đúng tuần đang chạy, epoch không đổi.
const incidentW1 = handleIncident(baseCfg,
  { nowMs: T0 + 7 * 24 * HOUR + HOUR, severity: "severe", caps: [REQUIRED_CAP] });
ok("loi-nang-tuan-w001-giu-weekkey-w001",
  incidentW1.preservedWeekKey === "1:GT06-W001" &&
  incidentW1.config.epochMonday === "2027-01-04" && incidentW1.epochShiftDays === 0);
// Mở lại sau kill-switch: cùng epoch/tuần/mã; chưa xem thì lễ hiện, đã xem thì ẩn.
const reopened = reopenAfterKillSwitch(incident.config,
  { nowMs: nowAfterT0 + HOUR, caps: [REQUIRED_CAP] });
ok("mo-lai-sau-kill-switch-cung-tuan-cung-ma",
  reopened.action === "REOPEN_SAME_EPOCH" && reopened.epochShiftDays === 0 &&
  reopened.current.week.weekKey === "1:GT06-W000" &&
  eq(reopened.current.week.featuredHeroIds, w0a.featuredHeroIds) &&
  reopened.current.ceremonyDecision.reason === "NEW_WEEK_WITH_CAPS");
const reopenedSeen = reopenAfterKillSwitch(incident.config,
  { nowMs: nowAfterT0 + HOUR, caps: [REQUIRED_CAP], seenWeekKey: "1:GT06-W000" });
ok("mo-lai-da-xem-le-khong-hien-lai", reopenedSeen.current.ceremony === null &&
  reopenedSeen.current.ceremonyDecision.reason === "ALREADY_SEEN");

// 4) Client cũ ẩn lễ êm; client mới hiện một lần/tuần.
const theme = createWeeklyTheme(baseCfg);
for (const [name, caps] of [["khong-khai", undefined], ["mang-rong", []],
                            ["caps-khac", ["draftGzip"]], ["sai-dang", "weeklyThemeV1"],
                            ["object-false", { weeklyThemeV1: false }]]) {
  const r = theme.currentWeek(nowAfterT0, { caps });
  ok(`client-cu-an-le-${name}`, r.state === "ok" &&
    r.visibility === "ceremony_hidden_legacy" && r.ceremony === null &&
    r.ceremonyDecision.reason === "MISSING_CAPS" &&
    eq(r.week.featuredHeroIds, w0a.featuredHeroIds) && r.rewardBudgetRef === null);
}
const shown = theme.currentWeek(nowAfterT0, { caps: { [REQUIRED_CAP]: true } });
ok("client-moi-du-caps-hien-le-bo-qua-duoc", shown.ceremonyDecision.show === true &&
  shown.ceremony.skippable === true && shown.ceremony.showOncePerWeek === true &&
  shown.ceremony.redDot === false && !("rewardBudgetRef" in shown.ceremony) &&
  !("reward" in shown.ceremony));
const seen = theme.currentWeek(nowAfterT0,
  { caps: [REQUIRED_CAP], seenWeekKey: w0a.weekKey });
ok("da-xem-le-an-em", seen.ceremony === null &&
  seen.ceremonyDecision.reason === "ALREADY_SEEN");
// Epoch chưa phán (thật, ngoài fixture): preview, không lễ kể cả đủ caps.
const preview = createWeeklyTheme({ ...baseCfg, epochApproved: false })
  .currentWeek(nowAfterT0, { caps: [REQUIRED_CAP] });
ok("epoch-chua-phan-khong-le", preview.state === "preview_epoch_not_approved" &&
  preview.ceremony === null && preview.ceremonyDecision.reason === "EPOCH_NOT_APPROVED");

// 5) rewardBudgetRef=null -> không phát thưởng dù đạt mốc M1–M3.
for (const [milestone, distinct] of [["M1", 1], ["M2", 3], ["M3", 5], ["M3", 10]]) {
  const r = attemptReward({ rewardBudgetRef: null, milestone, distinctFeatured: distinct });
  ok(`thuong-null-khong-phat-${milestone}-${distinct}tuong`,
    r.issued === false && r.reason === "REWARD_BUDGET_NULL" &&
    r.amount === null && r.reached === true);
}
const notReached = attemptReward({ rewardBudgetRef: null, milestone: "M3", distinctFeatured: 2 });
ok("chua-dat-moc-cung-khong-phat", notReached.issued === false &&
  notReached.reached === false && notReached.amount === null);
const stagingRef = attemptReward(
  { rewardBudgetRef: "budget-x", milestone: "M1", distinctFeatured: 1 });
ok("staging-co-ref-cung-khong-phat", stagingRef.issued === false &&
  stagingRef.reason === "REWARD_NOT_ENABLED_IN_STAGING" && stagingRef.amount === null);
throwsCode("cau-hinh-cap-thuong-bi-dd64-tu-choi", "REWARD_NOT_ENABLED",
  () => createWeeklyTheme({ ...baseCfg, rewardBudgetRef: "budget-x" }));
ok("payload-tuan-va-kill-switch-thuong-deu-null",
  w0a.rewardBudgetRef === null && w0b.rewardBudgetRef === null &&
  shown.rewardBudgetRef === null && incident.current.rewardBudgetRef === null &&
  eq(w0a.milestones, { M1: 1, M2: 3, M3: 5 }));

console.log(`TỔNG: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
