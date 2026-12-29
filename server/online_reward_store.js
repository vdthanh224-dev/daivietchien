// Thưởng online: máy chủ là nguồn sự thật duy nhất.
// - Ngày tính theo múi giờ Việt Nam (UTC+7) trên đồng hồ máy chủ; ngày/giờ
//   trên máy người chơi không có tác dụng.
// - Thời gian online tích theo khoảng cách giữa các heartbeat phía máy chủ:
//   khoảng hở dài chỉ tính tối đa 90 giây (chống treo offline, không mất trọn).
// - Mốc đã nhận + cộng ví nằm trong cùng một transaction Appwrite nên gửi
//   đôi/mất mạng không cộng đôi; ví cộng dồn để client áp delta đúng một lần
//   kể cả khi phản hồi claim bị mất.
// Bảng mốc/thưởng khớp client (AuthManager.ONLINE_REWARDS), tổng 475 Bạc +
// 10 Kim Cương + 1 Vé mỗi ngày. Không tự đổi kinh tế ở đây.
export const ONLINE_REWARDS = [
  { minutes: 1, silver: 25, gold: 0, tickets: 0 },
  { minutes: 5, silver: 20, gold: 0, tickets: 0 },
  { minutes: 10, silver: 30, gold: 0, tickets: 0 },
  { minutes: 15, silver: 38, gold: 0, tickets: 0 },
  { minutes: 60, silver: 62, gold: 5, tickets: 0 },
  { minutes: 90, silver: 75, gold: 0, tickets: 0 },
  { minutes: 120, silver: 100, gold: 5, tickets: 0 },
  { minutes: 180, silver: 125, gold: 0, tickets: 1 },
];
// Bảng 10 mốc Hộ Bộ (thêm 30/45, tổng giữ 475+10KC+1Vé), áp từ ngày mới VN.
export const ONLINE_REWARDS_10 = [
  { minutes: 1, silver: 20, gold: 0, tickets: 0 },
  { minutes: 5, silver: 20, gold: 0, tickets: 0 },
  { minutes: 10, silver: 25, gold: 0, tickets: 0 },
  { minutes: 15, silver: 30, gold: 0, tickets: 0 },
  { minutes: 30, silver: 35, gold: 0, tickets: 0 },
  { minutes: 45, silver: 40, gold: 0, tickets: 0 },
  { minutes: 60, silver: 50, gold: 5, tickets: 0 },
  { minutes: 90, silver: 65, gold: 0, tickets: 0 },
  { minutes: 120, silver: 85, gold: 5, tickets: 0 },
  { minutes: 180, silver: 105, gold: 0, tickets: 1 },
];
export const ONLINE_REWARDS_10_FROM = "2026-12-27";
// Thẻ39: thụ động < chủ động, trần60 (dưới18 đạt đủ), không Vé chờ.
export const ONLINE_REWARDS_39 = ONLINE_REWARDS_10.filter(r=>r.minutes<=60);
export const ONLINE_REWARDS_39_FROM = "2026-12-30";
export const onlineRewardsForDay = day => String(day) >= ONLINE_REWARDS_39_FROM ? ONLINE_REWARDS_39 : String(day) >= ONLINE_REWARDS_10_FROM ? ONLINE_REWARDS_10 : ONLINE_REWARDS;
const MAX_SECONDS = 60 * 60;
const HEARTBEAT_GAP_CAP_MS = 90000;
const ICT_MS = 7 * 3600000;
// Giây được tính cho một khoảng hở heartbeat: tối đa 90s; vắt qua nửa đêm VN
// chỉ phần sau nửa đêm thuộc ngày mới.
export function heartbeatCreditSeconds(lastSeenAt, now) {
  const last = Number(lastSeenAt) || 0;
  if (last <= 0 || now <= last) return 0;
  const vn = new Date(now + ICT_MS);
  const midnightVn = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - ICT_MS;
  const from = Math.max(last, midnightVn);
  return Math.floor(Math.min(now - from, HEARTBEAT_GAP_CAP_MS) / 1000);
}
const fail = (message) => { throw new Error(message); };
const int = (value) => { if(typeof value==='number'&&Number.isFinite(value)) return Math.max(0,Math.trunc(value)); if(typeof value==='string'&&value.trim()!==''){const n=Number(value); if(Number.isFinite(n)) return Math.max(0,Math.trunc(n));} return 0; };

export function onlineDayKey(now) {
  const d = new Date(now + ICT_MS);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

async function onlineStateId(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("online-reward|" + uid));
  return "or_" + Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

function validClaimed(value) {
  let list = value;
  if (typeof list === "string") { try { list = JSON.parse(list); } catch { list = []; } }
  if (!Array.isArray(list)) return [];
  const allowed = new Set(ONLINE_REWARDS_10.map((entry) => entry.minutes));
  return [...new Set(list.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter((minutes) => allowed.has(minutes)))].sort((a, b) => a - b);
}

// Chuyển đổi một lần từ dữ liệu cũ trong prefs Appwrite: chỉ khi bản ghi máy
// chủ chưa tồn tại và prefs đúng ngày Việt Nam hôm nay. CHỈ khóa mốc đã nhận
// (claimed) để không nhận lại; TUYỆT ĐỐI không seed giây online từ prefs vì
// prefs do client tự ghi — giả onlineSecondsToday=10800 là claim trọn trục
// mà không online (Ngự Sử Đài bác 2026-12-26). Giây luôn bắt đầu 0 phía
// server và tích theo heartbeat thật.
function seedFromPrefs(user, today, now) {
  const prefs = user?.prefs || {};
  if (String(prefs.onlineRewardDate || "") !== today) {
    return { day: today, seconds: 0, claimed: [], lastSeenAt: now, migrated: true };
  }
  return {
    day: today,
    seconds: 0,
    claimed: validClaimed(prefs.onlineClaimedMinutes),
    lastSeenAt: now,
    migrated: true,
  };
}

function freshMember(user) {
  return {
    name: String(user?.name || "").slice(0, 40), guild: "", role: "", week: -1,
    points: 0, bossPoints: 0, day: -1, asked: 0, received: 0, claimed: [],
    silver: 0, shards: {}, gold: 0, tickets: 0,
  };
}

export function onlineWallet(member) {
  return {
    silver: int(member?.silver),
    shards: Object.fromEntries(Object.entries(member?.shards&&typeof member.shards==='object'&&!Array.isArray(member.shards)?member.shards:{}).map(([k,v])=>[k,int(v)])),
    gold: int(member?.gold),
    tickets: int(member?.tickets),
    skinTickets: int(member?.skinTickets),
    tokens: int(member?.tokens),
    materials: Object.fromEntries(Object.entries(member?.materials&&typeof member.materials==='object'&&!Array.isArray(member.materials)?member.materials:{}).map(([k,v])=>[k,int(v)])),
  };
}

function publicState(state, now) {
  return {
    day: state.day,
    seconds: state.seconds,
    claimed: [...state.claimed],
    serverTime: now,
    rewards: onlineRewardsForDay(state.day),
  };
}

const onlineRam = new Map(); // uid -> {state, wallet, bossPoints, persistedAt, persistedSeconds}
export function _clearOnlineRamForTest() { onlineRam.clear(); }
async function persistOnline(db, stateId, ram, now) {
  if (db.transaction) return db.transaction(async tx=>{ const cur=await tx.get("guilds",stateId);
    if(cur&&String(cur.day)>String(ram.state.day)){ ram.state=cur; ram.persistedAt=now; ram.persistedSeconds=int(cur.seconds); return; }
    if(cur&&cur.day===ram.state.day){ ram.state.claimed=[...new Set([...validClaimed(cur.claimed),...validClaimed(ram.state.claimed)])].sort((a,b)=>a-b);
      ram.state.seconds=Math.max(int(cur.seconds),int(ram.state.seconds)); ram.state.lastSeenAt=Math.max(int(cur.lastSeenAt),int(ram.state.lastSeenAt)); }
    await tx.put("guilds",stateId,ram.state); ram.persistedAt=now; ram.persistedSeconds=int(ram.state.seconds); });
  const snapshot = JSON.parse(JSON.stringify(ram.state));
  if (db.put) await db.put("guilds", stateId, snapshot);
  else await db.transaction(async tx => tx.put("guilds", stateId, snapshot));
  ram.persistedAt = now; ram.persistedSeconds = int(ram.state.seconds);
}
export async function onlineRewardAction(db, user, input, now = Date.now()) {
  const uid = user?.$id;
  if (typeof uid !== "string" || !uid || uid.length > 100) fail("Vui lòng đăng nhập lại.");
  if (!["online_view", "online_claim"].includes(input?.action)) fail("Thao tác thưởng online không hợp lệ.");
  const today = onlineDayKey(now);
  const stateId = await onlineStateId(uid);
  // Xem: không mở transaction; RAM hit cập nhật giây, miss đọc thường 2 row.
  if (input.action === "online_view") {
    let ram = onlineRam.get(uid);
    if (!ram) {
      const [saved, savedMember] = db.get
        ? await Promise.all([db.get("guilds", stateId), db.get("guild_members", uid)])
        : await db.transaction(async tx => Promise.all([tx.get("guilds", stateId), tx.get("guild_members", uid)]));
      const state = saved && typeof saved === "object" ? saved : seedFromPrefs(user, today, now);
    const ramClaim = onlineRam.get(uid);
    if (ramClaim && ramClaim.state.day === today) {
      state.seconds = Math.max(int(state.seconds), int(ramClaim.state.seconds));
      state.lastSeenAt = int(ramClaim.state.lastSeenAt) || int(state.lastSeenAt);
    }
      const member = savedMember && typeof savedMember === "object" ? savedMember : freshMember(user);
      ram = { state, wallet: onlineWallet(member), bossPoints: int(member.bossPoints), persistedAt: now, persistedSeconds: int(state.seconds) };
      if (onlineRam.size > 10000) onlineRam.clear();
      onlineRam.set(uid, ram);
    }
    const state = ram.state;
    state.claimed = validClaimed(state.claimed);
    if (state.day !== today) {
      const last = int(state.lastSeenAt);
      state.day = today; state.claimed = [];
      state.seconds = Math.min(MAX_SECONDS, input.activeSession===true?heartbeatCreditSeconds(last, now):0);
      state.lastSeenAt = now;
    } else {
      state.seconds = Math.min(MAX_SECONDS, int(state.seconds) + (input.activeSession===true?heartbeatCreditSeconds(int(state.lastSeenAt), now):0));
      state.lastSeenAt = now;
    }
    if (db.get) { const fresh = await db.get("guild_members", uid);
      if (fresh && typeof fresh === "object") { ram.wallet = onlineWallet(fresh); ram.bossPoints = int(fresh.bossPoints); } }
    const crossed = onlineRewardsForDay(state.day).some(r => state.seconds >= r.minutes * 60 && int(ram.persistedSeconds) < r.minutes * 60);
    if (crossed || now - int(ram.persistedAt) >= 60000) await persistOnline(db, stateId, ram, now);
    return { success: true, alreadyClaimed: false, message: "",
      granted: { silver: 0, gold: 0, tickets: 0 },
      online: publicState(state, now), wallet: ram.wallet, bossPoints: ram.bossPoints };
  }
  return db.transaction(async (tx) => {
    const [saved, savedMember] = await Promise.all([
      tx.get("guilds", stateId),
      tx.get("guild_members", uid),
    ]);
    const state = saved && typeof saved === "object" ? saved : seedFromPrefs(user, today, now);
    const ramClaim = onlineRam.get(uid);
    if (ramClaim && ramClaim.state.day === today) {
      state.seconds = Math.max(int(state.seconds), int(ramClaim.state.seconds));
      state.lastSeenAt = int(ramClaim.state.lastSeenAt) || int(state.lastSeenAt);
    }
    state.claimed = validClaimed(state.claimed);
    state.seconds = Math.min(MAX_SECONDS, Math.max(0, int(state.seconds)));
    const oldDay=state.day, oldSeconds=int(state.seconds), oldClaimed=[...state.claimed];
    if (state.day !== today) {
      // Qua ngày mới: giữ lastSeen cũ để tính phần giây sau nửa đêm như view,
      // không ghi đè bằng now trước khi tính (mất 60s ngày mới).
      const ramToday = ramClaim && ramClaim.state.day === today;
      const lastSeen = ramToday ? int(ramClaim.state.lastSeenAt) : int(state.lastSeenAt);
      state.day = today;
      state.seconds = ramToday ? int(ramClaim.state.seconds) : 0;
      state.claimed = ramToday ? validClaimed(ramClaim.state.claimed) : [];
      state.seconds = Math.min(MAX_SECONDS, state.seconds + (input.activeSession===true?heartbeatCreditSeconds(lastSeen, now):0));
      state.lastSeenAt = now;
    } else {
      state.seconds = Math.min(MAX_SECONDS, state.seconds + (input.activeSession===true?heartbeatCreditSeconds(int(state.lastSeenAt), now):0));
      state.lastSeenAt = now;
    }
    const member = savedMember && typeof savedMember === "object" ? savedMember : freshMember(user);
    Object.assign(member, onlineWallet(member)); member.bossPoints=int(member.bossPoints); member.pendingShards=int(member.pendingShards);

    let granted = { silver: 0, gold: 0, tickets: 0 };
    if(oldDay!==today){ for(const e of onlineRewardsForDay(oldDay)) if(oldSeconds>=e.minutes*60&&!oldClaimed.includes(e.minutes)){member.silver+=e.silver;member.gold+=e.gold;member.tickets+=e.tickets;granted.silver+=e.silver;granted.gold+=e.gold;granted.tickets+=e.tickets;} if(granted.silver||granted.gold||granted.tickets) await tx.put("guild_members",uid,member); }
    let alreadyClaimed = false;
    let success = true;
    let message = "";
    if (input.action === "online_claim" && input.minutes===0) {
      for(const e of onlineRewardsForDay(today)) if(state.seconds>=e.minutes*60&&!state.claimed.includes(e.minutes)){state.claimed.push(e.minutes);member.silver+=e.silver;member.gold+=e.gold;member.tickets+=e.tickets;granted.silver+=e.silver;granted.gold+=e.gold;granted.tickets+=e.tickets;}
      state.claimed.sort((a,b)=>a-b); await tx.put("guild_members",uid,member);
    } else if (input.action === "online_claim") {
      const minutes = typeof input.minutes==="number"?input.minutes:NaN;
      const entry = onlineRewardsForDay(today).find((reward) => reward.minutes === minutes);
      if (!entry) fail("Mốc thưởng online không hợp lệ.");
      if (state.claimed.includes(minutes)) {
        // Gửi lại/gửi đôi: chặn idempotent, không cộng thêm, trả trạng thái thật.
        alreadyClaimed = true;
        success = false;
        message = "Mốc online này đã nhận rồi!";
      } else if (state.seconds < minutes * 60) {
        success = false;
        message = "Chưa đủ thời gian online cho mốc này!";
      } else {
        state.claimed.push(minutes);
        state.claimed.sort((a, b) => a - b);
        member.silver += entry.silver;
        member.gold += entry.gold;
        member.tickets += entry.tickets;
        granted = { silver: entry.silver, gold: entry.gold, tickets: entry.tickets };
        await tx.put("guild_members", uid, member);
      }
    }
    await tx.put("guild_members", uid, member); await tx.put("guilds", stateId, state);
    onlineRam.set(uid, { state, wallet: onlineWallet(member), bossPoints: int(member.bossPoints), persistedAt: now, persistedSeconds: int(state.seconds) });
    return {
      success,
      alreadyClaimed,
      message,
      granted,
      online: publicState(state, now),
      wallet: onlineWallet(member),
      bossPoints: int(member.bossPoints),
    };
  });
}
