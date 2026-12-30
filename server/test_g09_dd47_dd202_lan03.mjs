// Lan03/20 G09 DD47/DD202 — khoa muc tieu + Dap Trieu Nguyen chon phia moi
// lan, co TAT allowlist RONG mac dinh. Chi bat trong test, tat lai cuoi test.
import assert from "node:assert/strict";
import { _setPromptContractEnabledForTest, promptContractEnabled } from "./functions/game-engine/src/promptContract.js";
import {
  pendingPromptGate, _setPendingPromptGateForTest, issuePendingPrompt,
  publicPendingPromptFor, consumePendingPromptAnswer, drainPendingPromptAnswers,
} from "./functions/game-engine/src/pendingPromptAnswersG09.js";
import {
  configureHandler200, handler200ConfigSummary, precheckHandler200, tuocContextClient,
} from "./functions/game-engine/src/handler200.js";
import { tuocContextClientLan06 } from "./functions/game-engine/src/g09FailClosedLan06.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
let ns = 0, is = 0;
const opts = (nowMs) => ({ nowMs, serverContext: { nguon: "engine" },
  nonceGen: () => `nonce-${++ns}-abcdefghijklmnop`, idGen: () => `pp-${++is}` });
const P = (seat, team, extra = {}) => ({ seat, team, alive: true, coLaTay: true, soBinhLinh: 10, ...extra });
const players = [P(1, "A"), P(2, "A"), P(3, "B"), P(4, "B")];
const dap = { ownerSeat: 1, ownerHeroId: 69, skillSlot: 2, quanHeDaBiet: true,
  ttlMs: 25000, players, idempotencyKey: "ev-lan03-1",
  soLanDaDungTrongVong: 0, laTrenTayChu: ["x", "y"] };
const ans = (pub, extra = {}) => ({ contractVersion: 2, promptId: pub.promptId,
  promptRevision: pub.promptRevision, skillCode: "DAP_TRIEU_NGUYEN", nonce: pub.nonce, ...extra });

// 1) Mac dinh: moi cong TAT + allowlist RONG, nhuong legacy, khong dot bien
ok(pendingPromptGate().enabled === false && pendingPromptGate().allowlist.length === 0, "pending tat/rong");
ok(!promptContractEnabled(), "promptContract tat");
const cfg0 = handler200ConfigSummary();
ok(cfg0.enabled === false && cfg0.allowlist.length === 0 && cfg0.legacyEnabled === false
  && cfg0.legacyAllowlist.length === 0, "handler200 hai nac tat/rong");
const st0 = {};
ok(issuePendingPrompt(st0, "DD47_DAP_TRIEU_NGUYEN", dap, opts(0)).code === "NHUONG_LEGACY", "tat: nhuong legacy");
ok(Object.keys(st0).length === 0, "tat: khong ghi state");
ok(precheckHandler200({ skillId: "DD47_DAP_TRIEU_NGUYEN", actorHeroCode: "HERO_69",
  actorAlive: true, targetAlive: true, targetId: 3, relation: "dich",
  options: { phiaChon: "dich" } }) === null, "handler tat: legacy nguyen ven (null)");

// 2) Client tu khai phiaChon/luaChonNguoiChoi bi tuoc (ke ca bien the case o lan06)
assert.deepEqual(tuocContextClient({ phiaChon: "dich", luaChonNguoiChoi: true, role: "nguoi-dau" }),
  { role: "nguoi-dau" }); n++;
assert.deepEqual(tuocContextClientLan06({ PhiaChon: "dich", LUACHONNGUOICHOI: true, legit: 1 }),
  { legit: 1 }); n++;

// 3) Bat trong test: neo tuong/slot/quan-he-da-biet fail-closed
_setPromptContractEnabledForTest(true);
_setPendingPromptGateForTest(true, ["DD47_DAP_TRIEU_NGUYEN", "DD47_HOA_LU_KE", "DD47_THAI_PHO_TRIEU"]);
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN", { ...dap, skillSlot: 1 }, opts(0)).code
  === "SAI_SLOT_KHOA_PROMPT", "slot1 bi chan (chuan slot2)");
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN", { ...dap, ownerHeroId: undefined }, opts(0)).code
  === "SAI_TUONG_CHU_PROMPT", "thieu ownerHeroId bi chan");
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN", { ...dap, ownerHeroId: 31 }, opts(0)).code
  === "SAI_TUONG_CHU_PROMPT", "sai tuong bi chan");
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN", { ...dap, quanHeDaBiet: undefined }, opts(0)).code
  === "CHO_PHAN_QUAN_HE_DA_BIET", "chua khang dinh quan he da biet: khong lo vai an");
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN", { ...dap, quanHeDaBiet: "true" }, opts(0)).code
  === "CHO_PHAN_QUAN_HE_DA_BIET", "quanHeDaBiet chuoi rac bi chan");
ok(issuePendingPrompt({}, "DD47_HOA_LU_KE", { ownerSeat: 1, ownerHeroId: 31, skillSlot: 1,
  ttlMs: 20000, players, idempotencyKey: "ev-hl-lan03",
  nguoiDuocNhanThaySeat: 3, keTanCongSeat: 4 }, opts(0)).code === "SAI_SLOT_KHOA_PROMPT",
  "Hoa Lu slot1 bi chan");

// 4) Chon phia moi lan: lan1 dong minh, lan2 dich nguoc lai, sai cap khong tieu thu
let st = {};
ok(issuePendingPrompt(st, "DD47_DAP_TRIEU_NGUYEN", dap, opts(0)).ok, "phat lan1");
let pub = publicPendingPromptFor(st, 1, 0);
ok(JSON.stringify(pub.display.nguoiDauTheoPhia)
  === JSON.stringify({ dich: [3, 4], "dong-minh-khac": [2] }), "danh sach theo phia da biet");
ok(consumePendingPromptAnswer(st, 1, ans(pub, { choice: "accept", phiaChon: "dich",
  targetSeat: 2, cardIds: ["x"] }), opts(100)).code === "SAI_PHIA_DA_CHON", "sai cap chan, khong tieu thu");
const d1 = consumePendingPromptAnswer(st, 1, ans(pub, { choice: "accept",
  phiaChon: "dong-minh-khac", targetSeat: 2, cardIds: ["x"] }), opts(200));
ok(d1.ok && d1.answer.phiaChon === "dong-minh-khac" && d1.answer.tonLan === true
  && d1.thiHanhHieuUng === false, "lan1 dau dong minh, khong thi hanh hieu ung");
ok(issuePendingPrompt(st, "DD47_DAP_TRIEU_NGUYEN",
  { ...dap, idempotencyKey: "ev-lan03-2" }, opts(300)).ok, "phat lan2");
pub = publicPendingPromptFor(st, 1, 300);
const d2 = consumePendingPromptAnswer(st, 1, ans(pub, { choice: "accept",
  phiaChon: "dich", targetSeat: 4, cardIds: ["y"] }), opts(400));
ok(d2.ok && d2.answer.phiaChon === "dich", "lan2 chon dich nguoc lai duoc");
const dr = drainPendingPromptAnswers(st, opts(500));
ok(dr.answers.length === 2 && drainPendingPromptAnswers(st, opts(600)).answers.length === 0,
  "drain dung 1 lan/ban ghi");

// 5) Allowlist bi rut sau khi phat: accept khong tao ban ghi
st = {};
issuePendingPrompt(st, "DD47_DAP_TRIEU_NGUYEN", { ...dap, idempotencyKey: "ev-lan03-3" }, opts(0));
pub = publicPendingPromptFor(st, 1, 0);
_setPendingPromptGateForTest(true, ["DD47_HOA_LU_KE"]); // rut Dap Trieu khoi allowlist
ok(consumePendingPromptAnswer(st, 1, ans(pub, { choice: "accept", phiaChon: "dich",
  targetSeat: 3, cardIds: ["x"] }), opts(100)).code === "NHUONG_LEGACY", "rut allowlist: accept bi chan");
ok(st.pendingPromptAnswers.length === 0, "rut allowlist: khong ban ghi hieu ung");
_setPendingPromptGateForTest(false);

// 6) handler200 bat trong test + options da tuoc: thieu prompt that -> CHO_NGUOI_CHOI_CHON
configureHandler200({ enabled: true, skills: ["DD47_DAP_TRIEU_NGUYEN"] });
const snap = players.map((p) => ({ id: p.seat, alive: true, coLaTay: true,
  relation: p.seat === 1 ? "ban-than" : p.seat === 2 ? "dong-minh-khac" : "dich" }));
const base = { skillId: "DD47_DAP_TRIEU_NGUYEN", actorHeroCode: "HERO_69",
  actorAlive: true, targetAlive: true, targetId: 3, relation: "dich", players: snap };
ok(precheckHandler200({ ...base,
  options: tuocContextClientLan06({ phiaChon: "dich", luaChonNguoiChoi: true }) }).code
  === "CHO_NGUOI_CHOI_CHON", "client tu khai phia bi tuoc -> cho prompt that");
ok(precheckHandler200({ ...base, relation: "nguoi-khac", boiCanhVuongTrieu: true,
  options: tuocContextClientLan06({ phiaChon: "dong-minh-khac" }) }).code
  === "CHO_NGUOI_CHOI_CHON", "Vuong Trieu: client tu khai phia cung bi tuoc");
ok(precheckHandler200({ ...base, options: { phiaChon: "dong-minh-khac" } }).code
  === "SAI_PHIA_DA_CHON", "engine cap phia sai van chan dung ma");
ok(precheckHandler200({ ...base, options: { phiaChon: "dich" } }) === null,
  "engine cap phia dung (tu prompt da tieu thu) qua tien-kiem");
configureHandler200({}); // tat lai
_setPromptContractEnabledForTest(false);

// 7) Cuoi test: tat/rong toan bo
const cfg1 = handler200ConfigSummary();
ok(pendingPromptGate().enabled === false && pendingPromptGate().allowlist.length === 0
  && !promptContractEnabled() && cfg1.enabled === false && cfg1.allowlist.length === 0
  && cfg1.legacyEnabled === false && cfg1.legacyAllowlist.length === 0, "cuoi test tat/rong");
console.log(`PASS ${n} assert lan03 DD47/DD202 (neo tuong/slot, quan he da biet, tuoc phiaChon client, chon phia moi lan, co tat)`);
