import assert from "node:assert";
import { masteryAction, MASTERY_MATCHES, MASTERY_XP, MASTERY_REWARDS, masteryTier, masteryRankPoints } from "./mastery_store.js";
import { buildLeaderboard } from "./leaderboard_store.js";
assert.deepEqual(MASTERY_MATCHES,[0,25,100,250,550,1050,1800,2750,3850,5000]);
assert.deepEqual(MASTERY_XP,[0,625,2500,6250,13750,26250,45000,68750,96250,125000]);
assert.equal(masteryTier(124999),9); assert.equal(masteryTier(125000),10);
const mkDb=rows=>({transaction:async fn=>fn({get:async(c,id)=>rows.get(c+"/"+id)||null,
  put:async(c,id,v)=>rows.set(c+"/"+id,JSON.parse(JSON.stringify(v)))})});
const now=Date.parse("2026-12-29T10:00:00Z");
// 1) Đếm trận thật: thắng/thua đủ điều kiện =1, XP danh nghĩa không rút ngắn
{
  const rows=new Map(), db=mkDb(rows), user={$id:"u1",name:"T",prefs:{}};
  let v=await masteryAction(db,user,{action:"mastery_match",matchId:"W1",heroId:101,won:true,masteryXP:130},now,{internal:true});
  assert.equal(v.masteryGain,1); assert.equal(v.mastery.heroes["101"].matches,1);
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"W1",heroId:101,won:true},now,{internal:true});
  assert.equal(v.masteryGain,0); assert.equal(v.masteryReason,"duplicate");
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"X1",heroId:999,won:true},now,{internal:true});
  assert.equal(v.masteryGain,0); assert.equal(v.masteryReason,"hero_outside_pool");
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"X2",heroId:true,won:true},now,{internal:true});
  assert.equal(v.masteryGain,0);
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"",heroId:101,won:true},now,{internal:true});
  assert.equal(v.masteryReason,"missing_match_id");
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"X3",heroId:101,won:true,eligible:false,reason:"afk"},now,{internal:true});
  assert.equal(v.masteryGain,0); assert.equal(v.masteryReason,"afk");
  // thua cùng tướng: 1,1,1,0.5,0.5,0.5,0,0
  const got=[];
  for(let i=1;i<=8;i++){ v=await masteryAction(db,user,{action:"mastery_match",matchId:"L"+i,heroId:101,won:false},now,{internal:true}); got.push(v.masteryGain); }
  assert.deepEqual(got,[1,1,1,0.5,0.5,0.5,0,0]);
  // thắng lặp cùng đối thủ: 1,1,1,0.5...
  const got2=[];
  for(let i=1;i<=4;i++){ v=await masteryAction(db,user,{action:"mastery_match",matchId:"R"+i,heroId:102,won:true,opponentKey:"oppA"},now,{internal:true}); got2.push(v.masteryGain); }
  assert.deepEqual(got2,[1,1,1,0.5]);
  // ngày VN mới reset phanh
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"L9",heroId:101,won:false},now+86400000,{internal:true});
  assert.equal(v.masteryGain,1);
  assert.deepEqual(v.mastery.matchThresholds,MASTERY_MATCHES);
}
// 2) Thưởng bậc + claim trùng + hộp chỉ đích trong danh sách
{
  const rows=new Map(), db=mkDb(rows), user={$id:"u2",name:"T",prefs:{}};
  // gieo sổ cũ XP đủ bậc 2 (625 XP = 25 trận) chưa nhận
  const {createHash}=await import("node:crypto");
  const sid="mh_"+createHash("sha256").update("mastery|u2").digest("hex").slice(0,24);
  rows.set("guilds/"+sid,{heroes:{"101":{xp:625,claimed:[]}},receipts:{},shardBoxes:1});
  let v=await masteryAction(db,user,{action:"mastery_view"},now);
  assert.equal(v.mastery.heroes["101"].tier,2);
  assert.deepEqual(v.mastery.heroes["101"].claimableTiers,[2]);
  v=await masteryAction(db,user,{action:"mastery_claim",heroId:101,tier:2},now);
  assert.deepEqual(v.granted,{silver:500,shards:10});
  v=await masteryAction(db,user,{action:"mastery_claim",heroId:101,tier:2},now);
  assert.equal(v.duplicate,true); assert.deepEqual(v.granted,{});
  await assert.rejects(()=>masteryAction(db,user,{action:"mastery_open_box",heroId:999},now),/danh sách 100/);
  v=await masteryAction(db,user,{action:"mastery_open_box",heroId:101},now);
  assert.equal(v.granted.shards,20);
}
// 3) Hồi tố retro2: đã nhận bảng cũ bù chênh lệch một lần; bậc3 claimed rỗng trọn bảng mới
{
  const rows=new Map(), db=mkDb(rows), user={$id:"u3",name:"T",prefs:{}};
  const {createHash}=await import("node:crypto");
  const sid="mh_"+createHash("sha256").update("mastery|u3").digest("hex").slice(0,24);
  // bậc5 đã nhận cũ, bậc3 claimed rỗng; XP 13750 = 550 trận bậc5
  rows.set("guilds/"+sid,{heroes:{"101":{xp:13750,claimed:[3,5]}},receipts:{},shardBoxes:0});
  rows.set("guild_members/u3",{name:"T",silver:0,tickets:0,shards:{},materials:{}});
  let v=await masteryAction(db,user,{action:"mastery_view"},now);
  // bậc3 chênh {5 mảnh,250} + bậc5 chênh {20 mảnh,1500} (Vé cũ=mới nên không bù)
  assert.equal(v.retroGranted["101:3"].silver,250);
  assert.equal(v.retroGranted["101:5"].silver,1500);
  assert.equal(v.retroGranted["101:5"].shards,20);
  const silver=v.wallet.silver;
  v=await masteryAction(db,user,{action:"mastery_view"},now);
  assert.equal(v.wallet.silver,silver); // không cấp đôi
  assert.equal(v.retroGranted,undefined);
}
// 4) Sổ bẩn không crash, boolean không thành tướng
{
  const rows=new Map(), db=mkDb(rows), user={$id:"u4",name:"T",prefs:{}};
  const {createHash}=await import("node:crypto");
  const sid="mh_"+createHash("sha256").update("mastery|u4").digest("hex").slice(0,24);
  rows.set("guilds/"+sid,{heroes:{"101":{xp:"999999",claimed:"x"},"999":{xp:125000,claimed:[10]}},receipts:{},shardBoxes:"9"});
  let v=await masteryAction(db,user,{action:"mastery_view"},now);
  assert.equal(v.mastery.heroes["101"].tier,1);
  assert.equal(v.mastery.shardBoxes,0);
}
// 5) Quân hàm: điểm bậc giảm dần trần 600, leaderboard đọc masteryRankPoints
{
  const hero=tier=>({matches2:MASTERY_MATCHES[tier-1]*2});
  assert.equal(masteryRankPoints({"101":hero(10)}),120);
  assert.equal(masteryRankPoints(Object.fromEntries([101,102,103,104,105].map(id=>[id,hero(10)]))),360);
  assert.equal(masteryRankPoints(Object.fromEntries([101,102,103,104,105,106,107,108,109,110].map(id=>[id,hero(10)]))),510);
  const entries=buildLeaderboard([{userId:"a",member:{name:"A",masteryRankPoints:120,congHuanXp:600}}],[],null,{},now,[]);
  assert.equal(entries[0].congHuanPoints,120); // congHuanXp chết không tính
  assert.equal(entries[0].rankBreakdown.congHuan,120);
}
// 6) Sau bậc 10: 250 trận hộp 20, trần 1/tuần
{
  const rows=new Map(), db=mkDb(rows), user={$id:"u6",name:"T",prefs:{}};
  const {createHash}=await import("node:crypto");
  const sid="mh_"+createHash("sha256").update("mastery|u6").digest("hex").slice(0,24);
  rows.set("guilds/"+sid,{heroes:{"101":{matches2:10000,claimed:[2,3,4,5,6,7,8,9,10],post10Box2:498}},receipts:{},shardBoxes:0});
  let v=await masteryAction(db,user,{action:"mastery_match",matchId:"P1",heroId:101,won:true,opponentKey:"o1"},now,{internal:true});
  assert.equal(v.mastery.shardBoxes,1);
  // hộp thứ hai trong tuần bị giữ chờ
  const st=rows.get("guilds/"+sid); st.heroes["101"].post10Box2=498;
  rows.set("guilds/"+sid,st);
  v=await masteryAction(db,user,{action:"mastery_match",matchId:"P2",heroId:101,won:true,opponentKey:"o2"},now,{internal:true});
  assert.equal(v.mastery.shardBoxes,1);
  assert.equal(v.mastery.pendingRepeatBoxes,1);
  v=await masteryAction(db,user,{action:"mastery_view"},now+7*86400000);
  assert.equal(v.mastery.shardBoxes,2);
}
console.log("PASS cong huan 5000 tran that + thuong/retro2/quan ham");

// 7) Bác Ngự Sử thẻ15 + #54: retro cũ trừ granted, ngoài pool không quân hàm, post10 gain, miễn phanh thắng NPC/Boss
{
  const rows=new Map(); const db=mkDb(rows); const user={$id:"retro-old"};
  // gieo state qua view rồi sửa trực tiếp
  await masteryAction(db,user,{action:"mastery_view"},now);
  const key=[...rows.keys()].find(k=>k.startsWith("guilds/mh_"));
  const st=rows.get(key);
  st.heroes={"101":{matches2:200,claimed:[3],post10Box2:0},"999":{matches2:10000,claimed:[],post10Box2:0}};
  st.receipts={"retro:101:3":{at:now,granted:{silver:250,shards:5}}};
  rows.set(key,st);
  const v=await masteryAction(db,user,{action:"mastery_view"},now);
  assert.equal(v.retroGranted,undefined,"retro cũ đã bù không cấp lại");
  assert.equal(v.mastery.rankPoints,5,"999 ngoài pool không tính, 101 bậc3=5");
  assert.equal(v.mastery.heroes["999"].tier,1);
  assert.equal(v.mastery.heroes["999"].inPool,false);
  assert.deepEqual(v.mastery.heroes["999"].claimableTiers,[]);
}
{
  const rows=new Map(); const db=mkDb(rows); const user={$id:"post10"};
  await masteryAction(db,user,{action:"mastery_view"},now);
  const key=[...rows.keys()].find(k=>k.startsWith("guilds/mh_"));
  const st=rows.get(key); st.heroes={"101":{matches2:10000,claimed:[2,3,4,5,6,7,8,9,10],post10Box2:0}};
  rows.set(key,st);
  const v=await masteryAction(db,user,{action:"mastery_match",heroId:101,matchId:"p10-1",won:true,opponentKey:"opp-x"},now,{internal:true});
  assert.equal(v.masteryGain,1,"sau bậc10 gain báo thật");
  assert.equal(v.mastery.heroes["101"].post10BoxMatches,1);
}
{
  const rows=new Map(); const db=mkDb(rows); const user={$id:"npc"};
  let gains=[];
  for(let i=1;i<=8;i++){
    const v=await masteryAction(db,user,{action:"mastery_match",heroId:101,matchId:"npc-"+i,won:true},now,{internal:true});
    gains.push(v.masteryGain);
  }
  assert.deepEqual(gains,[1,1,1,1,1,1,1,1],"#54 thắng NPC 8 trận không phanh");
}
{
  // #54 thắng Boss 8 trận đủ 1, không tăng bộ đếm lặp đối thủ.
  const rows=new Map(); const db=mkDb(rows); const user={$id:"boss"};
  let gains=[], v;
  for(let i=1;i<=8;i++){
    v=await masteryAction(db,user,{action:"mastery_match",heroId:101,matchId:"boss-"+i,won:true,
      opponentKind:"boss",opponentKey:"boss-key"},now,{internal:true});
    gains.push(v.masteryGain); assert.equal(v.masteryReason,"");
  }
  assert.deepEqual(gains,[1,1,1,1,1,1,1,1],"#54 thắng Boss 8 trận không phanh");
  // Bộ đếm "boss-key" chưa bị tăng: thắng người thật cùng khóa vẫn đủ 1.
  v=await masteryAction(db,user,{action:"mastery_match",heroId:101,matchId:"boss-human-1",won:true,
    opponentKind:"human",opponentKey:"boss-key"},now,{internal:true});
  assert.equal(v.masteryGain,1,"thắng Boss không tăng bộ đếm lặp đối thủ");
}
{
  // #54 trận lẫn người+máy: settle suy opponentKind=human, phanh theo opponentKey người thật.
  const rows=new Map(); const db=mkDb(rows); const user={$id:"mixed"};
  let gains=[];
  for(let i=1;i<=8;i++){
    const v=await masteryAction(db,user,{action:"mastery_match",heroId:101,matchId:"mix-"+i,won:true,
      opponentKind:"human",opponentKey:"real-opp"},now,{internal:true});
    gains.push(v.masteryGain);
  }
  assert.deepEqual(gains,[1,1,1,0.5,0.5,0.5,0,0],"lẫn người+máy vẫn phanh theo người thật");
}
{
  // #54 thua NPC/Boss vẫn phanh thua lặp cùng tướng.
  const rows=new Map(); const db=mkDb(rows); const user={$id:"lose-npc-boss"};
  let gainsNpc=[], gainsBoss=[];
  for(let i=1;i<=8;i++){
    let v=await masteryAction(db,user,{action:"mastery_match",heroId:101,matchId:"lose-npc-"+i,won:false,
      opponentKind:"npc"},now,{internal:true});
    gainsNpc.push(v.masteryGain);
    v=await masteryAction(db,user,{action:"mastery_match",heroId:102,matchId:"lose-boss-"+i,won:false,
      opponentKind:"boss"},now,{internal:true});
    gainsBoss.push(v.masteryGain);
  }
  assert.deepEqual(gainsNpc,[1,1,1,0.5,0.5,0.5,0,0],"thua NPC vẫn phanh thua");
  assert.deepEqual(gainsBoss,[1,1,1,0.5,0.5,0.5,0,0],"thua Boss vẫn phanh thua");
}
console.log("PASS cong huan sua bac the15 retro/pool/post10 + #54 npc/boss/mixed/lose");
