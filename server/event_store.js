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
export const SEAL_DAILY = { "vuong-ca-nhan": 5, "vuong-quan-doan": 8, khanh: 15, "hoang-de": 30 };
export const EVENT_REWARDS = {
  personal: [{rank:1,gold:60,tickets:2,silver:5000},{rank:2,gold:40,tickets:1,silver:3000},
    {rank:3,gold:30,tickets:1,silver:2000},{rankFrom:4,rankTo:10,gold:15,silver:1000},
    {rankFrom:11,rankTo:50,gold:5,silver:500}],
  guildLeader: [{rank:1,gold:100,tickets:2,silver:10000},{rank:2,gold:50,tickets:1,silver:5000},
    {rank:3,gold:30,tickets:1,silver:3000},{rankFrom:4,rankTo:10,gold:15,silver:2000}],
  guildMember: [{rank:1,gold:100,tickets:2,silver:10000},{rank:2,gold:50,tickets:1,silver:5000},
    {rank:3,gold:30,tickets:1,silver:3000},{rankFrom:4,rankTo:10,gold:15,silver:2000}],
  khanh: [{rank:1,gold:300,tickets:5,silver:20000},{rank:2,gold:200,tickets:3,silver:12000},
    {rank:3,gold:150,tickets:2,silver:8000},{rankFrom:4,rankTo:10,gold:75,tickets:1,silver:4000},
    {rankFrom:11,rankTo:50,gold:25,silver:1000}],
  emperor: [{rank:1,gold:1000,tickets:10,skinTickets:5,silver:100000},{rank:2,gold:600,tickets:6,skinTickets:3,silver:60000},
    {rank:3,gold:400,tickets:4,skinTickets:2,silver:40000},{rankFrom:4,rankTo:10,gold:200,tickets:2,silver:20000}],
};
export const rewardFor = (table, rank) => table.find(r => r.rank === rank || (rank >= (r.rankFrom||99) && rank <= (r.rankTo||0))) || null;
export const cardBackIdFor = (kind, rank) => rank >= 1 && rank <= 3 ? `card_back_top_${String(kind).replace("vuong-quan-doan-thanh-vien","vuong-quan-doan")}_${rank}` : "";
export function withCardBack(reward, kind, rank, closeAt) {
  if (!reward) return reward;
  const id = cardBackIdFor(kind, rank);
  return id ? { ...reward, cardBack: { id, kind: String(kind).replace("vuong-quan-doan-thanh-vien","vuong-quan-doan"), rank, expiresAt: closeAt + 30 * DAY } } : reward;
}
export function activeCardBacks(member, now) {
  const timed = member?.cardBacksTimed && typeof member.cardBacksTimed === "object" ? member.cardBacksTimed : {};
  return Object.entries(timed).filter(([,exp]) => Number(exp) > now)
    .map(([id,expiresAt]) => ({ id, expiresAt: Number(expiresAt), daysLeft: Math.ceil((Number(expiresAt)-now)/DAY) }))
    .sort((a,b)=>b.expiresAt-a.expiresAt);
}
function grantMailReward(member, reward) {
  member.silver=(member.silver||0)+(reward.silver||0); member.gold=(member.gold||0)+(reward.gold||0);
  member.tickets=(member.tickets||0)+(reward.tickets||0); member.skinTickets=(member.skinTickets||0)+(reward.skinTickets||0);
  if (reward.cardBack?.id && reward.cardBack.expiresAt) {
    member.cardBacksTimed = member.cardBacksTimed && typeof member.cardBacksTimed === "object" ? member.cardBacksTimed : {};
    member.cardBacksTimed[reward.cardBack.id] = Math.max(Number(member.cardBacksTimed[reward.cardBack.id])||0, reward.cardBack.expiresAt);
    if (!member.equippedCardBack) member.equippedCardBack = reward.cardBack.id;
  }
}
const ranked = map => Object.entries(map || {}).map(([id,e])=>({id,...e}))
  .filter(e=>e.score>0).sort((a,b)=>b.score-a.score || a.updatedAt-b.updatedAt);
function mailReward(state, uid, period, kind, rank, reward, at) {
  if (!uid || !reward) return;
  const id = period + ":" + kind + ":" + rank + ":" + uid;
  const box = (state.mail ||= {})[uid] ||= [];
  if (!box.some(m => m.id === id)) box.push({ id, period, kind, rank, reward, at, claimed: false });
}
function sealMail(state, uid, id, kind, gold, at) {
  if (!uid || gold <= 0) return;
  const box = (state.mail ||= {})[uid] ||= [];
  if (!box.some(m => m.id === id))
    box.push({ id, period: "seal", kind, rank: 0, reward: { gold }, at, claimed: false });
}
// Phần tích trong trần 3 ngày tại mốc chốt (hết hạn/làm mới) gửi thư, biên lai riêng.
function chốtPhầnChờẤn(state, uid, seal, chốtAt, idPrefix) {
  const pending = Math.min(3, Math.floor((Math.min(chốtAt, seal.expiresAt) - seal.lastClaimAt) / DAY));
  if (pending > 0) sealMail(state, uid, `${idPrefix}:${seal.kind}:${seal.expiresAt}:${uid}`,
    seal.kind, pending * seal.dailyGold, chốtAt);
  return pending;
}
export function finalizeExpiredSeals(state, uid, now) {
  let changed = false;
  for (const seal of Object.values((state.seals || {})[uid] || {})) {
    if (now >= seal.expiresAt && !seal.expiryMailed) {
      chốtPhầnChờẤn(state, uid, seal, seal.expiresAt, "seal-expiry");
      seal.expiryMailed = true; seal.lastClaimAt = seal.expiresAt; changed = true;
    }
  }
  return changed;
}
function grantSeal(state, uid, kind, at) {
  if (!uid || !SEAL_DAILY[kind]) return;
  const seals = (state.seals ||= {})[uid] ||= {};
  const old = seals[kind];
  // Làm mới cùng loại: chốt phần chờ trong trần của Ấn cũ gửi thư trước, không xóa mất.
  if (old && !old.expiryMailed) chốtPhầnChờẤn(state, uid, old, at, "seal-refresh");
  // Cùng loại chỉ làm mới hạn 30 ngày, không cộng dồn KC/ngày.
  seals[kind] = { kind, dailyGold: SEAL_DAILY[kind], grantedAt: at,
    expiresAt: at + 30 * DAY, lastClaimAt: at };
}
const clean = (v, n) => typeof v === "string" ? v.trim().slice(0, n) : "";
const fail = (m) => { throw new Error(m); };

export function vuongPeriod(now) {
  const index = Math.max(0, Math.floor((now - VUONG_ANCHOR) / VUONG_PERIOD_MS));
  const start = VUONG_ANCHOR + index * VUONG_PERIOD_MS;
  const i = index % 12;
  const guildName = GUILD_TITLES[i];
  return { index, start, end: start + VUONG_PERIOD_MS, closeAt: start + VUONG_PERIOD_MS - 2*3600000, name: PERSONAL_TITLES[i], personalName: PERSONAL_TITLES[i], guildName, rule: VUONG_RULES[i].rule, congName: guildName.replace(/Vương$/, "Công") };
}
export function khanhPeriod(now) {
  // 01/03, 01/06, 01/09, 01/12 hằng năm từ 2027, mỗi kỳ 4 ngày, 8 tên xoay vòng.
  const d = new Date(now + ICT);
  for (let year = 2027; year <= d.getUTCFullYear() + 1; year++) {
    for (const month of [3, 6, 9, 12]) {
      const start = Date.UTC(year, month - 1, 1) - ICT;
      const index = (year - 2027) * 4 + [3, 6, 9, 12].indexOf(month);
      if (now >= start && now < start + KHANH_DURATION_MS) {
        return { index, start, end: start + KHANH_DURATION_MS, closeAt: start + KHANH_DURATION_MS - 2*3600000, name: KHANH_TITLES[index % 8], active: true };
      }
      if (start > now) return { index, start, end: start + KHANH_DURATION_MS, closeAt: start + KHANH_DURATION_MS - 2*3600000, name: KHANH_TITLES[index % 8], active: false };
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
  return { periods: {}, khanh: {}, titles: {}, emperor: {}, receipts: {}, profiles: {}, mail: {}, seals: {} };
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
  state.mail ||= {}; state.seals ||= {};
  let changed = false;
  for (const [key, p] of Object.entries(state.periods)) {
    const closeAt = p.closeAt || (p.end - 2*3600000);
    if (p.settled || now < closeAt) continue;
    p.settled = true; p.winners = {}; changed = true;
    for (const [cohort, scores] of Object.entries(p.personal || {})) {
      const rows = ranked(scores);
      rows.slice(0, 50).forEach((w, i) =>
        mailReward(state, w.id, key + ":" + cohort, "vuong-ca-nhan", i + 1, withCardBack(rewardFor(EVENT_REWARDS.personal, i + 1), "vuong-ca-nhan", i + 1, closeAt), closeAt));
      const w = rows[0]; if (!w) continue;
      p.winners[cohort] = { personal: w.id, score: w.score };
      grant(state, w.id, p.personalName || p.name, "vuong-ca-nhan", closeAt, key);
      grantSeal(state, w.id, "vuong-ca-nhan", closeAt);
      const emp = (state.emperor[w.id] ||= { name: w.name, vuong: 0, khanh: 0, nhiepScore: 0 });
      emp.name = w.name; emp.vuong += 1;
    }
    for (const [cohort, scores] of Object.entries(p.guild || {})) {
      const rows = ranked(scores);
      for (const [i, w] of rows.slice(0, 10).entries()) {
        const rank = i + 1;
        const g = tx ? await tx.get("guilds", w.id).catch(() => null) : null;
        const leader = w.leader || g?.leader; // bang chủ lúc chốt, đổi sau không chuyển Ấn
        mailReward(state, leader, key + ":" + cohort, "vuong-quan-doan", rank, withCardBack(rewardFor(EVENT_REWARDS.guildLeader, rank), "vuong-quan-doan", rank, closeAt), closeAt);
        const memberReward = rewardFor(EVENT_REWARDS.guildMember, rank);
        const contributors = Object.entries(w.contributors || {}).filter(([,v]) => v > 0).map(([id]) => id);
        if (memberReward && contributors.length) {
          for (const mid of contributors) if (mid !== leader)
            mailReward(state, mid, key + ":" + cohort, "vuong-quan-doan-thanh-vien", rank,
              withCardBack({ ...memberReward }, "vuong-quan-doan", rank, closeAt), closeAt);
        }
        const fundByRank = {1:1000,2:600,3:400};
        const fund = fundByRank[rank] || (rank<=10?200:0);
        if (g && fund) {
          const cap = 2 * [4200,13500,40000,80000,143000,232000,360000,537000,795000][Math.min(8,(g.level||1)-1)] || 1000000;
          g.fund = Math.min((g.level||1) >= 10 ? 1000000 : cap, (g.fund||0) + fund);
          if (tx) await tx.put("guilds", w.id, g);
        }
        if (rank === 1) {
          (p.winners[cohort] ||= {}).guild = w.id;
          if (leader) { grant(state, leader, p.guildName || p.name, "vuong-quan-doan", closeAt, key);
            grantSeal(state, leader, "vuong-quan-doan", closeAt); }
          for (const mid of contributors) if (mid !== leader) grant(state, mid, p.congName, "cong-quan-doan", closeAt, key);
        }
      }
    }
  }
  for (const [key, p] of Object.entries(state.khanh)) {
    const closeAt = p.closeAt || (p.end - 2*3600000);
    if (p.settled || now < closeAt) continue;
    p.settled = true; changed = true;
    const rows = ranked(p.scores);
    rows.slice(0, 50).forEach((w, i) =>
      mailReward(state, w.id, key, "khanh", i + 1, withCardBack(rewardFor(EVENT_REWARDS.khanh, i + 1), "khanh", i + 1, closeAt), closeAt));
    const w = rows[0];
    if (w) {
      p.winner = w.id;
      grant(state, w.id, p.name, "khanh", closeAt, key);
      grantSeal(state, w.id, "khanh", closeAt);
      const emp = (state.emperor[w.id] ||= { name: w.name, vuong: 0, khanh: 0, nhiepScore: 0 });
      emp.name = w.name; emp.khanh += 1;
    }
    if (p.name === "Văn Võ Khanh" && !p.emperorSettled) {
      p.emperorSettled = true;
      emperorRanking(state).filter(e => e.points > 0).slice(0, 10).forEach((e, i) => {
        mailReward(state, e.id, key, "hoang-de", i + 1, withCardBack(rewardFor(EVENT_REWARDS.emperor, i + 1), "hoang-de", i + 1, closeAt), closeAt);
        if (i === 0) { grant(state, e.id, "Hoàng Đế", "hoang-de", closeAt, key); grantSeal(state, e.id, "hoang-de", closeAt); }
      });
    }
  }
  return changed;
}
// Dọn blob: kỳ đã chốt cũ, thư đã nhận cũ, danh hiệu trần, profiles mồ côi,
// biên lai cũ. Thư chưa nhận và danh hiệu mới nhất luôn giữ.
export function pruneEventState(state, now, keepUid = "") {
  let changed = false;
  const vpIndex = vuongPeriod(now).index;
  for (const key of Object.keys(state.periods || {})) {
    const idx = Number(key.replace("vuong-", ""));
    if (state.periods[key].settled && Number.isFinite(idx) && idx < vpIndex - 3) {
      delete state.periods[key]; changed = true;
    }
  }
  const khanhKeys = Object.keys(state.khanh || {}).sort((a, b) => Number(a.replace("khanh-", "")) - Number(b.replace("khanh-", "")));
  for (const key of khanhKeys.slice(0, Math.max(0, khanhKeys.length - 2))) {
    if (state.khanh[key].settled) { delete state.khanh[key]; changed = true; }
  }
  for (const [uid, box] of Object.entries(state.mail || {})) {
    const kept = (box || []).filter(m => !m.claimed || now - (m.at || 0) < 30 * DAY);
    if (kept.length !== (box || []).length) { state.mail[uid] = kept; changed = true; }
    if (!kept.length) { delete state.mail[uid]; changed = true; }
  }
  for (const [uid, list] of Object.entries(state.titles || {})) {
    if ((list || []).length > 100) { state.titles[uid] = list.slice(-100); changed = true; }
  }
  for (const [key, at] of Object.entries(state.receipts || {})) {
    if (now - at > 90 * DAY) { delete state.receipts[key]; changed = true; }
  }
  const sealIds = Object.keys(state.sealReceipts || {});
  if (sealIds.length > 5000) {
    for (const id of sealIds.slice(0, sealIds.length - 5000)) delete state.sealReceipts[id];
    changed = true;
  }
  const profiles = state.profiles || {};
  if (Object.keys(profiles).length > 2000) {
    const referenced = new Set([keepUid, ...Object.keys(state.emperor || {}),
      ...Object.keys(state.mail || {}), ...Object.keys(state.titles || {}),
      ...Object.keys(state.seals || {})]);
    for (const p of Object.values(state.periods || {})) {
      for (const scores of Object.values(p.personal || {})) for (const id of Object.keys(scores)) referenced.add(id);
      for (const scores of Object.values(p.guild || {})) for (const entry of Object.values(scores)) {
        if (entry.leader) referenced.add(entry.leader);
        for (const id of Object.keys(entry.contributors || {})) referenced.add(id);
        for (const id of entry.members || []) referenced.add(id);
      }
      for (const w of Object.values(p.winners || {})) { if (w.personal) referenced.add(w.personal); }
    }
    for (const p of Object.values(state.khanh || {})) for (const id of Object.keys(p.scores || {})) referenced.add(id);
    for (const uid of Object.keys(profiles)) if (!referenced.has(uid)) { delete profiles[uid]; changed = true; }
  }
  return changed;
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
  if (!["event_view", "event_spend", "event_mail_claim", "event_seal_claim", "event_mail_claim_all", "event_card_back_equip"].includes(action)) fail("Thao tác sự kiện không hợp lệ.");
  const uid = user.$id;
  const createdAt = Date.parse(user.$createdAt || "") || now;
  const cohort = cohortOf(createdAt, now);
  return db.transaction(async (tx) => {
    const state = await tx.get("guilds", STATE_ID) || freshState();
    let dirty = await settle(state, tx, now);
    if (finalizeExpiredSeals(state, uid, now)) dirty = true;
    // Ghi bù cờ legacy trước prune: thư đã nhận mà chưa có cờ bền.
    for(const [u,box] of Object.entries(state.mail||{})) if(box.some(m=>m.id==="tan_thu_gift"&&m.claimed)&&!(state.welcomeMail||={})[u]){state.welcomeMail[u]=now;dirty=true;}
    if (pruneEventState(state, now, uid)) dirty = true;
    const box0=((state.mail||={})[uid]||=[]); state.mail[uid]=box0;
    if(!(state.welcomeMail||={})[uid]&&!box0.some(m=>m.id==="tan_thu_gift")){box0.push({id:"tan_thu_gift",title:"Quà Tân Thủ Tướng Quân",reward:{silver:5000,tickets:1},claimed:false,at:now});dirty=true;}
    const profileName = clean(user.name, 40) || "Người chơi";
    if (state.profiles[uid]?.name !== profileName || state.profiles[uid]?.createdAt !== createdAt) {
      state.profiles[uid] = { name: profileName, createdAt }; dirty = true;
    }
    let gained = 0;
    const walletDelta = { silver: 0, gold: 0, tickets: 0, skinTickets: 0, tokens: 0, shards: 0, chests: 0, wood: 0, materials: {} };
    if (action === "event_spend") {
      const resource = clean(input.resource, 20);
      const act = ACTIONS.has(input.act) ? input.act : "spend";
      const amount = Number(input.amount);
      const receipt = clean(input.eventId, 80);
      if (!receipt) fail("Thiếu mã giao dịch sự kiện.");
      if (!state.receipts[receipt]) {
        // CHỐNG GIAN LẬN: điểm chỉ sinh khi server tự trừ tài nguyên thật
        // trong cùng transaction. amount client gửi chỉ là số muốn tiêu,
        // kiểm chứng với số dư server; không đủ thì không điểm, không trừ.
        if (now >= vuongPeriod(now).closeAt) gained = 0;
        else {
          const spendMember = await tx.get("guild_members", uid).catch(() => null)
            || { name: state.profiles[uid].name, silver: 0, gold: 0, tickets: 0, tokens: 0 };
          const field = { silver: "silver", diamond: "gold", ticket: "tickets", token: "tokens",
            shard: "shardPool", chest: "chests", wood: "wood" }[resource];
          const want = Math.floor(amount);
          if ((!field && resource !== "material") || !Number.isFinite(want) || want <= 0)
            fail("Tài nguyên này chưa có kho server để trừ, không tính điểm Phong Vương.");
          // Số dư CHỈ từ sổ delta server tự cộng/trừ, không seed prefs.
          if (resource === "material") {
            spendMember.materials = spendMember.materials || {};
            let total = Object.values(spendMember.materials).reduce((a, v) => a + Math.max(0, v || 0), 0);
            if (total < want) fail("Tài nguyên server không đủ để tính điểm Phong Vương.");
            let left = want;
            for (const k of Object.keys(spendMember.materials)) {
              const take = Math.min(left, Math.max(0, spendMember.materials[k] || 0));
              if (take > 0) { spendMember.materials[k] -= take; walletDelta.materials[k] = -take; left -= take; }
              if (!left) break;
            }
          } else {
            const balance = Math.max(0, spendMember[field] || 0);
            if (balance < want) fail("Tài nguyên server không đủ để tính điểm Phong Vương.");
            spendMember[field] = (spendMember[field] || 0) - want;
            walletDelta[field === "shardPool" ? "shards" : field] = -want;
          }
          await tx.put("guild_members", uid, spendMember);
          gained = pointsFor(resource, want);
        }
        if (gained > 0) {
          dirty = true;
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
                (ge.contributors ||= {})[uid] = (ge.contributors[uid] || 0) + gained;
              }
            }
          }
          const kp = khanhPeriod(now);
          if (kp?.active && now < kp.closeAt) {
            const key = `khanh-${kp.index}`;
            const p = (state.khanh[key] ||= { ...kp, scores: {} });
            const mine = (p.scores[uid] ||= { name: state.profiles[uid].name, score: 0, updatedAt: now });
            mine.name = state.profiles[uid].name; mine.score += gained; mine.updatedAt = now;
          }
        }
      }
      // Dọn biên lai cũ để state không phình.
      const ids = Object.keys(state.receipts);
      if (ids.length > 5000) { dirty = true; for (const id of ids.slice(0, ids.length - 5000)) delete state.receipts[id]; }
    }
    let claimedMail = null, sealClaimedGold = 0;
    if (action === "event_card_back_equip") {
      const member = await tx.get("guild_members", uid).catch(() => null) || {};
      const id = clean(input.cardBackId, 80);
      if (id && !activeCardBacks(member, now).some(x => x.id === id)) fail("Lưng bài không còn hiệu lực.");
      member.equippedCardBack = id || "default";
      await tx.put("guild_members", uid, member); dirty = true;
    }
    if (action === "event_mail_claim" || action === "event_seal_claim" || action === "event_mail_claim_all") {
      const member = await tx.get("guild_members", uid).catch(() => null) || { name: state.profiles[uid].name, silver: 0, gold: 0, tickets: 0, skinTickets: 0 };
      if (action === "event_mail_claim_all") {
        claimedMail=[];
        for(const mail of ((state.mail||={})[uid]||[])){ if(mail.claimed)continue; mail.claimed=true; if(mail.id==="tan_thu_gift")(state.welcomeMail||={})[uid]=now; claimedMail.push(mail);
          grantMailReward(member, mail.reward); }
        // Ấn cùng transaction
        for (const seal of Object.values((state.seals ||= {})[uid] || {})) { if(now>=seal.expiresAt)continue;
          const elapsedDays=Math.floor((now-seal.lastClaimAt)/DAY); const days=Math.min(3,elapsedDays);
          if(days>0){sealClaimedGold+=days*seal.dailyGold; seal.lastClaimAt=elapsedDays>3?now-((now-seal.lastClaimAt)%DAY):seal.lastClaimAt+days*DAY;} }
        member.gold=(member.gold||0)+sealClaimedGold;
      } else if (action === "event_mail_claim") {
        const box = (state.mail ||= {})[uid] || [];
        const mail = box.find(m => m.id === clean(input.mailId, 160));
        if (!mail) fail("Thư thưởng không tồn tại.");
        if (!mail.claimed) {
          mail.claimed = true; if(mail.id==="tan_thu_gift")(state.welcomeMail||={})[uid]=now; claimedMail = mail;
          grantMailReward(member, mail.reward);
        } else claimedMail = { ...mail, duplicate: true };
      } else {
        const reqId = clean(input.requestId, 80);
        const sealReceipts = (state.sealReceipts ||= {});
        if (reqId && sealReceipts[uid + ":" + reqId] !== undefined) {
          sealClaimedGold = sealReceipts[uid + ":" + reqId];
        } else {
        for (const seal of Object.values((state.seals ||= {})[uid] || {})) {
          if (now >= seal.expiresAt) continue;
          const elapsedDays = Math.floor((now - seal.lastClaimAt) / DAY);
          const days = Math.min(3, elapsedDays);
          if (days > 0) {
            sealClaimedGold += days * seal.dailyGold;
            // Trần 3 ngày thật: vượt trần phần vượt mất, bấm lại ngay nhận 0,
            // giữ phần lẻ chưa đủ ngày.
            seal.lastClaimAt = elapsedDays > 3
              ? now - ((now - seal.lastClaimAt) % DAY)
              : seal.lastClaimAt + days * DAY;
          }
        }
        member.gold = (member.gold||0) + sealClaimedGold;
        if (reqId) sealReceipts[uid + ":" + reqId] = sealClaimedGold;
        }
      }
      await tx.put("guild_members", uid, member); dirty = true;
    }
    // event_view chỉ đọc khi không settle/không dọn/không đổi profile.
    if (dirty) await tx.put("guilds", STATE_ID, state);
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
    const mySeals = Object.values((state.seals || {})[uid] || {}).map(seal => ({ ...seal,
        active: now < seal.expiresAt,
        daysLeft: Math.max(0, Math.ceil((seal.expiresAt - now) / DAY)),
        claimableGold: now < seal.expiresAt
          ? Math.min(3, Math.floor((now - seal.lastClaimAt) / DAY)) * seal.dailyGold : 0 }));
    const phase = now < vp.closeAt ? "running" : "settled";
    return {
      gained, walletDelta, cohort, serverNowMs: now, serverTime: now,
      closeAtMs: vp.closeAt, phase, nextStartMs: nextVp.start,
      khanhCloseAtMs: kp ? kp.closeAt : null,
      sealTotals: { claimableGold: mySeals.reduce((a,x)=>a+x.claimableGold,0),
        dailyGold: mySeals.filter(x=>x.active).reduce((a,x)=>a+x.dailyGold,0),
        activeCount: mySeals.filter(x=>x.active).length },
      vuong: { ...vp, closeAtMs: vp.closeAt, phase, nextStartMs: nextVp.start,
        nextName: nextVp.personalName, nextGuildName: nextVp.guildName, nextStart: nextVp.start,
        personal: board(p?.personal?.[cohort.key], uid),
        guild: guildBoard.slice(0, 50), myGuildId },
      khanh: kp && { ...kp, closeAtMs: kp.closeAt,
        phase: !kp.active ? "upcoming" : now < kp.closeAt ? "running" : "settled",
        board: board(khanhState?.scores, uid),
        showEmperorBeside: kp.active && kp.name === "Văn Võ Khanh" },
      emperor: emperorRanking(state).slice(0, 50),
      myTitles: state.titles[uid] || [],
      rewards: EVENT_REWARDS, sealDaily: SEAL_DAILY,
      mail: ((state.mail || {})[uid] || []).filter(m => !m.claimed),
      claimedMail, sealClaimedGold,
      cardBacks: activeCardBacks(member, now),
      equippedCardBack: activeCardBacks(member, now).some(x => x.id === member?.equippedCardBack) ? member.equippedCardBack : "default",
      mySeals,
      calendar: { vuong: PERSONAL_TITLES.map((name, i) => ({ name, guildName: GUILD_TITLES[i], cong: GUILD_TITLES[i].replace(/Vương$/, "Công"), rule: VUONG_RULES[i].rule })),
        khanh: KHANH_TITLES },
    };
  });
}
