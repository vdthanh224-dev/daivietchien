// Sóng 1 (DD41 rút gọn → DD35 → DD28 cổng tắt) trên mốc CT0001 6b98d57.
// Chạy: node server/test_song1_dd41_dd35_dd28.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { healthCommit, nextPollMs } from "./poll_hint.js";
import { createCapsMeter, CLASS } from "./caps_meter.js";
import { createEventStore, computeCoreLoopMetrics } from "./core_loop_metrics.js";

let pass = 0;
const ok = (c, l) => { assert.ok(c, l); pass++; console.log("PASS", l); };
const COMMIT = "6b98d579dad324d2a09bf10e900c2feefa977dde";

// --- DD41 rút gọn ---
ok(healthCommit({ RENDER_GIT_COMMIT: COMMIT }) === COMMIT, "DD41 health commit đủ 40 ký tự như mốc");
ok(healthCommit({ RENDER_GIT_COMMIT: COMMIT, HEALTH_HIDE_COMMIT: "1" }) === "unknown", "DD41 HEALTH_HIDE_COMMIT=1 ẩn commit");
ok(healthCommit({ RENDER_GIT_COMMIT: "x;rm" }) === "unknown", "DD41 commit lạ thành unknown");
ok(healthCommit({}) === "unknown", "DD41 thiếu env commit unknown, health vẫn sống");
ok(nextPollMs({}, 999999) === 2000, "DD41 giãn tắt mặc định: chờ lâu vẫn 2000");
ok(nextPollMs({ POLL_STRETCH_ENABLED: "0" }, 999999) === 2000, "DD41 env 0 không giãn");
ok(nextPollMs({ POLL_STRETCH_ENABLED: "1" }, 29999) === 2000, "DD41 bật giãn: <30s giữ 2000");
ok(nextPollMs({ POLL_STRETCH_ENABLED: "1" }, 30000) === 5000, "DD41 bật giãn: >=30s lên 5000");
ok(nextPollMs({ POLL_STRETCH_ENABLED: "1" }, NaN) === 2000, "DD41 waited rác về 2000");

// --- DD35 thích ứng payload thật ---
const t0 = 1_000_000;
const m = createCapsMeter(); // mặc định Sóng 1: killSwitch bật, đếm bật
ok(m.switches.killSwitch === true && m.switches.countingEnabled === true, "DD35 mặc định CAPS_REQUEST tắt, đếm bật");
m.connect("c1", t0); m.connect("c2", t0);
ok(m.declareCaps("c1", { timer: true, gzipState: true, draftGzip: false, clientVersion: 7 }, t0, { build: "7" }), "DD35 khai caps payload thật");
ok(m.classOf("c1", t0) === CLASS.CAPS && m.classOf("c2", t0) === CLASS.PENDING, "DD35 phân lớp caps/pending");
ok(m.tick(t0 + 999999).length === 0 && m.classOf("c2", t0 + 999999) === CLASS.PENDING,
  "DD35 killSwitch: không CAPS_REQUEST, pending không bị tính legacy");
m.recordEgress("c1", "TIMER", 87, t0);
m.recordEgress("c2", "STATE_UPDATE", 12000, t0);
let rep = m.report(t0);
ok(rep.egressByClass.caps.bytes === 87 && rep.egressByClass.pending.bytes === 12000, "DD35 egress tách lớp caps/pending");
ok(rep.legacyPctOfClassified === 0 && rep.classifiedDenominator === 1, "DD35 %legacy mẫu số caps+legacy");
ok(rep.capsFeatures.timer === 1 && rep.capsFeatures.gzipState === 1 && !("clientVersion" in rep.capsFeatures),
  "DD35 clientVersion không lọt danh sách caps");
ok(!JSON.stringify(rep).includes("c1"), "DD35 báo cáo không lộ connId");
// Bật CAPS_REQUEST: đủ 10+10s mới legacy + nhắc một lần, không khóa.
m.setKillSwitch(false);
ok(m.tick(t0)[0]?.action === "CAPS_REQUEST", "DD35 bật: CAPS_REQUEST lần 1");
ok(m.tick(t0 + 10000)[0]?.attempt === 2, "DD35 CAPS_REQUEST lần 2 sau 10s");
const acts = m.tick(t0 + 20000);
ok(m.classOf("c2", t0 + 20000) === CLASS.LEGACY && acts.some(a => a.action === "REMIND_UPDATE"), "DD35 đủ 10+10s legacy + nhắc");
ok(!acts.some(a => /LOCK|KICK|DISCONNECT/.test(a.action)), "DD35 không hành động khóa/đá");
m.disconnect("c1"); m.disconnect("c2");
ok(m.report(t0).active.caps === 0, "DD35 disconnect dọn kết nối");

// --- DD28 cổng tắt ---
const store = createEventStore({ collectionEnabled: false });
const ev = { type: "lobby_entered", eventId: "e1", sessionKey: "s1", visitKey: "v1", occurredAtMs: 0, redDotCount: 1 };
ok(store.ingest(ev).stored === false && store.size === 0, "DD28 cổng tắt không ghi sự kiện");
ok(computeCoreLoopMetrics([]).lobbyToMatch30sRate.value === null, "DD28 mẫu số 0 ra null");

// --- Wiring server.js (tĩnh): cổng mặc định + điểm nối ---
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
ok(src.includes('killSwitch: envGet("CAPS_REQUEST_ENABLED") !== "1"'), "wiring CAPS_REQUEST mặc định tắt");
ok(src.includes("createCoreLoopStore({ collectionEnabled: false })"), "wiring DD28 collectionEnabled=false cứng");
ok(src.includes("result.nextPollMs=nextPollMs("), "wiring mm_poll cộng nextPollMs");
ok(src.includes("healthCommit({"), "wiring health qua healthCommit (ẩn commit theo env)");
ok(src.includes('input.action==="admin_caps_meter_view"') && src.includes("accountIsAdmin(account)"),
  "wiring báo cáo caps chỉ admin");
ok(src.includes("capsMeter.declareCaps(") && src.includes("meterEgress(ws, \"TIMER\""), "wiring khai caps + đếm egress TIMER");
ok(!src.includes("POLL_STRETCH_ENABLED\") === \"1\" ? 5000"), "wiring không giãn cứng ngoài poll_hint");

console.log(`\nTổng ${pass} PASS`);
