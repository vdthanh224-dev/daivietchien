// Nhịp 7 ngày tân thủ (thẻ #26, xác nhận Hộ Bộ thẻ #19):
// trần 9.750 Bạc (gồm tutorial 5.000) + 6 Vé Tướng + 1 Vé Skin + 30 KC + 20 mảnh.
// Vé thứ 6 ở ngày 6. Mốc ngày N mở từ ngày lịch VN thứ N, ân hạn 3 ngày.
export const NEWBIE7_REWARDS = {
  1:{silver:500,gold:5}, 2:{silver:500,tickets:1}, 3:{silver:500,pendingShards:5},
  4:{silver:750,gold:10}, 5:{silver:750,tickets:1},
  6:{silver:750,tickets:1,skinTickets:1,pendingShards:5},
  7:{silver:1000,tickets:3,gold:15,pendingShards:10},
};
const cleanInt=v=>(Number.isSafeInteger(v)&&v>0?v:0);
export const vnDay=now=>new Date(now+7*3600000).toISOString().slice(0,10);
const dayDiff=(a,b)=>Math.round((Date.parse(b+"T00:00:00Z")-Date.parse(a+"T00:00:00Z"))/86400000);
function stateOf(m,now,user){
  if(!m.newbie7||typeof m.newbie7!=="object"||Array.isArray(m.newbie7)) m.newbie7={};
  const s=m.newbie7;
  // Tuổi từ nguồn thật: accountCreatedAt sổ, user.$createdAt Appwrite,
  // tutorialClaimed; tài khoản cũ có EXP mà không ngày tạo thì hết ân hạn,
  // không hoãn vô hạn bằng lần chạm đầu.
  const created=cleanInt(m.accountCreatedAt)||Date.parse(user?.$createdAt||"")||cleanInt(m.tutorialClaimed);
  if(created>0) s.startDay=vnDay(created);
  else if(!s.startDay) s.startDay=vnDay(cleanInt(m.accountExp)>0?now-11*86400000:now);
  if(!s.progress||typeof s.progress!=="object") s.progress={};
  if(!s.claimed||typeof s.claimed!=="object") s.claimed={};
  if(!s.receipts||typeof s.receipts!=="object") s.receipts={};
  if(!s.oppDay||typeof s.oppDay!=="object") s.oppDay={};
  return s;
}
const ageDay=(s,now)=>dayDiff(s.startDay,vnDay(now))+1;
function requirements(m,s,day,user){
  const p={...s.progress};
  p.quests=Math.max(cleanInt(p.quests),Object.keys(m.receipts||{}).filter(k=>k.startsWith("dailyquest:")).length);
  p.guildTasks=Math.max(cleanInt(p.guildTasks),cleanInt(m.weekly?.tasksDoneCount));
  if(Object.values(m.contrib||{}).some(v=>cleanInt(v)>0)) p.guildActivity=Math.max(1,cleanInt(p.guildActivity));
  const ch=m.chronicleProgress?.["1"]||m.chronicleProgress?.[1];
  if(ch==="bronze"||ch==="silver"||ch==="gold") p.chronicleBronze=Math.max(1,cleanInt(p.chronicleBronze));
  if(ch==="silver"||ch==="gold") p.chronicleSilver=Math.max(1,cleanInt(p.chronicleSilver));
  if(m.chronicleGold?.["1"]||m.chronicleGold?.[1]) p.chronicleSeal=Math.max(1,cleanInt(p.chronicleSeal));
  if((user?.prefs?.onlineClaimedMinutes||[]).some(x=>Number(x)>=15)) p.onlineMinutes=Math.max(15,cleanInt(p.onlineMinutes));
  const tutorialDone=!!m.tutorialClaimed||Object.keys(m.tutorialParts||{}).length>=3;
  switch(day){
    case 1: return tutorialDone&&cleanInt(p.matches2v2)>=1&&cleanInt(p.quests)>=1;
    case 2: return cleanInt(p.matches)>=3&&cleanInt(p.matches2v2)>=1&&cleanInt(p.onlineMinutes)>=15;
    case 3: return cleanInt(p.chronicleBronze)>=1;
    case 4: return (cleanInt(p.chronicleSilver)>=1||cleanInt(p.chronicleChain)>=1)
      &&Object.keys(p.heroesPlayed||{}).length>=2;
    case 5: return cleanInt(p.guildTasks)>=2;
    case 6: return cleanInt(p.guildActivity)>=1;
    case 7: return cleanInt(p.quests)>=1&&cleanInt(p.matches)>=3&&cleanInt(p.chronicleSeal)>=1;
    default: return false;
  }
}
function view(m,s,now,extra={}){
  const age=ageDay(s,now); const {_user,...rest}=extra;
  return {ok:true,newbie7:{startDay:s.startDay,ageDay:age,
    days:[1,2,3,4,5,6,7].map(d=>({day:d,reward:NEWBIE7_REWARDS[d],
      claimed:!!s.claimed[d],unlocked:age>=d,expired:age>d+3,
      ready:age>=d&&age<=d+3&&!s.claimed[d]&&requirements(m,s,d,extra._user)})),
    progress:s.progress},...rest};
}
export async function newbie7Action(db,user,input,now=Date.now()){
  return db.transaction(async tx=>{
    const m=await tx.get("guild_members",user.$id)||{};
    const s=stateOf(m,now,user), age=ageDay(s,now);
    const save=async()=>tx.put("guild_members",user.$id,m);
    if(input.action==="newbie7_event"){ // nội bộ server gọi từ settle/hệ khác
      const key=typeof input.eventId==="string"?input.eventId.trim():"";
      if(!key||s.receipts[key]){await save();return view(m,s,now,{_user:user,duplicate:true});}
      s.receipts[key]=now;
      const p=s.progress, kind=String(input.kind||"");
      if(kind==="match"){
        // Từ ngày 3: cùng bộ tài khoản tối đa 2 trận/ngày tính mốc.
        let count=true;
        if(age>=3&&input.opponentKey){
          const dk=vnDay(now)+":"+input.opponentKey;
          const c=cleanInt(s.oppDay[dk])+1; s.oppDay[dk]=c;
          if(c>2) count=false;
        }
        if(count){
          p.matches=cleanInt(p.matches)+1;
          if(input.mode==="2v2") p.matches2v2=cleanInt(p.matches2v2)+1;
          if(input.heroId){p.heroesPlayed=p.heroesPlayed||{};p.heroesPlayed[input.heroId]=1;}
        }
      }else if(["quests","onlineMinutes","chronicleBronze","chronicleSilver",
        "chronicleChain","guildTasks","guildActivity","chronicleSeal"].includes(kind)){
        p[kind]=cleanInt(p[kind])+Math.max(1,cleanInt(input.amount)||1);
      }
      await save(); return view(m,s,now,{_user:user});
    }
    if(input.action==="newbie7_claim"){
      const day=Number.isSafeInteger(input.day)?input.day:0;
      if(day<1||day>7) throw new Error("Mốc tân thủ không hợp lệ.");
      if(s.claimed[day]){await save();return view(m,s,now,{_user:user,duplicate:true,granted:{}});}
      if(age<day) throw new Error("Mốc tân thủ chưa mở.");
      if(age>day+3) throw new Error("Mốc tân thủ đã hết ân hạn.");
      if(!requirements(m,s,day,user)) throw new Error("Chưa hoàn thành mốc tân thủ này.");
      const r=NEWBIE7_REWARDS[day];
      for(const k of ["silver","gold","tickets","skinTickets","pendingShards"])
        if(r[k]) m[k]=cleanInt(m[k])+r[k];
      s.claimed[day]=now;
      await save(); return view(m,s,now,{_user:user,duplicate:false,granted:r,walletDelta:r});
    }
    await save(); return view(m,s,now,{_user:user});
  });
}
