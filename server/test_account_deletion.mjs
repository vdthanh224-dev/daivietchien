import assert from "node:assert/strict";
import { accountDeletionAction, deletionGate } from "./account_deletion_store.js";
let pass=0; const ok=(c,l)=>{assert.ok(c,l);pass++;console.log("PASS",l);};
const rows=new Map();
const db={async transaction(fn){const tx={
  async get(t,id){return structuredClone(rows.get(`${t}:${id}`)||null);},
  async put(t,id,v){rows.set(`${t}:${id}`,structuredClone(v));},
  async remove(t,id){rows.delete(`${t}:${id}`);}};return fn(tx);}};
const now=Date.parse("2026-12-27T00:00:00Z"), DAY=86400000;
const fresh={$id:"u1",authIssuedAt:now-60000}, stale={$id:"u1",authIssuedAt:now-3600000};
rows.set("guild_members:u1",{name:"A",guild:"g1",legal:{fullName:"Nguyễn Văn A",birthDate:"2000-01-01",phone:"+84900000000"}});
rows.set("guild_members:u2",{name:"B2",guild:"g1"});
rows.set("guilds:g1",{name:"Đoàn",leader:"u1",deputies:["u2"],members:["u1","u2"]});
rows.set("guilds:ev_phong_vuong_v1",{mail:{u1:[1]},titles:{u1:[1]},seals:{u1:{}},profiles:{u1:{}},emperor:{u1:{}}});
let r=await accountDeletionAction(db,stale,{action:"account_delete_request",confirmText:"XÓA TÀI KHOẢN"},now);
ok(r.code==="reauth_required","yêu cầu xóa cần xác thực lại");
r=await accountDeletionAction(db,fresh,{action:"account_delete_request"},now);
ok(r.code==="confirm_text_required","thiếu gõ xác nhận bị chặn");
r=await accountDeletionAction(db,fresh,{action:"account_delete_request",confirmText:"XÓA TÀI KHOẢN"},now);
ok(r.deletion.deleteAt===now+30*DAY && r.deletion.locked && r.sessionEpoch===1,"ân hạn30+khóa+đăng xuất mọi thiết bị");
const gate=await deletionGate(db,fresh,"event_view");
ok(gate?.code==="account_locked_deletion","gate chặn chơi khi chờ xóa");
ok(await deletionGate(db,fresh,"account_delete_cancel")===null,"đường hủy xóa vẫn mở");
r=await accountDeletionAction(db,fresh,{action:"account_delete_request",confirmText:"XÓA TÀI KHOẢN"},now+10*DAY);
ok(r.duplicate && r.deletion.deleteAt===now+30*DAY,"lặp yêu cầu không dời hạn");
r=await accountDeletionAction(db,{$id:"u1",authIssuedAt:now+10*DAY},{action:"account_delete_cancel"},now+10*DAY);
ok(r.cancelled && !rows.get("guild_members:u1").deletion,"đăng nhập lại xác thực hủy xóa trong30");
// Yêu cầu lại rồi hết hạn: job xóa mọi kho, chuyển trưởng, lưu tối thiểu
const t2=now+20*DAY;
r=await accountDeletionAction(db,{$id:"u1",authIssuedAt:t2},{action:"account_delete_request",confirmText:"XÓA TÀI KHOẢN"},t2);
ok(r.deletion.deleteAt===t2+30*DAY,"yêu cầu lại sau hủy được");
r=await accountDeletionAction(db,{$id:"u1",authIssuedAt:t2+31*DAY},{action:"account_delete_cancel"},t2+31*DAY);
ok(!rows.has("guild_members:u1"),"hết hạn job xóa guild_members");
ok(rows.get("guilds:g1").leader==="u2" && !rows.get("guilds:g1").members.includes("u1"),"chuyển trưởng đoàn");
const ev=rows.get("guilds:ev_phong_vuong_v1");
ok(!ev.mail.u1 && !ev.profiles.u1 && !ev.emperor.u1,"gỡ kho sự kiện");
const ret=rows.get("guilds:deletion_retention_v1").u1;
ok(!ret.legal && ret.retainUntil>ret.deletedAt,"tombstone không chứa trường pháp lý nguyên văn");
const legalRet=rows.get("guilds:legal_retention_v1").u1;
ok(legalRet && !JSON.stringify(legalRet).includes("Nguyễn Văn A"),"retention tách kho không nguyên văn (chưa secret thì hash)");
import { sweepDeletions } from "./account_deletion_store.js";
import { createHash } from "node:crypto";
const hid=(pre,salt,uid)=>pre+createHash("sha256").update(salt+"|"+uid).digest("hex").slice(0,24);
// kho suy ra + bạn phía kia + sổ chung bị quét khi purge u2
rows.set("guild_members:u2",{name:"B",email:"b@x.vn",deletion:{requestedAt:now,deleteAt:now,locked:true,hidden:true}});
rows.set("guilds:account_deletions_v1",{u2:now});
rows.set("guilds:"+hid("fr_","friends","u2"),{friends:["u3"],incoming:[]});
rows.set("guilds:"+hid("fr_","friends","u3"),{friends:["u2"],incoming:[{fromUserId:"u2",toUserId:"u3"}]});
rows.set("guilds:"+hid("mh_","mastery","u2"),{x:1});
rows.set("guilds:giftcodes_v1",{codes:{A:{usedBy:"u2",email:"b@x.vn"}}});
await sweepDeletions(db,now+1000);
ok(!rows.has("guilds:"+hid("fr_","friends","u2"))&&!rows.has("guilds:"+hid("mh_","mastery","u2")),"purge kho suy ra fr/mh");
ok(!rows.get("guilds:"+hid("fr_","friends","u3")).friends.includes("u2"),"gỡ bạn phía kia");
ok(!rows.get("guilds:giftcodes_v1").codes.A,"quét uid/email sổ chung");
// sweep180 ẩn danh giữ tombstone
const ret2=rows.get("guilds:deletion_retention_v1");
await sweepDeletions(db,now+300*DAY);
const ret3=rows.get("guilds:deletion_retention_v1");
ok(ret3.u1.deletedAt&&!ret3.u1.legal,"sweep ẩn danh giữ tombstone");
const gate2=await deletionGate(db,{$id:"u1",authIssuedAt:now+200*DAY},"event_view");
ok(gate2?.code==="account_deleted","tombstone chặn hồi sinh");
// campaign mã kho đúng 30hex + tombstone không hồi sinh + JWT cũ
const pid="p"+createHash("sha256").update("u4").digest("hex").slice(0,30);
rows.set("guild_members:u4",{deletion:{deleteAt:now,locked:true}});
rows.set("guilds:account_deletions_v1",{u4:now});
rows.set("guilds:"+pid,{faction:"x"}); rows.set("guilds:e"+pid.slice(1),{lv:1});
await sweepDeletions(db,now+1000);
ok(!rows.has("guilds:"+pid)&&!rows.has("guilds:e"+pid.slice(1)),"purge campaign+estate đúng mã kho");
r=await accountDeletionAction(db,{$id:"u4",authIssuedAt:now+2000},{action:"logout_all"},now+2000);
ok(r.code==="account_deleted"&&!rows.has("guild_members:u4"),"tombstone không hồi sinh qua logout");
rows.set("guild_members:u5",{sessionEpoch:1,sessionEpochAt:now});
ok((await deletionGate(db,{$id:"u5"},"event_view"))?.code==="session_revoked","JWT thiếu iat sau epoch bị chặn");
ok((await deletionGate(db,{$id:"u5",authIssuedAt:now-1000},"event_view"))?.code==="session_revoked","JWT cũ bị chặn");
ok(await deletionGate(db,{$id:"u5",authIssuedAt:now+1000},"event_view")===null,"JWT mới qua");
// hủy mở khóa WS + trưởng ma
rows.set("guild_members:u6",{name:"F"});
r=await accountDeletionAction(db,{$id:"u6",authIssuedAt:now},{action:"account_delete_request",confirmText:"XÓA TÀI KHOẢN"},now);
ok((await deletionGate(db,{$id:"u6"},"ws_action"))?.code==="account_locked_deletion","chờ xóa khóa WS");
r=await accountDeletionAction(db,{$id:"u6",authIssuedAt:now+60000},{action:"account_delete_cancel"},now+60000);
ok(r.cancelled && await deletionGate(db,{$id:"u6",authIssuedAt:now+120000},"ws_action")===null,"hủy mở khóa WebSocket JWT mới");
ok((await deletionGate(db,{$id:"u6",authIssuedAt:now-1000},"ws_action"))?.code==="session_revoked","hủy JWT cũ vẫn chết");
rows.set("guild_members:u7",{guild:"g7",deletion:{deleteAt:now,locked:true}});
rows.set("guild_members:u8",{deletion:{deleteAt:now+DAY,locked:true}});
rows.set("guild_members:u9",{name:"I",guild:"g7"});
rows.set("guilds:g7",{leader:"u7",deputies:["u8","ghost"],members:["u7","u8","ghost","u9"],applications:[{uid:"u7"}]});
rows.set("guilds:account_deletions_v1",{u7:now});
await sweepDeletions(db,now+1000);
ok(rows.get("guilds:g7").leader==="u9","trưởng chỉ trao người sống, bỏ phó ma");
ok(!rows.get("guilds:g7").applications.length,"quét applications");
rows.set("guild_members:u10",{guild:"g10",deletion:{deleteAt:now,locked:true}});
rows.set("guild_members:u11",{guild:"gKHAC",name:"K"});
rows.set("guild_members:u12",{guild:"g10",name:"L"});
rows.set("guilds:g10",{leader:"u10",deputies:["u11"],members:["u10","u11","u12"],applications:[]});
rows.set("guilds:account_deletions_v1",{u10:now});
const mc=Math.floor((now+7*3600000)/(4*86400000));
rows.set("guilds:merit_board_"+mc,{entries:{u10:500,u12:100}});
await sweepDeletions(db,now+1000);
ok(rows.get("guilds:g10").leader==="u12","trưởng không trao người ngoài đoàn");
ok(!("u10" in rows.get("guilds:merit_board_"+mc).entries),"quét merit_board");
ok(!rows.get("guilds:g10").members.includes("u11")&&!rows.get("guilds:g10").deputies.includes("u11"),"members/deputies dọn người ngoài đoàn");
console.log(`\n${pass} PASS`);
// Gate chính cùng giây không oan
const sec=Math.floor(now/1000)*1000; rows.set("guild_members:u9",{sessionEpoch:1,sessionEpochAt:sec+500});
ok(await deletionGate(db,{$id:"u9",authIssuedAt:sec},"event_view")===null,"gate cung giay khong oan");
console.log("PASS gate cung giay");

// Thẻ #16: xóa ngay, retention mã hóa 06 tháng lịch, purge ngoài, replay backup, OTP giám hộ
import { legalAction } from "./legal_store.js";
import { readLegalRetention } from "./account_deletion_store.js";
const secret="test-secret";
rows.set("guild_members:u20",{name:"Imm",legal:{schemaVersion:2,complete:true,registrant:{fullName:"Người Xóa Ngay",birthDate:"2000-01-01",phone:"0901111222"},fullName:"Người Xóa Ngay",birthDate:"2000-01-01",phone:"0901111222",playerFullName:"Người Xóa Ngay",playerBirthDate:"2000-01-01",phoneVerifiedAt:now,consent:{data:true,marketing:true,termsVersion:"v1"}}});
let external=[];
r=await accountDeletionAction(db,{ $id:"u20",authIssuedAt:now },{action:"account_delete_request",mode:"immediate",confirmText:"XÓA TÀI KHOẢN"},now,
  {secret,retentionSecret:secret,purgeExternal:async uid=>{external.push(uid);return {state:"done",steps:{appwriteUser:"done",provider:"done"}};}});
ok(r.deletion.state==="completed" && r.deletion.respondBy>now && !rows.has("guild_members:u20"),"xóa ngay purge tức thì + respondBy");
ok(external.includes("u20") && r.externalPurge.state==="done","purge ngoài Appwrite/provider được gọi");
const lr20=rows.get("guilds:legal_retention_v1").u20;
ok(lr20.encrypted && !JSON.stringify(lr20).includes("Người Xóa Ngay"),"retention mã hóa AES-GCM tách kho");
const { addCalendarMonths } = await import("./legal_store.js");
ok(lr20.retainUntil===addCalendarMonths(now,6),"retention đúng 06 tháng lịch từ ngừng sử dụng");
const dec=await readLegalRetention(db,"u20",secret,"kiem-toan",now+1000);
ok(dec.fullName==="Người Xóa Ngay" && rows.get("guilds:legal_retention_v1").u20.accessLog.length===1,"đọc retention giải mã + nhật ký truy cập");
// Restore backup hồi sinh member đã xóa -> sweep chạy lại danh sách xóa
rows.set("guild_members:u20",{name:"Hồi Sinh",silver:999});
await sweepDeletions(db,now+2000,{secret,retentionSecret:secret,purgeExternal:async()=>({state:"done",steps:{}})});
ok(!rows.has("guild_members:u20"),"backup restore: tombstone purge lại, không hồi sinh");
// Dưới 16: yêu cầu/hủy cần OTP giám hộ
const kidLegal={schemaVersion:2,complete:true,registrant:{fullName:"Mẹ Trẻ",birthDate:"1990-01-01",phone:"0965432178"},fullName:"Mẹ Trẻ",birthDate:"1990-01-01",phone:"0965432178",playerFullName:"Trẻ Em",playerBirthDate:"2015-01-01",phoneVerifiedAt:now,guardian:{relation:"me",fullName:"Mẹ Trẻ",birthDate:"1990-01-01",phone:"0965432178"},consent:{data:true,marketing:false,termsVersion:"v1"}};
rows.set("guild_members:u21",{name:"Kid",legal:structuredClone(kidLegal)});
r=await accountDeletionAction(db,{ $id:"u21",authIssuedAt:now },{action:"account_delete_request",mode:"grace30",confirmText:"XÓA TÀI KHOẢN"},now,{secret});
ok(r.code==="guardian_otp_required","dưới16 yêu cầu xóa thiếu OTP giám hộ bị chặn");
const otpOpts={now,secret,currentTermsVersion:"v1",generateCode:()=>"112233",deliverOtp:async()=>{}};
await legalAction(db,{ $id:"u21" },{action:"legal_otp_send",purpose:"guardian_delete",requestId:"gd1"},otpOpts);
r=await accountDeletionAction(db,{ $id:"u21",authIssuedAt:now },{action:"account_delete_request",mode:"grace30",confirmText:"XÓA TÀI KHOẢN",otp:"112233",requestId:"gd1"},now,{secret});
ok(r.ok && r.deletion.state==="grace30" && r.deletion.completeBy===now+30*DAY,"dưới16 OTP giám hộ yêu cầu xóa ân hạn được");
r=await accountDeletionAction(db,{ $id:"u21",authIssuedAt:now+60000 },{action:"account_delete_cancel"},now+60000,{secret});
ok(r.code==="guardian_otp_required","đăng nhập trẻ không tự hủy xóa");
await legalAction(db,{ $id:"u21" },{action:"legal_otp_send",purpose:"guardian_delete",requestId:"gd2"},{...otpOpts,now:now+61000});
r=await accountDeletionAction(db,{ $id:"u21",authIssuedAt:now+120000 },{action:"account_delete_cancel",otp:"112233",requestId:"gd2"},now+120000,{secret});
ok(r.cancelled,"OTP giám hộ hủy xóa được");
// State machine chung: legal_data_delete_request mở hồ sơ, account_delete_request dùng cùng caseId
rows.set("guild_members:u22",{name:"Case",legal:{schemaVersion:2,complete:true,registrant:{fullName:"Người Hồ Sơ",birthDate:"2000-01-01",phone:"0903333444"},fullName:"Người Hồ Sơ",birthDate:"2000-01-01",phone:"0903333444",playerFullName:"Người Hồ Sơ",playerBirthDate:"2000-01-01",phoneVerifiedAt:now,consent:{data:true,marketing:true,termsVersion:"v1"}}});
r=await legalAction(db,{ $id:"u22" },{action:"legal_data_delete_request"},otpOpts);
const case22=r.request.caseId;
r=await accountDeletionAction(db,{ $id:"u22",authIssuedAt:now },{action:"account_delete_request",mode:"grace30",confirmText:"XÓA TÀI KHOẢN"},now,{secret});
ok(r.deletion.caseId===case22 && r.deletion.state==="grace30","hai cửa xóa cùng một hồ sơ/state machine");
console.log("PASS the16 deletion matrix");
