import assert from "node:assert/strict";
import {initGame,getMatchResult} from "./functions/game-engine/src/gameEngine.js";
const st=initGame("vt",Array.from({length:8},(_,i)=>({seat:i+1,userId:"u"+i,heroId:"HERO_"+(i+1),isAI:true})),"dynasty_8");
st.status="FINISHED";st.result={matchId:"vt",winningSeats:[1,2],winningRole:"KING",winningTeamId:"",winnerLabel:"",finishedAt:Date.now()};
for(const p of st.players){const s=st.matchStatsBySeat[p.seat];s.cardsPlayed=5;s.damageDealt=4;s.turnsSurvived=10;}
st.matchStatsBySeat[2].turnsSurvived=2;st.matchStatsBySeat[2].damageDealt=8; // chết sớm đóng góp cao
const r1=getMatchResult(st,1),r2=getMatchResult(st,2);
console.log(r1.silver,r1.exp,r1.modeRewardFactor,r1.participationFactor,"|",r2.silver,r2.participationFactor);
assert.equal(r1.modeRewardFactor,2);assert(r1.silver>=280);assert(r2.participationFactor>0.6&&r2.participationFactor<1);assert(r2.silver<r1.silver&&r2.silver>150);
console.log("PASS vuong trieu factor/early death");
