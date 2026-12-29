import { createHash } from "node:crypto";
// Công Huân tướng phía server: XP chỉ từ chốt trận, claimed biên lai.
// Không seed XP prefs; chỉ khóa claimed cũ để không nhận lại.
// Bậc 1-10 tổng 5.000 trận cùng tướng (Thành chốt 2026-12-29): trận tích lũy x25 XP trung bình.
export const MASTERY_MATCHES = [0,25,100,250,550,1050,1800,2750,3850,5000];
export const MASTERY_XP = MASTERY_MATCHES.map(m=>m*25);
export const MASTERY_XP_CAP = MASTERY_XP[9];
export const masteryTier = xp => { let t=1; MASTERY_XP.forEach((v,i)=>{ if(xp>=v) t=i+1; }); return t; };
// Một nguồn bảng thưởng Công Huân (Tể Tướng chốt 2026-12-26): claim/view/bù hồi tố cùng đọc.
export const MASTERY_REWARDS = {
  2:{shards:10}, 3:{silver:750,shards:5}, 4:{silver:1000},
  5:{tickets:1,silver:1500}, 6:{shards:15}, 7:{skinTickets:1},
  8:{silver:2000,shards:20}, 9:{materials:{ngoc_ty:1},silver:2500}, 10:{shardBoxes:1},
};
const int=v=>Math.max(0,Math.floor(Number(v)||0));
const fail=m=>{throw new Error(m)};
export async function masteryAction(db,user,input,now=Date.now()){
  const uid=user.$id, stateId="mh_"+createHash("sha256").update("mastery|"+uid).digest("hex").slice(0,24);
  return db.transaction(async tx=>{
    let state=await tx.get("guilds",stateId).catch(()=>null);
    let member=await tx.get("guild_members",uid).catch(()=>null)||{name:user.name||"Người chơi"};
    if(!state){ state={heroes:{},receipts:{},shardBoxes:0};
      const old=user.prefs?.heroMastery||{};
      for(const [id,rec] of Object.entries(old))
        state.heroes[id]={xp:0,claimed:(rec?.c||[]).filter(t=>t>=2&&t<=10)};
      await tx.put("guilds",stateId,state);
    }
    const grantReward=(hero,tier)=>{
      const r=MASTERY_REWARDS[tier]||{}, granted={};
      if(r.silver){member.silver=int(member.silver)+r.silver;granted.silver=r.silver;}
      if(r.tickets){member.tickets=int(member.tickets)+r.tickets;granted.tickets=r.tickets;}
      if(r.skinTickets){member.skinTickets=int(member.skinTickets)+r.skinTickets;granted.skinTickets=r.skinTickets;}
      if(r.shards){member.shards=member.shards||{};member.shards[hero]=int(member.shards[hero])+r.shards;granted.shards=r.shards;}
      if(r.materials){member.materials=member.materials||{};for(const [k,v] of Object.entries(r.materials))member.materials[k]=int(member.materials[k])+v;granted.materials=r.materials;}
      if(r.shardBoxes){state.shardBoxes=int(state.shardBoxes)+r.shardBoxes;granted.shardBoxes=r.shardBoxes;}
      return granted;
    };
    // Bù hồi tố bậc 3/5/8 đã claimed rỗng: chỉ khi XP server thật đạt bậc, một lần theo biên lai.
    const retroGranted={};
    for(const [hero,h] of Object.entries(state.heroes||{})){
      for(const tier of [3,5,8]){
        const rk=`retro:${hero}:${tier}`;
        if((h.claimed||[]).includes(tier)&&masteryTier(int(h.xp))>=tier&&!state.receipts[rk]){
          state.receipts[rk]=now; retroGranted[`${hero}:${tier}`]=grantReward(hero,tier);
        }
      }
    }
    if(Object.keys(retroGranted).length){
      await tx.put("guild_members",uid,member); await tx.put("guilds",stateId,state);
    }
    const view=extra=>({ok:true,mastery:{heroes:state.heroes,shardBoxes:int(state.shardBoxes),
      thresholds:MASTERY_XP,matchThresholds:MASTERY_MATCHES,rewards:MASTERY_REWARDS},wallet:{silver:int(member.silver),gold:int(member.gold),
      tickets:int(member.tickets),skinTickets:int(member.skinTickets)},
      ...(Object.keys(retroGranted).length?{retroGranted}:{}),...extra});
    if(input.action==="mastery_match_xp"){ // nội bộ server
      const key=String(input.matchId||""), hero=String(int(input.heroId));
      let grantedXP=0, lossCountToday=0;
      if(key&&hero!=="0"&&!state.receipts[key]){ state.receipts[key]=1;
        const h=state.heroes[hero]||={xp:0,claimed:[]};
        let xp=Number.isFinite(input.masteryXP)?Math.max(0,Math.min(1000,Math.floor(input.masteryXP))):(input.won?35:15);
        // Phanh farm thua: cùng tướng/ngày VN thua 1-3 đủ, 4-6 một nửa (làm tròn xuống), 7+ 0. Thắng đủ.
        if(!input.won&&xp>0){
          const day=new Date(now+7*3600000).toISOString().slice(0,10);
          state.lossDay=state.lossDay||{};
          for(const [id,rec] of Object.entries(state.lossDay)) if(rec?.day!==day) delete state.lossDay[id];
          const rec=state.lossDay[hero]?.day===day?state.lossDay[hero]:{day,count:0};
          rec.count=int(rec.count)+1; state.lossDay[hero]=rec; lossCountToday=rec.count;
          if(rec.count>=7) xp=0; else if(rec.count>=4) xp=Math.floor(xp/2);
        }
        grantedXP=xp;
        h.xp=Math.min(MASTERY_XP_CAP,int(h.xp)+xp);
        await tx.put("guilds",stateId,state); }
      return view({grantedXP,lossCountToday});
    }
    if(input.action==="mastery_claim"){
      const hero=String(int(input.heroId)), tier=int(input.tier), h=state.heroes[hero];
      if(!h||tier<2||tier>10) fail("Mốc Công Huân không hợp lệ.");
      if(masteryTier(int(h.xp))<tier) fail("Chưa đạt mốc Công Huân này.");
      if(h.claimed.includes(tier)) return view({duplicate:true,granted:{}});
      h.claimed.push(tier);
      // Claim thường bậc 3/5/8 ghi luôn biên lai retro để bù hồi tố không cấp lần hai.
      if([3,5,8].includes(tier)) state.receipts[`retro:${hero}:${tier}`]=now;
      const granted=grantReward(hero,tier);
      await tx.put("guild_members",uid,member); await tx.put("guilds",stateId,state);
      return view({duplicate:false,granted});
    }
    if(input.action==="mastery_open_box"){
      const hero=String(int(input.heroId));
      if(int(state.shardBoxes)<=0) fail("Không còn hộp mảnh Công Huân.");
      state.shardBoxes=int(state.shardBoxes)-1;
      member.shards=member.shards||{}; member.shards[hero]=int(member.shards[hero])+20;
      await tx.put("guild_members",uid,member); await tx.put("guilds",stateId,state);
      return view({granted:{shards:20}});
    }
    return view({});
  });
}
