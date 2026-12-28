// AFK draft khóa phạt bỏ (2026-12-28).
// Chạy: node server/test_afk_draft_khoa.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { presencePenalty } from "./presence_store.js";
import { applyAbandonPenalty, penaltyView } from "./abandon_store.js";

assert.equal(presencePenalty({ afkStreak: 2 }), true);
assert.equal(presencePenalty({ afkTakeoverEver: true, afkStreak: 0 }), true, "IM_BACK không xóa lịch sử");
const member = {};
const now = Date.parse("2026-12-28T10:00:00+07:00");
const view = applyAbandonPenalty(member, { receiptKey: "m1:1", modeId: "2v2", now });
assert.equal(view.locked, true);
assert.ok(view.remainingMs > 0 && view.until > now);
const dup = applyAbandonPenalty(member, { receiptKey: "m1:1", modeId: "2v2", now });
assert.equal(dup.abandonCount, view.abandonCount, "biên lai chống đếm đôi");
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(src, /presenceOk \|\| !result\.isWinner/, "AFK thua vẫn trừ hạng");
assert.match(src, /afkStreak\)\|\|0\) >= 2/, "IM_BACK giữ lịch sử AFK");
console.log("PASS afk draft khoa: khoa ngay, dem nguoc, AFK thua tru hang");
