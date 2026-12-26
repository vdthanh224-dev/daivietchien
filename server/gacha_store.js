// Thần Điện: quay đều đủ 100 tướng, không bảo hiểm (Bệ hạ chốt 2026-12-26).
export const GACHA_POOL_SIZE = 100;
export function gachaDrawHero(rand = Math.random) { return 1 + Math.floor(rand() * GACHA_POOL_SIZE); }
export async function gachaAction(db, user, input, now = Date.now()) {
  if (input.action === "gacha_view") return { ok: true, poolSize: GACHA_POOL_SIZE, odds: "1/100", pity: false, serverTime: now };
  if (input.action === "gacha_exchange") return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {}; m.shards = m.shards || {};
    const week = Math.floor((now + 7 * 3600000) / (7 * 86400000));
    if (m.shardExchange?.week !== week) m.shardExchange = { week, chosen: 0, tickets: 0 };
    const total = Object.values(m.shards).reduce((a, b) => a + Math.max(0, b | 0), 0);
    const take = n => { let left = n; for (const k of Object.keys(m.shards)) { const u = Math.min(left, Math.max(0, m.shards[k] | 0)); m.shards[k] -= u; left -= u; if (!left) break; } };
    if (input.to === "ticket") {
      if (m.shardExchange.tickets >= 2) throw new Error("Đã chạm trần đổi Vé tuần này.");
      if (total < 20) throw new Error("Cần 20 mảnh để đổi 1 Vé.");
      take(20); m.tickets = (m.tickets || 0) + 1; m.shardExchange.tickets++;
    } else {
      const hero = Math.floor(Number(input.heroId)); if (!(hero >= 1 && hero <= 100)) throw new Error("Tướng không hợp lệ.");
      if (m.shardExchange.chosen >= 20) throw new Error("Đã chạm trần đổi mảnh tự chọn tuần này.");
      if (total - Math.max(0, m.shards[hero] | 0) < 3) throw new Error("Cần 3 mảnh tướng khác.");
      let left = 3; for (const k of Object.keys(m.shards)) { if (+k === hero) continue; const u = Math.min(left, Math.max(0, m.shards[k] | 0)); m.shards[k] -= u; left -= u; if (!left) break; }
      m.shards[hero] = (m.shards[hero] || 0) + 1; m.shardExchange.chosen++;
    }
    await tx.put("guild_members", user.$id, m);
    return { ok: true, shardExchange: m.shardExchange };
  });
  if (input.action !== "gacha_draw") throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const key = input.requestId ? "gacha:" + String(input.requestId).slice(0, 80) : "";
    if (key && m.receipts[key]) return { ok: true, duplicate: true, heroId: m.receipts[key].heroId, poolSize: 100, odds: "1/100", pity: false };
    if ((m.tickets || 0) < 1) throw new Error("Chưa có Vé Tướng trên sổ server.");
    m.tickets -= 1;
    const heroId = gachaDrawHero();
    m.shards = m.shards || {}; m.shards[heroId] = (m.shards[heroId] || 0) + 5;
    if (key) m.receipts[key] = { heroId, at: now };
    await tx.put("guild_members", user.$id, m);
    return { ok: true, heroId, poolSize: 100, odds: "1/100", pity: false, walletDelta: { tickets: -1, shards: { [heroId]: 5 } } };
  });
}
