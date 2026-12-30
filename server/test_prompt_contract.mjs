// Test hop dong prompt v2 CT0010 cum07 — chay: node test_prompt_contract.mjs
import assert from "node:assert/strict";
import {
  configurePromptContractFromEnv, _setPromptContractEnabledForTest,
  issuePrompt, publicPromptFor, consumePromptAnswer, cancelPrompt, expirePrompts,
} from "./functions/game-engine/src/promptContract.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
let nonceSeq = 0, idSeq = 0;
const opts = (nowMs) => ({ nowMs, nonceGen: () => `nonce-${++nonceSeq}-abcdefghijklmnop`, idGen: () => `p-${++idSeq}` });
const hoaLu = { ownerSeat: 1, skillCode: "HOA_LU_KE", heroId: 31, skillSlot: 1, promptKind: "hoa_lu_ke", allowSkip: true, ttlMs: 20000, display: { skillName: "Hoa Lư Kế" }, answerSpec: {} };
const thaiPho = { ownerSeat: 2, skillCode: "THAI_PHO_TRIEU", heroId: 38, skillSlot: 1, promptKind: "thai_pho_trieu", allowSkip: true, ttlMs: 20000, display: { cardOptions: [{ id: "a" }, { id: "b" }] }, answerSpec: { allowedCardIds: ["a", "b"], minCards: 1, maxCards: 1 } };
const dapTrieu = { ownerSeat: 3, skillCode: "DAP_TRIEU_NGUYEN", heroId: 69, skillSlot: 1, promptKind: "dap_trieu_nguyen", allowSkip: true, ttlMs: 25000, answerSpec: { allowedSides: ["dich", "dong-minh-khac"], allowedTargetSeats: [4, 5], allowedCardIds: ["x", "y"], minCards: 1, maxCards: 1 } };

// Co tat mac dinh / rac = tat; phat khi tat fail-closed
ok(configurePromptContractFromEnv({}) === false, "mac dinh tat");
ok(configurePromptContractFromEnv({ CT0010_PROMPT_ENABLED: "rac" }) === false, "rac = tat");
let st = {};
ok(issuePrompt(st, hoaLu, opts(0)).code === "PROMPT_CONTRACT_TAT", "tat khong phat");
ok(configurePromptContractFromEnv({ CT0010_PROMPT_ENABLED: "1" }) === true, "bat bang 1");

// Cau chua chot: thieu allowSkip/ttl/answerSpec/slot3 -> khong phat
for (const [patch, code] of [
  [{ allowSkip: undefined }, "CHUA_CHOT_ALLOW_SKIP"],
  [{ ttlMs: undefined }, "CHUA_CHOT_HAN"],
  [{ ttlMs: 999999 }, "CHUA_CHOT_HAN"],
  [{ answerSpec: undefined }, "THIEU_ANSWER_SPEC"],
  [{ skillSlot: 3 }, "SKILL_SLOT_KHONG_HOP_LE"],
  [{ promptKind: "la" }, "PROMPT_KIND_LA"],
  [{ ownerSeat: 0 }, "THIEU_OWNER_SEAT"],
]) ok(issuePrompt({}, { ...hoaLu, ...patch }, opts(0)).code === code, code);

// Hoa Lu: phat, chu thay nonce, nguoi khac khong thay nonce/display
st = {}; const i1 = issuePrompt(st, hoaLu, opts(1000)); ok(i1.ok, "phat Hoa Lu");
const pub = publicPromptFor(st, 1, 6000);
ok(pub.nonce && pub.remainingMs === 15000 && pub.contractVersion === 2, "chu: nonce + remainingMs");
const pubOther = publicPromptFor(st, 2, 6000);
ok(!("nonce" in pubOther) && !("display" in pubOther) && pubOther.ownerSeat === 1, "nguoi khac: rut gon");
// Reconnect: cung id+nonce, han khong gia (remaining giam dung theo gio)
const re = publicPromptFor(st, 1, 11000);
ok(re.promptId === pub.promptId && re.nonce === pub.nonce && re.remainingMs === 10000, "reconnect cung id/nonce, khong gia han");
const base = { contractVersion: 2, promptId: pub.promptId, promptRevision: pub.promptRevision, skillCode: "HOA_LU_KE", skillSlot: 1, heroId: 31, nonce: pub.nonce, choice: "accept" };
// H5: sai nguoi (ke ca payload gia seat), thieu/sai nonce, sai version/skill
ok(consumePromptAnswer(st, 99, { ...base, seat: 1 }, opts(12000)).code === "SAI_NGUOI_TRA_LOI", "H5 sai nguoi");
ok(consumePromptAnswer(st, 1, { ...base, nonce: "" }, opts(12000)).code === "THIEU_NONCE", "thieu nonce");
ok(consumePromptAnswer(st, 1, { ...base, nonce: "nonce-gia-abcdefghijklmnop" }, opts(12000)).code === "NONCE_SAI", "nonce gia");
ok(consumePromptAnswer(st, 1, { ...base, contractVersion: 1 }, opts(12000)).code === "SAI_CONTRACT_VERSION", "v1 bi tu choi");
ok(consumePromptAnswer(st, 1, { ...base, skillSlot: 2 }, opts(12000)).code === "SKILL_SLOT_LECH", "slot lech");
ok(st.pendingPromptAnswers.length === 0, "chan truoc moi hieu ung");
// Dung nguoi + nonce + trong han -> tieu thu 1 lan; replay bi chan
const done = consumePromptAnswer(st, 1, base, opts(12000));
ok(done.ok && done.answer.choice === "accept" && st.pendingPromptAnswers.length === 1, "tieu thu 1 lan");
ok(consumePromptAnswer(st, 1, base, opts(12100)).code === "PROMPT_DA_TIEU_THU", "H5 replay bi chan");
ok(publicPromptFor(st, 1, 12100) === null, "da tra khong phat lai");

// Het han: tra loi tre bi chan + tieu thu expired; sweep khong lap lai
st = {}; issuePrompt(st, thaiPho, opts(0));
const tp = publicPromptFor(st, 2, 0);
const late = consumePromptAnswer(st, 2, { contractVersion: 2, promptId: tp.promptId, promptRevision: tp.promptRevision, skillCode: "THAI_PHO_TRIEU", nonce: tp.nonce, choice: "accept", cardIds: ["a"] }, opts(20001));
ok(late.code === "PROMPT_HET_HAN" && late.expired && late.defaultChoice === "skip", "H5 het han chan accept");
ok(expirePrompts(st, opts(30000)).length === 0, "expired khong quet lap");
ok(consumePromptAnswer(st, 2, { contractVersion: 2, promptId: tp.promptId, promptRevision: 1, skillCode: "THAI_PHO_TRIEU", nonce: tp.nonce, choice: "skip", reason: "timeout" }, opts(30001)).code === "PROMPT_DA_TIEU_THU", "replay sau het han");

// Thai Pho: la khong hop le/trung/thieu khong tieu thu; la dung qua
st = {}; issuePrompt(st, thaiPho, opts(0)); const tp2 = publicPromptFor(st, 2, 0);
const tpBase = { contractVersion: 2, promptId: tp2.promptId, promptRevision: tp2.promptRevision, skillCode: "THAI_PHO_TRIEU", nonce: tp2.nonce, choice: "accept" };
ok(consumePromptAnswer(st, 2, { ...tpBase, cardIds: ["z"] }, opts(100)).code === "LA_KHONG_HOP_LE", "la ngoai danh sach");
ok(consumePromptAnswer(st, 2, { ...tpBase, cardIds: ["a", "a"] }, opts(100)).code === "SO_LA_KHONG_HOP_LE", "thua so la");
ok(consumePromptAnswer(st, 2, tpBase, opts(100)).code === "THIEU_LA_DA_CHON", "thieu la");
ok(consumePromptAnswer(st, 2, { ...tpBase, cardIds: ["b"], targetSeat: 9 }, opts(100)).code === "TRUONG_THUA_targetSeat", "truong thua bi bao");
ok(consumePromptAnswer(st, 2, { ...tpBase, cardIds: ["b"] }, opts(200)).ok, "Thai Pho chon la dung");

// Dap Trieu: phia/muc tieu/la theo answerSpec; allowSkip=false thi skip bi chan khong tieu thu
st = {}; issuePrompt(st, { ...dapTrieu, allowSkip: false }, opts(0)); const dt = publicPromptFor(st, 3, 0);
const dtBase = { contractVersion: 2, promptId: dt.promptId, promptRevision: dt.promptRevision, skillCode: "DAP_TRIEU_NGUYEN", nonce: dt.nonce };
ok(consumePromptAnswer(st, 3, { ...dtBase, choice: "skip", reason: "declined" }, opts(100)).code === "KHONG_DUOC_BO_QUA", "cam bo qua thi chan skip");
ok(consumePromptAnswer(st, 3, { ...dtBase, choice: "accept", phiaChon: "dich", targetSeat: 9, cardIds: ["x"] }, opts(100)).code === "GIA_TRI_KHONG_HOP_LE_targetSeat", "muc tieu ngoai danh sach");
ok(consumePromptAnswer(st, 3, { ...dtBase, choice: "accept", phiaChon: "dich", targetSeat: 4, cardIds: ["x"] }, opts(200)).ok, "Dap Trieu du buoc");

// Hang doi: chi dau hang co nonce/han; prompt ke len dau moi tinh han
st = {}; issuePrompt(st, hoaLu, opts(0)); issuePrompt(st, thaiPho, opts(0));
ok(publicPromptFor(st, 1, 0).queueCount === 1, "queueCount=1");
const head1 = publicPromptFor(st, 1, 0);
ok(consumePromptAnswer(st, 1, { contractVersion: 2, promptId: head1.promptId, promptRevision: head1.promptRevision, skillCode: "HOA_LU_KE", nonce: head1.nonce, choice: "skip", reason: "declined" }, opts(19000)).ok, "dau hang bo qua");
const head2 = publicPromptFor(st, 2, 19000);
ok(head2.skillCode === "THAI_PHO_TRIEU" && head2.remainingMs === 20000 && head2.nonce !== head1.nonce, "ke len dau: han tinh tu luc len, nonce moi");

// Huy + sweep het han phia server (mat ket noi): skip/timeout dung 1 ban ghi
st = {}; const ic = issuePrompt(st, hoaLu, opts(0));
ok(cancelPrompt(st, ic.promptId, "mat dieu kien", opts(100)).ok, "huy prompt");
ok(consumePromptAnswer(st, 1, { contractVersion: 2, promptId: ic.promptId, promptRevision: 1, skillCode: "HOA_LU_KE", nonce: "x".repeat(20), choice: "accept" }, opts(200)).code === "PROMPT_DA_TIEU_THU", "replay sau huy");
st = {}; issuePrompt(st, hoaLu, opts(0));
const swept = expirePrompts(st, opts(20001));
ok(swept.length === 1 && swept[0].choice === "skip" && swept[0].reason === "timeout", "sweep het han -> skip/timeout");
ok(expirePrompts(st, opts(40000)).length === 0 && st.pendingPromptAnswers.length === 1, "sweep khong lap");

// Prompt200 tong quat: choice/steps/card nhieu la qua cung hop dong
st = {};
issuePrompt(st, { ownerSeat: 5, skillCode: "CT0010_MA_LA", heroId: 101, skillSlot: 2, promptKind: "card", allowSkip: true, ttlMs: 15000, minSelect: 2, maxSelect: 3, answerSpec: { allowedCardIds: ["a", "b", "c", "d"], minCards: 2, maxCards: 3 } }, opts(0));
const p200 = publicPromptFor(st, 5, 0);
ok(p200.minSelect === 2 && p200.maxSelect === 3, "prompt200 card min/max");
ok(consumePromptAnswer(st, 5, { contractVersion: 2, promptId: p200.promptId, promptRevision: p200.promptRevision, skillCode: "CT0010_MA_LA", skillSlot: 2, nonce: p200.nonce, choice: "accept", cardIds: ["a", "c"] }, opts(100)).ok, "prompt200 chon nhieu la");

_setPromptContractEnabledForTest(false);
ok(consumePromptAnswer({}, 1, base, opts(0)).code === "PROMPT_CONTRACT_TAT", "tat co: tra loi prompt bi chan, khong roi legacy");
console.log(`PASS ${n} assert prompt contract v2 (H5 nonce/han/dung nguoi/tieu thu 1 lan/replay)`);
