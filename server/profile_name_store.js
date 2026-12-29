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
function shardId(key){return INDEX_ID+"_"+(String(key||"")[0]||"0");}
const ALL_SHARDS=[..."abcdefghijklmnopqrstuvwxyz0123456789"].map(c=>INDEX_ID+"_"+c);
// Chỉ đọc shard của khóa liên quan (+ sổ legacy INDEX_ID). Trước đây mỗi
// backfill đọc 37 shard + ghi 38 shard: 89% reads, 97% writes khi load
// trận (thẻ #38). Sổ legacy còn dữ liệu thì di trú một lần sang shard
// rồi xóa legacy, tránh tên đã gỡ bị legacy hồi sinh.
async function loadIndex(tx,keys,full=false){
  const legacy=cleanIndex(await tx.get("guilds",INDEX_ID));
  const legacyHas=Object.keys(legacy.names).length>0||Object.keys(legacy.previous).length>0;
  const ids=full||legacyHas?ALL_SHARDS:[...new Set((keys||[]).filter(Boolean).map(shardId))];
  const idx={names:{...legacy.names},previous:{...legacy.previous}};
  for(const id of ids){const part=cleanIndex(await tx.get("guilds",id));Object.assign(idx.names,part.names);Object.assign(idx.previous,part.previous);}
  if(legacyHas){await saveIndex(tx,idx,null,true);await tx.put("guilds",INDEX_ID,{names:{},previous:{}});}
  idx._full=full||legacyHas;
  idx._orig=new Map(ALL_SHARDS.map(id=>[id,JSON.stringify(shardPart(idx,id))]));
  return idx;
}
// Chỉ ghi shard của khóa liên quan; keys=null ghi mọi shard (di trú/full).
// Dọn dẹp cơ hội ở shard khác không ghi lại vẫn an toàn: hạn giữ tên cũ
// và tính hợp lệ đều kiểm lại lúc dùng.
function shardPart(index,id){const part={names:{},previous:{}};for(const [k,v] of Object.entries(index.names))if(shardId(k)===id)part.names[k]=v;for(const [k,v] of Object.entries(index.previous))if(shardId(k)===id)part.previous[k]=v;return part;}
async function saveIndex(tx,index,keys,all=false){
  const ids=all||!keys?ALL_SHARDS:[...new Set(keys.filter(Boolean).map(shardId))];
  for(const id of ids){const part=shardPart(index,id);
    if(index._orig&&index._orig.get(id)===JSON.stringify(part))continue; // shard không đổi không ghi
    await tx.put("guilds",id,part);}
}

export function foldDisplayName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐÐð]/g, "d")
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

// Chỉ chữ Latinh cơ bản + chữ tiếng Việt tường minh. Không mở cả Latin-1:
// Ð/ð (Eth) giả Đ/đ, Ø/Æ/ß/þ/Ñ đều không phải chữ tiếng Việt.
const VIETNAMESE_LATIN1 = new Set(Array.from("ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚÝàáâãèéêìíòóôõùúý").map((ch) => ch.codePointAt(0)));
export function isAllowedDisplayNameCodepoint(code) {
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
    || [32, 45, 46, 95, 258, 259, 272, 273, 296, 297, 360, 361, 416, 417, 431, 432].includes(code)
    || VIETNAMESE_LATIN1.has(code) || (code >= 0x1ea0 && code <= 0x1ef9);
}
const HIDDEN_CODES = new Set([0x00ad,0x061c,0x180e,0x200b,0x200c,0x200d,0x200e,0x200f,0x202a,0x202b,0x202c,0x202d,0x202e,0x2060,0x2061,0x2062,0x2063,0x2064,0x2066,0x2067,0x2068,0x2069,0xfeff]);
export function isHiddenDisplayNameCodepoint(code) {
  return code < 32 || (code >= 0x7f && code <= 0x9f) || HIDDEN_CODES.has(code) || (code >= 0xfe00 && code <= 0xfe0f);
}
const COMBINING_MARKS = new Set([0x0300,0x0301,0x0302,0x0303,0x0306,0x0309,0x031b,0x0323]);
const CONFUSABLE_SKELETON = new Map(Object.entries({
  "А":"a","а":"a","Α":"a","α":"a","Ａ":"a","ａ":"a","В":"b","Β":"b","С":"c","с":"c","ϲ":"c","Ｃ":"c",
  "Е":"e","е":"e","Ε":"e","ε":"e","Ｅ":"e","Н":"h","Η":"h","І":"i","і":"i","Ι":"i","ι":"i","Ｉ":"i",
  "Ј":"j","Κ":"k","κ":"k","М":"m","Μ":"m","Ｍ":"m","Ν":"n","ν":"n","О":"o","о":"o","Ο":"o","ο":"o","Ｏ":"o","ｏ":"o",
  "Р":"p","р":"p","Ρ":"p","ρ":"p","Ѕ":"s","ѕ":"s","Ｓ":"s","Т":"t","Τ":"t","τ":"t","ｕ":"u","Ｕ":"u",
  "Х":"x","х":"x","Χ":"x","χ":"x","Ｘ":"x","Ｙ":"y","ｙ":"y","Ｚ":"z","ｚ":"z",
  "ｄ":"d","ｍ":"m","ｎ":"n","ｒ":"r","ｔ":"t","ｖ":"v","ｗ":"w","ｇ":"g","ｌ":"l","ｐ":"p","ｓ":"s","ｂ":"b","ｃ":"c","ｅ":"e","ｆ":"f","ｈ":"h","ｊ":"j","ｋ":"k","ｑ":"q","ｘ":"x","ｙ":"y","ｚ":"z",
  "Ð":"d","ð":"d","Ø":"o","ø":"o","Æ":"ae","æ":"ae","ß":"ss","Þ":"th","þ":"th","Ñ":"n","ñ":"n","Ｄ":"d","Ｍ":"m","Ｎ":"n","Ｒ":"r","Ｔ":"t","Ｖ":"v","Ｗ":"w","Ｇ":"g","Ｌ":"l","Ｐ":"p","Ｓ":"s","Ｂ":"b","Ｃ":"c","Ｅ":"e","Ｆ":"f","Ｈ":"h","Ｊ":"j","Ｋ":"k","Ｑ":"q","Ｘ":"x","Ｙ":"y","Ｚ":"z",
}));
export function displayNameInvalidChars(rawValue) {
  const raw = String(rawValue || "");
  const chars = Array.from(raw);
  const invalid = [];
  for (let i = 0; i < chars.length;) {
    const start = i;
    i += 1;
    while (i < chars.length && /^\p{M}$/u.test(chars[i])) i += 1;
    const cluster = chars.slice(start, i).join("");
    const composed = Array.from(cluster.normalize("NFC"));
    const valid = composed.length === 1 && isAllowedDisplayNameCodepoint(composed[0].codePointAt(0))
      && chars.slice(start + 1, i).every((ch) => COMBINING_MARKS.has(ch.codePointAt(0)));
    if (valid) continue;
    for (let index = start; index < i; index += 1) {
      const ch = chars[index];
      const code = ch.codePointAt(0);
      const hidden = isHiddenDisplayNameCodepoint(code);
      invalid.push({ index, utf16Index: chars.slice(0, index).join("").length, char: ch, display: hidden ? `[ẩn U+${code.toString(16).toUpperCase().padStart(4,"0")}]` : ch,
        code, codePoint: `U+${code.toString(16).toUpperCase().padStart(4,"0")}`, hidden,
        label: hidden ? `ký tự ẩn U+${code.toString(16).toUpperCase().padStart(4,"0")}` : `U+${code.toString(16).toUpperCase().padStart(4,"0")}` });
    }
  }
  return invalid;
}
function confusableSkeleton(value) {
  let out = "";
  for (const ch of String(value || "").normalize("NFC")) {
    const mapped = CONFUSABLE_SKELETON.get(ch) || foldDisplayName(ch);
    for (const c of mapped) if (/[a-z0-9]/.test(c)) out += c;
  }
  return out;
}
export function normalizeDisplayName(value) {
  // Chỉ gọn khoảng trắng ASCII; NBSP/tab/zero-width phải lộ diện để bị chặn.
  return String(value || "").normalize("NFC").replace(/ +/g, " ").replace(/^ +| +$/g, "");
}

export function validateDisplayName(rawValue, { isAdmin = false } = {}) {
  const raw = String(rawValue || "");
  const name = normalizeDisplayName(raw);
  const invalidChars = displayNameInvalidChars(raw);
  if (invalidChars.length) {
    const labels = invalidChars.map((item) => item.hidden
      ? `ký tự ẩn (${item.codePoint})` : `“${item.display}” (${item.codePoint})`);
    let error = `Chỉ dùng chữ Latinh/tiếng Việt. Ký tự ${labels.join(", ")} không hợp lệ.`;
    const skeleton = confusableSkeleton(raw);
    const leet = skeleton.replace(/1/g, "i").replace(/0/g, "o").replace(/3/g, "e")
      .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
    if (RESERVED_COMPACT.some((word) => {
      const target = word.replace(/[^a-z0-9]+/g, "");
      return skeleton.includes(target) || leet.includes(target);
    }) || RESERVED_EXACT.has(skeleton)) error += " Tên này giống danh xưng dành riêng.";
    return { ok: false, code: "bad_chars", name, invalidChars, error };
  }
  const chars = Array.from(name);
  if (chars.length < DISPLAY_NAME_MIN) {
    return { ok: false, code: "too_short", name, invalidChars, error: `Danh xưng cần ít nhất ${DISPLAY_NAME_MIN} ký tự.` };
  }
  if (chars.length > DISPLAY_NAME_MAX) {
    return { ok: false, code: "too_long", name, invalidChars, error: `Danh xưng tối đa ${DISPLAY_NAME_MAX} ký tự.` };
  }
  if (/^[ ._-]/.test(name) || /[ ._-]$/.test(name) || /[._-]{2,}/.test(name)) {
    return { ok: false, code: "bad_chars", name, invalidChars,
      error: "Dấu chấm, gạch ngang hoặc gạch dưới chỉ đặt giữa các chữ/số và không đặt liên tiếp." };
  }
  const folded = foldDisplayName(name);
  const compact = displayNameKey(name);
  const tokens = folded.split(/[^a-z0-9]+/).filter(Boolean);
  const digits = name.replace(/\D/g, "");
  if (/https?|www\.|@|\.(com|vn|net|org|io|gg)\b/i.test(name) || digits.length >= 9 || /^\d+$/.test(compact) || !compact) {
    return { ok: false, code: "contact", name, invalidChars, error: "Danh xưng không được chứa liên kết hoặc số điện thoại." };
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
    return { ok: false, code: "reserved", name, invalidChars, error: "Tên này dành riêng, hãy chọn tên khác." };
  }
  const rawTokens = name.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (PROFANE_COMPACT.some((word) => compact.includes(word)) || rawTokens.some((t) => PROFANE_TOKENS.has(t))) {
    return { ok: false, code: "profane", name, invalidChars, error: "Tên chứa từ chưa phù hợp, hãy chọn tên khác." };
  }
  return { ok: true, name, key: compact, invalidChars };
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

function rawCurrentDisplayName(account, member) {
  return String(member?.displayName || account?.name || "");
}
export function scanDisplayNameIndex(index, now = Date.now()) {
  let changed = false;
  for (const [key, holdersRaw] of Object.entries(index.names || {})) {
    const holders = [...new Set((Array.isArray(holdersRaw) ? holdersRaw : []).map(String).filter(Boolean))];
    if (!/^[a-z0-9]+$/.test(key) || !holders.length) { delete index.names[key]; changed = true; continue; }
    if (JSON.stringify(holders) !== JSON.stringify(holdersRaw)) { index.names[key] = holders; changed = true; }
  }
  for (const [key, entry] of Object.entries(index.previous || {})) {
    const name = String(entry?.name || "");
    if (!/^[a-z0-9]+$/.test(key) || !entry?.uid || Number(entry.until || 0) <= now
      || displayNameInvalidChars(name).length || displayNameKey(name) !== key) {
      delete index.previous[key]; changed = true;
    }
  }
  return changed;
}
function prepareCurrentName(index, account, member, isAdmin, now = Date.now()) {
  const uid = String(account?.$id || "");
  const rawName = rawCurrentDisplayName(account, member);
  const invalidChars = displayNameInvalidChars(rawName);
  const safeName = safeAccountDisplayName({ $id: uid, name: rawName }, isAdmin);
  let memberChanged = false;
  let indexChanged = scanDisplayNameIndex(index, now);
  if (invalidChars.length && !member.displayNameHomoglyphFreeUsed && !member.displayNameHomoglyphFree) {
    member.displayNameHomoglyphFree = true;
    member.displayNameHomoglyphName = rawName;
    member.displayNameHomoglyphDetectedAt = now;
    memberChanged = true;
  }
  if (member.previousDisplayName && displayNameInvalidChars(member.previousDisplayName).length) {
    member.previousDisplayName = "";
    member.previousDisplayNameUntil = 0;
    memberChanged = true;
  }
  const safeKey = displayNameKey(safeName);
  if (uid && safeKey) {
    for (const [key, holdersRaw] of Object.entries(index.names)) {
      const holders = (Array.isArray(holdersRaw) ? holdersRaw : []).map(String);
      if (key !== safeKey && holders.includes(uid)) {
        const next = holders.filter((holder) => holder !== uid);
        if (next.length) index.names[key] = next; else delete index.names[key];
        // Chuyển tên qua backfill vẫn giữ tên cũ 7 ngày, kẻ khác không chiếm được.
        const oldName = displayNameKey(member.previousDisplayName || "") === key
          ? member.previousDisplayName : key;
        if (!displayNameInvalidChars(oldName).length)
          index.previous[key] = { uid, name: oldName, until: now + PREVIOUS_NAME_HOLD_MS };
        indexChanged = true;
      }
    }
    const holders = Array.isArray(index.names[safeKey]) ? index.names[safeKey].map(String) : [];
    if (!holders.includes(uid)) {
      holders.push(uid);
      index.names[safeKey] = holders.slice(-200);
      indexChanged = true;
    }
  }
  for (const [key, entry] of Object.entries(index.previous)) {
    if (String(entry?.uid || "") === uid && displayNameInvalidChars(entry?.name || "").length) {
      delete index.previous[key];
      indexChanged = true;
    }
  }
  const homoglyphFree = invalidChars.length > 0 && member.displayNameHomoglyphFree === true;
  return { rawName, safeName, invalidChars, homoglyphFree,
    renameRequired: invalidChars.length > 0, memberChanged, indexChanged };
}
function backfillCurrentName(index, account, member, isAdmin) {
  return prepareCurrentName(index, account, member, isAdmin).indexChanged;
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

function feeOf(member, homoglyphFree = false) {
  const changeCount = renameChangeCount(member);
  const firstFreeRemaining = changeCount === 0;
  return {
    freeFirst: true,
    freeRemaining: firstFreeRemaining || homoglyphFree,
    firstFreeRemaining,
    homoglyphFreeRemaining: !!homoglyphFree,
    freeReason: homoglyphFree ? "homoglyph" : (firstFreeRemaining ? "first" : ""),
    changeCount,
    silver: RENAME_FEE_SILVER,
    gold: RENAME_FEE_GOLD,
  };
}

const walletInt = (value) => (Number.isSafeInteger(value) ? value : 0);

function viewOf(account, member, index, isAdmin, now, prepared = null) {
  const uid = String(account?.$id || "");
  const state = prepared || prepareCurrentName(index, account, member, isAdmin, now);
  const name = state.safeName;
  const previousName = normalizeDisplayName(member?.previousDisplayName || "");
  const previousUntil = Number(member?.previousDisplayNameUntil || 0);
  const dup = duplicateInfo(index, displayNameKey(name), uid);
  const fee = feeOf(member, state.homoglyphFree);
  return {
    ok: true,
    name,
    currentName: state.rawName,
    renameRequired: state.renameRequired ? {
      required: true, reason: "homoglyph", currentName: state.rawName,
      invalidChars: state.invalidChars, free: state.homoglyphFree,
      mail: { id: `danh-xung-homoglyph:${uid}`, kind: "danh-xung-homoglyph",
        title: "Danh xưng cần đổi lại",
        content: "Danh xưng hiện tại chứa ký tự giống chữ Latinh hoặc ký tự ẩn/biểu tượng. Hãy đổi sang chữ Latinh/tiếng Việt; lần đổi sửa này miễn phí, không tính lượt đổi và không hiện thẻ tiền." },
    } : { required: false, reason: "", currentName: state.rawName, invalidChars: [], free: false, mail: null },
    previousName: previousName && previousUntil > now && !displayNameInvalidChars(previousName).length ? previousName : "",
    previousNameUntil: previousName && previousUntil > now && !displayNameInvalidChars(previousName).length ? previousUntil : 0,
    changedAt: Number(member?.displayNameChangedAt || 0),
    isAdmin: !!isAdmin,
    nameCode: displayNameCode(uid),
    duplicate: dup.duplicate,
    duplicateCount: dup.duplicateCount,
    minLength: DISPLAY_NAME_MIN,
    maxLength: DISPLAY_NAME_MAX,
    fee,
    balances: { silver: walletInt(member?.silver), gold: walletInt(member?.gold) },
    cooldownUntil: 0,
  };
}


// member.displayNameIndexKey ghi khóa đang nằm trong chỉ mục. Có khóa này
// thì chỉ nạp shard cũ + shard mới; chưa có (sổ cũ) quét toàn bộ một lần
// rồi đóng dấu, lần sau rẻ. Chu trình A->B->A vẫn đối chiếu sổ thật.
function indexKeysFor(member,account,extra=[],isAdmin=false){
  const raw=member?.displayName||account?.name||"";
  const cur=displayNameKey(raw);
  const safe=displayNameKey(safeAccountDisplayName({$id:account?.$id,name:raw},isAdmin));
  const prev=displayNameKey(member?.previousDisplayName||"");
  // Tài khoản mới (member trống) chưa từng vào chỉ mục: không quét toàn bộ.
  // Member cũ có tên mà chưa đóng dấu mới quét một lần để gỡ khóa cũ.
  const legacyUnstamped=!member?.displayNameIndexKey&&!!(member?.displayName||member?.previousDisplayName);
  return {cur,keys:[member?.displayNameIndexKey||"",cur,safe,prev,...extra].filter(Boolean),
    full:legacyUnstamped};
}
function stampIndexKey(member,prepared){
  const key=displayNameKey(prepared.safeName);
  if(key&&member.displayNameIndexKey!==key){member.displayNameIndexKey=key;return true;}
  return false;
}
export async function profileNameAction(db, account, input = {}, { isAdmin = false, now = Date.now() } = {}) {
  const uid = String(account?.$id || "");
  if (!uid) return { ok: false, code: "unauthorized", error: "Vui lòng đăng nhập lại." };
  const action = String(input.action || "");
  if (action === "profile_name_view") {
    return db.transaction(async (tx) => {
      const member = await tx.get("guild_members", uid) || {};
      const ik=indexKeysFor(member,account,[],isAdmin);
      const index = await loadIndex(tx,ik.keys,ik.full);
      const prepared = prepareCurrentName(index, account, member, isAdmin, now);
      const stamped=stampIndexKey(member,prepared);
      if (prepared.memberChanged||stamped) await tx.put("guild_members", uid, member);
      if (prepared.indexChanged) await saveIndex(tx,index,[...ik.keys,displayNameKey(prepared.safeName)],index._full);
      return viewOf(account, member, index, isAdmin, now, prepared);
    });
  }
  if (action !== "profile_name_change") {
    return { ok: false, code: "bad_action", error: "Hành động danh xưng không hợp lệ." };
  }
  const checked = validateDisplayName(input.name, { isAdmin });
  if (!checked.ok) return { ok: false, code: checked.code, error: checked.error, invalidChars: checked.invalidChars || [] };
  const requestId = String(input.requestId || "").slice(0, 80);
  return db.transaction(async (tx) => {
    const member = await tx.get("guild_members", uid) || {};
    const ik=indexKeysFor(member,account,[checked.key],isAdmin);
    const index = await loadIndex(tx,ik.keys,ik.full);
    const prepared = prepareCurrentName(index, account, member, isAdmin, now);
    const current = viewOf(account, member, index, isAdmin, now, prepared);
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
    if (!prepared.renameRequired && displayNameKey(current.name) === checked.key) {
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
    const fee = feeOf(member, prepared.homoglyphFree);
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
      if (!prepared.renameRequired)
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
    member.previousDisplayName = prepared.renameRequired ? "" : current.name;
    member.previousDisplayNameUntil = prepared.renameRequired ? 0 : now + PREVIOUS_NAME_HOLD_MS;
    member.displayNameChangedAt = now;
    member.displayNameChangeCount = prepared.homoglyphFree ? fee.changeCount : fee.changeCount + 1;
    if (prepared.homoglyphFree) {
      member.displayNameHomoglyphFree = false;
      member.displayNameHomoglyphFreeUsed = true;
      member.displayNameHomoglyphFixedAt = now;
    }
    if (requestId) {
      receipts["r:"+requestId] = { name: checked.name, previousName: prepared.renameRequired ? "" : (prepared.rawName || current.name),
        payWith, silver: chargeSilver, gold: chargeGold, homoglyphFree: prepared.homoglyphFree, at: now };
      const keys = Object.keys(receipts);
      for (const key of keys.slice(0, Math.max(0, keys.length - 20))) delete receipts[key];
      member.displayNameReceipts = receipts;
    }
    member.displayNameIndexKey=checked.key;
    await tx.put("guild_members", uid, member);
    await saveIndex(tx,index,[...ik.keys,displayNameKey(current.name),checked.key],index._full);
    const view = viewOf({ ...account, name: checked.name }, member, index, isAdmin, now);
    return {
      ...view,
      previousName: prepared.renameRequired ? "" : (prepared.rawName || current.name),
      previousNameUntil: prepared.renameRequired ? 0 : view.previousNameUntil,
      homoglyphFree: prepared.homoglyphFree,
      charged: { payWith, silver: chargeSilver, gold: chargeGold },
      walletDelta: { silver: -chargeSilver, gold: -chargeGold },
      message: prepared.homoglyphFree
        ? "Đã đổi danh xưng miễn phí do sửa ký tự giả dạng; không tính lượt đổi."
        : (fee.firstFreeRemaining
          ? "Đã đổi danh xưng miễn phí lần đầu trên mọi bề mặt."
          : "Đã đổi danh xưng trên mọi bề mặt."),
    };
  });
}

// Không cache backfill: cache theo account.name từng che chu trình
// A→B→A và cấp/gỡ admin trong cùng phút, để tên đang hiển thị rời
// chỉ mục cho kẻ khác chiếm. Luôn đối chiếu sổ thật mỗi lần.
export async function backfillDisplayName(db, account, isAdmin = false) {
  if (!account?.$id) return false;
  return db.transaction(async tx => {
    const member = await tx.get("guild_members", account.$id) || {};
    const ik=indexKeysFor(member,account,[],isAdmin);
    const index = await loadIndex(tx,ik.keys,ik.full);
    const prepared = prepareCurrentName(index, account, member, isAdmin);
    const stamped=stampIndexKey(member,prepared);
    if (!prepared.memberChanged && !prepared.indexChanged && !stamped) return false;
    if (prepared.memberChanged||stamped) await tx.put("guild_members", account.$id, member);
    if (prepared.indexChanged) await saveIndex(tx,index,[...ik.keys,displayNameKey(prepared.safeName)],index._full);
    return true;
  }).catch(() => false);
}
