// Mô phỏng lớp nghi ngờ VT5/VT8 (làn15 staging): thang cũ (history 50,
// đếm đôi, không phai, 1 lần qua ngưỡng) vs sổ bền đã vá (gộp 1 đòn,
// phai 0,8/vòng, đồng minh skill cần >=2 sự kiện). Chỉ mô phỏng suy đoán
// AI từ hành động công khai, KHÔNG phải trận engine đầy đủ.
// Chạy: node test/sim_vt5_vt8.mjs
import { aiSuspicionTestHooks } from "./functions/game-engine/src/gameEngine.js";
const { aiSuspicionScore, skillKnownAlly, noteAiSuspicionAction } = aiSuspicionTestHooks;

function legacyScore(state, ai, target) {
  const king = state.players.find((p) => p.role === "KING");
  let score = 0;
  for (const action of state.actionHistory || []) {
    const actorSeat = Number(action.casterSeat || action.seat || 0);
    const targetSeat = Number(action.targetSeat || 0);
    if (actorSeat !== target.seat) continue;
    const type = String(action.type || "");
    const hostile = /DAMAGE|SLASH|DUEL|AOE|DISMANTLE|SNATCH/.test(type);
    const helpful = /HEAL|PEACH|GIFT|DRAW.*ALLY|TRAO|THUY_LIEM/.test(type);
    if (king && targetSeat === king.seat && hostile) score += 260;
    if (king && targetSeat === king.seat && helpful) score -= 220;
    if (targetSeat === ai.seat && hostile) score += 150;
    if (targetSeat === ai.seat && helpful) score -= 140;
  }
  return Math.max(-420, Math.min(720, score));
}
function legacyAlly(state, owner, p) {
  if (owner.seat === p.seat) return true;
  if (p.role === "KING" && ["KING", "LOYALIST"].includes(owner.role)) return true;
  const sus = legacyScore(state, owner, p);
  if (["KING", "LOYALIST"].includes(owner.role)) return sus <= -100;
  if (owner.role === "REBEL") return sus >= 150;
  return false;
}
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mkState(roles) {
  return {
    modeId: roles.length === 5 ? "dynasty_5" : "dynasty_8",
    roundNumber: 1, actionHistory: [], aiSuspicionLedger: {},
    players: roles.map((role, i) => ({ seat: i + 1, role, isAlive: true, hp: 4, maxHp: 4, hand: [], equipments: [], judgements: [] }))
  };
}
function push(state, action) {
  state.actionHistory.push(action);
  if (state.actionHistory.length > 50) state.actionHistory.shift();
  noteAiSuspicionAction(state, action);
}
const faction = (r) => (r === "REBEL" ? "R" : r === "SPY" ? "S" : "K");

function runMatches(roles, matches, seed) {
  const rnd = mulberry32(seed);
  const snapshots = { 3: null, 6: null };
  for (const r of Object.keys(snapshots)) snapshots[r] = {
    legacy: { tp: 0, fp: 0, fn: 0, tn: 0, spyFp: 0, spyN: 0 },
    patched: { tp: 0, fp: 0, fn: 0, tn: 0, spyFp: 0, spyN: 0 }
  };
  for (let m = 0; m < matches; m++) {
    const rest = roles.slice(1);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const s = mkState(["KING", ...rest]);
    for (let round = 1; round <= 6; round++) {
      s.roundNumber = round;
      for (const actor of s.players.slice(1)) {
        const roll = rnd();
        const others = s.players.filter((p) => p.seat !== actor.seat && p.role !== "KING");
        const randOther = others[Math.floor(rnd() * others.length)];
        let act = null; // [kind, targetSeat]
        if (actor.role === "LOYALIST") act = roll < 0.25 ? ["help", 1] : roll < 0.60 ? ["attack", randOther.seat] : null;
        else if (actor.role === "REBEL") act = roll < 0.45 ? ["attack", 1] : roll < 0.65 ? ["attack", randOther.seat] : roll < 0.70 ? ["help", 1] : null;
        else act = roll < 0.30 ? ["help", 1] : roll < 0.40 ? ["attack", 1] : roll < 0.60 ? ["attack", randOther.seat] : null; // SPY
        if (act?.[0] === "help") push(s, { type: "BON_PHAN_GIFT", casterSeat: actor.seat, targetSeat: act[1] });
        if (act?.[0] === "attack") {
          push(s, { type: "PLAY_SLASH", casterSeat: actor.seat, targetSeat: act[1] });
          if (rnd() < 0.6) push(s, { type: "DAMAGE_TAKEN", casterSeat: actor.seat, targetSeat: act[1], damage: 1 });
        }
        for (let f = 0; f < 4; f++) push(s, { type: "DRAW_CARDS", casterSeat: actor.seat, targetSeat: actor.seat });
      }
      if (snapshots[round]) {
        for (const owner of s.players) {
          if (owner.role === "SPY") continue;
          for (const target of s.players) {
            if (target.seat === owner.seat || target.role === "KING") continue;
            const truth = faction(owner.role) === faction(target.role);
            for (const [name, pred] of [["legacy", legacyAlly(s, owner, target)], ["patched", skillKnownAlly(s, owner, target)]]) {
              const c = snapshots[round][name];
              if (pred && truth) c.tp++; else if (pred && !truth) c.fp++;
              else if (!pred && truth) c.fn++; else c.tn++;
              if (target.role === "SPY") { c.spyN++; if (pred) c.spyFp++; }
            }
          }
        }
      }
    }
  }
  return snapshots;
}

const pct = (x) => `${(100 * x).toFixed(1)}%`;
for (const [label, roles, seed] of [
  ["VT5 (1 Vua/1 Trung/2 Phản/1 Nội Gián)", ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"], 20261231],
  ["VT8 (1 Vua/2 Trung/4 Phản/1 Nội Gián)", ["KING", "LOYALIST", "REBEL", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"], 20261232]
]) {
  const snaps = runMatches(roles, 2000, seed);
  console.log(`\n== ${label}, 2000 trận mô phỏng lớp nghi ngờ, seed ${seed} ==`);
  for (const round of [3, 6]) {
    for (const name of ["legacy", "patched"]) {
      const c = snaps[round][name];
      const precision = c.tp / Math.max(1, c.tp + c.fp);
      const recall = c.tp / Math.max(1, c.tp + c.fn);
      console.log(`vòng ${round} ${name === "legacy" ? "CŨ " : "MỚI"}: precision ${pct(precision)} recall ${pct(recall)} `
        + `buff-nhầm-phe(FP) ${c.fp} bỏ-sót-đồng-minh(FN) ${c.fn} Nội-Gián-thành-đồng-minh ${pct(c.spyFp / c.spyN)} (${c.spyFp}/${c.spyN})`);
    }
  }
}

// Ca kịch bản đề xuất Gián Quan.
console.log("\n== Ca kịch bản ==");
{
  const s = mkState(["KING", "LOYALIST", "REBEL", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"]);
  push(s, { type: "BON_PHAN_GIFT", casterSeat: 5, targetSeat: 1 }); // Nội Gián giả giúp Vua 1 lần
  console.log(`Nội Gián giúp Vua 1 lần: cũ ally=${legacyAlly(s, s.players[1], s.players[4])} mới ally=${skillKnownAlly(s, s.players[1], s.players[4])} điểm mới=${aiSuspicionScore(s, s.players[1], s.players[4]).toFixed(0)}`);
}
{
  const s = mkState(["KING", "LOYALIST", "REBEL", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"]);
  push(s, { type: "PLAY_SLASH", casterSeat: 3, targetSeat: 1 });
  push(s, { type: "DAMAGE_TAKEN", casterSeat: 3, targetSeat: 1, damage: 1 });
  const rows = [];
  for (let round = 1; round <= 6; round++) {
    s.roundNumber = round;
    for (let f = 0; f < 30; f++) push(s, { type: "DRAW_CARDS", casterSeat: 2, targetSeat: 2 });
    rows.push(`v${round}: cũ=${legacyScore(s, s.players[1], s.players[2]).toFixed(0)} mới=${aiSuspicionScore(s, s.players[1], s.players[2]).toFixed(0)}`);
  }
  console.log(`Phản Tặc đánh Vua vòng1 rồi im lặng (+30 hành động đệm/vòng): ${rows.join(" | ")}`);
}
{
  const s = mkState(["KING", "LOYALIST", "REBEL", "REBEL", "SPY"]);
  push(s, { type: "BORROW_SWORD_SLASH", casterSeat: 2, targetSeat: 1 }); // Trung Thần bị ép Trảm Vua
  push(s, { type: "DAMAGE_TAKEN", casterSeat: 2, targetSeat: 1, damage: 1 });
  console.log(`Trung Thần bị ép Trảm trúng Vua 1 lần (VT5): cũ điểm=${legacyScore(s, s.players[2], s.players[1])} ally-trong-mắt-Phản=${legacyAlly(s, s.players[2], s.players[1])}; mới điểm=${aiSuspicionScore(s, s.players[2], s.players[1]).toFixed(0)} ally=${skillKnownAlly(s, s.players[2], s.players[1])}`);
}
