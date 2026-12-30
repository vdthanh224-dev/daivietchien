// DD233: chép nguyên cấu hình phanh DD142 vào nền hợp nhất (ngưỡng vẫn CHƯA PHÁN).
// DD142 / CT0001 — cấu hình phanh staging, NGƯỠNG CHƯA PHÁN.
// Giá trị mặc định chỉ là chỗ giữ (placeholder) lấy từ đề xuất DD76/DD124
// (2 trận tính mốc/ngày/đối thủ) và một cửa sổ hoạt động tạm để test được;
// Tể Tướng/Bệ hạ phán mới thành ngưỡng thật. Đây là phanh giá trị giả
// (đối thủ lặp, treo sảnh), KHÔNG phải trần tổng kiếm: đấu đối thủ khác
// nhau / hoạt động thật thì tính đủ, không giới hạn tổng.
export const PHANH_DD142_DEFAULT = Object.freeze({
  opponentPerDayLimit: 2,          // CHƯA PHÁN (đề xuất DD76/DD124 P0-3)
  onlineActivityWindowMs: 5 * 60 * 1000, // CHƯA PHÁN (chỗ giữ để test)
});

// Fail-closed: không truyền override -> dùng mặc định chờ phán ở trên.
// Có truyền override (chỉ mã server được truyền, không bao giờ từ payload
// client) mà trường thiếu/sai kiểu/âm -> trường đó = 0 (phanh đóng chặt:
// không trận nào tính mốc / không giây online nào được cộng), tuyệt đối
// không lặng lẽ rơi về mặc định.
export function resolvePhanhConfig(override) {
  if (override === undefined) return { ...PHANH_DD142_DEFAULT };
  const o = override && typeof override === "object" ? override : {};
  const lim = o.opponentPerDayLimit;
  const win = o.onlineActivityWindowMs;
  return {
    opponentPerDayLimit:
      Number.isSafeInteger(lim) && lim >= 0 ? lim : 0,
    onlineActivityWindowMs:
      Number.isSafeInteger(win) && win > 0 ? win : 0,
  };
}

// Chuẩn hóa danh sách đối thủ người thật do SERVER suy (settle), nhận
// opponentIds (mảng, đường mới) hoặc opponentKey (chuỗi "id1,id2", đường
// CT0001 hiện tại server.js:421). Rỗng/thiếu/dị dạng/chứa chính mình ->
// null (fail-closed: trận bot/không đối thủ người thật không tính mốc).
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/;
export function parseOpponentIds(input, selfId) {
  let raw;
  if (Array.isArray(input?.opponentIds)) raw = input.opponentIds;
  else if (typeof input?.opponentKey === "string" && input.opponentKey.trim() !== "")
    raw = input.opponentKey.split(",");
  else return null;
  const ids = [];
  for (const x of raw) {
    if (typeof x !== "string") return null;
    const id = x.trim();
    if (!ID_RE.test(id) || id === selfId) return null;
    if (!ids.includes(id)) ids.push(id);
  }
  return ids.length ? ids.sort() : null;
}
