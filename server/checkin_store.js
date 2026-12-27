// Điểm danh tháng + nhiệm vụ ngày: khóa theo ngày/tháng Việt Nam phía server, biên lai chống nhận trùng.
import { recordGuildTaskEvent } from "./guild_store.js";
export function vnDay(now = Date.now()) { const d = new Date(now + 7 * 3600000); return d.toISOString().slice(0, 10); }
// Một nguồn bảng thưởng (Tể Tướng chốt 2026-12-26).
export const CHECKIN_MILESTONES = {
  7:{silver:500,gold:2}, 14:{silver:1000,gold:5},
  21:{silver:1500,tickets:1}, 28:{silver:2500,gold:10,skinTickets:1},
};
export const DAILY_QUEST_REWARDS = { checkin:25, play1:50, win1:75, play3:100, win3:150 };
export async function checkinAction(db, user, input, now = Date.now()) {
  const day = vnDay(now), month = day.slice(0, 7);
  if (input.action === "checkin_view") {
    const m = await db.transaction(tx => tx.get("guild_members", user.$id)) || {};
    const r = m.receipts || {};
    const claimedDays = Object.keys(r).filter(k => k.startsWith("checkin:" + month)).map(k => k.slice(8)).sort();
    return { ok: true, serverDay: day, serverMonth: month, checkedToday: !!r["checkin:" + day],
      monthDays: claimedDays.length, claimedDays,
      milestones: [7, 14, 21, 28].map(d => ({ days: d, reached: claimedDays.length >= d,
        reward: CHECKIN_MILESTONES[d], claimed: !!r[`checkin_milestone:${month}:${d}`],
        claimable: claimedDays.length >= d && !r[`checkin_milestone:${month}:${d}`] })),
      dailyQuestRewards: DAILY_QUEST_REWARDS,
      questProgress: (()=>{const q=(m.questProgress&&typeof m.questProgress==="object"&&!Array.isArray(m.questProgress))?m.questProgress[day]:null; return (q&&typeof q==="object"&&!Array.isArray(q))?Object.fromEntries(["play1","play3","win1","win3"].map(k=>[k,Math.min(99,Math.max(0,Math.floor(Number(q[k])||0)))])):{};})(),
      questClaimed: Object.keys(r).filter(k => k.startsWith("dailyquest:" + day + ":")).map(k => k.split(":")[2]) };
  }
  if (input.action === "quest_progress") return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {}; m.receipts = (m.receipts && typeof m.receipts==="object" && !Array.isArray(m.receipts)) ? m.receipts : {};
    const rk = "questprog:" + String(input.matchId || "");
    if (!input.matchId || m.receipts[rk]) return { ok: true, duplicate: true };
    m.receipts[rk] = now; for (const k of Object.keys(m.receipts)) if (k.startsWith("questprog:") && now-m.receipts[k]>14*86400000) delete m.receipts[k]; m.questProgress = (m.questProgress && typeof m.questProgress==="object" && !Array.isArray(m.questProgress)) ? m.questProgress : {}; for (const d of Object.keys(m.questProgress)) if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d>day || d<new Date(now-14*86400000+7*3600000).toISOString().slice(0,10)) delete m.questProgress[d]; for (const k of Object.keys(m.receipts)) if (k.startsWith("questprog:") && (!Number.isFinite(m.receipts[k]) || m.receipts[k]>now)) delete m.receipts[k];
    const p = m.questProgress[day] = (m.questProgress[day] && typeof m.questProgress[day]==="object" && !Array.isArray(m.questProgress[day])) ? m.questProgress[day] : {};
    for (const q of ["play1","play3","win1","win3"]) p[q]=Math.max(0,Math.floor(Number(p[q])||0)); p.play1++; p.play3++;
    if (input.won && input.pvpReal) { p.win1++; p.win3++; }
    await tx.put("guild_members", user.$id, m); return { ok: true, questProgress: p }; });
  if (!["checkin_claim", "daily_quest_claim", "checkin_milestone_claim"].includes(input.action)) throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = (m.receipts && typeof m.receipts==="object" && !Array.isArray(m.receipts)) ? m.receipts : {};
    const key = input.action === "checkin_claim" ? "checkin:" + day
      : "dailyquest:" + day + ":" + String(input.questId || "").replace(/[^a-z0-9_]/gi, "").slice(0, 40);
    if (input.action === "daily_quest_claim") {
      const QUESTS = { play1: 1, win1: 1, play3: 3, win3: 3, checkin: 1 };
      const qid = String(input.questId || "");
      if (!(qid in QUESTS)) throw new Error("Nhiệm vụ không hợp lệ.");
      const _q=(m.questProgress&&typeof m.questProgress==="object"&&!Array.isArray(m.questProgress)&&m.questProgress[day]&&typeof m.questProgress[day]==="object"&&!Array.isArray(m.questProgress[day]))?m.questProgress[day]:{}; const prog=(typeof _q[qid]==="number"&&Number.isFinite(_q[qid]))?Math.min(99,Math.max(0,Math.floor(_q[qid]))):0;
      const done = qid === "checkin" ? !!m.receipts["checkin:" + day] : prog >= QUESTS[qid];
      if (!done) throw new Error("Chưa hoàn thành nhiệm vụ.");
    }
    if (input.action === "checkin_milestone_claim") {
      const milestone = Number(input.milestone);
      const reward = CHECKIN_MILESTONES[milestone];
      if (!reward) throw new Error("Mốc điểm danh không hợp lệ.");
      const claimMonth = String(input.month || month);
      if (!/^\d{4}-\d{2}$/.test(claimMonth) || claimMonth > month) throw new Error("Tháng điểm danh không hợp lệ.");
      const mk = `checkin_milestone:${claimMonth}:${milestone}`;
      if (m.receipts[mk]) return { ok: true, duplicate: true, serverDay: day, granted: {} };
      const daysInMonth = Object.keys(m.receipts).filter(k => k.startsWith("checkin:" + claimMonth)).length;
      if (daysInMonth < milestone) throw new Error("Chưa đạt mốc điểm danh này.");
      m.receipts[mk] = now;
      m.silver = (m.silver || 0) + (reward.silver || 0);
      m.gold = (m.gold || 0) + (reward.gold || 0);
      m.tickets = (m.tickets || 0) + (reward.tickets || 0);
      m.skinTickets = (m.skinTickets || 0) + (reward.skinTickets || 0);
      await tx.put("guild_members", user.$id, m);
      return { ok: true, serverDay: day, serverMonth: claimMonth, milestone, granted: reward,
        walletDelta: { silver: reward.silver||0, gold: reward.gold||0, tickets: reward.tickets||0, skinTickets: reward.skinTickets||0 } };
    }
    if (m.receipts[key]) return { ok: true, duplicate: true, serverDay: day, granted: {} };
    const silver = input.action === "checkin_claim" ? 100 + Number(day.slice(8)) * 10
      : DAILY_QUEST_REWARDS[String(input.questId || "")] || 0;
    m.silver = (m.silver || 0) + silver;
    let expBonus = 0;
    if (input.action === "daily_quest_claim" || input.action === "checkin_claim") {
      m.expBonusDay = m.expBonusDay || {};
      expBonus = Math.max(0, Math.min(input.action === "checkin_claim" ? 2 : 4, 30 - (m.expBonusDay[day] || 0)));
      m.expBonusDay[day] = (m.expBonusDay[day] || 0) + expBonus;
      m.accountExp = (Number(m.accountExp) || 0) + expBonus;
    }
    m.receipts[key] = now;
    // Nhiệm vụ Quân Đoàn đúng nhãn: điểm danh thật -> checkin_open (cần mở trang đoàn),
    // hoàn thành Quân Lệnh/nhiệm vụ ngày -> military_quest.
    recordGuildTaskEvent(m, input.action === "checkin_claim" ? "checkin" : "military_quest", now);
    await tx.put("guild_members", user.$id, m);
    return { ok: true, serverDay: day, serverMonth: month, granted: { silver, exp: expBonus }, walletDelta: { silver } };
  });
}
