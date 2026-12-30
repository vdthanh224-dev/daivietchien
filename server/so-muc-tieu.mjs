// DD113 — Hộ Bộ: sổ mục tiêu + đối soát CHCN/số lẻ + biên lai chống cộng đôi.
// Đính chính Bệ hạ 2026-12-30 10:58: "Bỏ trần, để kiếm tự do" — thay thế
// chốt trần 10:57. Sản phẩm này KHÔNG có cổng/cắt trần Bạc/Kim Cương/Vé
// theo ngày hay tuần: khoản phát hợp lệ được cộng trọn, sổ chỉ ghi thẻ
// nguồn, chống cộng đôi bằng biên lai, hiện tiến độ mục tiêu và đối soát.
// KHÔNG áp kinh tế thật, KHÔNG nối/ghi server hay máy Bệ hạ, KHÔNG push/APK.
// Chỉ staging DD113. Nền số lẻ DD07 chcn-so-le.mjs (micro SCALE=10000,
// reconcile()) import trực tiếp; không sửa DD07/DD21/DD52.
//
// Giá mục tiêu mẫu là số neo DD21 (Trân Bảo Các, Bệ hạ chuẩn trong hồ sơ):
// Vé Tướng 7.000 Bạc hoặc 50 KC; Vé Skin 10.000 Bạc hoặc 80 KC. Đây là
// GIÁ để tính tiến độ, không phải trần phát.
import { SCALE, toMicro, fromParts, reconcile } from "./chcn-so-le.mjs";

export { SCALE, reconcile };

export const MUC_TIEU_MAU = {
  veTuong: { ten: "Vé Tướng", giaBac: 7000, giaKc: 50, tienTeVe: "ve-tuong" },
  veSkin: { ten: "Vé Skin", giaBac: 10000, giaKc: 80, tienTeVe: "ve-skin" },
};

export function microToString(micro) {
  const sign = micro < 0 ? "-" : "";
  const abs = Math.abs(micro);
  const int = Math.floor(abs / SCALE);
  const frac = String(abs % SCALE).padStart(4, "0").replace(/0+$/, "");
  return sign + int + (frac ? "." + frac : "");
}

// Phần trăm tiến độ chính xác tới 4 chữ số thập phân (floor, không thổi
// phồng): balanceMicro / (gia*SCALE) * 100. Dùng BigInt tránh tràn float
// khi số dư lớn vì kiếm tự do không trần.
function phanTram(balanceMicro, gia) {
  if (!gia) return null;
  const bp = (BigInt(balanceMicro) * 1000000n) / BigInt(gia * SCALE); // % × 10^4
  return Number(bp) / 10000;
}


// DD113-dot10: khoa prototype (__proto__/constructor/toString...) lam sap
// entries[] va o nhiem Object.prototype qua tongPhatTheoNguon[nguon][tienTe].
// Fail-closed: tu choi khoa danh rieng/khong phai chuoi sach, khong doi so hop le.
const KHOA_DANH_RIENG = new Set(["__proto__","constructor","prototype","toString","valueOf","hasOwnProperty","isPrototypeOf","propertyIsEnumerable","toLocaleString","__defineGetter__","__defineSetter__","__lookupGetter__","__lookupSetter__"]);
export const khoaSachDD113 = (k) => typeof k === "string" && k.trim() === k && k.length > 0 && !KHOA_DANH_RIENG.has(k);

// DD113-dot12: options null/rác từng làm mọi đường ghi sập destructuring;
// mục tiêu rác từng sập tienDo; giá khổng lồ tràn gia*SCALE.
const optsSach = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
const GIA_TOI_DA = Math.floor(Number.MAX_SAFE_INTEGER / SCALE);
const mucTieuSach = (mt) => mt && typeof mt === "object" && !Array.isArray(mt)
  && typeof mt.ten === "string" && mt.ten.length > 0
  && Number.isSafeInteger(mt.giaBac) && mt.giaBac > 0 && mt.giaBac <= GIA_TOI_DA
  && Number.isSafeInteger(mt.giaKc) && mt.giaKc > 0 && mt.giaKc <= GIA_TOI_DA
  && (mt.tienTeVe == null || khoaSachDD113(mt.tienTeVe));

export class SoMucTieu {
  constructor(mucTieu = MUC_TIEU_MAU.veSkin) {
    this.mucTieu = mucTieuSach(mucTieu) ? mucTieu : MUC_TIEU_MAU.veSkin;
    this.soDuMicro = {};          // tien_te -> micro (nguyên + lẻ tích)
    this.bienLai = new Set();     // chống cộng/bù/chuyển đôi
    this.entries = {};            // tien_te -> [{credit}|{debitInt}] cho reconcile DD07
    this.soCai = [];              // sổ chi tiết: {tienTe, deltaMicro, nguon, receipt, ngay}
    this.tongPhatMicro = {};      // tổng phát lũy kế — chỉ báo cáo, không cổng
    this.tongPhatTheoNguon = {};  // nguon -> tien_te -> micro
    this.tongPhatTheoNgay = {};   // nhãn ngày -> tien_te -> micro (báo cáo nhịp kiếm)
    this.tongChuyenNhuongMicro = 0;
  }

  soDu(tienTe) {
    if (!khoaSachDD113(tienTe)) return fromParts(0, 0); // DD113-dot11
    const micro = this.soDuMicro[tienTe] || 0;
    return fromParts(Math.floor(micro / SCALE), micro % SCALE);
  }

  _ghi(tienTe, deltaMicro, { nguon, receipt, ngay, entry }) {
    this.soDuMicro[tienTe] = (this.soDuMicro[tienTe] || 0) + deltaMicro;
    (this.entries[tienTe] ||= []).push(entry);
    this.soCai.push({ tienTe, deltaMicro, nguon, receipt, ngay });
  }

  // Phát thưởng/kiếm được: cộng TRỌN khoản hợp lệ, không cắt theo ngày/tuần.
  // Chỉ từ chối amount âm/bẩn và biên lai trùng (chống cộng đôi).
  phat(tienTe, amount, options) {
    const { receipt, nguon = "phat", ngay } = optsSach(options);
    if (!khoaSachDD113(tienTe) || !khoaSachDD113(nguon) ||
        (ngay !== undefined && !Number.isSafeInteger(ngay) && !khoaSachDD113(ngay)))
      return { ok: false, error: "KEY_INVALID", duocMicro: 0 };
    // DD113-dot11: biên lai không phải chuỗi không sống qua snapshot JSON
    // (object/số restore bị loại = mất chống cộng đôi) — từ chối sớm.
    if (receipt !== undefined && (typeof receipt !== "string" || receipt.length === 0))
      return { ok: false, error: "RECEIPT_INVALID", duocMicro: 0 };
    const micro = toMicro(amount);
    if (micro === null || micro < 0
        || !Number.isSafeInteger((this.soDuMicro[tienTe] || 0) + micro)) {
      return { ok: false, error: "AMOUNT_INVALID", duocMicro: 0 };
    }
    if (receipt !== undefined) {
      if (this.bienLai.has(receipt)) {
        return { ok: true, trungBienLai: true, duocMicro: 0 };
      }
      this.bienLai.add(receipt);
    }
    this._ghi(tienTe, micro, { nguon, receipt, ngay, entry: { credit: microToString(micro) } });
    this.tongPhatMicro[tienTe] = (this.tongPhatMicro[tienTe] || 0) + micro;
    const theoNguon = (this.tongPhatTheoNguon[nguon] ||= {});
    theoNguon[tienTe] = (theoNguon[tienTe] || 0) + micro;
    if (ngay !== undefined) {
      const theoNgay = (this.tongPhatTheoNgay[ngay] ||= {});
      theoNgay[tienTe] = (theoNgay[tienTe] || 0) + micro;
    }
    return { ok: true, duocMicro: micro };
  }

  // Bù đối soát: cộng trọn phần thiếu qua biên lai riêng; trùng biên lai
  // thì không bù đôi. Lệch thừa chỉ báo qua doiSoat(), không tự trừ lén
  // (DD07 chưa có debitMicro — điểm chờ quyết, giữ từ DD52).
  buDoiSoat(tienTe, amount, options) {
    const { receipt, ngay } = optsSach(options);
    return this.phat(tienTe, amount, { receipt, nguon: "bu-doi-soat", ngay });
  }

  // CHCN boss 0,04/dmg (neo DD07): lẻ tích cộng dồn cuộn nguyên. Sổ này
  // không đặt cổng lượt/trần số — luật chơi ngoài sổ không quyết ở DD113.
  bossChcn(dmg, options) {
    const { receipt, ngay } = optsSach(options);
    if (!Number.isSafeInteger(dmg) || dmg < 0
        || dmg > Math.floor(Number.MAX_SAFE_INTEGER / 400))
      return { ok: false, error: "DMG_INVALID", duocMicro: 0 };
    return this.phat("chcn", microToString(dmg * 400), { receipt, nguon: "boss-chcn", ngay });
  }

  // Tiêu giá nguyên (mua mục tiêu/Khu Đổi): chỉ trừ phần nguyên, lẻ giữ
  // nguyên (họ debitInt DD07); thiếu nguyên thì từ chối, không âm sổ.
  tieuGiaNguyen(tienTe, price, options) {
    const { nguon = "tieu" } = optsSach(options);
    if (!khoaSachDD113(tienTe) || !khoaSachDD113(nguon))
      return { ok: false, error: "KEY_INVALID" };
    if (!Number.isSafeInteger(price) || price <= 0 || price > GIA_TOI_DA)
      return { ok: false, error: "PRICE_INVALID" };
    if (this.soDu(tienTe).int < price) return { ok: false, error: "INSUFFICIENT" };
    this._ghi(tienTe, -price * SCALE, { nguon, entry: { debitInt: price } });
    return { ok: true };
  }

  // Chuyển nhượng hai phía giá nguyên (chợ): người gửi trừ, người nhận
  // cộng đúng số đó — net phát = 0, sổ không tự đặt phí. Biên lai ghi cả
  // hai phía để không chuyển đôi.
  chuyenNhuong(nguoiNhan, tienTe, giaNguyen, options) {
    const { receipt, nguon = "cho" } = optsSach(options);
    // DD113-dot11: người nhận rác từng bị trừ tiền người gửi rồi mới sập
    // ở _ghi (mất tiền, không biên lai). Kiểm TRƯỚC mọi ghi sổ.
    if (!(nguoiNhan instanceof SoMucTieu))
      return { ok: false, error: "RECIPIENT_INVALID", chuyenMicro: 0 };
    // Tự chuyển từng ghi tongChuyenNhuong gấp đôi (phồng khối lượng chợ).
    if (nguoiNhan === this)
      return { ok: false, error: "SELF_TRANSFER", chuyenMicro: 0 };
    if (!khoaSachDD113(tienTe) || !khoaSachDD113(nguon))
      return { ok: false, error: "KEY_INVALID", chuyenMicro: 0 };
    if (receipt !== undefined && (typeof receipt !== "string" || receipt.length === 0))
      return { ok: false, error: "RECEIPT_INVALID", chuyenMicro: 0 };
    if (!Number.isSafeInteger(giaNguyen) || giaNguyen <= 0 || giaNguyen > GIA_TOI_DA
        || !Number.isSafeInteger((nguoiNhan.soDuMicro[tienTe] || 0) + giaNguyen * SCALE)) {
      return { ok: false, error: "PRICE_INVALID", chuyenMicro: 0 };
    }
    if (receipt !== undefined && (this.bienLai.has(receipt) || nguoiNhan.bienLai.has(receipt))) {
      return { ok: true, trungBienLai: true, chuyenMicro: 0 };
    }
    const tra = this.tieuGiaNguyen(tienTe, giaNguyen, { nguon });
    if (!tra.ok) return { ok: false, error: tra.error, chuyenMicro: 0 };
    if (receipt !== undefined) {
      this.bienLai.add(receipt);
      nguoiNhan.bienLai.add(receipt);
    }
    const micro = giaNguyen * SCALE;
    nguoiNhan._ghi(tienTe, micro, { nguon, receipt, entry: { credit: microToString(micro) } });
    this.tongChuyenNhuongMicro += micro;
    nguoiNhan.tongChuyenNhuongMicro += micro;
    return { ok: true, chuyenMicro: micro };
  }

  // Tiến độ một mục tiêu theo hai đường mua thật Bạc/KC (DD21 mục 4):
  // hiện cả hai, % chính là đường gần nhất; giữ Vé đúng loại = đạt mục tiêu.
  // Mảnh/CHCN hiện riêng qua soDu(), không quy đổi khi chưa có giá chốt.
  tienDo() {
    const { ten, giaBac, giaKc, tienTeVe } = this.mucTieu;
    const bacMicro = this.soDuMicro.bac || 0;
    const kcMicro = this.soDuMicro.kc || 0;
    const ptBac = phanTram(bacMicro, giaBac);
    const ptKc = phanTram(kcMicro, giaKc);
    const coVe = tienTeVe ? (this.soDuMicro[tienTeVe] || 0) >= SCALE : false;
    const dat = coVe || bacMicro >= giaBac * SCALE || kcMicro >= giaKc * SCALE;
    return {
      mucTieu: ten,
      duongBac: {
        soDu: microToString(bacMicro), gia: giaBac, phanTram: ptBac,
        conThieu: microToString(Math.max(0, giaBac * SCALE - bacMicro)),
      },
      duongKc: {
        soDu: microToString(kcMicro), gia: giaKc, phanTram: ptKc,
        conThieu: microToString(Math.max(0, giaKc * SCALE - kcMicro)),
      },
      phanTramChinh: coVe ? 100 : Math.max(ptBac ?? 0, ptKc ?? 0),
      duongGanNhat: coVe ? "ve" : ((ptKc ?? 0) > (ptBac ?? 0) ? "kc" : "bac"),
      datMucTieu: dat,
    };
  }

  // DD113-dot9: snapshot/restore JSON-safe de restart khong mat bien lai
  // (mat bien lai = cong doi khi phat lai). Restore rac -> null fail-closed,
  // khong dung so nua voi. Chi staging; DB/transaction dich la viec gom.
  snapshot() {
    return JSON.parse(JSON.stringify({
      version: 1, mucTieu: this.mucTieu, soDuMicro: this.soDuMicro,
      bienLai: [...this.bienLai], entries: this.entries, soCai: this.soCai,
      tongPhatMicro: this.tongPhatMicro, tongPhatTheoNguon: this.tongPhatTheoNguon,
      tongPhatTheoNgay: this.tongPhatTheoNgay,
      tongChuyenNhuongMicro: this.tongChuyenNhuongMicro,
    }));
  }
  static restore(snap) {
    try {
      if (!snap || typeof snap !== "object" || snap.version !== 1) return null;
      // DD113-dot11: snapshot rác sâu (mucTieu null, entries chuỗi, số dư
      // âm, khóa prototype) từng restore thành sổ sập khi tienDo/doiSoat.
      const laObj = (o) => o && typeof o === "object" && !Array.isArray(o);
      const soNguyen = (o) => laObj(o) &&
        Object.entries(o).every(([k, v]) => khoaSachDD113(k) &&
          Number.isSafeInteger(v) && v >= 0);
      const longNhau = (o) => laObj(o) &&
        Object.entries(o).every(([k, v]) => khoaSachDD113(k) && soNguyen(v));
      const mt = snap.mucTieu;
      if (!mucTieuSach(mt)) return null;
      if (!soNguyen(snap.soDuMicro) || !soNguyen(snap.tongPhatMicro)) return null;
      if (!longNhau(snap.tongPhatTheoNguon ?? {}) ||
          !longNhau(snap.tongPhatTheoNgay ?? {})) return null;
      if (!laObj(snap.entries ?? {}) || !Object.entries(snap.entries ?? {})
          .every(([k, v]) => khoaSachDD113(k) && Array.isArray(v) && v.every(
            // DD113-dot12: credit "abc" từng restore rồi doiSoat mới lỗi.
            (e) => laObj(e) && ((typeof e.credit === "string"
                && /^\d+(\.\d{1,4})?$/.test(e.credit))
              || (Number.isSafeInteger(e.debitInt) && e.debitInt > 0
                && e.debitInt <= GIA_TOI_DA))))) return null;
      if (!Array.isArray(snap.bienLai) ||
          !snap.bienLai.every((x) => typeof x === "string" && x) ||
          new Set(snap.bienLai).size !== snap.bienLai.length) return null;
      if (!Array.isArray(snap.soCai) || !snap.soCai.every((e) => laObj(e)
          && khoaSachDD113(e.tienTe) && Number.isSafeInteger(e.deltaMicro)
          && khoaSachDD113(e.nguon)
          && (e.receipt === undefined || (typeof e.receipt === "string" && e.receipt))
          && (e.ngay === undefined || Number.isSafeInteger(e.ngay)
            || khoaSachDD113(e.ngay))) ||
          !Number.isSafeInteger(snap.tongChuyenNhuongMicro) ||
          snap.tongChuyenNhuongMicro < 0) return null;
      const so = new SoMucTieu(snap.mucTieu);
      so.soDuMicro = { ...snap.soDuMicro }; so.bienLai = new Set(snap.bienLai);
      so.entries = JSON.parse(JSON.stringify(snap.entries ?? {}));
      so.soCai = JSON.parse(JSON.stringify(snap.soCai));
      so.tongPhatMicro = { ...snap.tongPhatMicro };
      so.tongPhatTheoNguon = JSON.parse(JSON.stringify(snap.tongPhatTheoNguon ?? {}));
      so.tongPhatTheoNgay = JSON.parse(JSON.stringify(snap.tongPhatTheoNgay ?? {}));
      so.tongChuyenNhuongMicro = snap.tongChuyenNhuongMicro;
      return so;
    } catch { return null; }
  }

  // Đối soát một tiền tệ bằng reconcile() DD07: mở kỳ + Σcộng − Σtrừ
  // nguyên phải khớp đóng kỳ từng micro, gồm cả lẻ tích CHCN.
  doiSoat(tienTe, moMicro) {
    return reconcile(
      microToString(moMicro),
      this.entries[tienTe] || [],
      microToString(this.soDuMicro[tienTe] || 0),
    );
  }
}
