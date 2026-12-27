import assert from "node:assert/strict";
import fs from "node:fs";
import { heroSkillTabsView } from "./hero_catalog.js";
import { cumulativeExp } from "./account_level_store.js";
import { legalGateCheck } from "./legal_store.js";
let pass=0; const ok=(c,l)=>{assert.ok(c,l);pass++;console.log("PASS",l);};
const v=heroSkillTabsView();
ok(v.every(h=>h.tabs[0].text.trim().length>0),"tab Gốc đủ 100 tướng không trống");
for(const id of [41,42,46,49]) ok(v[id-1].tabs[0].text.includes(":"),"Gốc tướng "+id+" có mô tả skill");
ok(v[40].tabs[0].text.includes("Đại Việt")&&v[40].tabs[0].text.includes("Thủ Pháp"),"Lý Nhật Tôn đủ Đại Việt+Thủ Pháp");
ok(cumulativeExp(50)===5385&&cumulativeExp(80)===13485,"tích lũy Lv50 5385 Lv80 13485");
ok(Math.abs(cumulativeExp(50)/90-59.8)<0.2&&Math.abs(cumulativeExp(80)/90-149.8)<0.2,"trần 90 EXP/ngày nhịp Lv50~60 ngày Lv80~150 ngày");
const src=fs.readFileSync(new URL("./server.js",import.meta.url),"utf8");
ok(src.includes('accountGate({$id:String(gateId)}, "chat")'),"gate chat sảnh+trận+thoại nhanh");
ok(src.includes("60-(m.expDay[_d]||0)"),"trần EXP trận 60/ngày");
ok(src.includes("legal_sweep")&&src.includes("30000"),"sweep server 30 giây đếm giờ dưới 18");
// Chơi liên tục 61 phút, sweep mỗi 30s: ghi đủ, chặn ở 60 phút
const rows=new Map([["guild_members:kid",{legal:{complete:true,phoneVerifiedAt:1,birthDate:"2012-01-01"}}]]);
const db={async transaction(fn){const tx={async get(t,id){return structuredClone(rows.get(t+":"+id)||null);},async put(t,id,val){rows.set(t+":"+id,structuredClone(val));}};return fn(tx);}};
const t0=Date.parse("2026-12-27T01:00:00Z"); let gate=null;
for(let i=0;i<=122;i++) gate=await legalGateCheck(db,{$id:"kid"},t0+i*30000);
const secs=rows.get("guild_members:kid").legalPlay.seconds;
ok(secs>=3600,"chơi 61 phút ghi "+secs+" giây, không còn 90 giây");
ok(gate.blocked&&gate.code==="under18_limit","đạt 60 phút bị chặn đúng luật");
// Vắng 8 giờ một lần chạm: chỉ cộng tối đa 90 giây, không khóa oan
rows.set("guild_members:kid2",{legal:{complete:true,phoneVerifiedAt:1,birthDate:"2012-01-01"},legalPlay:{day:"2026-12-27",seconds:0,lastSeenAt:t0}});
gate=await legalGateCheck(db,{$id:"kid2"},t0+8*3600000);
ok(!gate.blocked&&rows.get("guild_members:kid2").legalPlay.seconds===90,"vắng 8 giờ không khóa oan");
console.log(pass+" PASS");
