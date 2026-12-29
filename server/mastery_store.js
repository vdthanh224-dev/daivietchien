import { createHash } from "node:crypto";
import { HERO_POOL_100 } from "./hero_pool_100.js";
// Công Huân tướng phía server (thẻ #15, thiết kế Hộ Bộ Tể Tướng xét ĐẠT 2026-12-29):
// bậc 1-10 đếm trận đủ điều kiện thật, tổng 5.000 trận cùng tướng (Thành chốt).
// Trận đủ điều kiện = 1, thắng/thua/mọi chế độ như nhau; phanh farm thua và
// thắng lặp cùng nhóm đối thủ tính 0,5 rồi 0. Tiến độ lưu nửa trận (matches2).
export const MASTERY_MATCHES = [0,25,100,250,550,1050,1800,2750,3850,5000];
export const MASTERY_XP = MASTERY_MATCHES.map(m=>m*25); // ngưỡng XP cũ, giữ tương thích view/test
export const MASTERY_XP_CAP = MASTERY_XP[9];
export const masteryTier = xp => { let t=1; MASTERY_XP.forEach((v,i)=>{ if(xp>=v) t=i+1; }); return t; };
export const masteryTierForMatches = matches => { let t=1; MASTERY_MATCHES.forEach((v,i)=>{ if(matches>=v) t=i+1; }); return t; };
// Bảng thưởng mới (một nguồn: claim/view/hồi tố cùng đọc).
export const MASTERY_REWARDS = {
  2:{shards:10,silver:500}, 3:{shards:10,silver:1000}, 4:{shards:15,silver:2000},
  5:{shards:20,silver:3000,tickets:1}, 6:{shards:25,silver:5000,materials:{ngoc_ty:1}},
  7:{shards:30,silver:7500,skinTickets:1}, 8:{shards:40,silver:10000,tickets:2},
  9:{shards:50,silver:15000,skinTickets:2,materials:{ngoc_ty:2}},
  10:{shards:60,silver:30000,tickets:3,materials:{ngoc_ty:3},shardBoxes60:1},
};
// Bảng thưởng cũ để bù chênh lệch hồi tố retro2.
export const MASTERY_REWARDS_OLD = {
  2:{shards:10}, 3:{silver:750,shards:5}, 4:{silver:1000},
  5:{tickets:1,silver:1500}, 6:{shards:15}, 7:{skinTickets:1},
  8:{silver:2000,shards:20}, 9:{materials:{ngoc_ty:1},silver:2500}, 10:{shardBoxes:1},
};
// Điểm quân hàm theo bậc tướng, cộng giảm dần, trần 600 (thay trường chết congHuanXp).
export const MASTERY_RANK_POINTS = [0,2,5,10,18,30,45,65,90,120];
export function masteryRankPoints(heroes){
  const pts=Object.entries(heroes||{}).filter(([id])=>POOL_IDS.has(Number(id)))
    .map(([,h])=>MASTERY_RANK_POINTS[masteryTierForMatches((h?.matches2||0)/2)-1]||0)
    .filter(p=>p>0).sort((a,b)=>b-a);
  const total=pts.reduce((s,p,i)=>s+p*(i===0?1:i<5?0.5:0.25),0);
  return Math.min(600,Math.floor(total));
}
const POOL_IDS=new Set(HERO_POOL_100.map(e=>Number(e.heroId)).filter(id=>id>0));
export const isMasteryHero = id => POOL_IDS.has(id);
const cleanInt=v=>(Number.isSafeInteger(v)&&v>=0?v:0);
const heroIdOf=v=>{
  if(typeof v==="number"&&Number.isSafeInteger(v)) return v;
  if(typeof v==="string"&&/^[0-9]+$/.test(v)) return Number(v);
  return 0;
};
const fail=m=>{throw new Error(m)};
const dayVN=now=>new Date(now+7*3600000).toISOString().slice(0,10);
const weekVN=now=>Math.floor((now+7*3600000)/(7*86400000));

function normalizeState(state){
  if(!state||typeof state!=="object"||Array.isArray(state)) state={};
  if(!state.heroes||typeof state.heroes!=="object"||Array.isArray(state.heroes)) state.heroes={};
  if(!state.receipts||typeof state.receipts!=="object"||Array.isArray(state.receipts)) state.receipts={};
  state.shardBoxes=cleanInt(state.shardBoxes);
  state.shardBoxes60=cleanInt(state.shardBoxes60);
  state.pendingRepeatBoxes=cleanInt(state.pendingRepeatBoxes);
  for(const [id,rec] of Object.entries(state.heroes)){
    const hero=heroIdOf(id);
    if(!hero||String(hero)!==id){ delete state.heroes[id]; continue; }
    const h=(rec&&typeof rec==="object"&&!Array.isArray(rec))?rec:{};
    if(!Number.isSafeInteger(h.matches2)){
      // Di trú XP cũ: trận tương đương = XP/25, giữ phần lẻ theo nửa trận.
      h.matches2=Math.min(10000,Math.floor(cleanInt(h.xp)/12.5));
    }
    h.matches2=Math.max(0,Math.min(20000,h.matches2));
    h.claimed=[...new Set((Array.isArray(h.claimed)?h.claimed:[])
      .filter(t=>Number.isSafeInteger(t)&&t>=2&&t<=10))].sort((a,b)=>a-b);
    h.post10Box2=cleanInt(h.post10Box2)%500;
    delete h.xp;
    state.heroes[id]=h;
  }
  return state;
}
function normalizeMember(member){
  for(const k of ["silver","gold","tickets","skinTickets"]) member[k]=cleanInt(member[k]);
  if(!member.shards||typeof member.shards!=="object"||Array.isArray(member.shards)) member.shards={};
  for(const [k,v] of Object.entries(member.shards)){
    const n=cleanInt(v); if(n) member.shards[k]=n; else delete member.shards[k];
  }
  if(!member.materials||typeof member.materials!=="object"||Array.isArray(member.materials)) member.materials={};
  for(const [k,v] of Object.entries(member.materials)){
    const n=cleanInt(v); if(n) member.materials[k]=n; else delete member.materials[k];
  }
  return member;
}
function diffReward(newR,oldR){
  const d={};
  for(const k of ["shards","silver","tickets","skinTickets","shardBoxes","shardBoxes60"]){
    const v=(newR?.[k]||0)-(oldR?.[k]||0); if(v>0) d[k]=v;
  }
  const ngoc=(newR?.materials?.ngoc_ty||0)-(oldR?.materials?.ngoc_ty||0);
  if(ngoc>0) d.materials={ngoc_ty:ngoc};
  return d;
}

export async function masteryAction(db,user,input,now=Date.now()){
  const uid=user.$id, stateId="mh_"+createHash("sha256").update("mastery|"+uid).digest("hex").slice(0,24);
  return db.transaction(async tx=>{
    let state=await tx.get("guilds",stateId).catch(()=>null);
    let member=normalizeMember(await tx.get("guild_members",uid).catch(()=>null)||{name:user.name||"Người chơi"});
    if(!state){ state={heroes:{},receipts:{},shardBoxes:0,shardBoxes60:0};
      const old=user.prefs?.heroMastery||{};
      for(const [id,rec] of Object.entries(old))
        if(isMasteryHero(heroIdOf(id)))
          state.heroes[String(heroIdOf(id))]={matches2:0,claimed:(Array.isArray(rec?.c)?rec.c:[]).filter(t=>t>=2&&t<=10)};
    }
    state=normalizeState(state);
    const grantReward=(hero,r)=>{
      const granted={};
      if(r.silver){member.silver+=r.silver;granted.silver=r.silver;}
      if(r.tickets){member.tickets+=r.tickets;granted.tickets=r.tickets;}
      if(r.skinTickets){member.skinTickets+=r.skinTickets;granted.skinTickets=r.skinTickets;}
      if(r.shards){member.shards[hero]=cleanInt(member.shards[hero])+r.shards;granted.shards=r.shards;}
      if(r.materials?.ngoc_ty){member.materials.ngoc_ty=cleanInt(member.materials.ngoc_ty)+r.materials.ngoc_ty;granted.materials={ngoc_ty:r.materials.ngoc_ty};}
      if(r.shardBoxes){state.shardBoxes+=r.shardBoxes;granted.shardBoxes=r.shardBoxes;}
      if(r.shardBoxes60){state.shardBoxes60+=r.shardBoxes60;granted.shardBoxes60=r.shardBoxes60;}
      return granted;
    };
    // Hồi tố retro2: bậc đã nhận theo bảng cũ được bù chênh lệch dương một lần.
    const retroGranted={};
    for(const [hero,h] of Object.entries(state.heroes)){
      if(!isMasteryHero(Number(hero))) continue;
      const tier=masteryTierForMatches(h.matches2/2);
      for(const t of h.claimed){
        if(tier<t) continue;
        const rk=`retro2:${hero}:${t}`;
        if(state.receipts[rk]) continue;
        const oldRk=`retro:${hero}:${t}`;
        // Đã claimed = đã nhận bảng cũ (hoặc đã bù retro cũ): chỉ bù chênh lệch,
        // không cấp trọn bảng mới lần hai.
        let due=diffReward(MASTERY_REWARDS[t],MASTERY_REWARDS_OLD[t]);
        const oldGranted=state.receipts[oldRk]?.granted;
        if(oldGranted&&typeof oldGranted==="object") due=diffReward(due,oldGranted);
        const granted=grantReward(hero,due);
        state.receipts[rk]={at:now,granted};
        if([3,5,8].includes(t)&&!state.receipts[oldRk]) state.receipts[oldRk]={at:now,granted,via:"retro2"};
        if(Object.keys(granted).length) retroGranted[`${hero}:${t}`]=granted;
      }
    }
    // Hộp lặp sau bậc 10: trần 1/tuần, hộp chờ được thả khi sang tuần.
    const wk=weekVN(now);
    if(state.boxWeek!==wk){ state.boxWeek=wk; state.boxesThisWeek=0; }
    state.boxesThisWeek=cleanInt(state.boxesThisWeek);
    while(state.pendingRepeatBoxes>0&&state.boxesThisWeek<1){
      state.pendingRepeatBoxes--; state.boxesThisWeek++; state.shardBoxes++;
    }
    const heroView=([hero,h])=>{
      const inPool=isMasteryHero(Number(hero));
      const matches=h.matches2/2, tier=inPool?masteryTierForMatches(matches):1;
      const next=tier<10?MASTERY_MATCHES[tier]:null;
      return [hero,{matches,tier,inPool,rankPoints:inPool?MASTERY_RANK_POINTS[tier-1]:0,
        xp:Math.min(MASTERY_XP_CAP,Math.floor(matches*25)),
        matchesToNext:next===null?0:next-matches,
        progressPct:next===null?100:Math.floor(100*(matches-MASTERY_MATCHES[tier-1])/(next-MASTERY_MATCHES[tier-1])),
        claimableTiers:inPool?[2,3,4,5,6,7,8,9,10].filter(t=>t<=tier&&!h.claimed.includes(t)):[],
        claimed:h.claimed,nextReward:next===null?null:MASTERY_REWARDS[tier+1],
        post10BoxMatches:h.post10Box2/2,post10BoxTarget:250}];
    };
    const rankPoints=masteryRankPoints(state.heroes);
    member.masteryRankPoints=rankPoints;
    const view=extra=>({ok:true,mastery:{
      heroes:Object.fromEntries(Object.entries(state.heroes).map(heroView)),
      shardBoxes:state.shardBoxes,shardBoxes60:state.shardBoxes60,
      pendingRepeatBoxes:state.pendingRepeatBoxes,
      thresholds:MASTERY_XP,matchThresholds:MASTERY_MATCHES,rewards:MASTERY_REWARDS,
      rankPoints,rankPointsCap:600},
      wallet:{silver:member.silver,gold:member.gold,tickets:member.tickets,skinTickets:member.skinTickets},
      ...(Object.keys(retroGranted).length?{retroGranted}:{}),...extra});
    const save=async()=>{ await tx.put("guild_members",uid,member); await tx.put("guilds",stateId,state); };

    if(input.action==="mastery_match_xp"||input.action==="mastery_match"){ // nội bộ server
      const key=typeof input.matchId==="string"?input.matchId.trim():"";
      const hero=heroIdOf(input.heroId);
      let gain2=0, reason="";
      const tierBefore=hero&&state.heroes[String(hero)]?masteryTierForMatches(state.heroes[String(hero)].matches2/2):1;
      if(!key) reason="missing_match_id";
      else if(!hero||!isMasteryHero(hero)) reason="hero_outside_pool";
      else if(input.eligible===false) reason=input.reason||"not_eligible";
      else if(state.receipts[key]) reason="duplicate";
      else{
        state.receipts[key]=now;
        const h=state.heroes[String(hero)]||={matches2:0,claimed:[],post10Box2:0};
        const day=dayVN(now);
        if(!state.day||state.day.day!==day) state.day={day,loss:{},opp:{}};
        gain2=2;
        if(input.won!==true){
          const c=cleanInt(state.day.loss[hero])+1; state.day.loss[hero]=c;
          if(c>=7){gain2=0;reason="loss_brake";} else if(c>=4){gain2=1;reason="loss_brake_half";}
        }else{
          const oppKey=(typeof input.opponentKey==="string"&&input.opponentKey)?input.opponentKey:"npc";
          const c=cleanInt(state.day.opp[oppKey])+1; state.day.opp[oppKey]=c;
          if(c>=7){gain2=0;reason="repeat_opponent";} else if(c>=4){gain2=1;reason="repeat_opponent_half";}
        }
        const before2=h.matches2;
        h.matches2=Math.min(10000,h.matches2+gain2);
        const applied2=h.matches2-before2;
        if(before2>=10000&&gain2>0){
          h.post10Box2+=gain2;
          while(h.post10Box2>=500){ h.post10Box2-=500; state.pendingRepeatBoxes++; }
          while(state.pendingRepeatBoxes>0&&state.boxesThisWeek<1){
            state.pendingRepeatBoxes--; state.boxesThisWeek++; state.shardBoxes++;
          }
        }
        // Tỉa biên lai trận cũ, giữ biên lai hồi tố.
        const matchKeys=Object.keys(state.receipts).filter(k=>!k.startsWith("retro"));
        if(matchKeys.length>10000){
          matchKeys.sort((a,b)=>(Number(state.receipts[a])||0)-(Number(state.receipts[b])||0));
          for(const k of matchKeys.slice(0,matchKeys.length-10000)) delete state.receipts[k];
        }
        await save();
        const tierAfter=masteryTierForMatches(h.matches2/2);
        const gain2Total=before2>=10000?gain2:applied2;
        return view({masteryGain:gain2Total/2,masteryGain2:gain2Total,grantedXP:gain2Total/2*25,
          masteryReason:reason,tierBefore,tierAfter,lossCountToday:cleanInt(state.day.loss[hero])});
      }
      await save();
      return view({masteryGain:0,masteryGain2:0,grantedXP:0,masteryReason:reason,tierBefore,tierAfter:tierBefore});
    }
    if(input.action==="mastery_claim"){
      const hero=heroIdOf(input.heroId), tier=Number.isSafeInteger(input.tier)?input.tier:0;
      const h=state.heroes[String(hero)];
      if(!hero||!isMasteryHero(hero)||!h||tier<2||tier>10) fail("Mốc Công Huân không hợp lệ.");
      if(masteryTierForMatches(h.matches2/2)<tier) fail("Chưa đạt mốc Công Huân này.");
      if(h.claimed.includes(tier)){ await save(); return view({duplicate:true,granted:{}}); }
      h.claimed.push(tier); h.claimed.sort((a,b)=>a-b);
      state.receipts[`retro2:${hero}:${tier}`]={at:now,granted:{},via:"claim_new_table"};
      if([3,5,8].includes(tier)) state.receipts[`retro:${hero}:${tier}`]={at:now,granted:{},via:"claim_new_table"};
      const granted=grantReward(String(hero),MASTERY_REWARDS[tier]);
      await save();
      return view({duplicate:false,granted});
    }
    if(input.action==="mastery_open_box"){
      const hero=heroIdOf(input.heroId);
      if(!hero||!isMasteryHero(hero)) fail("Hộp mảnh chỉ mở vào tướng thuộc danh sách 100.");
      const size=input.boxSize===60?60:20;
      if(size===60){
        if(state.shardBoxes60<=0) fail("Không còn hộp mảnh Công Huân 60.");
        state.shardBoxes60--;
      }else{
        if(state.shardBoxes<=0) fail("Không còn hộp mảnh Công Huân.");
        state.shardBoxes--;
      }
      member.shards[String(hero)]=cleanInt(member.shards[String(hero)])+size;
      await save();
      return view({granted:{shards:size,heroId:hero}});
    }
    await save();
    return view({});
  });
}
