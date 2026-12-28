// Lính thật trừ trước lính tạm; hiện lính còn + bộ4 trong/ngoài trận.
import assert from "node:assert";
import { initGame, deployThongSoaiSoldiers, soldiersTotalOf,
  hydrateGameState, sanitizeGameStateForClient }
  from "./functions/game-engine/src/gameEngine.js";
import { heroAvailabilityView, heroSkillTabsView } from "./hero_catalog.js";
let passed=0; const ok=(n,f)=>{f();passed++;console.log("PASS",n);};

ok("ra trận trừ lính thật trước, hết thật mới trừ tạm",()=>{
  const p={soldiersRemaining:30,soldiersTemp:20}; // tổng 50 ra 5
  assert.equal(deployThongSoaiSoldiers(p),5);
  assert.equal(p.soldiersRemaining,25); assert.equal(p.soldiersTemp,20);
  const q={soldiersRemaining:3,soldiersTemp:20}; // tổng 23 ra 5: 3 thật + 2 tạm
  assert.equal(deployThongSoaiSoldiers(q),5);
  assert.equal(q.soldiersRemaining,0); assert.equal(q.soldiersTemp,18);
  const r={soldiersRemaining:0,soldiersTemp:4};
  assert.equal(deployThongSoaiSoldiers(r),4); assert.equal(soldiersTotalOf(r),0);
});

ok("hydrate giữ kho thật/tạm",()=>{
  const s=initGame("linh-that",["HERO_10","HERO_2","HERO_9","HERO_1"]
    .map((heroId,i)=>({seat:i+1,heroId,isAI:true})),"2v2");
  s.players[0].soldiersRemaining=17; s.players[0].soldiersTemp=5;
  const h=hydrateGameState(JSON.parse(JSON.stringify(s)));
  assert.equal(h.players[0].soldiersRemaining,17);
  assert.equal(h.players[0].soldiersTemp,5);
});

ok("trong trận hiện lính còn (tổng/thật/tạm) + bộ4",()=>{
  const s=initGame("linh-that2",["HERO_10","HERO_2","HERO_9","HERO_1"]
    .map((heroId,i)=>({seat:i+1,heroId,isAI:true})),"2v2");
  s.players[0].soldiersRemaining=17; s.players[0].soldiersTemp=5;
  const v=sanitizeGameStateForClient(s,1).players[0];
  assert.equal(v.soldiers,22); assert.equal(v.soldiersRemaining,22);
  assert.equal(v.soldiersReal,17); assert.equal(v.soldiersTemp,5);
  for(const k of ["voLuc","triLuc","chinhTri","thongSoai"]) assert.ok(v[k]>0,k);
});

ok("ngoài trận catalog hiện bộ4",()=>{
  const a=heroAvailabilityView().find(x=>x.heroId===10);
  for(const k of ["voLuc","triLuc","chinhTri","thongSoai"]) assert.ok(a[k]>0,k);
  assert.equal(a.stats.vo,a.voLuc); assert.equal(a.stats.thong,a.thongSoai);
  const t=heroSkillTabsView().find(x=>x.heroId===10);
  for(const k of ["voLuc","triLuc","chinhTri","thongSoai"]) assert.ok(t[k]>0,k);
});
console.log(`\n${passed} tests PASS`);
