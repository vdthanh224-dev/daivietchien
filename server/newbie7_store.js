// G08 (DD15/DD63/DD74/DD76/DD87/DD142/DD219/DD221/DD233) — tân thủ 7 ngày:
// hợp nhất DD74+DD142, port DD219/DD221. Router HTTP chỉ newbie7Action
// (allowlist view/claim), settle nội bộ newbie7ServerEvent source=settle,
// guildMeta do server cấp từ sổ đoàn thật (guild_store.guildMetaForMember).
// Trần thưởng giữ nguyên: 9.750 Bạc (gồm tutorial 5.000) + 6 Vé Tướng
// + 1 Vé Skin + 30 KC + 20 mảnh; vé thứ 6 ngày 6; ân hạn 3 ngày lịch VN.
//
// Cách hợp nhất (KHÔNG chép DD15 đè — DD15 chỉ là nguồn luật DD219/DD221):
// - Khung biên tin cậy DD74: entry client newbie7Action chỉ allowlist
//   view/claim; event chỉ qua newbie7ServerEvent nội bộ process, nguồn
//   opts.source="settle" do mã server cấp, kind chỉ match/friendWin,
//   amount vắng hoặc =1, eventId khóa + gắn nguồn, heroId phải kiểm sở
//   hữu phía server (fail-closed phần tướng), bỏ prefs legacy.
// - Phanh DD142: opponentIds/opponentKey chuẩn hóa fail-closed (rỗng/bot/
//   dị dạng/chứa chính mình = trận không tính mốc nào, mọi tuổi), hạn mức
//   theo TỪNG đối thủ lấy từ cau-hinh-phanh (ngưỡng chờ phán, cấu hình sai
//   đóng chặt, payload client không chen được), online chỉ từ phía server
//   (sổ online claimed/seconds của DD74 HOẶC opts.onlineMinutesServer của
//   DD142) + dấu bền onlineServer15At xuyên ngày; progress.onlineMinutes
//   gieo sẵn bị ghi đè theo nguồn server, không tự đủ.
// - Luật DD219 port vào: Đồng ngày 3/Bạc ngày 4 tính bất kỳ chương Sử Ký
//   1-8 (chronicleProgress + chronicleClaims, Bạc/Vàng suy ngược Đồng/Bạc),
//   triện Vàng ngày 7 giữ chương đầu, nhãn checklist "bất kỳ chương".
// - Luật DD221 port vào: ALT_PATH_ENABLED, ngày 5 alt = 3 trận 2v2 đối thủ
//   thật từ tuổi ngày 5 + 1 Quân Lệnh từ ngày 5; ngày 6 alt = friendWin
//   bạn ≥7 ngày/thắng thật/đối thủ thật/bạn không phía đối thủ; đường đoàn
//   siết D2+tenure 24 giờ qua guildMeta server cấp (fail-closed); checklist
//   gắn path guild/alt, missing báo đường gần đạt hơn.
// Xung đột đã xử (chi tiết bao-cao.md mục 2): bot thiếu khóa nay không tính
// cả mốc thường (DD142 thắng DD221 staging); trận quá hạn mức không tiêu
// hạn mức đối thủ mới (DD221 thắng cách cộng-rồi-kiểm DD142); chạm settle
// rút gọn không khóa startDay (DD74/DD15 thắng DD142); Quân Lệnh loại điểm
// danh; chronicleChain (nhánh chết, không hệ nào ghi) bỏ.
import { resolvePhanhConfig, parseOpponentIds } from "./cau-hinh-phanh.js";

export const ALT_PATH_ENABLED = true;         // [DD221] đường thay thế không đoàn ngày 5/6
export const CHRONICLE_ANY_CHAPTER = true;    // [DD219] Đồng/Bạc bất kỳ chương 1-8 (triện giữ chương đầu)
export { parseOpponentIds };

export const NEWBIE7_REWARDS = {
  1: { silver: 500, gold: 5 },
  2: { silver: 500, tickets: 1 },
  3: { silver: 500, pendingShards: 5 },
  4: { silver: 750, gold: 10 },
  5: { silver: 750, tickets: 1 },
  6: { silver: 750, tickets: 1, skinTickets: 1, pendingShards: 5 },
  7: { silver: 1000, tickets: 3, gold: 15, pendingShards: 10 },
};

const DAY_MS = 86400000;
const cleanInt = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
export const vnDay = (now) => { // dot12: now rac -> Error chu dich, khong RangeError/khoa ngay rac
  if (!Number.isFinite(now)) throw new Error("vnDay: now khong hop le - fail-closed dot12");
  return new Date(now + 7 * 3600000).toISOString().slice(0, 10);
};
const dayDiff = (a, b) =>
  Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY_MS);

// Mã bản ghi online phía server (cùng sơ đồ online_reward_store: guilds/or_<hash>).
export async function onlineStateId(uid) {
  const digest = await crypto.subtle.digest(
    "SHA-256", new TextEncoder().encode("online-reward|" + uid));
  return "or_" + Array.from(new Uint8Array(digest).slice(0, 16),
    (b) => b.toString(16).padStart(2, "0")).join("");
}

function stateOf(m, now, user) {
  if (!m.newbie7 || typeof m.newbie7 !== "object" || Array.isArray(m.newbie7)) m.newbie7 = {};
  const s = m.newbie7;
  if (!s.progress || typeof s.progress !== "object") s.progress = {};
  if (!s.claimed || typeof s.claimed !== "object") s.claimed = {};
  if (!s.receipts || typeof s.receipts !== "object") s.receipts = {};
  if (!s.oppDay || typeof s.oppDay !== "object") s.oppDay = {};
  // Tuổi thật: sổ accountCreatedAt, Appwrite $createdAt, tutorialClaimed.
  const created = cleanInt(m.accountCreatedAt)
    || Date.parse(user?.$createdAt || "") || cleanInt(m.tutorialClaimed);
  if (created > 0) {
    s.startDay = vnDay(created);
  } else if (!s.startDay) {
    // [DD74] Chỉ $createdAt (Appwrite cấp) là dấu tài khoản đầy đủ; prefs
    // client tự ghi không khóa startDay. Tài khoản rút gọn (settle {$id})
    // không khóa, chờ chạm đầy đủ lấy tuổi thật (chống hoãn bắt đầu).
    const fullAccount = !!user && "$createdAt" in user;
    if (fullAccount) {
      s.startDay = vnDay(cleanInt(m.accountExp) > 0 ? now - 11 * DAY_MS : now);
    }
  }
  return s;
}
const ageDay = (s, now) => (s.startDay ? dayDiff(s.startDay, vnDay(now)) + 1 : 1);

// [DD221] Đoàn đủ điều kiện ngày 5/6 (DD76 D2 + tenure 24 giờ). guildMeta
// do mã server cấp từ sổ đoàn thật {memberCount, activeOthers7d, joinedAt};
// thiếu/sai = fail-closed đường đoàn (đường alt vẫn mở).
export function guildQualifies(m, now) {
  if (!m || typeof m !== 'object' || !m.guild) return false; // dot11 null/rac -> khong du dieu kien doan, alt van mo
  const meta = m.guildMeta || {};
  const joinedAt = cleanInt(meta.joinedAt) || cleanInt(m.guildJoinedAt);
  return cleanInt(meta.memberCount) >= 3
    && cleanInt(meta.activeOthers7d) >= 2
    && joinedAt > 0 && now - joinedAt >= DAY_MS;
}

// Suy tiến độ từ sổ thật, lưu bền max-merge (trừ onlineMinutes: ghi đè theo
// nguồn server mỗi lần suy, xem dưới). serverOpts CHỈ mã server cấp.
function deriveProgress(m, s, onlineState, now, serverOpts) {
  const p = s.progress;
  const bump = (k, v) => { if (v > cleanInt(p[k])) p[k] = v; };
  // Quân Lệnh: biên lai nhiệm vụ ngày, loại điểm danh.
  const questKeys = Object.keys(m.receipts || {})
    .filter((k) => k.startsWith("dailyquest:") && !k.endsWith(":checkin"));
  bump("quests", questKeys.length);
  // [DD221] Quân Lệnh alt ngày 5: chỉ biên lai ngày ≥ startDay+4.
  if (s.startDay) {
    const altFrom = new Date(Date.parse(s.startDay + "T00:00:00Z") + 4 * DAY_MS)
      .toISOString().slice(0, 10);
    bump("altQuests", questKeys.filter((k) => {
      const d = k.split(":")[1] || "";
      return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= altFrom;
    }).length);
  }
  // [DD221] Đoàn chỉ snapshot khi đủ D2+tenure; đã snapshot thật rồi rời
  // đoàn/reset tuần/tiêu cống hiến vẫn giữ (max-merge).
  if (guildQualifies(m, now)) {
    bump("guildTasks", cleanInt(m.weekly?.tasksDoneCount));
    if (cleanInt(m.contrib?.[m.guild]) > 0) bump("guildActivity", 1);
  }
  // Sử Ký: chronicleProgress + chronicleClaims + chronicleGold.
  const prog = m.chronicleProgress || {};
  const claims = m.chronicleClaims || {};
  const golds = m.chronicleGold || {};
  // [DD219] Đồng/Bạc quét 1-8; chương lạ 0/9+ không tính. Triện tách riêng.
  const chapters = CHRONICLE_ANY_CHAPTER ? [1, 2, 3, 4, 5, 6, 7, 8] : [1];
  for (const ch of chapters) {
    const tier = prog[String(ch)] || prog[ch];
    if (tier === "bronze" || tier === "silver" || tier === "gold"
      || claims[`${ch}:bronze`] || claims[`${ch}:silver`] || claims[`${ch}:gold`]) {
      bump("chronicleBronze", 1);
    }
    if (tier === "silver" || tier === "gold"
      || claims[`${ch}:silver`] || claims[`${ch}:gold`]) {
      bump("chronicleSilver", 1);
    }
  }
  // [DD219] Triện Vàng ngày 7 chỉ chương đầu.
  if (golds["1"] || golds[1] || claims["1:gold"]) bump("chronicleSeal", 1);
  // Online 15 phút [DD74+DD142]: chỉ nguồn server — sổ online
  // claimed/seconds (DD74) hoặc opts.onlineMinutesServer router cấp từ sổ
  // (DD142); KHÔNG đọc prefs, KHÔNG tin progress gieo sẵn (ghi đè). Đủ 15'
  // thì đóng dấu bền onlineServer15At (sổ reset theo ngày không làm mất).
  const claimedMin = Array.isArray(onlineState?.claimed)
    ? Math.max(0, ...onlineState.claimed.map((x) => Number(x) || 0)) : 0;
  const ledgerMin = Math.max(claimedMin, Math.floor(cleanInt(onlineState?.seconds) / 60));
  const serverMin = Math.max(ledgerMin, cleanInt(serverOpts?.onlineMinutesServer));
  if (serverMin >= 15 && !s.onlineServer15At) s.onlineServer15At = now;
  p.onlineMinutes = Math.max(serverMin, s.onlineServer15At ? 15 : 0);
  if (!p.onlineMinutes) delete p.onlineMinutes;
  return p;
}

const tutorialDone = (m) =>
  !!m.tutorialClaimed || Object.keys(m.tutorialParts || {}).length >= 3;

function checklistFor(m, p, day) {
  const item = (label, current, target) =>
    ({ label, current: Math.min(current, target), target, done: current >= target });
  const heroes = Object.keys(p.heroesPlayed || {}).length;
  switch (day) {
    case 1: return [
      item("Hoàn thành hướng dẫn 3 phần", tutorialDone(m) ? 1 : 0, 1),
      item("Chơi 1 trận 2v2", cleanInt(p.matches2v2), 1),
      item("Nhận 1 Quân Lệnh", cleanInt(p.quests), 1)];
    case 2: return [
      item("Chơi 3 trận", cleanInt(p.matches), 3),
      item("Trong đó 1 trận 2v2", cleanInt(p.matches2v2), 1),
      item("Online 15 phút", cleanInt(p.onlineMinutes), 15)];
    case 3: return [item("Sử Ký bất kỳ chương đạt Đồng", cleanInt(p.chronicleBronze), 1)];
    case 4: return [
      item("Sử Ký bất kỳ chương đạt Bạc", cleanInt(p.chronicleSilver), 1),
      item("Dùng 2 tướng khác nhau", heroes, 2)];
    // [DD221] Ngày 5/6 hai đường, item gắn path; client dùng ready/missing
    // của server, không suy "mọi item done".
    case 5: return ALT_PATH_ENABLED
      ? [{ ...item("Làm 2 nhiệm vụ Quân Đoàn (đoàn đủ điều kiện)",
            cleanInt(p.guildTasks), 2), path: "guild" },
         { ...item("Hoặc từ ngày 5: chơi 3 trận 2v2 với đối thủ thật",
            cleanInt(p.altMatches2v2), 3), path: "alt" },
         { ...item("và nhận 1 Quân Lệnh từ ngày 5",
            cleanInt(p.altQuests), 1), path: "alt" }]
      : [item("Làm 2 nhiệm vụ Quân Đoàn", cleanInt(p.guildTasks), 2)];
    case 6: return ALT_PATH_ENABLED
      ? [{ ...item("Hoạt động cùng Quân Đoàn (đoàn đủ điều kiện)",
            cleanInt(p.guildActivity), 1), path: "guild" },
         { ...item("Hoặc thắng 1 trận cùng bạn bè (tài khoản bạn ≥7 ngày)",
            cleanInt(p.friendWin), 1), path: "alt" }]
      : [item("Hoạt động cùng Quân Đoàn", cleanInt(p.guildActivity), 1)];
    case 7: return [
      item("Nhận 1 Quân Lệnh", cleanInt(p.quests), 1),
      item("Chơi 3 trận", cleanInt(p.matches), 3),
      item("Triện Vàng chương đầu Sử Ký", cleanInt(p.chronicleSeal), 1)];
    default: return [];
  }
}
const requirementsMet = (m, p, day) => {
  if (ALT_PATH_ENABLED && day === 5) {
    return cleanInt(p.guildTasks) >= 2
      || (cleanInt(p.altMatches2v2) >= 3 && cleanInt(p.altQuests) >= 1);
  }
  if (ALT_PATH_ENABLED && day === 6) {
    return cleanInt(p.guildActivity) >= 1 || cleanInt(p.friendWin) >= 1;
  }
  return checklistFor(m, p, day).every((i) => i.done);
};
const missingOf = (m, p, day) => {
  if (requirementsMet(m, p, day)) return [];
  const items = checklistFor(m, p, day);
  if (ALT_PATH_ENABLED && (day === 5 || day === 6)) {
    const guildMiss = items.filter((i) => i.path === "guild" && !i.done);
    const altMiss = items.filter((i) => i.path === "alt" && !i.done);
    const pick = altMiss.length <= guildMiss.length ? altMiss : guildMiss;
    return pick.map((i) => `${i.label} (${i.current}/${i.target})`);
  }
  return items.filter((i) => !i.done)
    .map((i) => `${i.label} (${i.current}/${i.target})`);
};

function altText(day) {
  if (!ALT_PATH_ENABLED) return "";
  if (day === 5) return "Chưa có Quân Đoàn? Từ ngày 5, chơi 3 trận 2v2 với đối thủ thật và nhận 1 Quân Lệnh vẫn đạt mốc này.";
  if (day === 6) return "Chưa có Quân Đoàn? Thắng 1 trận cùng bạn bè (tài khoản bạn đã ≥7 ngày) vẫn đạt mốc này.";
  return "";
}

// [DD221+DD142] Bộ đối thủ chuẩn hóa chặt: dị dạng/chứa chính mình/rỗng
// trả [] (parseOpponentIds trả null) — không lặng lẽ lọc rồi tính tiếp.
export function opponentIdsOf(input, selfId) {
  return parseOpponentIds(input, selfId) || [];
}

function view(m, s, now) {
  const age = ageDay(s, now);
  const p = s.progress;
  return {
    ok: true,
    newbie7: {
      startDay: s.startDay || null,
      ageDay: age,
      days: [1, 2, 3, 4, 5, 6, 7].map((d) => ({
        day: d,
        reward: NEWBIE7_REWARDS[d],
        claimed: !!s.claimed[d],
        unlocked: age >= d,
        expired: age > d + 3,
        ready: age >= d && age <= d + 3 && !s.claimed[d] && requirementsMet(m, p, d),
        checklist: checklistFor(m, p, d),
        alt: altText(d),
        missing: missingOf(m, p, d),
      })),
      progress: p,
    },
  };
}

// [DD74-A] Allowlist biên tin cậy.
export const NEWBIE7_CLIENT_ACTIONS = ["newbie7_view", "newbie7_claim"];
export const NEWBIE7_SERVER_EVENT_KINDS = ["match", "friendWin"];
export const NEWBIE7_SERVER_EVENT_SOURCES = ["settle"];
const DERIVED_KINDS = ["quests", "onlineMinutes", "chronicleBronze",
  "chronicleSilver", "chronicleSeal", "chronicleChain", "guildTasks", "guildActivity"];
const EVENT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,127}$/;
const HERO_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/;
const MATCH_MODES = ["1v1", "2v2"];

const reject = (msg) => { const e = new Error(msg); e.code = "NEWBIE7_REJECTED"; throw e; };

function normalizeHeroId(v) {
  if (v === undefined || v === null || v === "") return null;
  if (Number.isSafeInteger(v) && v > 0) return String(v);
  if (typeof v === "string" && HERO_ID_RE.test(v.trim())) return v.trim();
  reject("heroId không hợp lệ.");
}
function heroOwned(heroId, opts) {
  if (typeof opts?.isHeroOwned === "function") return !!opts.isHeroOwned(heroId);
  const owned = opts?.ownedHeroIds;
  if (owned instanceof Set) return owned.has(heroId) || owned.has(Number(heroId));
  if (Array.isArray(owned)) return owned.map(String).includes(heroId);
  return false;
}

// Lõi dùng chung; `channel` + `serverOpts` do mã server quyết định, không
// bao giờ từ payload client (input.config/onlineMinutesServer/source bị bỏ).
async function runNewbie7(db, user, input, now, channel, serverOpts) {
  // dot12: db/user/input/now rac -> reject chu dich, khong TypeError/cong thuong.
  if (!db || typeof db.transaction !== "function" || !user || typeof user !== "object"
      || !user.$id || !input || typeof input !== "object" || Array.isArray(input)
      || !Number.isFinite(now)) reject("Phien/yeu cau khong hop le.");
  const cfg = resolvePhanhConfig(serverOpts?.config);
  return db.transaction(async (tx) => {
    const m = (await tx.get("guild_members", user.$id)) || {};
    const onlineState = await tx.get("guilds", await onlineStateId(user.$id))
      .catch(() => null);
    const s = stateOf(m, now, user);
    const age = ageDay(s, now);
    const save = async () => tx.put("guild_members", user.$id, m);
    deriveProgress(m, s, onlineState, now, serverOpts);

    if (channel === "server") {
      // Chỉ tới được qua newbie7ServerEvent (nội bộ, không qua HTTP).
      const source = serverOpts?.source;
      if (!NEWBIE7_SERVER_EVENT_SOURCES.includes(source)) {
        reject("Nguồn event server không thuộc allowlist.");
      }
      const kind = String(input.kind || "");
      if (DERIVED_KINDS.includes(kind)) {
        reject(`Kind ${kind} suy từ sổ server, không nhận qua event.`);
      }
      if (!NEWBIE7_SERVER_EVENT_KINDS.includes(kind)) {
        reject("Kind event không thuộc allowlist.");
      }
      if (input.amount !== undefined && input.amount !== 1) {
        reject("amount event chỉ được vắng mặt hoặc bằng 1.");
      }
      const eventId = typeof input.eventId === "string" ? input.eventId.trim() : "";
      if (!EVENT_ID_RE.test(eventId)) reject("eventId không hợp lệ.");
      const key = source + ":" + eventId;
      if (s.receipts[key]) {
        await save();
        return { ...view(m, s, now), duplicate: true };
      }
      const p = s.progress;
      if (kind === "match") {
        if (input.mode !== undefined && !MATCH_MODES.includes(input.mode)) {
          reject("mode trận không thuộc allowlist.");
        }
        const heroId = normalizeHeroId(input.heroId);
        s.receipts[key] = now;
        // [DD142] Phanh đối thủ mọi tuổi, fail-closed khóa rỗng/bot/dị
        // dạng/chính mình; hạn mức TỪNG đối thủ theo cấu hình chờ phán.
        // [DD221] Kiểm trước khi cộng: trận quá hạn không tiêu hạn mức
        // của đối thủ mới trong bộ.
        const oppIds = parseOpponentIds(input, user.$id);
        let count = !!oppIds && cfg.opponentPerDayLimit > 0;
        if (oppIds) {
          const today = vnDay(now);
          for (const k of Object.keys(s.oppDay)) {
            if (!k.startsWith(today + ":opp:")) delete s.oppDay[k];
          }
          const keys = oppIds.map((id) => today + ":opp:" + id);
          if (keys.some((k) => cleanInt(s.oppDay[k]) >= cfg.opponentPerDayLimit)) {
            count = false;
          } else if (count) {
            for (const k of keys) s.oppDay[k] = cleanInt(s.oppDay[k]) + 1;
          }
        }
        if (count) {
          p.matches = cleanInt(p.matches) + 1;
          if (input.mode === "2v2") {
            p.matches2v2 = cleanInt(p.matches2v2) + 1;
            // [DD221] Alt ngày 5: từ tuổi 5, đối thủ thật (đã fail-closed
            // ở trên), không bỏ cuộc/AFK theo cờ settle.
            if (ALT_PATH_ENABLED && age >= 5
              && input.abandoned !== true && input.afk !== true) {
              p.altMatches2v2 = cleanInt(p.altMatches2v2) + 1;
            }
          }
          // [DD74] Tướng chỉ tính khi kiểm được sở hữu phía server.
          if (heroId && heroOwned(heroId, serverOpts)) {
            p.heroesPlayed = p.heroesPlayed || {};
            p.heroesPlayed[heroId] = 1;
          }
        }
      } else { // friendWin — [DD221] điều kiện alt ngày 6, amount đã khóa
        s.receipts[key] = now;
        const friendId = typeof input.friendId === "string" ? input.friendId.trim() : "";
        const friendCreated = cleanInt(input.friendCreatedAt)
          || Date.parse(input.friendCreatedAt || "") || 0;
        const oppIds = parseOpponentIds(input, user.$id);
        if (ALT_PATH_ENABLED && age >= 6 && input.win === true
          && friendId && friendId !== user.$id
          && friendCreated > 0 && now - friendCreated >= 7 * DAY_MS
          && oppIds && !oppIds.includes(friendId)
          && input.abandoned !== true && input.afk !== true) {
          p.friendWin = 1;
        }
      }
      await save();
      return view(m, s, now);
    }

    // Kênh client: allowlist cứng, kể cả payload tự khai channel/source.
    if (!NEWBIE7_CLIENT_ACTIONS.includes(input.action)) {
      reject("Action không thuộc allowlist client.");
    }

    if (input.action === "newbie7_claim") {
      const day = Number.isSafeInteger(input.day) ? input.day : 0;
      if (day < 1 || day > 7) throw new Error("Mốc tân thủ không hợp lệ.");
      if (s.claimed[day]) {
        await save();
        return { ...view(m, s, now), duplicate: true, granted: {} };
      }
      if (age < day) throw new Error("Mốc tân thủ chưa mở.");
      if (age > day + 3) throw new Error("Mốc tân thủ đã hết ân hạn.");
      if (!requirementsMet(m, s.progress, day)) {
        const err = new Error(
          `Chưa hoàn thành mốc tân thủ này. Còn thiếu: ${missingOf(m, s.progress, day).join("; ")}.`);
        err.missing = missingOf(m, s.progress, day);
        throw err;
      }
      const r = NEWBIE7_REWARDS[day];
      for (const k of ["silver", "gold", "tickets", "skinTickets", "pendingShards"]) {
        if (r[k]) m[k] = cleanInt(m[k]) + r[k];
      }
      s.claimed[day] = now;
      await save();
      return { ...view(m, s, now), duplicate: false, granted: r, walletDelta: r };
    }

    await save();
    return view(m, s, now);
  });
}

// Entry HTTP/client duy nhất. serverOpts (config/onlineMinutesServer) do
// ROUTER phía server tự dựng từ sổ thật — tuyệt đối không truyền payload
// client vào tham số này; input.config/input.onlineMinutesServer bị bỏ qua.
export async function newbie7Action(db, user, input, now = Date.now(), serverOpts) {
  return runNewbie7(db, user, input || {}, now, "client", serverOpts);
}

// Entry nội bộ server-only: chỉ mã trong process (settle) import gọi trực
// tiếp; KHÔNG nối dispatcher HTTP. opts={source:"settle", ownedHeroIds/
// isHeroOwned, config?, onlineMinutesServer?} do mã server cấp.
export async function newbie7ServerEvent(db, user, event, now = Date.now(), opts) {
  return runNewbie7(db, user, event || {}, now, "server", opts);
}
