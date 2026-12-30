// DD234 — Adapter epochStatus provisional (Công Bộ, staging thuần).
// Căn cứ: DD215 mục 2 (phán Bệ hạ: epoch tuần chủ đề làm TẠM, chưa biết
// ngày phát hành, khi phát hành hỏi lại, không ấn ngày) + DD64 mock/contract
// + DD64/cap-nhat-DD215.md. Vá đúng hai chỗ hở DD215 nêu:
//   (a) mock DD64 chưa có epochStatus — fixture epochApproved=true là lễ hiện;
//   (b) mock before_epoch trả nextStartsAt = ngày fixture ra client.
// Adapter này bọc mock DD64, KHÔNG sửa mock/contract DD64, không hardcode
// ngày nào, không đọc Date.now(), không I/O, không ghi server/máy/push/APK.
//
// Luật fail-closed (thứ tự xét DD215: kill-switch → provisional →
// before_epoch → caps → seen):
// - epochStatus mặc định "provisional". Chỉ đúng chuỗi "approved" mới xét
//   mở; thiếu/sai/lạ/khác hoa-thường đều coi là tạm.
// - epochApproved=true ĐƠN ĐỘC không mở lễ. Mở chỉ khi đồng thời:
//   epochStatus="approved" + epochApproved=true + epochMonday hợp lệ
//   (thứ Hai, do phán phát hành cấp — adapter không tự suy ngày).
//   Thiếu một trong ba = provisional, không ném lỗi ra client công khai,
//   không lộ giá trị ngày nào trong payload.
// - Khi tạm: state="preview_epoch_provisional", ceremony=null,
//   reason="EPOCH_PROVISIONAL", week=null (không weekKey để ghi
//   seen/progress thật), và payload bị lột đệ quy nextStartsAt/startsAt/
//   endsAt ở mọi độ sâu — kể cả khi mock bên trong sau này đổi cách trả.
//   Bất kể caps/seen/đồng hồ đã qua ngày fixture hay chưa.
// - Khi đã approved thật: uỷ quyền nguyên vẹn cho mock DD64 (before_epoch
//   được trả nextStartsAt vì ngày đã được phán; caps/seen/kill-switch
//   giữ nguyên luật DD64). Chuyển provisional→approved phải tăng
//   configVersion ở cấu hình gọi (DD215) để weekKey thật khác khóa tạm —
//   adapter không tự tăng vì không biết version tạm đang dùng ở đâu.
import { createWeeklyTheme } from "../DD64/weekly-theme.mock.mjs";

export const EPOCH_PROVISIONAL = "EPOCH_PROVISIONAL";
const DATE_KEYS = new Set(["nextStartsAt", "startsAt", "endsAt", "epochMonday", "epochDate", "epochStartsAt"]); // dot9: lot ca khoa ngay epoch neu mock sau nay tra

// Lột đệ quy mọi trường ngày epoch khỏi payload công khai (phòng thủ
// chiều sâu: không tin payload bên trong đã sạch). Trả bản sao mới.
export function stripEpochDates(value) {
  if (Array.isArray(value)) return value.map(stripEpochDates);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (DATE_KEYS.has(k)) continue;
      out[k] = stripEpochDates(v);
    }
    return out;
  }
  return value;
}

// epochMonday hợp lệ = chuỗi YYYY-MM-DD là ngày thật và là thứ Hai.
// Chỉ kiểm hình dạng/thứ, KHÔNG so với "hôm nay", không suy ngày gần nhất.
function isValidEpochMonday(epochMonday) {
  if (typeof epochMonday !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(epochMonday)) return false;
  const [y, m, d] = epochMonday.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d && dt.getUTCDay() === 1;
}

// Đủ điều kiện mở epoch hay chưa. Xuất ra để phía gọi/test đối chiếu,
// không chứa ngày trong kết quả.
export function epochGate(config = {}) {
  if (!config || typeof config !== "object") config = {}; // dot9: null -> provisional fail-closed
  const statusApproved = config.epochStatus === "approved";
  const flagApproved = config.epochApproved === true;
  const mondayOk = isValidEpochMonday(config.epochMonday);
  return {
    open: statusApproved && flagApproved && mondayOk,
    // Lý do đóng ở mức cấu hình (nội bộ/log), không kèm giá trị ngày.
    closedBy: statusApproved && flagApproved && mondayOk ? null
      : !statusApproved ? "EPOCH_STATUS_NOT_APPROVED"
      : !flagApproved ? "EPOCH_FLAG_NOT_APPROVED"
      : "EPOCH_MONDAY_MISSING_OR_INVALID",
  };
}

// config: như DD64 createWeeklyTheme + epochStatus?: string.
// Khi tạm, epochMonday/epochApproved/factions có thể vắng mặt hoàn toàn
// (chưa ấn ngày thì không có gì để cấp) — adapter không đòi, không ném
// EPOCH_REQUIRED ra client. Roster/tham số chỉ bị mock kiểm cứng khi
// cổng đã mở thật; cấu hình approved mà roster sai vẫn ném lỗi DD64
// (lỗi cấu hình nội bộ, không phải trạng thái cho client).
export function createEpochGatedWeeklyTheme(config = {}) {
  if (!config || typeof config !== "object") config = {}; // dot9 fail-closed provisional
  const enabled = config.enabled !== false;
  const gate = epochGate(config);
  // Chỉ dựng mock khi cổng mở: khi tạm không chạm lịch fixture nào cả.
  const inner = gate.open ? createWeeklyTheme(config) : null;

  const base = {
    timezone: "Asia/Bangkok",
    configVersion: Number.isInteger(config.configVersion) ? config.configVersion : null,
    rewardBudgetRef: null, // DD215/DD64: epoch tạm không phát/không hứa thưởng
    epochStatus: gate.open ? "approved" : "provisional",
  };

  return {
    // Trạng thái cổng cho phía gọi nội bộ (không chứa ngày).
    gate,

    // Payload công khai cho một client. nowMs tiêm từ đồng hồ server.
    currentWeek(nowMs, opts = {}) {
      const { caps = undefined, seenWeekKey = null } = opts && typeof opts === "object" ? opts : {}; // dot12: opts null/rac -> payload tam, khong TypeError/lo ngay
      if (!Number.isFinite(nowMs)) {
        const e = new Error("NOW_REQUIRED: nowMs phải tiêm từ đồng hồ server");
        e.code = "NOW_REQUIRED";
        throw e;
      }
      // 1) Kill-switch trước mọi thứ (DD215 thứ tự xét).
      if (!enabled) {
        return stripEpochDates({
          ...base, state: "disabled", week: null, ceremony: null,
          ceremonyDecision: { show: false, reason: "KILL_SWITCH" },
          recordSeen: false, recordProgress: false,
        });
      }
      // 2) Provisional: ẩn tuyệt đối, không ngày, không weekKey thật.
      if (!gate.open) {
        return stripEpochDates({
          ...base, state: "preview_epoch_provisional", week: null,
          ceremony: null,
          ceremonyDecision: { show: false, reason: EPOCH_PROVISIONAL },
          recordSeen: false, recordProgress: false,
        });
      }
      // 3) Đã approved thật: luật DD64 nguyên vẹn (before_epoch/caps/seen).
      const payload = inner.currentWeek(nowMs, { caps, seenWeekKey });
      return {
        ...payload, epochStatus: "approved",
        recordSeen: payload.state === "ok",
        recordProgress: payload.state === "ok",
      };
    },

    // Preview nội bộ/staging theo chỉ số tuần (DD215: ngày chỉ ở preview
    // nội bộ). Khi tạm vẫn cần epochMonday fixture + roster để tính lịch
    // tương đối; kết quả PHẢI lột ngày trước khi ra client công khai —
    // hàm này cố ý không có đường tắt ra public payload.
    previewWeekByIndex(weekIndex) {
      if (inner) return inner.weekByIndex(weekIndex);
      // Tạm: dựng mock preview từ fixture được cấp riêng cho staging;
      // thiếu fixture/roster thì lỗi cấu hình nội bộ, không bịa lịch.
      const preview = createWeeklyTheme({ ...config, epochApproved: false });
      return preview.weekByIndex(weekIndex);
    },
  };
}
