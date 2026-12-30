// Làn15 gói tiếp6 — G05 nối nguồn server THẬT vào adapter chấm đỏ (staging).
// Đầu vào là view thật của từng store (checkin/season/online/event/mastery/
// chronicle/guild/newbie7 + snapshot phòng chờ/bạn bè), KHÔNG tin số client khai.
// Fail-closed: view thiếu/lỗi/sai hình -> hệ đó degraded, 0 chấm; không bịa việc.
// CỜ TẮT mặc định: ENABLED_SYSTEMS rỗng = chưa hệ nào được sơn; payload vẫn
// tính shadow/audit (emptyDots) nhưng client chỉ sơn hệ có tên khi bật TỪNG hệ.
// Không đổi luật/cân bằng/kinh tế: chỉ đọc trạng thái claimable server đã phán.
import { buildHomeSignals, HOME_ROUTES } from "./cham-do-adapter.mjs";

export const CHAM_DO_NGUON_ENABLED = false;
export const ENABLED_SYSTEMS = Object.freeze([]); // bật từng hệ một, không mở hàng loạt

const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v) => Number.isSafeInteger(v);
const okSrc = (items) => ({ status: "ok", items });
const errSrc = () => ({ status: "error", items: [] });
const item = (id, now, extra = {}) => ({ id, actionableNow: true, verifiedAt: now, ...extra });
const QUEST_TARGETS = { play1: 1, win1: 1, play3: 3, win3: 3, checkin: 1 };

// lich + nhiem_vu <- checkinAction checkin_view
function srcLich(v, now) {
  if (!isObj(v) || v.ok !== true || typeof v.serverDay !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(v.serverDay) || typeof v.checkedToday !== "boolean" ||
      !Array.isArray(v.pendingMilestones)) return errSrc();
  const items = [];
  if (!v.checkedToday) items.push(item(`checkin:${v.serverDay}`, now));
  for (const m of v.pendingMilestones) {
    if (isObj(m) && m.claimable === true && typeof m.month === "string" &&
        /^\d{4}-\d{2}$/.test(m.month) && [7, 14, 21, 28].includes(m.days))
      items.push(item(`checkin-milestone:${m.month}:${m.days}`, now));
  }
  return okSrc(items);
}
function srcNhiemVu(v, now) {
  if (!isObj(v) || v.ok !== true || !isObj(v.questProgress) || !Array.isArray(v.questClaimed) ||
      typeof v.serverDay !== "string") return errSrc();
  const claimed = new Set(v.questClaimed.filter((x) => typeof x === "string"));
  const items = [];
  for (const [qid, target] of Object.entries(QUEST_TARGETS)) {
    const p = v.questProgress[qid];
    if (isInt(p) && p >= target && !claimed.has(qid))
      items.push(item(`dailyquest:${v.serverDay}:${qid}`, now));
  }
  return okSrc(items);
}
// chieu_thu_mua <- seasonAction season_view; tuan_chu_de <- mốc Loạn Đấu tuần
function srcChieuThu(v, now) {
  const s = isObj(v) ? v.season : null;
  if (!isObj(v) || v.ok !== true || !isObj(s) || !isInt(s.level) || s.level < 0 || s.level > 140 ||
      !Array.isArray(s.claimedTiers)) return errSrc();
  const claimed = new Set(s.claimedTiers.filter(isInt));
  const items = [];
  for (let t = 1; t <= s.level; t++) if (!claimed.has(t)) items.push(item(`season-tier:${t}`, now));
  const prev = s.prevSeason;
  if (isObj(prev) && isInt(prev.xp) && typeof prev.until === "number" && prev.until > now &&
      Array.isArray(prev.claimed)) {
    const pc = new Set(prev.claimed.filter(isInt));
    const lvl = Math.min(140, Math.floor(Math.max(0, prev.xp) / 100));
    for (let t = 1; t <= lvl; t++) if (!pc.has(t)) items.push(item(`season-prev-tier:${t}`, now));
  }
  return okSrc(items);
}
function srcTuanChuDe(v, now, epochActive) {
  // Epoch tuần chủ đề chờ phán phát hành: chưa bật epoch thì 0 chấm, không degraded.
  if (epochActive !== true) return okSrc([]);
  const s = isObj(v) ? v.season : null;
  const prog = isObj(s) ? s.progress : null;
  if (!isObj(v) || v.ok !== true || !isObj(prog) || !isObj(prog.weekly)) return errSrc();
  const items = [];
  const weeks = [{ w: prog.weekly, items: prog.weekly.brawlItems },
                 { w: s.prevWeekly, items: s.prevBrawlItems }];
  for (const { w, items: claimedItems } of weeks) {
    if (!isObj(w) || typeof w.week !== "string" || !isInt(w.brawlWins) || !isObj(claimedItems)) continue;
    for (const n of [1, 3, 5])
      if (w.brawlWins >= n && claimedItems[`item${n}`] !== true)
        items.push(item(`brawl:${w.week}:${n}`, now, { epochActive: true }));
  }
  return okSrc(items);
}
// hop_qua <- onlineRewardAction online_view (.online)
function srcHopQua(v, now) {
  const o = isObj(v) ? v.online : null;
  if (!isObj(o) || typeof o.day !== "string" || !isInt(o.seconds) || o.seconds < 0 ||
      !Array.isArray(o.claimed) || !Array.isArray(o.rewards)) return errSrc();
  const claimed = new Set(o.claimed.filter(isInt));
  const items = [];
  for (const r of o.rewards) {
    if (isObj(r) && isInt(r.minutes) && r.minutes > 0 && o.seconds >= r.minutes * 60 &&
        !claimed.has(r.minutes))
      items.push(item(`online:${o.day}:${r.minutes}`, now));
  }
  return okSrc(items);
}
// thu <- eventAction event_view .mail (chưa nhận) + newbie7_view ready;
// an <- event_view .mySeals claimableGold>0 (tách khỏi badge Thư)
function srcThu(ev, nb, now) {
  if (!isObj(ev) || !Array.isArray(ev.mail)) return errSrc();
  const items = [];
  for (const m of ev.mail) {
    if (isObj(m) && typeof m.id === "string" && m.id.trim() !== "" && m.claimed !== true &&
        !(typeof m.expiresAt === "number" && m.expiresAt <= now))
      items.push(item(`mail:${m.id}`, now,
        typeof m.expiresAt === "number" ? { expiresAt: m.expiresAt } : {}));
  }
  if (isObj(nb) && nb.ok === true && isObj(nb.newbie7) && Array.isArray(nb.newbie7.days)) {
    for (const d of nb.newbie7.days)
      if (isObj(d) && d.ready === true && isInt(d.day) && d.day >= 1 && d.day <= 7)
        items.push(item(`newbie7:${d.day}`, now));
  }
  return okSrc(items);
}
function srcAn(ev, now) {
  if (!isObj(ev) || !Array.isArray(ev.mySeals)) return errSrc();
  const items = [];
  for (const s of ev.mySeals) {
    if (isObj(s) && typeof s.kind === "string" && s.kind.trim() !== "" &&
        isInt(s.claimableGold) && s.claimableGold > 0 && s.active === true)
      items.push(item(`seal:${s.kind}`, now,
        typeof s.expiresAt === "number" ? { expiresAt: s.expiresAt } : {}));
  }
  return okSrc(items);
}
// cong_huan (vàng) <- mastery_view heroes[].claimableTiers + shardBoxes
function srcCongHuan(v, now) {
  const m = isObj(v) ? v.mastery : null;
  if (!isObj(v) || v.ok !== true || !isObj(m) || !isObj(m.heroes)) return errSrc();
  const items = [];
  for (const [hero, h] of Object.entries(m.heroes)) {
    if (!isObj(h) || !Array.isArray(h.claimableTiers)) continue;
    for (const t of h.claimableTiers)
      if (isInt(t) && t >= 2 && t <= 10) items.push(item(`mastery:${hero}:${t}`, now));
  }
  if (isInt(m.shardBoxes) && m.shardBoxes > 0) items.push(item("mastery:shard-box", now));
  return okSrc(items);
}
// su_ky (vàng) <- chronicle_view chapters[].tiers[].claimable
function srcSuKy(v, now) {
  const c = isObj(v) ? v.chronicle : null;
  if (!isObj(v) || v.ok !== true || !isObj(c) || !Array.isArray(c.chapters)) return errSrc();
  const items = [];
  for (const ch of c.chapters) {
    if (!isObj(ch) || !isObj(ch.tiers)) continue;
    for (const [tier, t] of Object.entries(ch.tiers))
      if (isObj(t) && t.claimable === true && ["bronze", "silver", "gold"].includes(tier))
        items.push(item(`chronicle:${ch.chapter}:${tier}`, now));
  }
  return okSrc(items);
}
// quan_doan <- guildAction view: nhiệm vụ đoàn xong chưa nhận (trần ngày),
// nhiệm vụ tuần đạt target chưa nhận, đơn chờ (adapter chặn theo vai duyệt).
// guild_donate KHÔNG BAO GIỜ sinh item (luật đã phán).
function srcQuanDoan(v, now) {
  if (!isObj(v) || v.ok !== true || !isObj(v.tasks) || !Array.isArray(v.tasks.list)) return errSrc();
  const items = [];
  const maxClaim = isInt(v.tasks.maxClaim) ? v.tasks.maxClaim : 0;
  const claimedToday = isInt(v.tasks.claimedToday) ? v.tasks.claimedToday : 0;
  if (claimedToday < maxClaim) {
    for (const t of v.tasks.list)
      if (isObj(t) && typeof t.id === "string" && t.done === true && t.claimed !== true)
        items.push(item(`guild-task:${t.id}`, now, { kind: "guild_task" }));
  }
  const wk = v.tasks.weekly;
  if (isObj(wk) && isInt(wk.done) && isInt(wk.target) && wk.target > 0 &&
      wk.done >= wk.target && wk.claimed !== true)
    items.push(item("guild-week-quest", now, { kind: "guild_week_quest", target: wk.target }));
  const apps = isObj(v.guild) && Array.isArray(v.guild.applications) ? v.guild.applications : [];
  for (const a of apps) {
    if (isObj(a) && typeof a.uid === "string" && a.uid.trim() !== "" &&
        typeof a.at === "number" && now - a.at < 7 * 86400000)
      items.push(item(`guild-application:${a.uid}`, now,
        { kind: "guild_application", expiresAt: a.at + 7 * 86400000 }));
  }
  return okSrc(items);
}
// ban_be_phong (T0) <- snapshot phòng chờ server: chỉ người thật khác mình,
// online, không trong trận, delivered; NPC bị adapter chặn lần nữa.
function srcBanBePhong(v, now, selfId) {
  if (!isObj(v) || !Array.isArray(v.waiting)) return errSrc();
  const items = [];
  for (const w of v.waiting) {
    if (!isObj(w) || typeof w.userId !== "string" || w.userId === "" || w.userId === selfId) continue;
    items.push(item(`waiting:${w.roomCode || "room"}:${w.userId}`, now, {
      isNpc: w.isNpc === true, isRealPerson: w.isNpc !== true,
      waitingSince: typeof w.waitingSince === "number" ? w.waitingSince : now,
      online: w.online === true, inMatch: w.inMatch === true, delivered: w.delivered === true,
    }));
  }
  return okSrc(items);
}

/**
 * collectHomeSignals({now, role, selfId, epochActive, views, badgeCounts,
 *                     snoozeUntil, sync, nearMilestone, panelHints})
 * views: {checkin, season, online, event, newbie7, mastery, chronicle, guild, room}
 * Trả payload adapter + enabledSystems (cờ sơn từng hệ, mặc định rỗng).
 */
export function collectHomeSignals(input = {}) {
  const now = isObj(input) && Number.isFinite(input.now) ? input.now : Date.now();
  const views = isObj(input.views) ? input.views : {};
  const sources = {
    lich: srcLich(views.checkin, now),
    chieu_thu_mua: srcChieuThu(views.season, now),
    nhiem_vu: srcNhiemVu(views.checkin, now),
    hop_qua: srcHopQua(views.online, now),
    tuan_chu_de: srcTuanChuDe(views.season, now, input.epochActive),
    thu: srcThu(views.event, views.newbie7, now),
    an: srcAn(views.event, now),
    cong_huan: srcCongHuan(views.mastery, now),
    su_ky: srcSuKy(views.chronicle, now),
    quan_doan: srcQuanDoan(views.guild, now),
    ban_be_phong: srcBanBePhong(views.room, now, input.selfId),
  };
  const payload = buildHomeSignals({
    now, role: typeof input.role === "string" ? input.role : "", sources,
    badgeCounts: isObj(input.badgeCounts) ? input.badgeCounts : {},
    panelHints: Array.isArray(input.panelHints) ? input.panelHints : [],
    snoozeUntil: input.snoozeUntil, sync: input.sync,
    nearMilestone: input.nearMilestone, measureGate: input.measureGate,
  });
  // Cờ sơn: hệ không có tên = client giữ đường chấm cũ, payload chỉ shadow.
  payload.enabledSystems = [...ENABLED_SYSTEMS];
  payload.paintGate = Object.fromEntries(
    Object.keys(HOME_ROUTES).map((id) => [id, ENABLED_SYSTEMS.includes(id)]));
  return payload;
}
