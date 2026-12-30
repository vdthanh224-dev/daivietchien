// Test adapter chấm đỏ làn3 (fuzz cấm rỗng): unit theo từng mã DD + fuzz cấm rỗng (emptyDots=0).
import {
  buildHomeSignals, assertNoEmptyDots, nextActionResponse, postMatchSuggestion,
  classifyDotOutcome, shouldSuspendSource, measureGate, syncStateOf, ADAPTER_ENABLED,
} from "./cham-do-adapter.mjs";

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log("FAIL", name); } };
const NOW = 1_800_000_000_000;
const item = (id, extra = {}) => ({ id, actionableNow: true, verifiedAt: NOW - 1000, ...extra });
const sys = (p, id) => p.systems.find((s) => s.systemId === id);

// Cờ staging tắt, rỗng thật -> 0 chấm, T4 yên khi đồng bộ (DD91).
ok("adapter mac dinh tat", ADAPTER_ENABLED === false);
let p = buildHomeSignals({ now: NOW, sync: { connected: true, lastSyncAt: NOW }, sources: {} });
ok("rong that 0 cham", p.systems.every((s) => !s.dot && s.count === 0) && p.measure.emptyDots === 0);
ok("T4 yen khi dong bo+rong", p.quiet === true && p.nextAction === null && !/đừng bỏ lỡ|hết hạn|sắp mất/i.test(p.quietText));
p = buildHomeSignals({ now: NOW, sync: { connected: false }, sources: {} });
ok("offline khong yen gia", p.quiet === false && p.syncState.state === "offline");

// Mỗi hệ riêng + cấm rỗng + vàng không nâng đỏ.
p = buildHomeSignals({ now: NOW, sources: {
  lich: { status: "ok", items: [item("l1")] },
  cong_huan: { status: "ok", items: [item("c1"), item("c2")] },
  nhiem_vu: { status: "ok", items: [item("n1", { actionableNow: false })] },
}});
ok("lich cham rieng", sys(p, "lich").dot && sys(p, "lich").count === 1);
ok("cong huan vang hinh thoi", sys(p, "cong_huan").dot && sys(p, "cong_huan").color === "yellow" && sys(p, "cong_huan").shape === "diamond");
ok("chua xu ly duoc 0 cham", !sys(p, "nhiem_vu").dot);
ok("invariant sach", assertNoEmptyDots(p).length === 0);

// T0 người thật > T1 thưởng; NPC/online đơn thuần không T0 (DD18/DD20/DD237).
p = buildHomeSignals({ now: NOW, sources: {
  thu: { status: "ok", items: [item("m1")] },
  ban_be_phong: { status: "ok", items: [
    item("npc1", { isNpc: true, isRealPerson: false, waitingSince: NOW - 5000, online: true, delivered: true }),
    item("p1", { isRealPerson: true, waitingSince: NOW - 5000, online: true, delivered: true }),
  ]},
}});
ok("NPC khong cham T0, nguoi that co", sys(p, "ban_be_phong").count === 1 && sys(p, "ban_be_phong").itemIds[0] === "p1");
ok("T0 thang T1", p.nextAction.tier === 0 && p.nextAction.systemId === "ban_be_phong" && p.nextAction.extraCount === 1);
ok("contract /next-action", nextActionResponse(p).redDot === true && nextActionResponse(p).primary.tier === 0);

// Snooze chỉ hoãn thẻ, không tắt chấm hệ.
p = buildHomeSignals({ now: NOW, snoozeUntil: NOW + 3600_000, sources: { thu: { status: "ok", items: [item("m1")] } } });
ok("de sau khong tat cham he", p.nextAction === null && sys(p, "thu").dot === true);

// Quân Đoàn: guild_donate không bao giờ đỏ; đơn chờ chỉ vai duyệt; tuần target>0.
p = buildHomeSignals({ now: NOW, role: "MEMBER", sources: { quan_doan: { status: "ok", items: [
  item("d1", { kind: "guild_donate" }), item("a1", { kind: "guild_application" }),
  item("w1", { kind: "guild_week_quest", target: 0 }),
]}}});
ok("doan thanh vien thuong 0 cham", !sys(p, "quan_doan").dot);
p = buildHomeSignals({ now: NOW, role: "OFFICER", sources: { quan_doan: { status: "ok", items: [
  item("a1", { kind: "guild_application" }), item("w1", { kind: "guild_week_quest", target: 10 }),
]}}});
ok("vai duyet cham dung 2 viec", sys(p, "quan_doan").count === 2);

// Tuần chủ đề epoch tắt = 0; badge rác = ẩn; panelHints allowlist không sinh chấm (DD235).
p = buildHomeSignals({ now: NOW, badgeCounts: { ban_be: "3", chat: -2 },
  panelHints: [{ source: "quan_doan", reason: "NEVER_ELIGIBLE" }, { source: "thu", reason: "PROMO" }, { source: "la", reason: "CAP_REACHED" }],
  sources: { tuan_chu_de: { status: "ok", items: [item("t1", { epochActive: false })] } } });
ok("epoch tat 0 cham", !sys(p, "tuan_chu_de").dot);
ok("badge rac an", p.badges.every((b) => !b.visible && b.count === 0));
ok("panelHints allowlist 1/3, khong sinh cham", p.panelHints.length === 1 && p.measure.redDotCount === 0);

// DD27 sau trận tối đa 1 gợi ý 0 chấm; DD90 chống đói T2 không chấm, không vượt T1.
ok("sau tran 1 goi y 0 cham", postMatchSuggestion([{ id: "x", actionableNow: true }, { id: "y", actionableNow: true }]).dot === false);
ok("sau tran rac null", postMatchSuggestion([{ id: "", actionableNow: true }, null]) === null);
p = buildHomeSignals({ now: NOW, sources: {}, nearMilestone: { id: "nm1", progress: { current: 248, target: 250 }, starvedSessions: 3 } });
ok("T2 chong doi hien the khong cham", p.nextAction?.tier === 2 && p.nextAction.dot === false);
p = buildHomeSignals({ now: NOW, sources: { thu: { status: "ok", items: [item("m1")] } },
  nearMilestone: { id: "nm1", progress: { current: 248, target: 250 }, starvedSessions: 9 } });
ok("T2 khong vuot T1", p.nextAction.tier === 1);

// DD89 phân loại + ngưỡng treo; DD28/DD228 cổng đo mặc định tắt; DD90 sync ân hạn 3s.
ok("DD89 ACTIONABLE", classifyDotOutcome({ actionableAtShow: true, actionableAtOpen: true }) === "ACTIONABLE");
ok("DD89 FALSE", classifyDotOutcome({ actionableAtShow: false }) === "FALSE");
ok("DD89 RACE", classifyDotOutcome({ actionableAtShow: true, actionableAtOpen: false, raced: true }) === "RACE");
ok("DD89 treo du nguong", shouldSuspendSource({ total: 200, falseCount: 10 }) === true);
ok("DD89 khong treo oan mau nho", shouldSuspendSource({ total: 50, falseCount: 10 }) === false);
ok("DD228 do tat mac dinh", measureGate(null, NOW).collect === false);
ok("DD228 du 8 dk+18+30ngay moi thu", measureGate({ conditions: Array(8).fill(true), ageAtLeast18: true, trialStartAt: NOW - 1000 }, NOW).collect === true);
ok("DD228 qua 30 ngay tat", measureGate({ conditions: Array(8).fill(true), ageAtLeast18: true, trialStartAt: NOW - 31 * 86400000 }, NOW).collect === false);
ok("DD228 duoi 18 khong thu", measureGate({ conditions: Array(8).fill(true), ageAtLeast18: false, trialStartAt: NOW }, NOW).collect === false);
ok("DD90 an han 3s", syncStateOf({ connected: true, lastSyncAt: NOW - 2000 }, NOW).state === "synced");
ok("DD90 stale phan nguyen nhan", syncStateOf({ connected: true, lastSyncAt: NOW - 60000 }, NOW).state === "stale");

// ---- Fuzz cấm rỗng: dữ liệu rác ngẫu nhiên có hạt giống, invariant mọi ca ----
let seed = 20261230;
const rnd = () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a) => a[Math.floor(rnd() * a.length)];
const SYSTEM_IDS = ["lich","chieu_thu_mua","nhiem_vu","hop_qua","tuan_chu_de","thu","an","cong_huan","su_ky","quan_doan","ban_be_phong","he_la",""];
function fuzzItem() {
  if (rnd() < 0.08) return pick([null, 42, "x", [], {}]);
  if (rnd() < 0.30) return { // ca hợp lệ thật: fuzz phải thấy chấm thật, không chỉ toàn rác
    id: pick(["v1", "v2", "v3"]), actionableNow: true, verifiedAt: NOW - 1000,
    epochActive: true, isRealPerson: true, waitingSince: NOW - 5000,
    online: true, inMatch: false, delivered: true,
  };
  return {
    id: pick(["a", "b", "c", "", " a", "a ", 7, null, "x".repeat(3)]),
    actionableNow: pick([true, false, "true", 1, undefined]),
    verifiedAt: pick([NOW - 1000, NOW - 200_000, NOW - 3_600_000, NOW + 999_999, "now", undefined]),
    expiresAt: pick([undefined, NOW + 60_000, NOW - 1]),
    route: pick([undefined, "home/hop-thu", "javascript:alert(1)", "home/la"]),
    kind: pick([undefined, "guild_donate", "guild_application", "guild_week_quest"]),
    target: pick([undefined, 0, 10, -1]),
    epochActive: pick([true, false, "true"]),
    isNpc: pick([true, false]), isRealPerson: pick([true, false, "true"]),
    waitingSince: pick([NOW - 5000, undefined, "x"]),
    online: pick([true, false]), inMatch: pick([true, false]), delivered: pick([true, false]),
  };
}
const FUZZ_N = 20000;
let fuzzBad = 0, fuzzDots = 0;
for (let i = 0; i < FUZZ_N; i++) {
  const sources = {};
  for (const id of SYSTEM_IDS) {
    if (rnd() < 0.45) continue;
    sources[id] = rnd() < 0.1 ? pick([null, { status: "error" }, { status: "ok", items: "rac" }])
      : { status: "ok", items: Array.from({ length: Math.floor(rnd() * 5) }, fuzzItem) };
  }
  const payload = buildHomeSignals({
    now: NOW, role: pick(["LEADER", "OFFICER", "MEMBER", "", 7]),
    sources,
    badgeCounts: { ban_be: pick([0, 3, -1, "2", 1.5]), chat: pick([0, 9, null]) },
    panelHints: Array.from({ length: Math.floor(rnd() * 18) }, () => ({
      source: pick(SYSTEM_IDS), reason: pick(["CAP_REACHED", "NEVER_ELIGIBLE", "PROMO", ""]),
    })),
    snoozeUntil: pick([undefined, NOW + 1000, NOW - 1000]),
    sync: pick([{ connected: true, lastSyncAt: NOW }, { connected: false }, null]),
    nearMilestone: { id: "nm", progress: { current: Math.floor(rnd() * 260), target: 250 }, starvedSessions: Math.floor(rnd() * 6) },
  });
  const bad = assertNoEmptyDots(payload);
  if (bad.length || payload.measure.emptyDots !== 0) { fuzzBad++; if (fuzzBad <= 3) console.log("FUZZ BAD", i, bad); }
  if (payload.nextAction?.dot && payload.nextAction.tier > 1) fuzzBad++;
  if (payload.quiet && payload.systems.some((s) => s.dot)) fuzzBad++;
  if (payload.panelHints.length > 14) fuzzBad++;
  fuzzDots += payload.systems.filter((s) => s.dot).length;
}
ok(`fuzz ${FUZZ_N} ca emptyDots=0`, fuzzBad === 0);
console.log(`[LAN10-NODE] pass=${pass} fail=${fail} fuzz=${FUZZ_N} fuzzBad=${fuzzBad} fuzzDotsSeen=${fuzzDots}`);
process.exit(fail ? 1 : 0);
