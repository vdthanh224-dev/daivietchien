// G09 DD13/DD24 — ra so cung ky nang 27 tuong cu (Hong Bang 12 + Thang Long 15).
// Chi ra/kiem, KHONG doi so can bang, KHONG mo co/allowlist, KHONG thi hanh hieu ung.
// Chay tu server/: node test_g09_dd13_dd24_so_cung.mjs
import assert from "node:assert/strict";
import { SKILL100_HEROES } from "./skill100_data.js";
import { HANDLER200_REGISTRY } from "./functions/game-engine/src/handler200.js";
import { descriptorSummaryG09, descriptorConfigSummaryG09 } from "./functions/game-engine/src/descriptorPolicyG09.js";

const DD13 = ["Cao Lỗ","Thi Sách","Lê Chân","Triệu Thị Trinh","Lý Bí","Triệu Quang Phục","Phùng Hưng","Mai Thúc Loan","Khúc Thừa Dụ","Khúc Hạo","Ngô Quyền","Đinh Bộ Lĩnh"];
const DD24 = ["Đinh Liễn","Nguyễn Bặc","Đinh Điền","Lê Hoàn","Dương Vân Nga","Lê Long Đĩnh","Đào Cam Mộc","Lý Công Uẩn","Lý Phật Mã","Lý Nhật Tôn","Lý Đạo Thành","Ỷ Lan","Thân Cảnh Phúc","Tô Hiến Thành","Lý Thường Kiệt"];
// Ca muc tieu da ra DD13/DD24: giu nguyen so, chi khoa muc tieu o handler/AI khi mo cum.
// Hoa Lu Thu + Khai Quoc Cong da co V2 S9, khong nam danh sach cho phan.
const CHO_PHAN_MUC_TIEU = ["Tô Lịch","Hoa Lư","Hai Triều Hậu","Chiếu Thiên Đô","Hoa Lư Kế","Khuyến Lý Lên","Thái Phó Triều","Quốc Hiệu Mới"];
const KHOA_DONG_MINH = ["An Biên","Tiết Độ","Giảm Thuế","Vạn Xuân","Chia Xã","Áo Long Bào","Ba Châu Dâng","Ruộng Tịch Cày","Di Chiếu Vua","Phò Mã Lý"];
const GIAM_PHANG_SAU_TRI = {"Sóng Biển":50,"Cọc Gỗ":50,"Bạch Đằng Trận":50,"Thái Hậu Nhiếp":60,"Như Nguyệt Phòng":70,"Hoa Lư Thủ":60,"Biên Ải Giữ":40};

const byName = new Map(SKILL100_HEROES.map(h=>[h.name,h]));
const regByHero = new Map();
for (const r of HANDLER200_REGISTRY) {
  if (!regByHero.has(r.heroCode)) regByHero.set(r.heroCode, []);
  regByHero.get(r.heroCode).push(r);
}
let heroes=0, skills=0; const rows=[];
for (const [ma,names] of [["DD13",DD13],["DD24",DD24]]) {
  for (const name of names) {
    const h = byName.get(name); assert.ok(h, `${ma} thieu tuong ${name}`);
    assert.equal(h.skills.length, 2, `${name} phai dung 2 skill`);
    const reg = regByHero.get(`HERO_${h.heroId}`) ?? [];
    assert.equal(reg.length, 2, `${name} registry phai dung 2 khoa`);
    heroes++;
    h.skills.forEach((s,i)=>{
      skills++;
      const nums = [...s.text.matchAll(/\d+(?:[.,]\d+)?/g)].map(m=>Number(m[0].replace(",",".")));
      assert.ok(s.text.length>10, `${name}/${s.name} text rong`);
      if (s.name in GIAM_PHANG_SAU_TRI) assert.ok(nums.includes(GIAM_PHANG_SAU_TRI[s.name]), `${s.name} giam phang lech so da ra`);
      rows.push({ma,hero:name,code:h.code,heroId:h.heroId,slot:i+1,skill:s.name,nums,
        registryKey:reg[i]?.key, policy:reg[i]?.policyTrangThai, hieuUng:reg[i]?.hieuUngTrangThai,
        choPhanMucTieu:CHO_PHAN_MUC_TIEU.includes(s.name), khoaDongMinh:KHOA_DONG_MINH.includes(s.name)});
    });
  }
}
assert.equal(heroes,27); assert.equal(skills,54);
assert.equal(rows.filter(r=>r.choPhanMucTieu).length, CHO_PHAN_MUC_TIEU.length);
assert.equal(rows.filter(r=>r.khoaDongMinh).length, KHOA_DONG_MINH.length);
// Ung Chau Pha: sat thuong = Vo, lech thang ro nhat — khoa de khong tu sua khi chua phan.
const lt = byName.get("Lý Thường Kiệt");
assert.match(lt.skills[0].text, /Võ|bằng Võ/);
// Co descriptor mac dinh tat, allowlist rong; thi hanh hieu ung 0.
const cfg = descriptorConfigSummaryG09();
assert.equal(cfg.enabled,false); assert.deepEqual(cfg.allowlist,[]);
const sum = descriptorSummaryG09();
assert.equal(sum.thiHanhHieuUng,0); assert.equal(sum.hieuUngSanSang,0);
console.log(JSON.stringify({ok:true,heroes,skills,
  choPhanMucTieu:rows.filter(r=>r.choPhanMucTieu).map(r=>r.skill),
  khoaDongMinh:rows.filter(r=>r.khoaDongMinh).map(r=>r.skill),
  policy:Object.fromEntries([...new Set(rows.map(r=>r.policy))].map(k=>[k,rows.filter(r=>r.policy===k).length])),
  hieuUng:Object.fromEntries([...new Set(rows.map(r=>r.hieuUng))].map(k=>[k,rows.filter(r=>r.hieuUng===k).length])),
  descriptor:{enabled:cfg.enabled,allowlist:cfg.allowlist,thiHanhHieuUng:sum.thiHanhHieuUng}},null,1));
console.log("PASS DD13/DD24 27 tuong 54 skill, so giu nguyen, co tat allowlist rong");
