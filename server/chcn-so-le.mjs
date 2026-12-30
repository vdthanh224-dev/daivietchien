// DD07 — Cứu số lẻ CHCN (thẻ #68) + đối soát số dư nguyên/phần lẻ.
// Lỗi gốc (Gián Quan 2026-12-30 07:32): CHCN boss lẻ (420 dmg -> +16,8)
// bị hàm kiểu nonNeg/num (chỉ nhận số nguyên >=0) đọc thành 0; thao tác
// ghi đè sau đó (nộp Bạc/nhận nhiệm vụ) xóa sạch số dư:
// 1700 -> 1716.8 -> view 0 -> nộp còn 90.
//
// Nguyên tắc cứu, KHÔNG đổi luật kinh tế đã chốt:
// - Tổng số dư luôn = phần nguyên tiêu được + phần lẻ tích [0,1).
// - Phần lẻ không bao giờ bị làm tròn lên thành nguyên, không bị xóa khi
//   ghi đè/view; cộng dồn qua nhiều kỳ, đủ 1 mới cuộn sang phần nguyên.
// - Trừ giá nguyên chỉ trừ phần nguyên; phần lẻ giữ nguyên.
// - Mọi phép tính dùng đơn vị micro nguyên (SCALE=10000) và phân tích
//   thập phân từ chuỗi, tránh sai số float (0.1+0.2). Chữ số thập phân
//   vượt 4 vị trí bị cắt về 0 (truncate) để không bao giờ phát sinh
//   CHCN từ làm tròn; sai lệch tối đa <0,0001 mỗi lần cộng.
// - Dữ liệu bẩn (âm/NaN/Infinity/không phải số) kẹp về 0 KÈM cờ audit,
//   không im lặng nuốt như nonNeg cũ; số lẻ hợp lệ được cứu nguyên vẹn.

export const SCALE = 10000;

// Phân tích thập phân chính xác -> micro nguyên (có thể âm), null nếu bẩn.
export function toMicro(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    value = String(value); // dạng thập phân ngắn nhất, tránh float dài
  }
  if (typeof value !== "string") return null;
  // Nhận cả ".5"/"5."/dạng mũ (String(1e-7)="1e-7") — đợt19: trước đây các
  // dạng hợp lệ này bị đọc null rồi kẹp 0, mất số lẻ như lỗi gốc nonNeg.
  // Chuoi luu tru dang Viet "1716,8" / chen Cf-Cc (dot23): truoc day bi doc
  // ban roi kep 0, mat sach so le dung loi goc nonNeg. Bo vo hinh, dau phay
  // thap phan don (khong kem dau cham) doc nhu dau cham; rac van null.
  // Dinh dang Viet day du/fullwidth (dot24): "1.716,8"/"1 716,8" (cham/cach
  // nghin + phay thap phan) va chu so fullwidth tung bi kep 0 mat so le.
  // NFKC dua fullwidth/NBSP ve ASCII; nhom nghin phai dung 3 chu so, sai
  // nhom ("1.71,8") van rac null kem co, khong doan.
  let cleaned = value.normalize("NFKC").replace(/[\p{Cf}\u0000-\u001f\u007f-\u009f]/gu, "").trim();
  // Chu so Arab-Indic/Eastern + dau nghin/thap phan Arab (dot26): ban luu tu
  // locale khac tung INVALID kep 0 mat so le. Dau nghin tuong minh nen bo,
  // dau thap phan Arab thanh cham; rac hai dau thap phan van null.
  cleaned = cleaned.replace(/[\u0660-\u0669\u06f0-\u06f9]/g,
      (d) => String(d.charCodeAt(0) - (d.charCodeAt(0) >= 0x6f0 ? 0x6f0 : 0x660)))
    // Chu so Thai/Devanagari/Bengali/Khmer (dot27): ban luu tu locale khac
    // tung INVALID kep 0 mat so le nhu Arab dot26; rac van null kem co.
    .replace(/[\u0e50-\u0e59\u0966-\u096f\u09e6-\u09ef\u17e0-\u17e9]/g, (d) => {
      const c = d.charCodeAt(0);
      const base = c >= 0x17e0 ? 0x17e0 : c >= 0x0e50 ? 0x0e50 : c >= 0x09e6 ? 0x09e6 : 0x0966;
      return String(c - base);
    })
    .replace(/\u066c/g, "").replace(/\u066b/g, ".");
  // Gach duoi phan nhom nghin dang luu tru (dot26): "1_716_800" tung kep 0;
  // nhom phai dung 3 chu so, "1_71_800" van rac null kem co.
  if (/^[+-]?\d{1,3}(?:_\d{3})+(?:\.\d*)?$/.test(cleaned))
    cleaned = cleaned.replace(/_/g, "");
  const vn = cleaned.match(/^([+-]?\d{1,3}(?:[. \u202f\u2009]\d{3})+),(\d*)$/);
  if (vn) cleaned = vn[1].replace(/[. \u202f\u2009]/g, "") + "." + vn[2];
  // So nguyen Viet nhieu nhom nghin khong thap phan (dot25): "1.716.800"/
  // "1 716 800" khong the la thap phan, truoc day kep 0 mat sach so du.
  // Mot dau cham "1.716" mo ho nen giu thap phan; nhom sai van rac.
  else if (/^[+-]?\d{1,3}(?:[. \u202f\u2009]\d{3}){2,}$/.test(cleaned))
    cleaned = cleaned.replace(/[. \u202f\u2009]/g, "");
  else if ((cleaned.match(/,/g) || []).length === 1 && !cleaned.includes(".")) cleaned = cleaned.replace(",", ".");
  const m = cleaned.match(/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/);
  if (!m) return null;
  const sign = m[1] === "-" ? -1 : 1;
  const intPart = m[2] || "";
  const fracPart = m[3] ?? m[4] ?? "";
  const digits = (intPart + fracPart).replace(/^0+/, "");
  if (!digits) return 0;
  const exp = m[5] ? Number(m[5]) : 0;
  if (!Number.isFinite(exp) || exp > 1000) return null; // tràn, không dựng chuỗi khổng lồ
  if (exp < -1000) return 0; // nhỏ hơn micro rất nhiều: truncate về 0
  const shift = exp - fracPart.length + 4; // nhân SCALE=10^4, truncate phần dư
  let microStr;
  if (shift >= 0) {
    if (digits.length + shift > 17) return null;
    microStr = digits + "0".repeat(shift);
  } else {
    const cut = digits.length + shift;
    if (cut <= 0) return 0;
    microStr = digits.slice(0, cut);
  }
  const micro = sign * Number(microStr);
  return Number.isSafeInteger(micro) ? micro : null;
}

function split(totalMicro, flags = []) {
  return {
    int: Math.floor(totalMicro / SCALE),          // phần nguyên tiêu được
    fracMicro: totalMicro % SCALE,                // phần lẻ tích, 0..9999
    totalMicro,
    total: totalMicro / SCALE,
    flags,
  };
}

// Cứu một số dư thô đã lưu (có thể là 1716.8, "1716.8", 0, âm, bẩn).
export function rescueBalance(raw) {
  const micro = toMicro(raw);
  if (micro === null) return split(0, ["INVALID_CLAMPED_0"]);
  if (micro < 0) return split(0, ["NEGATIVE_CLAMPED_0"]);
  return split(micro, micro % SCALE ? ["FRACTION_RESCUED"] : []);
}

// Dựng lại số dư từ cặp (nguyên, phần lẻ micro) đã lưu tách — đường ghi
// khuyến nghị: lưu chcn (nguyên) + chcnFracMicro (0..9999), không lưu float.
// Snapshot mot lan (dot20): getter doc nhieu lan co the doi gia tri sau khi
// qua kiem tra, tao split am/frac am. Doc tung truong dung mot lan, getter
// nem loi cung fail-closed.
function snapshotBalance(b) {
  if (!b || typeof b !== "object") return null;
  let totalMicro, intPart, fracMicro;
  try { totalMicro = b.totalMicro; intPart = b.int; fracMicro = b.fracMicro; }
  catch { return null; }
  if (!Number.isSafeInteger(totalMicro) || totalMicro < 0) return null;
  if (intPart !== Math.floor(totalMicro / SCALE) || fracMicro !== totalMicro % SCALE) return null;
  return totalMicro;
}

export function fromParts(intPart, fracMicro) {
  const flags = [];
  let i = Number.isSafeInteger(intPart) && intPart >= 0 ? intPart : 0;
  if (i !== intPart) flags.push("INT_INVALID_CLAMPED_0");
  let f = Number.isSafeInteger(fracMicro) && fracMicro >= 0 ? fracMicro : 0;
  if (f !== fracMicro) flags.push("FRAC_INVALID_CLAMPED_0");
  const total = i * SCALE + f; // f>=SCALE tự cuộn sang nguyên
  if (!Number.isSafeInteger(total)) return split(0, [...flags, "OVERFLOW_CLAMPED_0"]);
  return split(total, flags);
}

// Cộng CHCN (có thể lẻ, vd 16.8). Amount âm/bẩn bị từ chối, không trừ lén.
export function credit(balance, amount) {
  const snap = snapshotBalance(balance);
  if (snap === null) return { ok: false, error: "BALANCE_INVALID", balance: split(0, ["BALANCE_INVALID_CLAMPED_0"]) };
  const micro = toMicro(amount);
  if (micro === null || micro < 0) {
    return { ok: false, error: "AMOUNT_INVALID", balance };
  }
  const total = snap + micro;
  if (!Number.isSafeInteger(total)) return { ok: false, error: "OVERFLOW", balance };
  return { ok: true, balance: split(total) };
}

// Trừ giá nguyên (Khu Đổi 160/400/...). Chỉ phần nguyên bị trừ.
export function debitInt(balance, price) {
  const snap = snapshotBalance(balance);
  if (snap === null) return { ok: false, error: "BALANCE_INVALID", balance: split(0, ["BALANCE_INVALID_CLAMPED_0"]) };
  // Gia dang chuoi nguyen tu config/JSON (dot27): "160" tung PRICE_INVALID
  // du credit nhan chuoi; gia le/am/rac chuoi van tu choi, khong doan.
  if (typeof price === "string" && /^\d+$/.test(price.trim())) price = Number(price.trim());
  if (!Number.isSafeInteger(price) || price <= 0) {
    return { ok: false, error: "PRICE_INVALID", balance };
  }
  if (Math.floor(snap / SCALE) < price) return { ok: false, error: "INSUFFICIENT", balance };
  return { ok: true, balance: split(snap - price * SCALE) };
}

// View an toàn thay nonNeg: hiển thị nguyên = floor, kèm phần lẻ tích.
// Tuyệt đối không trả 0 cho số dư lẻ hợp lệ.
export function view(balance) {
  const snap = snapshotBalance(balance);
  if (snap === null) return { chcn: 0, chcnFracMicro: 0, chcnTotal: 0 };
  // total tu khai co the gia (999 trong khi totalMicro nho): luon tinh lai tu snapshot.
  return { chcn: Math.floor(snap / SCALE), chcnFracMicro: snap % SCALE, chcnTotal: snap / SCALE };
}

// Đối soát Hộ Bộ: tổng cộng - tổng trừ (giá nguyên) phải khớp số dư cuối
// ở cả phần nguyên lẫn phần lẻ tích. entries: [{credit} | {debitInt}]
export function reconcile(openingRaw, entries, closingRaw) {
  if (!Array.isArray(entries)) return { ok: false, error: "ENTRIES_INVALID" };
  // Đối soát không được kẹp bẩn/âm thành 0 rồi báo khớp giả (đợt18):
  // opening/closing bẩn hoặc âm là fail-closed, kèm cờ audit.
  const opening = rescueBalance(openingRaw);
  if (opening.flags.some((f) => f !== "FRACTION_RESCUED"))
    return { ok: false, error: "OPENING_INVALID", flags: opening.flags };
  const closingCheck = rescueBalance(closingRaw);
  if (closingCheck.flags.some((f) => f !== "FRACTION_RESCUED"))
    return { ok: false, error: "CLOSING_INVALID", flags: closingCheck.flags };
  let bal = opening;
  // Tong cong/tru dung BigInt (dot25): cong/tru xen ke so lon lam tong cong
  // vuot safe-integer du tung buoc + so du deu safe, truoc day bao
  // RECONCILE_OVERFLOW gia cho so sach dung.
  let sumCreditMicro = 0n, sumDebitInt = 0n;
  for (const e of entries) {
    if (!e || typeof e !== "object" || Array.isArray(e)) return { ok: false, error: "ENTRY_INVALID", entry: e };
    // But toan phai la thuoc tinh OWN (dot21): credit ke thua tu prototype
    // (Object.create({credit:5})) khong phai giao dich that, khong doi soat khop gia.
    const hasCredit = Object.hasOwn(e, "credit"), hasDebit = Object.hasOwn(e, "debitInt");
    if (hasCredit && hasDebit) return { ok: false, error: "ENTRY_AMBIGUOUS", entry: e };
    // Doc truong entry dung mot lan (dot20): getter doi gia tri giua credit()
    // va toMicro() lam doi soat lech gia / cong tong sai.
    let amt;
    try { amt = hasCredit ? e.credit : hasDebit ? e.debitInt : undefined; }
    catch { return { ok: false, error: "ENTRY_INVALID", entry: e }; }
    if (hasCredit) {
      const r = credit(bal, amt);
      if (!r.ok) return { ok: false, error: "CREDIT_INVALID", entry: e };
      sumCreditMicro += BigInt(toMicro(amt)); bal = r.balance;
    } else if (hasDebit) {
      const r = debitInt(bal, amt);
      if (!r.ok) return { ok: false, error: r.error, entry: e };
      sumDebitInt += BigInt(amt); bal = r.balance;
    } else return { ok: false, error: "ENTRY_INVALID", entry: e };
  }
  const closing = rescueBalance(closingRaw);
  // Ky vong = so du tinh tung buoc (dot22): cong tong tho opening+sumCredit
  // co the vuot safe-integer khi tru/cong xen ke so lon, float lam tron gay
  // lech gia du tung buoc credit/debit deu safe va so sach dung.
  const expectedMicro = bal.totalMicro;
  return {
    ok: expectedMicro === closing.totalMicro && bal.totalMicro === closing.totalMicro,
    expected: split(expectedMicro),
    closing,
    diffMicro: closing.totalMicro - expectedMicro,
    sumCredit: Number(sumCreditMicro) / SCALE,
    sumDebitInt: Number(sumDebitInt),
  };
}
