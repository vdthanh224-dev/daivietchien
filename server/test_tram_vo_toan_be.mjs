// Trảm Võ 4 chỉ số toàn bể (2026-12-28).
// Chạy: node server/test_tram_vo_toan_be.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HERO_STATS_100 } from "./hero_stats_100.js";
import { createDeck144 } from "./functions/game-engine/src/deck.js";

assert.equal(HERO_STATS_100.length, 110, "stats 100 cũ + 10 Hồng Bàng");
for (const st of HERO_STATS_100) {
  assert.ok(st.hp >= 360 && st.vo > 0 && st.tri > 0 && st.chinh > 0 && st.thong > 0, st.name);
}
assert.equal(createDeck144().length, 144);
const engine = readFileSync(new URL("./functions/game-engine/src/gameEngine.js", import.meta.url), "utf8");
assert.match(engine, /isDirectSlashDamage \? 10 : 1/, "sàn Trảm 10");
assert.doesNotMatch(engine, /isDirectSlashDamage \? 30/, "không sàn 30");
assert.match(engine, /2\.5 \* \(Number\(atk0\?\.voLuc\)/, "Trảm 2,5xVõ V2");
console.log("PASS tram vo: stats100, bo144, san10, Tram=2.5Vo");
