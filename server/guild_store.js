// Private Appwrite tables. All mutations of a guild and its member wallets share a transaction.
const DAY = 86400000;
const CHESTS = [1000,3000,6000,10000];
const GUILD_CAPACITY = 50;
const GUILD_PAGE_SIZE = 25;
const GUILD_ID = /^g_[A-Z0-9]{3,4}$/;
const clean = (value, length) => typeof value === "string" ? value.trim().slice(0,length) : "";
const fail = message => { throw new Error(message); };
const num = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function guildWeek(now) { return Math.floor((now + 7*3600000 + 3*DAY)/(7*DAY)); }
function freshMember(user) {
  return {name:clean(user.name,40), guild:"",role:"", week:-1,points:0,bossPoints:0,day:-1,asked:0,received:0,claimed:[],silver:0,shards:{}};
}
async function receiptId(uid,match) {
  const bytes = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(uid+"|"+match));
  return "r"+Array.from(new Uint8Array(bytes).slice(0,16),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function guildAction(db,user,input,match=null,now=Date.now()) {
  const uid=user.$id, week=guildWeek(now), day=Math.floor((now+7*3600000)/DAY);
  const action=input.action;
  if (action === "directory") {
    const cursor = input.cursor ?? "";
    if (typeof cursor !== "string" || (cursor && !GUILD_ID.test(cursor))) fail("Mốc danh sách quân đoàn không hợp lệ.");
    return db.directory(cursor);
  }
  if (!["view","create","join","leave","request","donate","chest","match"].includes(action)) fail("Thao tác không hợp lệ.");
  return db.transaction(async tx=>{
    const readMember = async id => {
      const m=await tx.get("guild_members",id) || freshMember(user);
      if(m.week!==week) Object.assign(m,{week,points:0,claimed:[]});
      if(m.day!==day) Object.assign(m,{day,asked:0,received:0});
      return m;
    };
    const m=await readMember(uid);
    let guildId=m.guild || (action==="join" ? clean(input.guild,36) : "");
    if(guildId && !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,35}$/.test(guildId)) fail("Mã quân đoàn không hợp lệ.");
    let g=guildId ? await tx.get("guilds",guildId) : null;
    if(g && g.week!==week) Object.assign(g,{week,points:0});
    if(action==="create" || action==="join") {
      if(m.guild) fail("Bạn đã có quân đoàn.");
      if(action==="create") {
        const name=clean(input.name,40), tag=clean(input.tag,4).toUpperCase();
        if(name.length<2 || !/^[A-Z0-9]{3,4}$/.test(tag) || String(input.tag).trim().length>4) fail("Nhập tên và thẻ 3–4 chữ hoặc số.");
        guildId="g_"+tag; g=await tx.get("guilds",guildId);
        if(g) fail("Thẻ đã được dùng.");
        g={name,tag,leader:uid,week,points:0,members:[],banner:"dong_son",createdAt:now};
      }
      if(!g || !Array.isArray(g.members) || g.members.length>=GUILD_CAPACITY) fail("Quân đoàn đã đầy hoặc không tồn tại.");
      g.members.push(uid); m.guild=guildId; m.role=g.leader===uid?"LEADER":"MEMBER";
    } else if(action==="leave") {
      if(!m.guild || !g) fail("Bạn chưa có quân đoàn.");
      g.members=g.members.filter(id=>id!==uid);
      if(g.leader===uid && g.members.length) {
        g.leader=g.members[0]; const leader=await readMember(g.leader);
        leader.role="LEADER"; await tx.put("guild_members",g.leader,leader);
      }
      m.guild="";m.role="";m.points=0;
    } else if(action==="request") {
      const hero=input.hero;
      if(!g || !m.guild || m.asked || !Number.isInteger(hero) || hero<1 || hero>100) fail("Mỗi ngày được xin một loại mảnh trong quân đoàn.");
      m.asked=hero;
    } else if(action==="donate") {
      if(!m.guild || !g || input.to===uid || !g.members.includes(input.to)) fail("Người nhận phải là đồng đội trong quân đoàn.");
      const other=await readMember(input.to), hero=other.asked;
      if(!hero || other.received>=5 || hero!==input.hero) fail("Yêu cầu đã đủ hoặc đã đổi.");
      const prefs=user.prefs || {};
      const parse=v=>typeof v==="string"?JSON.parse(v):v||{};
      const applied=parse(parse(prefs.workshop).guildWallet);
      const balance=num(parse(prefs.heroShards)[hero])+(m.shards[hero]||0)-(applied.shards?.[hero]||0);
      if(balance<1) fail("Bạn chưa có mảnh này để tặng.");
      m.shards[hero]=(m.shards[hero]||0)-1; other.shards[hero]=(other.shards[hero]||0)+1;
      other.received++; m.silver+=50; m.points+=20; g.points+=20;
      await tx.put("guild_members",input.to,other);
    } else if(action==="chest") {
      const tier=input.tier;
      if(!m.guild || !g || !CHESTS.includes(tier) || g.points<tier || m.claimed.includes(tier) || !m.points) fail("Rương tuần chưa thể nhận.");
      m.claimed.push(tier); m.silver+=tier/2;
    } else if(action==="match") {
      if(!match || !match.matchId || !match.finishedAt) fail("Chưa xác nhận kết quả trận.");
      const id=await receiptId(uid,match.matchId);
      if(!await tx.get("guilds",id)) {
        if(g && m.guild && match.won && guildWeek(match.finishedAt)===week && match.finishedAt>= (m.joinedAt||0)) {m.points+=100;g.points+=100;}
        m.bossPoints+=num(match.bossPoints);
        await tx.put("guilds",id,{receipt:true});
      }
    }
    if(action==="join" || action==="create") m.joinedAt=now;
    if(action!=="view") {
      await tx.put("guild_members",uid,m);
      if(g) {
        if(g.members.length) await tx.put("guilds",guildId,g);
        else await tx.remove("guilds",guildId);
      }
    }
    if(action==="match") return true;
    const guild=m.guild?g:null;
    const members=await Promise.all((guild?.members || []).map(async id=>{
      const p=id===uid?m:await readMember(id);
      return {id,name:p.name,role:p.role,points:p.points,hero:p.asked,received:p.received};
    }));
    return {guild:guild && {...guildSummary(m.guild,guild),points:g.points,level:1+Math.floor(g.points/1000)},capacity:GUILD_CAPACITY,members,role:m.role,points:m.points,claimed:m.claimed,asked:m.asked,received:m.received,bossPoints:m.bossPoints,wallet:{shards:m.shards,silver:m.silver,gold:Number.isSafeInteger(m.gold)?m.gold:0,tickets:Number.isSafeInteger(m.tickets)?m.tickets:0}};
  });
}

function guildSummary(id, guild) {
  return {id, name:guild.name, tag:guild.tag, memberCount:guild.members.length, capacity:GUILD_CAPACITY};
}

export function appwriteGuildDb(request,key) {
  const call=async(path,method="GET",body=null)=>{
    const response=await request(path,{method,headers:{"X-Appwrite-Key":key},...(body?{body:JSON.stringify(body)}:{})});
    if(!response) throw new Error("Không kết nối được Appwrite.");
    const data=response.status===204?{}:await response.json();
    if(!response.ok) {const e=new Error("Kho Quân Đoàn chưa sẵn sàng ("+response.status+").");e.status=response.status;throw e;}
    return data;
  };
  return {get:async(c,id)=>{
    try {return JSON.parse((await call("/tablesdb/game/tables/"+c+"/rows/"+encodeURIComponent(id))).data);}
    catch(e){if(e.status===404)return null;throw e;}
  },put:async(c,id,value)=>{
    // Single-row upsert outside a transaction (battle-room persistence):
    // PATCH the existing row, create it on first save.
    const data={data:JSON.stringify(value)};
    try {await call("/tablesdb/game/tables/"+c+"/rows/"+encodeURIComponent(id),"PATCH",{data});}
    catch(e){if(e.status!==404)throw e;await call("/tablesdb/game/tables/"+c+"/rows","POST",{rowId:id,data});}
  },remove:async(c,id)=>{
    try {await call("/tablesdb/game/tables/"+c+"/rows/"+encodeURIComponent(id),"DELETE");}
    catch(e){if(e.status!==404)throw e;}
  },transaction:async work=>{
    for(let attempt=0;;attempt++) {
      const t=await call("/tablesdb/transactions","POST",{ttl:60});
      const tid=t.$id, root="/tablesdb/game/tables/", seen=new Set();
      const path=(c,id)=>root+c+"/rows/"+encodeURIComponent(id);
      const tx={
        get:async(c,id)=>{try {const row=await call(path(c,id)+"?transactionId="+encodeURIComponent(tid));seen.add(c+"/"+id);return JSON.parse(row.data);} catch(e){if(e.status===404)return null;throw e;}},
        put:async(c,id,value)=>{
          const data={data:JSON.stringify(value),...(c==="guild_members"?{score:value.bossPoints||0,displayName:value.name||""}:{})};
          if(seen.has(c+"/"+id)) await call(path(c,id),"PATCH",{data,transactionId:tid});
          else {await call(root+c+"/rows","POST",{rowId:id,data,transactionId:tid});seen.add(c+"/"+id);}
        },
        remove:(c,id)=>call(path(c,id),"DELETE",{transactionId:tid})
      };
      try {const out=await work(tx);await call("/tablesdb/transactions/"+tid,"PATCH",{commit:true});return out;}
      catch(e){await call("/tablesdb/transactions/"+tid,"PATCH",{rollback:true}).catch(()=>{});if(e.status!==409 || attempt>=3)throw e;}
    }
  },directory:async cursor=>{
    const queries = [
      {method:"startsWith",attribute:"$id",values:["g_"]},
      {method:"orderAsc",attribute:"$id"},
      {method:"limit",values:[GUILD_PAGE_SIZE + 1]},
    ];
    if (cursor) queries.push({method:"greaterThan",attribute:"$id",values:[cursor]});
    const params = new URLSearchParams();
    for (const query of queries) params.append("queries[]",JSON.stringify(query));
    const {rows} = await call("/tablesdb/game/tables/guilds/rows?" + params);
    const page = rows.slice(0,GUILD_PAGE_SIZE);
    const guilds = page.filter(row=>GUILD_ID.test(row.$id)).map(row=>{
      const guild = JSON.parse(row.data);
      return guildSummary(row.$id,guild);
    });
    return {guilds,capacity:GUILD_CAPACITY,nextCursor:rows.length > GUILD_PAGE_SIZE ? page.at(-1).$id : ""};
  },ranking:async()=>{const queries=[{method:"greaterThan",attribute:"score",values:[0]},{method:"orderDesc",attribute:"score"},{method:"limit",values:[20]}];
    const params=new URLSearchParams();for(const q of queries) params.append("queries[]",JSON.stringify(q));
    const data=await call("/tablesdb/game/tables/guild_members/rows?"+params);
    return data.rows.map(row=>({name:row.displayName,points:row.score}));
  }};
}
