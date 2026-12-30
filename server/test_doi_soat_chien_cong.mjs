import { DoiSoatChienCong } from "./doi-soat-chien-cong.mjs";
import { rescueBalance, view } from "./chcn-so-le.mjs";
let pass = 0, fail = 0;
const t = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}`); };

// DD07 số lẻ gốc: 1700 + 16.8 không về 0
const cuu = rescueBalance(1716.8);
t("DD07 cuu 1716.8 nguyen/le", cuu.int === 1716 && cuu.fracMicro === 8000 && view(cuu).chcn === 1716);

const a = new DoiSoatChienCong("nick-test-mo-phong");
const b = new DoiSoatChienCong("doi-tac");

// Bỏ trần kiếm tự do: phát khổng lồ một ngày cộng trọn mọi tiền tệ
t("khong tran bac 100000", a.phat("bac", 100000, "r-bac-1").duocMicro === 100000 * 10000);
t("khong tran kc 1000", a.phat("kc", 1000, "r-kc-1").ok);
t("khong tran ve 100", a.phat("ve-tuong", 100, "r-ve-1").ok);
for (let d = 0; d < 28; d++) a.phat("bac", 5000, `r-ngay-${d}`);
t("28 ngay khong cat", a.soDu("bac").int === 100000 + 28 * 5000);

// Chống cộng đôi: trùng biên lai cùng vân tay = 0; thiếu biên lai = từ chối
t("trung bien lai cong 0", a.phat("bac", 100000, "r-bac-1").duocMicro === 0 && a.soDu("bac").int === 240000);
t("thieu bien lai tu choi", a.phat("bac", 5, undefined).error === "RECEIPT_REQUIRED" && a.soDu("bac").int === 240000);
t("bien lai ban tu choi", a.phat("bac", 5, " r-x ").error === "RECEIPT_REQUIRED");
t("trung ma khac so tien = conflict", a.phat("bac", 999, "r-bac-1").error === "RECEIPT_CONFLICT" && a.soDu("bac").int === 240000);
t("trung ma khac tien te = conflict", a.phat("kc", 100000, "r-bac-1").error === "RECEIPT_CONFLICT");

// CHCN boss số lẻ + chống cộng đôi + tiêu giữ lẻ + chống trừ đôi
t("boss 420dmg +16.8", a.bossChcn(420, "r-boss-1").duocMicro === 168000);
t("boss replay cong 0", a.bossChcn(420, "r-boss-1").duocMicro === 0 && a.soDu("chcn").totalMicro === 168000);
t("boss thieu bien lai tu choi", a.bossChcn(420, null).error === "RECEIPT_REQUIRED");
for (let i = 0; i < 24; i++) a.bossChcn(420, `r-boss-x${i}`);
t("boss 25 lan = 420.0", a.soDu("chcn").int === 420 && a.soDu("chcn").fracMicro === 0);
a.bossChcn(10, "r-boss-le"); // +0.4
t("tieu gia nguyen giu le", a.tieu("chcn", 160, "r-tieu-1").ok && a.soDu("chcn").int === 260 && a.soDu("chcn").fracMicro === 4000);
t("tieu replay khong tru doi", a.tieu("chcn", 160, "r-tieu-1").truMicro === 0 && a.soDu("chcn").int === 260);
t("tieu thieu bien lai tu choi", a.tieu("chcn", 1, undefined).error === "RECEIPT_REQUIRED");
t("tieu vuot so du tu choi khong am", !a.tieu("chcn", 99999, "r-tieu-2").ok && a.soDu("chcn").int === 260);

// Bù đối soát: cộng trọn phần thiếu, không bù đôi; lệch thừa báo đúng không trừ lén
t("bu doi soat tron", a.buDoiSoat("chcn", "0.4", "r-bu-1").duocMicro === 4000 && a.soDu("chcn").fracMicro === 8000);
t("bu replay cong 0", a.buDoiSoat("chcn", "0.4", "r-bu-1").duocMicro === 0);

// Chuyển nhượng bảo toàn + chống chuyển đôi cả hai phía
const tongTruoc = a.soDu("bac").totalMicro + b.soDu("bac").totalMicro;
t("chuyen 199 bao toan", a.chuyenNhuong(b, "bac", 199, "r-cho-1").ok
  && a.soDu("bac").totalMicro + b.soDu("bac").totalMicro === tongTruoc && b.soDu("bac").int === 199);
t("chuyen replay 0", a.chuyenNhuong(b, "bac", 199, "r-cho-1").chuyenMicro === 0 && b.soDu("bac").int === 199);
t("chuyen thieu bien lai tu choi", a.chuyenNhuong(b, "bac", 1, undefined).error === "RECEIPT_REQUIRED");
t("tu chuyen tu choi", !a.chuyenNhuong(a, "bac", 1, "r-cho-2").ok);

// Đối soát toàn bộ khớp từng micro; mở kỳ sai báo diff đúng
const ds = a.doiSoatTatCa();
t("doi soat tat ca khop", ds.ok && ds.chiTiet.every((c) => c.diffMicro === 0));
const dsB = b.doiSoatTatCa();
t("doi soat doi tac khop", dsB.ok);
const lech = a.doiSoat("chcn", 4000); // khai mở thừa 0.4
t("lech bao dung diff khong tru len", !lech.ok && lech.diffMicro === -4000 && a.soDu("chcn").fracMicro === 8000);

// Snapshot/restore qua restart: replay sau restore vẫn cộng/trừ 0, conflict vẫn bắt
const snap = JSON.parse(JSON.stringify(a.snapshot()));
const a2 = DoiSoatChienCong.restore(snap);
t("restore duoc", !!a2 && a2.soDu("bac").int === a.soDu("bac").int);
t("replay sau restart cong 0", a2.phat("bac", 100000, "r-bac-1").duocMicro === 0);
t("replay tieu sau restart tru 0", a2.tieu("chcn", 160, "r-tieu-1").truMicro === 0);
t("conflict sau restart bat duoc", a2.phat("bac", 1, "r-bac-1").error === "RECEIPT_CONFLICT");
t("doi soat sau restart khop", a2.doiSoatTatCa().ok);

// Snapshot rác/cắt biên lai fail-closed
t("snapshot rac null", DoiSoatChienCong.restore(null) === null && DoiSoatChienCong.restore({ version: 1 }) === null);
const cat = JSON.parse(JSON.stringify(a.snapshot())); cat.vanTay = cat.vanTay.slice(1);
t("snapshot cat van tay null", DoiSoatChienCong.restore(cat) === null);
const trung = JSON.parse(JSON.stringify(a.snapshot())); trung.vanTay.push(trung.vanTay[0]);
t("snapshot trung van tay null", DoiSoatChienCong.restore(trung) === null);

// Amount bẩn/âm không cộng, biên lai không bị đốt (retry đúng vẫn qua)
t("amount am tu choi", !a.phat("bac", -5, "r-am").ok);
t("retry sau loi dung bien lai cu qua", a.phat("bac", 5, "r-am").ok && a.soDu("bac").int === 240000 - 199 + 5);
t("amount ban tu choi", !a.phat("bac", "abc", "r-ban").ok);

// Stress: 200 tài khoản × 28 ngày phát lớn + replay, 0 cắt, 0 cộng đôi, đối soát khớp
let stressOk = true, tongPhat = 0;
for (let i = 0; i < 200; i++) {
  const tk = new DoiSoatChienCong(`tk-${i}`);
  for (let d = 0; d < 28; d++) {
    const r = tk.phat("bac", 10000, `s-${i}-${d}`);
    if (!r.ok || r.duocMicro !== 10000 * 10000) stressOk = false;
    if (tk.phat("bac", 10000, `s-${i}-${d}`).duocMicro !== 0) stressOk = false;
    tk.bossChcn(420, `sb-${i}-${d}`);
  }
  if (tk.soDu("bac").int !== 280000) stressOk = false;
  if (!tk.doiSoatTatCa().ok) stressOk = false;
  tongPhat += tk.soDu("bac").int;
}
t("stress 200x28 khong tran khong cong doi doi soat khop", stressOk && tongPhat === 200 * 280000);

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
