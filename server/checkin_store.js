// Điểm danh tháng + nhiệm vụ ngày: khóa theo ngày/tháng Việt Nam phía server, biên lai chống nhận trùng.
import { recordGuildTaskEvent } from "./guild_store.js";
export function vnDay(now = Date.now()) { const d = new Date(now + 7 * 3600000); return d.toISOString().slice(0, 10); }
// Một nguồn bảng thưởng (Tể Tướng chốt 2026-12-26).
export const CHECKIN_MILESTONES = {
  7:{silver:500,gold:2}, 14:{silver:1000,gold:5},
  21:{silver:1500,tickets:1}, 28:{silver:2500,gold:10,skinTickets:1},
};
export const DAILY_QUEST_REWARDS = { checkin:25, play1:50, win1:75, play3:100, win3:150 };

export const QUEST_TARGETS = { play1: 1, win1: 1, play3: 3, win3: 3, checkin: 1 };
// Tài sản thập phân/chuỗi số giữ phần nguyên, không xóa trắng về 0.
const cleanInt = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.floor(n)) : 0; };
const realDay = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const parsed = new Date(d + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
};
// Một chuẩn duy nhất view/claim/ghi: tiến độ nguyên trong trần mốc,
// ngoài trần hoặc rác = 0 (ghi thật chỉ tăng tới mốc).
export function normalizeQuestProgress(value) {
  const result = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  for (const [day, entry] of Object.entries(value)) {
    if (!realDay(day) || !entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const clean = {};
    for (const [quest, target] of Object.entries(QUEST_TARGETS)) {
      const v = entry[quest];
      clean[quest] = typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= target ? v : 0;
    }
    clean.playCount=typeof entry.playCount==="number"&&Number.isSafeInteger(entry.playCount)&&entry.playCount>=0?Math.min(99,entry.playCount):0;
    result[day] = clean;
  }
  return result;
}
export function normalizeQuestMember(m, now = Date.now()) {
  const day = vnDay(now);
  const oldest = vnDay(now - 14 * 86400000);
  m.questProgress = normalizeQuestProgress(m.questProgress);
  for (const d of Object.keys(m.questProgress)) if (d > day || d < oldest) delete m.questProgress[d];
  if (!m.receipts || typeof m.receipts !== "object" || Array.isArray(m.receipts)) m.receipts = {};
  for (const [key, at] of Object.entries(m.receipts)) {
    if (key.startsWith("questprog:") &&
        (typeof at !== "number" || !Number.isFinite(at) || at > now || now - at > 14 * 86400000))
      delete m.receipts[key];
  }
  for (const field of ["silver", "gold", "tickets", "skinTickets", "accountExp"]) m[field] = cleanInt(m[field]);
  const bonus = {};
  if (m.expBonusDay && typeof m.expBonusDay === "object" && !Array.isArray(m.expBonusDay)) {
    for (const [d, v] of Object.entries(m.expBonusDay)) {
      if (realDay(d) && d <= day && d >= oldest) bonus[d] = Math.min(30, cleanInt(v));
    }
  }
  m.expBonusDay = bonus;
  return m;
}
export async function checkinAction(db, user, input, now = Date.now()) {
  const day = vnDay(now), month = day.slice(0, 7);
  if (input.action === "checkin_view") {
    const m = await db.transaction(async tx => { const mm = normalizeQuestMember(await tx.get("guild_members", user.$id) || {}, now); await tx.put("guild_members", user.$id, mm); return mm; }); // view ghi sổ sạch
    const r = m.receipts || {};
    const claimedDays = [...new Set(Object.keys(r).filter(k => k.startsWith("checkin:" + month)&&realDay(k.slice(8))&&k.slice(8)<=day&&Number.isSafeInteger(r[k])&&r[k]>0&&r[k]<=now&&vnDay(r[k])===k.slice(8)).map(k => k.slice(8)))].sort();
    return { ok: true, serverDay: day, serverMonth: month, checkedToday: claimedDays.includes(day),
      monthDays: claimedDays.length, claimedDays,
      milestones: [7, 14, 21, 28].map(d => ({ days: d, reached: claimedDays.length >= d,
        reward: CHECKIN_MILESTONES[d], claimed: Number.isSafeInteger(r[`checkin_milestone:${month}:${d}`])&&r[`checkin_milestone:${month}:${d}`]>0&&r[`checkin_milestone:${month}:${d}`]<=now,
        claimable: claimedDays.length >= d && !(Number.isSafeInteger(r[`checkin_milestone:${month}:${d}`])&&r[`checkin_milestone:${month}:${d}`]>0&&r[`checkin_milestone:${month}:${d}`]<=now) })),
      pendingMilestones:(()=>{const by={};for(const k of Object.keys(r)){const d=k.slice(8);if(k.startsWith("checkin:")&&realDay(d)&&d<=day&&Number.isSafeInteger(m.receipts[k])&&m.receipts[k]>0&&m.receipts[k]<=now&&vnDay(m.receipts[k])===k.slice(8))(by[d.slice(0,7)]??=new Set()).add(d);}const out=[];for(const [mo,set] of Object.entries(by).sort())for(const d of [7,14,21,28])if(set.size>=d&&!(Number.isSafeInteger(r[`checkin_milestone:${mo}:${d}`])&&r[`checkin_milestone:${mo}:${d}`]>0&&r[`checkin_milestone:${mo}:${d}`]<=now))out.push({month:mo,days:d,progress:set.size,reward:CHECKIN_MILESTONES[d],state:mo===month?"claimable":"retroactive",claimable:true});return out;})(),
      dailyQuestRewards: DAILY_QUEST_REWARDS,
      questProgress: m.questProgress[day] || {},
      questClaimed: Object.keys(r).filter(k => k.startsWith("dailyquest:" + day + ":")).map(k => k.split(":")[2]) };
  }
  if (input.action === "quest_progress") return db.transaction(async tx => {
    const m = normalizeQuestMember(await tx.get("guild_members", user.$id) || {}, now);
    const rk = "questprog:" + String(input.matchId || "");
    if (!input.matchId || m.receipts[rk]) {
      await tx.put("guild_members", user.$id, m);
      return { ok: true, duplicate: true, questProgress: m.questProgress[day] || {} };
    }
    m.receipts[rk] = now;
    const p = m.questProgress[day] = m.questProgress[day] ||
      { play1: 0, win1: 0, play3: 0, win3: 0, checkin: 0 };
    p.play1 = Math.min(QUEST_TARGETS.play1, p.play1 + 1);
    p.play3 = Math.min(QUEST_TARGETS.play3, p.play3 + 1);
    p.playCount=(p.playCount||0)+1;
    if (input.won) {
      p.win1 = Math.min(QUEST_TARGETS.win1, p.win1 + 1);
      p.win3 = Math.min(QUEST_TARGETS.win3, p.win3 + 1);
    }
    await tx.put("guild_members", user.$id, m);
    return { ok: true, questProgress: p };
  });
  if (!["checkin_claim", "daily_quest_claim", "checkin_milestone_claim", "checkin_milestone_claim_all"].includes(input.action)) throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = normalizeQuestMember(await tx.get("guild_members", user.$id) || {}, now);
    const key = input.action === "checkin_claim" ? "checkin:" + day
      : "dailyquest:" + day + ":" + String(input.questId || "").replace(/[^a-z0-9_]/gi, "").slice(0, 40);
    if (input.action === "daily_quest_claim") {
      const qid = String(input.questId || "");
      if (!Object.hasOwn(QUEST_TARGETS,qid)) throw new Error("Nhiệm vụ không hợp lệ.");
      if (m.receipts[key]) {
        await tx.put("guild_members", user.$id, m);
        return { ok: true, duplicate: true, serverDay: day, granted: {} };
      }
      const prog = m.questProgress[day]?.[qid] || 0;
      const _cr=m.receipts["checkin:" + day]; const done = qid === "checkin" ? (Number.isSafeInteger(_cr)&&_cr>0&&_cr<=now&&vnDay(_cr)===day) : qid==="win3" ? (prog>=3||(m.questProgress[day]?.playCount||0)>=6) : prog >= QUEST_TARGETS[qid];
      if (!done) throw new Error("Chưa hoàn thành nhiệm vụ.");
    }
    if (input.action === "checkin_milestone_claim_all") {
      const by={};for(const k of Object.keys(m.receipts)){const d=k.slice(8);if(k.startsWith("checkin:")&&realDay(d)&&d<=day&&Number.isSafeInteger(m.receipts[k])&&m.receipts[k]>0&&m.receipts[k]<=now&&vnDay(m.receipts[k])===k.slice(8))(by[d.slice(0,7)]??=new Set()).add(d);}
      const granted={silver:0,gold:0,tickets:0,skinTickets:0};let count=0;
      for(const [mo,set] of Object.entries(by).sort())for(const d of [7,14,21,28]){const mk=`checkin_milestone:${mo}:${d}`;if(set.size>=d&&!(Number.isSafeInteger(m.receipts[mk])&&m.receipts[mk]>0&&m.receipts[mk]<=now)){m.receipts[mk]=now;const rw=CHECKIN_MILESTONES[d];for(const f of Object.keys(granted))granted[f]+=rw[f]||0;count++;}}
      m.silver+=granted.silver;m.gold+=granted.gold;m.tickets+=granted.tickets;m.skinTickets+=granted.skinTickets;
      await tx.put("guild_members", user.$id, m);
      return { ok:true, duplicate:count===0, granted:count?granted:{}, walletDelta:granted, claimedCount:count };
    }
    if (input.action === "checkin_milestone_claim") {
      const milestone = Number(input.milestone);
      const reward = CHECKIN_MILESTONES[milestone];
      if (!reward) throw new Error("Mốc điểm danh không hợp lệ.");
      const claimMonth = String(input.month || month);
      if (!/^\d{4}-\d{2}$/.test(claimMonth) || claimMonth > month) throw new Error("Tháng điểm danh không hợp lệ.");
      const mk = `checkin_milestone:${claimMonth}:${milestone}`;
      if (Number.isSafeInteger(m.receipts[mk])&&m.receipts[mk]>0&&m.receipts[mk]<=now) return { ok: true, duplicate: true, serverDay: day, granted: {} };
      const daysInMonth = new Set(Object.keys(m.receipts).filter(k => k.startsWith("checkin:" + claimMonth)&&realDay(k.slice(8))&&k.slice(8)<=day&&Number.isSafeInteger(m.receipts[k])&&m.receipts[k]>0&&m.receipts[k]<=now&&vnDay(m.receipts[k])===k.slice(8)).map(k=>k.slice(8))).size;
      const rolling=new Set(Object.keys(m.receipts).filter(k=>k.startsWith("checkin:")&&realDay(k.slice(8))&&k.slice(8)<=day&&k.slice(8)>=vnDay(now-27*86400000)&&Number.isSafeInteger(m.receipts[k])&&m.receipts[k]>0&&m.receipts[k]<=now&&vnDay(m.receipts[k])===k.slice(8)).map(k=>k.slice(8))).size;
      const need=milestone===28?27:milestone;
      if (daysInMonth < need && rolling < need) throw new Error("Chưa đạt mốc điểm danh này.");
      m.receipts[mk] = now;
      m.silver += reward.silver || 0;
      m.gold += reward.gold || 0;
      m.tickets += reward.tickets || 0;
      m.skinTickets += reward.skinTickets || 0;
      await tx.put("guild_members", user.$id, m);
      return { ok: true, serverDay: day, serverMonth: claimMonth, milestone, granted: reward,
        walletDelta: { silver: reward.silver||0, gold: reward.gold||0, tickets: reward.tickets||0, skinTickets: reward.skinTickets||0 } };
    }
    const _rv=m.receipts[key]; if (Number.isSafeInteger(_rv)&&_rv>0&&_rv<=now&&(input.action!=="checkin_claim"||vnDay(_rv)===day)) return { ok: true, duplicate: true, serverDay: day, granted: {} };
    const silver = input.action === "checkin_claim" ? 250 + (m.receipts["dailyquest:"+day+":checkin"]?0:DAILY_QUEST_REWARDS.checkin)
      : DAILY_QUEST_REWARDS[String(input.questId || "")] || 0;
    m.silver += silver;
    let expBonus = 0;
    if (input.action === "daily_quest_claim" || input.action === "checkin_claim") {
      expBonus = Math.max(0, Math.min(input.action === "checkin_claim" ? (m.receipts["dailyquest:"+day+":checkin"]?2:6) : input.questId==="play3" ? 8 : 4, 30 - (m.expBonusDay[day] || 0)));
      m.expBonusDay[day] = (m.expBonusDay[day] || 0) + expBonus;
      m.accountExp += expBonus;
    }
    m.receipts[key] = now;
    if(input.action==="checkin_claim") m.receipts["dailyquest:"+day+":checkin"]=now; // một chạm nhận đủ
    // Nhiệm vụ Quân Đoàn đúng nhãn: điểm danh thật -> checkin_open (cần mở trang đoàn),
    // hoàn thành Quân Lệnh/nhiệm vụ ngày -> military_quest.
    recordGuildTaskEvent(m, input.action === "checkin_claim" ? "checkin" : "military_quest", now);
    await tx.put("guild_members", user.$id, m);
    return { ok: true, serverDay: day, serverMonth: month, granted: { silver, exp: expBonus }, walletDelta: { silver } };
  });
}
