// Làn13 tăng-tốc25 — test tích hợp staging DD40/DD57/DD73 trên cây CT0026.
// Chỉ đọc module cây hợp nhất CT0026, cổng tắt fail-closed; fixture
// "approved" chỉ trong test, không phải phán phát hành, không mở cổng thật.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const TREE = ".";
const { decideCeremony, configInconsistencies, layout, TAP_ACTIONS } =
  await import(`${TREE}/modules/g11/src/theme-week-ceremony-gate.mjs`);
const { ceremonyRenderSpec, validateChipLayout, MIN_TOUCH_PX } =
  await import(`${TREE}/modules/g11/src/ceremony-chip-spec.mjs`);
const require = createRequire(import.meta.url);
const legal = require(`${TREE}/modules/g11/src/legal-gate.js`);

let n = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); n++; console.log(`ok ${n} - ${msg}`); };

// ---------- DD40 lễ đổi cờ: mặc định ẩn, mutation bị chặn ----------
const provisional = {
  gates: { release_date_decided: false, epoch_anchor_approved: false, flag_ceremony_approved: false },
  epoch: { release_date: null, epoch_start: null, theme_week_anchor: null, sample_dates_are_real: false },
  flag_ceremony: { enabled: false, gate_open: false, red_dot: false, reward_budget_ref: null },
  applied: false,
};
const ceremony = {
  skippable: true, redDot: false, weekKey: "W000-fixture", factionName: "Phe fixture",
  themeLine: "Chủ đề fixture", featuredHeroIds: [1,2,3,4,5,6,7,8,9,10], rewardBudgetRef: null,
  chronicle: {
    thuong: { chapter: 1, featuredHeroIds: [1,2,3,4,5,6,7,8,9,10] },
    ha: { chapter: 2, featuredHeroIds: [] }, defaultChapter: 1,
  },
};
let d = decideCeremony({ config: provisional, ceremony });
ok(d.visible === false && d.reason === "EPOCH_NOT_APPROVED", "DD40 provisional: lễ ẩn êm");
ok(d.redDot === false && d.rewardShown === false && d.chips.length === 0, "DD40 ẩn: 0 chấm đỏ, 0 hứa thưởng, 0 chip");
ok(configInconsistencies(provisional).length === 0, "DD40 config tạm nhất quán");
const mutated = structuredClone(provisional);
mutated.epoch.release_date = "2027-01-04"; // ngày fixture lén thành thật
ok(configInconsistencies(mutated).includes("epoch_dates_set_before_release_date_decided"), "DD40 mutation ấn ngày trước phán bị bắt");
ok(decideCeremony({ config: mutated, ceremony }).visible === false, "DD40 config lệch: vẫn ẩn");
const redDotMut = structuredClone(provisional); redDotMut.flag_ceremony.red_dot = true;
ok(decideCeremony({ config: redDotMut, ceremony }).visible === false, "DD40 mutation chấm đỏ: ẩn");
ok(decideCeremony({}).visible === false, "DD40 thiếu config: ẩn fail-closed");
ok(TAP_ACTIONS.background === "skip_to_home" && TAP_ACTIONS.close_x === "skip_to_home", "DD40 bỏ qua một chạm");
for (const [w, h] of [[844, 390], [932, 430]]) {
  const l = layout(w, h);
  ok(l.panel.fits && l.heroChip.h >= 44 && l.chapterChip.h >= 44 && l.closeX.w >= 44, `DD40 layout ${w}x${h} vừa khổ, chạm >=44px`);
}
// Fixture approved (chỉ test logic): đủ 3 cổng + gate_open + anchor mới hiện.
const approved = {
  gates: { release_date_decided: true, epoch_anchor_approved: true, flag_ceremony_approved: true },
  epoch: { release_date: "fixture", epoch_start: "fixture", theme_week_anchor: "fixture-anchor", sample_dates_are_real: false },
  flag_ceremony: { enabled: true, gate_open: true, red_dot: false, reward_budget_ref: null },
  applied: false,
};
d = decideCeremony({ config: approved, ceremony });
ok(d.visible === true && d.heroChips === 10 && d.rewardShown === false, "DD40 fixture đủ cổng: lễ hiện, 10 chip tướng, không thưởng");
ok(d.chips.length === 2 && d.chips[0].count === 10 && d.chips[1].count === 0, "DD40+DD73 chip thượng 10 / hạ 0");
ok(decideCeremony({ config: approved, ceremony, seenWeekKey: "W000-fixture" }).reason === "ALREADY_SEEN", "DD40 đã xem trong tuần: không hiện lại");
const kill = structuredClone(approved); kill.flag_ceremony.gate_open = false;
ok(decideCeremony({ config: kill, ceremony }).reason === "KILL_SWITCH", "DD40 kill-switch thắng approved");
const badPayload = { ...ceremony, featuredHeroIds: [1,1,2,3,4,5,6,7,8,9] };
ok(decideCeremony({ config: approved, ceremony: badPayload }).visible === false, "DD40 payload trùng mã tướng: ẩn");

// ---------- DD73 hai chip chương Sử Ký ----------
let s = ceremonyRenderSpec(null);
ok(s.visible === false && s.chips.length === 0 && s.redDot === false && s.teaser === false, "DD73 không payload: ẩn tuyệt đối, không teaser");
s = ceremonyRenderSpec({ ceremony: null, ceremonyDecision: { reason: "EPOCH_NOT_APPROVED" } });
ok(s.visible === false && s.reason === "EPOCH_NOT_APPROVED", "DD73 provisional: ẩn kèm lý do");
s = ceremonyRenderSpec({ ceremony });
ok(s.visible && s.chips.length === 2 && s.skippable && s.showOncePerWeek, "DD73 lễ hiện: đúng hai chip, bỏ qua được, 1 lần/tuần");
ok(s.chips[1].empty === true && s.chips[1].tappable === true, "DD73 chip rỗng vẫn hiện + bấm được");
ok(s.chips.every((c) => c.badge === false && c.redDot === false) && s.rewardShown === false, "DD73 chip 0 badge/chấm đỏ/thưởng");
ok(s.focusOrder[0] === "close" && s.focusOrder.includes("chip_thuong") && s.focusOrder.includes("chip_ha"), "DD73 thứ tự focus có hai chip");
const partial = structuredClone(ceremony);
partial.chronicle.thuong.featuredHeroIds = [1,2,3]; partial.chronicle.ha.featuredHeroIds = [4,5];
s = ceremonyRenderSpec({ ceremony: partial });
ok(s.chips.every((c) => c.count === null), "DD73 tổng !=10: ẩn dòng đếm");
s = ceremonyRenderSpec({ ceremony: { ...ceremony, chronicle: null } });
ok(s.visible && s.chipsHidden === true && s.chips.length === 0, "DD73 thiếu chronicle: ẩn hàng chip, lễ giữ (suy giảm êm)");
for (const row of validateChipLayout())
  ok(row.touchOk && row.chipH >= MIN_TOUCH_PX, `DD73 chip ${row.size} chạm >=${MIN_TOUCH_PX}px`);

// ---------- DD57 kiểm duyệt/lưu trữ chat phòng ----------
ok(legal.DEFAULT_CONFIG.chatEnabled === false && legal.DEFAULT_CONFIG.chatFreeTextEnabled === false, "DD57 mặc định chat + gõ tự do đều tắt");
ok(legal.DEFAULT_CONFIG.smsProvider === "none" && legal.DEFAULT_CONFIG.emailProvider === "none", "DD57 chưa nối SMS/email (Bệ hạ tự nối)");
let c = legal.chatDecision({}, {}, { ageBand: "18_plus", phraseId: "hello" });
ok(c.allowed === false && c.reason === "chat_gate_off", "DD57 cổng tắt: câu mẫu cũng bị chặn");
const checks = Object.fromEntries(legal.REQUIRED_OPEN_CHECKS.map((k) => [k, true]));
const openCfg = { legalGateEnabled: true, chatEnabled: true, smsProvider: "owner-connected" };
// Fixture mở cổng chỉ để kiểm logic; production mặc định rỗng/tắt.
ok(legal.legalGateStatus(openCfg, checks).open === true, "DD57 fixture đủ checklist mới mở (logic)");
ok(legal.legalGateStatus(openCfg, {}).open === false, "DD57 thiếu checklist: fail-closed dù cờ bật");
c = legal.chatDecision(openCfg, checks, { ageBand: "16_17", phraseId: "hello" });
ok(c.allowed === true && c.kind === "phrase", "DD57 dưới 18: câu mẫu allowlist được gửi");
c = legal.chatDecision(openCfg, checks, { ageBand: "16_17", freeText: "gõ tự do" });
ok(c.allowed === false && c.reason === "free_text_minor_or_unknown", "DD57 dưới 18 gõ tự do: chặn");
c = legal.chatDecision(openCfg, checks, { ageBand: "unknown", freeText: "gõ tự do" });
ok(c.allowed === false, "DD57 chưa rõ tuổi gõ tự do: chặn");
c = legal.chatDecision(openCfg, checks, { ageBand: "18_plus", phraseId: "khong_co" });
ok(c.allowed === false && c.reason === "phrase_not_allowlisted", "DD57 phraseId lạ: chặn");
c = legal.chatDecision(openCfg, checks, { ageBand: "18_plus", phraseId: "hello", freeText: "kèm lén" });
ok(c.allowed === false && c.reason === "ambiguous_message", "DD57 gói kèm văn bản tự do: từ chối cả gói");
c = legal.chatDecision(openCfg, checks, { ageBand: "18_plus", freeText: "xin chào" });
ok(c.allowed === false && c.reason === "free_text_gate_off", "DD57 >=18 nhưng cờ gõ tự do tắt: chặn");

const buf = legal.createChatBuffer({});
const t0 = 1_800_000_000_000;
const rec = buf.add({ phraseId: "hello" }, t0);
ok(rec && rec.phraseId === "hello" && rec.freeText === null, "DD57 đệm câu mẫu chỉ giữ phraseId, không văn bản");
ok(rec.expiresAt - rec.createdAt === 72 * 3600 * 1000, "DD57 đệm hết hạn đúng 72 giờ");
ok(buf.add({ phraseId: "hello", freeText: "lén" }, t0) === null, "DD57 đệm từ chối phrase kèm freeText");
ok(buf.add({ freeText: "tự do", ageBand: "16_17", freeTextAllowed: true }, t0) === null, "DD57 đệm từ chối freeText dưới 18");
const rec2 = buf.add({ phraseId: "gg" }, t0);
buf.report(rec2.id);
ok(buf.purgeExpired(t0 + 73 * 3600 * 1000) === 1 && buf.size() === 1, "DD57 quá 72h: xóa thường, giữ mục báo cáo (legal hold)");
buf.releaseHold(rec2.id);
ok(buf.purgeExpired(t0 + 73 * 3600 * 1000) === 1 && buf.size() === 0, "DD57 gỡ hold xong mới xóa được");

console.log(`\nPASS ${n}/${n} — DD40/DD57/DD73 staging tích hợp trên cây CT0026, cổng tắt`);
