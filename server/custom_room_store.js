import { isFakeAdminTitle } from "./chat_title_guard.js";
import { dynastyRequired, dynastyRewardPreview, DYNASTY_GRACE_CONFIG, DYNASTY_GRACE_SEC } from "./dynasty_reward.js"; // G06 DD29/DD43: phong hen Vuong Trieu minh bach thuong/an han nhu hang cho
export const CUSTOM_ROOM_MODES = Object.freeze({
  "2v2": Object.freeze({
    id: "2v2",
    label: "Đấu Trường 2v2",
    lobbySlots: 2,
    matchMaxPlayers: 4,
    sameTeamLobby: true,
  }),
  boss_coop: Object.freeze({id:"boss_coop",label:"Hộ Quốc Công Boss",lobbySlots:3,matchMaxPlayers:4,sameTeamLobby:true}),
  dynasty_5: Object.freeze({
    id: "dynasty_5",
    label: "Vương Triều 5 người",
    lobbySlots: 5,
    matchMaxPlayers: 5,
    sameTeamLobby: false,
  }),
  dynasty_8: Object.freeze({
    id: "dynasty_8",
    label: "Vương Triều 8 người",
    lobbySlots: 8,
    matchMaxPlayers: 8,
    sameTeamLobby: false,
  }),
  quoc_chien: Object.freeze({
    id: "quoc_chien",
    label: "Quốc Chiến 4v4",
    lobbySlots: 8,
    matchMaxPlayers: 8,
    sameTeamLobby: false,
  }),
  "4v4": Object.freeze({
    id: "4v4",
    label: "Đấu Trường 4v4",
    lobbySlots: 8,
    matchMaxPlayers: 8,
    sameTeamLobby: false,
  }),
  ffa_8: Object.freeze({
    id: "ffa_8",
    label: "Hỗn Chiến 8 người",
    lobbySlots: 8,
    matchMaxPlayers: 8,
    sameTeamLobby: false,
  }),
});

// Chuẩn chia đội (Bệ hạ chốt): 2v2 A-B-B-A — ghế 1&4 dragon, 2&3 phoenix.
// quoc_chien/4v4: ghế lẻ dragon, ghế chẵn phoenix. ffa_8: mỗi ghế một phe riêng.
export function canonicalTeamId(modeId, seat) {
  const mode = String(modeId || "2v2");
  const n = Number(seat);
  if (mode === "2v2" || mode === "brawl_weekly") return (n === 1 || n === 4) ? "dragon" : "phoenix";
  if (mode === "quoc_chien" || mode === "4v4") return n % 2 === 1 ? "dragon" : "phoenix";
  if (mode === "ffa_8" || mode === "ffa_4") return `seat:${n}`;
  if (mode.startsWith("dynasty_")) return "dynasty";
  if (mode === "boss_coop") return n === 4 ? "boss" : "defenders";
  return (n === 1 || n === 4) ? "dragon" : "phoenix";
}
export function canonicalIsDragon(modeId, seat) {
  const mode = String(modeId || "2v2");
  if (mode.startsWith("dynasty_")) return Number(seat) === 1;
  if (mode === "boss_coop") return Number(seat) !== 4;
  return canonicalTeamId(mode, seat) === "dragon";
}

const IDLE_TTL_MS = 15 * 60 * 1000;
const STARTED_TTL_MS = 5 * 60 * 1000;

export function getCustomRoomMode(modeId) {
  return CUSTOM_ROOM_MODES[String(modeId || "").trim()] || null;
}

export function normalizeRoomCode(rawCode) {
  const cleaned = String(rawCode ?? "").trim().replace(/^#/, "").replace(/\s+/g, "");
  return /^\d{6}$/.test(cleaned) ? cleaned : "";
}

// G06: truong thuong/an han cho phong Vuong Trieu (rong neu khong phai dynasty).
function dynastyRoomFields(modeId, humans) {
  const required = dynastyRequired(modeId);
  if (!required) return {};
  return {
    graceSec: DYNASTY_GRACE_CONFIG.graceSec,
    grace: { ...DYNASTY_GRACE_CONFIG, appliesTo: [...DYNASTY_GRACE_CONFIG.appliesTo] },
    rewardPreview: dynastyRewardPreview({ required, humans: Math.max(1, humans) }),
    dynastyHumans: humans,
  };
}

function cleanMember(raw = {}) {
  const userId = String(raw.userId || "").trim().slice(0, 128);
  const userName = String(raw.userName || "Đại Tướng Quân").trim().slice(0, 32) || "Đại Tướng Quân";
  return {
    userId,
    userName,
    isAdmin: false, // thẻ #22: client tự khai admin bị bỏ, server gắn sau JWT
    nameCode: String(raw.nameCode || "").slice(0, 8),
    previousName: String(raw.previousName || "").slice(0, 32),
    level: Math.max(1, Number(raw.level) || 1),
    rankIndex: Math.max(0, Number(raw.rankIndex) || 0),
    rankStars: Math.max(0, Number(raw.rankStars) || 0),
    rankPoints: Math.max(0, Number(raw.rankPoints) || 0),
    title: isFakeAdminTitle(raw.title) ? "" : String(raw.title || "").slice(0, 64),
    profileBg: Math.max(0, Number(raw.profileBg) || 0),
    avatarFrame: raw.avatarFrame === "avatar_frame_bach_dang" ? raw.avatarFrame : "default",
    profileBgSkinId: String(raw.profileBgSkinId || raw.profile_bg_skin || "default").trim().slice(0, 64) || "default",
    socket: raw.socket || null,
  };
}

function lobbySlotTeam(modeId, slotNumber) {
  // Lobby 2v2/boss_coop: cả phòng cùng phe dragon/defenders; còn lại theo ghế.
  if (modeId === "2v2") return { isDragon: true, teamId: "dragon" };
  if (modeId === "boss_coop") return { isDragon: true, teamId: "defenders" };
  return { isDragon: canonicalIsDragon(modeId, slotNumber), teamId: canonicalTeamId(modeId, slotNumber) };
}

function makeEmptySlot(slotNumber, modeId) {
  return {
    slotNumber,
    ...lobbySlotTeam(modeId, slotNumber),
    isEmpty: true,
    isHost: false,
    userId: "",
    userName: "",
    level: 1,
    rankIndex: 0,
    rankStars: 0,
    rankPoints: 0,
    title: "",
    avatarFrame: "default",
    profileBg: 0,
    profileBgSkinId: "default",
    socket: null,
    disconnectedAt: 0,
    graceDeadlineAt: 0,
  };
}

function makeFilledSlot(slotNumber, member, isHost, modeId) {
  return {
    slotNumber,
    ...lobbySlotTeam(modeId, slotNumber),
    isEmpty: false,
    isHost: Boolean(isHost),
    userId: member.userId,
    userName: member.userName,
    isAdmin: false, // thẻ #22: chỉ server gắn isAdmin sau xác thực JWT
    nameCode: member.nameCode || "",
    previousName: member.previousName || "",
    level: member.level,
    rankIndex: member.rankIndex,
    rankStars: member.rankStars,
    rankPoints: member.rankPoints,
    title: member.title,
    profileBg: member.profileBg,
    avatarFrame: member.avatarFrame,
    profileBgSkinId: member.profileBgSkinId || "default",
    socket: member.socket || null,
    disconnectedAt: 0,
    graceDeadlineAt: 0,
  };
}

function buildMatchRoomPayload(room, nowTs, isDirectDraft) {
  const mode = getCustomRoomMode(room.modeId) || CUSTOM_ROOM_MODES["2v2"];
  const members = room.slots.filter((slot) => !slot.isEmpty && slot.userId);
  const tsSuffix = Math.floor(nowTs).toString(36).slice(-4);
  const matchRoomId = `rc_${room.code}_${tsSuffix}`;
  const isDynasty = mode.id.startsWith("dynasty_");
  const targetCount = mode.matchMaxPlayers;
  const slots = [];

  if (mode.id === "2v2") {
    // Chuẩn A-B-B-A: duo phòng tùy chỉnh khóa cùng phe Dragon ở ghế 1 & 4,
    // ghế 2 & 3 (Phoenix) để trống cho đối thủ ghép/AI lấp.
    const seatMemberByNumber = new Map();
    if (members[0]) seatMemberByNumber.set(1, members[0]);
    if (members[1]) seatMemberByNumber.set(4, members[1]);
    for (let seat = 1; seat <= 4; seat += 1) {
      const m = seatMemberByNumber.get(seat);
      const isDragon = seat === 1 || seat === 4;
      if (m) {
        slots.push({
          seatNumber: seat,
          userId: m.userId,
          userName: m.userName,
          rankPoints: m.rankPoints || 0,
          isDragon,
          teamId: canonicalTeamId(mode.id, seat),
          isAI: false,
          isEmpty: false,
        });
      } else {
        slots.push({
          seatNumber: seat,
          userId: "empty",
          userName: "",
          rankPoints: 0,
          isDragon,
          teamId: canonicalTeamId(mode.id, seat),
          isAI: false,
          isEmpty: true,
        });
      }
    }
  } else {
    for (let seat = 1; seat <= targetCount; seat += 1) {
      const m = members[seat - 1];
      if (m) {
        slots.push({
          seatNumber: seat,
          userId: m.userId,
          userName: m.userName,
          rankPoints: 0,
          isDragon: isDynasty ? null : canonicalIsDragon(mode.id, seat),
          teamId: canonicalTeamId(mode.id, seat),
          isAI: false,
          isEmpty: false,
        });
      } else {
        slots.push({
          seatNumber: seat,
          userId: "empty",
          userName: "",
          rankPoints: 0,
          isDragon: isDynasty ? null : canonicalIsDragon(mode.id, seat),
          teamId: canonicalTeamId(mode.id, seat),
          isAI: false,
          isEmpty: true,
        });
      }
    }
  }

  if (mode.id === "boss_coop") {
    for(const slot of slots) { slot.isDragon = slot.seatNumber!==4; slot.teamId = canonicalTeamId(mode.id, slot.seatNumber); }
    slots[3]={seatNumber:4,userId:"bot_boss",userName:"Chủ tướng địch",rankPoints:0,isAI:true,isDragon:false,teamId:"boss",isEmpty:false};
  }
  return {
    roomId: matchRoomId,
    customCode: room.code,
    modeId: mode.id,
    hostUserId: room.hostUserId,
    status: isDirectDraft ? "STARTED" : "WAITING",
    version: 1,
    hostRankPoints: isDynasty ? 0 : (members[0]?.rankPoints || 0),
    ...dynastyRoomFields(mode.id, members.length),
    slots,
  };
}

/**
 * Merges real players from a source Appwrite waiting room into an anchor room.
 * Custom 2v2 duo pairs (`rc_` rooms with 2 same-team players) stay together on
 * an empty same-team pair `(1,4)` (Dragon) or `(2,3)` (Phoenix) per A-B-B-A,
 * and custom Dynasty / 8-player parties stay atomic.
 */
export function mergeAppwriteMatchmakingRooms(anchor, source) {
  if (!anchor || !source || !Array.isArray(anchor.slots) || !Array.isArray(source.slots)) {
    return { changed: false, assignedSeats: [] };
  }
  const sourcePlayers = source.slots.filter((slot) => !slot.isEmpty && !slot.isAI && slot.userId && slot.userId !== "empty");
  if (sourcePlayers.length === 0) return { changed: false, assignedSeats: [] };

  const seen = new Set(
    anchor.slots
      .filter((slot) => !slot.isEmpty && !slot.isAI && slot.userId && slot.userId !== "empty")
      .map((slot) => String(slot.userId))
  );
  const newPlayers = sourcePlayers.filter((player) => !seen.has(String(player.userId)));
  if (newPlayers.length === 0) return { changed: false, assignedSeats: [] };

  const modeId = String(anchor.modeId || source.modeId || "2v2");
  const isCustomParty = String(source.roomId || "").startsWith("rc_");

  const teamMode = modeId === "2v2" || modeId === "brawl_weekly";
  if (teamMode && isCustomParty && newPlayers.length >= 2) {
    // Only consider moving a 2-player same-team duo if anchor has an entire empty team pair.
    const dragonEmpty = [0, 3].every((idx) => anchor.slots[idx] && (anchor.slots[idx].isEmpty || anchor.slots[idx].userId === "empty"));
    const phoenixEmpty = [1, 2].every((idx) => anchor.slots[idx] && (anchor.slots[idx].isEmpty || anchor.slots[idx].userId === "empty"));
    const pairIndices = dragonEmpty ? [0, 3] : (phoenixEmpty ? [1, 2] : null);
    if (!pairIndices) return { changed: false, assignedSeats: [] };
    const targetIsDragon = dragonEmpty;
    const assignedSeats = [];
    for (let i = 0; i < 2; i += 1) {
      const target = anchor.slots[pairIndices[i]];
      Object.assign(target, {
        ...newPlayers[i],
        seatNumber: pairIndices[i] + 1,
        isDragon: targetIsDragon,
        teamId: targetIsDragon ? "dragon" : "phoenix",
        isEmpty: false,
        isAI: false,
      });
      assignedSeats.push(pairIndices[i] + 1);
    }
    return { changed: true, assignedSeats };
  }

  const emptySlots = anchor.slots.filter((slot) => (modeId !== "boss_coop" || Number(slot.seatNumber) !== 4) && (slot.isEmpty || slot.userId === "empty"));
  if (isCustomParty && (modeId.startsWith("dynasty_") || ["boss_coop", "quoc_chien", "4v4", "ffa_8"].includes(modeId)) && emptySlots.length < newPlayers.length) {
    return { changed: false, assignedSeats: [] };
  }

  let changed = false;
  const assignedSeats = [];
  for (const player of newPlayers) {
    const target = emptySlots.shift();
    if (!target) break;
    const isDragon = modeId.startsWith("dynasty_") ? null : canonicalIsDragon(modeId, target.seatNumber);
    Object.assign(target, {
      ...player,
      seatNumber: Number(target.seatNumber),
      isDragon,
      teamId: canonicalTeamId(modeId, target.seatNumber),
      isEmpty: false,
      isAI: false,
    });
    assignedSeats.push(Number(target.seatNumber));
    seen.add(String(player.userId));
    changed = true;
  }
  return { changed, assignedSeats };
}

export function createCustomRoomStore({ nowFn = () => Date.now(), randomFn = Math.random } = {}) {
  const customRooms = new Map(); const joinFails = new Map();
  const userToCode = new Map();
  const socketToEntry = new Map();

  function generateUniqueCode() {
    for (let attempt = 0; attempt < 250; attempt += 1) {
      const n = 100000 + Math.floor(randomFn() * 900000);
      const code = String(Math.min(999999, Math.max(100000, n)));
      if (!customRooms.has(code)) return code;
    }
    for (let n = 100000; n <= 999999; n += 1) {
      const code = String(n);
      if (!customRooms.has(code)) return code;
    }
    return "";
  }

  function serializeRoom(room) {
    if (!room) return null;
    sweepExpiredGrace(room);
    if (!customRooms.has(room.code)) return null;
    const mode = getCustomRoomMode(room.modeId) || CUSTOM_ROOM_MODES["2v2"];
    const memberCount = room.slots.filter((slot) => !slot.isEmpty && slot.userId).length;
    return {
      code: room.code,
      modeId: mode.id,
      modeLabel: mode.label,
      sameTeamLobby: mode.sameTeamLobby,
      lobbySlots: room.slots.length,
      matchMaxPlayers: mode.matchMaxPlayers,
      memberCount,
      hostUserId: room.hostUserId,
      status: room.status,
      matchRoomId: room.matchRoomId || "",
      ...dynastyRoomFields(mode.id, memberCount),
      slots: room.slots.map((slot) => ({
        slotNumber: slot.slotNumber,
        isDragon: mode.id.startsWith("dynasty_") ? null : slot.isDragon,
        teamId: slot.teamId || canonicalTeamId(mode.id, slot.slotNumber),
        isEmpty: slot.isEmpty,
        isHost: slot.isHost,
        userId: slot.userId,
        userName: slot.userName,
        level: slot.level,
        rankIndex: slot.rankIndex,
        rankStars: slot.rankStars,
        rankPoints: slot.rankPoints,
        title: slot.title,
        profileBg: slot.profileBg,
        avatarFrame: slot.avatarFrame,
        profileBgSkinId: slot.profileBgSkinId || "default", ready: !!slot.ready,
        disconnected: !!slot.disconnectedAt,
        graceDeadlineAt: slot.graceDeadlineAt || 0,
      })),
    };
  }

  function roomSockets(room) {
    if (!room) return [];
    const seen = new Set();
    const out = [];
    for (const slot of room.slots) {
      if (!slot.isEmpty && slot.socket && !seen.has(slot.socket)) {
        seen.add(slot.socket);
        out.push(slot.socket);
      }
    }
    return out;
  }

  function removeMemberFromRoom(room, userId) {
    if (!room) return { removed: false, closed: false, room: null, removedSocket: null };
    let removedSlot = null;
    for (let i = 0; i < room.slots.length; i += 1) {
      if (!room.slots[i].isEmpty && room.slots[i].userId === userId) {
        removedSlot = room.slots[i];
        room.slots[i] = makeEmptySlot(i + 1, room.modeId);
        break;
      }
    }
    if (!removedSlot) return { removed: false, closed: false, room, removedSocket: null };

    if (userToCode.get(userId) === room.code) userToCode.delete(userId);
    if (removedSlot.socket && socketToEntry.get(removedSlot.socket)?.userId === userId) {
      socketToEntry.delete(removedSlot.socket);
    }

    const remaining = room.slots.filter((slot) => !slot.isEmpty && slot.userId);
    if (remaining.length === 0) {
      customRooms.delete(room.code);
      return { removed: true, closed: true, room: null, removedSocket: removedSlot.socket };
    }

    if (room.hostUserId === userId || !remaining.some((slot) => slot.isHost)) {
      remaining[0].isHost = true;
      room.hostUserId = remaining[0].userId;
      for (let i = 1; i < remaining.length; i += 1) remaining[i].isHost = false;
    }
    room.lastActivity = nowFn();
    return { removed: true, closed: false, room, removedSocket: removedSlot.socket };
  }

  // G06 DD211: ghe phong hen Vuong Trieu ngat ket noi duoc giu 60s;
  // het han moi go ghe (chuyen chu/dong phong theo removeMemberFromRoom).
  function sweepExpiredGrace(room) {
    if (!room || room.status !== "WAITING" || !dynastyRequired(room.modeId)) return [];
    const nowTs = nowFn();
    const expired = room.slots
      .filter((slot) => !slot.isEmpty && slot.userId && slot.graceDeadlineAt && nowTs >= slot.graceDeadlineAt)
      .map((slot) => slot.userId);
    const removed = [];
    for (const uid of expired) {
      if (!customRooms.has(room.code)) break;
      const res = removeMemberFromRoom(room, uid);
      if (res.removed) removed.push(uid);
    }
    return removed;
  }

  function detachExistingRoom(userId, keepCode = "") {
    const prevCode = userToCode.get(userId);
    if (!prevCode || prevCode === keepCode) return null;
    const prevRoom = customRooms.get(prevCode);
    if (!prevRoom) {
      userToCode.delete(userId);
      return null;
    }
    return removeMemberFromRoom(prevRoom, userId);
  }

  function createRoom(rawMember, rawModeId = "2v2") {
    const member = cleanMember(rawMember);
    if (!member.userId) return { ok: false, error: "Chưa đăng nhập tài khoản" };
    const mode = getCustomRoomMode(rawModeId);
    if (!mode) return { ok: false, error: "Chế độ phòng không hợp lệ" };

    const previous = detachExistingRoom(member.userId);
    const code = generateUniqueCode();
    if (!code) return { ok: false, error: "Không còn mã phòng khả dụng, vui lòng thử lại" };

    const nowTs = nowFn();
    const slots = [];
    for (let s = 1; s <= mode.lobbySlots; s += 1) {
      slots.push(s === 1 ? makeFilledSlot(1, member, true, mode.id) : makeEmptySlot(s, mode.id));
    }

    const room = {
      code,
      modeId: mode.id,
      hostUserId: member.userId,
      status: "WAITING",
      matchRoomId: "",
      createdAt: nowTs,
      lastActivity: nowTs,
      slots,
    };
    customRooms.set(code, room);
    userToCode.set(member.userId, code);
    if (member.socket) socketToEntry.set(member.socket, { code, userId: member.userId });

    return { ok: true, room, previous };
  }

  function joinRoom(rawCode, rawMember) {
    const code = normalizeRoomCode(rawCode);
    if (!code) return { ok: false, error: "Mã phòng phải gồm đúng 6 chữ số" };
    const member = cleanMember(rawMember);
    if (!member.userId) return { ok: false, error: "Chưa đăng nhập tài khoản" };

    const fails = (joinFails.get(member.userId) || []).filter(t => nowFn() - t < 600000);
    if (fails.length >= 5) return { ok: false, error: "Thử mã quá nhiều, vui lòng chờ.", retryAfterSec: Math.ceil((600000 - (nowFn() - fails[0])) / 1000) };
    const room = customRooms.get(code);
    if (!room) { fails.push(nowFn()); joinFails.set(member.userId, fails);
      return { ok: false, error: "Mã phòng không đúng hoặc phòng không tồn tại" }; }
    if ((room.banned || []).includes(member.userId)) return { ok: false, error: "Bạn đã bị mời ra khỏi phòng này" };

    sweepExpiredGrace(room);
    if (!customRooms.has(code)) { fails.push(nowFn()); joinFails.set(member.userId, fails);
      return { ok: false, error: "Mã phòng không đúng hoặc phòng không tồn tại" }; }
    const previous = detachExistingRoom(member.userId, code);

    const existing = room.slots.find((slot) => !slot.isEmpty && slot.userId === member.userId);
    if (existing) {
      if (existing.socket && existing.socket !== member.socket) socketToEntry.delete(existing.socket);
      Object.assign(existing, {
        userName: member.userName,
        level: member.level,
        rankIndex: member.rankIndex,
        rankStars: member.rankStars,
        rankPoints: member.rankPoints,
        title: member.title,
        profileBg: member.profileBg,
        avatarFrame: member.avatarFrame,
        socket: member.socket || existing.socket,
        disconnectedAt: 0,
        graceDeadlineAt: 0,
      });
      if (member.socket) socketToEntry.set(member.socket, { code, userId: member.userId });
      room.lastActivity = nowFn();
      return { ok: true, room, previous };
    }

    if (room.status !== "WAITING") {
      return { ok: false, error: "Phòng đang tìm trận hoặc trận đấu đã bắt đầu", previous };
    }

    const emptyIdx = room.slots.findIndex((slot) => slot.isEmpty);
    if (emptyIdx < 0) {
      return { ok: false, error: `Phòng #${code} đã đủ người (${room.slots.length}/${room.slots.length})`, previous };
    }

    room.slots[emptyIdx] = makeFilledSlot(emptyIdx + 1, member, false, room.modeId);
    userToCode.set(member.userId, code);
    if (member.socket) socketToEntry.set(member.socket, { code, userId: member.userId });
    room.lastActivity = nowFn();
    return { ok: true, room, previous };
  }

  function setMode(rawCode, actorUserId, rawModeId) {
    const code = normalizeRoomCode(rawCode) || userToCode.get(String(actorUserId || "").trim()) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, error: "Phòng không còn tồn tại" };
    if (room.hostUserId !== String(actorUserId || "").trim()) {
      return { ok: false, error: "Chỉ chủ phòng mới được đổi chế độ" };
    }
    if (room.status !== "WAITING") {
      return { ok: false, error: "Không thể đổi chế độ khi phòng đang tìm trận" };
    }
    const mode = getCustomRoomMode(rawModeId);
    if (!mode) return { ok: false, error: "Chế độ phòng không hợp lệ" };

    sweepExpiredGrace(room);
    const activeMembers = room.slots.filter((slot) => !slot.isEmpty && slot.userId);
    if (activeMembers.length > mode.lobbySlots) {
      return {
        ok: false,
        error: `Hiện có ${activeMembers.length} người trong phòng, không thể chuyển về ${mode.label} (${mode.lobbySlots} chỗ)`,
      };
    }

    const nextSlots = [];
    for (let s = 1; s <= mode.lobbySlots; s += 1) {
      const m = activeMembers[s - 1];
      nextSlots.push(m ? makeFilledSlot(s, m, m.isHost || m.userId === room.hostUserId, mode.id) : makeEmptySlot(s, mode.id));
    }
    nextSlots.forEach((slot, i) => {
      slot.disconnectedAt = activeMembers[i]?.disconnectedAt || 0;
      slot.graceDeadlineAt = activeMembers[i]?.graceDeadlineAt || 0;
      slot.ready = !!activeMembers[i]?.ready;
    });
    room.modeId = mode.id;
    room.slots = nextSlots;
    room.lastActivity = nowFn();
    return { ok: true, room };
  }

  function kickMember(rawCode, actorUserId, targetSlotNumber) {
    const code = normalizeRoomCode(rawCode) || userToCode.get(String(actorUserId || "").trim()) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, error: "Phòng không còn tồn tại" };
    const actor = String(actorUserId || "").trim();
    if (room.hostUserId !== actor) return { ok: false, error: "Chỉ chủ phòng mới có quyền mời ra" };
    if (room.status !== "WAITING") return { ok: false, error: "Không thể chỉnh sửa khi đang tìm trận" };

    const targetIdx = room.slots.findIndex((slot) => slot.slotNumber === Number(targetSlotNumber));
    if (targetIdx < 0 || room.slots[targetIdx].isEmpty) return { ok: false, error: "Vị trí trống" };
    const targetUid = room.slots[targetIdx].userId;
    if (targetUid === actor) return { ok: false, error: "Không thể tự kick chính mình" };

    room.banned = [...(room.banned || []), targetUid]; const res = removeMemberFromRoom(room, targetUid);
    return { ok: true, room: res.room, kickedUserId: targetUid, kickedSocket: res.removedSocket };
  }

  function leaveRoom(actorUserId, rawCode = "") {
    const uid = String(actorUserId || "").trim();
    const code = normalizeRoomCode(rawCode) || userToCode.get(uid) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, closed: false, room: null };
    const res = removeMemberFromRoom(room, uid);
    return { ok: res.removed, closed: res.closed, code, room: res.room, removedSocket: res.removedSocket };
  }

  function handleDisconnect(socket) {
    const entry = socketToEntry.get(socket);
    if (!entry) return null;
    socketToEntry.delete(socket);
    const room = customRooms.get(entry.code);
    if (!room) return null;
    const slot = room.slots.find((s) => !s.isEmpty && s.userId === entry.userId);
    // Keep room if another newer socket already replaced this member.
    if (slot && slot.socket && slot.socket !== socket) return null;
    if (room.status === "WAITING" && dynastyRequired(room.modeId) && slot) {
      // DD211 an han giu cho 60s: giu ghe/preview, han do may chu cap.
      const nowTs = nowFn();
      slot.socket = null;
      slot.disconnectedAt = nowTs;
      slot.graceDeadlineAt = nowTs + DYNASTY_GRACE_SEC * 1000;
      room.lastActivity = nowTs;
      return { code: entry.code, removed: false, held: true, closed: false,
        room, userId: entry.userId, graceDeadlineAt: slot.graceDeadlineAt };
    }
    if (room.status === "WAITING") {
      return { code: entry.code, ...removeMemberFromRoom(room, entry.userId) };
    }
    return null;
  }

  function startRoom(rawCode, actorUserId) {
    const code = normalizeRoomCode(rawCode) || userToCode.get(String(actorUserId || "").trim()) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, error: "Phòng không còn tồn tại" };
    const actor = String(actorUserId || "").trim();
    if (room.hostUserId !== actor) return { ok: false, error: "Chỉ chủ phòng mới có quyền bắt đầu" };
    if (room.status !== "WAITING") return { ok: false, error: "Phòng đang tìm trận hoặc đã bắt đầu" };

    sweepExpiredGrace(room);
    if (!customRooms.has(code)) return { ok: false, error: "Phòng không còn tồn tại" };
    const mode = getCustomRoomMode(room.modeId) || CUSTOM_ROOM_MODES["2v2"];
    const members = room.slots.filter((slot) => !slot.isEmpty && slot.userId);
    if (members.length === 0) return { ok: false, error: "Phòng không có người chơi" };
    if (members.some((m) => m.disconnectedAt))
      return { ok: false, error: "Đang giữ chỗ ân hạn 60 giây cho người mất kết nối" };
    if (members.length > 1 && members.some(m => !m.isHost && !m.ready))
      return { ok: false, error: "Chưa đủ người sẵn sàng" };

    const nowTs = nowFn();
    const isDirectDraft = mode.id==="boss_coop" ? members.length>=3 : !mode.sameTeamLobby && members.length >= mode.matchMaxPlayers;
    const matchRoom = buildMatchRoomPayload(room, nowTs, isDirectDraft);
    room.status = isDirectDraft ? "STARTED" : "MATCHMAKING";
    room.matchRoomId = matchRoom.roomId;
    room.lastActivity = nowTs;

    return {
      ok: true,
      kind: isDirectDraft ? "DIRECT_DRAFT" : "MATCHMAKING",
      room,
      matchRoom,
      targetPlayerCount: mode.matchMaxPlayers,
    };
  }

  function setReady(rawCode, actorUserId, ready) {
    const code = normalizeRoomCode(rawCode) || userToCode.get(String(actorUserId || "").trim()) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, error: "Phòng không còn tồn tại" };
    const slot = room.slots.find(x => !x.isEmpty && x.userId === String(actorUserId || "").trim());
    if (!slot) return { ok: false, error: "Bạn không ở trong phòng" };
    slot.ready = !!ready; room.lastActivity = nowFn();
    return { ok: true, room };
  }
  function cancelMatchmaking(rawCode, actorUserId) {
    const code = normalizeRoomCode(rawCode) || userToCode.get(String(actorUserId || "").trim()) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, error: "Phòng không còn tồn tại" };
    if (room.hostUserId !== String(actorUserId || "").trim()) {
      return { ok: false, error: "Chỉ chủ phòng mới có quyền hủy tìm trận" };
    }
    room.status = "WAITING";
    room.matchRoomId = "";
    room.lastActivity = nowFn();
    return { ok: true, room };
  }

  function redirectMatchmaking(rawCode, actorUserId, newMatchRoomId) {
    const code = normalizeRoomCode(rawCode) || userToCode.get(String(actorUserId || "").trim()) || "";
    const room = customRooms.get(code);
    if (!room) return { ok: false, error: "Phòng không còn tồn tại" };
    if (room.hostUserId !== String(actorUserId || "").trim()) {
      return { ok: false, error: "Chỉ chủ phòng mới có quyền đồng bộ phòng ghép" };
    }
    const cleanTarget = String(newMatchRoomId || "").trim().slice(0, 64);
    if (!cleanTarget) return { ok: false, error: "Thiếu mã phòng ghép đích" };
    room.matchRoomId = cleanTarget;
    room.lastActivity = nowFn();
    return { ok: true, room, matchRoomId: cleanTarget };
  }

  function finishRoomToLobbyCleanup(code) {
    const room = customRooms.get(code);
    if (!room) return;
    for (const slot of room.slots) {
      if (!slot.isEmpty && slot.userId && userToCode.get(slot.userId) === code) {
        userToCode.delete(slot.userId);
      }
      if (slot.socket && socketToEntry.get(slot.socket)?.code === code) {
        socketToEntry.delete(slot.socket);
      }
    }
    customRooms.delete(code);
  }

  function pruneIdle() {
    const nowTs = nowFn();
    const expired = [];
    for (const [code, room] of [...customRooms.entries()]) {
      const graceRemoved = sweepExpiredGrace(room);
      if (!customRooms.has(code)) continue;
      // G06 DD211: het an han -> bao phong con lai (chuyen chu/preview ha),
      // server broadcast CUSTOM_ROOM_STATE thay vi de khach thay ghe ma.
      if (graceRemoved.length) expired.push({ code, sockets: [], room, graceExpired: true, graceRemoved });
      const ttl = room.status === "STARTED" ? STARTED_TTL_MS : IDLE_TTL_MS;
      if (nowTs - room.lastActivity > ttl) {
        const sockets = roomSockets(room);
        finishRoomToLobbyCleanup(code);
        expired.push({ code, sockets });
      }
    }
    return expired;
  }

  function renameUser(userId, userName, previousName = "") {
    const uid = String(userId || "").trim();
    const changed = [];
    for (const room of customRooms.values()) {
      let touched = false;
      for (const slot of room.slots) {
        if (!slot.isEmpty && slot.userId === uid) {
          slot.userName = String(userName || slot.userName).slice(0, 32);
          slot.previousName = String(previousName || "").slice(0, 32);
          touched = true;
        }
      }
      if (touched) changed.push(room);
    }
    return changed;
  }

  return {
    renameUser,
    getRoom: (code) => customRooms.get(normalizeRoomCode(code)) || null,
    getUserRoomCode: (userId) => userToCode.get(String(userId || "").trim()) || "",
    size: () => customRooms.size,
    createRoom,
    joinRoom,
    setMode,
    kickMember,
    leaveRoom,
    handleDisconnect,
    startRoom,
    setReady, cancelMatchmaking,
    redirectMatchmaking,
    finishRoomToLobbyCleanup,
    pruneIdle,
    serializeRoom,
    roomSockets,
  };
}
