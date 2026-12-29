import { playerId, campaignPlayer } from "./campaign_store.js";
// Chợ cung cầu kho thanh khoản Hộ Bộ: chênh 6% mỗi chiều, không giới hạn mua bán, scale DAU7.
const ITEMS = { rice: { base: 0.4, stock: d => 50000 + 10000 * d },
  wood: { base: 1.2, stock: d => 25000 + 5000 * d } };
function vnDay(now) { return new Date(now + 7 * 3600000).toISOString().slice(0, 10); }
export function marketQuote(pool, side, q) {
  const base = side === "buy" ? pool.R * q / (pool.S - q) : pool.R * q / (pool.S + q);
  return side === "buy" ? Math.max(1, Math.ceil(base * 1.06)) : Math.floor(base * 0.94); // mua ceil tối thiểu 1, bán floor
}
export async function marketAction(db, user, input, now = Date.now()) {
  return db.transaction(async tx => {
    let mk = await tx.get("guilds", "market_v1");
    mk = mk || null;
    if (mk) { const seen=new Set(); mk.active7d = (Array.isArray(mk.active7d) ? mk.active7d : []).filter(a => a && a.uid && Number.isFinite(a.at) && a.at <= now && now - a.at < 7 * 86400000 && a.uid !== user.$id && !seen.has(a.uid) && seen.add(a.uid));
      mk.active7d.push({ uid: user.$id, at: now }); mk.dau7 = Math.max(1, mk.active7d.length); }
    const dau7 = Math.max(1, mk?.dau7 || 1); // DAU7 server tự đếm, bỏ qua client khai
    if (!mk) { mk = { dau7, rice: {}, wood: {} }; for (const [k, v] of Object.entries(ITEMS)) { const S=v.stock(dau7); mk[k]={S,R:S*v.base}; } }
    mk.history = Array.isArray(mk.history) ? mk.history.filter(h=>h&&typeof h==="object") : []; mk.volume = mk.volume && typeof mk.volume==="object" && !Array.isArray(mk.volume) ? mk.volume : {}; for(const k of Object.keys(ITEMS)) mk.volume[k]=Number.isFinite(mk.volume[k])?mk.volume[k]:0;
    // Pool sạch: hỏng/NaN/âm reset base; không scale sau giao dịch (tránh vòng sinh Bạc).
    for (const [k, v] of Object.entries(ITEMS)) { const p = mk[k] || {};
      if (!Number.isFinite(p.S) || !Number.isFinite(p.R) || p.S <= 0 || p.R <= 0 || p.S > 1e12 || p.R > 1e12) { const g=mk[k+"_good"]; if(g&&Number.isFinite(g.S)&&Number.isFinite(g.R)&&g.S>0&&g.R>0&&g.S<=1e12&&g.R<=1e12&&Number.isFinite(g.at)&&g.at<=now){ mk[k]={S:g.S,R:g.R}; mk.audit=[...(Array.isArray(mk.audit)?mk.audit:[]),{at:now,item:k,event:"restored",S:g.S,R:g.R}].slice(-200); } else { mk[k]={S:0,R:0,closed:true}; mk.audit=[...(Array.isArray(mk.audit)?mk.audit:[]),{at:now,item:k,event:"closed",S:p.S,R:p.R}].slice(-200); } }
      else { const target = v.stock(dau7); const mid=p.R/p.S; if (Math.abs(p.S - target) / target > 0.5 && Math.abs(mid-v.base)/v.base < 0.1) { const f = target / p.S; p.S *= f; p.R *= f; } } }
    if (mk.volumeDay !== vnDay(now)) { mk.volume = {}; mk.volumeDay = vnDay(now); }
    const itemView = k => { const p = mk[k], mid = p.closed ? ITEMS[k].base : p.R / p.S;
      return { closed: !!p.closed, stock: Math.round(p.S), midPer100: Math.round(mid * 100),
        stockLevel: p.closed ? "dong" : mid > ITEMS[k].base * 1.2 ? "thieu" : mid < ITEMS[k].base * 0.8 ? "thua" : "can_bang",
        history7d: mk.history.filter(h => h.item === k).slice(-7),
        volume24h: mk.volume[k] || 0 }; };
    const view = () => ({ ok: true, dau7: mk.dau7, spread: 0.06, rice: itemView("rice"), wood: itemView("wood") });
    if (input.action === "market_view" || input.action === "market_quote") {
      const m0 = await tx.get("guild_members", user.$id) || {}; const r0 = m0.receipts || {};
      const caps = {};
      for (const k of Object.keys(ITEMS)) caps[k] = { buyCapLeft: null, sellCapLeft: null, unlimited: true };
      let quote = null;
      if (input.action === "market_quote" && Object.hasOwn(ITEMS, input.item)) {
        const q0 = Math.min(1000000000, Math.max(1, Math.floor(Number(input.quantity) || 100)));
        const poolQ = mk[input.item];
        quote = { item: input.item, quantity: q0, closed: !!poolQ.closed, available: !poolQ.closed && q0 < poolQ.S,
          buySilver: !poolQ.closed && q0 < poolQ.S ? marketQuote(poolQ, "buy", q0) : null,
          sellSilver: poolQ.closed ? null : marketQuote(poolQ, "sell", q0), expiresAt: now + 30000 };
      }
      return { ...view(), caps, quote }; // view/quote không ghi
    }
    if (input.action !== "market_trade") throw new Error("Thao tác không hợp lệ.");
    const item = Object.hasOwn(ITEMS, input.item) ? ITEMS[input.item] : null; if (!item) throw new Error("Mặt hàng không hợp lệ.");
    const side = input.side === "sell" ? "sell" : "buy";
    const q = Math.floor(Number(input.quantity) || 0);
    if (!Number.isSafeInteger(q) || q < 1) throw new Error("Số lượng không hợp lệ.");
    const m = await tx.get("guild_members", user.$id) || {}; const pid=await playerId(user.$id); const cp=campaignPlayer(await tx.get("guilds",pid));
    m.receipts = m.receipts || {};
    const key = input.requestId ? "market:" + String(input.requestId).slice(0, 80) : "";
    if (key && m.receipts[key]) return { ...view(), duplicate: true };
    const dayKey = `marketday:${vnDay(now)}:${input.item}:${side}`;
    const used = Number(m.receipts[dayKey]) || 0;
    const pool = mk[input.item];
    if(pool.closed){ await tx.put("guilds", "market_v1", mk); // nhật ký đóng ghi bền trước khi trả
      return { ...view(), ok:false, closed:true, error:"Mặt hàng đang đóng." }; }
    if (side === "buy" && q >= pool.S) throw new Error("Kho chợ không đủ hàng.");
    const silver = marketQuote(pool, side, q); if (!Number.isFinite(silver) || silver < 0) throw new Error("Giá chợ không hợp lệ.");
    if (side === "buy" && input.maxSilver !== undefined && silver > Number(input.maxSilver)) throw new Error("Giá đã trượt quá mức chấp nhận.");
    if (side === "sell" && input.minSilver !== undefined && silver < Number(input.minSilver)) throw new Error("Giá đã trượt quá mức chấp nhận.");
    const baseAmt = side === "buy" ? pool.R * q / (pool.S - q) : pool.R * q / (pool.S + q);
    if (side === "buy") {
      m.silver = Number.isFinite(m.silver) ? m.silver : 0; if (m.silver < silver) throw new Error("Chưa đủ Bạc trên sổ server.");
      m.silver -= silver; {const fk=input.item==="rice"?"foodKg":"timber"; cp[fk]=(cp[fk]||0)+q+(m[input.item]||0)+(m[fk]||0); m[input.item]=0; m[fk]=0;} pool.S -= q; pool.R += baseAmt;
    } else {
      {const fk=input.item==="rice"?"foodKg":"timber"; const tot=(cp[fk]||0)+(m[fk]||0)+(m[input.item]||0); if(tot<q) throw new Error("Chưa đủ hàng trên sổ server."); cp[fk]=tot-q; m[fk]=0; m[input.item]=0;} m.silver = (Number.isFinite(m.silver) ? m.silver : 0) + silver; pool.S += q; pool.R -= baseAmt;
    }
    m.receipts[dayKey] = used + q;
    mk.volume = mk.volume || {}; mk.volume[input.item] = (mk.volume[input.item] || 0) + q;
    mk[input.item+"_good"]={S:pool.S,R:pool.R,at:now}; mk.history = [...(mk.history || []), { item: input.item, day: vnDay(now), midPer100: Math.round(pool.R / pool.S * 100) }].slice(-60);
    if (key) m.receipts[key] = now;
    await tx.put("guild_members", user.$id, m); await tx.put("guilds", pid, cp);
    await tx.put("guilds", "market_v1", mk);
    return { ...view(), side, item: input.item, quantity: q, silver,
      walletDelta: { silver: side === "buy" ? -silver : silver } };
  });
}
