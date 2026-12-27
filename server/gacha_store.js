// Thần Điện: quay đều đủ 100 tướng, không bảo hiểm (Bệ hạ chốt 2026-12-26).
export const GACHA_POOL_SIZE = 100;
export function gachaDrawHero(rand = Math.random) { return 1 + Math.floor(rand() * GACHA_POOL_SIZE); }
export async function gachaAction(db, user, input, now = Date.now()) {
  if (input.action === "gacha_view") return db.transaction(async tx => { const m=await tx.get("guild_members",user.$id)||{}; const shards={}; if(m.shards&&typeof m.shards==="object"&&!Array.isArray(m.shards)) for(const [k,v] of Object.entries(m.shards)){const h=Number(k); if(Number.isInteger(h)&&h>=1&&h<=100) shards[h]=(shards[h]||0)+Math.max(0,Math.floor(Number(v)||0));} return { ok:true, poolSize:GACHA_POOL_SIZE, odds:"1/100", pity:false, serverTime:now, shards, ownedHeroes:[...new Set((Array.isArray(m.ownedHeroes)?m.ownedHeroes:[]).map(Number).filter(x=>Number.isInteger(x)&&x>=1&&x<=100))], heroTickets:Math.max(0,Math.floor(Number(m.tickets)||0)), tickets:Math.max(0,Math.floor(Number(m.tickets)||0)), unlockCost:10, exchangeCost:3, ticketExchangeCost:20 }; });
  if (input.action === "gacha_refund") return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {}; {const _s={}; if(m.shards&&typeof m.shards==="object"&&!Array.isArray(m.shards)) for(const [k,v] of Object.entries(m.shards)){const h=Number(k); if(Number.isInteger(h)&&h>=1&&h<=100) _s[h]=(_s[h]||0)+Math.max(0,Math.floor(Number(v)||0));} m.shards=_s; m.tickets=Math.max(0,Math.floor(Number(m.tickets)||0));}
    if (m.gachaRefund && Object.keys(m.gachaRefund).length) return { ok: true, duplicate: true, refunded: m.gachaRefund };
    const refunded = {};
    const levels = {};
    for (const [k, lv] of Object.entries(m.heroLevels || {})) { const h = Number(k); if (Number.isInteger(h) && h >= 1 && h <= 100) levels[h] = Math.max(levels[h] || 0, lv | 0); }
    for (const [hero, lv] of Object.entries(levels)) {
      const oldCost = [0, 100, 200, 300, 400, 500][Math.min(5, lv | 0)] || 0;
      const newCost = [0, 10, 30, 70, 140, 250][Math.min(5, lv | 0)] || 0;
      const r = Math.min(100, Math.max(0, oldCost - newCost));
      if (r) { m.shards[hero] = (m.shards[hero] || 0) + r; refunded[hero] = r; }
    }
    if (!Object.keys(refunded).length) return { ok: true, refunded, pending: true };
    m.gachaRefund = refunded;
    await tx.put("guild_members", user.$id, m);
    return { ok: true, refunded };
  });
  if (input.action === "gacha_exchange") return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {}; m.shards = (m.shards&&typeof m.shards==="object"&&!Array.isArray(m.shards))?m.shards:{}; { const _n={}; for(const [k,v] of Object.entries(m.shards)){const h=Number(k); if(Number.isInteger(h)&&h>=1&&h<=100) _n[h]=(_n[h]||0)+Math.max(0,Math.floor(Number(v)||0));} m.shards=_n; }
    const week = Math.floor((now + 7 * 3600000) / (7 * 86400000));
    if (m.shardExchange?.week !== week) m.shardExchange = { week, chosen: 0, tickets: 0 };
    { const _l={}; for(const [k,v] of Object.entries(m.shardLocks||{})){const h=Number(k); if(Number.isInteger(h)&&h>=1&&h<=100&&Array.isArray(v)) _l[h]=(_l[h]||[]).concat(v);} m.shardLocks=_l; } const lockedOf = k => ((m.shardLocks || {})[k] || []).filter(l => l.until > now).reduce((a, l) => a + (l.count | 0), 0);
    const freeOf = k => Math.max(0, Math.max(0, m.shards[k] | 0) - lockedOf(k));
    const total = Object.keys(m.shards).reduce((a, k) => a + freeOf(k), 0);
    const take = n => { let left = n; for (const k of Object.keys(m.shards)) { const u = Math.min(left, freeOf(k)); m.shards[k] -= u; left -= u; if (!left) break; } };
    if (input.to === "ticket") {
      if (total < 20) throw new Error("Cần 20 mảnh để đổi 1 Vé.");
      take(20); m.tickets = Math.max(0,Math.floor(Number(m.tickets)||0)) + 1; m.shardExchange.tickets++;
    } else {
      const hero = Math.floor(Number(input.heroId)); if (!(hero >= 1 && hero <= 100)) throw new Error("Tướng không hợp lệ.");
      if (total - freeOf(hero) < 3) throw new Error("Cần 3 mảnh tướng khác.");
      let left = 3; for (const k of Object.keys(m.shards)) { if (+k === hero) continue; const u = Math.min(left, freeOf(k)); m.shards[k] -= u; left -= u; if (!left) break; }
      m.shards[hero] = (m.shards[hero] || 0) + 1; m.shardExchange.chosen++;
    }
    await tx.put("guild_members", user.$id, m);
    return { ok: true, shardExchange: m.shardExchange, shards:m.shards, tickets:m.tickets||0, walletDelta:{tickets:input.to==="ticket"?1:0} };
  });
  if (input.action === "gacha_unlock") return db.transaction(async tx => { const m = await tx.get("guild_members", user.$id) || {}; m.shards=(m.shards&&typeof m.shards==="object"&&!Array.isArray(m.shards))?m.shards:{}; { const _n={}; for(const [k,v] of Object.entries(m.shards)){const h=Number(k); if(Number.isInteger(h)&&h>=1&&h<=100) _n[h]=(_n[h]||0)+Math.max(0,Math.floor(Number(v)||0));} m.shards=_n; } const hero=Math.floor(Number(input.heroId)); if(!(hero>=1&&hero<=100)) throw new Error("Tướng không hợp lệ."); m.ownedHeroes=Array.isArray(m.ownedHeroes)?m.ownedHeroes:[]; if(m.ownedHeroes.map(Number).includes(hero)) return {ok:true,duplicate:true,ownedHeroes:m.ownedHeroes}; if((m.shards[hero]|0)<10) throw new Error("Cần 10 mảnh để mở tướng."); m.shards[hero]-=10; m.ownedHeroes.push(hero); await tx.put("guild_members",user.$id,m); return {ok:true,heroId:hero,ownedHeroes:m.ownedHeroes,shards:m.shards}; });
  if (input.action !== "gacha_draw") throw new Error("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const key = input.requestId ? "gacha:" + String(input.requestId).slice(0, 80) : "";
    if (key && m.receipts[key]) return { ok: true, duplicate: true, heroId: m.receipts[key].heroId, poolSize: 100, odds: "1/100", pity: false };
    m.tickets=Math.max(0,Math.floor(Number(m.tickets)||0)); if (m.tickets < 1) throw new Error("Chưa có Vé Tướng trên sổ server.");
    m.tickets -= 1;
    const heroId = gachaDrawHero();
    m.shards=(m.shards&&typeof m.shards==="object"&&!Array.isArray(m.shards))?m.shards:{}; {const _n={}; for(const [k,v] of Object.entries(m.shards)){const h=Number(k); if(Number.isInteger(h)&&h>=1&&h<=100) _n[h]=(_n[h]||0)+Math.max(0,Math.floor(Number(v)||0));} m.shards=_n;} m.shards[heroId]=(m.shards[heroId]||0)+5; for(const k of Object.keys(m.receipts)) if(k.startsWith("gacha:")&&now-(m.receipts[k]?.at||0)>30*86400000) delete m.receipts[k];
    if (key) m.receipts[key] = { heroId, at: now };
    await tx.put("guild_members", user.$id, m);
    return { ok: true, heroId, poolSize: 100, odds: "1/100", pity: false, walletDelta: { tickets: -1, shards: { [heroId]: 5 } } };
  });
}
