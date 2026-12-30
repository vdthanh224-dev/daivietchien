// Test tich hop: gameEngine that (scratch-full) + promptContract v2.
// Chay tu scratch-full: node test_prompt_integration.mjs (ban sao o server/)
import assert from "node:assert/strict";
import { handleRespondAction, sanitizeGameStateForClient } from "./functions/game-engine/src/gameEngine.js";
import { _setPromptContractEnabledForTest, issuePrompt } from "./functions/game-engine/src/promptContract.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const mkState = () => ({
  status: "PLAYING", phase: "PLAY", turnSeat: 1, version: 1, roomId: "r1", modeId: "classic",
  waitingTargetSeat: 0, waitingReactionType: null, timerStartAt: Date.now(),
  players: [1, 2, 3, 4].map((seat) => ({ seat, hp: 100, maxHp: 100, hand: [], soldiers: 0, heroId: seat })),
  actionHistory: [], damageEvents: [], harvestPool: [], harvestDisplayPool: [],
});
const spec = { ownerSeat: 1, skillCode: "HOA_LU_KE", heroId: 31, skillSlot: 1, promptKind: "hoa_lu_ke", allowSkip: true, ttlMs: 20000, display: { skillName: "Hoa Lư Kế" }, answerSpec: {} };

// Co tat: tra loi prompt bi chan, KHONG roi duong legacy Ne/Cuu
_setPromptContractEnabledForTest(false);
let st = mkState();
let r = handleRespondAction(st, 1, true, null, null, null, null,
  { promptId: "p-x", contractVersion: 2, nonce: "x".repeat(20), choice: "accept", skillCode: "HOA_LU_KE", promptRevision: 1 });
ok(r.code === "PROMPT_CONTRACT_TAT", "co tat chan prompt, khong legacy");

// Bat co: phat -> sanitize chu co nonce, nguoi khac khong; tra dung 1 lan; replay chan
_setPromptContractEnabledForTest(true);
st = mkState();
ok(issuePrompt(st, spec).ok, "phat prompt trong state that");
const mine = sanitizeGameStateForClient(st, 1);
const theirs = sanitizeGameStateForClient(st, 2);
ok(mine.pendingPrompt?.nonce && mine.pendingPrompt.contractVersion === 2, "chu nhan nonce qua sanitize");
ok(theirs.pendingPrompt && !("nonce" in theirs.pendingPrompt) && !("display" in theirs.pendingPrompt), "nguoi khac khong nonce/display");
ok(!JSON.stringify(mine).includes("answerSpec") && !JSON.stringify(mine).includes("nonceHash"), "khong lo answerSpec/nonceHash");
const payload = { promptId: mine.pendingPrompt.promptId, nonce: mine.pendingPrompt.nonce, promptRevision: mine.pendingPrompt.promptRevision, contractVersion: 2, skillCode: "HOA_LU_KE", skillSlot: 1, heroId: 31, choice: "accept" };
ok(handleRespondAction(st, 2, true, null, null, null, null, payload).code === "SAI_NGUOI_TRA_LOI", "sai nguoi qua engine");
r = handleRespondAction(st, 1, true, null, null, null, null, payload);
ok(r.success && st.pendingPromptAnswers.length === 1, "engine tieu thu 1 lan");
ok(handleRespondAction(st, 1, true, null, null, null, null, payload).code === "PROMPT_DA_TIEU_THU", "replay qua engine bi chan");
ok(sanitizeGameStateForClient(st, 1).pendingPrompt === null, "da tra: khong phat lai (reconnect)");
_setPromptContractEnabledForTest(false);
console.log(`PASS ${n} assert tich hop gameEngine+promptContract v2`);
