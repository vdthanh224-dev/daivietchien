// G11 — Epoch tuần chủ đề bốn phe (staging, sẵn sàng gộp đợt push lớn).
// Hợp nhất contract DD64 + adapter epochStatus provisional DD234/DD215
// thành MỘT module server tự chứa (không import staging ngoài cây đích).
//
// Phán nền: epoch làm TẠM, chưa biết ngày phát hành, khi phát hành HỎI LẠI
// Bệ hạ, không ấn ngày. Hệ quả cứng trong module này:
// - Mặc định epochStatus="provisional", epochMonday=null: ceremony ẩn tuyệt
//   đối, payload công khai KHÔNG chứa ngày epoch/nextStartsAt/startsAt/
//   endsAt, không ghi seen/progress thật, rewardBudgetRef=null.
// - Chỉ mở khi ĐỒNG THỜI epochStatus="approved" + epochApproved=true +
//   epochMonday là thứ Hai hợp lệ do phán phát hành cấp qua cấu hình/env.
//   Thiếu/sai/lạ một điều kiện = ở yên tạm, fail-closed, không ném lỗi ra
//   client, không suy "thứ Hai gần nhất", không tự hết hạn thành ngày thật.
// - Không hardcode bất kỳ ngày epoch nào trong file này.
// - Lịch tương đối giữ nguyên DD23/DD48: xoay Hồng Bàng → Thăng Long →
//   Đông A → Cận Đại, chương [1,2]/[3,4]/[5,6]/[7,8] (13 tướng đầu
//   poolIndex = thượng, 12 sau = hạ), 10 tướng tiêu điểm/tuần cửa sổ trượt
//   offset=(cycle×10) mod 25, chu kỳ 20 tuần mỗi tướng đúng 2 lần.
// - Biên tuần: [00:00 thứ Hai, 00:00 thứ Hai tuần sau) Asia/Bangkok
//   (+07 cố định, không DST); startsAt gồm, endsAt không gồm. Server tính,
//   client không tự suy từ đồng hồ máy; nowMs tiêm từ đồng hồ server.
// - Client cũ thiếu caps "weeklyThemeV1": ẩn lễ êm (không lỗi/không chặn/
//   không chấm đỏ), week vẫn trả để server tính tiến độ khi đã approved.
// - Thưởng khóa: rewardBudgetRef luôn null trong gói này; cấu hình cố cấp
//   thưởng = cấu hình hỏng, ẩn toàn bộ (bật thưởng là phán riêng).

export const WEEKLY_THEME_CAP = "weeklyThemeV1";
export const WEEKLY_THEME_TIMEZONE = "Asia/Bangkok";
export const EPOCH_PROVISIONAL = "EPOCH_PROVISIONAL";
// Câu hỏi lại duy nhất khi phát hành (DD215 mục 4) — nội bộ điều phối,
// không gửi xuống client.
export const EPOCH_RELEASE_QUESTION =
  "Bệ hạ, tuần chủ đề đã sẵn sàng thi công xong; Bệ hạ muốn ấn epoch vào " +
  "thứ Hai nào (00:00 Asia/Bangkok), hay vẫn để tạm?";

const OFFSET_MS = 7 * 3600_000; // Asia/Bangkok cố định +07, không DST
const WEEK_MS = 7 * 24 * 3600_000;
const DAY_MS = 24 * 3600_000;
const DATE_KEYS = new Set([
  "nextStartsAt", "startsAt", "endsAt",
  "epochMonday", "epochDate", "epochStartsAt",
]);
const FACTION_DEFS = Object.freeze([
  Object.freeze({ poolFaction: "HONG_BANG", factionId: "hong-bang", factionName: "Hồng Bàng", chapters: Object.freeze([1, 2]) }),
  Object.freeze({ poolFaction: "THANG_LONG", factionId: "thang-long", factionName: "Thăng Long", chapters: Object.freeze([3, 4]) }),
  Object.freeze({ poolFaction: "DONG_A", factionId: "dong-a", factionName: "Đông A", chapters: Object.freeze([5, 6]) }),
  Object.freeze({ poolFaction: "CAN_DAI", factionId: "can-dai", factionName: "Cận Đại", chapters: Object.freeze([7, 8]) }),
]);

function fail(code, msg) {
  const e = new Error(`${code}: ${msg}`);
  e.code = code;
  throw e;
}

// Đọc trường cấu hình an toàn: getter ném/Proxy độc -> coi như vắng mặt
// (fail-closed về provisional) thay vì làm sập lobby.
function safeGet(obj, key) {
  try {
    return obj && typeof obj === "object" ? obj[key] : undefined;
  } catch {
    return undefined;
  }
}
function asConfig(config) {
  return config && typeof config === "object" && !Array.isArray(config) ? config : {};
}

// epochMonday hợp lệ = "YYYY-MM-DD" ngày thật và là thứ Hai.
// Chỉ kiểm hình dạng/thứ; KHÔNG so với hôm nay, không suy ngày thay thế.
export function isValidEpochMonday(epochMonday) {
  if (typeof epochMonday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(epochMonday)) return false;
  const [y, m, d] = epochMonday.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d && dt.getUTCDay() === 1;
}
function epochStartMs(epochMonday) {
  const [y, m, d] = epochMonday.split("-").map(Number);
  return Date.UTC(y, m - 1, d) - OFFSET_MS; // 00:00 +07 = 17:00 UTC hôm trước
}
function isoBangkok(ms) {
  const t = new Date(ms + OFFSET_MS);
  const p = (n) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}` +
    `T${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}+07:00`;
}
function mondayPlusWeeks(epochMonday, weeks) {
  const ms = epochStartMs(epochMonday) + weeks * WEEK_MS + OFFSET_MS;
  const t = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())}`;
}

// Lột đệ quy mọi trường ngày epoch khỏi payload công khai khi tạm/tắt
// (phòng thủ chiều sâu). Chống vòng lặp tham chiếu.
export function stripEpochDates(value, seen = new WeakSet()) {
  if (Array.isArray(value)) {
    if (seen.has(value)) return [];
    seen.add(value);
    return value.map((v) => stripEpochDates(v, seen));
  }
  if (value && typeof value === "object") {
    if (seen.has(value)) return {};
    seen.add(value);
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (DATE_KEYS.has(k)) continue;
      out[k] = stripEpochDates(v, seen);
    }
    return out;
  }
  return value;
}

// Caps client: mảng chuỗi hoặc object {tenCaps:true}; sai dạng/getter ném
// -> null (coi như client cũ thiếu caps, ẩn lễ êm).
export function normalizeWeeklyThemeCaps(input) {
  try {
    if (Array.isArray(input)) {
      return [...new Set(input.filter((x) => typeof x === "string" && x))];
    }
    if (input && typeof input === "object") {
      return Object.keys(input).filter((k) => {
        try { return input[k] === true; } catch { return false; }
      });
    }
  } catch { /* rơi xuống null */ }
  return null;
}

// Dựng roster 4 phe × 25 từ HERO_POOL_100 phía server (tiêm vào, module
// không chép danh sách tướng để tránh lệch nguồn). Kiểm cứng: poolIndex
// 1..100 liên tục đúng khối phe, heroId nguyên dương duy nhất (mã 0 bị
// từ chối), chương suy 13 thượng/12 hạ theo DD48.
export function factionsFromHeroPool(pool) {
  if (!Array.isArray(pool) || pool.length !== 100) {
    fail("ROSTER_POOL_SIZE", "HERO_POOL_100 phải đúng 100 tướng");
  }
  const seen = new Set();
  return FACTION_DEFS.map((def, fi) => {
    const heroes = [];
    for (let i = 0; i < 25; i++) {
      const e = pool[fi * 25 + i];
      if (!e || e.poolIndex !== fi * 25 + i + 1) {
        fail("ROSTER_POOL_INDEX", `vị trí ${fi * 25 + i + 1}: poolIndex không liên tục`);
      }
      if (e.faction !== def.poolFaction) {
        fail("ROSTER_POOL_FACTION", `poolIndex ${e.poolIndex}: phe ${e.faction} != ${def.poolFaction}`);
      }
      if (!Number.isInteger(e.heroId) || e.heroId <= 0) {
        fail("ROSTER_HERO_ID", `poolIndex ${e.poolIndex}: heroId phải nguyên dương, không mã 0`);
      }
      if (seen.has(e.heroId)) fail("ROSTER_HERO_DUP", `heroId ${e.heroId} trùng`);
      seen.add(e.heroId);
      heroes.push({ heroId: e.heroId, chapter: i < 13 ? def.chapters[0] : def.chapters[1] });
    }
    return { factionId: def.factionId, factionName: def.factionName, chapters: [...def.chapters], heroes };
  });
}

function validateRoster(factions) {
  if (!Array.isArray(factions) || factions.length !== 4) {
    fail("ROSTER_FACTIONS", "cần đúng 4 phe theo thứ tự xoay DD48");
  }
  const seenHero = new Set(), seenChapter = new Set(), seenFaction = new Set();
  factions.forEach((f, fi) => {
    const def = FACTION_DEFS[fi];
    if (!f || f.factionId !== def.factionId) {
      fail("ROSTER_FACTION_ORDER", `phe thứ ${fi + 1} phải là ${def.factionId}`);
    }
    if (seenFaction.has(f.factionId)) fail("ROSTER_FACTION_DUP", f.factionId);
    seenFaction.add(f.factionId);
    if (!Array.isArray(f.chapters) || f.chapters[0] !== def.chapters[0] || f.chapters[1] !== def.chapters[1]) {
      fail("ROSTER_CHAPTERS", `${f.factionId}: chapters phải là [${def.chapters}]`);
    }
    f.chapters.forEach((c) => {
      if (seenChapter.has(c)) fail("ROSTER_CHAPTER_DUP", `chương ${c} trùng`);
      seenChapter.add(c);
    });
    if (!Array.isArray(f.heroes) || f.heroes.length !== 25) {
      fail("ROSTER_SIZE", `${f.factionId}: cần đúng 25 tướng theo poolIndex`);
    }
    f.heroes.forEach((h, i) => {
      if (!h || !Number.isInteger(h.heroId) || h.heroId <= 0) {
        fail("ROSTER_HERO_ID", `${f.factionId} vị trí ${i + 1}: heroId nguyên dương, không mã 0`);
      }
      if (seenHero.has(h.heroId)) fail("ROSTER_HERO_DUP", `heroId ${h.heroId} trùng`);
      seenHero.add(h.heroId);
      const expected = i < 13 ? def.chapters[0] : def.chapters[1];
      if (h.chapter !== expected) {
        fail("ROSTER_CHAPTER_MISMATCH", `${f.factionId} heroId ${h.heroId}: chương ${h.chapter} != ${expected}`);
      }
    });
  });
  if (seenHero.size !== 100 || seenChapter.size !== 8) {
    fail("ROSTER_TOTAL", "cần đủ 100 mã duy nhất và 8 chương");
  }
}

// Cổng epoch: mở chỉ khi đủ ba điều kiện. Kết quả nội bộ, không chứa ngày.
export function epochGate(config = {}) {
  const c = asConfig(config);
  const statusApproved = safeGet(c, "epochStatus") === "approved";
  const flagApproved = safeGet(c, "epochApproved") === true;
  const mondayOk = isValidEpochMonday(safeGet(c, "epochMonday"));
  const open = statusApproved && flagApproved && mondayOk;
  return {
    open,
    epochStatus: open ? "approved" : "provisional",
    askAgainAtRelease: !open,
    closedBy: open ? null
      : !statusApproved ? "EPOCH_STATUS_NOT_APPROVED"
      : !flagApproved ? "EPOCH_FLAG_NOT_APPROVED"
      : "EPOCH_MONDAY_MISSING_OR_INVALID",
  };
}

// Cấu hình từ env (đợt push nối process.env; mặc định rỗng = provisional).
// Phân tích nghiêm: chỉ đúng "true"/"false" mới có nghĩa; giá trị lạ làm
// cấu hình hỏng -> ẩn toàn bộ, không đoán. Không env nào tự ấn ngày được
// nếu thiếu một trong ba điều kiện cổng.
export function weeklyThemeConfigFromEnv(env = {}, { factions } = {}) {
  const e = asConfig(env);
  const get = (k) => {
    const v = safeGet(e, k);
    return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  };
  const bool = (k) => {
    const v = get(k);
    if (v === undefined) return undefined;
    if (v === "true") return true;
    if (v === "false") return false;
    return "invalid";
  };
  const int = (k) => {
    const v = get(k);
    if (v === undefined) return undefined;
    return /^\d+$/.test(v) && Number(v) >= 1 ? Number(v) : "invalid";
  };
  const enabled = bool("WEEKLY_THEME_ENABLED");
  const epochApproved = bool("WEEKLY_THEME_EPOCH_APPROVED");
  const configVersion = int("WEEKLY_THEME_CONFIG_VERSION");
  const chronicleVersion = int("WEEKLY_THEME_CHRONICLE_VERSION");
  const rewardBudgetRef = get("WEEKLY_THEME_REWARD_BUDGET_REF");
  const invalid = [enabled, epochApproved, configVersion, chronicleVersion].includes("invalid") ||
    rewardBudgetRef !== undefined; // gói này khóa thưởng: env cấp thưởng = hỏng
  return {
    epochStatus: get("WEEKLY_THEME_EPOCH_STATUS") ?? "provisional",
    epochMonday: get("WEEKLY_THEME_EPOCH_MONDAY") ?? null,
    epochApproved: epochApproved === true,
    enabled: invalid ? false : enabled !== false,
    configInvalid: invalid,
    configVersion: Number.isInteger(configVersion) ? configVersion : 1,
    chronicleVersion: Number.isInteger(chronicleVersion) ? chronicleVersion : 2,
    timezone: WEEKLY_THEME_TIMEZONE,
    rewardBudgetRef: null,
    factions,
  };
}

// Chuyển trạng thái epoch hợp lệ (điều phối phát hành dùng trước khi ghi
// cấu hình): đổi status/ngày BẮT BUỘC tăng configVersion (weekKey thật
// khác khóa tạm); đã approved mà dời ngày thì chỉ dời nguyên tuần (No-Go
// lùi +7 ngày, không ấn ngày lẻ). Provisional không có ngày để lùi.
export function validateEpochTransition(prev = {}, next = {}) {
  const p = asConfig(prev), n = asConfig(next);
  const pGate = epochGate(p), nGate = epochGate(n);
  const pVer = safeGet(p, "configVersion"), nVer = safeGet(n, "configVersion");
  const changed = safeGet(p, "epochStatus") !== safeGet(n, "epochStatus") ||
    safeGet(p, "epochMonday") !== safeGet(n, "epochMonday") ||
    safeGet(p, "epochApproved") !== safeGet(n, "epochApproved");
  if (changed && !(Number.isInteger(pVer) && Number.isInteger(nVer) && nVer > pVer)) {
    return { ok: false, code: "CONFIG_VERSION_MUST_INCREASE" };
  }
  if (pGate.open && nGate.open && safeGet(p, "epochMonday") !== safeGet(n, "epochMonday")) {
    const diffDays = (epochStartMs(safeGet(n, "epochMonday")) -
      epochStartMs(safeGet(p, "epochMonday"))) / DAY_MS;
    if (diffDays % 7 !== 0) return { ok: false, code: "EPOCH_SHIFT_NOT_WHOLE_WEEKS" };
  }
  return { ok: true, code: null, from: pGate.epochStatus, to: nGate.epochStatus };
}

// No-Go lùi nguyên tuần sau khi đã approved (chưa tới T0 do phía gọi xét):
// trả cấu hình mới Monday +7×weeks, configVersion+1. Còn provisional thì
// từ chối — chưa có ngày để lùi, ở yên tạm chờ hỏi lại khi phát hành.
export function shiftEpochByWeeks(config = {}, weeks = 1) {
  const c = asConfig(config);
  if (!epochGate(c).open) fail("EPOCH_PROVISIONAL_NO_SHIFT", "epoch tạm: không có ngày để lùi, giữ provisional");
  if (!Number.isInteger(weeks) || weeks === 0) fail("EPOCH_SHIFT_WEEKS", "weeks phải là số nguyên khác 0");
  const ver = safeGet(c, "configVersion");
  if (!Number.isInteger(ver) || ver < 1) fail("CONFIG_VERSION", "configVersion phải nguyên >=1");
  return {
    ...c,
    epochMonday: mondayPlusWeeks(safeGet(c, "epochMonday"), weeks),
    configVersion: ver + 1,
  };
}

// config: { epochStatus, epochMonday, epochApproved, enabled (kill-switch),
//   configVersion, chronicleVersion, timezone, rewardBudgetRef: null,
//   factions } — hoặc dựng bằng weeklyThemeConfigFromEnv(env, {factions}).
// Khi tạm, factions/epochMonday được vắng mặt: không ném lỗi ra client.
// Roster chỉ kiểm cứng khi cổng mở hoặc preview nội bộ (lỗi cấu hình nội bộ).
export function createWeeklyThemeEpoch(config = {}) {
  const c = asConfig(config);
  const gate = epochGate(c);
  const configVersion = safeGet(c, "configVersion");
  const chronicleVersion = safeGet(c, "chronicleVersion");
  const timezoneOk = safeGet(c, "timezone") === undefined ||
    safeGet(c, "timezone") === WEEKLY_THEME_TIMEZONE;
  const rewardLocked = safeGet(c, "rewardBudgetRef") === undefined ||
    safeGet(c, "rewardBudgetRef") === null;
  const enabledRaw = safeGet(c, "enabled");
  const enabledOk = enabledRaw === undefined || typeof enabledRaw === "boolean";
  const versionsOk = Number.isInteger(configVersion) && configVersion >= 1 &&
    Number.isInteger(chronicleVersion) && chronicleVersion >= 1;
  // Cấu hình hỏng (timezone lạ/cấp thưởng/enabled rác/version sai/env hỏng)
  // = ẩn toàn bộ fail-closed, kể cả khi cổng epoch trông như đã mở.
  const configInvalid = !timezoneOk || !rewardLocked || !enabledOk ||
    !versionsOk || safeGet(c, "configInvalid") === true;
  const enabled = !configInvalid && enabledRaw !== false;
  const factions = safeGet(c, "factions");
  const startMs = gate.open && !configInvalid ? epochStartMs(safeGet(c, "epochMonday")) : null;
  if (startMs !== null) validateRoster(factions); // approved + roster sai: lỗi nội bộ, không trôi âm thầm

  const base = {
    timezone: WEEKLY_THEME_TIMEZONE,
    configVersion: Number.isInteger(configVersion) ? configVersion : null,
    rewardBudgetRef: null,
    epochStatus: gate.open && !configInvalid ? "approved" : "provisional",
  };

  function weekPayload(weekIndex, epochMs, roster) {
    const faction = roster[weekIndex % 4];
    const cycle = Math.floor(weekIndex / 4);
    const offset = (cycle * 10) % 25;
    const featured = Array.from({ length: 10 }, (_, k) => faction.heroes[(offset + k) % 25]);
    const startsMs = epochMs + weekIndex * WEEK_MS;
    const [thuong, ha] = faction.chapters;
    const inChapter = (ch) => featured.filter((h) => h.chapter === ch).map((h) => h.heroId);
    const weekId = `GT06-W${String(weekIndex).padStart(3, "0")}`;
    return {
      weekId,
      weekKey: `${configVersion}:${weekId}`, // kèm version: dời epoch tái dùng weekId
      weekIndex,
      factionId: faction.factionId,
      factionName: faction.factionName ?? null,
      factionCycle: cycle,
      offset,
      startsAt: isoBangkok(startsMs),
      endsAt: isoBangkok(startsMs + WEEK_MS), // exclusive
      timezone: WEEKLY_THEME_TIMEZONE,
      featuredHeroIds: featured.map((h) => h.heroId),
      featuredHeroes: featured.map((h) => ({
        heroId: h.heroId, chapter: h.chapter,
        part: h.chapter === thuong ? "thuong" : "ha",
      })),
      chronicle: {
        chronicleVersion,
        thuong: { chapter: thuong, featuredHeroIds: inChapter(thuong) },
        ha: { chapter: ha, featuredHeroIds: inChapter(ha) },
        chaptersPresent: [thuong, ha].filter((ch) => inChapter(ch).length > 0),
        defaultChapter: featured[0].chapter,
      },
      milestones: { M1: 1, M2: 3, M3: 5 },
      rewardBudgetRef: null,
      configVersion,
    };
  }

  const hidden = (state, reason) => stripEpochDates({
    ...base, state, week: null, ceremony: null,
    ceremonyDecision: { show: false, reason },
    recordSeen: false, recordProgress: false,
  });

  return {
    // Trạng thái cổng nội bộ (không ngày): điều phối biết còn phải hỏi lại.
    gate: { ...gate, configInvalid, askAgainAtRelease: base.epochStatus !== "approved" },

    // Payload công khai cho một client. Thứ tự xét: cấu hình hỏng →
    // kill-switch → provisional → before_epoch → caps → seen.
    currentWeek(nowMs, opts = {}) {
      if (!Number.isFinite(nowMs)) fail("NOW_REQUIRED", "nowMs phải tiêm từ đồng hồ server");
      const o = opts && typeof opts === "object" ? opts : {};
      const caps = safeGet(o, "caps");
      const seenWeekKey = safeGet(o, "seenWeekKey");
      if (configInvalid) return hidden("disabled", "CONFIG_INVALID");
      if (!enabled) return hidden("disabled", "KILL_SWITCH");
      if (!gate.open) return hidden("preview_epoch_provisional", EPOCH_PROVISIONAL);
      if (nowMs < startMs) {
        // Đã approved thật mới được trả nextStartsAt (ngày đã được phán).
        return {
          ...base, state: "before_epoch", week: null,
          nextStartsAt: isoBangkok(startMs),
          ceremony: null, ceremonyDecision: { show: false, reason: "BEFORE_EPOCH" },
          recordSeen: false, recordProgress: false,
        };
      }
      const weekIndex = Math.floor((nowMs - startMs) / WEEK_MS);
      const week = weekPayload(weekIndex, startMs, factions);
      const capsList = normalizeWeeklyThemeCaps(caps);
      if (!capsList || !capsList.includes(WEEKLY_THEME_CAP)) {
        return {
          ...base, state: "ok", week, visibility: "ceremony_hidden_legacy",
          ceremony: null, ceremonyDecision: { show: false, reason: "MISSING_CAPS" },
          recordSeen: false, recordProgress: true,
        };
      }
      if (seenWeekKey === week.weekKey) {
        return {
          ...base, state: "ok", week, visibility: "visible",
          ceremony: null, ceremonyDecision: { show: false, reason: "ALREADY_SEEN" },
          recordSeen: false, recordProgress: true,
        };
      }
      return {
        ...base, state: "ok", week, visibility: "visible",
        ceremony: {
          weekKey: week.weekKey, weekId: week.weekId, factionId: week.factionId,
          featuredHeroIds: week.featuredHeroIds, chronicle: week.chronicle,
          skippable: true, showOncePerWeek: true, redDot: false,
        },
        ceremonyDecision: { show: true, reason: "NEW_WEEK_WITH_CAPS" },
        recordSeen: true, recordProgress: true,
      };
    },

    // Preview NỘI BỘ/staging theo chỉ số tuần: cần epochMonday fixture +
    // roster cấp riêng; kết quả chứa ngày fixture nên tuyệt đối không gửi
    // thẳng ra client khi còn provisional (currentWeek mới là đường công khai).
    previewWeekByIndex(weekIndex) {
      if (!Number.isInteger(weekIndex) || weekIndex < 0) {
        fail("WEEK_INDEX", "weekIndex phải là số nguyên >=0");
      }
      if (configInvalid) fail("CONFIG_INVALID", "cấu hình hỏng, không preview");
      const monday = safeGet(c, "epochMonday");
      if (!isValidEpochMonday(monday)) {
        fail("EPOCH_REQUIRED", "preview nội bộ cần epochMonday fixture là thứ Hai; cấu hình thật để trống khi tạm");
      }
      validateRoster(factions);
      return { internalOnly: true, epochStatus: base.epochStatus, ...weekPayload(weekIndex, epochStartMs(monday), factions) };
    },
  };
}
