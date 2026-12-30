// DD28 / GT08 (Sóng 1, mốc CT0001 6b98d57) — đo vòng lõi 4 chỉ số giữ chân,
// riêng tư tối thiểu. Wiring server.js giữ collectionEnabled=false cứng:
// chưa nối điểm phát sự kiện, chưa bật thu thập khi Lại Bộ chưa ký contract mục 7.
// Không ghi server thật, không thu thập dữ liệu thật. Cổng thu thập MẶC ĐỊNH TẮT:
// chỉ bật khi Lại Bộ đã xét ký danh sách trường dữ liệu (xem contract.md mục 7).
//
// Nguyên tắc riêng tư:
// - Allowlist trường chặt: trường ngoài danh sách (chat, tên, email, IP,
//   deviceId, vị trí...) bị TỪ CHỐI, không âm thầm lưu.
// - Không danh tính bền: chỉ sessionKey băm giả danh xoay theo ngày
//   (server cấp, muối hủy sau ngày) — đủ nối sự kiện trong một phiên,
//   không nối chéo ngày, không đo retention theo người.
// - Cờ xã hội do server tính thành boolean; không ghi id bạn/đồng đoàn.
// - Timestamp do server đóng; không tin đồng hồ client.

export const EVENT_TYPES = Object.freeze([
  "lobby_entered",   // vào sảnh (kèm số chấm đỏ đang hiển thị)
  "match_started",   // vào trận (kèm cờ có bạn/đồng đoàn do server tính)
  "board_viewed",    // xem bảng xếp hạng
  "goal_set",        // phụ GT03: đặt mục tiêu tự chọn (không vào 4 chỉ số chính)
]);

export const BOARD_KINDS = Object.freeze(["chien_cong", "vang", "other"]);
export const GOAL_KINDS = Object.freeze(["general", "skin", "other"]);

// Trường cho phép theo từng loại sự kiện. Ngoài danh sách này = từ chối.
const ALLOWED_FIELDS = Object.freeze({
  lobby_entered: ["type", "eventId", "sessionKey", "visitKey", "occurredAtMs", "redDotCount"],
  match_started: ["type", "eventId", "sessionKey", "matchKey", "occurredAtMs", "hasFriendOrGuildmate"],
  board_viewed: ["type", "eventId", "sessionKey", "occurredAtMs", "boardKind"],
  goal_set: ["type", "eventId", "sessionKey", "occurredAtMs", "goalKind"],
});

const MAX_RED_DOTS = 9; // trần chống rác; mục tiêu thiết kế là tối đa 1 (GT01)
export const LOBBY_TO_MATCH_WINDOW_MS = 30_000;

function isNonEmptyString(v) {
  return typeof v === "string" && v.length > 0 && v.length <= 128;
}

// Kiểm một sự kiện. Trả { ok:true, event } hoặc { ok:false, reason }.
// Không sửa/làm sạch âm thầm: sai schema là loại, để lỗi lộ ra khi tích hợp.
export function validateEvent(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "not_an_object" };
  }
  const type = raw.type;
  if (!EVENT_TYPES.includes(type)) return { ok: false, reason: "unknown_type" };

  const allowed = ALLOWED_FIELDS[type];
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) return { ok: false, reason: `field_not_allowed:${key}` };
  }
  if (!isNonEmptyString(raw.eventId)) return { ok: false, reason: "bad_event_id" };
  if (!isNonEmptyString(raw.sessionKey)) return { ok: false, reason: "bad_session_key" };
  if (!Number.isFinite(raw.occurredAtMs) || raw.occurredAtMs < 0) {
    return { ok: false, reason: "bad_timestamp" };
  }

  if (type === "lobby_entered") {
    if (!isNonEmptyString(raw.visitKey)) return { ok: false, reason: "bad_visit_key" };
    if (!Number.isInteger(raw.redDotCount) || raw.redDotCount < 0 || raw.redDotCount > MAX_RED_DOTS) {
      return { ok: false, reason: "bad_red_dot_count" };
    }
  }
  if (type === "match_started") {
    if (!isNonEmptyString(raw.matchKey)) return { ok: false, reason: "bad_match_key" };
    if (typeof raw.hasFriendOrGuildmate !== "boolean") {
      return { ok: false, reason: "bad_social_flag" };
    }
  }
  if (type === "board_viewed" && !BOARD_KINDS.includes(raw.boardKind)) {
    return { ok: false, reason: "bad_board_kind" };
  }
  if (type === "goal_set" && !GOAL_KINDS.includes(raw.goalKind)) {
    return { ok: false, reason: "bad_goal_kind" };
  }
  return { ok: true, event: { ...raw } };
}

// Kho sự kiện mock trong bộ nhớ. collectionEnabled mặc định false:
// chưa có chữ ký Lại Bộ thì ingest không ghi gì cả.
export function createEventStore({ collectionEnabled = false } = {}) {
  const events = [];
  const seenEventIds = new Set();
  return {
    get collectionEnabled() { return collectionEnabled; },
    get size() { return events.length; },
    ingest(raw) {
      if (!collectionEnabled) return { stored: false, reason: "collection_disabled" };
      const checked = validateEvent(raw);
      if (!checked.ok) return { stored: false, reason: checked.reason };
      if (seenEventIds.has(checked.event.eventId)) {
        return { stored: false, reason: "duplicate_event" };
      }
      seenEventIds.add(checked.event.eventId);
      events.push(checked.event);
      return { stored: true };
    },
    list() { return [...events]; },
  };
}

function ratio(numerator, denominator) {
  // Mẫu số 0 -> null (chưa có dữ liệu), tuyệt đối không báo 0% gây kết luận sai.
  return {
    numerator,
    denominator,
    value: denominator === 0 ? null : numerator / denominator,
  };
}

// Tính 4 chỉ số vòng lõi từ danh sách sự kiện đã qua validateEvent.
// Định nghĩa đầy đủ ở contract.md mục 4.
export function computeCoreLoopMetrics(events) {
  const valid = [];
  let rejected = 0;
  for (const raw of events) {
    const checked = validateEvent(raw);
    if (checked.ok) valid.push(checked.event);
    else rejected += 1;
  }
  valid.sort((a, b) => a.occurredAtMs - b.occurredAtMs);

  // Khử trùng lượt vào sảnh theo visitKey (client báo lặp không nhân mẫu số).
  const visits = new Map(); // visitKey -> { sessionKey, atMs, redDotCount }
  for (const e of valid) {
    if (e.type === "lobby_entered" && !visits.has(e.visitKey)) {
      visits.set(e.visitKey, {
        sessionKey: e.sessionKey, atMs: e.occurredAtMs, redDotCount: e.redDotCount,
      });
    }
  }

  const matchesBySession = new Map(); // sessionKey -> [occurredAtMs...] đã sắp xếp
  const matches = new Map(); // matchKey -> hasSocial (OR mọi lượt người-trận)
  for (const e of valid) {
    if (e.type !== "match_started") continue;
    if (!matchesBySession.has(e.sessionKey)) matchesBySession.set(e.sessionKey, []);
    matchesBySession.get(e.sessionKey).push(e.occurredAtMs);
    matches.set(e.matchKey, (matches.get(e.matchKey) ?? false) || e.hasFriendOrGuildmate);
  }

  // Chỉ số 1: % lượt vào sảnh -> vào trận trong 30 giây.
  // Trận phải bắt đầu SAU khi vào sảnh và trong cửa sổ; đúng 30.000ms tính đạt.
  let lobbyToMatch30s = 0;
  for (const visit of visits.values()) {
    const times = matchesBySession.get(visit.sessionKey) ?? [];
    const hit = times.some(
      (t) => t >= visit.atMs && t - visit.atMs <= LOBBY_TO_MATCH_WINDOW_MS,
    );
    if (hit) lobbyToMatch30s += 1;
  }

  // Chỉ số 2: số chấm đỏ trung bình mỗi lượt vào sảnh (+ phụ: % lượt >1 chấm).
  let redDotTotal = 0;
  let redDotOverOne = 0;
  for (const visit of visits.values()) {
    redDotTotal += visit.redDotCount;
    if (visit.redDotCount > 1) redDotOverOne += 1;
  }

  // Chỉ số 3: % phiên xem bảng rồi đánh trận sau đó trong cùng phiên.
  // Trận trước khi xem bảng không tính.
  const firstBoardAt = new Map(); // sessionKey -> occurredAtMs đầu tiên
  for (const e of valid) {
    if (e.type === "board_viewed" && !firstBoardAt.has(e.sessionKey)) {
      firstBoardAt.set(e.sessionKey, e.occurredAtMs);
    }
  }
  let boardToMatch = 0;
  for (const [sessionKey, boardAt] of firstBoardAt) {
    const times = matchesBySession.get(sessionKey) ?? [];
    if (times.some((t) => t > boardAt)) boardToMatch += 1;
  }

  // Chỉ số 4: % trận có ít nhất một cặp bạn/đồng đoàn (đếm theo trận duy nhất).
  let socialMatches = 0;
  for (const hasSocial of matches.values()) if (hasSocial) socialMatches += 1;

  // Phụ GT03: số phiên đặt mục tiêu (không vào 4 chỉ số chính).
  const goalSessions = new Set(
    valid.filter((e) => e.type === "goal_set").map((e) => e.sessionKey),
  );

  return {
    lobbyToMatch30sRate: ratio(lobbyToMatch30s, visits.size),
    avgRedDotsPerLobbyVisit: {
      totalRedDots: redDotTotal,
      lobbyVisits: visits.size,
      value: visits.size === 0 ? null : redDotTotal / visits.size,
    },
    redDotOverOneRate: ratio(redDotOverOne, visits.size),
    boardToMatchRate: ratio(boardToMatch, firstBoardAt.size),
    socialMatchRate: ratio(socialMatches, matches.size),
    goalSetSessions: goalSessions.size,
    rejectedEvents: rejected,
  };
}

// Báo cáo tổng hợp: chỉ số + tử/mẫu, ẩn ô nhỏ dưới ngưỡng n tối thiểu
// (chống suy danh tính khi ít người chơi; ngưỡng do Lại Bộ chốt, mặc định 20).
export function buildAggregateReport(events, { minCellSize = 20 } = {}) {
  const m = computeCoreLoopMetrics(events);
  const guard = (r) => (r.denominator < minCellSize
    ? { numerator: null, denominator: r.denominator, value: null, suppressed: true }
    : { ...r, suppressed: false });
  return {
    lobbyToMatch30sRate: guard(m.lobbyToMatch30sRate),
    avgRedDotsPerLobbyVisit: m.avgRedDotsPerLobbyVisit.lobbyVisits < minCellSize
      ? { totalRedDots: null, lobbyVisits: m.avgRedDotsPerLobbyVisit.lobbyVisits, value: null, suppressed: true }
      : { ...m.avgRedDotsPerLobbyVisit, suppressed: false },
    boardToMatchRate: guard(m.boardToMatchRate),
    socialMatchRate: guard(m.socialMatchRate),
    minCellSize,
  };
}
