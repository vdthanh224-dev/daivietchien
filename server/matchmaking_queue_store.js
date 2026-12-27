// Hàng chờ ghép trận phía máy chủ (thay Appwrite matchmaking_queue công khai).
// Mọi thao tác qua JWT: danh tính/rank lấy từ server, client chỉ đề xuất phòng/ghế.
// Party vào phòng nguyên tử trong một action; thành viên party được đánh dấu
// verified khi chính họ poll/heartbeat bằng JWT của mình, trước khi STARTED.
export const MM_MODES = new Set(["2v2","1v1","brawl_weekly","boss_coop","guild_boss_solo","campaign_1v1","dynasty_5","dynasty_8","quoc_chien","4v4","ffa_8","ffa_4"]);
export function mmSeatCount(modeId){return ["guild_boss_solo","1v1","campaign_1v1"].includes(modeId)?2:modeId==="dynasty_5"?5:(["dynasty_8","4v4","ffa_8","quoc_chien"].includes(modeId)?8:4);}
const clean=(v,max=60)=>String(v??"").replace(/[|:,]/g,"_").trim().slice(0,max);
export const mmMatchesAccount=(account,userId)=>{const uid=String(userId||"");return !!account?.$id&&(uid===account.$id||(uid.startsWith(account.$id+"_")&&/^\d+$/.test(uid.slice(account.$id.length+1))));};
const isBot=uid=>String(uid||"").startsWith("bot_");
const realSlots=room=>room.slots.filter(s=>!s.isEmpty&&!s.isAI&&s.userId&&s.userId!=="empty");

export function sanitizeCosmetic(input={},member={}){
  const id=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(v)?v:"default";
  const owned=(list,v)=>!Array.isArray(list)||list.length===0||v==="default"||list.includes(v);
  let frame=id(input.avatar_frame??input.avatarFrame),back=id(input.card_back??input.cardBack),skin=String(input.profile_bg_skin??input.profileBgSkinId??"");
  if(!/^[A-Za-z0-9_-]{0,64}$/.test(skin))skin="";
  if(!owned(member.ownedFrames||member.frames,frame))frame="default";
  if(!owned(member.ownedCardBacks||member.cardBacks,back))back="default";
  if(skin&&Array.isArray(member.skins)&&member.skins.length&&!member.skins.includes(skin))skin="";
  const bg=Math.min(999,Math.max(0,Math.floor(Number(input.profile_bg??input.profileBg)||0)));
  return {profile_bg:bg,avatar_frame:frame,card_back:back,profile_bg_skin:skin,updated_at:Math.floor(Date.now()/1000)};
}

export function createMatchmakingQueue({nowFn=()=>Date.now(),rankOf=()=>null,activePlayers7d=()=>0,skillBand=()=>Infinity,roomsCompatible=()=>true,requiredHumans=()=>4}={}){
  const rooms=new Map(),aliases=new Map(),rosters=new Map();
  const view=room=>room?{roomId:room.roomId,modeId:room.modeId,hostUserId:room.hostUserId,status:room.status,version:room.version,
    hostTimestamp:room.updatedAt,updateTimestamp:room.updatedAt,hostRankPoints:room.hostRankPoints||0,
    slots:room.slots.map(s=>({seatNumber:s.seatNumber,userId:s.userId,userName:s.userName,rankPoints:s.rankPoints||0,isDragon:!!s.isDragon,isAI:!!s.isAI,isEmpty:!!s.isEmpty}))}:null;
  function expire(){const now=nowFn();for(const [id,r] of rooms)if(now-r.updatedAt>180000)rooms.delete(id);
    for(const [id,r] of rosters)if(now-r.at>1800000)rosters.delete(id);}
  function confirm(room,account,ctx){let changed=false;for(const s of room.slots)if(!s.isEmpty&&!s.isAI&&mmMatchesAccount(account,s.userId)){
    if(!s.verified){s.verified=true;changed=true;}s.accountId=account.$id;if(ctx.name)s.userName=clean(ctx.name,24);
    if(ctx.rank!=null)s.rankPoints=String(room.modeId).startsWith("dynasty_")?0:Math.max(0,Number(ctx.rank)||0);s.lastSeen=nowFn();}
    if(changed)room.version++;return changed;}
  function sanitizeSlots(raw,modeId,account,ctx,party){
    const count=mmSeatCount(modeId),slots=[];
    for(let i=0;i<count;i++){const s=Array.isArray(raw)?raw[i]||{}:{};
      const uid=clean(s.userId,60),empty=!uid||uid==="empty"||s.isEmpty===true;
      const dragon=modeId==="boss_coop"?i!==3:!!s.isDragon;
      if(empty){slots.push({seatNumber:i+1,userId:"empty",userName:"",rankPoints:0,isDragon:dragon,isAI:false,isEmpty:true,verified:false});continue;}
      if(isBot(uid)||s.isAI===true&&isBot(uid)){slots.push({seatNumber:i+1,userId:uid,userName:clean(s.userName,24)||"Chiến Tướng",rankPoints:0,isDragon:dragon,isAI:true,isEmpty:false,verified:true});continue;}
      const mine=mmMatchesAccount(account,uid);
      if(!mine&&!party)return null; // không tự khai người thật khác ngoài party
      slots.push({seatNumber:i+1,userId:uid,userName:mine&&ctx.name?clean(ctx.name,24):clean(s.userName,24),
        rankPoints:modeId.startsWith("dynasty_")?0:(mine&&ctx.rank!=null?Math.max(0,Number(ctx.rank)||0):(rankOf(uid)??0)),
        isDragon:dragon,isAI:false,isEmpty:false,verified:mine,accountId:mine?account.$id:"",lastSeen:mine?nowFn():0});}
    return slots;}
  function enqueue(account,input,ctx){
    const raw=input.room||{},roomId=clean(raw.roomId,32),modeId=String(raw.modeId||"2v2");
    if(!/^[A-Za-z0-9_-]{3,32}$/.test(roomId)||!MM_MODES.has(modeId))return{error:"Phòng/chế độ không hợp lệ",code:"bad_room"};
    if(!mmMatchesAccount(account,raw.hostUserId))return{error:"Chủ phòng không khớp tài khoản",code:"host_mismatch"};
    const existing=rooms.get(roomId);
    if(existing&&existing.hostAccountId!==account.$id&&existing.status==="WAITING")return{error:"Phòng đã tồn tại",code:"room_exists"};
    const slots=sanitizeSlots(raw.slots,modeId,account,ctx,input.party===true);
    if(!slots||!slots.some(s=>mmMatchesAccount(account,s.userId)))return{error:"Danh sách ghế không hợp lệ",code:"bad_slots"};
    // Một tài khoản một phòng chờ: dọn phòng cũ của chính mình.
    for(const [id,r] of rooms)if(id!==roomId&&r.status==="WAITING"&&r.hostAccountId===account.$id)rooms.delete(id);
    const now=nowFn(),room={roomId,modeId,hostUserId:clean(raw.hostUserId,60),hostAccountId:account.$id,status:"WAITING",
      version:(existing?.version||0)+1,createdAt:existing?.createdAt||now,updatedAt:now,
      hostRankPoints:modeId.startsWith("dynasty_")?0:Math.max(0,Number(ctx.rank)||0),slots};
    rooms.set(roomId,room);return{ok:true,room:view(room)};}
  function find(account,input,ctx){
    const modeId=String(input.modeId||""),include=String(input.includeRoomId||""),need=Math.max(1,Number(input.requiredSlots)||1);
    const partyIds=new Set((Array.isArray(input.partyUserIds)?input.partyUserIds:[]).map(String));
    let best=null,bestReal=-1;const queue=[...rooms.values()].filter(r=>r.status==="WAITING"&&(!modeId||r.modeId===modeId));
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
      if(reals.length>bestReal||(reals.length===bestReal&&(!best||room.roomId<best.roomId))){best=room;bestReal=reals.length;}}
    if(best)confirm(best,account,ctx);
    return{ok:true,room:view(best)};}
  function join(account,input,ctx){
    const room=rooms.get(String(input.roomId||""));
    if(!room||room.status!=="WAITING")return{error:"Phòng không còn chờ",code:"room_gone"};
    const members=(Array.isArray(input.partyMembers)?input.partyMembers:[]).slice(0,8)
      .map(m=>({userId:clean(m?.userId,60),userName:clean(m?.userName,24)})).filter(m=>m.userId);
    if(!members.length||!mmMatchesAccount(account,members[0].userId))return{error:"Party không khớp tài khoản",code:"party_mismatch"};
    const missing=members.filter(m=>!room.slots.some(s=>s.userId===m.userId));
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
        isDragon:["2v2","brawl_weekly"].includes(room.modeId)?(at===0||at===2):(room.modeId==="boss_coop"?at!==3:room.slots[at].isDragon),
        isAI:false,isEmpty:false,verified:mine,accountId:mine?account.$id:"",lastSeen:mine?nowFn():0};});
    room.version++;room.updatedAt=nowFn();
    if(input.previousRoomId&&rooms.has(String(input.previousRoomId)))aliases.set(String(input.previousRoomId),room.roomId);
    return{ok:true,room:view(room)};}
  function poll(account,input,ctx){const room=rooms.get(String(input.roomId||""));if(!room)return{ok:true,room:null};
    confirm(room,account,ctx);return{ok:true,room:view(room)};}
  function update(account,input,ctx){
    const raw=input.room||{},room=rooms.get(String(raw.roomId||input.roomId||""));
    if(!room)return{error:"Phòng không tồn tại",code:"room_gone"};
    if(room.hostAccountId!==account.$id)return{error:"Chỉ chủ phòng được cập nhật",code:"not_host"};
    const status=String(raw.status||room.status);
    const allowed={WAITING:["WAITING","STARTED","FINISHED","MERGED"],STARTED:["STARTED","FINISHED"],MERGED:[],FINISHED:[]};
    if(!(allowed[room.status]||[]).includes(status))return{error:"Chuyển trạng thái không hợp lệ",code:"bad_transition"};
    if(Array.isArray(raw.slots)){const next=[];
      for(let i=0;i<room.slots.length;i++){const s=raw.slots[i]||{},uid=clean(s.userId,60);
        if(!uid||uid==="empty"||s.isEmpty===true){next.push({seatNumber:i+1,userId:"empty",userName:"",rankPoints:0,isDragon:!!s.isDragon,isAI:false,isEmpty:true,verified:false});continue;}
        if(isBot(uid)){next.push({seatNumber:i+1,userId:uid,userName:clean(s.userName,24)||"Chiến Tướng",rankPoints:0,isDragon:!!s.isDragon,isAI:true,isEmpty:false,verified:true});continue;}
        const old=room.slots.find(x=>x.userId===uid);
        if(!old||(!old.verified&&!mmMatchesAccount(account,uid)))return{error:"Ghế người thật chưa xác thực",code:"unverified_slot",userId:uid};
        next.push({...old,seatNumber:i+1,isDragon:!!s.isDragon,isEmpty:false,isAI:false,verified:true});}
      room.slots=next;}
    room.status=status;room.version++;room.updatedAt=nowFn();confirm(room,account,ctx);
    if(status==="STARTED")rosters.set(room.roomId,{at:nowFn(),modeId:room.modeId,slots:view(room).slots});
    return{ok:true,room:view(room)};}
  function action(account,input={},ctx={}){
    expire();const a=String(input.action||"");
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
        Object.assign(s,{userId:"empty",userName:"",rankPoints:0,isAI:false,isEmpty:true,verified:false,accountId:""});changed=true;}
      if(room.hostAccountId===account.$id&&room.status==="WAITING"){const next=realSlots(room).find(s=>s.verified);
        if(next){room.hostUserId=next.userId;room.hostAccountId=next.accountId||next.userId;}else rooms.delete(room.roomId);}
      if(changed&&rooms.has(room.roomId)){room.version++;room.updatedAt=nowFn();}
      return{ok:true,room:view(rooms.get(room.roomId))};}
    if(a==="mm_delete"){const room=rooms.get(String(input.roomId||""));
      if(room&&room.hostAccountId!==account.$id)return{error:"Chỉ chủ phòng được xóa",code:"not_host"};
      rooms.delete(String(input.roomId||""));return{ok:true};}
    if(a==="mm_retire"){const room=rooms.get(String(input.roomId||""));if(!room)return{ok:true};
      if(room.hostAccountId!==account.$id)return{error:"Chỉ chủ phòng được đóng phòng gộp",code:"not_host"};
      if(room.status==="WAITING"){room.status="MERGED";room.version++;room.updatedAt=nowFn();
        if(input.targetRoomId)aliases.set(room.roomId,String(input.targetRoomId));}
      return{ok:true,room:view(room)};}
    if(a==="mm_cleanup"){for(const [id,r] of [...rooms]){if(r.status!=="WAITING")continue;
        if(r.hostAccountId===account.$id)rooms.delete(id);
        else for(const s of r.slots)if(mmMatchesAccount(account,s.userId))Object.assign(s,{userId:"empty",userName:"",isEmpty:true,verified:false,accountId:""});}
      return{ok:true};}
    return{error:"Thao tác ghép trận không hợp lệ",code:"bad_mm_action"};}
  return{action,expire,startedRoster:id=>rosters.get(String(id||""))||null,
    resolveAlias:id=>{let cur=String(id||""),seen=new Set();while(aliases.has(cur)&&!seen.has(cur)){seen.add(cur);cur=aliases.get(cur);}return cur;},
    _rooms:rooms};}
