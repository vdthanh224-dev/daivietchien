// Test G11 epoch tuần chủ đề — biên tuần + provisional fail-closed.
// Ngày trong file này CHỈ là fixture test, không phải ngày phát hành.
// Chạy: node test_weekly_theme_epoch_g11.mjs (exit 0 = PASS hết)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  createWeeklyThemeEpoch, epochGate, factionsFromHeroPool,
  isValidEpochMonday, shiftEpochByWeeks, stripEpochDates,
  validateEpochTransition, weeklyThemeConfigFromEnv,
  EPOCH_RELEASE_QUESTION,
} from "./weekly_theme_epoch_g11.js";

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log(`PASS ${name}`); };
const FIXTURE_MONDAY = "2027-01-04"; // fixture khớp lịch DD48, KHÔNG ấn ngày
const startMs = Date.parse(`${FIXTURE_MONDAY}T00:00:00+07:00`);
const WEEK = 7 * 24 * 3600_000;

// Roster tổng hợp xác định (test tự chứa khi push): 4 phe × 25, mã duy nhất.
const POOL_FACTIONS = ["HONG_BANG", "THANG_LONG", "DONG_A", "CAN_DAI"];
const syntheticPool = Array.from({ length: 100 }, (_, i) => ({
  poolIndex: i + 1, faction: POOL_FACTIONS[Math.floor(i / 25)], heroId: 1001 + i,
}));
const factions = factionsFromHeroPool(syntheticPool);
const provisional = { epochStatus: "provisional", epochMonday: null, epochApproved: false, configVersion: 1, chronicleVersion: 2, factions };
const approved = { epochStatus: "approved", epochMonday: FIXTURE_MONDAY, epochApproved: true, configVersion: 2, chronicleVersion: 2, factions };
const caps = ["weeklyThemeV1"];
const noDateLeak = (payload) => {
  const s = JSON.stringify(payload);
  assert.ok(!/startsAt|endsAt|epochMonday|nextStartsAt/.test(s), `lộ khóa ngày: ${s}`);
  assert.ok(!s.includes(FIXTURE_MONDAY), `lộ ngày fixture: ${s}`);
};

// --- Provisional: mặc định tạm, ẩn tuyệt đối, hỏi lại khi phát hành ---
t("mac-dinh-env-rong-provisional-an-tuyet-doi", () => {
  const cfg = weeklyThemeConfigFromEnv({}, { factions });
  assert.equal(cfg.epochStatus, "provisional");
  assert.equal(cfg.epochMonday, null);
  const theme = createWeeklyThemeEpoch(cfg);
  assert.equal(theme.gate.askAgainAtRelease, true);
  for (const now of [0, startMs - 1, startMs, startMs + 52 * WEEK]) {
    const p = theme.currentWeek(now, { caps });
    assert.equal(p.state, "preview_epoch_provisional");
    assert.equal(p.ceremony, null);
    assert.equal(p.week, null);
    assert.equal(p.recordSeen, false);
    assert.equal(p.recordProgress, false);
    assert.equal(p.rewardBudgetRef, null);
    noDateLeak(p);
  }
});
t("thieu-mot-trong-ba-dieu-kien-van-tam", () => {
  const variants = [
    { ...approved, epochStatus: "provisional" },
    { ...approved, epochStatus: "Approved" },
    { ...approved, epochApproved: false },
    { ...approved, epochApproved: "true" },
    { ...approved, epochMonday: null },
    { ...approved, epochMonday: "2027-01-05" }, // thứ Ba fixture
    { ...approved, epochMonday: "2027-02-30" }, // ngày không tồn tại
    { ...approved, epochMonday: `${FIXTURE_MONDAY}T00:00:00+07:00` },
    null, undefined, 42, "approved",
  ];
  for (const cfg of variants) {
    assert.equal(epochGate(cfg).open, false, JSON.stringify(cfg));
    const p = createWeeklyThemeEpoch(cfg?.factions ? cfg : { ...provisional, ...cfg })
      .currentWeek(startMs + WEEK, { caps });
    assert.equal(p.ceremony, null);
    noDateLeak(p);
  }
});
t("cau-hoi-lai-khi-phat-hanh-co-san", () => {
  assert.match(EPOCH_RELEASE_QUESTION, /thứ Hai nào/);
  assert.match(EPOCH_RELEASE_QUESTION, /vẫn để tạm/);
});
t("kill-switch-va-cau-hinh-hong-an-toan-bo", () => {
  for (const cfg of [
    { ...approved, enabled: false },
    { ...approved, enabled: "false" },
    { ...approved, timezone: "UTC" },
    { ...approved, rewardBudgetRef: "ngan-sach-x" },
    { ...approved, configVersion: 0 },
    { ...approved, chronicleVersion: "2" },
  ]) {
    const p = createWeeklyThemeEpoch(cfg).currentWeek(startMs, { caps });
    assert.equal(p.state, "disabled");
    assert.equal(p.ceremony, null);
    assert.equal(p.recordProgress, false);
    noDateLeak(p);
  }
});
t("env-nghiem-gia-tri-la-khong-doan", () => {
  const full = {
    WEEKLY_THEME_EPOCH_STATUS: "approved",
    WEEKLY_THEME_EPOCH_MONDAY: FIXTURE_MONDAY,
    WEEKLY_THEME_EPOCH_APPROVED: "true",
    WEEKLY_THEME_CONFIG_VERSION: "2",
  };
  const ok = createWeeklyThemeEpoch(weeklyThemeConfigFromEnv(full, { factions }));
  assert.equal(ok.currentWeek(startMs, { caps }).ceremonyDecision.show, true);
  for (const bad of [
    { ...full, WEEKLY_THEME_EPOCH_APPROVED: "1" },
    { ...full, WEEKLY_THEME_ENABLED: "yes" },
    { ...full, WEEKLY_THEME_CONFIG_VERSION: "hai" },
    { ...full, WEEKLY_THEME_REWARD_BUDGET_REF: "x" },
  ]) {
    const p = createWeeklyThemeEpoch(weeklyThemeConfigFromEnv(bad, { factions }))
      .currentWeek(startMs, { caps });
    assert.equal(p.state, "disabled");
    assert.equal(p.ceremonyDecision.reason, "CONFIG_INVALID");
    noDateLeak(p);
  }
  // Env chỉ ấn ngày mà thiếu approved: vẫn tạm, không lộ ngày.
  const onlyDate = createWeeklyThemeEpoch(weeklyThemeConfigFromEnv(
    { WEEKLY_THEME_EPOCH_MONDAY: FIXTURE_MONDAY }, { factions }));
  noDateLeak(onlyDate.currentWeek(startMs + WEEK, { caps }));
});

// --- Biên tuần (approved fixture): [thứ Hai 00:00 +07, thứ Hai sau) ---
const theme = createWeeklyThemeEpoch(approved);
t("bien-epoch-truoc-dung-sau-1ms", () => {
  const before = theme.currentWeek(startMs - 1, { caps });
  assert.equal(before.state, "before_epoch");
  assert.equal(before.ceremony, null);
  assert.equal(before.nextStartsAt, `${FIXTURE_MONDAY}T00:00:00+07:00`);
  assert.equal(before.recordProgress, false);
  const at = theme.currentWeek(startMs, { caps });
  assert.equal(at.week.weekId, "GT06-W000");
  assert.equal(at.week.startsAt, `${FIXTURE_MONDAY}T00:00:00+07:00`);
  assert.equal(at.week.endsAt, "2027-01-11T00:00:00+07:00");
  assert.equal(at.ceremonyDecision.reason, "NEW_WEEK_WITH_CAPS");
});
t("bien-chu-nhat-235959999-sang-thu-hai-000000", () => {
  const sundayEnd = Date.parse("2027-01-10T23:59:59.999+07:00");
  assert.equal(theme.currentWeek(sundayEnd, { caps }).week.weekId, "GT06-W000");
  assert.equal(theme.currentWeek(sundayEnd + 1, { caps }).week.weekId, "GT06-W001");
  // 00:00 thứ Hai VN = 17:00 UTC Chủ nhật: đồng hồ UTC không được lệch tuần.
  assert.equal(Date.parse("2027-01-10T17:00:00Z"), sundayEnd + 1);
  assert.equal(theme.currentWeek(startMs + WEEK - 1, { caps }).week.weekIndex, 0);
  assert.equal(theme.currentWeek(startMs + WEEK, { caps }).week.weekIndex, 1);
});
t("xoay-phe-chuong-va-cua-so-truot", () => {
  const weeks = Array.from({ length: 5 }, (_, i) => theme.previewWeekByIndex(i));
  assert.deepEqual(weeks.map((w) => w.factionId),
    ["hong-bang", "thang-long", "dong-a", "can-dai", "hong-bang"]);
  assert.deepEqual(weeks.map((w) => w.chronicle.thuong.chapter), [1, 3, 5, 7, 1]);
  assert.deepEqual(weeks.map((w) => w.offset), [0, 0, 0, 0, 10]);
  assert.equal(weeks[4].featuredHeroIds[0], factions[0].heroes[10].heroId);
  assert.deepEqual(weeks[4].chronicle.thuong.featuredHeroIds.length +
    weeks[4].chronicle.ha.featuredHeroIds.length, 10);
});
t("chu-ky-20-tuan-moi-tuong-dung-2-lan", () => {
  const counts = new Map(), factionWeeks = new Map();
  for (let i = 0; i < 20; i++) {
    const w = theme.previewWeekByIndex(i);
    assert.equal(new Set(w.featuredHeroIds).size, 10);
    factionWeeks.set(w.factionId, (factionWeeks.get(w.factionId) ?? 0) + 1);
    for (const id of w.featuredHeroIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  assert.equal(counts.size, 100);
  assert.ok([...counts.values()].every((n) => n === 2));
  assert.ok([...factionWeeks.values()].every((n) => n === 5));
  const w20 = theme.previewWeekByIndex(20);
  assert.deepEqual(w20.featuredHeroIds, theme.previewWeekByIndex(0).featuredHeroIds);
  assert.equal(w20.weekId, "GT06-W020"); // khép chu kỳ nhưng khóa tuần vẫn duy nhất
  assert.notEqual(w20.weekKey, theme.previewWeekByIndex(0).weekKey);
});
t("bien-nam-nhuan-va-vat-nam", () => {
  // 2028-02-28 là thứ Hai, tuần chứa 29/02 (năm nhuận) kết thúc 2028-03-06.
  const leap = createWeeklyThemeEpoch({ ...approved, epochMonday: "2028-02-28" });
  const leapStart = Date.parse("2028-02-28T00:00:00+07:00");
  assert.equal(leap.currentWeek(Date.parse("2028-02-29T12:00:00+07:00"), { caps }).week.weekIndex, 0);
  assert.equal(leap.currentWeek(leapStart + WEEK - 1, { caps }).week.endsAt, "2028-03-06T00:00:00+07:00");
  assert.equal(leap.currentWeek(leapStart + WEEK, { caps }).week.weekIndex, 1);
  // Tuần vắt năm: thứ Hai 2028-12-25 -> endsAt 2029-01-01, không reset chỉ số.
  const year = createWeeklyThemeEpoch({ ...approved, epochMonday: "2028-12-25" });
  const w = year.currentWeek(Date.parse("2028-12-31T23:59:59+07:00"), { caps }).week;
  assert.equal(w.weekIndex, 0);
  assert.equal(w.endsAt, "2029-01-01T00:00:00+07:00");
  assert.equal(year.currentWeek(Date.parse("2029-01-01T00:00:00+07:00"), { caps }).week.weekIndex, 1);
});
t("caps-client-cu-va-da-xem-an-le-em", () => {
  const missing = theme.currentWeek(startMs, { caps: [] });
  assert.equal(missing.state, "ok");
  assert.equal(missing.visibility, "ceremony_hidden_legacy");
  assert.equal(missing.ceremony, null);
  assert.equal(missing.recordProgress, true); // server vẫn ghi tiến độ
  for (const badCaps of [undefined, null, "weeklyThemeV1", { weeklyThemeV1: "true" }, 1]) {
    assert.equal(theme.currentWeek(startMs, { caps: badCaps }).ceremony, null);
  }
  assert.equal(theme.currentWeek(startMs, { caps: { weeklyThemeV1: true } })
    .ceremonyDecision.show, true);
  const evilCaps = {};
  Object.defineProperty(evilCaps, "weeklyThemeV1", { enumerable: true, get() { throw new Error("x"); } });
  assert.equal(theme.currentWeek(startMs, { caps: evilCaps }).ceremony, null);
  const seen = theme.currentWeek(startMs, { caps, seenWeekKey: "2:GT06-W000" });
  assert.equal(seen.ceremonyDecision.reason, "ALREADY_SEEN");
  assert.equal(seen.ceremony, null);
  const fresh = theme.currentWeek(startMs, { caps, seenWeekKey: "1:GT06-W000" });
  assert.equal(fresh.ceremony.skippable, true); // khóa tạm cũ không chặn lễ thật
  assert.equal(fresh.ceremony.redDot, false);
});
t("nowMs-rac-bi-tu-choi", () => {
  for (const bad of [undefined, null, NaN, Infinity, "now"]) {
    assert.throws(() => theme.currentWeek(bad, { caps }), /NOW_REQUIRED/);
    assert.throws(() => createWeeklyThemeEpoch(provisional).currentWeek(bad), /NOW_REQUIRED/);
  }
});

// --- Roster / chuyển trạng thái / No-Go ---
t("roster-sai-bi-tu-choi-khi-approved", () => {
  const badPool = (mutate) => {
    const pool = syntheticPool.map((e) => ({ ...e }));
    mutate(pool);
    return pool;
  };
  assert.throws(() => factionsFromHeroPool(badPool((p) => { p[0].heroId = 0; })), /ROSTER_HERO_ID/);
  assert.throws(() => factionsFromHeroPool(badPool((p) => { p[1].heroId = p[0].heroId; })), /ROSTER_HERO_DUP/);
  assert.throws(() => factionsFromHeroPool(badPool((p) => { p[25].faction = "HONG_BANG"; })), /ROSTER_POOL_FACTION/);
  assert.throws(() => factionsFromHeroPool(syntheticPool.slice(0, 99)), /ROSTER_POOL_SIZE/);
  const badChapter = structuredClone(factions);
  badChapter[0].heroes[0].chapter = 2;
  assert.throws(() => createWeeklyThemeEpoch({ ...approved, factions: badChapter }),
    /ROSTER_CHAPTER_MISMATCH/);
  // Còn tạm thì roster vắng mặt cũng không ném lỗi ra client.
  const p = createWeeklyThemeEpoch({ ...provisional, factions: undefined })
    .currentWeek(startMs, { caps });
  assert.equal(p.state, "preview_epoch_provisional");
});
t("chuyen-provisional-sang-approved-bat-tang-version", () => {
  assert.equal(validateEpochTransition(provisional, { ...approved, configVersion: 1 }).ok, false);
  assert.equal(validateEpochTransition(provisional, approved).ok, true);
  assert.equal(validateEpochTransition(approved, approved).ok, true);
  const shifted = shiftEpochByWeeks(approved, 1);
  assert.equal(shifted.epochMonday, "2027-01-11"); // No-Go lùi nguyên tuần
  assert.equal(shifted.configVersion, 3);
  assert.equal(validateEpochTransition(approved, shifted).ok, true);
  const shiftedTheme = createWeeklyThemeEpoch(shifted);
  assert.equal(shiftedTheme.currentWeek(startMs + WEEK, { caps }).week.weekId, "GT06-W000");
  assert.equal(shiftedTheme.currentWeek(startMs + WEEK, { caps }).week.weekKey, "3:GT06-W000");
  assert.throws(() => shiftEpochByWeeks(provisional, 1), /EPOCH_PROVISIONAL_NO_SHIFT/);
  assert.throws(() => shiftEpochByWeeks(approved, 0), /EPOCH_SHIFT_WEEKS/);
  assert.throws(() => shiftEpochByWeeks(approved, 1.5), /EPOCH_SHIFT_WEEKS/);
});
t("preview-noi-bo-khong-phai-duong-cong-khai", () => {
  const preview = createWeeklyThemeEpoch({ ...provisional, epochMonday: FIXTURE_MONDAY });
  const w = preview.previewWeekByIndex(0);
  assert.equal(w.internalOnly, true);
  assert.equal(w.epochStatus, "provisional");
  noDateLeak(preview.currentWeek(startMs, { caps })); // công khai vẫn ẩn + không ngày
  assert.throws(() => createWeeklyThemeEpoch(provisional).previewWeekByIndex(0), /EPOCH_REQUIRED/);
  assert.throws(() => theme.previewWeekByIndex(-1), /WEEK_INDEX/);
  assert.throws(() => theme.previewWeekByIndex(1.5), /WEEK_INDEX/);
});
t("strip-ngay-de-quy-va-vong-lap", () => {
  const cyclic = { startsAt: "x", keep: 1 };
  cyclic.self = cyclic;
  const out = stripEpochDates({ a: [{ nextStartsAt: "y", keep: 2 }], cyclic });
  assert.equal(JSON.stringify(out).includes("startsAt"), false);
  assert.equal(out.a[0].keep, 2);
});
t("module-khong-hardcode-ngay-epoch", () => {
  const src = readFileSync(new URL("./weekly_theme_epoch_g11.js", import.meta.url), "utf8");
  assert.ok(!/\b20\d{2}-\d{2}-\d{2}\b/.test(src), "module chứa ngày cứng");
  assert.equal(isValidEpochMonday(FIXTURE_MONDAY), true);
  assert.equal(isValidEpochMonday("2027-01-05"), false);
});

// --- Đối chiếu catalog thật + lịch DD48 khi có mặt trong staging ---
const poolUrl = new URL("../../../lan01/staging/server/hero_pool_100.js", import.meta.url);
const csvUrl = new URL("../../../../dot-dang-do-20261230/DD48/lich-20-tuan-ma-tuong.csv", import.meta.url);
if (existsSync(poolUrl) && existsSync(csvUrl)) {
  const { HERO_POOL_100 } = await import(poolUrl.href);
  const realFactions = factionsFromHeroPool(HERO_POOL_100);
  const realTheme = createWeeklyThemeEpoch({ ...approved, factions: realFactions });
  const rows = readFileSync(csvUrl, "utf8").trim().split("\n").slice(1);
  assert.equal(rows.length, 20);
  rows.forEach((row, i) => {
    const cols = row.split(",");
    const w = realTheme.previewWeekByIndex(i);
    assert.equal(w.weekId, cols[0]);
    assert.equal(w.startsAt.slice(0, 10), cols[1]);
    assert.deepEqual(w.featuredHeroIds, cols[4].split(";").map(Number), `tuần ${i}`);
  });
  pass++;
  console.log("PASS doi-chieu-catalog-that-lich-DD48-20-tuan");
} else {
  console.log("SKIP doi-chieu-catalog-that (không có staging lan01/DD48 cạnh test)");
}

console.log(`\nG11 epoch tuần chủ đề: ${pass} PASS / 0 FAIL`);
