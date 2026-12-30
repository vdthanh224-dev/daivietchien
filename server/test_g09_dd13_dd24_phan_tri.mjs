// G09 DD13/DD24 — khoa phan 2026-12-31 06:17+06:18 (tang-toc25 lan03).
// Sat thuong ky nang giu so goc, KHONG nhan 2,5; moi sat thuong con lai
// = goc x 100/(100+Tri) (floor engine hien hanh); giam phang tru SAU Tri.
// Co executor mac dinh TAT, allowlist RONG, descriptor that RONG, thi
// hanh 0/200. KHONG doi ca chua phan: ganh sat thuong (Doan Menh), Van
// chong cau tran, san toi thieu, Cam Nang 70/120 — test chi khoa hien
// trang cac ca do de phat hien doi len, khong chot luat moi.
// Chay tu server/: node test_g09_dd13_dd24_phan_tri.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SKILL100_HEROES } from "./skill100_data.js";
import { HANDLER200_REGISTRY } from "./functions/game-engine/src/handler200.js";
import {
  descriptorSummaryG09, descriptorConfigSummaryG09,
} from "./functions/game-engine/src/descriptorPolicyG09.js";
import {
  tinhSoSatThuongG09, quaGiamTriG09, chayBuocSatThuongG09,
  thiHanhExecutorSatThuongG09, executorSatThuongConfigSummaryG09,
  DESCRIPTOR_SAT_THUONG_G09,
} from "./functions/game-engine/src/executorSatThuongG09.js";

const DD13 = ["Cao Lỗ","Thi Sách","Lê Chân","Triệu Thị Trinh","Lý Bí",
  "Triệu Quang Phục","Phùng Hưng","Mai Thúc Loan","Khúc Thừa Dụ","Khúc Hạo",
  "Ngô Quyền","Đinh Bộ Lĩnh"];
const DD24 = ["Đinh Liễn","Nguyễn Bặc","Đinh Điền","Lê Hoàn","Dương Vân Nga",
  "Lê Long Đĩnh","Đào Cam Mộc","Lý Công Uẩn","Lý Phật Mã","Lý Nhật Tôn",
  "Lý Đạo Thành","Ỷ Lan","Thân Cảnh Phúc","Tô Hiến Thành","Lý Thường Kiệt"];
// Giam phang da ra so cung DD13/DD24 (test_g09_dd13_dd24_so_cung.mjs).
const GIAM_PHANG = {"Sóng Biển":50,"Cọc Gỗ":50,"Bạch Đằng Trận":50,
  "Thái Hậu Nhiếp":60,"Như Nguyệt Phòng":70,"Hoa Lư Thủ":60,"Biên Ải Giữ":40};

const byName = new Map(SKILL100_HEROES.map((h) => [h.name, h]));
const regBySkill = new Map(HANDLER200_REGISTRY.map((r) => [r.skillName, r]));
let heroes = 0, skills = 0;
const dem = (rows, f) => Object.fromEntries(
  [...new Set(rows.map(f))].map((k) => [k, rows.filter((r) => f(r) === k).length]));
const rows = [];
for (const [ma, names] of [["DD13", DD13], ["DD24", DD24]]) {
  for (const name of names) {
    const h = byName.get(name);
    assert.ok(h, `${ma} thieu tuong ${name}`);
    assert.equal(h.skills.length, 2, `${name} phai dung 2 skill`);
    heroes++;
    for (const s of h.skills) {
      skills++;
      const reg = regBySkill.get(s.name);
      assert.ok(reg, `${name}/${s.name} thieu khoa registry`);
      rows.push({ ma, hero: name, skill: s.name, key: reg.key,
        policy: reg.policyTrangThai, hieuUng: reg.hieuUngTrangThai });
    }
  }
}
assert.equal(heroes, 27); assert.equal(skills, 54);
// Trang thai hien hanh sau CT0026: khoa de khong dong ke co tat.
assert.deepEqual(dem(rows, (r) => r.policy),
  { CHUA_CO_POLICY_CHUAN: 17, POLICY_CHUAN_DD202: 7, POLICY_PHE2_CT0010: 30 });
assert.deepEqual(dem(rows, (r) => r.hieuUng),
  { CHUA_THI_CONG_ENGINE: 24, KE_HOACH_HIEU_UNG_PHE2: 30 });

// 1) Giu so goc moi nguon TAN_CONG/GIAM/HOI, heSo 1, khong x2,5.
for (const loai of ["TAN_CONG", "GIAM", "HOI"]) {
  for (const nguon of ["VO", "TRI", "CHINH", "THONG", "PHANG", "LINH", "CONG_THUC"]) {
    const t = tinhSoSatThuongG09({ soGoc: 80, loai, nguon });
    assert.deepEqual([t.ok, t.heSo, t.soDich], [true, 1, 80], `${loai}/${nguon}`);
  }
}
// 2) Giam Tri: Tri 0/100/300 -> con 100%/50%/25% so goc.
for (const [tri, want] of [[0, 200], [100, 100], [300, 50]]) {
  assert.equal(quaGiamTriG09(200, tri, false), want, `Tri ${tri}`);
}
assert.equal(quaGiamTriG09(121, 100, false), 60); // floor hien hanh

// 3) Giam phang DD13/DD24 tru SAU Tri, qua chayBuoc tren ban sao state.
//    Goc 200: Tri0 -> 200-phang; Tri100 -> 100-phang; Tri300 -> max(0,50-phang).
//    Neu tru phang truoc Tri thi Tri100 se la (200-phang)/2, khac han.
let caGiamPhang = 0;
for (const [skill, phang] of Object.entries(GIAM_PHANG)) {
  const reg = regBySkill.get(skill);
  assert.ok(reg, `thieu registry ${skill}`);
  const hero = SKILL100_HEROES.find((h) => h.skills.some((s) => s.name === skill));
  assert.ok(hero && [...DD13, ...DD24].includes(hero.name),
    `${skill} phai thuoc DD13/DD24`);
  const nums = [...hero.skills.find((s) => s.name === skill).text
    .matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(",", ".")));
  assert.ok(nums.includes(phang), `${skill} so phang lech ${phang}`);
  for (const tri of [0, 100, 300]) {
    const sauTri = Math.floor(200 * 100 / (100 + tri));
    const want = Math.max(0, sauTri - phang);
    const state = { players: [
      { id: "a", hp: 5000, maxHp: 5000, voLuc: 80, triLuc: 0, isAlive: true },
      { id: "b", hp: 5000, maxHp: 5000, voLuc: 80, triLuc: tri, isAlive: true },
    ] };
    const r = chayBuocSatThuongG09({ state, actorId: "a",
      dichTheoVai: { "muc-tieu": "b" },
      relationTheoVai: { "muc-tieu": "dich" },
      descriptor: { schema: 1, key: reg.key,
        vaiTro: [{ vai: "muc-tieu", phia: "dich" }],
        buoc: [
          { op: "GIAM_SAT_THUONG", vai: "muc-tieu", soGoc: phang,
            loai: "GIAM", nguon: "PHANG" },
          { op: "GAY_SAT_THUONG", vai: "muc-tieu", soGoc: 200,
            loai: "TAN_CONG", nguon: "PHANG" },
        ] } });
    assert.equal(r.quyetDinh, "DA_THI_HANH_BUOC", `${skill} Tri${tri}: ${r.code}`);
    assert.equal(5000 - r.state.players[1].hp, want, `${skill} Tri${tri}`);
    assert.equal(r.suKien[1].sauGiamTri, sauTri, `${skill} sauTri`);
    assert.equal(r.suKien[1].beGiamTru, Math.min(phang, sauTri));
    assert.equal(state.players[1].hp, 5000, "state goc khong doi");
    caGiamPhang++;
  }
}
assert.equal(caGiamPhang, 21);

// 4) Co TAT / allowlist RONG / descriptor that RONG / thi hanh 0.
assert.deepEqual(executorSatThuongConfigSummaryG09(),
  { enabled: false, allowlist: [] });
assert.deepEqual(descriptorConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.equal(Object.keys(DESCRIPTOR_SAT_THUONG_G09).length, 0);
const sum = descriptorSummaryG09();
assert.equal(sum.thiHanhHieuUng, 0); assert.equal(sum.hieuUngSanSang, 0);
const nhuong = thiHanhExecutorSatThuongG09({
  key: rows[0].key, actorHeroCode: regBySkill.get(rows[0].skill).heroCode,
  serverContext: true, state: { players: [] } });
assert.equal(nhuong.quyetDinh, "NHUONG_LEGACY");
assert.equal(nhuong.thiHanhHieuUng, false);

// 5) Ca chua phan: chi khoa hien trang engine, KHONG chot luat moi.
//    Doi bat ky dong nao duoi day = cham ca chua phan, phai trinh tung ca.
const engine = readFileSync(
  new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
// Ganh (Doan Menh, DD13 Thi Sach): nguoi ganh nhan pending.damage da qua
// Tri muc tieu goc; options mang skipTriReduction=true sau giam Tri.
assert.match(engine, /damage: finalDamage,\s*\n\s*sourceDescription,/);
assert.match(engine, /options = \{ \.\.\.options, skipTriReduction: true \}/);
assert.match(engine, /applyDamageToPlayer\(state, thiSach\.seat, pending\.damage, "Đoản Mệnh"/);
// Van chong cau tran: khong qua Tri/giap nhu cu.
assert.match(engine, /vanDamage: true/);
assert.match(engine, /skipTriReduction: true, ignoreArmor: true, vanDamage: true/);
// San toi thieu hien hanh: Tram 10 / khac 1, ap truoc giam phang.
assert.match(engine, /Math\.max\(isDirectSlashDamage \? 10 : 1, Math\.floor\(finalDamage \* 100 \/ \(tri \+ 100\)\)\)/);
assert.match(engine, /finalDamage = Math\.max\(0, finalDamage - flatReduceAfterTri\)/);
// Cam Nang phan cuoi 2026-12-31: 2,5xVo nguoi dung, ti le cu so 120
// (Dai Hong Thuy 360=3 diem, Kho Nhuc 70/120); skill so phang, linh cu.
assert.match(engine, /PHAN CUOI 2026-12-31: Tram \+ Cam Nang/);
assert.match(engine, /"Khổ Nhục Kế": 70 \/ 120/);
assert.match(engine, /damage = Number\(damage\) \* 2\.5 \* voNguoiDung \* tiLe/);

console.log(JSON.stringify({ ok: true, heroes, skills, caGiamPhang,
  policy: dem(rows, (r) => r.policy), hieuUng: dem(rows, (r) => r.hieuUng),
  co: executorSatThuongConfigSummaryG09(), thiHanhHieuUng: sum.thiHanhHieuUng,
  caChuaPhanGiuNguyen: ["ganh-DoanMenh", "Van-chong-cau", "san-10-1",
    "CamNang-2.5Vo-tiLeCu"] }, null, 1));
console.log("PASS DD13/DD24 phan Tri: so goc, giam phang sau Tri, co tat");
