import assert from "node:assert/strict";
import {initGame,tickGameState} from "./functions/game-engine/src/gameEngine.js";
import {GUILD_ECONOMY,guildBossAttemptInfo,guildBossSettle} from "./guild_store.js";
assert.deepEqual(GUILD_ECONOMY.bossTiers.map(t=>t.hp),[126,273,546,1092,2184]);
assert(6*3*7>=126 && 5*3*7<126);
const st=initGame("guild-solo",[1,2].map(seat=>({seat,userId:seat===1?"human":"bot"+seat,heroId:"HERO_"+seat,isAI:seat!==1})),"guild_boss_solo",{bossId:"TO_DINH"});
assert.equal(st.modeId,"guild_boss_solo"); assert.equal(st.players[1].isAI,true); assert.match(st.players[1].heroId,/BOSS_/);
let now=Date.now(); st.players[0].isAiTakeover=true;
for(let i=0;i<8000&&st.status!=="FINISHED";i++){now+=3000;st.timerStartAt=now-2600;Date.now=()=>now;tickGameState(st,[])}
assert.equal(st.status,"FINISHED");
const rows={guild_members:{u1:{name:"A",guild:"g_ABC",contrib:{},daily:null,weekly:null,receipts:{}},u2:{name:"B",guild:"g_ABC",contrib:{},daily:null,weekly:null,receipts:{}}},guilds:{g_ABC:{name:"G",tag:"ABC",leader:"u1",deputies:[],level:1,fund:500,members:["u1","u2"],boss:{instanceId:"b1",tier:1,hp:126,maxHp:126,state:"alive",damageBy:{},attempts:{a1:{uid:"u1",settled:false,damage:0},a2:{uid:"u2",settled:false,damage:0}}},log:[],migratedV2:true}}};
const db={get:async(c,id)=>rows[c][id]||null,put:async(c,id,v)=>{rows[c][id]=v},transaction:async fn=>fn(db)};
assert.equal((await guildBossAttemptInfo(db,{uid:"u1",attemptId:"a1"})).tier,1);
const r1=await guildBossSettle(db,{uid:"u1",attemptId:"a1",damage:6,matchId:"m1"});
assert.equal(r1.damage,6); assert.equal(r1.contribGain,18); assert.equal(rows.guilds.g_ABC.boss.hp,120);
const rp=await guildBossSettle(db,{uid:"u2",attemptId:"a2",damage:7,matchId:"m2"}); assert.equal(rp.damage,7); assert.equal(rows.guilds.g_ABC.boss.hp,113);
const r2=await guildBossSettle(db,{uid:"u1",attemptId:"a1",damage:99,matchId:"m1"});
assert.equal(r2.duplicate,true); assert.equal(rows.guilds.g_ABC.boss.hp,113);
console.log("PASS guild boss solo calibration/settle/idempotent");
