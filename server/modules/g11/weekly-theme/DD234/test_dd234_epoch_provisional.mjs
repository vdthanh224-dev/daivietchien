// DD234 test — adapter epochStatus provisional theo DD215 mục 2.
// Ngày 2027-01-04 dưới đây là FIXTURE test (DD215 hạ cấp thành fixture),
// không phải ngày phát hành, không ấn ngày. Roster đọc từ CSV DD48 như DD64.
import { readFileSync } from "node:fs";
import {
  createEpochGatedWeeklyTheme, epochGate, stripEpochDates, EPOCH_PROVISIONAL,
} from "./weekly-theme-epoch-adapter.mjs";

let pass = 0, fail = 0;
function ok(name, cond, extra = "") {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
}

const DD48 = new URL("../DD48/", import.meta.url);
function csv(file) {
  const lines = readFileSync(new URL(file, DD48), "utf8").trim().split(/\r?\n/);
  const head = lines[0].split(",");
  return lines.slice(1).map((l) => Object.fromEntries(l.split(",").map((v, i) => [head[i], v])));
}
const FACTION_ID = { "Hồng Bàng": "hong-bang", "Thăng Long": "thang-long", "Đông A": "dong-a", "Cận Đại": "can-dai" };
const tuong = csv("bang-anh-xa-tuong-100.csv").sort((a, b) => +a.poolIndex - +b.poolIndex);
const factions = csv("bang-anh-xa-phe-chuong.csv").map((r) => ({
  factionId: FACTION_ID[r.faction], factionName: r.faction,
  chapters: [+r.chapter_thuong, +r.chapter_ha],
  heroes: tuong.filter((t) => t.faction === r.faction)
    .map((t) => ({ heroId: +t.heroId, chapter: +t.chapter })),
}));

const FIXTURE = "2027-01-04"; // fixture DD48/DD64, KHÔNG phải ngày phát hành
const baseCfg = {
  epochMonday: FIXTURE, timezone: "Asia/Bangkok",
  configVersion: 1, chronicleVersion: 2, rewardBudgetRef: null, factions,
};
const CAPS = ["weeklyThemeV1"];
const AFTER = Date.UTC(2027, 0, 4, 1, 0);      // trong tuần fixture
const BEFORE = Date.UTC(2027, 0, 3, 16, 59, 59); // trước fixture 1 giây
const FAR_AFTER = Date.UTC(2027, 5, 1, 0, 0);   // qua fixture rất lâu

function hasDateKey(v) {
  if (Array.isArray(v)) return v.some(hasDateKey);
  if (v && typeof v === "object") {
    return Object.entries(v).some(([k, x]) =>
      ["nextStartsAt", "startsAt", "endsAt"].includes(k) || hasDateKey(x));
  }
  return false;
}
function isProvisionalHidden(p) {
  return p.state === "preview_epoch_provisional" && p.ceremony === null &&
    p.ceremonyDecision.show === false &&
    p.ceremonyDecision.reason === EPOCH_PROVISIONAL &&
    p.epochStatus === "provisional" && p.week === null &&
    p.recordSeen === false && p.recordProgress === false &&
    p.rewardBudgetRef === null && !hasDateKey(p) &&
    !JSON.stringify(p).includes(FIXTURE) &&
    !JSON.stringify(p).includes("2027-");
}

// 1) Ca lõi DD215: epochApproved=true đơn độc (fixture chép lên) vẫn ẩn,
//    đủ caps + chưa xem + đã qua ngày fixture.
const lone = createEpochGatedWeeklyTheme({ ...baseCfg, epochApproved: true });
ok("epochApproved-true-don-doc-van-an-le",
  isProvisionalHidden(lone.currentWeek(AFTER, { caps: CAPS, seenWeekKey: null })));
ok("provisional-qua-fixture-lau-van-an",
  isProvisionalHidden(lone.currentWeek(FAR_AFTER, { caps: CAPS })));
// Trước ngày fixture: provisional thắng before_epoch, không lộ nextStartsAt.
const loneBefore = lone.currentWeek(BEFORE, { caps: CAPS });
ok("provisional-truoc-fixture-khong-nextStartsAt",
  isProvisionalHidden(loneBefore) && !("nextStartsAt" in loneBefore));

// 2) epochStatus tường minh provisional / thiếu / lạ đều fail-closed.
for (const [label, status] of [
  ["provisional", "provisional"], ["thieu-undefined", undefined],
  ["null", null], ["rong", ""], ["APPROVED-hoa", "APPROVED"],
  ["approved-thua-space", "approved "], ["pending", "pending"],
  ["true-boolean", true], ["so-1", 1],
]) {
  const t = createEpochGatedWeeklyTheme(
    { ...baseCfg, epochApproved: true, epochStatus: status });
  ok(`epochStatus-${label}-fail-closed`,
    isProvisionalHidden(t.currentWeek(AFTER, { caps: CAPS })));
}

// 3) Approved một nửa vẫn tạm: thiếu cờ, thiếu/sai epochMonday.
for (const [label, cfg] of [
  ["status-approved-flag-false", { epochStatus: "approved", epochApproved: false }],
  ["status-approved-thieu-flag", { epochStatus: "approved" }],
  ["approved-thieu-epochMonday", { epochStatus: "approved", epochApproved: true, epochMonday: undefined }],
  ["approved-epochMonday-khong-thu-hai", { epochStatus: "approved", epochApproved: true, epochMonday: "2027-01-05" }],
  ["approved-epochMonday-ngay-gia", { epochStatus: "approved", epochApproved: true, epochMonday: "2027-02-30" }],
  ["approved-epochMonday-sai-dang", { epochStatus: "approved", epochApproved: true, epochMonday: "04/01/2027" }],
]) {
  const t = createEpochGatedWeeklyTheme({ ...baseCfg, ...cfg });
  ok(`${label}-van-provisional-khong-nem-loi`,
    isProvisionalHidden(t.currentWeek(AFTER, { caps: CAPS })));
}

// 4) Chưa ấn ngày thật: không epochMonday, không roster — vẫn trả tạm êm,
//    không đòi EPOCH_REQUIRED ra client.
const bare = createEpochGatedWeeklyTheme({});
ok("chua-an-ngay-khong-cau-hinh-van-tam-em",
  isProvisionalHidden(bare.currentWeek(AFTER, { caps: CAPS })));
ok("gate-closedBy-khong-chua-ngay",
  epochGate({}).open === false &&
  epochGate({}).closedBy === "EPOCH_STATUS_NOT_APPROVED" &&
  epochGate({ epochStatus: "approved" }).closedBy === "EPOCH_FLAG_NOT_APPROVED" &&
  epochGate({ epochStatus: "approved", epochApproved: true }).closedBy ===
    "EPOCH_MONDAY_MISSING_OR_INVALID" &&
  !JSON.stringify(epochGate({ ...baseCfg, epochApproved: true })).includes(FIXTURE));

// 5) Thứ tự xét: kill-switch thắng provisional lẫn approved, không lộ ngày.
for (const [label, cfg] of [
  ["tam", { epochApproved: true }],
  ["approved", { epochStatus: "approved", epochApproved: true }],
]) {
  const t = createEpochGatedWeeklyTheme({ ...baseCfg, ...cfg, enabled: false });
  const p = t.currentWeek(BEFORE, { caps: CAPS });
  ok(`kill-switch-thang-${label}`,
    p.state === "disabled" && p.ceremony === null &&
    p.ceremonyDecision.reason === "KILL_SWITCH" && !hasDateKey(p) &&
    p.recordSeen === false && p.recordProgress === false);
}

// 6) Approved thật (đủ ba điều kiện): luật DD64 nguyên vẹn.
const approved = createEpochGatedWeeklyTheme(
  { ...baseCfg, epochStatus: "approved", epochApproved: true, configVersion: 2 });
const ab = approved.currentWeek(BEFORE, { caps: CAPS });
ok("approved-truoc-epoch-before_epoch-co-nextStartsAt-da-phan",
  ab.state === "before_epoch" && ab.ceremony === null &&
  ab.ceremonyDecision.reason === "BEFORE_EPOCH" &&
  ab.nextStartsAt === `${FIXTURE}T00:00:00+07:00` &&
  ab.recordSeen === false && ab.recordProgress === false);
const ao = approved.currentWeek(AFTER, { caps: CAPS, seenWeekKey: null });
ok("approved-trong-tuan-du-caps-chua-xem-hien-le",
  ao.state === "ok" && ao.ceremony !== null &&
  ao.ceremonyDecision.reason === "NEW_WEEK_WITH_CAPS" &&
  ao.epochStatus === "approved" && ao.week.startsAt === `${FIXTURE}T00:00:00+07:00` &&
  ao.recordSeen === true && ao.recordProgress === true);
const ac = approved.currentWeek(AFTER, { caps: [] });
ok("approved-thieu-caps-an-le-MISSING_CAPS",
  ac.state === "ok" && ac.ceremony === null &&
  ac.ceremonyDecision.reason === "MISSING_CAPS");
const as = approved.currentWeek(AFTER, { caps: CAPS, seenWeekKey: ao.week.weekKey });
ok("approved-da-xem-ALREADY_SEEN",
  as.state === "ok" && as.ceremony === null &&
  as.ceremonyDecision.reason === "ALREADY_SEEN");

// 7) stripEpochDates lột đệ quy mọi độ sâu, không sửa bản gốc.
const dirty = { nextStartsAt: "x", week: { startsAt: "y", endsAt: "z", keep: 1 },
  list: [{ startsAt: "a", keep: 2 }] };
const clean = stripEpochDates(dirty);
ok("stripEpochDates-lot-de-quy",
  !hasDateKey(clean) && clean.week.keep === 1 && clean.list[0].keep === 2 &&
  dirty.week.startsAt === "y");

// 8) Preview nội bộ khi tạm: lịch tương đối tính được từ fixture, nhưng
//    bản lột ngày không còn ngày; weekKey tạm khác weekKey approved
//    khi tăng configVersion (DD215).
const previewTheme = createEpochGatedWeeklyTheme({ ...baseCfg, epochApproved: true });
const pv = previewTheme.previewWeekByIndex(0);
ok("preview-noi-bo-tam-tinh-duoc-lich-tuong-doi",
  pv.weekId === "GT06-W000" && pv.featuredHeroIds.length === 10);
ok("preview-lot-ngay-truoc-khi-ra-cong-khai",
  !hasDateKey(stripEpochDates(pv)) &&
  !JSON.stringify(stripEpochDates(pv)).includes(FIXTURE));
ok("tang-configVersion-weekKey-that-khac-khoa-tam",
  ao.week.weekKey !== pv.weekKey && ao.week.weekKey.startsWith("2:"));

// 9) Adapter không hardcode ngày fixture/phát hành; nowMs sai vẫn lỗi rõ.
const src = readFileSync(new URL("./weekly-theme-epoch-adapter.mjs", import.meta.url), "utf8");
ok("adapter-khong-hardcode-ngay",
  !src.includes("2027-01-04") && !src.includes("2027-01-11") && !src.includes("2027-01-18"));
let nowCode = null;
try { bare.currentWeek(Number.NaN, { caps: CAPS }); } catch (e) { nowCode = e.code; }
ok("nowMs-sai-NOW_REQUIRED-ke-ca-khi-tam", nowCode === "NOW_REQUIRED");

console.log(`\nDD234: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
