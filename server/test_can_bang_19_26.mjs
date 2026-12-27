import assert from 'assert/strict';
import { initGame, applyDamageToPlayer, handleRespondAction, handleEndTurn, handlePlayCard, handleUseSkill } from './functions/game-engine/src/gameEngine.js';
import { CARD_SUBTYPES, CARD_CATEGORIES } from './functions/game-engine/src/deck.js';
import { SKILLS } from './functions/game-engine/src/heroes.js';
const card=(id,name,subType=CARD_SUBTYPES.ATTACK_NORMAL,category=CARD_CATEGORIES.BASIC,suit='Spade',rank=7)=>({id,name,subType,category,suit,rank});
function fresh(heroes=[20,22,24,19]){
 const st=initGame('test_can_bang_19_26',heroes.map((h,i)=>({seat:i+1,userId:'u'+i,heroId:h,generalId:'HERO_'+h})),'2v2');
 for(const p of st.players){p.hand=[];p.equipments=[];p.judgements=[];p.anTichCards=[];p.hp=p.maxHp;p.usedSkills={};}
 st.status='PLAYING';st.phase='PLAY';st.turnSeat=1;return st;
}
// mô tả
assert.match(SKILLS.DUONG_BINH.description,/rút 1 lá/);
assert.match(SKILLS.NGHIA_TU.description,/1 lần mỗi vòng/);
assert.match(SKILLS.COC_NGAM.description,/gây sát thương, bạn rút 1 lá/);
assert.match(SKILLS.THIEN_CAM.description,/từ 2 trở xuống/);
assert.match(SKILLS.AN_TICH.description,/sau đó rút 2 lá/);
// Dưỡng Binh rút 1 + Nghĩa Tử 1/vòng
{
 const st=fresh();const ddn=st.players[0];
 st.turnSeat=2;assert.equal(handleEndTurn(st,2).success,true);assert.equal(ddn.hand.length,1,'Dưỡng Binh rút 1');
 st.phase='PLAY';st.turnSeat=2;ddn.hand=[card('cost','Trảm')];
 applyDamageToPlayer(st,3,1,'Trảm','NORMAL',true,{attackerSeat:2});
 assert.equal(st.phase,'AWAIT_NGHIA_TU');
 assert.equal(handleRespondAction(st,1,true,'cost').success,true);
 assert.equal(ddn.usedSkills.NghiaTuRound,true);
 const hp3=st.players[2].hp;
 applyDamageToPlayer(st,3,1,'Trảm','NORMAL',true,{attackerSeat:2});
 assert.notEqual(st.phase,'AWAIT_NGHIA_TU','Nghĩa Tử không hỏi lần 2 trong vòng');
 assert.equal(st.players[2].hp,hp3-1);
}
// Cọc Ngầm trúng rút 1, bị Đỡ không rút
{
 const st=fresh();const nq=st.players[1],target=st.players[2];st.turnSeat=2;
 nq.hand=[card('black','Đỡ',CARD_SUBTYPES.DODGE)];
 assert.equal(handleUseSkill(st,2,'Cọc Ngầm',3,'black').success,true);
 assert.equal(handleRespondAction(st,3,false).success,true);
 assert.equal(target.hp,target.maxHp-1);assert.equal(nq.hand.length,1,'Cọc Ngầm trúng rút 1');
 assert.ok(st.actionHistory.some(a=>a.type==='COC_NGAM_DRAW'));
 const st2=fresh();const nq2=st2.players[1],t2=st2.players[2];st2.turnSeat=2;
 nq2.hand=[card('black2','Đỡ',CARD_SUBTYPES.DODGE)];t2.hand=[card('dodge','Đỡ',CARD_SUBTYPES.DODGE,CARD_CATEGORIES.BASIC,'Heart')];
 assert.equal(handleUseSkill(st2,2,'Cọc Ngầm',3,'black2').success,true);
 assert.equal(handleRespondAction(st2,3,true,'dodge').success,true);
 assert.equal(nq2.hand.length,0,'bị Đỡ không rút');
}
// Thiên Cảm hp2 chặn+gỡ, hp3 nhận được
{
 const st=fresh();const nx=st.players[2];nx.hp=2;st.turnSeat=1;
 st.players[0].hand=[card('delay','Cắt Đường Lương',CARD_SUBTYPES.SUPPLY_SHORTAGE,CARD_CATEGORIES.DELAYED_SCROLL)];
 const res=handlePlayCard(st,1,'delay',3);
 assert.equal(res.success,true);assert.equal(nx.judgements.length,0,'hp2 không bị đặt Trì Hoãn');
 nx.judgements=[card('delay2','Trầm Ảo Sa Bẫy',CARD_SUBTYPES.ACEDIA,CARD_CATEGORIES.DELAYED_SCROLL)];
 applyDamageToPlayer(st,3,1,'x','NORMAL',false,{attackerSeat:1,skipNghiaTu:true});
 assert.equal(nx.hp,1);assert.equal(nx.judgements.length,0,'xuống ≤2 gỡ Trì Hoãn');
 const st2=fresh();const nx2=st2.players[2];nx2.hp=3;st2.turnSeat=1;
 st2.players[0].hand=[card('delay3','Cắt Đường Lương',CARD_SUBTYPES.SUPPLY_SHORTAGE,CARD_CATEGORIES.DELAYED_SCROLL)];
 // nullify chain may prompt; accept either prompt or attached, but not THIEN_CAM blocked
 const r2=handlePlayCard(st2,1,'delay3',3);
 assert.ok(r2.success||r2.error);assert.ok(!st2.actionHistory.some(a=>a.type==='THIEN_CAM_BLOCKED'),'hp3 không bị Thiên Cảm chặn');
}
// Ẩn Tích dùng Đỡ rút 2 (final38)
{
 const st=fresh([19,22,24,20]);const nx=st.players[2];st.turnSeat=2;
 nx.anTichCards=[card('hidden','Trảm')];
 st.players[1].hand=[card('slash','Trảm')];
 assert.equal(handlePlayCard(st,2,'slash',3).success,true);
 assert.equal(st.phase,'AWAIT_SLASH_DEFENSE');
 assert.equal(handleRespondAction(st,3,true,'AN_TICH').success,true);
 assert.equal(nx.hand.length,2,'Ẩn Đỡ rút 2');assert.equal(nx.hp,nx.maxHp);
 assert.ok(st.actionHistory.some(a=>a.type==='AN_TICH_DRAW'));
}
console.log('PASS test_can_bang_19_26');
// Kế 2: Thủy Chiến đặt Bãi Cọc rút 1; bị chặn thì không rút
assert.match(SKILLS.THUY_CHIEN.description,/Bãi Cọc Bạch Đằng, sau đó rút 1 lá/);
assert.match(SKILLS.AN_TICH.description,/tối đa 3 lá/);
{
 const st=fresh();const nq=st.players[1];st.turnSeat=2;
 nq.hand=[card('orange','Đỡ',CARD_SUBTYPES.DODGE,CARD_CATEGORIES.BASIC,'Cam')];
 assert.equal(handleUseSkill(st,2,'Thủy Chiến',3,'orange').success,true);
 assert.equal(nq.hand.length,1,'Thủy Chiến đặt cọc rút bù 1');
 assert.ok(st.actionHistory.some(a=>a.type==='THUY_CHIEN_TRIGGERED'&&/rút 1 lá/.test(a.description)));
 const st2=fresh();const nq2=st2.players[1],nx2=st2.players[2];st2.turnSeat=2;nx2.hp=2;
 nq2.hand=[card('blue2','Đỡ',CARD_SUBTYPES.DODGE,CARD_CATEGORIES.BASIC,'Xanh Dương')];
 assert.match(handleUseSkill(st2,2,'Thủy Chiến',3,'blue2').error,/Thiên Cảm/);
 assert.equal(nq2.hand.length,1,'bị Thiên Cảm chặn không mất lá, không rút');
 assert.equal(nq2.hand[0].id,'blue2');
}
// Kế 2: Ẩn Tích trần 2 lá — tích thêm lá thứ hai, đủ 2 không hỏi nữa
{
 const st=fresh();const nx=st.players[2];st.turnSeat=3;
 nx.anTichCards=[card('hidden1','Trảm')];
 nx.hand=[card('hide2','Trảm'),card('keep','Đỡ',CARD_SUBTYPES.DODGE)];
 assert.equal(handleEndTurn(st,3).success,true);
 assert.equal(st.phase,'AWAIT_AN_TICH','đã có 1 Ẩn vẫn được tích lá thứ hai');
 assert.equal(handleRespondAction(st,3,true,'hide2').success,true);
 assert.equal(nx.anTichCards.length,2,'đủ 2 lá Ẩn');
 // lượt sau: đã có 2 Ẩn vẫn hỏi lá thứ 3 (buff 40/60 trần 3)
 st.phase='PLAY';st.turnSeat=3;delete nx.usedSkills.AnTichResolved;st.turnDamageDealt=false;
 nx.hand=[card('keep2','Đỡ',CARD_SUBTYPES.DODGE)];
 assert.equal(handleEndTurn(st,3).success,true);
 assert.equal(st.phase,'AWAIT_AN_TICH','đã có 2 Ẩn vẫn hỏi lá thứ ba');
 assert.equal(handleRespondAction(st,3,true,'keep2').success,true);
 assert.equal(nx.anTichCards.length,3,'đủ 3 lá Ẩn');
}
console.log('PASS test_can_bang_19_26 ke2');
