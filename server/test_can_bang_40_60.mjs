import assert from 'assert/strict';
import { initGame, applyDamageToPlayer, handleRespondAction, handleEndTurn, handlePlayCard, handleUseSkill } from './functions/game-engine/src/gameEngine.js';
import { CARD_SUBTYPES, CARD_CATEGORIES } from './functions/game-engine/src/deck.js';
import { SKILLS, HEROES } from './functions/game-engine/src/heroes.js';
const card=(id,name,subType=CARD_SUBTYPES.ATTACK_NORMAL,category=CARD_CATEGORIES.BASIC,suit='Spade',rank=7)=>({id,name,subType,category,suit,rank});
function fresh(heroes){
 const st=initGame('test_can_bang_40_60',heroes.map((h,i)=>({seat:i+1,userId:'u'+i,heroId:h,generalId:'HERO_'+h})),'2v2');
 for(const p of st.players){p.hand=[];p.equipments=[];p.judgements=[];p.anTichCards=[];p.hp=p.maxHp;p.usedSkills={};}
 st.status='PLAYING';st.phase='PLAY';st.turnSeat=1;return st;
}
// --- Mo ta dong bo luat 40/60 ---
assert.match(SKILLS.LAP_LANG.description,/sát thương đã gây trong lượt, tối đa 2 lá/);
assert.match(SKILLS.KHOI_BINH.description,/tối đa rút 2 lá theo cách này/);
assert.match(SKILLS.KHOAN_GIAN.description,/làm tròn xuống/);
assert.match(SKILLS.LUC_DICH.description,/tối đa 1\)/);
assert.match(SKILLS.NGHIA_TU.description,/sau đó rút 2 lá bài/);
assert.match(SKILLS.AN_TICH.description,/tối đa 3 lá/);
assert.match(SKILLS.CO_THU.description,/khác \+2/);
assert.match(SKILLS.TRU_QUAN.description,/rút thêm 4 lá/);
assert.match(SKILLS.TAN_TRUNG.description,/rút 2 lá bài/);
assert.match(SKILLS.LIET_CHIEN.description,/không thắng, rút 3 lá/);
assert.match(SKILLS.MAT_HIEU.description,/khoảng cách 2/);
assert.match(SKILLS.CHAN_GIAP.description,/rút ngay 3 lá/);
assert.match(SKILLS.DA_TAP.description,/khoảng cách 3/);
assert.doesNotMatch(SKILLS.VAY_THANH.description,/Đầu lượt của bạn, bỏ 1 dấu/);
assert.equal(HEROES.HERO_97.maxHp,4,'Nguyen Chich 4 mau final38');
assert.match(SKILLS.LAN_TRAI.description,/còn sống khi hết hiệu ứng, rút 1 lá/);
assert.doesNotMatch(SKILLS.DU_CHAN.description,/bỏ 1 lá rồi đoán/);
assert.match(SKILLS.CHIEU_DU.description,/bỏ 2 lá trên tay/);
assert.match(SKILLS.THUY_KE.description,/sau đó rút 2 lá bài/);
assert.match(SKILLS.VAN_SACH.description,/thứ nhất và thứ ba/);
assert.match(SKILLS.HOA_DAN.description,/rút 3 lá bài/);
// --- Nghia Tu: bo 1 rut 2 (lai rong +1) ---
{
 const st=fresh([20,22,24,19]);const ddn=st.players[0];
 st.phase='PLAY';st.turnSeat=2;ddn.hand=[card('cost','Trảm')];
 applyDamageToPlayer(st,3,1,'Trảm','NORMAL',true,{attackerSeat:2});
 assert.equal(st.phase,'AWAIT_NGHIA_TU');
 assert.equal(handleRespondAction(st,1,true,'cost').success,true);
 assert.equal(ddn.hand.length,2,'Nghia Tu bo 1 rut 2');
}
// --- An Tich: da co 2 An van dat duoc la thu 3 ---
{
 const st=fresh([24,22,20,19]);const p=st.players[0];
 p.anTichCards=[card('a1','Trảm'),card('a2','Trảm')];
 p.hand=[card('a3','Trảm')];st.turnDamageDealt=false;
 assert.equal(handleEndTurn(st,1).success,true);
 assert.equal(st.phase,'AWAIT_AN_TICH','2 An van hoi dat la thu 3');
 assert.equal(handleRespondAction(st,1,true,'a3').success,true);
 assert.equal(p.anTichCards.length,3);
}
// --- Du Chan: tay trong van dung duoc, khong mat la ---
{
 const st=fresh([66,22,20,19]);const p=st.players[0];
 st._deck=[card('f1','Trảm'),card('f2','Trảm'),card('f3','Trảm'),card('top','Trảm',CARD_SUBTYPES.ATTACK_NORMAL,CARD_CATEGORIES.BASIC,'Heart')];
 const r=handleUseSkill(st,1,'Dự Chấn',0,null,{color:'RED'});
 assert.equal(r.success,true,r.error);
 assert.equal(p.hand.length,2,'Du Chan dung rut 2, khong phi');
}
// --- Nguyen Chich vao tran 4 mau final38 ---
{
 const st=fresh([97,22,20,19]);
 assert.equal(st.players[0].maxHp,4);assert.equal(st.players[0].hp,4);
}
// --- Mat Hieu dat duoc o khoang cach 2 ---
{
 const st=fresh([73,22,20,19]);const p=st.players[0];
 p.hand=[card('mh','Trảm',CARD_SUBTYPES.ATTACK_NORMAL,CARD_CATEGORIES.BASIC,'Spade')];
 const r=handleUseSkill(st,1,'Mật Hiệu',3,'mh');
 assert.equal(r.success,true,r.error);
}
// --- Chan Giap: lap giap rut 2 ---
{
 const st=fresh([75,22,20,19]);const p=st.players[0];
 p.hand=[card('armor','Khiên Mây Bện',CARD_SUBTYPES.ARMOR,CARD_CATEGORIES.EQUIPMENT,'Club')];
 const r=handlePlayCard(st,1,'armor',1);
 assert.equal(r.success,true,r.error);
 assert.equal(p.hand.length,3,'Chan Giap rut 3');
}
// --- Thuy Ke nut ky nang: bo 1 la Trang rut 1 ---
{
 const st=fresh([89,22,20,19]);const p=st.players[0];
 p.hand=[card('white','Đỡ',CARD_SUBTYPES.DODGE,CARD_CATEGORIES.BASIC,'Diamond')];
 const r=handleUseSkill(st,1,'Thủy Kế',0,'white');
 assert.equal(r.success,true,r.error);
 assert.equal(p.hand.length,2,'Thuy Ke bo 1 rut 2');
}
console.log('PASS test_can_bang_40_60: mo ta 19 tuong + Nghia Tu/An Tich/Du Chan/Nguyen Chich/Mat Hieu/Chan Giap/Thuy Ke');
