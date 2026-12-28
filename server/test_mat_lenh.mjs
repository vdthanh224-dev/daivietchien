import assert from "node:assert/strict";
import {evaluateBounty,buildMatchRewards} from "./functions/game-engine/src/rewardRegistry.js";
assert.equal(evaluateBounty({id:"BOUNTY_MVP"},{isMvp:true},{}).progress,1);
assert.equal(evaluateBounty({id:"BOUNTY_SURVIVE_WIN"},{},{isAlive:true}).progress,1);
assert.equal(evaluateBounty({id:"BOUNTY_REBEL_KING"},{roleDamage:2},{}).completed,true);
const args={matchId:"m1",seat:1,modeId:"2v2",stats:{cardsPlayed:8,damageDealt:4,kills:1,turnsSurvived:5},bounty:{id:"BOUNTY_MVP"},isWinner:true,isAlive:true,isDisconnected:false,isMvp:true,finishedAt:1};
const a=buildMatchRewards(args),b=buildMatchRewards(args);
assert.deepEqual(a.lootDrops,b.lootDrops);assert.deepEqual(a.bountyResult.rewardItem,b.bountyResult.rewardItem);
assert.equal(a.bountyResult.rewardSilver,200);
console.log("PASS mat lenh progress/seeded loot/tier reward");
// MATLENH thang mau lon + phanh ngay (Ho Bo)
import {applyBountyDayCap, createBounty} from "./functions/game-engine/src/rewardRegistry.js";
assert.equal(evaluateBounty({id:"BOUNTY_DMG_4",bigStats:true},{damageDealt:279}).completed,false);
assert.equal(evaluateBounty({id:"BOUNTY_DMG_4",bigStats:true},{damageDealt:280}).completed,true);
assert.equal(evaluateBounty({id:"BOUNTY_HEAL_2",bigStats:true},{healingDone:139}).completed,false);
assert.equal(evaluateBounty({id:"BOUNTY_HEAL_2",bigStats:true},{healingDone:140}).completed,true);
assert.equal(evaluateBounty({id:"BOUNTY_REBEL_KING",bigStats:true},{roleDamage:140}).completed,true);
assert.equal(evaluateBounty({id:"BOUNTY_DMG_4"},{damageDealt:4}).completed,true); // thang nho giu nguyen
assert.equal(applyBountyDayCap({baseSilver:200,dayCount:0}).bountySilver,200);
assert.equal(applyBountyDayCap({baseSilver:200,dayCount:3}).bountySilver,100);
assert.equal(applyBountyDayCap({baseSilver:200,dayCount:6}).bountySilver,50);
assert.equal(applyBountyDayCap({baseSilver:400,dayCount:6,daySilver:550}).bountySilver,50);
assert.equal(applyBountyDayCap({baseSilver:200,baseItem:{itemId:"go_lim",count:2},dayItems:2}).bountyItem,null);
assert.equal(applyBountyDayCap({baseSilver:200,repeatFactor:0}).bountySilver,0);
console.log("PASS mat lenh mau lon 280/140 + phanh 600/2");
