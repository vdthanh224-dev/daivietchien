// CT0006 (DD65/DD78/DD206/DD241/DD242/DD243): Bang Chien Cong ky TUAN,
// chi nguoi that dua top/nhan suat. Top 100, suat A 1000/700/500/300/150/75
// Bac (1/2/3/4-10/11-50/51-100), tong toi da 14.050 Bac/tuan, thuong du
// khong cat tran. NPC chi lap ghe tran: khong vao bang/khong hang/khong
// suat; hang bot_/ai_/actor_kind=npc bi loc, chi dem npc_filtered_count.
// Thieu nguoi that thi suat huy, khong phat cho NPC, khong chia lai.
// Bien lai merit:<week> chong phat doi. Cong diem nguoi that giu cu:
// PvP thang 108, thang NPC giam dan.
import { reconcileGateResult } from "./g07-dormant-bundle.mjs";
export const MERIT_PERIOD = "week";
export const MERIT_TOP_N = 100;
export const MERIT_REWARD_TIERS = Object.freeze([
  Object.freeze({ tu: 1, den: 1, bac_suat: "hang_1", silver: 1000 }),
  Object.freeze({ tu: 2, den: 2, bac_suat: "hang_2", silver: 700 }),
  Object.freeze({ tu: 3, den: 3, bac_suat: "hang_3", silver: 500 }),
  Object.freeze({ tu: 4, den: 10, bac_suat: "hang_4_10", silver: 300 }),
  Object.freeze({ tu: 11, den: 50, bac_suat: "hang_11_50", silver: 150 }),
  Object.freeze({ tu: 51, den: 100, bac_suat: "hang_51_100", silver: 75 }),
]);
export const MERIT_TOTAL_MAX_SILVER = 14050;
export const MERIT_BOARD_SUBTITLE =
  "Chỉ người thật · NPC chỉ lấp trận, không xếp hạng, không chiếm suất thưởng";
const VN_OFFSET_MS = 7 * 3600000;
// Khoa ky tuan gio Viet Nam, tuan bat dau thu Hai, dang ISO "2026-W01".
export function meritWeekKey(now = Date.now()) {
  const d = new Date(now + VN_OFFSET_MS);
  const day = (d.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  const thursday = new Date(monday.getTime() + 3 * 86400000);
  const isoYear = thursday.getUTCFullYear();
  const jan4 = new Date(Date.UTC(isoYear, 0, 4));
  const firstMonday = new Date(Date.UTC(isoYear, 0, 4 - ((jan4.getUTCDay() + 6) % 7)));
  const week = 1 + Math.round((monday - firstMonday) / (7 * 86400000));
  return `${isoYear}-W${String(week).padStart(2, "0")}`;
}
export const meritPrevWeekKey = (now = Date.now()) => meritWeekKey(now - 7 * 86400000);
export function meritReward(rank) {
  const r = Math.floor(Number(rank) || 0);
  const tier = MERIT_REWARD_TIERS.find((t) => r >= t.tu && r <= t.den);
  return tier ? { silver: tier.silver, rice: 0, bac_suat: tier.bac_suat, human_rank: r }
    : { silver: 0, rice: 0, bac_suat: null, human_rank: r > 0 ? r : null };
}
const isNpcId = (uid) => /^(bot_|ai_)/i.test(String(uid || ""));
const cleanUid = (s) => typeof s === "string" && s.length > 0 && s.trim() === s
  && !/[\p{Cf}\u0000-\u001f\u007f-\u009f]/u.test(s);
// Thang nguoi that tu board.entries ({uid:points} cu hoac {uid:{...}}).
// NPC bi loc khong hang; hoa diem: diem -> thang -> dat som -> uid.
// DD97/DD108 (tang-toc25 lan09): hang co rac/uid ban/actor chet/score rac
// vao quarantined (khong thang/khong suat, khong trim-gop); neu hang cach
// ly co the o vung suat (diem khong doc duoc, hoac thang chua du 100, hoac
// diem >= diem hang 100) thi hold_required: claim hoan, khong dot bien lai.
// NPC ro co (actor_kind npc/isAI/is_npc boolean true/bot_) loc nhu cu,
// khong giu phat nguoi that.
export function buildMeritLadder(entries = {}) {
  const rows = []; let npc_filtered_count = 0; const quarantined = [];
  const plain = entries && typeof entries === "object" && !Array.isArray(entries);
  for (const [uid, raw] of Object.entries(plain ? entries : {})) {
    const e = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : { points: raw };
    const pts = typeof e.points === "number" && Number.isFinite(e.points)
      && e.points >= 0 && e.points <= Number.MAX_SAFE_INTEGER
      ? Math.floor(e.points) : null;
    const flagGarbage = ["isAI", "is_npc", "is_bot", "actorAlive"].some(
      (k) => e[k] !== undefined && typeof e[k] !== "boolean");
    if (!cleanUid(uid) || flagGarbage || pts === null
      || (e.wins !== undefined && (!Number.isSafeInteger(e.wins) || e.wins < 0))
      || (e.reachedAt !== undefined && e.reachedAt !== null
        && (typeof e.reachedAt !== "number" || !Number.isFinite(e.reachedAt)
          || e.reachedAt < 0))) {
      quarantined.push({ userId: uid, points: pts,
        reason: !cleanUid(uid) ? "USER_ID_DIRTY" : flagGarbage
          ? "FLAG_VALUE_NOT_BOOLEAN" : pts === null ? "SCORE_GARBAGE" : "ROW_FIELD_GARBAGE" });
      continue;
    }
    if (isNpcId(uid) || e.actor_kind !== "human" || e.isAI === true || e.is_npc === true
      || e.is_bot === true || e.actorAlive === false
      || e.status === "dead" || e.status === "deleted") {
      npc_filtered_count++; continue;
    }
    rows.push({ userId: uid, name: typeof e.name === "string" ? e.name.slice(0, 40) : "",
      points: pts, score: pts, wins: e.wins ?? 0,
      reachedAt: e.reachedAt > 0 ? e.reachedAt : null,
      actor_kind: "human", is_npc: false, eligible_for_human_rewards: true });
  }
  rows.sort((a, b) => b.points - a.points || b.wins - a.wins
    || (a.reachedAt ?? Infinity) - (b.reachedAt ?? Infinity)
    || a.userId.localeCompare(b.userId));
  rows.forEach((row, i) => { row.rank = i + 1; row.human_rank = i + 1;
    const r = meritReward(i + 1); row.rewardSilver = r.silver; row.bac_suat = r.bac_suat; });
  const cutoff = rows.length >= MERIT_TOP_N ? rows[MERIT_TOP_N - 1].points : null;
  const hold_required = quarantined.some((q) => q.points === null
    || cutoff === null || q.points >= cutoff);
  return { ladder: rows, npc_filtered_count, quarantined,
    quarantined_count: quarantined.length, hold_required };
}
export function meritBoardView(board, viewerId, week) {
  const { ladder, npc_filtered_count, quarantined_count, hold_required } =
    buildMeritLadder(board?.entries || {});
  const self = ladder.find((e) => e.userId === viewerId) || null;
  const above = self && self.human_rank > 1 ? ladder[self.human_rank - 2] : null;
  return { ok: true, period: MERIT_PERIOD, ky_loai: "tuan", week, muc_suat: "A",
    leaderboard_human_only: true, npc_fill_enabled: true, bot_ladder_enabled: false,
    phu_de: MERIT_BOARD_SUBTITLE, total_human: ladder.length, total: ladder.length,
    npc_filtered_count, quarantined_count, hold_required,
    top_n: MERIT_TOP_N, total_max_silver: MERIT_TOTAL_MAX_SILVER,
    reward_tiers: MERIT_REWARD_TIERS.map((t) => ({ ...t })),
    entries: ladder.slice(0, MERIT_TOP_N).map(({ userId, reachedAt, ...rest }) => rest),
    self: self ? { ...self, gap_to_above: above ? above.points - self.points : null } : null,
    selfRank: self ? self.human_rank : null,
    trang_thai_rong: ladder.length ? null : "Chưa có người thật nào trên bảng kỳ này." };
}
export async function meritAction(db, user, input, now = Date.now()) {
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const week = meritWeekKey(now);
    const day = new Date(now + VN_OFFSET_MS).toISOString().slice(0, 10);
    if (!m.merit || m.merit.week !== week) {
      if (m.merit) m.meritPrev = { week: m.merit.week || null, cycle: m.merit.cycle ?? null,
        points: m.merit.points || 0, rank: m.merit.rank || 0 };
      m.merit = { week, points: 0, pvp: 0, npc: 0, day, dayPoints: 0, npcWins: 0, npcDay: 0, wins: 0 };
    }
    if (m.merit.day !== day) { m.merit.day = day; m.merit.dayPoints = 0; m.merit.npcWins = 0; m.merit.npcDay = 0; }
    if (input.action === "merit_match") {
      if (["isAI", "is_npc"].some((k) => input[k] !== undefined
          && typeof input[k] !== "boolean")
        || (input.actor_kind !== undefined
          && !["human", "npc"].includes(input.actor_kind))
        || (input.matchId !== undefined && !cleanUid(String(input.matchId)))) {
        return { ok: false, code: "merit_actor_flag_garbage", merit: m.merit,
          walletDelta: { silver: 0 } };
      }
      if (isNpcId(user.$id) || input.actor_kind === "npc" || input.isAI === true)
        return { ok: true, npc: true, merit: null, rank: null, human_rank: null };
      const rk = "meritmatch:" + String(input.matchId || "");
      if (!input.matchId || m.receipts[rk]) return { ok: true, duplicate: true, merit: m.merit };
      m.receipts[rk] = now;
      if (input.won) { meritPoints(m.merit, input.kind === "pvp" ? "pvp" : "npc"); m.merit.wins = (m.merit.wins || 0) + 1; }
      const board = await tx.get("guilds", "merit_board_" + week) || { entries: {} };
      board.entries = board.entries || {};
      const prev = board.entries[user.$id];
      const prevPoints = prev && typeof prev === "object" ? Number(prev.points) || 0 : Number(prev) || 0;
      board.entries[user.$id] = { points: m.merit.points, wins: m.merit.wins || 0,
        reachedAt: m.merit.points > prevPoints ? now
          : (prev && typeof prev === "object" ? prev.reachedAt ?? now : now),
        name: String(user.name || m.displayName || m.name || "").slice(0, 40), actor_kind: "human" };
      board.week = week; board.leaderboard_human_only = true;
      await tx.put("guilds", "merit_board_" + week, board);
      const self = buildMeritLadder(board.entries).ladder.find((e) => e.userId === user.$id);
      m.merit.rank = self ? self.human_rank : 0; m.merit.human_rank = m.merit.rank;
      await tx.put("guild_members", user.$id, m);
      return { ok: true, merit: m.merit, rank: m.merit.rank, human_rank: m.merit.rank };
    }
    if (input.action === "merit_view") {
      const board = await tx.get("guilds", "merit_board_" + week) || { entries: {} };
      await tx.put("guild_members", user.$id, m);
      return { ok: true, merit: m.merit, board: meritBoardView(board, user.$id, week) };
    }
    if (input.action === "merit_claim") {
      const prevWeek = meritPrevWeekKey(now);
      if (isNpcId(user.$id) || input.actor_kind === "npc" || input.isAI === true)
        return { ok: true, npc: true, reward: meritReward(0), week: prevWeek,
          human_rank: null, walletDelta: { silver: 0 } };
      const key = `merit:${prevWeek}`;
      if (m.receipts[key]) return { ok: true, duplicate: true, merit: m.merit };
      // CT0007 + G07 goi an toan: loi kho that throw (rollback, khong
      // bien lai); bang mat/rong/rac/chi-NPC/thieu uid ma co dau vet
      // choi tuan truoc thi treo doi chieu, khong fallback meritPrev.rank,
      // khong cong Bac, khong ghi bien lai 0 (khong chay suat).
      // Entry cua chinh uid co mat nhung unknown/rac thi fail-closed
      // 0 + bien lai nhu cu; khong co dau vet thi 0 + bien lai.
      const boardPrev = await tx.get("guilds", "merit_board_" + prevWeek);
      const hold = (code) => ({ ok: false, code, week: prevWeek,
        human_rank: null, walletDelta: { silver: 0 } });
      const entriesPrev = boardPrev?.entries;
      const entriesLaRecord = !!entriesPrev && typeof entriesPrev === "object"
        && !Array.isArray(entriesPrev);
      const coUid = entriesLaRecord
        && Object.prototype.hasOwnProperty.call(entriesPrev, user.$id)
        && entriesPrev[user.$id] != null;
      const dauVet = m.meritPrev?.week === prevWeek
        && (typeof m.meritPrev.points !== "number"
          || !Number.isFinite(m.meritPrev.points) || m.meritPrev.points > 0
          || (typeof m.meritPrev.rank === "number" && m.meritPrev.rank > 0));
      if (!entriesLaRecord) {
        if (dauVet || entriesPrev) return hold("merit_board_unavailable");
        // Hop dong CT0007: bang 404 khong dau vet -> thuong 0 + bien lai.
        m.receipts[key] = now;
        await tx.put("guild_members", user.$id, m);
        return { ok: true, reward: meritReward(0), week: prevWeek,
          human_rank: null, walletDelta: { silver: 0 }, board_unavailable: true };
      }
      if (dauVet && !coUid) return hold("merit_board_unavailable");
      // DD97: envelope bang co rac/mau thuan -> hoan toan ky cho nguoi nay.
      if (["bot_ladder_enabled", "npc_flags_complete", "human_only_attested"].some(
          (k) => boardPrev[k] !== undefined && typeof boardPrev[k] !== "boolean")
        || (boardPrev.flags !== undefined && (!Array.isArray(boardPrev.flags)
          || boardPrev.flags.some((f) => !["shadow", "probe"].includes(f))))
        || (boardPrev.bot_ladder_enabled === true
          && boardPrev.human_only_attested === true)) {
        return hold("merit_board_envelope_garbage");
      }
      const built = buildMeritLadder(entriesPrev);
      if (built.hold_required) return hold("merit_board_quarantine_hold");
      const rankPrev = coUid
        ? built.ladder.find((e) => e.userId === user.$id)?.human_rank || 0 : 0;
      const r = meritReward(rankPrev);
      // DD114: doi soat proposed = paid + held, khong tran, truoc khi ghi;
      // so du Bac rac thi hoan chu khong clamp/xoa len.
      if (m.silver !== undefined
        && (!Number.isSafeInteger(m.silver) || m.silver < 0)) {
        return hold("merit_wallet_garbage");
      }
      const top = built.ladder.slice(0, MERIT_TOP_N);
      const payout = r.silver > 0
        ? [{ userId: user.$id, rank: rankPrev, silver: r.silver }] : [];
      const heldRows = top.filter((x) => x.userId !== user.$id)
        .map((x) => ({ userId: x.userId, proposedRank: x.rank,
          proposedSilver: x.rewardSilver }));
      const rec = reconcileGateResult({ decision: "PAY", capApplied: false,
        burnReceipt: payout.length > 0, payout, held: heldRows,
        totalPaid: r.silver,
        totalHeld: heldRows.reduce((s, x) => s + x.proposedSilver, 0),
        totalProposed: top.reduce((s, x) => s + x.rewardSilver, 0) });
      if (!rec.ok) return hold("merit_reconcile_failed");
      m.receipts[key] = now;
      m.silver = (m.silver ?? 0) + r.silver; // khong tran: so du lon giu nguyen
      await tx.put("guild_members", user.$id, m);
      return { ok: true, reward: r, week: prevWeek, human_rank: rankPrev || null,
        walletDelta: { silver: r.silver } };
    }
    throw new Error("Thao tác không hợp lệ.");
  });
}
export function meritPoints(state, kind) {
  if (state.dayPoints >= 1200) return 0;
  let p = 0;
  if (kind === "pvp") p = 108;
  else { state.npcWins++; p = state.npcWins <= 10 ? 20 : state.npcWins <= 30 ? 5 : 0;
    p = Math.min(p, Math.max(0, 300 - state.npcDay)); state.npcDay += p; }
  p = Math.min(p, 1200 - state.dayPoints);
  state.dayPoints += p; state.points += p;
  if (kind === "pvp") state.pvp += p; else state.npc += p;
  return p;
}
