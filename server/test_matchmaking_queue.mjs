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
// cosmetic: shape + owned
assert.equal(sanitizeCosmetic({avatar_frame:"x;drop",card_back:"gold",profile_bg:5},{ownedCardBacks:["silver"]}).card_back,"default");
assert.equal(sanitizeCosmetic({avatar_frame:"gold"},{ownedFrames:["gold"]}).avatar_frame,"gold");
console.log("test_matchmaking_queue OK");
