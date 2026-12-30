import assert from "node:assert";
import {createMatchmakingQueue,sanitizeCosmetic} from "./matchmaking_queue_store.js";
let now=1000000;const q=createMatchmakingQueue({nowFn:()=>now,rankOf:id=>({a:100,b:120,c:900}[id]??null)});
const A={$id:"a"},B={$id:"b"},C={$id:"c"};
const room=(id,host,mode="2v2",n=4)=>({roomId:id,modeId:mode,hostUserId:host,status:"WAITING",slots:Array.from({length:n},(_,i)=>({seatNumber:i+1,userId:i===0?host:"empty",userName:i===0?host:"",isDragon:i===0||i===3,isEmpty:i!==0}))});
assert.equal(q.action(A,{action:"mm_enqueue",room:room("room_1","b")},{name:"A",rank:100}).code,"host_mismatch");
assert.ok(q.action(A,{action:"mm_enqueue",room:room("room_1","a")},{name:"A",rank:100}).ok);
assert.equal(q.action(B,{action:"mm_find",modeId:"2v2",includeRoomId:"room_2"},{name:"B",rank:120}).room.roomId,"room_1");
// party atomic: 2 người vào cặp ghế trống, không đủ ghế thì không ghi nửa vời
let j=q.action(B,{action:"mm_join",roomId:"room_1",partyMembers:[{userId:"b",userName:"B"},{userId:"c",userName:"C"}],preservePair:true},{name:"B",rank:120});
assert.ok(j.ok);assert.deepEqual(j.room.slots.map(s=>s.userId),["a","b","empty","c"]);
// C chưa poll xác thực -> host không STARTED được với ghế C
let started={...room("room_1","a"),status:"STARTED",slots:j.room.slots.map(s=>s.isEmpty?{...s,userId:"bot_x",userName:"Bot",isAI:true,isEmpty:false}:s)};
assert.equal(q.action(A,{action:"mm_update",room:started},{name:"A",rank:100}).code,"unverified_slot");
assert.ok(q.action(C,{action:"mm_poll",roomId:"room_1"},{name:"C",rank:900}).room);
assert.ok(q.action(A,{action:"mm_update",room:started},{name:"A",rank:100}).ok);
assert.equal(q.startedRoster("room_1").slots.length,4);
assert.equal(q.action(B,{action:"mm_delete",roomId:"room_1"}).code,"not_host");
// leave/cancel/expire/heartbeat
q.action(A,{action:"mm_enqueue",room:room("room_2","a")},{name:"A",rank:100});
q.action(B,{action:"mm_join",roomId:"room_2",partyMembers:[{userId:"b",userName:"B"}],preservePair:false},{name:"B",rank:120});
assert.ok(q.action(B,{action:"mm_leave",roomId:"room_2"}).ok);
assert.equal(q.action(A,{action:"mm_poll",roomId:"room_2"},{name:"A"}).room.slots.filter(s=>s.userId==="b").length,0);
now+=100000;q.action(A,{action:"mm_heartbeat",roomId:"room_2"},{name:"A"});now+=100000;
assert.ok(q.action(A,{action:"mm_poll",roomId:"room_2"},{name:"A"}).room);now+=90000;
assert.equal(q.action(A,{action:"mm_poll",roomId:"room_2"},{name:"A"}).room,null);
// Ghế verified vắng mặt: quá ân hạn 60 giây (CT0006/DD211) không poll/heartbeat là ghế ma.
// Tự trống, chủ phòng gỡ được (không room_busy), không STARTED hộ được;
// chính chủ quay lại poll thì đó là bằng chứng có mặt, ghế được làm mới.
{
  let t=5000000;const q2=createMatchmakingQueue({nowFn:()=>t});
  const acc=id=>({$id:id});
  const slotsWith=(host,member)=>[{userId:host,isEmpty:false},{userId:member,isEmpty:false},
    {userId:"bot_1",isAI:true,isEmpty:false},{userId:"bot_2",isAI:true,isEmpty:false}];
  const setup=(roomId,host,member)=>{
    assert.ok(q2.action(acc(host),{action:"mm_enqueue",party:true,
      room:{roomId,modeId:"2v2",hostUserId:host,slots:slotsWith(host,member)}},{name:host}).ok);
    const v=q2.action(acc(member),{action:"mm_poll",roomId},{name:member}).room;
    assert.equal(v.slots[1].verified,true,"thành viên poll xong phải verified");
    assert.equal(v.slots[1].lastSeen,t,"view phải trả lastSeen thật");
    return v;};
  // 1) B verified vắng quá ân hạn 60 giây: host poll thấy ghế trống, STARTED
  //    kèm B bị stale_slot, thay B bằng bot thì STARTED được, roster không còn B.
  //    Ghế NPC mang uid bot_npc_<npc_id> + tên NPC · ... do server cấp (CT0006).
  setup("ghost_1","ha","gb");t+=60001;
  let v=q2.action(acc("ha"),{action:"mm_poll",roomId:"ghost_1"},{name:"ha"}).room;
  assert.equal(v.slots[0].userId,"ha");assert.equal(v.slots[1].userId,"empty","ghế verified vắng quá 60s phải tự trống");
  assert.ok(v.slots.slice(2).every(s=>/^bot_npc_/.test(s.userId)&&s.badge==="NPC"&&/^NPC · /.test(s.userName)),"ghế NPC danh tính server cấp");
  assert.equal(q2.action(acc("ha"),{action:"mm_update",room:{roomId:"ghost_1",status:"STARTED",slots:slotsWith("ha","gb")}},{name:"ha"}).code,"stale_slot");
  assert.equal(q2.action(acc("ha"),{action:"mm_poll",roomId:"ghost_1"},{name:"ha"}).room.status,"WAITING","STARTED hụt không được đổi trạng thái");
  const botSlots=slotsWith("ha","bot_3");
  assert.ok(q2.action(acc("ha"),{action:"mm_update",room:{roomId:"ghost_1",status:"STARTED",slots:botSlots}},{name:"ha"}).ok);
  assert.ok(!q2.startedRoster("ghost_1").slots.some(s=>s.userId==="gb"),"roster không chứa ghế ma");
  // 2) Chủ phòng gỡ ghế ma bằng enqueue lại không còn room_busy; nhưng gỡ
  //    thành viên verified còn tươi vẫn bị room_busy.
  setup("ghost_2","hb","gc");t+=61000;
  v=q2.action(acc("hb"),{action:"mm_enqueue",party:true,
    room:{roomId:"ghost_2",modeId:"2v2",hostUserId:"hb",slots:slotsWith("hb","bot_3")}},{name:"hb"});
  assert.ok(v.ok,"enqueue lại bỏ ghế ma phải qua, không room_busy: "+JSON.stringify(v));
  assert.ok(!v.room.slots.some(s=>s.userId==="gc"));
  setup("ghost_3","hc","gd");
  assert.equal(q2.action(acc("hc"),{action:"mm_enqueue",party:true,
    room:{roomId:"ghost_3",modeId:"2v2",hostUserId:"hc",slots:slotsWith("hc","bot_3")}},{name:"hc"}).code,"room_busy",
    "bỏ thành viên verified còn tươi vẫn phải bị chặn");
  // 3) Enqueue lại kèm tên ghế ma không hồi sinh được ghế đó.
  setup("ghost_4","hd","ge");t+=61000;
  v=q2.action(acc("hd"),{action:"mm_enqueue",party:true,
    room:{roomId:"ghost_4",modeId:"2v2",hostUserId:"hd",slots:slotsWith("hd","ge")}},{name:"hd"});
  assert.ok(v.ok);assert.ok(!v.room.slots.some(s=>s.userId==="ge"),"ghế ma không được hồi sinh qua enqueue của chủ phòng");
  // 4) Biên đúng 60 giây ân hạn còn giữ, 60 giây + 1ms là ma.
  setup("ghost_5","he","gf");t+=60000;
  v=q2.action(acc("he"),{action:"mm_poll",roomId:"ghost_5"},{name:"he"}).room;
  assert.ok(v.slots.some(s=>s.userId==="gf"),"đúng 60s ân hạn chưa phải ghế ma");
  t+=1;
  v=q2.action(acc("he"),{action:"mm_poll",roomId:"ghost_5"},{name:"he"}).room;
  assert.ok(!v.slots.some(s=>s.userId==="gf"),"quá 60s ân hạn là ghế ma");
  // 5) Chủ phòng thành ghế ma: thành viên verified còn tươi lên làm chủ và
  //    STARTED được với bot thay ghế chủ cũ.
  setup("ghost_6","hf","gg");t+=40000;
  q2.action(acc("gg"),{action:"mm_poll",roomId:"ghost_6"},{name:"gg"});t+=40000;
  v=q2.action(acc("gg"),{action:"mm_poll",roomId:"ghost_6"},{name:"gg"}).room;
  assert.ok(!v.slots.some(s=>s.userId==="hf"),"ghế chủ vắng quá ân hạn 60s phải trống");
  assert.equal(v.hostUserId,"gg","chủ phải chuyển cho thành viên verified còn tươi");
  assert.ok(q2.action(acc("gg"),{action:"mm_update",
    room:{roomId:"ghost_6",status:"STARTED",slots:[{userId:"bot_9",isAI:true,isEmpty:false},{userId:"gg",isEmpty:false},{userId:"bot_1",isAI:true,isEmpty:false},{userId:"bot_2",isAI:true,isEmpty:false}]}},{name:"gg"}).ok);
  // 6) Chính chủ quay lại poll sau 60 giây im lặng của cả phòng: ghế được
  //    giữ và làm mới (poll là bằng chứng có mặt), không bị xóa oan.
  setup("ghost_7","hg","gh");t+=60000;
  v=q2.action(acc("gh"),{action:"mm_poll",roomId:"ghost_7"},{name:"gh"}).room;
  const ghSeat=v.slots.find(s=>s.userId==="gh");
  assert.ok(ghSeat&&ghSeat.verified&&ghSeat.lastSeen===t,"quay lại poll phải giữ ghế và làm mới lastSeen");
  // 7) Ghế ma tự join lại được bằng chính tài khoản mình; người khác khai
  //    party kèm tên ghế ma thì không kéo ghế ma vào được.
  setup("ghost_8","hh","gi");t+=61000;
  q2.action(acc("hh"),{action:"mm_poll",roomId:"ghost_8"},{name:"hh"});
  v=q2.action(acc("gi"),{action:"mm_join",roomId:"ghost_8",partyMembers:[{userId:"gi",userName:"gi"}],preservePair:false},{name:"gi"});
  assert.ok(v.ok&&v.room.slots.some(s=>s.userId==="gi"&&s.verified),"ghế ma tự join lại phải được");
  setup("ghost_9","hi","gj");t+=61000;
  q2.action(acc("hi"),{action:"mm_poll",roomId:"ghost_9"},{name:"hi"});
  v=q2.action(acc("gk"),{action:"mm_join",roomId:"ghost_9",
    partyMembers:[{userId:"gk",userName:"gk"},{userId:"gj",userName:"gj"}],preservePair:false},{name:"gk"});
  assert.ok(v.ok&&v.room.slots.some(s=>s.userId==="gk"));
  assert.ok(!v.room.slots.some(s=>s.userId==="gj"),"party người khác không kéo ghế ma vào được");
  // 8) Ghế chưa xác thực vẫn hết hạn 15 giây như cũ.
  assert.ok(q2.action(acc("hj"),{action:"mm_enqueue",party:true,
    room:{roomId:"ghost_10",modeId:"2v2",hostUserId:"hj",slots:slotsWith("hj","gl")}},{name:"hj"}).ok);
  t+=16000;
  v=q2.action(acc("hj"),{action:"mm_poll",roomId:"ghost_10"},{name:"hj"}).room;
  assert.ok(!v.slots.some(s=>s.userId==="gl"),"ghế chưa xác thực quá 15s phải trống");
  console.log("test_matchmaking_queue ghost-seat OK");
}
// cosmetic: shape + owned
assert.equal(sanitizeCosmetic({avatar_frame:"x;drop",card_back:"gold",profile_bg:5},{ownedCardBacks:["silver"]}).card_back,"default");
assert.equal(sanitizeCosmetic({avatar_frame:"gold"},{ownedFrames:["gold"]}).avatar_frame,"gold");
console.log("test_matchmaking_queue OK");
