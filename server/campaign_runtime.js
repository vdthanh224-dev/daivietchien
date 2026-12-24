import { campaignAction, applyBattleAction, campaignArenaView, campaignSeat, playerId, requireCampaignAccess } from "./campaign_store.js";
import { hydrateGameState, tickGameState, ensureMutationVersion } from "./functions/game-engine/src/gameEngine.js";

import {campaignRenownView,payRenownPrizes,renownDeadline} from "./campaign_renown.js";

const CHECKPOINT_MS = 60000, IDLE_MS = 10000;
// One RAM session per province, regardless of the number of spectators.
// ponytail: unfinished fights can roll back 60s on process loss; use shared
// live storage before scaling Render beyond one instance.
export function createCampaignRuntime(db, {clock=Date.now,onError=console.error}={}) {
  const sessions=new Map(), clients=new Map();
  let nextRenownAt=0;
  async function settleRenown() {
    if(clock()<nextRenownAt)return;
    try {await payRenownPrizes(db,clock());}
    finally {
      // Refresh committed balances even if a later payout batch failed.
      const uids=new Set([...clients.keys(),...Array.from(sessions.values()).flatMap(s=>Object.keys(s.people))]);
      for(const uid of uids) {
        const [person,wallet]=await db.transaction(async tx=>Promise.all([
          tx.get("guilds",await playerId(uid)),tx.get("guild_members",uid)]));
        const c=clients.get(uid);
        if(c) {c.player=person||{};c.loaded=true;}
        for(const s of sessions.values()) if(s.people[uid]) {
          s.people[uid]=person||{};
          if(wallet)(s.wallets||={})[uid]=wallet;
        }
      }
    }
    nextRenownAt=renownDeadline(clock());
  }
  // Serialize queue changes and checkpoints with live actions. No DB calls per tick.
  let tail=Promise.resolve();
  const serial=work=> {const next=tail.catch(()=>{}).then(work);tail=next.catch(()=>{});return next;};
  function client(user) {
    let c=clients.get(user.$id);
    if(!c) {c={user,listeners:new Set(),province:"",player:{},lastSeenAt:clock(),battleSeenAt:-Infinity};clients.set(user.$id,c);}
    c.user=user;return c;
  }
  function view(session,c,full=false) {
    const player=session.people[c.user.$id] || c.player;
    const reply=campaignArenaView(session.arena,c.user.$id,player,clock());
    const wallet=session.wallets?.[c.user.$id];
    const rewardId=walletRewardId(player);
    if(wallet && rewardId && c.walletRewardId!==rewardId) {
      reply.wallet={silver:wallet.silver,shards:wallet.shards||{}};reply.bossPoints=wallet.bossPoints||0;
    }
    return full ? {...session.map,...reply} : reply;
  }
  const walletRewardId=player=>player.lastCampaignReward || player.lastRenownReward
    ? [player.lastCampaignReward?.id,player.lastRenownReward?.cycle].join(":") : "";
  function publish(session) {
    for(const c of clients.values()) if(c.province===session.arena.province && c.listeners.size) {
      const reply=view(session,c);
      for(const listener of c.listeners) try{listener(reply);}catch(e){c.listeners.delete(listener);onError("[Campaign send]",e.message);}
      if(reply.wallet && c.listeners.size)c.walletRewardId=walletRewardId(reply.player);
    }
    session.lastSentAt=clock();
  }
  function syncControllers(session) {
    const connected=[...clients.values()].filter(c=>c.province===session.arena.province &&
      (c.listeners.size || clock()-c.battleSeenAt<=IDLE_MS)).map(c=>campaignSeat(session.arena,c.user.$id)).filter(Boolean);
    for(const actor of session.arena.state?.players || []) {
      if(actor.isAI)continue;
      const away=!connected.includes(actor.seat);
      if(actor.isAiTakeover!==away || actor.isDisconnected!==away) {
        actor.isAiTakeover=actor.isDisconnected=away;
        ensureMutationVersion(session.arena.state,session.arena.state.version);
        session.dirty=true;
      }
    }
    return connected;
  }
  function adopt(user,reply,bind=true) {
    const c=client(user),{_arena,_people,_wallets,...publicReply}=reply;
    if(bind) {c.player=publicReply.player;c.loaded=true;c.lastSeenAt=clock();}
    if(!_arena) {if(bind)c.province="";return null;}
    if(bind)c.province=_arena.province;
    if(_arena.state) _arena.state=hydrateGameState(_arena.state);
    let session=sessions.get(_arena.province);
    if(!session) {session={user,lastSentAt:0};sessions.set(_arena.province,session);}
    Object.assign(session,{arena:_arena,people:_people,wallets:_wallets,map:{provinces:publicReply.provinces,sides:publicReply.sides},savedAt:clock(),dirty:false,retryAt:0});
    for(const other of clients.values()) if(_people[other.user.$id]) other.player=_people[other.user.$id];
    syncControllers(session);
    return session;
  }
  async function save(session,force=false) {
    if(!session.arena.state || (!force&&!session.dirty))return;
    session.dirty=true;
    try {
      const reply=await campaignAction(db,session.user,{action:"campaign_view",province:session.arena.province,activeBattle:true},clock(),Math.random,{state:session.arena.state});
      const lastSeenAt=clients.get(session.user.$id)?.lastSeenAt;
      adopt(session.user,reply,false);
      if(lastSeenAt!==undefined) clients.get(session.user.$id).lastSeenAt=lastSeenAt;
    } catch(e) {session.retryAt=clock()+5000;throw e;}
  }
  async function readPlayer(c) {
    if(c.loaded) return;
    const pid=await playerId(c.user.$id);
    c.player=(db.get ? await db.get("guilds",pid) : await db.transaction(tx=>tx.get("guilds",pid))) || {};
    c.loaded=true;
  }
  async function load(user,province) {
    const c=client(user);
    await readPlayer(c);
    requireCampaignAccess(user, c.player, "campaign_view");
    c.province=province || c.province || c.player.queueProvince || c.player.assault?.target || c.player.province;
    let s=sessions.get(c.province);
    if(s) return s;
    const reply=await campaignAction(db,user,{action:"campaign_view",...(c.province?{province:c.province}:{})},clock(),Math.random,{});
    s=adopt(user,reply);
    if(!s) throw Error("Chưa có tỉnh để theo dõi.");
    if(s.arena.state) s.arena.state.timerStartAt=clock();
    return s;
  }
  async function loadRewardWallet(s,c) {
    const id=walletRewardId(s.people[c.user.$id]||c.player);
    if(!id || c.walletRewardId===id)return;
    const wallet=await db.transaction(tx=>tx.get("guild_members",c.user.$id));
    if(wallet)(s.wallets||={})[c.user.$id]=wallet;
  }
  async function action(user,input) {return serial(async()=> {
    const c=client(user);
    await readPlayer(c);
    requireCampaignAccess(user, c.player, input.action);
    await settleRenown();
    if(input.action==="campaign_renown_view")return campaignRenownView(db,user,await playerId(user.$id),clock());
    await readPlayer(c);
    let s=sessions.get(c.province);
    if(input.action==="campaign_act" || (input.action==="campaign_view"&&input.activeBattle===true)) {
      s=await load(user,input.action==="campaign_act" ? c.player.queueProvince || input.province : input.province);c.lastSeenAt=c.battleSeenAt=clock();
      await loadRewardWallet(s,c);
      syncControllers(s);
      if(input.action==="campaign_act") {
        if(s.arena.state?.status!=="PLAYING")throw Error("Trận đã kết thúc, đang lưu kết quả.");
        const seat=campaignSeat(s.arena,user.$id);
        if(!seat)throw Error("Bạn đang chờ hoặc xem trận, không thể điều khiển.");
        const next=hydrateGameState(structuredClone(s.arena.state));
        applyBattleAction(next,input,seat);s.arena.state=next;s.dirty=true;
        if(next.status==="FINISHED")await save(s,true);
        publish(s);
      }
      const reply=view(s,c);
      if(reply.wallet)c.walletRewardId=walletRewardId(reply.player);
      return reply;
    }
    // A joining player must checkpoint the province's live board first.
    // Read the authoritative player location after another request finished a trip.
    if(input.action === "campaign_view" && !input.province) {c.loaded=false;await readPlayer(c);}
    c.battleSeenAt=-Infinity;
    const target=input.province || c.player.queueProvince || c.player.assault?.target || (c.player.travel?.arriveAt <= clock() ? c.player.travel.target : c.player.province);
    const affected=new Set([s,sessions.get(target)].filter(Boolean));
    for(const old of affected)await save(old);
    const reply=await campaignAction(db,user,input,clock(),Math.random,{});
    s=adopt(user,reply);if(s)publish(s);
    if(s && reply.battleState)reply.battleState=view(s,c).battleState;
    const {_arena,_people,_wallets,...safe}=reply;
    if(safe.wallet)c.walletRewardId=walletRewardId(safe.player);
    return safe;
  });}
  async function subscribe(user,listener,province) {return serial(async()=> {
    await settleRenown();
    const c=client(user),s=await load(user,province);
    await loadRewardWallet(s,c);
    c.lastSeenAt=c.battleSeenAt=clock();c.listeners.add(listener);syncControllers(s);publish(s);
  });}
  async function unsubscribe(uid,listener) {return serial(async()=> {
    const c=clients.get(uid);if(!c)return;c.listeners.delete(listener);
    if(!c.listeners.size) {
      c.lastSeenAt=clock()-IDLE_MS-1;c.battleSeenAt=-Infinity;
      const s=sessions.get(c.province);if(s){syncControllers(s);await save(s,true);publish(s);}
    }
  });}
  async function tick() {return serial(async()=> {
    if(clock()>=nextRenownAt) {
      try {await settleRenown();}
      catch(e){nextRenownAt=clock()+60000;onError("[Campaign renown]",e.message);}
    }
    for(const [province,s] of sessions) {try {
      const watching=[...clients.values()].filter(c=>c.province===province&&(c.listeners.size||clock()-c.lastSeenAt<=IDLE_MS));
      if(!watching.length && !s.arena.state) {
        if(clock()>=s.retryAt)await save(s);
        if(clock()-s.savedAt>120000) {sessions.delete(province);for(const [uid,c]of clients)if(c.province===province&&!c.listeners.size)clients.delete(uid);}
        continue;
      }
      const state=s.arena.state;
      if(state) {
        const version=state.version;
        const connected=syncControllers(s);
        const result=tickGameState(state,connected);
        if(result.changed&&(state.version!==version||state.status==="FINISHED")) {ensureMutationVersion(state,version);s.dirty=true;}
        if(clock()>=s.retryAt&&(state.status==="FINISHED"||(s.dirty&&clock()-s.savedAt>=CHECKPOINT_MS)))await save(s,true);
        if(s.arena.state?.status!=="FINISHED"&&(state.version!==version||clock()-s.lastSentAt>=1000))publish(s);
      } else if(clock()-s.lastSentAt>=1000)publish(s);
    }catch(e){s.retryAt=clock()+5000;onError("[Campaign runtime]",e.message);}}
  });}
  async function flush(){return serial(async()=>{for(const s of sessions.values())await save(s);});}
  return {action,subscribe,unsubscribe,tick,flush};
}
