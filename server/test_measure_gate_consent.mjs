// LÀN04 tang-toc23 — DD28/DD228 vá measureGate thiếu consent (staging, dữ liệu giả).
// Không bật đo thật: ca collect=true chỉ là giả định đủ C1–C8 hậu-pháp-lý,
// gọi hàm thuần, không ingest/kho/server nào. Cổng thật giữ TẮT (0/8).
import { measureGate, buildHomeSignals, MEASURE_GATE_CONDITIONS, ADAPTER_ENABLED } from "./cham-do-adapter.mjs";

let pass = 0, fail = 0;
const ok = (c, n) => { console.log(`${c ? "PASS" : "FAIL"} ${n}`); c ? pass++ : fail++; };
const NOW = 1_800_000_000_000, DAY = 86_400_000;
const conds = Object.fromEntries(MEASURE_GATE_CONDITIONS.map((k) => [k, true]));
const full = { conditions: conds, ageVerified18: true, consentState: "opted_in", trialStartAt: NOW };

// A. Lỗ cũ đã đóng
ok(measureGate({ conditions: Array(8).fill(true), ageAtLeast18: true, trialStartAt: NOW }, NOW).collect === false,
  "A1 mảng ẩn danh 8 true (bản cũ collect=true) -> tắt");
ok(measureGate({ ...full, consentState: undefined }, NOW).collect === false, "A2 đủ 8+18 nhưng THIẾU consent -> tắt [lỗ chính]");
for (const cs of ["opted_out", "pending", "not_chosen", "true", true, 1, null, "OPTED_IN", " opted_in"]) {
  ok(measureGate({ ...full, consentState: cs }, NOW).collect === false, `A3 consentState=${JSON.stringify(cs)} -> tắt`);
}
ok(measureGate({ ...full, consentState: "opted_out" }, NOW).state === "OFF_CONSENT_NOT_OPTED_IN", "A4 opt-out state truy được");
ok(measureGate({ ...full, trialStartAt: NOW - 30 * DAY }, NOW).state === "OFF_EXPIRED", "A5 đúng 30 ngày -> OFF_EXPIRED (bản cũ vẫn collect)");
ok(measureGate({ ...full, emergencyStop: true }, NOW).state === "OFF_KILL_SWITCH", "A6 kill-switch boolean -> tắt");
ok(measureGate({ ...full, emergencyStop: { engaged: true } }, NOW).collect === false, "A7 kill-switch engaged -> tắt");
ok(measureGate({ ...full, emergencyStop: { everEngaged: true } }, NOW).collect === false, "A8 nhả tắt chưa rà soát sự cố -> vẫn tắt");
ok(measureGate({ ...full, emergencyStop: { everEngaged: true, incidentReviewCleared: true } }, NOW).collect === true,
  "A9 nhả tắt + đã rà soát xong -> qua (giả định hậu-pháp-lý)");
ok(measureGate({ ...full, emergencyStop: "off" }, NOW).collect === false, "A10 emergencyStop rác -> tắt");

// B. Điều kiện C1–C8 có tên, truy được cái thiếu
ok(MEASURE_GATE_CONDITIONS.length === 8, "B1 đủ 8 tên C1-C8");
for (const k of MEASURE_GATE_CONDITIONS) {
  const c = { ...conds }; delete c[k];
  const g = measureGate({ ...full, conditions: c }, NOW);
  ok(g.collect === false && g.missing.length === 1 && g.missing[0] === k, `B2 thiếu riêng ${k} -> tắt + missing đúng tên`);
}
for (const v of ["yes", 1, "true", null]) {
  ok(measureGate({ ...full, conditions: { ...conds, lawyerConfirmed: v } }, NOW).collect === false,
    `B3 lawyerConfirmed=${JSON.stringify(v)} truthy -> tắt`);
}
ok(measureGate({ ...full, conditions: { ...conds, extra: true } }, NOW).collect === false, "B4 khóa điều kiện lạ -> tắt");
ok(measureGate({ ...full, consent: "opted_in" }, NOW).collect === false, "B5 khóa gate lạ/gõ sai consent -> tắt");
ok(measureGate({}, NOW).missing.length === 8, "B6 gate rỗng -> missing 8/8 (cổng thật hiện tại)");

// C. Tuổi
ok(measureGate({ ...full, ageAtLeast18: false }, NOW).collect === false, "C1 dưới 18 -> tắt");
ok(measureGate({ conditions: conds, consentState: "opted_in", trialStartAt: NOW }, NOW).collect === false, "C2 chưa rõ tuổi -> tắt");
ok(measureGate({ ...full, ageAtLeast18: "true" }, NOW).collect === false, "C3 tuổi chuỗi 'true' -> tắt");
ok(measureGate({ ...full, ageVerified18: false }, NOW).collect === false, "C4 hai trường tuổi mâu thuẫn -> tắt");
ok(measureGate({ conditions: conds, ageVerified18: true, consentState: "opted_in", trialStartAt: NOW }, NOW).collect === true,
  "C5 ageVerified18 (tên DD228) + opt-in + đủ 8 -> qua giả định");

// D. Cửa sổ thử
ok(measureGate({ ...full, trialStartAt: undefined }, NOW).state === "OFF_NOT_STARTED", "D1 chưa ghi mốc bắt đầu -> chưa bật");
ok(measureGate({ ...full, trialStartAt: NOW + DAY }, NOW).collect === false, "D2 mốc tương lai -> tắt");
ok(measureGate({ ...full, trialStartAt: NOW - 30 * DAY + 1 }, NOW).collect === true, "D3 30 ngày trừ 1ms -> còn trong cửa sổ");
ok(measureGate({ ...full, trialDurationMs: 31 * DAY }, NOW).collect === false, "D4 duration >30 ngày -> tắt");
ok(measureGate({ ...full, trialDurationMs: 7 * DAY, trialStartAt: NOW - 7 * DAY }, NOW).collect === false, "D5 duration 7d đúng biên -> hết hạn");
ok(measureGate({ ...full, trialStartAt: "now" }, NOW).collect === false, "D6 trialStartAt rác -> tắt");
ok(measureGate(full, NaN).collect === false && measureGate(full, undefined).collect === false, "D7 now rác -> tắt");

// E. Rác/getter/Proxy không crash, không lách
ok(measureGate(null, NOW).collect === false && measureGate(undefined, NOW).collect === false &&
   measureGate("x", NOW).collect === false && measureGate([], NOW).collect === false, "E1 gate rác -> tắt");
const evil = { ...full };
Object.defineProperty(evil, "consentState", { get() { throw new Error("boom"); } });
ok(measureGate(evil, NOW).collect === false, "E2 getter ném lỗi -> tắt, không crash");
let flips = 0;
const flip = { ...full };
Object.defineProperty(flip, "consentState", { get() { return ++flips === 1 ? "opted_out" : "opted_in"; } });
ok(measureGate(flip, NOW).collect === false, "E3 getter đổi giá trị (snapshot 1 lần) -> tắt theo lần đọc đầu");
const proxy = new Proxy(full, { get(t, k) { if (k === "consentState") throw new Error("x"); return t[k]; } });
ok(measureGate(proxy, NOW).collect === false, "E4 Proxy ném lỗi -> tắt");

// F. Giả định đủ điều kiện + wiring buildHomeSignals giữ nguyên, mặc định tắt
const on = measureGate(full, NOW);
ok(on.collect === true && on.state === "ON_TRIAL" && on.missing.length === 0, "F1 đủ C1-C8+18+opt-in+trong cửa sổ -> ON_TRIAL (giả định)");
ok(ADAPTER_ENABLED === false, "F2 ADAPTER_ENABLED vẫn false");
const p0 = buildHomeSignals({ now: NOW, sources: {} });
ok(p0.measure.collect === false && p0.enabled === false, "F3 buildHomeSignals không truyền gate -> measure tắt");
const p1 = buildHomeSignals({ now: NOW, sources: {}, measureGate: { conditions: Array(8).fill(true), ageAtLeast18: true, trialStartAt: NOW } });
ok(p1.measure.collect === false, "F4 buildHomeSignals gate kiểu cũ thiếu consent -> tắt");
const p2 = buildHomeSignals({ now: NOW, sources: {}, measureGate: { ...full, consentState: "opted_out" } });
ok(p2.measure.collect === false && p2.measure.state === "OFF_CONSENT_NOT_OPTED_IN", "F5 opt-out qua buildHomeSignals -> tắt");
ok(Array.isArray(p0.systems) && p0.systems.every((s) => s.dot === false && s.count === 0), "F6 hồi quy chấm đỏ rỗng giữ nguyên");

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
