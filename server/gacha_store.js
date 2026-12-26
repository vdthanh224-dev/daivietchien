// Thần Điện: quay đều đủ 100 tướng, không bảo hiểm (Bệ hạ chốt 2026-12-26).
export const GACHA_POOL_SIZE = 100;
export function gachaDrawHero(rand = Math.random) { return 1 + Math.floor(rand() * GACHA_POOL_SIZE); }
export async function gachaAction(db, user, input, now = Date.now()) {
  if (input.action === "gacha_view") return { ok: true, poolSize: GACHA_POOL_SIZE, odds: "1/100", pity: false, serverTime: now };
  if (input.action !== "gacha_draw") throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const key = input.requestId ? "gacha:" + String(input.requestId).slice(0, 80) : "";
    if (key && m.receipts[key]) return { ok: true, duplicate: true, heroId: m.receipts[key].heroId, poolSize: 100, odds: "1/100", pity: false };
    if ((m.tickets || 0) < 1) throw new Error("Chưa có Vé Tướng trên sổ server.");
    m.tickets -= 1;
    const heroId = gachaDrawHero();
    m.shards = m.shards || {}; m.shards[heroId] = (m.shards[heroId] || 0) + 1;
    if (key) m.receipts[key] = { heroId, at: now };
    await tx.put("guild_members", user.$id, m);
    return { ok: true, heroId, poolSize: 100, odds: "1/100", pity: false, walletDelta: { tickets: -1, shards: { [heroId]: 1 } } };
  });
}
