// G11 shop staging — biên lai + idempotent GIẢ LẬP (làn 19, 2026-12-30).
// Cổng mở bán mặc định TẮT, fail-closed. Module này KHÔNG thanh toán thật,
// KHÔNG nối ví thật/DB thật, KHÔNG tự chốt giá: catalog + cổng do đợt chính
// inject khi (và chỉ khi) Bệ hạ phán mở bán. Chế độ simulate chỉ chạy trên
// ví giả lập trong bộ nhớ để test chạm đôi/gửi lại/tra cứu quá hạn (DD197).
import { createHash } from "node:crypto";

export const SHOP_GATES = ["veTypeKnown", "priceFrameApproved", "seasonDatesReal", "archivePricePublished"];
const CURRENCIES = new Set(["silver", "gold"]); // Bạc / Kim Cương trong game; tiền thật bị từ chối
const sha = s => createHash("sha256").update(s).digest("hex");
const isPosInt = n => Number.isInteger(n) && n > 0;

// Cổng thiếu = danh sách cổng chưa qua. Thiếu bất kỳ cổng nào (hoặc enabled
// không đúng true) thì shop đóng, đúng thiết kế khóa DD197/DD205.
export function missingGates(config = {}) {
  const missing = SHOP_GATES.filter(g => config?.gates?.[g] !== true);
  if (config?.enabled !== true) missing.unshift("shopEnabled");
  return missing;
}

export function createShopSimulator({ config = {}, catalog = {}, now = () => Date.now() } = {}) {
  const receipts = new Map(); // `${accountHash}|${clientTxId}` -> receipt (bất biến sau khi ghi)
  const queues = new Map();   // khóa theo tài khoản: chạm đôi đồng thời xếp hàng, không trừ hai lần

  const fingerprint = r => sha(JSON.stringify([r.itemId, r.currency, r.amount, r.priceVersion]));
  const publicReceipt = (r, replayed) => ({ ...r, grant: { ...r.grant }, replayed });

  function attempt(wallet, req) {
    // 1) Cổng tắt -> từ chối, không trừ, không cấp, không ghi biên lai mua.
    const missing = missingGates(config);
    if (missing.length) return { ok: false, error: "shop_closed", missingGates: missing, simulated: true, realPayment: false };
    // 2) Chỉ giả lập: thiếu cờ simulate hoặc đòi tiền thật -> từ chối cứng.
    if (req?.simulate !== true) return { ok: false, error: "simulation_only", simulated: true, realPayment: false };
    if (!CURRENCIES.has(req.currency)) return { ok: false, error: "real_payment_forbidden", simulated: true, realPayment: false };
    const accountId = String(req.accountId || ""), clientTxId = String(req.clientTxId || "");
    if (!accountId || !/^[A-Za-z0-9_-]{8,64}$/.test(clientTxId))
      return { ok: false, error: "invalid_tx_id", simulated: true, realPayment: false };
    const item = catalog[req.itemId];
    if (!item || !isPosInt(item.price?.[req.currency]) || !item.grant || typeof item.grant !== "object")
      return { ok: false, error: "unknown_item", simulated: true, realPayment: false };
    const amount = item.price[req.currency];
    const accountHash = sha("shop-acct|" + accountId).slice(0, 16); // biên lai không chứa PII/id thô
    const key = accountHash + "|" + clientTxId;
    const fp = fingerprint({ itemId: req.itemId, currency: req.currency, amount, priceVersion: req.priceVersion });

    // 3) Idempotent: cùng mã + cùng nội dung -> trả biên lai gốc, không trừ/cấp lần hai.
    //    Cùng mã khác nội dung -> xung đột, không trừ gì (client phải tạo mã mới).
    const prior = receipts.get(key);
    if (prior) {
      if (prior.fingerprint !== fp) return { ok: false, error: "tx_conflict", receiptId: prior.receiptId, simulated: true, realPayment: false };
      return { ok: prior.status === "completed_simulated", receipt: publicReceipt(prior, true), simulated: true, realPayment: false };
    }
    // 4) Giá/số dư đổi so với modal đã hiện -> quay về chọn lại, không trừ (DD197).
    if (req.priceVersion !== item.priceVersion || req.expectedAmount !== amount)
      return { ok: false, error: "price_changed", currentAmount: amount, priceVersion: item.priceVersion, simulated: true, realPayment: false };
    const balanceBefore = wallet?.[req.currency];
    if (!Number.isInteger(balanceBefore) || balanceBefore < 0)
      return { ok: false, error: "invalid_wallet", simulated: true, realPayment: false };

    const receipt = {
      receiptId: "SIM-" + sha(key + "|" + fp).slice(0, 20),
      clientTxId, accountHash, itemId: req.itemId, currency: req.currency, amount,
      priceVersion: item.priceVersion, fingerprint: fp,
      status: balanceBefore >= amount ? "completed_simulated" : "insufficient_simulated",
      balanceBefore, balanceAfter: balanceBefore >= amount ? balanceBefore - amount : balanceBefore,
      grant: balanceBefore >= amount ? { ...item.grant } : {},
      createdAt: now(), simulated: true, realPayment: false,
    };
    if (receipt.status === "completed_simulated") wallet[req.currency] = receipt.balanceAfter;
    receipts.set(key, Object.freeze(receipt));
    return { ok: receipt.status === "completed_simulated", receipt: publicReceipt(receipt, false), simulated: true, realPayment: false };
  }

  return {
    missingGates: () => missingGates(config),
    // Xếp hàng theo tài khoản để hai chạm đồng thời cùng mã chỉ xử lý một lần.
    purchase(wallet, req) {
      const lane = String(req?.accountId || "?");
      const run = () => attempt(wallet, req);
      const p = (queues.get(lane) || Promise.resolve()).then(run, run);
      queues.set(lane, p.catch(() => {}));
      return p;
    },
    // Tra cứu sau quá hạn chờ (DD197): client hỏi lại theo mã, không gửi mua mới.
    lookup(accountId, clientTxId) {
      const r = receipts.get(sha("shop-acct|" + String(accountId || "")).slice(0, 16) + "|" + String(clientTxId || ""));
      return r ? { ok: true, receipt: publicReceipt(r, true), simulated: true, realPayment: false }
               : { ok: false, error: "receipt_not_found", simulated: true, realPayment: false };
    },
    // Dọn biên lai giả lập cũ; hạn lưu biên lai THẬT chờ phán pháp lý (DD11), không tự chốt ở đây.
    prune(olderThanMs) {
      const cutoff = now() - olderThanMs; let removed = 0;
      for (const [k, r] of receipts) if (r.createdAt < cutoff) { receipts.delete(k); removed++; }
      return removed;
    },
    size: () => receipts.size,
  };
}
