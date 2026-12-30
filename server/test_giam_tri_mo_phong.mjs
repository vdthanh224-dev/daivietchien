// Lan08 tang-toc24 (candidate, khong ghi dich): mo phong phan quyet
// 2026-12-31 — giam moi sat thuong theo Tri muc tieu:
//   con lai = goc x 100/(100+Tri); giam phang (ky nang) tru SAU giam Tri.
// Sat thuong ky nang giu nguyen so goc, khong nhan 2,5 (x2,5 chi Vo khi Tram).
// Doi chieu quaGiamTriG09 cua executor lan02 (chi doc, khong sua).
import assert from "node:assert/strict";
import { quaGiamTriG09 } from "./functions/game-engine/src/executorSatThuongG09.js";

const TRI = [0, 50, 100, 200, 300];
// Engine hien tai: floor + san Tram truc tiep 10 / sat thuong khac 1,
// ap san TRUOC giam phang; giam phang dua ve toi thieu 0.
const sauTri = (goc, tri, tram = false) =>
  Math.max(tram ? 10 : 1, Math.floor(goc * 100 / (100 + tri)));
const cuoi = (goc, tri, tram = false, giamPhang = 0) =>
  Math.max(0, sauTri(goc, tri, tram) - giamPhang);
// Cach cu (giam phang tru truoc Tri) de do chenh lech:
const cuoiCu = (goc, tri, tram = false, giamPhang = 0) =>
  sauTri(Math.max(0, goc - giamPhang), tri, tram);

// 1. Parity voi executor lan02 tren luoi Tri x goc x tram/khac
for (const tri of TRI) for (const goc of [15, 40, 80, 100, 120, 200, 240])
  for (const tram of [true, false])
    assert.equal(sauTri(goc, tri, tram), quaGiamTriG09(goc, tri, tram),
      `parity goc=${goc} tri=${tri} tram=${tram}`);
console.log("ok 1 - parity quaGiamTriG09 lan02 (floor + san 10/1)");

// 2. Bang chinh: 4 nguon sat thuong
const NGUON = [
  ["Tram (Vo 80 x2,5)", 200, true],
  ["Tram Diet Yeu (Vo 80 x1)", 80, true],
  ["Ky nang (goc 100, khong x2,5)", 100, false],
  ["Linh (10 linh x8)", 80, false],
  ["Linh (25 linh x8)", 200, false],
  ["Cam nang (1 diem = 120)", 120, false],
  ["Cam nang (2 diem = 240)", 240, false],
];
console.log("\n| Nguon (goc) | " + TRI.map((t) => `Tri ${t}`).join(" | ") + " |");
console.log("|---|" + TRI.map(() => "---:").join("|") + "|");
for (const [ten, goc, tram] of NGUON)
  console.log(`| ${ten} | ` + TRI.map((t) => sauTri(goc, t, tram)).join(" | ") + " |");
console.log("| % con lai | " + TRI.map((t) => (10000 / (100 + t)).toFixed(1) + "%").join(" | ") + " |");
console.log("| % giam | " + TRI.map((t) => (100 * t / (100 + t)).toFixed(1) + "%").join(" | ") + " |");

// 3. Giam phang 30 tru SAU Tri vs tru truoc (cach cu)
console.log("\nGiam phang 30 — sau Tri (moi) / truoc Tri (cu):");
console.log("| Nguon (goc) | " + TRI.map((t) => `Tri ${t}`).join(" | ") + " |");
console.log("|---|" + TRI.map(() => "---:").join("|") + "|");
for (const [ten, goc, tram] of NGUON)
  console.log(`| ${ten} | ` + TRI.map((t) =>
    `${cuoi(goc, t, tram, 30)}/${cuoiCu(goc, t, tram, 30)}`).join(" | ") + " |");
// Tri cang cao, tru sau cang loi cho nguoi phong thu (chenh tang dan):
assert.equal(cuoi(200, 300, true, 30), 20);   // 50-30
assert.equal(cuoiCu(200, 300, true, 30), 42); // floor(170*100/400)
assert.equal(cuoi(100, 100, false, 30), 20);
assert.equal(cuoiCu(100, 100, false, 30), 35);
assert.equal(cuoi(200, 0, true, 30), cuoiCu(200, 0, true, 30)); // Tri 0: bang nhau
console.log("ok 2 - giam phang tru sau loi hon cho phong thu khi Tri>0, Tri=0 bang nhau");

// 4. Bien: san + giam phang dua ve 0; goc nho; Tri rat cao
assert.equal(sauTri(15, 300, true), 10);  // san Tram 10 du floor=3
assert.equal(sauTri(15, 300, false), 3);
assert.equal(sauTri(15, 10000, false), 1); // san khac 1
assert.equal(cuoi(15, 300, true, 30), 0);  // giam phang sau san -> 0 han
assert.equal(cuoi(120, 300, false, 30), 0); // 30-30
assert.equal(sauTri(0 + 200, 300, true), 50);
console.log("ok 3 - san 10/1 truoc giam phang; giam phang du lon dua sat thuong ve 0");

// 5. Khong nhan 2,5 ky nang: so ky nang 40 nguon Vo giu 40 (executor cu: 100)
assert.equal(sauTri(40, 100, false), 20); // moi; cu qua executor: floor(100*100/200)=50
console.log("ok 4 - ky nang goc 40 Tri100: moi 20 (cu x2,5: 50)");

console.log("\nLAN08-GIAM-TRI PASS");
