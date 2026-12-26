export const RENOWN_ID = "campaign_renown";
const PERIOD = 4 * 86400000, EPOCH = Date.parse("2026-12-21T00:00:00+07:00");
export const renownCycle = now => Math.floor((now - EPOCH) / PERIOD);
export const renownDeadline = now => EPOCH + (renownCycle(now) + 1) * PERIOD;
export const RENOWN_PRIZES = [
  {from:1,to:1,silver:20000,foodKg:2000}, {from:2,to:2,silver:15000,foodKg:1500},
  {from:3,to:3,silver:12000,foodKg:1200}, {from:4,to:10,silver:8000,foodKg:800},
  {from:11,to:50,silver:4000,foodKg:400}, {from:51,to:100,silver:2000,foodKg:200}
];
const ordered = board => Object.values(board.entries).filter(e=>e.points>0)
  .sort((a,b)=>b.points-a.points || a.scoredAt-b.scoredAt || a.uid.localeCompare(b.uid));
const archiveId = cycle => "campaign_top_" + cycle;

export async function renownBoard(tx, now) {
  const cycle=renownCycle(now), saved=await tx.get("guilds",RENOWN_ID);
  if(saved?.cycle===cycle)return saved;
  const board={cycle,entries:{},pending:saved?.pending||[]};
  if(saved) {
    const awards=ordered(saved).slice(0,100).map((entry,index)=>{
      const rank=index+1,prize=RENOWN_PRIZES.find(p=>rank>=p.from&&rank<=p.to);
      return {...entry,rank,silver:prize.silver,foodKg:prize.foodKg,paid:false};
    });
    if(awards.length) {
      await tx.put("guilds",archiveId(saved.cycle),{cycle:saved.cycle,awards});
      board.pending.push(saved.cycle);
    }
  }
  await tx.put("guilds",RENOWN_ID,board);
  return board;
}

// At most 20 recipients per transaction; no database traffic on ordinary battle ticks.
// ponytail: one score document suits the current single Render instance; move to
// indexed score rows before thousands of active participants per four-day cycle.
export async function payRenownPrizes(db, now=Date.now()) {
  const paid=[];
  for(;;) {
    const batch=await db.transaction(async tx=>{
    const board=await renownBoard(tx,now), cycle=board.pending[0];
    if(cycle===undefined)return {more:false,paid:[]};
    const archive=await tx.get("guilds",archiveId(cycle));
    if(!archive)throw Error("Thiếu kết quả chiến công đã chốt.");
    const recipients=archive.awards.filter(a=>!a.paid).slice(0,20);
    for(const award of recipients) {
      const [person,savedWallet]=await Promise.all([tx.get("guilds",award.pid),tx.get("guild_members",award.uid)]);
      if(!person)throw Error("Không tìm thấy người nhận thưởng chiến công.");
      const wallet=savedWallet||{name:award.name,silver:0,shards:{},bossPoints:0};
      wallet.silver=(wallet.silver||0)+award.silver;person.foodKg=(person.foodKg||0)+award.foodKg;
      if(!Number.isSafeInteger(wallet.silver)||!Number.isSafeInteger(person.foodKg))throw Error("Số dư thưởng chiến công không hợp lệ.");
      person.lastRenownReward={cycle,rank:award.rank,points:award.points,silver:award.silver,foodKg:award.foodKg,at:now};
      await tx.put("guild_members",award.uid,wallet);await tx.put("guilds",award.pid,person);
      award.paid=true;
    }
    await tx.put("guilds",archiveId(cycle),archive);
    if(archive.awards.every(a=>a.paid)) {board.pending.shift();await tx.put("guilds",RENOWN_ID,board);}
    return {more:board.pending.length>0,paid:recipients.map(a=>({uid:a.uid,cycle,rank:a.rank,points:a.points,silver:a.silver,foodKg:a.foodKg}))};
    });
    paid.push(...batch.paid);
    if(!batch.more)break;
  }
  return paid;
}

export async function campaignRenownView(db,user,pid,now=Date.now()) {
  return db.transaction(async tx=>{
    const [board,player,wallet]=await Promise.all([renownBoard(tx,now),tx.get("guilds",pid),tx.get("guild_members",user.$id)]);
    const entries=ordered(board), index=entries.findIndex(e=>e.uid===user.$id);
    const own=entries[index];
    return {renown:{cycle:board.cycle,endsAt:renownDeadline(now),startsAt:renownDeadline(now)-PERIOD,
      points:own?.points||0,rank:index<0?null:index+1,total:player?.renownTotal||0,participants:entries.length,
      entries:entries.slice(0,100).map((e,i)=>({rank:i+1,name:e.name,points:e.points,self:e.uid===user.$id})),
      prizes:RENOWN_PRIZES,lastReward:player?.lastRenownReward||null},serverTime:now,foodKg:player?.foodKg||0,
      ...(wallet?{wallet:{silver:wallet.silver,shards:wallet.shards||{},gold:Number.isSafeInteger(wallet.gold)?wallet.gold:0,tickets:Number.isSafeInteger(wallet.tickets)?wallet.tickets:0},bossPoints:wallet.bossPoints||0}:{})};
  });
}
