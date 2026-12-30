// Test bien giam sat thuong theo Tri (phan 2026-12-31):
// con lai = floor(goc * 100 / (100 + Tri)); san 10 Tram truc tiep, san 1 nguon khac;
// giam phang tru sau. Chay trong cay server da ap patch lan07:
//   node test_giam_tri_bien.mjs   (dat file o goc cay, canh functions/)
import assert from "node:assert/strict";
import { initGame, applyDamageToPlayer } from "./functions/game-engine/src/gameEngine.js";
import { tinhSoSatThuongG09, quaGiamTriG09 } from "./functions/game-engine/src/executorSatThuongG09.js";

Math.random = () => 0.99;

function game(tri, vo = 80) {
  const s = initGame("giam-tri", ["HERO_9", "HERO_1", "HERO_2", "HERO_10"]
    .map((heroId, i) => ({ seat: i + 1, heroId, isAI: true })), "2v2");
  assert.equal(s.bigStats, true);
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; p.hp = 5000; p.maxHp = 5000; }
  s.players[0].voLuc = vo;
  s.players[1].triLuc = tri;
  return s;
}
const lost = (s) => 5000 - s.players[1].hp;

// Cam Nang phan cuoi: goc 2,5xVo nguoi dung (Vo 80 -> 200):
// Tri 0/100/300 -> 200/100/50
for (const [tri, want] of [[0, 200], [100, 100], [300, 50]]) {
  const s = game(tri);
  applyDamageToPlayer(s, 2, 1, "Mưa Tên Liên Châu", "NORMAL", false, { attackerSeat: 1 });
  assert.equal(lost(s), want, `cam nang Tri ${tri}`);
}
// Kho Nhuc Ke ti le cu 70/120: goc 2,5x80x70/120=116,67, Tri 100 -> 58
{ const s = game(100); applyDamageToPlayer(s, 2, 1, "Khổ Nhục Kế", "NORMAL", false, { attackerSeat: 1 });
  assert.equal(lost(s), 58); }
// Dai Hong Thuy 3 diem ti le 1: goc 7,5x80=600, Tri 100 -> 300
{ const s = game(100); applyDamageToPlayer(s, 2, 3, "Đại Hồng Thủy", "WATER", false, { attackerSeat: 1 });
  assert.equal(lost(s), 300); }
// Tram: Vo 80 -> goc 200 (x2,5 chi o Tram): Tri 0/100/300 -> 200/100/50
for (const [tri, want] of [[0, 200], [100, 100], [300, 50]]) {
  const s = game(tri);
  applyDamageToPlayer(s, 2, 1, "đòn Trảm", "NORMAL", true, { attackerSeat: 1 });
  assert.equal(lost(s), want, `Tram Tri ${tri}`);
}
// Tram bonus am Phan Tranh -30 (damage = 1 - 30/87.5): goc 170, Tri 0 -> 170
{ const s = game(0); applyDamageToPlayer(s, 2, 1 - 30 / 87.5, "đòn Trảm", "NORMAL", true, { attackerSeat: 1 });
  assert.equal(lost(s), 170, "bonus am Tram phai duoc tinh"); }
// Linh: 10 linh x 8 = goc 80 (bigScaled, hbSoldier): Tri 300 -> 20
{ const s = game(300);
  applyDamageToPlayer(s, 2, 80, "Binh lính", "NORMAL", false,
    { attackerSeat: 1, bigScaled: true, hbSoldier: true, c1NoHook: true, c35NoHook: true });
  assert.equal(lost(s), 20); }
// Ky nang truc tiep hbDirect (goi nhu hbDirect sau va: bigScaled, khong skipTri):
// goc 40, Tri 100 -> 20; Tri 300 -> 10
for (const [tri, want] of [[100, 20], [300, 10]]) {
  const s = game(tri);
  applyDamageToPlayer(s, 2, 40, "Voi Chiến", "NORMAL", false,
    { attackerSeat: 1, bigScaled: true, hbDirect: true, hbReflect: true });
  assert.equal(lost(s), want, `hbDirect Tri ${tri}`);
}
// Lam tron floor + san: goc 121 Tri 100 -> floor(60.5)=60
{ const s = game(100);
  applyDamageToPlayer(s, 2, 121, "ky nang", "NORMAL", false, { attackerSeat: 1, bigScaled: true });
  assert.equal(lost(s), 60); }
// San 1 nguon khac Tram: goc 10 Tri 300 -> floor(2.5)=2; goc 1 Tri 300 -> san 1
{ const s = game(300);
  applyDamageToPlayer(s, 2, 10, "ky nang", "NORMAL", false, { attackerSeat: 1, bigScaled: true });
  assert.equal(lost(s), 2); }
{ const s = game(300);
  applyDamageToPlayer(s, 2, 1, "ky nang", "NORMAL", false, { attackerSeat: 1, bigScaled: true });
  assert.equal(lost(s), 1); }
// San 10 Tram: Vo 10 -> goc 25, Tri 300 -> floor(6.25)=6 -> san 10
{ const s = game(300, 10);
  applyDamageToPlayer(s, 2, 1, "đòn Trảm", "NORMAL", true, { attackerSeat: 1 });
  assert.equal(lost(s), 10); }
// Executor G09: TAN_CONG giu so goc moi nguon (khong x2,5), qua Tri nhu engine
for (const nguon of ["VO", "TRI", "PHANG", "LINH"]) {
  const t = tinhSoSatThuongG09({ soGoc: 80, loai: "TAN_CONG", nguon });
  assert.deepEqual([t.ok, t.heSo, t.soDich], [true, 1, 80], nguon);
}
assert.equal(quaGiamTriG09(120, 0, false), 120);
assert.equal(quaGiamTriG09(120, 100, false), 60);
assert.equal(quaGiamTriG09(120, 300, false), 30);
assert.equal(quaGiamTriG09(25, 300, true), 10); // san Tram

// Xich lien hoan: lan so GOC 200, nguoi ke Tri 300 -> 50 (khong nhan chong x120,
// khong dung so sau Tri cua nguoi dau)
{ const s = game(0);
  s.players[1].isChained = true; s.players[2].isChained = true; s.players[2].triLuc = 300;
  applyDamageToPlayer(s, 2, 1, "đòn Trảm", "WATER", true, { attackerSeat: 1 });
  assert.equal(lost(s), 200);
  assert.equal(5000 - s.players[2].hp, 50, "xich qua Tri nguoi ke"); }

console.log("giam Tri bien 0/100/300 OK");
