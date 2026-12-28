// Bác tướng bể 0eb081e: ghế kế Vương Triều (2026-12-28).
// Chạy: node server/test_tuong_be_ghe_ke.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /ghế kế Vương Triều có bể ngay/, "ghế kế sinh bể");
assert.match(srv, /verifiedAdmin = accountIsAdmin\(account\)/, "admin email full 100");
assert.match(srv, /freeWeeklyHeroIds:freeWeeklyHeroIds\(\)/, "catalog trả free tuần");
const camp = readFileSync(new URL("./campaign_store.js", import.meta.url), "utf8");
assert.match(camp, /Chưa sở hữu tướng này/, "campaign kiểm owned+free");
console.log("PASS tuong be ghe ke: Vuong Trieu co be, admin email 100, campaign owned+free, catalog free");
