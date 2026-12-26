// Chiếu Chỉ mùa phía server: XP chỉ từ sự kiện server kiểm chứng (chốt trận),
// claimed biên lai chống nhận trùng mọi mốc 1..140. Không seed XP từ prefs
// client tự ghi; chỉ khóa claimed cũ từ prefs để không nhận lại.
export const SEASON_MAX_TIER = 140, SEASON_XP_PER_TIER = 100;
const SEASON_START = 1796576400, SEASON_SECONDS = 35 * 86400;
const int = v => Number.isSafeInteger(v) ? v : 0;
export function seasonId(now = Date.now()) {
  return Math.max(1, Math.floor((Math.floor(now / 1000) - SEASON_START) / SEASON_SECONDS) + 1);
}
export function tierReward(tier) {
  if (tier < 1 || tier > SEASON_MAX_TIER) return null;
  if (tier === 20) return { back: true };
  if (tier === 40) return { skinTickets: 3 };
  if (tier === 60) return { tickets: 3 };
  if (tier === 80) return { shards: 10 };
  if (tier === 100) return { skinTickets: 5 };
  if (tier === 120) return { tickets: 5 };
  if (tier === SEASON_MAX_TIER) return { skin: true };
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
  return [...new Set(data.claimedTiers.map(Number).filter(t => t >= 1 && t <= SEASON_MAX_TIER))].sort((a, b) => a - b);
}
function view(state, member) {
  return { ok: true, season: { seasonId: state.seasonId, xp: state.xp,
    level: Math.min(SEASON_MAX_TIER, Math.floor(state.xp / SEASON_XP_PER_TIER)),
    claimedTiers: state.claimed, pendingShards: state.pendingShards, cosmetics: state.cosmetics,
    progress: (() => { const d=state.daily||{}, w=state.weekly||{}, r=state.receipts||{};
      const has=k=>!!r[k+":"+(k.startsWith("daily")?d.day:w.week)];
      return { daily:{day:d.day||"",plays:int(d.plays),wins:int(d.wins),
          milestones:{play1:has("daily-play1"),play3:has("daily-play3"),win1:has("daily-win1"),win3:has("daily-win3")}},
        weekly:{week:w.week||"",plays:int(w.plays),wins:int(w.wins),brawlWins:int(w.brawlWins),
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
  return db.transaction(async tx => {
    let state = await tx.get("guilds", stateId);
    let member = await tx.get("guild_members", uid) || { name: user.name || "", silver: 0, gold: 0, tickets: 0 };
    if (!state || typeof state !== "object" || state.seasonId !== season)
      state = { seasonId: season, xp: 0, claimed: seedClaimed(user, season), pendingShards: 0, cosmetics: [], receipts: {} };
    if (input.action === "season_match_xp") { // nội bộ server gọi khi chốt trận
      const key = String(input.matchId || "");
      if (key && !state.receipts[key]) {
        state.receipts[key] = 1;
        let grant = input.won ? 50 : 30;
        // Nhiệm vụ ngày/tuần + Loạn Đấu từ chính sự kiện chốt trận server,
        // biên lai theo ngày/tuần/mốc chống cộng đôi, giữ nhịp mốc cũ.
        const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
        const week = day.slice(0, 4) + "-W" + Math.ceil((now / 86400000) / 7);
        state.daily = state.daily?.day === day ? state.daily : { day, plays: 0, wins: 0 };
        state.weekly = state.weekly?.week === week ? state.weekly : { week, plays: 0, wins: 0, brawlWins: 0 };
        state.daily.plays++; state.weekly.plays++;
        if (input.won) { state.daily.wins++; state.weekly.wins++; }
        const bonus = (cond, xp, k) => { if (cond && !state.receipts[k]) { state.receipts[k] = 1; grant += xp; } };
        bonus(state.daily.plays >= 1, 10, "daily-play1:" + day);
        bonus(state.daily.plays >= 3, 20, "daily-play3:" + day);
        bonus(state.daily.wins >= 1, 15, "daily-win1:" + day);
        bonus(state.daily.wins >= 3, 25, "daily-win3:" + day);
        bonus(state.weekly.plays >= 10, 150, "weekly-play10:" + week);
        bonus(state.weekly.plays >= 25, 250, "weekly-play25:" + week);
        bonus(state.weekly.wins >= 10, 200, "weekly-win10:" + week);
        if (input.mode === "brawl_weekly" && input.won) {
          state.weekly.brawlWins++;
          bonus(state.weekly.brawlWins >= 1, 50, "brawl1:" + week);
          bonus(state.weekly.brawlWins >= 3, 100, "brawl3:" + week);
          bonus(state.weekly.brawlWins >= 5, 150, "brawl5:" + week);
        }
        state.xp = Math.min(SEASON_MAX_TIER * SEASON_XP_PER_TIER, int(state.xp) + grant);
        await tx.put("guilds", stateId, state);
      }
      return view(state, member);
    }
    if (input.action === "season_claim") {
      const tier = Number(input.tier);
      const level = Math.min(SEASON_MAX_TIER, Math.floor(int(state.xp) / SEASON_XP_PER_TIER));
      if (!Number.isInteger(tier) || tier < 1 || tier > level) throw new Error("Chưa đạt mốc Chiếu Chỉ này.");
      if (state.claimed.includes(tier)) return { ...view(state, member), duplicate: true, granted: {} };
      const r = tierReward(tier);
      state.claimed.push(tier); state.claimed.sort((a, b) => a - b);
      member.silver = int(member.silver) + int(r.silver);
      member.tickets = int(member.tickets) + int(r.tickets);
      member.skinTickets = int(member.skinTickets) + int(r.skinTickets);
      if (r.materials) { member.materials = member.materials || {};
        for (const [k, v] of Object.entries(r.materials)) member.materials[k] = int(member.materials[k]) + v; }
      state.pendingShards = int(state.pendingShards) + int(r.shards);
      if (r.back && !state.cosmetics.includes("season_back")) state.cosmetics.push("season_back");
      if (r.skin) { if (!state.cosmetics.includes("season_title")) state.cosmetics.push("season_title");
        if (!state.cosmetics.includes("skin_ltk_nhu_nguyet")) state.cosmetics.push("skin_ltk_nhu_nguyet"); }
      await tx.put("guild_members", uid, member);
      await tx.put("guilds", stateId, state);
      return { ...view(state, member), duplicate: false, granted: r };
    }
    if (input.action === "season_view") { await tx.put("guilds", stateId, state); return view(state, member); }
    throw new Error("Thao tác Chiếu Chỉ không hợp lệ.");
  });
}
