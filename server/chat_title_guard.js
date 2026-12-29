// Thẻ #22 hệ 2: chống danh hiệu giả admin/GM/mod mọi biến thể homoglyph,
// zero-width, fullwidth, dấu cách chèn. Danh hiệu chỉ hiện khi server xác
// thực sở hữu + còn hạn (lọc ở nơi cấp: member/ev store), guard này lọc
// giả mạo + hết hạn ở mọi gói chat.
const HOMOGLYPH = {
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y",
  "і": "i", "ј": "j", "ѕ": "s", "һ": "h", "ԁ": "d", "ɡ": "g", "ⅿ": "m",
  "α": "a", "ο": "o", "ρ": "p", "τ": "t", "ι": "i", "ν": "v", "κ": "k",
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a",
};
export function titleSkeleton(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[​-‍﻿⁠­]/g, "")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .split("").map((ch) => HOMOGLYPH[ch] ?? ch).join("")
    .replace(/[^a-z0-9]/g, "");
}
const RESERVED = new Set([
  "admin", "administrator", "admins", "gm", "gamemaster", "mod", "moderator",
  "quantri", "quantri vien".replace(/ /g, ""), "quantrivien", "sysop",
  "system", "support", "staff", "owner", "developer", "dev",
  "bet ha".replace(/ /g, ""), "beha", "vuong", "hoangde",
]);
export function isFakeAdminTitle(value) {
  const sk = titleSkeleton(value);
  if (!sk) return false;
  if (RESERVED.has(sk)) return true;
  // Chứa nguyên cụm giả mạo ở đầu/cuối (vd "admin123", "xadmin", "gm_vn").
  return /^(admin|administrator|gamemaster|moderator|quantri|sysop)/.test(sk)
    || /(admin|administrator|gamemaster|moderator)$/.test(sk);
}
// titles: mảng string hoặc {id|name, expiresAt|until}; trả mảng string sạch.
export function filterServerTitles(titles, isAdmin = false, now = Date.now()) {
  const out = [];
  for (const raw of Array.isArray(titles) ? titles : []) {
    const name = typeof raw === "string" ? raw : String(raw?.name || raw?.id || "");
    if (!name) continue;
    const exp = typeof raw === "object" && raw !== null ? Number(raw.expiresAt ?? raw.until ?? 0) : 0;
    if (exp > 0 && exp <= now) continue; // hết hạn (vd Top 3 sự kiện 30 ngày)
    if (!isAdmin && isFakeAdminTitle(name)) continue;
    if (!out.includes(name)) out.push(name);
    if (out.length >= 64) break;
  }
  return out;
}
export function stripFakeAdminTitle(title, titles, isAdmin = false, now = Date.now()) {
  const cleanTitles = filterServerTitles(titles, isAdmin, now);
  const cleanTitle = !isAdmin && isFakeAdminTitle(title) ? "" : String(title || "");
  return { title: cleanTitle, titles: cleanTitles };
}
