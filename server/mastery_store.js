import { createHash } from "node:crypto";
// Công Huân tướng phía server: XP chỉ từ chốt trận, claimed biên lai.
// Không seed XP prefs; chỉ khóa claimed cũ để không nhận lại.
export const MASTERY_XP = [0,200,800,2000,4500,8500,14000,21000,29500,40000];
export const masteryTier = xp => { let t=1; MASTERY_XP.forEach((v,i)=>{ if(xp>=v) t=i+1; }); return t; };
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
    const view=extra=>({ok:true,mastery:{heroes:state.heroes,shardBoxes:int(state.shardBoxes),
      thresholds:MASTERY_XP},wallet:{silver:int(member.silver),gold:int(member.gold),
      tickets:int(member.tickets),skinTickets:int(member.skinTickets)},...extra});
    if(input.action==="mastery_match_xp"){ // nội bộ server
      const key=String(input.matchId||""), hero=String(int(input.heroId));
      if(key&&hero!=="0"&&!state.receipts[key]){ state.receipts[key]=1;
        const h=state.heroes[hero]||={xp:0,claimed:[]};
        h.xp=Math.min(40000,int(h.xp)+(input.won?35:15));
        await tx.put("guilds",stateId,state); }
      return view({});
    }
    if(input.action==="mastery_claim"){
      const hero=String(int(input.heroId)), tier=int(input.tier), h=state.heroes[hero];
      if(!h||tier<2||tier>10) fail("Mốc Công Huân không hợp lệ.");
      if(masteryTier(int(h.xp))<tier) fail("Chưa đạt mốc Công Huân này.");
      if(h.claimed.includes(tier)) return view({duplicate:true,granted:{}});
      h.claimed.push(tier); const granted={};
      if(tier===2){member.shards=member.shards||{};member.shards[hero]=int(member.shards[hero])+10;granted.shards=10;}
      if(tier===4){member.silver=int(member.silver)+1000;granted.silver=1000;}
      if(tier===6){member.shards=member.shards||{};member.shards[hero]=int(member.shards[hero])+15;granted.shards=15;}
      if(tier===7){member.skinTickets=int(member.skinTickets)+1;granted.skinTickets=1;}
      if(tier===9){member.materials=member.materials||{};member.materials.ngoc_ty=int(member.materials.ngoc_ty)+1;
        member.silver=int(member.silver)+2500;granted.materials={ngoc_ty:1};granted.silver=2500;}
      if(tier===10){state.shardBoxes=int(state.shardBoxes)+1;granted.shardBoxes=1;}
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
