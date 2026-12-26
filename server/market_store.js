import { playerId, campaignPlayer } from "./campaign_store.js";
// Chợ cung cầu kho thanh khoản Hộ Bộ: chênh 6% mỗi chiều, trần ngày, scale DAU7.
const ITEMS = { rice: { base: 0.4, buyCap: 5000, sellCap: 7000, stock: d => 50000 + 10000 * d },
  wood: { base: 1.2, buyCap: 2500, sellCap: 3500, stock: d => 25000 + 5000 * d } };
function vnDay(now) { return new Date(now + 7 * 3600000).toISOString().slice(0, 10); }
export function marketQuote(pool, side, q) {
  const base = side === "buy" ? pool.R * q / (pool.S - q) : pool.R * q / (pool.S + q);
  return side === "buy" ? Math.max(1, Math.ceil(base * 1.06)) : Math.floor(base * 0.94); // mua ceil tối thiểu 1, bán floor
}
export async function marketAction(db, user, input, now = Date.now()) {
  return db.transaction(async tx => {
    let mk = await tx.get("guilds", "market_v1");
    mk = mk || null;
    if (mk) { mk.active7d = (mk.active7d || []).filter(a => now - a.at < 7 * 86400000 && a.uid !== user.$id);
      mk.active7d.push({ uid: user.$id, at: now }); mk.dau7 = Math.max(1, mk.active7d.length); }
    const dau7 = Math.max(1, mk?.dau7 || 1); // DAU7 server tự đếm, bỏ qua client khai
    if (!mk) { mk = { dau7, rice: {}, wood: {} };
      for (const [k, v] of Object.entries(ITEMS)) { const S = v.stock(dau7); mk[k] = { S, R: S * v.base }; } }
    mk.history = mk.history || []; mk.volume = mk.volume || {};
    const itemView = k => { const p = mk[k], mid = p.R / p.S;
      return { stock: Math.round(p.S), midPer100: Math.round(mid * 100),
        stockLevel: mid > ITEMS[k].base * 1.2 ? "thieu" : mid < ITEMS[k].base * 0.8 ? "thua" : "can_bang",
        history7d: mk.history.filter(h => h.item === k).slice(-7),
        volume24h: mk.volume[k] || 0 }; };
    const view = () => ({ ok: true, dau7: mk.dau7, spread: 0.06, rice: itemView("rice"), wood: itemView("wood") });
    if (input.action === "market_view" || input.action === "market_quote") {
      const m0 = await tx.get("guild_members", user.$id) || {}; const r0 = m0.receipts || {};
      const caps = {};
      for (const k of Object.keys(ITEMS)) caps[k] = {
        buyCapLeft: Math.max(0, ITEMS[k].buyCap - (Number(r0[`marketday:${vnDay(now)}:${k}:buy`]) || 0)),
        sellCapLeft: Math.max(0, ITEMS[k].sellCap - (Number(r0[`marketday:${vnDay(now)}:${k}:sell`]) || 0)) };
      let quote = null;
      if (input.action === "market_quote" && ITEMS[input.item]) {
        const q0 = Math.min(5000, Math.max(1, Math.floor(Number(input.quantity) || 100)));
        quote = { item: input.item, quantity: q0,
          buySilver: marketQuote(mk[input.item], "buy", q0),
          sellSilver: marketQuote(mk[input.item], "sell", q0), expiresAt: now + 30000 };
      }
      await tx.put("guilds", "market_v1", mk);
      return { ...view(), caps, quote };
    }
    if (input.action !== "market_trade") throw new Error("Thao tác không hợp lệ.");
    const item = ITEMS[input.item]; if (!item) throw new Error("Mặt hàng không hợp lệ.");
    const side = input.side === "sell" ? "sell" : "buy";
    const q = Math.floor(Number(input.quantity) || 0);
    if (q < 1 || q > 5000) throw new Error("Số lượng 1–5000.");
    const m = await tx.get("guild_members", user.$id) || {}; const pid=await playerId(user.$id); const cp=campaignPlayer(await tx.get("guilds",pid));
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
    if (side === "buy" && input.maxSilver !== undefined && silver > Number(input.maxSilver)) throw new Error("Giá đã trượt quá mức chấp nhận.");
    if (side === "sell" && input.minSilver !== undefined && silver < Number(input.minSilver)) throw new Error("Giá đã trượt quá mức chấp nhận.");
    const baseAmt = side === "buy" ? pool.R * q / (pool.S - q) : pool.R * q / (pool.S + q);
    if (side === "buy") {
      if ((m.silver || 0) < silver) throw new Error("Chưa đủ Bạc trên sổ server.");
      m.silver -= silver; {const fk=input.item==="rice"?"foodKg":"timber"; cp[fk]=(cp[fk]||0)+q+(m[input.item]||0)+(m[fk]||0); m[input.item]=0; m[fk]=0;} pool.S -= q; pool.R += baseAmt;
    } else {
      {const fk=input.item==="rice"?"foodKg":"timber"; const tot=(cp[fk]||0)+(m[fk]||0)+(m[input.item]||0); if(tot<q) throw new Error("Chưa đủ hàng trên sổ server."); cp[fk]=tot-q; m[fk]=0; m[input.item]=0;} m.silver = (m.silver || 0) + silver; pool.S += q; pool.R -= baseAmt;
    }
    m.receipts[dayKey] = used + q;
    mk.volume = mk.volume || {}; mk.volume[input.item] = (mk.volume[input.item] || 0) + q;
    mk.history = [...(mk.history || []), { item: input.item, day: vnDay(now), midPer100: Math.round(pool.R / pool.S * 100) }].slice(-60);
    if (key) m.receipts[key] = now;
    await tx.put("guild_members", user.$id, m); await tx.put("guilds", pid, cp);
    await tx.put("guilds", "market_v1", mk);
    return { ...view(), side, item: input.item, quantity: q, silver,
      walletDelta: { silver: side === "buy" ? -silver : silver } };
  });
}
