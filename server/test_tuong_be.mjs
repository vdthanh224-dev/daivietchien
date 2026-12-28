// Tướng bể/campaign/chọn tướng (2026-12-28).
// Chạy: node server/test_tuong_be.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freeWeeklyHeroIds, isHeroAvailableInMode } from "./hero_catalog.js";

const monday = Date.UTC(2026, 11, 28, 3, 0, 0); // thứ Hai VN
const free = freeWeeklyHeroIds(monday);
assert.equal(free.length, 10);
assert.equal(new Set(free).size, 10);
assert.ok(free.every(id => id >= 1 && id <= 50 && isHeroAvailableInMode(id, "2v2")));
assert.deepEqual(freeWeeklyHeroIds(monday + 2 * 86400000), free, "cùng tuần không đổi");
assert.notDeepEqual(freeWeeklyHeroIds(monday + 7 * 86400000), free, "tuần sau xoay");

const campaign = readFileSync(new URL("./campaign_store.js", import.meta.url), "utf8");
assert.match(campaign, /heroId>100/);
assert.doesNotMatch(campaign, /heroId>50/);
const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(server, /slot\.candidateHeroIds = pool100HeroIds\(\)\.filter/, "admin chỉ danh sách 100 mới");
assert.match(server, /Payload availableHeroIds không ghi đè sổ server/);
assert.doesNotMatch(server, /candidateHeroIds\.length > 0\) continue/, "không giữ bể cũ");
assert.match(server, /generate2v2RoundPools\(room\.draft, room\.draft\.round \|\| 1\);\n          slot\.isAI = false;/, "JOIN_DRAFT luôn sinh bể");
console.log("PASS tuong be: campaign 1-100, free tuan 10, admin pool100, be sinh lai");
