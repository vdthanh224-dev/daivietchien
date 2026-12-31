// Hàng chờ ghép trận phía máy chủ (thay Appwrite matchmaking_queue công khai).
// Mọi thao tác qua JWT: danh tính/rank lấy từ server, client chỉ đề xuất phòng/ghế.
// Party vào phòng nguyên tử trong một action; thành viên party được đánh dấu
// verified khi chính họ poll/heartbeat bằng JWT của mình, trước khi STARTED.
// campaign_1v1 đã tách khỏi game (campaign_gate.js): không xếp trận được nữa.
// CT0006 (DD75/DD78/DD211/DD239/DD241/DD242/DD243): NPC tu lap ghe khong
// hoi (khong modal/nut cho them chan tran), ten rieng + lai lich + huy hieu
// NPC do server cap tu npc_pool; an han giu cho 60s khi mat ket noi o hang
// cho/phong hen; thuong Vuong Trieu bang A bo tran theo so nguoi that.
import { assignNpcIdentities, npcSeatIdentity, pickNpcs } from "./npc_pool.js";
import { dynastyRequired, dynastyRewardPreview, DYNASTY_GRACE_CONFIG } from "./dynasty_reward.js";
export const MM_MODES = new Set(["2v2","1v1","brawl_weekly","boss_coop","guild_boss_solo","dynasty_5","dynasty_8","quoc_chien","4v4","ffa_8","ffa_4"]);
export function mmSeatCount(modeId){return ["guild_boss_solo","1v1","campaign_1v1"].includes(modeId)?2:modeId==="dynasty_5"?5:(["dynasty_8","4v4","ffa_8","quoc_chien"].includes(modeId)?8:4);}
const clean=(v,max=60)=>String(v??"").replace(/[|:,]/g,"_").trim().slice(0,max);
export const mmMatchesAccount=(account,userId)=>{const uid=String(userId||"");return !!account?.$id&&(uid===account.$id||(uid.startsWith(account.$id+"_")&&/^\d+$/.test(uid.slice(account.$id.length+1))));};
const isBot=uid=>String(uid||"").startsWith("bot_");
const baseAccountId=uid=>{const u=String(uid||"");return u.startsWith("bot_")?u:u.replace(/_\d+$/,"");};
const realSlots=room=>room.slots.filter(s=>!s.isEmpty&&!s.isAI&&s.userId&&s.userId!=="empty");
// Ghế chưa xác thực chỉ được giữ 15 giây chờ chính chủ poll; ghế đã xác thực
// được ân hạn giữ chỗ 60 giây khi mất kết nối (DD211, hạn máy chủ cấp) rồi
// cũng thành ghế ma:
// tự trống, chủ phòng gỡ được và không STARTED được nữa. Poll/heartbeat của
// chính chủ là bằng chứng có mặt nên làm mới lastSeen (confirm()).
export const MM_UNVERIFIED_SEAT_TTL_MS=15000;
export const MM_VERIFIED_SEAT_TTL_MS=60000; // DD211 an han 60s
const seatStale=(s,now)=>!s.isEmpty&&!s.isAI&&!!s.userId&&s.userId!=="empty"&&
  (!Number.isFinite(s.lastSeen)||s.lastSeen<=0||now-s.lastSeen>(s.verified?MM_VERIFIED_SEAT_TTL_MS:MM_UNVERIFIED_SEAT_TTL_MS));
const emptySeat=s=>Object.assign(s,{userId:"empty",userName:"",rankPoints:0,isAI:false,isEmpty:true,verified:false,accountId:"",lastSeen:0,actor_kind:null,npc_id:null,npcId:null,badge:null,chuc_vai:null,lai_lich:null,disclaimer:null,social:null});

export function sanitizeCosmetic(input={},member={},isAdmin=false){
  const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(v)?v:"default";
  const owned=(list,v)=>v==="default"||(Array.isArray(list)&&list.includes(v));
  let frame=id(input.avatar_frame??input.avatarFrame),back=id(input.card_back??input.cardBack),skin=String(input.profile_bg_skin??input.profileBgSkinId??"");
  if(!/^[A-Za-z0-9_-]{0,64}$/.test(skin))skin="";
  if(!isAdmin&&!owned(member.ownedFrames||member.frames,frame))frame="default";
  if(!isAdmin&&!owned(member.ownedCardBacks||member.cardBacks,back))back="default";
  if(!isAdmin&&skin&&skin!=="default"&&(!Array.isArray(member.skins)||!member.skins.includes(skin)))skin="";
  const bg=Math.min(999,Math.max(0,Math.floor(Number(input.profile_bg??input.profileBg)||0)));
  return {profile_bg:bg,avatar_frame:frame,card_back:back,profile_bg_skin:skin,updated_at:Math.floor(Date.now()/1000)};
}

export function createMatchmakingQueue({nowFn=()=>Date.now(),rankOf=()=>null,activePlayers7d=()=>0,skillBand=()=>Infinity,roomsCompatible=()=>true,requiredHumans=()=>4}={}){
  const rooms=new Map(),aliases=new Map(),rosters=new Map(),ghosts=new Map();
  const dragonFor=(modeId,i,old)=>String(modeId).startsWith("dynasty_")?null:(modeId==="boss_coop"?i!==3:(["2v2","brawl_weekly"].includes(modeId)?(i===0||i===3):(["quoc_chien","4v4"].includes(modeId)?i%2===0:false))); // Quoc Chien 8 nguoi: ghe le Rong, ghe chan Phuong (modeRegistry teamForSeat)
  const setAlias=(from,to,owner)=>{if(from&&to&&from!==to&&resolveAliasId(to)!==from)aliases.set(from,{to,at:nowFn(),owner});};
  const resolveAliasId=id=>{let cur=String(id||""),seen=new Set();
    while(aliases.has(cur)&&!seen.has(cur)){seen.add(cur);cur=aliases.get(cur).to;}return cur;};
  const view=room=>{if(!room)return null;
    const humans=realSlots(room).length, required=dynastyRequired(room.modeId);
    return{roomId:room.roomId,modeId:room.modeId,hostUserId:room.hostUserId,status:room.status,version:room.version,
    hostTimestamp:room.updatedAt,updateTimestamp:room.updatedAt,hostRankPoints:room.hostRankPoints||0,
    // Tu lap NPC khong hoi: khong prompt/xac nhan/nut cho them chan tran.
    npcFill:{auto:true,prompt:null,canXacNhan:false,hoiChoThem:false},
    graceSec:DYNASTY_GRACE_CONFIG.graceSec,
    grace:{...DYNASTY_GRACE_CONFIG,appliesTo:[...DYNASTY_GRACE_CONFIG.appliesTo]},
    ...(required?{rewardPreview:dynastyRewardPreview({required,humans:Math.max(1,humans)}),
      dynastyHumans:humans}:{}),
    slots:room.slots.map(s=>({seatNumber:s.seatNumber,userId:s.userId,userName:s.userName,rankPoints:s.rankPoints||0,isDragon:String(room.modeId).startsWith("dynasty_")?null:!!s.isDragon,isAI:!!s.isAI,isEmpty:!!s.isEmpty,verified:!!s.verified,lastSeen:s.isAI?0:(s.lastSeen||0),
      actor_kind:s.isEmpty?null:(s.isAI?"npc":"human"),is_npc:!!s.isAI,
      ...(s.isAI?{npc_id:s.npc_id||null,npcId:s.npc_id||null,badge:s.badge||"NPC",
        badgeSpec:s.badgeSpec||null,chuc_vai:s.chuc_vai||null,lai_lich:s.lai_lich||null,
        disclaimer:s.disclaimer||null,status:s.status||"NPC · Sẵn sàng",social:null,
        nhanSuatHuman:false}:{})}))};};
  // Chủ phòng thành ghế ma thì chuyển chủ cho thành viên verified còn tươi;
  // không còn ai thật thì đóng phòng thay vì để phòng ma chờ hết hạn.
  // Trả true nếu phòng đã bị đóng.
  function transferGhostHost(r,now,present=null){
    if(r.status!=="WAITING")return false;
    const hostSeat=realSlots(r).find(s=>s.userId===r.hostUserId||(s.accountId&&s.accountId===r.hostAccountId));
    const hostPresent=present&&present.roomId===r.roomId&&present.account?.$id===r.hostAccountId;
    if(hostPresent||(hostSeat&&!seatStale(hostSeat,now)))return false;
    const next=realSlots(r).find(s=>s.verified&&!seatStale(s,now)&&s!==hostSeat);
    if(next){r.hostUserId=next.userId;r.hostAccountId=next.accountId||baseAccountId(next.userId);r.version++;r.updatedAt=now;return false;}
    if(!realSlots(r).length){rooms.delete(r.roomId);return true;}
    return false;}
  // present: người đang gọi action vào đúng phòng này — hành động của chính họ
  // là bằng chứng có mặt, ghế của họ không bị coi là ma trong lượt này và
  // confirm() ngay sau đó làm mới lastSeen. Ghế người khác vẫn xét độ tươi.
  function expire(present=null){const now=nowFn();for(const [id,r] of rooms)if(now-r.updatedAt>180000)rooms.delete(id);
    for(const [id,r] of rosters)if(now-r.at>1800000)rosters.delete(id);
    // Ghế ma (chưa xác thực quá 15 giây, đã xác thực vắng quá 30 giây) tự trống,
    // không khóa phòng vô hạn và không STARTED hộ người vắng mặt được.
    for(const [id,r] of [...rooms])if(r.status==="WAITING"){let changed=false;
      for(const s of r.slots)if(seatStale(s,now)&&!(present&&present.roomId===id&&mmMatchesAccount(present.account,s.userId))){
        ghosts.set(baseAccountId(s.userId),now);emptySeat(s);changed=true;}
      if(changed){r.version++;r.updatedAt=now;}
      transferGhostHost(r,now,present);}
    // Alias hết hạn theo phòng đích/roster, không sống dai qua roomId tái dùng.
    for(const [k,t] of ghosts)if(now-t>60000)ghosts.delete(k); for(const [from,a] of aliases)if(now-a.at>1800000||(!rooms.has(a.to)&&!rosters.has(a.to)))aliases.delete(from);}
  function confirm(room,account,ctx){let changed=false;for(const s of room.slots)if(!s.isEmpty&&!s.isAI&&mmMatchesAccount(account,s.userId)){
    if(!s.verified){s.verified=true;changed=true;}s.accountId=account.$id;if(ctx.name)s.userName=clean(ctx.name,24);
    if(ctx.rank!=null)s.rankPoints=String(room.modeId).startsWith("dynasty_")?0:Math.max(0,Number(ctx.rank)||0);s.lastSeen=nowFn();}
    if(changed)room.version++;
    transferGhostHost(room,nowFn(),{account,roomId:room.roomId});
    return changed;}
  function sanitizeSlots(raw,modeId,account,ctx,party,roomId=""){
    const count=mmSeatCount(modeId),slots=[],seen=new Set();
    for(let i=0;i<count;i++){const s=Array.isArray(raw)?raw[i]||{}:{};
      const uid=clean(s.userId,60),empty=!uid||uid==="empty"||s.isEmpty===true;
      const dragon=dragonFor(modeId,i,s);
      if(!empty&&seen.has(baseAccountId(uid)))return null; if(!empty)seen.add(baseAccountId(uid));
      if(empty){slots.push({seatNumber:i+1,userId:"empty",userName:"",rankPoints:0,isDragon:dragon,isAI:false,isEmpty:true,verified:false});continue;}
      if(isBot(uid)||s.isAI===true&&isBot(uid)){slots.push({seatNumber:i+1,rankPoints:0,isDragon:dragon,isAI:true,isEmpty:false,verified:true,npc_id:clean(s.npc_id||s.npcId,40)||null});continue;}
      const mine=mmMatchesAccount(account,uid);
      if(!mine&&!party)return null; // không tự khai người thật khác ngoài party
      slots.push({seatNumber:i+1,userId:uid,userName:mine&&ctx.name?clean(ctx.name,24):clean(s.userName,24),
        rankPoints:modeId.startsWith("dynasty_")?0:(mine&&ctx.rank!=null?Math.max(0,Number(ctx.rank)||0):(rankOf(uid)??0)),
        isDragon:dragon,isAI:false,isEmpty:false,verified:mine,accountId:mine?account.$id:"",lastSeen:nowFn()});}
    return assignNpcIdentities(slots,roomId||modeId);}
  function enqueue(account,input,ctx){
    const raw=input.room||{},roomId=clean(raw.roomId,32),modeId=String(raw.modeId||rooms.get(roomId)?.modeId||"2v2");
    if(!/^[A-Za-z0-9_-]{3,32}$/.test(roomId)||!MM_MODES.has(modeId))return{error:"Phòng/chế độ không hợp lệ",code:"bad_room"};
    if(!mmMatchesAccount(account,raw.hostUserId))return{error:"Chủ phòng không khớp tài khoản",code:"host_mismatch"};
    const existing=rooms.get(roomId);
    if(existing&&existing.hostAccountId!==account.$id)return{error:"Phòng đã tồn tại",code:"room_exists"};
    if(existing&&existing.status!=="WAITING")return{error:"Phòng đã bắt đầu, không ghi đè",code:"room_started"};
    if(existing&&existing.status==="WAITING"&&realSlots(existing).some(x=>!mmMatchesAccount(account,x.userId))){
      if(existing.modeId!==modeId)return{error:"Phòng đang có thành viên, không đổi chế độ",code:"room_busy"};}
    let slots=sanitizeSlots(raw.slots,modeId,account,ctx,input.party===true,roomId); if(slots)for(const slot of slots)if(!slot.isEmpty&&!slot.verified&&ghosts.has(String(slot.userId).replace(/_\d+$/,''))&&nowFn()-ghosts.get(String(slot.userId).replace(/_\d+$/,''))<60000){slot.userId='empty';slot.userName='';slot.isEmpty=true;slot.verified=false;slot.accountId='';slot.lastSeen=0;}
    if(existing&&slots){for(const old of realSlots(existing))if(old.verified&&!slots.some(x=>x.userId===old.userId))
      return{error:"Không đá thành viên đã xác thực khi enqueue lại",code:"room_busy"};
      for(const slot of slots){const old=existing.slots.find(x=>x.userId===slot.userId);
        if(old&&!mmMatchesAccount(account,slot.userId)){slot.verified=old.verified;slot.accountId=old.accountId||"";slot.lastSeen=old.lastSeen;}}} // enqueue lại không làm mới ghế ma, không hạ verified
    if(!slots||!slots.some(s=>mmMatchesAccount(account,s.userId)))return{error:"Danh sách ghế không hợp lệ",code:"bad_slots"};
    // Một tài khoản một phòng chờ: dọn phòng cũ của chính mình.
    for(const [id,r] of rooms)if(id!==roomId&&r.status==="WAITING"&&r.hostAccountId===account.$id)rooms.delete(id);
    const now=nowFn(),room={roomId,modeId,hostUserId:clean(raw.hostUserId,60),hostAccountId:account.$id,status:"WAITING",
      version:(existing?.version||0)+1,createdAt:existing?.createdAt||now,updatedAt:now,
      hostRankPoints:modeId.startsWith("dynasty_")?0:Math.max(0,Number(ctx.rank)||0),slots};
    if(!existing){aliases.delete(roomId);for(const [k,t] of ghosts)if(now-t>60000)ghosts.delete(k); for(const [from,a] of aliases)if(a.to===roomId)aliases.delete(from);}
    rooms.set(roomId,room);return{ok:true,room:view(room)};}
  function find(account,input,ctx){
    const modeId=String(input.modeId||""),include=String(input.includeRoomId||""),need=Math.max(1,Number(input.requiredSlots)||1);
    const partyIds=new Set((Array.isArray(input.partyUserIds)?input.partyUserIds:[]).map(String));
    let best=null,bestScore=-1,bestWaited=-1;const queue=[...rooms.values()].filter(r=>r.status==="WAITING"&&(!modeId||r.modeId===modeId));
    const queueHumans=queue.reduce((a,r)=>a+realSlots(r).length,0);
    for(const room of queue){const mine=room.roomId===include;
      if(!mine&&mmMatchesAccount(account,room.hostUserId))continue;
      const reals=realSlots(room),empty=room.slots.filter(s=>s.isEmpty).length;
      const present=reals.some(s=>mmMatchesAccount(account,s.userId)||partyIds.has(s.userId));
      if(!mine&&(present||empty<need))continue;
      if(!mine&&input.requirePair===true&&["2v2","brawl_weekly"].includes(room.modeId)&&room.slots.length>=4){
        const d=room.slots[0].isEmpty&&room.slots[2].isEmpty,p=room.slots[1].isEmpty&&room.slots[3].isEmpty;if(!d&&!p)continue;}
      if(!mine){const waited=Math.max(0,(nowFn()-room.createdAt)/1000);
        const band=skillBand({active7d:activePlayers7d(nowFn()),queueHumans,required:requiredHumans(room.modeId),waitedSec:waited});
        if(!roomsCompatible([ctx.rank??null],reals.map(s=>rankOf(s.userId)??(s.verified?s.rankPoints:null)),band,queueHumans))continue;}
      const waitedSec=Math.max(0,(nowFn()-room.createdAt)/1000);
      const score=reals.length+(waitedSec>=15?1:0)+(waitedSec>=30?1:0);
      if(score>bestScore||(score===bestScore&&(waitedSec>bestWaited||(waitedSec===bestWaited&&(!best||room.roomId<best.roomId))))){
        best=room;bestScore=score;bestWaited=waitedSec;}}
    if(best)confirm(best,account,ctx);
    return{ok:true,room:view(best)};}
  function join(account,input,ctx){
    const room=rooms.get(String(input.roomId||""));
    if(!room||room.status!=="WAITING")return{error:"Phòng không còn chờ",code:"room_gone"};
    const members=(Array.isArray(input.partyMembers)?input.partyMembers:[]).slice(0,8)
      .map(m=>({userId:clean(m?.userId,60),userName:clean(m?.userName,24)})).filter(m=>m.userId);
    if(!members.length||!mmMatchesAccount(account,members[0].userId))return{error:"Party không khớp tài khoản",code:"party_mismatch"};
    if(new Set(members.map(m=>baseAccountId(m.userId))).size!==members.length)return{error:"Party trùng người",code:"party_dup"};
    const missing=members.filter(m=>!room.slots.some(s=>s.userId===m.userId)&&!(ghosts.has(String(m.userId).replace(/_\d+$/,''))&&nowFn()-ghosts.get(String(m.userId).replace(/_\d+$/,''))<60000&&!mmMatchesAccount(account,m.userId)));
    if(!missing.length){confirm(room,account,ctx);return{ok:true,room:view(room)};}
    let idx=[];
    if(["2v2","brawl_weekly"].includes(room.modeId)&&input.preservePair!==false&&members.length>=2&&missing.length===2&&room.slots.length>=4){
      if(room.slots[0].isEmpty&&room.slots[2].isEmpty)idx=[0,2];
      else if(room.slots[1].isEmpty&&room.slots[3].isEmpty)idx=[1,3];}
    if(!idx.length){const desired=Number(input.desiredSeat)||0;
      if(missing.length===1&&desired>=1&&desired<=room.slots.length&&room.slots[desired-1].isEmpty)idx=[desired-1];
      for(let i=0;i<room.slots.length&&idx.length<missing.length;i++)if(!idx.includes(i)&&room.slots[i].isEmpty)idx.push(i);}
    if(idx.length<missing.length)return{error:"Phòng không đủ ghế cho party",code:"party_no_seats"}; // nguyên tử: chưa ghi gì
    missing.forEach((m,i)=>{const at=idx[i],mine=mmMatchesAccount(account,m.userId);
      room.slots[at]={seatNumber:at+1,userId:m.userId,userName:mine&&ctx.name?clean(ctx.name,24):m.userName,
        rankPoints:room.modeId.startsWith("dynasty_")?0:(mine&&ctx.rank!=null?Math.max(0,Number(ctx.rank)||0):(rankOf(m.userId)??0)),
        isDragon:dragonFor(room.modeId,at,room.slots[at]),
        isAI:false,isEmpty:false,verified:mine,accountId:mine?account.$id:"",lastSeen:nowFn()};});
    room.version++;room.updatedAt=nowFn();
    const prev=rooms.get(String(input.previousRoomId||""));
    if(prev&&prev.status==="WAITING"&&prev.hostAccountId===account.$id&&prev.roomId!==room.roomId)setAlias(prev.roomId,room.roomId,account.$id);
    transferGhostHost(room,nowFn(),{account,roomId:room.roomId});
    return{ok:true,room:view(room)};}
  function poll(account,input,ctx){const room=rooms.get(resolveAliasId(input.roomId));if(!room)return{ok:true,room:null};
    confirm(room,account,ctx);return{ok:true,room:view(room)};}
  function update(account,input,ctx){
    const raw=input.room||{},room=rooms.get(String(raw.roomId||input.roomId||""));
    if(!room)return{error:"Phòng không tồn tại",code:"room_gone"};
    if(room.hostAccountId!==account.$id)return{error:"Chỉ chủ phòng được cập nhật",code:"not_host"};
    const status=String(raw.status||room.status);
    const allowed={WAITING:["WAITING","STARTED","FINISHED","MERGED"],STARTED:["STARTED","FINISHED"],MERGED:[],FINISHED:[]};
    if(!(allowed[room.status]||[]).includes(status))return{error:"Chuyển trạng thái không hợp lệ",code:"bad_transition"};
    confirm(room,account,ctx); // chủ phòng đang gọi update là có mặt thật
    if(Array.isArray(raw.slots)){const next=[],seen=new Set();
      for(let i=0;i<room.slots.length;i++){const s=raw.slots[i]||{},uid=clean(s.userId,60);
        if(!uid||uid==="empty"||s.isEmpty===true){next.push({seatNumber:i+1,userId:"empty",userName:"",rankPoints:0,isDragon:dragonFor(room.modeId,i,room.slots[i]),isAI:false,isEmpty:true,verified:false});continue;}
        if(seen.has(baseAccountId(uid)))return{error:"Ghế trùng người",code:"dup_slot",userId:uid};seen.add(baseAccountId(uid));
        if(isBot(uid)){next.push({seatNumber:i+1,rankPoints:0,isDragon:dragonFor(room.modeId,i,room.slots[i]),isAI:true,isEmpty:false,verified:true,npc_id:clean(s.npc_id||s.npcId,40)||null});continue;}
        const old=room.slots.find(x=>x.userId===uid);
        if(!old&&ghosts.has(baseAccountId(uid))&&nowFn()-ghosts.get(baseAccountId(uid))<60000)
          return{error:"Ghế người thật đã vắng quá lâu",code:"stale_slot",userId:uid};
        if(!old||(!old.verified&&!mmMatchesAccount(account,uid)))return{error:"Ghế người thật chưa xác thực",code:"unverified_slot",userId:uid};
        next.push({...old,seatNumber:i+1,isDragon:dragonFor(room.modeId,i,old),isEmpty:false,isAI:false,verified:true});}
      room.slots=assignNpcIdentities(next,room.roomId);}
    if(status==="STARTED"){
      const reals=realSlots(room);
      if(new Set(reals.map(x=>baseAccountId(x.userId))).size!==reals.length)return{error:"Ghế trùng người",code:"dup_slot"};
      const unverified=reals.find(x=>!x.verified);
      if(unverified)return{error:"Ghế người thật chưa xác thực",code:"unverified_slot",userId:unverified.userId};
      // Verified thôi chưa đủ: ghế phải còn tươi poll/heartbeat mới vào trận.
      const stale=reals.find(x=>seatStale(x,nowFn()));
      if(stale)return{error:"Ghế người thật đã vắng quá lâu",code:"stale_slot",userId:stale.userId};
      if(!reals.length)return{error:"Không có người thật trong phòng",code:"empty_slot"};
      // CT0006/DD241: het ngan sach cho thi NPC TU LAP ghe trong ngay,
      // khong hoi/khong chan tran; danh tinh NPC server cap, khong trung ten.
      if(room.slots.some(x=>x.isEmpty)){
        const kept=new Set(room.slots.filter(x=>x.isAI&&x.npc_id).map(x=>x.npc_id));
        const empties=room.slots.filter(x=>x.isEmpty).length;
        const picked=pickNpcs(room.roomId,24).filter(n=>!kept.has(n.id)).slice(0,empties);
        let k=0;
        room.slots=room.slots.map(x=>x.isEmpty
          ?{...x,...npcSeatIdentity(picked[k++]),isEmpty:false,verified:true,rankPoints:0}
          :x);
      }
      room.slots=assignNpcIdentities(room.slots,room.roomId)
        .map((x,i)=>({...x,isDragon:dragonFor(room.modeId,i,x)}));}
    room.status=status;room.version++;room.updatedAt=nowFn();confirm(room,account,ctx);
    if(status==="STARTED")rosters.set(room.roomId,{at:nowFn(),modeId:room.modeId,slots:view(room).slots});
    return{ok:true,room:view(room)};}
  function action(account,input={},ctx={}){
    const targetRoomId=resolveAliasId(input.roomId||input.room?.roomId||input.includeRoomId||"");
    expire(account&&targetRoomId?{account,roomId:targetRoomId}:null);
    const a=String(input.action||"");
    if(a==="mm_enqueue")return enqueue(account,input,ctx);
    if(a==="mm_find")return find(account,input,ctx);
    if(a==="mm_join")return join(account,input,ctx);
    if(a==="mm_poll")return poll(account,input,ctx);
    if(a==="mm_heartbeat"){const room=rooms.get(String(input.roomId||""));if(!room)return{ok:true,room:null};
      confirm(room,account,ctx);if(room.hostAccountId===account.$id)room.updatedAt=nowFn();return{ok:true,room:view(room)};}
    if(a==="mm_update")return update(account,input,ctx);
    if(a==="mm_leave"||a==="mm_cancel"){const room=rooms.get(String(input.roomId||""));if(!room)return{ok:true};
      if(a==="mm_cancel"&&room.hostAccountId===account.$id){rooms.delete(room.roomId);return{ok:true};}
      let changed=false;for(const s of room.slots)if(mmMatchesAccount(account,s.userId)&&room.status==="WAITING"){
        emptySeat(s);changed=true;}
      if(room.hostAccountId===account.$id&&room.status==="WAITING"){const next=realSlots(room).find(s=>s.verified&&!seatStale(s,nowFn()));
        if(next){room.hostUserId=next.userId;room.hostAccountId=next.accountId||next.userId;}else rooms.delete(room.roomId);}
      if(changed&&rooms.has(room.roomId)){room.version++;room.updatedAt=nowFn();}
      return{ok:true,room:view(rooms.get(room.roomId))};}
    if(a==="mm_delete"){const room=rooms.get(String(input.roomId||""));
      if(room&&room.hostAccountId!==account.$id)return{error:"Chỉ chủ phòng được xóa",code:"not_host"};
      rooms.delete(String(input.roomId||""));return{ok:true};}
    if(a==="mm_retire"){const room=rooms.get(String(input.roomId||""));if(!room)return{ok:true};
      if(room.hostAccountId!==account.$id)return{error:"Chỉ chủ phòng được đóng phòng gộp",code:"not_host"};
      if(room.status==="WAITING"){
        const targetId=String(input.targetRoomId||"");
        if(targetId){const target=rooms.get(targetId);
          if(!target||target.status!=="WAITING"||target.modeId!==room.modeId||targetId===room.roomId||resolveAliasId(targetId)===room.roomId)
            return{error:"Phòng đích gộp không hợp lệ",code:"bad_retire_target"};
          if(!target.slots.some(x=>mmMatchesAccount(account,x.userId)))
            return{error:"Chủ phòng chưa có ghế ở phòng đích",code:"bad_retire_target"};}
        room.status="MERGED";room.version++;room.updatedAt=nowFn();
        if(targetId)setAlias(room.roomId,targetId,account.$id);}
      return{ok:true,room:view(room)};}
    if(a==="mm_cleanup"){for(const [id,r] of [...rooms]){if(r.status!=="WAITING")continue;
        if(r.hostAccountId===account.$id)rooms.delete(id);
        else for(const s of r.slots)if(mmMatchesAccount(account,s.userId))emptySeat(s);}
      return{ok:true};}
    return{error:"Thao tác ghép trận không hợp lệ",code:"bad_mm_action"};}
  return{action,expire,startedRoster:id=>rosters.get(String(id||""))||null,
    resolveAlias:resolveAliasId,
    _rooms:rooms};}
