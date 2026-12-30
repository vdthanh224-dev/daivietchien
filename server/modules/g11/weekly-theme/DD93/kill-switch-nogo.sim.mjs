// DD93 — Diễn tập staging kill-switch / No-Go epoch tuần chủ đề (Công Bộ).
// Căn cứ: DD84 (cổng G0–G9, thiếu cổng bắt buộc -> lùi nguyên tuần +7 ngày;
// lỗi nặng sau T0 -> kill-switch ẩn lễ/màn tuần, KHÔNG dời epoch ngược,
// tiến độ giữ theo configVersion lúc tuần bắt đầu) + contract DD64
// (createWeeklyTheme, caps weeklyThemeV1, weekKey=configVersion:weekId,
// rewardBudgetRef=null khóa cứng).
//
// Thuần xác định: không Date.now(), không I/O, không ghi máy/server,
// không push/APK, không tự chốt epoch. Mọi epoch/epochApproved trong
// test chỉ là fixture diễn tập; quyết định thật chờ Bệ hạ/Tể Tướng (G0/G9).
import { createWeeklyTheme } from "../DD64/weekly-theme.mock.mjs";

export const GATES = [
  { id: "G0", name: "Phán epoch + đóng băng hoán vị", deadline: "T-5d" },
  { id: "G1", name: "Đồng bộ 38 mã client 111–148 + hash", deadline: "T-72h" },
  { id: "G2", name: "Adapter server theo contract DD64 (caps/router/heroId)", deadline: "T-72h" },
  { id: "G3", name: "Progress + trận đủ điều kiện + sổ chống trùng", deadline: "T-48h" },
  { id: "G4", name: "Quyết hệ tướng miễn phí tuần cũ", deadline: "T-48h" },
  { id: "G5", name: "Lễ đổi cờ + màn tuần hai chip chương (render hai khổ)", deadline: "T-48h" },
  { id: "G6", name: "Suy giảm êm client cũ + kill-switch thử sẵn", deadline: "T-24h" },
  { id: "G7", name: "Kiểm lịch 20 tuần trên cấu hình sắp bật", deadline: "T-24h" },
  { id: "G8", name: "Nghiệm thu lõi + Stop→Play + người trực T0", deadline: "T-2h" },
  { id: "G9", name: "Đặt epochApproved=true, rewardBudgetRef vẫn null", deadline: "T-2h→T0" },
];

const BANGKOK_OFFSET_MS = 7 * 3600_000;
const DAY_MS = 24 * 3600_000;

function fail(code, msg) {
  const e = new Error(`${code}: ${msg}`);
  e.code = code;
  throw e;
}

// 00:00 Asia/Bangkok của epochMonday (thứ Hai) -> epoch ms. Kiểm thứ Hai
// để diễn tập không bao giờ lùi/mở giữa tuần.
export function epochStartMs(epochMonday) {
  if (typeof epochMonday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(epochMonday)) {
    fail("EPOCH_REQUIRED", "epochMonday (YYYY-MM-DD) phải cấp từ cấu hình");
  }
  const [y, m, d] = epochMonday.split("-").map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d);
  const dt = new Date(utcMidnight);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    fail("EPOCH_INVALID_DATE", epochMonday);
  }
  if (dt.getUTCDay() !== 1) fail("EPOCH_NOT_MONDAY", `${epochMonday} không phải thứ Hai`);
  return utcMidnight - BANGKOK_OFFSET_MS;
}

function addDays(epochMonday, days) {
  const ms = epochStartMs(epochMonday) + BANGKOK_OFFSET_MS + days * DAY_MS;
  const t = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`;
}

// Fail-closed: cổng chỉ đạt khi bằng chứng === true; thiếu/undefined/
// giá trị lạ đều tính chưa đạt (DD84: không xét ngoại lệ miệng).
export function evaluateGates(gateStatus = {}) {
  // Dot12: null/mang/rac -> NO_GO du 10 cong thieu, khong TypeError.
  if (!gateStatus || typeof gateStatus !== "object" || Array.isArray(gateStatus)) {
    gateStatus = {};
  }
  const missing = GATES.filter((g) => gateStatus[g.id] !== true).map((g) => g.id);
  const unknown = Object.keys(gateStatus).filter((k) => !GATES.some((g) => g.id === k));
  return {
    decision: missing.length === 0 ? "GO" : "NO_GO",
    passed: GATES.filter((g) => gateStatus[g.id] === true).map((g) => g.id),
    missing,
    unknown, // khóa lạ bị nêu ra, không âm thầm tính là cổng đạt
  };
}

// Lùi nguyên tuần: chỉ dịch epochMonday +7×weeks và tăng configVersion
// tương ứng số vòng No-Go; phe/mã/chương/mốc do roster + luật DD64 giữ.
// weeks phải là số nguyên >=1 — cấm lùi nửa tuần/lùi ngược qua đường này.
export function shiftEpochConfig(config, weeks = 1) {
  if (!Number.isInteger(weeks) || weeks < 1) {
    fail("SHIFT_WEEKS", "chỉ lùi nguyên tuần, weeks là số nguyên >=1");
  }
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    fail("CONFIG_REQUIRED", "config phai la object cau hinh tuan");
  }
  if (!Number.isInteger(config.configVersion) || config.configVersion < 1) {
    fail("CONFIG_VERSION", "configVersion phải là số nguyên >=1");
  }
  return {
    ...config,
    epochMonday: addDays(config.epochMonday, 7 * weeks),
    configVersion: config.configVersion + weeks,
    epochShiftDays: 7 * weeks,
  };
}

// Quyết định trước T0: đủ cổng -> GO giữ epoch; thiếu bất kỳ cổng ->
// NO_GO lùi +7 ngày (một vòng), trình lại, không tự ấn ngày mới là phán.
export function decideBeforeT0(config, gateStatus) {
  const gates = evaluateGates(gateStatus);
  if (gates.decision === "GO") {
    return { ...gates, action: "GO_KEEP_EPOCH", epochShiftDays: 0, config: { ...config } };
  }
  const shifted = shiftEpochConfig(config, 1);
  return {
    ...gates,
    action: "NO_GO_SHIFT_PLUS_7D",
    epochShiftDays: 7,
    requiresReapproval: true, // mỗi lần lùi trình lại Tể Tướng (DD84 mục 1.3)
    config: shifted,
  };
}

// So lịch hai cấu hình (trước/sau lùi): 20 tuần phải giữ weekId/phe/mã/
// chương/mốc, startsAt/endsAt dịch đúng số ngày, weekKey đổi theo version.
export function compareSchedules(beforeCfg, afterCfg, weeks = 20) {
  const before = createWeeklyTheme(beforeCfg);
  const after = createWeeklyTheme(afterCfg);
  const shiftDays = Math.round(
    (epochStartMs(afterCfg.epochMonday) - epochStartMs(beforeCfg.epochMonday)) / DAY_MS);
  const rows = [];
  for (let i = 0; i < weeks; i++) {
    const a = before.weekByIndex(i);
    const b = after.weekByIndex(i);
    rows.push({
      weekId: a.weekId,
      sameWeekId: a.weekId === b.weekId,
      sameFaction: a.factionId === b.factionId,
      sameFeaturedHeroIds: JSON.stringify(a.featuredHeroIds) === JSON.stringify(b.featuredHeroIds),
      sameChapters: JSON.stringify(a.chronicle) === JSON.stringify(b.chronicle),
      sameMilestones: JSON.stringify(a.milestones) === JSON.stringify(b.milestones),
      weekKeyChanged: a.weekKey !== b.weekKey,
      startsShiftDays: Math.round((Date.parse(b.startsAt) - Date.parse(a.startsAt)) / DAY_MS),
      endsShiftDays: Math.round((Date.parse(b.endsAt) - Date.parse(a.endsAt)) / DAY_MS),
      rewardNull: a.rewardBudgetRef === null && b.rewardBudgetRef === null,
    });
  }
  return { shiftDays, rows };
}

// Sự cố quanh T0. Phân biệt cứng hai phía mốc:
// - Trước T0 (nowMs < T0): đường No-Go lùi nguyên tuần, chưa có tuần chạy.
// - Từ T0 (nowMs >= T0): lỗi nặng -> kill-switch (enabled=false), epoch/
//   configVersion GIỮ NGUYÊN, cấm dời ngược/sửa lịch tuần đang chạy;
//   weekKey tiến độ của tuần đang chạy được ghi lại để giữ sổ.
//   Lỗi nhẹ sau T0: theo dõi, không kill, không dời lịch.
export function handleIncident(config, { nowMs, severity, caps, seenWeekKey = null } = {}) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    fail("CONFIG_REQUIRED", "config phai la object cau hinh tuan");
  }
  if (!Number.isFinite(nowMs)) fail("NOW_REQUIRED", "nowMs phải tiêm từ đồng hồ server");
  if (severity !== "severe" && severity !== "minor") {
    fail("SEVERITY", "severity phải là severe hoặc minor");
  }
  const t0 = epochStartMs(config.epochMonday);
  if (nowMs < t0) {
    return {
      phase: "before_t0",
      action: severity === "severe" ? "NO_GO_SHIFT_PLUS_7D" : "MONITOR_BEFORE_T0",
      epochShiftDays: severity === "severe" ? 7 : 0,
      killSwitch: false,
      config: severity === "severe" ? shiftEpochConfig(config, 1) : { ...config },
    };
  }
  // Tuần đang chạy trước khi can thiệp (để khóa tiến độ/seen theo weekKey cũ).
  const running = createWeeklyTheme({ ...config, enabled: true })
    .currentWeek(nowMs, { caps, seenWeekKey });
  const preservedWeekKey = running.week ? running.week.weekKey : null;
  if (severity === "minor") {
    return {
      phase: "after_t0", action: "MONITOR_NO_SHIFT", epochShiftDays: 0,
      killSwitch: false, preservedWeekKey,
      config: { ...config }, current: running,
    };
  }
  const killedCfg = { ...config, enabled: false }; // epoch + configVersion không đổi
  const current = createWeeklyTheme(killedCfg).currentWeek(nowMs, { caps, seenWeekKey });
  return {
    phase: "after_t0",
    action: "KILL_SWITCH_NO_ROLLBACK",
    epochShiftDays: 0,
    rollbackForbidden: true,
    killSwitch: true,
    preservedWeekKey, // sổ (playerId, weekKey, milestone) giữ nguyên khóa này
    config: killedCfg,
    current,
  };
}

// Mở lại sau kill-switch: cùng epoch/configVersion -> cùng tuần/weekKey/mã
// như trước sự cố; lễ hiện lại chỉ khi chưa xem (seenWeekKey chưa khớp).
export function reopenAfterKillSwitch(killedConfig, { nowMs, caps, seenWeekKey = null } = {}) {
  const cfg = { ...killedConfig, enabled: true };
  return {
    action: "REOPEN_SAME_EPOCH",
    epochShiftDays: 0,
    config: cfg,
    current: createWeeklyTheme(cfg).currentWeek(nowMs, { caps, seenWeekKey }),
  };
}

export const MILESTONE_THRESHOLDS = { M1: 1, M2: 3, M3: 5 };

// Phát thưởng trong diễn tập: rewardBudgetRef=null -> không phát, không
// số tiền, dù đã đạt mốc. Kể cả ref khác null cũng không phát ở staging
// (bật thưởng là duyệt riêng sau trần DD21; DD64 còn từ chối cấu hình đó).
export function attemptReward({ rewardBudgetRef = null, milestone, distinctFeatured } = {}) {
  const threshold = MILESTONE_THRESHOLDS[milestone];
  if (threshold === undefined) fail("MILESTONE", "milestone phải là M1/M2/M3");
  const reached = Number.isInteger(distinctFeatured) && distinctFeatured >= threshold;
  if (rewardBudgetRef === null) {
    return { issued: false, reason: "REWARD_BUDGET_NULL", amount: null, milestone, threshold, reached };
  }
  return { issued: false, reason: "REWARD_NOT_ENABLED_IN_STAGING", amount: null, milestone, threshold, reached };
}
