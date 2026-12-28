// Cổng pháp lý + thưởng xác thực email. Email chỉ nhắc/thưởng, không chặn chơi.
// Cổng pháp lý: họ tên, ngày sinh, SĐT di động VN xác thực OTP (Điều 56 NĐ147/2024
// theo rà Lại Bộ). OTP chỉ lưu hash, hạn 5 phút, tối đa 5 lần thử, gửi lại sau 60s,
// trần 5 lần gửi/ngày VN. Gửi SMS thật qua webhook nhà cung cấp cấu hình bằng env
// (OTP_WEBHOOK_URL); chưa cấu hình thì trả lỗi rõ, tuyệt đối không giả đã gửi.
import { randomInt } from "node:crypto";
const ICT_MS = 7 * 3600000;
const int = v => Number.isSafeInteger(v) ? v : 0;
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
  const today = vnDayKey(now).split("-").map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN);
  let age = today[0] - y;
  if (today[1] < mo || (today[1] === mo && today[2] < d)) age -= 1;
  return age;
}
async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
const maskPhone = phone => phone ? phone.slice(0, 3) + "****" + phone.slice(-3) : "";
export function legalView(member, now) {
  const legal = member?.legal || {};
  const complete = legal.complete === true && !!legal.phoneVerifiedAt;
  const age = legal.birthDate ? ageOn(legal.birthDate, now) : -1;
  const play = member?.legalPlay || {};
  const usedSec = play.day === vnDayKey(now) ? int(play.seconds) : 0;
  return {
    complete, fullName: legal.fullName || "", birthDate: legal.birthDate || "",
    phoneMasked: maskPhone(legal.phone || ""), phoneVerified: !!legal.phoneVerifiedAt,
    guardian: legal.guardian ? { fullName: legal.guardian.fullName || "", relation: legal.guardian.relation || "" } : null,
    ageBand: age >= 0 && age < 16 ? "under16" : age >= 0 && age < 18 ? "under18" : age >= 18 ? "adult" : "",
    limitMinutes: age >= 0 && age < 18 ? 60 : null,
    minutesRemaining: age >= 0 && age < 18 ? Math.max(0, 60 - Math.floor(usedSec / 60)) : null,
    warning180: "Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe",
    consentMarketing: legal.consent?.marketing === true,
    retention: "Lưu trong thời gian sử dụng và 06 tháng sau khi ngừng sử dụng",
    serverDate: vnDayKey(now),
  };
}
function validateLegalPayload(input, now) {
  const fullName = String(input.fullName || "").trim().slice(0, 80);
  const birthDate = String(input.birthDate || input.dob || "").trim();
  const age = ageOn(birthDate, now);
  if (fullName.length < 2) return { error: "Hãy nhập họ và tên." };
  if (age < 0 || age > 120) return { error: "Ngày sinh không hợp lệ." };
  if (input.consentData !== true && input.consent?.data !== true) return { error: "Cần đồng ý xử lý dữ liệu bắt buộc; quảng bá là tùy chọn riêng." };
  let phone = normalizeVnPhone(input.phone);
  let guardian = null;
  if (age < 16) {
    const g = input.guardian || {};
    const gPhone = normalizeVnPhone(g.phone || input.phone);
    if (String(g.fullName || "").trim().length < 2 || !gPhone) return { error: "Dưới 16 tuổi cần cha mẹ/người giám hộ đăng ký bằng họ tên và SĐT Việt Nam để nhận OTP." };
    guardian = { fullName: String(g.fullName).trim().slice(0, 80), relation: String(g.relation || "").trim().slice(0, 40), phone: gPhone };
    phone = gPhone;
  }
  if (!phone) return { error: "Số điện thoại di động Việt Nam chưa hợp lệ." };
  return { fullName, birthDate, age, phone, guardian, consentMarketing: input.consentMarketing === true || input.consent?.marketing === true };
}
export async function legalAction(db, account, input, opts = {}) {
  const now = opts.now || Date.now();
  const action = String(input.action || "");
  const allowed = ["legal_view", "legal_otp_send", "legal_otp_verify", "legal_consent_update", "legal_data_export", "legal_data_delete_request", "legal_play_heartbeat", "email_reward_claim", "verify_email_claim", "verify_legal_submit", "verify_view"];
  if (!allowed.includes(action)) return { error: "Thao tác xác thực không hợp lệ.", code: "invalid_action" };
  // Gửi OTP ngoài transaction (mạng), nhưng ghi challenge trong transaction trước/sau có kiểm tra trần.
  if (action === "legal_otp_send" || action === "verify_legal_submit") {
    const v = validateLegalPayload(input, now);
    if (v.error) return v;
    if (typeof opts.deliverOtp !== "function") return { error: "Máy chủ chưa cấu hình nhà cung cấp OTP SMS; chưa gửi mã, thông tin chưa được xác thực.", code: "otp_provider_unconfigured" };
    const code = String(opts.generateCode ? opts.generateCode() : randomInt(100000, 1000000)).padStart(6, "0"); // mã OTP bằng crypto
    const prepared = await db.transaction(async tx => {
      const m = await tx.get("guild_members", account.$id) || {};
      if (m.legal?.complete && m.legal.birthDate !== v.birthDate)
        return { error: "Ngày sinh đã khóa sau xác thực; không thể đổi tuổi. Liên hệ hỗ trợ kèm giấy tờ giám hộ nếu khai sai.", code: "birthdate_locked" };
      const phoneIdx = await tx.get("guilds", "otp_phone_index_v1") || {};
      const pKey = await sha256(v.phone + "|" + (opts.secret || ""));
      const pRec = phoneIdx[pKey]?.day === vnDayKey(now) ? phoneIdx[pKey] : { day: vnDayKey(now), count: 0 };
      if (pRec.count >= 5) return { error: "Số điện thoại này đã đạt trần gửi OTP hôm nay.", code: "otp_phone_daily_limit" };
      // Trần chỉ tính sau khi gửi thành công; cooldown/thất bại không đốt trần.
      const prev = m.legalOtp || {};
      const day = vnDayKey(now);
      const sentToday = prev.day === day ? int(prev.sentToday) : 0;
      if (prev.lastSentAt && now - prev.lastSentAt < 60000) return { error: "Hãy chờ 60 giây trước khi gửi lại OTP.", code: "otp_cooldown", resendAfterSec: Math.ceil((60000 - (now - prev.lastSentAt)) / 1000) };
      if (sentToday >= 5) return { error: "Đã đạt trần gửi OTP hôm nay; hãy thử lại ngày mai.", code: "otp_daily_limit" };
      m.legalOtp = {
        hash: await sha256(`${account.$id}|${v.phone}|${code}|${opts.secret || ""}`),
        phone: v.phone, pending: { fullName: v.fullName, birthDate: v.birthDate, guardian: v.guardian, consentMarketing: v.consentMarketing },
        requestId: String(input.requestId || "").slice(0, 80), expiresAt: now + 5 * 60000,
        attempts: 0, lastSentAt: now, day, sentToday,
      };
      await tx.put("guild_members", account.$id, m);
      return { ok: true };
    });
    if (!prepared.ok) return prepared;
    try {
      await opts.deliverOtp({ phone: v.phone, code, accountId: account.$id });
    } catch {
      return { error: "Chưa gửi được OTP qua nhà cung cấp SMS; hãy thử lại sau.", code: "otp_delivery_failed" };
    }
    await db.transaction(async tx => {
      const m = await tx.get("guild_members", account.$id) || {};
      if (m.legalOtp) { m.legalOtp.sentToday = int(m.legalOtp.sentToday) + 1; await tx.put("guild_members", account.$id, m); }
      const phoneIdx = await tx.get("guilds", "otp_phone_index_v1") || {};
      const today = vnDayKey(now);
      for (const k of Object.keys(phoneIdx)) if (phoneIdx[k]?.day !== today) delete phoneIdx[k]; // tỉa khóa ngày cũ
      const pKey = await sha256(v.phone + "|" + (opts.secret || ""));
      const pRec = phoneIdx[pKey]?.day === today ? phoneIdx[pKey] : { day: today, count: 0 };
      pRec.count += 1; phoneIdx[pKey] = pRec;
      await tx.put("guilds", "otp_phone_index_v1", phoneIdx);
    });
    return { ok: true, phoneMasked: maskPhone(v.phone), expiresInSec: 300, resendAfterSec: 60 };
  }
  return db.transaction(async tx => {
    const m = await tx.get("guild_members", account.$id) || {};
    if (action === "legal_view" || action === "verify_view") {
      return { ok: true, emailVerified: !!account.emailVerification, legal: legalView(m, now), emailReward: { claimed: !!m.emailReward } };
    }
    if (action === "email_reward_claim" || action === "verify_email_claim") {
      if (!account.emailVerification) return { error: "Email chưa được máy chủ xác thực.", code: "email_unverified" };
      if (m.emailReward === true && !m.emailRewardCompensated) {
        m.emailRewardCompensated = now; m.silver = int(m.silver) + 500;
        m.pendingShards = int(m.pendingShards) + 5;
        await tx.put("guild_members", account.$id, m);
        return { ok: true, compensated: true, granted: { silver: 500, pendingShards: 5 }, emailReward: { claimed: true } };
      }
      if (m.emailReward) return { ok: true, duplicate: true, granted: {}, emailReward: { claimed: true } };
      const heroId = (typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN);
      if (!Number.isInteger(heroId) || heroId < 1 || heroId > 110) return { error: "Hãy chọn tướng nhận 5 mảnh." };
      m.emailReward = now;
      m.silver = int(m.silver) + 500;
      m.shards = m.shards && typeof m.shards === "object" ? m.shards : {};
      m.shards[heroId] = int(m.shards[heroId]) + 5;
      await tx.put("guild_members", account.$id, m);
      return { ok: true, granted: { silver: 500, shards: { [heroId]: 5 } }, wallet: { silver: m.silver, shards: m.shards }, emailReward: { claimed: true } };
    }
    if (action === "legal_otp_verify") {
      const ch = m.legalOtp || {};
      const otp = String(input.otp || "");
      if (!ch.hash || !ch.pending) return { error: "Chưa có mã OTP đang chờ; hãy gửi mã trước.", code: "otp_missing" };
      if (ch.requestId && input.requestId && String(input.requestId) !== ch.requestId) return { error: "Phiên OTP đã thay đổi; hãy gửi lại mã.", code: "otp_request_mismatch" };
      if (now > int(ch.expiresAt)) return { error: "OTP đã hết hạn; hãy gửi lại mã.", code: "otp_expired" };
      if (int(ch.attempts) >= 5) return { error: "Đã nhập sai OTP quá 5 lần; hãy gửi mã mới.", code: "otp_locked" };
      const hash = await sha256(`${account.$id}|${ch.phone}|${otp}|${opts.secret || ""}`);
      if (!/^\d{6}$/.test(otp) || hash !== ch.hash) {
        ch.attempts = int(ch.attempts) + 1;
        m.legalOtp = ch;
        await tx.put("guild_members", account.$id, m);
        return { error: "OTP chưa đúng.", code: "otp_wrong", attemptsLeft: Math.max(0, 5 - ch.attempts) };
      }
      const p = ch.pending;
      m.legal = {
        complete: true, fullName: p.fullName, birthDate: p.birthDate, phone: ch.phone,
        phoneVerifiedAt: now, guardian: p.guardian || null,
        consent: { data: true, marketing: p.consentMarketing === true, at: now },
        retentionMonthsAfterStop: 6, updatedAt: now,
      };
      delete m.legalOtp;
      await tx.put("guild_members", account.$id, m);
      return { ok: true, legal: legalView(m, now) };
    }
    if (action === "legal_consent_update") {
      if (!m.legal?.complete) return { error: "Chưa hoàn tất cổng pháp lý.", code: "legal_required" };
      m.legal.consent = { ...(m.legal.consent || { data: true }), marketing: input.consentMarketing === true, at: now };
      await tx.put("guild_members", account.$id, m);
      return { ok: true, legal: legalView(m, now) };
    }
    if (action === "legal_data_export") {
      if (!m.legal?.complete) return { error: "Chưa có thông tin pháp lý để xuất.", code: "legal_required" };
      return { ok: true, data: { fullName: m.legal.fullName, birthDate: m.legal.birthDate, phone: m.legal.phone, guardian: m.legal.guardian, consent: m.legal.consent, phoneVerifiedAt: m.legal.phoneVerifiedAt, retentionMonthsAfterStop: 6 } };
    }
    if (action === "legal_data_delete_request") {
      if (m.legal?.consent) m.legal.consent.marketing = false;
      m.legalDeleteRequest = { at: now, respondBy: now + 2 * 86400000, note: "Phần luật bắt buộc lưu giữ trong thời gian sử dụng + 06 tháng sau khi ngừng; phần còn lại xóa theo hạn luật định." };
      await tx.put("guild_members", account.$id, m);
      return { ok: true, request: m.legalDeleteRequest };
    }
    if (action === "legal_play_heartbeat") {
      if (!m.legal?.complete) return { error: "Cần hoàn tất thông tin pháp lý trước khi chơi.", code: "legal_required" };
      const age = ageOn(m.legal.birthDate, now);
      const day = vnDayKey(now);
      const play = m.legalPlay?.day === day ? m.legalPlay : { day, seconds: 0, lastSeenAt: now, warnedAtMin: 0 };
      const credit = Math.min(90, Math.max(0, Math.floor((now - int(play.lastSeenAt)) / 1000)));
      play.seconds = int(play.seconds) + credit;
      play.lastSeenAt = now;
      m.legalPlay = play;
      await tx.put("guild_members", account.$id, m);
      const minutes = Math.floor(play.seconds / 60);
      return { ok: true, legal: legalView(m, now), blocked: age < 18 && minutes >= 60, warning: minutes > 0 && minutes % 30 === 0 ? "Chơi quá 180 phút một ngày sẽ ảnh hưởng xấu đến sức khỏe" : "" };
    }
    return { error: "Thao tác xác thực không hợp lệ.", code: "invalid_action" };
  });
}
export async function legalGateCheck(db, account, now = Date.now()) {
  const member = await db.transaction(async tx => {
    const m = await tx.get("guild_members", account.$id) || {};
    // Đếm giờ dưới 18 phía máy chủ mỗi lần chạm cổng, không chờ heartbeat client.
    if (m.legal?.complete && ageOn(m.legal.birthDate, now) < 18) {
      const day = vnDayKey(now);
      const play = m.legalPlay?.day === day ? m.legalPlay : { day, seconds: 0, lastSeenAt: now };
      play.seconds = int(play.seconds) + Math.min(90, Math.max(0, Math.floor((now - int(play.lastSeenAt || now)) / 1000)));
      play.lastSeenAt = now; m.legalPlay = play;
      await tx.put("guild_members", account.$id, m);
    }
    return m;
  });
  const view = legalView(member, now);
  if (!view.complete) return { blocked: true, code: "legal_required", error: "Cần hoàn tất họ tên, ngày sinh và xác thực SĐT Việt Nam bằng OTP trước khi chơi.", legal: view };
  if (view.minutesRemaining !== null && view.minutesRemaining <= 0) return { blocked: true, code: "under18_limit", error: "Người chơi dưới 18 tuổi đã đạt giới hạn 60 phút với trò chơi này hôm nay.", legal: view };
  return { blocked: false, legal: view };
}
