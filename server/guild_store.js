import { MAX_HERO_ID } from "./hero_catalog.js";
import { isFakeAdminTitle } from "./chat_title_guard.js";
// Quân Đoàn v2 — server là nguồn sự thật (contract: ~/workspace/quan-doan-thi-cong/contract.md).
// Số kinh tế theo Hộ Bộ chốt 2026-12-26, không tự đổi ở đây.
// Mọi mutation đoàn + ví + quỹ nằm trong một transaction Appwrite; gửi đôi
// chặn bằng requestId/khóa tự nhiên; vai trò đọc từ dữ liệu server.
import { pvpRecordFromHistory } from "./leaderboard_store.js";
import { normalizeHeroLevels } from "./hero_level_store.js";
import { normalizeChronicle, normalizeChronicleProgress, normalizeChronicleGold, chronicleClaim, chronicleView } from "./chronicle_store.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { classifyGuild, THRESHOLDS } from "./guild_directory.js"; // G08 DD22/DD225
const DAY = 86400000;
const ICT = 7 * 3600000;
const GUILD_PAGE_SIZE = 25;
const GUILD_ID = /^g_[A-Z0-9]{3,4}$/;
const clean = (value, length) => typeof value === "string" ? value.trim().slice(0, length) : "";
const fail = message => { throw new Error(message); };
const int = n => Number.isSafeInteger(n) ? n : 0;
const nonNeg = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;

export const GUILD_ECONOMY = {
  donateTiers: [
    { silver: 100, contrib: 20, fund: 10 },
    { silver: 300, contrib: 50, fund: 25 },
    { silver: 600, contrib: 90, fund: 40 },
  ],
  taskContrib: 15, taskFund: 10, taskMaxClaimPerDay: 4,
  weeklyTaskTarget: 20, weeklyTaskReward: 100,
  bossTiers: [
    { tier: 1, unlockLevel: 1, hp: 8820, cost: 500, rewardFund: 800, contribPerDamage: 0.04, contribCap: 30 },
    { tier: 2, unlockLevel: 2, hp: 19110, cost: 1100, rewardFund: 1750, contribPerDamage: 0.06, contribCap: 40 },
    { tier: 3, unlockLevel: 3, hp: 38220, cost: 2200, rewardFund: 3500, contribPerDamage: 0.07, contribCap: 50 },
    { tier: 4, unlockLevel: 5, hp: 76440, cost: 4400, rewardFund: 7000, contribPerDamage: 0.09, contribCap: 60 },
    { tier: 5, unlockLevel: 7, hp: 152880, cost: 8800, rewardFund: 14000, contribPerDamage: 0.1, contribCap: 70 },
  ],
  bossFreeTurns: 3,
  bossBuyPrices: [{ silver: 500 }, { gold: 15 }, { gold: 30 }],
  upgradeCosts: [4200, 13500, 40000, 80000, 143000, 232000, 360000, 537000, 795000], // Lv1->2 ... Lv9->10
  maxLevel: 10, newGuildFund: 500,
  shop: [
    { id: "material_common", label: "5 vật liệu phổ thông tự chọn", price: 160, unlockLevel: 1, choices: ["dong_do", "sat_lam_son"], grant: { materials: 5 } },
    { id: "material_rare", label: "2 vật liệu hiếm tự chọn", price: 400, unlockLevel: 1, choices: ["go_lim", "tram_huong"], grant: { materials: 2 } },
    { id: "hero_shards", label: "5 mảnh tướng tự chọn", price: 600, unlockLevel: 1, choices: "hero", grant: { shards: 5 } },
    { id: "command_token", label: "1 Lệnh Bài", price: 800, unlockLevel: 2, grant: { tokens: 1 } },
    { id: "ngoc_ty", label: "1 Ngọc Tỷ Vỡ", price: 1200, unlockLevel: 3, grant: { materials: 1 }, fixedChoice: "ngoc_ty" },
    { id: "hero_ticket", label: "1 Vé Tướng", price: 1600, unlockLevel: 2, grant: { tickets: 1 } },
    { id: "skin_ticket", label: "1 Vé Skin", price: 2400, unlockLevel: 3, grant: { skinTickets: 1 } },
  ],
};
// Khóa danh tính mảnh Khu Đổi = danh sách 100 mới: tướng đã nối dùng
// heroId (gồm Hồng Bàng 101-110), tướng chưa nối dùng khóa ngân hàng
// 1000+poolIndex như Thần Điện. Mã cũ ngoài danh sách bị chặn.
export const GUILD_SHOP_HERO_SHARD_KEYS = Object.freeze(
  HERO_POOL_100.map(e => e.heroId > 0 ? e.heroId : 1000 + e.poolIndex));
const GUILD_SHOP_HERO_BY_KEY = new Map(
  HERO_POOL_100.map(e => [e.heroId > 0 ? e.heroId : 1000 + e.poolIndex, e]));
export const GUILD_TASKS = [
  { id: "play_match", label: "Chơi 1 trận bất kỳ" },
  { id: "win_match", label: "Thắng 1 trận bất kỳ" },
  { id: "military_quest", label: "Hoàn thành 1 Quân Lệnh" },
  { id: "shard", label: "Xin mảnh hoặc tặng mảnh 1 lần" },
  { id: "checkin_open", label: "Điểm danh và mở trang Quân Đoàn" },
];
export const guildCapacity = level => 10 + 5 * (Math.min(GUILD_ECONOMY.maxLevel, Math.max(1, int(level) || 1)) - 1);
export const guildDeputyCap = level => level >= 5 ? 3 : level >= 3 ? 2 : 1;
export const guildFundCap = level => level >= GUILD_ECONOMY.maxLevel ? 1000000 : 2 * GUILD_ECONOMY.upgradeCosts[level - 1];
export function guildWeek(now) { return Math.floor((now + ICT + 3 * DAY) / (7 * DAY)); }
export const guildDay = now => Math.floor((now + ICT) / DAY);

function freshMember(user) {
  return { name: clean(user?.name, 40), guild: "", role: "", joinedAt: 0, bossPoints: 0,
    silver: 0, gold: 0, tickets: 0, skinTickets: 0, tokens: 0, shards: {}, materials: {},
    contrib: {}, daily: null, weekly: null, receipts: {}, asked: 0, received: 0, askedDay: -1 };
}
function ensureDaily(m, now) {
  const day = guildDay(now);
  if (!m.daily || m.daily.day !== day) {
    m.daily = { day, donatedTier: 0, tasksDone: {}, tasksClaimed: {}, taskFlags: {}, bossFreeUsed: 0, bossBought: 0, bossBoughtUsed: 0 };
  }
  if (m.askedDay !== day) { m.askedDay = day; m.asked = 0; m.received = 0; }
  return m.daily;
}
function ensureWeekly(m, now) {
  const week = guildWeek(now);
  if (!m.weekly || m.weekly.week !== week) m.weekly = { week, tasksDoneCount: 0, weeklyTaskClaimed: false, shop: {} };
  return m.weekly;
}
// Ghi sự kiện nhiệm vụ từ phía server (hook nội bộ, không nhận từ client).
export function recordGuildTaskEvent(member, event, now = Date.now()) {
  if (!member || typeof member !== "object") return member;
  const daily = ensureDaily(member, now);
  const done = id => { daily.tasksDone[id] = true; };
  if (event === "play_match") done("play_match");
  else if (event === "win_match") { done("play_match"); done("win_match"); }
  else if (event === "military_quest") done("military_quest");
  else if (event === "shard") done("shard");
  else if (event === "checkin") { daily.taskFlags.checkin = true; if (daily.taskFlags.opened) done("checkin_open"); }
  else if (event === "guild_open") { daily.taskFlags.opened = true; if (daily.taskFlags.checkin) done("checkin_open"); }
  return member;
}
function parsePref(v) { try { return typeof v === "string" ? JSON.parse(v) : (v || {}); } catch { return {}; } }
// Ví authoritative: số dư gốc seed MỘT LẦN từ prefs (có trần), sau đó khóa;
// khả dụng = walletBase + sổ delta (silver/gold). Sửa prefs sau seed vô tác dụng.
function ensureWalletBase(m) { m.walletBase = { silver: 0, gold: 0, seeded: true }; return m.walletBase; } // Phương án B: xóa số dư cũ, chỉ delta server
export const availableSilver = m => int(m.silver);
export const availableGold = m => int(m.gold);
function walletView(m) {
  return { silver: int(m.silver), gold: int(m.gold), tickets: int(m.tickets),
    skinTickets: int(m.skinTickets), tokens: int(m.tokens),
    shards: (m.shards&&typeof m.shards==="object"&&!Array.isArray(m.shards))?m.shards:{}, heroLevels:normalizeHeroLevels(m.heroLevels), ownedHeroes:Array.isArray(m.ownedHeroes)?[...new Set(m.ownedHeroes.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(x=>Number.isInteger(x)&&x>=1&&x<=148))]:[], materials: m.materials || {},
    availableSilver: availableSilver(m), availableGold: availableGold(m) };
}
function addFund(g, amount) {
  const cap = guildFundCap(g.level);
  g.fund = Math.max(0, Math.min(cap, nonNeg(g.fund) + amount));
  return g.fund;
}
function guildLog(g, uid, type, amount, note, now) {
  g.log = Array.isArray(g.log) ? g.log : [];
  g.log.unshift({ at: now, uid, type, amount, balance: nonNeg(g.fund), note: clean(note, 80) });
  g.log = g.log.slice(0, 50);
}
function migrateGuild(g, now) {
  if (g.migratedV2) return g;
  const count = Array.isArray(g.members) ? g.members.length : 0;
  g.level = Math.min(GUILD_ECONOMY.maxLevel, 1 + Math.ceil(Math.max(0, count - 10) / 5));
  g.fund = GUILD_ECONOMY.newGuildFund;
  g.deputies = Array.isArray(g.deputies) ? g.deputies : [];
  g.boss = null; g.bossCooldownUntil = 0; g.log = [];
  g.migratedV2 = true;
  guildLog(g, g.leader || "", "migrate", g.fund, "Chuyển đổi Quân Đoàn hệ mới", now);
  return g;
}
function migrateMember(m, now) {
  if (m.migratedV2) return m;
  m.contrib = (m.contrib && typeof m.contrib === "object") ? m.contrib : {};
  // Điểm tuần cũ đổi 1:1 thành CHCN đoàn hiện tại, trần 2000, một lần.
  if (m.guild && nonNeg(m.points) > 0) m.contrib[m.guild] = (m.contrib[m.guild] || 0) + Math.min(2000, nonNeg(m.points));
  m.points = 0; m.claimed = [];
  m.skinTickets = nonNeg(m.skinTickets); m.tokens = nonNeg(m.tokens);
  m.materials = (m.materials && typeof m.materials === "object") ? m.materials : {};
  m.receipts = (m.receipts && typeof m.receipts === "object") ? m.receipts : {};
  m.migratedV2 = true;
  return m;
}
async function receiptId(uid, match) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid + "|" + match));
  return "r" + Array.from(new Uint8Array(bytes).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
}
// Biên lai dùng chung nhiều hệ, phải phân biệt namespace khi tỉa:
// - marketday:<ngày>:... là BỘ ĐẾM trần chợ (giá trị = số lượng), không phải timestamp;
//   chỉ xóa khi ngày trong khóa cũ hơn 3 ngày, spam không phá được trần ngày.
// - gacha:... giá trị {heroId, at}: không tỉa theo tuổi/số lượng, replay mọi mốc vẫn duplicate.
// - namespace bảo vệ (checkin/dailyquest/merit/questprog/market/giftcode) giữ 90 ngày theo timestamp.
// - trần số lượng chỉ tỉa biên lai guild thường, không bao giờ xóa namespace bảo vệ.
const PROTECTED_RECEIPT = /^(marketday:|gacha:|checkin:|checkin_milestone:|dailyquest:|merit|questprog:|market:|giftcode)/;
export function pruneReceipts(m, now = Date.now()) {
  if (!m.receipts) return;
  const today = new Date(now + 7*3600000).toISOString().slice(0,10);
  for (const k of Object.keys(m.receipts)) { if (k.includes("undefined")) { delete m.receipts[k]; continue; }
    const v = m.receipts[k];
    if (k.startsWith("marketday:")) {
      const day = k.split(":")[1] || "";
      if (day && day < new Date(now - 3*86400000 + 7*3600000).toISOString().slice(0,10)) delete m.receipts[k];
    } else if (k.startsWith("gacha:")) {
      // giữ nguyên: biên lai quay tướng trả phí, replay không được quay lại
    } else if (typeof v === "number" && v > 1e12 && now - v > 90*86400000) {
      delete m.receipts[k];
    }
  }
  const ordinary = Object.keys(m.receipts).filter(k => !PROTECTED_RECEIPT.test(k));
  if (ordinary.length > 2000) for (const k of ordinary.slice(0, ordinary.length - 2000)) delete m.receipts[k];
}

const ACTIONS = ["view", "create", "join", "leave", "request", "donate", "match",
  "guild_donate_silver", "guild_task_claim", "guild_task_weekly_claim", "guild_shop_buy",
  "guild_boss_summon", "guild_boss_cancel", "guild_boss_start", "guild_boss_buy_turn",
  "craft_view","craft_recipe","chronicle_view","chronicle_claim","chronicle_gold_claim","chronicle_progress_record","tran_bao_buy","guild_upgrade", "guild_deputy_set", "guild_announce", "guild_join_mode", "guild_welcome", "guild_application_decide", "guild_kick", "guild_transfer", "guild_application_cancel"];

// Khóa boss 1 người/lúc, bận báo rõ tự bấm lại, không hàng chờ (Bệ hạ chốt).
function setContribTransfer(mem, from, kind, now) {
  const have = nonNeg(mem.contrib[from]);
  const amount = kind === "leave" ? Math.min(1000, Math.floor(have / 2)) : Math.min(2000, have);
  mem.contrib[from] = have - amount;
  mem.contribTransfer = { from, amount, kind, at: now, frozenUntil: now + 30 * 86400000 };
  mem.guildCooldown = kind === "dissolve" ? null
    : { until: now + 86400000, oldGuild: from, oldUntil: now + (kind === "kick" ? 7 : 3) * 86400000 };
  (mem.guildMail ||= []).push({ at: now, kind, from, amount, frozen: have - amount,
    cooldownUntil: mem.guildCooldown?.until || 0, oldGuildUntil: mem.guildCooldown?.oldUntil || 0 });
  mem.guildMail = mem.guildMail.slice(-20);
  return amount;
}
function applyContribTransfer(mem, guildId, now) {
  const t = mem.contribTransfer; if (!t) return 0;
  mem.contribTransfer = null;
  if (t.from === guildId) return 0; // quay lại đoàn cũ: phần đóng băng còn nguyên, không nhân đôi
  mem.contrib[guildId] = nonNeg(mem.contrib[guildId]) + t.amount;
  (mem.contribLog ||= []).push({ from: t.from, to: guildId, amount: t.amount, kind: t.kind, at: now });
  return t.amount;
}
function checkGuildCooldown(mem, guildId, now) {
  const c = mem.guildCooldown; if (!c) return;
  if (guildId === c.oldGuild && now < c.oldUntil) fail("Chưa hết thời gian chờ quay lại Quân Đoàn cũ.");
  if (guildId !== c.oldGuild && now < c.until) fail("Chưa hết thời gian chờ vào Quân Đoàn mới (24 giờ).");
}
// Attempt chưa vào trận: ân hạn 2 phút để join, quá hạn mở khóa và chưa mất lượt.
// Đã vào trận: khóa tối đa 10 phút (AFK bị AI thay sau 40+15s, rớt mạng ân hạn
// 120s rồi AI kết trận -> settle mở khóa ngay khi trận kết thúc).
export const BOSS_JOIN_GRACE_MS = 2 * 60000;
export const BOSS_LOCK_MS = 10 * 60000;
// Hết hạn: chưa xác nhận quá ân hạn join, hoặc đã xác nhận quá 10 phút từ confirmedAt.
export function bossAttemptExpired(a, now = Date.now()) {
  if (!a || a.settled) return true;
  return a.confirmedAt ? now - Number(a.confirmedAt) >= BOSS_LOCK_MS
                       : now - Number(a.startedAt || 0) >= BOSS_JOIN_GRACE_MS;
}
export function bossLockAttempt(attempts, now = Date.now()) {
  return Object.values(attempts || {}).find(a => a && !bossAttemptExpired(a, now)) || null;
}
function chargeBossTurn(m, attempt) {
  if (!attempt || attempt.turnCharged !== false) return true; // attempt cũ đã trừ ở start
  const d = m.daily;
  if (d.day !== attempt.day) { attempt.turnCharged = true; return true; }
  if (d.bossFreeUsed < GUILD_ECONOMY.bossFreeTurns) d.bossFreeUsed++;
  else if (d.bossBoughtUsed < d.bossBought) d.bossBoughtUsed++;
  else return false;
  attempt.turnCharged = true;
  return true;
}
export async function guildAction(db, user, input, match = null, now = Date.now()) {
  const uid = user.$id, action = input.action;
  if (action === "directory") {
    const cursor = input.cursor ?? "";
    if (typeof cursor !== "string" || (cursor && !GUILD_ID.test(cursor))) fail("Mốc danh sách quân đoàn không hợp lệ.");
    const out = await db.directory(cursor);
    // G08: is_mine từ sổ thành viên phía server, client không tự khai;
    // nhãn "Đang ở đoàn" chỉ khi đúng đoàn của mình.
    const me = await db.get("guild_members", uid).catch(() => null);
    for (const gd of out.guilds || []) gd.is_mine = !!me?.guild && gd.id === me.guild;
    return out;
  }
  if (action === "chest") fail("Rương tuần đã bỏ, hãy làm nhiệm vụ Quân Đoàn để nhận cống hiến.");
  if (!ACTIONS.includes(action)) fail("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const readMember = async id => {
      const raw = await tx.get("guild_members", id);
      const m = raw && typeof raw === "object" ? { ...freshMember(user), ...raw } : freshMember(user);
      migrateMember(m, now); ensureDaily(m, now); ensureWeekly(m, now);
      return m;
    };
    const m = await readMember(uid);
    if (user.$createdAt) m.accountCreatedAt = Date.parse(user.$createdAt) || m.accountCreatedAt;
    ensureWalletBase(m, user);
    { const prefs = user?.prefs || {};
      m.identity = { avatar: clean(prefs.avatar ?? prefs.avatarPath, 120),
        title: isFakeAdminTitle(prefs.title) ? "" : clean(prefs.title, 60),
        wings: clean(prefs.wings ?? prefs.wing ?? prefs.equippedWing, 60),
        level: Math.max(0, int(Number(prefs.level)) || 0) }; }
    let guildId = m.guild || (action === "join" ? clean(input.guild, 36) : "");
    if (guildId && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,35}$/.test(guildId)) fail("Mã quân đoàn không hợp lệ.");
    let g = guildId ? await tx.get("guilds", guildId) : null;
    if (g) migrateGuild(g, now);
    const requestId = clean(input.requestId, 80);
    const receiptKey = requestId ? action + ":" + requestId : "";
    const alreadyApplied = receiptKey && m.receipts[receiptKey];
    if (receiptKey && !alreadyApplied && action !== "match") {
      m.receiptRate = m.receiptRate || { start: now, count: 0 };
      if (now - m.receiptRate.start >= 60000) m.receiptRate = { start: now, count: 0 };
      if (++m.receiptRate.count > 120) fail("Thao tác quá nhanh, chờ một phút.");
    }
    if ((action === "guild_announce" || action === "guild_join_mode" || action === "guild_welcome") && !alreadyApplied) {
      m.actionRate = m.actionRate || {};
      if (now - (m.actionRate[action] || 0) < 10000) fail("Thao tác quá nhanh, chờ 10 giây.");
      m.actionRate[action] = now;
    }
    const markReceipt = () => { if (receiptKey) { m.receipts[receiptKey] = now; pruneReceipts(m, now); } };
    const requireGuild = () => { if (!m.guild || !g) fail("Bạn chưa có quân đoàn."); };
    const contribOf = () => nonNeg(m.contrib[m.guild]);
    let extra = {};
    m.lastActiveAt = now;
    if (g && m.guild) {
      g.memberActive = g.memberActive || {};
      for (const id of g.members) if (!g.memberActive[id]) g.memberActive[id] = now; // ân hạn: tính vắng từ lần ghi nhận đầu
      g.memberActive[uid] = now;
      const leaderActive = g.memberActive[g.leader] || now;
      const absentMs = now - leaderActive;
      if (g.leader !== uid && absentMs >= 10 * 86400000 && g.members.length > 1) {
        const cands = g.members.filter(id => id !== g.leader && now - (g.memberActive[id] || 0) <= 7 * 86400000)
          .sort((a, b) => ((g.memberActive[b] || 0) - (g.memberActive[a] || 0)) || ((g.deputies || []).includes(b) - (g.deputies || []).includes(a)));
        if (cands.length) {
          const old = g.leader; g.leader = cands[0];
          g.deputies = (g.deputies || []).filter(id => id !== cands[0] && id !== old);
          guildLog(g, cands[0], "auto_transfer", 0, old, now);
          extra.autoTransferred = { from: old, to: cands[0] };
          const nl = await readMember(cands[0]); nl.role = "LEADER"; await tx.put("guild_members", cands[0], nl);
        }
      }
    }

    if (action === "view") {
      recordGuildTaskEvent(m, "guild_open", now);
      await tx.put("guild_members", uid, m);
      if (g && g.migratedV2) await tx.put("guilds", guildId, g);
    } else if (alreadyApplied && action !== "match") {
      extra = { duplicate: true };
    } else if (action === "tran_bao_buy") {
      const PACKS={hero_pack_1:{silver:7000,tickets:1},hero_pack_10:{silver:63000,gold:50,tickets:10},skin_pack_1:{silver:10000,skinTickets:1},skin_pack_10:{silver:90000,gold:80,skinTickets:10}};
      const pack=Object.hasOwn(PACKS,input.packId)?PACKS[input.packId]:null; if(!pack) fail("Gói không hợp lệ.");
      const week=guildWeek(now); if(m.tranBaoWeek?.week!==week)m.tranBaoWeek={week,tickets:0,skinTickets:0};
      const useGold=input.payWith==="gold"; if(useGold&&!pack.gold)fail("Gói này không bán bằng Kim Cương.");
      if(useGold){if(availableGold(m)<pack.gold)fail("Không đủ Kim Cương."); m.gold=int(m.gold)-pack.gold;}
      else{if(availableSilver(m)<pack.silver)fail("Không đủ Bạc."); m.silver=int(m.silver)-pack.silver;}
      if(pack.tickets){m.tickets=int(m.tickets)+pack.tickets;m.tranBaoWeek.tickets+=pack.tickets;}
      if(pack.skinTickets){m.skinTickets=int(m.skinTickets)+pack.skinTickets;m.tranBaoWeek.skinTickets+=pack.skinTickets;}
      extra={tranBao:{packId:input.packId,silver:useGold?0:-pack.silver,gold:useGold?-pack.gold:0,tickets:pack.tickets||0,skinTickets:pack.skinTickets||0,week:m.tranBaoWeek}}; markReceipt();
    } else if (action === "craft_view" || action === "craft_recipe") {
      const RECIPES={shard_box:{cost:{dong_do:25,sat_lam_son:15},silver:2000},dynasty_summon:{cost:{go_lim:8,tram_huong:8},silver:1500},skin_ticket:{cost:{ngoc_ty:3,tram_huong:12}},card_back_dong_son:{cost:{dong_do:20,go_lim:10},unique:true},avatar_frame_bach_dang:{cost:{ngoc_ty:2,go_lim:15},silver:3000,unique:true},title_doc_chien:{cost:{sat_lam_son:15,tram_huong:15},unique:true}};
      const week=guildWeek(now); if(m.craftWeek?.week!==week) m.craftWeek={week,counts:{}};
      if(action==="craft_recipe"){
        const id=clean(input.recipeId,40), r=RECIPES[id]; if(!r) fail("Công thức không tồn tại.");
        if(r.unique && ((m.craftUniqueMarks||[]).includes(id) || (m.cosmetics||[]).includes(id))) fail("Đã mở khóa.");
        if(availableSilver(m)<(r.silver||0)) fail("Chưa đủ Bạc.");
        for(const [mat,n] of Object.entries(r.cost)) if(nonNeg(m.materials[mat])<n) fail("Thiếu vật liệu "+mat+".");
        if(id==="shard_box"){const h=(typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN); if(!Number.isInteger(h)||h<1||h>MAX_HERO_ID) fail("Hãy chọn tướng.");}
        if(id==="dynasty_summon" && !["Trưng Vương / Văn Lang","Ngô – Đinh – Tiền Lê","Lý","Trần"].includes(input.era)) fail("Hãy chọn triều đại.");
        for(const [mat,n] of Object.entries(r.cost)) m.materials[mat]=nonNeg(m.materials[mat])-n;
        m.silver=int(m.silver)-(r.silver||0);
        m.craftWeek.counts[id]=nonNeg(m.craftWeek.counts[id])+1;
        if(id==="shard_box"){const h=(typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN); if(!Number.isInteger(h)||h<1||h>MAX_HERO_ID) fail("Hãy chọn tướng."); m.shards[h]=nonNeg(m.shards[h])+10; extra={granted:{shards:{[h]:10}}};}
        else if(id==="skin_ticket"){m.skinTickets=nonNeg(m.skinTickets)+1; extra={granted:{skinTickets:1}};}
        else if(id==="dynasty_summon"){const eras={"Trưng Vương / Văn Lang":[1,21],"Ngô – Đinh – Tiền Lê":[22,37],"Lý":[38,47],"Trần":[48,75]}; const p=eras[input.era]; if(!p) fail("Hãy chọn triều đại."); const h=p[0]+Math.floor(Math.random()*(p[1]-p[0]+1)); m.shards[h]=nonNeg(m.shards[h])+15; extra={granted:{heroId:h,shards:{[h]:15}}};}
        else if(id==="card_back_dong_son"){m.craftUniqueMarks=[...(m.craftUniqueMarks||[]),id]; m.tickets=nonNeg(m.tickets)+2; extra={granted:{tickets:2}};}
        else if(id==="avatar_frame_bach_dang"){m.craftUniqueMarks=[...(m.craftUniqueMarks||[]),id]; m.skinTickets=nonNeg(m.skinTickets)+2; extra={granted:{skinTickets:2}};}
        else if(id==="title_doc_chien"){m.craftUniqueMarks=[...(m.craftUniqueMarks||[]),id]; m.pendingShards=nonNeg(m.pendingShards)+20; extra={granted:{pendingShards:20}};}
        else {m.cosmetics=[...(m.cosmetics||[]),id]; extra={granted:{cosmetic:id}};}
        (m.craftLog||=[]).push({recipeId:id,cost:r.cost,silver:r.silver||0,at:now}); if(m.craftLog.length>MAX_HERO_ID)m.craftLog=m.craftLog.slice(-100);
        markReceipt();
      } else extra={craft:{materials:m.materials,week:m.craftWeek,recipes:RECIPES}};
    } else if (action.startsWith("chronicle_")) {
      // Một chuẩn Sử Ký roster100; đường chính /expedition qua chronicleAction
      // (đọc thêm sổ Công Huân), nhánh này giữ tương thích guildAction nội bộ.
      if (action === "chronicle_claim" || action === "chronicle_gold_claim") {
        extra = chronicleClaim(m, input, { now });
        if (!extra.duplicate) markReceipt();
      } else if (action === "chronicle_view" || action === "chronicle_progress_record") {
        const v = chronicleView(m, { now });
        extra = { chronicle: v.chronicle, chronicleVersion: v.chronicleVersion,
          chronicleProgress: v.chronicleProgress, chronicleGold: v.chronicleGold,
          chronicleClaims: v.chronicleClaims };
      } else fail("Thao tác Sử Ký không hợp lệ.");
    } else if (action === "create" || action === "join") {
      if (m.guild) fail("Bạn đã có quân đoàn.");
      if (action === "create") {
        const name = clean(input.name, 40), tag = clean(input.tag, 4).toUpperCase();
        if (name.length < 2 || !/^[A-Z0-9]{3,4}$/.test(tag) || String(input.tag).trim().length > 4) fail("Nhập tên và thẻ 3–4 chữ hoặc số.");
        guildId = "g_" + tag; g = await tx.get("guilds", guildId);
        if (g) fail("Thẻ đã được dùng.");
        g = { name, tag, leader: uid, deputies: [], members: [], banner: "dong_son", createdAt: now,
          level: 1, fund: GUILD_ECONOMY.newGuildFund, boss: null, bossCooldownUntil: 0, log: [], migratedV2: true };
        guildLog(g, uid, "create", g.fund, "Lập Quân Đoàn, cấp quỹ mở boss", now);
      }
      if (!g || !Array.isArray(g.members)) fail("Quân đoàn không tồn tại.");
      migrateGuild(g, now);
      if (action === "join" && g.joinMode === "approve") {
        g.applications = (g.applications || []).filter(a => a.uid !== uid && now - a.at < 7 * 86400000);
        g.applications.push({ uid, name: m.name, message: clean(input.message, 60), at: now });
        await tx.put("guilds", guildId, g); await tx.put("guild_members", uid, m);
        return { ok: true, applicationPending: true, guild: { id: guildId, name: g.name } };
      }
      if (g.members.length >= guildCapacity(g.level)) fail("Quân đoàn đã đầy.");
      checkGuildCooldown(m, guildId, now);
      g.members.push(uid); m.guild = guildId; m.joinedAt = now;
      applyContribTransfer(m, guildId, now);
      m.role = g.leader === uid ? "LEADER" : (g.deputies.includes(uid) ? "DEPUTY" : "MEMBER");
      if (m.contrib[guildId] === undefined) m.contrib[guildId] = 0;
      markReceipt();
    } else if (action === "leave") {
      requireGuild();
      g.members = g.members.filter(id => id !== uid);
      g.deputies = (g.deputies || []).filter(id => id !== uid);
      if (g.leader === uid && g.members.length) {
        const next = g.deputies.find(id => g.members.includes(id)) || g.members[0];
        g.leader = next; g.deputies = g.deputies.filter(id => id !== next);
        const leader = await readMember(next); leader.role = "LEADER";
        await tx.put("guild_members", next, leader);
      }
      guildLog(g, uid, "leave", 0, "Rời Quân Đoàn", now);
      setContribTransfer(m, guildId, g.members.length ? "leave" : "dissolve", now);
      m.guild = ""; m.role = "";
      markReceipt();
    } else if (action === "request") {
      requireGuild();
      const hero = input.hero;
      if (m.asked || !Number.isInteger(hero) || hero < 1 || hero > 100) fail("Mỗi ngày được xin một loại mảnh trong quân đoàn.");
      m.asked = hero; recordGuildTaskEvent(m, "shard", now); markReceipt();
    } else if (action === "donate") {
      requireGuild();
      if (input.to === uid || !g.members.includes(input.to)) fail("Người nhận phải là đồng đội trong quân đoàn.");
      const other = await readMember(input.to), hero = other.asked;
      // Backfill thành viên cũ thiếu joinedAt (trước khi có trường này):
      // coi đã vào đoàn từ ngày lập đoàn, tối thiểu đủ 3 ngày để không thưởng 0 vĩnh viễn.
      for (const mem of [m, other]) {
        if (!mem.joinedAt) mem.joinedAt = Math.min(g.createdAt || now - 3 * 86400000, now - 3 * 86400000);
        if (!mem.accountCreatedAt) mem.accountCreatedAt = Math.min(mem.joinedAt, now - 7 * 86400000);
      }
      if (!hero || other.received >= 5 || hero !== input.hero) fail("Yêu cầu đã đủ hoặc đã đổi.");
      const balance = (m.shards[hero] || 0); // phương án B: chỉ delta server, bỏ prefs.heroShards
      // Mảnh vừa được tặng khóa tặng lại 7 ngày (dùng nâng cấp bình thường).
      const locks = ((m.shardLocks ||= {})[hero] || []).filter(l => l.until > now);
      m.shardLocks[hero] = locks;
      const locked = locks.reduce((a, l) => a + l.count, 0);
      if (balance - locked < 1) fail("Bạn chưa có mảnh này để tặng (mảnh vừa nhận đang khóa tặng lại 7 ngày).");
      m.shards[hero] = (m.shards[hero] || 0) - 1; other.shards[hero] = (other.shards[hero] || 0) + 1;
      ((other.shardLocks ||= {})[hero] ||= []).push({ count: 1, until: now + 7 * 86400000 });
      other.received++;
      // Thưởng tặng mảnh Hộ Bộ: 20 Bạc, trần 3 lần/60 ngày, 3 người khác nhau,
      // ngược trong 7 ngày không thưởng, tuổi tài khoản >=7 ngày và vào đoàn >=3 ngày cả hai.
      const dayKey = guildDay(now);
      const sd = (m.shardDonate ||= { day: dayKey, rewardedTo: [], history: [] });
      if (sd.day !== dayKey) { sd.day = dayKey; sd.rewardedTo = []; }
      sd.history = (sd.history || []).filter(h => now - h.at < 7 * 86400000);
      const reverse = ((other.shardDonate?.history) || []).some(h => h.to === uid && now - h.at < 7 * 86400000);
      const accountAgeOk = (created) => created && now - created >= 7 * 86400000;
      const guildAgeOk = (joined) => joined && now - joined >= 3 * 86400000;
      const eligible = sd.rewardedTo.length < 3 && !sd.rewardedTo.includes(input.to) && !reverse
        && accountAgeOk(Date.parse(user.$createdAt || "") || m.accountCreatedAt)
        && accountAgeOk(other.accountCreatedAt)
        && guildAgeOk(m.joinedAt) && guildAgeOk(other.joinedAt);
      if (eligible) { m.silver = int(m.silver) + 20; sd.rewardedTo.push(input.to); }
      sd.history.push({ to: input.to, at: now });
      recordGuildTaskEvent(m, "shard", now);
      await tx.put("guild_members", input.to, other); markReceipt();
    } else if (action === "match") {
      if (!match || !match.matchId || !match.finishedAt) fail("Chưa xác nhận kết quả trận.");
      const id = await receiptId(uid, match.matchId);
      if (!await tx.get("guilds", id)) {
        if (match.lootEligible) recordGuildTaskEvent(m, match.won ? "win_match" : "play_match", now);
        { let bp = nonNeg(match.bossPoints);
          if (bp > 0) { const dayKey = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
            if (m.bossDay?.day !== dayKey) m.bossDay = { day: dayKey, count: 0, points: 0 };
            if (m.bossDay.count >= 3) bp = match.won ? 15 : 3;
            bp = Math.min(bp, Math.max(0, 220 - m.bossDay.points));
            m.bossDay.count++; m.bossDay.points += bp; }
          m.bossPoints = nonNeg(m.bossPoints) + bp; }
        // Chống cày rank: thắng nhờ đối thủ bỏ sớm hoặc thắng lặp cùng một
        // bộ tài khoản đối thủ trong ngày Việt Nam bị giảm điểm. Thua vẫn
        // -10 để tài khoản phụ hiến điểm cũng tự tụt hạng. opponentAccountIds
        // do server suy từ ghế thật, không nhận từ client.
        let pvpRankFactor = 1, pvpRepeatWins = 0;
        if (match.pvpRankEligible === true && match.won) {
          const oppIds = [...new Set((Array.isArray(match.opponentAccountIds) ? match.opponentAccountIds : [])
            .map((x) => String(x || "")).filter((x) => x && x !== uid))].sort();
          const oppCount = Math.max(oppIds.length, Math.floor(Number(match.opponentCount) || 0));
          const earlyAbandoned = Math.min(oppCount, Math.max(0, Math.floor(Number(match.earlyAbandonedOpponentCount) || 0)));
          if (oppCount > 0 && earlyAbandoned >= oppCount) pvpRankFactor = Math.min(pvpRankFactor, 0.2); // tất cả bỏ sớm: +5
          else if (earlyAbandoned > 0) pvpRankFactor = Math.min(pvpRankFactor, 0.5); // một phần bỏ sớm: +12
          if (oppIds.length) {
            const dayKey = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
            if (!m.pvpRankDay || m.pvpRankDay.day !== dayKey
              || !m.pvpRankDay.winsByOpponent || typeof m.pvpRankDay.winsByOpponent !== "object") {
              m.pvpRankDay = { day: dayKey, winsByOpponent: {} };
            }
            const key = oppIds.join(",");
            pvpRepeatWins = nonNeg(m.pvpRankDay.winsByOpponent[key]);
            // Thắng 1-2 trận/ngày cùng bộ đối thủ: trọn; trận 3-4: nửa; từ trận 5: 0.
            if (pvpRepeatWins >= 4) pvpRankFactor = 0;
            else if (pvpRepeatWins >= 2) pvpRankFactor = Math.min(pvpRankFactor, 0.5);
            m.pvpRankDay.winsByOpponent[key] = pvpRepeatWins + 1;
            const keys = Object.keys(m.pvpRankDay.winsByOpponent);
            if (keys.length > 200) for (const k of keys.slice(0, keys.length - 200)) delete m.pvpRankDay.winsByOpponent[k];
          }
        }
        const nominalDelta = match.pvpRankEligible === true
          ? (match.won ? Math.floor(25 * pvpRankFactor) : -10) : 0;
        const rankBefore = nonNeg(m.pvpRank);
        m.pvpRank = Math.max(0, rankBefore + nominalDelta); // rank PvP server, chỉ trận PvP thật
        m.pvpRankCaoNhat = Math.max(nonNeg(m.pvpRankCaoNhat), m.pvpRank); // quân hàm không tụt khi rank tụt
        const pvpRankDelta = m.pvpRank - rankBefore; // delta thật khớp sổ (sàn 0)
        extra = { pvpRankDelta, pvpRankFactor, pvpRepeatWins };
        if (match.pvpRankEligible === true) {
          // Bộ đếm thắng/thua PvP trọn đời cho Bảng Vàng; sổ cũ seed một lần
          // từ lịch sử trận đã ghi, biên lai trận chặn cộng đôi.
          if (!m.pvpRecordSeeded) {
            const seed = pvpRecordFromHistory(m);
            m.pvpWins = seed.wins; m.pvpLosses = seed.losses; m.pvpRecordSeeded = true;
          }
          if (match.won) m.pvpWins = nonNeg(m.pvpWins) + 1;
          else m.pvpLosses = nonNeg(m.pvpLosses) + 1;
        }
        if (match.lootEligible) for (const d of (match.lootDrops||[])) if (["dong_do","sat_lam_son","go_lim","tram_huong","ngoc_ty"].includes(d.itemId)) { m.materials[d.itemId]=nonNeg(m.materials[d.itemId])+Math.min(10,nonNeg(d.count)); }
        await tx.put("guilds", id, { receipt: true, modeId: String(match.modeId || ""),
          seat: Number(match.seat) || 0, opponentSeats: Array.isArray(match.opponentSeats) ? match.opponentSeats : [],
          won: !!match.won, pvpRankDelta, at: now });
      } else extra = { pvpRankDelta: 0, duplicate: true };
      await tx.put("guild_members", uid, m);
      return true;
    } else if (action === "guild_donate_silver") {
      requireGuild();
      const tier = GUILD_ECONOMY.donateTiers.find(t => t.silver === Number(input.tier));
      if (!tier) fail("Mức nộp Bạc không hợp lệ (100/300/600).");
      if (m.daily.donatedTier) fail("Hôm nay bạn đã nộp Bạc rồi, mai nộp tiếp nhé.");
      if (availableSilver(m) < tier.silver) fail("Không đủ Bạc để nộp mức này.");
      m.silver = int(m.silver) - tier.silver;
      m.contrib[m.guild] = contribOf() + tier.contrib;
      addFund(g, tier.fund); m.daily.donatedTier = tier.silver;
      guildLog(g, uid, "donate_silver", tier.fund, "Nộp " + tier.silver + " Bạc", now);
      extra = { granted: { contrib: tier.contrib, fund: tier.fund } }; markReceipt();
    } else if (action === "guild_task_claim") {
      requireGuild();
      const task = GUILD_TASKS.find(t => t.id === input.taskId);
      if (!task) fail("Nhiệm vụ không hợp lệ.");
      if (!m.daily.tasksDone[task.id]) fail("Nhiệm vụ chưa hoàn thành.");
      if (m.daily.tasksClaimed[task.id]) fail("Nhiệm vụ này đã nhận thưởng hôm nay.");
      const claimedCount = Object.keys(m.daily.tasksClaimed).length;
      if (claimedCount >= GUILD_ECONOMY.taskMaxClaimPerDay) fail("Hôm nay đã nhận đủ 4 nhiệm vụ Quân Đoàn.");
      m.daily.tasksClaimed[task.id] = true;
      m.weekly.tasksDoneCount = nonNeg(m.weekly.tasksDoneCount) + 1;
      m.contrib[m.guild] = contribOf() + GUILD_ECONOMY.taskContrib;
      addFund(g, GUILD_ECONOMY.taskFund);
      extra = { granted: { contrib: GUILD_ECONOMY.taskContrib, fund: GUILD_ECONOMY.taskFund } }; markReceipt();
    } else if (action === "guild_task_weekly_claim") {
      requireGuild();
      if (m.weekly.weeklyTaskClaimed) fail("Mốc nhiệm vụ tuần này đã nhận rồi.");
      if (nonNeg(m.weekly.tasksDoneCount) < GUILD_ECONOMY.weeklyTaskTarget) fail("Chưa đủ 20 nhiệm vụ Quân Đoàn trong tuần.");
      m.weekly.weeklyTaskClaimed = true;
      m.contrib[m.guild] = contribOf() + GUILD_ECONOMY.weeklyTaskReward;
      extra = { granted: { contrib: GUILD_ECONOMY.weeklyTaskReward, fund: 0 } }; markReceipt();
    } else if (action === "guild_shop_buy") {
      requireGuild();
      const item = GUILD_ECONOMY.shop.find(s => s.id === input.itemId);
      if (!item) fail("Vật phẩm không hợp lệ.");
      if (g.level < item.unlockLevel) fail("Quân Đoàn cần Lv" + item.unlockLevel + " để đổi vật phẩm này.");
      const used = nonNeg(m.weekly.shop[item.id]);
      let choice = item.fixedChoice || clean(input.choice, 40);
      let heroEntry = null;
      if (item.choices === "hero") {
        const hero = typeof input.choice === "number" || typeof input.choice === "string"
          ? Number(input.choice) : NaN;
        heroEntry = Number.isInteger(hero) ? GUILD_SHOP_HERO_BY_KEY.get(hero) : null;
        if (!heroEntry) fail("Hãy chọn tướng thuộc danh sách 100 mới để nhận mảnh.");
        choice = hero;
      } else if (Array.isArray(item.choices) && !item.choices.includes(choice)) fail("Hãy chọn loại vật liệu.");
      const contribBefore = contribOf();
      if (contribBefore < item.price) fail("Không đủ cống hiến cá nhân.");
      m.contrib[m.guild] = contribBefore - item.price;
      m.weekly.shop[item.id] = used + 1;
      const grantedItems = {};
      if (item.grant.materials) { m.materials[choice] = nonNeg(m.materials[choice]) + item.grant.materials;
        grantedItems.materials = { [choice]: item.grant.materials }; }
      if (item.grant.shards) { m.shards[choice] = nonNeg(m.shards[choice]) + item.grant.shards;
        grantedItems.shards = { [choice]: item.grant.shards }; }
      if (item.grant.tokens) { m.tokens = nonNeg(m.tokens) + item.grant.tokens; grantedItems.tokens = item.grant.tokens; }
      if (item.grant.tickets) { m.tickets = int(m.tickets) + item.grant.tickets; grantedItems.tickets = item.grant.tickets; }
      if (item.grant.skinTickets) { m.skinTickets = nonNeg(m.skinTickets) + item.grant.skinTickets;
        grantedItems.skinTickets = item.grant.skinTickets; }
      const shopDelta = { itemId: item.id, label: item.label, choice, price: item.price,
        contribBefore, contribAfter: m.contrib[m.guild], granted: grantedItems,
        ...(heroEntry ? { poolIndex: heroEntry.poolIndex, heroName: heroEntry.name,
          faction: heroEntry.faction, factionName: heroEntry.factionName,
          playable: heroEntry.heroId > 0 } : {}),
        ...(requestId ? { receiptId: requestId } : {}) };
      extra = { granted: shopDelta, shopDelta }; markReceipt();
    } else if (action === "guild_boss_summon") {
      requireGuild();
      if (g.leader !== uid && !(g.deputies || []).includes(uid)) fail("Chỉ Quân đoàn trưởng/phó mới triệu hồi boss.");
      const tier = GUILD_ECONOMY.bossTiers.find(t => t.tier === Number(input.tier));
      if (!tier) fail("Bậc boss không hợp lệ.");
      if (g.level < tier.unlockLevel) fail("Quân Đoàn cần Lv" + tier.unlockLevel + " để triệu hồi boss bậc " + tier.tier + ".");
      if (g.boss?.state === "alive") fail("Boss đang sống, diệt xong mới triệu hồi tiếp.");
      if (now < nonNeg(g.bossCooldownUntil)) fail("Boss vừa bị hủy, hãy chờ hết thời gian hồi triệu hồi.");
      if (nonNeg(g.fund) < tier.cost) fail("Cống hiến Quân đoàn không đủ để triệu hồi boss.");
      g.fund = nonNeg(g.fund) - tier.cost;
      // Lưu attempt boss cũ chưa settle để trận đang đánh không mất cống hiến khi summon ghi đè.
      if (g.boss?.attempts) { g.bossArchive = g.bossArchive || {};
        for (const [aid, at] of Object.entries(g.boss.attempts)) g.bossArchive[aid] = { ...at, tier: g.boss.tier }; const _ak=Object.keys(g.bossArchive); if(_ak.length>200) for(const k of _ak.slice(0,_ak.length-200)) delete g.bossArchive[k]; }
      g.boss = { instanceId: "b" + now.toString(36) + Math.floor(Math.random() * 1e6).toString(36),
        tier: tier.tier, hp: tier.hp, maxHp: tier.hp, state: "alive",
        summonedAt: now, summonedBy: uid, damageBy: {}, attempts: {} };
      guildLog(g, uid, "boss_summon", -tier.cost, "Triệu hồi boss bậc " + tier.tier, now);
      markReceipt();
    } else if (action === "guild_boss_cancel") {
      requireGuild();
      if (g.leader !== uid) fail("Chỉ Quân đoàn trưởng mới hủy boss.");
      if (g.boss?.state !== "alive") fail("Không có boss đang sống để hủy.");
      if (now - nonNeg(g.boss.summonedAt) < 48 * 3600000) fail("Boss chưa đủ 48 giờ, chưa hủy được.");
      g.boss.state = "cancelled"; g.bossCooldownUntil = now + 24 * 3600000;
      guildLog(g, uid, "boss_cancel", 0, "Hủy boss bậc " + g.boss.tier + " (không hoàn quỹ)", now);
      markReceipt();
    } else if (action === "guild_boss_start") {
      requireGuild();
      if (g.boss?.state !== "alive") fail("Chưa có boss đang sống để khiêu chiến.");
      const busyAttempt = bossLockAttempt(g.boss.attempts, now);
      if (busyAttempt) fail("Boss đang có người đánh, hãy thử lại sau."); // khóa nguyên tử, không trừ lượt, không xếp hàng
      const d = m.daily;
      // Lượt chỉ mất khi thật vào trận (xác nhận ở guildBossAttemptInfo/settle);
      // start chỉ kiểm còn lượt và giữ chỗ 2 phút.
      if (d.bossFreeUsed >= GUILD_ECONOMY.bossFreeTurns && d.bossBoughtUsed >= d.bossBought)
        fail("Hết lượt đánh boss hôm nay, hãy mua thêm lượt.");
      const attemptId = "a" + now.toString(36) + Math.floor(Math.random() * 1e9).toString(36);
      g.boss.attempts[attemptId] = { uid, day: d.day, settled: false, damage: 0, startedAt: now, turnCharged: false };
      extra = { attemptId, bossInstanceId: g.boss.instanceId, tier: g.boss.tier, hp: g.boss.hp, maxHp: g.boss.maxHp, checkDelayMs: 2000 };
      markReceipt();
    } else if (action === "guild_boss_buy_turn") {
      requireGuild();
      if (g.boss?.state !== "alive") fail("Chỉ mua lượt khi đang có boss.");
      const d = m.daily;
      if (d.bossFreeUsed < GUILD_ECONOMY.bossFreeTurns) fail("Còn lượt miễn phí, đánh hết rồi hãy mua thêm."); if (d.bossBought >= 3) fail("Đã mua đủ 3 lượt boss hôm nay.");
      const price = GUILD_ECONOMY.bossBuyPrices[Math.min(d.bossBought, GUILD_ECONOMY.bossBuyPrices.length - 1)];
      if (price.silver) {
        if (availableSilver(m) < price.silver) fail("Không đủ Bạc mua lượt.");
        m.silver = int(m.silver) - price.silver;
      } else {
        if (availableGold(m) < price.gold) fail("Không đủ Kim Cương mua lượt.");
        m.gold = int(m.gold) - price.gold;
      }
      d.bossBought++;
      extra = { granted: { boughtTurn: d.bossBought, price } }; markReceipt();
    } else if (action === "guild_upgrade") {
      requireGuild();
      if (g.leader !== uid) fail("Chỉ Quân đoàn trưởng mới nâng cấp Quân Đoàn.");
      if (g.level >= GUILD_ECONOMY.maxLevel) fail("Quân Đoàn đã đạt cấp tối đa.");
      const cost = GUILD_ECONOMY.upgradeCosts[g.level - 1];
      if (nonNeg(g.fund) < cost) fail("Cống hiến Quân đoàn không đủ để nâng cấp.");
      g.fund = nonNeg(g.fund) - cost; g.level++;
      guildLog(g, uid, "upgrade", -cost, "Nâng Quân Đoàn lên Lv" + g.level, now);
      extra = { granted: { level: g.level, capacity: guildCapacity(g.level) } }; markReceipt();
    } else if (action === "guild_deputy_set") {
      requireGuild();
      if (g.leader !== uid) fail("Chỉ Quân đoàn trưởng mới bổ nhiệm/gỡ phó.");
      const target = clean(input.uid, 100);
      if (!target || target === uid || !g.members.includes(target)) fail("Người được chọn phải là thành viên Quân Đoàn.");
      g.deputies = Array.isArray(g.deputies) ? g.deputies : [];
      const other = await readMember(target);
      if (input.deputy) {
        if (!g.deputies.includes(target) && g.deputies.length >= guildDeputyCap(g.level))
          fail("Cấp Quân Đoàn hiện tại tối đa " + guildDeputyCap(g.level) + " phó.");
        if (!g.deputies.includes(target)) g.deputies.push(target);
        other.role = "DEPUTY";
      } else {
        g.deputies = g.deputies.filter(id => id !== target);
        other.role = "MEMBER";
      }
      await tx.put("guild_members", target, other); markReceipt();
    } else if (action === "guild_announce") {
      requireGuild();
      if (g.leader !== uid && !(g.deputies || []).includes(uid))
        fail("Chỉ trưởng/phó mới sửa thông báo Quân Đoàn.");
      g.announcement = { text: clean(input.text, 200), by: uid, at: now };
      extra = { announcement: g.announcement }; markReceipt();
    } else if (action === "guild_join_mode") {
      requireGuild(); if (g.leader !== uid) fail("Chỉ trưởng mới đổi chế độ gia nhập.");
      g.joinMode = input.mode === "approve" ? "approve" : "open"; guildLog(g, uid, "join_mode", 0, g.joinMode, now); markReceipt();
    } else if (action === "guild_welcome") {
      // G08 DD22: cờ đón tân thủ tự nguyện, chỉ trưởng bật/tắt; huy hiệu
      // directory còn phải đủ sống/>=2 hoạt động/còn chỗ mới hiện.
      requireGuild(); if (g.leader !== uid) fail("Chỉ trưởng mới đổi cờ đón tân thủ.");
      g.welcomeNewcomers = input.enabled === true; guildLog(g, uid, "welcome", 0, g.welcomeNewcomers ? "on" : "off", now); markReceipt();
    } else if (action === "guild_application_decide") {
      requireGuild(); if (g.leader !== uid && !(g.deputies || []).includes(uid)) fail("Chỉ trưởng/phó mới duyệt đơn.");
      const app = (g.applications || []).find(a => a.uid === input.applicant);
      if (!app) fail("Đơn không còn tồn tại.");
      g.applications = g.applications.filter(a => a.uid !== input.applicant);
      if (input.accept) {
        if (g.members.length >= guildCapacity(g.level)) fail("Quân đoàn đã đầy.");
        const other = await readMember(input.applicant);
        if (other.guild) fail("Người xin đã vào đoàn khác.");
        checkGuildCooldown(other, guildId, now);
        g.members.push(input.applicant); other.guild = guildId; other.joinedAt = now; other.role = "MEMBER";
        applyContribTransfer(other, guildId, now);
        if (other.contrib[guildId] === undefined) other.contrib[guildId] = 0;
        await tx.put("guild_members", input.applicant, other);
      }
      guildLog(g, uid, input.accept ? "application_accept" : "application_reject", 0, input.applicant, now); markReceipt();
    } else if (action === "guild_kick") {
      requireGuild(); const target = input.target;
      if (!g.members.includes(target) || target === g.leader) fail("Không đuổi được người này.");
      if (g.leader !== uid && !(g.deputies || []).includes(uid)) fail("Chỉ trưởng/phó mới đuổi thành viên.");
      if (g.leader !== uid && (g.deputies || []).includes(target)) fail("Phó không đuổi được phó.");
      g.members = g.members.filter(id => id !== target);
      g.deputies = (g.deputies || []).filter(id => id !== target);
      const other = await readMember(target); setContribTransfer(other, guildId, "kick", now); other.guild = ""; other.role = "";
      await tx.put("guild_members", target, other);
      guildLog(g, uid, "kick", 0, target, now); markReceipt();
    } else if (action === "guild_transfer") {
      requireGuild(); if (g.leader !== uid) fail("Chỉ trưởng mới chuyển trưởng.");
      if (!g.members.includes(input.to) || input.to === uid) fail("Người nhận phải là thành viên khác.");
      g.deputies = (g.deputies || []).filter(id => id !== input.to);
      if (g.deputies.length < guildDeputyCap(g.level)) g.deputies.push(uid);
      g.leader = input.to;
      const other = await readMember(input.to); other.role = "LEADER"; await tx.put("guild_members", input.to, other);
      m.role = g.deputies.includes(uid) ? "DEPUTY" : "MEMBER";
      guildLog(g, uid, "transfer", 0, input.to, now); markReceipt();
    } else if (action === "guild_application_cancel") {
      const gid = clean(input.guild, 36); const gg = gid ? await tx.get("guilds", gid) : null;
      if (gg) { gg.applications = (gg.applications || []).filter(a => a.uid !== uid); await tx.put("guilds", gid, gg); }
      extra = { applicationCancelled: true }; markReceipt();
    }

    normalizeChronicle(m); // view cũng ghi sổ sạch, alias/rác không sống lại
    await tx.put("guild_members", uid, m);
    if (action !== "view") {
      if (g) {
        if (g.members.length) await tx.put("guilds", guildId, g);
        else await tx.remove("guilds", guildId);
      }
    }
    return buildView(tx, uid, m, g, guildId, now, extra, readMember);
  });
}

async function buildView(tx, uid, m, g, guildId, now, extra, readMember) {
  const guild = m.guild && g ? g : null;
  const members = guild ? await Promise.all(guild.members.map(async id => {
    const p = id === uid ? m : await readMember(id);
    const identity = p.identity || {};
    return { id, name: p.name, role: guild.leader === id ? "LEADER" : (guild.deputies || []).includes(id) ? "DEPUTY" : "MEMBER",
      contrib: nonNeg(p.contrib[guildId]), asked: p.asked, received: p.received,
      avatar: identity.avatar || "", title: identity.title || "",
      wings: identity.wings || "", level: nonNeg(identity.level), lastActiveAt: (guild.memberActive || {})[id] || p.lastActiveAt || 0 };
  })) : [];
  const d = m.daily, w = m.weekly;
  const bossTier = guild?.boss ? GUILD_ECONOMY.bossTiers.find(t => t.tier === guild.boss.tier) : null;
  const bossState = !guild?.boss ? (now < nonNeg(guild?.bossCooldownUntil) ? "cooldown" : "none")
    : guild.boss.state === "alive" ? "alive" : guild.boss.state === "dead" ? "dead" : "cooldown";
  const vnNow = new Date(now + 7 * 3600000);
  const nextResetAt = Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate() + 1) - 7 * 3600000;
  const nextCost = guild && guild.level < GUILD_ECONOMY.maxLevel ? GUILD_ECONOMY.upgradeCosts[guild.level - 1] : null;
  // Ước lượng nhịp chăm chỉ Hộ Bộ: mỗi người/ngày quỹ 80 (nộp+nhiệm vụ) + lãi boss ~50.
  const dailyFundEstimate = guild ? Math.max(1, guild.members.length) * 130 : 0;
  return { ok: true, ...extra, serverTime: now, nextResetAt,
    secondsToReset: Math.max(0, Math.floor((nextResetAt - now) / 1000)),
    guild: guild && { id: guildId, name: guild.name, tag: guild.tag, level: guild.level,
      capacity: guildCapacity(guild.level), memberCount: guild.members.length,
      leader: guild.leader, deputies: guild.deputies || [], fund: nonNeg(guild.fund),
      fundCap: guildFundCap(guild.level),
      nextUpgradeCost: guild.level < GUILD_ECONOMY.maxLevel ? GUILD_ECONOMY.upgradeCosts[guild.level - 1] : null,
      overCapacity: guild.members.length > guildCapacity(guild.level), banner: guild.banner || "dong_son",
      announcement: guild.announcement || { text: "", by: "", at: 0 },
      joinMode: guild.joinMode || "open", welcomeNewcomers: guild.welcomeNewcomers === true,
      myApplication: (guild.applications || []).find(a => a.uid === uid) ? { pending: true, at: (guild.applications || []).find(a => a.uid === uid).at } : { pending: false },
      applications: (guild.leader === uid || (guild.deputies || []).includes(uid)) ? (guild.applications || []) : [],
      leaderAbsentDays: Math.floor((now - ((guild.memberActive || {})[guild.leader] || now)) / 86400000),
      leaderTransferWarning: Math.floor((now - ((guild.memberActive || {})[guild.leader] || now)) / 86400000) >= 7,
      upgradeEstimate: nextCost === null ? null : {
        dailyFundEstimate, fundNeeded: Math.max(0, nextCost - nonNeg(guild.fund)),
        daysToUpgrade: Math.ceil(Math.max(0, nextCost - nonNeg(guild.fund)) / dailyFundEstimate),
        formula: "thành viên × 130 quỹ/ngày (nộp 40 + nhiệm vụ 40 + lãi boss ~50, nhịp chăm chỉ Hộ Bộ)" } },
    capacity: guild ? guildCapacity(guild.level) : guildCapacity(1),
    members, role: guild ? (guild.leader === uid ? "LEADER" : (guild.deputies || []).includes(uid) ? "DEPUTY" : "MEMBER") : "",
    contrib: guild ? nonNeg(m.contrib[guildId]) : 0, contribTransfer: m.contribTransfer || null, guildCooldown: m.guildCooldown || null, guildMail: m.guildMail || [],
    donate: { tiers: GUILD_ECONOMY.donateTiers, donatedTier: d.donatedTier || null },
    tasks: { list: GUILD_TASKS.map(t => ({ ...t, done: !!d.tasksDone[t.id], claimed: !!d.tasksClaimed[t.id],
        contrib: GUILD_ECONOMY.taskContrib, fund: GUILD_ECONOMY.taskFund })),
      claimedToday: Object.keys(d.tasksClaimed).length, maxClaim: GUILD_ECONOMY.taskMaxClaimPerDay,
      weekly: { done: nonNeg(w.tasksDoneCount), target: GUILD_ECONOMY.weeklyTaskTarget,
        claimed: !!w.weeklyTaskClaimed, reward: GUILD_ECONOMY.weeklyTaskReward } },
    shop: GUILD_ECONOMY.shop.map(s => ({ id: s.id, label: s.label, price: s.price, limit: null, unlimited: true,
      unlockLevel: s.unlockLevel, choices: s.choices || null,
      heroChoices: s.choices === "hero" ? HERO_POOL_100.map(e => ({
        key: e.heroId > 0 ? e.heroId : 1000 + e.poolIndex, poolIndex: e.poolIndex,
        name: e.name, faction: e.faction, factionName: e.factionName, playable: e.heroId > 0 })) : null,
      usedThisWeek: nonNeg(w.shop[s.id]) })),
    boss: { busy: !!bossLockAttempt(guild?.boss?.attempts, now), activeFighter: (bossLockAttempt(guild?.boss?.attempts, now) || {}).uid || "", busyUntil: (() => { const a = bossLockAttempt(guild?.boss?.attempts, now); return a ? (a.confirmedAt ? Number(a.confirmedAt) + BOSS_LOCK_MS : Number(a.startedAt || 0) + BOSS_JOIN_GRACE_MS) : 0; })(), state: bossState, instanceId: guild?.boss?.instanceId || "", tier: guild?.boss?.tier || 0,
      hp: guild?.boss ? Math.max(0, guild.boss.hp) : 0, maxHp: guild?.boss?.maxHp || 0,
      cost: bossTier?.cost || 0, rewardFund: bossTier?.rewardFund || 0,
      tiers: GUILD_ECONOMY.bossTiers, summonedAt: guild?.boss?.summonedAt || 0,
      canCancelAt: guild?.boss?.state === "alive" ? guild.boss.summonedAt + 48 * 3600000 : 0,
      cooldownUntil: nonNeg(guild?.bossCooldownUntil),
      myDamage: guild?.boss ? nonNeg(guild.boss.damageBy?.[uid]) : 0,
      damageBy: guild?.boss ? Object.entries(guild.boss.damageBy || {})
        .map(([id, damage]) => ({ id, name: members.find(x => x.id === id)?.name || "", damage }))
        .sort((a, b) => b.damage - a.damage) : [] },
    bossTurns: { free: GUILD_ECONOMY.bossFreeTurns, freeUsed: d.bossFreeUsed, bought: d.bossBought,
      remaining: Math.max(0, GUILD_ECONOMY.bossFreeTurns - d.bossFreeUsed) + Math.max(0, d.bossBought - d.bossBoughtUsed),
      buyPrices: GUILD_ECONOMY.bossBuyPrices,
      canBuy: bossState === "alive" && d.bossFreeUsed >= GUILD_ECONOMY.bossFreeTurns && d.bossBought < 3 },
    log: guild?.log || [], asked: m.asked, received: m.received,
    bossPoints: nonNeg(m.bossPoints), chronicleProgress: normalizeChronicleProgress(m.chronicleProgress), chronicleGold: normalizeChronicleGold(m.chronicleGold), relicCatalog: {armor:0,herb:0,arrow:100,book:200,seal:300,drum:400}, relicsUnlocked: Object.entries({armor:0,herb:0,arrow:100,book:200,seal:300,drum:400}).filter(([,v])=>v<=nonNeg(m.bossPoints)).map(([k])=>k), relicNotice: "Thánh Vật chưa đủ ngưỡng sẽ không được mang vào boss tuần; xem relicCatalog/relicsUnlocked.", wallet: walletView(m) };
}

export async function guildBossAttemptInfo(db,{uid,attemptId}, now = Date.now()){
  return db.transaction(async tx => {
    const raw = await tx.get("guild_members", uid);
    if (!raw?.guild) return null;
    const m = { ...freshMember({ name: raw.name }), ...raw };
    migrateMember(m, now); ensureDaily(m, now); ensureWeekly(m, now);
    const g = await tx.get("guilds", m.guild);
    const at = g?.boss?.attempts?.[attemptId];
    if (!at || at.uid !== uid || at.settled) return null;
    // Chỉ xác nhận khi còn ân hạn/khóa và mình là người giữ khóa:
    // attempt hết ân hạn không vào trận được nữa, tránh hai người cùng đánh.
    if (bossAttemptExpired(at, now)) return null;
    const holder = bossLockAttempt(g.boss.attempts, now);
    if (!holder || holder !== at) return null;
    // Vào trận thật mới trừ lượt; vào lại cùng attempt không trừ đôi.
    if (!chargeBossTurn(m, at)) return null;
    if (!at.confirmedAt) at.confirmedAt = now;
    await tx.put("guild_members", uid, m);
    await tx.put("guilds", m.guild, g);
    return { tier: g.boss.tier, bossInstanceId: g.boss.instanceId };
  });
}
// Binh Bộ gọi nội bộ khi trận solo boss kết thúc. Sát thương từ engine server.
export async function guildBossSettle(db, { uid, attemptId, damage, matchId }, now = Date.now()) {
  if (!uid || !attemptId) fail("Thiếu mã lượt boss.");
  return db.transaction(async tx => {
    const raw = await tx.get("guild_members", uid);
    if (!raw?.guild) fail("Người chơi không còn trong Quân Đoàn.");
    const m = { ...freshMember({ name: raw.name }), ...raw };
    migrateMember(m, now); ensureDaily(m, now); ensureWeekly(m, now);
    const g = await tx.get("guilds", m.guild);
    if (!g?.boss) fail("Không có boss Quân Đoàn.");
    migrateGuild(g, now);
    const archived = !g.boss.attempts?.[attemptId] && g.bossArchive?.[attemptId];
    const attempt = g.boss.attempts?.[attemptId] || g.bossArchive?.[attemptId];
    if (!attempt || attempt.uid !== uid) fail("Lượt boss không hợp lệ.");
    if (attempt.settled) return { ok: true, duplicate: true, damage: attempt.damage, bossHp: Math.max(0, g.boss.hp), bossState: g.boss.state };
    if (!archived && bossAttemptExpired(attempt, now)) fail("Lượt boss đã hết hạn.");
    const tier = GUILD_ECONOMY.bossTiers.find(t => t.tier === (archived ? attempt.tier : g.boss.tier));
    const rawDamage = Math.max(0, Math.floor(Number(damage) || 0));
    const effective = archived ? rawDamage : (g.boss.state === "alive" ? Math.min(rawDamage, Math.max(0, g.boss.hp)) : 0);
    const contribGain = Math.min(tier.contribCap, effective * tier.contribPerDamage);
    chargeBossTurn(m, attempt); attempt.settled = true; attempt.settledAt = now; attempt.damage = effective; attempt.matchId = clean(matchId, 80);
    if (!archived) g.boss.damageBy[uid] = nonNeg(g.boss.damageBy[uid]) + effective;
    m.contrib[m.guild] = nonNeg(m.contrib[m.guild]) + contribGain;
    let killed = false, fundGain = 0;
    if (!archived && g.boss.state === "alive") {
      g.boss.hp = Math.max(0, g.boss.hp - effective);
      if (g.boss.hp <= 0) {
        g.boss.state = "dead"; killed = true;
        const before = nonNeg(g.fund);
        addFund(g, tier.rewardFund); fundGain = nonNeg(g.fund) - before;
        guildLog(g, uid, "boss_kill", fundGain, "Diệt boss bậc " + tier.tier, now);
      }
    }
    await tx.put("guild_members", uid, m);
    await tx.put("guilds", m.guild, g);
    return { ok: true, damage: effective, contribGain, killed, fundGain,
      bossHp: Math.max(0, g.boss.hp), bossState: g.boss.state, fund: nonNeg(g.fund) };
  });
}

// G08 DD22/DD225: candidate directory từ sổ đoàn thật. Chỉ thành viên thật
// trong g.members + dấu memberActive phía server tính tín hiệu sống; thiếu
// dấu hoạt động thì unknown/trung thực, không bịa huy hiệu đón tân thủ.
export function guildDirectoryCandidate(id, guild, now = Date.now()) {
  const members = Array.isArray(guild?.members) ? guild.members : [];
  const active = guild?.memberActive && typeof guild.memberActive === "object" ? guild.memberActive : {};
  const stamps = members.map(mid => nonNeg(active[mid])).filter(t => t > 0 && t <= now + 60000);
  const level = guild?.migratedV2 ? Math.max(1, int(guild.level) || 1)
    : Math.min(GUILD_ECONOMY.maxLevel, 1 + Math.ceil(Math.max(0, members.length - 10) / 5));
  return { guildId: id, displayName: guild?.name || "", level,
    realMemberCount: members.length, capacity: guildCapacity(level),
    activeRealMemberCount7d: stamps.length
      ? stamps.filter(t => now - t <= THRESHOLDS.livingWindowDays * DAY).length : null,
    lastRealActivityAt: stamps.length ? Math.max(...stamps) : null,
    welcomeNewcomers: guild?.welcomeNewcomers === true,
    isRecruiting: members.length < guildCapacity(level),
    joinMode: guild?.joinMode || "open" };
}
function guildSummary(id, guild, now = Date.now()) {
  const c = guildDirectoryCandidate(id, guild, now);
  const cls = classifyGuild(c, now);
  const lifeStatus = cls.lifeStatus || "unknown";
  // Huy hiệu đón tân thủ: đoàn sống + >=2 người thật hoạt động 7 ngày
  // (ngưỡng DD225) + cờ tự nguyện của đoàn + còn chỗ; thiếu một điều kiện
  // thì không gắn nhãn.
  const welcome = lifeStatus === "living" && c.welcomeNewcomers === true
    && c.activeRealMemberCount7d >= THRESHOLDS.welcomeMinActiveReal7d
    && c.realMemberCount < c.capacity;
  return { id, name: guild.name, tag: guild.tag, level: c.level,
    memberCount: c.realMemberCount, member_count: c.realMemberCount,
    capacity: c.capacity, joinMode: c.joinMode, lifeStatus,
    welcomeNewcomers: welcome, is_mine: false };
}
// G08 guildMeta: server cấp từ sổ đoàn thật cho tân thủ ngày 5/6
// (DD76 D2: >=3 thật + >=2 hoạt động khác + tenure >=24h xét ở
// newbie7_store.guildQualifies). Đoàn ma/dữ liệu bẩn -> null fail-closed,
// đường thay thế không đoàn vẫn mở. joinedAt từ sổ thành viên, không client.
export async function guildMetaForMember(db, uid, now = Date.now()) {
  const m = await db.get("guild_members", uid).catch(() => null);
  if (!m?.guild) return null;
  const g = await db.get("guilds", m.guild).catch(() => null);
  if (!g || !Array.isArray(g.members) || !g.members.includes(uid)) return null;
  const c = guildDirectoryCandidate(m.guild, g, now);
  const cls = classifyGuild(c, now);
  if (!cls.lifeStatus || cls.lifeStatus === "ghost") return null;
  const active = g.memberActive && typeof g.memberActive === "object" ? g.memberActive : {};
  const activeOthers7d = g.members.filter(mid => mid !== uid
    && nonNeg(active[mid]) > 0 && now - nonNeg(active[mid]) <= THRESHOLDS.livingWindowDays * DAY).length;
  return { memberCount: c.realMemberCount, activeOthers7d,
    joinedAt: nonNeg(m.joinedAt), lifeStatus: cls.lifeStatus };
}

export function appwriteGuildDb(request, key) {
  const call = async (path, method = "GET", body = null) => {
    const response = await request(path, { method, headers: { "X-Appwrite-Key": key }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!response) throw new Error("Không kết nối được Appwrite.");
    const data = response.status === 204 ? {} : await response.json();
    if (!response.ok) { const e = new Error("Kho Quân Đoàn chưa sẵn sàng (" + response.status + ")."); e.status = response.status; throw e; }
    return data;
  };
  return { get: async (c, id) => {
    try { return JSON.parse((await call("/tablesdb/game/tables/" + c + "/rows/" + encodeURIComponent(id))).data); }
    catch (e) { if (e.status === 404) return null; throw e; }
  }, put: async (c, id, value) => {
    const data = { data: JSON.stringify(value) };
    try { await call("/tablesdb/game/tables/" + c + "/rows/" + encodeURIComponent(id), "PATCH", { data }); }
    catch (e) { if (e.status !== 404) throw e; await call("/tablesdb/game/tables/" + c + "/rows", "POST", { rowId: id, data }); }
  }, remove: async (c, id) => {
    try { await call("/tablesdb/game/tables/" + c + "/rows/" + encodeURIComponent(id), "DELETE"); }
    catch (e) { if (e.status !== 404) throw e; }
  }, transaction: async work => {
    for (let attempt = 0;; attempt++) {
      const t = await call("/tablesdb/transactions", "POST", { ttl: 60 });
      const tid = t.$id, root = "/tablesdb/game/tables/", seen = new Set();
      const path = (c, id) => root + c + "/rows/" + encodeURIComponent(id);
      const tx = {
        get: async (c, id) => { try { const row = await call(path(c, id) + "?transactionId=" + encodeURIComponent(tid)); seen.add(c + "/" + id); return JSON.parse(row.data); } catch (e) { if (e.status === 404) return null; throw e; } },
        put: async (c, id, value) => {
          const data = { data: JSON.stringify(value), ...(c === "guild_members" ? { score: value.bossPoints || 0, displayName: value.name || "" } : {}) };
          if (seen.has(c + "/" + id)) await call(path(c, id), "PATCH", { data, transactionId: tid });
          else { await call(root + c + "/rows", "POST", { rowId: id, data, transactionId: tid }); seen.add(c + "/" + id); }
        },
        remove: (c, id) => call(path(c, id), "DELETE", { transactionId: tid })
      };
      try { const out = await work(tx); await call("/tablesdb/transactions/" + tid, "PATCH", { commit: true }); return out; }
      catch (e) { await call("/tablesdb/transactions/" + tid, "PATCH", { rollback: true }).catch(() => {}); if (e.status !== 409 || attempt >= 3) throw e; }
    }
  }, directory: async cursor => {
    const queries = [
      { method: "startsWith", attribute: "$id", values: ["g_"] },
      { method: "orderAsc", attribute: "$id" },
      { method: "limit", values: [GUILD_PAGE_SIZE + 1] },
    ];
    if (cursor) queries.push({ method: "greaterThan", attribute: "$id", values: [cursor] });
    const params = new URLSearchParams();
    for (const query of queries) params.append("queries[]", JSON.stringify(query));
    const { rows } = await call("/tablesdb/game/tables/guilds/rows?" + params);
    const page = rows.slice(0, GUILD_PAGE_SIZE);
    const guilds = page.filter(row => GUILD_ID.test(row.$id)).map(row => guildSummary(row.$id, JSON.parse(row.data)));
    return { guilds, nextCursor: rows.length > GUILD_PAGE_SIZE ? page.at(-1).$id : "" };
  }, listMembers: async () => {
    // Toàn bộ sổ guild_members cho Bảng Vàng: phân trang 100 hàng/lượt theo
    // $id, không đọc/ghi leaderboard_index_v1 nữa. Hàng hỏng JSON bị bỏ,
    // không sinh người giả.
    const rows = [];
    let cursor = "";
    for (;;) {
      const queries = [
        { method: "orderAsc", attribute: "$id" },
        { method: "limit", values: [100] },
      ];
      if (cursor) queries.push({ method: "greaterThan", attribute: "$id", values: [cursor] });
      const params = new URLSearchParams();
      for (const q of queries) params.append("queries[]", JSON.stringify(q));
      const data = await call("/tablesdb/game/tables/guild_members/rows?" + params);
      const page = Array.isArray(data.rows) ? data.rows : [];
      for (const row of page) {
        try { rows.push({ userId: String(row.$id || ""), member: JSON.parse(row.data) }); }
        catch { /* hàng hỏng: bỏ qua */ }
      }
      if (page.length < 100) break;
      cursor = String(page.at(-1).$id || "");
      if (!cursor) break;
    }
    return rows;
  }, ranking: async () => { const queries = [{ method: "greaterThan", attribute: "score", values: [0] }, { method: "orderDesc", attribute: "score" }, { method: "limit", values: [20] }];
    const params = new URLSearchParams(); for (const q of queries) params.append("queries[]", JSON.stringify(q));
    const data = await call("/tablesdb/game/tables/guild_members/rows?" + params);
    return data.rows.map(row => ({ name: row.displayName, points: row.score }));
  } };
}
