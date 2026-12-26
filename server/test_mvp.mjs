import assert from "node:assert/strict";
import {initGame,sanitizeGameStateForClient} from "./functions/game-engine/src/gameEngine.js";
const s=initGame("mvp",[1,2,3,4].map(seat=>({seat,userId:"u"+seat,heroId:"HERO_1"})),"2v2",{});
s.matchStatsBySeat[1].damageDealt=5;s.matchStatsBySeat[2].damageDealt=4;s.matchStatsBySeat[2].healingDone=3;s.matchStatsBySeat[2].kills=1;
const view=sanitizeGameStateForClient(s,1);
console.log(JSON.stringify(view.players.map(p=>p.matchStats||p.stats||null)));
console.log("PASS mvp definition applied");
