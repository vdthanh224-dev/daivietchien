import assert from "node:assert/strict";
import { legalAction, legalGateCheck, normalizeVnPhone, ageOn, WARNING180_TEXT, addCalendarMonths } from "./legal_store.js";
let pass = 0; const ok = (c, l) => { assert.ok(c, l); pass++; console.log("PASS", l); };
function makeDb() {
  const rows = new Map(); let lock = Promise.resolve();
  const db = { rows, async transaction(fn) {
    // Mô phỏng transaction nguyên tử: xếp hàng tuần tự như Appwrite 409-retry.
    let release; const prev = lock; lock = new Promise(r => release = r);
    await prev;
    try {
      const tx = {
        async get(t, id) { return structuredClone(rows.get(`${t}:${id}`) || null); },
        async put(t, id, v) { rows.set(`${t}:${id}`, structuredClone(v)); },
        async remove(t, id) { rows.delete(`${t}:${id}`); } };
      return await fn(tx);
    } finally { release(); }
  } };
  return db;
}
const db = makeDb(), rows = db.rows;
const now = Date.parse("2026-12-29T01:00:00Z"); // 08:00 VN thứ Ba
ok(normalizeVnPhone("+84 906 543 217") === "0906543217", "chuẩn hóa +84");
ok(normalizeVnPhone("0123456789") === "", "đầu số rác bị chặn");
ok(ageOn("2010-12-29", now) === 16, "đúng 16 tuổi biên");
ok(ageOn("2008-12-30", now) === 17, "chưa đủ 18 biên");
ok(ageOn("2027-01-01", now) < 0 && ageOn("2020-02-30", now) < 0, "ngày tương lai/rác bị chặn");
ok(addCalendarMonths(Date.parse("2026-08-31T00:00:00Z"), 6) === Date.parse("2027-02-28T00:00:00Z"), "06 tháng lịch kẹp cuối tháng");
const adult = { $id: "u_adult", email: "a@x.vn", emailVerification: true };
let sent = [];
const opts = { now, secret: "test-secret", currentTermsVersion: "v1", ageRatingLabel: null,
  isInPool: id => [1, 3, 4, 9].includes(id),
  generateCode: () => "112233", deliverOtp: async x => { sent.push(x); } };
const base = { fullName: "Nguyễn Văn A", birthDate: "2000-01-01", phone: "0906543217", consentData: true, termsVersion: "v1" };
let r = await legalAction(db, adult, { action: "legal_otp_send", ...base }, { now, secret: "s" });
ok(r.code === "otp_provider_unconfigured", "chưa nhà cung cấp OTP trả lỗi rõ, không giả gửi");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, consentData: false }, opts);
ok(r.code === "consent_required", "thiếu consentData bị chặn");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, termsVersion: "v0" }, opts);
ok(r.code === "terms_version_mismatch", "termsVersion lệch bị chặn");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, phone: "123" }, opts);
ok(r.code === "invalid_phone", "SĐT rác mã invalid_phone");
// Giám hộ dưới 16: quan hệ trống / trùng tên / giám hộ dưới 18 / thiếu tên trẻ
const kid = { $id: "u_kid", emailVerification: false };
const kidBase = { fullName: "Mẹ Trẻ", birthDate: "1990-01-01", phone: "0965432178",
  playerFullName: "Trẻ Em", playerBirthDate: "2015-01-01", consentData: true, termsVersion: "v1" };
r = await legalAction(db, kid, { action: "legal_otp_send", ...kidBase }, opts);
ok(r.code === "relation_required", "quan hệ giám hộ trống bị chặn");
r = await legalAction(db, kid, { action: "legal_otp_send", ...kidBase, relation: "me", playerFullName: "Me Tre" }, opts);
ok(r.code === "guardian_name_same_child", "tên giám hộ trùng trẻ (bỏ dấu) bị chặn");
r = await legalAction(db, kid, { action: "legal_otp_send", ...kidBase, relation: "me", birthDate: "2010-01-01" }, opts);
ok(r.code === "guardian_under_18", "giám hộ dưới 18 bị chặn");
r = await legalAction(db, kid, { action: "legal_otp_send", ...kidBase, relation: "me", playerFullName: "" }, opts);
ok(!!r.error, "thiếu playerFullName bị chặn");
// Gửi lỗi: không cooldown/trần/challenge
let failOnce = true;
const flaky = { ...opts, deliverOtp: async x => { if (failOnce) { failOnce = false; throw new Error("sms down"); } sent.push(x); } };
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, requestId: "f1" }, flaky);
ok(r.code === "otp_delivery_failed" && !rows.get("guild_members:u_adult").legalOtp, "gửi lỗi xóa challenge");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, requestId: "f2" }, flaky);
ok(r.ok, "gửi lỗi không đốt cooldown, thử lại ngay được");
// Idempotent cùng requestId: không SMS trùng
const sentBefore = sent.length;
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, requestId: "f2" }, opts);
ok(r.ok && r.duplicate && sent.length === sentBefore, "requestId idempotent không gửi SMS trùng");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, requestId: "f3" }, opts);
ok(r.code === "otp_cooldown" && r.resendAfterSec > 0, "gửi lại trong 60s bị cooldown sau gửi thành công");
ok(!JSON.stringify(rows.get("guild_members:u_adult")).includes("112233"), "không lưu OTP thô");
r = await legalAction(db, adult, { action: "legal_otp_verify", otp: "000000", requestId: "f2" }, opts);
ok(r.code === "otp_wrong" && r.attemptsLeft === 4, "OTP sai đếm lần thử");
r = await legalAction(db, adult, { action: "legal_otp_verify", otp: "112233", requestId: "f2" }, opts);
ok(r.ok && r.legal.complete && r.legal.phoneMasked === "090****217" && r.legal.consentMarketing === false
  && r.legal.warning180Text === WARNING180_TEXT && r.legal.ageRatingLabel === null, "OTP đúng hoàn tất, quảng bá tắt, warning180Text nguyên văn, nhãn tuổi chờ chốt");
ok(!(await legalGateCheck(db, adult, now, opts)).blocked, "cổng mở sau xác thực");
ok((await legalGateCheck(db, kid, now, opts)).code === "legal_required", "cổng chặn chưa xác thực");
// Trường khóa: đổi ngày sinh/SĐT qua otp_send bị chặn, đổi tên cần lý do
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, birthDate: "2001-01-01", playerBirthDate: "2001-01-01" }, { ...opts, now: now + 61000 });
ok(r.code === "birthdate_locked", "ngày sinh khóa sau xác thực");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, phone: "0912345678" }, { ...opts, now: now + 61000 });
ok(r.code === "phone_change_required", "đổi SĐT không qua otp_send ghi đè");
r = await legalAction(db, adult, { action: "legal_otp_send", ...base, fullName: "Nguyễn Văn B" }, { ...opts, now: now + 61000 });
ok(r.code === "name_change_reason_required", "đổi tên thiếu lý do bị chặn");
// Phone-change: OTP số mới + thông báo cũ/email + nhật ký
let notified = null;
const opts2 = { ...opts, now: now + 61000, notifyLegalChange: async e => { notified = e; } };
r = await legalAction(db, adult, { action: "legal_phone_change_send", newPhone: "0912345678", requestId: "pc1" }, opts2);
ok(r.ok && sent.at(-1).phone === "0912345678", "phone-change OTP vào số mới");
r = await legalAction(db, adult, { action: "legal_phone_change_verify", otp: "112233", requestId: "pc1" }, opts2);
ok(r.ok && r.phoneMasked === "091****678" && notified?.oldPhone === "0906543217" && notified?.email === "a@x.vn"
  && rows.get("guild_members:u_adult").legal.audit.some(a => a.type === "phone_change"), "phone-change xong + báo số cũ/email + nhật ký");
// Giám hộ hoàn tất, OTP vào số giám hộ
r = await legalAction(db, kid, { action: "legal_otp_send", ...kidBase, relation: "me", requestId: "k1" }, opts);
ok(r.ok && sent.at(-1).phone === "0965432178", "OTP gửi cho giám hộ dưới 16");
r = await legalAction(db, kid, { action: "legal_otp_verify", otp: "112233", requestId: "k1" }, opts);
ok(r.ok && r.legal.ageBand === "under16" && r.legal.limitMinutes === 60 && r.legal.guardian.relation === "me"
  && r.legal.fullName === "Mẹ Trẻ" && r.legal.playerFullName === "Trẻ Em", "registrant là giám hộ, player riêng");
// Migration hồ sơ cũ không complete giả
rows.set("guild_members:u_old", { legal: { complete: true, fullName: "Trẻ Cũ", birthDate: "2015-01-01", phone: "0900000001", phoneVerifiedAt: now } });
r = await legalAction(db, { $id: "u_old" }, { action: "legal_view" }, opts);
ok(!r.legal.complete && r.legal.needsMigration, "hồ sơ cũ thiếu registrant giám hộ không complete giả");
// Đếm giờ: vắng 8 giờ không oan, lệch nhịp cảnh báo mốc 30, 10/5/1, hết 60 aiTakeover
const teen = { $id: "u_teen", emailVerification: false };
await legalAction(db, teen, { action: "legal_otp_send", fullName: "Thiếu Niên", birthDate: "2010-06-01", phone: "0934567812", consentData: true, termsVersion: "v1", requestId: "t1" }, opts);
await legalAction(db, teen, { action: "legal_otp_verify", otp: "112233", requestId: "t1" }, opts);
r = await legalAction(db, teen, { action: "legal_play_heartbeat" }, { ...opts, now: now + 8 * 3600000 });
ok(r.minutesLeftToday >= 58, "vắng 8 giờ chỉ cộng trần 90s, không khóa oan");
// Giả lập đã chơi 29 phút, heartbeat lệch nhịp vượt mốc 30
const mTeen = rows.get("guild_members:u_teen");
mTeen.legalPlay = { day: "2026-12-29", seconds: 29 * 60 + 40, sharedSeconds: 0, lastSeenAt: now, warned30: 0 };
rows.set("guild_members:u_teen", mTeen);
r = await legalAction(db, teen, { action: "legal_play_heartbeat" }, { ...opts, now: now + 45000 });
ok(r.warning180 === true && r.warning180Text === WARNING180_TEXT, "vượt mốc 30 lệch nhịp vẫn cảnh báo nguyên văn");
for (const [used, warn] of [[50 * 60, 10], [55 * 60, 5], [59 * 60, 1]]) {
  const mm = rows.get("guild_members:u_teen");
  mm.legalPlay = { day: "2026-12-29", seconds: used, sharedSeconds: used, lastSeenAt: now, warned30: 1 };
  rows.set("guild_members:u_teen", mm);
  r = await legalAction(db, teen, { action: "legal_play_heartbeat" }, opts);
  ok(r.lowTimeWarn === warn, `nhắc còn ${warn} phút`);
}
const mm2 = rows.get("guild_members:u_teen");
mm2.legalPlay = { day: "2026-12-29", seconds: 3600, sharedSeconds: 3600, lastSeenAt: now, warned30: 2 };
rows.set("guild_members:u_teen", mm2);
r = await legalAction(db, teen, { action: "legal_play_heartbeat" }, opts);
ok(r.timeUp && r.aiTakeover && r.blocked && r.minutesLeftToday === 0, "chạm 60 aiTakeover + blocked");
ok((await legalGateCheck(db, teen, now, opts)).code === "under18_limit", "hết 60 cổng chặn trận mới");
// Ngân sách chung: tài khoản hai cùng SĐT giám hộ + ngày sinh trẻ dùng chung giờ
const kid2 = { $id: "u_kid2", emailVerification: false };
await legalAction(db, kid2, { action: "legal_otp_send", ...kidBase, relation: "me", requestId: "k2" }, { ...opts, now: now + 61000 });
await legalAction(db, kid2, { action: "legal_otp_verify", otp: "112233", requestId: "k2" }, { ...opts, now: now + 61000 });
const mk = rows.get("guild_members:u_kid");
mk.legalPlay = { day: "2026-12-29", seconds: 1800, sharedSeconds: 0, lastSeenAt: now, warned30: 0 };
rows.set("guild_members:u_kid", mk);
await legalAction(db, kid, { action: "legal_play_heartbeat" }, opts);
r = await legalAction(db, kid2, { action: "legal_play_heartbeat" }, { ...opts, now: now + 61000 });
ok(r.legal.minutesUsedToday >= 30, "ngân sách băm SĐT+ngày sinh dùng chung chống tài khoản hai");
// Qua nửa đêm VN reset ngày
r = await legalAction(db, teen, { action: "legal_play_heartbeat" }, { ...opts, now: Date.parse("2026-12-29T17:01:00Z") });
ok(r.minutesLeftToday === 60, "qua nửa đêm VN reset 60 phút");
// Email thưởng: inPool, sổ bẩn, một lần theo email
rows.set("guild_members:u_adult", { ...rows.get("guild_members:u_adult"), silver: 100, shards: { 1: 1 } });
r = await legalAction(db, adult, { action: "email_reward_claim", heroId: 7 }, opts);
ok(r.code === "hero_not_in_pool", "tướng ngoài pool100 bị chặn");
r = await legalAction(db, adult, { action: "email_reward_claim", heroId: 1 }, opts);
ok(r.ok && rows.get("guild_members:u_adult").silver === 600 && rows.get("guild_members:u_adult").shards[1] === 6, "thưởng email 500+5 mảnh inPool");
r = await legalAction(db, adult, { action: "email_reward_claim", heroId: 1 }, opts);
ok(r.duplicate && rows.get("guild_members:u_adult").silver === 600, "thưởng không nhận hai lần");
const adult2 = { $id: "u_adult2", email: "a@x.vn", emailVerification: true };
rows.set("guild_members:u_adult2", { silver: 0, shards: {} });
r = await legalAction(db, adult2, { action: "email_reward_claim", heroId: 1 }, opts);
ok(r.duplicate && rows.get("guild_members:u_adult2").silver === 0, "đổi tài khoản cùng email không nhận lại");
const dirty = { $id: "u_dirty", email: "d@x.vn", emailVerification: true };
rows.set("guild_members:u_dirty", { silver: 1.5, shards: {} });
r = await legalAction(db, dirty, { action: "email_reward_claim", heroId: 1 }, opts);
ok(r.code === "wallet_dirty" && rows.get("guild_members:u_dirty").silver === 1.5, "sổ bẩn từ chối, không đặt về 0");
r = await legalAction(db, kid, { action: "email_reward_claim", heroId: 1 }, opts);
ok(r.code === "email_unverified", "email chưa xác thực không thưởng, không chặn chơi");
// Quyền dữ liệu + state machine xóa chung
r = await legalAction(db, adult, { action: "legal_consent_update", consentMarketing: true }, opts);
ok(r.ok && r.legal.consentMarketing === true, "bật quảng bá riêng");
r = await legalAction(db, adult, { action: "legal_consent_update", withdrawData: true, restrict: true }, opts);
ok(r.ok && r.rights.state === "received" && r.rights.respondBy > now && r.rights.completeBy === now + 20 * 86400000
  && r.legal.consentMarketing === false, "rút đồng ý/hạn chế có trạng thái+hạn, không action mới");
r = await legalAction(db, adult, { action: "legal_data_export" }, opts);
ok(r.ok && r.state === "ready" && r.data.registrant.phone === "0912345678", "xuất dữ liệu registrant");
r = await legalAction(db, adult, { action: "legal_data_delete_request" }, opts);
const caseId = r.request.caseId;
ok(r.ok && r.request.state === "awaiting_confirmation" && r.request.respondBy > now, "cửa dữ liệu mở hồ sơ xóa respondBy");
r = await legalAction(db, adult, { action: "legal_data_delete_request" }, opts);
ok(r.request.caseId === caseId, "cửa dữ liệu gọi lặp không tạo hồ sơ trùng");
r = await legalAction(db, adult, { action: "legal_hack" }, opts);
ok(r.code === "invalid_action", "action lạ bị whitelist chặn");
// OTP hết hạn + khóa 5 lần
const late = { $id: "u_late", emailVerification: false };
await legalAction(db, late, { action: "legal_otp_send", ...base, phone: "0945678123", requestId: "l1" }, opts);
r = await legalAction(db, late, { action: "legal_otp_verify", otp: "112233", requestId: "l1" }, { ...opts, now: now + 6 * 60000 });
ok(r.code === "otp_expired", "OTP hết hạn 5 phút bị chặn");
const lockU = { $id: "u_lock", emailVerification: false };
await legalAction(db, lockU, { action: "legal_otp_send", ...base, phone: "0956781234", requestId: "lk1" }, opts);
for (let i = 0; i < 5; i++) r = await legalAction(db, lockU, { action: "legal_otp_verify", otp: "000000", requestId: "lk1" }, opts);
ok(r.attemptsLeft === 0, "sai 5 lần hết lượt thử");
r = await legalAction(db, lockU, { action: "legal_otp_verify", otp: "112233", requestId: "lk1" }, opts);
ok(r.code === "otp_locked", "khóa sau 5 lần sai kể cả mã đúng");
// Đồng thời không vượt trần SĐT: 8 tài khoản cùng số, trần 5
const db2 = makeDb(); let delivered = 0;
const optsC = { ...opts, deliverOtp: async () => { delivered++; await new Promise(r2 => setTimeout(r2, 5)); } };
const results = await Promise.all(Array.from({ length: 8 }, (_, i) =>
  legalAction(db2, { $id: "c" + i }, { action: "legal_otp_send", ...base, phone: "0978123456", requestId: "c" + i }, optsC)));
ok(delivered === 5 && results.filter(x => x.ok).length === 5
  && results.filter(x => x.code === "otp_phone_daily_limit").length === 3, "đồng thời trần SĐT nguyên tử không vượt 5");

// Admin không miễn pháp lý; thứ tự cổng trong server.js
const admin = { $id: "u_admin", email: "vdthanh221@gmail.com", emailVerification: true, labels: ["admin"] };
ok((await legalGateCheck(db, admin, now, opts)).code === "legal_required", "admin chưa pháp lý bị chặn như thường");
import { readFileSync } from "node:fs";
const serverSrc = readFileSync(new URL("./server.js", import.meta.url), "utf8");
const gateBody = serverSrc.slice(serverSrc.indexOf("async function accountGate"), serverSrc.indexOf("// Máy chủ tự đếm giờ"));
ok(gateBody.indexOf("deletionGate") < gateBody.indexOf("legalGateCheck")
  && gateBody.indexOf("legalGateCheck") < gateBody.indexOf("pvp_locked")
  && !gateBody.includes("lockExemptAdmin(account) ? null"), "thứ tự xóa->pháp lý->PvP, !guildDb fail-closed cả admin");
ok(serverSrc.includes("legalGateMisconfigured") && !serverSrc.includes('secret:envGet("OTP_HASH_SECRET")||guildKey'),
  "cấu hình lệch báo động fail-closed, không mượn guildKey làm OTP secret");
console.log(`\n${pass} PASS`);
