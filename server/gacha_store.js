import { MAX_HERO_ID, pool100HeroIds, availableHeroIds } from "./hero_catalog.js";
import { HERO_POOL_100 } from "./hero_pool_100.js";
// Thần Điện: quay đều đủ 100 tướng, không bảo hiểm (Bệ hạ chốt 2026-12-26).
// Bể quay giữ 100; sổ sở hữu/mảnh giữ tới 110 để tướng 101-110 đã có không bị xóa.
// Đổi mảnh không trần tuần (Bệ hạ chốt không giới hạn mua bán 2026-12-27).
import { normalizeHeroLevels } from "./hero_level_store.js";
export const GACHA_POOL_SIZE = 100;
export function gachaDrawHero(rand = Math.random) { const e=HERO_POOL_100[Math.floor(rand()*HERO_POOL_100.length)]; return e.heroId>0?e.heroId:1000+e.poolIndex; }

// Một chuẩn sổ duy nhất cho mọi action: vé/mảnh chỉ số nguyên thật >=0,
// alias khóa mảnh/lock gộp, biên lai tỉa 30 ngày + trần 500.
const cleanInt0 = (v) => { if(typeof v!=="number"&&typeof v!=="string")return 0; const n=Number(v); return Number.isFinite(n)&&n>0?Math.floor(n):0; };
// Di trú mảnh ngân hàng 1000+poolIndex sang heroId thật khi tướng đã nối.
// Cộng sang khóa heroId rồi xóa khóa ngân hàng: chạy lại không còn nguồn nên
// không cấp đôi; tổng mảnh bảo toàn. Audit shardMigrationV1 chỉ để đối soát.
export function bankToHeroId(id) { const n = Number(id); if (n > 1000 && n <= 1100) { const e = HERO_POOL_100.find(x => x.poolIndex === n - 1000); if (e?.heroId) return e.heroId; } return n; }
export function migrateShardBank(m) {
  if (!m.shards || typeof m.shards !== "object") return m;
  for (const e of HERO_POOL_100) {
    if (!e.heroId) continue;
    const bank = 1000 + e.poolIndex;
    const amt = cleanInt0(m.shards[bank]);
    if (!amt) { if (bank in m.shards) delete m.shards[bank]; continue; }
    m.shards[e.heroId] = (cleanInt0(m.shards[e.heroId])) + amt;
    delete m.shards[bank];
    const audit = (m.shardMigrationV1 && typeof m.shardMigrationV1 === "object" && !Array.isArray(m.shardMigrationV1)) ? m.shardMigrationV1 : {};
    audit[e.poolIndex] = cleanInt0(audit[e.poolIndex]) + amt;
    m.shardMigrationV1 = audit;
    if (Array.isArray(m.shardLocks?.[bank])) {
      m.shardLocks[e.heroId] = [...(m.shardLocks[e.heroId] || []), ...m.shardLocks[bank]];
      delete m.shardLocks[bank];
    }
  }
  return m;
}
const cleanInt = (v) => { if(typeof v!=="number"&&typeof v!=="string")return 0; const n=Number(v); return Number.isFinite(n)&&n>0?Math.floor(n):0; };
export function normalizeGachaMember(m, now = Date.now()) {
  m.tickets = cleanInt(m.tickets);
  m.skinTickets = cleanInt(m.skinTickets);
  const shards = {};
  if (m.shards && typeof m.shards === "object" && !Array.isArray(m.shards)) {
    for (const [k, v] of Object.entries(m.shards)) {
      const h = Number(k);
      if (Number.isInteger(h) && ((h >= 1 && h <= MAX_HERO_ID)||(h>1000&&h<=1100)) && cleanInt(v)) shards[h] = (shards[h] || 0) + cleanInt(v);
    }
  }
  m.shards = shards;
  const locks = {};
  if (m.shardLocks && typeof m.shardLocks === "object" && !Array.isArray(m.shardLocks)) {
    for (const [k, v] of Object.entries(m.shardLocks)) {
      const h = Number(k);
      if (!Number.isInteger(h) || h < 1 || h > 110 || !Array.isArray(v)) continue;
      for (const lock of v) {
        const count = cleanInt(lock?.count);
        const until = Number(lock?.until) || 0;
        if (count && until > now) (locks[h] = locks[h] || []).push({ count, until });
      }
    }
  }
  m.shardLocks = locks;
  migrateShardBank(m);
  m.ownedHeroes = [...new Set((Array.isArray(m.ownedHeroes) ? m.ownedHeroes : [])
    .map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter((x) => Number.isInteger(x) && x >= 1 && x <= 110))];
  if (!m.receipts || typeof m.receipts !== "object" || Array.isArray(m.receipts)) m.receipts = {};
  for (const [key, receipt] of Object.entries(m.receipts)) {
    if (key.startsWith("gacha:") && now - (Number(receipt?.at) || 0) > 30 * 86400000) delete m.receipts[key];
  }
  const gachaKeys = Object.keys(m.receipts).filter((k) => k.startsWith("gacha:"))
    .sort((a, b) => (Number(m.receipts[a]?.at) || 0) - (Number(m.receipts[b]?.at) || 0));
  if (gachaKeys.length > 500) for (const key of gachaKeys.slice(0, gachaKeys.length - 500)) delete m.receipts[key];
  return m;
}

export async function gachaAction(db, user, input, now = Date.now()) {
  if (input.action === "gacha_view") return db.transaction(async tx => {
    const m = normalizeGachaMember(await tx.get("guild_members", user.$id) || {}, now);
    const playableNow=availableHeroIds("2v2").length;
    const catalogConnected=HERO_POOL_100.filter(e=>e.heroId>0).length;
    return { ok: true, poolSize: 100, odds: "1/100", pity: false, serverTime: now,
      transparency:{poolSize:100,playableNow,notYetPlayable:100-playableNow,catalogConnected,oddsEach:"1/100",oddsPlayableNow:playableNow+"/100",label:`Bể 100 tướng, mỗi tướng 1/100. Hiện ${playableNow}/100 tướng ra trận được; ${100-playableNow} tướng còn lại nhận mảnh, mở khi ra trận.`},
      shards: m.shards, ownedHeroes: m.ownedHeroes, heroTickets: m.tickets, tickets: m.tickets,
      skinTickets: m.skinTickets, unlockCost: 10, exchangeCost: 3, ticketExchangeCost: 20 };
  });
  if (input.action === "gacha_refund") return db.transaction(async tx => {
    const m = normalizeGachaMember(await tx.get("guild_members", user.$id) || {}, now);
    if (m.gachaRefund && Object.keys(m.gachaRefund).length) {
      await tx.put("guild_members", user.$id, m);
      return { ok: true, duplicate: true, refunded: m.gachaRefund, tickets: m.tickets, shards: m.shards };
    }
    const refunded = {};
    // Đóng lỗ Lv2: không dấu vết trả giá cũ (gachaLegacyPaid) thì không hoàn.
    const legacy = (m.gachaLegacyPaid && typeof m.gachaLegacyPaid === "object" && !Array.isArray(m.gachaLegacyPaid)) ? m.gachaLegacyPaid : {};
    for (const [hero, lv] of Object.entries(normalizeHeroLevels(m.heroLevels))) {
      if (!legacy[hero]) continue;
      const oldCost = [0, 100, 200, 300, 400, 500][Math.min(5, lv | 0)] || 0;
      const newCost = [0, 10, 30, 70, 140, 250][Math.min(5, lv | 0)] || 0;
      const r = Math.min(100, Math.max(0, oldCost - newCost));
      if (r) { m.shards[hero] = (m.shards[hero] || 0) + r; refunded[hero] = r; }
    }
    if (!Object.keys(refunded).length) {
      await tx.put("guild_members", user.$id, m);
      return { ok: true, refunded, pending: true, tickets: m.tickets, shards: m.shards };
    }
    m.gachaRefund = refunded;
    await tx.put("guild_members", user.$id, m);
    return { ok: true, refunded, tickets: m.tickets, shards: m.shards };
  });
  if (input.action === "gacha_exchange") return db.transaction(async tx => {
    const m = normalizeGachaMember(await tx.get("guild_members", user.$id) || {}, now);
    const week = Math.floor((now + 7 * 3600000) / (7 * 86400000));
    if (m.shardExchange?.week !== week) m.shardExchange = { week, chosen: 0, tickets: 0 };
    const lockedOf = k => (m.shardLocks[k] || []).reduce((a, l) => a + l.count, 0);
    const freeOf = k => Math.max(0, (m.shards[k] || 0) - lockedOf(k));
    const total = Object.keys(m.shards).reduce((a, k) => a + freeOf(k), 0);
    const take = n => { let left = n; for (const k of Object.keys(m.shards)) { const u = Math.min(left, freeOf(k)); m.shards[k] -= u; left -= u; if (!left) break; } };
    if (input.to === "ticket") {
      if (total < 20) throw new Error("Cần 20 mảnh để đổi 1 Vé.");
      take(20); m.tickets += 1; m.shardExchange.tickets++;
    } else {
      const hero = Math.floor((typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN));
      if (!(hero >= 1 && hero <= MAX_HERO_ID)) throw new Error("Tướng không hợp lệ.");
      if (total - freeOf(hero) < 3) throw new Error("Cần 3 mảnh tướng khác.");
      let left = 3;
      for (const k of Object.keys(m.shards)) { if (+k === hero) continue; const u = Math.min(left, freeOf(k)); m.shards[k] -= u; left -= u; if (!left) break; }
      m.shards[hero] = (m.shards[hero] || 0) + 1; m.shardExchange.chosen++;
    }
    await tx.put("guild_members", user.$id, m);
    return { ok: true, shardExchange: m.shardExchange, shards: m.shards, tickets: m.tickets,
      walletDelta: { tickets: input.to === "ticket" ? 1 : 0 } };
  });
  if (input.action === "gacha_unlock") return db.transaction(async tx => {
    const m = normalizeGachaMember(await tx.get("guild_members", user.$id) || {}, now);
    const hero = Math.floor((typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN));
    if (!(hero >= 1 && hero <= MAX_HERO_ID)) throw new Error("Tướng không hợp lệ.");
    if (m.ownedHeroes.includes(hero)) {
      await tx.put("guild_members", user.$id, m);
      return { ok: true, duplicate: true, ownedHeroes: m.ownedHeroes, tickets: m.tickets, shards: m.shards };
    }
    if ((m.shards[hero] || 0) < 10) throw new Error("Cần 10 mảnh để mở tướng.");
    m.shards[hero] -= 10;
    m.ownedHeroes.push(hero);
    await tx.put("guild_members", user.$id, m);
    return { ok: true, heroId: hero, ownedHeroes: m.ownedHeroes, shards: m.shards, tickets: m.tickets };
  });
  if (input.action !== "gacha_draw") throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = normalizeGachaMember(await tx.get("guild_members", user.$id) || {}, now);
    const key = input.requestId ? "gacha:" + String(input.requestId).slice(0, 80) : "";
    if (key && m.receipts[key]) {
      await tx.put("guild_members", user.$id, m);
      return { ok: true, duplicate: true, heroId: bankToHeroId(m.receipts[key].heroId), poolSize: 100, odds: "1/100", pity: false, tickets: m.tickets };
    }
    if (m.tickets < 1) throw new Error("Chưa có Vé Tướng trên sổ server.");
    m.tickets -= 1;
    const heroId = gachaDrawHero();
    m.shards[heroId] = (m.shards[heroId] || 0) + 5;
    if (key) m.receipts[key] = { heroId, at: now };
    normalizeGachaMember(m, now);
    await tx.put("guild_members", user.$id, m);
    return { ok: true, heroId, poolSize: 100, odds: "1/100", pity: false, tickets: m.tickets,
      walletDelta: { tickets: -1, shards: { [heroId]: 5 } } };
  });
}
