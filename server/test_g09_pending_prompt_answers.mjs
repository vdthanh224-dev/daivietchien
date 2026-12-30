// Test G09 lan05 pendingPromptAnswers — node test_g09_pending_prompt_answers.mjs
import assert from "node:assert/strict";
import { _setPromptContractEnabledForTest, promptContractEnabled } from "./functions/game-engine/src/promptContract.js";
import {
  configurePendingPromptFromEnv, pendingPromptGate, _setPendingPromptGateForTest,
  issuePendingPrompt, publicPendingPromptFor, consumePendingPromptAnswer,
  expirePendingPrompts, cancelPendingPrompt, drainPendingPromptAnswers,
} from "./functions/game-engine/src/pendingPromptAnswersG09.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
let ns = 0, is = 0;
const opts = (nowMs) => ({ nowMs, serverContext: { nguon: "engine" },
  nonceGen: () => `nonce-${++ns}-abcdefghijklmnop`, idGen: () => `pp-${++is}` });
const P = (seat, team, extra = {}) => ({ seat, team, alive: true, coLaTay: true, soBinhLinh: 10, ...extra });
const players = [P(1, "A"), P(2, "A"), P(3, "B"), P(4, "B", { soBinhLinh: 30 })];
const hoaLu = { ownerSeat: 1, ownerHeroId: 31, skillSlot: 2, ttlMs: 20000, players, idempotencyKey: "ev-hl-1",
  nguoiDuocNhanThaySeat: 3, keTanCongSeat: 4 }; // nhan thay ca dich: khong khoa doi
const thaiPho = { ownerSeat: 1, ownerHeroId: 38, skillSlot: 2, ttlMs: 20000, players, idempotencyKey: "ev-tp-1",
  mucTieuSeat: 4, luotSeat: 4, soLanDaDungTrongVong: 1, laTrenTayChu: ["a", "b"] }; // dich nhieu linh nhat
const dapTrieu = { ownerSeat: 1, ownerHeroId: 69, skillSlot: 2, quanHeDaBiet: true, ttlMs: 25000, players, idempotencyKey: "ev-dt-1",
  soLanDaDungTrongVong: 0, laTrenTayChu: ["x", "y"] };
const ans = (pub, skillCode, extra = {}) => ({ contractVersion: 2, promptId: pub.promptId,
  promptRevision: pub.promptRevision, skillCode, nonce: pub.nonce, ...extra });

// 1) Mac dinh tat + allowlist rong; env rac = tat
ok(pendingPromptGate().enabled === false && pendingPromptGate().allowlist.length === 0, "mac dinh tat/rong");
ok(configurePendingPromptFromEnv({ G09_PENDING_PROMPT_ALLOWLIST: "DD47_HOA_LU_KE" }).enabled === false, "co tat thi allowlist rong");
let st = {};
ok(issuePendingPrompt(st, "DD47_HOA_LU_KE", hoaLu, opts(0)).code === "NHUONG_LEGACY", "tat: nhuong legacy");
_setPendingPromptGateForTest(true, ["DD47_HOA_LU_KE"]);
ok(issuePendingPrompt(st, "DD47_THAI_PHO_TRIEU", thaiPho, opts(0)).code === "NHUONG_LEGACY", "ngoai allowlist: nhuong");
ok(issuePendingPrompt(st, "DD47_HOA_LU_KE", hoaLu, opts(0)).code === "PROMPT_CONTRACT_TAT", "promptContract tat: chan");
_setPromptContractEnabledForTest(true);
_setPendingPromptGateForTest(true, ["DD47_HOA_LU_KE", "DD47_THAI_PHO_TRIEU", "DD47_DAP_TRIEU_NGUYEN", "__proto__", "LA"]);
ok(pendingPromptGate().allowlist.length === 3, "allowlist loc khoa la/prototype");

// 2) Fail-closed truoc phat: thieu serverContext/ttl/idem, truong la, sai phia, cuc tri, het lan
ok(issuePendingPrompt({}, "DD47_HOA_LU_KE", hoaLu, { nowMs: 0 }).code === "THIEU_SERVER_CONTEXT", "thieu serverContext");
ok(issuePendingPrompt({}, "DD47_HOA_LU_KE", { ...hoaLu, ttlMs: undefined }, opts(0)).code === "CHUA_CHOT_HAN", "thieu han");
ok(issuePendingPrompt({}, "DD47_HOA_LU_KE", { ...hoaLu, idempotencyKey: "" }, opts(0)).code === "THIEU_IDEMPOTENCY_KEY", "thieu idem");
ok(issuePendingPrompt({}, "DD47_HOA_LU_KE", { ...hoaLu, soTien: 999 }, opts(0)).code === "TRUONG_LA_CTX", "truong la");
ok(issuePendingPrompt({}, "DD47_HOA_LU_KE", { ...hoaLu, nguoiDuocNhanThaySeat: 1 }, opts(0)).code === "SAI_PHIA_HOA_LU_KE", "nhan thay ban than");
ok(issuePendingPrompt({}, "DD47_THAI_PHO_TRIEU", { ...thaiPho, mucTieuSeat: 2, luotSeat: 2 }, opts(0)).code === "MUC_TIEU_KHONG_NHIEU_LINH_NHAT", "ne dich nhieu linh nhat");
ok(issuePendingPrompt({}, "DD47_THAI_PHO_TRIEU", { ...thaiPho, soLanDaDungTrongVong: 2 }, opts(0)).code === "HET_LAN_TRONG_VONG", "thai pho het 2 lan");
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN", { ...dapTrieu, soLanDaDungTrongVong: 1 }, opts(0)).code === "HET_LAN_TRONG_VONG", "dap trieu het 1 lan/vong");
ok(issuePendingPrompt({}, "DD47_DAP_TRIEU_NGUYEN",
  { ...dapTrieu, players: players.map((p) => ({ ...p, coLaTay: p.seat === 1 })) }, opts(0)).code === "KHONG_CO_NGUOI_DAU", "khong ai co la tay");

// 3) Hoa Lu Ke: phat idempotent, hoi khi co the, sai nguoi/nonce chan, accept 1 lan, replay chan, drain 1 lan
st = {};
const i1 = issuePendingPrompt(st, "DD47_HOA_LU_KE", hoaLu, opts(1000)); ok(i1.ok, "phat Hoa Lu");
const i1b = issuePendingPrompt(st, "DD47_HOA_LU_KE", hoaLu, opts(1100));
ok(i1b.ok && i1b.idempotent && i1b.promptId === i1.promptId && st._promptQueue.length === 1, "phat lai idempotent");
ok(issuePendingPrompt(st, "DD47_HOA_LU_KE", { ...hoaLu, keTanCongSeat: 2 }, opts(1200)).code === "IDEMPOTENCY_XUNG_DOT", "idem xung dot");
const pub = publicPendingPromptFor(st, 1, 6000);
ok(pub.nonce && pub.remainingMs === 15000 && pub.display.keTanCongSeat === 4, "chu thay nonce/display");
ok(!("nonce" in publicPendingPromptFor(st, 3, 6000)), "nguoi khac khong nonce");
const re = publicPendingPromptFor(st, 1, 11000);
ok(re.promptId === pub.promptId && re.nonce === pub.nonce && re.remainingMs === 10000, "reconnect khong gia han");
ok(consumePendingPromptAnswer(st, 3, ans(pub, "HOA_LU_KE", { choice: "accept", choiceId: "nhan_thay" }), opts(12000)).code === "SAI_NGUOI_TRA_LOI", "sai nguoi");
ok(consumePendingPromptAnswer(st, 1, ans(pub, "HOA_LU_KE", { choice: "accept", choiceId: "nhan_thay", nonce: "gia-abcdefghijklmnop" }), opts(12000)).code === "NONCE_SAI", "nonce gia");
ok(st.pendingPromptAnswers.length === 0, "chan truoc hieu ung");
const done = consumePendingPromptAnswer(st, 1, ans(pub, "HOA_LU_KE", { choice: "accept", choiceId: "nhan_thay" }), opts(12000));
ok(done.ok && done.answer.nguoiDuocNhanThaySeat === 3 && done.answer.phiaNguoiDuocNhanThay === "dich"
  && done.answer.tonLan === true && done.thiHanhHieuUng === false, "accept kem meta, khong thi hanh");
ok(consumePendingPromptAnswer(st, 1, ans(pub, "HOA_LU_KE", { choice: "accept", choiceId: "nhan_thay" }), opts(12100)).code === "PROMPT_DA_TIEU_THU", "replay chan");
ok(drainPendingPromptAnswers(st, {}).code === "THIEU_SERVER_CONTEXT", "drain thieu serverContext");
const dr = drainPendingPromptAnswers(st, opts(12200));
ok(dr.ok && dr.answers.length === 1 && drainPendingPromptAnswers(st, opts(12300)).answers.length === 0, "drain dung 1 lan");

// 4) Thai Pho: bo qua khong ton lan; accept phai bo dung 1 la tren tay; het han = skip/timeout 1 ban ghi
st = {}; issuePendingPrompt(st, "DD47_THAI_PHO_TRIEU", thaiPho, opts(0));
let tp = publicPendingPromptFor(st, 1, 0);
ok(tp.display.mucTieuSeat === 4, "hoi ca khi muc tieu la dich nhieu linh nhat");
ok(consumePendingPromptAnswer(st, 1, ans(tp, "THAI_PHO_TRIEU", { choice: "accept", cardIds: ["z"] }), opts(100)).code === "LA_KHONG_HOP_LE", "la ngoai tay");
ok(consumePendingPromptAnswer(st, 1, ans(tp, "THAI_PHO_TRIEU", { choice: "accept", cardIds: ["a", "b"] }), opts(100)).code === "SO_LA_KHONG_HOP_LE", "bo thua la");
const skip = consumePendingPromptAnswer(st, 1, ans(tp, "THAI_PHO_TRIEU", { choice: "skip", reason: "declined" }), opts(200));
ok(skip.ok && skip.answer.tonLan === false && skip.answer.mucTieuSeat === 4, "bo qua khong ton lan");
st = {}; issuePendingPrompt(st, "DD47_THAI_PHO_TRIEU", { ...thaiPho, idempotencyKey: "ev-tp-2" }, opts(0));
tp = publicPendingPromptFor(st, 1, 0);
const late = consumePendingPromptAnswer(st, 1, ans(tp, "THAI_PHO_TRIEU", { choice: "accept", cardIds: ["a"] }), opts(20001));
ok(late.code === "PROMPT_HET_HAN" && late.answer.choice === "skip" && late.answer.reason === "timeout"
  && st.pendingPromptAnswers.length === 1, "tra loi tre -> skip/timeout 1 ban ghi");
ok(consumePendingPromptAnswer(st, 1, ans(tp, "THAI_PHO_TRIEU", { choice: "accept", cardIds: ["a"] }), opts(20002)).code === "PROMPT_DA_TIEU_THU", "replay sau het han");
ok(expirePendingPrompts(st, opts(30000)).length === 0 && st.pendingPromptAnswers.length === 1, "sweep khong lap");

// 5) Dap Trieu: chon phia kem nguoi dung phia; sai cap khong tieu thu; lan sau chon phia nguoc lai duoc
st = {}; issuePendingPrompt(st, "DD47_DAP_TRIEU_NGUYEN", dapTrieu, opts(0));
let dt = publicPendingPromptFor(st, 1, 0);
ok(JSON.stringify(dt.display.nguoiDauTheoPhia) === JSON.stringify({ dich: [3, 4], "dong-minh-khac": [2] }), "danh sach theo phia");
ok(consumePendingPromptAnswer(st, 1, ans(dt, "DAP_TRIEU_NGUYEN", { choice: "accept", phiaChon: "dich", targetSeat: 2, cardIds: ["x"] }), opts(100)).code === "SAI_PHIA_DA_CHON", "dich ma chon dong minh");
ok(consumePendingPromptAnswer(st, 1, ans(dt, "DAP_TRIEU_NGUYEN", { choice: "accept", phiaChon: "dong-minh-khac", targetSeat: 3, cardIds: ["x"] }), opts(100)).code === "SAI_PHIA_DA_CHON", "dong minh ma chon dich");
ok(st.pendingPromptAnswers.length === 0 && publicPendingPromptFor(st, 1, 100).promptId === dt.promptId, "sai cap khong tieu thu");
const dtDone = consumePendingPromptAnswer(st, 1, ans(dt, "DAP_TRIEU_NGUYEN", { choice: "accept", phiaChon: "dong-minh-khac", targetSeat: 2, cardIds: ["x"] }), opts(200));
ok(dtDone.ok && dtDone.answer.phiaChon === "dong-minh-khac" && dtDone.answer.targetSeat === 2, "dau dong minh hop le");
issuePendingPrompt(st, "DD47_DAP_TRIEU_NGUYEN", { ...dapTrieu, idempotencyKey: "ev-dt-2" }, opts(300));
dt = publicPendingPromptFor(st, 1, 300);
ok(consumePendingPromptAnswer(st, 1, ans(dt, "DAP_TRIEU_NGUYEN", { choice: "accept", phiaChon: "dich", targetSeat: 4, cardIds: ["y"] }), opts(400)).ok, "lan sau chon dich nguoc lai");

// 6) Hang doi + sweep het han + huy: moi prompt dung 1 ban ghi, replay sau huy chan
st = {};
issuePendingPrompt(st, "DD47_HOA_LU_KE", hoaLu, opts(0));
issuePendingPrompt(st, "DD47_THAI_PHO_TRIEU", thaiPho, opts(0));
const head = publicPendingPromptFor(st, 1, 0);
ok(head.queueCount === 1, "xep hang 1");
const swept = expirePendingPrompts(st, opts(20001));
ok(swept.length === 1 && swept[0].key === "DD47_HOA_LU_KE" && swept[0].choice === "skip", "sweep dau hang");
const next = publicPendingPromptFor(st, 1, 20001);
ok(next.skillCode === "THAI_PHO_TRIEU" && next.remainingMs === 20000, "ke len dau moi tinh han");
ok(cancelPendingPrompt(st, next.promptId, "mat dieu kien", opts(20100)).ok, "huy prompt");
ok(consumePendingPromptAnswer(st, 1, ans(next, "THAI_PHO_TRIEU", { choice: "accept", cardIds: ["a"] }), opts(20200)).code === "PROMPT_DA_TIEU_THU", "replay sau huy");
ok(drainPendingPromptAnswers(st, opts(20300)).answers.length === 1, "chi 1 ban ghi het han");

// 7) Cuoi test: tat co, allowlist rong ca hai cong
_setPendingPromptGateForTest(false); _setPromptContractEnabledForTest(false);
ok(pendingPromptGate().enabled === false && pendingPromptGate().allowlist.length === 0 && !promptContractEnabled(), "cuoi test tat/rong");
console.log(`PASS ${n} assert G09 pendingPromptAnswers (3 khoa, timeout/idempotent/replay, co tat)`);
