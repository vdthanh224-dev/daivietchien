import assert from 'node:assert';
import { availableHeroIds, heroAvailabilityView, heroSkillTabsView, isHeroAvailableInMode } from './hero_catalog.js';
import { createDeck80, createDeck150 } from './functions/game-engine/src/deck.js';
import { getModeRules } from './functions/game-engine/src/modeRegistry.js';
import { marketAction } from './market_store.js';
import { gachaAction } from './gacha_store.js';
import { deletionGate } from './account_deletion_store.js';
let pass=0; const ok=(c,m)=>{assert(c,m);pass++;console.log('PASS',m)};
for (const mode of ['2v2','1v1','dynasty_5','quoc_chien']) {
  const ids=availableHeroIds(mode);
  for (const hidden of [2,4,7,10,13,19,25,26,29,33]) ok(!ids.includes(hidden),`${mode} ẩn ${hidden}`);
}
ok(!isHeroAvailableInMode(88,'1v1') && isHeroAvailableInMode(88,'2v2'),'Lê Lai chỉ ẩn 1v1');
ok(heroAvailabilityView().find(h=>h.heroId===2).statusText.startsWith('Chưa có trong:'),'status text');
const tabs=heroSkillTabsView(); ok(tabs.length===100 && tabs.every(h=>h.tabs.length===4),'100 tướng 4 tab');
ok(tabs.filter(h=>h.tabs[1].changed).length===19,'1v1 khác 19');
ok(tabs.filter(h=>h.tabs[2].changed).length===21,'Vương Triều khác 21');
ok(tabs.every(h=>h.tabs[3].text==='Không đổi'&&h.tabs[3].tone==='cold'),'Quốc Chiến Không đổi lạnh');
ok(getModeRules('1v1')&&getModeRules('quoc_chien'),'modeId 1v1/quoc_chien');
for (const [name,deck] of [['104',createDeck80()],['130',createDeck150()]]) {
  const suits=new Set(deck.map(c=>c.suit));
  ok([...suits].every(s=>['Đỏ','Cam','Đen','Xanh Dương'].includes(s)),`bộ ${name} bốn màu ${[...suits]}`);
}
const fakeDb=(store)=>({transaction:async fn=>fn({get:async(c,id)=>store[c+':'+id]||null,put:async(c,id,v)=>{store[c+':'+id]=v}})});
let store={'guild_members:u1':{silver:100000000,receipts:{}}};
let db=fakeDb(store);
let r=await marketAction(db,{$id:'u1'},{action:'market_trade',item:'rice',side:'buy',quantity:6000,requestId:'m1'});
ok(r.quantity===6000,'chợ mua 6000 không trần');
store={'guild_members:u1':{shards:{1:100},tickets:0,shardExchange:{week:Math.floor((Date.now()+7*3600000)/(7*86400000)),chosen:99,tickets:99}}};
db=fakeDb(store);
r=await gachaAction(db,{$id:'u1'},{action:'gacha_exchange',to:'ticket'});
ok(r.ok,'Thần Điện đổi vé không trần tuần');
const badDb={transaction:async()=>{throw new Error('db down')}};
r=await deletionGate(badDb,{$id:'u1'},'ws');
ok(r?.code==='deletion_gate_unavailable','deletion gate fail-closed');
console.log(`Tổng ${pass} PASS`);
