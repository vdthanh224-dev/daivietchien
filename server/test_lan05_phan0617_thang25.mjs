// Lan05 tang-toc24: phan 2026-12-31 06:17 — TAN_CONG ky nang + GIAM giu
// nguyen x1; chi Tram thuong = 2,5 x Vo (Diet Yeu Vo goc).
import assert from 'node:assert';
import { MAPPING, HE_SO_THEO_LOAI, scaleNumber } from './functions/game-engine/src/handlerDd47.js';
import { DINH_NGHIA_TAN_CONG } from './functions/game-engine/src/vaLoCt0010.js';
import { scaleNumberPhe1, REGISTRY_PHE1 } from './functions/game-engine/src/policyPhe1.js';
import { HE_SO_THEO_LOAI as HE2, scaleSo, kiemPolicyPhe2, REGISTRY_PHE2 } from './functions/game-engine/src/policy_phe2.js';
import { HE_SO_THEO_LOAI as HE3, scalePhe3Number, PHE3_POLICY } from './functions/game-engine/src/handlerPhe3.js';
import { POLICY_PHE4, scalePhe4 } from './functions/game-engine/src/policyPhe4.js';
import { tinhSoSatThuongG09, chayBuocSatThuongG09 } from './functions/game-engine/src/executorSatThuongG09.js';
import { doiChieuThang, tinhCoThang } from './functions/game-engine/src/aiPolicyHandlerThangG09.js';
import { raSoCungDongAG09 } from './functions/game-engine/src/g09DongASoCungGate.js';
let n=0; const ok=(c,m)=>{assert.ok(c,m);n++;};
// Bang he so
for (const [ten,he] of [['Dd47',HE_SO_THEO_LOAI],['Phe2',HE2],['Phe3',HE3]])
  for (const loai of ['TAN_CONG','GIAM','HOI','KHAC','TU_THANG']) ok(he[loai]===1,`${ten} ${loai}=1`);
ok(DINH_NGHIA_TAN_CONG.heSo===1,'DINH_NGHIA heSo=1');
// Ham thang: TAN_CONG + GIAM giu nguyen
assert.equal(scaleNumber({ten:'x',loai:'TAN_CONG',goc:50}).dich,50); n++;
assert.equal(scaleNumber({ten:'x',loai:'GIAM',goc:50}).dich,50); n++;
assert.equal(scaleNumberPhe1({loai:'TAN_CONG',goc:80}).dich,80); n++;
assert.equal(scaleSo({ten:'x',loai:'TAN_CONG',goc:60}).dich,60); n++;
assert.equal(scaleSo({ten:'x',loai:'GIAM',goc:35}).dich,35); n++;
// Phe3 cong thuc: Tram cong 1/4 Chinh 78 -> 19.5 (khong 48.75); giam =Tri giu nguyen
const tramCong=PHE3_POLICY.flatMap(r=>r.so).find(s=>s.ten.startsWith('Trảm cộng 1/4 Chính'));
assert.equal(scalePhe3Number(tramCong,{stats:{chinh:78}}).dich,19.5); n++;
const giamTri=PHE3_POLICY.flatMap(r=>r.so).find(s=>s.ten.startsWith('giảm =Trí ('));
assert.equal(scalePhe3Number(giamTri,{stats:{tri:85}}).dich,85); n++;
ok(scalePhe3Number(tramCong,{stats:{chinh:78}}).trangThaiThang==='DA_RO','phe3 DA_RO');
// Du lieu dich=goc moi loai, dac biet TAN_CONG/GIAM
for (const [ten,rows,get] of [['Dd47',MAPPING,r=>r.so],['Phe2',REGISTRY_PHE2,r=>r.so],['Phe4',POLICY_PHE4,r=>r.so]])
  for (const r of rows) for (const s of get(r)||[]) ok(s.heSo===1&&s.dich===s.goc,`${ten} ${r.key||r.skillNguon} ${s.ten}`);
for (const r of REGISTRY_PHE1) for (const s of r.soDd47||[]) ok(s.heSo===1&&s.dich===s.goc,'Phe1 soDd47');
for (const r of PHE3_POLICY) for (const s of r.so)
  if (s.gocMocDd47!==undefined) ok(s.dichMocDd47===s.gocMocDd47,`Phe3 moc ${r.key} ${s.ten}`);
ok(kiemPolicyPhe2().ok,'kiemPolicyPhe2 ok '+JSON.stringify(kiemPolicyPhe2().loi));
ok(doiChieuThang().ok,'doiChieuThang ok');
assert.equal(tinhCoThang({donTanCongGoc:50,phanGiam:20}).satThuong,30); n++; // khong 125-20
assert.equal(scalePhe4({loai:'TAN_CONG',goc:40,heSo:1}).dich,40); n++;
// Executor sat thuong: ky nang moi nguon x1, GIAM x1
for (const nguon of ['VO','TRI','CHINH','THONG','PHANG','LINH','CONG_THUC']) {
  const t=tinhSoSatThuongG09({soGoc:80,loai:'TAN_CONG',nguon});
  ok(t.ok&&t.heSo===1&&t.soDich===80,'TAN_CONG '+nguon+' giu nguyen');
}
assert.equal(tinhSoSatThuongG09({soGoc:50,loai:'GIAM',nguon:'VO'}).soDich,50); n++;
// Op TRAM giu luat rieng 2,5xVo; DIET_YEU Vo goc; GAY_SAT_THUONG ky nang x1
const state=()=>({players:[
  {id:1,hp:1000,maxHp:1000,voLuc:80,triLuc:0,isAlive:true},
  {id:2,hp:1000,maxHp:1000,voLuc:70,triLuc:0,isAlive:true}]});
const desc=(buoc)=>({schema:1,key:'DD47_PHO_MA_LY',vaiTro:[{vai:'dich',phia:'dich'}],buoc});
let r=chayBuocSatThuongG09({state:state(),actorId:1,descriptor:desc([{op:'TRAM',vai:'dich'}]),dichTheoVai:{dich:2},relationTheoVai:{dich:'dich'}});
ok(r.quyetDinh==='DA_THI_HANH_BUOC'&&r.suKien[0].heSo===2.5&&r.suKien[0].soTruocGiamTri===200,'TRAM 2,5x80=200 '+JSON.stringify(r));
r=chayBuocSatThuongG09({state:state(),actorId:1,descriptor:desc([{op:'TRAM',vai:'dich',kieuTram:'DIET_YEU'}]),dichTheoVai:{dich:2},relationTheoVai:{dich:'dich'}});
ok(r.suKien[0].heSo===1&&r.suKien[0].soTruocGiamTri===80,'DIET_YEU Vo goc 80');
r=chayBuocSatThuongG09({state:state(),actorId:1,descriptor:desc([{op:'GAY_SAT_THUONG',vai:'dich',soGoc:80,loai:'TAN_CONG',nguon:'VO'}]),dichTheoVai:{dich:2},relationTheoVai:{dich:'dich'}});
ok(r.suKien[0].heSo===1&&r.suKien[0].soTruocGiamTri===80,'GAY ky nang nguon VO giu 80, khong 200');
// Dong A: khong con so nhan 2,5
const ra=raSoCungDongAG09();
ok(ra.soNhanThang25===0,'DongA soNhanThang25=0, got '+ra.soNhanThang25);
console.log(`PASS test_lan05_phan0617_thang25 ${n} assert; DongA hash=${ra.maBamSoCung} soGiuNguyen=${ra.soGiuNguyen}/${ra.soMucSo}`);
