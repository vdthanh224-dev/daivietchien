import assert from "node:assert/strict";
import {guildAction,guildWeek,appwriteGuildDb} from "./guild_store.js";
const records=new Map();let queue=Promise.resolve();
const db={transaction(work){const next=queue.then(async()=>{
 const staged=new Map([...records].map(([k,v])=>[k,structuredClone(v)]));
 const out=await work({get:async(c,id)=>structuredClone(staged.get(c+"/"+id)||null),put:async(c,id,v)=>staged.set(c+"/"+id,structuredClone(v)),remove:async(c,id)=>staged.delete(c+"/"+id)});
 records.clear();for(const [k,v] of staged)records.set(k,v);return out;
});queue=next.catch(()=>{});return next;}};
let now=Date.parse("2026-12-09T12:00:00+07:00");
const user={$id:"a",name:"Đoàn trưởng",prefs:{heroShards:JSON.stringify({47:2}),workshop:"{}"}}, other={$id:"b",name:"Đồng đội",prefs:{}};
const run=(u,input,match=null,time=now)=>guildAction(db,u,input,match,time);
let out=await run(user,{action:"create",name:"Đông Sơn",tag:"DSON"});assert.equal(out.guild.id,"g_DSON");
await assert.rejects(run(user,{action:"create",name:"abc",tag:"ABC"}));
out=await run(other,{action:"join",guild:"g_DSON"});
assert.equal(out.capacity,50);
assert.equal(out.guild.capacity,out.capacity);
assert.equal(out.guild.memberCount,2);
const originalGuild=records.get("guilds/g_DSON");
records.set("guilds/g_DSON",{...originalGuild,members:[...originalGuild.members,...Array(48).fill("extra")]});
await assert.rejects(run({$id:"late",name:"Late joiner"},{action:"join",guild:"g_DSON"}),/đã đầy/);
records.set("guilds/g_DSON",originalGuild);
await run(other,{action:"request",hero:47});
await Promise.all(Array.from({length:4},()=>run(user,{action:"donate",to:"b",hero:47}).catch(e=>e)));
out=await run(user,{action:"view"});assert.equal(out.wallet.shards[47],-2);assert.equal(out.wallet.silver,100);
let received=await run(other,{action:"view"});assert.equal(received.wallet.shards[47],2);
await assert.rejects(run(other,{action:"request",hero:1}));
await assert.rejects(run(user,{action:"donate",to:"a",hero:47}));
const match={matchId:"same",finishedAt:now+1,won:true,bossPoints:50};
await Promise.all(Array.from({length:5},()=>run(user,{action:"match"},match)));
out=await run(user,{action:"view"});assert.equal(out.bossPoints,50);assert.equal(out.points,140);
for(let i=0;i<9;i++) await run(user,{action:"match"},{...match,matchId:"match"+i,bossPoints:0});
out=await run(user,{action:"chest",tier:1000});assert.equal(out.wallet.silver,600);
await assert.rejects(run(user,{action:"chest",tier:1000}));
const future=now+7*86400000;
assert.notEqual(guildWeek(now),guildWeek(future));
out=await run(user,{action:"view"},null,future);assert.equal(out.points,0);assert.deepEqual(out.claimed,[]);
await run(user,{action:"leave"});
out=await run(other,{action:"view"});assert.equal(out.role,"LEADER");assert.equal(out.members.length,1);
await run(other,{action:"leave"});assert(!records.has("guilds/g_DSON"));
await run(other,{action:"create",name:"Đoàn mới",tag:"MOI"});
await assert.rejects(run(other,{action:"request",hero:2}));
await run(other,{action:"request",hero:2},null,now+86400000);
await assert.rejects(run(user,{action:"join",guild:"../invalid"}));
await assert.rejects(run(user,{action:"match"}));
// The HTTP adapter stages every mutation and retries a conflicting commit as a unit.
const committed=new Map(), transactions=new Map(), calls=[];
const directoryRows=Array.from({length:30},(_,i)=>{
 const tag="D"+String(i).padStart(2,"0");
 return {$id:"g_"+tag,data:JSON.stringify({tag,name:"Đoàn "+tag,members:Array(i+1).fill("private-account"),leader:"private-leader"})};
});
directoryRows.push({$id:"rreceipt",data:JSON.stringify({receipt:true})});
let sequence=0, conflicts=1;
const request=async(path,options={})=>{
 const url=new URL("https://appwrite.test"+path), method=options.method||"GET";
 const body=options.body?JSON.parse(options.body):{};
 calls.push({path,method,body});
 const response=(value,status=200)=>new Response(JSON.stringify(value),{status});
 if(url.pathname==="/tablesdb/transactions") {
  const id="tx"+(++sequence);transactions.set(id,new Map(committed));return response({$id:id},201);
 }
 if(url.pathname.startsWith("/tablesdb/transactions/")) {
  const id=url.pathname.split("/").at(-1);
  if(body.rollback){transactions.delete(id);return response({});}
  if(conflicts-->0)return response({},409);
  committed.clear();for(const [k,v] of transactions.get(id))committed.set(k,v);
  transactions.delete(id);return response({});
 }
 const parts=url.pathname.split("/"), collection=parts[4], id=parts[6]||body.rowId;
 if(method==="GET"&&!id) {
  const queries=url.searchParams.getAll("queries[]").map(JSON.parse);
  if(collection==="guilds") {
   const cursor=queries.find(q=>q.method==="greaterThan"&&q.attribute==="$id")?.values[0] || "";
   const limit=queries.find(q=>q.method==="limit").values[0];
   assert(queries.some(q=>q.method==="startsWith"&&q.attribute==="$id"&&q.values[0]==="g_"));
   assert(queries.some(q=>q.method==="orderAsc"&&q.attribute==="$id"));
   return response({rows:directoryRows.filter(row=>row.$id.startsWith("g_")&&row.$id>cursor).slice(0,limit)});
  }
  assert(queries.some(q=>q.method==="orderDesc"&&q.attribute==="score"));
  return response({rows:[{displayName:"Đồng đội",score:50}]});
 }
 const tid=method==="GET"?url.searchParams.get("transactionId"):body.transactionId;
 if(method==="GET"&&!tid)return committed.has(collection+"/"+id)?response(committed.get(collection+"/"+id)):response({},404);
 assert(tid&&transactions.has(tid),"Row operations belong to the transaction");
 const rows=transactions.get(tid), key=collection+"/"+id;
 if(method==="GET")return rows.has(key)?response(rows.get(key)):response({},404);
 if(method==="DELETE"){rows.delete(key);return response({});}
 const data=method==="PATCH"?{...rows.get(key),...body.data}:body.data;
 if(method==="POST"&&rows.has(key))return response({},409);
 rows.set(key,data);return response(data,method==="POST"?201:200);
};
const adapter=appwriteGuildDb(request,"test-key");
await adapter.transaction(async tx=>{
 assert.equal(await tx.get("guild_members","x"),null);
 await tx.put("guild_members","x",{bossPoints:50,name:"Đồng đội"});
 assert.equal((await tx.get("guild_members","x")).bossPoints,50);
 await tx.put("guild_members","x",{bossPoints:60,name:"Đồng đội"});
 await tx.put("guilds","gone",{name:"Tạm"});
 await tx.remove("guilds","gone");
});
assert.equal(JSON.parse(committed.get("guild_members/x").data).bossPoints,60);
assert.equal((await adapter.get("guild_members","x")).bossPoints,60);
assert.equal(await adapter.get("guild_members","missing"),null);
assert(!committed.has("guilds/gone"));
assert.equal(calls.filter(c=>c.body.rollback).length,1);
await assert.rejects(adapter.transaction(async tx=>{
 await tx.get("guild_members","x");
 await tx.put("guild_members","x",{bossPoints:999,name:"Lỗi"});
 throw Error("rollback");
}));
assert.equal(JSON.parse(committed.get("guild_members/x").data).bossPoints,60);
assert.deepEqual(await adapter.ranking(),[{name:"Đồng đội",points:50}]);
const firstPage=await guildAction(adapter,user,{action:"directory"});
assert.equal(firstPage.capacity,50);
assert.equal(firstPage.guilds.length,25);
assert.deepEqual(firstPage.guilds[0],{id:"g_D00",name:"Đoàn D00",tag:"D00",memberCount:1,capacity:50});
assert.equal(firstPage.nextCursor,"g_D24");
directoryRows.splice(24,1); // The guild used as the page boundary may dissolve between requests.
const lastPage=await guildAction(adapter,user,{action:"directory",cursor:firstPage.nextCursor});
assert.equal(lastPage.guilds.length,5);
assert.equal(lastPage.guilds[0].id,"g_D25");
assert.equal(lastPage.guilds.at(-1).memberCount,30);
assert.equal(lastPage.nextCursor,"");
await assert.rejects(guildAction(adapter,user,{action:"directory",cursor:"rreceipt"}),/không hợp lệ/);
await assert.rejects(guildAction(adapter,user,{action:"directory",cursor:42}),/không hợp lệ/);
assert.deepEqual(await guildAction(adapter,user,{action:"directory",cursor:"g_END"}),{guilds:[],capacity:50,nextCursor:""});
assert(calls.some(c=>c.path.startsWith("/tablesdb/game/tables/guild_members/rows")&&c.body.rowId==="x"));
assert(calls.every(c=>!c.path.startsWith("/databases/")));
console.log("PASS guild directory paging, public member counts and capacity");
console.log("PASS Appwrite staging, read-your-writes, commit conflict retry and rollback");
console.log("PASS guild creation, join, leave, leader handover, concurrent donation, wallet, duplicate rewards and weekly rollover");
