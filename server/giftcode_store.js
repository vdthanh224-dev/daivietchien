import { createHash } from "node:crypto";
export const giftHash = code => createHash("sha256").update("gift|" + String(code || "").trim().toUpperCase()).digest("hex");
const isAdmin=u=>(u.labels||[]).some(l=>String(l).toLowerCase()==="admin");
const clamp=(v,max)=>Math.min(max,Math.max(0,Math.floor(Number(v)||0)));
function parseReward(r){
 if(r&&typeof r==="object")return{silver:clamp(r.silver,1000000),gold:clamp(r.gold,100000),tickets:clamp(r.tickets,1000),skinTickets:clamp(r.skinTickets,1000)};
 const s=String(r||"").toLowerCase(); const num=re=>{const m=s.match(re);return m?Number(m[1].replace(/[.,]/g,"")):0};
 return{silver:clamp(num(/(\d[\d.,]*)\s*(?:bạc|silver)/),1000000),gold:clamp(num(/(\d[\d.,]*)\s*(?:kim cương|kc|gold)/),100000),
 tickets:clamp(num(/(\d[\d.,]*)\s*(?:vé tướng|vé triệu hồi|ticket)/),1000),skinTickets:clamp(num(/(\d[\d.,]*)\s*(?:vé skin|vé trang phục)/),1000)};
}
const summary=g=>[g.silver?`+${g.silver} Bạc`:"",g.gold?`+${g.gold} Kim Cương`:"",g.tickets?`+${g.tickets} Vé Tướng`:"",g.skinTickets?`+${g.skinTickets} Vé Skin`:""].filter(Boolean).join(", ")||"Phần quà đặc biệt";
export async function giftcodeAction(db,user,input,now=Date.now()){
 return db.transaction(async tx=>{
  const state=await tx.get("guilds","giftcodes_v1")||{codes:{}}; state.codes||={};
  if(input.action==="giftcode_admin_view"||input.action==="giftcode_admin_set"){
   if(!isAdmin(user))throw new Error("forbidden");
   if(input.action==="giftcode_admin_set"){
    const code=String(input.code||"").trim().toUpperCase(); if(!code||code.length>64)throw new Error("invalid");
    const grant=parseReward(input.reward??input.grant);
    if(!Object.values(grant).some(v=>v>0))throw new Error("invalid_reward");
    const h=giftHash(code); const old=state.codes[h]||{};
    state.codes[h]={...old,code,grant,reward:summary(grant),expiresAt:input.expiresAt?Number(input.expiresAt):(old.expiresAt||0),
      maxUses:input.maxUses!==undefined?clamp(input.maxUses,1000000):(old.maxUses||0),active:input.active!==false,redeemedBy:old.redeemedBy||[],updatedAt:now};
    await tx.put("guilds","giftcodes_v1",state);
    return{ok:true,code,reward:summary(grant),grant,expiresAt:state.codes[h].expiresAt,maxUses:state.codes[h].maxUses,active:state.codes[h].active};
   }
   const list=Object.values(state.codes).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
   const cur=list.find(e=>e.active!==false)||list[0]||{};
   return{ok:true,code:cur.code||"",reward:cur.reward||summary(cur.grant||{}),codes:list.map(e=>({code:e.code||"",reward:e.reward||summary(e.grant||{}),grant:e.grant,expiresAt:e.expiresAt||0,maxUses:e.maxUses||0,used:(e.redeemedBy||[]).length,active:e.active!==false}))};
  }
  if(input.action!=="giftcode_redeem")throw new Error("invalid");
  state.attempts||={}; const att=(state.attempts[user.$id]||[]).filter(t=>now-t<600000);
  if(att.length>=10){state.attempts[user.$id]=att;await tx.put("guilds","giftcodes_v1",state);throw new Error("rate_limited");}
  const entry=state.codes[giftHash(input.code)];
  const fail=async e=>{att.push(now);state.attempts[user.$id]=att;await tx.put("guilds","giftcodes_v1",state);throw new Error(e)};
  if(!entry||entry.active===false)await fail("invalid");
  if(entry.expiresAt&&now>entry.expiresAt)await fail("expired");
  entry.redeemedBy||=[];
  if(entry.redeemedBy.includes(user.$id))throw new Error("already_redeemed");
  if(entry.maxUses&&entry.redeemedBy.length>=entry.maxUses)await fail("exhausted");
  entry.redeemedBy.push(user.$id);
  const m=await tx.get("guild_members",user.$id)||{}; const g=parseReward(entry.grant);
  m.silver=(m.silver||0)+g.silver;m.gold=(m.gold||0)+g.gold;m.tickets=(m.tickets||0)+g.tickets;m.skinTickets=(m.skinTickets||0)+g.skinTickets;
  await tx.put("guilds","giftcodes_v1",state);await tx.put("guild_members",user.$id,m);
  return{ok:true,granted:g,summary:summary(g),walletDelta:g,wallet:{silver:m.silver,gold:m.gold,tickets:m.tickets,skinTickets:m.skinTickets}};
 });
}
