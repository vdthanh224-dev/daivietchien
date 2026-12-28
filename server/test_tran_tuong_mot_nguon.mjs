// Trần tướng một nguồn MAX_HERO_ID (2026-12-28).
// Chạy: node server/test_tran_tuong_mot_nguon.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
for (const f of ["./account_level_store.js","./gacha_store.js","./campaign_store.js"]) {
  const src = readFileSync(new URL(f, import.meta.url), "utf8");
  assert.match(src, /MAX_HERO_ID/); assert.ok(!/heroId>100|x<=110/.test(src), f);
}
console.log("PASS tran tuong mot nguon MAX_HERO_ID");
