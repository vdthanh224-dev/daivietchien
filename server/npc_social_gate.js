// G04 lan15 tang-toc21 — DD66 cam xa hoi gia NPC + DD78 the V1 + DD212 sua import.
// Ban ESM (cay server la ESM: import trong .js; ban CJS lan30 module.exports
// se vo khi import truc tiep — day la loi import phai sua, khong noi nguyen trang).
// actor_kind do server cap tu tai khoan/ghe, khong tin client tu khai human
// khi co tin hieu NPC (uid bot_/npc_, co isAI/is_npc rac -> unknown fail-closed).
// Lan16 G04 staging — DD66 (V10) port JS tu DD66/mock/npc_social_gate.py.
// STAGING ONLY: chua noi server.js/shared, co mac dinh TAT (enabled=false).
// Khi ghi that: mot dau moi noi vao cac be mat xa hoi, bat co, cap CT.
export const ENABLED = true; // DD66: bat o ban staging noi that; kill-switch = revert commit
export const SOCIAL_SURFACES = new Set(['friend_list','friend_requests','friend_search','friend_suggestions','dm_chat','lobby_chat','guild_chat','battle_chat','presence_list','online_friends','invite_list','room_invite','guild_members','guild_directory','recent_players','match_history_social','leaderboard_social','profile_social','notifications','player_mail','reactions_gifts','followers']);
export const ROLE_SURFACES = new Set(['matchmaking_seat','battle_roster','match_history','leaderboard','role_card','boss_encounter']);
const SOCIAL_ACTIONS = new Set(['view_presence','view_last_seen','send_chat','receive_chat','typing','read_receipt','send_friend_request','accept_friend_request','send_invite','accept_invite','rematch_invite','join_guild','approve_guild_join','send_player_mail','like','gift','follow','visit_profile','view_social_profile']);
const SOCIAL_FIELDS = ['presence','online','is_online','status_online','lastSeen','last_seen','lastActiveAt','last_active_at','typing','friend_count','follower_count','can_chat','can_invite','can_add_friend','unread_count'];
const FLAG_KEYS = ['isAI','is_ai','isNpc','is_npc','isBot','is_bot'];
function uidOf(a){for(const k of ['user_id','uid','id','userId']){const v=a[k];if(typeof v==='string'&&v.trim())return v.trim();}return null;}
export function classify(actor){
  if(!actor||typeof actor!=='object'||Array.isArray(actor))return{kind:'unknown',reasons:['actor_not_object']};
  const raw=actor.actor_kind??actor.actorKind;
  const kind=typeof raw==='string'?raw.trim().toLowerCase():null;
  if(raw!=null&&kind===null)return{kind:'unknown',reasons:['actor_kind_not_string']};
  let flagTrue=false,malformed=false;
  for(const k of FLAG_KEYS){if(k in actor){if(actor[k]===true)flagTrue=true;else if(actor[k]!==false)malformed=true;}}
  if(malformed)return{kind:'unknown',reasons:['npc_flag_malformed']};
  const uid=uidOf(actor);const uidNpc=!!uid&&/^(bot_|npc_)/i.test(uid);
  const npcSignal=flagTrue||uidNpc;
  if(['npc','bot','ai'].includes(kind))return{kind:'npc',reasons:['actor_kind_npc']};
  if(kind==='system')return npcSignal?{kind:'unknown',reasons:['system_with_npc_signal']}:{kind:'system',reasons:['actor_kind_system']};
  if(kind==='human'){
    if(npcSignal)return{kind:'unknown',reasons:['human_kind_conflicts_npc_signal']};
    if(!uid)return{kind:'unknown',reasons:['human_missing_uid']};
    if('takeover' in actor&&typeof actor.takeover!=='boolean')return{kind:'unknown',reasons:['takeover_flag_malformed']};
    const c=actor.controller_kind;
    if(c!=null&&typeof c!=='string')return{kind:'unknown',reasons:['controller_kind_malformed']};
    if(['ai_takeover','ai','bot','npc'].includes((c||'').trim().toLowerCase())||actor.takeover===true)
      return{kind:'human_takeover',reasons:['ai_controls_human_seat']};
    return{kind:'human',reasons:['actor_kind_human']};
  }
  if(kind===null)return npcSignal?{kind:'npc',reasons:['npc_signal_without_actor_kind']}:{kind:'unknown',reasons:['missing_actor_kind']};
  return{kind:'unknown',reasons:['unrecognized_actor_kind:'+kind]};
}
export function socialGate(actor,surface,action=null){
  const {kind}=classify(actor);
  const d=(allow,reason)=>({allow,reason,actor_kind_resolved:kind,enabled:ENABLED});
  if(typeof surface!=='string')return d(false,'unclassified_surface_fail_closed');
  if(action!==null&&typeof action!=='string')return d(false,'unclassified_action_fail_closed');
  if(ROLE_SURFACES.has(surface)&&action===null)
    return ['human','human_takeover','npc'].includes(kind)?d(true,'role_surface_with_label'):d(false,'role_surface_quarantine_unknown');
  if(!SOCIAL_SURFACES.has(surface))return d(false,'unclassified_surface_fail_closed');
  if(action!==null&&!SOCIAL_ACTIONS.has(action))return d(false,'unclassified_action_fail_closed');
  if(kind==='human')return d(true,'human_social_ok');
  if(kind==='human_takeover')
    return (surface==='friend_list'&&(action===null||action==='view_last_seen'))?d(true,'takeover_entry_presence_suppressed'):d(false,'takeover_no_social_signal');
  if(kind==='npc')return d(false,'npc_no_fake_social_life');
  if(kind==='system')return d(false,'system_not_a_social_actor');
  return d(false,'unknown_fail_closed');
}
export function sanitizeEntry(actor,surface){
  const gate=socialGate(actor,surface);
  if(!gate.allow)return null;
  const out={...actor};
  if(gate.actor_kind_resolved!=='human'){for(const f of SOCIAL_FIELDS)delete out[f];}
  if(gate.actor_kind_resolved==='npc')out.npc_label='NPC';
  return out;
}
export function sanitizeList(list,surface){
  const kept=[],dropped=[];
  for(const a of Array.isArray(list)?list:[]){const s=sanitizeEntry(a,surface);(s?kept:dropped).push(s||a);}
  return{kept,dropped,count:kept.length}; // dem lai sau loc, khong tin tong server gui
}
// DD78: co "da xem" phia server theo tai khoan; quyet dinh hien the V1 mot lan.
export function npcFirstCardDecision(prefs,context){
  const p=(prefs&&typeof prefs==='object')?prefs:{};
  const seen=p.npc_first_card_seen===true;
  const inBattle=!!(context&&context.in_battle);
  if(seen)return{show:false,reason:'already_seen_server_flag'};
  if(inBattle)return{show:false,reason:'never_mid_battle'};
  const variant=p.account_created_before_npc_label===true?'old':'new';
  return{show:true,variant,mark_seen_on_close:true,reason:'first_npc_encounter'};
}

// Server cap actor_kind cho uid da xac thuc/luu tru: uid bot_/npc_ -> npc,
// con lai human. Dung o be mat xa hoi noi danh sach chi gom uid (ban be).
export function actorFromUid(uid, extra = {}) {
  const id = String(uid || "").trim();
  return { ...extra, uid: id, actor_kind: /^(bot_|npc_)/i.test(id) ? "npc" : "human" };
}
export function filterSocialUids(uids, surface) {
  return (Array.isArray(uids) ? uids : []).filter((u) => socialGate(actorFromUid(u), surface).allow);
}
// DD78: co da xem phia server theo tai khoan (guild_members.npc_first_card_seen),
// khong luu cuc bo lam chuan. db theo mau guildDb.transaction(tx.get/put).
export async function npcFirstCardAction(db, account, input = {}) {
  const uid = String(account?.$id || "").trim();
  if (!uid || /^(bot_|npc_)/i.test(uid)) return { ok: false, error: "npc_no_first_card", show: false };
  if (!db) return { ok: false, error: "store_unavailable", show: false };
  if (input.action === "npc_first_card_mark_seen") {
    await db.transaction(async (tx) => {
      const m = (await tx.get("guild_members", uid)) || {};
      m.npc_first_card_seen = true;
      m.npc_first_card_seen_at = Date.now();
      await tx.put("guild_members", uid, m);
    });
    return { ok: true, show: false, reason: "marked_seen_server_flag" };
  }
  const m = (await db.transaction(async (tx) => tx.get("guild_members", uid)).catch(() => null)) || {};
  const d = npcFirstCardDecision(
    { npc_first_card_seen: m.npc_first_card_seen === true,
      account_created_before_npc_label: m.account_created_before_npc_label === true },
    { in_battle: input.in_battle === true });
  return { ok: true, ...d,
    title: "Tướng NPC giữ ghế trống",
    body: d.variant === "old"
      ? "Từ nay, tướng NPC luôn mang tên riêng, lai lịch hư cấu và huy hiệu NPC rõ ràng ở ghế chờ, trong trận và lịch sử. Khi chưa đủ người thật, họ giữ ghế trống; bảng Chiến Công chỉ xếp người thật, NPC không chiếm hạng hay suất thưởng."
      : "Chưa đủ người thật, triều đình cử tướng NPC giữ ghế trống để trận không phải chờ lâu. Họ mang tên riêng, lai lịch hư cấu và huy hiệu NPC rõ ràng; bảng Chiến Công chỉ xếp người thật, NPC không chiếm hạng hay suất thưởng." };
}
