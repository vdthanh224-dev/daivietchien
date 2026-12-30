// DD64 — Mock contract tuần chủ đề bốn phe (Công Bộ, staging thuần).
// Căn cứ: DD23 mục 2/6 (luật lịch, contract, mốc), DD48 (phe→chương thượng/hạ,
// 100 mã tướng server, lịch 20 tuần), DD40 mục 2 (lễ đổi cờ một lần/tuần,
// bỏ qua một chạm), DD35 (CLIENT_CAPS — hình dạng thật chưa kiểm chứng).
//
// Nguyên tắc cứng của mock:
// - KHÔNG hardcode epoch/ngày ra mắt: epochMonday + epochApproved bắt buộc
//   tiêm từ cấu hình; thiếu epoch là lỗi, epoch chưa duyệt chỉ cho preview,
//   không bao giờ hiện lễ. Đổi epoch phải tăng configVersion.
// - KHÔNG bật thưởng: rewardBudgetRef luôn null; cấu hình cố cấp thưởng bị từ chối.
// - Client cũ thiếu caps "weeklyThemeV1" (tên caps ĐỀ XUẤT MỚI) thì ẩn lễ
//   (ceremony=null), không lỗi, không chặn chơi; tiến độ phía server vẫn tính được.
// - Thuần xác định: không Date.now(), không I/O, không ghi server. Đồng hồ tiêm vào.
// - featuredHeroIds là số nguyên mã server (heroId DD48), lấy từ roster cấu hình,
//   mock không tự chứa danh sách tướng.

export const REQUIRED_CAP = "weeklyThemeV1"; // đề xuất mới, chờ đối chiếu CLIENT_CAPS thật
export const TIMEZONE = "Asia/Bangkok"; // luật DD23: đổi tuần 00:00 thứ Hai giờ Việt Nam
const BANGKOK_OFFSET_MS = 7 * 3600_000; // Asia/Bangkok cố định +07, không DST
const WEEK_MS = 7 * 24 * 3600_000;

function fail(code, msg) {
  const e = new Error(`${code}: ${msg}`);
  e.code = code;
  throw e;
}

// Chuẩn hoá caps như DD35: mảng chuỗi hoặc object {tenCaps: true}; sai dạng -> null.
export function normalizeCaps(input) {
  if (Array.isArray(input)) return [...new Set(input.filter((x) => typeof x === "string" && x))];
  if (input && typeof input === "object") return Object.keys(input).filter((k) => input[k] === true);
  return null;
}

function parseEpochMonday(epochMonday) {
  if (typeof epochMonday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(epochMonday)) {
    fail("EPOCH_REQUIRED", "epochMonday (YYYY-MM-DD) phải cấp từ cấu hình, mock không có epoch mặc định");
  }
  const [y, m, d] = epochMonday.split("-").map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d);
  const dt = new Date(utcMidnight);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    fail("EPOCH_INVALID_DATE", epochMonday);
  }
  if (dt.getUTCDay() !== 1) fail("EPOCH_NOT_MONDAY", `${epochMonday} không phải thứ Hai`);
  // 00:00 Asia/Bangkok của ngày đó = 17:00 UTC hôm trước.
  return utcMidnight - BANGKOK_OFFSET_MS;
}

function isoBangkok(ms) {
  const t = new Date(ms + BANGKOK_OFFSET_MS);
  const p = (n) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}` +
    `T${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}+07:00`;
}

function validateRoster(factions) {
  if (!Array.isArray(factions) || factions.length !== 4) {
    fail("ROSTER_FACTIONS", "cần đúng 4 phe theo thứ tự cấu hình");
  }
  const seenHero = new Set();
  const seenChapter = new Set();
  const seenFaction = new Set();
  for (const f of factions) {
    if (!f || typeof f.factionId !== "string" || !f.factionId) fail("ROSTER_FACTION_ID", "thiếu factionId");
    // Đợt11: factionId trùng giữa hai phe từng lọt (probe nghịch).
    if (seenFaction.has(f.factionId)) fail("ROSTER_FACTION_DUP", `factionId ${f.factionId} trùng`);
    seenFaction.add(f.factionId);
    if (!Array.isArray(f.chapters) || f.chapters.length !== 2 ||
        !f.chapters.every((c) => Number.isInteger(c) && c >= 1 && c <= 8) ||
        f.chapters[0] >= f.chapters[1]) {
      fail("ROSTER_CHAPTERS", `${f.factionId}: chapters phải là [thượng, hạ] tăng dần trong 1..8`);
    }
    for (const c of f.chapters) {
      if (seenChapter.has(c)) fail("ROSTER_CHAPTER_DUP", `chương ${c} trùng giữa hai phe`);
      seenChapter.add(c);
    }
    if (!Array.isArray(f.heroes) || f.heroes.length !== 25) {
      fail("ROSTER_SIZE", `${f.factionId}: cần đúng 25 tướng theo thứ tự poolIndex`);
    }
    f.heroes.forEach((h, i) => {
      if (!h || !Number.isInteger(h.heroId) || h.heroId <= 0) {
        fail("ROSTER_HERO_ID", `${f.factionId} vị trí ${i + 1}: heroId phải là số nguyên dương (không mã 0)`);
      }
      if (seenHero.has(h.heroId)) fail("ROSTER_HERO_DUP", `heroId ${h.heroId} trùng`);
      seenHero.add(h.heroId);
      // Luật DD48: 13 đầu poolIndex = quyển thượng, 12 sau = quyển hạ.
      const expected = i < 13 ? f.chapters[0] : f.chapters[1];
      if (h.chapter !== expected) {
        fail("ROSTER_CHAPTER_MISMATCH",
          `${f.factionId} heroId ${h.heroId} vị trí ${i + 1}: chương ${h.chapter} != ${expected} (đúng phe/thượng-hạ)`);
      }
    });
  }
  if (seenHero.size !== 100) fail("ROSTER_TOTAL", `tổng mã duy nhất ${seenHero.size} != 100`);
  if (seenChapter.size !== 8) fail("ROSTER_CHAPTER_TOTAL", "cần đủ 8 chương 1..8 không trùng");
}

// config: {
//   epochMonday: "YYYY-MM-DD" (bắt buộc, thứ Hai), epochApproved: bool,
//   timezone: "Asia/Bangkok", configVersion: int>=1, chronicleVersion: int>=1,
//   enabled: bool (kill-switch, mặc định true), rewardBudgetRef: null (bắt buộc),
//   factions: [{factionId, factionName, chapters:[thượng,hạ],
//               heroes:[{heroId, chapter} x25 theo poolIndex]} x4]
// }
export function createWeeklyTheme(config = {}) {
  if (config.timezone !== undefined && config.timezone !== TIMEZONE) {
    fail("TIMEZONE_UNSUPPORTED", `chỉ hỗ trợ ${TIMEZONE}, nhận ${config.timezone}`);
  }
  if (!Number.isInteger(config.configVersion) || config.configVersion < 1) {
    fail("CONFIG_VERSION", "configVersion phải là số nguyên >=1; đổi epoch/hoán vị phải tăng version");
  }
  if (!Number.isInteger(config.chronicleVersion) || config.chronicleVersion < 1) {
    fail("CHRONICLE_VERSION", "chronicleVersion phải là số nguyên >=1 (DD48 hiện hành: 2)");
  }
  if (config.rewardBudgetRef !== undefined && config.rewardBudgetRef !== null) {
    fail("REWARD_NOT_ENABLED", "DD64 không bật thưởng; rewardBudgetRef phải là null chờ trần DD21");
  }
  const epochStartMs = parseEpochMonday(config.epochMonday);
  validateRoster(config.factions);
  const factions = config.factions;
  // Đợt11: kill-switch fail-closed — enabled rác ("false" chuỗi/0) từng bật lễ.
  if (config.enabled !== undefined && typeof config.enabled !== "boolean") {
    fail("CONFIG_ENABLED", "enabled phải là boolean (kill-switch), không đoán giá trị rác");
  }
  const enabled = config.enabled !== false;
  const epochApproved = config.epochApproved === true;

  function weekPayload(weekIndex) {
    const faction = factions[weekIndex % 4];
    const cycle = Math.floor(weekIndex / 4);
    const offset = (cycle * 10) % 25; // luật cửa sổ trượt DD23
    const featured = Array.from({ length: 10 }, (_, k) => faction.heroes[(offset + k) % 25]);
    const startsMs = epochStartMs + weekIndex * WEEK_MS;
    const [thuong, ha] = faction.chapters;
    const inChapter = (ch) => featured.filter((h) => h.chapter === ch).map((h) => h.heroId);
    const weekId = `GT06-W${String(weekIndex).padStart(3, "0")}`;
    return {
      weekId,
      // Khóa dedupe/seen/progress phải kèm configVersion: dời epoch nguyên tuần
      // sẽ tái dùng weekId cho ngày khác (DD48 phương án lùi 1 tuần).
      weekKey: `${config.configVersion}:${weekId}`,
      weekIndex,
      factionId: faction.factionId,
      factionName: faction.factionName ?? null,
      factionCycle: cycle,
      offset,
      startsAt: isoBangkok(startsMs),
      endsAt: isoBangkok(startsMs + WEEK_MS), // exclusive: 00:00 thứ Hai tuần sau
      timezone: TIMEZONE,
      featuredHeroIds: featured.map((h) => h.heroId),
      featuredHeroes: featured.map((h) => ({
        heroId: h.heroId,
        chapter: h.chapter,
        part: h.chapter === thuong ? "thuong" : "ha",
      })),
      // DD48: luôn trả cả hai chip chương của phe tuần (tuần thường vắt hai quyển),
      // mặc định mở quyển chứa tướng tiêu điểm đầu tiên.
      chronicle: {
        chronicleVersion: config.chronicleVersion,
        thuong: { chapter: thuong, featuredHeroIds: inChapter(thuong) },
        ha: { chapter: ha, featuredHeroIds: inChapter(ha) },
        chaptersPresent: [thuong, ha].filter((ch) => inChapter(ch).length > 0),
        defaultChapter: featured[0].chapter,
      },
      milestones: { M1: 1, M2: 3, M3: 5 },
      rewardBudgetRef: null, // không hiện số thưởng khi null (DD23 mục 4)
      configVersion: config.configVersion,
    };
  }

  return {
    // Tuần theo chỉ số (preview/kiểm lịch) — không cần đồng hồ, không hiện lễ.
    weekByIndex(weekIndex) {
      if (!Number.isInteger(weekIndex) || weekIndex < 0) fail("WEEK_INDEX", "weekIndex phải là số nguyên >=0");
      return weekPayload(weekIndex);
    },

    // Payload hiện tại cho một client. nowMs tiêm vào; caps = CLIENT_CAPS client khai
    // (mảng/object/undefined); seenWeekKey = khóa tuần client đã xem lễ (DD40).
    currentWeek(nowMs, { caps = undefined, seenWeekKey = null } = {}) {
      if (!Number.isFinite(nowMs)) fail("NOW_REQUIRED", "nowMs phải tiêm từ đồng hồ server");
      const base = { timezone: TIMEZONE, configVersion: config.configVersion, rewardBudgetRef: null };
      if (!enabled) {
        return { ...base, state: "disabled", week: null,
          ceremony: null, ceremonyDecision: { show: false, reason: "KILL_SWITCH" } };
      }
      if (nowMs < epochStartMs) {
        return { ...base, state: "before_epoch", week: null, nextStartsAt: isoBangkok(epochStartMs),
          ceremony: null, ceremonyDecision: { show: false, reason: "BEFORE_EPOCH" } };
      }
      const weekIndex = Math.floor((nowMs - epochStartMs) / WEEK_MS);
      const week = weekPayload(weekIndex);
      if (!epochApproved) {
        // Epoch mới đề xuất (chưa phán): chỉ preview nội bộ, tuyệt đối không hiện lễ.
        return { ...base, state: "preview_epoch_not_approved", week,
          ceremony: null, ceremonyDecision: { show: false, reason: "EPOCH_NOT_APPROVED" } };
      }
      const capsList = normalizeCaps(caps);
      if (!capsList || !capsList.includes(REQUIRED_CAP)) {
        // Client cũ thiếu caps: ẩn lễ êm, không lỗi/không chặn; week vẫn trả cho
        // phía server tính tiến độ/next-action, client cũ đơn giản không dựng lễ.
        return { ...base, state: "ok", week, visibility: "ceremony_hidden_legacy",
          ceremony: null, ceremonyDecision: { show: false, reason: "MISSING_CAPS" } };
      }
      if (seenWeekKey === week.weekKey) {
        return { ...base, state: "ok", week, visibility: "visible",
          ceremony: null, ceremonyDecision: { show: false, reason: "ALREADY_SEEN" } };
      }
      return { ...base, state: "ok", week, visibility: "visible",
        ceremony: {
          weekKey: week.weekKey, weekId: week.weekId, factionId: week.factionId,
          featuredHeroIds: week.featuredHeroIds, chronicle: week.chronicle,
          skippable: true, showOncePerWeek: true, redDot: false, // DD40: bỏ qua một chạm, không chấm đỏ riêng
        },
        ceremonyDecision: { show: true, reason: "NEW_WEEK_WITH_CAPS" } };
    },
  };
}
