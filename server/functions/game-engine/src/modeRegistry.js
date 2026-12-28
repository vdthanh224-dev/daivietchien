// Mode rules contain table-level configuration only. Card behavior stays in
// the card registry and game engine so it can be reused by every mode.
const MODE_RULES = Object.freeze({
  "1v1": Object.freeze({ id: "1v1", minPlayers: 2, maxPlayers: 2, deckSize: 104, victory: "LAST_TEAM_STANDING", teamForSeat: seat => Number(seat) === 1 ? "dragon" : "phoenix", isAllyForSeat: seat => Number(seat) === 1, teamLabel: id => id === "dragon" ? "Phe Rồng" : "Phe Phượng" }),
  "quoc_chien": Object.freeze({ id: "quoc_chien", minPlayers: 8, maxPlayers: 8, deckSize: 208, victory: "LAST_TEAM_STANDING", teamForSeat: seat => Number(seat) % 2 === 1 ? "dragon" : "phoenix", isAllyForSeat: seat => Number(seat) % 2 === 1, teamLabel: id => id === "dragon" ? "Phe Rồng (Đội 1)" : "Phe Phượng (Đội 2)" }),
  "campaign_1v1": Object.freeze({ id: "campaign_1v1", minPlayers: 2, maxPlayers: 2, deckSize: 104, victory: "LAST_TEAM_STANDING", teamForSeat: seat => Number(seat) === 1 ? "attacker" : "garrison", isAllyForSeat: seat => Number(seat) === 1, teamLabel: id => id === "attacker" ? "Quân xuất chinh" : "Quân đóng tỉnh" }),
  "2v2": Object.freeze({
    id: "2v2",
    minPlayers: 4,
    maxPlayers: 4,
    deckSize: 104, // bộ 104 lá mới đúng bản mô phỏng Iter6C
    victory: "LAST_TEAM_STANDING",
    // A-B-B-A: seats 1 and 4 are one team, seats 2 and 3 the other.
    // initGame may flip which named team sits at 1/4; player.teamId wins.
    teamForSeat: (seat) => (Number(seat) === 1 || Number(seat) === 4) ? "dragon" : "phoenix",
    isAllyForSeat: (seat) => Number(seat) === 1 || Number(seat) === 4,
    teamLabel: (teamId) => teamId === "dragon" ? "Phe Rồng (Đội 1)" : "Phe Phượng (Đội 2)"
  }),
  "guild_boss_solo": Object.freeze({ id:"guild_boss_solo", minPlayers:2, maxPlayers:2, deckSize:104, victory:"LAST_TEAM_STANDING", teamForSeat:seat => seat === 2 ? "boss" : "defenders", isAllyForSeat:seat => seat !== 2, teamLabel:id => id === "boss" ? "Boss Quân Đoàn" : "Quân Hộ Quốc" }),
  "boss_coop": Object.freeze({ id:"boss_coop", minPlayers:4, maxPlayers:4, deckSize:104, victory:"LAST_TEAM_STANDING", teamForSeat:seat => seat === 4 ? "boss" : "defenders", isAllyForSeat:seat => seat !== 4, teamLabel:id => id === "boss" ? "Chủ tướng địch" : "Quân Hộ Quốc" }),
  "brawl_weekly": Object.freeze({
    id: "brawl_weekly", minPlayers: 4, maxPlayers: 4, deckSize: 104,
    victory: "LAST_TEAM_STANDING",
    teamForSeat: (seat) => (Number(seat) === 1 || Number(seat) === 4) ? "dragon" : "phoenix",
    isAllyForSeat: (seat) => Number(seat) === 1 || Number(seat) === 4,
    teamLabel: (teamId) => teamId === "dragon" ? "Phe Rồng (Đội 1)" : "Phe Phượng (Đội 2)"
  }),
  "ffa_4": Object.freeze({
    id: "ffa_4",
    minPlayers: 4,
    maxPlayers: 4,
    deckSize: 104,
    victory: "LAST_PLAYER_STANDING",
    teamForSeat: (seat) => `seat:${Number(seat)}`,
    isAllyForSeat: () => false,
    teamLabel: () => ""
  }),
  "ffa_8": Object.freeze({
    id: "ffa_8",
    minPlayers: 8,
    maxPlayers: 8,
    deckSize: 208,
    victory: "LAST_PLAYER_STANDING",
    teamForSeat: (seat) => `seat:${Number(seat)}`,
    isAllyForSeat: () => false,
    teamLabel: () => ""
  }),
  "4v4": Object.freeze({
    id: "4v4",
    minPlayers: 8,
    maxPlayers: 8,
    deckSize: 208,
    victory: "LAST_TEAM_STANDING",
    teamForSeat: (seat) => Number(seat) % 2 === 1 ? "dragon" : "phoenix",
    isAllyForSeat: (seat) => Number(seat) % 2 === 1,
    teamLabel: (teamId) => teamId === "dragon" ? "Phe Rồng (Đội 1)" : "Phe Phượng (Đội 2)"
  }),
  "dynasty_5": Object.freeze({ id: "dynasty_5", minPlayers: 5, maxPlayers: 5, deckSize: 130, victory: "DYNASTY_ROLES", roleDistribution: ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"], teamForSeat: () => "dynasty", isAllyForSeat: (seat) => Number(seat) === 1, teamLabel: () => "Vương Triều" }),
  "dynasty_8": Object.freeze({ id: "dynasty_8", minPlayers: 8, maxPlayers: 8, deckSize: 208, victory: "DYNASTY_ROLES", roleDistribution: ["KING", "LOYALIST", "REBEL", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"], teamForSeat: () => "dynasty", isAllyForSeat: (seat) => Number(seat) === 1, teamLabel: () => "Vương Triều" })
});

export const MODE_IDS = Object.freeze(Object.keys(MODE_RULES));
// Chiến Dịch tách khỏi game: luật campaign_1v1 giữ để khôi phục sau,
// nhưng không nằm trong danh mục chế độ đang mở cho client/catalog.
export const DISABLED_MODE_IDS = Object.freeze(["campaign_1v1"]);
export const ENABLED_MODE_IDS = Object.freeze(MODE_IDS.filter(id => !DISABLED_MODE_IDS.includes(id)));
export function isModeEnabled(modeId) { return ENABLED_MODE_IDS.includes(String(modeId || "")); }
export function getModeRules(modeId = "2v2") {
  return MODE_RULES[String(modeId)] || null;
}

export function requireModeRules(modeId = "2v2") {
  const rules = getModeRules(modeId);
  if (!rules) throw new Error(`Chế độ chơi không hợp lệ: ${modeId}`);
  return rules;
}

export function getModeSeatOrder(state) {
  return (state?.players || [])
    .map((player) => Number(player?.seat))
    .filter(Number.isInteger)
    .sort((left, right) => left - right);
}
