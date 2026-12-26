import assert from "node:assert/strict";
import { skillBand, roomsCompatible, balanceTeams4, noteActivePlayer, activePlayers7d, noteVerifiedRank, rankOf, _resetEmaForTest } from "./matchmaking_skill.js";
import { matchmakingWaitBudgetSec } from "./matchmaking_wait.js";
// Ít người: nới hết, không thắt -> không toàn đấu máy
assert.equal(skillBand({active7d:10,queueHumans:8,required:4,waitedSec:0}), Infinity);
assert.equal(skillBand({active7d:1000,queueHumans:3,required:4,waitedSec:0}), Infinity);
_resetEmaForTest();
// Vừa/đông: band hẹp dần, nới theo chờ, hết 32s mở hết
assert.ok(Math.abs(skillBand({active7d:50,queueHumans:8,required:4,waitedSec:0}) - 600) < 1);
assert.ok(skillBand({active7d:100,queueHumans:8,required:4,waitedSec:0}) < 600);
_resetEmaForTest(); assert.equal(skillBand({active7d:1000,queueHumans:8,required:4,waitedSec:0}), 200);
assert.ok(skillBand({active7d:1000,queueHumans:8,required:4,waitedSec:16}) > 200);
assert.equal(skillBand({active7d:1000,queueHumans:8,required:4,waitedSec:32}), Infinity);
assert.equal(roomsCompatible([100],[900],200), false);
assert.equal(roomsCompatible([100],[250],200), true);
assert.equal(roomsCompatible([null],[900],200), true); // chưa xác thực không chặn
// Giả rank client không có đường vào: rankOf chỉ từ noteVerifiedRank server
assert.equal(rankOf("fake-client-rank-99999"), null);
noteVerifiedRank("acc1", 350); assert.equal(rankOf("acc1"), 350);
// Active 7 ngày prune
const now = Date.now(); noteActivePlayer("a1", now); noteActivePlayer("old", now - 8*86400000);
assert.equal(activePlayers7d(now), 1);
// Chia đội cân: mạnh nhất + yếu nhất cùng đội Rồng (ghế1,4)
const seats = balanceTeams4([{userId:"a",rank:900},{userId:"b",rank:800},{userId:"c",rank:200},{userId:"d",rank:100}]);
assert.deepEqual(seats.map(p=>p.userId), ["a","d","b","c"]);
// Chờ trần 32, đủ người vào ngay
assert.equal(matchmakingWaitBudgetSec(1,"2v2"), 8);
assert.equal(matchmakingWaitBudgetSec(3,"2v2"), 24);
assert.equal(matchmakingWaitBudgetSec(4,"2v2"), 0);
assert.equal(matchmakingWaitBudgetSec(9,"dynasty_8"), 0);
console.log("PASS matchmaking-skill");
