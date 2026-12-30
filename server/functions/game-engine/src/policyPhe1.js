// CT0010 thi-hanh cum01-phe1 — policy/hieu ung phe1 (25 tuong x2=50, khong slot3).
// STAGING rieng, chua ap shared, co mac dinh TAT + allowlist RONG.
// 29 LEGACY_ENGINE: dat cong -> null uy quyen legacy (khong doi hieu ung dang chay).
// 6 DD47_POLICY_CHUA_HIEU_UNG + 15 CHUA_CO_HANDLER: bat+allowlist+neo dung -> fail-closed,
// tuyet doi khong bia hieu ung. Thang ngoai DD47 chua chot H13 -> khong tu nhan.
import { POLICY_PHE1, POLICY_PHE1_TONG, POLICY_PHE1_NGUON } from "./policyPhe1Data.js";
export { POLICY_PHE1_TONG, POLICY_PHE1_NGUON };
const deepFreeze=(o)=>{ if(o&&typeof o==="object"&&!Object.isFrozen(o)){ Object.freeze(o); for(const v of Object.values(o)) deepFreeze(v);} return o; };
export const REGISTRY_PHE1=deepFreeze(structuredClone(POLICY_PHE1));
const byKey=new Map(REGISTRY_PHE1.map(r=>[r.key,r]));
export const findPhe1=(key)=>byKey.get(String(key??"").trim().toUpperCase())??null;
export function summaryPhe1(){ return {...POLICY_PHE1_TONG,keys:REGISTRY_PHE1.length,
  uniqueKeys:new Set(REGISTRY_PHE1.map(r=>r.key)).size,
  uniqueSkills:new Set(REGISTRY_PHE1.map(r=>r.kyNang)).size}; }

// Thang phan 2026-12-31 06:17: TAN_CONG ky nang + GIAM deu giu nguyen x1 (x2,5 chi Tram=2,5xVo o engine). Va cum09 H1/H2.
const HE_SO={TAN_CONG:1,GIAM:1,HOI:1,KHAC:1,TU_THANG:1};
export function scaleNumberPhe1(s){
  if(!s||typeof s!=="object"||!Object.hasOwn(HE_SO,s.loai)) return {ok:false,code:"LOAI_THANG_LA"};
  if(s.daNhanThang) return {ok:false,code:"DA_NHAN_THANG"}; // truthy ke ca 1/'true'
  if(typeof s.goc!=="number"||!Number.isFinite(s.goc)) return {ok:false,code:"SO_GOC_RAC"};
  const dich=s.goc*HE_SO[s.loai];
  if(!Number.isFinite(dich)) return {ok:false,code:"TRAN_SO_THANG"};
  return {ok:true,loai:s.loai,goc:s.goc,heSo:HE_SO[s.loai],dich,daNhanThang:true};
}

// Danh tinh nghiem (cum09 H3): id/team phai string|number huu han, cung kieu moi so sanh.
const idHopLe=(v)=>(typeof v==="string"&&v.length>0)||(typeof v==="number"&&Number.isFinite(v));
export function relationPhe1(actor,target){
  if(!actor||!target||!idHopLe(actor.id)||!idHopLe(target.id)||!idHopLe(actor.team)||!idHopLe(target.team)) return null;
  if(typeof actor.id!==typeof target.id||typeof actor.team!==typeof target.team) return null;
  if(actor.id===target.id) return "ban-than";
  return actor.team===target.team?"dong-minh-khac":"dich";
}
function sideOk(side,rel){
  if(side==="CHUA_RO"||!rel) return false;
  if(side==="toan-bo") return true;
  if(side==="dong-minh-hoac-ban-than") return rel==="ban-than"||rel==="dong-minh-khac";
  return side===rel;
}
// Cuc tri tong quat: hoa chon trong nhom; chet loai; thieu truong -> fail-closed.
export function kiemCucTriPhe1(entry,targetId,players){
  const spec=entry?.cucTri; if(!spec) return {ok:true,code:"KHONG_CO_CUC_TRI"};
  if(spec.phamVi==="CHUA_RO"||spec.truong==="thoiDiemGaySatThuong") return {ok:false,code:"CUC_TRI_CHUA_RO_CAN_CU"};
  if(!Array.isArray(players)||!players.length) return {ok:false,code:"THIEU_DU_LIEU_CUC_TRI"};
  const ids=new Set();
  for(const p of players){ if(!p||!idHopLe(p.id)||ids.has(String(typeof p.id)+":"+p.id)) return {ok:false,code:"ID_RAC_HOAC_TRUNG"};
    ids.add(String(typeof p.id)+":"+p.id); }
  const pool=players.filter(p=>p.alive===true&&(
    spec.phamVi==="toan-ban"||spec.phamVi==="khoang-cach-2"||spec.phamVi==="pool-doi" ? true :
    p.relation===(spec.phamVi==="dich"?"dich":"dong-minh-khac")));
  if(!pool.length) return {ok:false,code:"KHONG_CO_NGUOI_TRONG_PHAM_VI_CUC_TRI"};
  if(spec.chon==="chenh-lech"){ // Giam Thue: chi kiem du lieu, cap chuyen la do hieu ung chua thi cong
    return pool.every(p=>Number.isInteger(p[spec.truong])&&p[spec.truong]>=0)
      ?{ok:true,code:"DAT_DU_LIEU_CHENH_LECH"}:{ok:false,code:"THIEU_DU_LIEU_CUC_TRI"}; }
  if(!pool.every(p=>typeof p[spec.truong]==="number"&&Number.isFinite(p[spec.truong])&&p[spec.truong]>=0))
    return {ok:false,code:"THIEU_DU_LIEU_CUC_TRI"};
  const vals=pool.map(p=>p[spec.truong]);
  const cuc=(spec.chon==="xa-nhat"||spec.chon==="nhieu-nhat")?Math.max(...vals):Math.min(...vals);
  const nhom=pool.filter(p=>p[spec.truong]===cuc).map(p=>p.id);
  return nhom.some(id=>id===targetId&&typeof id===typeof targetId)
    ?{ok:true,code:"DAT",cucTri:cuc,nhomIds:nhom}:{ok:false,code:"SAI_CUC_TRI",cucTri:cuc,nhomIds:nhom};
}
// Prompt (cum09 H5): nonce + han + dung nguoi + tieu thu 1 lan (tap da dung do caller cap).
export function kiemPromptPhe1(entry,prompt,now=Date.now()){
  if(!entry||entry.prompt==="khong") return {ok:true,code:"KHONG_CAN_PROMPT"};
  if(!prompt||typeof prompt!=="object") return {ok:false,code:"CHO_NGUOI_CHOI_CHON"};
  if(!idHopLe(prompt.promptId)||!idHopLe(prompt.nguoiChon)) return {ok:false,code:"PROMPT_THIEU_NONCE_HOAC_NGUOI"};
  if(typeof prompt.hetHan!=="number"||!Number.isFinite(prompt.hetHan)||prompt.hetHan<=now) return {ok:false,code:"PROMPT_HET_HAN"};
  if(prompt.daTieuThu) return {ok:false,code:"PROMPT_DA_TIEU_THU"};
  return {ok:true,code:"DAT"};
}
let config={enabled:false,allowlist:new Set()};
export function configurePhe1({enabled=false,skills=null}={}){
  const raw=Array.isArray(skills)?skills:String(skills??"").split(/[\s,;]+/);
  config={enabled:enabled===true,allowlist:new Set(raw.map(s=>String(s).trim().toUpperCase()).filter(k=>byKey.has(k)))};
  return {enabled:config.enabled,allowlist:[...config.allowlist].sort()};
}
export function phe1Enabled(env){ // null-safe (cum09 H9), rac=tat
  if(!env||typeof env!=="object") return false;
  const v=env.CT0010_PHE1_ENABLED; if(v===undefined||v===null||v==="") return false;
  return ["1","true","on","yes"].includes(String(v).trim().toLowerCase());
}
// Tien-kiem: thieu cong/allowlist/neo -> null legacy nguyen ven.
// Du cong ma chua hieu ung/side chua ro/sai phia/cuc tri/prompt -> {error,code} truoc dot bien.
export function precheckPhe1(input={}){
  if(!input||typeof input!=="object") return null;
  const key=String(input.skillId??input.key??"").trim().toUpperCase();
  const entry=byKey.get(key); if(!entry) return null;
  if(!config.enabled||!config.allowlist.has(key)) return null;
  if(input.actorHeroCode!==entry.heroCode||input.actorLost===true) return null;
  const fail=(code,extra={})=>({error:`CT0010 phe1 ${key}: ${code}`,code,handlerKey:key,...extra});
  if(input.actorAlive!==true) return fail("ACTOR_DA_CHET");
  if(input.targetAlive!==true) return fail("MUC_TIEU_DA_CHET");
  if(input.extraRoles?.length) return fail("VAI_TRO_THUA_LA"); // cum09 H6
  if(entry.side==="CHUA_RO") return fail("SIDE_CHUA_RO_CAN_PHAN");
  const rel=input.relation??relationPhe1(input.actor,input.target);
  if(!sideOk(entry.side,rel)) return fail("SAI_PHIA_MUC_TIEU",{relation:rel});
  const pr=kiemPromptPhe1(entry,input.prompt,input.now);
  if(!pr.ok) return fail(pr.code);
  if(entry.cucTri){ const k=kiemCucTriPhe1(entry,input.targetId,input.players);
    if(!k.ok) return fail(k.code,{nhomIds:k.nhomIds}); }
  if(entry.hieuUng!=="LEGACY_ENGINE") return fail("CHUA_THI_CONG_HIEU_UNG",{hieuUng:entry.hieuUng});
  return null; // legacy thi hanh nhu cu
}
