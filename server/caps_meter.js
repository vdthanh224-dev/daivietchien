// DD35 (Sóng 1, mốc CT0001 6b98d57) — đếm client caps/legacy + egress theo
// caps + CAPS_REQUEST nhắc cập nhật, thích ứng từ mock staging DD35 lên
// payload CLIENT_CAPS thật tại mốc: {timer, gzipState, draftGzip,
// clientVersion} (client_caps.js). CAPS_REQUEST/nhắc TẮT mặc định ở wiring
// server.js (killSwitch=true trừ khi CAPS_REQUEST_ENABLED=1) vì client hiện
// chưa xử lý hai tin này; đếm tổng hợp RAM, không lưu JWT/IP/tài khoản,
// báo cáo không chứa connId. Không khóa mềm/cứng/đá trong đợt này.

export const CLASS = Object.freeze({
  PENDING: "pending", // chưa đủ 10+10s, chưa được tính legacy
  CAPS: "caps", // đã khai CLIENT_CAPS
  LEGACY: "legacy", // hết 10+10s sau CAPS_REQUEST vẫn không khai
  EXEMPT: "exempt", // admin/tester miễn trừ còn hạn
});

const FORBIDDEN_KEYS = ["jwt", "token", "authorization", "ip", "email", "password", "accountId", "userId"];

function assertNoForbidden(obj, where) {
  if (!obj || typeof obj !== "object") return;
  for (const k of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.includes(k)) throw new Error(`forbidden field ${k} in ${where}`);
  }
}

// Chuẩn hoá caps khai báo: mảng chuỗi hoặc object {tenCaps: true} — khớp
// payload thật {timer/gzipState/draftGzip: boolean, clientVersion: số};
// clientVersion không phải boolean true nên không lọt vào danh sách caps.
export function normalizeCaps(input) {
  if (Array.isArray(input)) return [...new Set(input.filter((x) => typeof x === "string" && x))];
  if (input && typeof input === "object") {
    assertNoForbidden(input, "caps");
    return Object.keys(input).filter((k) => input[k] === true);
  }
  return null; // không khai / khai sai dạng
}

export function createCapsMeter(opts = {}) {
  const cfg = {
    firstWaitMs: opts.firstWaitMs ?? 10_000, // DD17: chờ 10+10s
    secondWaitMs: opts.secondWaitMs ?? 10_000,
    reminderCooldownMs: opts.reminderCooldownMs ?? 24 * 3600_000, // đề xuất: nhắc tối đa 1 lần/ngày/kết nối dài hạn
    smallCellMin: opts.smallCellMin ?? 20, // ẩn ô build quá nhỏ trong báo cáo tổng hợp
  };
  // Kill-switch: master tắt CAPS_REQUEST + nhắc ngay lập tức; đếm egress tách riêng.
  const switches = {
    killSwitch: opts.killSwitch ?? true, // true = dừng CAPS_REQUEST + nhắc (mặc định Sóng 1)
    countingEnabled: opts.countingEnabled ?? true, // đếm caps/egress tổng hợp
  };
  const conns = new Map(); // connId (mờ, do server cấp) -> trạng thái; không lưu JWT/IP/tài khoản
  const egress = new Map(); // `${class}|${type}` -> {bytes, messages}
  let requestsSent = 0;
  let remindersSent = 0;

  function bucket(cls, type) {
    const key = `${cls}|${type}`;
    if (!egress.has(key)) egress.set(key, { cls, type, bytes: 0, messages: 0 });
    return egress.get(key);
  }

  return {
    config: cfg,
    switches,

    setKillSwitch(on) { switches.killSwitch = Boolean(on); },
    setCountingEnabled(on) { switches.countingEnabled = Boolean(on); },

    // Kết nối mới hoặc reconnect: luôn bắt đầu pending, phải khai lại caps.
    // exemptUntilMs: mốc hết hạn miễn trừ admin/tester (đề xuất), null = không miễn trừ.
    connect(connId, nowMs, { exemptUntilMs = null, build = null } = {}) {
      if (!connId || typeof connId !== "string") throw new Error("connId required");
      conns.set(connId, {
        cls: CLASS.PENDING,
        connectedAt: nowMs,
        requestStage: 0, // 0 chưa gửi, 1 đã gửi lần 1, 2 đã gửi lần 2
        nextDeadline: null,
        caps: null,
        build: typeof build === "string" && build ? build : null, // trường build: ĐỀ XUẤT MỚI
        exemptUntilMs,
        inMatch: false,
        lastReminderAt: null,
        reminderPending: false,
      });
    },

    disconnect(connId) { conns.delete(connId); },

    // Client khai CLIENT_CAPS (lần đầu hoặc khai lại sau reconnect/CAPS_REQUEST).
    declareCaps(connId, capsInput, nowMs, { build = null } = {}) {
      const c = conns.get(connId);
      if (!c) return false;
      const caps = normalizeCaps(capsInput);
      if (caps === null) return false; // khai sai dạng: giữ pending, không phạt
      c.caps = caps;
      c.cls = CLASS.CAPS;
      c.requestStage = 0;
      c.nextDeadline = null;
      c.reminderPending = false;
      if (typeof build === "string" && build) c.build = build;
      return true;
    },

    setInMatch(connId, inMatch) {
      const c = conns.get(connId);
      if (c) c.inMatch = Boolean(inMatch);
    },

    classOf(connId, nowMs) {
      const c = conns.get(connId);
      if (!c) return null;
      if (c.exemptUntilMs !== null && nowMs < c.exemptUntilMs && c.cls !== CLASS.CAPS) return CLASS.EXEMPT;
      return c.cls;
    },

    // Vòng quét định kỳ của server (mock: gọi tay với đồng hồ giả).
    // Trả danh sách hành động cần gửi: CAPS_REQUEST hoặc nhắc cập nhật.
    // KHÔNG BAO GIỜ trả hành động khóa/đá/ngắt kết nối — đợt này chỉ nhắc.
    tick(nowMs) {
      const actions = [];
      if (switches.killSwitch) return actions; // kill-switch: im lặng hoàn toàn
      for (const [connId, c] of conns) {
        const exempt = c.exemptUntilMs !== null && nowMs < c.exemptUntilMs;
        if (c.cls === CLASS.CAPS || exempt) continue;
        if (c.cls === CLASS.PENDING) {
          if (c.requestStage === 0) {
            c.requestStage = 1;
            c.nextDeadline = nowMs + cfg.firstWaitMs;
            requestsSent++;
            actions.push({ connId, action: "CAPS_REQUEST", attempt: 1 });
          } else if (c.requestStage === 1 && nowMs >= c.nextDeadline) {
            c.requestStage = 2;
            c.nextDeadline = nowMs + cfg.secondWaitMs;
            requestsSent++;
            actions.push({ connId, action: "CAPS_REQUEST", attempt: 2 });
          } else if (c.requestStage === 2 && nowMs >= c.nextDeadline) {
            c.cls = CLASS.LEGACY; // chỉ tính legacy sau đủ 10+10s
            c.reminderPending = true;
          }
        }
        if (c.cls === CLASS.LEGACY && c.reminderPending && !c.inMatch) {
          const cooled = c.lastReminderAt === null || nowMs - c.lastReminderAt >= cfg.reminderCooldownMs;
          if (cooled) {
            c.lastReminderAt = nowMs;
            c.reminderPending = false;
            remindersSent++;
            actions.push({ connId, action: "REMIND_UPDATE" }); // nhắc, không khóa cứng
          }
        }
      }
      return actions;
    },

    // Đếm egress theo lớp caps tại thời điểm gửi. bytes = byte thật trên dây
    // (adapter nối thật đo ở điểm gửi; mock nhận số nguyên không âm).
    recordEgress(connId, type, bytes, nowMs) {
      if (!switches.countingEnabled) return false;
      if (!Number.isInteger(bytes) || bytes < 0) throw new Error("bytes must be non-negative integer");
      if (typeof type !== "string" || !type) throw new Error("type required");
      const cls = this.classOf(connId, nowMs) ?? "unknown";
      const b = bucket(cls, type);
      b.bytes += bytes;
      b.messages += 1;
      return true;
    },

    // Báo cáo tổng hợp cho Thái Phủ: chỉ số gộp, không connId/danh tính/JWT.
    report(nowMs) {
      const active = { pending: 0, caps: 0, legacy: 0, exempt: 0 };
      const buildCounts = new Map();
      const featureCounts = new Map();
      for (const [connId, c] of conns) {
        const cls = this.classOf(connId, nowMs);
        active[cls]++;
        const buildKey = c.build ?? "unknown";
        buildCounts.set(buildKey, (buildCounts.get(buildKey) ?? 0) + 1);
        if (c.caps) for (const f of c.caps) featureCounts.set(f, (featureCounts.get(f) ?? 0) + 1);
      }
      const classified = active.caps + active.legacy; // mẫu số % legacy: loại pending + exempt
      const egressByClass = {};
      let totalBytes = 0;
      for (const b of egress.values()) {
        egressByClass[b.cls] ??= { bytes: 0, messages: 0, byType: {} };
        egressByClass[b.cls].bytes += b.bytes;
        egressByClass[b.cls].messages += b.messages;
        egressByClass[b.cls].byType[b.type] = { bytes: b.bytes, messages: b.messages };
        totalBytes += b.bytes;
      }
      for (const v of Object.values(egressByClass)) {
        v.sharePct = totalBytes ? +(100 * v.bytes / totalBytes).toFixed(2) : 0;
        v.avgBytesPerMessage = v.messages ? Math.round(v.bytes / v.messages) : 0;
      }
      const builds = {};
      let suppressedBuilds = 0;
      for (const [k, n] of buildCounts) {
        if (n < cfg.smallCellMin && k !== "unknown") { suppressedBuilds++; continue; }
        builds[k] = n;
      }
      return {
        active,
        legacyPctOfClassified: classified ? +(100 * active.legacy / classified).toFixed(2) : null,
        classifiedDenominator: classified,
        egressByClass,
        totalEgressBytes: totalBytes,
        capsFeatures: Object.fromEntries(featureCounts),
        builds,
        suppressedSmallBuildCells: suppressedBuilds,
        capsRequestsSent: requestsSent,
        remindersSent,
        killSwitch: switches.killSwitch,
        countingEnabled: switches.countingEnabled,
      };
    },
  };
}
