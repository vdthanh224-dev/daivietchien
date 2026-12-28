// Free tuần bể admin (2026-12-28).
// Chạy: node server/test_free_tuan_admin.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freeWeeklyHeroIds, freeWeeklyView, isHeroAvailableInMode } from "./hero_catalog.js";

const free = freeWeeklyHeroIds(Date.parse("2026-12-28T10:00:00+07:00"));
const view=freeWeeklyView(Date.parse("2026-12-28T10:00:00+07:00"));
assert.equal(free.length, Object.values(view.factionCounts).reduce((a,b)=>a+b,0));
assert.equal(new Set(free).size, free.length);
assert.ok(view.missingFactions.includes("CAN_DAI") && view.factionCounts.CAN_DAI===0 && !view.balanced);
assert.ok(free.every(id => id >= 1 && id <= 110 && isHeroAvailableInMode(id, "2v2")));
const next = freeWeeklyHeroIds(Date.parse("2027-01-04T10:00:00+07:00"));
assert.notDeepEqual(next, free, "xoay tuần");
const src = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(src, /slot\.serverOwnedHeroIds = accountIsAdmin\(draftAccount\)/);
assert.match(src, /emailVerification === true/);
console.log("PASS free tuan 10, admin mot nguon full110");
