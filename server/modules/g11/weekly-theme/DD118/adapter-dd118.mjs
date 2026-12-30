// DD118-dot9 — adapter staging thưởng tuần chủ đề, fail-closed.
// Số theo bao-cao.md DD118: 1.000 Bạc/tuần/người, M1 200/M2 500/M3 300,
// lễ đổi cờ 0, không trần (đính chính 10:58), mỗi mốc một lần/(người,tuần).
// Mặc định rewardEnabled=false + epochApproved=false: chỉ preview, KHÔNG
// phát, KHÔNG hứa số. Bật thật cần phán epoch + duyệt riêng (C), adapter
// này không tự bật kinh tế thật, không nối server/client.
export const DD118_MILESTONES = Object.freeze({ M1: 200, M2: 500, M3: 300 });
export const DD118_CONFIG_MAC_DINH = Object.freeze({
  rewardEnabled: false, epochApproved: false, rewardBudgetRef: null,
  weeklyRewardBudgetBac: 1000, dailyCap: null, weeklyCap: null,
});

const isStr = (x) => typeof x === "string" && x.trim().length > 0;
// DD118-dot12: player/week đệm khoảng trắng (" p "/" w ") từng là biên lai
// khác và trả mốc lần hai/ba — định danh phải chuẩn hoá không đệm.
const isKey = (x) => isStr(x) && x === x.trim();

export class AdapterDD118 {
  constructor(config = {}) {
    // DD118-dot11: config null/rác = tắt hẳn, không sập (fail-closed).
    if (!config || typeof config !== "object" || Array.isArray(config)) config = {};
    // Chỉ boolean true tường minh mới bật; rác/thiếu = tắt (fail-closed).
    this.rewardEnabled = config.rewardEnabled === true;
    this.epochApproved = config.epochApproved === true;
    this.rewardBudgetRef = isKey(config.rewardBudgetRef) ? config.rewardBudgetRef : null;
    this.bienLai = new Set(); // `${playerId}|${weekKey}|${milestone}`
  }
  get batDuoc() { return this.rewardEnabled && this.epochApproved && this.rewardBudgetRef !== null; }
  // Preview: chưa bật thì không hiện số/không hứa (khớp DD64/DD40).
  preview() {
    if (!this.batDuoc) return { status: "preview", promise: false, amounts: null,
      reason: !this.epochApproved ? "EPOCH_NOT_APPROVED" : "REWARD_NOT_ENABLED", ceremony: null };
    return { status: "promised", promise: true, amounts: { ...DD118_MILESTONES }, reason: null };
  }
  // Đạt mốc: trả đủ ngay, không xét thu nhập hệ khác (không trần/cắt/hoãn).
  datMoc(input = {}) {
    const { playerId, weekKey, milestone, thuNhapHeKhacBac } =
      input && typeof input === "object" && !Array.isArray(input) ? input : {};
    void thuNhapHeKhacBac; // bỏ trần: không đọc để cắt
    // DD118-dot11: `in` nhận cả khóa prototype (toString/constructor trả
    // hàm như tiền thưởng) — chỉ mốc RIÊNG M1/M2/M3 mới hợp lệ. Khóa biên
    // lai JSON tránh va chạm player/week chứa dấu |.
    if (!isKey(playerId) || !isKey(weekKey) ||
        !Object.prototype.hasOwnProperty.call(DD118_MILESTONES, milestone))
      return { ok: false, error: "INPUT_INVALID", paidBac: 0 };
    if (!this.batDuoc) return { ok: false, error: this.preview().reason, paidBac: 0 };
    const khoa = JSON.stringify([playerId, weekKey, milestone]);
    if (this.bienLai.has(khoa)) return { ok: true, trungBienLai: true, paidBac: 0 };
    this.bienLai.add(khoa);
    return { ok: true, paidBac: DD118_MILESTONES[milestone], receipt: khoa };
  }
  // Lễ đổi cờ: nghi thức, thưởng riêng 0 dù xem hết hay bỏ qua một chạm.
  leDoiCo() { return { ok: true, paidBac: 0 }; }
}
