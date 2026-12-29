import assert from "node:assert/strict";
import { ONLINE_REWARDS, onlineDayKey, onlineRewardAction } from "./online_reward_store.js";

// Bảng kinh tế đã chốt: không được lệch client.
assert.deepEqual(ONLINE_REWARDS.map((r) => r.minutes), [1, 5, 10, 15, 60, 90, 120, 180]);
assert.deepEqual(ONLINE_REWARDS.map((r) => r.silver), [25, 20, 30, 38, 62, 75, 100, 125]);
assert.equal(ONLINE_REWARDS.reduce((sum, r) => sum + r.silver, 0), 475);
assert.equal(ONLINE_REWARDS.reduce((sum, r) => sum + r.gold, 0), 10);
assert.equal(ONLINE_REWARDS.reduce((sum, r) => sum + r.tickets, 0), 1);

// Kho giả lập transaction tuần tự như Appwrite transaction thật.
function fakeDb() {
  const rows = new Map();
  let queue = Promise.resolve();
  return {
    rows,
    transaction(work) {
      const run = queue.then(async () => {
        const tx = {
          get: async (collection, id) => {
            const value = rows.get(collection + "/" + id);
            return value ? structuredClone(value) : null;
          },
          put: async (collection, id, value) => { rows.set(collection + "/" + id, structuredClone(value)); },
          remove: async (collection, id) => { rows.delete(collection + "/" + id); },
        };
        return work(tx);
      });
      queue = run.catch(() => {});
      return run;
    },
  };
}

const db = fakeDb();
const user = { $id: "user-1", name: "Kiểm thử", prefs: {} };
// 2026-12-26 08:00 giờ Việt Nam = 01:00 UTC.
let now = Date.UTC(2026, 11, 26, 1, 0, 0);
assert.equal(onlineDayKey(now), "2026-12-26");
assert.equal(onlineDayKey(Date.UTC(2026, 11, 26, 16, 59, 59)), "2026-12-26");
assert.equal(onlineDayKey(Date.UTC(2026, 11, 26, 17, 0, 0)), "2026-12-27");

// Mở lần đầu: chưa tích giây, chưa nhận mốc nào; giả ngày/giây client bị bỏ qua.
let view = await onlineRewardAction(db, user, { activeSession:true, action: "online_view", day: "2030-01-01", seconds: 99999, claimed: [] }, now);
assert.equal(view.online.day, "2026-12-26");
assert.equal(view.online.seconds, 0);
assert.deepEqual(view.online.claimed, []);

// Chưa đủ 1 phút thì claim bị chặn, không cộng ví.
let claim = await onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 1 }, now + 30000);
assert.equal(claim.success, false);
assert.equal(claim.wallet.silver, 0);

// Heartbeat đều 30s: đủ 60s thì nhận lần 1 đạt đúng 25 Bạc.
now += 60000;
claim = await onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 1, requestId: "req-1" }, now);
assert.equal(claim.success, true);
assert.deepEqual(claim.granted, { silver: 25, gold: 0, tickets: 0 });
assert.equal(claim.wallet.silver, 25);
assert.deepEqual(claim.online.claimed, [1]);

// Nhận lại cùng mốc (gửi lại request, giả ngày client khác) bị chặn idempotent.
for (const extra of [{}, { day: "2026-12-27" }, { day: "1999-01-01", seconds: 10800 }]) {
  const again = await onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 1, requestId: "req-1", ...extra }, now + 1000);
  assert.equal(again.success, false);
  assert.equal(again.alreadyClaimed, true);
  assert.equal(again.wallet.silver, 25, "không cộng đôi khi gửi lại");
}

// Gửi đôi đồng thời mốc 5 phút khi đã đủ giờ: chỉ một lần cộng.
for (let i = 0; i < 8; i++) {
  now += 30000;
  await onlineRewardAction(db, user, { activeSession:true, action: "online_view" }, now);
}
// now = +5 phút so với mốc đầu; giây tích = 300.
const [first, second] = await Promise.all([
  onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 5 }, now),
  onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 5 }, now),
]);
assert.equal([first, second].filter((r) => r.success).length, 1, "gửi đôi chỉ một lần thành công");
assert.equal(Math.max(first.wallet.silver, second.wallet.silver), 45);
view = await onlineRewardAction(db, user, { activeSession:true, action: "online_view" }, now);
assert.equal(view.wallet.silver, 45, "mất phản hồi claim vẫn lấy lại ví cộng dồn đúng một lần");

// Khoảng hở heartbeat quá dài (tắt app/mất mạng) không tích giây.
now += 10 * 60000;
view = await onlineRewardAction(db, user, { activeSession:true, action: "online_view" }, now);
assert.equal(view.online.seconds, 390, "hở 10 phút chỉ tính tối đa 90 giây");

// Qua ngày mới phía máy chủ: trục reset, nhận lại được mốc 1 phút sau khi tích đủ.
now = Date.UTC(2026, 11, 26, 17, 0, 0); // 2026-12-27 00:00 VN
view = await onlineRewardAction(db, user, { activeSession:true, action: "online_view" }, now);
assert.equal(view.online.day, "2026-12-27");
assert.equal(view.online.seconds, 0);
assert.deepEqual(view.online.claimed, []);
now += 30000;
await onlineRewardAction(db, user, { activeSession:true, action: "online_view" }, now);
now += 30000;
claim = await onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 1 }, now);
assert.equal(claim.success, true, "qua ngày server mới nhận lại được");
assert.equal(claim.wallet.silver, 65);

// Chuyển đổi dữ liệu hôm nay: prefs đã nhận 1+5 phút -> khóa hai mốc đó,
// KHÔNG seed giây từ prefs (client tự ghi, giả được), không cộng lại thưởng cũ.
const legacy = {
  $id: "user-legacy", name: "Cũ",
  prefs: { onlineRewardDate: "2026-12-27", onlineSecondsToday: 400, onlineClaimedMinutes: JSON.stringify([1, 5]) },
};
view = await onlineRewardAction(db, legacy, { activeSession:true, action: "online_view" }, now);
assert.equal(view.online.seconds, 0, "không seed giây từ prefs");
assert.deepEqual(view.online.claimed, [1, 5]);
assert.equal(view.wallet.silver, 0, "thưởng cũ đã cộng ở client không cộng lại vào ví server");
claim = await onlineRewardAction(db, legacy, { activeSession:true, action: "online_claim", minutes: 5 }, now);
assert.equal(claim.alreadyClaimed, true);
assert.equal(claim.wallet.silver, 0);
// Prefs bị sửa sau chuyển đổi không còn tác dụng.
legacy.prefs.onlineClaimedMinutes = JSON.stringify([]);
legacy.prefs.onlineSecondsToday = 10800;
view = await onlineRewardAction(db, legacy, { activeSession:true, action: "online_view" }, now);
assert.deepEqual(view.online.claimed, [1, 5]);
assert.equal(view.online.seconds, 0, "không seed giây từ prefs");

// Prefs ngày cũ bị bỏ qua khi chuyển đổi.
const stale = { $id: "user-stale", name: "Stale", prefs: { onlineRewardDate: "2026-12-26", onlineSecondsToday: 10800, onlineClaimedMinutes: [1, 5, 10] } };
view = await onlineRewardAction(db, stale, { activeSession:true, action: "online_view" }, now);
assert.equal(view.online.seconds, 0);
assert.deepEqual(view.online.claimed, []);

// Mốc không hợp lệ bị từ chối.
await assert.rejects(() => onlineRewardAction(db, user, { activeSession:true, action: "online_claim", minutes: 2 }, now), /không hợp lệ/);
await assert.rejects(() => onlineRewardAction(db, user, { activeSession:true, action: "online_hack" }, now), /không hợp lệ/);

// Tài khoản mới giả prefs 10800 giây: không claim được mốc nào chưa online thật.
const faker = { $id: "user-faker", name: "Giả", prefs: { onlineRewardDate: "2026-12-27", onlineSecondsToday: 10800, onlineClaimedMinutes: "[]" } };
view = await onlineRewardAction(db, faker, { activeSession:true, action: "online_view" }, now);
assert.equal(view.online.seconds, 0);
for (const minutes of [1, 5, 10, 15, 60, 90, 120, 180]) {
  claim = await onlineRewardAction(db, faker, { activeSession:true, action: "online_claim", minutes }, now);
  assert.equal(claim.success, false, "prefs giả không claim được mốc " + minutes);
}
assert.equal(claim.wallet.silver, 0);
assert.equal(claim.wallet.gold, 0);
assert.equal(claim.wallet.tickets, 0);

// Restart giữa chừng: giây đã ghi kho nhịp 60s không mất.
const { _clearOnlineRamForTest } = await import("./online_reward_store.js");
const restartUser = { $id: "user-restart", name: "Restart", prefs: {} };
let rv = await onlineRewardAction(db, restartUser, { activeSession:true, action: "online_view" }, now);
rv = await onlineRewardAction(db, restartUser, { activeSession:true, action: "online_view" }, now + 30000);
rv = await onlineRewardAction(db, restartUser, { activeSession:true, action: "online_view" }, now + 60000);
assert.equal(rv.online.seconds, 60);
_clearOnlineRamForTest(); // mô phỏng restart/deploy
rv = await onlineRewardAction(db, restartUser, { activeSession:true, action: "online_view" }, now + 90000);
assert.equal(rv.online.seconds, 90, "restart không mất giây đã ghi kho");
const rc = await onlineRewardAction(db, restartUser, { activeSession:true, action: "online_claim", minutes: 1 }, now + 90000);
assert.equal(rc.success, true); assert.equal(rc.granted.silver, 20);
console.log("PASS: online rewards server day/heartbeat/claim/idempotent/double-send/gap/next-day/migration");
// Thẻ39: ping không phiên không tích, trần60 không Vé, claim_all, dưới18 đủ60
{
  const { ONLINE_REWARDS_39, onlineRewardAction:act, _clearOnlineRamForTest } = await import("./online_reward_store.js");
  if(ONLINE_REWARDS_39.at(-1).minutes!==60||ONLINE_REWARDS_39.some(r=>r.tickets)) throw new Error("bảng39 sai");
  const total=ONLINE_REWARDS_39.reduce((a,r)=>a+r.silver,0); if(total!==220) throw new Error("tổng "+total);
  _clearOnlineRamForTest();
  const rows=new Map(); const db={get:async(c,id)=>rows.get(c+"/"+id),put:async(c,id,v)=>rows.set(c+"/"+id,v),transaction:async f=>f({get:async(c,id)=>rows.get(c+"/"+id),put:async(c,id,v)=>rows.set(c+"/"+id,v)})};
  const t0=Date.parse("2026-12-30T03:00:00Z");
  await act(db,{$id:"ping"},{action:"online_view"},t0);
  const v=await act(db,{$id:"ping"},{action:"online_view"},t0+85000);
  if(v.online.seconds!==0) throw new Error("ping script tích giây");
  console.log("PASS the39 ping-khong-phien/tran60/khong-Ve tong220");
}
