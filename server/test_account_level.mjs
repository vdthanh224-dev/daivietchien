import assert from "node:assert/strict";
import { expCostForLevel, cumulativeExp, levelForExp, accountLevelAction, MILESTONES } from "./account_level_store.js";
let pass=0; const ok=(c,l)=>{assert.ok(c,l);pass++;console.log("PASS",l);};
for(let lv=50;lv<80;lv++) assert.equal(expCostForLevel(lv),270);
ok(true,"EXP 270 mọi cấp 50→80 theo Hộ Bộ");
ok(cumulativeExp(50)===5385 && Math.round(cumulativeExp(50)/90)===60,"Lv50 5385 EXP 60 ngày ở 90/ngày");
ok(cumulativeExp(80)===13485 && Math.round(cumulativeExp(80)/90)===150,"Lv80 13485 EXP 150 ngày");
ok(levelForExp(cumulativeExp(50)).level===50 && levelForExp(cumulativeExp(50)-1).level===49,"biên Lv49/50");
ok(levelForExp(cumulativeExp(80)).level===80,"biên Lv80");
ok(!JSON.stringify(MILESTONES).match(/frame|cardBack|title/),"mốc không khung/lưng/danh hiệu");
const rows=new Map();
const db={async transaction(fn){const tx={async get(t,id){return structuredClone(rows.get(`${t}:${id}`)||null);},async put(t,id,v){rows.set(`${t}:${id}`,structuredClone(v));}};return fn(tx);}};
const now=Date.now();
// Hồi tố: EXP cũ theo sqrt cho Lv50 (50*49^2=120050) giữ Lv50, nhận mốc+skin
rows.set("guild_members:old",{accountExp:cumulativeExp(50),silver:0,ownedHeroes:[9]});
let r=await accountLevelAction(db,{$id:"old"},{action:"account_level_claim"},now);
ok(r.level>=50 && r.skins.includes("trieu_thi_trinh_dac_biet"),"hồi tố giữ cấp + skin Lv50");
ok(r.wallet.silver>0 && r.granted.silver===r.wallet.silver,"thưởng vào ví chuẩn silver");
const silver1=rows.get("guild_members:old").silver;
r=await accountLevelAction(db,{$id:"old"},{action:"account_level_claim"},now);
ok(rows.get("guild_members:old").silver===silver1 && r.granted.silver===0,"claim lại không cộng đôi");
r=await accountLevelAction(db,{$id:"old"},{action:"account_level_skin_equip",skinId:"trieu_thi_trinh_dac_biet"},now);
ok(r.equipped.heroId===9 && r.equippedSkins[9]==="trieu_thi_trinh_dac_biet","trang bị skin Triệu Thị Trinh thật");
r=await accountLevelAction(db,{$id:"old"},{action:"account_level_skin_equip",skinId:"thi_sach_dac_biet"},now);
ok(r.code==="skin_not_owned","chưa có skin Thi Sách không trang bị giả");
// Chọn tướng Lv15/35 + đã sở hữu đổi quà
rows.set("guild_members:new",{accountExp:cumulativeExp(35),expCurveV2:1,ownedHeroes:[59],shards:{},tickets:0});
r=await accountLevelAction(db,{$id:"new"},{action:"account_level_hero_claim",tier:15,heroId:1},now);
ok(r.granted.heroId===1 && r.ownedHeroes.includes(1),"Lv15 chọn Cao Lỗ");
r=await accountLevelAction(db,{$id:"new"},{action:"account_level_hero_claim",tier:15,heroId:4},now);
ok(r.duplicate && !r.ownedHeroes.includes(4),"Lv15 chọn một lần");
r=await accountLevelAction(db,{$id:"new"},{action:"account_level_hero_claim",tier:35,heroId:59},now);
ok(r.granted.converted && r.granted.shards[59]===30 && r.granted.tickets===2,"đã sở hữu đổi 30 mảnh+2 Vé");
r=await accountLevelAction(db,{$id:"new"},{action:"account_level_hero_claim",tier:35,heroId:99},now);
ok(!!r.error,"chọn tướng ngoài danh sách bị chặn");
// Lv80 skin Thi Sách
rows.set("guild_members:max",{accountExp:cumulativeExp(80),expCurveV2:1,ownedHeroes:[3,9]});
r=await accountLevelAction(db,{$id:"max"},{action:"account_level_claim"},now);
ok(r.level===80 && r.skins.includes("thi_sach_dac_biet") && r.skins.includes("trieu_thi_trinh_dac_biet"),"Lv80 nhận skin Thi Sách + hồi tố Lv50");
r=await accountLevelAction(db,{$id:"max"},{action:"account_level_skin_equip",skinId:"thi_sach_dac_biet"},now);
ok(r.equipped.heroId===3,"trang bị skin Thi Sách thật");
console.log(`\n${pass} PASS`);
// Bù walletDelta cũ + tiêu mảnh tự chọn + dọn biên lai
rows.set("guild_members:bu",{accountExp:cumulativeExp(20),expCurveV2:1,silver:0,walletDelta:{silver:5000,gold:10,tickets:2,skinTickets:1,shardChoice:15},
  expReceipts:Object.fromEntries(Array.from({length:600},(_,i)=>["k"+i,1]))});
r=await accountLevelAction(db,{$id:"bu"},{action:"account_level_view"},now);
ok(r.wallet.silver===5000 && r.wallet.pendingShards===15 && !rows.get("guild_members:bu").walletDelta,"bù walletDelta cũ vào ví chuẩn một lần");
ok(Object.keys(rows.get("guild_members:bu").expReceipts).length===500,"dọn expReceipts còn 500");
r=await accountLevelAction(db,{$id:"bu"},{action:"account_level_shard_spend",heroId:9,amount:10},now);
ok(r.granted.shards[9]===10 && r.wallet.pendingShards===5 && r.wallet.shards[9]===10,"tiêu mảnh tự chọn vào tướng");
r=await accountLevelAction(db,{$id:"bu"},{action:"account_level_shard_spend",heroId:9,amount:99},now);
ok(r.code==="insufficient_shards","tiêu quá mảnh bị chặn");
console.log(`Tổng ${pass} PASS`);
