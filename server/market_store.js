// Chợ cung cầu kho thanh khoản Hộ Bộ: chênh 6% mỗi chiều, trần ngày, scale DAU7.
const ITEMS = { rice: { base: 0.4, buyCap: 5000, sellCap: 7000, stock: d => 50000 + 10000 * d },
  wood: { base: 1.2, buyCap: 2500, sellCap: 3500, stock: d => 25000 + 5000 * d } };
function vnDay(now) { return new Date(now + 7 * 3600000).toISOString().slice(0, 10); }
export function marketQuote(pool, side, q) {
  const base = side === "buy" ? pool.R * q / (pool.S - q) : pool.R * q / (pool.S + q);
  return Math.round(side === "buy" ? base * 1.06 : base * 0.94);
}
export async function marketAction(db, user, input, now = Date.now()) {
  return db.transaction(async tx => {
    let mk = await tx.get("guilds", "market_v1");
    const dau7 = Math.max(1, Number(input.dau7) || mk?.dau7 || 1);
    if (!mk) { mk = { dau7, rice: {}, wood: {} };
      for (const [k, v] of Object.entries(ITEMS)) { const S = v.stock(dau7); mk[k] = { S, R: S * v.base }; } }
    const view = () => ({ ok: true, dau7: mk.dau7, spread: 0.06,
      rice: { stock: Math.round(mk.rice.S), midPer100: Math.round(mk.rice.R / mk.rice.S * 100) },
      wood: { stock: Math.round(mk.wood.S), midPer100: Math.round(mk.wood.R / mk.wood.S * 100) } });
    if (input.action === "market_view") { await tx.put("guilds", "market_v1", mk); return view(); }
    if (input.action !== "market_trade") throw new Error("Thao tác không hợp lệ.");
    const item = ITEMS[input.item]; if (!item) throw new Error("Mặt hàng không hợp lệ.");
    const side = input.side === "sell" ? "sell" : "buy";
    const q = Math.floor(Number(input.quantity) || 0);
    if (q < 1 || q > 5000) throw new Error("Số lượng 1–5000.");
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const key = input.requestId ? "market:" + String(input.requestId).slice(0, 80) : "";
    if (key && m.receipts[key]) return { ...view(), duplicate: true };
    const dayKey = `marketday:${vnDay(now)}:${input.item}:${side}`;
    const used = Number(m.receipts[dayKey]) || 0;
    const cap = side === "buy" ? item.buyCap : item.sellCap;
    if (used + q > cap) throw new Error("Vượt trần giao dịch hôm nay.");
    const pool = mk[input.item];
    if (side === "buy" && q >= pool.S) throw new Error("Kho chợ không đủ hàng.");
    const silver = marketQuote(pool, side, q);
    const baseAmt = side === "buy" ? pool.R * q / (pool.S - q) : pool.R * q / (pool.S + q);
    if (side === "buy") {
      if ((m.silver || 0) < silver) throw new Error("Chưa đủ Bạc trên sổ server.");
      m.silver -= silver; m[input.item] = (m[input.item] || 0) + q; pool.S -= q; pool.R += baseAmt;
    } else {
      if ((m[input.item] || 0) < q) throw new Error("Chưa đủ hàng trên sổ server.");
      m[input.item] -= q; m.silver = (m.silver || 0) + silver; pool.S += q; pool.R -= baseAmt;
    }
    m.receipts[dayKey] = used + q;
    if (key) m.receipts[key] = now;
    await tx.put("guild_members", user.$id, m);
    await tx.put("guilds", "market_v1", mk);
    return { ...view(), side, item: input.item, quantity: q, silver,
      walletDelta: { silver: side === "buy" ? -silver : silver } };
  });
}
