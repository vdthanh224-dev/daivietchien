// Sự kiện Phong Vương / Toàn Dân Khanh / Hoàng Đế.
// Điểm tính khi người chơi DÙNG tài nguyên (không dâng). Server xác thực JWT
// ở tầng HTTP, ngày tạo tài khoản lấy từ Appwrite account.$createdAt.
const DAY = 86400000;
const ICT = 7 * 3600000;
export const VUONG_ANCHOR = Date.UTC(2026, 11, 25, 17); // 26/12/2026 00:00 ICT
export const VUONG_PERIOD_MS = 2 * DAY;
export const KHANH_DURATION_MS = 4 * DAY;

export const PERSONAL_TITLES = ["Nhiếp Chính Vương","Bắc Bình Vương","Trấn Nam Vương","Hưng Đạo Vương","Chiêu Văn Vương","Chiêu Minh Vương","Tĩnh Quốc Vương","Hoài Văn Vương","Khâm Thiên Vương","Bình Chương Vương","Dụ Tông Vương","Hiến Tông Vương"];
export const GUILD_TITLES = ["Thống Lĩnh Vương","Trấn Bắc Vương","Bình Nam Vương","Phá Lỗ Vương","Vệ Quốc Vương","An Bang Vương","Định Biên Vương","Hộ Quốc Vương","Trấn Quốc Vương","Bình Định Vương","Khai Biên Vương","Thống Nhất Vương"];
export const VUONG_RULES = [
  { rule: "Dùng mọi tài nguyên", match: () => true },
  { rule: "Dùng Lệnh Bài và Vé", match: (r) => ["token", "ticket"].includes(r) },
  { rule: "Dùng Bạc", match: (r) => r === "silver" },
  { rule: "Dùng Kim Cương", match: (r) => r === "diamond" },
  { rule: "Dùng mảnh tướng", match: (r) => r === "shard" },
  { rule: "Quay chiêu mộ / quay skin", match: (_r, a) => a === "gacha" },
  { rule: "Nâng cấp tướng / skin", match: (_r, a) => a === "upgrade" },
  { rule: "Dùng nguyên liệu và Mộc Liệu", match: (r) => ["material", "wood"].includes(r) },
  { rule: "Mở rương / dùng vật phẩm", match: (_r, a) => ["chest", "item"].includes(a) },
  { rule: "Tặng quà cho người chơi khác", match: (_r, a) => ["gift", "donate"].includes(a) },
  { rule: "Dùng Bạc và Kim Cương", match: (r) => ["silver", "diamond"].includes(r) },
  { rule: "Tổng mọi tiêu dùng", match: () => true },
];
export const KHANH_TITLES = [
  "Sùng Đức Khanh", "Khai Quốc Khanh", "Định Quốc Khanh", "Hoài Quốc Khanh",
  "Tuyên Quốc Khanh", "An Quốc Khanh", "Minh Đạo Khanh", "Văn Võ Khanh",
];
// Điểm quy đổi theo độ hiếm; Bạc 10 = 1 điểm.
export const RESOURCE_POINTS = {
  silver: 0.1, diamond: 100, ticket: 300, token: 200, shard: 25,
  material: 10, wood: 5, chest: 200, item: 100,
};
const ACTIONS = new Set(["spend", "gacha", "upgrade", "chest", "item", "gift", "donate"]);
const clean = (v, n) => typeof v === "string" ? v.trim().slice(0, n) : "";
const fail = (m) => { throw new Error(m); };

export function vuongPeriod(now) {
  const index = Math.max(0, Math.floor((now - VUONG_ANCHOR) / VUONG_PERIOD_MS));
  const start = VUONG_ANCHOR + index * VUONG_PERIOD_MS;
  const i = index % 12;
  const guildName = GUILD_TITLES[i];
  return { index, start, end: start + VUONG_PERIOD_MS, name: PERSONAL_TITLES[i], personalName: PERSONAL_TITLES[i], guildName, rule: VUONG_RULES[i].rule, congName: guildName.replace(/Vương$/, "Công") };
}
export function khanhPeriod(now) {
  // 01/03, 01/06, 01/09, 01/12 hằng năm từ 2027, mỗi kỳ 4 ngày, 8 tên xoay vòng.
  const d = new Date(now + ICT);
  for (let year = 2027; year <= d.getUTCFullYear() + 1; year++) {
    for (const month of [3, 6, 9, 12]) {
      const start = Date.UTC(year, month - 1, 1) - ICT;
      const index = (year - 2027) * 4 + [3, 6, 9, 12].indexOf(month);
      if (now >= start && now < start + KHANH_DURATION_MS) {
        return { index, start, end: start + KHANH_DURATION_MS, name: KHANH_TITLES[index % 8], active: true };
      }
      if (start > now) return { index, start, end: start + KHANH_DURATION_MS, name: KHANH_TITLES[index % 8], active: false };
    }
  }
  return null;
}
// Lớp tuổi tài khoản: mốc 2 tháng bắt đầu tháng 2; đủ năm (tới 01/02 năm sau)
// gộp cả năm thành một lớp. Lớp 2027 chứa cả tài khoản 2026.
export function cohortOf(createdAt, now) {
  const feb = (y) => Date.UTC(y, 1, 1) - ICT;
  if (!Number.isFinite(createdAt) || createdAt < feb(2027)) {
    return now >= feb(2028)
      ? { key: "nam-2027", label: "Năm 2027 (gồm 2026)" }
      : { key: "truoc-2027-02", label: "Trước 01/02/2027" };
  }
  const d = new Date(createdAt + ICT);
  const cycleYear = d.getUTCMonth() >= 1 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  if (now >= feb(cycleYear + 1)) return { key: `nam-${cycleYear}`, label: `Năm ${cycleYear}` };
  const offsetMonths = (d.getUTCFullYear() - cycleYear) * 12 + d.getUTCMonth() - 1;
  const bucket = Math.floor(offsetMonths / 2);
  const startMonth = 2 + bucket * 2;
  const label = startMonth <= 12
    ? `Tạo 01/${String(startMonth).padStart(2, "0")}/${cycleYear} – trước 01/${String(startMonth + 2).padStart(2, "0")}/${cycleYear}`
    : `Tạo 01/12/${cycleYear} – trước 01/02/${cycleYear + 1}`;
  return { key: `lop-${cycleYear}-${bucket}`, label };
}
export function pointsFor(resource, amount) {
  const rate = RESOURCE_POINTS[resource];
  if (!rate || !Number.isFinite(amount) || amount <= 0 || amount > 10000000) return 0;
  return Math.min(1000000, Math.round(amount * rate));
}
function freshState() {
  return { periods: {}, khanh: {}, titles: {}, emperor: {}, receipts: {}, profiles: {} };
}
function grant(state, uid, name, kind, at, periodKey) {
  (state.titles[uid] ||= []).push({ name, kind, at, period: periodKey });
}
function topEntry(map) {
  let best = null;
  for (const [id, e] of Object.entries(map || {})) {
    if (e.score > 0 && (!best || e.score > best.score || (e.score === best.score && e.updatedAt < best.updatedAt))) {
      best = { id, ...e };
    }
  }
  return best;
}
async function settle(state, tx, now) {
  for (const [key, p] of Object.entries(state.periods)) {
    if (p.settled || now < p.end) continue;
    p.settled = true; p.winners = {};
    for (const [cohort, scores] of Object.entries(p.personal || {})) {
      const w = topEntry(scores);
      if (!w) continue;
      p.winners[cohort] = { personal: w.id, score: w.score };
      grant(state, w.id, p.personalName || p.name, "vuong-ca-nhan", p.end, key);
      const emp = (state.emperor[w.id] ||= { name: w.name, vuong: 0, khanh: 0, nhiepScore: 0 });
      emp.name = w.name; emp.vuong += 1;
    }
    for (const [cohort, scores] of Object.entries(p.guild || {})) {
      const w = topEntry(scores);
      if (!w) continue;
      // Snapshot bang chủ/thành viên tại lúc chốt từ kho quân đoàn thật.
      const g = tx ? await tx.get("guilds", w.id).catch(() => null) : null;
      const leader = g?.leader || w.leader;
      const members = Array.isArray(g?.members) && g.members.length ? g.members : (w.members || []);
      (p.winners[cohort] ||= {}).guild = w.id;
      if (leader) grant(state, leader, p.guildName || p.name, "vuong-quan-doan", p.end, key);
      for (const mid of members) {
        if (mid !== leader) grant(state, mid, p.congName, "cong-quan-doan", p.end, key);
      }
    }
  }
  for (const [key, p] of Object.entries(state.khanh)) {
    if (p.settled || now < p.end) continue;
    p.settled = true;
    const w = topEntry(p.scores);
    if (!w) continue;
    p.winner = w.id;
    grant(state, w.id, p.name, "khanh", p.end, key);
    const emp = (state.emperor[w.id] ||= { name: w.name, vuong: 0, khanh: 0, nhiepScore: 0 });
    emp.name = w.name; emp.khanh += 1;
  }
}
export function emperorRanking(state) {
  return Object.entries(state.emperor || {})
    .map(([id, e]) => ({ id, name: e.name, vuong: e.vuong || 0, khanh: e.khanh || 0,
      points: (e.vuong || 0) + 2 * (e.khanh || 0), nhiepScore: e.nhiepScore || 0 }))
    .sort((a, b) => b.points - a.points || b.nhiepScore - a.nhiepScore || a.name.localeCompare(b.name));
}
function board(map, myId) {
  return Object.entries(map || {})
    .map(([id, e]) => ({ id, name: e.name, score: e.score, mine: id === myId }))
    .sort((a, b) => b.score - a.score).slice(0, 50);
}
const STATE_ID = "ev_phong_vuong_v1";

export async function eventAction(db, user, input, now = Date.now()) {
  const action = input.action;
  if (!["event_view", "event_spend"].includes(action)) fail("Thao tác sự kiện không hợp lệ.");
  const uid = user.$id;
  const createdAt = Date.parse(user.$createdAt || "") || now;
  const cohort = cohortOf(createdAt, now);
  return db.transaction(async (tx) => {
    const state = await tx.get("guilds", STATE_ID) || freshState();
    await settle(state, tx, now);
    state.profiles[uid] = { name: clean(user.name, 40) || "Người chơi", createdAt };
    let gained = 0;
    if (action === "event_spend") {
      const resource = clean(input.resource, 20);
      const act = ACTIONS.has(input.act) ? input.act : "spend";
      const amount = Number(input.amount);
      const receipt = clean(input.eventId, 80);
      if (!receipt) fail("Thiếu mã giao dịch sự kiện.");
      if (!state.receipts[receipt]) {
        gained = pointsFor(resource, amount);
        if (gained > 0) {
          state.receipts[receipt] = now;
          const vp = vuongPeriod(now);
          const def = VUONG_RULES[vp.index % 12];
          if (def.match(resource, act)) {
            const key = `vuong-${vp.index}`;
            const p = (state.periods[key] ||= { ...vp, personal: {}, guild: {} });
            const mine = ((p.personal[cohort.key] ||= {})[uid] ||= { name: state.profiles[uid].name, score: 0, updatedAt: now });
            mine.name = state.profiles[uid].name; mine.score += gained; mine.updatedAt = now;
            if (vp.personalName === "Nhiếp Chính Vương") {
              const emp = (state.emperor[uid] ||= { name: mine.name, vuong: 0, khanh: 0, nhiepScore: 0 });
              emp.name = mine.name; emp.nhiepScore += gained;
            }
            const member = await tx.get("guild_members", uid).catch(() => null);
            if (member?.guild) {
              const g = await tx.get("guilds", member.guild).catch(() => null);
              if (g) {
                const leaderCreated = state.profiles[g.leader]?.createdAt ?? g.createdAt ?? createdAt;
                const gCohort = cohortOf(leaderCreated, now);
                const ge = ((p.guild[gCohort.key] ||= {})[member.guild] ||=
                  { name: g.name, score: 0, updatedAt: now, leader: g.leader, members: g.members });
                ge.name = g.name; ge.leader = g.leader; ge.members = g.members;
                ge.score += gained; ge.updatedAt = now;
              }
            }
          }
          const kp = khanhPeriod(now);
          if (kp?.active) {
            const key = `khanh-${kp.index}`;
            const p = (state.khanh[key] ||= { ...kp, scores: {} });
            const mine = (p.scores[uid] ||= { name: state.profiles[uid].name, score: 0, updatedAt: now });
            mine.name = state.profiles[uid].name; mine.score += gained; mine.updatedAt = now;
          }
        }
      }
      // Dọn biên lai cũ để state không phình.
      const ids = Object.keys(state.receipts);
      if (ids.length > 5000) for (const id of ids.slice(0, ids.length - 5000)) delete state.receipts[id];
    }
    await tx.put("guilds", STATE_ID, state);
    const vp = vuongPeriod(now);
    const nextVp = vuongPeriod(vp.end + 1);
    const kp = khanhPeriod(now);
    const p = state.periods[`vuong-${vp.index}`];
    const member = await tx.get("guild_members", uid).catch(() => null);
    const myGuildId = member?.guild || "";
    const guildBoard = [];
    for (const [ck, scores] of Object.entries(p?.guild || {})) {
      for (const row of board(scores, myGuildId)) guildBoard.push({ ...row, cohort: ck });
    }
    guildBoard.sort((a, b) => b.score - a.score);
    const khanhState = kp ? state.khanh[`khanh-${kp.index}`] : null;
    return {
      gained, cohort,
      vuong: { ...vp, nextName: nextVp.personalName, nextGuildName: nextVp.guildName, nextStart: nextVp.start,
        personal: board(p?.personal?.[cohort.key], uid),
        guild: guildBoard.slice(0, 50), myGuildId },
      khanh: kp && { ...kp, board: board(khanhState?.scores, uid),
        showEmperorBeside: kp.active && kp.name === "Văn Võ Khanh" },
      emperor: emperorRanking(state).slice(0, 50),
      myTitles: state.titles[uid] || [],
      calendar: { vuong: PERSONAL_TITLES.map((name, i) => ({ name, guildName: GUILD_TITLES[i], cong: GUILD_TITLES[i].replace(/Vương$/, "Công"), rule: VUONG_RULES[i].rule })),
        khanh: KHANH_TITLES },
    };
  });
}
