// Cổng pháp lý + thưởng xác thực email (thẻ #16, chuẩn Lại Bộ 2026-12-29).
// Registrant: đủ 16 là chính người chơi; dưới 16 là giám hộ đủ 18 đăng ký
// bằng thông tin giám hộ, OTP vào số giám hộ. Email chỉ nhắc/thưởng, không
// chặn chơi. OTP chỉ lưu hash, hạn 5 phút, tối đa 5 lần thử, cooldown 60s
// chỉ sau gửi thành công, trần 5/ngày VN theo tài khoản và SĐT (giữ chỗ
// nguyên tử trong transaction, gửi lỗi xóa challenge + nhả giữ chỗ).
// Trần chỉ tính sau khi gửi thành công; tỉa khóa ngày cũ trong otp_phone_index_v1.
import { randomInt, randomUUID } from "node:crypto";
const ICT_MS = 7 * 3600000, DAY = 86400000;
export const WARNING180_TEXT = "Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe";
const int = v => Number.isSafeInteger(v) ? v : 0;
const isSafeNonNeg = v => Number.isSafeInteger(v) && v >= 0;
export function vnDayKey(now) {
  const d = new Date(now + ICT_MS), p = n => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}
export function normalizeVnPhone(raw) {
  let s = String(raw || "").replace(/[\s.\-()]/g, "");
  if (s.startsWith("+84")) s = "0" + s.slice(3);
  else if (s.startsWith("84") && s.length === 11) s = "0" + s.slice(2);
  return /^0[35789]\d{8}$/.test(s) ? s : "";
}
export function ageOn(birthDate, now) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthDate || ""));
  if (!m) return -1;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return -1;
  const today = vnDayKey(now).split("-").map(Number);
  let age = today[0] - y;
  if (today[1] < mo || (today[1] === mo && today[2] < d)) age -= 1;
  if (age < 0) return -1;
  return age;
}
async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
const maskPhone = phone => phone ? phone.slice(0, 3) + "****" + phone.slice(-3) : "";
const normName = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
const RELATIONS = new Set(["cha", "me", "mẹ", "father", "mother", "guardian",
  "nguoi_giam_ho", "người giám hộ", "người giám hộ hợp pháp", "legal_guardian"]);
const normRelation = r => {
  const s = String(r || "").trim().toLowerCase();
  if (["cha", "father"].includes(s)) return "cha";
  if (["me", "mẹ", "mother"].includes(s)) return "me";
  if (RELATIONS.has(s)) return "nguoi_giam_ho";
  return "";
};
// 02 ngày làm việc (T2–T6 giờ VN, chưa trừ ngày lễ — ghi rõ giới hạn).
export function respondByBusinessDays(now, days = 2) {
  let t = now, left = days;
  while (left > 0) {
    t += DAY;
    const dow = new Date(t + ICT_MS).getUTCDay();
    if (dow >= 1 && dow <= 5) left -= 1;
  }
  return t;
}
export function addCalendarMonths(now, months) {
  const d = new Date(now + ICT_MS);
  const day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime() - ICT_MS;
}
function playerBirthDateOf(legal) {
  return legal?.playerBirthDate || legal?.birthDate || "";
}
function isCompleteLegal(legal, now) {
  if (!legal || legal.complete !== true || !legal.phoneVerifiedAt) return false;
  if (legal.schemaVersion >= 2) {
    const reg = legal.registrant || {};
    if (!reg.fullName || !reg.birthDate || !normalizeVnPhone(reg.phone)) return false;
    if (legal.consent?.data !== true || !legal.consent?.termsVersion) return false;
    const pAge = ageOn(playerBirthDateOf(legal), now);
    if (pAge < 0) return false;
    if (pAge < 16) {
      if (ageOn(reg.birthDate, now) < 18) return false;
      if (!normRelation(legal.guardian?.relation)) return false;
      if (!legal.playerFullName || normName(legal.playerFullName) === normName(reg.fullName)) return false;
    }
    return true;
  }
  // Hồ sơ cũ: không complete giả khi thiếu registrant giám hộ/đồng ý/phiên bản.
  return false;
}
function playState(member, now) {
  const play = member?.legalPlay || {};
  const usedSec = play.day === vnDayKey(now) ? Math.max(0, int(play.seconds)) : 0;
  const sharedSec = play.day === vnDayKey(now) ? Math.max(0, int(play.sharedSeconds)) : 0;
  return { usedSec: Math.max(usedSec, sharedSec), play };
}
export function legalView(member, now, opts = {}) {
  const legal = member?.legal || {};
  const reg = legal.registrant || { fullName: legal.fullName || "", birthDate: legal.birthDate || "", phone: legal.phone || "" };
  const complete = isCompleteLegal(legal, now);
  const pBirth = playerBirthDateOf(legal);
  const age = pBirth ? ageOn(pBirth, now) : -1;
  const { usedSec } = playState(member, now);
  const under18 = age >= 0 && age < 18;
  const remainSec = under18 ? Math.max(0, 3600 - usedSec) : null;
  const minutesLeftToday = under18 ? Math.ceil(remainSec / 60) : null;
  const lowTimeWarn = !under18 || remainSec <= 0 ? null
    : remainSec <= 60 ? 1 : remainSec <= 300 ? 5 : remainSec <= 600 ? 10 : null;
  const timeUp = under18 && usedSec >= 3600;
  const del = member?.deletion || null;
  return {
    complete,
    needsMigration: !!legal.complete && !complete,
    fullName: reg.fullName || "", birthDate: reg.birthDate || "",
    registrant: { fullName: reg.fullName || "", birthDate: reg.birthDate || "", phoneMasked: maskPhone(reg.phone || "") },
    playerFullName: legal.playerFullName || "", playerBirthDate: pBirth || "",
    phoneMasked: maskPhone(reg.phone || ""), phoneVerified: !!legal.phoneVerifiedAt,
    guardian: legal.guardian ? { relation: normRelation(legal.guardian.relation) || legal.guardian.relation || "" } : null,
    ageBand: age >= 0 && age < 16 ? "under16" : under18 ? "under18" : age >= 18 ? "adult" : "",
    limitMinutes: under18 ? 60 : null,
    minutesRemaining: minutesLeftToday, minutesLeftToday,
    minutesUsedToday: Math.floor(usedSec / 60),
    warning180: Math.floor(usedSec / 1800) > 0, warning180Text: WARNING180_TEXT,
    lowTimeWarn, timeUp, aiTakeover: timeUp, blocked: timeUp,
    total180: {
      limitMinutes: 180, usedMinutes: Math.floor(usedSec / 60),
      crossGameConnected: opts.crossGameConnected === true,
      note: opts.crossGameConnected === true ? "" : "Chưa có trò thứ hai/hệ đếm chung doanh nghiệp; điểm nối legal_play_budget_v1, chưa tuyên bố đạt tổng 180.",
    },
    consentMarketing: legal.consent?.marketing === true,
    consentData: legal.consent?.data === true,
    termsVersion: legal.consent?.termsVersion || "",
    rights: legal.rights || null,
    ageRatingLabel: opts.ageRatingLabel ?? null,
    retention: "Lưu trong thời gian sử dụng và 06 tháng sau khi ngừng sử dụng",
    serverDate: vnDayKey(now),
    deletion: del ? {
      state: del.state || (del.locked ? "grace30" : "requested"),
      mode: del.mode || null, requestedAt: del.requestedAt || null,
      respondBy: del.respondBy || null, deleteAfter: del.deleteAt || null,
      deleteAt: del.deleteAt || null, completeBy: del.completeBy || del.deleteAt || null,
    } : null,
  };
}
function validateLegalPayload(input, now, opts) {
  if (input.consentData !== true && input.consent?.data !== true)
    return { error: "Cần đồng ý xử lý dữ liệu bắt buộc; quảng bá là tùy chọn riêng.", code: "consent_required" };
  const termsVersion = String(input.termsVersion || input.consent?.termsVersion || "").trim().slice(0, 40);
  if (!termsVersion) return { error: "Thiếu phiên bản điều khoản đã đồng ý.", code: "terms_version_mismatch" };
  if (opts.currentTermsVersion && termsVersion !== opts.currentTermsVersion)
    return { error: "Phiên bản điều khoản đã thay đổi; hãy đọc và đồng ý bản mới.", code: "terms_version_mismatch" };
  // Registrant ở trường chính; tương thích payload cũ guardian{...} cho dưới 16:
  // khi đó fullName/birthDate cũ là trẻ, guardian là registrant.
  const g = input.guardian || null;
  let regName = String(input.fullName || "").trim().slice(0, 80);
  let regBirth = String(input.birthDate || input.dob || "").trim();
  let regPhoneRaw = input.phone;
  let playerFullName = String(input.playerFullName || "").trim().slice(0, 80);
  let playerBirthDate = String(input.playerBirthDate || "").trim();
  let relation = normRelation(input.relation || g?.relation);
  const regAge0 = ageOn(regBirth, now);
  if (g && regAge0 >= 0 && regAge0 < 16 && !playerBirthDate) {
    playerFullName = playerFullName || regName;
    playerBirthDate = regBirth;
    regName = String(g.fullName || "").trim().slice(0, 80);
    regBirth = String(g.birthDate || "").trim();
    regPhoneRaw = g.phone || input.phone;
  }
  if (regName.length < 2) return { error: "Hãy nhập họ và tên người đăng ký.", code: "invalid_name" };
  const regAge = ageOn(regBirth, now);
  if (regAge < 0 || regAge > 120) return { error: "Ngày sinh người đăng ký không hợp lệ.", code: "invalid_birthdate" };
  const phone = normalizeVnPhone(regPhoneRaw);
  if (!phone) return { error: "Số điện thoại di động Việt Nam chưa hợp lệ.", code: "invalid_phone" };
  const pAge = playerBirthDate ? ageOn(playerBirthDate, now) : regAge;
  if (playerBirthDate && (pAge < 0 || pAge > 120)) return { error: "Ngày sinh người chơi không hợp lệ.", code: "invalid_birthdate" };
  let guardian = null;
  if (pAge < 16) {
    if (!playerBirthDate) return { error: "Dưới 16 tuổi cần ngày sinh người chơi để tính tuổi.", code: "invalid_birthdate" };
    if (playerFullName.length < 2) return { error: "Dưới 16 tuổi cần họ tên người chơi để đối chiếu giám hộ.", code: "invalid_name" };
    if (!relation) return { error: "Hãy chọn quan hệ giám hộ: cha, mẹ hoặc người giám hộ hợp pháp.", code: "relation_required" };
    if (regAge < 18) return { error: "Người giám hộ đăng ký phải đủ 18 tuổi.", code: "guardian_under_18" };
    if (normName(regName) === normName(playerFullName))
      return { error: "Tên giám hộ không được trùng tên người chơi dưới 16 tuổi.", code: "guardian_name_same_child" };
    guardian = { relation, fullName: regName, birthDate: regBirth, phone };
  } else {
    // Đủ 16: registrant là chính người chơi.
    playerFullName = regName; playerBirthDate = regBirth; relation = "";
  }
  return {
    registrant: { fullName: regName, birthDate: regBirth, phone },
    playerFullName, playerBirthDate, playerAge: pAge, guardian,
    consentMarketing: input.consentMarketing === true || input.consent?.marketing === true,
    termsVersion,
    changeReason: String(input.changeReason || "").trim().slice(0, 200),
  };
}
const auditPush = (legal, entry) => {
  legal.audit = Array.isArray(legal.audit) ? legal.audit.slice(-49) : [];
  legal.audit.push(entry);
};
// Ngân sách giờ dùng chung theo băm SĐT registrant + ngày sinh người chơi.
async function budgetKey(member, secret) {
  const legal = member?.legal || {};
  const phone = legal.registrant?.phone || legal.phone || "";
  const pBirth = playerBirthDateOf(legal);
  if (!phone || !pBirth) return "";
  return sha256(`legal-play|${phone}|${pBirth}|${secret || ""}`);
}
async function creditPlay(tx, accountId, member, now, secret) {
  const day = vnDayKey(now);
  const play = member.legalPlay?.day === day ? member.legalPlay
    : { day, seconds: 0, sharedSeconds: 0, lastSeenAt: now, warned30: 0 };
  const prevUsed = Math.max(int(play.seconds), int(play.sharedSeconds));
  const credit = Math.min(90, Math.max(0, Math.floor((now - int(play.lastSeenAt || now)) / 1000)));
  play.seconds = int(play.seconds) + credit;
  play.lastSeenAt = now;
  let shared = int(play.sharedSeconds);
  const key = await budgetKey(member, secret);
  if (key) {
    const doc = await tx.get("guilds", "legal_play_budget_v1") || {};
    const entries = doc.day === day && doc.entries ? doc.entries : {};
    const entry = entries[key] || { seconds: 0, accounts: {} };
    const prevAcct = entry.accounts?.[accountId];
    // Chỉ cộng phần chưa ghi cho tài khoản này vào ngân sách chung.
    const already = prevAcct?.day === day ? int(prevAcct.credited) : 0;
    const memberTotal = int(play.seconds);
    const delta = Math.max(0, memberTotal - already);
    entry.seconds = int(entry.seconds) + delta;
    entry.accounts = { ...(entry.accounts || {}), [accountId]: { day, credited: memberTotal, lastSeenAt: now } };
    // Tỉa tài khoản cũ trong entry để doc không phình.
    for (const [uid, a] of Object.entries(entry.accounts)) if (a?.day !== day) delete entry.accounts[uid];
    entries[key] = entry;
    await tx.put("guilds", "legal_play_budget_v1", { day, entries });
    shared = entry.seconds;
  }
  play.sharedSeconds = shared;
  const used = Math.max(int(play.seconds), shared);
  const crossed30 = Math.floor(used / 1800) > Math.floor(prevUsed / 1800) && used >= 1800;
  play.warned30 = Math.floor(used / 1800);
  member.legalPlay = play;
  return { usedSec: used, credit, crossed30 };
}
async function sendOtp(db, account, input, opts, kind) {
  const now = opts.now;
  if (typeof opts.deliverOtp !== "function" || !opts.secret)
    return { error: "Máy chủ chưa cấu hình nhà cung cấp OTP SMS; chưa gửi mã, thông tin chưa được xác thực.", code: "otp_provider_unconfigured" };
  const requestId = String(input.requestId || randomUUID()).slice(0, 80);
  // Chuẩn bị pending theo loại.
  let phone = "", pending = null;
  if (kind === "phone_change") {
    phone = normalizeVnPhone(input.newPhone || input.phone);
    if (!phone) return { error: "Số điện thoại mới chưa hợp lệ.", code: "invalid_phone" };
    pending = { kind, newPhone: phone };
  } else if (kind === "guardian_delete") {
    pending = { kind };
  } else {
    const v = validateLegalPayload(input, now, opts);
    if (v.error) return v;
    phone = v.registrant.phone; pending = { kind: "register", ...v };
  }
  const fingerprint = await sha256(JSON.stringify([kind, phone, pending.registrant || pending.newPhone || "", pending.playerBirthDate || ""]));
  const code = String(opts.generateCode ? opts.generateCode() : randomInt(100000, 1000000)).padStart(6, "0");
  const prepared = await db.transaction(async tx => {
    const m = await tx.get("guild_members", account.$id) || {};
    if (kind === "phone_change" || kind === "guardian_delete") {
      if (!isCompleteLegal(m.legal, now)) return { error: "Chưa hoàn tất cổng pháp lý.", code: "legal_required" };
      if (kind === "guardian_delete") {
        phone = m.legal.registrant.phone; pending.phone = phone;
      } else if (phone === m.legal.registrant.phone) {
        return { error: "Số điện thoại mới trùng số hiện tại.", code: "invalid_phone" };
      }
    }
    if (kind === "register" && isCompleteLegal(m.legal, now)) {
      const cur = m.legal;
      if (pending.playerBirthDate !== playerBirthDateOf(cur) || pending.registrant.birthDate !== cur.registrant.birthDate)
        return { error: "Ngày sinh đã khóa sau xác thực; sửa khai sai cần xác thực giám hộ/chủ tài khoản qua hỗ trợ.", code: "birthdate_locked" };
      if (pending.registrant.phone !== cur.registrant.phone)
        return { error: "Đổi số điện thoại phải dùng đường đổi SĐT riêng.", code: "phone_change_required" };
      if (normName(pending.registrant.fullName) !== normName(cur.registrant.fullName) && !pending.changeReason)
        return { error: "Đổi tên cần ghi lý do để lưu nhật ký.", code: "name_change_reason_required" };
      pending.kind = "name_change";
    }
    const prev = m.legalOtp || null;
    if (prev && prev.requestId === requestId && prev.fingerprint === fingerprint
        && prev.expiresAt > now && (prev.status === "sent" || prev.status === "sending")) {
      return { ok: true, duplicate: true, phoneMasked: maskPhone(prev.phone), requestId, expiresInSec: Math.ceil((prev.expiresAt - now) / 1000), resendAfterSec: 60, attemptsLeft: Math.max(0, 5 - int(prev.attempts)) };
    }
    const meta = m.legalOtpMeta?.day === vnDayKey(now) ? m.legalOtpMeta : { day: vnDayKey(now), sentToday: 0, lastSentAt: 0 };
    if (meta.lastSentAt && now - meta.lastSentAt < 60000)
      return { error: "Hãy chờ 60 giây trước khi gửi lại OTP.", code: "otp_cooldown", resendAfterSec: Math.ceil((60000 - (now - meta.lastSentAt)) / 1000) };
    if (int(meta.sentToday) >= 5) return { error: "Đã đạt trần gửi OTP hôm nay; hãy thử lại ngày mai.", code: "otp_daily_limit" };
    const phoneIdx = await tx.get("guilds", "otp_phone_index_v1") || {};
    const today = vnDayKey(now);
    for (const k of Object.keys(phoneIdx)) if (phoneIdx[k]?.day !== today) delete phoneIdx[k];
    const pKey = await sha256(phone + "|" + opts.secret);
    const pRec = phoneIdx[pKey]?.day === today ? phoneIdx[pKey] : { day: today, count: 0, reservations: {} };
    pRec.reservations = Object.fromEntries(Object.entries(pRec.reservations || {}).filter(([, exp]) => exp > now));
    if (int(pRec.count) + Object.keys(pRec.reservations).length >= 5)
      return { error: "Số điện thoại này đã đạt trần gửi OTP hôm nay.", code: "otp_phone_daily_limit" };
    const reserveKey = await sha256(account.$id + "|" + requestId);
    pRec.reservations[reserveKey] = now + 120000;
    phoneIdx[pKey] = pRec;
    await tx.put("guilds", "otp_phone_index_v1", phoneIdx);
    m.legalOtp = {
      hash: await sha256(`${account.$id}|${phone}|${code}|${opts.secret}`),
      phone, pending, fingerprint, requestId, reserveKey, pKey,
      expiresAt: now + 5 * 60000, attempts: 0, status: "sending",
    };
    m.legalOtpMeta = meta;
    await tx.put("guild_members", account.$id, m);
    return { ok: true, phone };
  });
  if (!prepared.ok || prepared.duplicate) return prepared;
  try {
    await opts.deliverOtp({ phone: prepared.phone, code, accountId: account.$id, requestId, idempotencyKey: requestId, kind });
  } catch {
    // Gửi lỗi: xóa challenge, nhả giữ chỗ, không cooldown, không đốt trần.
    await db.transaction(async tx => {
      const m = await tx.get("guild_members", account.$id) || {};
      if (m.legalOtp?.requestId === requestId) {
        const { pKey, reserveKey } = m.legalOtp;
        delete m.legalOtp;
        await tx.put("guild_members", account.$id, m);
        const phoneIdx = await tx.get("guilds", "otp_phone_index_v1") || {};
        if (phoneIdx[pKey]?.reservations) { delete phoneIdx[pKey].reservations[reserveKey]; await tx.put("guilds", "otp_phone_index_v1", phoneIdx); }
      }
    }).catch(() => {});
    return { error: "Chưa gửi được OTP qua nhà cung cấp SMS; hãy thử lại sau.", code: "otp_delivery_failed" };
  }
  await db.transaction(async tx => {
    const m = await tx.get("guild_members", account.$id) || {};
    if (m.legalOtp?.requestId === requestId) {
      m.legalOtp.status = "sent";
      const meta = m.legalOtpMeta?.day === vnDayKey(now) ? m.legalOtpMeta : { day: vnDayKey(now), sentToday: 0, lastSentAt: 0 };
      meta.sentToday = int(meta.sentToday) + 1; meta.lastSentAt = now;
      m.legalOtpMeta = meta;
      const { pKey, reserveKey } = m.legalOtp;
      await tx.put("guild_members", account.$id, m);
      const phoneIdx = await tx.get("guilds", "otp_phone_index_v1") || {};
      const pRec = phoneIdx[pKey] || { day: vnDayKey(now), count: 0, reservations: {} };
      if (pRec.reservations?.[reserveKey]) { delete pRec.reservations[reserveKey]; pRec.count = int(pRec.count) + 1; }
      phoneIdx[pKey] = pRec;
      await tx.put("guilds", "otp_phone_index_v1", phoneIdx);
    }
  });
  return { ok: true, phoneMasked: maskPhone(prepared.phone), requestId, expiresInSec: 300, resendAfterSec: 60, attemptsLeft: 5 };
}
async function verifyOtpChallenge(tx, account, input, opts, expectedKinds) {
  const m = await tx.get("guild_members", account.$id) || {};
  const ch = m.legalOtp || {};
  const otp = String(input.otp || "");
  if (!ch.hash || !ch.pending || ch.status !== "sent") return { m, error: "Chưa có mã OTP đang chờ; hãy gửi mã trước.", code: "otp_missing" };
  if (expectedKinds && !expectedKinds.includes(ch.pending.kind))
    return { m, error: "Mã OTP không thuộc thao tác này; hãy gửi lại mã.", code: "otp_request_mismatch" };
  if (ch.requestId && input.requestId && String(input.requestId) !== ch.requestId)
    return { m, error: "Phiên OTP đã thay đổi; hãy gửi lại mã.", code: "otp_request_mismatch" };
  if (opts.now > int(ch.expiresAt)) return { m, error: "OTP đã hết hạn; hãy gửi lại mã.", code: "otp_expired" };
  if (int(ch.attempts) >= 5) return { m, error: "Đã nhập sai OTP quá 5 lần; hãy gửi mã mới.", code: "otp_locked", attemptsLeft: 0 };
  const hash = await sha256(`${account.$id}|${ch.phone}|${otp}|${opts.secret || ""}`);
  if (!/^\d{6}$/.test(otp) || hash !== ch.hash) {
    ch.attempts = int(ch.attempts) + 1; m.legalOtp = ch;
    await tx.put("guild_members", account.$id, m);
    return { m, error: "OTP chưa đúng.", code: "otp_wrong", attemptsLeft: Math.max(0, 5 - ch.attempts) };
  }
  return { m, ch };
}
// Cho account_deletion_store: xác thực OTP giám hộ trong cùng transaction.
export async function consumeGuardianOtp(tx, account, input, opts) {
  const r = await verifyOtpChallenge(tx, account, input, opts, ["guardian_delete"]);
  if (r.error) return r;
  delete r.m.legalOtp;
  await tx.put("guild_members", account.$id, r.m);
  return { ok: true, m: r.m };
}
export async function legalAction(db, account, input, opts = {}) {
  const now = opts.now || Date.now();
  opts = { ...opts, now };
  const action = String(input.action || "");
  const allowed = ["legal_view", "legal_otp_send", "legal_otp_verify",
    "legal_phone_change_send", "legal_phone_change_verify",
    "legal_consent_update", "legal_data_export", "legal_data_delete_request",
    "legal_play_heartbeat", "email_reward_claim", "email_verification_send",
    "verify_email_claim", "verify_legal_submit", "verify_view"];
  if (!allowed.includes(action)) return { error: "Thao tác xác thực không hợp lệ.", code: "invalid_action" };
  if (action === "legal_otp_send" || action === "verify_legal_submit") {
    const kind = input.purpose === "guardian_delete" ? "guardian_delete" : "register";
    return sendOtp(db, account, input, opts, kind);
  }
  if (action === "legal_phone_change_send") return sendOtp(db, account, input, opts, "phone_change");
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", account.$id) || {};
    if (action === "legal_view" || action === "verify_view") {
      return { ok: true, emailVerified: !!account.emailVerification, legalGateEnabled: opts.legalGateEnabled === true,
        legal: legalView(m, now, opts), emailReward: { claimed: !!m.emailReward } };
    }
    if (action === "email_verification_send") {
      // Gửi lại thư xác thực email (thẻ #35): server giữ cooldown/trần/biên lai,
      // client gọi Appwrite Account.createVerification(verificationUrl) bằng
      // session của chính người chơi. Không chặn chơi, không bật cổng pháp lý.
      if (account.emailVerification)
        return { ok: true, alreadyVerified: true, emailVerified: true, resendAfterSec: 0, attemptsLeft: 0 };
      if (!account.email) return { error: "Tài khoản chưa có email.", code: "email_missing" };
      const rid = String(input.requestId || "").slice(0, 80);
      const day = new Date(now + 7 * 3600000).toISOString().slice(0, 10); // ngày VN
      const st = m.emailVerifySend && typeof m.emailVerifySend === "object" && !Array.isArray(m.emailVerifySend)
        ? m.emailVerifySend : {};
      if (st.day !== day) { st.day = day; st.count = 0; }
      st.receipts = st.receipts && typeof st.receipts === "object" ? st.receipts : {};
      if (rid && st.receipts[rid]) {
        if (input.deliveryFailed === true) { // client gọi Appwrite lỗi: nhả chỗ, không đốt trần/cooldown
          delete st.receipts[rid]; st.count = Math.max(0, int(st.count) - 1);
          if (st.lastRequestId === rid) st.lastSentAt = 0;
          m.emailVerifySend = st; await tx.put("guild_members", account.$id, m);
          return { ok: true, released: true, resendAfterSec: 0, attemptsLeft: Math.max(0, 5 - int(st.count)) };
        }
        return { ok: true, duplicate: true, provider: "appwrite_client",
          verificationUrl: opts.verificationUrl || "", resendAfterSec: 60,
          attemptsLeft: Math.max(0, 5 - int(st.count)) };
      }
      if (int(st.count) >= 5)
        return { error: "Đã gửi lại thư xác thực đủ 5 lần hôm nay, hãy thử lại vào ngày mai.", code: "email_verify_daily_limit", attemptsLeft: 0 };
      const since = now - int(st.lastSentAt);
      if (st.lastSentAt && since < 60000)
        return { error: "Hãy chờ 60 giây trước khi gửi lại thư xác thực.", code: "email_verify_cooldown",
          resendAfterSec: Math.ceil((60000 - since) / 1000), attemptsLeft: Math.max(0, 5 - int(st.count)) };
      st.count = int(st.count) + 1; st.lastSentAt = now; st.lastRequestId = rid;
      if (rid) st.receipts[rid] = now;
      for (const k of Object.keys(st.receipts)) if (now - int(st.receipts[k]) > 86400000) delete st.receipts[k];
      m.emailVerifySend = st; await tx.put("guild_members", account.$id, m);
      return { ok: true, provider: "appwrite_client", verificationUrl: opts.verificationUrl || "",
        resendAfterSec: 60, attemptsLeft: Math.max(0, 5 - st.count),
        message: "Hãy mở hộp thư để bấm link xác thực; chưa xác thực vẫn chơi bình thường." };
    }
    if (action === "email_reward_claim" || action === "verify_email_claim") {
      if (!account.emailVerification) return { error: "Email chưa được máy chủ xác thực.", code: "email_unverified" };
      const emailHash = account.email ? await sha256("email-reward|" + String(account.email).trim().toLowerCase() + "|" + (opts.secret || "")) : "";
      if (m.emailReward === true && !m.emailRewardCompensated) {
        if (!isSafeNonNeg(m.silver ?? 0) || !isSafeNonNeg(m.pendingShards ?? 0))
          return { error: "Sổ tài sản không hợp lệ; hãy liên hệ hỗ trợ, thưởng chưa được cộng.", code: "wallet_dirty" };
        m.emailRewardCompensated = now; m.silver = int(m.silver) + 500;
        m.pendingShards = int(m.pendingShards) + 5;
        if (emailHash) m.emailRewardEmailHash = emailHash;
        await tx.put("guild_members", account.$id, m);
        return { ok: true, compensated: true, granted: { silver: 500, pendingShards: 5 }, emailReward: { claimed: true } };
      }
      if (m.emailReward) return { ok: true, duplicate: true, granted: {}, emailReward: { claimed: true } };
      if (emailHash) {
        const idx = await tx.get("guilds", "email_reward_index_v1") || {};
        if (idx[emailHash] && idx[emailHash] !== account.$id)
          return { ok: true, duplicate: true, granted: {}, emailReward: { claimed: true } };
      }
      const heroId = (typeof input.heroId === "number" || typeof input.heroId === "string" ? Number(input.heroId) : NaN);
      if (!Number.isInteger(heroId) || typeof opts.isInPool !== "function" || !opts.isInPool(heroId))
        return { error: "Hãy chọn tướng thuộc danh sách 100 để nhận 5 mảnh.", code: "hero_not_in_pool" };
      const shards = m.shards && typeof m.shards === "object" && !Array.isArray(m.shards) ? m.shards : (m.shards == null ? {} : null);
      if (!isSafeNonNeg(m.silver ?? 0) || !shards || !isSafeNonNeg(shards[heroId] ?? 0))
        return { error: "Sổ tài sản không hợp lệ; hãy liên hệ hỗ trợ, thưởng chưa được cộng.", code: "wallet_dirty" };
      m.emailReward = now; m.emailRewardEmailHash = emailHash;
      m.silver = int(m.silver) + 500;
      m.shards = shards; m.shards[heroId] = int(shards[heroId]) + 5;
      await tx.put("guild_members", account.$id, m);
      if (emailHash) {
        const idx = await tx.get("guilds", "email_reward_index_v1") || {};
        idx[emailHash] = account.$id;
        await tx.put("guilds", "email_reward_index_v1", idx);
      }
      return { ok: true, granted: { silver: 500, shards: { [heroId]: 5 } }, wallet: { silver: m.silver, shards: m.shards }, emailReward: { claimed: true } };
    }
    if (action === "legal_otp_verify" || action === "legal_phone_change_verify") {
      const kinds = action === "legal_phone_change_verify" ? ["phone_change"] : ["register", "name_change"];
      const r = await verifyOtpChallenge(tx, account, input, opts, kinds);
      if (r.error) { const { m: _m, ...rest } = r; return rest; }
      const member = r.m, p = r.ch.pending;
      delete member.legalOtp;
      if (p.kind === "phone_change") {
        const oldPhone = member.legal.registrant.phone;
        member.legal.registrant.phone = p.newPhone;
        member.legal.phone = p.newPhone;
        if (member.legal.guardian) member.legal.guardian.phone = p.newPhone;
        member.legal.phoneVerifiedAt = now; member.legal.updatedAt = now;
        auditPush(member.legal, { at: now, type: "phone_change", oldPhoneMasked: maskPhone(oldPhone), newPhoneMasked: maskPhone(p.newPhone) });
        member.legalNotifications = [...(Array.isArray(member.legalNotifications) ? member.legalNotifications : []),
          { at: now, type: "phone_changed", toOldPhoneMasked: maskPhone(oldPhone), toEmail: account.email || "", status: "pending" }].slice(-20);
        await tx.put("guild_members", account.$id, member);
        if (typeof opts.notifyLegalChange === "function") {
          try { await opts.notifyLegalChange({ type: "phone_changed", accountId: account.$id, oldPhone, newPhone: p.newPhone, email: account.email || "" }); }
          catch { /* hàng đợi thông báo pending giữ lại để gửi lại */ }
        }
        return { ok: true, phoneMasked: maskPhone(p.newPhone), legal: legalView(member, now, opts) };
      }
      if (p.kind === "name_change") {
        const oldName = member.legal.registrant.fullName;
        member.legal.registrant.fullName = p.registrant.fullName;
        member.legal.fullName = p.registrant.fullName;
        if (member.legal.guardian) member.legal.guardian.fullName = p.registrant.fullName;
        member.legal.updatedAt = now;
        auditPush(member.legal, { at: now, type: "name_change", reason: p.changeReason, from: oldName, to: p.registrant.fullName });
        await tx.put("guild_members", account.$id, member);
        return { ok: true, legal: legalView(member, now, opts) };
      }
      const prevAudit = Array.isArray(member.legal?.audit) ? member.legal.audit : [];
      member.legal = {
        schemaVersion: 2, complete: true,
        registrant: p.registrant,
        fullName: p.registrant.fullName, birthDate: p.registrant.birthDate, phone: p.registrant.phone,
        playerFullName: p.playerFullName, playerBirthDate: p.playerBirthDate,
        phoneVerifiedAt: now, guardian: p.guardian || null,
        consent: { data: true, marketing: p.consentMarketing === true, termsVersion: p.termsVersion, at: now },
        retentionMonthsAfterStop: 6, updatedAt: now,
        audit: [...prevAudit, { at: now, type: "register", termsVersion: p.termsVersion }].slice(-50),
      };
      await tx.put("guild_members", account.$id, member);
      return { ok: true, legal: legalView(member, now, opts) };
    }
    if (action === "legal_consent_update") {
      if (!isCompleteLegal(m.legal, now)) return { error: "Chưa hoàn tất cổng pháp lý.", code: "legal_required" };
      m.legal.consent = { ...(m.legal.consent || { data: true }), at: now };
      if (input.consentMarketing !== undefined) m.legal.consent.marketing = input.consentMarketing === true;
      let rights = m.legal.rights || null;
      const wants = ["withdrawData", "restrict", "object"].filter(k => input[k] === true);
      if (wants.length) {
        rights = {
          types: wants, state: "received", requestedAt: now,
          respondBy: respondByBusinessDays(now, 2), completeBy: now + 20 * DAY,
        };
        m.legal.rights = rights;
        if (wants.includes("withdrawData")) m.legal.consent.marketing = false;
        auditPush(m.legal, { at: now, type: "rights_request", types: wants });
      }
      await tx.put("guild_members", account.$id, m);
      return { ok: true, legal: legalView(m, now, opts), rights };
    }
    if (action === "legal_data_export") {
      if (!m.legal?.complete) return { error: "Chưa có thông tin pháp lý để xuất.", code: "legal_required" };
      return { ok: true, state: "ready", download: null, data: {
        registrant: m.legal.registrant || { fullName: m.legal.fullName, birthDate: m.legal.birthDate, phone: m.legal.phone },
        playerFullName: m.legal.playerFullName || "", playerBirthDate: playerBirthDateOf(m.legal),
        guardian: m.legal.guardian, consent: m.legal.consent,
        phoneVerifiedAt: m.legal.phoneVerifiedAt, retentionMonthsAfterStop: 6,
        audit: m.legal.audit || [],
      } };
    }
    if (action === "legal_data_delete_request") {
      // Cùng state machine với account_delete_request: mở hồ sơ một lần,
      // account_delete_request xác nhận mode để khóa/xóa ngay.
      if (m.legal?.consent) m.legal.consent.marketing = false;
      if (!m.deletion) {
        m.deletion = {
          caseId: randomUUID(), state: "awaiting_confirmation", mode: null,
          requestedAt: now, respondBy: respondByBusinessDays(now, 2),
          completeBy: now + 20 * DAY, locked: false, hidden: false,
        };
      }
      await tx.put("guild_members", account.$id, m);
      const d = m.deletion;
      return { ok: true, request: { state: d.state || "grace30", caseId: d.caseId || null,
        requestedAt: d.requestedAt, respondBy: d.respondBy || respondByBusinessDays(d.requestedAt || now, 2),
        completeBy: d.completeBy || d.deleteAt || null, deleteAfter: d.deleteAt || null } };
    }
    if (action === "legal_play_heartbeat") {
      if (!isCompleteLegal(m.legal, now)) return { error: "Cần hoàn tất thông tin pháp lý trước khi chơi.", code: "legal_required" };
      const { crossed30 } = await creditPlay(tx, account.$id, m, now, opts.secret);
      await tx.put("guild_members", account.$id, m);
      const view = legalView(m, now, opts);
      return { ok: true, legal: view, minutesLeftToday: view.minutesLeftToday,
        warning180: crossed30, warning180Text: WARNING180_TEXT,
        lowTimeWarn: view.lowTimeWarn, timeUp: view.timeUp,
        aiTakeover: view.aiTakeover, blocked: view.blocked };
    }
    return { error: "Thao tác xác thực không hợp lệ.", code: "invalid_action" };
  });
}
export async function legalGateCheck(db, account, now = Date.now(), opts = {}) {
  const member = await db.transaction(async tx => {
    const m = await tx.get("guild_members", account.$id) || {};
    if (isCompleteLegal(m.legal, now)) {
      await creditPlay(tx, account.$id, m, now, opts.secret);
      await tx.put("guild_members", account.$id, m);
    }
    return m;
  });
  const view = legalView(member, now, opts);
  if (!view.complete) return { blocked: true, code: "legal_required", error: "Cần hoàn tất họ tên, ngày sinh và xác thực SĐT Việt Nam bằng OTP trước khi chơi.", legal: view };
  if (view.timeUp) return { blocked: true, code: "under18_limit", error: "Người chơi dưới 18 tuổi đã đạt giới hạn 60 phút với trò chơi này hôm nay.", legal: view, aiTakeover: true };
  return { blocked: false, legal: view };
}
export { isCompleteLegal, playerBirthDateOf };
