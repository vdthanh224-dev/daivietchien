// G09 tang-toc24 lan04: executor hieu ung phe4+phe1 v3 (co TAT/rong mac
// dinh; chi bat trong test, tat lai cuoi test). Khong wiring tran that.
// Phan 2026-12-31: TAN_CONG so goc heSo 1 (khong x2,5), qua giam Tri
// floor(goc*100/(tri+100)) san 1, giam phang tru sau. 7 khoa thang go
// thanh day du (54), TUAN_THANH/THANH_DO giu mot phan (2).
import assert from "node:assert/strict";
import {
  SPEC_HIEU_UNG_PHE4_PHE1_G09, configureExecutorHieuUngPhe4Phe1G09,
  executorHieuUngPhe4Phe1ConfigSummaryG09,
  executorHieuUngPhe4Phe1SummaryG09, thiHanhHieuUngPhe4Phe1G09,
  tickHieuUngPhe4Phe1G09,
} from "./functions/game-engine/src/executorHieuUngPhe4Phe1G09.js";
import {
  CUM_EXECUTOR_PHE4_G09, configureExecutorPhe4G09,
  executorPhe4ConfigSummaryG09,
} from "./functions/game-engine/src/executorPhe4G09.js";
import {
  CUM_EXECUTOR_PHE4_SONG_LON_G09, configureExecutorPhe4SongLonG09,
  executorPhe4SongLonConfigSummaryG09,
} from "./functions/game-engine/src/executorPhe4SongLonG09.js";
import {
  CUM_EXECUTOR_PHE1_G09, configureExecutorPhe1G09,
  executorPhe1ConfigSummaryG09,
} from "./functions/game-engine/src/executorPhe1G09.js";
import { findPolicyPhe4 } from "./functions/game-engine/src/policyPhe4.js";
import { findPhe1 } from "./functions/game-engine/src/policyPhe1.js";
import { descriptorSummaryG09 } from
  "./functions/game-engine/src/descriptorPolicyG09.js";

let n = 0;
const ok = (m) => console.log(`ok ${++n} - ${m}`);
const NOW = 1_000_000;
const SPEC = SPEC_HIEU_UNG_PHE4_PHE1_G09;
const DAY_DU = Object.keys(SPEC).filter((k) => !SPEC[k].phanConThieu);
const MOT_PHAN = Object.keys(SPEC).filter((k) => SPEC[k].phanConThieu);

// 1. Dem tu registry/policy luc chay: spec 56/56, day du 54, mot phan 2
const s = executorHieuUngPhe4Phe1SummaryG09();
assert.deepEqual(s, {
  cumKeHoach: 56, phe4KeHoach: 49, phe1KeHoach: 7, choPhanPhe4: 1,
  spec: 56, specDayDu: 54, specMotPhan: 2, specPhe4: 49, specPhe1: 7,
  chuaSpec: 0, thiHanhMacDinh: 0,
});
assert.deepEqual([...MOT_PHAN].sort(),
  ["CT0010_THANH_DO", "CT0010_TUAN_THANH"].sort());
const GO_THANG = ["CT0010_DONG_DA", "CT0010_VOI_CHIEN", "CT0010_VAN_TE",
  "CT0010_THANH_HA_NOI", "CT0010_DOT_TAU", "CT0010_MY_LUONG",
  "CT0010_KINH_LUOC"];
for (const k of GO_THANG) assert.ok(DAY_DU.includes(k), k);
const d = descriptorSummaryG09();
assert.equal(d.tong, 200); assert.equal(d.chuaPolicy, 46);
assert.equal(d.chuaHieuUngEngine, 150); assert.equal(d.thiHanhHieuUng, 0);
ok("cum 56 (49 phe4+7 phe1, +1 cho phan VINH_LONG); spec 56/56 = 54 day du (go 7 thang so goc) + 2 mot phan TUAN_THANH/THANH_DO; tong 46/150 khong doi");

// 2. Moi so spec nam trong policy chuan (ngoai le ghi ro CHIA_XA bo 1 la
// theo text, policy chi ghi so hoi 50; conLaiLuot la thoi han).
const NGOAI_LE = { DD47_CHIA_XA: [1] };
const soTrongBuoc = (buoc) => buoc.flatMap((b) => [
  ...(typeof b.so === "number" ? [b.so] : []),
  ...(typeof b.lay === "number" ? [b.lay] : []),
  ...(typeof b.day === "number" ? [b.day] : []),
  ...(typeof b.tranThongSoaiCong === "number" ? [b.tranThongSoaiCong] : []),
  ...(b.hieuUng ? Object.values(b.hieuUng.chiSo)
    .filter((v) => typeof v === "number") : []),
  ...(b.hieuUng?.soLuong ? [b.hieuUng.soLuong] : []),
  ...(b.nhanh ? Object.values(b.nhanh).flatMap(soTrongBuoc) : []),
]);
for (const [key, spec] of Object.entries(SPEC)) {
  const soPolicy = spec.phe === 4
    ? findPolicyPhe4(key).so.map((x) => x.dich)
    : findPhe1(key).soDd47.map((x) => x.dich);
  for (const v of soTrongBuoc(spec.buoc)) {
    assert.ok(soPolicy.includes(v) || (NGOAI_LE[key] ?? []).includes(v),
      `${key}: so ${v} ngoai policy ${soPolicy}`);
  }
}
assert.ok(Object.isFrozen(SPEC) && Object.isFrozen(SPEC.DD47_GIAM_THUE.buoc));
ok("56/56 spec: moi so nam trong policy chuan (1 ngoai le CHIA_XA ghi ro), catalog dong bang");

function stateMau(key) {
  const nguoi = (id, team, hand) => ({
    id, team, alive: true, hp: 100, maxHp: 200, hand,
    soldiersTemp: 0, effects: [], equipment: { weapon: { id: `w-${id}` } },
    thongSoai: 50, mauPhanXetGanNhat: "DO", triLuc: 0,
  });
  const st = {
    players: [
      nguoi("a1", "T1", [{ id: "x1", suit: "Đỏ" }, { id: "x2" },
        { id: "x3" }]),
      nguoi("a2", "T1", [{ id: "y1", loai: "CAM_NANG" }, { id: "y2" }]),
      nguoi("e1", "T2", [{ id: "z1" }, { id: "z2" }, { id: "z3" },
        { id: "z4" }]),
    ],
    _deck: [{ id: "d1", loai: "DO" },
      ...Array.from({ length: 10 }, (_, i) => ({ id: `c${i}` }))],
    _discard: [],
  };
  const [a1, a2, e1] = st.players;
  if (key === "CT0010_LUI_BINH") a1.effects.push({
    key: "CT0010_GIU_THANG_LONG", ten: "THANH", actorId: "a1",
    chiSo: { giamSatThuongNhan: 20 }, conLaiLuot: null });
  if (key === "CT0010_TINH_DO") a1.soldiersTemp = 99;
  if (key === "CT0010_GIU_QUY_NHON" || key === "CT0010_GO_CONG") a1.hp = 50;
  if (key === "CT0010_CHINH_PHU_NGAM") e1.hp = 10;
  if (key === "CT0010_TUAN_THANH") { a1.alive = false; a1.hp = 0; }
  if (key === "DD47_VAN_XUAN") { a1.soldiersTemp = 5; e1.soldiersTemp = 9; }
  void a2;
  return st;
}
function keHoachInput(key) {
  if (SPEC[key].phe === 1) {
    const r = findPhe1(key);
    const input = {
      skillId: key, serverContext: true, now: NOW,
      actor: { id: "a1", team: "T1", alive: true, heroCode: r.heroCode },
      target: { id: "a2", team: "T1", alive: true },
    };
    if (r.prompt !== "khong") {
      input.prompt = { promptId: "pr1", nguoiChon: "a2", hetHan: NOW + 60000 };
    }
    if (r.cucTri) {
      const t = r.cucTri.truong;
      const gia = r.cucTri.chon === "xa-nhat" ? [0, 3, 2, 9]
        : r.cucTri.chon === "gan-nhat" ? [0, 1, 2, 9] : [5, 1, 3, 9];
      input.players = [
        { id: "a1", team: "T1", alive: true, [t]: gia[0] },
        { id: "a2", team: "T1", alive: true, [t]: gia[1] },
        { id: "a3", team: "T1", alive: true, [t]: gia[2] },
        { id: "e1", team: "T2", alive: true, [t]: gia[3] },
      ];
    }
    return input;
  }
  const r = findPolicyPhe4(key);
  const actor = { id: "a1", team: "T1", alive: true, heroId: r.heroId,
    kcTuActor: 0, soBinhLinh: 1, mau: 100, soBaiTrenTay: 1 };
  const players = [actor,
    { id: "a2", team: "T1", alive: true, kcTuActor: 2, soBinhLinh: 1,
      mau: 50, soBaiTrenTay: 1 },
    { id: "e1", team: "T2", alive: true, kcTuActor: 5, soBinhLinh: 99,
      mau: 10, soBaiTrenTay: 9 }];
  if (key === "CT0010_TUAN_THANH") players[2].soBinhLinh = 0; // it binh nhat
  const input = { skillId: key, serverContext: true, actor, players,
    targets: {} };
  if (CUM_EXECUTOR_PHE4_SONG_LON_G09.includes(key)) {
    input.targets = { mucTieu: "e1" };
    if (r.prompt.can) {
      input.prompt = { nguoiChon: "a1", nonce: "n1",
        hetHan: NOW + 60000, daDung: false };
      input.now = NOW;
    }
  }
  return input;
}
const LUA_CHON = {
  DD47_TIET_DO: { boLaIds: ["x1"], nhanh: "rutLa" },
  DD47_CHIA_XA: { boLaIds: ["x1"] },
  DD47_GIAM_THUE: { nguonId: "e1", dichNhanId: "a2", chuyenLaChiSo: [0] },
  CT0010_CANH_TAN: { trangBiSlot: "weapon" },
  CT0010_GIA_LONG_DE: { boLaTheoNguoi: { a2: ["y2"], e1: ["z4"] } },
  CT0010_TRUYEN_KIEU: { chiSoLay: 0 },
  CT0010_VAN_THAN: { boLaIds: ["x1", "x2"] },
  CT0010_LOAI_NGU: { boLaIds: ["x1"], thuTuDinh: [1, 0] },
  CT0010_CHINH_PHU_NGAM: { boLaMucTieuIds: ["z1"] },
  CT0010_MY_LUONG: { boLaIds: ["x1"], nhanh: "boLa",
    boLaMucTieuIds: ["z1"] },
  CT0010_DIEU_TRAN: { nhanh: "doi", doiLaActorId: "x1",
    doiLaMucTieuId: "z1" },
  CT0010_KINH_LUOC: { nhanh: "duaLa", chuyenLaChiSo: [0] },
  CT0010_DOAN_TRUONG: { boLaIds: ["x1", "x2"] },
  CT0010_THAI_DUC_DE: { boLaIds: ["x1"] },
  CT0010_CAN_VUONG: { boLaIds: ["x1"] },
  CT0010_DOT_TAU: { boLaIds: ["x1"], trangBiSlot: "weapon" },
};
const DA_MUC_TIEU = {
  CT0010_GIA_LONG_DE: ["a2", "e1"], CT0010_KIM_SON: ["a2", "e1"],
  CT0010_VAN_THAN: ["a2", "e1"], CT0010_TUAN_THANH: ["a2", "e1"],
};
function inputThiHanh(key, state = stateMau(key)) {
  const canMucTieu = JSON.stringify(SPEC[key].buoc).includes('"mucTieu"');
  return {
    skillId: key, serverContext: true, state,
    keHoachInput: keHoachInput(key), actorId: "a1",
    ...(canMucTieu ? { targetId: SPEC[key].phe === 1 ? "a2" : "e1" } : {}),
    ...(DA_MUC_TIEU[key] ? { targetIds: [...DA_MUC_TIEU[key]] } : {}),
    ...(LUA_CHON[key] ? { luaChon: structuredClone(LUA_CHON[key]) } : {}),
    boiCanh: { daKichHoatTrongVong: false, soLanKichHoat: 3,
      soNguoiGiamThue: 3, datMoiConSong: true, khoangCachNguonDich: 2 },
  };
}

// 3. Mac dinh TAT/rong: 56/56 nhuong legacy
assert.deepEqual(executorHieuUngPhe4Phe1ConfigSummaryG09(),
  { enabled: false, allowlist: [], choPhepMotPhan: false });
for (const key of Object.keys(SPEC)) {
  const input = inputThiHanh(key);
  const r = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r.quyetDinh, "NHUONG_LEGACY", key);
  assert.equal(r.state, input.state, key);
  assert.equal(r.thiHanhHieuUng, false, key);
}
ok("mac dinh TAT/rong: 56/56 nhuong legacy, state nguyen tham chieu, 0 thi hanh");

// 4. Bat 3 cong trong test: 54/54 day du thi hanh (gom 7 go thang, KHONG can choPhepMotPhan), state goc nguyen
configureExecutorPhe4G09({ enabled: true, skills: [...CUM_EXECUTOR_PHE4_G09] });
configureExecutorPhe4SongLonG09(
  { enabled: true, skills: [...CUM_EXECUTOR_PHE4_SONG_LON_G09] });
configureExecutorPhe1G09({ enabled: true, skills: [...CUM_EXECUTOR_PHE1_G09] });
configureExecutorHieuUngPhe4Phe1G09({ enabled: true, skills: Object.keys(SPEC) });
for (const key of DAY_DU) {
  const input = inputThiHanh(key);
  const truoc = JSON.stringify(input.state);
  const r = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r.quyetDinh, "DA_THI_HANH", `${key}: ${r.code}`);
  assert.equal(r.motPhan, false, key);
  assert.notEqual(r.state, input.state, key);
  assert.equal(JSON.stringify(input.state), truoc, key);
  assert.ok(r.suKien.length >= 1, key);
}
ok("bat trong test: 54/54 spec day du DA_THI_HANH tren ban sao (7 go thang khong can choPhepMotPhan), state goc nguyen ven");

// 5. Ket qua cu the op moi + mau cu
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("DD47_TO_LICH"));
  const a2 = r.state.players.find((p) => p.id === "a2");
  assert.equal(a2.effects[0].chiSo.giamSatThuongNhan, 40);
  assert.equal(tickHieuUngPhe4Phe1G09(r.state)
    .players.find((p) => p.id === "a2").effects.length, 0);
}
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("DD47_GIAM_THUE"));
  const [a1, a2, e1] = r.state.players;
  assert.equal(e1.hand.length, 3); assert.equal(a2.hand.length, 3);
  assert.equal(a2.hand.at(-1).id, "z1"); void a1;
}
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_GIA_LONG_DE"));
  const [a1, a2, e1] = r.state.players;
  assert.equal(a1.soldiersTemp, 20); // 10 x 2 nguoi co vu khi
  assert.equal(a2.hand.length, 2); assert.equal(e1.hand.length, 4);
}
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_TRUYEN_KIEU"));
  assert.equal(r.state.players[0].hand.at(-1).id, "c9");
  assert.deepEqual(r.state._deck.slice(0, 2).map((c) => c.id), ["c8", "c7"]);
}
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_CAN_VUONG"));
  const e1 = r.state.players.find((p) => p.id === "e1");
  assert.equal(e1.hand.at(-1).id, "d1"); // rut dung la Do
  const input = inputThiHanh("CT0010_CAN_VUONG");
  input.state._deck = input.state._deck.filter((c) => c.loai !== "DO");
  const r2 = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r2.quyetDinh, "DA_THI_HANH"); // "neu co": khong Do van chay
  assert.equal(r2.suKien.at(-1).so, 0);
}
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_CANH_TAN"));
  const a1 = r.state.players[0];
  assert.equal(a1.equipment.weapon, undefined);
  assert.equal(a1.hp, 140); assert.equal(a1.hand.length, 5);
}
{
  const input = inputThiHanh("CT0010_DONG_DINH_VUONG");
  input.state.players[0].soldiersTemp = 75; // tran thongSoai 50+30=80
  const r = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r.state.players[0].soldiersTemp, 80);
}
{
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_KIEN_VAN"));
  // e1 khong co Cam Nang -> khong rut; doi tay e1 co Cam Nang -> rut 1
  assert.equal(r.suKien.at(-1).so, 0);
  const input = inputThiHanh("CT0010_KIEN_VAN");
  input.state.players[2].hand.push({ id: "z9", loai: "CAM_NANG" });
  assert.equal(thiHanhHieuUngPhe4Phe1G09(input).suKien.at(-1).so, 1);
}
{
  // 7 khoa go thang, triLuc dich 0 -> sat thuong dung so goc, heSo 1.
  const hpE1 = (r) => r.state.players.find((x) => x.id === "e1").hp;
  let r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_VOI_CHIEN"));
  assert.equal(hpE1(r), 60); // 100-40
  assert.equal(r.suKien[0].soGoc, 40); assert.equal(r.suKien[0].heSo, 1);
  assert.equal(r.state.players[2].effects[0].ten, "VOI_CHIEN");
  r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_VAN_TE"));
  assert.equal(hpE1(r), 50); // 100-50, actor rut 3
  assert.equal(r.state.players[0].hand.length, 6);
  r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_THANH_HA_NOI"));
  assert.equal(hpE1(r), 20); // 100-80, khong phai 100-200 (x2,5)
  r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_DONG_DA"));
  assert.deepEqual(r.state.players[0].effects[0].chiSo, {
    tramCongTheoVoLuc: "1/4-lam-tron-xuong", tramThemKhiHaGuc: true });
  const ml = inputThiHanh("CT0010_MY_LUONG");
  ml.luaChon = { boLaIds: ["x1"], nhanh: "matMau" };
  r = thiHanhHieuUngPhe4Phe1G09(ml);
  assert.equal(hpE1(r), 70); // nhanh mat 30 so goc
  const kl = inputThiHanh("CT0010_KINH_LUOC");
  kl.luaChon = { nhanh: "matMau" };
  r = thiHanhHieuUngPhe4Phe1G09(kl);
  assert.equal(hpE1(r), 70);
  // DOT_TAU day du: bo la Do x1, huy weapon cua e1, gay 60 so goc.
  r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh("CT0010_DOT_TAU"));
  assert.equal(hpE1(r), 40);
  assert.equal(r.state.players[0].hand.some((c) => c.id === "x1"), false);
  assert.equal(r.state.players[2].equipment.weapon, undefined);
  assert.ok(r.state._discard.some((c) => c.id === "x1"));
  assert.ok(r.state._discard.some((c) => c.id === "w-e1"));
  // Dich khong trang bi: van chay (legacy), su kien huy trang bi so 0.
  const dt = inputThiHanh("CT0010_DOT_TAU");
  dt.state.players[2].equipment = {};
  delete dt.luaChon.trangBiSlot;
  r = thiHanhHieuUngPhe4Phe1G09(dt);
  assert.equal(r.quyetDinh, "DA_THI_HANH", r.code);
  assert.equal(hpE1(r), 40);
  assert.equal(r.suKien[1].so, 0);
}
{
  // Giam Tri: tri 100 -> con floor(goc*100/200)=goc/2; giam phang tru sau.
  const i1 = inputThiHanh("CT0010_THANH_HA_NOI");
  i1.state.players[2].triLuc = 100;
  let r = thiHanhHieuUngPhe4Phe1G09(i1);
  assert.equal(r.state.players[2].hp, 60); // 80 -> 40
  assert.equal(r.suKien[0].sauGiamTri, 40);
  const i2 = inputThiHanh("CT0010_VOI_CHIEN");
  i2.state.players[2].triLuc = 100;
  i2.state.players[2].giamSatThuongConLai = 5;
  r = thiHanhHieuUngPhe4Phe1G09(i2);
  assert.equal(r.state.players[2].hp, 85); // 40 ->20 sau Tri ->15 sau be 5
  assert.equal(r.suKien[0].beGiamTru, 5);
  assert.equal(r.state.players[2].giamSatThuongConLai, 0);
  // San 1: tri rat cao van vao mau it nhat 1 (khong phai Tram truc tiep).
  const i3 = inputThiHanh("CT0010_MY_LUONG");
  i3.luaChon = { boLaIds: ["x1"], nhanh: "matMau" };
  i3.state.players[2].triLuc = 100000;
  r = thiHanhHieuUngPhe4Phe1G09(i3);
  assert.equal(r.state.players[2].hp, 99);
  // LUY_TRE 30 cung thang qua Tri.
  const i4 = inputThiHanh("CT0010_LUY_TRE");
  i4.state.players[2].triLuc = 100;
  r = thiHanhHieuUngPhe4Phe1G09(i4);
  assert.equal(r.state.players[2].hp, 85); // 30 -> 15
}
ok("mau cu the: GIAM_THUE/GIA_LONG_DE/TRUYEN_KIEU/CAN_VUONG/CANH_TAN/tran Thong Soai/KIEN_VAN + 7 go thang so goc heSo1 (VOI40 VAN_TE50 THANH_HA_NOI80 DOT_TAU bo Do+huy trang bi+60 MY_LUONG/KINH_LUOC30 DONG_DA 1/4 Vo+Tram them), giam Tri tri100 con nua, be phang tru sau, san 1, LUY_TRE cung thang");

// 6. Mot phan 2 (TUAN_THANH/THANH_DO): mac dinh chan; choPhepMotPhan (test) moi chay
for (const key of MOT_PHAN) {
  const input = inputThiHanh(key);
  const r = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r.code, "SPEC_MOT_PHAN_CHUA_DUOC_PHEP", key);
  assert.equal(r.state, input.state, key);
}
configureExecutorHieuUngPhe4Phe1G09(
  { enabled: true, skills: Object.keys(SPEC), choPhepMotPhan: true });
for (const key of MOT_PHAN) {
  const r = thiHanhHieuUngPhe4Phe1G09(inputThiHanh(key));
  assert.equal(r.quyetDinh, "DA_THI_HANH", `${key}: ${r.code}`);
  assert.equal(r.motPhan, true, key);
}
configureExecutorHieuUngPhe4Phe1G09({ enabled: true, skills: Object.keys(SPEC) });
ok("2/2 mot phan TUAN_THANH/THANH_DO: chan mac dinh, chi chay choPhepMotPhan trong test");

// 7. Allowlist loc cho phan/chua policy/prototype
const cfg = configureExecutorHieuUngPhe4Phe1G09({
  enabled: true,
  skills: ["CT0010_VINH_LONG", "DD47_THAI_SU_QUYEN", "__proto__",
    "constructor", "DD47_GIAM_THUE"],
});
assert.deepEqual(cfg.allowlist, ["DD47_GIAM_THUE"]);
{
  const state = stateMau("CT0010_VINH_LONG");
  const r = thiHanhHieuUngPhe4Phe1G09({ skillId: "CT0010_VINH_LONG",
    serverContext: true, state,
    keHoachInput: { skillId: "CT0010_VINH_LONG" }, actorId: "a1" });
  assert.equal(r.quyetDinh, "NHUONG_LEGACY");
  assert.equal(r.state, state);
}
configureExecutorHieuUngPhe4Phe1G09({ enabled: true, skills: Object.keys(SPEC) });
ok("allowlist loc VINH_LONG cho phan/phe khac/prototype; GIAM_THUE nay co spec");

// 8. Mutation fail-closed + nguyen tu
const ca = [];
const them = (ten, key, sua, code) => ca.push([ten, key, sua, code]);
them("truong la/so tiem", "DD47_TO_LICH",
  (i) => { i.soClient = 999; }, "EXECUTOR_TRUONG_LA");
them("thieu serverContext", "DD47_TO_LICH",
  (i) => { i.serverContext = false; }, "THIEU_SERVER_CONTEXT_EXECUTOR");
them("muc tieu lech ke hoach", "DD47_TO_LICH",
  (i) => { i.targetId = "e1"; }, "MUC_TIEU_LECH_KE_HOACH");
them("luaChon thua", "DD47_TO_LICH",
  (i) => { i.luaChon = { nhanh: "rutLa" }; }, "LUA_CHON_TRUONG_LA_HOAC_THUA");
them("boiCanh truong la", "DD47_TO_LICH",
  (i) => { i.boiCanh.soClient = 1; }, "BOI_CANH_TRUONG_LA");
them("VAN_XUAN chua du 3 kich hoat", "DD47_VAN_XUAN",
  (i) => { i.boiCanh.soLanKichHoat = 2; }, "DIEU_KIEN_CHUA_DAT_DU_3_KICH_HOAT");
them("AN_BIEN khac mau phan xet", "DD47_AN_BIEN",
  (i) => { i.state.players[1].mauPhanXetGanNhat = "DEN"; },
  "DIEU_KIEN_CHUA_DAT_CUNG_MAU_PHAN_XET");
them("TINH_DO khong nhieu binh nhat", "CT0010_TINH_DO",
  (i) => { i.state.players[2].soldiersTemp = 100; },
  "DIEU_KIEN_CHUA_DAT_NHIEU_BINH_NHAT_BAN");
them("GIAM_THUE chuyen 2 khi chenh 2", "DD47_GIAM_THUE",
  (i) => { i.luaChon.chuyenLaChiSo = [0, 1]; }, "CHUYEN_LA_VUOT_CHENH_LECH");
them("GIAM_THUE khoang cach 3", "DD47_GIAM_THUE",
  (i) => { i.boiCanh.khoangCachNguonDich = 3; },
  "DIEU_KIEN_CHUA_DAT_CHENH_LECH_BAI_GIAM_THUE");
them("bo la id khong co", "CT0010_DOAN_TRUONG",
  (i) => { i.luaChon.boLaIds = ["x1", "khong-co"]; }, "BO_LA_HONG");
them("nhanh sai", "DD47_TIET_DO",
  (i) => { i.luaChon.nhanh = "tuChon"; }, "NHANH_LUA_CHON_HONG");
them("da muc tieu trung id", "CT0010_VAN_THAN",
  (i) => { i.targetIds = ["a2", "a2"]; }, "DA_MUC_TIEU_HONG");
them("KIM_SON vuot toi da 3", "CT0010_KIM_SON",
  (i) => { i.targetIds = ["a1", "a2", "e1", "a2"]; }, "DA_MUC_TIEU_HONG");
them("GIA_LONG_DE nguoi khong vu khi", "CT0010_GIA_LONG_DE",
  (i) => { i.state.players[1].equipment = {}; },
  "DIEU_KIEN_CHUA_DAT_MOI_MUC_TIEU_CO_VU_KHI");
them("CANH_TAN slot trang bi rong", "CT0010_CANH_TAN",
  (i) => { i.luaChon.trangBiSlot = "armor"; }, "BO_TRANG_BI_HONG");
them("LOAI_NGU thu tu dinh hong", "CT0010_LOAI_NGU",
  (i) => { i.luaChon.thuTuDinh = [0, 0]; }, "THU_TU_DINH_HONG");
them("da kich hoat trong vong", "CT0010_KIEN_VAN",
  (i) => { i.boiCanh.daKichHoatTrongVong = true; },
  "DIEU_KIEN_CHUA_DAT_CHUA_KICH_HOAT_VONG");
them("LUY_TRE ke Tram dong minh", "CT0010_LUY_TRE",
  (i) => { i.targetId = "a2"; }, "SAI_PHIA_KE_TRAM");
them("state trung id", "CT0010_NGAT_NGUONG",
  (i) => { i.state.players.push({ ...i.state.players[0] }); },
  "STATE_TRUNG_ID");
them("thieu triLuc dich", "CT0010_VOI_CHIEN",
  (i) => { delete i.state.players[2].triLuc; }, "THIEU_TRI_LUC");
them("triLuc am", "CT0010_THANH_HA_NOI",
  (i) => { i.state.players[2].triLuc = -5; }, "THIEU_TRI_LUC");
them("be giam phang rac", "CT0010_VAN_TE",
  (i) => { i.state.players[2].giamSatThuongConLai = -1; }, "BE_GIAM_HONG");
them("DOT_TAU bo la khong Do", "CT0010_DOT_TAU",
  (i) => { i.luaChon.boLaIds = ["x2"]; }, "BO_LA_KHONG_PHAI_DO");
them("DOT_TAU bo la Cam khong tinh Do", "CT0010_DOT_TAU",
  (i) => { i.state.players[0].hand[0].suit = "Cam"; },
  "BO_LA_KHONG_PHAI_DO");
them("DOT_TAU dich co trang bi ma thieu slot", "CT0010_DOT_TAU",
  (i) => { delete i.luaChon.trangBiSlot; }, "BO_TRANG_BI_HONG");
for (const [ten, key, sua, code] of ca) {
  const input = inputThiHanh(key);
  sua(input);
  const truoc = JSON.stringify(input.state);
  const r = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r.quyetDinh, "CHAN_FAIL_CLOSED", ten);
  assert.equal(r.code, code, `${ten}: ${r.code} != ${code}`);
  assert.equal(r.state, input.state, ten);
  assert.equal(JSON.stringify(input.state), truoc, ten);
}
ok(`mutation ${ca.length} ca chan dung ma, nguyen tu, state goc nguyen ven`);

// 9. Cong ke hoach kho tat -> chan
configureExecutorPhe1G09({ enabled: false, skills: [] });
{
  const input = inputThiHanh("DD47_TO_LICH");
  const r = thiHanhHieuUngPhe4Phe1G09(input);
  assert.equal(r.code, "CONG_KE_HOACH_KHO_CHUA_BAT");
  assert.equal(r.state, input.state);
}
ok("cong ke hoach kho phe1 tat: executor chan, khong tu lap ke hoach thay");

// 10. Tra moi cong ve TAT/rong
configureExecutorHieuUngPhe4Phe1G09({ enabled: false, skills: [] });
configureExecutorPhe4G09({ enabled: false, skills: [] });
configureExecutorPhe4SongLonG09({ enabled: false, skills: [] });
configureExecutorPhe1G09({ enabled: false, skills: [] });
assert.deepEqual(executorHieuUngPhe4Phe1ConfigSummaryG09(),
  { enabled: false, allowlist: [], choPhepMotPhan: false });
assert.deepEqual(executorPhe4ConfigSummaryG09(),
  { enabled: false, allowlist: [] });
assert.deepEqual(executorPhe4SongLonConfigSummaryG09(),
  { enabled: false, allowlist: [] });
assert.deepEqual(executorPhe1ConfigSummaryG09(),
  { enabled: false, allowlist: [] });
ok("cuoi test: executor hieu ung + 3 cong ke hoach kho deu TAT/allowlist rong");

console.log(`PASS ${n} nhom - executor hieu ung phe4+phe1 G09 lan04 tang-toc24`);
