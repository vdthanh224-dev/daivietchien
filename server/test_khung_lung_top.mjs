import assert from "node:assert/strict";
import { EVENT_REWARDS, withCardBack, cardBackIdFor, activeCardBacks, eventAction } from "./event_store.js";
import { tierReward } from "./season_store.js";
let pass=0; const ok=(c,l)=>{assert.ok(c,l);pass++;console.log("PASS",l);};
ok(JSON.stringify(EVENT_REWARDS.guildMember)===JSON.stringify(EVENT_REWARDS.guildLeader),"thành viên Vương Quân Đoàn thưởng đúng như trưởng");
ok(!JSON.stringify(EVENT_REWARDS).includes("goldPool"),"bỏ trần quỹ Kim Cương cũ");
const close=Date.parse("2026-12-27T00:00:00Z");
for(const kind of ["vuong-ca-nhan","vuong-quan-doan","khanh","hoang-de"]){
  const ids=[1,2,3].map(r=>cardBackIdFor(kind,r));
  ok(new Set(ids).size===3,`${kind} Top1/2/3 lưng khác nhau`);
  ok(withCardBack({gold:1},kind,1,close).cardBack.expiresAt===close+30*86400000,`${kind} lưng 30 ngày từ chốt`);
}
ok(cardBackIdFor("khanh",4)==="" && !withCardBack({gold:1},"khanh",4,close).cardBack,"Top4 không lưng");
ok(cardBackIdFor("vuong-quan-doan-thanh-vien",2)===cardBackIdFor("vuong-quan-doan",2),"thành viên lưng như trưởng");
ok(tierReward(20).tickets===2 && !tierReward(20).back,"Chiếu Chỉ mốc20 đổi 2 Vé Tướng");
ok(tierReward(140).skin===true && tierReward(140).skinTickets===5,"Chiếu Chỉ mốc140 giữ skin+5 Vé Skin, bỏ danh hiệu");
const member={cardBacksTimed:{card_back_top_khanh_1:close+30*86400000}};
ok(activeCardBacks(member,close).length===1 && activeCardBacks(member,close)[0].daysLeft===30,"lưng còn hạn hiện 30 ngày");
ok(activeCardBacks(member,close+31*86400000).length===0,"lưng hết hạn tự gỡ");
// Claim thư có lưng + equip + trùng không cộng đôi, qua eventAction thật với db giả
const rows=new Map();
const db={async transaction(fn){const tx={async get(t,id){return structuredClone(rows.get(`${t}:${id}`)||null);},async put(t,id,v){rows.set(`${t}:${id}`,structuredClone(v));}};return fn(tx);}};
const now=Date.now();
rows.set("guilds:ev_phong_vuong_v1",{periods:{},khanh:{},titles:{},emperor:{},receipts:{},profiles:{u1:{name:"A",createdAt:now}},mail:{u1:[{id:"m1",period:"p",kind:"vuong-quan-doan-thanh-vien",rank:1,reward:withCardBack({...EVENT_REWARDS.guildMember[0]},"vuong-quan-doan",1,now),at:now,claimed:false}]},seals:{}});
rows.set("guild_members:u1",{name:"A",silver:0,gold:0,tickets:0,skinTickets:0});
const user={$id:"u1",$createdAt:new Date(now).toISOString()};
let r=await eventAction(db,user,{action:"event_mail_claim",mailId:"m1"},now);
ok(r.cardBacks.length===1 && r.equippedCardBack==="card_back_top_vuong-quan-doan_1","claim thư nhận+trang bị lưng Top1");
ok(rows.get("guild_members:u1").gold===100 && rows.get("guild_members:u1").tickets===2 && rows.get("guild_members:u1").silver===10000,"thành viên nhận đủ như trưởng");
r=await eventAction(db,user,{action:"event_mail_claim",mailId:"m1"},now);
ok(rows.get("guild_members:u1").gold===100,"claim trùng không cộng đôi");
r=await eventAction(db,user,{action:"event_card_back_equip",cardBackId:""},now);
ok(r.equippedCardBack==="default","gỡ lưng về mặc định");
console.log(`\n${pass} PASS`);

// Settle thật: trưởng + thành viên đóng góp ngang nhau, người không đóng góp không thư, chỉ trưởng Ấn
const rows2=new Map();
const db2={async transaction(fn){const tx={async get(t,id){return structuredClone(rows2.get(`${t}:${id}`)||null);},async put(t,id,v){rows2.set(`${t}:${id}`,structuredClone(v));}};return fn(tx);}};
const closeAt=now-1000;
const period={closeAt,end:closeAt+7200000,personal:{},guild:{"truoc-2027-02":{g1:{name:"Đoàn A",score:1000,updatedAt:closeAt-1000,leader:"leader",contributors:{leader:600,member:400,idle:0}}}},personalName:"Nhiếp Chính Vương",guildName:"Thống Lĩnh Vương",congName:"Thống Lĩnh Công"};
rows2.set("guilds:ev_phong_vuong_v1",{periods:{"vuong-0":period},khanh:{},titles:{},emperor:{},receipts:{},profiles:{leader:{name:"Trưởng"},member:{name:"Thành viên"}},mail:{},seals:{}});
rows2.set("guilds:g1",{name:"Đoàn A",leader:"leader",members:["leader","member","idle"],level:1,fund:0});
rows2.set("guild_members:leader",{name:"Trưởng",guild:"g1"});
rows2.set("guild_members:member",{name:"Thành viên",guild:"g1"});
await eventAction(db2,{$id:"leader",$createdAt:new Date(now).toISOString()},{action:"event_view"},now);
const st=rows2.get("guilds:ev_phong_vuong_v1");
const leaderMail=st.mail.leader.filter(m=>m.kind?.startsWith("vuong-quan-doan")); const memberMail=st.mail.member.filter(m=>m.kind?.startsWith("vuong-quan-doan"));
ok(leaderMail.length===1 && memberMail.length===1 && !st.mail.idle,"settle: trưởng+đóng góp có thư, không đóng góp không thư");
ok(JSON.stringify(leaderMail[0].reward)===JSON.stringify(memberMail[0].reward),"settle: thưởng thành viên = trưởng gồm lưng");
ok(memberMail[0].reward.cardBack.id==="card_back_top_vuong-quan-doan_1","settle: lưng Top1 Quân Đoàn");
ok(!!st.seals.leader && !st.seals.member,"chỉ trưởng có Ấn");
await eventAction(db2,{$id:"member",$createdAt:new Date(now).toISOString()},{action:"event_view"},now+1000);
ok(rows2.get("guilds:ev_phong_vuong_v1").mail.member.filter(m=>m.kind?.startsWith("vuong-quan-doan")).length===1,"chốt lại không trùng thư");
console.log(`\nTổng ${pass} PASS`);
