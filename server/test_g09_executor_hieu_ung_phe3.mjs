// G09 lan14B tang-toc23: executor hieu ung phe3 v2 kho, co TAT mac dinh,
// allowlist RONG, thi hanh that 0. Bat trong test: ap nguyen tu tren ban
// sao cho 30 khoa sach, TAN_CONG chi ghi-cho, 20 khoa chan giu chan.
import assert from "node:assert/strict";
import {
  tongKetHieuUngPhe3G09, kiemHieuUngPhe3G09,
  configureHieuUngPhe3G09, hieuUngPhe3ConfigSummaryG09,
  thiHanhHieuUngPhe3G09, OP_AP_BAN_SAO_PHE3_G09,
  OP_TAN_CONG_GHI_CHO_PHE3_G09,
} from "./functions/game-engine/src/executorHieuUngPhe3G09.js";
import { KHOA_HOP_NHAT_PHE3_G09 }
  from "./functions/game-engine/src/executorHopNhatPhe3G09.js";
import { findPhe3Policy, PHE3_POLICY }
  from "./functions/game-engine/src/handlerPhe3.js";
import { BANG_SONG_LON_PHE3_G09 }
  from "./functions/game-engine/src/executorPolicyPhe3SongLonG09.js";

let n = 0;
const ok = (c, msg) => { assert.ok(c, msg); n++; };
const clone = (x) => JSON.parse(JSON.stringify(x));

// Fixture hop le sinh tu policy (cung cach test hop nhat lan04 tang22)
// + state khop actor/targets + facts dieu kien = true.
function fixture(key) {
  const p = findPhe3Policy(key);
  const stats = {};
  for (const s of p.so) if (s.congThuc?.chiSo) stats[s.congThuc.chiSo] = 80;
  const actor = {
    id: 1, team: "A", heroCode: p.heroCode, alive: true,
    hp: 40, maxHp: 100, handCount: 3,
    ...(Object.keys(stats).length ? { stats } : {}),
  };
  const targets = {}; const players = [{
    id: 1, team: "A", alive: true, hp: 40, maxHp: 100, handCount: 3, binhLinh: 10,
  }];
  let nextId = 2;
  for (const v of p.vaiTro) {
    if (v.side === "ban-than" || v.side === "dong-minh-hoac-ban-than") {
      targets[v.role] = { id: 1, team: "A", alive: true, handCount: 3 };
    } else {
      const team = v.side === "dong-minh-khac" ? "A" : "B";
      const id = nextId++;
      targets[v.role] = { id, team, alive: true, handCount: 2 };
      players.push({ id, team, alive: true, hp: 40, maxHp: 100, handCount: 2, binhLinh: 10 });
    }
    if (p.khoangCach?.role === v.role) targets[v.role].kcTuActor = 1;
  }
  const context = { trigger: p.trigger[0], soLanDaDungTrongKy: 0 };
  for (const dk of p.dieuKienContext) context[dk.khoa] = dk.giaTri;
  for (const y of p.yeuCau) if (y.phamVi === "context") context[y.truong] = 50;
  const options = {};
  if (p.hoiNguoiChoi || p.chonPhia) {
    options.prompt = { promptId: "p1", nguoiChon: 1, hetHan: Date.now() + 60000 };
  }
  if (p.chonPhia) options.phiaChon = "dich";
  if (p.luaChonBatBuoc.length) {
    options.luaChon = {};
    for (const l of p.luaChonBatBuoc) {
      options.luaChon[l.khoa] = l.hopLe === "id" ? 99
        : l.hopLe === "thu-tu-3" ? [0, 1, 2] : l.hopLe[0];
    }
  }
  const dieuKien = {};
  for (const h of p.hieuUng) if (h.dieuKien) dieuKien[h.dieuKien] = true;
  return {
    skillId: key, serverContext: true, actor, targets, context, options,
    state: { players }, facts: { dieuKien },
  };
}
const nguoi = (state, id) => state.players.find((p) => p.id === id);

// 1) Mac dinh TAT + allowlist RONG: 50/50 nhuong, state nguyen tham chieu,
//    khong bi dong bang, thi hanh that false.
assert.deepEqual(hieuUngPhe3ConfigSummaryG09(), { enabled: false, allowlist: [] }); n++;
for (const p of PHE3_POLICY) {
  const fx = fixture(p.key);
  const r = thiHanhHieuUngPhe3G09(fx);
  ok(r.quyetDinh === "NHUONG_LEGACY" && r.state === fx.state
    && !r.thiHanhThat && !Object.isFrozen(fx.state), `tat: ${p.key}`);
}
for (const x of [null, undefined, 42, "x", [], { skillId: 42 }]) {
  ok(thiHanhHieuUngPhe3G09(x).quyetDinh === "NHUONG_LEGACY", "rac nhuong");
}

// 2) Tong ket + tu kiem phan loai.
const tk = tongKetHieuUngPhe3G09();
assert.deepEqual([tk.kyNangPhe3, tk.sanSangKho, tk.chanFailClosed, tk.op,
  tk.so, tk.opApBanSao, tk.opGhiCho, tk.opDieuKien, tk.opTanCongGhiCho,
  tk.thiHanhThat], [50, 30, 20, 69, 52, 29, 40, 24, 2, 0]); n++;
assert.deepEqual(tk.chanTheoMa, { CO_LO: 10, THANG_TAN_CONG_CHO_CHOT_H13: 14 }); n++;
ok(kiemHieuUngPhe3G09().ok, "kiem phan loai ok");
ok(OP_TAN_CONG_GHI_CHO_PHE3_G09.every((op) => !OP_AP_BAN_SAO_PHE3_G09.includes(op)),
  "TAN_CONG khong trong op ap");

// 3) Configure: khoa chan/la/sai kieu khong vao; enabled rac = tat.
const khoaChan = BANG_SONG_LON_PHE3_G09
  .filter((r) => r.trangThai !== "SAN_SANG_KE_HOACH_KHO").map((r) => r.key);
let cfg = configureHieuUngPhe3G09({
  enabled: true, skills: [...KHOA_HOP_NHAT_PHE3_G09, ...khoaChan, "LA", 42, "__proto__"],
});
ok(cfg.enabled && cfg.allowlist.length === 30
  && khoaChan.every((k) => !cfg.allowlist.includes(k)), "chi 30 khoa sach vao");
cfg = configureHieuUngPhe3G09({ enabled: "true", skills: KHOA_HOP_NHAT_PHE3_G09 });
ok(cfg.enabled === false && cfg.allowlist.length === 30, "enabled chuoi khong bat");
configureHieuUngPhe3G09({ enabled: true, skills: KHOA_HOP_NHAT_PHE3_G09 });

// 4) Khoa chan: co bat van CHAN co ma, state nguyen.
for (const key of khoaChan) {
  const fx = fixture(key); const truoc = clone(fx.state);
  const r = thiHanhHieuUngPhe3G09(fx);
  ok(r.quyetDinh === "CHAN_FAIL_CLOSED"
    && r.code === "KHOA_DANG_CHAN_FAIL_CLOSED" && !r.thiHanhThat, `chan: ${key}`);
  assert.deepEqual(fx.state, truoc); n++;
}

// 5) 30/30 khoa sach: THI_HANH_KHO tren ban sao dong bang, goc nguyen,
//    daAp+ghiCho+boQua = tong op policy, ghiCho vao state ban sao.
for (const key of KHOA_HOP_NHAT_PHE3_G09) {
  const fx = fixture(key); const truoc = clone(fx.state);
  const r = thiHanhHieuUngPhe3G09(fx);
  ok(r.quyetDinh === "THI_HANH_KHO" && r.thiHanhTrenBanSao && !r.thiHanhThat,
    `${key}: ${r.quyetDinh}/${r.code}`);
  ok(r.state !== fx.state && Object.isFrozen(r.state)
    && Object.isFrozen(r.state.players[0]), `${key} ban sao dong bang`);
  assert.deepEqual(fx.state, truoc); n++;
  ok(!Object.isFrozen(fx.state), `${key} goc khong dong bang`);
  ok(r.daAp.length + r.ghiCho.length + r.boQua.length
    === findPhe3Policy(key).hieuUng.length, `${key} du op`);
  ok(r.state.hieuUngCho.length === r.ghiCho.length, `${key} ghiCho vao ban sao`);
  ok(r.daAp.every((a) => OP_AP_BAN_SAO_PHE3_G09.includes(a.op)), `${key} ap dung tap`);
}

// 6) Mau cu the dung so policy.
// Nhuong Ngoi: actor hoi 70 kep 100; chuyen an + Tram them ghi-cho.
{
  const r = thiHanhHieuUngPhe3G09(fixture("DD47_NHUONG_NGOI_SOM"));
  ok(nguoi(r.state, 1).hp === 100, "nhuong ngoi hoi kep maxHp");
  ok(r.ghiCho.map((g) => g.loai).join() === "chuyen-trieu-an,tram-them-luot-ke",
    "nhuong ngoi ghi-cho");
}
// Hoan Kiem: bo 1, hoi 50, rut 1 -> hp 90, hand 3.
{
  const r = thiHanhHieuUngPhe3G09(fixture("CT0010_HOAN_KIEM_HO"));
  ok(nguoi(r.state, 1).hp === 90 && nguoi(r.state, 1).handCount === 3,
    "hoan kiem bo/hoi/rut");
}
// TAN_CONG khong ap mau dich, chi ghi-cho dung dich policy (Vo=80).
{
  const r = thiHanhHieuUngPhe3G09(fixture("CT0010_QUY_NUOC_NAM"));
  const g = r.ghiCho.find((x) => x.loai === "gay-sat-thuong");
  ok(g && g.giaTri === 200 && nguoi(r.state, 2).hp === 40,
    "quy nuoc gay=Võ dich plan giu nguyen ghi-cho, dich khong mat mau");
  const r2 = thiHanhHieuUngPhe3G09(fixture("CT0010_CHUONG_DUONG_DO"));
  const g2 = r2.ghiCho.find((x) => x.loai === "tram-cong-sat-thuong");
  ok(g2 && Math.abs(g2.giaTri - 200 / 3) < 1e-9 && nguoi(r2.state, 2).hp === 40,
    "chuong duong tram cong 1/3 Võ ghi-cho");
  ok(nguoi(r2.state, 1).handCount === 2, "chuong duong actor bo 1 la");
}
// Thuong Hoang nhanh hoi/rut suy tu luaChon, khong can fact nhanh.
{
  const fx = fixture("DD47_THUONG_HOANG_TRI");
  let r = thiHanhHieuUngPhe3G09(fx);
  ok(nguoi(r.state, 2).hp === 90 && r.boQua.some((b) => b.op === "rut-la")
    && r.ghiCho.some((g) => g.loai === "cam-tram-luot-nay"), "thuong hoang nhanh hoi");
  fx.options.luaChon.nhanh = "rut";
  r = thiHanhHieuUngPhe3G09(fx);
  ok(nguoi(r.state, 2).hp === 40 && nguoi(r.state, 2).handCount === 3
    && r.boQua.length === 2, "thuong hoang nhanh rut");
}
// Thai Su: fact false bo nhanh rut; thieu fact chan ca khoa nguyen tu.
{
  const fx = fixture("DD47_THAI_SU_QUYEN");
  fx.facts.dieuKien["nếu họ không bỏ"] = false;
  let r = thiHanhHieuUngPhe3G09(fx);
  ok(r.quyetDinh === "THI_HANH_KHO" && nguoi(r.state, 1).handCount === 3
    && r.boQua.length === 1, "thai su fact false bo nhanh");
  delete fx.facts.dieuKien["nếu họ không bỏ"];
  const truoc = clone(fx.state);
  r = thiHanhHieuUngPhe3G09(fx);
  ok(r.quyetDinh === "CHAN_FAIL_CLOSED" && r.code === "THIEU_FACT_DIEU_KIEN",
    "thai su thieu fact chan");
  assert.deepEqual(fx.state, truoc); n++;
}
// Bop Nat: mat 30 mau tu tra; hp = 30 khong du tra -> chan.
{
  const fx = fixture("CT0010_BOP_NAT_CAM");
  let r = thiHanhHieuUngPhe3G09(fx);
  ok(nguoi(r.state, 1).hp === 10, "bop nat mat 30");
  fx.actor.hp = 30; fx.state.players[0].hp = 30;
  r = thiHanhHieuUngPhe3G09(fx);
  ok(r.code === "MAU_KHONG_DU_DE_TRA", "bop nat mau khong du chan");
}
// Hau Tran: binh linh +8 ap ban sao; hoi dieu kien fact true ap.
{
  const r = thiHanhHieuUngPhe3G09(fixture("CT0010_HAU_TRAN_KHANG"));
  ok(nguoi(r.state, 1).binhLinh === 18 && nguoi(r.state, 1).hp === 60,
    "hau tran binh linh +8, hoi 20");
}

// 7) Fail-closed: truong la / state lech / fact rac / thieu la / tiem so.
const chan = (fx, code, msg) => {
  const truoc = clone(fx.state);
  const r = thiHanhHieuUngPhe3G09(fx);
  ok(r.quyetDinh === "CHAN_FAIL_CLOSED" && r.code === code && !r.thiHanhThat,
    `${msg}: ${r.quyetDinh}/${r.code} != ${code}`);
  assert.deepEqual(fx.state, truoc); n++;
};
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.soTien = 999;
  chan(f, "EXECUTOR_TRUONG_LA", "input truong la"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.state.soTien = 999;
  chan(f, "STATE_TRUONG_LA", "state truong la"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.state.players[0].soTien = 999;
  chan(f, "STATE_TRUONG_LA", "nguoi truong la"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.state.players[1].hp = 41;
  f.targets["nguoi-nhan-an"].handCount = 9;
  chan(f, "STATE_LECH_MUC_TIEU", "target lech state"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.state.players[0].hp = 41;
  chan(f, "STATE_LECH_ACTOR", "actor lech state"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.state.players.push(clone(f.state.players[0]));
  chan(f, "STATE_TRUNG_NGUOI", "trung nguoi"); }
{ const f = fixture("DD47_THAI_SU_QUYEN"); f.facts.dieuKien["la"] = true;
  chan(f, "FACT_DIEU_KIEN_LA", "fact la"); }
{ const f = fixture("DD47_THAI_SU_QUYEN"); f.facts.dieuKien["nếu họ không bỏ"] = "true";
  chan(f, "FACT_DIEU_KIEN_RAC", "fact rac"); }
{ const f = fixture("DD47_THAI_SU_QUYEN"); f.facts.soTien = 1;
  chan(f, "FACTS_TRUONG_LA", "facts truong la"); }
{ const f = fixture("DD47_BACH_DANG_PHU");
  f.actor.handCount = 0; f.state.players[0].handCount = 0;
  f.targets["nguoi-bi-tram-duoc-giam"].handCount = 0;
  chan(f, "THIEU_LA_TAY_DE_BO", "thieu la den de bo"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.actor.stats = { vo: 9999 };
  ok(thiHanhHieuUngPhe3G09(f).quyetDinh === "CHAN_FAIL_CLOSED", "stats tiem chan"); }
{ const f = fixture("DD47_NHUONG_NGOI_SOM"); f.now = 0;
  chan(f, "EXECUTOR_TRUONG_LA", "now tiem chan"); }

// 8) Fuzz 5.000 ca dot bien seed co dinh: khong nem, goc nguyen,
//    thi hanh that luon false.
let seed = 0x14B2026;
const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
let dat = 0; let chanN = 0; let nhuongN = 0;
for (let i = 0; i < 5000; i++) {
  const key = PHE3_POLICY[Math.floor(rnd() * 50)].key;
  const fx = fixture(key);
  const mut = Math.floor(rnd() * 6);
  if (mut === 0) fx.actor.handCount = Math.floor(rnd() * 5);
  else if (mut === 1) fx.state.players[0].hp = Math.floor(rnd() * 120);
  else if (mut === 2) fx.facts = { dieuKien: { rac: rnd() > 0.5 } };
  else if (mut === 3) fx.options = { luaChon: { soTien: 999 } };
  else if (mut === 4) fx.skillId = ["LA", key.toLowerCase(), 42][Math.floor(rnd() * 3)];
  else fx.state.players[0].handCount = Math.floor(rnd() * 5);
  const truoc = clone(fx.state);
  const r = thiHanhHieuUngPhe3G09(fx);
  ok(!r.thiHanhThat, "fuzz thi hanh that false");
  assert.deepEqual(fx.state, truoc); n++;
  if (r.quyetDinh === "THI_HANH_KHO") dat++;
  else if (r.quyetDinh === "CHAN_FAIL_CLOSED") chanN++;
  else nhuongN++;
}
ok(dat > 0 && chanN > 0, `fuzz co dat/chan (${dat}/${chanN}/${nhuongN})`);

// 9) Cuoi test tat lai ca hai cong.
configureHieuUngPhe3G09({ enabled: false, skills: [] });
assert.deepEqual(hieuUngPhe3ConfigSummaryG09(), { enabled: false, allowlist: [] }); n++;

console.log(`PASS ${n} assert (fuzz dat ${dat}, chan ${chanN}, nhuong ${nhuongN})`);
