import assert from 'node:assert';
import { initGame, handleEndTurn, drawCards, healCapRemaining } from './functions/game-engine/src/gameEngine.js';
const mk=(ids=[101,102,103,104])=>initGame('t'+Math.random(),ids.map((n,i)=>({seat:i+1,heroId:`HERO_${n}`,userId:'u'+i,isAI:true})),'2v2',{firstTeamId:'dragon'});
// trần hồi 70/vòng: Dưa Hấu/Đảo Hoang/Tranh Hôn dùng hbHealRaw; kiểm helper + reset vòng
let s=mk(); let p=s.players[0]; p.hp=p.maxHp-200; s.roundNumber=1;
assert.equal(healCapRemaining(s,p),70); p.healedThisRound=50; assert.equal(healCapRemaining(s,p),20);
s.roundNumber=2; assert.equal(healCapRemaining(s,p),70,'vòng mới reset trần');
// van cuối vòng 13: ghế4 kết lượt -> vòng14, mọi người -20 xuyên giáp
s=mk(); s.roundNumber=13; s.turnSeat=4; s.phase='PLAY';
for(const x of s.players){x.hp=x.maxHp;x.hand=[];x.soldiersRemaining=0;x.soldiersTemp=0;}
const before=s.players.map(x=>x.hp);
handleEndTurn(s,4);
assert.equal(s.roundNumber,14);
s.players.forEach((x,i)=>assert.equal(before[i]-x.hp,20,'van 20 ghế '+(i+1)));
// vòng 14 -> van 30
s.turnSeat=4;s.phase='PLAY';for(const x of s.players){x.hand=[];x.soldiersRemaining=0;x.soldiersTemp=0;}
const b2=s.players.map(x=>x.hp); handleEndTurn(s,4);
s.players.forEach((x,i)=>assert.equal(b2[i]-x.hp,30,'van 30 ghế '+(i+1)));
// xáo lần 2 mở van sớm
s=mk(); s._deck=[]; s._discard=[{id:'x1',name:'Trảm'}]; drawCards(s,1,1);
assert.equal(s.reshuffleCount,1); assert.ok(!s.vanStartRound);
s._deck=[]; s._discard=[{id:'x2',name:'Trảm'}]; drawCards(s,1,1);
assert.equal(s.reshuffleCount,2); assert.equal(s.vanStartRound,(s.roundNumber||1)+1,'xáo 2 mở van từ vòng kế');
// chuẩn bị trước phán xét: mark Bách Việt hết hạn đầu lượt chủ dù có phán xét chờ
s=mk([101,102,103,104]); const llq=s.players[0];
for(const x of s.players){x.hb={...(x.hb||{}),bachVietFrom:1};}
llq.judgements=[{id:'j1',name:'Trầm Ảo Sa Bẫy',subType:'ACEDIA',suit:'HEART',rank:7,category:2}];
s.turnSeat=4;s.phase='PLAY';for(const x of s.players){x.hand=[];x.soldiersRemaining=0;x.soldiersTemp=0;}
handleEndTurn(s,4);
assert.ok(s.players.every(x=>!x.hb?.bachVietFrom),'chuẩn bị xóa mark trước phán xét');
console.log('test_luat_v2_sua_lech PASS');
