import assert from "node:assert/strict";
import { accrueEstateRice, playerId } from "./campaign_store.js";
import { accrueEstateWood, estateAction } from "./estate_store.js";
import { estateRiceCap, estateWoodCap } from "./campaign_rules.js";
const DAY = 86400000, now = Date.UTC(2026, 11, 26);
// Vắng 30 ngày Lv15 Chính75: tối đa 9648 + 4824
const estate = { fields: Array.from({length:4},()=>({level:15,storedKg:0,riceAt:now-30*DAY})),
  woodshops: Array.from({length:4},()=>({level:15,storedWood:0,woodAt:now-30*DAY})) };
accrueEstateRice(estate, now, 75); accrueEstateWood(estate, now, 75);
assert.equal(estate.fields.reduce((a,f)=>a+f.storedKg,0), 9648);
assert.equal(estate.woodshops.reduce((a,w)=>a+w.storedWood,0), 4824);
// Cũ vượt trần giữ nguyên, không sản xuất thêm
const old = { fields:[{level:1,storedKg:99999,riceAt:now-30*DAY}], woodshops:[{level:1,storedWood:8888,woodAt:now-30*DAY}] };
accrueEstateRice(old, now, 75); accrueEstateWood(old, now, 75);
assert.equal(old.fields[0].storedKg, 99999); assert.equal(old.woodshops[0].storedWood, 8888);
// Chính tăng trần tăng; Chính giảm không xóa hàng
assert.equal(estateRiceCap(15,150), 4824); assert.equal(estateWoodCap(15,150), 2412);
const pol = { fields:[{level:15,storedKg:2412,riceAt:now-DAY}] };
accrueEstateRice(pol, now, 75); assert.equal(pol.fields[0].storedKg, 2412);
// Nâng cấp khi đầy: cấp cũ tới finish, xong trần mới chạy tiếp
const up = { fields:[{level:1,storedKg:600,riceAt:now-DAY,job:{level:2,finishAt:now}}] };
accrueEstateRice(up, now+DAY, 75);
assert.equal(up.fields[0].level, 2); assert.equal(up.fields[0].storedKg, estateRiceCap(2,75));
// Thu khi đầy đúng trần rồi chạy tiếp + gửi đôi không nhân đôi (qua estateAction fake db)
const rows = new Map(); let queue = Promise.resolve();
const db = { transaction(work){ const run=queue.then(()=>work({
  get: async(c,id)=>rows.get(c+"/"+id)?structuredClone(rows.get(c+"/"+id)):null,
  put: async(c,id,v)=>rows.set(c+"/"+id,structuredClone(v)),
  remove: async(c,id)=>rows.delete(c+"/"+id)})); queue=run.catch(()=>{}); return run; } };
const user = { $id:"cap-user", name:"Cap", prefs:{level:10,silver:0} };
// seed estate đầy Lv15 qua view trước? ghi trực tiếp bằng action view rồi sửa rows
const pid = await playerId(user.$id);
rows.set("guilds/e"+pid.slice(1), { villa:{level:15},
  fields:Array.from({length:4},()=>({level:15,storedKg:0,riceAt:now-30*DAY})),
  woodshops:Array.from({length:4},()=>({level:15,storedWood:0,woodAt:now-30*DAY})) });
let view = await estateAction(db, user, {action:"estate_view"}, now);
assert.equal(view.estate.storage.riceStored, 9648); assert.equal(view.estate.storage.riceCap, 9648);
assert.equal(view.estate.storage.woodStored, 4824); assert.equal(view.estate.storage.fields[0].full, true);
assert.ok(view.estate.storage.fields[0].perHour > 0 && view.estate.storage.fields[0].fullAt === now);
let harvest = await estateAction(db, user, {action:"estate_harvest",fieldIndex:-1,requestId:"cap-harvest-1"}, now);
assert.equal(harvest.harvestedKg, 9648);
let again = await estateAction(db, user, {action:"estate_harvest",fieldIndex:-1,requestId:"cap-harvest-1"}, now);
assert.equal(again.harvestedKg, 0); assert.equal(again.foodKg, harvest.foodKg);
view = await estateAction(db, user, {action:"estate_view"}, now+3600000);
assert.ok(view.estate.storage.riceStored > 0 && view.estate.storage.riceStored < 9648, "thu xong chạy tiếp không bù ngược");
console.log("PASS estate-cap: 30ngay Lv15 9648+4824, cu vuot giu, Chinh, nang cap, thu+gui doi, storage view");
