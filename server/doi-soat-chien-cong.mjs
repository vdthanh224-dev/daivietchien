// Lan13 G07 — DD07/DD52/DD113 Chiến Công đối soát (staging, không push/ghi đích/CT).
// Phán bỏ trần kiếm tự do: KHÔNG cổng/cắt trần Bạc/KC/Vé/CHCN ngày/tuần.
// Giữ: số lẻ CHCN DD07, sổ/biên lai DD113, đối soát DD52 (phần cắt trần lịch sử, cấm mang sang).
// Vá lỗ còn lại của nền: biên lai từng TÙY CHỌN (thiếu = cộng/trừ đôi khi retry),
// biên lai không gắn vân tay giao dịch (trùng mã khác số tiền bị nuốt im lặng),
// tieuGiaNguyen không có chống trừ đôi. Lớp này bắt buộc biên lai mọi biến động,
// gắn vân tay op+tiền tệ+số+đối tác, snapshot/restore giữ vân tay qua restart.
import { SoMucTieu, microToString } from "./so-muc-tieu.mjs";
import { toMicro, SCALE } from "./chcn-so-le.mjs";

const receiptSach = (r) => typeof r === "string" && r.length > 0 && r.trim() === r
  && !/[\p{Cf}\u0000-\u001f\u007f-\u009f]/u.test(r);

export class DoiSoatChienCong {
  constructor(tenTaiKhoan) {
    this.ten = typeof tenTaiKhoan === "string" && tenTaiKhoan.trim() ? tenTaiKhoan : "tai-khoan";
    this.so = new SoMucTieu();
    this.vanTay = new Map(); // receipt -> fingerprint
  }
  // Kiểm biên lai trước mọi ghi: thiếu/bẩn -> từ chối; trùng cùng vân tay -> no-op;
  // trùng khác vân tay -> RECEIPT_CONFLICT (không nuốt, không cộng/trừ).
  _kiemBienLai(receipt, fingerprint) {
    if (!receiptSach(receipt)) return { ok: false, error: "RECEIPT_REQUIRED" };
    const cu = this.vanTay.get(receipt);
    if (cu !== undefined) {
      return cu === fingerprint
        ? { ok: true, trungBienLai: true }
        : { ok: false, error: "RECEIPT_CONFLICT" };
    }
    return { ok: true, moi: true };
  }
  phat(tienTe, amount, receipt, nguon = "phat") {
    const micro = toMicro(amount);
    const fp = `phat|${tienTe}|${micro}|${nguon}`;
    const k = this._kiemBienLai(receipt, fp);
    if (!k.ok || k.trungBienLai) return { ...k, duocMicro: 0 };
    const r = this.so.phat(tienTe, amount, { receipt, nguon });
    if (r.ok && !r.trungBienLai) this.vanTay.set(receipt, fp);
    return r;
  }
  bossChcn(dmg, receipt) {
    const fp = `boss|chcn|${dmg}`;
    const k = this._kiemBienLai(receipt, fp);
    if (!k.ok || k.trungBienLai) return { ...k, duocMicro: 0 };
    const r = this.so.bossChcn(dmg, { receipt });
    if (r.ok && !r.trungBienLai) this.vanTay.set(receipt, fp);
    return r;
  }
  buDoiSoat(tienTe, amount, receipt) {
    return this.phat(tienTe, amount, receipt, "bu-doi-soat");
  }
  tieu(tienTe, price, receipt) {
    const fp = `tieu|${tienTe}|${price}`;
    const k = this._kiemBienLai(receipt, fp);
    if (!k.ok || k.trungBienLai) return { ...k, truMicro: 0 };
    const r = this.so.tieuGiaNguyen(tienTe, price);
    if (r.ok) { this.vanTay.set(receipt, fp); this.so.bienLai.add(receipt); }
    return { ...r, truMicro: r.ok ? price * SCALE : 0 };
  }
  chuyenNhuong(nguoiNhan, tienTe, giaNguyen, receipt) {
    if (!(nguoiNhan instanceof DoiSoatChienCong))
      return { ok: false, error: "RECIPIENT_INVALID", chuyenMicro: 0 };
    const fp = `chuyen|${this.ten}->${nguoiNhan.ten}|${tienTe}|${giaNguyen}`;
    const k = this._kiemBienLai(receipt, fp);
    const k2 = nguoiNhan._kiemBienLai(receipt, fp);
    if (!k.ok) return { ...k, chuyenMicro: 0 };
    if (!k2.ok) return { ...k2, chuyenMicro: 0 };
    if (k.trungBienLai || k2.trungBienLai)
      return { ok: true, trungBienLai: true, chuyenMicro: 0 };
    const r = this.so.chuyenNhuong(nguoiNhan.so, tienTe, giaNguyen, { receipt });
    if (r.ok && !r.trungBienLai) {
      this.vanTay.set(receipt, fp); nguoiNhan.vanTay.set(receipt, fp);
    }
    return r;
  }
  soDu(tienTe) { return this.so.soDu(tienTe); }
  // Đối soát từng tiền tệ: mở + Σcộng − Σtrừ khớp đóng từng micro.
  // Lệch thừa/thiếu báo đúng diffMicro, KHÔNG tự trừ lén/cộng lén.
  doiSoat(tienTe, moMicro = 0) {
    if (!Number.isSafeInteger(moMicro) || moMicro < 0)
      return { ok: false, error: "OPENING_INVALID" };
    const r = this.so.doiSoat(tienTe, moMicro);
    return { ...r, tienTe, soDuHienTai: microToString(this.so.soDuMicro[tienTe] || 0) };
  }
  doiSoatTatCa(moTheoTienTe = {}) {
    const tienTes = new Set([...Object.keys(this.so.soDuMicro), ...Object.keys(moTheoTienTe)]);
    const chiTiet = [...tienTes].map((t) => this.doiSoat(t, moTheoTienTe[t] ?? 0));
    return { ok: chiTiet.every((c) => c.ok), chiTiet };
  }
  snapshot() {
    return JSON.parse(JSON.stringify({
      version: 1, ten: this.ten, so: this.so.snapshot(),
      vanTay: [...this.vanTay.entries()],
    }));
  }
  static restore(snap) {
    try {
      if (!snap || typeof snap !== "object" || snap.version !== 1) return null;
      if (typeof snap.ten !== "string" || !snap.ten) return null;
      const so = SoMucTieu.restore(snap.so);
      if (!so) return null;
      if (!Array.isArray(snap.vanTay) || !snap.vanTay.every(
        (e) => Array.isArray(e) && e.length === 2 && receiptSach(e[0])
          && typeof e[1] === "string" && e[1])) return null;
      if (new Set(snap.vanTay.map((e) => e[0])).size !== snap.vanTay.length) return null;
      // Vân tay phải khớp biên lai trong sổ: thiếu một phía = snapshot bị cắt, fail-closed.
      const receipts = new Set(snap.vanTay.map((e) => e[0]));
      if ([...so.bienLai].some((r) => !receipts.has(r))) return null;
      const d = new DoiSoatChienCong(snap.ten);
      d.so = so; d.vanTay = new Map(snap.vanTay);
      return d;
    } catch { return null; }
  }
}
export { SCALE, microToString };
