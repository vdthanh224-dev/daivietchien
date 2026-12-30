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
// #54 mốc chạm 250 trận: chỉ danh hiệu chữ, không thưởng kinh tế, trần 5.000.
// Đúng mốc 250 = đã chạm 1, mốc kế 500; chạm trần next/to = null (không phải 0).
export const TOUCHPOINT_EVERY=250;
export function touchpointFields(matches){
  const m=Math.max(0,Math.min(5000,Number(matches)||0));
  const reached=Math.floor(m/TOUCHPOINT_EVERY);
  if(m>=5000) return {touchpointEvery:TOUCHPOINT_EVERY,touchpointsReached:reached,
    nextTouchpointAt:null,matchesToTouchpoint:null};
  const next=(reached+1)*TOUCHPOINT_EVERY;
  return {touchpointEvery:TOUCHPOINT_EVERY,touchpointsReached:reached,
    nextTouchpointAt:next,matchesToTouchpoint:next-m};
}
// #54 lý do phanh: chỉ 4 mã phanh có câu; mã khác rỗng để client ẩn dòng.
// Câu không chứa "ngày mới" (client tự thêm câu reset, chứa sẵn sẽ trùng).
export const BRAKE_REASON_TEXT=Object.freeze({
  loss_brake_half:"Thua lặp cùng tướng hôm nay nên trận này chỉ tính nửa trận Công Huân.",
  loss_brake:"Thua lặp cùng tướng hôm nay đã tới giới hạn nên trận này không tính Công Huân.",
  repeat_opponent_half:"Thắng lặp cùng đối thủ hôm nay nên trận này chỉ tính nửa trận Công Huân.",
  repeat_opponent:"Thắng lặp cùng đối thủ hôm nay đã tới giới hạn nên trận này không tính Công Huân.",
});
export const reasonTextFor=code=>BRAKE_REASON_TEXT[code]||"";
// opponentKind do server suy từ phòng đấu (settle), không tin client khai.
// Thiếu kind + có opponentKey = human; thiếu cả hai = npc (settle cũ);
// kind rác = human (fail-closed chống farm nấp sau bot/Boss).
export function normalizeOpponentKind(input={}){
  const kind=input?.opponentKind;
  if(kind==="npc"||kind==="boss"||kind==="human") return kind;
  if(kind===undefined||kind===null||kind==="")
    return input?.opponentKey?"human":"npc";
  return "human";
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
// Allowlist Công Huân (#54): client chỉ được 4 action; ghi trận là nội bộ
// server (settle chốt trận). Quyền nội bộ nằm ở opts do code server truyền,
// KHÔNG đọc từ input — client khai internal/origin trong JSON vẫn bị chặn.
export const CLIENT_MASTERY_ACTIONS=Object.freeze(["mastery_view","mastery_claim","mastery_claim_all","mastery_open_box"]);
export const INTERNAL_MASTERY_ACTIONS=Object.freeze(["mastery_match_xp","mastery_match"]);
export const masteryClientRouteAllowed=action=>typeof action==="string"&&CLIENT_MASTERY_ACTIONS.includes(action);
function assertMasteryActionAllowed(input,opts){
  const action=input&&typeof input==="object"?input.action:undefined;
  const allowed=opts?.internal===true?INTERNAL_MASTERY_ACTIONS:CLIENT_MASTERY_ACTIONS;
  if(typeof action!=="string"||!allowed.includes(action)){
    const e=new Error("Công Huân chỉ do máy chủ ghi khi chốt trận.");
    e.code="mastery_action_forbidden"; e.status=403; throw e;
  }
}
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

export async function masteryAction(db,user,input,now=Date.now(),opts={}){
  assertMasteryActionAllowed(input,opts); // trước transaction: action bị chặn không gây retro/thả hộp/save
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
        post10BoxMatches:h.post10Box2/2,post10BoxTarget:250,
        ...touchpointFields(matches)}];
    };
    const view=extra=>({ok:true,mastery:{
      contractVersion:1,
      capabilities:{touchpoint:true,reasonText:true,npcBossBrakeExempt:true,claimAll:true},
      touchpointEvery:TOUCHPOINT_EVERY,
      heroes:Object.fromEntries(Object.entries(state.heroes).map(heroView)),
      shardBoxes:state.shardBoxes,shardBoxes60:state.shardBoxes60,
      pendingRepeatBoxes:state.pendingRepeatBoxes,
      thresholds:MASTERY_XP,matchThresholds:MASTERY_MATCHES,rewards:MASTERY_REWARDS,
      rankPoints:masteryRankPoints(state.heroes),rankPointsCap:600,
      rankPointsCapIsTheoretical:true,
      rankPointsCapNote:"Trần 600 là trần lý thuyết; điểm thật cộng giảm dần theo số tướng đạt bậc.",
      // View thường không mang lý do cũ; nhánh trận ghi đè qua extra.
      masteryReason:extra?.masteryReason||"",
      masteryReasonText:extra?.masteryReasonText||"",
      masteryReasonHeroId:extra?.masteryReasonHeroId||0},
      wallet:{silver:member.silver,gold:member.gold,tickets:member.tickets,skinTickets:member.skinTickets},
      masteryReason:"",masteryReasonText:"",masteryReasonHeroId:0,
      ...(Object.keys(retroGranted).length?{retroGranted}:{}),...extra});
    const save=async()=>{ member.masteryRankPoints=masteryRankPoints(state.heroes);
      await tx.put("guild_members",uid,member); await tx.put("guilds",stateId,state); };

    if(input.action==="mastery_match_xp"||input.action==="mastery_match"){ // nội bộ server
      const rawKey=typeof input.matchId==="string"?input.matchId.trim():"";
      // Namespace biên lai trận: matchId không đè/khóa biên lai retro:/box:.
      const key=/^[^\s\u0000-\u001f\u007f]{1,128}$/u.test(rawKey)?"match:"+rawKey:"";
      const hero=heroIdOf(input.heroId);
      let gain2=0, reason="";
      const tierBefore=hero&&state.heroes[String(hero)]?masteryTierForMatches(state.heroes[String(hero)].matches2/2):1;
      if(!rawKey) reason="missing_match_id";
      else if(!key) reason="invalid_match_id";
      else if(!hero||!isMasteryHero(hero)) reason="hero_outside_pool";
      else if(input.eligible===false) reason=input.reason||"not_eligible";
      else if(state.receipts[key]||typeof state.receipts[rawKey]==="number") reason="duplicate"; // số = biên lai trận cũ chưa namespace
      else{
        state.receipts[key]=now;
        const h=state.heroes[String(hero)]||={matches2:0,claimed:[],post10Box2:0};
        const day=dayVN(now);
        if(!state.day||state.day.day!==day) state.day={day,loss:{},opp:{}};
        if(!state.day.loss||typeof state.day.loss!=="object") state.day.loss={};
        if(!state.day.opp||typeof state.day.opp!=="object") state.day.opp={};
        gain2=2;
        if(input.won!==true){
          const c=cleanInt(state.day.loss[hero])+1; state.day.loss[hero]=c;
          if(c>=7){gain2=0;reason="loss_brake";} else if(c>=4){gain2=1;reason="loss_brake_half";}
        }else if(normalizeOpponentKind(input)==="human"){
          const oppKey=(typeof input.opponentKey==="string"&&input.opponentKey)?input.opponentKey:"unknown";
          const c=cleanInt(state.day.opp[oppKey])+1; state.day.opp[oppKey]=c;
          if(c>=7){gain2=0;reason="repeat_opponent";} else if(c>=4){gain2=1;reason="repeat_opponent_half";}
        }
        // Thắng npc/boss: gain đủ 1, reason rỗng, không tăng bộ đếm lặp đối thủ.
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
        // Bỏ trần tỉa biên lai: xóa biên lai cũ là mở lại cấp đôi khi replay
        // matchId cũ. Biên lai giữ vô hạn; nếu sau này cần nén sổ, phải giữ
        // tombstone/hash chống replay, không xóa trần trụi.
        await save();
        const tierAfter=masteryTierForMatches(h.matches2/2);
        const gain2Total=before2>=10000?gain2:applied2;
        const masteryReasonText=reasonTextFor(reason);
        return view({masteryGain:gain2Total/2,masteryGain2:gain2Total,
          masteryGranted:gain2Total/2*25,grantedXP:gain2Total/2*25,
          masteryReason:reason,masteryReasonText,
          masteryReasonHeroId:masteryReasonText?hero:0,
          tierBefore,tierAfter,lossCountToday:cleanInt(state.day?.loss?.[hero])});
      }
      await save();
      const masteryReasonText=reasonTextFor(reason);
      return view({masteryGain:0,masteryGain2:0,masteryGranted:0,grantedXP:0,
        masteryReason:reason,masteryReasonText,
        masteryReasonHeroId:masteryReasonText?hero:0,tierBefore,tierAfter:tierBefore});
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
    if(input.action==="mastery_claim_all"){
      let heroIds;
      if(input.heroId!==undefined&&input.heroId!==null&&input.heroId!==""){
        const hero=heroIdOf(input.heroId);
        if(!hero||!isMasteryHero(hero)) fail("Mốc Công Huân không hợp lệ.");
        heroIds=[hero];
      }else{
        heroIds=Object.keys(state.heroes).map(Number).filter(isMasteryHero).sort((a,b)=>a-b);
      }
      const claimedList=[], granted={};
      const add=(k,v)=>{ if(v) granted[k]=(granted[k]||0)+v; };
      for(const hero of heroIds){
        const h=state.heroes[String(hero)];
        if(!h) continue; // tướng pool chưa có sổ = chưa đạt, bỏ qua
        const tier=masteryTierForMatches(h.matches2/2);
        for(let t=2;t<=tier;t++){
          if(h.claimed.includes(t)) continue;
          h.claimed.push(t); h.claimed.sort((a,b)=>a-b);
          // Biên lai như claim lẻ để retro2 không cấp đôi bậc vừa nhận.
          state.receipts[`retro2:${hero}:${t}`]={at:now,granted:{},via:"claim_all_new_table"};
          if([3,5,8].includes(t)) state.receipts[`retro:${hero}:${t}`]={at:now,granted:{},via:"claim_all_new_table"};
          const g=grantReward(String(hero),MASTERY_REWARDS[t]);
          claimedList.push({heroId:hero,tier:t,granted:g});
          add("silver",g.silver); add("tickets",g.tickets);
          add("skinTickets",g.skinTickets); add("shardBoxes",g.shardBoxes);
          add("shardBoxes60",g.shardBoxes60);
          if(g.shards){ granted.heroShards||={};
            granted.heroShards[String(hero)]=(granted.heroShards[String(hero)]||0)+g.shards; }
          if(g.materials?.ngoc_ty){ granted.materials||={};
            granted.materials.ngoc_ty=(granted.materials.ngoc_ty||0)+g.materials.ngoc_ty; }
        }
      }
      await save();
      // tickets/ví client đồng bộ từ wallet trong view, không cộng tay granted.
      return view({duplicate:claimedList.length===0,claimedList,granted});
    }
    if(input.action==="mastery_open_box"){
      const hero=heroIdOf(input.heroId);
      if(!hero||!isMasteryHero(hero)) fail("Hộp mảnh chỉ mở vào tướng thuộc danh sách 100.");
      if(input.boxSize!==undefined&&input.boxSize!==20&&input.boxSize!==60) fail("Hộp mảnh Công Huân không hợp lệ.");
      const size=input.boxSize===60?60:20;
      // Biên lai chống đôi theo requestId client đã gửi: retry cùng requestId
      // trả duplicate, không trừ hộp/cấp mảnh lần hai. Thiếu requestId giữ
      // tương thích client cũ; requestId rác thì fail-closed, không cấp.
      let boxKey="";
      if(input.requestId!==undefined){
        if(typeof input.requestId!=="string"||!/^[^\s\u0000-\u001f\u007f]{1,128}$/u.test(input.requestId.trim()))
          fail("Hộp mảnh Công Huân không hợp lệ.");
        boxKey="box:"+input.requestId.trim();
        const prior=state.receipts[boxKey];
        if(prior){ await save(); return view({duplicate:true,granted:prior.granted||{}}); }
      }
      if(size===60){
        if(state.shardBoxes60<=0) fail("Không còn hộp mảnh Công Huân 60.");
        state.shardBoxes60--;
      }else{
        if(state.shardBoxes<=0) fail("Không còn hộp mảnh Công Huân.");
        state.shardBoxes--;
      }
      member.shards[String(hero)]=cleanInt(member.shards[String(hero)])+size;
      const granted={shards:size,heroId:hero};
      if(boxKey) state.receipts[boxKey]={at:now,granted};
      await save();
      return view({duplicate:false,granted});
    }
    if(input.action==="mastery_view"){ await save(); return view({}); }
    fail("Thao tác Công Huân không hợp lệ."); // không tới được nhờ allowlist đầu hàm; giữ fail-closed thay vì view mặc định
  });
}
