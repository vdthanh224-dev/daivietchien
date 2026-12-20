import geography from "./map_geography.json" with { type: "json" };
import { initGame, hydrateGameState, sanitizeGameStateForClient, checkVersion, ensureMutationVersion, handlePlayCard, handleRespondAction, handleUseSkill, handleToggleSkill, handleEndTurn, handleDiscardCards, tickGameState } from "./functions/game-engine/src/gameEngine.js";
import { getHeroById } from "./functions/game-engine/src/heroes.js";

const WORLD_ID = "campaign_world";
// Tăng số này rồi triển khai server để reset toàn bộ bản đồ và tiến độ xuất chinh.
// Bạc, tướng và vật phẩm tài khoản được giữ nguyên; mỗi tỉnh khởi tạo lại 30 lính.
const CAMPAIGN_RESET_VERSION = 1;
const SIDES = { trinh: "Hà Nội", nguyen: "TP. Hồ Chí Minh" };
const GARRISON_SIZE = 30;
const REGEN_MS = 15 * 60 * 1000;
const validProvince = name => Object.hasOwn(geography.centers, name);
const freshWorld = () => ({ resetVersion: CAMPAIGN_RESET_VERSION, owners: { "Hà Nội": "trinh", "TP. Hồ Chí Minh": "nguyen" }, players: {}, sides: { trinh: 0, nguyen: 0 }, moves: {}, garrisons: {} });
const freshGarrison = (now, random) => ({ soldiers: Array.from({ length: GARRISON_SIZE }, (_, i) => ({ number: i + 1, elite: random() < 0.15 })), nextNumber: GARRISON_SIZE + 1, lastRegenAt: now, engaged: {} });
async function playerId(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return "p" + Array.from(new Uint8Array(digest).slice(0, 15), byte => byte.toString(16).padStart(2, "0")).join("");
}
const fail = message => { throw new Error(message); };
const BATTLE_ACTIONS = new Set(["PLAY_CARD", "RESPOND_ACTION", "USE_SKILL", "TOGGLE_SKILL", "END_TURN", "DISCARD_CARDS"]);
function profileHeroLevel(user, heroId) {
  const raw = user?.prefs?.heroLevels;
  let levels = raw;
  if (typeof raw === "string") { try { levels = JSON.parse(raw); } catch { levels = {}; } }
  return levels && typeof levels === "object" && Number(levels[String(heroId)]) >= 2 ? 2 : 1;
}

export function applyBattleAction(state, input) {
  const action = input.battleAction;
  if (!BATTLE_ACTIONS.has(action)) fail("Hành động trận lính không hợp lệ.");
  if (!Number.isInteger(input.expectedVersion) || input.expectedVersion < 1) fail("Thiếu phiên bản trận lính.");
  const versionError = checkVersion(state, input.expectedVersion);
  if (versionError) fail(versionError.error);
  const previousVersion = state.version;
  let result;
  if (action === "PLAY_CARD") result = handlePlayCard(state, 1, input.cardId, input.targetSeat, input);
  else if (action === "RESPOND_ACTION") result = handleRespondAction(state, 1, input.accepted, input.cardId, input.targetCardId, input.cardIds, input.targetSeat, input);
  else if (action === "USE_SKILL") result = handleUseSkill(state, 1, input.skillId, input.targetSeat, input.cardId, input);
  else if (action === "TOGGLE_SKILL") result = handleToggleSkill(state, 1, input.skillId);
  else if (action === "END_TURN") result = handleEndTurn(state, 1);
  else result = handleDiscardCards(state, 1, input.cardIds);
  if (result?.error) fail(result.error);
  ensureMutationVersion(state, previousVersion);
  state.timerStartAt = Date.now();
}

export function travelSeconds(from, to) {
  if (!validProvince(from) || !validProvince(to)) fail("Tỉnh không hợp lệ.");
  const [ax, ay] = geography.centers[from], [bx, by] = geography.centers[to];
  return Math.max(1, Math.ceil(Math.hypot(ax - bx, ay - by) / 2));
}

export function canOccupy(world, side, target) {
  return validProvince(target) && world.owners[target] !== side &&
    geography.neighbors[target].some(name => world.owners[name] === side);
}

export function refreshGarrison(garrison, now, random = Math.random) {
  if (garrison.soldiers.length >= GARRISON_SIZE) return false;
  const count = Math.min(GARRISON_SIZE - garrison.soldiers.length, Math.floor(Math.max(0, now - garrison.lastRegenAt) / REGEN_MS));
  if (!count) return false;
  for (let i = 0; i < count; i++) garrison.soldiers.push({ number: garrison.nextNumber++, elite: random() < 0.15 });
  garrison.lastRegenAt = garrison.soldiers.length === GARRISON_SIZE ? now : garrison.lastRegenAt + count * REGEN_MS;
  return true;
}

export async function campaignAction(db, user, input, now = Date.now(), random = Math.random, runtime = null) {
  const uid = String(user?.$id || "");
  if (!uid || uid.length > 100 || !["campaign_view", "campaign_join", "campaign_move", "campaign_begin", "campaign_act", "campaign_retreat"].includes(input?.action)) fail("Thao tác không hợp lệ.");
  const id = await playerId(uid);
  // Countdown-only polls do not need a write transaction. Every gameplay change
  // still commits durably before being acknowledged, including AI actions.
  if (!runtime && input.action === "campaign_view" && input.activeBattle === true && db.get) {
    const [world, player] = await Promise.all([db.get("guilds", WORLD_ID), db.get("guilds", id)]);
    if (world?.resetVersion === CAMPAIGN_RESET_VERSION && player?.resetVersion === CAMPAIGN_RESET_VERSION &&
        player.battle && world.owners[player.battle.province] !== player.side &&
        world.garrisons[player.battle.province]?.soldiers.some(s => s.number === player.battle.soldierNumber) &&
        now - player.battle.lastActiveAt >= 0 && now - player.battle.lastActiveAt < 8000 &&
        Object.values(world.moves).every(trip => trip.arriveAt > now) &&
        Object.values(world.garrisons).every(g => g.soldiers.length >= GARRISON_SIZE || now - g.lastRegenAt < REGEN_MS)) {
      const state = hydrateGameState(structuredClone(player.battle.state));
      if (state?.status === "PLAYING" && state.modeId === "campaign_1v1") {
        const gameplay = value => JSON.stringify(value, (key, item) => ["turnTimer", "waitingTimer"].includes(key) ? undefined : item);
        const before = gameplay(state);
        tickGameState(state, [1]);
        if (before === gameplay(state)) return campaignView(world, player, null, 0, null, now);
      }
    }
  }
  return db.transaction(async tx => {
    const [savedWorld, savedPlayer, member] = await Promise.all([
      tx.get("guilds", WORLD_ID), tx.get("guilds", id),
      input.activeBattle === true || input.action === "campaign_act" ? null : tx.get("guild_members", uid)
    ]);
    const worldReset = savedWorld?.resetVersion !== CAMPAIGN_RESET_VERSION;
    const world = worldReset ? freshWorld() : savedWorld;
    world.garrisons ||= {};
    const playerReset = savedPlayer?.resetVersion !== CAMPAIGN_RESET_VERSION;
    const player = playerReset ? { resetVersion: CAMPAIGN_RESET_VERSION, side: "", province: "", travel: null, assault: null, battle: null, factionBonusClaimed: Boolean(savedPlayer?.factionBonusClaimed || savedPlayer?.side) } : savedPlayer;
    let changed = worldReset, playerChanged = playerReset, bonus = 0, completedBattle = null;
    // Only the server runtime supplies this snapshot; never accept it from input.
    if (runtime?.state) {
      if (!player.battle || player.battle.state.matchId !== runtime.state.matchId || player.battle.state.version > runtime.state.version) fail("Trận xuất chinh đã thay đổi, hãy kết nối lại.");
      player.battle.state = runtime.state;
      player.battle.lastActiveAt = now;
      playerChanged = true;
    }
    for (const name of Object.keys(geography.centers)) {
      if (!world.garrisons[name]) { world.garrisons[name] = freshGarrison(now, random); changed = true; }
      else if (refreshGarrison(world.garrisons[name], now, random)) changed = true;
    }
    for (const [movingUid, trip] of Object.entries(world.moves)) {
      if (trip.arriveAt > now) continue;
      const otherId = await playerId(movingUid);
      const other = movingUid === uid ? player : await tx.get("guilds", otherId);
      if (other?.travel?.arriveAt === trip.arriveAt) {
        other.province = trip.target;
        other.travel = null;
        other.assault = trip.occupation && world.owners[trip.target] !== trip.side ? { origin: trip.origin, target: trip.target } : null;
        other.battle = null;
        world.players[trip.target] = (world.players[trip.target] || 0) + 1;
        if (movingUid !== uid) await tx.put("guilds", otherId, other);
        else playerChanged = true;
      }
      delete world.moves[movingUid];
      changed = true;
    }
    if (player.assault && world.owners[player.assault.target] === player.side) {
      player.assault = null; player.battle = null; playerChanged = true;
    }
    if (input.action === "campaign_join") {
      const side = input.side;
      if (!Object.hasOwn(SIDES, side) || player.side) fail("Đã chọn phe hoặc phe không hợp lệ.");
      const other = side === "trinh" ? "nguyen" : "trinh";
      if (!player.factionBonusClaimed && world.sides[side] < world.sides[other]) {
        const member = await tx.get("guild_members", uid) || { name: String(user.name || "").slice(0, 40), guild: "", role: "", week: -1, points: 0, bossPoints: 0, day: -1, asked: 0, received: 0, claimed: [], silver: 0, shards: {} };
        member.silver = (member.silver || 0) + 3000;
        await tx.put("guild_members", uid, member);
        bonus = 3000;
        player.factionBonusClaimed = true;
      }
      player.side = side;
      player.province = SIDES[side];
      world.players[player.province] = (world.players[player.province] || 0) + 1;
      world.sides[side]++;
      changed = playerChanged = true;
    } else if (input.action === "campaign_move") {
      const target = input.target;
      if (!player.side || player.travel || player.assault || player.battle) fail("Cần hoàn tất giao chiến hoặc rút quân trước khi hành quân.");
      if (!validProvince(target) || target === player.province) fail("Điểm đến không hợp lệ.");
      const occupation = world.owners[target] !== player.side;
      if (occupation && !canOccupy(world, player.side, target)) fail("Chỉ có thể chiếm tỉnh giáp đất phe mình.");
      // ponytail: one world document handles up to 50 simultaneous marches; shard by region when population grows.
      if (Object.keys(world.moves).length >= 50) fail("Đường hành quân đang quá tải, thử lại sau.");
      const trip = { origin: player.province, target, side: player.side, occupation, departAt: now, arriveAt: now + travelSeconds(player.province, target) * 1000 };
      world.players[player.province] = Math.max(0, (world.players[player.province] || 0) - 1);
      world.moves[uid] = trip;
      player.travel = trip;
      changed = playerChanged = true;
    } else if (input.action === "campaign_begin") {
      const target = player.assault?.target;
      if (!target || player.travel || player.province !== target || !canOccupy(world, player.side, target)) fail("Không có cuộc chiếm đóng hợp lệ.");
      const heroId = Number(input.heroId);
      if (!Number.isInteger(heroId) || heroId < 1 || heroId > 100) fail("Tướng không hợp lệ.");
      if (!getHeroById("HERO_" + heroId)) fail("Tướng không hợp lệ.");
      const garrison = world.garrisons[target];
      garrison.engaged ||= {};
      const prior = player.battle && garrison.soldiers.find(s => s.number === player.battle.soldierNumber);
      const soldier = prior || garrison.soldiers.find(s => !garrison.engaged[s.number]);
      if (!soldier) fail("Mọi lính trong tỉnh đang giao chiến; hãy thử lại sau.");
      if (player.battle && player.battle.soldierNumber === soldier.number && player.battle.heroId !== heroId) fail("Hãy tiếp tục với tướng đã chọn.");
      if (!player.battle || player.battle.soldierNumber !== soldier.number) {
        const heroLevel = profileHeroLevel(user, heroId);
        const state = initGame("campaign:" + id + ":" + soldier.number, [
          { seat: 1, userId: uid, heroId: "HERO_" + heroId, heroLevel, isAI: false },
          { seat: 2, userId: "bot_campaign_" + soldier.number, heroId: "SOLDIER", maxHp: 3, hp: 3, isAI: true, elite: soldier.elite }
        ], "campaign_1v1");
        state.timerStartAt = Date.now();
        state.players[1].generalName = soldier.elite ? "Lính tinh anh #" + soldier.number : "Lính #" + soldier.number;
        player.battle = { province: target, soldierNumber: soldier.number, heroId, state, lastActiveAt: now };
        player.lastSoldierNumber = soldier.number;
        playerChanged = true;
      }
      if (garrison.engaged[soldier.number] !== id) { garrison.engaged[soldier.number] = id; changed = true; }
    } else if (input.action === "campaign_act") {
      const target = player.assault?.target;
      if (!target || player.battle?.province !== target) fail("Chưa có trận lính hợp lệ.");
      const garrison = world.garrisons[target];
      const soldier = garrison.soldiers.find(s => s.number === player.battle.soldierNumber);
      if (!soldier || soldier.number !== player.battle.soldierNumber) fail("Lính đã thay đổi; hãy tải lại chiến dịch.");
      const state = hydrateGameState(structuredClone(player.battle.state));
      if (!state || state.modeId !== "campaign_1v1" || state.status !== "PLAYING") fail("Trận lính không hợp lệ.");
      applyBattleAction(state, input);
      player.battle.state = state;
      player.battle.lastActiveAt = now;
      playerChanged = true;
    } else if (input.action === "campaign_retreat") {
      if (!player.assault) fail("Không có cuộc giao chiến để rút quân.");
      const garrison = world.garrisons[player.assault.target];
      if (player.battle && garrison?.engaged?.[player.battle.soldierNumber] === id) { delete garrison.engaged[player.battle.soldierNumber]; changed = true; }
      world.players[player.province] = Math.max(0, (world.players[player.province] || 0) - 1);
      player.province = player.assault.origin;
      world.players[player.province] = (world.players[player.province] || 0) + 1;
      player.assault = null; player.battle = null;
      changed = playerChanged = true;
    }
    if (player.battle) {
      const target = player.battle.province;
      const garrison = world.garrisons[target];
      if (!garrison?.soldiers.some(s => s.number === player.battle.soldierNumber)) {
        if (garrison?.engaged?.[player.battle.soldierNumber] === id) { delete garrison.engaged[player.battle.soldierNumber]; changed = true; }
        player.battle = null;
        playerChanged = true;
      } else {
        const state = hydrateGameState(structuredClone(player.battle.state));
        if (!state || state.modeId !== "campaign_1v1") fail("Trận lính không hợp lệ.");
        if (!runtime && state.status === "PLAYING" && (input.action === "campaign_act" || input.activeBattle === true)) {
          if (input.action === "campaign_view" && (!player.battle.lastActiveAt || now - player.battle.lastActiveAt > 10000)) {
            state.timerStartAt = Date.now();
            player.battle.state = state;
          } else {
            const tick = tickGameState(state, [1]);
            if (tick.changed) player.battle.state = state;
          }
          player.battle.lastActiveAt = now;
          playerChanged = true;
        }
        if (state.status === "FINISHED") {
          completedBattle = sanitizeGameStateForClient(state, 1);
          const won = state.winningTeamId === "attacker";
          player.lastBattle = { province: target, soldierNumber: player.battle.soldierNumber, won, at: now };
          if (garrison.engaged?.[player.battle.soldierNumber] === id) { delete garrison.engaged[player.battle.soldierNumber]; changed = true; }
          if (won) {
            garrison.soldiers.splice(garrison.soldiers.findIndex(s => s.number === player.battle.soldierNumber), 1);
            if (garrison.soldiers.length === GARRISON_SIZE - 1) garrison.lastRegenAt = now;
            if (!garrison.soldiers.length) { world.owners[target] = player.side; garrison.engaged = {}; player.assault = null; }
            changed = true;
          }
          player.battle = null;
          playerChanged = true;
        }
      }
    }
    await Promise.all([changed && tx.put("guilds", WORLD_ID, world), playerChanged && tx.put("guilds", id, player)]);
    const reply = campaignView(world, player, bonus ? await tx.get("guild_members", uid) : member, bonus, completedBattle, now);
    return runtime ? { ...reply, _battle: player.battle } : reply;
  });
}

function campaignView(world, player, member, bonus, completedBattle, now) {
  const provinces = Object.fromEntries(Object.keys(geography.centers).map(name => [name, { owner: world.owners[name] || "", soldiers: world.garrisons[name].soldiers.length, players: world.players[name] || 0, neighbors: geography.neighbors[name] }]));
  const soldiers = player.assault ? world.garrisons[player.assault.target].soldiers : [];
  const current = player.battle ? soldiers.find(s => s.number === player.battle.soldierNumber) : soldiers.find(s => !world.garrisons[player.assault.target].engaged?.[s.number]);
  const currentIndex = soldiers.indexOf(current);
  const engaged = player.assault ? world.garrisons[player.assault.target].engaged || {} : {};
  const upcoming = currentIndex < 0 ? [] : [...soldiers.slice(currentIndex + 1), ...soldiers.slice(0, currentIndex)].filter(s => !engaged[s.number]).slice(0, 5);
  const battleState = player.battle ? sanitizeGameStateForClient(player.battle.state, 1) : null;
  const publicPlayer = { ...player, battle: player.battle ? { province: player.battle.province, soldierNumber: player.battle.soldierNumber, heroId: player.battle.heroId } : null };
  return { sides: world.sides, provinces, player: publicPlayer, battleState, completedBattle, currentSoldier: current || null, upcoming, remaining: soldiers.length, bonus, ...(member ? { wallet: { silver: member.silver, shards: member.shards || {} }, bossPoints: member.bossPoints || 0 } : {}), serverTime: now };
}
