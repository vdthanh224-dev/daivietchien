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
