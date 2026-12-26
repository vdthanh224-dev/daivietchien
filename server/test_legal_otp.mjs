import assert from "node:assert/strict";
import { legalAction, legalGateCheck, normalizeVnPhone, ageOn } from "./legal_store.js";
let pass = 0; const ok = (c, l) => { assert.ok(c, l); pass++; console.log("PASS", l); };
const rows = new Map();
const db = { async transaction(fn) { const tx = {
  async get(t, id) { return structuredClone(rows.get(`${t}:${id}`) || null); },
  async put(t, id, v) { rows.set(`${t}:${id}`, structuredClone(v)); } }; return fn(tx); } };
const now = Date.parse("2026-12-27T01:00:00Z"); // 08:00 VN
ok(normalizeVnPhone("+84 906 543 217") === "0906543217", "chuẩn hóa +84");
ok(normalizeVnPhone("0123456789") === "", "đầu số rác bị chặn");
ok(ageOn("2010-12-27", now) === 16, "đúng 16 tuổi biên");
ok(ageOn("2008-12-28", now) === 17, "chưa đủ 18 biên");
ok(ageOn("2027-01-01", now) < 0, "ngày tương lai bị chặn");
ok(ageOn("2020-02-30", now) < 0, "ngày rác bị chặn");
const adult = { $id: "u_adult", emailVerification: true };
let sent = null;
const opts = { now, secret: "test-secret", generateCode: () => "112233", deliverOtp: async x => { sent = x; } };
// Chưa cấu hình nhà cung cấp: không giả gửi
let r = await legalAction(db, adult, { action: "legal_otp_send", fullName: "Nguyễn Văn A", birthDate: "2000-01-01", phone: "0906543217", consentData: true }, { now });
ok(r.code === "otp_provider_unconfigured", "chưa nhà cung cấp OTP trả lỗi rõ, không giả gửi");
// Thiếu đồng ý / giám hộ
r = await legalAction(db, adult, { action: "legal_otp_send", fullName: "Nguyễn Văn A", birthDate: "2000-01-01", phone: "0906543217" }, opts);
ok(!!r.error, "thiếu đồng ý dữ liệu bị chặn");
const kid = { $id: "u_kid", emailVerification: false };
r = await legalAction(db, kid, { action: "legal_otp_send", fullName: "Trẻ Em", birthDate: "2015-01-01", phone: "0906543217", consentData: true }, opts);
ok(!!r.error && r.error.includes("giám hộ"), "dưới 16 thiếu giám hộ bị chặn");
// Gửi + sai + đúng, không lưu OTP thô
r = await legalAction(db, adult, { action: "legal_otp_send", fullName: "Nguyễn Văn A", birthDate: "2000-01-01", phone: "+84906543217", consentData: true, consentMarketing: false, requestId: "r1" }, opts);
ok(r.ok && sent.phone === "0906543217" && sent.code === "112233", "gửi OTP qua nhà cung cấp tới SĐT chuẩn hóa");
ok(!JSON.stringify(rows.get("guild_members:u_adult")).includes("112233"), "không lưu OTP thô");
r = await legalAction(db, adult, { action: "legal_otp_send", fullName: "Nguyễn Văn A", birthDate: "2000-01-01", phone: "0906543217", consentData: true }, opts);
ok(r.code === "otp_cooldown", "gửi lại trong 60s bị chặn");
r = await legalAction(db, adult, { action: "legal_otp_verify", otp: "000000", requestId: "r1" }, opts);
ok(r.code === "otp_wrong" && r.attemptsLeft === 4, "OTP sai đếm lần thử");
r = await legalAction(db, adult, { action: "legal_otp_verify", otp: "112233", requestId: "r1" }, opts);
ok(r.ok && r.legal.complete && r.legal.phoneMasked === "090****217" && r.legal.consentMarketing === false, "OTP đúng hoàn tất cổng, quảng bá mặc định tắt");
ok(rows.get("guild_members:u_adult").legal.phone === "0906543217", "lưu đủ SĐT đã xác thực");
ok(!(await legalGateCheck(db, adult, now)).blocked, "cổng mở sau xác thực");
ok((await legalGateCheck(db, kid, now)).blocked, "cổng chặn tài khoản chưa xác thực");
// Giám hộ dưới 16
r = await legalAction(db, kid, { action: "legal_otp_send", fullName: "Trẻ Em", birthDate: "2015-01-01", consentData: true, guardian: { fullName: "Mẹ Trẻ", relation: "Mẹ", phone: "0965432178" }, requestId: "k1" }, opts);
ok(r.ok && sent.phone === "0965432178", "OTP gửi cho giám hộ dưới 16");
r = await legalAction(db, kid, { action: "legal_otp_verify", otp: "112233", requestId: "k1" }, opts);
ok(r.ok && r.legal.ageBand === "under16" && r.legal.limitMinutes === 60, "dưới 16 có giám hộ + giới hạn 60 phút");
// Thưởng email ví chuẩn một lần
rows.set("guild_members:u_adult", { ...rows.get("guild_members:u_adult"), silver: 100, shards: { 7: 1 } });
r = await legalAction(db, adult, { action: "email_reward_claim", heroId: 7 }, opts);
ok(r.ok && r.granted.silver === 500 && rows.get("guild_members:u_adult").silver === 600 && rows.get("guild_members:u_adult").shards[7] === 6, "thưởng email vào m.silver/m.shards chuẩn");
r = await legalAction(db, adult, { action: "email_reward_claim", heroId: 7 }, opts);
ok(r.duplicate && rows.get("guild_members:u_adult").silver === 600, "thưởng email không nhận hai lần");
r = await legalAction(db, kid, { action: "email_reward_claim", heroId: 7 }, opts);
ok(r.code === "email_unverified", "email chưa xác thực không nhận thưởng nhưng không chặn cổng pháp lý");
// Quyền dữ liệu
r = await legalAction(db, adult, { action: "legal_consent_update", consentMarketing: true }, opts);
ok(r.ok && r.legal.consentMarketing === true, "rút/bật đồng ý quảng bá riêng");
r = await legalAction(db, adult, { action: "legal_data_export" }, opts);
ok(r.ok && r.data.phone === "0906543217" && r.data.retentionMonthsAfterStop === 6, "xuất dữ liệu + lưu dùng+6 tháng");
r = await legalAction(db, adult, { action: "legal_data_delete_request" }, opts);
ok(r.ok && r.request.respondBy > now, "yêu cầu xóa có hạn phản hồi");
r = await legalAction(db, adult, { action: "legal_hack" }, opts);
ok(r.code === "invalid_action", "action lạ bị whitelist chặn");
// Hết hạn OTP
const late = { $id: "u_late", emailVerification: false };
await legalAction(db, late, { action: "legal_otp_send", fullName: "Người Muộn", birthDate: "2000-01-01", phone: "0906543217", consentData: true }, opts);
r = await legalAction(db, late, { action: "legal_otp_verify", otp: "112233" }, { ...opts, now: now + 6 * 60000 });
ok(r.code === "otp_expired", "OTP hết hạn 5 phút bị chặn");
console.log(`\n${pass} PASS`);
