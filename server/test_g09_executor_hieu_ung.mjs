import assert from "node:assert/strict";
import { apDungHieuUngG09, tickHieuUngG09, tongChiSoG09, biKhongCheG09,
  configureExecutorG09, executorConfigSummaryG09, executorSummaryG09,
  CATALOG_EXECUTOR_G09, KHOA_CUC_TRI_CHO_PHAN_G09 } from "./functions/game-engine/src/executorHieuUngG09.js";
let groups=0; const ok=(n)=>{groups++;console.log("PASS",n);};
const players=[
 {id:"a",alive:true,relation:"ban-than",kcTuActor:0},
 {id:"allyFar",alive:true,relation:"dong-minh-khac",kcTuActor:3},
 {id:"allyFar2",alive:true,relation:"dong-minh-khac",kcTuActor:3},
 {id:"allyNear",alive:true,relation:"dong-minh-khac",kcTuActor:1},
 {id:"enemy",alive:true,relation:"dich",kcTuActor:1},
 {id:"deadAlly",alive:false,relation:"dong-minh-khac",kcTuActor:9}];
const base={effects:[]};
const inp=(skillId,targetId,extra={})=>({skillId,actorId:"a",targetId,players,serverContext:true,...extra});
// 1 co tat/allowlist rong mac dinh: nhuong, state nguyen ref
assert.deepEqual(executorConfigSummaryG09(),{enabled:false,allowlist:[]});
let r=apDungHieuUngG09(base,inp("DD47_TO_LICH","allyFar"));
assert.equal(r.quyetDinh,"NHUONG_LEGACY"); assert.equal(r.state,base); ok("co tat nhuong legacy");
// 2 bat co trong test + allowlist
configureExecutorG09({enabled:true,skills:["DD47_TO_LICH","DD47_HOA_LU","DD47_CAT_LUONG_NGUYEN","DD47_TAM_CONG_THANH",...KHOA_CUC_TRI_CHO_PHAN_G09,"__proto__","LA"]});
assert.equal(executorConfigSummaryG09().allowlist.length,8);
// To Lich: dong minh xa nhat (hoa 3/3 chon ai cung duoc), giam40 tru+1, nguoi chet kc9 khong tinh
r=apDungHieuUngG09(base,inp("DD47_TO_LICH","allyFar2"));
assert.equal(r.quyetDinh,"DA_THI_HANH"); assert.equal(r.motPhan,false);
assert.equal(tongChiSoG09(r.state,"allyFar2","giamSatThuongNhan"),40);
assert.equal(tongChiSoG09(r.state,"allyFar2","gioiHanTruBai"),1);
assert.equal(base.effects.length,0); // khong dot bien goc
ok("To Lich dong minh xa nhat giam40 tru+1");
// Hoa Lu gan nhat giam30; sai cuc tri / buff dich / buff ban than -> chan
r=apDungHieuUngG09(base,inp("DD47_HOA_LU","allyNear"));
assert.equal(tongChiSoG09(r.state,"allyNear","giamSatThuongNhan"),30);
assert.equal(apDungHieuUngG09(base,inp("DD47_HOA_LU","allyFar")).code,"SAI_KHOANG_CACH_CUC_TRI");
assert.equal(apDungHieuUngG09(base,inp("DD47_TO_LICH","enemy")).code,"SAI_PHIA_MUC_TIEU");
assert.equal(apDungHieuUngG09(base,inp("DD47_TO_LICH","a")).code,"DINH_DANH_KHONG_HOP_LE");
ok("Hoa Lu gan nhat giam30 + chan sai phia/cuc tri");
// 4 khoa cuc tri khac: fail-closed CHO_PHAN du bat co+allowlist
for(const k of KHOA_CUC_TRI_CHO_PHAN_G09){
  const x=apDungHieuUngG09(base,inp(k,"allyNear"));
  assert.equal(x.quyetDinh,"CHAN_FAIL_CLOSED"); assert.equal(x.code,"CHO_PHAN_KHOA_MUC_TIEU"); assert.equal(x.state,base);
} ok("4 khoa cuc tri khac fail-closed CHO_PHAN_KHOA_MUC_TIEU");
// debuff Cat Luong: tru-2, danh dau mot phan
r=apDungHieuUngG09(base,inp("DD47_CAT_LUONG_NGUYEN","enemy"));
assert.equal(r.quyetDinh,"DA_THI_HANH"); assert.equal(r.motPhan,true);
assert.equal(tongChiSoG09(r.state,"enemy","gioiHanTruBai"),-2); ok("debuff Cat Luong tru-2 mot phan");
// khong che Tam Cong Thanh
r=apDungHieuUngG09(base,inp("DD47_TAM_CONG_THANH","enemy"));
assert.equal(biKhongCheG09(r.state,"enemy","chon_lai_muc_tieu_tram_hoac_mat_tac_dung"),true);
assert.equal(biKhongCheG09(r.state,"allyNear"),false); ok("khong che Tam Cong Thanh");
// lam moi khong cong don + tick het han
let s=apDungHieuUngG09(base,inp("DD47_TO_LICH","allyFar")).state;
s=apDungHieuUngG09(s,inp("DD47_TO_LICH","allyFar")).state;
assert.equal(s.effects.length,1); assert.equal(tongChiSoG09(s,"allyFar","giamSatThuongNhan"),40);
s=tickHieuUngG09(s); assert.equal(s.effects.length,0); ok("lam moi khong cong don + tick het han");
// tiem so/truong la/thieu serverContext/khoa la/muc tieu chet/thieu kc
assert.equal(apDungHieuUngG09(base,inp("DD47_TO_LICH","allyFar",{giamSatThuongNhan:999})).code,"INPUT_TRUONG_LA");
assert.equal(apDungHieuUngG09(base,{...inp("DD47_TO_LICH","allyFar"),serverContext:false}).code,"THIEU_SERVER_CONTEXT_EXECUTOR");
assert.equal(apDungHieuUngG09(base,inp("DD47_TO_LICH","deadAlly")).code,"MUC_TIEU_DA_CHET_HOAC_THIEU");
const noKc=players.map(p=>p.id==="allyNear"?{...p,kcTuActor:undefined}:p);
assert.equal(apDungHieuUngG09(base,{...inp("DD47_TO_LICH","allyFar"),players:noKc}).code,"THIEU_DU_LIEU_KHOANG_CACH_CUC_TRI");
assert.equal(apDungHieuUngG09(base,inp("CT0010_BACH_VIET","allyFar")).quyetDinh,"NHUONG_LEGACY"); // ngoai allowlist
ok("tiem so/context/chet/thieu kc fail-closed");
// catalog dong bang + summary
assert.throws(()=>{CATALOG_EXECUTOR_G09.DD47_TO_LICH.chiSo.giamSatThuongNhan=1;});
assert.deepEqual(executorSummaryG09(),{catalog:4,dayDu:3,motPhan:1,theoLoai:{buff:2,debuff:1,khong_che:1},khoaCucTriDaMo:2,khoaCucTriChoPhan:4});
// tat co cuoi test
configureExecutorG09({enabled:false,skills:[]});
assert.deepEqual(executorConfigSummaryG09(),{enabled:false,allowlist:[]});
ok("catalog freeze + summary + tat co cuoi test");
console.log(`PASS ${groups} nhom executor G09 lan03`);
