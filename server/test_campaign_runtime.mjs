import assert from "node:assert/strict";
import { createCampaignRuntime } from "./campaign_runtime.js";
import { initGame, hydrateGameState, tickGameState, handleEndTurn } from "./functions/game-engine/src/gameEngine.js";
import { createCard } from "./functions/game-engine/src/deck.js";

const json = value => JSON.parse(JSON.stringify(value));
let now = 1000000, reads = 0, writes = 0, transactions = 0, failWrite = false;
const realNow = Date.now;
Date.now = () => now;
const rows = new Map(), errors = [];
const db = { transaction: async work => {
  transactions++;
  const staged = new Map([...rows].map(([k,v]) => [k,json(v)]));
  const reply = await work({ get: async(c,id) => { reads++; return json(staged.get(c+"/"+id) || null); },
    put: async(c,id,v) => { if (failWrite) throw Error("write unavailable"); writes++; staged.set(c+"/"+id,json(v)); } });
  rows.clear(); for (const [k,v] of staged) rows.set(k,v);
  return reply;
} };
try {
  let runtime = createCampaignRuntime(db, {clock:()=>now,onError:(...message)=>errors.push(message)});
  const user = {$id:"runtime-test",name:"Test"}, run = input => runtime.action(user,input);
  let reply = await run({action:"campaign_join",side:"trinh"});
  const target = reply.provinces["Hà Nội"].neighbors.find(n=>!reply.provinces[n].owner);
  reply = await run({action:"campaign_move",target}); now = reply.player.travel.arriveAt;
  await run({action:"campaign_view"});
  reply = await run({action:"campaign_begin",heroId:1});
  const playerKey = [...rows.keys()].find(k=>rows.get(k).battle);
  const record = rows.get(playerKey);
  record.battle.state.players[0].hand = [];
  record.battle.state.players[1].hand = [createCard("soldier-armor","Giáp Đồng Sơn Vi","Spade",1,1,8,""),createCard("soldier-slash","Trảm","Heart",2,0,0,"")];
  // Load the actual JSON shape that previously changed Set into {}.
  record.battle.state.players[1].turnPlayedColors = {};
  runtime = createCampaignRuntime(db,{clock:()=>now,onError:(...m)=>errors.push(m)});
  const received = [], listener = reply => received.push(reply);
  await runtime.subscribe(user,listener);
  const connectedReads=reads, connectedWrites=writes, connectedTx=transactions;
  reply = await run({action:"campaign_act",battleAction:"END_TURN",expectedVersion:received.at(-1).battleState.version});
  assert.equal(reply.battleState.turnSeat,2);
  assert.equal(reads,connectedReads); assert.equal(writes,connectedWrites);
  const v=reply.battleState.version;
  for(let i=0;i<15;i++){now+=250;await runtime.tick();}
  assert(received.at(-1).battleState.version>v,"Soldier never played its first card");
  for(let i=0;i<15;i++){now+=250;await runtime.tick();}
  assert(received.at(-1).battleState.version>v+1,"Soldier repeated its first card after JSON load");
  assert.equal(reads,connectedReads); assert.equal(writes,connectedWrites); assert.equal(transactions,connectedTx);
  assert.equal(received.at(-1).provinces,undefined,"Live updates retransmit the 63-province map");
  const idleVersion=received.at(-1).battleState.version;
  for(let i=0;i<80;i++){now+=250;await runtime.tick();}
  assert(received.at(-1).battleState.version>=idleVersion);
  assert.equal(transactions,connectedTx,"250 ms ticks must not query Appwrite");
  await runtime.unsubscribe(user.$id,listener);
  assert.equal(transactions,connectedTx+1,"Disconnect needs one durable checkpoint");
  const persistedVersion=rows.get(playerKey).battle.state.version;
  const txAfterDisconnect=transactions;
  for(let i=0;i<200;i++){now+=250;await runtime.tick();}
  assert.equal(transactions,txAfterDisconnect,"Disconnected battles must stay idle");
  runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...m)=>errors.push(m)});
  await runtime.subscribe(user,listener);
  assert.equal(received.at(-1).battleState.version,persistedVersion,"Restart lost the saved soldier");
  assert.equal(received.at(-1).player.battle.soldierNumber,1);
  assert.equal(Math.max(received.at(-1).battleState.turnTimer,received.at(-1).battleState.waitingTimer),40);
  const restartTx=transactions;
  for(let i=0;i<4;i++){now+=250;await runtime.tick();}
  assert.equal(transactions,restartTx,"Reconnecting must not start one DB transaction per second");
  // A failed disconnect write must leave the board available for a retry.
  failWrite=true;
  await assert.rejects(runtime.unsubscribe(user.$id,listener),/write unavailable/);
  failWrite=false; now+=5001; await runtime.tick();
  assert(rows.get(playerKey).battle);
  assert.equal(errors.length,0);

  // Exercise JSON persistence between every AI step, independent of RAM cache.
  let state=initGame("json-regression",[{seat:1,userId:"human",heroId:"HERO_1",isAI:false},{seat:2,userId:"bot",heroId:"SOLDIER",isAI:true,hp:3,maxHp:3}],"campaign_1v1");
  state.players[0].hand=[];handleEndTurn(state,1);
  const initialVersion=state.version;
  for(let i=0;i<20 && state.status==="PLAYING";i++){
    now+=3000;state=hydrateGameState(json(state));tickGameState(state,[1]);
  }
  assert(state.version>initialVersion);
  assert(Array.isArray(state.players[1].turnPlayedColors));

  // Idle connected human: 240 clock ticks (one minute), one checkpoint only.
  const idleRecord=rows.get(playerKey);
  Object.assign(idleRecord.battle.state,{phase:"PLAY",turnSeat:1,waitingTargetSeat:0,status:"PLAYING",turnStart:null,activeCard:null});
  idleRecord.battle.state.players[0].hand=[];
  idleRecord.battle.state.players[1].hand=[];
  runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...m)=>errors.push(m)});
  await runtime.subscribe(user,listener);
  const minuteTx=transactions;
  // A second subscribed tab shares the same match, without extra DB reads.
  const secondListener=()=>{};
  await runtime.subscribe(user,secondListener);
  assert.equal(transactions,minuteTx);
  for(let i=0;i<250;i++){
    now+=250;
    if(i===120) await run({action:"campaign_act",battleAction:"TOGGLE_SKILL",skillId:"Chế Nỏ",expectedVersion:received.at(-1).battleState.version});
    await runtime.tick();
  }
  assert.equal(transactions,minuteTx+1,"One minute should persist once, not per poll or action");
  assert.equal(errors.length,0);
  await runtime.unsubscribe(user.$id,secondListener);
  assert.equal(transactions,minuteTx+1,"Closing the second tab must not pause the active one");
  await runtime.unsubscribe(user.$id,listener);

  // A finished soldier settles exactly once, even if multiple views arrive.
  const finalRecord=rows.get(playerKey);
  finalRecord.battle.state.players[1].hp=0;
  finalRecord.battle.state.players[1].isAlive=false;
  runtime=createCampaignRuntime(db,{clock:()=>now,onError:(...m)=>errors.push(m)});
  await runtime.subscribe(user,listener);
  failWrite=true;
  now+=250;await runtime.tick();
  assert.equal(received.at(-1).completedBattle,null,"Result appeared before durable settlement");
  assert.equal(rows.get("guilds/campaign_world").garrisons[target].soldiers.length,30);
  await assert.rejects(run({action:"campaign_act",battleAction:"END_TURN",expectedVersion:received.at(-1).battleState.version}),/đã kết thúc/);
  const failedTx=transactions;
  now+=1000;await runtime.tick();
  assert.equal(transactions,failedTx,"Failed settlement retried before the backoff");
  failWrite=false; now+=4001;await runtime.tick();
  assert.equal(received.at(-1).completedBattle,null);
  assert.equal(received.at(-1).battleState.status,"PLAYING");
  assert.equal(received.at(-1).player.battle.soldierNumber,2);
  assert.equal(received.at(-1).battleState.players[0].handCount,3);
  const settledTx=transactions;
  now+=250;await runtime.tick();
  assert.equal(transactions,settledTx,"Chained opponent must continue in RAM");
  assert.equal(received.at(-1).remaining,29);
  await run({action:"campaign_view"});
  await runtime.flush();
  assert.equal(rows.get("guilds/campaign_world").garrisons[target].soldiers.length,29);
  assert.equal(errors.length,1,"Unexpected runtime error besides the simulated failed settlement");
  console.log("PASS campaign AI after real JSON, RAM-only actions/ticks, no full map broadcasts, disconnect, restart and failed-save retry");
} finally { Date.now=realNow; }
