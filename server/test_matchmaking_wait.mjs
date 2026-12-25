import assert from "node:assert";
import { matchmakingWaitBudgetSec, matchmakingDeadlineMs, matchmakingWaitExpired, matchmakingRequiredHumans } from "./matchmaking_wait.js";

// 2v2 / brawl (cần 4): 1->8, 2->16, 3->24, 4 đủ phòng -> 0 vào ngay
assert.equal(matchmakingWaitBudgetSec(1, "2v2"), 8);
assert.equal(matchmakingWaitBudgetSec(2, "2v2"), 16);
assert.equal(matchmakingWaitBudgetSec(3, "2v2"), 24);
assert.equal(matchmakingWaitBudgetSec(4, "2v2"), 0);
assert.equal(matchmakingWaitBudgetSec(3, "brawl_weekly"), 24);
// Boss coop (cần 3)
assert.equal(matchmakingRequiredHumans("boss_coop"), 3);
assert.equal(matchmakingWaitBudgetSec(1, "boss_coop"), 8);
assert.equal(matchmakingWaitBudgetSec(2, "boss_coop"), 16);
assert.equal(matchmakingWaitBudgetSec(3, "boss_coop"), 0);
// Vương Triều 5: 4 người -> trần 32, 5 đủ -> vào ngay
assert.equal(matchmakingWaitBudgetSec(4, "dynasty_5"), 32);
assert.equal(matchmakingWaitBudgetSec(5, "dynasty_5"), 0);
// Vương Triều 8: 4+ người trần 32, 8 đủ -> vào ngay
assert.equal(matchmakingWaitBudgetSec(4, "dynasty_8"), 32);
assert.equal(matchmakingWaitBudgetSec(5, "dynasty_8"), 32);
assert.equal(matchmakingWaitBudgetSec(8, "dynasty_8"), 0);
// Deadline neo từ lúc bắt đầu tìm, thêm người chỉ dài ngân sách
assert.equal(matchmakingDeadlineMs(1000, 1, "2v2"), 9000);
assert.equal(matchmakingDeadlineMs(1000, 2, "2v2"), 17000);
assert.equal(matchmakingWaitExpired(1000, 1, "2v2", 8999), false);
assert.equal(matchmakingWaitExpired(1000, 1, "2v2", 9000), true);
assert.equal(matchmakingWaitExpired(1000, 2, "2v2", 9000), false);
console.log("test_matchmaking_wait PASS");
