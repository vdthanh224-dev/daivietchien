// Sử Ký thẻ #23: chronicle_view/claim roster100, bác cũ, hồi tố, claim đôi.
// Chạy: node server/test_su_ky_chronicle_claim.mjs
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { CHRONICLE_CHAPTERS, normalizeChronicle, normalizeChronicleClaims,
  chronicleView, chronicleClaim, chronicleAction } from "./chronicle_store.js";

const now = 1800000000000;
let pass = 0; const ok = (c, m) => { assert.ok(c, m); pass++; };
// Chương 13/12, đủ 100, Can Dai chua mo 25.
assert.deepEqual(CHRONICLE_CHAPTERS.map(c => c.heroes.length), [13,12,13,12,13,12,13,12]); pass++;
const ch1 = CHRONICLE_CHAPTERS[0].heroes.map(e => e.heroId);
const ch5 = CHRONICLE_CHAPTERS[4].heroes.map(e => e.heroId);
ok(ch1.includes(101) && ch1.every(id => id > 0), "chuong1 ID 101+");
// Ngoài pool không tính: ID 2,5,... kiểm một ID ngoài pool thật.
import { HERO_POOL_100 } from "./hero_pool_100.js";
const poolIds = new Set(HERO_POOL_100.map(e => e.heroId));
const outside = Array.from({length:148},(_,i)=>i+1).find(id => !poolIds.has(id));
let m = { ownedHeroes: [outside, 999, "x", true], silver: 0, tickets: 0, pendingShards: 0 };
let v = chronicleView(m, { now });
ok(v.chronicle.ownedTotal === 0 && v.chronicle.claimableCount === 0, "ngoai pool 0 tien do");
ok(v.chronicle.chapters[6].unopened === 0 && v.chronicle.chapters[7].unopened === 0, "Can Dai mo playable (48-52)");
const allH = v.chronicle.chapters.flatMap(c => c.heroes);
ok(allH.find(h => h.heroId === 111).playable === true && allH.find(h => h.heroId === 148).playable === true, "111/148 playable");
ok(allH.find(h => h.heroId === 101).playable === true, "101 kha dung playable");
ok(allH.filter(h => h.playable).length === 100, "playable dung 100 kha dung Goc");
const vAdmin = chronicleView({ ownedHeroes: [] }, { now, isAdmin: true });
ok(vAdmin.chronicle.chapters.flatMap(c => c.heroes).find(h => h.heroId === 148).playable === true, "admin playable nhu nguoi thuong");
// Đồng chương1: 6 sở hữu -> 1000 Bạc + 1 Vé, claim lại duplicate không cấp đôi.
m = { ownedHeroes: ch1.slice(0, 6), silver: 10, tickets: 0, pendingShards: 0 };
let r = chronicleClaim(m, { chapter: 1, tier: "bronze", requestId: "chronicle-v2-u-1-bronze" }, { now });
ok(!r.duplicate && r.granted.silver === 1000 && r.granted.heroTickets === 1 && m.silver === 1010 && m.tickets === 1, "dong cap dung");
r = chronicleClaim(m, { chapter: 1, tier: "bronze", requestId: "chronicle-v2-u-1-bronze" }, { now: now + 1 });
ok(r.duplicate && !Object.keys(r.granted).length && m.silver === 1010, "claim lai duplicate");
r = chronicleClaim(m, { chapter: "01", tier: "Đồng", requestId: "khac" }, { now: now + 2 });
ok(r.duplicate && m.tickets === 1, "alias chuong/tier duplicate");
assert.throws(() => chronicleClaim(m, { chapter: 1, tier: "silver", requestId: "chronicle-v2-u-1-bronze" }, { now }),
  /mốc khác/); pass++;
// Chưa đạt Bạc (thiếu sở hữu/tinh thông) bị chặn, không ghi biên lai.
assert.throws(() => chronicleClaim(m, { chapter: 1, tier: "silver" }, { now }), /Chưa đạt/); pass++;
ok(!m.chronicleClaims["1:silver"], "chua dat khong bien lai");
// Bạc: 10 sở hữu + 3 tinh thông (Lv2) -> 2000 Bạc; mốc cao không bắt tuần tự chương khác.
m = { ownedHeroes: ch5.slice(0, 10), heroLevels: Object.fromEntries(ch5.slice(0,3).map(id=>[id,2])),
  silver: 0, tickets: 0, pendingShards: 0 };
r = chronicleClaim(m, { chapter: 5, tier: "silver" }, { now });
ok(r.granted.silver === 2000 && m.silver === 2000, "bac 2000");
// Tinh thông qua Công Huân bậc>=5 (550 trận = matches2 1100).
m = { ownedHeroes: ch5.slice(0, 10), silver: 0, tickets: 0, pendingShards: 0 };
const mh = Object.fromEntries(ch5.slice(0,3).map(id=>[id,{matches2:1100}]));
r = chronicleClaim(m, { chapter: 5, tier: "silver" }, { now, masteryHeroes: mh });
ok(r.granted.silver === 2000, "tinh thong Cong Huan bac5");
// Vàng chương5: đủ 13 + 7 tinh thông -> 5 mảnh pending inPool100.
m = { ownedHeroes: ch5, heroLevels: Object.fromEntries(ch5.slice(0,7).map(id=>[id,2])),
  silver: 0, tickets: 0, pendingShards: 3 };
r = chronicleClaim(m, { chapter: 5, tier: "gold" }, { now });
ok(r.granted.pendingShards === 5 && r.granted.shardScope === "inPool100" && m.pendingShards === 8
  && m.chronicleGold[5] === now, "vang 5 manh inPool");
// Hồi tố chronicleGold cũ alias/mảng: duplicate, không cấp lại dù chưa đủ điều kiện mới.
for (const legacy of [{ "01": now - 1000 }, [null, now - 1000], { "1.0": now - 500, "01": now - 1000 }]) {
  m = { ownedHeroes: [], silver: 0, tickets: 0, pendingShards: 0, chronicleGold: legacy };
  r = chronicleClaim(m, { chapter: 1, tier: "gold" }, { now });
  ok(r.duplicate && m.pendingShards === 0 && m.chronicleClaims["1:gold"] === now - 1000, "hoi to gold cu duplicate moc som nhat");
}
// Timestamp rác/tương lai xa không khóa claim; view ghi sổ sạch.
m = { ownedHeroes: ch1, heroLevels: Object.fromEntries(ch1.slice(0,7).map(id=>[id,2])),
  silver: 0, tickets: 0, pendingShards: 0,
  chronicleGold: { 1: now + 10*365*86400000, 9: now, x: "y" },
  chronicleProgress: { "01": "silver", 1: "gold", 9: "gold" },
  chronicleClaims: { "01:gold": "rac", "2:bac": now - 5 } };
v = chronicleView(m, { now });
ok(!m.chronicleGold[1] && !m.chronicleGold[9] && m.chronicleProgress[1] === "gold"
  && m.chronicleClaims["2:silver"] === now - 5, "view so sach alias/rac");
r = chronicleClaim(m, { chapter: 1, tier: "gold" }, { now });
ok(!r.duplicate && m.pendingShards === 5, "tuong lai xa khong khoa claim");
// normalize claims mảng object + alias tier Việt.
assert.deepEqual(normalizeChronicleClaims([null, { "Vàng": 700, silver: 600 }], now),
  { "1:gold": 700, "1:silver": 600 }); pass++;
// Legacy local Đồng/Bạc chặn nhận đôi qua view.
m = { ownedHeroes: ch1.slice(0,6), silver: 0, tickets: 0, pendingShards: 0 };
const db1 = fakeDb({ u1: m });
v = await chronicleAction(db1, { $id: "u1" },
  { action: "chronicle_view", legacyLocalClaims: { "01": ["Đồng"] } }, { now });
ok(v.chronicle.chapters[0].tiers.bronze.claimed, "legacy local ghi bien lai");
r = await chronicleAction(db1, { $id: "u1" }, { action: "chronicle_claim", chapter: 1, tier: "bronze" }, { now });
ok(r.duplicate && db1.store.u1.silver === 0, "legacy local khong nhan doi");
// Sổ bẩn từ chối, không đặt về 0.
m = { ownedHeroes: ch1.slice(0,6), silver: 1.5, tickets: 0, pendingShards: 0 };
assert.throws(() => chronicleClaim(m, { chapter: 1, tier: "bronze" }, { now }),
  e => e.code === "wallet_dirty" && m.silver === 1.5); pass++;
// Admin đủ tướng pool nhưng vẫn phải tinh thông mới Vàng.
m = { ownedHeroes: [], silver: 0, tickets: 0, pendingShards: 0 };
v = chronicleView(m, { now, isAdmin: true });
ok(v.chronicle.chapters[0].owned === 13 && !v.chronicle.chapters[0].tiers.gold.achieved
  && v.chronicle.chapters[0].tiers.bronze.claimable, "admin du tuong van can tinh thong");
// Claim đôi đồng thời qua transaction: chỉ một granted.
function fakeDb(members) {
  const store = { ...members }; let chain = Promise.resolve();
  return { store, transaction(fn) {
    const run = chain.then(async () => {
      const tx = { get: async (c, id) => structuredClone(store[id] ?? null),
        put: async (c, id, val) => { store[id] = structuredClone(val); } };
      return fn(tx);
    });
    chain = run.catch(() => {});
    return run;
  } };
}
const db2 = fakeDb({ u2: { ownedHeroes: ch1.slice(0,6), silver: 0, tickets: 0, pendingShards: 0 } });
const [a, b] = await Promise.all([
  chronicleAction(db2, { $id: "u2" }, { action: "chronicle_claim", chapter: 1, tier: "bronze", requestId: "r1" }, { now }),
  chronicleAction(db2, { $id: "u2" }, { action: "chronicle_claim", chapter: 1, tier: "bronze", requestId: "r2" }, { now }),
]);
ok([a, b].filter(x => !x.duplicate).length === 1 && db2.store.u2.silver === 1000
  && db2.store.u2.tickets === 1, "claim doi dong thoi mot lan");
// Mastery doc thật qua chronicleAction (mh_ hash như mastery_store).
const uid = "u3";
const mhId = "mh_" + createHash("sha256").update("mastery|" + uid).digest("hex").slice(0, 24);
const db3 = fakeDb({ [uid]: { ownedHeroes: ch5.slice(0,10), silver: 0, tickets: 0, pendingShards: 0 },
  [mhId]: { heroes: mh } });
r = await chronicleAction(db3, { $id: uid }, { action: "chronicle_claim", chapter: 5, tier: "silver" }, { now });
ok(r.granted.silver === 2000 && r.chronicle.chapters[4].tiers.silver.claimed, "action doc so Cong Huan");
// progress_record tương thích trả view, không tự cấp.
r = await chronicleAction(db3, { $id: uid }, { action: "chronicle_progress_record", chapter: 5 }, { now });
ok(r.ok && r.chronicleProgress[5] === "silver", "progress_record view mot chuan");
console.log(`PASS su ky chronicle claim: ${pass} checks`);
