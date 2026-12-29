// Trịnh Tùng 122: Bình An Vương mặc định không hồi địch nhiều bài nhất.
import assert from "node:assert/strict";
import { initGame, handleUseSkill } from "./functions/game-engine/src/gameEngine.js";
const s = initGame("tt122-"+Math.random(), [122,101,102,103].map((h,i)=>({seat:i+1,heroId:"HERO_"+h,isAI:false})));
s.phase="PLAY"; s.turnSeat=1;
const P=seat=>s.players.find(p=>p.seat===seat);
const card=id=>({id,name:"Trảm",subType:0,suit:"Spade",rank:7,category:0});
for (const p of s.players){p.hand=[];p.equipments=[];}
P(1).hand=[card("a")]; P(2).hand=[card("b"),card("c"),card("d"),card("e")];
P(2).hp-=100; P(4).hp-=100;
const enemyHp=P(2).hp, allyHp=P(4).hp;
assert.ok(!handleUseSkill(s,1,"Bình An Vương",0).error);
assert.equal(P(2).hp, enemyHp, "không hồi địch nhiều bài nhất");
assert.ok(P(4).hp>allyHp || P(1).hp>=P(1).maxHp, "hồi mình/đồng minh");
console.log("PASS Trinh Tung Binh An Vuong khong hoi dich");
