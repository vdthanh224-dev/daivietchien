// DD64 test — đối chiếu mock với lịch/mã/chương thật của DD48 (đọc CSV, không gõ tay).
// Epoch trong test là fixture cấu hình (đề xuất DD48, CHƯA chốt) — mock không chứa ngày này.
import { readFileSync } from "node:fs";
import { createWeeklyTheme, REQUIRED_CAP } from "./weekly-theme.mock.mjs";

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

// Roster 100 từ DD48, thứ tự poolIndex; phe/chương từ bảng ánh xạ DD48.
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
const heroChapter = new Map(tuong.map((t) => [+t.heroId, +t.chapter]));
const heroFaction = new Map(tuong.map((t) => [+t.heroId, FACTION_ID[t.faction]]));

const baseCfg = {
  epochMonday: "2027-01-04", // fixture = epoch ĐỀ XUẤT DD48, chưa phán; chỉ để khớp lịch DD48
  epochApproved: true, // chỉ trong test; production chờ phán mới bật true
  timezone: "Asia/Bangkok", configVersion: 1, chronicleVersion: 2,
  rewardBudgetRef: null, factions,
};
const theme = createWeeklyTheme(baseCfg);
const lich = csv("lich-20-tuan-ma-tuong.csv");

// 1) Khớp lịch 20 tuần DD48 từng tuần: weekId, ngày, phe, mã, chương.
ok("lich-dd48-du-20-tuan", lich.length === 20);
const counts = new Map();
for (let i = 0; i < 20; i++) {
  const w = theme.weekByIndex(i);
  const expIds = lich[i].hero_ids.split(";").map(Number);
  const expChapters = lich[i].chapters.split(";").map(Number);
  ok(`${lich[i].week_id}-khop-ma-phe-ngay`,
    w.weekId === lich[i].week_id &&
    w.startsAt === `${lich[i].start_monday}T00:00:00+07:00` &&
    w.factionName === lich[i].faction &&
    eq(w.featuredHeroIds, expIds),
    JSON.stringify(w.featuredHeroIds));
  ok(`${lich[i].week_id}-chuong-dung-phe-thuong-ha`,
    eq(w.chronicle.chaptersPresent, expChapters) &&
    eq([w.chronicle.thuong.chapter, w.chronicle.ha.chapter],
       factions[i % 4].chapters) &&
    w.featuredHeroes.every((h) => h.chapter === heroChapter.get(h.heroId) &&
      heroFaction.get(h.heroId) === w.factionId &&
      (h.part === "thuong") === (h.chapter === w.chronicle.thuong.chapter)) &&
    w.chronicle.thuong.featuredHeroIds.length + w.chronicle.ha.featuredHeroIds.length === 10 &&
    w.chronicle.defaultChapter === w.featuredHeroes[0].chapter &&
    new Set(w.featuredHeroIds).size === 10 &&
    w.featuredHeroIds.every((id) => Number.isInteger(id) && id > 0));
  for (const id of w.featuredHeroIds) counts.set(id, (counts.get(id) ?? 0) + 1);
}
// 2) Mã duy nhất + phủ đều: 100 mã, mỗi tướng đúng 2 lần/20 tuần, mỗi phe 5 tuần.
ok("ma-duy-nhat-100", counts.size === 100 && new Set(tuong.map((t) => t.heroId)).size === 100);
ok("moi-tuong-dung-2-lan-20-tuan", [...counts.values()].every((n) => n === 2));
ok("moi-phe-5-tuan", factions.every((f) =>
  lich.filter((r) => FACTION_ID[r.faction] === f.factionId).length === 5));
// Tuần vắt hai quyển vẫn trả cả hai chip; tuần trọn một quyển chip kia rỗng nhưng vẫn có.
const w0 = theme.weekByIndex(0), w4 = theme.weekByIndex(4);
ok("tuan-tron-thuong-chip-ha-rong-van-tra", w0.chronicle.ha.chapter === 2 &&
  w0.chronicle.ha.featuredHeroIds.length === 0 && w0.chronicle.thuong.featuredHeroIds.length === 10);
ok("tuan-vat-hai-quyen-ca-hai-chip-co-tuong", w4.chronicle.thuong.featuredHeroIds.length > 0 &&
  w4.chronicle.ha.featuredHeroIds.length > 0);
// Chu kỳ khép: tuần 20 lặp tướng/phe tuần 0, weekId mới.
const w20 = theme.weekByIndex(20);
ok("chu-ky-20-tuan-khep", eq(w20.featuredHeroIds, w0.featuredHeroIds) &&
  w20.factionId === w0.factionId && w20.weekId === "GT06-W020");

// 3) Epoch là cấu hình, không hardcode phán.
const mockSrc = readFileSync(new URL("./weekly-theme.mock.mjs", import.meta.url), "utf8");
ok("mock-khong-hardcode-epoch-de-xuat", !mockSrc.includes("2027-01-04") && !mockSrc.includes("2027-01-11"));
throwsCode("thieu-epoch-bi-tu-choi", "EPOCH_REQUIRED",
  () => createWeeklyTheme({ ...baseCfg, epochMonday: undefined }));
throwsCode("epoch-khong-phai-thu-hai-bi-tu-choi", "EPOCH_NOT_MONDAY",
  () => createWeeklyTheme({ ...baseCfg, epochMonday: "2027-01-05" }));
throwsCode("timezone-khac-bi-tu-choi", "TIMEZONE_UNSUPPORTED",
  () => createWeeklyTheme({ ...baseCfg, timezone: "UTC" }));
// Lùi nguyên tuần (phương án DD48): cùng W000/tướng, ngày +7, weekKey khác nhờ configVersion.
const shifted = createWeeklyTheme({ ...baseCfg, epochMonday: "2027-01-11", configVersion: 2 });
ok("lui-epoch-nguyen-tuan-giu-lich-doi-weekkey",
  eq(shifted.weekByIndex(0).featuredHeroIds, w0.featuredHeroIds) &&
  shifted.weekByIndex(0).startsAt === "2027-01-11T00:00:00+07:00" &&
  shifted.weekByIndex(0).weekKey !== w0.weekKey);
// Epoch chưa duyệt: preview, không lễ kể cả có caps.
const preview = createWeeklyTheme({ ...baseCfg, epochApproved: false });
const pv = preview.currentWeek(Date.UTC(2027, 0, 4, 1, 0), { caps: [REQUIRED_CAP] });
ok("epoch-chua-phan-chi-preview-khong-le",
  pv.state === "preview_epoch_not_approved" && pv.ceremony === null &&
  pv.ceremonyDecision.reason === "EPOCH_NOT_APPROVED" && pv.week.weekId === "GT06-W000");

// 4) Biên tuần Asia/Bangkok: Chủ nhật 23:59:59 còn tuần cũ, thứ Hai 00:00 sang tuần mới.
// 2027-01-10 23:59:59+07 = 16:59:59Z; 2027-01-11 00:00+07 = 2027-01-10 17:00Z.
const sun = theme.currentWeek(Date.UTC(2027, 0, 10, 16, 59, 59), { caps: [REQUIRED_CAP] });
const mon = theme.currentWeek(Date.UTC(2027, 0, 10, 17, 0, 0), { caps: [REQUIRED_CAP] });
ok("bien-chu-nhat-thu-hai-gio-vn", sun.week.weekId === "GT06-W000" && mon.week.weekId === "GT06-W001" &&
  sun.week.endsAt === "2027-01-11T00:00:00+07:00" && mon.week.startsAt === sun.week.endsAt);
const before = theme.currentWeek(Date.UTC(2027, 0, 3, 16, 59, 59), { caps: [REQUIRED_CAP] });
ok("truoc-epoch-khong-tuan-khong-le", before.state === "before_epoch" && before.week === null &&
  before.ceremony === null && before.nextStartsAt === "2027-01-04T00:00:00+07:00");

// 5) Caps: thiếu/sai dạng -> ẩn lễ êm; đủ caps (mảng hoặc object) -> hiện một lần/tuần.
const nowW0 = Date.UTC(2027, 0, 4, 2, 0); // thứ Hai 09:00 giờ VN tuần 0
for (const [name, caps] of [["khong-khai", undefined], ["mang-rong", []], ["caps-khac", ["draftGzip"]],
                            ["sai-dang", "weeklyThemeV1"], ["object-false", { weeklyThemeV1: false }]]) {
  const r = theme.currentWeek(nowW0, { caps });
  ok(`client-cu-thieu-caps-an-le-${name}`, r.state === "ok" && r.ceremony === null &&
    r.ceremonyDecision.reason === "MISSING_CAPS" && eq(r.week.featuredHeroIds, w0.featuredHeroIds));
}
const shown = theme.currentWeek(nowW0, { caps: { [REQUIRED_CAP]: true } });
ok("du-caps-hien-le-bo-qua-duoc-khong-cham-do", shown.ceremonyDecision.show === true &&
  shown.ceremony.skippable === true && shown.ceremony.redDot === false &&
  eq(shown.ceremony.featuredHeroIds, w0.featuredHeroIds) &&
  shown.ceremony.chronicle.thuong.chapter === 1 && shown.ceremony.chronicle.ha.chapter === 2);
const seen = theme.currentWeek(nowW0, { caps: [REQUIRED_CAP], seenWeekKey: w0.weekKey });
ok("da-xem-le-trong-tuan-khong-hien-lai", seen.ceremony === null &&
  seen.ceremonyDecision.reason === "ALREADY_SEEN");
const killed = createWeeklyTheme({ ...baseCfg, enabled: false })
  .currentWeek(nowW0, { caps: [REQUIRED_CAP] });
ok("kill-switch-an-toan-bo", killed.state === "disabled" && killed.week === null && killed.ceremony === null);

// 6) Thưởng khóa + roster xấu bị chặn ở cấu hình, không trôi âm thầm.
ok("thuong-luon-null", w0.rewardBudgetRef === null && shown.rewardBudgetRef === null &&
  eq(w0.milestones, { M1: 1, M2: 3, M3: 5 }));
throwsCode("cap-thuong-bi-tu-choi", "REWARD_NOT_ENABLED",
  () => createWeeklyTheme({ ...baseCfg, rewardBudgetRef: "budget-x" }));
const dupFactions = structuredClone(factions);
dupFactions[0].heroes[0].heroId = dupFactions[0].heroes[1].heroId;
throwsCode("ma-trung-bi-tu-choi", "ROSTER_HERO_DUP",
  () => createWeeklyTheme({ ...baseCfg, factions: dupFactions }));
const wrongChapter = structuredClone(factions);
wrongChapter[1].heroes[0].chapter = 5; // tướng Thăng Long gán chương Đông A
throwsCode("chuong-sai-phe-bi-tu-choi", "ROSTER_CHAPTER_MISMATCH",
  () => createWeeklyTheme({ ...baseCfg, factions: wrongChapter }));
const zeroId = structuredClone(factions);
zeroId[3].heroes[24].heroId = 0; // mã 0 kiểu client cũ lệch 38 mã DD48
throwsCode("ma-0-bi-tu-choi", "ROSTER_HERO_ID",
  () => createWeeklyTheme({ ...baseCfg, factions: zeroId }));

console.log(`TỔNG: ${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
