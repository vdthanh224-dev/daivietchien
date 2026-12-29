// Cổng mở từng tướng (Bệ hạ chốt 2026-12-28): xong tướng nào đưa game tướng đó.
// Một thao tác mở tướng chỉ qua khi đủ skill/AI/asset/cân bằng 45-55%,
// chặn mở nửa vời. Tướng chưa đạt giữ ẩn chọn, không chờ trọn bộ.
import evidenceData from "./hero_balance_evidence.json" with { type: "json" };
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const _regFile=new URL("./hero_open_registry.json",import.meta.url);
import { HEROES, SKILLS } from "./functions/game-engine/src/heroes.js";
import { AI_SKILL_IDS } from "./ai_skill_ids.js";
import { ENGINE_SKILL_IDS } from "./engine_skill_ids.js";
import { poolEntryForHero } from "./hero_pool_100.js";
export function canOpenHero(check = {}, heroId = check.heroId) {
  const missing = [];
  const hero=HEROES[`HERO_${heroId}`];
  const skillOk=!!hero&&Array.isArray(hero.skills)&&hero.skills.length>=2&&hero.skills.every(id=>SKILLS[id]?.name&&SKILLS[id]?.description);
  if (!skillOk) missing.push("skill");
  if (!skillOk||!hero.skills.every(id=>AI_SKILL_IDS.has(id)&&ENGINE_SKILL_IDS.has(id))) missing.push("ai");
  const _pool=poolEntryForHero(heroId); if (!_pool?.heroId||_pool.name!==hero?.name) missing.push("asset");
  const wr = Number(check.winRate);
  if (!Number.isFinite(wr) || wr < 45 || wr > 55) missing.push("balance45-55"); const ev=evidenceData; if(!check.evidence||check.evidence.matches!==ev.matches||JSON.stringify(check.evidence.seeds)!==JSON.stringify(ev.seeds)||check.evidence.commit!==ev.commit||ev.rates[String(heroId)]!==wr)missing.push("evidence");
  return { ok: missing.length === 0, missing };
}
export async function openHero(hero, check = {}) {
  const _hid=hero?.heroId ?? hero?.id; if(typeof _hid!=='number'||!Number.isInteger(_hid)||_hid<1) throw new Error('Chưa mở được tướng: thiếu heroId'); if(check.heroId!==undefined&&check.heroId!==_hid) throw new Error('Chưa mở được tướng: heroId lệch'); const _real=HEROES[`HERO_${_hid}`]; if(!_real||hero.name!==_real.name) throw new Error('Chưa mở được tướng: tên không khớp'); if(HERO_OPEN_REGISTRY[_hid]) throw new Error('Tướng đã mở'); const gate = canOpenHero(check, _hid);
  if (!gate.ok) throw new Error(`Chưa mở được ${hero?.name || "tướng"}: thiếu ${gate.missing.join(", ")}`);
  HERO_OPEN_REGISTRY[_hid]={skill:true,ai:true,asset:true,winRate:Number(check.winRate),evidence:check.evidence};try{writeFileSync(_regFile,JSON.stringify(HERO_OPEN_REGISTRY))}catch{} try{await saveHeroOpenRegistry()}catch(e){delete HERO_OPEN_REGISTRY[_hid];try{writeFileSync(_regFile,JSON.stringify(HERO_OPEN_REGISTRY))}catch{} throw e} return { ...hero, opened: true, openedAt: Date.now() };
}

// Sổ đạt thật phía server, client tự khai không mở được.
export const HERO_OPEN_REGISTRY = {101:{skill:true,ai:true,asset:true,winRate:50.22,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 102:{skill:true,ai:true,asset:true,winRate:49.58,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 103:{skill:true,ai:true,asset:true,winRate:48.13,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 104:{skill:true,ai:true,asset:true,winRate:51.9,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 105:{skill:true,ai:true,asset:true,winRate:50.85,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 106:{skill:true,ai:true,asset:true,winRate:48.15,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 107:{skill:true,ai:true,asset:true,winRate:50.2,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 108:{skill:true,ai:true,asset:true,winRate:50.04,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 109:{skill:true,ai:true,asset:true,winRate:52.2,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}, 110:{skill:true,ai:true,asset:true,winRate:48.71,evidence:{source:"PDF-V2",matches:12600,seeds:[42,2026],commit:"443fcc7",file:"server/hero_balance_evidence.json"}}}; // Hồng Bàng 101-110 tỉ lệ gộp 12.600 trận PDF V2
export function heroGatePassed(id){return canOpenHero(HERO_OPEN_REGISTRY[id]||{},id).ok;}

try{if(existsSync(_regFile)){const _r=JSON.parse(readFileSync(_regFile,'utf8'));if(_r&&typeof _r==='object'&&!Array.isArray(_r))for(const [k,v] of Object.entries(_r))if(canOpenHero(v,Number(k)).ok)HERO_OPEN_REGISTRY[k]=v;}}catch{}

let _db=null;
export function setHeroOpenDb(db){_db=db;}
export async function loadHeroOpenRegistry(db){_db=db||_db;if(!_db)return false;try{const row=await _db.get('guilds','hero_open_registry_v1');if(row?.registry&&typeof row.registry==='object'&&!Array.isArray(row.registry))for(const [k,v] of Object.entries(row.registry))if(canOpenHero(v,Number(k)).ok)HERO_OPEN_REGISTRY[k]=v;return true;}catch{return false;}}
export async function saveHeroOpenRegistry(){if(!_db)throw new Error('Thiếu kho sổ mở tướng');await _db.put('guilds','hero_open_registry_v1',{registry:HERO_OPEN_REGISTRY});}
