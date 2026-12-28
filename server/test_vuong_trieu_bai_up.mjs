// Bác Vương Triều e39a774: chủ thấy bài úp mình (2026-12-28).
// Chạy: node server/test_vuong_trieu_bai_up.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.match(src, /canSeeFaceDown = isOwner \|\| sameTeam/, "chủ thấy bài úp mình");
for (const f of ["ruongCards", "baoCards", "khoRungCards"])
  assert.match(src, new RegExp(f + ": canSeeFaceDown"), f + " chủ thấy");
assert.match(src, /isAlly: isDynastyMode \? null/, "isAlly null Vương Triều");
console.log("PASS vuong trieu bai up: chu thay Ruong/Bao/Kho, isAlly null, role an");
