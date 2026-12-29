import assert from "node:assert/strict";
import { marketAction } from "./market_store.js";
let pass=0; const ok=(c,l)=>{assert.ok(c,l);pass++;console.log("PASS",l);};
function db(rows){let puts=0;return{puts:()=>puts,transaction:async fn=>fn({get:async(c,id)=>rows.get(c+":"+id)||null,put:async(c,id,v)=>{puts++;rows.set(c+":"+id,structuredClone(v));}})};}
const rows=new Map([["guilds:market_v1",{dau7:1,active7d:[],rice:{S:1000,R:400},wood:{S:1000,R:1200},history:[],volume:{rice:999},volumeDay:"2000-01-01"}],["guild_members:u1",{silver:100000,receipts:{}}]]);
const d=db(rows);
const v=await marketAction(d,{$id:"u1"},{action:"market_quote",item:"rice",quantity:999999});
ok(v.quote.available===false&&v.quote.buySilver===null,"quote vượt kho không âm/vô hạn");
ok(v.rice.volume24h===0,"volume reset theo ngày");
ok(d.puts()===0,"view/quote không ghi");
ok(v.caps.rice.unlimited===true,"không trần mua bán");
console.log(pass+" PASS");

// Nhật ký đóng ghi bền khi giao dịch vào pool hỏng; trùng requestId không trừ hai lần.
{
  const rows2=new Map([["guilds:market_v1",{dau7:1,active7d:[],rice:{S:NaN,R:NaN},wood:{S:1000,R:1200},history:[],volume:{}}],
    ["guild_members:u2",{silver:100000,receipts:{}}]]);
  const d2=db(rows2);
  const closed=await marketAction(d2,{$id:"u2"},{action:"market_trade",item:"rice",side:"buy",quantity:10,requestId:"c1"});
  ok(closed.ok===false&&closed.closed===true,"pool đóng trả ok:false");
  ok(rows2.get("guilds:market_v1").audit?.some(a=>a.event==="closed"&&a.item==="rice"),"nhật ký đóng ghi bền");
  const rows3=new Map([["guilds:market_v1",{dau7:1,active7d:[],rice:{S:100000,R:40000},wood:{S:1000,R:1200},history:[],volume:{}}],
    ["guild_members:u3",{silver:100000,receipts:{}}],["guilds:cp_u3",{}]]);
  const d3=db(rows3);
  const buy=await marketAction(d3,{$id:"u3"},{action:"market_trade",item:"rice",side:"buy",quantity:100,requestId:"b1"});
  const dup=await marketAction(d3,{$id:"u3"},{action:"market_trade",item:"rice",side:"buy",quantity:100,requestId:"b1"});
  ok(buy.silver>0&&dup.duplicate===true,"trùng requestId không giao dịch hai lần");
  console.log(pass+" PASS cho pool nhat ky dong");
}
