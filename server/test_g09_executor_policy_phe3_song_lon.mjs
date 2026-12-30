// Test G09 lan13: executor/policy song lon phe3 (staging, co tat,
// allowlist rong). Chay: node test_g09_executor_policy_phe3_song_lon.mjs
import assert from "node:assert/strict";
import {
  BANG_SONG_LON_PHE3_G09, KHOA_SAN_SANG_PHE3_G09, tongKetSongLonPhe3G09,
  configureSongLonPhe3G09, songLonPhe3ConfigSummaryG09, keHoachSongLonPhe3G09,
} from "./functions/game-engine/src/executorPolicyPhe3SongLonG09.js";
import { findPhe3Policy } from "./functions/game-engine/src/handlerPhe3.js";

let nhom = 0;
const ok = (ten) => { nhom += 1; console.log(`PASS ${nhom}. ${ten}`); };

// 1. Bang song lon du 50 ky nang / 25 tuong / slot3=0, phan loai khop tong ket
const tk = tongKetSongLonPhe3G09();
assert.equal(tk.tuong, 25); assert.equal(tk.kyNang, 50);
assert.equal(tk.khoaDuyNhat, 50); assert.equal(tk.slot1, 25);
assert.equal(tk.slot2, 25); assert.equal(tk.slot3, 0);
assert.equal(tk.sanSangKeHoachKho + tk.chanFailClosed, 50);
assert.equal(tk.thiHanhHieuUng, 0);
assert.ok(Object.isFrozen(BANG_SONG_LON_PHE3_G09));
for (const r of BANG_SONG_LON_PHE3_G09) {
  assert.equal(r.trangThai === "SAN_SANG_KE_HOACH_KHO", r.chan.length === 0, r.key);
}
console.log("tongKet:", JSON.stringify(tk));
ok("bang 50/25/slot3=0, phan loai nhat quan");

// 2. Mac dinh co TAT + allowlist RONG: moi khoa nhuong legacy
assert.deepEqual(songLonPhe3ConfigSummaryG09(), { enabled: false, allowlist: [] });
for (const r of BANG_SONG_LON_PHE3_G09) {
  const kq = keHoachSongLonPhe3G09({ skillId: r.key, serverContext: true });
  assert.equal(kq.quyetDinh, "NHUONG_LEGACY", r.key);
  assert.equal(kq.thiHanhHieuUng, false); assert.equal(kq.dotBien, false);
}
ok("co tat allowlist rong: 50/50 nhuong legacy");

// 3. Configure: khoa chan/la/ngoai phe3 khong vao allowlist du co truyen
const khoaChan = BANG_SONG_LON_PHE3_G09.filter((r) => r.chan.length).map((r) => r.key);
const cfg = configureSongLonPhe3G09({
  enabled: true,
  skills: [...KHOA_SAN_SANG_PHE3_G09, ...khoaChan, "KHOA_LA", "DD47_KHONG_CO"],
});
assert.deepEqual(cfg.allowlist, [...KHOA_SAN_SANG_PHE3_G09].sort());
for (const key of khoaChan) {
  assert.equal(keHoachSongLonPhe3G09({ skillId: key, serverContext: true }).quyetDinh,
    "NHUONG_LEGACY", key);
}
ok(`allowlist chi nhan ${cfg.allowlist.length} khoa san sang, ${khoaChan.length} khoa chan bi loai`);

// 4. Ke hoach kho dat: dich (DD47_THAI_SU_QUYEN) + ban-than (CT0010_TRUC_LAM_THIEN)
const actor49 = { id: "A", team: 1, heroCode: "HERO_49", alive: true,
  hp: 100, maxHp: 100, handCount: 3, stats: { tri: 10 } };
const dich = { id: "B", team: 2, alive: true, handCount: 3 };
const truoc = JSON.stringify({ actor49, dich });
const k1 = keHoachSongLonPhe3G09({
  skillId: "DD47_THAI_SU_QUYEN", serverContext: true, actor: actor49,
  targets: { "nguoi-bi-ep-bo-la": dich },
  context: { trigger: "khi_lat_phan_xet", soLanDaDungTrongKy: 0, laPhanXetDaLat: true },
});
assert.equal(k1.quyetDinh, "KE_HOACH_KHO", JSON.stringify(k1));
assert.equal(k1.thiHanhHieuUng, false); assert.equal(k1.dotBien, false);
assert.ok(Object.isFrozen(k1) && Object.isFrozen(k1.plan));
assert.equal(JSON.stringify({ actor49, dich }), truoc, "input khong bi dot bien");

const actor52 = { id: "A", team: 1, heroCode: "HERO_52", alive: true,
  hp: 50, maxHp: 100, handCount: 3, stats: { tri: 12 } };
const k2 = keHoachSongLonPhe3G09({
  skillId: "CT0010_TRUC_LAM_THIEN", serverContext: true, actor: actor52,
  targets: { "ban-than": actor52 },
  context: { trigger: "khi_bi_tram", khongDo: true, satThuongTram: 30 },
});
assert.equal(k2.quyetDinh, "KE_HOACH_KHO", JSON.stringify(k2));
ok("ke hoach kho dat ca dich lan ban-than, khong dot bien input");

// 5. Chon phia (DD47_DAP_TRIEU_NGUYEN): thieu prompt/phia -> chan; du -> dat
const pChon = findPhe3Policy("DD47_DAP_TRIEU_NGUYEN");
const actor69 = { id: "A", team: 1, heroCode: pChon.heroCode, alive: true,
  hp: 100, maxHp: 100, handCount: 3, stats: { tri: 10 } };
const baseChon = {
  skillId: "DD47_DAP_TRIEU_NGUYEN", serverContext: true, actor: actor69,
  targets: { "nguoi-dau": dich },
  context: { trigger: "khi_lat_phan_xet", soLanDaDungTrongKy: 0, laPhanXetDaLat: true },
  now: 1000,
};
assert.equal(keHoachSongLonPhe3G09(baseChon).code, "CHO_NGUOI_CHOI_CHON");
const kChon = keHoachSongLonPhe3G09({ ...baseChon, options: {
  prompt: { promptId: "p1", nguoiChon: "A", hetHan: 2000 }, phiaChon: "dich",
} });
assert.equal(kChon.quyetDinh, "KE_HOACH_KHO", JSON.stringify(kChon));
ok("chon phia: thieu prompt chan fail-closed, du prompt+phia dat ke hoach kho");

// 6. Mutation / tiem client: truong la, thieu serverContext, tat thang H13,
//    so client tiem trong context, descriptor gia -> chan co ma
const base = {
  skillId: "DD47_THAI_SU_QUYEN", serverContext: true, actor: actor49,
  targets: { "nguoi-bi-ep-bo-la": dich },
  context: { trigger: "khi_lat_phan_xet", soLanDaDungTrongKy: 0, laPhanXetDaLat: true },
};
assert.equal(keHoachSongLonPhe3G09({ ...base, soTien: 999 }).code, "EXECUTOR_TRUONG_LA");
assert.equal(keHoachSongLonPhe3G09({ ...base, serverContext: false }).code,
  "THIEU_SERVER_CONTEXT_EXECUTOR");
assert.equal(keHoachSongLonPhe3G09({ ...base,
  options: { yeuCauThangDaChot: false } }).code, "OPTIONS_TRUONG_LA");
assert.equal(keHoachSongLonPhe3G09({ ...base,
  context: { ...base.context, satThuong: 9999 } }).code, "CONTEXT_TRUONG_LA");
assert.equal(keHoachSongLonPhe3G09({ ...base,
  descriptor: { key: "DD47_THAI_SU_QUYEN", policySanSang: true } }).quyetDinh,
  "CHAN_FAIL_CLOSED");
assert.equal(keHoachSongLonPhe3G09({ ...base,
  targets: { "nguoi-bi-ep-bo-la": { ...dich, team: 1 } } }).code, "SAI_PHIA_MUC_TIEU");
ok("mutation/tiem client 6 ca chan dung ma, khong thi hanh");

// 7. Tat co tra lai mac dinh an toan
configureSongLonPhe3G09({ enabled: false, skills: [] });
assert.deepEqual(songLonPhe3ConfigSummaryG09(), { enabled: false, allowlist: [] });
assert.equal(keHoachSongLonPhe3G09(base).quyetDinh, "NHUONG_LEGACY");
ok("cuoi test co tat + allowlist rong");

console.log(`\nTONG: PASS ${nhom} nhom — san sang ${tk.sanSangKeHoachKho}/50, `
  + `chan ${tk.chanFailClosed}/50 ${JSON.stringify(tk.chanTheoMa)}, thi hanh 0`);
