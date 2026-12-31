/**
 * 100% In-Memory WebSocket Realtime (<15ms) trên RAM
 */
import {
  initGame,
  checkVersion,
  handlePlayCard,
  handleRespondAction,
  handleUseSkill,
  handleToggleSkill,
  handleEndTurn,
  handleDiscardCards,
  handleAIStep,
  handleAIReaction,
  tickGameState,
  sanitizeGameStateForClient,
  hydrateGameState,
  ensureMutationVersion,
  recordAction,
  fastForwardMatchForDeadPlayer,
  masteryDisplay,
  normalizeHeroSkinId,
  AI_THINK_DELAY_MS,
} from "./functions/game-engine/src/gameEngine.js";
import { configureHandler200FromEnv } from "./functions/game-engine/src/handler200.js"; // CT0010 handler200 (gồm rollback CT0009)
import { configurePromptContractFromEnv, expirePrompts } from "./functions/game-engine/src/promptContract.js"; // CT0010 cum07 prompt v2, mặc định TẮT
import { HERO_MAX_HP, HEROES } from "./functions/game-engine/src/heroes.js";
import { getModeRules } from "./functions/game-engine/src/modeRegistry.js";
import { applyBountyDayCap } from "./functions/game-engine/src/rewardRegistry.js"; // MATLENH
import { allHeroIds, availableHeroIds, candidateIdsForSlot, freeWeeklyHeroIds, isInHeroPool100, pool100HeroIds, heroAvailabilityView, heroKySuView, heroSkillTabsView, isHeroAvailableInMode, lockedHeroIds, MAX_HERO_ID, KY_SU_VERSION } from "./hero_catalog.js";
import { appwriteGuildDb, guildAction, guildBossSettle, guildBossAttemptInfo, guildMetaForMember } from "./guild_store.js";
import { resolveStagingConfig, verifyStagingToken, createMemoryGuildDb } from "./staging_test.js";
import { eventAction } from "./event_store.js";
import { BOSSES, GUILD_BOSSES, activeBoss } from "./functions/game-engine/src/bossRegistry.js";
import { getMatchResult } from "./functions/game-engine/src/gameEngine.js";
import { LOBBY_CHAT_HISTORY_LIMIT, serverChatProfile, lobbyCooldownMs, activeChatterCount, reportMuteMs, cappedMuteUntil, reportWeight, STREAK_WINDOW_MS } from "./lobby_chat_store.js";
import { createCustomRoomStore } from "./custom_room_store.js";
import { stripFakeAdminTitle, filterServerTitles } from "./chat_title_guard.js";
import { createMatchmakingQueue, sanitizeCosmetic, mmMatchesAccount } from "./matchmaking_queue_store.js";
import { CAMPAIGN_ENABLED, CAMPAIGN_DISABLED_CODE, CAMPAIGN_DISABLED_ERROR, DETACHED_FEATURES, campaignDisabledReply, isCampaignMode, isCampaignHttpAction, isCampaignWsAction, isDetachedHttpAction } from "./campaign_gate.js";
import { onlineRewardAction } from "./online_reward_store.js";
import { seasonAction } from "./season_store.js";
import { masteryAction, masteryClientRouteAllowed } from "./mastery_store.js";
import { gachaAction } from "./gacha_store.js";
import { checkinAction } from "./checkin_store.js";
import { newbie7Action, newbie7ServerEvent } from "./newbie7_store.js"; // G08 router/settle
import { chronicleAction } from "./chronicle_store.js";
import { giftcodeAction } from "./giftcode_store.js";
import { profileNameAction, backfillDisplayName, safeAccountDisplayName, displayNameCode } from "./profile_name_store.js";
import { legalAction, legalGateCheck, legalView } from "./legal_store.js";
import { clientCapsPolicy } from "./client_caps.js";
import { createEgressWiring } from "./modules/g10/src/egress-wiring.mjs"; // DD25/DD36 lan07, mac dinh TAT
import { healthCommit, nextPollMs } from "./poll_hint.js"; // DD41 rút gọn Sóng 1
import { collectHomeSignals, CHAM_DO_NGUON_ENABLED } from "./cham-do-nguon.mjs"; // G05 lan15 nguon that, co TAT
import { createCapsMeter } from "./caps_meter.js"; // DD35 Sóng 1
import { createEventStore as createCoreLoopStore } from "./core_loop_metrics.js"; // DD28 Sóng 1, cổng tắt
import { accountLevelAction, levelForExp } from "./account_level_store.js";
import { accountDeletionAction, deletionGate, sweepDeletions } from "./account_deletion_store.js";
import { meritAction } from "./war_merit_store.js";
import { assignNpcIdentities } from "./npc_pool.js"; // CT0006 NPC ten/lai lich/huy hieu
import { socialGate, actorFromUid, filterSocialUids, npcFirstCardAction } from "./npc_social_gate.js"; // G04 DD66/DD78/DD212 ESM
import { dynastyRequired, dynastyRewardPreview, dynastyPayout, countDynastyHumans, DYNASTY_GRACE_CONFIG } from "./dynasty_reward.js"; // CT0006 Vuong Trieu A/an han 60/bo tran
import { loadFriends, saveFriends, createFriendInviteEngine } from "./friend_store.js";
import { buildLeaderboard, leaderboardPage, withViewer } from "./leaderboard_store.js";
import { readBodyLimited, parseJsonObject, createRateLimiter } from "./http_guard.js";
import { normalizeHeroLevels } from "./hero_level_store.js";
import { PVP_MODES, applyAbandonPenalty, penaltyView, reduceAbandonWarning } from "./abandon_store.js";
import { markDisconnected, markReconnected, markTakeover, presencePenalty, createPresenceTracker, buildSocialProfile, loadLastSeenAt, saveLastSeenAt } from "./presence_store.js";
import { createBattleStore, appwriteBattleAdapter, fileBattleAdapter } from "./battle_store.js";
import { MATCHMAKING_WAIT_PER_PLAYER_SEC, MATCHMAKING_WAIT_MAX_SEC, matchmakingWaitBudgetSec, matchmakingRequiredHumans } from "./matchmaking_wait.js";
import { buildMatchHistoryEntry, matchHistoryView, recordMatchHistory } from "./match_history_store.js";
import { noteActivePlayer, activePlayers7d, noteVerifiedRank, rankOf, skillBand, roomsCompatible, balanceTeams4, logMatchDecision } from "./matchmaking_skill.js";

const rooms = new Map();
const customRoomStore = createCustomRoomStore();
// Social data is kept in the Render process so online players can search and
// exchange friend requests without coupling the lobby to a match room.
const socialProfiles = new Map();
// Bảng Vàng: cache 60 giây + single-flight, nguồn toàn bộ guild_members;
// không ghi chỉ mục mỗi lượt xem, lỗi kho thì fail-closed không hiện số giả.
let leaderboardCache = null;
let leaderboardCacheAt = 0;
let leaderboardFlight = null;
let leaderboardHiddenIds = new Set(); // tombstone/chờ xóa của lần dựng cache gần nhất
const expeditionIpLimiter = createRateLimiter({ windowMs: 60000, max: 300 });
const expeditionAccountLimiter = createRateLimiter({ windowMs: 60000, max: 180 });
const expeditionViewLimiter = createRateLimiter({ windowMs: 60000, max: 60 });
const campaignSockets = new Map(); // accountId -> socket, cho sweep đếm giờ Chiến Dịch
const socialFriends = new Map();
const socialRequests = new Map();
const socialFriendsLoaded = new Set();
const presenceTracker = createPresenceTracker({ onChange: (userIds) => {
  if (envGet("DD30_FRIEND_PRESENCE_PUSH") === "0") return;
  const targets = new Set();
  for (const id of userIds || []) for (const fid of socialFriendSet(id)) targets.add(fid);
  for (const fid of targets) sendSocialSnapshot(fid);
} });
const friendInviteEngine = createFriendInviteEngine();
function refreshPresenceFlags(userId) {
  const id = String(userId || ""); if (!id) return;
  const code = customRoomStore.getUserRoomCode(id);
  const room = code ? customRoomStore.getRoom(code) : null;
  presenceTracker.setFlags(id, {
    inRoomWaiting: room?.status === "WAITING",
    inMatchmaking: room?.status === "MATCHMAKING" || presenceTracker.get(id).status === "searching" && room?.status !== "WAITING",
    inBattle: [...rooms.values()].some(r => r.state?.status === "PLAYING" && (r.draft?.slots || []).some(x => x.accountId === id))
  });
}
let nextSocialRequestId = 1;
const lobbyChatSockets = new Set();
const CHAT_HISTORY_LIMIT = 50;
const ADMIN_FULL_HERO_EMAILS=new Set(["vdthanh221@gmail.com","vdthanh222@gmail.com","vdthanh223@gmail.com","vdthanh224@gmail.com"]); const CHAT_MAX_LENGTH = 280; // trần an toàn cho admin
const CHAT_MAX_LENGTH_NON_ADMIN = 50; // Thành chốt: không phải admin chat tối đa 50 ký tự/tin
// Biểu cảm riêng: mỗi icon là mã 2 ký tự (vd ":)", ":D", "<3") nên đếm độ dài
// chuỗi tự tính đúng 2 ký tự/icon; 25 icon = 50 qua, 26 icon = 52 bị chặn.
// Quick phrases (thoại nhanh): server is the source of truth for text.
// Clients send only kind/phraseId/voiceId; any client-supplied text is ignored.
const QUICK_PHRASES = {
  1: "Toàn quân, tiến lên!",
  2: "Giữ vững trận địa!",
  3: "Cứu viện cho ta!",
  4: "Đánh vào tên yếu máu!",
  5: "Đừng để hắn chạy!",
  6: "Hảo chiêu!",
  7: "Khá lắm!",
  8: "Ta chưa ngã đâu!",
  9: "Sơn hà còn đó, ta còn đánh!",
  10: "Ngươi dám khiêu chiến?",
  11: "Đa tạ đồng minh!",
  12: "Thắng bại chưa định!",
};
const QUICK_VOICES = new Set(["nam_bac", "nam_nam", "nu_bac", "nu_nam"]);
const QUICK_PHRASE_COOLDOWN_MS = 2500;
const QUICK_PHRASE_REPEAT_MS = 8000;
const QUICK_PHRASE_BURST_LIMIT = 3;
const QUICK_PHRASE_BURST_WINDOW_MS = 10000;
let nextChatMessageId = 1;
const startTime = Date.now();
const instanceId = `node_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const clusterChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("dvc_cluster_bus") : null;

// Ghép trận + lịch sử chat + cosmetic đều phía máy chủ (JWT/TablesDB private),
// không còn phụ thuộc collection matchmaking_queue quyền any.
const APPWRITE_MATCHMAKING_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const APPWRITE_MATCHMAKING_PROJECT = "6a885457002da3f3d47e";
const APPWRITE_CHAT_ENV = (typeof Deno !== "undefined" ? Deno.env?.get("APPWRITE_CHAT_ENABLED") : undefined)
  ?? (typeof process !== "undefined" ? process.env?.APPWRITE_CHAT_ENABLED : undefined);
const _envGetEarly = name => (typeof Deno !== "undefined" ? Deno.env?.get(name) : undefined) ?? (typeof process !== "undefined" ? process.env?.[name] : undefined);
// Staging trận thật local (thẻ #38): fail-closed nếu cấu hình không an toàn.
const stagingConfig = resolveStagingConfig(_envGetEarly);
if (stagingConfig.requested && !stagingConfig.enabled)
  throw new Error("[Staging] Từ chối khởi động: " + stagingConfig.errors.join("; "));
const STAGING_TEST = stagingConfig.enabled;
if (STAGING_TEST) console.log("[Staging] BẬT chế độ test local: kho RAM, token staging_*, không gọi Appwrite production.");
const APPWRITE_CHAT_ENABLED = !STAGING_TEST && APPWRITE_CHAT_ENV !== "false";
const lobbyChatStore = {
  history: async () => {
    if (!guildDb) return [];
    const row = await guildDb.get("guilds", "lobby_chat_history_v1").catch(() => null);
    return Array.isArray(row?.messages) ? row.messages.slice(-LOBBY_CHAT_HISTORY_LIMIT) : [];
  },
  appendMany: async (messages) => {
    if (!guildDb) throw new Error("Chưa cấu hình kho chat private");
    return guildDb.transaction(async tx => {
      const row = await tx.get("guilds", "lobby_chat_history_v1") || { messages: [] };
      const byId = new Map((row.messages || []).map(m => [String(m.id), m]));
      for (const m of messages) byId.set(String(m.id), m);
      row.messages = [...byId.values()].sort((a,b)=>(a.timestamp||0)-(b.timestamp||0)).slice(-LOBBY_CHAT_HISTORY_LIMIT);
      await tx.put("guilds", "lobby_chat_history_v1", row);
      return messages;
    });
  },
};
// Lịch sử chat private trong TablesDB; giữ snapshot RAM để client vào sảnh
// không đọc lại kho mỗi lần và vẫn mở được chat khi kho tạm lỗi.
let lobbyChatHistoryCache = [];
let lobbyChatHistoryLoaded = false;
let lobbyChatHistoryLoadPromise = null;
let lobbyChatHistoryRetryAt = 0;
const LOBBY_CHAT_HISTORY_RETRY_MS = 30000;
let lobbyChatQueue = Promise.resolve();
const LOBBY_CHAT_FLUSH_INTERVAL_MS = 60000;
const LOBBY_CHAT_FLUSH_BATCH_SIZE = 20;
let pendingLobbyChatMessages = [];
let lobbyChatFlushTimer = null;
let lobbyChatFlushPromise = null;
const activeMatchmakingSockets = new Set();

function resolveMatchmakingRoomId(roomId) {
  return typeof matchmakingQueue !== "undefined" ? matchmakingQueue.resolveAlias(roomId) : String(roomId || "");
}

function matchmakingUrl(path) {
  const separator = path.includes("?") ? "&" : "?";
  return `${APPWRITE_MATCHMAKING_ENDPOINT}${path}${separator}mm_render_nonce=${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

async function appwriteMatchmakingRequest(path, options = {}) {
  if (STAGING_TEST) return null; // staging không bao giờ chạm Appwrite production
  const headers = {
    "Content-Type": "application/json",
    "X-Appwrite-Project": APPWRITE_MATCHMAKING_PROJECT,
    "Cache-Control": "no-cache, no-store, max-age=0",
    "Pragma": "no-cache",
    ...(options.headers || {}),
  };
  try {
    return await fetch(matchmakingUrl(path), { ...options, headers });
  } catch (error) {
    console.error("[Render Matchmaking] Appwrite request failed:", error.message);
    return null;
  }
}

const guildKey = (typeof Deno !== "undefined" ? Deno.env?.get("APPWRITE_GUILD_KEY") : undefined)
  ?? (typeof process !== "undefined" ? process.env?.APPWRITE_GUILD_KEY : undefined);
const guildDb = STAGING_TEST ? createMemoryGuildDb()
  : (guildKey && appwriteGuildDb(appwriteMatchmakingRequest,guildKey));
import("./hero_open_gate.js").then(async m=>{m.setHeroOpenDb(guildDb);const _lok=await m.loadHeroOpenRegistry(guildDb);if(_lok)await m.saveHeroOpenRegistry();}).catch(()=>{});
const envGet = name => (typeof Deno !== "undefined" ? Deno.env?.get(name) : undefined) ?? (typeof process !== "undefined" ? process.env?.[name] : undefined);
const otpWebhookUrl = envGet("OTP_WEBHOOK_URL") || "";
const otpWebhookToken = envGet("OTP_WEBHOOK_TOKEN") || "";
const legalGateEnabled = envGet("LEGAL_GATE_ENABLED") === "true" && !!otpWebhookUrl;
// Sóng 1 (DD41→DD35→DD28, mốc CT0001): mọi hành vi mới mặc định tắt/an toàn.
// - DD41: giãn poll chỉ khi POLL_STRETCH_ENABLED=1 (client chưa tiêu thụ hint).
// - DD35: đếm caps/egress tổng hợp RAM (tắt bằng CAPS_COUNTING_ENABLED=0);
//   CAPS_REQUEST/nhắc chỉ khi CAPS_REQUEST_ENABLED=1 (client chưa xử lý tin này).
// - DD28: collectionEnabled=false CỨNG, env không bật được; chờ Lại Bộ ký
//   contract mục 7 + nối điểm phát sự kiện mới xét bật.
// CT0010 handler200 (200 khóa DD47_*/CT0010_*): mặc định TẮT, allowlist rỗng;
// chỉ bật khi CT0010_HANDLER_ENABLED đúng 1/true/on/yes + CT0010_HANDLER_SKILLS
// liệt kê khóa. Rollback nấc 1: tắt CT0010, giữ CT0009_HANDLER_* -> đúng CT0009;
// tắt cả hai -> legacy nguyên vẹn. Cực trị DD202 chỉ cưỡng chế ở cổng CT0010.
configureHandler200FromEnv({
  CT0010_HANDLER_ENABLED: envGet("CT0010_HANDLER_ENABLED") ?? envGet("HANDLER200_ENABLED"),
  CT0010_HANDLER_SKILLS: envGet("CT0010_HANDLER_SKILLS") ?? envGet("HANDLER200_SKILLS"),
  CT0009_HANDLER_ENABLED: envGet("CT0009_HANDLER_ENABLED") ?? envGet("HANDLER_DD47_ENABLED"),
  CT0009_HANDLER_SKILLS: envGet("CT0009_HANDLER_SKILLS") ?? envGet("HANDLER_DD47_SKILLS"),
});
// CT0010 cum07: hợp đồng prompt v2 (nonce/hạn/đúng người/tiêu thụ 1 lần).
// Chỉ bật khi CT0010_PROMPT_ENABLED đúng 1/true/on/yes; rollback = tắt cờ
// (prompt đang chờ hết hạn phía server, client tự đóng khi không còn pendingPrompt).
configurePromptContractFromEnv({ CT0010_PROMPT_ENABLED: envGet("CT0010_PROMPT_ENABLED") });
const capsMeter = createCapsMeter({
  killSwitch: envGet("CAPS_REQUEST_ENABLED") !== "1",
  countingEnabled: envGet("CAPS_COUNTING_ENABLED") !== "0",
});
const capsSockets = new Map(); // connId mờ -> socket, chỉ để gửi CAPS_REQUEST khi được bật
let capsConnSeq = 0;
const coreLoopStore = createCoreLoopStore({ collectionEnabled: false });
const meterEgress = (ws, type, text) => {
  try { if (ws?.capsConnId) capsMeter.recordEgress(ws.capsConnId, type, text.length, Date.now()); } catch {}
};
// DD25/DD36 (lan07): env mac dinh trong = tat het -> wiring tra false,
// broadcastRoom chay duong gzip/legacy cu nguyen ven. Bat tung nac bang
// DD25_DELTA_ENABLED/DD36_BINARY_ENABLED=1, kill tung nac *_KILL=1.
const egressWiring = createEgressWiring({ envGet, meter: meterEgress });
// Vòng quét CAPS_REQUEST/nhắc DD35: chỉ chạy khi CAPS_REQUEST_ENABLED=1;
// mặc định killSwitch bật nên không gửi tin lạ cho client chưa xử lý.
if (!capsMeter.switches.killSwitch) {
  const capsTick = setInterval(() => {
    try {
      for (const a of capsMeter.tick(Date.now())) {
        const sock = capsSockets.get(a.connId);
        if (sock && sock.readyState === 1) {
          sock.send(JSON.stringify(a.action === "CAPS_REQUEST"
            ? { type: "CAPS_REQUEST", attempt: a.attempt }
            : { type: "REMIND_UPDATE" }));
        }
      }
    } catch {}
  }, 5000);
  capsTick?.unref?.();
}
const pendingPenaltyLocks=new Map(); // ghi phạt lỗi vẫn khóa thật trong RAM tới hạn
function lockExemptAdmin(account) {
  if (accountIsAdmin(account)) return true;
  return ADMIN_FULL_HERO_EMAILS.has(String(account?.email || "").toLowerCase())
    && account?.emailVerification === true;
}
async function accountGate(account, action = "ws", modeId = "") {
  if (!account?.$id) return null;
  const pvpGate = (action === "matchmaking" || action === "join_draft")
    && (!modeId || PVP_MODES.has(String(modeId)));
  if (!guildDb) return lockExemptAdmin(account) ? null
    : {blocked:true,error:"Không kiểm tra được trạng thái tài khoản.",code:"deletion_gate_unavailable"}; // fail-closed
  const del = await deletionGate(guildDb, account, action).catch(() => ({blocked:true,error:"Không kiểm tra được trạng thái tài khoản.",code:"deletion_gate_unavailable"}));
  if (del) return del;
  if (pvpGate && !lockExemptAdmin(account)) {
    try {
      const _m = await guildDb.get("guild_members", account.$id);
      const penalty = penaltyView(_m || {});
      const pending = pendingPenaltyLocks.get(account.$id);
      if (pending && pending.until > Date.now()) return {blocked:true,error:"Đang bị khóa xếp trận do bỏ trận.",code:"pvp_locked",...pending,remainingMs:pending.until-Date.now(),serverNow:Date.now()};
      if (pending) pendingPenaltyLocks.delete(account.$id);
      if (penalty.locked) return {blocked:true,error:"Đang bị khóa xếp trận do bỏ trận.",code:"pvp_locked",...penalty};
    } catch { return {blocked:true,error:"Không kiểm tra được khóa xếp trận.",code:"pvp_lock_unavailable"}; }
  }
  if (legalGateEnabled) {
    const gate = await legalGateCheck(guildDb, account).catch(() => ({blocked:true,error:"Không kiểm tra được cổng pháp lý.",code:"legal_gate_unavailable"}));
    if (gate?.blocked) return gate;
  }
  return null;
}
// Máy chủ tự đếm giờ dưới 18 mỗi 30 giây cho mọi kết nối đang mở,
// không phụ thuộc heartbeat client: chơi liên tục 61 phút ghi đủ ~61 phút,
// vắng mặt không có kết nối thì không cộng, tránh khóa oan.
if (legalGateEnabled) setInterval(async () => {
  const seen = new Map();
  for (const profile of socialProfiles.values())
    if (profile.socket?.readyState === WebSocket.OPEN && profile.socket.verifiedAccountId)
      seen.set(profile.socket.verifiedAccountId, profile.socket);
  for (const room of rooms.values())
    for (const slot of room.draft?.slots || []) {
      const sock = room.sockets?.get(slot.seat);
      if (slot.accountId && sock?.readyState === WebSocket.OPEN) seen.set(slot.accountId, sock);
    }
  for (const [accountId, sock] of campaignSockets)
    if (sock?.readyState === WebSocket.OPEN) seen.set(accountId, sock);
  for (const [accountId, sock] of seen) {
    const gate = await accountGate({$id:accountId, authIssuedAt: sock.verifiedAccountId===accountId ? sock.verifiedAuthIssuedAt : undefined}, "legal_sweep").catch(()=>null);
    if (sock.readyState !== WebSocket.OPEN) continue;
    const remaining = gate?.legal?.minutesRemaining;
    if (typeof remaining === "number" && remaining <= 30 && sock._legalWarnedDay !== gate.legal.serverDate) {
      sock._legalWarnedDay = gate.legal.serverDate;
      sock.send(JSON.stringify({type:"LEGAL_WARNING", warning:gate.legal.warning180, minutesRemaining:remaining}));
    }
    if (gate?.blocked && (sock.verifiedAccountId===accountId || gate.code!=="session_revoked")) {
      sock.send(JSON.stringify({type:"LEGAL_BLOCKED", error:gate.error, code:gate.code, legal:gate.legal}));
      sock.close(4003, "legal_blocked");
    }
  }
}, 30000).unref?.();
const deliverOtp = otpWebhookUrl ? async ({phone, code}) => {
  const res = await fetch(otpWebhookUrl, {method:"POST", headers:{"Content-Type":"application/json", ...(otpWebhookToken?{Authorization:`Bearer ${otpWebhookToken}`}:{})}, body:JSON.stringify({phone, code, message:`Ma OTP Dai Viet Chien cua ban la ${code}. Ma co han 5 phut.`})});
  if (!res.ok) throw new Error("otp webhook failed");
} : null;
// Chiến Dịch tách khỏi game: không khởi tạo runtime, không tick, không
// nhận subscribe/action. Code campaign_runtime/campaign_store và dữ liệu
// cũ giữ nguyên; mở lại bằng CAMPAIGN_ENABLED + createCampaignRuntime.
const campaignRuntime = null;
// Durable battle rooms: full authoritative state mirrored (debounced) into the
// same private Appwrite table campaign/estate use, restored on JOIN/RECONNECT
// after a Render restart. Without the key, an optional local file fallback
// (BATTLE_STORE_FILE, dev only - Render disk is ephemeral) or disabled.
const battleStoreFile = (typeof Deno !== "undefined" ? Deno.env?.get("BATTLE_STORE_FILE") : undefined)
  ?? (typeof process !== "undefined" ? process.env?.BATTLE_STORE_FILE : undefined);
const battleStore = createBattleStore({
  adapter: STAGING_TEST ? null : (guildDb ? appwriteBattleAdapter(guildDb) : (battleStoreFile ? fileBattleAdapter(battleStoreFile) : null)),
  leaderId: instanceId,
  hydrate: hydrateGameState,
});
const battleRestores = new Map();
function scheduleBattleSave(room, roomId = room?.roomId || room?.state?.roomId || room?.draft?.roomId) {
  if (room && roomId) battleStore.schedule(String(roomId), room);
}
async function restoreBattleRoom(roomId) {
  const existing = rooms.get(roomId);
  if (existing) return existing;
  if (!battleStore.enabled) return null;
  if (!battleRestores.has(roomId)) {
    battleRestores.set(roomId, battleStore.load(roomId).then((room) => {
      battleRestores.delete(roomId);
      if (!room) return null;
      const raced = rooms.get(roomId);
      if (raced) return raced;
      rooms.set(roomId, room);
      console.log(`[BattleStore] Restored room ${roomId} (${room.state ? room.state.status : "draft"}) after restart`);
      return room;
    }).catch((error) => { battleRestores.delete(roomId); console.error("[BattleStore] Restore failed:", error.message); return null; }));
  }
  return battleRestores.get(roomId);
}
const jwtCache = new Map(); // hash -> {account, until} cache verify 60s, fail-closed khi hết hạn
async function guildAccount(jwt) {
  if (typeof jwt !== "string" || !jwt || jwt.length>4096) return null;
  if (STAGING_TEST) return verifyStagingToken(stagingConfig.secret, jwt);
  const _parts=jwt.split("."); if(_parts.length!==3||_parts.some(x=>!/^[A-Za-z0-9_-]+$/.test(x))) return null;
  try{const _h=JSON.parse(Buffer.from(_parts[0],"base64url").toString()); const _p=JSON.parse(Buffer.from(_parts[1],"base64url").toString()); if(!_h||typeof _h!=="object"||Array.isArray(_h)||!_p||typeof _p!=="object"||Array.isArray(_p)||typeof _h.alg!=="string"||!_h.alg||_h.alg.toLowerCase()==="none"||typeof _p.exp!=="number"||!Number.isFinite(_p.exp)||_p.exp*1000<Date.now()||_p.exp*1000>Date.now()+7*86400000) return null;}catch{return null;}
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(jwt));
  const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  const hit = jwtCache.get(key);
  if (hit && hit.until > Date.now()) return hit.account;
  const response=await appwriteMatchmakingRequest("/account",{headers:{"X-Appwrite-JWT":jwt}});
  const account = response?.ok ? await response.json() : null;
  if (account?.$id) { try { const p=JSON.parse(Buffer.from(jwt.split(".")[1],"base64url").toString()); if(p.iat) account.authIssuedAt=p.iat*1000; } catch {} }
  if (account?.$id) {
    if (jwtCache.size > 5000) jwtCache.clear();
    jwtCache.set(key, { account, until: Date.now() + 60000 });
  } else if (response && (response.status===401||response.status===403)) { if (jwtCache.size > 5000) jwtCache.clear(); jwtCache.set(key, { account: null, until: Date.now() + 30000 }); }
  return account;
}
// Admin một nguồn: nhãn "admin" Appwrite, hoặc email 221-224 đã xác thực
// (Bệ hạ chốt full tướng cho bốn tài khoản này). Mọi nơi dùng hàm này.
function accountIsAdmin(account) {
  const labels = Array.isArray(account?.labels) ? account.labels : [];
  if (labels.some((label) => String(label).trim().toLowerCase() === "admin")) return true;
  return ADMIN_FULL_HERO_EMAILS.has(String(account?.email || "").toLowerCase())
    && account?.emailVerification === true;
}
function accountMatchesUserId(account, userId) {
  const uid = String(userId || "");
  return !!account?.$id && (account.$id === uid
    || (uid.startsWith(account.$id + "_") && /^\d+$/.test(uid.slice(account.$id.length + 1))));
}
async function verifySocketAccount(socket, jwt, expectedUserId = "") {
  // Socket đã verify cùng JWT còn hạn cache: không gọi /account lại mỗi tin chat.
  if (socket.verifiedJwt === jwt && socket.verifiedAccountId
      && socket.verifiedUntil > Date.now()
      && (!expectedUserId || accountMatchesUserId({ $id: socket.verifiedAccountId }, expectedUserId))) {
    return { $id: socket.verifiedAccountId, labels: socket.verifiedIsAdmin ? ["admin"] : [] };
  }
  const account = await guildAccount(jwt);
  if (!account?.$id) return null;
  if (expectedUserId && !accountMatchesUserId(account, expectedUserId)) return null;
  socket.verifiedAccountId = account.$id; socket.verifiedAuthIssuedAt = account.authIssuedAt || 0;
  socket.verifiedIsAdmin = accountIsAdmin(account);
  socket.verifiedJwt = jwt; socket.verifiedUntil = Date.now() + 60000; try{const _p=JSON.parse(Buffer.from(jwt.split('.')[1],'base64url').toString()); if(typeof _p.exp==='number') socket.verifiedUntil=Math.min(socket.verifiedUntil,_p.exp*1000);}catch{}
  return account;
}
// stripFakeAdminTitle: chat_title_guard.js (homoglyph/zero-width/GM/MOD/QUẢN TRỊ).
async function settleGuildMatch(room,seat) {
  const slot=room?.draft?.slots.find(s=>s.seat===seat);
  const state=room?.state;
  if(!guildDb || !slot?.accountId || !room.draft.isCompleted || !state || state.status!=="FINISHED") return;
  const player=state.players.find(p=>p.seat===seat);
  if (!player || (player.isAI && !slot.abandoned) || player.userId!==slot.userId || slot.userId!==slot.accountUserId) return;
  const result=getMatchResult(state,seat);
  const account={$id:slot.accountId,name:slot.userName};
  // Mọi trận xong đều ghi nhiệm vụ Quân Đoàn chơi/thắng phía server;
  // bossPoints chỉ cộng khi đủ điều kiện như cũ.
  const eligible = !player.abandoned && !slot.abandoned && ((result.isWinner && result.lootEligible) || result.bossPoints > 0);
  // pvpRank chỉ trận PvP thật: mode PvP + ghế đối địch là người thật khác đội.
  const PVP_RANK_MODES = new Set(["2v2","1v1","dynasty_5","dynasty_8","quoc_chien","4v4","ffa_8","ffa_4"]);
  const opponents = state.players.filter(p => p.seat !== seat
    && p.teamId && player.teamId && p.teamId !== player.teamId);
  const opponentSeats = opponents.filter(p => !p.isAI && !String(p.heroId || "").startsWith("BOSS_")
    && room.draft.slots.some(x => x.seat === p.seat && x.accountId && x.accountId !== slot.accountId)).map(p => p.seat);
  // Mọi ghế đối địch phải là người thật khác tài khoản; ghế máy/boss/dynasty máy hoặc tự đấu hai ghế không tính rank.
  const presenceOk = !presencePenalty(player);
  const pvpRankEligible = ((player.abandoned||slot.abandoned) || presenceOk || !result.isWinner) && PVP_RANK_MODES.has(room.draft.modeId) // AFK thua vẫn -10, AFK thắng không ăn +25
    && opponents.length > 0 && opponentSeats.length === opponents.length;
  const opponentAccountIds = [...new Set(room.draft.slots.filter(x => opponentSeats.includes(x.seat) && x.accountId && x.accountId !== slot.accountId).map(x => x.accountId))];
  const earlyAbandonedOpponentCount = opponents.filter(p => (p.abandoned || room.draft.slots.find(x => x.seat === p.seat)?.abandoned)
    && Math.max(1, Number(state.roundNumber) || 1) <= 2).length;
  const settled = await guildAction(guildDb,account,{action:"match"},{...result,bossPoints:eligible?result.bossPoints:0,won:(player.abandoned||slot.abandoned)?false:!!result.isWinner,
    modeId:room.draft.modeId, seat, opponentSeats, opponentAccountIds, opponentCount: opponents.length, earlyAbandonedOpponentCount, pvpRankEligible, lootEligible: !!result.lootEligible && presenceOk && !player.abandoned && !slot.abandoned, lootDrops: (presenceOk && !player.abandoned && !slot.abandoned) ? result.lootDrops : []});
  let actualExpGain = 0; let bountyDelta = { bountySilver:0, bountySilverBase:result.bountyResult?.rewardSilver||0, bountySilverCapped:result.bountyResult?.rewardSilver||0, bountyItem:null, bountyDayCap:600, bountyItemCap:2 }; // MATLENH
  // CT0006/DD211: thuong Vuong Trieu bang A theo so nguoi that (NPC lap
  // khong nang bac), thang/thua/AFK tra du, bo tran; roi tran khong tra.
  let dynastyDelta = { dynastySilver:0, dynastyHumans:0, dynastyOutcome:null, dynastyCapPolicy:"no_cap_free_earn" };
  const _dynRequired = dynastyRequired(room.draft.modeId);
  if (_dynRequired) {
    const _humans = Math.max(1, Math.min(_dynRequired, countDynastyHumans(room.draft.slots)));
    const _outcome = (player.abandoned||slot.abandoned) ? "abandoned"
      : !presenceOk ? "afk" : result.isWinner ? "win" : "lose";
    const _pay = dynastyPayout({ required:_dynRequired, humans:_humans, outcome:_outcome });
    dynastyDelta = { dynastySilver:_pay.ok?_pay.amount:0, dynastyHumans:_humans,
      dynastyOutcome:_outcome, dynastyCapPolicy:"no_cap_free_earn" };
  }
  await guildDb.transaction(async tx=>{const m=await tx.get("guild_members",slot.accountId)||{name:slot.userName||"",silver:0,shards:{},bossPoints:0};
    const cleanCount = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; }; // settle giữ EXP/Bạc thập phân/chuỗi, không xóa trắng
    m.accountExp = cleanCount(m.accountExp);
    m.silver = cleanCount(m.silver);
    if (!m.expReceipts || typeof m.expReceipts !== "object" || Array.isArray(m.expReceipts)) m.expReceipts = {};
    if (!m.expDay || typeof m.expDay !== "object" || Array.isArray(m.expDay)) m.expDay = {};
    if (!m.expMatchDay || typeof m.expMatchDay !== "object" || Array.isArray(m.expMatchDay)) m.expMatchDay = {};
    const _ek=room.state?.matchId ? room.state.matchId+":"+seat : "";
    const expEligible = !player.abandoned && !slot.abandoned && presenceOk && result.lootEligible;
    if(_ek && expEligible && !m.expReceipts[_ek]){m.expReceipts[_ek]=Date.now(); const _d=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
      const _n=cleanCount(m.expMatchDay[_d])+1; m.expMatchDay[_d]=_n;
      const _base=(_n<=3?(result.isWinner?28:20):(result.isWinner?20:12))*(["quoc_chien","4v4","ffa_8"].includes(room.draft.modeId)?2:1);
      const _farm=_n<=20?_base:_n<=40?Math.floor(_base/2):Math.floor(_base/4);
      const _used=Math.min(72,cleanCount(m.expDay[_d]));
      const _add=Math.max(0,Math.min(_farm,72-_used)); // 3 trận đầu EXP cao: 3 trận/ngày ~72 + phụ ~18 = 90/ngày, Lv50~59,8 ngày Lv80~149,8 ngày
      actualExpGain = _add;
      m.expDay[_d]=_used+_add; m.accountExp+=_add;
      const _silverBase=["quoc_chien","4v4","ffa_8"].includes(room.draft.modeId)?(result.isWinner?300:150):0;
      const _farmSilver=_n<=20?_silverBase:_n<=40?Math.floor(_silverBase/2):Math.floor(_silverBase/4);
      m.silver+=_farmSilver;
      // Mật Lệnh ghi sổ thật kèm biên lai, hệ số Quốc Chiến đã trong rewardSilver/item.
      if(!m.bountyReceipts||typeof m.bountyReceipts!=="object"||Array.isArray(m.bountyReceipts))m.bountyReceipts={}; for(const _rk of Object.keys(m.bountyReceipts)) if(Date.now()-Number(m.bountyReceipts[_rk]||0)>30*86400000) delete m.bountyReceipts[_rk]; // tỉa biên lai Mật Lệnh 30 ngày
      // MATLENH phanh/tran ngay + delta that (Ho Bo)
      if(!m.bountyDay||typeof m.bountyDay!=="object"||Array.isArray(m.bountyDay))m.bountyDay={};
      for(const _k of Object.keys(m.bountyDay)) if(_k<_d && (Date.parse(_d)-Date.parse(_k))>7*86400000) delete m.bountyDay[_k];
      const _bd=m.bountyDay[_d]&&typeof m.bountyDay[_d]==="object"?m.bountyDay[_d]:{count:0,silver:0,items:0,opp:{}};
      if(!_bd.opp||typeof _bd.opp!=="object")_bd.opp={};
      const _oppKey=room.draft.slots.filter(x=>opponentSeats.includes(x.seat)&&x.accountId).map(x=>x.accountId).sort().join(",");
      const _oppCount=_oppKey?cleanCount(_bd.opp[_oppKey])+1:0;
      if(_oppKey)_bd.opp[_oppKey]=_oppCount;
      m.bountyDay[_d]=_bd;
      if(result.bountyResult?.rewardSilver>0&&!m.bountyReceipts[_ek]){m.bountyReceipts[_ek]=Date.now();
        const _repeat=_oppCount>=7?0:_oppCount>=4?0.5:1;
        const _cap=applyBountyDayCap({baseSilver:Math.floor(result.bountyResult.rewardSilver),baseItem:result.bountyResult.rewardItem,dayCount:cleanCount(_bd.count),daySilver:cleanCount(_bd.silver),dayItems:cleanCount(_bd.items),repeatFactor:_repeat});
        _bd.count=_cap.bountyDayCount; _bd.silver=_cap.bountyDaySilver; _bd.items=_cap.bountyDayItems;
        m.silver+=_cap.bountySilver; bountyDelta=_cap;
        const _bi=_cap.bountyItem;
        if(_bi&&["tram_huong","go_lim"].includes(_bi.itemId)){if(!m.materials||typeof m.materials!=="object")m.materials={};
          m.materials[_bi.itemId]=(Number.isSafeInteger(m.materials[_bi.itemId])&&m.materials[_bi.itemId]>0?m.materials[_bi.itemId]:0)+_bi.count;}}
      else if(result.bountyResult?.rewardSilver>0&&m.bountyReceipts[_ek]) bountyDelta={...bountyDelta,duplicate:true};}
    if(_dynRequired && dynastyDelta.dynastySilver>0){
      if(!m.dynastyRewardReceipts||typeof m.dynastyRewardReceipts!=="object"||Array.isArray(m.dynastyRewardReceipts))m.dynastyRewardReceipts={};
      const _dk=(room.state?.matchId||room.roomId)+":"+seat;
      if(!m.dynastyRewardReceipts[_dk]){m.dynastyRewardReceipts[_dk]=Date.now();m.silver+=dynastyDelta.dynastySilver;}
      else dynastyDelta={...dynastyDelta,dynastySilver:0,dynastyDuplicate:true};
    }
    if(player.abandoned||slot.abandoned) applyAbandonPenalty(m,{receiptKey:slot.abandonPenaltyKey||player.abandonPenaltyKey||((room.state?.matchId||room.roomId)+":"+seat),modeId:room.draft.modeId});
    recordMatchHistory(m,buildMatchHistoryEntry({matchId:(room.state?.matchId||room.state?.id||((room.roomId||"")+"-"+(result.finishedAt||Date.now()))),mode:room.draft.modeId,seat,state,result,abandoned:!!(player.abandoned||slot.abandoned),at:result.finishedAt||Date.now()}));
    await tx.put("guild_members",slot.accountId,m);}).catch(()=>{});
  const bossAttemptId = room.draft.guildBossAttemptId || room.guildBossAttemptId;
  if (bossAttemptId && presenceOk && !player.abandoned && !slot.abandoned && result.lootEligible) await guildBossSettle(guildDb,{uid:slot.accountId,attemptId:bossAttemptId,
    damage:state.matchStatsBySeat?.[seat]?.damageDealt||0,matchId:(room.roomId||room.draft?.roomId||room.state?.roomId)}).catch(()=>{});
  if (presenceOk && !player.abandoned && !slot.abandoned && result.lootEligible) {
    if (room.draft.modeId!=="boss_coop") await meritAction(guildDb,account,{action:"merit_match",matchId:(room.state?.matchId||room.roomId)+":"+seat,won:!!result.isWinner,kind:(room.draft.modeId!=="campaign_1v1"&&opponentSeats.length>0)?"pvp":"npc"}).catch(()=>{});
    await checkinAction(guildDb,account,{action:"quest_progress",matchId:room.state?.matchId?room.state.matchId+":"+seat:"",won:!!result.isWinner,pvpReal:opponents.length>0&&opponentSeats.length===opponents.length}).catch(()=>{});
    await seasonAction(guildDb,account,{action:"season_match_xp",matchId:(room.state?.matchId||room.roomId)+":"+seat,won:!!result.isWinner,mode:room.draft.modeId}).catch(()=>{});
    // G08 settle nội bộ: event chỉ qua newbie7ServerEvent source=settle,
    // không qua dispatcher HTTP; đối thủ thật/opponent rỗng fail-closed,
    // tướng chỉ tính khi sổ ownedHeroes xác nhận sở hữu.
    const _nbMember=await guildDb.get("guild_members",slot.accountId).catch(()=>null);
    const _ownedHeroIds=Array.isArray(_nbMember?.ownedHeroes)?_nbMember.ownedHeroes.map(String):[];
    const _nbEventId="match:"+(room.state?.matchId||room.roomId)+":"+seat;
    await newbie7ServerEvent(guildDb,account,{eventId:_nbEventId,kind:"match",
      mode:["1v1","2v2"].includes(room.draft.modeId)?room.draft.modeId:undefined,
      heroId:String(player.heroId||"").replace("HERO_",""),
      opponentIds:opponentAccountIds.slice().sort(),
      abandoned:!!(player.abandoned||slot.abandoned),afk:!presenceOk},
      Date.now(),{source:"settle",ownedHeroIds:_ownedHeroIds}).catch(()=>{});
    // G08 ngày 6 alt (làn05B tang-toc23): thắng cùng bạn bè thật cùng đội,
    // không ngưỡng tuổi tài khoản bạn (phán cũ 2026-12-30); bạn tồn tại,
    // không phía đối thủ.
    if(result.isWinner && opponentAccountIds.length>0){
      const _teammates=state.players.filter(q=>q.seat!==seat&&q.teamId&&player.teamId&&q.teamId===player.teamId&&!q.isAI)
        .map(q=>room.draft.slots.find(x=>x.seat===q.seat)?.accountId).filter(id=>id&&id!==slot.accountId);
      if(_teammates.length){
        const _friends=(await loadFriends(guildDb,slot.accountId).catch(()=>({friends:[]}))).friends||[];
        const _friendId=_teammates.find(id=>_friends.includes(id));
        if(_friendId){
          const _fm=await guildDb.get("guild_members",_friendId).catch(()=>null);
          await newbie7ServerEvent(guildDb,account,{eventId:"friendwin:"+(room.state?.matchId||room.roomId)+":"+seat,
            kind:"friendWin",win:true,friendId:_friendId,
            friendCreatedAt:Number(_fm?.accountCreatedAt)||0,
            friendExists:!!_fm,
            opponentIds:opponentAccountIds.slice().sort(),
            abandoned:!!(player.abandoned||slot.abandoned),afk:!presenceOk},
            Date.now(),{source:"settle",ownedHeroIds:_ownedHeroIds}).catch(()=>{});
        }
      }
    }
  }
  // Công Huân đếm trận thật (Hộ Bộ thẻ #15): luôn gọi để delta có gain/lý do,
  // lỗi ghi sổ báo vào delta thay vì nuốt lặng.
  let masteryDelta={masteryGain:0,masteryReason:"not_eligible",masteryTierBefore:null,masteryTierAfter:null};
  try{
    const _masteryEligible=presenceOk&&!player.abandoned&&!slot.abandoned&&!!result.lootEligible;
    const _mr=await masteryAction(guildDb,account,{action:"mastery_match_xp",
      matchId:room.state?.matchId?room.state.matchId+":"+seat:"",
      heroId:String(player.heroId||"").replace("HERO_",""),won:!!result.isWinner,
      eligible:_masteryEligible,
      reason:(player.abandoned||slot.abandoned)?"abandoned":!presenceOk?"afk":"not_eligible",
      opponentKey:opponentAccountIds.slice().sort().join(","),
      opponentKind:opponentAccountIds.length>0?"human":(["boss_coop","guild_boss_solo"].includes(room.draft.modeId)||opponents.some(p=>String(p.heroId||"").startsWith("BOSS_")||p.actor_kind==="boss"))?"boss":"npc"},undefined,{internal:true});
    masteryDelta={masteryGain:_mr.masteryGain||0,masteryGranted:_mr.masteryGranted??_mr.grantedXP??0,masteryReason:_mr.masteryReason||"",
      masteryReasonText:_mr.masteryReasonText||"",masteryReasonHeroId:_mr.masteryReasonHeroId||0,
      masteryTierBefore:_mr.tierBefore??null,masteryTierAfter:_mr.tierAfter??null};
  }catch(e){ masteryDelta={masteryGain:0,masteryReason:"error:"+(e?.message||e),masteryTierBefore:null,masteryTierAfter:null};
    console.error("mastery settle failed",slot.accountId,masteryDelta.masteryReason); }
  slot._settleDelta={pvpRankDelta:Number.isFinite(settled?.pvpRankDelta)?settled.pvpRankDelta:0,expGain:actualExpGain,...bountyDelta,...dynastyDelta,...masteryDelta};
  return {...(settled||{}),...slot._settleDelta}; // delta thật tới client, hết HTTP 409
}
function settleGuildRoom(room) {
  if (!guildDb || room.state?.status !== "FINISHED" || !room.draft || room.guildSettled || room.guildSettling || Date.now() < (room.guildRetryAt || 0)) return;
  room.guildSettling = true;
  Promise.all(room.draft.slots.map(s=>settleGuildMatch(room,s.seat)))
    .then(()=>{room.guildSettled=true;})
    .catch(()=>{room.guildRetryAt=Date.now()+5000;})
    .finally(()=>{room.guildSettling=false;});
}
const matchmakingQueue = createMatchmakingQueue({ rankOf, activePlayers7d, skillBand, roomsCompatible, requiredHumans: matchmakingRequiredHumans });
function registerMatchmakingSocket(socket) { if (socket) activeMatchmakingSockets.add(socket); }
function unregisterMatchmakingSocket(socket) { if (socket) activeMatchmakingSockets.delete(socket); }

function clusterBroadcast(data) {
  if (clusterChannel) {
    try {
      clusterChannel.postMessage({ ...data, sender: instanceId });
    } catch (err) {
      console.error("[ClusterBroadcast Error]:", err);
    }
  }
}

if (clusterChannel) {
  clusterChannel.onmessage = (event) => {
    const msg = event.data;
    if (!msg || typeof msg !== "object" || msg.sender === instanceId) return;
    const { type, roomId } = msg;
    if (!roomId) return;

    if (type === "DRAFT_SYNC" && msg.draft) {
      let room = rooms.get(roomId);
      if (!room) {
        room = {
          state: null,
          draft: msg.draft,
          sockets: new Map(),
          lastActivity: Date.now(),
          nextTickAt: Date.now(),
          lastLeaderHeartbeat: Date.now(),
        };
        rooms.set(roomId, room);
      } else if (room.draft) {
        const incomingRev = msg.draft.revision || 0;
        const currentRev = room.draft.revision || 0;
        const incomingLockedCount = (msg.draft.slots || []).filter((slot) => slot.isLocked && slot.heroId > 0).length;
        const currentLockedCount = (room.draft.slots || []).filter((slot) => slot.isLocked && slot.heroId > 0).length;
        if (incomingRev >= currentRev || incomingLockedCount > currentLockedCount || msg.draft.isCompleted) {
          // Keep every draft field authoritative across Deno isolates.
          const incomingSlots = Array.isArray(msg.draft.slots) ? msg.draft.slots : [];
          const currentBySeat = new Map((room.draft.slots || []).map((slot) => [slot.seat, slot]));
          room.draft = {
            ...room.draft,
            ...msg.draft,
            slots: incomingSlots.map((slot) => {
              const current = currentBySeat.get(slot.seat);
              return current?.isLocked && !slot.isLocked ? { ...slot, ...current } : slot;
            }),
            activeSeats: Array.isArray(msg.draft.activeSeats) ? msg.draft.activeSeats : room.draft.activeSeats,
            round: msg.draft.round || room.draft.round || 1,
            revision: incomingRev,
          };
        }
        room.lastLeaderHeartbeat = Date.now();
      }
      room.lastActivity = Date.now();
      if (room.draft && !room.draft.isCompleted) {
        broadcastRoom(room, draftMessage(roomId, room.draft));
      }
    }

    if (type === "DRAFT_HOVER_SYNC") {
      let room = rooms.get(roomId);
      if (room?.draft) {
        const slot = room.draft.slots.find((s) => s.seat === msg.seat);
        if (slot && !slot.isLocked) {
          slot.hoverHeroId = msg.heroId;
          slot.hoverHeroName = msg.heroName;
          broadcastRoom(room, {
            type: "DRAFT_HOVER_UPDATE",
            roomId,
            seat: msg.seat,
            heroId: msg.heroId,
            heroName: msg.heroName,
          });
        }
      }
    }

    if (type === "DRAFT_COMPLETED_SYNC") {
      let room = rooms.get(roomId);
      if (room) {
        if (room.draft) {
          room.draft.isCompleted = true;
          if (msg.slots) room.draft.slots = msg.slots;
        }
        if (!room.state && Array.isArray(msg.battlePlayers)) {
          room.state = msg.state || initGame(roomId, msg.battlePlayers, msg.modeId || room.draft?.modeId || "2v2");
        }
        room.lastActivity = Date.now();
        broadcastRoom(room, {
          type: "DRAFT_COMPLETED",
          roomId,
          slots: msg.slots || room.draft?.slots,
          battlePlayers: msg.battlePlayers,
        });
      }
    }

    if (type === "GAME_STATE_SYNC" && msg.state) {
      let room = rooms.get(roomId);
      if (room) {
        room.state = msg.state;
        room.lastActivity = Date.now();
        broadcastStateUpdate(room, msg.action || "STATE_UPDATE");
      }
    }
  };
}

const MAX_WS_MESSAGE_BYTES = 64 * 1024;
const MAX_ACTIONS_PER_SECOND = 30;
const CUSTOM_ROOM_ACTIONS = new Set([
  "CUSTOM_ROOM_CREATE", "CUSTOM_ROOM_JOIN", "CUSTOM_ROOM_SET_MODE",
  "CUSTOM_ROOM_KICK", "CUSTOM_ROOM_LEAVE", "CUSTOM_ROOM_START",
  "CUSTOM_ROOM_CANCEL_MATCH", "CUSTOM_ROOM_REDIRECT_MATCH", "CUSTOM_ROOM_SET_READY"
]);

const ALLOWED_WS_ACTIONS = new Set([
  "CLIENT_CAPS", "JOIN_ROOM", "INIT_GAME", "JOIN_DRAFT", "PICK_HERO", "HOVER_HERO", "GET_STATE", "PING",
  "MATCHMAKING_START", "MATCHMAKING_STOP",
  "CAMPAIGN_SUBSCRIBE", "CAMPAIGN_ACTION", "CAMPAIGN_UNSUBSCRIBE",
  "USE_SKILL", "TOGGLE_SKILL", "PLAY_CARD", "RESPOND_ACTION", "END_TURN",
  "DISCARD_CARDS", "AI_STEP", "AI_REACTION", "CHECK_ACTIVE_MATCH", "RECONNECT_GAME", "ABANDON_MATCH", "IM_BACK", "FAST_FORWARD_MATCH",
  "SOCIAL_REGISTER", "FRIEND_LIST", "FRIEND_SEARCH", "FRIEND_REQUEST", "FRIEND_RESPOND", "FRIEND_REMOVE", "FRIEND_BLOCK", "FRIEND_UNBLOCK", "FRIEND_INVITE_ROOM",
  "CHAT_SUBSCRIBE", "CHAT_UNSUBSCRIBE", "CHAT_SEND", "CHAT_BLOCK", "CHAT_UNBLOCK", "CHAT_REPORT",
  ...CUSTOM_ROOM_ACTIONS
]);

const SOCIAL_ACTIONS = new Set(["SOCIAL_REGISTER", "FRIEND_LIST", "FRIEND_SEARCH", "FRIEND_REQUEST", "FRIEND_RESPOND", "FRIEND_REMOVE", "FRIEND_BLOCK", "FRIEND_UNBLOCK", "FRIEND_INVITE_ROOM"]);

function sendCustomRoomError(socket, error) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "CUSTOM_ROOM_ERROR", error: String(error || "Lỗi phòng") }));
  }
}

function broadcastCustomRoomState(room, extra = {}) {
  if (!room) return;
  const raw = JSON.stringify({
    type: "CUSTOM_ROOM_STATE",
    room: customRoomStore.serializeRoom(room),
    ...extra,
  });
  for (const ws of customRoomStore.roomSockets(room)) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(raw);
  }
}

function broadcastCustomRoomMessage(room, msgObj) {
  if (!room) return;
  const raw = JSON.stringify(msgObj);
  for (const ws of customRoomStore.roomSockets(room)) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(raw);
  }
}

function foldVietnamese(text) {
  if (!text) return "";
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

function socialUserId(value) {
  return String(value || "").trim().slice(0, 128);
}

function normalizeTitles(value) { let list = value; if (typeof list === "string") { try { list = JSON.parse(list); } catch { list = list.split(","); } } if (!Array.isArray(list)) return []; const ok = /^(season_title|title_doc_chien|legend_\d+|master_\d+|epic_[a-z0-9_]+)$/; const out = []; for (const raw of list) { const id = String(raw || "").trim().toLowerCase(); if (ok.test(id) && !out.includes(id)) out.push(id); if (out.length >= 64) break; } return out; } function normalizeFrame(id) {
  return id === "avatar_frame_bach_dang" ? id : "default";
}
function socialUserName(value, isAdmin = false) {
  const raw = String(value || "").trim();
  if (!raw) return "Đại Tướng Quân";
  return safeAccountDisplayName({ name: raw }, isAdmin);
}

const displayNameCache = new Map();
async function resolveAccountDisplayName(account) {
  const uid = String(account?.$id || "");
  const isAdmin = accountIsAdmin(account);
  if (!uid) return { name: socialUserName(account?.name, isAdmin), previousName: "", previousNameUntil: 0, isAdmin };
  const cached = displayNameCache.get(uid);
  if (cached && Date.now() - cached.at < 60_000) return cached;
  let member = null;
  try { member = await guildDb.get("guild_members", uid); } catch { member = null; }
  const resolved = {
    name: member?.displayName
      ? safeAccountDisplayName({ $id: uid, name: member.displayName }, isAdmin)
      : safeAccountDisplayName(account, isAdmin),
    previousName: Number(member?.previousDisplayNameUntil || 0) > Date.now()
      ? String(member.previousDisplayName || "") : "",
    previousNameUntil: Number(member?.previousDisplayNameUntil || 0),
    isAdmin,
    at: Date.now(),
  };
  displayNameCache.set(uid, resolved);
  return resolved;
}

function syncDisplayNameEverywhere(uid, name, previousName = "") {
  displayNameCache.set(uid, {
    name, previousName,
    previousNameUntil: previousName ? Date.now() + 7 * 24 * 60 * 60 * 1000 : 0,
    isAdmin: socialProfiles.get(uid)?.isAdmin === true,
    at: Date.now(),
  });
  const profile = socialProfiles.get(uid);
  if (profile) {
    profile.userName = name;
    profile.previousName = previousName;
    profile.previousNameUntil = previousName ? Date.now() + 7 * 24 * 60 * 60 * 1000 : 0;
    profile.nameVerified = true;
  }
  const snapshotTargets = new Set([uid, ...socialFriendSet(uid)]);
  for (const request of socialRequests.values()) {
    if (request.fromUserId === uid) {
      request.fromUserName = name;
      snapshotTargets.add(request.toUserId);
    }
  }
  for (const target of snapshotTargets) sendSocialSnapshot(target);
  for (const room of customRoomStore.renameUser(uid, name, previousName)) {
    broadcastCustomRoomState(room);
  }
  for (const [roomId, room] of rooms.entries()) {
    let draftTouched = false;
    for (const slot of room.draft?.slots || []) {
      if (slot.accountId === uid || accountMatchesUserId({ $id: uid }, slot.userId)) {
        slot.userName = name;
        slot.previousName = previousName;
        draftTouched = true;
      }
    }
    if (draftTouched && room.draft && !room.draft.isCompleted) {
      broadcastRoom(room, draftMessage(roomId, room.draft, room));
    }
    let stateTouched = false;
    for (const player of room.state?.players || []) {
      if (accountMatchesUserId({ $id: uid }, player.userId)) {
        player.userName = name;
        player.previousName = previousName;
        stateTouched = true;
      }
    }
    if (stateTouched && room.state) {
      broadcastRoom(room, { type: "STATE_SNAPSHOT", roomId, version: room.state.version, state: room.state });
      scheduleBattleSave(room, roomId);
    }
  }
}

let lastSocialSync = 0;
let socialSyncRunning = false;
// Hồ sơ xã hội/cosmetic từ kho private: leaderboard_index_v1 + cosmetic_index_v1
// (guilds) và guild_members.cosmetic; không đọc collection công khai nữa.
async function syncSocialProfilesFromAppwrite() {
  if (socialSyncRunning || !guildDb || Date.now() - lastSocialSync < 300000) return;
  socialSyncRunning = true; lastSocialSync = Date.now();
  try {
    const [index, cosmetics, retention, deletions] = await Promise.all([
      guildDb.get("guilds", "leaderboard_index_v1").catch(() => null),
      guildDb.get("guilds", "cosmetic_index_v1").catch(() => null),
      guildDb.get("guilds", "deletion_retention_v1"),
      guildDb.get("guilds", "account_deletions_v1"),
    ]);
    // Chỉ mục cũ còn tên người đã xóa/chờ xóa: không hồi sinh hồ sơ RAM
    // của họ, và gỡ hồ sơ RAM cũ nếu còn sót.
    const hiddenIds = new Set([...Object.keys(retention || {}), ...Object.keys(deletions || {})]);
    for (const uid of hiddenIds) socialProfiles.delete(uid);
    for (const [uidRaw, v] of Object.entries(index || {})) {
      const uid = socialUserId(uidRaw); if (!uid || hiddenIds.has(uid)) continue;
      const cos = cosmetics?.[uid] || {};
      const existing = socialProfiles.get(uid);
      const patch = { profileBg: Number(cos.profile_bg) || 0, avatarFrame: normalizeFrame(cos.avatar_frame),
        profileBgSkinId: normalizeHeroSkinId(cos.profile_bg_skin), cardBack: String(cos.card_back || "default") };
      if (existing) Object.assign(existing, patch);
      else socialProfiles.set(uid, { userId: uid, userName: String(v?.name || "Người chơi"), level: 1, ...patch, socket: null });
    }
  } catch (err) { console.error("[Social] Sync private profiles failed:", err.message); }
  finally { socialSyncRunning = false; }
}

function socialProfile(userId, viewerId = "") {
  const profile = socialProfiles.get(userId);
  refreshPresenceFlags(userId);
  const built = buildSocialProfile({
    userId, userName: profile?.userName || userId, nameCode: displayNameCode(userId),
    previousName: Number(profile?.previousNameUntil || 0) > Date.now() ? (profile.previousName || "") : "",
    isAdmin: profile?.isAdmin === true, level: profile?.level || 1
  }, presenceTracker.get(userId), { isFriend: viewerId ? socialFriendSet(viewerId).has(userId) : true });
  return { ...built, profileBg: profile?.profileBg || 0, avatarFrame: profile?.avatarFrame || "default", profileBgSkinId: profile?.profileBgSkinId || "default", cardBack: profile?.cardBack || "default" };
}

// Làn05B tang-toc23: bạn đủ điều kiện mốc ngày 6 = trong danh sách bạn +
// tài khoản tồn tại (có bản ghi thành viên); không xét tuổi tài khoản.
// Chỉ server dựng danh sách này, payload client không chen được.
async function friendEligibilityFor(userId) {
  const friends = (await loadFriends(guildDb, userId).catch(() => ({ friends: [] }))).friends || [];
  return Promise.all(friends.slice(0, 100).map(async (fid) => {
    const fm = await guildDb.get("guild_members", fid).catch(() => null);
    return { id: fid, name: fm?.displayName || fm?.name || fid, eligible: !!fm };
  }));
}
function socialFriendSet(userId) {
  if (!socialFriends.has(userId)) socialFriends.set(userId, new Set());
  return socialFriends.get(userId);
}
async function ensureFriendsLoaded(userId) {
  if (socialFriendsLoaded.has(userId)) return socialFriendSet(userId);
  const saved = await loadFriends(guildDb, userId);
  const set = socialFriendSet(userId);
  for (const f of saved.friends || []) set.add(f); // hợp nhất, không ghi đè RAM
  for (const r of saved.incoming || []) if (!socialRequests.has(r.requestId)) socialRequests.set(r.requestId, r);
  globalThis.__blocked = globalThis.__blocked || new Map();
  const blocked = globalThis.__blocked.get(userId) || new Set();
  for (const b of saved.blocked || []) blocked.add(b);
  globalThis.__blocked.set(userId, blocked);
  socialFriendsLoaded.add(userId);
  return set;
}

function socialSnapshot(userId) {
  // DD66: NPC/unknown khong vao danh sach ban be/loi moi (cam xa hoi gia).
  const friends = filterSocialUids([...socialFriendSet(userId)], "friend_list").map(fid => socialProfile(fid, userId)).filter(Boolean);
  const incoming = Array.from(socialRequests.values())
    .filter((request) => request.toUserId === userId && request.status === "PENDING" && socialGate(actorFromUid(request.fromUserId), "friend_requests", "send_friend_request").allow)
    .map((request) => ({
      requestId: request.requestId,
      fromUserId: request.fromUserId,
      fromUserName: request.fromUserName,
      level: request.fromUserLevel || socialProfiles.get(request.fromUserId)?.level || 1
    }));
  return { friends, incoming };
}

function sendSocialSnapshot(userId) {
  const profile = socialProfiles.get(userId);
  if (profile?.socket?.readyState === WebSocket.OPEN) {
    profile.socket.send(JSON.stringify({ type: "FRIEND_LIST_UPDATE", ...socialSnapshot(userId) }));
  }
}

function sendSocialError(socket, error) {
  socket.send(JSON.stringify({ type: "SOCIAL_ERROR", error }));
}

function sendChatError(socket, channel, error) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "CHAT_ERROR", channel, error, ...(sendChatError.extra || {}) })); sendChatError.extra = null;
}

function copyLobbyChatHistory() {
  return lobbyChatHistoryCache.map((message) => ({ ...message }));
}

function cacheLobbyChatMessage(message) {
  const messageId = String(message?.id || "");
  if (messageId && lobbyChatHistoryCache.some((cached) => String(cached.id || "") === messageId)) return;
  lobbyChatHistoryCache = [...lobbyChatHistoryCache, { ...message }].slice(-LOBBY_CHAT_HISTORY_LIMIT);
}

function mergeLobbyChatHistory(history) {
  const merged = new Map();
  for (const message of [...history, ...lobbyChatHistoryCache]) {
    if (message?.id) merged.set(String(message.id), { ...message });
  }
  lobbyChatHistoryCache = Array.from(merged.values()).slice(-LOBBY_CHAT_HISTORY_LIMIT);
  return copyLobbyChatHistory();
}

function scheduleLobbyChatFlush(delay = LOBBY_CHAT_FLUSH_INTERVAL_MS) {
  if (lobbyChatFlushTimer || !pendingLobbyChatMessages.length) return;
  lobbyChatFlushTimer = setTimeout(() => {
    lobbyChatFlushTimer = null;
    void flushLobbyChatMessages();
  }, delay);
}

async function flushLobbyChatMessages() {
  if (lobbyChatFlushPromise) return lobbyChatFlushPromise;
  if (!pendingLobbyChatMessages.length) return;
  lobbyChatFlushPromise = (async () => {
    while (pendingLobbyChatMessages.length) {
      const batch = pendingLobbyChatMessages.splice(0);
      try {
        await lobbyChatStore.appendMany(batch);
      } catch (error) {
        pendingLobbyChatMessages = [...batch, ...pendingLobbyChatMessages];
        console.error("[Lobby Chat] Batched history save failed:", error.message);
        break;
      }
    }
  })()
    .finally(() => {
      lobbyChatFlushPromise = null;
      if (pendingLobbyChatMessages.length) scheduleLobbyChatFlush();
    });
  return lobbyChatFlushPromise;
}

function queueLobbyChatMessage(message) {
  cacheLobbyChatMessage(message);
  if (!APPWRITE_CHAT_ENABLED) return;
  pendingLobbyChatMessages.push({ ...message });
  if (pendingLobbyChatMessages.length >= LOBBY_CHAT_FLUSH_BATCH_SIZE) void flushLobbyChatMessages();
  else scheduleLobbyChatFlush();
}

async function getLobbyChatHistory() {
  if (!APPWRITE_CHAT_ENABLED) return copyLobbyChatHistory();
  if (lobbyChatHistoryLoaded) return copyLobbyChatHistory();
  if (Date.now() < lobbyChatHistoryRetryAt) return copyLobbyChatHistory();
  if (!lobbyChatHistoryLoadPromise) {
    lobbyChatHistoryLoadPromise = lobbyChatStore.history()
      .then((history) => {
        mergeLobbyChatHistory(history);
        lobbyChatHistoryLoaded = true;
        return copyLobbyChatHistory();
      })
      .catch((error) => {
        // A read-limit or short Appwrite outage must not make the chat panel
        // unusable. New messages continue to update the in-memory snapshot.
        console.error("[Lobby Chat] History read failed; using cached snapshot:", error.message);
        lobbyChatHistoryRetryAt = Date.now() + LOBBY_CHAT_HISTORY_RETRY_MS;
        return copyLobbyChatHistory();
      })
      .finally(() => {
        lobbyChatHistoryLoadPromise = null;
      });
  }
  return lobbyChatHistoryLoadPromise;
}

async function handleChat(socket, payload, currentRoomId, currentSeat) {
  const { action, channel } = payload;
  if (channel !== "lobby" && channel !== "battle") {
    return sendChatError(socket, channel, "Kênh trò chuyện không hợp lệ");
  }
  if (action === "CHAT_UNSUBSCRIBE") {
    if (channel === "lobby") lobbyChatSockets.delete(socket);
    return;
  }

  let room = null;
  let sender;
  let history;
  if (channel === "lobby") {
    const profile = socialProfiles.get(socket.socialUserId);
    if (!profile || profile.socket !== socket) {
      return sendChatError(socket, channel, "Vui lòng đăng nhập để trò chuyện");
    }
    // Thẻ #22: title/titles client khai bị bỏ; danh hiệu chỉ từ sổ server (member/ev).
    if (payload.profileBg !== undefined) profile.profileBg = Number(payload.profileBg);
    if (payload.avatarFrame !== undefined) profile.avatarFrame = normalizeFrame(payload.avatarFrame);
    
    if (payload.level !== undefined) profile.level = Math.max(1, Number(payload.level));
    if (payload.exp !== undefined) profile.exp = Number(payload.exp);
    if (payload.rankIndex !== undefined) profile.rankIndex = Number(payload.rankIndex);
    if (payload.rankStars !== undefined) profile.rankStars = Number(payload.rankStars);
    if (payload.rankAcc !== undefined) profile.rankAcc = Number(payload.rankAcc);
    if (payload.militaryPoints !== undefined) profile.militaryPoints = Number(payload.militaryPoints);
    if (payload.wins !== undefined) profile.wins = Number(payload.wins);
    if (payload.losses !== undefined) profile.losses = Number(payload.losses);
    if (payload.generalsCount !== undefined) profile.generalsCount = Number(payload.generalsCount);

    if (payload.accountJwt) await verifySocketAccount(socket, payload.accountJwt, profile.userId);
    const lobbyIsAdmin = socket.verifiedIsAdmin === true && socket.verifiedAccountId === profile.userId;
    const lobbyTitles = stripFakeAdminTitle(profile.title || "", profile.titles, lobbyIsAdmin);
    sender = {
      isAdmin: lobbyIsAdmin,
      userId: profile.userId,
      userName: profile?.userName||profile.userId,
      previousName: Number(profile?.previousNameUntil || 0) > Date.now() ? (profile.previousName || "") : "",
      nameCode: displayNameCode(profile.userId),
      title: lobbyTitles.title, titles: lobbyTitles.titles,
      profileBg: profile.profileBg || 0,
      avatarFrame: normalizeFrame(profile.avatarFrame),
      profileBgSkinId: profile.profileBgSkinId || "default",
      level: profile?.level || 1,
      exp: profile.exp || 0,
      rankIndex: profile.rankIndex || 0,
      rankStars: profile.rankStars || 0,
      rankAcc: profile.rankAcc || 0,
      militaryPoints: profile.militaryPoints || 0,
      wins: profile.wins || 0,
      losses: profile.losses || 0,
      generalsCount: profile.generalsCount || 1
    };
  } else {
    room = rooms.get(currentRoomId);
    if (!room || room.sockets.get(currentSeat) !== socket || resolveMatchmakingRoomId(payload.roomId) !== currentRoomId) {
      return sendChatError(socket, channel, "Bạn chưa tham gia phòng đấu này");
    }
    // Only expose the player's public name and seat; dynasty roles stay private.
    const player = room.draft?.slots?.find((p) => p.seat === currentSeat)
      || room.state?.players?.find((p) => p.seat === currentSeat);
    const profile = socket.socialUserId ? socialProfiles.get(socket.socialUserId) : null;
    // slot.isAdmin chỉ do máy chủ gắn khi JOIN_DRAFT xác thực JWT; socket
    // verifiedIsAdmin cũng từ JWT. Title/titles payload không xét admin.
    const battleIsAdmin = player?.isAdmin === true || socket.verifiedIsAdmin === true;
    const battleTitles = stripFakeAdminTitle(
      player?.title || profile?.title || "",
      profile?.titles || [],
      battleIsAdmin);
    sender = {
      isAdmin: battleIsAdmin,
      seat: currentSeat,
      userId: player?.userId || profile?.userId || socket.socialUserId || payload.userId || "",
      userName: socialUserName(player?.userName || profile?.userName || `Người chơi ${currentSeat}`, battleIsAdmin),
      previousName: player?.previousName || profile?.previousName || "",
      nameCode: displayNameCode(profile?.userId || socket.socialUserId || ""),
      title: battleTitles.title, titles: battleTitles.titles,
      profileBg: payload.profileBg !== undefined ? Number(payload.profileBg) : (player?.profileBg || profile?.profileBg || 0),
      avatarFrame: normalizeFrame(payload.avatarFrame ?? profile?.avatarFrame),
      profileBgSkinId: profile?.profileBgSkinId || "default",
      level: payload.level !== undefined ? Number(payload.level) : (player?.level || profile?.level || 1),
      exp: payload.exp !== undefined ? Number(payload.exp) : (player?.exp || profile?.exp || 0),
      rankIndex: payload.rankIndex !== undefined ? Number(payload.rankIndex) : (player?.rankIndex || profile?.rankIndex || 0),
      rankStars: payload.rankStars !== undefined ? Number(payload.rankStars) : (player?.rankStars || profile?.rankStars || 0),
      rankAcc: payload.rankAcc !== undefined ? Number(payload.rankAcc) : (player?.rankAcc || profile?.rankAcc || 0),
      militaryPoints: payload.militaryPoints !== undefined ? Number(payload.militaryPoints) : (player?.militaryPoints || profile?.militaryPoints || 0),
      wins: payload.wins !== undefined ? Number(payload.wins) : (player?.wins || profile?.wins || 0),
      losses: payload.losses !== undefined ? Number(payload.losses) : (player?.losses || profile?.losses || 0),
      generalsCount: payload.generalsCount !== undefined ? Number(payload.generalsCount) : (player?.generalsCount || profile?.generalsCount || 1)
    };
    history = room.chatMessages ||= [];
  }

  // Cổng tài khoản/pháp lý cho chat sảnh + chat trận + thoại nhanh.
  { const gateId = socket.verifiedAccountId || room?.draft?.slots?.find((x)=>x.seat===currentSeat)?.accountId || (channel==="lobby" ? sender.userId : "");
    if (gateId) { const _g = await accountGate({$id:String(gateId), authIssuedAt: socket.verifiedAccountId===String(gateId) ? socket.verifiedAuthIssuedAt : undefined}, "chat"); if (_g) return sendChatError(socket, channel, _g.error || "Tài khoản bị khóa."); } }
  // Restart: nap danh sach chan ben tu guild_members truoc khi loc lich su.
  if ((action === "CHAT_SUBSCRIBE" || action === "CHAT_BLOCK" || action === "CHAT_UNBLOCK") && guildDb) {
    globalThis.__chatState = globalThis.__chatState || { last: new Map(), streakUser: "", streak: 0, blocks: new Map(), reports: [] };
    const meId = String(sender.userId || socket.socialUserId || "");
    if (meId && !globalThis.__chatState.blocks.has(meId)) {
      try { const m0 = await guildDb.get("guild_members", meId);
        globalThis.__chatState.blocks.set(meId, new Set(Array.isArray(m0?.chatBlocks) ? m0.chatBlocks.map(String) : [])); } catch {}
    }
  }
  // Nạp hợp nhất chặn bền sau restart
  if (guildDb && sender.userId) { try { const m0 = await guildDb.get("guild_members", String(sender.userId));
    globalThis.__chatState = globalThis.__chatState || { last: new Map(), streakUser: "", streak: 0, blocks: new Map(), reports: [] };
    const cs0 = globalThis.__chatState; if (!cs0.blocks.has(String(sender.userId))) cs0.blocks.set(String(sender.userId), new Set());
    for (const b of (m0?.chatBlocks||[])) cs0.blocks.get(String(sender.userId)).add(String(b));
    if (channel === "lobby") { const sp = serverChatProfile(m0, sender.isAdmin === true); sender.level = sp.level; sender.exp = sp.exp; sender.rankIndex = sp.rankIndex;
      let evTitles = []; try { const ev = await guildDb.get("guilds", "ev_phong_vuong_v1"); evTitles = filterServerTitles(ev?.titles?.[String(sender.userId)] || [], sender.isAdmin === true); } catch {}
      sender.titles = [...new Set([...sp.titles, ...evTitles])].slice(0,64); sender.title = sender.titles[0] || ""; }
    if (m0?.chatMuteUntil > Date.now() && action === "CHAT_SEND") return sendChatError(socket, channel, "Bạn đang bị tạm khóa chat");
  } catch { if (action === "CHAT_SEND") return sendChatError(socket, channel, "Máy chủ đang bận, vui lòng thử lại"); } }
  if (channel === "lobby" && !guildDb) { sender.level = sender.level || 1; }
  if (action === "CHAT_BLOCK" || action === "CHAT_UNBLOCK" || action === "CHAT_REPORT") {
    globalThis.__chatState = globalThis.__chatState || { last: new Map(), streakUser: "", streak: 0, blocks: new Map(), reports: [] };
    const cs = globalThis.__chatState, me = String(sender.userId || socket.socialUserId || "");
    cs.actionRate = cs.actionRate || new Map(); const _now=Date.now(); const _hits=(cs.actionRate.get(me)||[]).filter(t=>_now-t<60000);
    if (_hits.length>=10) return sendChatError(socket, channel, "Thao tác quá nhanh, vui lòng thử lại sau");
    _hits.push(_now); cs.actionRate.set(me,_hits);
    if (action === "CHAT_BLOCK") { if (!cs.blocks.has(me)) cs.blocks.set(me, new Set()); cs.blocks.get(me).add(String(payload.targetUserId || "")); }
    else if (action === "CHAT_REPORT") { const mid = String(payload.messageId || ""); const dup = cs.reports.some(r => r.by === me && r.messageId === mid && mid);
      const chatReportReason = ["Xúc phạm","Spam","Gian lận","Tên/avatar chưa phù hợp","Khác"].includes(String(payload.reason||"")) ? String(payload.reason) : "Khác";
      if (!dup) { cs.reports.push({ by: me, target: String(payload.targetUserId || ""), messageId: mid, reason: chatReportReason, roomId: String(payload.roomId || ""), at: Date.now() });
        if (cs.reports.length > 500) cs.reports.splice(0, cs.reports.length - 500); } }
    if (guildDb && me) { try { await guildDb.transaction(async tx => {
      const m = await tx.get("guild_members", me) || {}; m.chatBlocks = [...(cs.blocks.get(me)||[])];
      if (action === "CHAT_UNBLOCK") { cs.blocks.get(me)?.delete(String(payload.targetUserId||"")); m.chatBlocks=[...(cs.blocks.get(me)||[])]; }
      await tx.put("guild_members", me, m);
      if (action === "CHAT_REPORT" && payload.targetUserId && payload.messageId && ((history||[]).some(m=>String(m.id)===String(payload.messageId)&&String(m.userId)===String(payload.targetUserId)) || lobbyChatHistoryCache.some(m=>String(m.id)===String(payload.messageId)&&String(m.userId)===String(payload.targetUserId)))) { const t = await tx.get("guild_members", String(payload.targetUserId)) || {};
        t.chatReporters = [...(t.chatReporters||[]).filter(r=>typeof r==="object"&&Date.now()-r.at<7*86400000&&r.by!==me), {by:me,at:Date.now(),w:reportWeight(m)}];
        if (!(t.chatMuteUntil > Date.now()) && t.chatReporters.reduce((a,r)=>a+(Number(r.w)||0.25),0) >= 3 + (t.chatMuteCount || 0) * 3) { if (!t.chatMuteFirstAt || Date.now()-t.chatMuteFirstAt>7*86400000) t.chatMuteFirstAt = Date.now(); t.chatMuteUntil = cappedMuteUntil(Date.now(), t.chatMuteCount || 0, t.chatMuteFirstAt); t.chatMuteCount = (t.chatMuteCount || 0) + 1; t.chatReporters = []; }
        await tx.put("guild_members", String(payload.targetUserId), t); }
    }); } catch {} }
    return socket.send(JSON.stringify({ type: action === "CHAT_BLOCK" ? "CHAT_BLOCKED" : action === "CHAT_UNBLOCK" ? "CHAT_UNBLOCKED" : "CHAT_REPORTED", targetUserId: payload.targetUserId || "", messageId: String(payload.messageId || "") }));
  }
  if (action === "CHAT_SUBSCRIBE") {
    if (channel === "lobby") {
      // Give a reconnecting client a durable boundary without writing every
      // individual message as it arrives. Failures stay queued for retry.
      await flushLobbyChatMessages();
      history = await getLobbyChatHistory();
      if (socket.readyState !== WebSocket.OPEN) return;
      lobbyChatSockets.add(socket);
    }
    socket.send(JSON.stringify({ type: "CHAT_HISTORY", channel, roomId: room ? currentRoomId : "", messages: history.filter(m2 => !(globalThis.__chatState?.blocks?.get(String(socket.socialUserId || ""))?.has(String(m2.userId || "")))),
      historyLimit: channel === "lobby" ? LOBBY_CHAT_HISTORY_LIMIT : CHAT_HISTORY_LIMIT }));
    return;
  }
  const now = Date.now();
  let text;
  let quickPhrase = null;
  if (payload.kind === "quick_phrase") {
    if (channel !== "battle") {
      return sendChatError(socket, channel, "Thoại nhanh chỉ dùng trong trận");
    }
    const phraseId = Number(payload.phraseId);
    const voiceId = String(payload.voiceId || "");
    if (!Number.isInteger(phraseId) || !QUICK_PHRASES[phraseId]) {
      return sendChatError(socket, channel, "Câu thoại không hợp lệ");
    }
    if (!QUICK_VOICES.has(voiceId)) {
      return sendChatError(socket, channel, "Giọng thoại không hợp lệ");
    }
    const qpPlayer = room?.state?.players?.find(p => p.seat === currentSeat); const _qpAcct=room?.draft?.slots?.find(x=>x.seat===currentSeat)?.accountId; if(!_qpAcct || (socket.verifiedAccountId && socket.verifiedAccountId!==_qpAcct)) return sendChatError(socket, channel, "Danh tính ghế không khớp"); if (!guildDb || !_qpAcct || !room?.state?.matchId) return sendChatError(socket, channel, "Máy chủ đang bận, vui lòng thử lại"); try { const _qm = await guildDb.get("guild_members", _qpAcct); if (_qm?.chatMuteUntil > now) return sendChatError(socket, channel, "Bạn đang bị tạm khóa chat"); } catch { return sendChatError(socket, channel, "Máy chủ đang bận, vui lòng thử lại"); }
    if (qpPlayer && (qpPlayer.isAlive === false || qpPlayer.abandoned)) return sendChatError(socket, channel, "Người đã chết hoặc bỏ trận không thoại nhanh được");
    const qpKey = String(currentRoomId || "") + ":" + String(room?.state?.matchId || "") + ":" + String(currentSeat);
    globalThis.__quickPhraseState = globalThis.__quickPhraseState || new Map();
    const qp = globalThis.__quickPhraseState.get(qpKey) || { times: [], history: [] };
    if (qp.lastAt !== undefined && now - qp.lastAt < QUICK_PHRASE_COOLDOWN_MS) {
      return sendChatError(socket, channel, "Vui lòng chờ trước khi thoại tiếp");
    }
    if (qp.history.slice(-3).some(h => h.id === phraseId && now - h.at < QUICK_PHRASE_REPEAT_MS)) {
      return sendChatError(socket, channel, "Đừng lặp lại cùng một câu quá nhanh");
    }
    const burst = (qp.times || []).filter((t) => now - t < QUICK_PHRASE_BURST_WINDOW_MS);
    if (burst.length >= QUICK_PHRASE_BURST_LIMIT) {
      return sendChatError(socket, channel, "Thoại quá nhiều, hãy chờ một chút");
    }
    burst.push(now);
    qp.times = burst; qp.lastAt = now; qp.history = [...qp.history, { id: phraseId, at: now }].slice(-10);
    globalThis.__quickPhraseState.set(qpKey, qp);
    { const _cur=globalThis.__quickPhraseState.get(qpKey); globalThis.__quickPhraseState.delete(qpKey); globalThis.__quickPhraseState.set(qpKey,_cur); while (globalThis.__quickPhraseState.size > 10000) globalThis.__quickPhraseState.delete(globalThis.__quickPhraseState.keys().next().value); }
    text = QUICK_PHRASES[phraseId];
    quickPhrase = { kind: "quick_phrase", phraseId, voiceId };
  } else {
    if (payload.kind !== undefined && payload.kind !== "text") {
      return sendChatError(socket, channel, "Loại tin nhắn không hợp lệ");
    }
    if (typeof payload.text !== "string") {
      return sendChatError(socket, channel, "Vui lòng nhập tin nhắn");
    }
    text = payload.text.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(/\s+/g, " ").trim();
    if (!text) return sendChatError(socket, channel, "Vui lòng nhập tin nhắn");
    const chatLimit = sender.isAdmin ? CHAT_MAX_LENGTH : CHAT_MAX_LENGTH_NON_ADMIN;
    if (Array.from(text).length > chatLimit) {
      return sendChatError(socket, channel, `Tin nhắn tối đa ${chatLimit} ký tự`);
    }
    if (channel === "lobby") {
      const acct = String(sender.userId || socket.socialUserId || "");
      globalThis.__chatState = globalThis.__chatState || { last: new Map(), streakUser: "", streak: 0, blocks: new Map(), reports: [] };
      const cs = globalThis.__chatState;
      if (now - (cs.streakAt || 0) > STREAK_WINDOW_MS) { cs.streak = 0; cs.streakUser = ""; }
      if (cs.streakUser === acct && cs.streak >= 5)
        return sendChatError(socket, channel, "Bạn đã gửi 5 tin liên tiếp, hãy chờ người khác lên tiếng");
      const cooldownMs = lobbyCooldownMs(sender.level, activeChatterCount(cs.last, now), sender.isAdmin);
      const last = cs.last.get(acct) || 0;
      if (acct && now - last < cooldownMs) {
        const remain = Math.ceil((cooldownMs - (now - last)) / 1000);
        sendChatError.extra = { cooldownSec: remain, retryAfterSec: remain };
        return sendChatError(socket, channel, `Chat đang hồi, chờ ${remain} giây nữa`);
      }
      if (acct) cs.last.set(acct, now);
      if (cs.streakUser === acct) cs.streak++; else { cs.streakUser = acct; cs.streak = 1; } cs.streakAt = now;
    } else {
      globalThis.__chatState = globalThis.__chatState || { last: new Map(), streakUser: "", streak: 0, blocks: new Map(), reports: [] };
      const cs = globalThis.__chatState, acct = String(sender.userId || socket.socialUserId || "");
      if (!guildDb || !acct) return sendChatError(socket, channel, "Máy chủ đang bận, vui lòng thử lại"); { try { const m = await guildDb.get("guild_members", acct); if (m?.chatMuteUntil > now) return sendChatError(socket, channel, "Bạn đang bị tạm khóa chat"); } catch { return sendChatError(socket, channel, "Máy chủ đang bận, vui lòng thử lại"); } }
      const last = cs.last.get("battle:"+acct) || 0;
      if (acct && now - last < 3000) return sendChatError(socket, channel, "Vui lòng chờ 3 giây trước khi gửi tiếp");
      if (acct) cs.last.set("battle:"+acct, now);
    }
  }
  const { isAdmin: _senderIsAdmin, ...publicSender } = sender;
  const message = {
    id: `${instanceId}_chat_${nextChatMessageId++}`, channel,
    roomId: room ? currentRoomId : "", ...publicSender, text, timestamp: now,
    ...(quickPhrase || {}),
  };
  if (channel === "lobby") {
    // Realtime delivery is independent from durable storage. Appwrite writes
    // are flushed in batches to reduce both write and prune traffic.
    queueLobbyChatMessage(message);
  } else {
    history.push(message);
    if (history.length > CHAT_HISTORY_LIMIT) history.shift();
  }
  if (!quickPhrase) socket.lastChatSentAt = now;
  const packet = JSON.stringify({ type: "CHAT_MESSAGE", ...message });
  const recipients = room ? room.sockets.values() : new Set([...lobbyChatSockets, socket]);
  const cs2 = globalThis.__chatState;
  for (const recipient of recipients) {
    const rid = String(recipient.socialUserId || "");
    if (guildDb && rid && !cs2?.blocks?.has(rid)) { try { const rm = await guildDb.get("guild_members", rid);
      globalThis.__chatState = globalThis.__chatState || { last:new Map(), streakUser:"", streak:0, blocks:new Map(), reports:[] };
      globalThis.__chatState.blocks.set(rid, new Set((rm?.chatBlocks||[]).map(String))); } catch {} }
    if (cs2?.blocks?.get(rid)?.has(String(sender.userId || ""))) continue; // Chặn lọc broadcast
    if (recipient.readyState === WebSocket.OPEN) recipient.send(packet);
  }
}

function validateClientPayload(payload, rawBytes) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "Gói tin không hợp lệ";
  if (rawBytes > MAX_WS_MESSAGE_BYTES) return "Gói tin vượt giới hạn cho phép";
  if (typeof payload.action !== "string" || !ALLOWED_WS_ACTIONS.has(payload.action)) return "Hành động không hợp lệ";
  if (payload.roomId !== undefined && (typeof payload.roomId !== "string" || payload.roomId.length > 128)) return "Mã phòng không hợp lệ";
  for (const key of ["cardId", "targetCardId", "skillId", "heroName", "userId", "userName", "targetUserId", "query", "requestId", "fromUserId", "fromUserName", "title", "code", "modeId", "newMatchRoomId", "kind", "voiceId", "reason"]) {
    if (payload[key] !== undefined && (typeof payload[key] !== "string" || payload[key].length > 256)) return `${key} không hợp lệ`;
  }
  for (const key of ["seat", "targetSeat", "targetSeat2", "expectedVersion", "level", "profileBg", "rankIndex", "rankStars", "rankAcc", "militaryPoints", "wins", "losses", "generalsCount", "exp", "slotNumber", "rankPoints"]) {
    if (payload[key] !== undefined && (!Number.isInteger(Number(payload[key])) || Number(payload[key]) < 0)) return `${key} không hợp lệ`;
  }
  if (payload.cardIds !== undefined && (!Array.isArray(payload.cardIds) || payload.cardIds.length > 20 || payload.cardIds.some((id) => typeof id !== "string" || id.length > 256))) return "Danh sách lá bài không hợp lệ";
  if (payload.targetSeats !== undefined && (!Array.isArray(payload.targetSeats) || payload.targetSeats.length > 8)) return "Danh sách mục tiêu không hợp lệ";
  if (payload.players !== undefined && (!Array.isArray(payload.players) || payload.players.length > 8)) return "Danh sách người chơi không hợp lệ";
  return null;
}

const HERO_NAME_MAP = {
  1: "Cao Lỗ",
  2: "Đào Hãn",
  3: "Thi Sách",
  4: "Lê Chân",
  5: "Thánh Thiên",
  6: "Vũ Thị Thục",
  7: "Nàng Nội",
  8: "Triệu Quốc Đạt",
  9: "Triệu Thị Trinh",
  10: "Lý Bí",
  11: "Triệu Túc",
  12: "Tinh Thiều",
  13: "Phạm Tu",
  14: "Triệu Quang Phục",
  15: "Phùng Hưng",
  16: "Phùng Hải",
  17: "Mai Thúc Loan",
  18: "Khúc Thừa Dụ",
  19: "Khúc Hạo",
  20: "Dương Đình Nghệ",
  21: "Kiều Công Tiễn",
  22: "Ngô Quyền",
  23: "Dương Tam Kha",
  24: "Ngô Xương Ngập",
  25: "Ngô Xương Văn",
  26: "Đỗ Cảnh Thạc",
  27: "Kiều Thuận",
  28: "Nguyễn Siêu",
  29: "Lã Đường",
  30: "Đinh Bộ Lĩnh",
  31: "Đinh Liễn",
  32: "Đinh Điền",
  33: "Nguyễn Bặc",
  34: "Phạm Hạp",
  35: "Lê Hoàn",
  36: "Dương Vân Nga",
  37: "Lê Long Đĩnh",
  38: "Đào Cam Mộc",
  39: "Lý Công Uẩn",
  40: "Lý Phật Mã",
  41: "Lý Nhật Tôn",
  42: "Lý Đạo Thành",
  43: "Ỷ Lan",
  44: "Tông Đản",
  45: "Thân Cảnh Phúc",
  46: "Tô Hiến Thành",
  47: "Lý Thường Kiệt",
  48: "Trần Cảnh",
  49: "Trần Thủ Độ",
  50: "Trần Liễu",
  51: "Trần Hoảng",
  52: "Trần Khâm",
  53: "Trần Quốc Tuấn",
  54: "Trần Quang Khải",
  55: "Trần Nhật Duật",
  56: "Trần Quốc Toản",
  57: "Trần Bình Trọng",
  58: "Trần Khánh Dư",
  59: "Phạm Ngũ Lão",
  60: "Yết Kiêu",
  61: "Dã Tượng",
  62: "Đỗ Khắc Chung",
  63: "Hà Đặc",
  64: "Hà Chương",
  65: "Nguyễn Khoái",
  66: "Trần Thì Kiến",
  67: "Chu Văn An",
  68: "Trương Hán Siêu",
  69: "Mạc Đĩnh Chi",
  70: "Đoàn Nhữ Hài",
  71: "Trần Nghệ Tông",
  72: "Trần Duệ Tông",
  73: "Trần Khát Chân",
  74: "Đỗ Tử Bình",
  75: "Nguyễn Sư Tề",
  76: "Hồ Quý Ly",
  77: "Hồ Hán Thương",
  78: "Hồ Nguyên Trừng",
  79: "Trần Ngỗi",
  80: "Trần Quý Khoáng",
  81: "Đặng Dung",
  82: "Đặng Tất",
  83: "Nguyễn Cảnh Chân",
  84: "Nguyễn Cảnh Dị",
  85: "Nguyễn Biểu",
  86: "Lê Lợi",
  87: "Nguyễn Trãi",
  88: "Trần Nguyên Hãn",
  89: "Lê Khôi",
  90: "Nguyễn Xí",
  91: "Đinh Liệt",
  92: "Lưu Nhân Chú",
  93: "Phạm Vấn",
  94: "Lê Sát",
  95: "Lý Triện",
  96: "Đỗ Bí",
  97: "Trịnh Khả",
  98: "Nguyễn Chích",
  99: "Lê Văn An",
  100: "Bùi Quốc Hưng",
};

function getHeroName(heroId) {
  const numericId = Number(heroId);
  if (HERO_NAME_MAP[numericId]) return HERO_NAME_MAP[numericId];
  const heroKey = `HERO_${numericId}`;
  if (HEROES?.[heroKey]?.name && HEROES[heroKey].name !== heroKey) {
    return HEROES[heroKey].name;
  }
  return `Chiến Tướng #${heroId}`;
}

console.log("🎮 [Deno Server] Đại Việt Chiến 2v2 Unified Game Server (100% In-Memory) is running!");

// DD226-PREWARM: Render Free ngủ sau ~15 phút vắng; KHÔNG tự ping giữ ấm
// né Free và không pinger ngoài. Người đầu tiên chịu cold start, client
// prewarm GET /healthz khi mở app để giấu một phần thời gian chờ (DD34).

function hasAnyOpenSocket() {
  return [...lobbyChatSockets].some((socket) => socket.readyState === WebSocket.OPEN)
    || [...socialProfiles.values()].some((profile) => profile.socket?.readyState === WebSocket.OPEN)
    || [...rooms.values()].some((room) => [...(room.sockets?.values?.() || [])].some((socket) => socket?.readyState === WebSocket.OPEN));
}

// DD226-PREWARM: đã gỡ interval tự ping giữ ấm 9 phút. App ở nền /
// không ai mở thì server không gọi gì; chỉ request của người thật mới
// đánh thức máy.

// Flush buffered lobby chat cleanly before container shutdown on Linux/Render.
if (typeof Deno !== "undefined" && typeof Deno.addSignalListener === "function" && Deno.build?.os !== "windows") {
  for (const sig of ["SIGTERM", "SIGINT"]) {
    try {
      Deno.addSignalListener(sig, async () => {
        if (lobbyChatFlushTimer) {
          clearTimeout(lobbyChatFlushTimer);
          lobbyChatFlushTimer = null;
        }
        try {
          await Promise.all([flushLobbyChatMessages(), campaignRuntime?.flush(), battleStore.flush()]);
        } catch (_err) {
          // Best-effort flush before process exit.
        }
        Deno.exit(0);
      });
    } catch (_err) {
      // Ignore unsupported signal listeners in constrained sandboxes.
    }
  }
}

// Social profiles sync lazily on FRIEND_SEARCH / FRIEND_REQUEST instead of
// scanning all LEADERBOARD_PLAYER docs on every Render cold boot.

function ensureLocalRoom(roomId, players = null, forceReinit = false, modeId = "2v2") {
  let room = rooms.get(roomId);
  if (!room) {
    if (!Array.isArray(players) || players.length === 0) return null;
    const initialState = initGame(roomId, players, modeId);
    room = {
      roomId,
      state: initialState,
      sockets: new Map(),
      lastActivity: Date.now(),
      nextTickAt: Date.now(),
    };
    rooms.set(roomId, room);
    scheduleBattleSave(room, roomId);
  } else if (forceReinit && Array.isArray(players) && !room.draft && room.state?.status !== "FINISHED") {
    room.state = initGame(roomId, players, modeId);
    room.lastActivity = Date.now();
    scheduleBattleSave(room, roomId);
  }
  return room;
}

function updateLocalRoom(roomId, state) {
  const room = rooms.get(roomId);
  if (!room) return null;
  room.state = state;
  room.lastActivity = Date.now();
  return room;
}

function applyActionToState(state, seat, payload) {
  if (!hasSeat(state, seat)) return { error: "Ghế không thuộc phòng đấu" };

  if (payload.action === "IM_BACK") {
    const p = state.players?.find(x => x.seat === seat);
    if (p) { if (p.afkTakeover || (Number(p.afkStreak)||0) >= 2) { p.afkTakeoverEver = true; p.takeoverEver = true; } p.afkStreak = 0; if (p.afkTakeover) { p.isAiTakeover = false; p.afkTakeover = false; } }
    return { success: true, changed: true };
  }
  if (!["AI_STEP","AI_REACTION","SERVER_TICK"].includes(payload.action)) {
    const p = state.players?.find(x => x.seat === seat);
    if (p && !p.afkTakeover) p.afkStreak = 0; // hành động thật reset AFK
  }
  if (payload.action === "FAST_FORWARD_MATCH") {
    return fastForwardMatchForDeadPlayer(state, seat, payload.connectedSeats);
  }
  if (payload.action === "USE_SKILL") {
    return handleUseSkill(state, seat, payload.skillId, payload.targetSeat, payload.cardId, payload);
  }
  if (payload.action === "TOGGLE_SKILL") {
    return handleToggleSkill(state, seat, payload.skillId);
  }
  if (payload.action === "PLAY_CARD") {
    return handlePlayCard(state, seat, payload.cardId, payload.targetSeat, payload);
  }
  if (payload.action === "RESPOND_ACTION") {
    return handleRespondAction(
      state,
      seat,
      payload.accepted,
      payload.cardId,
      payload.targetCardId,
      payload.cardIds,
      payload.targetSeat,
      payload,
    );
  }
  if (payload.action === "END_TURN") {
    return handleEndTurn(state, seat);
  }
  if (payload.action === "DISCARD_CARDS") {
    return handleDiscardCards(state, seat, payload.cardIds);
  }
  if (payload.action === "AI_STEP" || payload.action === "AI_REACTION") {
    return { error: "Chỉ máy chủ mới có quyền điều khiển AI" };
  }
  return { error: "Hành động không hợp lệ" };
}

function mutateSharedState(roomId, seat, payload) {
  const room = rooms.get(roomId);
  if (!room || !room.state) return { error: "Phòng đấu chưa được khởi tạo", state: null };

  const state = room.state;
  const versionError = checkVersion(state, payload.expectedVersion);
  if (versionError) {
    return { error: versionError.error, code: versionError.code, conflict: true, state };
  }

  const previousVersion = state.version;
  let tickRes = null;
  let result = null;

  let timerOnly = false;
  if (payload.action === "SERVER_TICK") {
    const before = { version: state.version, phase: state.phase, turnSeat: state.turnSeat,
      waiting: state.waitingTargetSeat, history: state.actionHistory?.length || 0,
      status: state.status };
    expirePrompts(state); // CT0010 cum07: quét prompt hết hạn -> skip/timeout 1 lần
    tickRes = tickGameState(state, payload.connectedSeats);
    timerOnly = !!tickRes.important && state.version === before.version
      && state.phase === before.phase && state.turnSeat === before.turnSeat
      && state.waitingTargetSeat === before.waiting && state.status === before.status
      && (state.actionHistory?.length || 0) === before.history;
    result = { success: true, changed: tickRes.changed };
  } else {
    result = applyActionToState(state, seat, payload);
    if (result && !result.error && state) {
      state.timerStartAt = Date.now();
    }
  }

  if (result?.error) return { error: result.error, state };
  if (result?.changed === false) return { state, result, committed: false };

  const isImportant = payload.action !== "SERVER_TICK" || (tickRes && tickRes.important);
  if (isImportant && !timerOnly) {
    ensureMutationVersion(state, previousVersion);
  }

  room.lastActivity = Date.now();
  return {
    state,
    result,
    important: isImportant, timerOnly,
    committed: true,
  };
}

function broadcastStateUpdate(room, action = "STATE_UPDATE", options = {}) {
  if (!room?.state) return;
  scheduleBattleSave(room);
  settleGuildRoom(room);
  broadcastRoom(room, {
    type: "STATE_UPDATE",
    state: room.state,
    delta: room.state.lastDelta || null,
    version: room.state.version,
    action,
  }, options);
}

const DISCONNECT_TAKEOVER_MS = 120000;
function tickSharedRoom(roomId, room) {
  if (room.state?.status === "PLAYING") {
    let takeoverChanged = false;
    for (const p of room.state.players || []) {
      if (!p.isAI && p.isDisconnected && !p.isAiTakeover && !p.abandoned
        && p.disconnectedAt && Date.now() - p.disconnectedAt > DISCONNECT_TAKEOVER_MS) {
        p.isAiTakeover = true; p.abandoned = true; // kill app quá ân hạn 120s tính bỏ trận
        markTakeover(p);
        takeoverChanged = true;
        recordAction(room.state, {
          type: "PLAYER_AI_TAKEOVER",
          casterSeat: p.seat,
          description: `🤖 <b>${p.generalName}</b> (Ghế ${p.seat}) mất kết nối quá lâu, AI tạm đánh thay. Kết nối lại sẽ lấy lại quyền điều khiển.`,
        });
      }
    }
    if (takeoverChanged) {
      room.lastActivity = Date.now();
      broadcastStateUpdate(room, "PLAYER_AI_TAKEOVER");
    }
    // Pause while a disconnected human may still reconnect (grace window);
    // once AI has taken over, the battle proceeds and reconnect returns control.
    if (room.state.players?.some(p => !p.isAI && p.isDisconnected && !p.isAiTakeover && !p.abandoned)) {
      room.state.timerStartAt = Date.now();
      return;
    }
  }
  const connectedSeats = Array.from(room.sockets.entries())
    .filter(([seat, ws]) => ws && ws.readyState === WebSocket.OPEN)
    .map(([seat]) => Number(seat));

  const result = mutateSharedState(roomId, undefined, {
    action: "SERVER_TICK",
    connectedSeats,
  });
  if (result.committed) {
    updateLocalRoom(roomId, result.state);
    if (result.timerOnly) {
      broadcastTimer(room);
    } else if (result.important) {
      broadcastStateUpdate(room, "SERVER_TICK");
      clusterBroadcast({
        type: "GAME_STATE_SYNC",
        roomId,
        state: result.state,
        action: "SERVER_TICK",
      });
    }
  }
}

function sanitizeDraftMessageForClient(message, seat, modeId) {
  // A fully locked snapshot can recover clients that missed DRAFT_COMPLETED.
  const completed = message.type === "DRAFT_COMPLETED" || (
    Array.isArray(message.slots) && message.slots.length > 0 &&
    message.slots.every((slot) => slot.isLocked && Number(slot.heroId) > 0)
  );
  const dynasty = String(modeId || "").startsWith("dynasty_");
  const slots = (message.slots || []).map((slot) => {
    const { role, heroId, heroName, hoverHeroId, hoverHeroName,
      candidateHeroIds, availableHeroIds, serverOwnedHeroIds, serverOwnedSkins, abandonPenaltyKey, heroLevels, heroLevel, equippedSkins, skinId, masteryByHero, masteryTier, frameId, maxHp, startingHp, hp, accountId, accountUserId, bossPoints, pveRelics, bossId, ...publicSlot } = slot;
    const own = Number(slot.seat) === Number(seat);
    const publicKing = dynasty && role === "KING" && slot.isLocked;
    const revealHero = completed || own || publicKing || (modeId === "boss_coop" && slot.seat === 4) || (modeId === "guild_boss_solo" && slot.seat === 2);
    return {
      ...publicSlot,
      role: own || role === "KING" ? role || "" : undefined,
      heroId: revealHero ? heroId || 0 : 0,
      heroName: revealHero ? heroName || "" : "",
      heroLevel: revealHero ? normalizeHeroLevel(heroLevel) : undefined,
      ...(revealHero ? masteryDisplay(slot) : {}),
      skinId: revealHero ? normalizeHeroSkinId(skinId) : undefined,
      maxHp: revealHero ? maxHp : undefined,
      startingHp: revealHero ? startingHp : undefined,
      hp: revealHero ? hp : undefined,
      hoverHeroId: own ? hoverHeroId || 0 : 0,
      hoverHeroName: own ? hoverHeroName || "" : "",
      candidateHeroIds: own ? candidateIdsForSlot(slot, modeId) : [],
    };
  });
  const safe = { ...message, slots };
  if (Array.isArray(message.selectedHeroIds)) {
    if (!completed) {
      const allowed = new Set(slots.map((s) => s.heroId).filter((id) => id > 0));
      safe.selectedHeroIds = message.selectedHeroIds.filter((id) => allowed.has(id));
    } else {
      safe.selectedHeroIds = message.selectedHeroIds.slice();
    }
  }
  if (Array.isArray(message.battlePlayers)) {
    // Rejoining after draft can supply live players here. Publish only handoff fields.
    safe.battlePlayers = message.battlePlayers.map((player) => ({
      seat: player.seat, userId: player.userId, userName: player.userName,
      heroId: player.heroId, heroLevel: player.heroLevel, skinId: player.skinId, ...masteryDisplay(player),
      generalName: player.generalName, maxHp: player.maxHp, startingHp: player.startingHp, hp: player.hp,
      isAlly: dynasty ? null : player.isAlly, isAI: player.isAI,
      actor_kind: player.actor_kind || (player.isAI ? "npc" : "human"),
      npc_id: player.npc_id || null, badge: player.badge || null,
      chuc_vai: player.chuc_vai || null, lai_lich: player.lai_lich || null,
      disclaimer: player.disclaimer || null, social: player.isAI ? null : undefined,
      role: Number(player.seat) === Number(seat) || player.role === "KING" ? player.role || "" : undefined,
    }));
  }
  return safe;
}

async function gzipBase64(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
  return btoa(bin);
}
// Đồng hồ tách khỏi state: client khai CLIENT_CAPS{timer:true} nhận gói ~60B;
// client cũ vẫn nhận full state như trước (tương thích ngược).
function broadcastTimer(room) {
  const timer = { type: "TIMER", turnTimer: room.state.turnTimer || 0,
    waitingTimer: room.state.waitingTimer || 0, version: room.state.version, serverTime: Date.now() };
  let legacy = false;
  for (const ws of room.sockets.values()) if (ws.readyState === WebSocket.OPEN && !ws.capsTimer) legacy = true;
  if (legacy) broadcastStateUpdate(room, "SERVER_TICK", { skipCapsTimer: true });
  const timerText = JSON.stringify(timer);
  for (const ws of room.sockets.values())
    if (ws.readyState === WebSocket.OPEN && ws.capsTimer) { try { ws.send(timerText); meterEgress(ws, "TIMER", timerText); } catch {} }
}
function broadcastRoom(room, messageObj, options = {}) {
  if (messageObj.type === "DRAFT_STATE_UPDATE" || messageObj.type === "DRAFT_COMPLETED") scheduleBattleSave(room);
  for (const [seat, ws] of room.sockets.entries()) {
    if (options.skipCapsTimer && ws.capsTimer) continue; // ghế mới chỉ TIMER 87B/s
    if (ws.readyState === WebSocket.OPEN) {
      try {
        if ((messageObj.type === "STATE_UPDATE" || messageObj.type === "STATE_SNAPSHOT") && messageObj.state) {
          const sanitizedState = sanitizeGameStateForClient(room.state, seat);
          const personalized = {
            ...messageObj,
            state: sanitizedState,
          };
          if (egressWiring.trySendState(ws, seat, room.roomId ?? room.state?.roomId, sanitizedState, personalized)) {
            // DD25/DD36 da gui (chi khi bat nac + client khai caps)
          } else if (ws.capsGzip) {
            const text = JSON.stringify(personalized);
            gzipBase64(text).then(gz => { if (ws.readyState === WebSocket.OPEN) {
              const out = JSON.stringify({ type: "STATE_UPDATE_GZ", version: messageObj.version, action: messageObj.action, gz });
              ws.send(out); meterEgress(ws, "STATE_UPDATE_GZ", out); } }).catch(() => {});
          } else { const out = JSON.stringify(personalized); ws.send(out); meterEgress(ws, "STATE_UPDATE", out); }
        } else if (messageObj.type === "DRAFT_STATE_UPDATE" || messageObj.type === "DRAFT_COMPLETED") {
          const draftMsg = sanitizeDraftMessageForClient(messageObj, seat, room.draft?.modeId);
          if (ws.capsDraftGzip) {
            gzipBase64(JSON.stringify(draftMsg)).then(gz => { if (ws.readyState === WebSocket.OPEN) {
              const out = JSON.stringify({ type: "DRAFT_STATE_UPDATE_GZ", revision: draftMsg.revision, gz });
              ws.send(out); meterEgress(ws, "DRAFT_GZ", out); } }).catch(() => {});
          } else { const out = JSON.stringify(draftMsg); ws.send(out); meterEgress(ws, "DRAFT_STATE_UPDATE", out); }
        } else if (messageObj.type === "DRAFT_HOVER_UPDATE") {
          // Previews stay private in every mode, including cluster relays and AI previews.
          if (Number(messageObj.seat) === Number(seat)) ws.send(JSON.stringify(messageObj));
        } else {
          ws.send(JSON.stringify(messageObj));
        }
      } catch (e) {
        console.error(`[Broadcast error seat ${seat}]:`, e);
      }
    }
  }
}

function normalizeSeat(value) {
  const seat = Number(value);
  return Number.isInteger(seat) && seat >= 1 && seat <= 8 ? seat : 0;
}

function hasSeat(state, seat) {
  return !!state?.players?.some((player) => player.seat === seat);
}

/**
 * Bind one WebSocket to one seat, replacing any stale connection safely.
 * A socket can only have one mapping in a room, and an older socket for the
 * same seat must not remain able to receive or remove the new mapping.
 */
function bindSocket(room, seat, socket) {
  for (const [mappedSeat, mappedSocket] of room.sockets.entries()) {
    if (mappedSocket === socket && mappedSeat !== seat) {
      room.sockets.delete(mappedSeat);
    }
  }

  const previousSocket = room.sockets.get(seat);
  if (previousSocket && previousSocket !== socket) {
    try {
      previousSocket.close(1000, "Seat reconnected");
    } catch {
      // The old socket may already be closed; map replacement is sufficient.
    }
  }
  socket.lastSeenAt = Date.now();
  if (previousSocket !== socket) egressWiring.reset(socket); // doi ghe/socket -> bo baseline delta
  room.sockets.set(seat, socket);
}

// Chuẩn chia đội (Bệ hạ chốt): 2v2/brawl_weekly A-B-B-A — ghế 1&4 dragon, 2&3 phoenix.
// quoc_chien/4v4: ghế lẻ dragon, ghế chẵn phoenix. ffa_*: mỗi ghế một phe riêng.
// dynasty_*: một phe "dynasty" (isDragon chỉ đánh dấu ghế 1/Vua). boss_coop: ghế 4 là boss.
function canonicalTeamId(modeId, seat) {
  const mode = String(modeId || "2v2");
  const n = Number(seat);
  if (mode === "2v2" || mode === "brawl_weekly") return (n === 1 || n === 4) ? "dragon" : "phoenix";
  if (mode === "quoc_chien" || mode === "4v4") return n % 2 === 1 ? "dragon" : "phoenix";
  if (mode === "ffa_8" || mode === "ffa_4") return `seat:${n}`;
  if (mode.startsWith("dynasty_")) return "dynasty";
  if (mode === "boss_coop") return n === 4 ? "boss" : "defenders";
  if (mode === "1v1" || mode === "campaign_1v1") return n === 1 ? "dragon" : "phoenix";
  return (n === 1 || n === 4) ? "dragon" : "phoenix";
}
function canonicalIsDragon(modeId, seat) {
  const mode = String(modeId || "2v2");
  if (mode.startsWith("dynasty_")) return Number(seat) === 1;
  if (mode === "boss_coop") return Number(seat) !== 4;
  return canonicalTeamId(mode, seat) === "dragon";
}
function randomTeamSeats(count = 4, modeId = "2v2") {
  // Không còn ngẫu nhiên đội: ghế dragon cố định theo chuẩn trên, client đọc isDragon/teamId từ server.
  const seats = [];
  for (let seat = 1; seat <= count; seat += 1) if (canonicalIsDragon(modeId, seat)) seats.push(seat);
  return new Set(seats);
}

function draftSeatCount(modeId) { return ["guild_boss_solo","1v1","campaign_1v1"].includes(modeId) ? 2 : modeId === "dynasty_5" ? 5 : (["dynasty_8","4v4","ffa_8","quoc_chien"].includes(modeId) ? 8 : 4); }
function arrangeDraftSlots(slots, modeId) {
  if (!String(modeId).startsWith("dynasty_")) return slots;
  // Assign seats once per room, independently of join order. The king occupies seat 1.
  const shuffled = [...slots];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const roles = draftRoles(modeId);
  for (let i = roles.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(Math.random() * i);
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }
  return shuffled.map((slot, index) => ({ ...slot, seat: index + 1, seatNumber: index + 1, role: roles[index], isDragon: index === 0, teamId: "dynasty" }));
}

function draftRoles(modeId) { return modeId === "dynasty_5" ? ["KING", "LOYALIST", "REBEL", "REBEL", "SPY"] : (modeId === "dynasty_8" ? ["KING", "LOYALIST", "REBEL", "REBEL", "SPY", "LOYALIST", "REBEL", "REBEL"] : []); }
function isDynastyDraft(draft) { return String(draft?.modeId || "").startsWith("dynasty_"); }

function isSlotAI(slot, room = null) {
  if (!slot) return false;
  if (room) return slotIsActuallyAI(room, slot);
  const uid = String(slot.userId || "").trim();
  if (isRealDraftIdentity(uid, slot.userName)) return false;
  return Boolean(slot.isAI);
}

function activeDynastyDraftSeats(draft, room = null) {
  const king = draft.slots.find((slot) => slot.role === "KING") || draft.slots[0];
  if (king && !king.isLocked) return [king.seat];
  const unlockedHumans = draft.slots.filter((slot) => !slot.isLocked && !isSlotAI(slot, room));
  if (unlockedHumans.length > 0) {
    return unlockedHumans.map((slot) => slot.seat);
  }
  return draft.slots.filter((slot) => !slot.isLocked).map((slot) => slot.seat);
}

function resolveDraftSeat(room, requestedSeat, payload, socket) {
  const slots = room.draft?.slots || [];
  const normalize = (value) => String(value || "").trim().toLowerCase();
  const userId = normalize(payload.userId);
  const userName = normalize(payload.userName);

  const isAvailable = (slot) => {
    if (["boss_coop","guild_boss_solo"].includes(room.draft.modeId) && slot?.seat === 4) return false;
    if (!slot) return false;
    const slotUid = normalize(slot.userId);
    const slotName = normalize(slot.userName);
    const placeholderUid = /^user_\d+$/.test(slotUid) || slotUid === "empty";
    const placeholderName = /^ghế\s*\d+$/.test(slotName) || /^chiến tướng\s*\d+$/.test(slotName);
    if (userId && slotUid === userId) return true;
    if (userName && slotName === userName) return true;
    if (!slot.isAI && slotUid && !placeholderUid && (!userId || slotUid !== userId)) return false;
    if (!slot.isAI && slotName && !placeholderName && userName && slotName !== userName && slotUid !== userId) return false;
    const existing = room.sockets.get(slot.seat);
    if (existing && existing !== socket && existing.readyState === WebSocket.OPEN) return false;
    return true;
  };

  // Ưu tiên 1: Khớp chính xác theo userId từ phòng ghép
  const byId = userId
    ? slots.filter((slot) => normalize(slot.userId) === userId)
    : [];
  if (byId.length === 1 && isAvailable(byId[0])) {
    return byId[0].seat;
  }

  // Ưu tiên 2: Explicit debug seat / assigned seat
  const debugSeat = Number(payload.debugSeat || requestedSeat);
  if (!isDynastyDraft(room.draft) && debugSeat >= 1 && debugSeat <= 4) {
    const s = slots.find((e) => e.seat === debugSeat);
    if (isAvailable(s)) return debugSeat;
  }

  // Ưu tiên 3: Khớp theo userName
  const byName = userName
    ? slots.filter((slot) => normalize(slot.userName) === userName)
    : [];
  if (byName.length === 1 && isAvailable(byName[0])) {
    return byName[0].seat;
  }

  const reqSlot = slots.find((slot) => slot.seat === requestedSeat);
  if (reqSlot && isAvailable(reqSlot)) {
    return requestedSeat;
  }

  return slots.find(isAvailable)?.seat || 0;
}

function isRealDraftIdentity(userId, userName) {
  const uid = String(userId || "").trim();
  const name = String(userName || "").trim();
  if (uid === "" || uid === "empty" || uid.startsWith("bot_")) return false;
  if (/^user_\d+$/i.test(uid)) return false;
  if (/^ghế\s*\d+$/i.test(name) || /^chiến tướng\s*\d+$/i.test(name)) return false;
  return true;
}

function mergeRealDraftSlots(room, payload, account = null) {
  const slots = room?.draft?.slots || [];
  const incoming = Array.isArray(payload?.slots) ? payload.slots : [];
  for (const raw of incoming) {
    if (!raw || !isRealDraftIdentity(raw.userId, raw.userName) || !account || !accountMatchesUserId(account, raw.userId)) continue;
    const uid = String(raw.userId).trim();
    const name = String(raw.userName || "").trim();
    let target = slots.find((slot) => String(slot.userId || "").trim() === uid);
    if (!target && name) target = slots.find((slot) => String(slot.userName || "").trim() === name);
    if (!target) {
      const seat = Number(raw.seatNumber || raw.seat);
      const candidate = slots.find((slot) => slot.seat === seat);
      if (candidate && (candidate.isAI || !isRealDraftIdentity(candidate.userId, candidate.userName))) target = candidate;
    }
    if (!target || target.isLocked || (room.draft.modeId==="boss_coop" && target.seat===4)) continue;
    target.userId = uid;
    target.userName = name || target.userName;
    target.isAI = false;
    target.isEmpty = false;
  }
}

function slotIsActuallyAI(room, slot) {
  if (!slot) return false;
  const uid = String(slot.userId || "").trim();
  if (isRealDraftIdentity(uid, slot.userName)) return false;
  const socket = room?.sockets?.get(slot.seat);
  if (socket?.readyState === WebSocket.OPEN) return false;
  return Boolean(slot.isAI);
}


function generate2v2RoundPools(draft, _round) {
  const activeSeats = draft.activeSeats || [draft.slots.find((slot) => !slot.isLocked)?.seat || draft.slots[0]?.seat || 1];
  const locked = new Set(lockedHeroIds(draft.slots)); // trừ placeholder boss 101
  const allIds = availableHeroIds(draft.modeId || "2v2"); // một nguồn cờ ẩn, bỏ requestedIds client
  for (let i = allIds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allIds[i], allIds[j]] = [allIds[j], allIds[i]];
  }
  for (const slot of draft.slots) {
    if (!slot || !activeSeats.includes(slot.seat) || slot.isLocked) continue;
    if (slot.isAdmin) {
      // Admin test tướng trong danh sách 100 mới kể cả chưa nghiệm thu; ngoài danh sách ẩn hẳn.
      slot.candidateHeroIds = pool100HeroIds().filter((id) => !locked.has(id));
      continue;
    }
    // Luôn sinh lại bể ghế active: draft khôi phục không giữ bể cũ,
    // Vương Triều ghế vừa active không còn bể 0.
    const owned = (slot.serverOwnedHeroIds || []).map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(id => isHeroAvailableInMode(id, draft.modeId) && !locked.has(id));
    const free = freeWeeklyHeroIds().filter(id => isHeroAvailableInMode(id, draft.modeId) && !locked.has(id));
    slot.candidateHeroIds = Array.from(new Set([...owned, ...free]));
  }
}

function getCandidateIdsForSlot(slot, modeId = "2v2") {
  return candidateIdsForSlot(slot, modeId);
}

function draftMessage(roomId, draft, room = null) {
  const is2v2 = !isDynastyDraft(draft);
  const activeSeats = is2v2
    ? draft.activeSeats || [draft.slots.find((slot) => !slot.isLocked)?.seat || draft.slots[0]?.seat || 1]
    : (draft.activeSeats || activeDynastyDraftSeats(draft, room));
  const currentSeat = activeSeats[0] || 1;
  const slots = [...draft.slots]
    .sort((a, b) => a.seat - b.seat)
    .map((slot) => ({
      ...slot,
      seatNumber: slot.seat,
      hoverHeroId: slot.hoverHeroId || 0,
      hoverHeroName: slot.hoverHeroName || "",
      candidateHeroIds: candidateIdsForSlot(slot, draft.modeId || "2v2"),
    }));
  const currentPickerIndex = slots.findIndex((slot) => slot.seat === currentSeat);
  return {
    type: "DRAFT_STATE_UPDATE",
    roomId,
    modeId: draft.modeId || "2v2",
    revision: draft.revision || 1,
    currentPickerIndex: currentPickerIndex >= 0 ? currentPickerIndex : draft.currentPickerIndex,
    currentSeat,
    activeSeats,
    round: draft.round || 1,
    timer: draft.timer,
    slots,
    selectedHeroIds: lockedHeroIds(slots),
    heroAvailability: heroAvailabilityView().filter((h) => h.statusText)
      .map((h) => ({ heroId: h.heroId, inPool: h.inPool, poolIndex: h.poolIndex,
        unfinishedModes: h.unfinishedModes, statusText: h.statusText, statusSubText: h.statusSubText })),
    freeWeeklyHeroIds: freeWeeklyHeroIds(),
  };
}

function normalizeHeroLevel(value) {
  return Number(value) >= 2 ? 2 : 1;
}

function sanitizeHeroLevelsMap(raw) {
  return Object.fromEntries(Object.entries(normalizeHeroLevels(raw)).filter(([, lv]) => lv >= 2));
}

function sanitizeEquippedSkinsMap(raw, allowSpecial = false) {
  const clean = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return clean;
  for (const [rawKey, rawVal] of Object.entries(raw)) {
    const hid = Number(rawKey);
    const skinId = normalizeHeroSkinId(rawVal, hid);
    const specialHero = { trieu_thi_trinh_dac_biet: 9, thi_sach_dac_biet: 3 }[skinId];
    if (Number.isInteger(hid) && hid >= 1 && hid <= MAX_HERO_ID && skinId !== "default" && (!specialHero || specialHero === hid) && (allowSpecial || !skinId.endsWith("_dac_biet"))) {
      clean[String(hid)] = skinId;
    }
  }
  return clean;
}

function cleanDraftMastery(source) {
  const result = {};
  for (let id = 1; id <= MAX_HERO_ID; id++) {
    const entry = source?.[id];
    if (entry && typeof entry === "object") result[id] = masteryDisplay(entry);
  }
  return result;
}

function applyDraftSlotHeroStats(slot, heroId, explicitLevel = null, explicitSkinId = null) {
  const hid = Number(heroId || slot?.heroId || 0);
  if (!slot || !hid) return;
  if (slot.bossId && slot.isAI && slot.userId === "bot_boss") {
    const bossId = slot.bossId && (GUILD_BOSSES[slot.bossId] || BOSSES[slot.bossId]) ? slot.bossId : activeBoss();
    const boss = GUILD_BOSSES[bossId] || BOSSES[bossId];
    slot.bossId = bossId;
    slot.heroId = 101;
    slot.heroName = boss.name;
    slot.maxHp = boss.hp;
    slot.startingHp = boss.hp;
    slot.hp = boss.hp;
    slot.heroLevel = 1;
    slot.skinId = "default";
    return;
  }
  // Level/skin client khai không tin: chưa có sổ sở hữu server thì người thật Lv1 skin mặc định.
  const resolvedLv = slot.isAI ? 1 : normalizeHeroLevel(slot.heroLevels?.[String(hid)] ?? slot.heroLevels?.[hid] ?? 1);
  const serverSkin = slot.equippedSkins?.[String(hid)];
  const resolvedSkin = slot.isAI || slot.isAdmin
    ? normalizeHeroSkinId(explicitSkinId ?? slot.skinId ?? "default", hid)
    : normalizeHeroSkinId(serverSkin ?? "default", hid);
  const heroInfo = HEROES[`HERO_${hid}`];
  const baseMaxHp = HERO_MAX_HP[hid] || 4;
  const rawStartingHp = Number(heroInfo?.startingHp);
  Object.assign(slot, masteryDisplay(slot.masteryByHero?.[hid]));
  slot.heroLevel = resolvedLv;
  slot.skinId = resolvedSkin;
  slot.maxHp = baseMaxHp + (slot.role === "KING" ? 1 : 0);
  slot.startingHp = (Number.isFinite(rawStartingHp) && rawStartingHp > 0)
    ? rawStartingHp
    : slot.maxHp;
  slot.hp = slot.startingHp;
}

function makeDraftSlots(rawSlots, boundSeat, payload, roomId = "") {
  const modeId = String(payload.modeId || "2v2");
  const seatCount = draftSeatCount(modeId);
  const dragonSeats = randomTeamSeats(seatCount, modeId);
  const arranged = arrangeDraftSlots(Array.from({ length: seatCount }, (_, index) => index + 1).map((seat) => {
    const matched = rawSlots.find((slot) => Number(slot?.seatNumber || slot?.seat) === seat) || rawSlots[seat - 1] || {};
    const matchedUid = String(matched.userId || "").trim();
    const isBotUid = matchedUid.startsWith("bot_");
    const isRealUid = matchedUid !== "" && matchedUid !== "empty" && !isBotUid;
    const isAI = isRealUid ? false : (matched.isAI !== undefined ? Boolean(matched.isAI) : isBotUid);
    const heroId = Number(matched.heroId || matched.hero_id || 0);
    const slotLevels = {};
    const slotHeroLevel = 1;
    const slotSkins = {};
    const slotSkinId = "default";
    const baseMaxHp = HERO_MAX_HP[heroId] || 4;
    const rawStartHp = Number(HEROES[`HERO_${heroId}`]?.startingHp);
    const startHp = (Number.isFinite(rawStartHp) && rawStartHp > 0) ? rawStartHp : baseMaxHp;
    return {
      seat,
      seatNumber: seat,
      userId: String(matched.userId && matched.userId !== "empty" ? matched.userId : (isAI ? `bot_${seat}` : (seat === boundSeat ? (payload.userId || "") : ""))),
      userName: isAI ? "" : "Người chơi", // NPC: ten server cap o duoi
      isAI,
      npc_id: isAI ? (matched.npc_id || matched.npcId || null) : null,
      // Server chuẩn hóa đội theo ghế+mode (A-B-B-A 1&4); không tin isDragon client gửi.
      isDragon: canonicalIsDragon(modeId, seat),
      teamId: canonicalTeamId(modeId, seat),
      availableHeroIds: Array.isArray(matched.availableHeroIds) ? matched.availableHeroIds.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN) : [],
      masteryByHero: cleanDraftMastery(matched.masteryByHero),
      ...masteryDisplay(matched.masteryByHero?.[heroId]),
      heroLevels: slotLevels,
      heroLevel: slotHeroLevel,
      equippedSkins: slotSkins,
      skinId: slotSkinId,
      role: "",
      heroId,
      heroName: String(matched.heroName || ""),
      hoverHeroId: 0,
      hoverHeroName: "",
      maxHp: baseMaxHp,
      startingHp: startHp,
      hp: startHp,
      isLocked: Boolean(matched.isLocked && isHeroAvailableInMode(heroId, modeId)),
    };
  }), modeId);
  // CT0006: ghe AI = NPC ten rieng + lai lich + huy hieu, tat dinh theo
  // roomId, khong trung ten; boss giu ten boss (assign bo qua bot_boss).
  return assignNpcIdentities(arranged, roomId || modeId);
}

function createDraftRoom(roomId, payload, boundSeat) {
  const rawSlots = Array.isArray(payload.slots) ? payload.slots : [];
  const modeId = String(payload.modeId || "2v2");
  let slots = makeDraftSlots(rawSlots, boundSeat, payload, roomId);
  const bossId = modeId==="guild_boss_solo" ? "HO_YEU" : modeId==="boss_coop" ? activeBoss() : "";
  if(bossId) {
    const bossSeat = modeId==="guild_boss_solo" ? 2 : 4;
    for(const slot of slots) { slot.isDragon=slot.seat!==bossSeat; slot.teamId=slot.seat===bossSeat?"boss":canonicalTeamId(modeId, slot.seat); }
    Object.assign(slots[bossSeat-1],{bossId,isAI:true,isLocked:true,heroId:101,heroName:(BOSSES[bossId]||GUILD_BOSSES[bossId]).name,userId:"bot_boss",userName:"Boss Quân Đoàn",candidateHeroIds:[],actor_kind:"boss",npc_id:null,badge:null,chuc_vai:null,lai_lich:null});
    applyDraftSlotHeroStats(slots[bossSeat-1],101);
  }
  const is2v2 = !modeId.startsWith("dynasty_");
  const draft = {
    roomId,
    modeId,
    bossId,
    slots,
    round: 1,
    activeSeats: is2v2 ? [slots[0]?.seat || 1] : [slots[0]?.seat || 1],
    currentPickerIndex: 0,
    timer: 40,
    timerStartAt: Date.now(),
    lastBroadcastTimer: 40,
    revision: 1,
    isCompleted: false,
    leader: instanceId,
    availableHeroIds: [],
  };
  const requestedHeroIds = Array.isArray(payload.availableHeroIds) ? payload.availableHeroIds.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter((id) => Number.isInteger(id) && id > 0) : [];
  draft.availableHeroIds = Array.from(new Set(requestedHeroIds));
  const initialSlot = slots.find((slot) => slot.seat === boundSeat);
  if (initialSlot) initialSlot.availableHeroIds = draft.availableHeroIds;
  generate2v2RoundPools(draft, 1);
  if (is2v2) {
    // Rebuild the picker after a process/socket restart from the locks carried
    // in JOIN_DRAFT instead of sending the room back to seat 1.
    const nextSlot = draft.slots.find((slot) => !slot.isLocked);
    if (nextSlot) {
      draft.activeSeats = [nextSlot.seat];
      draft.round = nextSlot.seat >= 3 ? 2 : 1;
    }
  } else {
    draft.activeSeats = activeDynastyDraftSeats(draft);
  }
  const room = {
    roomId,
    state: null,
    draft,
    sockets: new Map(),
    lastActivity: Date.now(),
    nextTickAt: Date.now(),
    lastLeaderHeartbeat: Date.now(),
  };
  rooms.set(roomId, room);
  scheduleBattleSave(room, roomId);
  clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft: room.draft });
  return room;
}

function finishDraftAndStartBattle(roomId, room) {
  const draft = room?.draft;
  if (!draft || draft.isCompleted || !draft.slots.every((slot) => slot.isLocked && slot.heroId > 0)) return;

  for (const slot of draft.slots) {
    applyDraftSlotHeroStats(slot, slot.heroId);
  }
  const battlePlayers = draft.slots.map((slot) => ({
    seat: slot.seat,
    userId: slot.userId,
    userName: slot.userName || "",
    heroId: ["boss_coop","guild_boss_solo"].includes(draft.modeId) && slot.seat === (draft.modeId==="guild_boss_solo"?2:4) ? "BOSS_" + draft.bossId : `HERO_${slot.heroId}`,
    heroLevel: normalizeHeroLevel(slot.heroLevel),
    ...masteryDisplay(slot),
    pveRelics:slot.pveRelics,
    skinId: normalizeHeroSkinId(slot.skinId, slot.heroId),
    generalName: slot.heroName || getHeroName(slot.heroId),
    maxHp: slot.maxHp,
    startingHp: slot.startingHp || slot.maxHp,
    hp: slot.startingHp || slot.maxHp,
    isAlly: slot.isDragon,
    teamId: slot.teamId || canonicalTeamId(draft.modeId, slot.seat),
    isAI: slot.isAI,
    actor_kind: slot.actor_kind || (slot.isAI ? "npc" : "human"),
    npc_id: slot.npc_id || null, badge: slot.badge || null,
    chuc_vai: slot.chuc_vai || null, lai_lich: slot.lai_lich || null,
    disclaimer: slot.disclaimer || null, social: slot.isAI ? null : undefined,
    role: slot.role || "",
  }));
  if(draft.modeId==="guild_boss_solo") draft.bossId=["HO_YEU","GIAO_LONG","KY_LAN","PHUNG_HOANG","LONG_VUONG"][Math.max(0,Math.min(4,(draft.guildBossTier||1)-1))];
  const state = initGame(roomId, battlePlayers, draft.modeId || "2v2", {bossId:draft.bossId,bossPointsByUser:Object.fromEntries(draft.slots.map(s=>[s.userId,s.bossPoints||0]))});
  // initGame khong giu userName/danh tinh NPC: gan lai tu ghe draft de
  // trong tran/lich su NPC van co ten rieng + huy hieu + lai lich.
  for (const p of state.players || []) {
    const bp = battlePlayers.find((x) => x.seat === p.seat);
    if (bp) Object.assign(p, { userName: bp.userName, actor_kind: bp.actor_kind,
      npc_id: bp.npc_id, badge: bp.badge, chuc_vai: bp.chuc_vai,
      lai_lich: bp.lai_lich, disclaimer: bp.disclaimer, social: bp.social ?? null });
  }
  if(state.bossId) Object.assign(draft.slots.find(s=>s.seat===(draft.modeId==="guild_boss_solo"?2:4)),{heroName:(BOSSES[state.bossId]||GUILD_BOSSES[state.bossId]).name, maxHp:(BOSSES[state.bossId]||GUILD_BOSSES[state.bossId]).hp, hp:(BOSSES[state.bossId]||GUILD_BOSSES[state.bossId]).hp, startingHp:(BOSSES[state.bossId]||GUILD_BOSSES[state.bossId]).hp});

  draft.isCompleted = true;
  room.state = state;
  room.lastActivity = Date.now();
  scheduleBattleSave(room, roomId);
  clusterBroadcast({
    type: "DRAFT_COMPLETED_SYNC",
    roomId,
    ...(state.mutatorId || state.bossId ? { state } : {}),
    modeId: draft.modeId || "2v2",
    slots: draft.slots,
    battlePlayers,
  });
  broadcastRoom(room, draftMessage(roomId, draft, room));
  broadcastRoom(room, { type: "DRAFT_COMPLETED", roomId, slots: draft.slots, battlePlayers });
}

function tickDraftRoom(roomId, room) {
  const draft = room?.draft;
  if (!draft || draft.isCompleted) return;

  const isLeader = !draft.leader || draft.leader === instanceId;
  if (!isLeader) {
    if (Date.now() - (room.lastLeaderHeartbeat || room.lastActivity) > 4000) {
      draft.leader = instanceId;
    } else {
      return;
    }
  }

  const is2v2 = !isDynastyDraft(draft);
  const dynastyReady = isDynastyDraft(draft) && draft.slots[0]?.isLocked;

  let indexes = [];
  if (is2v2) {
    const activeSeats = draft.activeSeats || [draft.slots.find((slot) => !slot.isLocked)?.seat || draft.slots[0]?.seat || 1];
    indexes = draft.slots
      .map((slot, index) => index)
      .filter((index) => activeSeats.includes(draft.slots[index]?.seat) && !draft.slots[index]?.isLocked);
  } else {
    draft.activeSeats = activeDynastyDraftSeats(draft, room);
    indexes = draft.slots
      .map((slot, index) => index)
      .filter((index) => draft.activeSeats.includes(draft.slots[index]?.seat) && !draft.slots[index]?.isLocked);
  }

  if (indexes.length === 0) {
    if (is2v2) {
      if (draft.round === 1) {
        draft.round = 2;
        draft.activeSeats = [draft.slots.find((slot) => !slot.isLocked)?.seat || draft.slots[2]?.seat || 3];
        generate2v2RoundPools(draft, draft.round);
        draft.timer = 40;
        draft.timerStartAt = Date.now();
        draft.lastBroadcastTimer = 40;
        draft.revision = (draft.revision || 0) + 1;
        room.lastActivity = Date.now();
        broadcastRoom(room, draftMessage(roomId, draft, room));
        clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft });
        return;
      } else {
        const next = draft.slots.find((slot) => !slot.isLocked);
        if (next) { draft.activeSeats = [next.seat]; generate2v2RoundPools(draft, draft.round); draft.timer = 40; draft.timerStartAt = Date.now(); draft.lastBroadcastTimer = 40; draft.revision = (draft.revision || 0) + 1; broadcastRoom(room, draftMessage(roomId, draft, room)); clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft }); }
        else finishDraftAndStartBattle(roomId, room);
        return;
      }
    } else {
      finishDraftAndStartBattle(roomId, room);
      return;
    }
  }

  const elapsedMs = Date.now() - draft.timerStartAt;
  const elapsed = Math.floor(elapsedMs / 1000);
  let changed = false;

  for (const index of indexes) {
    const currentSlot = draft.slots[index];
    if (!currentSlot || currentSlot.isLocked) continue;
    const isSocketOpen = room.sockets.has(currentSlot.seat) && room.sockets.get(currentSlot.seat)?.readyState === WebSocket.OPEN;
    // A missing socket can be a human client still joining the draft. Only
    // slots explicitly marked as AI may use the fast automatic-pick path.
    const isBot = slotIsActuallyAI(room, currentSlot);

    if (isBot && elapsedMs >= AI_THINK_DELAY_MS && !currentSlot.hoverHeroId) {
      const used = new Set(lockedHeroIds(draft.slots));
      for (const idx of indexes) {
        if (idx !== index && draft.slots[idx]?.hoverHeroId) {
          used.add(draft.slots[idx].hoverHeroId);
        }
      }
      const filteredPool = getCandidateIdsForSlot(currentSlot, draft.modeId);
      const pool = filteredPool.length > 0 ? filteredPool : availableHeroIds(draft.modeId);
      const candidates = pool.filter((id) => !used.has(id));
      const heroId = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : availableHeroIds(draft.modeId).find((id) => !used.has(id)) || availableHeroIds(draft.modeId)[0];
      currentSlot.hoverHeroId = heroId;
      currentSlot.hoverHeroName = getHeroName(heroId);
      if (isDynastyDraft(draft)) {
        const owner = room.sockets.get(currentSlot.seat);
        if (owner?.readyState === WebSocket.OPEN) owner.send(JSON.stringify({ type: "DRAFT_HOVER_UPDATE", roomId, seat: currentSlot.seat, heroId, heroName: currentSlot.hoverHeroName }));
      } else {
        broadcastRoom(room, { type: "DRAFT_HOVER_UPDATE", roomId, seat: currentSlot.seat, heroId, heroName: currentSlot.hoverHeroName });
      }
    }

    const botThresholdSec = isBot ? AI_THINK_DELAY_MS / 1000 : 40.0;
    if (elapsedMs >= botThresholdSec * 1000 || elapsed >= 40) {
      const used = new Set(lockedHeroIds(draft.slots));
      const hoverPool = getCandidateIdsForSlot(currentSlot, draft.modeId);
      const hoverOk = hoverPool.includes(currentSlot.hoverHeroId);
      let heroId = hoverOk && !used.has(currentSlot.hoverHeroId) ? currentSlot.hoverHeroId : 0;
      if (!heroId) {
        const filteredPool = getCandidateIdsForSlot(currentSlot, draft.modeId);
        const pool = filteredPool.length > 0 ? filteredPool : availableHeroIds(draft.modeId);
        const candidates = pool.filter((id) => !used.has(id));
        heroId = candidates.length > 0
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : availableHeroIds(draft.modeId).find((id) => !used.has(id)) || availableHeroIds(draft.modeId)[0];
      }
      currentSlot.heroId = heroId;
      currentSlot.heroName = getHeroName(heroId);
      currentSlot.hoverHeroId = 0;
      currentSlot.hoverHeroName = "";
      applyDraftSlotHeroStats(currentSlot, heroId);
      currentSlot.isLocked = true;
      used.add(heroId);
      changed = true;
    }
  }

  if (changed) {
    if (is2v2) {
      const activeSeats = draft.activeSeats || [draft.slots.find((slot) => !slot.isLocked)?.seat || draft.slots[0]?.seat || 1];
      const allActiveLocked = draft.slots.filter((s) => activeSeats.includes(s.seat)).every((s) => s.isLocked && s.heroId > 0);
      if (allActiveLocked && draft.round === 1) {
        draft.round = 2;
        draft.activeSeats = [draft.slots.find((slot) => !slot.isLocked)?.seat || draft.slots[2]?.seat || 3];
        generate2v2RoundPools(draft, draft.round);
        draft.timerStartAt = Date.now();
        draft.timer = 40;
        draft.lastBroadcastTimer = 40;
      }
    } else {
      const prevActiveSeats = draft.activeSeats || [];
      draft.activeSeats = activeDynastyDraftSeats(draft, room);
      const seatsChanged = draft.activeSeats.length !== prevActiveSeats.length ||
        draft.activeSeats.some((s) => !prevActiveSeats.includes(s));
      if (seatsChanged) {
        generate2v2RoundPools(draft, draft.round); // ghế kế Vương Triều có bể ngay, không bể 0
        draft.round = 2;
        draft.timerStartAt = Date.now();
        draft.timer = 40;
        draft.lastBroadcastTimer = 40;
      }
    }

    draft.revision = (draft.revision || 0) + 1;
    room.lastActivity = Date.now();
    if (draft.slots.every((slot) => slot.isLocked && slot.heroId > 0)) {
      finishDraftAndStartBattle(roomId, room);
      return;
    }
    broadcastRoom(room, draftMessage(roomId, draft));
    clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft });
    return;
  }

  draft.timer = Math.max(0, 40 - elapsed);
  if (draft.timer !== draft.lastBroadcastTimer) {
    draft.lastBroadcastTimer = draft.timer;
    draft.revision = (draft.revision || 0) + 1;
    broadcastRoom(room, draftMessage(roomId, draft));
    clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft });
  }
}

setInterval(() => {
  if (campaignRuntime) void campaignRuntime.tick();
  // G06 DD211/DD29 va sot: socket nua mo (mat mang khong FIN) o phong hen/
  // sanh khong nam trong rooms tran nen truoc day khong ai dong, an han 60s
  // khong bao gio bat dau va ghe ma giu phong vo han. Client PING 10s/lan;
  // im lang >35s (3 nhip PING) thi dong 1001 -> onclose giu cho an han 60s
  // phong Vuong Trieu / roi ngay phong khac, dung luat da phan.
  {
    const _nowHb = Date.now();
    for (const ws of capsSockets.values()) {
      if (ws && ws.readyState === WebSocket.OPEN && ws.lastSeenAt && _nowHb - ws.lastSeenAt > 35000) {
        try { ws.close(1001, "Heartbeat timeout"); } catch {}
      }
    }
  }
  for (const expired of customRoomStore.pruneIdle()) {
    if (expired.graceExpired && expired.room) { broadcastCustomRoomState(expired.room); continue; } // G06 DD211 het an han giu cho
    const rawClosed = JSON.stringify({ type: "CUSTOM_ROOM_CLOSED", code: expired.code, reason: "Phòng đã đóng do không hoạt động" });
    for (const ws of expired.sockets) {
      if (ws?.readyState === WebSocket.OPEN) ws.send(rawClosed);
    }
  }
  if (rooms.size === 0) return;
  const now = Date.now();
  for (const [roomId, room] of rooms.entries()) {
    if (!room) continue; if(isCampaignMode(room?.draft?.modeId)||isCampaignMode(room?.state?.modeId)||isCampaignMode(room?.modeId)){rooms.delete(roomId);continue;}
    try {
      const isFinished = room.state && room.state.status === "FINISHED";
      const noSockets = !room.sockets || room.sockets.size === 0;
      const isIdleTooLong = now - room.lastActivity > 900000;
      if (isFinished) settleGuildRoom(room);
      const isFinishedTooLong = isFinished && (!guildDb || room.guildSettled) && (now - room.lastActivity > 30000);
      const isAbandoned = noSockets && (now - room.lastActivity > 900000);

      if (isIdleTooLong || isFinishedTooLong || isAbandoned) {
        if (room.sockets) {
          for (const ws of room.sockets.values()) {
            try { ws.close(1000, "Room cleaned up"); } catch {}
          }
          room.sockets.clear();
        }
        rooms.delete(roomId);
        if (isFinishedTooLong) void battleStore.remove(roomId);
        else void battleStore.flush(roomId);
        console.log(`[Deno Server] Đã dọn dẹp phòng: ${roomId}`);
        continue;
      }

      if (room.sockets) {
        for (const ws of room.sockets.values()) {
          if (ws && ws.readyState === WebSocket.OPEN && ws.lastSeenAt && now - ws.lastSeenAt > 30000) {
            try { ws.close(1001, "Heartbeat timeout"); } catch {}
          }
        }
      }
      if (room.draft && !room.draft.isCompleted) {
        tickDraftRoom(roomId, room);
        continue;
      }
      if (!room.state || isFinished) continue;

      if (now >= (room.nextTickAt || 0)) {
        room.nextTickAt = now + 250;
        tickSharedRoom(roomId, room);
      }
    } catch (err) {
      console.error(`[Room Loop Error room ${roomId}]:`, err);
    }
  }
}, 250);

// DD226-PREWARM: health nhẹ cho prewarm client (DD34 contract + DD41
// commit). Không auth, không đọc/ghi Appwrite/DB, không log JWT.
// commit chỉ nhận hex 7-40, rút 12; HEALTH_HIDE_COMMIT=1 ẩn ngay.
function healthzResponse(nowMs = Date.now()) {
  const rawCommit = (typeof process !== "undefined" && process.env?.RENDER_GIT_COMMIT) || "";
  const hideCommit = typeof process !== "undefined" && process.env?.HEALTH_HIDE_COMMIT === "1";
  const commit = !hideCommit && /^[0-9a-f]{7,40}$/i.test(rawCommit)
    ? rawCommit.slice(0, 12).toLowerCase() : "unknown";
  const body = JSON.stringify({
    ok: true,
    status: "ok",
    commit,
    uptimeSec: Math.max(0, Math.floor((nowMs - startTime) / 1000)),
    serverTime: Math.floor(nowMs / 1000),
  });
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

Deno.serve({ hostname: Deno.env.get("BIND_HOST") || "0.0.0.0", port: Number(Deno.env.get("PORT")) || 8080 }, async (req) => {
  if (req.url && new URL(req.url).pathname === "/healthz") { // DD226-PREWARM
    if (req.method !== "GET" && req.method !== "HEAD") {
      return new Response(JSON.stringify({ ok: false, error: "method_not_allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Allow": "GET, HEAD" },
      });
    }
    return healthzResponse();
  }
  if(req.url && new URL(req.url).pathname==="/expedition") {
    const headers={"Content-Type":"application/json","Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
    if(req.method==="OPTIONS") return new Response(null,{status:204,headers});
    const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
    if(req.method!=="POST") return reply({error:"Dùng POST."},405);
    if(!guildDb) return reply({error:"Máy chủ chưa cấu hình kho Quân Đoàn."},503);
    const _xff=(req.headers.get("x-forwarded-for")||"").split(",").map(x=>x.trim()).filter(Boolean); const ipKey=_xff[_xff.length-1]||"unknown"; // Render appends real IP last; client-spoofed entries come first
    const ipRate=expeditionIpLimiter.hit(ipKey);
    if(!ipRate.ok) return new Response(JSON.stringify({error:"Thao tác quá nhanh, thử lại sau.",code:"rate_limited",retryAfterMs:ipRate.retryAfterMs}),
      {status:429,headers:{...headers,"Retry-After":String(Math.ceil(ipRate.retryAfterMs/1000))}});
    try {
      const _body=await readBodyLimited(req);
      if(_body.error) return reply({error:"body_too_large",code:"body_too_large"},413);
      const _parsed=parseJsonObject(_body.text);
      if(_parsed.error) return reply({error:"Dữ liệu không hợp lệ.",code:"bad_json_body"},400);
      const input=_parsed.value;
      const account=await guildAccount((req.headers.get("authorization")||"").replace(/^Bearer /,""));
      if(!account?.$id) return reply({error:"Vui lòng đăng nhập lại."},401);
      const accountRate=expeditionAccountLimiter.hit(account.$id);
      const viewRate=String(input.action||"").endsWith("_view")||input.action==="ranking"
        ? expeditionViewLimiter.hit(account.$id) : {ok:true,retryAfterMs:0};
      const rate=!accountRate.ok?accountRate:viewRate;
      if(!rate.ok) return new Response(JSON.stringify({error:"Thao tác quá nhanh, thử lại sau.",code:"rate_limited",retryAfterMs:rate.retryAfterMs}),
        {status:429,headers:{...headers,"Retry-After":String(Math.ceil(rate.retryAfterMs/1000))}});
      // mm_poll chỉ đọc trạng thái phòng: bỏ backfill tên (3 reads/lượt poll),
      // vẫn qua deletionGate như cũ. Tên đã backfill ở enqueue/join.
      if(guildDb && input.action!=="mm_poll") await backfillDisplayName(guildDb, account, accountIsAdmin(account));
      const delGate=await deletionGate(guildDb,account,String(input.action||""));
      if(delGate) return reply(delGate,403);
      account.name=(await resolveAccountDisplayName(account)).name;
      if(legalGateEnabled && !String(input.action).startsWith("legal_") && !String(input.action).startsWith("verify_") && !["email_reward_claim","email_verification_send","account_security_view","account_change_request","logout_all"].includes(input.action) && !String(input.action).startsWith("account_delete_")) {
        const gate=await legalGateCheck(guildDb,account);
        if(gate.blocked) return reply({error:gate.error,code:gate.code,legal:gate.legal},403);
      }
      if(String(input.action).startsWith("account_")&&!String(input.action).startsWith("account_level_")&&!String(input.action).startsWith("account_delete_")) {
        const stripLocal=(v)=>{try{const u=new URL(String(v||""));return u.protocol==="https:"&&u.hostname==="daivietchien.onrender.com"?u.toString():"";}catch{return "";}};
        if(input.action==="account_security_view") { const member=await guildDb.transaction(async tx=>await tx.get("guild_members",account.$id)||{}); return reply({ok:true,email:account.email||"",emailVerified:!!account.emailVerification,legal:legalView(member,Date.now()),emailReward:{claimed:!!member.emailReward},legalGateEnabled,warning:"Kiểm tra kỹ domain trước khi bấm link khôi phục; link localhost là sai, không dùng.",recoveryUrl:stripLocal(input.recoveryUrl)}); }
        if(input.action==="account_change_request") {
          if(input.currentPassword!==undefined) return reply({error:"Không gửi mật khẩu qua đường này; xác thực qua Appwrite."},400);
          const kind=input.kind==="password"?"password":"email";
          if(kind==="email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(input.newEmail||""))) return reply({error:"Email mới không hợp lệ."},400);
          return reply({ok:true,pending:true,kind,message:"Chờ xác thực; chưa đổi cho tới khi Bệ hạ chốt đường xác thực."});
        }
        return reply({error:"Thao tác tài khoản không hợp lệ."},400);
      }
      if(String(input.action).startsWith("match_history_")) {
        if(input.action!=="match_history_view") return reply({error:"Lịch sử trận chỉ do máy chủ ghi khi chốt trận."},403);
        const member=await guildDb.transaction(async tx=>await tx.get("guild_members",account.$id)||{});
        return reply(matchHistoryView(member));
      }
      if(String(input.action).startsWith("audio_")) return reply(await guildDb.transaction(async tx=>{
        const m=await tx.get("guild_members",account.$id)||{}; m.audio=m.audio||{music:0.8,sfx:0.8,voice:0.8,voiceId:"D"};
        if(input.action==="audio_set"){ for(const k of ["music","sfx","voice"]) if(input[k]!==undefined) m.audio[k]=Math.min(1,Math.max(0,Number(input[k])||0));
          if(["A","B","C","D"].includes(input.voiceId)) m.audio.voiceId=input.voiceId; await tx.put("guild_members",account.$id,m); }
        return {ok:true,audio:m.audio};
      }));
      if(input.action==="hero_catalog_view"){
        if(input.heroId!==undefined&&(!Number.isInteger(input.heroId)||input.heroId<1||input.heroId>MAX_HERO_ID)) return reply({ok:false,error:"heroId không hợp lệ",code:"bad_hero_id"});
        const hid=input.heroId||0, avail=heroAvailabilityView(), tabs=heroSkillTabsView(), ky=heroKySuView(input.heroId);
        const {createHash}=await import("node:crypto");
        const catalogVersion=(hid?("hero"+hid+":"):"full:")+createHash("sha256").update(JSON.stringify([avail,tabs,heroKySuView(),freeWeeklyHeroIds()])).digest("hex").slice(0,16);
        if(input.clientVersion===catalogVersion) return reply({ok:true,unchanged:true,catalogVersion});
        const filt=o=>!hid?o:Array.isArray(o)?o.filter(x=>Number(x?.heroId)===hid):Object.fromEntries(Object.entries(o).filter(([k])=>Number(k)===hid));
        return reply({ok:true,catalogVersion,cache:"versioned",campaignEnabled:CAMPAIGN_ENABLED,features:DETACHED_FEATURES,heroAvailability:filt(avail),heroSkillTabs:filt(tabs),heroKySu:ky,kySuVersion:KY_SU_VERSION,freeWeeklyHeroIds:freeWeeklyHeroIds()}); }
      if(String(input.action).startsWith("account_level_")||input.action==="hero_level_upgrade") {
        const result=await accountLevelAction(guildDb,account,input);
        return reply(result, result?.error?400:200);
      }
      if(String(input.action).startsWith("legal_")||String(input.action).startsWith("verify_")||input.action==="email_reward_claim"||input.action==="email_verification_send") {
        const result=await legalAction(guildDb,account,input,{deliverOtp,secret:envGet("OTP_HASH_SECRET")||guildKey||"",isInPool:isInHeroPool100,legalGateEnabled,verificationUrl:envGet("EMAIL_VERIFICATION_URL")||""});
        return reply(result, result?.error ? (result.code==="otp_provider_unconfigured"?503:400) : 200);
      }
      if(String(input.action).startsWith("account_delete_")||input.action==="logout_all") {
        const result=await accountDeletionAction(guildDb,account,input);
        if(result?.ok){leaderboardCache=null;leaderboardCacheAt=0;
          if(input.action==="account_delete_request")socialProfiles.delete(account.$id);}
        return reply(result, result?.error?400:200);
      }
      if(input.action==="npc_first_card_view"||input.action==="npc_first_card_mark_seen"){ // DD78 co da xem phia server
        const r=await npcFirstCardAction(guildDb,account,input); return reply(r, r.ok?200:400); }
      if(input.action==="home_signals"){ // G05: co tat = khong goi store nao, khong son cham
        if(!CHAM_DO_NGUON_ENABLED) return reply({ok:true,enabled:false,enabledSystems:[],systems:[],badges:[],nextAction:null,quiet:false,degradedSources:[]});
        const _safe=async f=>{try{return await f()}catch{return null}};
        const _code=customRoomStore.getUserRoomCode(account.$id);
        const _room=_code?customRoomStore.serializeRoom(customRoomStore.getRoom(_code)):null;
        const _waiting=(_room?.slots||[]).filter(sl=>!sl.isEmpty&&sl.userId&&sl.userId!==account.$id)
          .map(sl=>({userId:sl.userId,roomCode:_room.code,isNpc:false,online:!sl.disconnected,inMatch:!!_room.matchRoomId,delivered:true,waitingSince:Date.now()}));
        const _guild=await _safe(()=>guildAction(guildDb,account,{action:"view"}));
        return reply({ok:true,...collectHomeSignals({now:Date.now(),selfId:account.$id,role:_guild?.role||"",
          sync:{connected:true,lastSyncAt:Date.now()},
          badgeCounts:{ban_be:socialSnapshot(account.$id).incoming.length,chat:0},
          views:{checkin:await _safe(()=>checkinAction(guildDb,account,{action:"checkin_view"})),
            season:await _safe(()=>seasonAction(guildDb,account,{action:"season_view"})),
            online:await _safe(()=>onlineRewardAction(guildDb,account,{action:"online_view",activeSession:true})),
            event:await _safe(()=>eventAction(guildDb,account,{action:"event_view"})),
            newbie7:await _safe(async()=>newbie7Action(guildDb,account,{action:"newbie7_view"},Date.now(),{friendEligibility:await friendEligibilityFor(account.$id).catch(()=>undefined)})),
            mastery:await _safe(()=>masteryAction(guildDb,account,{action:"mastery_view"})),
            chronicle:await _safe(()=>chronicleAction(guildDb,account,{action:"chronicle_view"},{isAdmin:accountIsAdmin(account)})),
            guild:_guild,room:{waiting:_waiting}}})});
      }
      if(String(input.action).startsWith("online_")){ const activeSession=[...socialProfiles.values()].some(p=>p.socket?.readyState===WebSocket.OPEN&&p.socket.verifiedAccountId===account.$id)||[...rooms.values()].some(r=>(r.draft?.slots||[]).some(sl=>sl.accountId===account.$id&&r.sockets?.get(sl.seat)?.readyState===WebSocket.OPEN)); return reply(await onlineRewardAction(guildDb,account,{...input,activeSession})); }
      if(String(input.action).startsWith("event_")) return reply(await eventAction(guildDb,account,input));
      if(String(input.action).startsWith("season_") && input.action!=="season_match_xp") return reply(await seasonAction(guildDb,account,input));
      if(String(input.action).startsWith("merit_") && input.action!=="merit_match") return reply(await meritAction(guildDb,account,input));
      if(isDetachedHttpAction(input.action)) return reply(campaignDisabledReply(),403);
      if(["checkin_view","checkin_claim","daily_quest_claim","checkin_milestone_claim","checkin_milestone_claim_all"].includes(input.action)) return reply(await checkinAction(guildDb,account,input));
      if(["newbie7_view","newbie7_claim"].includes(input.action)){
        // G08 router: chỉ allowlist view/claim, payload client giả
        // source/guildMeta/online/config bị bỏ; guildMeta server tự cấp
        // từ sổ đoàn thật (đoàn ma -> xóa, fail-closed đường đoàn).
        const meta=await guildMetaForMember(guildDb,account.$id).catch(()=>null);
        await guildDb.transaction(async tx=>{const m=await tx.get("guild_members",account.$id); if(m){ if(meta) m.guildMeta=meta; else delete m.guildMeta; await tx.put("guild_members",account.$id,m);} }).catch(()=>{});
        const cleanInput=input.action==="newbie7_claim"?{action:input.action,day:input.day}:{action:input.action};
        const friendEligibility=await friendEligibilityFor(account.$id).catch(()=>undefined);
        return reply(await newbie7Action(guildDb,account,cleanInput,Date.now(),{friendEligibility}));
      }
      if(String(input.action).startsWith("chronicle_")) { try { return reply(await chronicleAction(guildDb,account,input,{isAdmin:accountIsAdmin(account)})); } catch(e) { return reply({error:e.message,code:e.code||"chronicle_error"},400); } }
      if(input.action==="tutorial_claim") return reply(await guildDb.transaction(async tx => {
        const m = await tx.get("guild_members", account.$id) || {};
        if (m.tutorialClaimed && !m.tutorialParts) return { ok:true, duplicate:true, granted:{} };
        const part = input.part | 0;
        const rewards = {1:{silver:1000},2:{silver:1500},3:{silver:2500}};
        if (!rewards[part]) return { ok:true, duplicate:true, granted:{} };
        m.tutorialParts = m.tutorialParts || {};
        if (m.tutorialParts[part]) return { ok:true, duplicate:true, granted:{} };
        m.tutorialParts[part] = Date.now();
        const g = rewards[part];
        m.silver = (m.silver||0) + g.silver;
        if (g.tickets) m.tickets = (m.tickets||0) + g.tickets;
        if (g.pendingShards) m.pendingShards = (m.pendingShards||0) + g.pendingShards;
        if (Object.keys(m.tutorialParts).length >= 3) m.tutorialClaimed = Date.now();
        await tx.put("guild_members", account.$id, m);
        return { ok:true, part, granted:g, walletDelta:g };
      }));
      if(String(input.action).startsWith("mm_") && (isCampaignMode(input.modeId) || isCampaignMode(input.room?.modeId))) return reply(campaignDisabledReply(),403);
      if(String(input.action).startsWith("mm_")) {
        if(["mm_enqueue","mm_join","mm_find"].includes(input.action)){
          // Mode cổng khóa lấy từ phòng server, không tin client khai boss_coop lách PvP.
          const candIds=[input.roomId,input.room?.roomId].map(x=>String(x||"")).filter(Boolean);
          const candModes=candIds.flatMap(id=>{const r=matchmakingQueue._rooms.get(id);return [r&&Date.now()-r.updatedAt<=180000?r.modeId:undefined,matchmakingQueue.startedRoster(id)?.modeId];});
          candModes.push(input.room?.modeId,input.modeId); if(input.action==="mm_enqueue"&&!input.room?.modeId&&!(matchmakingQueue._rooms.get(String(input.room?.roomId||""))&&Date.now()-matchmakingQueue._rooms.get(String(input.room?.roomId||"")).updatedAt<=180000))candModes.push("2v2");
          const gateMode=candModes.find(m=>PVP_MODES.has(String(m||""))) || candModes.find(Boolean) || "2v2"; // lệch roomId boss/2v2 vẫn khóa PvP
          const g=await accountGate(account,"matchmaking",gateMode);if(g)return reply(g,403);}
        noteActivePlayer(account.$id); presenceTracker.setFlags(account.$id,{inMatchmaking:true});
        const member=await guildDb.get("guild_members",account.$id).catch(()=>null);
        const rank=member?Math.max(0,Number(member.pvpRank)||0):0; noteVerifiedRank(account.$id,rank);
        const result=matchmakingQueue.action(account,input,{name:account.name,rank});
        if(input.action==="mm_poll" && result && !result.error){
          const waitedRoom=matchmakingQueue._rooms.get(resolveMatchmakingRoomId(input.roomId));
          result.nextPollMs=nextPollMs({POLL_STRETCH_ENABLED:envGet("POLL_STRETCH_ENABLED")},
            waitedRoom?Date.now()-waitedRoom.createdAt:0); // DD41: mặc định 2000, giãn tắt
        }
        return reply(result,result?.error?400:200);
      }
      if(input.action==="profile_cosmetic_set") {
        const cosmetic=await guildDb.transaction(async tx=>{
          const m=await tx.get("guild_members",account.$id)||{};
          const clean=sanitizeCosmetic(input,m,accountIsAdmin(account)); m.cosmetic=clean; await tx.put("guild_members",account.$id,m);
          const idx=await tx.get("guilds","cosmetic_index_v1")||{}; idx[account.$id]=clean;
          await tx.put("guilds","cosmetic_index_v1",idx); return clean;});
        const prof=socialProfiles.get(account.$id);
        if(prof){prof.profileBg=cosmetic.profile_bg;prof.avatarFrame=normalizeFrame(cosmetic.avatar_frame);
          prof.profileBgSkinId=normalizeHeroSkinId(cosmetic.profile_bg_skin);prof.cardBack=cosmetic.card_back;}
        return reply({ok:true,cosmetic});
      }
      if(String(input.action).startsWith("giftcode_")) return reply(await giftcodeAction(guildDb,{...account,labels:accountIsAdmin(account)?["admin"]:(Array.isArray(account.labels)?account.labels:[])},input)); // admin một nguồn
      if(String(input.action).startsWith("profile_name_")) {
        const result=await profileNameAction(guildDb,account,input,{isAdmin:accountIsAdmin(account)});
        if(result?.ok && !result.duplicate && input.action==="profile_name_change") syncDisplayNameEverywhere(account.$id,result.name,result.previousName||"");
        return reply(result);
      }
      if(String(input.action).startsWith("gacha_")) return reply(await gachaAction(guildDb,account,input));
      if(String(input.action).startsWith("mastery_")) { if(!masteryClientRouteAllowed(input.action)) return reply({error:"mastery_action_forbidden",code:"mastery_action_forbidden"},403); return reply(await masteryAction(guildDb,account,input)); }
      if(isCampaignHttpAction(input.action)) return reply(campaignDisabledReply(),403);
      if(input.action==="admin_caps_meter_view"){if(!accountIsAdmin(account))return reply({error:"Chỉ admin"},403);
        return reply({ok:true,capsMeter:capsMeter.report(Date.now()),
          coreLoop:{collectionEnabled:coreLoopStore.collectionEnabled,storedEvents:coreLoopStore.size}});}
      if(input.action==="admin_open_hero"){if(!accountIsAdmin(account))return reply({error:"Chỉ admin"},403);const m=await import("./hero_open_gate.js");m.setHeroOpenDb(guildDb);await m.loadHeroOpenRegistry(guildDb);const {HEROES}=await import("./functions/game-engine/src/heroes.js");const id=Number(input.heroId);const r=await m.openHero({heroId:id,name:input.name||HEROES[`HERO_${id}`]?.name},input.check||{});return reply(r);}
      if(input.action==="ranking") return reply({ranking:await guildDb.ranking()});
      if(input.action==="leaderboard_view") {
        if(!guildDb || typeof guildDb.listMembers !== "function") return reply({error:"Bảng Vàng tạm không khả dụng.",code:"leaderboard_unavailable"},503);
        try {
          if(!leaderboardCache || Date.now()-leaderboardCacheAt>=60000) {
            if(!leaderboardFlight) leaderboardFlight=(async()=>{
              const [rows,cosIdx,retention,deletions]=await Promise.all([
                guildDb.listMembers(),
                guildDb.get("guilds","cosmetic_index_v1").catch(()=>null),
                guildDb.get("guilds","deletion_retention_v1"),
                guildDb.get("guilds","account_deletions_v1"),
              ]);
              leaderboardHiddenIds=new Set([...Object.keys(retention||{}),...Object.keys(deletions||{})]);
              for(const uid of leaderboardHiddenIds)socialProfiles.delete(uid);
              leaderboardCache=buildLeaderboard(rows,[...socialProfiles.values()],null,cosIdx||{},Date.now(),leaderboardHiddenIds);
              leaderboardCacheAt=Date.now();
            })().finally(()=>{leaderboardFlight=null;});
            await leaderboardFlight;
          }
          const entries=withViewer(leaderboardCache,{userId:account.$id,name:account.name||""},leaderboardHiddenIds);
          return reply(leaderboardPage(entries,account.$id,input.page,input.pageSize,{aroundEnabled:envGet("DD30_AROUND_ENABLED")!=="0"}));
        } catch {
          return reply({error:"Bảng Vàng tạm không khả dụng.",code:"leaderboard_unavailable"},503);
        }
      }
      if(input.action==="match") {
        const room=rooms.get(String(input.roomId)), slot=room?.draft?.slots.find(s=>s.accountId===account.$id);
        if(!slot || !await settleGuildMatch(room,slot.seat)) return reply({error:"Chưa xác nhận được trận đấu."},409);
        const _v=await guildAction(guildDb,account,{action:"view"}); return reply({..._v,...(slot._settleDelta||{})});
      }
      return reply(await guildAction(guildDb,account,input));
    } catch(e) {return reply({error:e.message,code:e.code},e.status||400);}
  }
  const upgrade = req.headers.get("upgrade") || "";

  // 1. WEBSOCKET REALTIME CONNECTION (<15ms)
  if (upgrade.toLowerCase() === "websocket") {
    const { socket, response } = Deno.upgradeWebSocket(req);

    let currentRoomId = null;
    let currentSeat = 0;
    let messageQueue = Promise.resolve();
    let rateWindowStartedAt = Date.now();
    let rateWindowCount = 0;
    let campaignAccount = null;
    let campaignLease = null;
    const campaignListener = reply => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "CAMPAIGN_STATE", reply }));
    };
    const leaveCampaign = async () => {
      if (campaignLease) clearTimeout(campaignLease);
      campaignLease = null;
      const uid = campaignAccount?.$id;
      if (uid && campaignSockets.get(uid) === socket) campaignSockets.delete(uid);
      campaignAccount = null;
      if (uid && campaignRuntime) await campaignRuntime.unsubscribe(uid, campaignListener);
    };

    socket.onopen = () => {
      socket.capsConnId = `c${++capsConnSeq}`;
      socket.lastSeenAt = Date.now(); // G06: moc heartbeat ke ca socket chua gui tin
      capsSockets.set(socket.capsConnId, socket);
      try { capsMeter.connect(socket.capsConnId, Date.now()); } catch {}
    };

    socket.onmessage = (event) => {
      messageQueue = messageQueue.then(async () => {
        try {
        const raw = typeof event.data === "string" ? event.data : String(event.data || "");
        const rawBytes = new TextEncoder().encode(raw).length;
        if (rawBytes > MAX_WS_MESSAGE_BYTES) {
          socket.close(1009, "Message too big");
          return;
        }
        socket.lastSeenAt = Date.now();
        const payload = JSON.parse(raw);
        const payloadError = validateClientPayload(payload, rawBytes);
        if (payloadError) return socket.send(JSON.stringify({ type: String(payload?.action).startsWith("CHAT_") ? "CHAT_ERROR" : "ERROR", channel: payload?.channel, error: payloadError }));
        if (payload.action === "PING") {
          const targetRoomId = resolveMatchmakingRoomId(payload.roomId || currentRoomId);
          if (targetRoomId && rooms.has(targetRoomId)) {
            const r = rooms.get(targetRoomId);
            if (r) r.lastActivity = Date.now();
          }
          return socket.send(JSON.stringify({
            type: "PONG",
            clientTime: payload.clientTime ?? null,
            timestamp: Date.now()
          }));
        }
        if (payload.action !== "PING") {
          const now = Date.now();
          if (now - rateWindowStartedAt >= 1000) {
            rateWindowStartedAt = now;
            rateWindowCount = 0;
          }
          if (++rateWindowCount > MAX_ACTIONS_PER_SECOND) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Gửi hành động quá nhanh, vui lòng chờ một chút" }));
          }
        }
        const { action, cardId, targetCardId, targetSeat, targetSeat2, targetSeats, recast, skillId, accepted, cardIds, players, modeId, expectedVersion, userId, userName, query, requestId, accept } = payload;
        const requestedRoomId = String(payload.roomId || "");
        const roomId = resolveMatchmakingRoomId(requestedRoomId);
        const requestSeat = normalizeSeat(payload.seat);

        // Gate trung tâm: mọi hành động chơi (trận/campaign/pick/hover/check/abandon)
        // kiểm lại tài khoản/pháp lý, cache 10 giây/socket tránh dội DB.
        if (!["PING","CLIENT_CAPS","CAMPAIGN_UNSUBSCRIBE","CHAT_UNSUBSCRIBE"].includes(action)) {
          const gateId = socket.verifiedAccountId || campaignAccount?.$id
            || rooms.get(roomId)?.draft?.slots?.find((x)=>x.seat===currentSeat)?.accountId || "";
          if (gateId) {
            const cache = socket._gateCache;
            if (!cache || cache.id !== gateId || Date.now() - cache.at > 10000) {
              const _g = await accountGate({$id:String(gateId), authIssuedAt: socket.verifiedAccountId===String(gateId) ? socket.verifiedAuthIssuedAt : undefined}, "ws_action");
              socket._gateCache = { id: gateId, at: Date.now(), blocked: _g };
              if (_g) {
                socket.send(JSON.stringify({type:"LEGAL_BLOCKED", error:_g.error, code:_g.code, legal:_g.legal}));
                socket.close(4003, "legal_blocked");
                return;
              }
            } else if (cache.blocked) {
              socket.send(JSON.stringify({type:"LEGAL_BLOCKED", error:cache.blocked.error, code:cache.blocked.code}));
              socket.close(4003, "legal_blocked");
              return;
            }
          }
        }
        if (action.startsWith("CAMPAIGN_")) {
          if (isCampaignWsAction(action)) {
            socket.send(JSON.stringify({ type: "CAMPAIGN_ERROR", error: CAMPAIGN_DISABLED_ERROR, code: CAMPAIGN_DISABLED_CODE, campaignEnabled: false }));
            return;
          }
          try {
            if (!campaignRuntime && action !== "CAMPAIGN_UNSUBSCRIBE") throw Error(CAMPAIGN_DISABLED_ERROR);
            if (action === "CAMPAIGN_UNSUBSCRIBE") {
              await leaveCampaign();
            } else if (action === "CAMPAIGN_SUBSCRIBE") {
              const account = await guildAccount(payload.accountJwt);
              if(account?.$id&&guildDb) await backfillDisplayName(guildDb,account,accountIsAdmin(account));
              if (!account?.$id) throw Error("Vui lòng đăng nhập lại.");
              { const _g = await accountGate(account, "campaign"); if (_g) throw Error(_g.error || "Tài khoản bị khóa."); }
              if (socket.readyState !== WebSocket.OPEN) return;
              if (campaignAccount && campaignAccount.$id !== account.$id) await leaveCampaign();
              { const _m=await guildDb.get("guild_members",account.$id); account.heroLevels=normalizeHeroLevels(_m?.heroLevels); }
              campaignAccount = account; campaignSockets.set(account.$id, socket); socket.verifiedAccountId = account.$id; socket.verifiedAuthIssuedAt = account.authIssuedAt || 0;
              await campaignRuntime.subscribe(account, campaignListener, payload.province);
              if (socket.readyState !== WebSocket.OPEN) { await leaveCampaign(); return; }
              // Same account binding as the 2v2 draft; refresh it periodically.
              if (campaignLease) clearTimeout(campaignLease);
              campaignLease = setTimeout(() => { void leaveCampaign().catch(console.error); }, 12 * 60 * 1000);
            } else {
              if (!campaignAccount) throw Error("Cần kết nối lại trận xuất chinh.");
              { const _m=await guildDb.get("guild_members",campaignAccount.$id); campaignAccount.heroLevels=normalizeHeroLevels(_m?.heroLevels); }
              const reply = await campaignRuntime.action(campaignAccount, { ...payload, action: "campaign_act" });
              socket.send(JSON.stringify({ type: "CAMPAIGN_STATE", reply, actionComplete: true }));
            }
          } catch (error) {
            let reply;
            if (action === "CAMPAIGN_ACTION" && campaignAccount) {
              reply = await campaignRuntime.action(campaignAccount, { action:"campaign_view", activeBattle:true }).catch(() => null);
            }
            socket.send(JSON.stringify({ type: "CAMPAIGN_ERROR", error: error.message, reply }));
          }
          return;
        }

        if (isCampaignMode(modeId) || isCampaignMode(payload.mode) ||
            isCampaignMode(rooms.get(roomId)?.draft?.modeId) || isCampaignMode(rooms.get(roomId)?.state?.modeId)) {
          return socket.send(JSON.stringify({ type: "ERROR", error: CAMPAIGN_DISABLED_ERROR, code: CAMPAIGN_DISABLED_CODE, campaignEnabled: false }));
        }
        if (action === "CLIENT_CAPS") {
          const ack = clientCapsPolicy(payload, { CLIENT_MIN_VERSION: envGet("CLIENT_MIN_VERSION"),
            CLIENT_LATEST_VERSION: envGet("CLIENT_LATEST_VERSION"),
            CLIENT_UPDATE_GRACE_UNTIL: envGet("CLIENT_UPDATE_GRACE_UNTIL") });
          socket.capsTimer = ack.timer; socket.capsGzip = ack.gzipState; socket.capsDraftGzip = ack.draftGzip;
          socket.capsDelta = ack.delta; socket.capsBinary = ack.binary; socket.capsStaticCatalog = ack.staticCatalog;
          egressWiring.reset(socket); // khai lai caps -> bo baseline delta cu
          socket.clientVersion = ack.clientVersion;
          try { if (socket.capsConnId) capsMeter.declareCaps(socket.capsConnId, payload, Date.now(),
            { build: ack.clientVersion === null ? null : String(ack.clientVersion) }); } catch {}
          return socket.send(JSON.stringify(ack)); // ép cập nhật mềm: không ngắt kết nối
        }
        if (action === "MATCHMAKING_START") {
          registerMatchmakingSocket(socket);
          // Rank/active chỉ từ server: JWT xác thực + pvpRank PvP trong guild_members.
          // rankPoints client gửi trong payload bị bỏ qua hoàn toàn.
          const mmMode = String(payload.modeId || payload.mode || "2v2");
          if (PVP_MODES.has(mmMode) && !payload.accountJwt) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Cần đăng nhập xác thực để xếp trận PvP", code: "auth_required" }));
          }
          if (payload.accountJwt) {
            const account = await guildAccount(payload.accountJwt).catch(() => null);
            if (PVP_MODES.has(mmMode) && !account?.$id) {
              return socket.send(JSON.stringify({ type: "ERROR", error: "Cần đăng nhập xác thực để xếp trận PvP", code: "auth_required" }));
            }
              if(account?.$id&&guildDb) await backfillDisplayName(guildDb,account,accountIsAdmin(account));
            if (account?.$id) {
              const _g = await accountGate(account, "matchmaking", payload.modeId || payload.mode || "");
              if (_g) return socket.send(JSON.stringify({ type: "ERROR", ..._g }));
              noteActivePlayer(account.$id); presenceTracker.setFlags(account.$id,{inMatchmaking:true});
              const member = guildDb ? await guildDb.get("guild_members", account.$id).catch(() => null) : null;
              if (member) { noteVerifiedRank(account.$id, member.pvpRank || 0);
                if (payload.userId && String(payload.userId) === String(account.$id)) noteVerifiedRank(payload.userId, member.pvpRank || 0); // alias khóa JWT
              }
            }
          }
          const _req = dynastyRequired(mmMode);
          return socket.send(JSON.stringify({ type: "MATCHMAKING_ACK", active: true, waitPerPlayerSec: MATCHMAKING_WAIT_PER_PLAYER_SEC, waitMaxSec: MATCHMAKING_WAIT_MAX_SEC, waitBudgetSec: matchmakingWaitBudgetSec(1, mmMode),
            npcFill: { auto: true, prompt: null, canXacNhan: false, hoiChoThem: false },
            graceSec: DYNASTY_GRACE_CONFIG.graceSec,
            grace: { ...DYNASTY_GRACE_CONFIG, appliesTo: [...DYNASTY_GRACE_CONFIG.appliesTo] },
            ...(_req ? { rewardPreview: dynastyRewardPreview({ required: _req, humanWaiting: 0 }) } : {}) }));
        }
        if (action === "MATCHMAKING_STOP") {
          unregisterMatchmakingSocket(socket);
          if (socket.socialUserId) presenceTracker.setFlags(socket.socialUserId,{inMatchmaking:false});
          return socket.send(JSON.stringify({ type: "MATCHMAKING_ACK", active: false }));
        }

        if (action.startsWith("CHAT_")) {
          if (payload.channel === "lobby") {
            const operation = lobbyChatQueue.then(() => handleChat(socket, payload, currentRoomId, currentSeat));
            lobbyChatQueue = operation.catch(() => {});
            return operation;
          }
          return handleChat(socket, payload, currentRoomId, currentSeat);
        }

        if (SOCIAL_ACTIONS.has(action)) {
          // JWT bắt buộc: userId lấy từ JWT, không tin client tự khai (chống mạo danh).
          const socialAccount = payload.accountJwt ? await guildAccount(payload.accountJwt).catch(() => null) : null;
              if(socialAccount?.$id){if(guildDb) await backfillDisplayName(guildDb,socialAccount,accountIsAdmin(socialAccount)); const _dg=await accountGate(socialAccount,"ws"); if(_dg) return socket.send(JSON.stringify({type:"ERROR",error:_dg.error||"Tài khoản đang chờ xóa."}));}
          if (!socialAccount) return sendSocialError(socket, "Cần đăng nhập xác thực để dùng bạn bè");
          const socialId = socialAccount.$id;
          await ensureFriendsLoaded(socialId);
          const resolvedName = await resolveAccountDisplayName(socialAccount);
          const name = resolvedName.name;
          if (action === "SOCIAL_REGISTER") {
            const level = Math.min(30, Math.max(1, Number(payload.level) || 1));
            const previous = socialProfiles.get(socialId);
            socialProfiles.set(socialId, {
              userId: socialId,
              userName: name,
              previousName: resolvedName.previousName,
              previousNameUntil: resolvedName.previousNameUntil,
              isAdmin: resolvedName.isAdmin,
              nameVerified: true,
              level: level || previous?.level || 1,
              exp: payload.exp !== undefined ? Number(payload.exp) : (previous?.exp || 0),
              title: String(payload.title !== undefined ? payload.title : (previous?.title || "")), titles: normalizeTitles(payload.titles !== undefined ? payload.titles : (previous?.titles || [])),
              profileBg: Number(payload.profileBg !== undefined ? payload.profileBg : (previous?.profileBg || 0)),
              avatarFrame: normalizeFrame(payload.avatarFrame ?? previous?.avatarFrame),
              profileBgSkinId: previous?.profileBgSkinId || "default",
              rankIndex: payload.rankIndex !== undefined ? Number(payload.rankIndex) : (previous?.rankIndex || 0),
              rankStars: payload.rankStars !== undefined ? Number(payload.rankStars) : (previous?.rankStars || 0),
              rankAcc: payload.rankAcc !== undefined ? Number(payload.rankAcc) : (previous?.rankAcc || 0),
              militaryPoints: payload.militaryPoints !== undefined ? Number(payload.militaryPoints) : (previous?.militaryPoints || 0),
              wins: payload.wins !== undefined ? Number(payload.wins) : (previous?.wins || 0),
              losses: payload.losses !== undefined ? Number(payload.losses) : (previous?.losses || 0),
              generalsCount: payload.generalsCount !== undefined ? Number(payload.generalsCount) : (previous?.generalsCount || 1),
              socket
            });
            if (previous?.socket && previous.socket !== socket) previous.socket = null;
            socket.socialUserId = socialId; presenceTracker.attach(socialId, socket); refreshPresenceFlags(socialId);
            // Gắn quyền admin đã xác thực từ JWT Appwrite (nếu khớp tài khoản);
            // không có JWT/không khớp thì fail-closed ở trần chat thường.
            socket.verifiedAccountId = "";
            socket.verifiedIsAdmin = false;
            if (payload.accountJwt) await verifySocketAccount(socket, payload.accountJwt, socialId);
            socket.send(JSON.stringify({ type: "SOCIAL_REGISTERED", ...socialSnapshot(socialId) }));
            return;
          }
          if (action === "FRIEND_LIST") {
            await Promise.all([...socialFriendSet(socialId)].map(async fid => { const pr=presenceTracker.get(fid); if(!pr.online && pr.lastSeenAt==null) presenceTracker.hydrateLastSeen(fid, await loadLastSeenAt(guildDb,fid).catch(()=>null)); }));
            socket.send(JSON.stringify({ type: "FRIEND_LIST_UPDATE", ...socialSnapshot(socialId) }));
            return;
          }
          if (action === "FRIEND_SEARCH") {
            const rawQuery = String(query || "").trim();
            const queryNorm = foldVietnamese(rawQuery);
            if (!queryNorm) {
              socket.send(JSON.stringify({ type: "FRIEND_SEARCH_RESULT", results: [], query: rawQuery }));
              return;
            }
            if (Date.now() - lastSocialAppwriteSync > 30 * 60 * 1000) {
              await syncSocialProfilesFromAppwrite();
            }
            const tokens = queryNorm.split(/\s+/).filter(Boolean);

            const scored = [];
            for (const profile of socialProfiles.values()) {
              if (profile.userId === socialId) continue;
              if (!socialGate(actorFromUid(profile.userId), "friend_search").allow) continue; // DD66
              const name = String(profile.userName || "");
              const uid = String(profile.userId || "");
              const nameNorm = foldVietnamese(name);
              const uidNorm = foldVietnamese(uid);
              const lvlNorm = `lv${profile.level || 1}`;
              const isOnline = profile.socket?.readyState === WebSocket.OPEN;

              let score = 0;
              // 1. Exact matches
              if (nameNorm === queryNorm) score += 1000;
              else if (uidNorm === queryNorm) score += 950;
              // 2. Starts with query
              else if (nameNorm.startsWith(queryNorm)) score += 800;
              else if (uidNorm.startsWith(queryNorm)) score += 750;
              // 3. Substring full query
              else if (nameNorm.includes(queryNorm)) score += 600;
              else if (uidNorm.includes(queryNorm)) score += 550;
              // 4. Any word starts with query
              else {
                const words = nameNorm.split(/\s+/);
                if (words.some((w) => w.startsWith(queryNorm))) {
                  score += 500;
                }
              }

              // 5. Multi-token match (word order independent)
              if (tokens.length > 1) {
                const matchedTokens = tokens.filter((t) => nameNorm.includes(t) || uidNorm.includes(t) || lvlNorm.includes(t));
                if (matchedTokens.length === tokens.length) {
                  score += 450;
                } else if (matchedTokens.length > 0) {
                  score += matchedTokens.length * 70;
                }
              }

              // 6. Direct accented match bonus
              const lowerRaw = rawQuery.toLowerCase();
              if (name.toLowerCase().includes(lowerRaw)) {
                score += 40;
              }

              if (score > 0) {
                if (isOnline) score += 50; // Online bonus
                score -= Math.min(25, Math.floor(name.length / 2));
                scored.push({ profile, score });
              }
            }

            scored.sort((a, b) => b.score - a.score);
            const results = scored.slice(0, 25).map((item) => socialProfile(item.profile.userId, socialId));
            socket.send(JSON.stringify({ type: "FRIEND_SEARCH_RESULT", results, query: rawQuery }));
            return;
          }
          if (["FRIEND_REMOVE","FRIEND_BLOCK","FRIEND_UNBLOCK","FRIEND_INVITE_ROOM"].includes(action)) {
            const targetId = socialUserId(payload.targetUserId);
            if (!targetId || targetId === socialId) return sendSocialError(socket, "Người chơi không hợp lệ");
            globalThis.__blocked = globalThis.__blocked || new Map();
            if (!globalThis.__blocked.has(socialId)) { const sv0 = await loadFriends(guildDb, socialId); globalThis.__blocked.set(socialId, new Set(sv0.blocked || [])); }
            const blocked = globalThis.__blocked.get(socialId);
            if (action === "FRIEND_INVITE_ROOM") {
              if (!socialGate(actorFromUid(targetId), "room_invite", "send_invite").allow) return sendSocialError(socket, "NPC không nhận lời mời phòng"); // DD66
              await ensureFriendsLoaded(targetId);
              const tp = socialProfiles.get(targetId);
              const roomCode = String(payload.code || customRoomStore.getUserRoomCode(socialId) || "");
              const room = roomCode ? customRoomStore.getRoom(roomCode) : null;
              const slots = room?.slots || [];
              const targetBlocked = await loadFriends(guildDb, targetId).catch(() => ({ blocked: [] }));
              refreshPresenceFlags(targetId);
              const result = friendInviteEngine.execute({
                authenticated: true,
                inviter: { userId: socialId, userName: name },
                target: { userId: targetId, userName: tp?.userName },
                isFriend: socialFriendSet(socialId).has(targetId),
                blockedEitherWay: blocked.has(targetId) || (targetBlocked.blocked || []).includes(socialId),
                room: room ? { roomId: room.code, code: room.code, state: room.status,
                  inviterInRoom: slots.some(x => !x.isEmpty && x.userId === socialId),
                  targetInRoom: slots.some(x => !x.isEmpty && x.userId === targetId),
                  hasFreeSeat: slots.some(x => x.isEmpty) } : null,
                requestRoomId: payload.roomId || payload.code, requestCode: payload.code,
                targetPresence: presenceTracker.get(targetId)
              }, (msg) => {
                if (tp?.socket?.readyState !== WebSocket.OPEN) return false;
                tp.socket.send(JSON.stringify(msg)); return true;
              });
              socket.send(JSON.stringify(result.reply));
              return;
            }
            if (action === "FRIEND_BLOCK") { blocked.add(targetId);
              for (const r of socialRequests.values()) if (r.status === "PENDING" && ((r.fromUserId===socialId&&r.toUserId===targetId)||(r.fromUserId===targetId&&r.toUserId===socialId))) r.status = "DECLINED"; }
            if (action === "FRIEND_UNBLOCK") blocked.delete(targetId);
            if (action === "FRIEND_REMOVE" || action === "FRIEND_BLOCK") {
              await ensureFriendsLoaded(targetId);
              socialFriendSet(socialId).delete(targetId);
              socialFriendSet(targetId).delete(socialId);
              { const svT = await loadFriends(guildDb, targetId);
              await saveFriends(guildDb, targetId, { exact: true, friends: [...socialFriendSet(targetId)],
                incoming: (svT.incoming||[]).filter(r=>r.fromUserId!==socialId) }); }
            }
            await saveFriends(guildDb, socialId, { exact: ["FRIEND_REMOVE","FRIEND_BLOCK"].includes(action), friends: [...socialFriendSet(socialId)],
              incoming: [...socialRequests.values()].filter(r => r.toUserId === socialId && r.status === "PENDING"),
              blocked: [...blocked] });
            socket.send(JSON.stringify({ type: "FRIEND_LIST_UPDATE", ...socialSnapshot(socialId), blocked: [...blocked] }));
            return;
          }
          if (action === "FRIEND_REQUEST") {
            const targetId = socialUserId(payload.targetUserId);
            if (!targetId || targetId === socialId) return sendSocialError(socket, "Người chơi không hợp lệ");
            if (!socialGate(actorFromUid(targetId), "friend_requests", "send_friend_request").allow) return sendSocialError(socket, "NPC không kết bạn được"); // DD66
            if (!socialProfiles.has(targetId) && Date.now() - lastSocialAppwriteSync > 30 * 60 * 1000) {
              await syncSocialProfilesFromAppwrite();
            }
            if (!socialProfiles.has(targetId)) return sendSocialError(socket, "Không tìm thấy người chơi này");
            await ensureFriendsLoaded(targetId);
            if (socialFriendSet(socialId).has(targetId)) return sendSocialError(socket, "Hai người đã là bạn");
            { const svB = await loadFriends(guildDb, targetId);
              const svA = await loadFriends(guildDb, socialId);
              if ((svB.blocked || []).includes(socialId) || (svA.blocked || []).includes(targetId)) return sendSocialError(socket, "Không thể gửi lời mời"); }
            const duplicate = Array.from(socialRequests.values()).find((r) => r.status === "PENDING" && r.fromUserId === socialId && r.toUserId === targetId);
            if (!duplicate) {
              const reverse = Array.from(socialRequests.values()).find((r) => r.status === "PENDING" && r.fromUserId === targetId && r.toUserId === socialId);
              if (reverse) {
                reverse.status = "ACCEPTED";
                socialFriendSet(socialId).add(targetId);
                socialFriendSet(targetId).add(socialId);
              } else {
                const senderProfile = socialProfiles.get(socialId);
                const newRequest = {
                  requestId: "fr_" + Date.now().toString(36) + Math.floor(Math.random()*1e9).toString(36),
                  fromUserId: socialId,
                  fromUserName: name,
                  fromUserLevel: senderProfile?.level || 1,
                  toUserId: targetId,
                  status: "PENDING"
                };
                socialRequests.set(newRequest.requestId, newRequest);
              }
            }
            await saveFriends(guildDb, socialId, { friends: [...socialFriendSet(socialId)],
              incoming: [...socialRequests.values()].filter(r => r.toUserId === socialId && r.status === "PENDING") });

            await saveFriends(guildDb, targetId, { friends: [...socialFriendSet(targetId)],
              incoming: [...socialRequests.values()].filter(r => r.toUserId === targetId && r.status === "PENDING") });
            sendSocialSnapshot(socialId); sendSocialSnapshot(targetId);
            return;
          }
          if (action === "FRIEND_RESPOND") {
            const request = socialRequests.get(String(requestId || ""));
            if (!request || request.toUserId !== socialId || request.status !== "PENDING") return sendSocialError(socket, "Lời mời không còn hiệu lực");
            { const svR = await loadFriends(guildDb, socialId);
              if ((svR.blocked || []).includes(request.fromUserId)) { request.status = "DECLINED"; return sendSocialError(socket, "Lời mời không còn hiệu lực"); } }
            await ensureFriendsLoaded(request.fromUserId);
            request.status = accept === true ? "ACCEPTED" : "DECLINED";
            if (accept === true) {
              socialFriendSet(socialId).add(request.fromUserId);
              socialFriendSet(request.fromUserId).add(socialId);
            }
            await saveFriends(guildDb, socialId, { friends: [...socialFriendSet(socialId)],
              incoming: [...socialRequests.values()].filter(r => r.toUserId === socialId && r.status === "PENDING") });

            await saveFriends(guildDb, request.fromUserId, { friends: [...socialFriendSet(request.fromUserId)],
              incoming: [...socialRequests.values()].filter(r => r.toUserId === request.fromUserId && r.status === "PENDING") });
            sendSocialSnapshot(socialId); sendSocialSnapshot(request.fromUserId);
            return;
          }
        }

        if (CUSTOM_ROOM_ACTIONS.has(action)) {
          const roomAccount = payload.accountJwt ? await guildAccount(payload.accountJwt).catch(() => null) : null;
              if(roomAccount?.$id){if(guildDb) await backfillDisplayName(guildDb,roomAccount,accountIsAdmin(roomAccount)); const _dg=await accountGate(roomAccount,"ws"); if(_dg) return socket.send(JSON.stringify({type:"ERROR",error:_dg.error||"Tài khoản đang chờ xóa."}));}
          if (!roomAccount) return sendCustomRoomError(socket, "Cần đăng nhập xác thực để dùng phòng tùy chỉnh");
          const actorId = roomAccount.$id;
          const actorMember = {
            userId: actorId,
            userName: (await resolveAccountDisplayName(roomAccount)).name,
            isAdmin: accountIsAdmin(roomAccount),
            nameCode: displayNameCode(roomAccount.$id),
            previousName: (await resolveAccountDisplayName(roomAccount)).previousName,
            level: Number(payload.level) || 1,
            rankIndex: Number(payload.rankIndex) || 0,
            rankStars: Number(payload.rankStars) || 0,
            rankPoints: Number(payload.rankPoints) || 0,
            title: String(payload.title || ""),
            profileBg: Number(payload.profileBg) || 0,
            avatarFrame: normalizeFrame(payload.avatarFrame ?? payload.avatar_frame),
            profileBgSkinId: "default",
            socket,
          };

          refreshPresenceFlags(actorId);
          if (action === "CUSTOM_ROOM_CREATE") {
            const res = customRoomStore.createRoom(actorMember, payload.modeId || "2v2");
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            if (res.previous?.removed && res.previous.room) broadcastCustomRoomState(res.previous.room);
            broadcastCustomRoomState(res.room);
            return;
          }
          if (action === "CUSTOM_ROOM_JOIN") {
            const res = customRoomStore.joinRoom(payload.code, actorMember);
            if (res.previous?.removed && res.previous.room) broadcastCustomRoomState(res.previous.room);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            broadcastCustomRoomState(res.room);
            return;
          }
          if (action === "CUSTOM_ROOM_SET_READY") {
            const res = customRoomStore.setReady(payload.code, actorId, payload.ready);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            broadcastCustomRoomState(res.room);
            return;
          }
          if (action === "CUSTOM_ROOM_SET_MODE") {
            const res = customRoomStore.setMode(payload.code, actorId, payload.modeId);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            broadcastCustomRoomState(res.room);
            return;
          }
          if (action === "CUSTOM_ROOM_KICK") {
            const res = customRoomStore.kickMember(payload.code, actorId, payload.slotNumber);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            if (res.kickedSocket?.readyState === WebSocket.OPEN) {
              res.kickedSocket.send(JSON.stringify({ type: "CUSTOM_ROOM_CLOSED", code: res.room?.code || String(payload.code || ""), reason: "Chủ phòng đã mời bạn ra khỏi phòng" }));
            }
            if (res.room) broadcastCustomRoomState(res.room);
            return;
          }
          if (action === "CUSTOM_ROOM_LEAVE") {
            const res = customRoomStore.leaveRoom(actorId, payload.code || "");
            if (res.removedSocket?.readyState === WebSocket.OPEN) {
              res.removedSocket.send(JSON.stringify({ type: "CUSTOM_ROOM_CLOSED", code: res.code || "", reason: "Bạn đã rời phòng" }));
            }
            if (res.room) broadcastCustomRoomState(res.room);
            return;
          }
          if (action === "CUSTOM_ROOM_START") {
            const res = customRoomStore.startRoom(payload.code, actorId);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            if (res.kind === "DIRECT_DRAFT") {
              const draftRoom = createDraftRoom(res.matchRoom.roomId, {
                modeId: res.matchRoom.modeId,
                slots: res.matchRoom.slots,
                userId: actorId,
                userName: actorMember.userName,
              }, 1);
              const startedPayload = {
                type: "CUSTOM_ROOM_STARTED",
                code: res.room.code,
                roomId: res.matchRoom.roomId,
                modeId: res.matchRoom.modeId,
                room: {
                  ...res.matchRoom,
                  slots: draftRoom.draft.slots.map((s) => ({
                    seatNumber: s.seat,
                    userId: s.userId,
                    userName: s.userName,
                    rankPoints: 0,
                    isDragon: String(res.matchRoom.modeId || "").startsWith("dynasty_") ? null : s.isDragon,
                    teamId: s.teamId,
                    isAI: s.isAI,
                    isEmpty: false,
                    // Chỉ Vua công khai; vai ẩn của từng người đến qua draft riêng ghế.
                    role: s.role === "KING" ? "KING" : undefined,
                  })),
                },
              };
              broadcastCustomRoomMessage(res.room, startedPayload);
              customRoomStore.finishRoomToLobbyCleanup(res.room.code);
            } else {
              broadcastCustomRoomMessage(res.room, {
                type: "CUSTOM_ROOM_MATCHMAKING",
                code: res.room.code,
                room: customRoomStore.serializeRoom(res.room),
                modeId: res.matchRoom.modeId,
                targetPlayerCount: res.targetPlayerCount,
                hostUserId: res.room.hostUserId,
                matchRoom: res.matchRoom,
              });
            }
            return;
          }
          if (action === "CUSTOM_ROOM_CANCEL_MATCH") {
            const res = customRoomStore.cancelMatchmaking(payload.code, actorId);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            broadcastCustomRoomState(res.room, { returnedFromMatchmaking: true });
            return;
          }
          if (action === "CUSTOM_ROOM_REDIRECT_MATCH") {
            const res = customRoomStore.redirectMatchmaking(payload.code, actorId, payload.newMatchRoomId);
            if (!res.ok) return sendCustomRoomError(socket, res.error);
            broadcastCustomRoomMessage(res.room, {
              type: "CUSTOM_ROOM_PARTY_REDIRECT",
              code: res.room.code,
              matchRoomId: res.matchRoomId,
            });
            return;
          }
        }

        if (!roomId) {
          return socket.send(JSON.stringify({ type: "ERROR", error: "Thiếu roomId" }));
        }

        const isJoinAction = action === "JOIN_ROOM" || action === "INIT_GAME" || action === "JOIN_DRAFT" || action === "RECONNECT_GAME" || action === "CHECK_ACTIVE_MATCH" || action === "ABANDON_MATCH";

        if (isJoinAction) {
          unregisterMatchmakingSocket(socket);
          if (requestSeat === 0) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Ghế không hợp lệ" }));
          }
          // Chuyển sang phòng mới: tháo gỡ socket khỏi phòng cũ một cách sạch sẽ
          if (currentRoomId !== null && currentRoomId !== roomId) {
            const oldRoom = rooms.get(currentRoomId);
            if (oldRoom && oldRoom.sockets && oldRoom.sockets.get(currentSeat) === socket) {
              oldRoom.sockets.delete(currentSeat);
            }
            currentRoomId = null;
            currentSeat = 0;
          }
        } else {
          // Các hành động trong trận (PICK_HERO, PLAY_CARD, ...):
          // Kết nối phải đã tham gia phòng, và không được đổi phòng hoặc ghế khác.
          if (currentRoomId === null) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Kết nối chưa tham gia phòng" }));
          }
          if (roomId !== currentRoomId || (requestSeat !== 0 && requestSeat !== currentSeat)) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Kết nối đã được khóa vào phòng/ghế khác" }));
          }
        }

        // For bound connections, an omitted seat is resolved to the bound
        // identity; a supplied seat was checked above and cannot differ.
        const boundSeat = currentRoomId !== null ? currentSeat : requestSeat;

        let room = rooms.get(roomId);
        if (!room && isJoinAction) room = await restoreBattleRoom(roomId);
        if(action!=="ABANDON_MATCH"&&action!=="CHECK_ACTIVE_MATCH"&&(isCampaignMode(room?.draft?.modeId)||isCampaignMode(room?.state?.modeId)||isCampaignMode(room?.modeId))) return socket.send(JSON.stringify({type:"ERROR",...campaignDisabledReply()}));

        // A. KHỞI TẠO HOẶC THAM GIA PHÒNG CHỌN TƯỚNG
        if (action === "JOIN_DRAFT") {
          const draftAccount = payload.accountJwt ? await guildAccount(payload.accountJwt).catch(() => null) : null;
          if (!draftAccount?.$id) return socket.send(JSON.stringify({ type: "ERROR", error: "Cần đăng nhập xác thực để chọn tướng" }));
          if(guildDb) await backfillDisplayName(guildDb, draftAccount, accountIsAdmin(draftAccount));
          const serverDraftMode = room?.draft?.modeId || matchmakingQueue.startedRoster(roomId)?.modeId || payload.modeId || "2v2";
          const wsGate = await accountGate(draftAccount, "join_draft", serverDraftMode);
          if (wsGate) return socket.send(JSON.stringify({ type: "ERROR", ...wsGate }));
          const customMatch = /^rc_(\d{6})_/.exec(roomId);
          if (customMatch) customRoomStore.finishRoomToLobbyCleanup(customMatch[1]);
          if (!getModeRules(payload.modeId || "2v2")) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Chế độ chơi không hợp lệ" }));
          }
          const requestedSeatCount = draftSeatCount(String(payload.modeId || "2v2"));
          const draftShapeChanged = !!room?.draft && (String(room.draft.modeId || "2v2") !== String(payload.modeId || "2v2") || room.draft.slots.length !== requestedSeatCount);
          const activeBattle = room?.draft?.isCompleted && room.state && room.state.status !== "FINISHED";
          if (payload.resume === true && !room) {
            return socket.send(JSON.stringify({ type: "ERROR", code: "RESUME_NOT_FOUND", error: "Phòng chọn tướng dang dở không còn trên máy chủ. Hãy về sảnh để tìm trận mới." }));
          }
          // A reconnect must resume the same draft. Recreating a room merely
          // because every socket was briefly closed resets already locked picks
          // and makes the player choose a hero again.
          const mmRoster = matchmakingQueue.startedRoster(roomId);
          if (mmRoster && !mmRoster.slots.some(x => !x.isAI && mmMatchesAccount(draftAccount, x.userId)))
            return socket.send(JSON.stringify({ type: "ERROR", error: "Tài khoản không thuộc phòng ghép trận" }));
          const hasRealSeat = room?.draft?.slots?.some((x) => isRealDraftIdentity(x.userId, x.userName)); const fresh = !room || (!activeBattle && !hasRealSeat && (draftShapeChanged || room.draft?.isCompleted));
          if (fresh) room = createDraftRoom(roomId, mmRoster ? { ...payload, modeId: mmRoster.modeId, slots: mmRoster.slots } : payload, boundSeat);
          if (!room?.draft) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Không thể khởi tạo phòng chọn tướng" }));
          }
          // Promote real identities from late join payloads over temporary AI placeholders.
          // Không gộp slots client: gói bị chặn không được đổi danh tính ghế.
          const draftSeat = resolveDraftSeat(room, currentSeat || boundSeat || requestSeat, payload, socket);
          if (!draftSeat) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Phòng đã đủ 4 ghế" }));
          }
          const slot = room.draft.slots.find((entry) => entry.seat === draftSeat);
          if ((slot?.accountId && slot.accountId !== draftAccount.$id) || (isRealDraftIdentity(slot?.userId, slot?.userName) && !accountMatchesUserId(draftAccount, slot.userId))) return socket.send(JSON.stringify({ type: "ERROR", error: "Ghế chọn tướng không thuộc tài khoản" }));
          if (!slot) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Ghế không thuộc phòng chọn tướng" }));
          }
          let verifiedAdmin = socket.verifiedIsAdmin === true
            && accountMatchesUserId({ $id: socket.verifiedAccountId }, payload.userId);
          if (payload.accountJwt && !slot.isLocked) {
            const account=await verifySocketAccount(socket, payload.accountJwt, payload.userId);
            if(account) {
              slot.accountId=account.$id;
              slot.accountUserId=payload.userId;
              verifiedAdmin = accountIsAdmin(account); // admin email 221-224 đã xác thực cũng full 110
              if(guildDb && room.draft.modeId==="boss_coop") {
                try { slot.bossPoints=(await guildAction(guildDb,account,{action:"view"})).bossPoints; } catch { slot.bossPoints=0; }
              }
            }
          }
          if (room.draft.modeId==="guild_boss_solo") {
              const info=guildDb&&slot.accountId?await guildBossAttemptInfo(guildDb,{uid:slot.accountId,attemptId:String(payload.guildBossAttemptId||"")}).catch(()=>null):null;
              if(!info) return socket.send(JSON.stringify({type:"ERROR",error:"Lượt boss Quân Đoàn không hợp lệ hoặc đã dùng"}));
              room.draft.guildBossAttemptId=String(payload.guildBossAttemptId); room.draft.guildBossTier=info.tier;
              room.draft.bossId=["HO_YEU","GIAO_LONG","KY_LAN","PHUNG_HOANG","LONG_VUONG"][Math.max(0,Math.min(4,info.tier-1))];
              { const bs=room.draft.slots.find(x=>x.seat===2); if(bs){ bs.bossId=room.draft.bossId; bs.heroName=GUILD_BOSSES[room.draft.bossId].name; bs.maxHp=GUILD_BOSSES[room.draft.bossId].hp; bs.hp=bs.maxHp; bs.startingHp=bs.maxHp; } }
            }
            if (room.draft.modeId==="boss_coop" && Array.isArray(payload.pveRelics)) slot.pveRelics=payload.pveRelics.slice(0,2);
          if (payload.userId) slot.userId = String(payload.userId);
          const _resolvedName = await resolveAccountDisplayName(draftAccount);
          slot.userName = _resolvedName.name;
          slot.previousName = _resolvedName.previousName;
          slot.isAdmin = accountIsAdmin(draftAccount);
          const wasAdmin = slot.isAdmin === true;
          // Không tin payload.isAdmin: chỉ JWT Appwrite đã xác thực mới là admin.
          slot.isAdmin = verifiedAdmin;
                    if (payload.equippedSkins && typeof payload.equippedSkins === "object") {
            slot.equippedSkins = sanitizeEquippedSkinsMap(payload.equippedSkins);
          }
          // Skin Đặc Biệt thưởng cấp chỉ từ sổ server, client không tự khai.
          if (guildDb && draftAccount?.$id) {
            const lvlMember = await guildDb.transaction(async tx => await tx.get("guild_members", draftAccount.$id)).catch(() => null);
            if (true) {
              slot.serverOwnedHeroIds = accountIsAdmin(draftAccount) ? pool100HeroIds() : (Array.isArray(lvlMember?.ownedHeroes)?[...new Set(lvlMember.ownedHeroes.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(id=>Number.isInteger(id)&&id>=1&&id<=MAX_HERO_ID))]:[]);
              slot.availableHeroIds = Array.from(new Set([...(slot.availableHeroIds||[]), ...slot.serverOwnedHeroIds]));
              slot.candidateHeroIds = [];
            }
            slot.serverOwnedSkins=Array.isArray(lvlMember?.skins)?lvlMember.skins:[];slot.equippedSkins = Object.fromEntries(Object.entries(slot.equippedSkins||{}).filter(([hid,skinId])=>(slot.serverOwnedHeroIds.includes(Number(hid))||freeWeeklyHeroIds().includes(Number(hid)))&&(slot.isAdmin||slot.serverOwnedSkins.includes(skinId))));
            slot.heroLevels = (lvlMember?.heroLevels && typeof lvlMember.heroLevels === "object" && !Array.isArray(lvlMember.heroLevels)) ? sanitizeHeroLevelsMap(lvlMember.heroLevels) : {};
            for (const [hid, skinId] of Object.entries(lvlMember?.equippedSkins || {})) {
              if ((lvlMember.skins || []).includes(skinId) && (slot.serverOwnedHeroIds.includes(Number(hid))||freeWeeklyHeroIds().includes(Number(hid))) && normalizeHeroSkinId(skinId,Number(hid))===skinId)
                (slot.equippedSkins ||= {})[String(Number(hid))] = skinId;
            }
          } else { slot.serverOwnedSkins=[]; if(!slot.isAdmin) slot.equippedSkins={}; }
          if (payload.masteryByHero) slot.masteryByHero = cleanDraftMastery(payload.masteryByHero);
          if (wasAdmin !== slot.isAdmin && !slot.isLocked) slot.candidateHeroIds = [];
          // Payload availableHeroIds không ghi đè sổ server; bể luôn sinh phía server.
          slot.availableHeroIds = Array.from(new Set([...(slot.serverOwnedHeroIds || []), ...freeWeeklyHeroIds()]));
          generate2v2RoundPools(room.draft, room.draft.round || 1);
          slot.isAI = false;
          room.draft.revision = (room.draft.revision || 0) + 1;
          currentRoomId = roomId;
          try { if (socket.capsConnId) capsMeter.setInMatch(socket.capsConnId, true); } catch {}
          currentSeat = draftSeat;
          bindSocket(room, currentSeat, socket);
          room.lastActivity = Date.now();
          scheduleBattleSave(room, roomId);
          const snapshot = sanitizeDraftMessageForClient(
            draftMessage(roomId, room.draft, room), draftSeat, room.draft.modeId
          );
          const joinedMsg = { ...snapshot, type: "DRAFT_JOINED", roomId, seat: draftSeat, assignedSeat: draftSeat };
          if (socket.capsDraftGzip) {
            const gz = await gzipBase64(JSON.stringify(joinedMsg));
            socket.send(JSON.stringify({ type: "DRAFT_JOINED_GZ", revision: joinedMsg.revision, gz }));
          } else socket.send(JSON.stringify(joinedMsg));
          if (!room.draft.isCompleted && room.draft.slots.every((entry) => entry.isLocked && entry.heroId > 0)) {
            await finishDraftAndStartBattle(roomId, room);
          }
          if (room.draft.isCompleted && room.state) {
            return socket.send(JSON.stringify(sanitizeDraftMessageForClient({
              type: "DRAFT_COMPLETED",
              roomId,
              slots: room.draft.slots,
              battlePlayers: room.state.players,
            }, currentSeat, room.draft.modeId)));
          }
          broadcastRoom(room, draftMessage(roomId, room.draft, room));
          clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft: room.draft });
          return;
        }

        // B. KHÓA TƯỚNG TRONG PHÒNG CHỌN TƯỚNG
        if (action === "PICK_HERO") {
          if (!room?.draft || room.draft.isCompleted) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Không trong giai đoạn chọn tướng" }));
          }
          const is2v2 = !isDynastyDraft(room.draft);
          const dynastyReady = isDynastyDraft(room.draft) && room.draft.slots[0]?.isLocked;
          const requestedSlot = room.draft.slots.find((slot) => slot.seat === boundSeat);
          if (!requestedSlot || requestedSlot.isLocked) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Chưa đến lượt bạn chọn tướng hoặc bạn đã khóa tướng" }));
          }

          const activeSeats = is2v2
            ? (room.draft.activeSeats || [room.draft.slots[0]?.seat || 1])
            : activeDynastyDraftSeats(room.draft, room);
          if (!activeSeats.includes(boundSeat)) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Chưa đến lượt bạn chọn tướng. Đang chờ người khác chọn tướng." }));
          }

          const heroId = Number(payload.heroId || payload.hero_id || 0);
          const adminMayPickExtendedHero = requestedSlot.isAdmin === true;
          if (!Number.isInteger(heroId) || heroId < 1 || heroId > MAX_HERO_ID) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Tướng không hợp lệ" }));
          }
          const selectedHeroIds = lockedHeroIds(room.draft.slots);
          if (selectedHeroIds.includes(heroId)) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Tướng này đã được chọn" }));
          }
          const candidatePool = getCandidateIdsForSlot(requestedSlot, room.draft.modeId);
          if (!isInHeroPool100(heroId) || (!adminMayPickExtendedHero && !isHeroAvailableInMode(heroId, room.draft.modeId))) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Tướng này chưa có trong chế độ này" }));
          }
          if (!candidatePool.includes(heroId)) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Tướng này không nằm trong bể tướng của bạn" }));
          }
          const pickedSlot = requestedSlot;
                    if (payload.equippedSkins && typeof payload.equippedSkins === "object") {
            const serverSpecial = Object.fromEntries(Object.entries(pickedSlot.equippedSkins || {}).filter(([hid,v]) => ((pickedSlot.serverOwnedHeroIds||[]).includes(Number(hid))||freeWeeklyHeroIds().includes(Number(hid))) && (pickedSlot.isAdmin||(pickedSlot.serverOwnedSkins||[]).includes(v))));
            pickedSlot.equippedSkins = { ...Object.fromEntries(Object.entries(sanitizeEquippedSkinsMap(payload.equippedSkins)).filter(([hid,skinId])=>((pickedSlot.serverOwnedHeroIds||[]).includes(Number(hid))||freeWeeklyHeroIds().includes(Number(hid)))&&(pickedSlot.isAdmin||(pickedSlot.serverOwnedSkins||[]).includes(skinId)))), ...serverSpecial };
          }
          const explicitHeroLevel = payload.heroLevel !== undefined ? normalizeHeroLevel(payload.heroLevel) : null;
          const explicitSkinId = (payload.skinId !== undefined || payload.skin_id !== undefined)
            ? normalizeHeroSkinId(payload.skinId ?? payload.skin_id)
            : null;
          if (payload.masteryTier !== undefined) {
            pickedSlot.masteryByHero ??= {};
            pickedSlot.masteryByHero[heroId] = masteryDisplay(payload);
          }
          pickedSlot.heroId = heroId;
          pickedSlot.heroName = String(payload.heroName || getHeroName(heroId));
          pickedSlot.hoverHeroId = 0;
          pickedSlot.hoverHeroName = "";
          applyDraftSlotHeroStats(pickedSlot, heroId, explicitHeroLevel, explicitSkinId);
          pickedSlot.isLocked = true;

          if (is2v2) {
            const activeSeats2v2 = room.draft.activeSeats || [room.draft.slots.find((slot) => !slot.isLocked)?.seat || room.draft.slots[0]?.seat || 1];
            const allActiveLocked = room.draft.slots.filter((s) => activeSeats2v2.includes(s.seat)).every((s) => s.isLocked && s.heroId > 0);
            if (allActiveLocked) {
              const nextIndex = room.draft.slots.findIndex((slot) => slot.seat === boundSeat) + 1;
              if (nextIndex >= 0 && nextIndex < room.draft.slots.length) {
                room.draft.activeSeats = [room.draft.slots[nextIndex].seat];
                if (room.draft.round === 1 && nextIndex >= 2) room.draft.round = 2;
                generate2v2RoundPools(room.draft, room.draft.round);
                room.draft.timer = 40; room.draft.timerStartAt = Date.now(); room.draft.lastBroadcastTimer = 40;
              }
            }
          } else {
            const prevActiveSeats = room.draft.activeSeats || [];
            room.draft.activeSeats = activeDynastyDraftSeats(room.draft, room);
            const seatsChanged = room.draft.activeSeats.length !== prevActiveSeats.length ||
              room.draft.activeSeats.some((s) => !prevActiveSeats.includes(s));
            if (seatsChanged) {
              generate2v2RoundPools(room.draft, room.draft.round);
              room.draft.round = 2;
              room.draft.timer = 40;
              room.draft.timerStartAt = Date.now();
              room.draft.lastBroadcastTimer = 40;
            }
          }

          room.draft.revision = (room.draft.revision || 0) + 1;
          room.lastActivity = Date.now();
          if (room.draft.slots.every((slot) => slot.isLocked && slot.heroId > 0)) {
            await finishDraftAndStartBattle(roomId, room);
          } else {
            broadcastRoom(room, draftMessage(roomId, room.draft, room));
            clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft: room.draft });
          }
          return;
        }

        // B2. XEM TRƯỚC / RÊ CHUỘT CHỌN TƯỚNG (HOVER PREVIEW SYNC)
        if (action === "HOVER_HERO") {
          if (!room?.draft || room.draft.isCompleted) return;
          const heroId = Number(payload.heroId || payload.hero_id || 0);
          const heroName = String(payload.heroName || getHeroName(heroId) || "");
          const targetSeat = currentSeat || boundSeat || Number(payload.seat || 0);
          const slot = room.draft.slots.find((s) => s.seat === targetSeat);
          const hoverPool = slot ? getCandidateIdsForSlot(slot, room.draft.modeId) : [];
          const hoverValid = slot && hoverPool.includes(heroId);
          if (slot && !slot.isLocked && hoverValid) {
            slot.hoverHeroId = heroId;
            slot.hoverHeroName = heroName;
            if (isDynastyDraft(room.draft)) {
              const owner = room.sockets.get(targetSeat);
              if (owner?.readyState === WebSocket.OPEN) owner.send(JSON.stringify({ type: "DRAFT_HOVER_UPDATE", roomId, seat: targetSeat, heroId, heroName }));
            } else {
              broadcastRoom(room, { type: "DRAFT_HOVER_UPDATE", roomId, seat: targetSeat, heroId, heroName });
            }
            clusterBroadcast({
              type: "DRAFT_HOVER_SYNC",
              roomId,
              seat: targetSeat,
              heroId,
              heroName,
            });
          }
          return;
        }

        // C. KHỞI TẠO HOẶC THAM GIA / KẾT NỐI LẠI PHÒNG ĐẤU
        if (action === "JOIN_ROOM" || action === "INIT_GAME" || action === "RECONNECT_GAME") {
          const joinAccount = payload.accountJwt ? await guildAccount(payload.accountJwt).catch(() => null) : null;
              if(joinAccount?.$id){if(guildDb) await backfillDisplayName(guildDb,joinAccount,accountIsAdmin(joinAccount)); const _dg=await accountGate(joinAccount,"ws"); if(_dg) return socket.send(JSON.stringify({type:"ERROR",error:_dg.error||"Tài khoản đang chờ xóa."}));}
          if (!joinAccount?.$id) return socket.send(JSON.stringify({ type: "ERROR", error: "Cần đăng nhập xác thực để vào trận" }));
          const joinSlot = room?.draft?.slots?.find((x) => x.seat === boundSeat);
          const joinPlayer = room?.state?.players?.find((x) => x.seat === boundSeat);
          const joinOwner = String(joinSlot?.accountId || joinPlayer?.userId || "");
          if (!room || !joinOwner || (joinOwner !== String(joinAccount.$id) && !joinOwner.startsWith(String(joinAccount.$id) + "_"))) return socket.send(JSON.stringify({ type: "ERROR", error: "Ghế không thuộc tài khoản" }));
          const requestedMode = getModeRules(modeId || "2v2");
          const hasFullPlayers = Array.isArray(players) && !!requestedMode
            && players.length >= requestedMode.minPlayers && players.length <= requestedMode.maxPlayers;
          if (payload.resume === true && action !== "INIT_GAME" && (!room || !room.state || room.state.status === "FINISHED")) {
            // Resuming must never silently start a fresh battle over the old
            // one (that reset progression and left the client stuck watching
            // AI). Tell the client plainly so it can return to the lobby.
            return socket.send(JSON.stringify({ type: "ERROR", code: "RESUME_NOT_FOUND", error: "Trận dang dở không còn trên máy chủ. Hãy về sảnh để tìm trận mới." }));
          }
          const forceReinit = hasFullPlayers && !room?.draft && (!room || !room.state);
          room = await ensureLocalRoom(roomId, hasFullPlayers ? players : null, forceReinit, modeId || "2v2");
          if (!room) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Cần đủ thông tin 4 người chơi để khởi tạo phòng" }));
          }

          if (!hasSeat(room.state, boundSeat)) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Ghế không thuộc phòng đấu" }));
          }
          if (currentRoomId !== null) {
            const mappedSocket = room.sockets.get(boundSeat);
            if (mappedSocket && mappedSocket !== socket) {
              return socket.send(JSON.stringify({ type: "ERROR", error: "Kết nối đã bị thay thế, vui lòng kết nối lại" }));
            }
          }
          currentRoomId = roomId;
          try { if (socket.capsConnId) capsMeter.setInMatch(socket.capsConnId, true); } catch {}
          currentSeat = boundSeat;
          bindSocket(room, currentSeat, socket);
          room.lastActivity = Date.now();
          scheduleBattleSave(room, roomId);

          let wasDisconnected = false;
          if (room.state && room.state.status === "PLAYING") {
            const player = room.state.players.find((p) => p.seat === currentSeat);
            if (player) {
              wasDisconnected = Boolean(player.isDisconnected || player.isAiTakeover);
              markReconnected(player);
              // Về trong ân hạn 120 giây của đợt ngắt: giảm 1 bậc cảnh báo
              // bỏ trận trong sổ member (biên lai từng đợt, bền restart).
              if (player.pendingWarningReliefKey && guildDb && joinAccount?.$id
                && PVP_MODES.has(String(room.state.modeId || room.draft?.modeId || modeId || "2v2"))) {
                const reliefKey = (room.state.matchId || roomId) + ":" + currentSeat + ":" + player.pendingWarningReliefKey;
                const relieved = await guildDb.transaction(async tx => {
                  const m = await tx.get("guild_members", joinAccount.$id) || {};
                  const view = reduceAbandonWarning(m, { receiptKey: reliefKey });
                  await tx.put("guild_members", joinAccount.$id, m);
                  return view;
                }).catch((e) => { console.error("[warning relief]", e?.message || e); return null; });
                if (relieved) player.pendingWarningReliefKey = "";
              }
              player.isAI = false; // Người thật đã kết nối, tắt chế độ bot AI hoàn toàn
              // Luôn làm mới lại đồng hồ 40s cho người vừa kết nối lại nếu đang đến lượt/phản ứng của họ,
              // tránh việc AI tự động đánh hộ ngay lập tức do thời gian cũ đã trôi qua khi ngắt mạng
              if (room.state.turnSeat === currentSeat || room.state.waitingTargetSeat === currentSeat) {
                room.state.timerStartAt = Date.now();
                if (room.state.phase === "PLAY") {
                  room.state.turnTimer = 40;
                } else if (room.state.waitingTargetSeat > 0) {
                  room.state.waitingTimer = 40;
                }
              }
              if (wasDisconnected) {
                recordAction(room.state, {
                  type: "PLAYER_RECONNECTED",
                  casterSeat: currentSeat,
                  description: `⚡ <b>${player.generalName}</b> (Ghế ${currentSeat}) đã kết nối lại phòng đấu!`
                });
                room.lastActivity = Date.now();
                broadcastStateUpdate(room, "PLAYER_RECONNECTED");
                clusterBroadcast({
                  type: "GAME_STATE_SYNC",
                  roomId,
                  state: room.state,
                  action: "PLAYER_RECONNECTED",
                });
              }
            }
          }

          // Gửi Snapshot đầy đủ cho người vừa kết nối
          socket.send(JSON.stringify({
            type: "STATE_SNAPSHOT",
            state: sanitizeGameStateForClient(room.state, currentSeat),
            version: room.state.version,
            isReconnected: wasDisconnected,
          }));

          broadcastRoom(room, {
            type: "PLAYER_JOINED",
            seat: currentSeat,
            activeSeats: Array.from(room.sockets.keys()),
            isReconnected: wasDisconnected,
          });
          return;
        }

        if (action === "CHECK_ACTIVE_MATCH" || action === "ABANDON_MATCH") {
          // Lobby popup (Vào trận / Bỏ trận): verify against RAM or the
          // durable copy before the client shows anything, so a stale local
          // save never flashes a popup for a finished/expired match.
          const seat = boundSeat || requestSeat;
          const checkAccount = payload.accountJwt ? await guildAccount(payload.accountJwt).catch(() => null) : null;
              if(checkAccount?.$id) if(guildDb) await backfillDisplayName(guildDb,checkAccount,accountIsAdmin(checkAccount));
          if (!checkAccount?.$id) return socket.send(JSON.stringify({ type: "ERROR", error: "Cần đăng nhập xác thực để kiểm tra/bỏ trận" }));
          const existingRoom = rooms.get(roomId) || await restoreBattleRoom(roomId);
          const draftSlot = existingRoom?.draft?.slots?.find((entry) => entry.seat === seat) || null;
          const player = existingRoom?.state?.players?.find((entry) => entry.seat === seat) || null;
          const ownerId = String(player?.userId || draftSlot?.userId || "");
          const claimedId = String(checkAccount.$id); // actor từ JWT, userId tự khai bị bỏ qua
          const ownerKnown = ownerId && ownerId !== "empty" && !/^(bot_|ai_)/i.test(ownerId);
          const _allOwners=[...(existingRoom?.draft?.slots||[]),...(existingRoom?.state?.players||[])].map(e=>String(e?.userId||"")).filter(x=>x&&x!=="empty"&&!/^(bot_|ai_)/i.test(x)); const ownerMatches = _allOwners.some(x=>x===claimedId||x.startsWith(claimedId+"_")) || (!existingRoom && ownerKnown===false);
          const inDraft = !!existingRoom?.draft && !existingRoom.draft.isCompleted && !!draftSlot && !draftSlot.isAI;
          const inBattle = existingRoom?.state?.status === "PLAYING" && !!player && player.abandoned !== true;
          const hasActive = !!existingRoom && ownerMatches && (inDraft || inBattle) && !(isCampaignMode(existingRoom?.draft?.modeId)||isCampaignMode(existingRoom?.state?.modeId)||isCampaignMode(existingRoom?.modeId));
          if (action === "CHECK_ACTIVE_MATCH") {
            return socket.send(JSON.stringify({
              type: "ACTIVE_MATCH_STATUS",
              roomId,
              active: hasActive,
              seat,
              phase: inDraft ? "draft" : "battle",
              modeId: String(existingRoom?.draft?.modeId || existingRoom?.state?.modeId || modeId || "2v2"),
              lastActivity: Number(existingRoom?.lastActivity) || 0,
              player: hasActive ? {
                generalName: player?.generalName || draftSlot?.heroName || "",
                heroId: Number(player?.heroId || draftSlot?.heroId) || 0,
              } : null,
            }));
          }
          // ABANDON_MATCH: idempotent. A missing/finished room is already
          // abandoned; a live seat becomes AI-controlled (same rule as a
          // disconnect) and is marked abandoned + disconnected so it earns
          // no stay-in-match reward, while teammates/opponents keep playing.
          if ((!existingRoom || existingRoom.state?.status === "FINISHED" || isCampaignMode(existingRoom?.draft?.modeId)||isCampaignMode(existingRoom?.state?.modeId)||isCampaignMode(existingRoom?.modeId)) && ownerMatches) { if(existingRoom)rooms.delete(roomId); else await battleStore.remove(roomId); battleStore.cancel?.(roomId); return socket.send(JSON.stringify({ type: "MATCH_ABANDONED", roomId, seat, alreadyGone: true })); }
          if (!existingRoom || existingRoom.state?.status === "FINISHED" || isCampaignMode(existingRoom?.draft?.modeId)||isCampaignMode(existingRoom?.state?.modeId)||isCampaignMode(existingRoom?.modeId)) { if(!ownerMatches) return socket.send(JSON.stringify({type:"ERROR",error:"Trận dang dở không thuộc tài khoản này"})); if(existingRoom)rooms.delete(roomId);
            
            else await battleStore.remove(roomId); battleStore.cancel?.(roomId);
            let penalty = null;
            if (guildDb && !lockExemptAdmin(checkAccount)) {
              const _m = await guildDb.get("guild_members", checkAccount.$id).catch(() => null);
              if (_m) penalty = penaltyView(_m);
            }
            return socket.send(JSON.stringify({ type: "MATCH_ABANDONED", roomId, seat, alreadyGone: true,
              penalty, ...(penalty || {}) }));
          }
          if (!ownerMatches || (!draftSlot && !player)) {
            return socket.send(JSON.stringify({ type: "ERROR", error: "Trận dang dở không thuộc tài khoản này" }));
          }
          if (existingRoom.sockets?.get(seat) && existingRoom.sockets.get(seat) !== socket) {
            existingRoom.sockets.delete(seat);
          }
          if (currentRoomId === roomId && currentSeat === seat) { currentRoomId = null; currentSeat = 0; }
          if (inBattle && player) {
            player.abandoned = true;
            player.isDisconnected = true;
            player.isAiTakeover = true;
            recordAction(existingRoom.state, {
              type: "PLAYER_ABANDONED",
              casterSeat: seat,
              description: `🏳️ <b>${player.generalName}</b> (Ghế ${seat}) đã bỏ trận. AI tạm đánh thay ghế này.`,
            });
            existingRoom.lastActivity = Date.now();
            broadcastStateUpdate(existingRoom, "PLAYER_ABANDONED");
            clusterBroadcast({ type: "GAME_STATE_SYNC", roomId, state: existingRoom.state, action: "PLAYER_ABANDONED" });
          } else if (draftSlot) {
            draftSlot.isAI = true;
            draftSlot.isDisconnected = true;
            draftSlot.abandoned = true;
            existingRoom.draft.revision = (existingRoom.draft.revision || 0) + 1;
            existingRoom.lastActivity = Date.now();
            broadcastRoom(existingRoom, draftMessage(roomId, existingRoom.draft, existingRoom));
            clusterBroadcast({ type: "DRAFT_SYNC", roomId, draft: existingRoom.draft });
          }
          // Khóa ghi NGAY khi bỏ draft/trận PvP, không chờ settle; biên lai
          // chung với settle qua abandonPenaltyKey để không đếm đôi.
          let penalty = null;
          const abandonMode = String(existingRoom.draft?.modeId || existingRoom.state?.modeId || modeId || "2v2");
          if (PVP_MODES.has(abandonMode) && !lockExemptAdmin(checkAccount)) {
            const receiptKey = (existingRoom.state?.matchId || roomId) + ":" + seat;
            if (draftSlot) draftSlot.abandonPenaltyKey = receiptKey;
            if (player) player.abandonPenaltyKey = receiptKey;
            if (!guildDb) {
              penalty = { reason: "abandon", rankDelta: -10, abandonCount: 1,
                until: Date.now() + 5 * 60000, remainingMs: 5 * 60000, serverNow: Date.now(), locked: true };
              pendingPenaltyLocks.set(checkAccount.$id, penalty);
            } else {
              penalty = await guildDb.transaction(async tx => {
                const m = await tx.get("guild_members", checkAccount.$id) || {};
                const view = applyAbandonPenalty(m, { receiptKey, modeId: abandonMode });
                await tx.put("guild_members", checkAccount.$id, m);
                return view;
              }).catch((e) => { console.error("[abandon penalty]", e?.message || e);
                const view={ reason:"abandon", error:"penalty_write_failed", locked:true,
                  until:Date.now()+5*60000, remainingMs:5*60000, serverNow:Date.now(), abandonCount:1, rankDelta:-10 };
                pendingPenaltyLocks.set(checkAccount.$id, view); return view; });
            }
          }
          scheduleBattleSave(existingRoom, roomId);
          await battleStore.flush(roomId);
          return socket.send(JSON.stringify({ type: "MATCH_ABANDONED", roomId, seat, alreadyGone: false,
            penalty, ...(penalty || {}) }));
        }

        if (!room) room = await ensureLocalRoom(roomId);
        if (!room) {
          return socket.send(JSON.stringify({ type: "ERROR", error: "Phòng đấu không tồn tại hoặc đã kết thúc" }));
        }

        if (!hasSeat(room.state, boundSeat)) {
          return socket.send(JSON.stringify({ type: "ERROR", error: "Ghế không thuộc phòng đấu" }));
        }
        // A replaced/older socket may still deliver a queued message after a
        // reconnect. Never let it rebind the seat and disconnect the newer
        // socket; require the stale connection to reconnect instead.
        const mappedSocket = room.sockets.get(boundSeat);
        if (mappedSocket && mappedSocket !== socket) {
          return socket.send(JSON.stringify({ type: "ERROR", error: "Kết nối đã bị thay thế, vui lòng kết nối lại" }));
        }
        if (!mappedSocket) bindSocket(room, boundSeat, socket);
        room.lastActivity = Date.now();
        if (room.state && room.state.status === "PLAYING") {
          const player = room.state.players.find((p) => p.seat === boundSeat);
          if (player) {
            const hadTakeover = Boolean(player.isDisconnected || player.isAiTakeover);
            markReconnected(player);
            player.isAI = false;
            if (hadTakeover && (room.state.turnSeat === boundSeat || room.state.waitingTargetSeat === boundSeat)) {
              room.state.timerStartAt = Date.now();
              if (room.state.phase === "PLAY") {
                room.state.turnTimer = 40;
              } else if (room.state.waitingTargetSeat > 0) {
                room.state.waitingTimer = 40;
              }
            }
          }
        }

        // B. LẤY SNAPSHOT TRẠNG THÁI HIỆN TẠI
        if (action === "GET_STATE") {
          const snapshot = {
            type: "STATE_SNAPSHOT",
            state: sanitizeGameStateForClient(room.state, boundSeat),
            version: room.state.version,
          };
          if (egressWiring.trySendSnapshot(socket, boundSeat, roomId, snapshot.state)) {
            return; // full resync dong bo + dat lai baseline delta
          }
          if (socket.capsGzip) {
            const text = JSON.stringify(snapshot);
            gzipBase64(text).then(gz => { if (socket.readyState === WebSocket.OPEN)
              socket.send(JSON.stringify({ type: "STATE_UPDATE_GZ", version: snapshot.version, action: "GET_STATE", gz })); }).catch(() => {});
            return;
          }
          return socket.send(JSON.stringify(snapshot));
        }

        // C. HEARTBEAT PING / PONG
        if (action === "PING") {
          return socket.send(JSON.stringify({ type: "PONG", timestamp: Date.now() }));
        }

        // D. XỬ LÝ TRÊN STATE TRONG BỘ NHỚ RAM
        const connectedSeats = room.sockets
          ? Array.from(room.sockets.entries())
              .filter(([s, ws]) => ws && ws.readyState === WebSocket.OPEN)
              .map(([s]) => Number(s))
          : null;
        const outcome = mutateSharedState(roomId, boundSeat, {
          action,
          cardId,
          targetCardId,
          targetSeat,
          targetSeat2,
          targetSeats,
          recast: recast === true,
          skillId,
          accepted,
          cardIds,
          expectedVersion,
          connectedSeats,
        });
        if (outcome.conflict) {
          return socket.send(JSON.stringify({
            type: "CONFLICT",
            error: outcome.error,
            code: outcome.code || "VERSION_CONFLICT",
            state: outcome.state ? sanitizeGameStateForClient(outcome.state, boundSeat) : null,
          }));
        }
        if (outcome.error) {
          return socket.send(JSON.stringify({
            type: "ACTION_REJECTED",
            error: outcome.error,
            state: outcome.state ? sanitizeGameStateForClient(outcome.state, boundSeat) : null,
          }));
        }

        // E. Cập nhật trạng thái phòng và phát broadcast cho toàn bộ người chơi trong phòng
        if (outcome.committed) {
          updateLocalRoom(roomId, outcome.state);
          broadcastStateUpdate(room, action);
          clusterBroadcast({
            type: "GAME_STATE_SYNC",
            roomId,
            state: outcome.state,
            action,
          });
        }
        } catch (err) {
          console.error("[WS Message Error]:", err);
          socket.send(JSON.stringify({ type: "ERROR", error: err.message }));
        }
      });
    };

    socket.onclose = () => {
      if (socket.capsConnId) { capsSockets.delete(socket.capsConnId); try { capsMeter.disconnect(socket.capsConnId); } catch {} }
      void leaveCampaign().catch(error => console.error("[Campaign disconnect]", error.message));
      unregisterMatchmakingSocket(socket);
      const leftCustom = customRoomStore.handleDisconnect(socket);
      if ((leftCustom?.removed || leftCustom?.held) && leftCustom.room) broadcastCustomRoomState(leftCustom.room); // G06 DD211: bao ca ghe dang giu cho an han
      lobbyChatSockets.delete(socket);
      if (socket.socialUserId) {
        const detached = presenceTracker.detach(socket.socialUserId, socket);
        if (detached.lastSocketClosed && guildDb) saveLastSeenAt(guildDb, socket.socialUserId, detached.lastSeenAt).catch(e => console.error("[Presence] save lastSeenAt", e.message));
        const social = socialProfiles.get(socket.socialUserId);
        if (social?.socket === socket) social.socket = null;
        sendSocialSnapshot(socket.socialUserId);
      }
      if (APPWRITE_CHAT_ENABLED && pendingLobbyChatMessages.length > 0 && !hasAnyOpenSocket()) {
        if (lobbyChatFlushTimer) {
          clearTimeout(lobbyChatFlushTimer);
          lobbyChatFlushTimer = null;
        }
        const flushOp = lobbyChatQueue.then(() => flushLobbyChatMessages());
        lobbyChatQueue = flushOp.catch(() => {});
      }
      // Capture identity before delayed cleanup; reconnects can mutate these
      // handler variables before the timer fires.
      const closedRoomId = currentRoomId;
      const closedSeat = currentSeat;
      if (closedRoomId) {
        const room = rooms.get(closedRoomId);
        if (room) {
          // A reconnect can replace the socket for the same seat. Do not let
          // the old socket's close event remove the newer connection.
          if (closedSeat && room.sockets.get(closedSeat) === socket) {
            room.sockets.delete(closedSeat);
            if (room.state && room.state.status === "PLAYING") {
              const player = room.state.players.find((p) => p.seat === closedSeat);
              if (player && !player.isAI) {
                player.isAiTakeover = false;
                markDisconnected(player);
                recordAction(room.state, {
                  type: "PLAYER_DISCONNECTED",
                  casterSeat: closedSeat,
                  description: `🔌 <b>${player.generalName}</b> (Ghế ${closedSeat}) đã ngắt kết nối! Trận tạm dừng chờ kết nối lại.`
                });
                room.lastActivity = Date.now();
                broadcastStateUpdate(room, "PLAYER_DISCONNECTED");
                clusterBroadcast({
                  type: "GAME_STATE_SYNC",
                  roomId: closedRoomId,
                  state: room.state,
                  action: "PLAYER_DISCONNECTED",
                });
              }
            } else if (room.draft && !room.draft.isCompleted) {
              const slot = room.draft.slots?.find((s) => s.seat === closedSeat);
              if (slot) { slot.isDisconnected = true; scheduleBattleSave(room, closedRoomId); }
            }
            // Persist right away: a restart/deploy right after an exit must
            // not lose the latest progression to the save debounce.
            void battleStore.flush(closedRoomId);
          }
          if (room.sockets.size === 0) {
            setTimeout(() => {
              const r = rooms.get(closedRoomId);
              if (r && r.sockets.size === 0 && Date.now() - r.lastActivity > 600000) {
                rooms.delete(closedRoomId);
                console.log(`[Deno] Đã dọn dẹp phòng trống: ${closedRoomId}`);
              }
            }, 600000);
          }
        }
      }
    };

    return response;
  }

  // 2. HTTP REST API (FALLBACK & EXTERNAL CALLS)
  if (req.method === "POST") {
    try {
      const payload = await req.json();
      const { action, seat, cardId, targetCardId, targetSeat, targetSeat2, targetSeats, recast, skillId, accepted, cardIds, players, modeId, expectedVersion } = payload;
      const requestedRoomId = String(payload.roomId || "");
      const roomId = resolveMatchmakingRoomId(requestedRoomId);
      const requestSeat = normalizeSeat(seat);

      if (!roomId) {
        return new Response(JSON.stringify({ success: false, error: "Thiếu roomId" }), {
          status: 400,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      let room = rooms.get(roomId);
      if (!room) room = await restoreBattleRoom(roomId);
      if (isCampaignMode(modeId) || isCampaignMode(payload.mode) || isCampaignMode(room?.draft?.modeId) || isCampaignMode(room?.state?.modeId)) {
        return new Response(JSON.stringify({ success: false, ...campaignDisabledReply() }), { status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      }
      const httpAccount = payload.accountJwt ? await guildAccount(payload.accountJwt).catch(() => null) : null;
              if(httpAccount?.$id) if(guildDb) await backfillDisplayName(guildDb,httpAccount,accountIsAdmin(httpAccount));
      if (!httpAccount?.$id) return new Response(JSON.stringify({ success: false, error: "Cần đăng nhập xác thực" }), { status: 401, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      const httpSlot = room?.draft?.slots?.find((x) => x.seat === requestSeat);
      const httpPlayer = room?.state?.players?.find((x) => x.seat === requestSeat);
      const httpOwner = String(httpSlot?.accountId || httpPlayer?.userId || "");
      if (room && httpOwner && httpOwner !== String(httpAccount.$id) && !httpOwner.startsWith(String(httpAccount.$id) + "_")) return new Response(JSON.stringify({ success: false, error: "Ghế không thuộc tài khoản" }), { status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });

      if (action === "INIT_GAME") {
        if (requestSeat === 0) {
          return new Response(JSON.stringify({ success: false, error: "Ghế không hợp lệ" }), { status: 400 });
        }
        room = room?.state ? room : null;
        if (!room) {
          return new Response(JSON.stringify({ success: false, error: "Cần đủ thông tin 4 người chơi" }), { status: 400 });
        }
        if (!hasSeat(room.state, requestSeat)) {
          return new Response(JSON.stringify({ success: false, error: "Ghế không thuộc phòng đấu" }), { status: 403 });
        }
        return new Response(JSON.stringify({ success: true, state: sanitizeGameStateForClient(room.state, requestSeat || 1) }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      if (!room) room = await ensureLocalRoom(roomId);
      if (!room) {
        return new Response(JSON.stringify({ success: false, error: "Phòng đấu chưa được khởi tạo" }), { status: 404 });
      }

      if (action !== "INIT_GAME" && requestSeat === 0) {
        return new Response(JSON.stringify({ success: false, error: "Ghế không hợp lệ" }), { status: 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      }
      if (action !== "INIT_GAME" && !hasSeat(room.state, requestSeat)) {
        return new Response(JSON.stringify({ success: false, error: "Ghế không thuộc phòng đấu" }), { status: 403, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      }

      if (action === "GET_STATE") {
        const state = room.state;
        return new Response(JSON.stringify({ success: true, state: sanitizeGameStateForClient(state, requestSeat || 1) }), {
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        });
      }

      const outcome = mutateSharedState(roomId, requestSeat, {
        action,
        cardId,
        targetCardId,
        targetSeat,
        targetSeat2,
        targetSeats,
        recast: recast === true,
        skillId,
        accepted,
        cardIds,
        expectedVersion,
      });
      if (outcome.error) {
        return new Response(JSON.stringify({
          success: false,
          error: outcome.error,
          code: outcome.code,
          state: outcome.state ? sanitizeGameStateForClient(outcome.state, requestSeat) : null,
        }), { status: outcome.conflict ? 409 : 400, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
      }

      if (outcome.committed) {
        updateLocalRoom(roomId, outcome.state);
        broadcastStateUpdate(room, action);
      }

      return new Response(JSON.stringify({ success: true, state: sanitizeGameStateForClient(outcome.state, requestSeat || 1) }), {
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
    }
  }

  // 3. HTTP HEALTH CHECK & DASHBOARD
  let totalConnections = 0;
  for (const r of rooms.values()) {
    totalConnections += r.sockets ? r.sockets.size : 0;
  }

  const uptimeSec = Math.floor((Date.now() - startTime) / 1000);
  return new Response(JSON.stringify({
    status: "online",
    server: "Dai Viet Chien Unified Engine (Render Cloud)",
    uptime: `${uptimeSec}s`,
    commit: healthCommit({ RENDER_GIT_COMMIT: envGet("RENDER_GIT_COMMIT"), HEALTH_HIDE_COMMIT: envGet("HEALTH_HIDE_COMMIT") }),
    activeRooms: rooms.size,
    activeConnections: totalConnections,
    campaignEnabled: CAMPAIGN_ENABLED,
    features: DETACHED_FEATURES,
    battlePersistence: STAGING_TEST ? "staging-ram" : (guildDb ? "appwrite-private-v1" : (battleStore.enabled ? "local-file-fallback" : "disabled-no-key")),
    ...(STAGING_TEST ? { stagingTest: true, stagingDbStats: guildDb.stats } : {}),
    battleStore: battleStore.stats(),
    cardPresentationRules: "table-row-v1",
    damageRules: "water-weapon-events-v1",
    timestamp: new Date().toISOString(),
  }, null, 2), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" },
  });
});




// Job purge xóa tài khoản: quét lúc khởi động + mỗi giờ.
const sweepDeletionsAndClearCache=()=>sweepDeletions(guildDb).then(purged=>{
  if(purged>0){leaderboardCache=null;leaderboardCacheAt=0;}}).catch(() => {});
setTimeout(sweepDeletionsAndClearCache, 30000)?.unref?.();
setInterval(sweepDeletionsAndClearCache, 3600000)?.unref?.();
