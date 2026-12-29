// Chiếu Chỉ mùa phía server: XP chỉ từ sự kiện server kiểm chứng (chốt trận),
// claimed biên lai chống nhận trùng mọi mốc 1..140. Không seed XP từ prefs
// client tự ghi; chỉ khóa claimed cũ từ prefs để không nhận lại.
export const SEASON_MAX_TIER = 140, SEASON_XP_PER_TIER = 100;
const SEASON_START = 1796576400, SEASON_SECONDS = 35 * 86400;
// Thẻ #22: mảnh giữ phần lẻ (25.9), không qua int() khi lưu/cộng.
const rawAmount = v => { const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN); return Number.isFinite(n) && n > 0 ? n : 0; };
// Ledger mảnh idempotent: entry theo nguồn cấp, di trú legacy đúng 1 lần
// (mig:v1) ghi cả hai sổ; có entry thì không bao giờ suy luận/cộng lại.
function ensureShardLedger(state, member, claimedEvidence, now) {
  if (!state.shardLedger || typeof state.shardLedger !== 'object' || Array.isArray(state.shardLedger)) state.shardLedger = { v: 1, entries: {} };
  if (!state.shardLedger.entries || typeof state.shardLedger.entries !== 'object') state.shardLedger.entries = {};
  const entries = state.shardLedger.entries;
  const memberMark = member.seasonShardMig && typeof member.seasonShardMig === 'object' ? member.seasonShardMig : null;
  const memberBefore = rawAmount(member.pendingShards), stateBefore = rawAmount(state.pendingShards);
  if (entries['mig:v1'] || memberMark?.id === 'mig:v1') {
    const amount = rawAmount(entries['mig:v1']?.amount ?? memberMark?.amount);
    if (!entries['mig:v1']) entries['mig:v1'] = { kind: 'legacy-migration', amount, at: memberMark.at || now, evidence: { rule: 'member-mark' } };
    if (!memberMark) member.seasonShardMig = { id: 'mig:v1', amount, at: entries['mig:v1'].at || now };
    if (memberMark && rawAmount(memberMark.amount) !== amount) entries['mig:v1'].evidence = { ...(entries['mig:v1'].evidence || {}), rule: 'conflict' };
    state.shardLedger.migratedShards = 'mig:v1'; state.migratedShards = 'mig:v1';
    state.pendingShards = memberBefore;
    return true;
  }
  let amount = 0, rule;
  if (claimedEvidence > 0 && memberBefore < stateBefore) { amount = stateBefore; rule = 'claimed-legacy-credit'; }
  else if (claimedEvidence === 0) rule = 'mirror-no-claimed';
  else rule = 'already-covered';
  member.pendingShards = memberBefore + amount;
  state.pendingShards = member.pendingShards;
  entries['mig:v1'] = { kind: 'legacy-migration', amount, at: now, memberBefore, memberAfter: member.pendingShards, stateBefore, evidence: { claimed: claimedEvidence, rule } };
  member.seasonShardMig = { id: 'mig:v1', amount, at: now };
  state.shardLedger.migratedShards = 'mig:v1'; state.migratedShards = 'mig:v1';
  return true;
}
function grantShards(state, member, id, amount, now) {
  if (!state.shardLedger?.entries) ensureShardLedger(state, member, 0, now);
  if (state.shardLedger.entries[id]) return false;
  const before = rawAmount(member.pendingShards);
  member.pendingShards = before + amount; state.pendingShards = member.pendingShards;
  state.shardLedger.entries[id] = { kind: 'grant', amount, at: now, memberBefore: before, memberAfter: member.pendingShards };
  return true;
}
const int = v => { if(typeof v==='number'&&Number.isFinite(v)) return Math.max(0,Math.trunc(v)); if(typeof v==='string'&&v.trim()!==''){const n=Number(v); if(Number.isFinite(n)) return Math.max(0,Math.trunc(n));} return 0; };
export function seasonId(now = Date.now()) {
  return Math.max(1, Math.floor((Math.floor(now / 1000) - SEASON_START) / SEASON_SECONDS) + 1);
}
export function tierReward(tier) {
  if (tier < 1 || tier > SEASON_MAX_TIER) return null;
  if (tier === 20) return { tickets: 2 };
  if (tier === 40) return { skinTickets: 3 };
  if (tier === 60) return { tickets: 3 };
  if (tier === 80) return { shards: 10 };
  if (tier === 100) return { skinTickets: 5 };
  if (tier === 120) return { tickets: 5 };
  if (tier === SEASON_MAX_TIER) return { skin: true, skinTickets: 5 };
  switch (tier % 10) {
    case 1: return { silver: 300 };
    case 2: return { materials: { dong_do: 5 } };
    case 3: return { materials: { sat_lam_son: 5 } };
    case 4: case 8: return { shards: 5 };
    case 5: return { tickets: 1 };
    case 6: return { silver: 600 };
    case 7: return { materials: { go_lim: 3, tram_huong: 3 } };
    case 9: return { skinTickets: 1 };
    default: return { materials: { ngoc_ty: 1 } };
  }
}
async function seasonStateId(uid) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("season-pass|" + uid));
  return "sp_" + Array.from(new Uint8Array(d).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
}
function seedClaimed(user, season) {
  let data = user?.prefs?.seasonPassData ?? user?.prefs?.season_pass_data;
  if (typeof data === "string") { try { data = JSON.parse(data); } catch { data = null; } }
  if (!data || Number(data.seasonId) !== season || !Array.isArray(data.claimedTiers)) return [];
  return [...new Set(data.claimedTiers.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(t => t >= 1 && t <= SEASON_MAX_TIER))].sort((a, b) => a - b);
}
function view(state, member, now = Date.now()) {
  return { ok: true, season: { seasonId: state.seasonId, xp: Math.min(14000,Math.max(0,Number(state.xp)||0)),
    level: Math.min(SEASON_MAX_TIER, Math.max(0,Math.floor(Math.min(14000,Math.max(0,Number(state.xp)||0)) / SEASON_XP_PER_TIER))),
    claimedTiers: state.claimed, pendingShards: int(member.pendingShards), cosmetics: state.cosmetics, prevSeason: (state.prevSeason&&typeof state.prevSeason==="object"&&!Array.isArray(state.prevSeason))?state.prevSeason:null, prevWeekly: state.prevWeekly||null, prevBrawlItems: state.prevWeekly?.week?{item1:!!state.receipts?.["brawl-item1:"+state.prevWeekly.week],item3:!!state.receipts?.["brawl-item3:"+state.prevWeekly.week],item5:!!state.receipts?.["brawl-item5:"+state.prevWeekly.week]}:null, brawlClaimUntil: (()=>{const w=state.prevWeekly?.week||"";const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(w);if(!m)return null;const d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));if(d.getUTCFullYear()!==+m[1]||d.getUTCMonth()!==+m[2]-1||d.getUTCDate()!==+m[3])return null;return new Date(Date.parse(w+"T00:00:00+07:00")+14*86400000).toISOString();})(),
    progress: (() => { const _vn=new Date(now+7*3600000), _day=_vn.toISOString().slice(0,10), _mon=new Date(Date.UTC(_vn.getUTCFullYear(),_vn.getUTCMonth(),_vn.getUTCDate()-((_vn.getUTCDay()+6)%7))), _week=_mon.toISOString().slice(0,10);
      const d=state.daily?.day===_day?state.daily:{day:_day,plays:0,wins:0}, w=state.weekly?.week===_week?state.weekly:{week:_week,plays:0,wins:0,brawlWins:0}, r=(state.receipts&&typeof state.receipts==="object"&&!Array.isArray(state.receipts))?state.receipts:{};
      const has=k=>!!r[k+":"+(k.startsWith("daily")?d.day:w.week)];
      return { daily:{day:d.day||"",plays:int(d.plays),wins:int(d.wins),
          milestones:{play1:has("daily-play1"),play3:has("daily-play3"),win1:has("daily-win1"),win3:has("daily-win3")}},
        weekly:{week:w.week||"",plays:int(w.plays),wins:int(w.wins),brawlWins:int(w.brawlWins),
          brawlItems:{item1:!!r["brawl-item1:"+w.week],item3:!!r["brawl-item3:"+w.week],item5:!!r["brawl-item5:"+w.week]},
        mutator:["VAN_TIEN","MUA_CAM_NANG","HUYET_CHIEN","LIEN_HOAN_NGU_HANH","KHO_BAU_HOANG_THANH"][Number.isFinite(Date.parse(w.week+"T00:00:00Z"))?Math.abs(Math.floor(Date.parse(w.week+"T00:00:00Z")/604800000))%5:0],
        milestones:{play10:has("weekly-play10"),play25:has("weekly-play25"),win10:has("weekly-win10"),
            brawl1:has("brawl1"),brawl3:has("brawl3"),brawl5:has("brawl5")}} }; })() },
    wallet: { silver: int(member.silver), gold: int(member.gold), tickets: int(member.tickets),
      skinTickets: int(member.skinTickets), tokens: int(member.tokens),
      materials: member.materials || {}, shards: member.shards || {} } };
}
export async function seasonAction(db, user, input, now = Date.now()) {
  const uid = user?.$id;
  if (typeof uid !== "string" || !uid) throw new Error("Vui lòng đăng nhập lại.");
  const season = seasonId(now), stateId = await seasonStateId(uid);
  const _result = await db.transaction(async tx => {
    let state = await tx.get("guilds", stateId);
    const _claimedEvidence = (state && typeof state === 'object' && Array.isArray(state.claimed)) ? state.claimed.length : 0; // bằng chứng server, không seed prefs
    let member = await tx.get("guild_members", uid) || { name: user.name || "", silver: 0, gold: 0, tickets: 0 };
    if (!state || typeof state !== "object" || state.seasonId !== season) {
      const old = state && typeof state === "object" ? state : null;
      state = { seasonId: season, xp: 0, claimed: seedClaimed(user, season),
        pendingShards: rawAmount(old?.pendingShards), cosmetics: Array.isArray(old?.cosmetics) ? old.cosmetics : [], receipts: (old?.receipts && typeof old.receipts === 'object' && !Array.isArray(old.receipts)) ? old.receipts : {}, shardLedger: old?.shardLedger, migratedShards: old?.migratedShards,
        prevSeason: old && old.seasonId === season - 1 ? { seasonId: old.seasonId, xp: int(old.xp), claimed: old.claimed || [], until: (SEASON_START + (season - 1) * SEASON_SECONDS) * 1000 + 7 * 86400000 } : (old?.prevSeason || null) };
    }
    if (!state.receipts || typeof state.receipts !== "object" || Array.isArray(state.receipts)) state.receipts = {};
    state.xp = int(state.xp); state.claimed = Array.isArray(state.claimed) ? [...new Set(state.claimed.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(t=>Number.isInteger(t)&&t>=1&&t<=SEASON_MAX_TIER))] : [];
    state.cosmetics = Array.isArray(state.cosmetics) ? state.cosmetics : [];
    let _ledgerDirty = ensureShardLedger(state, member, _claimedEvidence, now);
    if (state.cosmetics.includes('skin_ltk_nhu_nguyet')) { member.skins = Array.isArray(member.skins) ? member.skins : []; if (!member.skins.includes('skin_ltk_nhu_nguyet')) { member.skins.push('skin_ltk_nhu_nguyet'); _ledgerDirty = true; } }
    const _putBoth = async () => { if (_ledgerDirty) { await tx.put('guild_members', uid, member); await tx.put('guilds', stateId, state); _ledgerDirty = false; } };
    try {
    if (state.prevSeason && (typeof state.prevSeason!=="object" || Array.isArray(state.prevSeason))) state.prevSeason=null; if (state.prevSeason && typeof state.prevSeason==="object") { state.prevSeason.xp=Math.min(14000,Math.max(0,int(state.prevSeason.xp))); state.prevSeason.claimed=Array.isArray(state.prevSeason.claimed)?[...new Set(state.prevSeason.claimed.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(t=>Number.isInteger(t)&&t>=1&&t<=SEASON_MAX_TIER))]:[]; }
    { const _vn=new Date(now+7*3600000), _mon=new Date(Date.UTC(_vn.getUTCFullYear(),_vn.getUTCMonth(),_vn.getUTCDate()-((_vn.getUTCDay()+6)%7))), _week=_mon.toISOString().slice(0,10), _prev=new Date(_mon-7*86400000).toISOString().slice(0,10);
      const cleanWeek=w=>w&&typeof w==="object"&&!Array.isArray(w)&&/^\d{4}-\d{2}-\d{2}$/.test(w.week||"")?{week:w.week,plays:Math.max(0,int(w.plays)),wins:Math.max(0,int(w.wins)),brawlWins:Math.max(0,int(w.brawlWins))}:null;
      state.weekly=cleanWeek(state.weekly); state.prevWeekly=cleanWeek(state.prevWeekly);
      if (state.weekly && state.weekly.week!==_week) {
        if (state.weekly.week===_prev) state.prevWeekly=state.weekly;
        state.weekly={week:_week,plays:0,wins:0,brawlWins:0};
      }
      if (state.prevWeekly && state.prevWeekly.week!==_prev) state.prevWeekly=null;
      if (!state.weekly) state.weekly={week:_week,plays:0,wins:0,brawlWins:0};
    }
    if (input.action === "season_match_xp") { // nội bộ server gọi khi chốt trận
      const key = String(input.matchId || "");
      if (key && !state.receipts[key]) {
        state.receipts[key] = 1;
        let grant = input.won ? 50 : 30;
        // Nhiệm vụ ngày/tuần + Loạn Đấu từ chính sự kiện chốt trận server,
        // biên lai theo ngày/tuần/mốc chống cộng đôi, giữ nhịp mốc cũ.
        const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
        const vn = new Date(now + 7 * 3600000);
        const monday = new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - ((vn.getUTCDay() + 6) % 7)));
        const week = monday.toISOString().slice(0, 10); // khóa tuần thứ Hai giờ Việt Nam
        state.daily = state.daily?.day === day ? state.daily : { day, plays: 0, wins: 0 };
        if (state.weekly?.week !== week) { if (state.weekly?.week) state.prevWeekly = state.weekly; state.weekly = { week, plays: 0, wins: 0, brawlWins: 0 }; }
        state.daily.plays++; state.weekly.plays++;
        if (input.won) { state.daily.wins++; state.weekly.wins++; }
        const bonus = (cond, xp, k) => { if (cond && !state.receipts[k]) { state.receipts[k] = 1; grant += xp; } };
        bonus(state.daily.plays >= 1, 20, "daily-play1:" + day);
        bonus(state.daily.plays >= 3, 40, "daily-play3:" + day);
        bonus(state.daily.wins >= 1, 25, "daily-win1:" + day);
        bonus(state.daily.wins >= 3, 35, "daily-win3:" + day);
        bonus(state.weekly.plays >= 10, 200, "weekly-play10:" + week);
        bonus(state.weekly.plays >= 25, 350, "weekly-play25:" + week);
        bonus(state.weekly.wins >= 10, 250, "weekly-win10:" + week);
        if (input.mode === "brawl_weekly" && input.won) {
          state.weekly.brawlWins++;
          bonus(state.weekly.brawlWins >= 1, 75, "brawl1:" + week);
          bonus(state.weekly.brawlWins >= 3, 125, "brawl3:" + week);
          bonus(state.weekly.brawlWins >= 5, 200, "brawl5:" + week);
        }
        { const daysElapsed = Math.max(0, Math.floor((Math.floor(now / 1000) - SEASON_START - (season - 1) * SEASON_SECONDS) / 86400));
          if (int(state.xp) < 400 * daysElapsed) {
            if (state.catchupDay?.day !== day) state.catchupDay = { day, used: 0 };
            const cu = Math.min(Math.floor((input.won ? 50 : 30) / 2), Math.max(0, 100 - state.catchupDay.used));
            state.catchupDay.used += cu; grant += cu;
          } }
        state.xp = Math.min(SEASON_MAX_TIER * SEASON_XP_PER_TIER, int(state.xp) + grant);
        await tx.put("guilds", stateId, state);
      }
      await _putBoth(); return view(state, member, now);
    }
    if (input.action === "season_brawl_claim") {
      const wins = int(input.wins);
      if (![1,3,5].includes(wins)) throw new Error("Mốc Loạn Đấu không hợp lệ.");
      { const candidates=[state.prevWeekly,state.weekly].filter(Boolean);
        state._brawlWeekly=candidates.find(w=>int(w.brawlWins)>=wins && !state.receipts["brawl-item"+wins+":"+w.week])
          || candidates.find(w=>int(w.brawlWins)>=wins) || null;
        if (!state._brawlWeekly) throw new Error(state.prevWeekly||state.weekly?.brawlWins
          ? "Chưa đạt mốc Loạn Đấu này." : "Mốc Loạn Đấu tuần cũ đã hết ân hạn nhận bù."); }
      const key = "brawl-item" + wins + ":" + state._brawlWeekly.week; delete state._brawlWeekly;
      if (state.receipts[key]) { await _putBoth(); return { ...view(state, member, now), duplicate: true, granted: {} }; }
      state.receipts[key] = 1; const granted = {};
      if (wins === 1) { member.silver = int(member.silver) + 500; granted.silver = 500;
        member.materials = member.materials || {}; member.materials.dong_do = int(member.materials.dong_do) + 5; granted.materials = { dong_do: 5 }; }
      if (wins === 3) { member.tickets = int(member.tickets) + 1; granted.tickets = 1;
        member.materials = member.materials || {};
        member.materials.go_lim = int(member.materials.go_lim) + 3; member.materials.tram_huong = int(member.materials.tram_huong) + 3;
        granted.materials = { go_lim: 3, tram_huong: 3 }; }
      if (wins === 5) { member.materials = member.materials || {}; member.materials.ngoc_ty = int(member.materials.ngoc_ty) + 1;
        grantShards(state, member, 'brawl:' + key, 5, now); granted.materials = { ngoc_ty: 1 }; granted.shards = 5; }
      await tx.put("guild_members", uid, member); await tx.put("guilds", stateId, state); _ledgerDirty = false;
      return { ...view(state, member, now), duplicate: false, granted };
    }
    if (input.action === "season_claim") {
      const tier = Number(input.tier);
      const level = Math.min(SEASON_MAX_TIER, Math.floor(int(state.xp) / SEASON_XP_PER_TIER));
      const prev = state.prevSeason;
      const prevLevel = prev && prev.until > now ? Math.min(SEASON_MAX_TIER, Math.floor(int(prev.xp) / SEASON_XP_PER_TIER)) : 0;
      const fromPrev = !!input.prevSeason && tier <= prevLevel;
      if (!Number.isInteger(tier) || tier < 1 || (tier > level && !fromPrev)) throw new Error("Chưa đạt mốc Chiếu Chỉ này.");
      if (fromPrev ? prev.claimed.includes(tier) : state.claimed.includes(tier)) { await _putBoth(); return { ...view(state, member, now), duplicate: true, granted: {} }; }
      const r = tierReward(tier);
      if (fromPrev) { prev.claimed.push(tier); prev.claimed.sort((a, b) => a - b); }
      else { state.claimed.push(tier); state.claimed.sort((a, b) => a - b); }
      member.silver = int(member.silver) + int(r.silver);
      member.tickets = int(member.tickets) + int(r.tickets);
      member.skinTickets = int(member.skinTickets) + int(r.skinTickets);
      if (r.materials) { member.materials = member.materials || {};
        for (const [k, v] of Object.entries(r.materials)) member.materials[k] = int(member.materials[k]) + v; }
      if (int(r.shards) > 0) grantShards(state, member, 'season:' + (fromPrev ? prev.seasonId : season) + ':tier:' + tier, int(r.shards), now); else { member.pendingShards = rawAmount(member.pendingShards); state.pendingShards = member.pendingShards; }
      if (r.skin) { if (!state.cosmetics.includes("skin_ltk_nhu_nguyet")) state.cosmetics.push("skin_ltk_nhu_nguyet"); member.skins=Array.isArray(member.skins)?member.skins:[]; if(!member.skins.includes("skin_ltk_nhu_nguyet")) member.skins.push("skin_ltk_nhu_nguyet"); }
      await tx.put("guild_members", uid, member);
      await tx.put("guilds", stateId, state); _ledgerDirty = false;
      return { ...view(state, member, now), duplicate: false, granted: r };
    }
    if (input.action === "season_view") { await tx.put("guild_members", uid, member); await tx.put("guilds", stateId, state); _ledgerDirty = false; return view(state, member, now); }
    throw new Error("Thao tác Chiếu Chỉ không hợp lệ.");
    } catch (e) { await _putBoth(); return { __error: e }; }
  });
  if (_result && _result.__error) throw _result.__error;
  return _result;
}
