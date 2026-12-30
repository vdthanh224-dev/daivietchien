// PHAN CUOI 2026-12-31: Tram + Cam Nang sat thuong = 2,5 x Vo nguoi
// gay/dung (Cam Nang thay 120/diem; Dai Hong Thuy 360=3 diem ti le 1
// -> 7,5xVo nguoi ghim; Kho Nhuc Ke 70/120 -> 2,5xVo x 70/120);
// skill sat thuong = SO PHANG goc; linh giu luat cu; TAT CA qua giam
// Tri nguoi nhan gocx100/(100+Tri), giam phang tru sau.
import assert from "node:assert/strict";
import { initGame, applyDamageToPlayer } from "./functions/game-engine/src/gameEngine.js";
import { tinhSoSatThuongG09 } from "./functions/game-engine/src/executorSatThuongG09.js";
Math.random = () => 0.99;
function game(tri, vo = 80) {
  const s = initGame("phan-cuoi", ["HERO_9", "HERO_1", "HERO_2", "HERO_10"]
    .map((heroId, i) => ({ seat: i + 1, heroId, isAI: true })), "2v2");
  s.phase = "PLAY"; s.turnSeat = 1;
  for (const p of s.players) { p.hand = []; p.equipments = []; p.hp = 5000; p.maxHp = 5000; }
  s.players[0].voLuc = vo; s.players[1].triLuc = tri; return s;
}
const lost = (s) => 5000 - s.players[1].hp;
// Skill so phang 40/60/120 giu goc qua Tri (Vo 80 khong nhan)
for (const [goc, tri, want] of [[40,0,40],[40,100,20],[60,100,30],[120,300,30]]) {
  const s = game(tri);
  applyDamageToPlayer(s, 2, goc, "ky nang", "NORMAL", false, { attackerSeat: 1, bigScaled: true, hbDirect: true });
  assert.equal(lost(s), want, `skill ${goc} Tri ${tri}`);
}
for (const nguon of ["VO","TRI","CHINH","THONG","PHANG","LINH","CONG_THUC"]) {
  const t = tinhSoSatThuongG09({ soGoc: 60, loai: "TAN_CONG", nguon });
  assert.deepEqual([t.ok, t.heSo, t.soDich], [true, 1, 60], nguon);
}
// Linh luat cu: 10 linh x8 = 80 goc, Tri 300 -> 20
{ const s = game(300);
  applyDamageToPlayer(s, 2, 80, "Binh lính", "NORMAL", false, { attackerSeat: 1, bigScaled: true, hbSoldier: true, c1NoHook: true, c35NoHook: true });
  assert.equal(lost(s), 20); }
// Cam Nang ti le 1: Vo 80 -> goc 200, Tri 100 -> 100 (moi la)
for (const ten of ["Giặc Tới","Mưa Tên Liên Châu","Huyết Chiến","Thủy Triều Rút","Bãi Cọc Bạch Đằng"]) {
  const s = game(100);
  applyDamageToPlayer(s, 2, 1, ten, "NORMAL", false, { attackerSeat: 1, camNangSeat: 1, camNangTiLe: 1 });
  assert.equal(lost(s), 100, ten);
}
// Vo nguoi dung khac Vo nguoi thang Huyết Chiến: camNangSeat quyet dinh
{ const s = game(0); s.players[2].voLuc = 40;
  applyDamageToPlayer(s, 2, 1, "Huyết Chiến", "NORMAL", false, { attackerSeat: 3, camNangSeat: 1, camNangTiLe: 1 });
  assert.equal(lost(s), 200, "Huyet Chien Vo nguoi dung la"); }
// Dai Hong Thuy 7,5xVo: 600 goc, Tri 100 -> 300; Kho Nhuc 116,67 -> 58
{ const s = game(100); applyDamageToPlayer(s, 2, 3, "Đại Hồng Thủy", "WATER", false, { attackerSeat: 1, camNangSeat: 1, camNangTiLe: 1 });
  assert.equal(lost(s), 300); }
{ const s = game(100); applyDamageToPlayer(s, 2, 1, "Khổ Nhục Kế", "NORMAL", false, { attackerSeat: 1, camNangSeat: 1, camNangTiLe: 70/120 });
  assert.equal(lost(s), 58); }
// Tram 2,5xVo giu nguyen
{ const s = game(100); applyDamageToPlayer(s, 2, 1, "đòn Trảm", "NORMAL", true, { attackerSeat: 1 });
  assert.equal(lost(s), 100); }
console.log("PASS phan cuoi: Tram+CamNang 2,5xVo, skill phang, linh cu, qua Tri");
