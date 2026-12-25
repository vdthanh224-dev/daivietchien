import assert from "node:assert/strict";
import {fixture,user,finishArena} from "./test_campaign.mjs";
import {campaignAction,playerId} from "./campaign_store.js";
import {campaignAttributes,attrShardDrops,grantAttrShards,attrSkillCost,attrSkillRiceCost} from "./campaign_rules.js";

// Bảng rơi mảnh theo đóng góp
assert.deepEqual(attrShardDrops({won:true,defending:false,stats:{kills:1,damageDealt:5,scrollsPlayed:2}}),{force:2,intellect:1});
assert.deepEqual(attrShardDrops({won:true,defending:true,stats:{healingDone:3}}),{force:1,command:1,politics:1});
assert.deepEqual(attrShardDrops({won:false,defending:false,stats:{scrollsPlayed:1}}),{intellect:1});
assert.deepEqual(attrShardDrops({won:false,defending:true,stats:{}}),{force:1});
// Trần 12 mảnh/ngày
const capped={};let now=Date.parse("2026-12-25T10:00:00+07:00");
for(let i=0;i<6;i++)grantAttrShards(capped,{force:3},now);
assert.equal(capped.attrShards.force,12);
grantAttrShards(capped,{force:3},now+86400000);
assert.equal(capped.attrShards.force,15);
// Thuộc tính hiệu dụng cộng skill phụ, không cộng dồn khi đọc lại
assert.equal(campaignAttributes({attributes:{force:75},attrSkills:{force:3}}).force,78);

const f=fixture(),{db,rows}=f;
const run=(uid,input)=>campaignAction(db,user(uid),input,now,()=>.99);
const pid=await playerId("a"),person=()=>rows.get("guilds/"+pid);
await run("a",{action:"campaign_join",side:"trinh"});
person().foodKg=100000;
const target=(await run("a",{action:"campaign_view"})).provinces["Đông Kinh"].neighbors[0];
rows.get("guilds/campaign_world").owners[target]="nguyen";
let r=await run("a",{action:"campaign_move",target});now=r.player.travel.arriveAt;
await run("a",{action:"campaign_view"});
await run("a",{action:"campaign_begin",heroId:47});
finishArena(rows,target,1);
r=await run("a",{action:"campaign_view"});
assert.ok(person().attrShards.force>=2,"thắng trận phải rơi mảnh Võ");
assert.ok(person().lastAttrShards.shards.force>=2);
assert.equal(r.player.attrShards.force,person().attrShards.force);
// Chưa đủ mảnh thì không nâng được; đủ thì trừ mảnh, tăng cấp, thuộc tính +1
await assert.rejects(run("a",{action:"campaign_attr_upgrade",attr:"force"}),/Chưa đủ mảnh/);
person().attrShards.force=attrSkillCost(0);
const foodBefore=person().foodKg;
r=await run("a",{action:"campaign_attr_upgrade",attr:"force"});
assert.equal(r.player.attrSkills.force,1);
assert.equal(r.player.attrShards.force,0);
assert.equal(r.player.attributes.force,76);
assert.equal(person().foodKg,foodBefore-attrSkillRiceCost(0));
// Cấp vô hạn: cấp cao vẫn nâng tiếp được nếu đủ mảnh và lúa
person().attrSkills.force=40;person().attrShards.force=attrSkillCost(40);person().foodKg=attrSkillRiceCost(40);
r=await run("a",{action:"campaign_attr_upgrade",attr:"force"});
assert.equal(r.player.attrSkills.force,41);
assert.equal(r.player.attributes.force,116);
await assert.rejects(run("a",{action:"campaign_attr_upgrade",attr:"force"}),/Chưa đủ mảnh|Chưa đủ lúa/);
assert.equal(r.player.baseAttributes.force,75);
// Đổi 3 mảnh lấy 1 mảnh khác
person().attrShards.intellect=3;
r=await run("a",{action:"campaign_attr_convert",from:"intellect",to:"command"});
assert.equal(r.player.attrShards.intellect,0);
assert.equal(r.player.attrShards.command,1);
await assert.rejects(run("a",{action:"campaign_attr_convert",from:"command",to:"command"}));
await assert.rejects(run("a",{action:"campaign_attr_upgrade",attr:"charm"}));
console.log("campaign attr shards: PASS");
