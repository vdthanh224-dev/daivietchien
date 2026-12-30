import { ENABLED_MODE_IDS } from "./functions/game-engine/src/modeRegistry.js";
// Danh mục lịch sử chỉ hiện chế độ đang mở; Chiến Dịch đã tách khỏi game
// nên campaign_1v1 ẩn khỏi catalog (dữ liệu cũ vẫn giữ ở unknownBuckets).
export const MATCH_HISTORY_MODES = [...ENABLED_MODE_IDS];
const clean=(v,n=64)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g,"").slice(0,n);
const num=v=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.round(n*100)/100):0;};
export function normalizeHistoryMode(mode){return MATCH_HISTORY_MODES.includes(mode)?mode:"";}
// G04: ghe boss (bot_boss/bot_guild_boss, actor_kind="boss", boss=true,
// bossId/boss_id) giu ten boss, khong huy hieu NPC/lai lich, khong phai human.
// Khop is_boss_slot client CT0011. Nhan dien bang co/uid, khong parse ten.
export function isBossSeat(p){
  if(!p||typeof p!=="object")return false;
  const uid=String(p.userId??p.user_id??p.uid??p.accountId??"");
  if(uid==="bot_boss"||uid==="bot_guild_boss")return true;
  if(p.boss===true||clean(p.actor_kind,16).toLowerCase()==="boss")return true;
  const bossId=p.bossId??p.boss_id;
  return bossId!=null&&String(bossId).trim()!=="";
}
export function sanitizeMatchHistoryEntry(raw){
  if(!raw||typeof raw!=="object")return null;
  const mode=normalizeHistoryMode(clean(raw.mode,32)); if(!mode)return null;
  const result=["win","loss","draw"].includes(raw.result)?raw.result:(raw.result==="won"?"win":raw.result==="lost"?"loss":"");
  if(!result)return null;
  const lineup=Array.isArray(raw.lineup)?raw.lineup.slice(0,8).map(p=>{const boss=isBossSeat(p);const npc=!boss&&!!p?.isAI;return {
    seat:Math.max(0,Math.min(8,Number(p?.seat)||0)),side:clean(p?.side,24),role:clean(p?.role,24),
    name:clean(p?.name,48),heroId:clean(p?.heroId,32),heroName:clean(p?.heroName,48),isAI:!!p?.isAI,
    actor_kind:boss?"boss":npc?"npc":"human",npc_id:npc?clean(p?.npc_id||p?.npcId,40)||null:null,
    badge:npc?"NPC":null,chuc_vai:npc?clean(p?.chuc_vai,40)||null:null,
    lai_lich:npc?clean(p?.lai_lich,160)||null:null,
    disclaimer:npc?clean(p?.disclaimer,120)||null:null,social:null,
    stats:p?.stats&&typeof p.stats==="object"?{damageDealt:num(p.stats.damageDealt),healingDone:num(p.stats.healingDone),kills:num(p.stats.kills),cardsPlayed:num(p.stats.cardsPlayed),mvpScore:num(p.stats.mvpScore),isMvp:!!p.stats.isMvp}:null
  };}).filter(p=>p.seat>0):[];
  const _id=clean(raw.id||raw.matchId,96); if(!_id.includes(":"))return null; return {id:_id,at:Math.max(0,Number(raw.at)||0),mode,result,abandoned:!!raw.abandoned,
    heroId:clean(raw.heroId,32),heroName:clean(raw.heroName,48),
    stats:raw.stats&&typeof raw.stats==="object"?{damageDealt:num(raw.stats.damageDealt),healingDone:num(raw.stats.healingDone),kills:num(raw.stats.kills),cardsPlayed:num(raw.stats.cardsPlayed),mvpScore:num(raw.stats.mvpScore),isMvp:!!raw.stats.isMvp}:null,
    lineup};
}
export function matchHistoryOf(member){
  const out=Object.create(null); const src=member?.matchHistory&&typeof member.matchHistory==="object"?member.matchHistory:{};
  // Giữ bucket lạ nguyên trạng mọi kiểu (__proto__/constructor/object), null-prototype chống mất/pollute.
  for(const [mode,rows] of Object.entries(src)) if(!MATCH_HISTORY_MODES.includes(mode)) out[mode]=rows;
  for(const mode of MATCH_HISTORY_MODES){
    const rows=Array.isArray(src[mode])?src[mode]:[];
    out[mode]=rows.map(sanitizeMatchHistoryEntry).filter(Boolean).sort((a,b)=>a.at-b.at).slice(-50);
  }
  return out;
}
export function recordMatchHistory(member,raw){
  const entry=sanitizeMatchHistoryEntry(raw);
  if(!entry){ console.warn("[match_history] invalid settle entry mode=", clean(raw?.mode,32) || "(null)"); return {ok:false,duplicate:false}; }
  member.matchHistory=matchHistoryOf(member);
  const rows=member.matchHistory[entry.mode];
  if(entry.id&&rows.some(r=>r.id===entry.id))return {ok:true,duplicate:true,count:rows.length};
  rows.push(entry); rows.sort((a,b)=>a.at-b.at); member.matchHistory[entry.mode]=rows.slice(-50); const lt=member.matchHistoryLifetime&&typeof member.matchHistoryLifetime==="object"?member.matchHistoryLifetime:{}; const c=lt[entry.mode]&&typeof lt[entry.mode]==="object"?lt[entry.mode]:{matches:0,wins:0,losses:0,draws:0,abandoned:0}; c.matches++; if(entry.abandoned)c.abandoned++; else if(entry.result==="win")c.wins++; else if(entry.result==="loss")c.losses++; else c.draws++; lt[entry.mode]=c; member.matchHistoryLifetime=lt;
  return {ok:true,duplicate:false,count:member.matchHistory[entry.mode].length};
}
export function matchHistoryView(member){
  const byMode=matchHistoryOf(member), summary={}, all=[];
  for(const mode of MATCH_HISTORY_MODES){
    const rows=byMode[mode], wins=rows.filter(r=>r.result==="win").length, losses=rows.filter(r=>r.result==="loss").length, draws=rows.filter(r=>r.result==="draw").length;
    let streak=0; for(let i=rows.length-1;i>=0&&rows[i].result==="win"&&!rows[i].abandoned;i--)streak++;
    summary[mode]={mode,matches:rows.length,wins,losses,draws,abandoned:rows.filter(r=>r.abandoned).length,winRate:rows.length?Math.round(wins/rows.length*1000)/10:null,winStreak:streak};
    all.push(...rows);
  }
  all.sort((a,b)=>b.at-a.at);
  let streak=0; for(const r of all){if(r.result!=="win"||r.abandoned)break;streak++;}
  const unknownBuckets=Object.fromEntries(Object.entries(byMode).filter(([mode])=>!MATCH_HISTORY_MODES.includes(mode)));
  return {ok:true,modes:MATCH_HISTORY_MODES,summary,lifetime:member?.matchHistoryLifetime||{},history:all.slice(0,350),recent10:all.slice(0,10),overallWinStreak:streak,unknownBuckets,serverTime:Date.now()};
}
export function buildMatchHistoryEntry({matchId,mode,seat,state,result,abandoned=false,at=Date.now()}){
  if(!normalizeHistoryMode(clean(mode,32))) console.warn("[match_history] invalid settle mode", clean(mode,32), "matchId", clean(matchId,96));
  const rawStats=result?.statsBySeat||state?.matchStatsBySeat||{};
  const score=v=>(Number(v?.damageDealt)||0)+(Number(v?.healingDone)||0)+(Number(v?.kills)||0)*2+(Number(v?.cardsPlayed)||0)*0.25;
  const mvpSeat=Object.entries(rawStats).filter(([,v])=>score(v)>0).sort((a,b)=>score(b[1])-score(a[1])||Number(a[0])-Number(b[0]))[0]?.[0];
  const statsBySeat=Object.fromEntries(Object.entries(rawStats).map(([k,v])=>[k,{...v,mvpScore:Math.round(score(v)*100)/100,isMvp:v?.isMvp??String(k)===String(mvpSeat)}]));
  const lineup=(state?.players||[]).map(p=>({seat:p.seat,side:p.teamId||"",role:p.role||"",name:p.userName||p.generalName||"",heroId:String(p.heroId||""),heroName:p.generalName||"",isAI:!!p.isAI,
    userId:p.userId||p.accountId||"",boss:p.boss===true,bossId:p.bossId||p.boss_id||null,
    actor_kind:p.actor_kind||(p.isAI?"npc":"human"),npc_id:p.npc_id||null,badge:p.badge||null,
    chuc_vai:p.chuc_vai||null,lai_lich:p.lai_lich||null,disclaimer:p.disclaimer||null,
    stats:statsBySeat[p.seat]||statsBySeat[String(p.seat)]||null}));
  const own=(state?.players||[]).find(p=>p.seat===seat)||{};
  const winning=Array.isArray(result?.winningSeats)?result.winningSeats:[];
  return sanitizeMatchHistoryEntry({id:`${matchId}:${seat}`,at,mode,result:!winning.length?"draw":result?.isWinner?"win":"loss",abandoned,
    heroId:String(own.heroId||""),heroName:own.generalName||"",stats:statsBySeat[seat]||statsBySeat[String(seat)]||null,lineup});
}
