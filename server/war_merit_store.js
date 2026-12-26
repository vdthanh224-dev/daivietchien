// Bảng Chiến Công Hộ Bộ: PvP 108, NPC giảm dần trần 300/ngày, trần bảng 1200/ngày, chu kỳ 4 ngày.
export function meritReward(rank, points) {
  const table = [[1,20000],[2,16000],[3,13000],[10,9000],[25,6000],[50,4000],[100,2500],[200,1500],[500,800]];
  for (const [r, s] of table) if (rank && rank <= r) return { silver: s, rice: s / 10 };
  if (points >= 300) return { silver: 1000, rice: 100 };
  if (points >= 100) return { silver: 500, rice: 50 };
  return { silver: 0, rice: 0 };
}
export async function meritAction(db, user, input, now = Date.now()) {
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", user.$id) || {};
    m.receipts = m.receipts || {};
    const cycle = Math.floor((now + 7 * 3600000) / (4 * 86400000));
    const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10);
    if (!m.merit || m.merit.cycle !== cycle) { if (m.merit) m.meritPrev = { cycle: m.merit.cycle, points: m.merit.points || 0, rank: m.merit.rank || 0 };
      m.merit = { cycle, points: 0, pvp: 0, npc: 0, day, dayPoints: 0, npcWins: 0, npcDay: 0 }; }
    if (m.merit.day !== day) { m.merit.day = day; m.merit.dayPoints = 0; m.merit.npcWins = 0; m.merit.npcDay = 0; }
    if (input.action === "merit_match") {
      const rk = "meritmatch:" + String(input.matchId || "");
      if (!input.matchId || m.receipts[rk]) return { ok: true, duplicate: true, merit: m.merit };
      m.receipts[rk] = now;
      if (input.won) meritPoints(m.merit, input.kind === "pvp" ? "pvp" : "npc");
      const board = await tx.get("guilds", "merit_board_" + cycle).catch(() => null) || { entries: {} };
      board.entries = board.entries || {}; board.entries[user.$id] = m.merit.points;
      await tx.put("guilds", "merit_board_" + cycle, board);
      m.merit.rank = 1 + Object.values(board.entries).filter(p => p > m.merit.points).length;
      await tx.put("guild_members", user.$id, m);
      return { ok: true, merit: m.merit };
    }
    if (input.action === "merit_view") { await tx.put("guild_members", user.$id, m); return { ok: true, merit: m.merit, caps: { day: 1200, npcDay: 300, cycle: 4800 } }; }
    if (input.action === "merit_claim") {
      const key = `merit:${cycle - 1}`;
      if (m.receipts[key]) return { ok: true, duplicate: true, merit: m.merit };
      const prev = m.meritPrev || { points: 0 };
      const boardPrev = await tx.get("guilds", "merit_board_" + (cycle - 1)).catch(() => null);
      let rankPrev = prev.rank || 0;
      if (boardPrev && boardPrev.entries && boardPrev.entries[user.$id] != null)
        rankPrev = 1 + Object.values(boardPrev.entries).filter(p => p > boardPrev.entries[user.$id]).length;
      if (prev.points < 300) rankPrev = 0; // sàn điểm thưởng hạng, farm phụ 20đ không hạng1
      const r = meritReward(rankPrev, prev.points);
      m.receipts[key] = now; m.silver = (m.silver || 0) + r.silver; m.rice = (m.rice || 0) + r.rice;
      await tx.put("guild_members", user.$id, m);
      return { ok: true, reward: r, walletDelta: { silver: r.silver } };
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
