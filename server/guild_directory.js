// G08 DD22/DD225 — directory Quân Đoàn sống + đoàn đón tân thủ (hàm thuần).
// guild_store dựng candidate từ sổ đoàn thật (members/memberActive) rồi
// classifyGuild/rankGuildDirectory; ngưỡng DD225 đóng băng, không tự đổi.
// Nguyên tắc: chỉ thành viên thật tính tín hiệu sống; thiếu/mâu thuẫn dữ liệu
// thì unknown/trống trung thực; chấm đỏ chỉ khi có việc thật chờ người chơi.

export const DAY_MS = 24 * 60 * 60 * 1000;

// Ngưỡng ĐÃ CHỐT (DD225 thi hành quyết định chốt ngưỡng Quân Đoàn DD22):
// sống 7 ngày, ma sau 30 ngày, đón >=2 người thật hoạt động 7 ngày,
// dữ liệu tươi 24 giờ, nhắc tân thủ ngày 5, mục đón 5 / mục chung 20.
// Đóng băng để không nơi nào tự sửa ngưỡng lúc chạy; đổi ngưỡng phải có
// quyết định chốt mới (số liệu GT08 là căn cứ xét lại, không tự đổi).
export const THRESHOLDS = Object.freeze({
  livingWindowDays: 7,
  ghostAfterDays: 30,
  welcomeMinActiveReal7d: 2,
  dataFreshnessMs: DAY_MS,
  newcomerPromptDay: 5,
  welcomeLimit: 5,
  livingLimit: 20,
});

// Ky tu vo hinh/bidi (dot20): guildId chen zero-width la cung mot doan,
// khong nhan doi goi y/cham do; ten doan khong gia huong chu.
const INVISIBLE = /[\p{Cf}\u0000-\u001f\u007f-\u009f\ufe00-\ufe0f\u034f]/gu; // dot23: them Cc + VS/CGJ, guildId Cc tung nhan doi doan, ten chi VS len directory
// Khoang trang noi bo/NBSP (dot24): "g 1" la cung doan "g1", khong nhan doi.
// NFKC (dot25): guildId fullwidth "ｇ１" la cung doan "g1", khong nhan doi.
const canonGuildId = (s) => s.replace(INVISIBLE, "").normalize("NFKC").replace(/\s+/g, "").normalize("NFC");
const MAX_FUTURE_SKEW_MS = 60_000; // lech dong ho hoat dong cuoi (dot24)

function isFiniteNonNeg(n) {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}
// Số người/sức chứa phải số nguyên: 0,5 người thật là dữ liệu bẩn, không xếp hạng.
function isCount(n) {
  return Number.isSafeInteger(n) && n >= 0;
}
// Count chuoi nguyen tu DB/JSON (dot27): "10" tung invalid ca doan song
// lam directory rong/mat cham do; chuoi le/rac van invalid, "0" van ma.
const asCount = (n) => typeof n === "string" && /^\d+$/.test(n.trim()) ? Number(n.trim()) : n;
// Moc ISO (dot27, kieu $createdAt): lastRealActivityAt/dataAsOf chuoi ISO
// tung invalid/tat ca directory; chuoi rac van NaN fail-closed.
const asMs = (v) => typeof v === "number" ? v
  : typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v.trim()) ? Date.parse(v.trim()) : v;
function normalizeGuild(c) {
  if (!c || typeof c !== "object") return c;
  return { ...c,
    realMemberCount: asCount(c.realMemberCount),
    capacity: c.capacity == null ? c.capacity : asCount(c.capacity),
    activeRealMemberCount7d: c.activeRealMemberCount7d == null ? c.activeRealMemberCount7d : asCount(c.activeRealMemberCount7d),
    lastRealActivityAt: c.lastRealActivityAt == null ? c.lastRealActivityAt : asMs(c.lastRealActivityAt) };
}

// Phân loại một ứng viên. Trả { lifeStatus } hoặc { invalid: true }.
// unknown = thiếu dữ liệu để kết luận; invalid = dữ liệu mâu thuẫn/bẩn.
export function classifyGuild(c, now) {
  c = normalizeGuild(c);
  if (!c || typeof c.guildId !== "string" || canonGuildId(c.guildId).length === 0) {
    return { invalid: true };
  }
  if (!isCount(c.realMemberCount)) return { invalid: true };
  if (c.capacity != null && !isCount(c.capacity)) return { invalid: true };
  // Suc chua nho hon nguoi that (dot21): du lieu mau thuan, khong xep hang/goi y.
  if (c.capacity != null && c.capacity < c.realMemberCount) return { invalid: true };
  // Ten rong sau lam sach (dot21): muc khong ten tren directory la rac, invalid.
  if (typeof c.displayName !== "string" ||
      ![...c.displayName.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(INVISIBLE, " ").replace(/\s+/g, " ").trim()].length ||
      !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(c.displayName.replace(INVISIBLE, "")))
    return { invalid: true }; // ten phai co chu/so/emoji that (dot23), khong chi dau to hop/VS
  if (
    c.activeRealMemberCount7d != null &&
    (!isCount(c.activeRealMemberCount7d) ||
      c.activeRealMemberCount7d > c.realMemberCount)
  ) {
    return { invalid: true }; // hoạt động nhiều hơn số người thật: số bẩn, không tin
  }
  if (
    c.lastRealActivityAt != null &&
    (typeof c.lastRealActivityAt !== "number" ||
      !Number.isFinite(c.lastRealActivityAt) ||
      c.lastRealActivityAt - now > MAX_FUTURE_SKEW_MS) // tuong lai <=60s = lech dong ho, khong invalid ca doan (dot24)
  ) {
    return { invalid: true };
  }

  // Đoàn không thành viên thật (kể cả toàn bot/NPC) là đoàn ma, bất kể
  // tín hiệu khác khai gì.
  if (c.realMemberCount === 0) return { lifeStatus: "ghost" };

  // Thiếu một trong hai tín hiệu hoạt động thì không kết luận sống/chết.
  if (c.activeRealMemberCount7d == null || c.lastRealActivityAt == null) {
    return { lifeStatus: "unknown" };
  }

  const daysSince = Math.max(0, (now - c.lastRealActivityAt) / DAY_MS); // kep lech dong ho (dot24)
  // Mau thuan tin hieu (dot22): co nguoi hoat dong 7 ngay ma hoat dong cuoi
  // cu hon 8 ngay (cua so lich lech toi da 1 ngay; bien 7 ngay+1ms van
  // cooling theo test goc) la du lieu ban, khong xep cooling/goi y/cham do.
  if (c.activeRealMemberCount7d >= 1 && daysSince > THRESHOLDS.livingWindowDays + 1) {
    return { invalid: true };
  }
  // Mau thuan nguoc (dot23): hoat dong cuoi trong cua so 7 ngay ma 0 nguoi
  // hoat dong 7 ngay la khong the (it nhat nguoi do phai tinh), du lieu ban.
  if (c.activeRealMemberCount7d === 0 && daysSince <= THRESHOLDS.livingWindowDays) {
    return { invalid: true };
  }
  if (c.activeRealMemberCount7d >= 1 && daysSince <= THRESHOLDS.livingWindowDays) {
    return { lifeStatus: "living" };
  }
  if (daysSince <= THRESHOLDS.ghostAfterDays) return { lifeStatus: "cooling" };
  return { lifeStatus: "ghost" };
}

function slotsAvailable(c) {
  if (c.capacity == null) return null; // không rõ sức chứa: không hứa còn chỗ
  return Math.max(0, c.capacity - c.realMemberCount);
}

function isWelcomeEligible(c, lifeStatus) {
  return (
    lifeStatus === "living" &&
    c.activeRealMemberCount7d >= THRESHOLDS.welcomeMinActiveReal7d &&
    c.welcomeNewcomers === true && // cờ tự nguyện thật; null/false đều không gắn nhãn
    c.isRecruiting === true &&
    (slotsAvailable(c) ?? 0) > 0
  );
}

// Điểm nội bộ: hoạt động thật là chính, quy mô tự nó gần như không tính,
// số người hoạt động có trần log để đoàn lớn không độc chiếm gợi ý.
function score(c, lifeStatus, now) {
  const daysSince = Math.max(0, (now - c.lastRealActivityAt) / DAY_MS);
  const recency = Math.max(0, 1 - daysSince / THRESHOLDS.livingWindowDays);
  const activeRatio =
    c.realMemberCount > 0 ? c.activeRealMemberCount7d / c.realMemberCount : 0;
  const activeVolume = Math.log1p(Math.min(c.activeRealMemberCount7d, 50));
  const slots = (slotsAvailable(c) ?? 0) > 0 ? 0.5 : 0;
  const coolingPenalty = lifeStatus === "cooling" ? -100 : 0; // luôn sau mọi đoàn sống
  return coolingPenalty + recency * 4 + activeRatio * 3 + activeVolume + slots;
}

function toItem(c, lifeStatus, now, inWelcome) {
  const badges = [];
  if (inWelcome) badges.push("welcome_newcomers");
  if (lifeStatus === "living") badges.push("active_this_week");
  if (lifeStatus === "cooling") badges.push("cooling");

  const reasons = [];
  if (c.activeRealMemberCount7d >= 1) {
    reasons.push({ code: "active_real_members_7d", value: c.activeRealMemberCount7d });
  }
  reasons.push({
    code: "last_activity_days_ago",
    value: Math.max(0, Math.floor((now - c.lastRealActivityAt) / DAY_MS)),
  });
  const slots = slotsAvailable(c);
  if (slots != null && slots > 0) reasons.push({ code: "slots_available", value: slots });
  if (inWelcome) reasons.push({ code: "welcome_newcomers", value: true });

  return {
    guildId: c.guildId,
    displayName: typeof c.displayName === "string"
      ? [...c.displayName.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(INVISIBLE, " ")
          .replace(/\s+/g, " ").trim()].slice(0, 60).join("") // code point, khong cat doi surrogate
      : "",
    lifeStatus,
    badges,
    reasons,
    slotsAvailable: slots,
  };
}

function byScoreThenId(now) {
  return (a, b) => {
    const d = score(b.c, b.lifeStatus, now) - score(a.c, a.lifeStatus, now);
    if (d !== 0) return d;
    return a.c.guildId < b.c.guildId ? -1 : a.c.guildId > b.c.guildId ? 1 : 0;
  };
}

export function rankGuildDirectory(input, now) {
  const viewer = input?.viewer ?? {};
  const candidates = Array.isArray(input?.candidates) ? input.candidates : [];
  const diagnostics = { invalidCandidates: 0, ghostExcluded: 0, unknownExcluded: 0 };

  const empty = (status, emptyReason) => ({
    status,
    emptyReason,
    welcomeEmptyReason: null,
    promptWelcome: false,
    sections: { welcome: [], living: [] },
    attention: { redDot: false, count: 0, reasons: [] },
    dataAsOf: input?.dataAsOf ?? null,
    diagnostics,
  });

  // Đường ống hoạt động hỏng/cũ: không xếp hạng, không huy hiệu, không chấm đỏ.
  const dataAsOf = asMs(input?.dataAsOf); // ISO (dot27) khong tat directory
  const dataStale =
    typeof now !== "number" || !Number.isFinite(now) ||
    dataAsOf == null ||
    typeof dataAsOf !== "number" || !Number.isFinite(dataAsOf) || // NaN (dot21): moi so sanh false nen truoc day lot cua tuoi du lieu
    now - dataAsOf > THRESHOLDS.dataFreshnessMs ||
    dataAsOf - now > MAX_FUTURE_SKEW_MS; // dataAsOf tuong lai <=60s = lech dong ho (dot25), khong tat ca directory
  if (input?.activityDataAvailable !== true || dataStale) {
    return empty("data_unavailable", "activity_data_unavailable");
  }

  if (candidates.length === 0) return empty("empty", "no_guilds");

  // Khử trùng guildId: giữ bản TỐT NHẤT (dot26) — bản đầu ghost/invalid
  // cùng guildId từng che bản living thật làm directory rỗng/mất chấm đỏ;
  // bản trùng thừa vẫn tính dữ liệu bẩn ở diagnostics.
  const RANK = { living: 0, cooling: 1, unknown: 2, ghost: 3 };
  const byId = new Map();
  const classified = [];
  for (const raw of candidates) {
    // Chuẩn NFC + bỏ vô hình: guildId NFD/NFC/zero-width là cùng một đoàn (đợt19/20).
    const c0 = normalizeGuild(raw);
    const c = c0 && typeof c0.guildId === "string" ? { ...c0, guildId: canonGuildId(c0.guildId) } : c0;
    const r = classifyGuild(c, now);
    if (r.invalid) {
      diagnostics.invalidCandidates += 1;
      continue;
    }
    const prev = byId.get(c.guildId);
    if (prev) {
      diagnostics.invalidCandidates += 1;
      if (RANK[r.lifeStatus] >= RANK[prev.lifeStatus]) continue;
      prev.c = c; prev.lifeStatus = r.lifeStatus;
      continue;
    }
    const entry = { c, lifeStatus: r.lifeStatus };
    byId.set(c.guildId, entry);
    classified.push(entry);
  }
  for (const x of classified) {
    if (x.lifeStatus === "ghost") diagnostics.ghostExcluded += 1;
    if (x.lifeStatus === "unknown") diagnostics.unknownExcluded += 1;
  }

  const browsable = classified
    .filter((x) => x.lifeStatus === "living" || x.lifeStatus === "cooling")
    .sort(byScoreThenId(now));

  // Chấm đỏ: chỉ việc thật chờ người chơi, và chỉ khi chưa có đoàn.
  const viewerGuildId = typeof viewer.guildId === "string" && canonGuildId(viewer.guildId) ? canonGuildId(viewer.guildId) : null;
  // guildId co mat nhung ban (so/chi vo hinh, dot22): khong biet da co doan
  // hay chua thi fail-closed, khong cham do/prompt/goi y don tan thu gia.
  const viewerGuildUnknown = viewer.guildId != null && viewerGuildId == null;
  const attentionReasons = [];
  if (viewerGuildId == null && !viewerGuildUnknown) {
    // Chỉ đoàn sống/cooling mới là việc thật chờ được: đoàn ma (toàn NPC/bot)
    // hay unknown không được tạo chấm đỏ giả người thật.
    for (const { c, lifeStatus } of classified) {
      if (lifeStatus !== "living" && lifeStatus !== "cooling") continue;
      if (c.pendingInvite === true) {
        attentionReasons.push({ code: "pending_invite", guildId: c.guildId });
      }
      if (c.applicationApproved === true) {
        attentionReasons.push({ code: "application_approved", guildId: c.guildId });
      }
    }
  }

  const attentionCount = new Set(attentionReasons.map((r) => r.guildId)).size;
  if (browsable.length === 0) {
    const out = empty("empty", "no_living_guilds");
    out.attention = {
      redDot: attentionCount > 0,
      count: attentionCount,
      reasons: attentionReasons,
    };
    return out;
  }

  const alreadyInGuild = viewerGuildId != null || viewerGuildUnknown;
  const welcome = alreadyInGuild
    ? []
    : browsable
        .filter((x) => isWelcomeEligible(x.c, x.lifeStatus))
        .slice(0, THRESHOLDS.welcomeLimit)
        .map((x) => toItem(x.c, x.lifeStatus, now, true));

  const living = browsable
    .slice(0, THRESHOLDS.livingLimit)
    .map((x) => toItem(x.c, x.lifeStatus, now, false));

  const promptWelcome =
    !alreadyInGuild &&
    Number.isSafeInteger(viewer.newcomerDay) &&
    viewer.newcomerDay >= THRESHOLDS.newcomerPromptDay && viewer.newcomerDay <= 3650 &&
    viewer.dismissedWelcomePrompt !== true &&
    welcome.length > 0;

  return {
    status: "ok",
    emptyReason: null,
    welcomeEmptyReason: alreadyInGuild
      ? "already_in_guild"
      : welcome.length === 0
        ? "no_welcome_guilds"
        : null,
    promptWelcome,
    sections: { welcome, living },
    attention: {
      redDot: attentionCount > 0,
      count: attentionCount,
      reasons: attentionReasons,
    },
    dataAsOf: input.dataAsOf,
    diagnostics,
  };
}
