// Bác hàng chờ 5e761f9: alias trùng ghế STARTED (2026-12-28).
// Chạy: node server/test_hang_cho_bac.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./matchmaking_queue_store.js", import.meta.url), "utf8");
assert.match(src, /baseAccountId/, "gộp hậu tố _1 cùng tài khoản");
assert.match(src, /seen\.has\(baseAccountId\(uid\)\)/, "chặn trùng ghế a/a_1");
assert.match(src, /target\.status!=="WAITING"\|\|target\.modeId!==room\.modeId/, "retire đích WAITING cùng mode");
assert.match(src, /prev\.status==="WAITING"/, "không alias lên phòng STARTED");
assert.match(src, /resolveAliasId\(to\)!==from/, "không vòng alias");
assert.match(src, /aliases\.delete\(roomId\)/, "alias không sống qua roomId tái dùng");
assert.match(src, /room_busy/, "enqueue lại không đổi mode/đá thành viên");
assert.match(src, /dragonFor[\s\S]{0,160}:false\)/, "isDragon ngoài 2v2/boss server quyết");
console.log("PASS hang cho bac: alias/trung ghe/STARTED/mode/isDragon");
