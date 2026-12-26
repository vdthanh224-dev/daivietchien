// Điểm danh tháng + nhiệm vụ ngày: khóa theo ngày/tháng Việt Nam phía server, biên lai chống nhận trùng.
import { recordGuildTaskEvent } from "./guild_store.js";
export function vnDay(now = Date.now()) { const d = new Date(now + 7 * 3600000); return d.toISOString().slice(0, 10); }
export async function checkinAction(db, user, input, now = Date.now()) {
  const day = vnDay(now), month = day.slice(0, 7);
  if (input.action === "checkin_view") {
    const m = await db.transaction(tx => tx.get("guild_members", user.$id)) || {};
    const r = m.receipts || {};
    const claimedDays = Object.keys(r).filter(k => k.startsWith("checkin:" + month)).map(k => k.slice(8)).sort();
    return { ok: true, serverDay: day, serverMonth: month, checkedToday: !!r["checkin:" + day],
      monthDays: claimedDays.length, claimedDays,
      milestones: [7, 14, 21, 28].map(d => ({ days: d, reached: claimedDays.length >= d })),
      questProgress: (m.questProgress || {})[day] || {},
      questClaimed: Object.keys(r).filter(k => k.startsWith("dailyquest:" + day + ":")).map(k => k.split(":")[2]) };
  }
  if (input.action === "quest_progress") return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {}; m.receipts = m.receipts || {};
    const rk = "questprog:" + String(input.matchId || "");
    if (!input.matchId || m.receipts[rk]) return { ok: true, duplicate: true };
    m.receipts[rk] = now; m.questProgress = m.questProgress || {};
    const p = m.questProgress[day] = m.questProgress[day] || {};
    p.play1 = (p.play1 || 0) + 1; p.play3 = (p.play3 || 0) + 1;
    if (input.won) { p.win1 = (p.win1 || 0) + 1; p.win3 = (p.win3 || 0) + 1; }
    await tx.put("guild_members", user.$id, m); return { ok: true, questProgress: p }; });
  if (!["checkin_claim", "daily_quest_claim"].includes(input.action)) throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const key = input.action === "checkin_claim" ? "checkin:" + day
      : "dailyquest:" + day + ":" + String(input.questId || "").replace(/[^a-z0-9_]/gi, "").slice(0, 40);
    if (input.action === "daily_quest_claim") {
      const QUESTS = { play1: 1, win1: 1, play3: 3, win3: 3, checkin: 1 };
      const qid = String(input.questId || "");
      if (!(qid in QUESTS)) throw new Error("Nhiệm vụ không hợp lệ.");
      const prog = (m.questProgress && m.questProgress[day] && m.questProgress[day][qid]) || 0;
      const done = qid === "checkin" ? !!m.receipts["checkin:" + day] : prog >= QUESTS[qid];
      if (!done) throw new Error("Chưa hoàn thành nhiệm vụ.");
    }
    if (m.receipts[key]) return { ok: true, duplicate: true, serverDay: day, granted: {} };
    const silver = input.action === "checkin_claim" ? 100 + Number(day.slice(8)) * 10 : 50; // bảng tăng theo ngày tháng, không phẳng
    m.silver = (m.silver || 0) + silver;
    m.receipts[key] = now;
    // Nhiệm vụ Quân Đoàn đúng nhãn: điểm danh thật -> checkin_open (cần mở trang đoàn),
    // hoàn thành Quân Lệnh/nhiệm vụ ngày -> military_quest.
    recordGuildTaskEvent(m, input.action === "checkin_claim" ? "checkin" : "military_quest", now);
    await tx.put("guild_members", user.$id, m);
    return { ok: true, serverDay: day, serverMonth: month, granted: { silver }, walletDelta: { silver } };
  });
}
