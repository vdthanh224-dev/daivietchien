// Danh xưng hiển thị: một nguồn sự thật phía máy chủ.
// Tên client tự khai trong payload không bao giờ được dùng làm danh tính;
// chỉ account.name từ JWT Appwrite (đã lọc) hoặc tên đã đổi trong sổ này.
export const DISPLAY_NAME_MIN = 3;
export const DISPLAY_NAME_MAX = 16;
export const PREVIOUS_NAME_HOLD_MS = 7 * 24 * 60 * 60 * 1000;
// Bệ hạ chốt 2026-12-27: lần đầu miễn phí, sau 20.000 Bạc hoặc 100 Kim Cương/lần, không cooldown.
export const RENAME_FEE_SILVER = 20000;
export const RENAME_FEE_GOLD = 100;
const INDEX_ID = "display_names_v1";

export function foldDisplayName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

export function displayNameKey(value) {
  return foldDisplayName(value).replace(/[^a-z0-9]+/g, "");
}

export function displayNameCode(uid) {
  const clean = String(uid || "").replace(/[^a-zA-Z0-9]/g, "");
  return (clean.slice(-4) || "0000").toUpperCase();
}

const RESERVED_COMPACT = [
  "admin", "administrator", "quantri", "quantri vien", "quantrivien",
  "studio", "khoinguyenstudio", "hethong", "system", "daivietchien",
  "gamemaster", "moderator", "support", "hotro", "b dieuhanh", "bandieuhanh",
];
const RESERVED_EXACT = new Set(["gm", "mod", "ad", "qtv", "nph", "dev", "developer"]);
const PROFANE_COMPACT = [
  "ditme", "duma", "vcl", "clgt", "fuck", "shit", "bitch", "porn", "sex",
  "lonme", "cacme", "buoime", "deome", "ditconme",
];
const PROFANE_TOKENS = new Set([
  "địt", "lồn", "cặc", "buồi", "đéo", "đụ", "đĩ", "phò", "cave",
]);

export function normalizeDisplayName(value) {
  return String(value || "").normalize("NFC").replace(/\s+/g, " ").trim();
}

export function validateDisplayName(rawValue, { isAdmin = false } = {}) {
  const name = normalizeDisplayName(rawValue);
  const chars = Array.from(name);
  if (chars.length < DISPLAY_NAME_MIN) {
    return { ok: false, code: "too_short", name, error: `Danh xưng cần ít nhất ${DISPLAY_NAME_MIN} ký tự.` };
  }
  if (chars.length > DISPLAY_NAME_MAX) {
    return { ok: false, code: "too_long", name, error: `Danh xưng tối đa ${DISPLAY_NAME_MAX} ký tự.` };
  }
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name) || /[ ._-]$/.test(name) || /[._-]{2,}/.test(name)) {
    return { ok: false, code: "bad_chars", name, error: "Danh xưng chỉ gồm chữ, số, khoảng trắng, dấu chấm, gạch ngang hoặc gạch dưới." };
  }
  const folded = foldDisplayName(name);
  const compact = displayNameKey(name);
  const tokens = folded.split(/[^a-z0-9]+/).filter(Boolean);
  const digits = name.replace(/\D/g, "");
  if (/https?|www\.|@|\.(com|vn|net|org|io|gg)\b/i.test(name) || digits.length >= 9 || /^\d+$/.test(compact)) {
    return { ok: false, code: "contact", name, error: "Danh xưng không được chứa liên kết hoặc số điện thoại." };
  }
  const leet = compact.replace(/1/g, "i").replace(/0/g, "o").replace(/3/g, "e")
    .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
  const reserved = RESERVED_EXACT.has(compact) || RESERVED_EXACT.has(leet)
    || tokens.some((t) => RESERVED_EXACT.has(t))
    || RESERVED_COMPACT.some((word) => {
      const target = word.replace(/[^a-z0-9]+/g, "");
      return compact.includes(target) || leet.includes(target);
    });
  if (reserved && !isAdmin) {
    return { ok: false, code: "reserved", name, error: "Tên này dành riêng, hãy chọn tên khác." };
  }
  const rawTokens = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (PROFANE_COMPACT.some((word) => compact.includes(word)) || rawTokens.some((t) => PROFANE_TOKENS.has(t))) {
    return { ok: false, code: "profane", name, error: "Tên chứa từ chưa phù hợp, hãy chọn tên khác." };
  }
  return { ok: true, name, key: compact };
}

// Tên tài khoản cũ (trước khi có sổ): cắt trần 16, tên dành riêng/tục của
// người thường bị thay bằng danh xưng an toàn kèm mã phân biệt.
export function safeAccountDisplayName(account, isAdmin = false) {
  const raw = normalizeDisplayName(account?.name || "");
  const truncated = Array.from(raw).slice(0, DISPLAY_NAME_MAX).join("").replace(/[ ._-]+$/, "").trim();
  const checked = validateDisplayName(truncated, { isAdmin });
  if (checked.ok) return checked.name;
  return `Chiến Tướng ${displayNameCode(account?.$id)}`;
}

function cleanIndex(raw) {
  const index = raw && typeof raw === "object" ? raw : {};
  if (!index.names || typeof index.names !== "object") index.names = {};
  if (!index.previous || typeof index.previous !== "object") index.previous = {};
  return index;
}

function backfillCurrentName(index, account, member, isAdmin) {
  const uid = String(account?.$id || "");
  const stored = normalizeDisplayName(member?.displayName || "");
  const name = stored ? safeAccountDisplayName({ $id: uid, name: stored }, isAdmin)
    : safeAccountDisplayName(account, isAdmin);
  const key = displayNameKey(name);
  if (!key || !uid) return false;
  const holders = Array.isArray(index.names[key]) ? index.names[key].map(String) : [];
  if (holders.includes(uid)) return false;
  holders.push(uid); index.names[key] = holders.slice(-200);
  return true;
}
function duplicateInfo(index, key, uid) {
  const holders = Array.isArray(index.names[key]) ? index.names[key].map(String) : [];
  const others = holders.filter((holder) => holder !== uid);
  return { duplicate: others.length > 0, duplicateCount: others.length };
}

// Số lần đã đổi: bản ghi cũ chưa có bộ đếm nhưng đã từng đổi (displayName
// đã ghi) coi như đã dùng lần miễn phí; chưa từng đổi thì còn miễn phí.
export function renameChangeCount(member) {
  const raw = Number(member?.displayNameChangeCount);
  if (Number.isSafeInteger(raw) && raw >= 0) return raw;
  return member?.displayName ? 1 : 0;
}

function feeOf(member) {
  const changeCount = renameChangeCount(member);
  return {
    freeFirst: true,
    freeRemaining: changeCount === 0,
    changeCount,
    silver: RENAME_FEE_SILVER,
    gold: RENAME_FEE_GOLD,
  };
}

const walletInt = (value) => (Number.isSafeInteger(value) ? value : 0);

function viewOf(account, member, index, isAdmin, now) {
  const uid = String(account?.$id || "");
  const stored = normalizeDisplayName(member?.displayName || "");
  const name = stored ? safeAccountDisplayName({ $id: uid, name: stored }, isAdmin)
    : safeAccountDisplayName(account, isAdmin);
  const previousName = normalizeDisplayName(member?.previousDisplayName || "");
  const previousUntil = Number(member?.previousDisplayNameUntil || 0);
  const dup = duplicateInfo(index, displayNameKey(name), uid);
  return {
    ok: true,
    name,
    previousName: previousName && previousUntil > now ? previousName : "",
    previousNameUntil: previousName && previousUntil > now ? previousUntil : 0,
    changedAt: Number(member?.displayNameChangedAt || 0),
    isAdmin: !!isAdmin,
    nameCode: displayNameCode(uid),
    duplicate: dup.duplicate,
    duplicateCount: dup.duplicateCount,
    minLength: DISPLAY_NAME_MIN,
    maxLength: DISPLAY_NAME_MAX,
    fee: feeOf(member),
    balances: { silver: walletInt(member?.silver), gold: walletInt(member?.gold) },
    // Bệ hạ chốt thu phí/lần, không thời gian chờ.
    cooldownUntil: 0,
  };
}

export async function profileNameAction(db, account, input = {}, { isAdmin = false, now = Date.now() } = {}) {
  const uid = String(account?.$id || "");
  if (!uid) return { ok: false, code: "unauthorized", error: "Vui lòng đăng nhập lại." };
  const action = String(input.action || "");
  if (action === "profile_name_view") {
    return db.transaction(async (tx) => {
      const member = await tx.get("guild_members", uid) || {};
      const index = cleanIndex(await tx.get("guilds", INDEX_ID));
      if (backfillCurrentName(index, account, member, isAdmin))
        await tx.put("guilds", INDEX_ID, index);
      return viewOf(account, member, index, isAdmin, now);
    });
  }
  if (action !== "profile_name_change") {
    return { ok: false, code: "bad_action", error: "Hành động danh xưng không hợp lệ." };
  }
  const checked = validateDisplayName(input.name, { isAdmin });
  if (!checked.ok) return { ok: false, code: checked.code, error: checked.error };
  const requestId = String(input.requestId || "").slice(0, 80);
  return db.transaction(async (tx) => {
    const member = await tx.get("guild_members", uid) || {};
    const index = cleanIndex(await tx.get("guilds", INDEX_ID));
    backfillCurrentName(index, account, member, isAdmin);
    const current = viewOf(account, member, index, isAdmin, now);
    // Biên lai chống trừ đôi: thử lại cùng requestId (mất mạng/bấm đúp)
    // trả lại kết quả cũ, không đổi/trừ lần hai.
    const receipts = member.displayNameReceipts && typeof member.displayNameReceipts === "object"
      ? member.displayNameReceipts : {};
    if (requestId && Object.hasOwn(receipts,"r:"+requestId)) {
      const r = receipts["r:"+requestId];
      return {
        ...current, ok: true, duplicate: true,
        charged: { payWith: "", silver: 0, gold: 0 },
        walletDelta: { silver: 0, gold: 0 },
        message: "Yêu cầu đã xử lý trước đó; danh xưng hiện tại giữ nguyên, không trừ phí.",
      };
    }
    if (displayNameKey(current.name) === checked.key) {
      return { ...current, ok: true, unchanged: true, charged: { payWith: "", silver: 0, gold: 0 },
        walletDelta: { silver: 0, gold: 0 }, message: "Danh xưng không thay đổi." };
    }
    // Tên cũ của người khác đang giữ 7 ngày chống mạo danh: chưa ai được lấy.
    const held = index.previous[checked.key];
    if (held && String(held.uid || "") !== uid && Number(held.until || 0) > now) {
      return { ok: false, code: "previous_held", error: "Tên này vừa được người chơi khác sử dụng, hãy chọn tên khác." };
    }
    // Tên trùng người chơi khác: không đổi, không trừ phí.
    const dupNow = duplicateInfo(index, checked.key, uid);
    if (dupNow.duplicate) {
      return { ok: false, code: "duplicate_name", duplicate: true, duplicateCount: dupNow.duplicateCount,
        error: "Danh xưng này đã có người dùng, hãy chọn tên khác. Chưa trừ phí." };
    }
    // Phí: lần đầu miễn phí; từ lần sau chọn Bạc hoặc Kim Cương.
    // Mọi kiểm tra tên đã qua ở trên nên tên lọc/trùng không bao giờ bị trừ.
    const fee = feeOf(member);
    let payWith = "";
    let chargeSilver = 0;
    let chargeGold = 0;
    if (!fee.freeRemaining) {
      payWith = String(input.payWith || "");
      if (payWith !== "silver" && payWith !== "gold") {
        return { ok: false, code: "pay_with_required", fee,
          error: "Hãy chọn trả phí bằng Bạc hoặc Kim Cương." };
      }
      if (payWith === "silver") {
        const have = walletInt(member.silver);
        if (have < RENAME_FEE_SILVER) {
          return { ok: false, code: "insufficient_silver", fee,
            need: RENAME_FEE_SILVER, have, missing: RENAME_FEE_SILVER - have,
            error: `Chưa đủ Bạc: cần ${RENAME_FEE_SILVER}, đang có ${have}, còn thiếu ${RENAME_FEE_SILVER - have}. Chưa đổi danh xưng.` };
        }
        chargeSilver = RENAME_FEE_SILVER;
      } else {
        const have = walletInt(member.gold);
        if (have < RENAME_FEE_GOLD) {
          return { ok: false, code: "insufficient_gold", fee,
            need: RENAME_FEE_GOLD, have, missing: RENAME_FEE_GOLD - have,
            error: `Chưa đủ Kim Cương: cần ${RENAME_FEE_GOLD}, đang có ${have}, còn thiếu ${RENAME_FEE_GOLD - have}. Chưa đổi danh xưng.` };
        }
        chargeGold = RENAME_FEE_GOLD;
      }
    }
    const oldKey = displayNameKey(current.name);
    if (oldKey) {
      const holders = (Array.isArray(index.names[oldKey]) ? index.names[oldKey] : [])
        .map(String).filter((holder) => holder !== uid);
      if (holders.length) index.names[oldKey] = holders; else delete index.names[oldKey];
      index.previous[oldKey] = { uid, name: current.name, until: now + PREVIOUS_NAME_HOLD_MS };
    }
    const holders = Array.isArray(index.names[checked.key]) ? index.names[checked.key].map(String) : [];
    if (!holders.includes(uid)) holders.push(uid);
    index.names[checked.key] = holders.slice(-200);
    if (index.previous[checked.key]?.uid === uid) delete index.previous[checked.key];
    // Dọn tên cũ hết hạn để sổ không phình vô hạn.
    for (const [key, entry] of Object.entries(index.previous)) {
      if (Number(entry?.until || 0) <= now) delete index.previous[key];
    }
    if (chargeSilver) member.silver = walletInt(member.silver) - chargeSilver;
    if (chargeGold) member.gold = walletInt(member.gold) - chargeGold;
    member.name = checked.name;
    member.displayName = checked.name;
    member.previousDisplayName = current.name;
    member.previousDisplayNameUntil = now + PREVIOUS_NAME_HOLD_MS;
    member.displayNameChangedAt = now;
    member.displayNameChangeCount = fee.changeCount + 1;
    if (requestId) {
      receipts["r:"+requestId] = { name: checked.name, previousName: current.name,
        payWith, silver: chargeSilver, gold: chargeGold, at: now };
      const keys = Object.keys(receipts);
      for (const key of keys.slice(0, Math.max(0, keys.length - 20))) delete receipts[key];
      member.displayNameReceipts = receipts;
    }
    await tx.put("guild_members", uid, member);
    await tx.put("guilds", INDEX_ID, index);
    const view = viewOf(account, member, index, isAdmin, now);
    return {
      ...view,
      previousName: current.name,
      charged: { payWith, silver: chargeSilver, gold: chargeGold },
      walletDelta: { silver: -chargeSilver, gold: -chargeGold },
      message: fee.freeRemaining
        ? "Đã đổi danh xưng miễn phí lần đầu trên mọi bề mặt."
        : "Đã đổi danh xưng trên mọi bề mặt.",
    };
  });
}

export async function backfillDisplayName(db, account, isAdmin = false) {
  if (!account?.$id) return false;
  return db.transaction(async tx => {
    const member = await tx.get("guild_members", account.$id) || {};
    const index = cleanIndex(await tx.get("guilds", INDEX_ID));
    if (!backfillCurrentName(index, account, member, isAdmin)) return false;
    await tx.put("guilds", INDEX_ID, index);
    return true;
  }).catch(() => false);
}
