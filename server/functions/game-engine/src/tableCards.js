import {getCardRule} from './cardRegistry.js';

const responses = new Set(['NULLIFY_PLAYED','DODGE_PARTIAL','DODGE_SUCCESS','AOE_DEFENDED',
  'DUEL_RESPOND','DUEL_RESPOND_PARTIAL','RESCUE_SUCCESS','RESCUE_ATTEMPT']);
const summary = card => Object.fromEntries(['id','name','suit','rank','category','subType','desc'].map(key=>[key,card[key]]));
const seats = (state,values) => [...new Set(values.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN))].filter(seat=>state.players.some(p=>p.seat===seat));

export function cardTableTargets(state,card,casterSeat,targetSeat=0) {
  if(card.recast)return [];
  const rule=getCardRule(card), alive=state.players.filter(p=>p.isAlive!==false&&p.hp>0);
  if(rule.resolver==='AOE')return alive.filter(p=>p.seat!==casterSeat).map(p=>p.seat);
  if(['HARVEST','HEAL_ALL'].includes(rule.resolver))return alive.filter(p=>rule.resolver!=='HEAL_ALL'||p.hp<p.maxHp).map(p=>p.seat);
  if(['HEAL_SELF','WINE_SELF','DRAW_SELF','SELF_DAMAGE_DRAW','DISCARD_OWN_EQUIPMENT_DRAW','EQUIP','ATTACH_SELF'].includes(rule.resolver))return [casterSeat];
  if(rule.resolver==='IRON_CHAIN')return seats(state,[...(card.targetSeats||[]),targetSeat,card.targetSeat2]);
  if(rule.resolver==='BORROW_SWORD')return seats(state,[targetSeat,card.targetSeat2]);
  if(rule.resolver==='HICH_SELECTION')return seats(state,[casterSeat,targetSeat,...(card.targetSeats||[])]);
  return seats(state,[targetSeat,...(card.targetSeats||[]),...(card.lienChauTargets||[])]);
}

export function putTableCard(state,card,casterSeat,targetSeats=[],extra={}) {
  if(!card?.id||!card.name||!casterSeat)return null;
  const entries=state.tableCards||=[];
  const entry={key:(state.tableCardSeq=(state.tableCardSeq||0)+1),card:summary(card),casterSeat,
    targetSeats:seats(state,targetSeats),pending:true,kind:'USE',at:Date.now(),...extra};
  entries.push(entry);
  return entry;
}

export function tableCardResponse(state,action,card) {
  if(['CAN_VE_TRIGGERED','NGHICH_Y_TRIGGERED'].includes(action.type)) {
    const entry=state.tableCards?.findLast(e=>e.pending&&e.card.id===state.activeCard?.cardId);
    if(entry)entry.targetSeats=seats(state,[state.activeCard.targetSeat,...(state.activeCard.lienChauTargets||[])]);
  }
  if(!responses.has(action.type)||!card||action.defenseSkill==='Ẩn Tích')return;
  const caster=Number(action.casterSeat)||0,active=state.activeCard||{};
  let target=Number(action.targetSeat)||0;
  if(action.type.startsWith('DODGE')||action.type==='AOE_DEFENDED') {
    target=Number(active.casterSeat)||state.tableCards?.findLast(e=>e.pending&&e.kind==='USE')?.casterSeat||target;
  }
  if(action.type.startsWith('DUEL_RESPOND'))target=caster===state.duelCasterSeat?state.duelTargetSeat:state.duelCasterSeat;
  const conversion=action.tienThoaiConvert||action.cocNgamConvert||action.sonChienConvert||action.thanChinhConvert;
  const name=typeof conversion==='object'&&conversion?.to?conversion.to:card.name;
  putTableCard(state,{...card,name},caster,[target],{
    kind:action.type==='NULLIFY_PLAYED'?'NULLIFY':'RESPONSE',
    pending:action.type==='NULLIFY_PLAYED',
    chainId:action.type==='NULLIFY_PLAYED'?state.nullifyChain?.tableChainId:0,
    counteredCardId:action.counteredCardId||'',counteredTableKey:action.counteredTableKey||0
  });
}

export function settleTableCards(state) {
  const entries=state.tableCards;
  if(!Array.isArray(entries))return [];
  const idle=state.status==='FINISHED'||['PLAY','DISCARD'].includes(state.phase);
  for(const entry of entries) {
    if(entry.pending&&(idle||(entry.kind==='NULLIFY'&&entry.chainId!==state.nullifyChain?.tableChainId)))entry.pending=false;
  }
  // Retain a short public tail so a response resolved within one action still reaches clients.
  const recent=entries.filter(e=>!e.pending).slice(-12);
  state.tableCards=entries.filter(e=>e.pending||recent.includes(e));
  return state.tableCards;
}
