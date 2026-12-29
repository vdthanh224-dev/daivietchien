// Xóa tài khoản: ân hạn 30 ngày, đăng nhập lại + xác thực mạnh là hủy xóa.
import { createHash, createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { addCalendarMonths, ageOn, consumeGuardianOtp, playerBirthDateOf, respondByBusinessDays } from "./legal_store.js";
const hashId=(prefix,salt,uid)=>prefix+createHash("sha256").update(salt+"|"+uid).digest("hex").slice(0,24);
const DAY = 86400000;
export const DELETION_GRACE_MS = 30 * DAY;
const INDEX_ID = "account_deletions_v1";
const RETENTION_ID = "deletion_retention_v1";
const LEGAL_RETENTION_ID = "legal_retention_v1"; // tách kho, mã hóa AES-256-GCM
function retentionKey(secret){ return secret ? createHash("sha256").update("legal-retention|"+secret).digest() : null; }
function encryptLegal(legal, secret){
  const key=retentionKey(secret); if(!key||!legal) return null;
  const iv=randomBytes(12), cipher=createCipheriv("aes-256-gcm",key,iv);
  const data=Buffer.concat([cipher.update(JSON.stringify(legal),"utf8"),cipher.final()]);
  return { alg:"aes-256-gcm", iv:iv.toString("base64"), tag:cipher.getAuthTag().toString("base64"), ciphertext:data.toString("base64") };
}
export function decryptLegalRetention(rec, secret){
  const key=retentionKey(secret); if(!key||!rec?.ciphertext) return null;
  const decipher=createDecipheriv("aes-256-gcm",key,Buffer.from(rec.iv,"base64"));
  decipher.setAuthTag(Buffer.from(rec.tag,"base64"));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(rec.ciphertext,"base64")),decipher.final()]).toString("utf8"));
}
export async function readLegalRetention(db, uid, secret, actor="audit", now=Date.now()){
  return db.transaction(async tx=>{
    const doc=await tx.get("guilds",LEGAL_RETENTION_ID).catch(()=>null)||{};
    const rec=doc[uid]; if(!rec) return null;
    rec.accessLog=[...(Array.isArray(rec.accessLog)?rec.accessLog:[]),{at:now,actor}].slice(-100);
    doc[uid]=rec; await tx.put("guilds",LEGAL_RETENTION_ID,doc);
    return decryptLegalRetention(rec.encrypted || rec,secret);
  });
}
function freshAuth(account, now) {
  const iat = Number(account?.authIssuedAt) || 0;
  return iat > 0 && now - iat <= 10 * 60000 && iat <= now + 60000;
}
export async function deletionGate(db, account, action) {
  if (!account?.$id) return null;
  if (["account_delete_view","account_delete_cancel","account_delete_request","logout_all","legal_view","legal_data_delete_request"].includes(action)) return null; // overlay chờ xóa vẫn xem thông tin/trạng thái
  let m; try { m = await db.transaction(async tx => await tx.get("guild_members", account.$id)); } catch { return { blocked:true, error: "Không kiểm tra được trạng thái tài khoản.", code: "deletion_gate_unavailable" }; }
  if (m?.deletion?.locked) return { blocked:true, error: "Tài khoản đang khóa chờ xóa. Đăng nhập lại và xác thực để hủy xóa.", code: "account_locked_deletion", deletion: m.deletion, hidden: true };
  const iatMs = account.authIssuedAt ? (account.authIssuedAt<1e12?account.authIssuedAt*1000:account.authIssuedAt) : 0;
  // Chỉ JWT hủy đúng iat và đăng nhập từ epoch trở đi mới sống;
  // phiên lạ cấp trong lúc khóa/trước yêu cầu không hồi sinh.
  if (m?.sessionEpochAt && (!iatMs || (iatMs < Math.floor(m.sessionEpochAt/1000)*1000 && iatMs !== m.sessionAllowedIat)))
    return { blocked:true, error: "Phiên đăng nhập đã bị đăng xuất mọi thiết bị.", code: "session_revoked", sessionEpoch: m.sessionEpoch || 0 };
  if (m?.deletedAt) return { blocked:true, error: "Tài khoản đã bị xóa.", code: "account_deleted" };
  let retention; try { retention = await db.transaction(async tx => await tx.get("guilds", RETENTION_ID)); } catch { return { blocked:true, error: "Không kiểm tra được trạng thái tài khoản.", code: "deletion_gate_unavailable" }; }
  if (retention?.[account.$id]?.deletedAt) return { blocked:true, error: "Tài khoản đã bị xóa.", code: "account_deleted" };
  return null;
}
async function purgeExpired(tx, uid, now, opts = {}) {
  const m = await tx.get("guild_members", uid);
  if (!m?.deletion || now < m.deletion.deleteAt) return false;
  // Chuyển trưởng Quân Đoàn trước khi xóa
  if (m.guild) {
    const g = await tx.get("guilds", m.guild).catch(() => null);
    if (g) {
      g.members = (Array.isArray(g.members) ? g.members : []).filter(x => x && x !== uid);
      g.deputies = (Array.isArray(g.deputies) ? g.deputies : []).filter(x => x && x !== uid);
      g.applications = (Array.isArray(g.applications) ? g.applications : []).filter(a => a && a.uid !== uid);
      { const alive = [];
        for (const cand of g.members) {
          const cm = await tx.get("guild_members", cand).catch(() => null);
          if (cm && cm.guild === m.guild && !cm.deletedAt) alive.push(cand);
        }
        g.members = alive;
        g.deputies = g.deputies.filter(x => alive.includes(x));
        if (g.leader === uid || !alive.includes(g.leader)) {
          g.leader = "";
          for (const cand of [...g.deputies, ...g.members]) {
            const cm = await tx.get("guild_members", cand).catch(() => null);
            if (cm && cm.guild === m.guild && !cm.deletion?.locked && !cm.deletedAt) { g.leader = cand; break; }
          }
          if (!g.leader && g.members.length) { g.leader = g.deputies[0] || g.members[0]; g.pendingLeader = true; } else delete g.pendingLeader;
        } }
      if (g.members.length) await tx.put("guilds", m.guild, g);
      else { g.deleted = true; g.deletedAt = now; g.leader = ""; g.members = []; g.deputies = []; g.applications = [];
        await tx.put("guilds", m.guild, g);
        if (tx.remove) await tx.remove("guilds", m.guild).catch(() => {}); }
    }
  }
  // Gỡ khỏi sự kiện + sổ danh xưng
  const ev = await tx.get("guilds", "ev_phong_vuong_v1").catch(() => null);
  if (ev) {
    for (const k of ["mail","titles","seals","profiles","emperor"]) if (ev[k]) delete ev[k][uid];
    await tx.put("guilds", "ev_phong_vuong_v1", ev);
  }
  const names = await tx.get("guilds", "display_names_v1").catch(() => null);
  if (names && typeof names === "object") {
    const scrub = (o) => { if (!o || typeof o !== "object") return;
      for (const [k,v] of Object.entries(o)) { if (k === uid || v === uid || v?.uid === uid) delete o[k]; else scrub(v); } };
    scrub(names); await tx.put("guilds", "display_names_v1", names);
  }
  // Mọi kho suy ra từ uid: bạn bè, thông thạo, Chiến Dịch, Dinh Thự
  const friendRow = await tx.get("guilds", hashId("fr_","friends",uid)).catch(() => null);
  for (const fid of Array.isArray(friendRow?.friends) ? friendRow.friends : []) {
    const other = await tx.get("guilds", hashId("fr_","friends",fid)).catch(() => null);
    if (other) { other.friends=(Array.isArray(other.friends)?other.friends:[]).filter(x=>x!==uid);
      other.incoming=(Array.isArray(other.incoming)?other.incoming:[]).filter(r=>r&&r.fromUserId!==uid&&r.toUserId!==uid);
      other.blocked=(Array.isArray(other.blocked)?other.blocked:[]).filter(x=>x!==uid);
      await tx.put("guilds", hashId("fr_","friends",fid), other); }
  }
  const campaignPid = "p" + createHash("sha256").update(uid).digest("hex").slice(0,30); // khớp playerId campaign_store
  for (const id of [hashId("fr_","friends",uid), hashId("mh_","mastery",uid), campaignPid, "e"+campaignPid.slice(1)])
    if (tx.remove) await tx.remove("guilds", id).catch(() => {});
  // Quét uid/email khỏi các sổ dùng chung
  const email = String(m.email || "").toLowerCase();
  const meritCycle = Math.floor((now + 7 * 3600000) / (4 * 86400000));
  for (const docId of ["giftcodes_v1","market_v1","otp_phone_index_v1","ev_phong_vuong_v1","display_names_v1","leaderboard_index_v1","cosmetic_index_v1","merit_board_"+meritCycle,"merit_board_"+(meritCycle-1),"merit_board_"+(meritCycle-2),"lobby_chat_history_v1"]) {
    const doc = await tx.get("guilds", docId).catch(() => null);
    if (doc && typeof doc === "object") {
      const scrub=(o)=>{ if(!o||typeof o!=="object")return;
        for(const [k,v] of Object.entries(o)){
          if(k===uid||v===uid||v?.uid===uid||(email&&String(v?.email||"").toLowerCase()===email)) delete o[k];
          else if(Array.isArray(v)) o[k]=v.filter(x=>x!==uid&&x?.uid!==uid);
          else scrub(v); } };
      scrub(doc); await tx.put("guilds", docId, doc);
    }
  }
  // Lưu tối thiểu pháp lý tách kho 6 tháng + tombstone chống khôi phục backup
  for (const docId of ["market_v1"]) { const doc = await tx.get("guilds", docId).catch(() => null);
    if (doc && Array.isArray(doc.active7d)) { doc.active7d = doc.active7d.filter(a => a && a.uid !== uid); await tx.put("guilds", docId, doc); } }
  const retention = await tx.get("guilds", RETENTION_ID).catch(() => null) || {};
  // Chat/lịch sử: ẩn danh tin sảnh của uid (lịch sử trận nằm trong sổ thành viên đã xóa).
  const chatDoc = await tx.get("guilds", "lobby_chat_history_v1").catch(() => null);
  if (chatDoc && Array.isArray(chatDoc.messages)) {
    chatDoc.messages = chatDoc.messages.map(msg => (msg && (msg.uid === uid || msg.userId === uid || msg.accountId === uid))
      ? { ...msg, uid: "deleted", userId: "deleted", accountId: "deleted", name: "Người chơi đã xóa", userName: "Người chơi đã xóa" } : msg);
    await tx.put("guilds", "lobby_chat_history_v1", chatDoc);
  }
  const stoppedAt = m.deletion.requestedAt || now;
  const retainUntil = addCalendarMonths(stoppedAt, 6); // đúng 06 tháng lịch từ ngừng sử dụng
  const reg = m.legal?.registrant || m.legal || {};
  const legalMin = m.legal ? { fullName: reg.fullName||"", birthDate: reg.birthDate||"", phone: reg.phone||"" } : null;
  const legalDoc = await tx.get("guilds", LEGAL_RETENTION_ID).catch(() => null) || {};
  const encrypted = encryptLegal(legalMin, opts.retentionSecret || opts.secret);
  legalDoc[uid] = { deletedAt: now, stoppedAt, retainUntil,
    ...(encrypted ? { encrypted } : { legalHash: legalMin ? createHash("sha256").update(JSON.stringify(legalMin)).digest("hex") : null,
      retentionEncryptionUnavailable: true }),
    accessLog: [], externalPurge: { state: "pending", steps: {} },
    receipts: { fraud: { retainUntil: addCalendarMonths(stoppedAt, 6) }, payment: { retainUntil: addCalendarMonths(stoppedAt, 6) } } };
  await tx.put("guilds", LEGAL_RETENTION_ID, legalDoc);
  retention[uid] = { deletedAt: now, retainUntil }; // tombstone không chứa trường pháp lý nguyên văn
  await tx.put("guilds", RETENTION_ID, retention);
  if (tx.remove) await tx.remove("guild_members", uid).catch(() => {});
  else await tx.put("guild_members", uid, { deletedAt: now, deletion: m.deletion });
  return true;
}
async function runExternalPurge(db, uid, opts, now) {
  // Appwrite Auth/session + provider: callback server.js thực hiện; chưa cấu
  // hình/lỗi thì giữ pending để sweep thử lại, không tuyên bố đã xóa ngoài.
  let result = { state: "pending", steps: {}, note: "Chưa cấu hình purge ngoài (Appwrite Auth/provider/log/backup)." };
  if (typeof opts.purgeExternal === "function") {
    try { result = await opts.purgeExternal(uid); }
    catch (e) { result = { state: "pending", steps: {}, error: String(e?.message || e).slice(0, 200) }; }
  }
  await db.transaction(async tx => {
    const doc = await tx.get("guilds", LEGAL_RETENTION_ID).catch(() => null) || {};
    if (doc[uid]) { doc[uid].externalPurge = { ...result, at: now }; await tx.put("guilds", LEGAL_RETENTION_ID, doc); }
  }).catch(() => {});
  return result;
}
const isUnder16 = (m, now) => { const a = ageOn(playerBirthDateOf(m?.legal), now); return a >= 0 && a < 16; };
export async function accountDeletionAction(db, account, input, now = Date.now(), opts = {}) {
  const action = String(input.action || "");
  if (!["account_delete_view","account_delete_cancel","account_delete_request","logout_all"].includes(action))
    return { blocked:true, error: "Thao tác xóa tài khoản không hợp lệ.", code: "invalid_action" };
  let purgedUid = null;
  const out = await db.transaction(async tx => {
    const index = await tx.get("guilds", INDEX_ID).catch(() => null) || {};
    let indexDirty = false;
    for (const [uid, deleteAt] of Object.entries(index)) {
      if (now >= deleteAt && await purgeExpired(tx, uid, now, opts)) { delete index[uid]; indexDirty = true; if (uid === account.$id) purgedUid = uid; }
    }
    const retention = await tx.get("guilds", RETENTION_ID).catch(() => null);
    if (retention?.[account.$id]?.deletedAt) return { blocked:true, error: "Tài khoản đã bị xóa.", code: "account_deleted" };
    const m = await tx.get("guild_members", account.$id) || {};
    if (m.deletedAt) return { blocked:true, error: "Tài khoản đã bị xóa.", code: "account_deleted" };
    const iatMs = account.authIssuedAt ? (account.authIssuedAt<1e12?account.authIssuedAt*1000:account.authIssuedAt) : 0;
    const revoked = m.sessionEpochAt && (!iatMs || (iatMs < Math.floor(m.sessionEpochAt/1000)*1000 && iatMs !== m.sessionAllowedIat));
    if (revoked && action !== "account_delete_cancel" && !(action === "account_delete_request" && m.deletion?.locked))
      return { blocked:true, error: "Phiên đăng nhập đã bị đăng xuất mọi thiết bị.", code: "session_revoked" };
    if (action === "logout_all") {
      if (!freshAuth(account, now)) return { blocked:true, error: "Cần xác thực lại (đăng nhập mới) để đăng xuất mọi thiết bị.", code: "reauth_required" };
      m.sessionEpoch = (Number(m.sessionEpoch) || 0) + 1; m.sessionEpochAt = now; delete m.sessionAllowedIat;
      await tx.put("guild_members", account.$id, m);
      if (indexDirty) await tx.put("guilds", INDEX_ID, index);
      return { ok: true, sessionEpoch: m.sessionEpoch };
    }
    if (action === "account_delete_request") {
      if (m.deletion?.locked) {
        if (indexDirty) await tx.put("guilds", INDEX_ID, index);
        return { ok: true, duplicate: true, deletion: m.deletion, sessionEpoch: m.sessionEpoch || 0 };
      }
      if (!freshAuth(account, now)) return { blocked:true, error: "Cần xác thực lại (đăng nhập mới) trước khi yêu cầu xóa.", code: "reauth_required" };
      if (String(input.confirmText || "").trim().toUpperCase() !== "XÓA TÀI KHOẢN")
        return { blocked:true, error: "Gõ XÓA TÀI KHOẢN để xác nhận.", code: "confirm_text_required" };
      const mode = input.mode === "immediate" ? "immediate" : "grace30";
      if (isUnder16(m, now)) {
        if (!input.otp) return { blocked:true, error: "Dưới 16 tuổi cần OTP giám hộ để yêu cầu xóa.", code: "guardian_otp_required" };
        const g = await consumeGuardianOtp(tx, account, input, { now, secret: opts.secret });
        if (g.error) return { blocked:true, error: g.error, code: g.code, attemptsLeft: g.attemptsLeft };
        Object.assign(m, g.m);
      }
      const prior = m.deletion || {};
      const requestedAt = prior.requestedAt || now;
      m.deletion = {
        caseId: prior.caseId || randomUUID(), state: mode === "immediate" ? "purging" : "grace30", mode,
        requestedAt, respondBy: prior.respondBy || respondByBusinessDays(requestedAt, 2),
        deleteAt: mode === "immediate" ? now : now + DELETION_GRACE_MS,
        completeBy: mode === "immediate" ? now : now + DELETION_GRACE_MS,
        locked: true, hidden: true,
      };
      if (m.legal?.consent) m.legal.consent.marketing = false;
      m.sessionEpoch = (Number(m.sessionEpoch) || 0) + 1; m.sessionEpochAt = now; delete m.sessionAllowedIat;
      const deletionView = { ...m.deletion, deleteAfter: m.deletion.deleteAt };
      const epoch = m.sessionEpoch;
      if (mode === "immediate") {
        await tx.put("guild_members", account.$id, m);
        await purgeExpired(tx, account.$id, now, opts);
        purgedUid = account.$id;
        delete index[account.$id];
        await tx.put("guilds", INDEX_ID, index);
        return { ok: true, deletion: { ...deletionView, state: "completed" }, sessionEpoch: epoch };
      }
      index[account.$id] = m.deletion.deleteAt;
      await tx.put("guild_members", account.$id, m);
      await tx.put("guilds", INDEX_ID, index);
      return { ok: true, deletion: deletionView, sessionEpoch: epoch };
    }
    if (action === "account_delete_cancel") {
      if (!m.deletion?.locked) return { ok: true, cancelled: false };
      if (now >= m.deletion.deleteAt) return { blocked:true, error: "Đã hết ân hạn 30 ngày, không hủy được nữa.", code: "grace_expired" };
      if (!freshAuth(account, now)) return { blocked:true, error: "Cần xác thực lại (đăng nhập mới) để hủy xóa.", code: "reauth_required" };
      const cancelIat = Number(account.authIssuedAt) < 1e12 ? Number(account.authIssuedAt) * 1000 : Number(account.authIssuedAt);
      if (!(cancelIat > Number(m.deletion.requestedAt || 0))) return { blocked:true, error: "Cần đăng nhập lại sau khi yêu cầu xóa để hủy xóa.", code: "reauth_required" };
      if (isUnder16(m, now)) {
        if (!input.otp) return { blocked:true, error: "Dưới 16 tuổi cần OTP giám hộ để hủy xóa; đăng nhập của trẻ không tự hủy.", code: "guardian_otp_required" };
        const g = await consumeGuardianOtp(tx, account, input, { now, secret: opts.secret });
        if (g.error) return { blocked:true, error: g.error, code: g.code, attemptsLeft: g.attemptsLeft };
        Object.assign(m, g.m);
      }
      delete m.deletion; delete m.hidden; m.sessionEpoch=(Number(m.sessionEpoch)||0)+1; m.sessionAllowedIat=(()=>{const v=Number(account.authIssuedAt)||now;return v<1e12?v*1000:v;})(); m.sessionEpochAt=now;
      delete index[account.$id];
      await tx.put("guild_members", account.$id, m);
      await tx.put("guilds", INDEX_ID, index);
      return { ok: true, cancelled: true };
    }
    if (indexDirty) await tx.put("guilds", INDEX_ID, index);
    return { ok: true, deletion: m.deletion || null,
      daysLeft: m.deletion?.deleteAt ? Math.max(0, Math.ceil((m.deletion.deleteAt - now) / DAY)) : null };
  });
  if (purgedUid) out.externalPurge = await runExternalPurge(db, purgedUid, opts, now);
  return out;
}

async function sweepRetention(tx, now, opts = {}) {
  let n = 0;
  const legalDoc = await tx.get("guilds", LEGAL_RETENTION_ID).catch(() => null) || {};
  for (const [uid, r] of Object.entries(legalDoc)) {
    if (r?.retainUntil && now >= r.retainUntil && (r.encrypted || r.legalHash)) {
      legalDoc[uid] = { deletedAt: r.deletedAt, stoppedAt: r.stoppedAt, retainUntil: r.retainUntil, anonymizedAt: now,
        externalPurge: r.externalPurge || null }; n++;
    }
  }
  if (n) await tx.put("guilds", LEGAL_RETENTION_ID, legalDoc);
  const retention = await tx.get("guilds", RETENTION_ID).catch(() => null);
  if (!retention) return n; let m2 = 0;
  for (const [uid, r] of Object.entries(retention)) {
    if (r?.legal) { // hồ sơ cũ nguyên văn: chuyển sang kho mã hóa rồi gỡ nguyên văn
      const enc = encryptLegal(r.legal, opts.retentionSecret || opts.secret);
      if (enc && !legalDoc[uid]) {
        legalDoc[uid] = { deletedAt: r.deletedAt, stoppedAt: r.deletedAt, retainUntil: r.retainUntil, encrypted: enc, accessLog: [] };
        await tx.put("guilds", LEGAL_RETENTION_ID, legalDoc);
      }
      retention[uid] = { deletedAt: r.deletedAt, retainUntil: r.retainUntil }; m2++;
    }
    if (r?.retainUntil && now >= r.retainUntil && (r.legal || r.email)) {
      retention[uid] = { deletedAt: r.deletedAt, retainUntil: r.retainUntil, anonymizedAt: now }; m2++; }
  }
  if (m2) await tx.put("guilds", RETENTION_ID, retention);
  return n + m2;
}
export async function sweepDeletions(db, now = Date.now(), opts = {}) {
  const purgedUids = [];
  const purged = await db.transaction(async tx => {
    await sweepRetention(tx, now, opts);
    const index = await tx.get("guilds", INDEX_ID).catch(() => null) || {};
    let count = 0;
    for (const [uid, deleteAt] of Object.entries(index)) {
      if (now >= deleteAt && await purgeExpired(tx, uid, now, opts)) { delete index[uid]; count++; purgedUids.push(uid); }
    }
    // Chạy lại danh sách xóa sau restore backup: tombstone mà member hồi sinh thì purge lại.
    const retention = await tx.get("guilds", RETENTION_ID).catch(() => null) || {};
    for (const [uid, r] of Object.entries(retention)) {
      if (!r?.deletedAt || purgedUids.includes(uid)) continue;
      const m = await tx.get("guild_members", uid).catch(() => null);
      if (m && !m.deletedAt) {
        m.deletion = { ...(m.deletion || {}), requestedAt: r.deletedAt, deleteAt: now, locked: true, hidden: true, state: "purging", mode: "immediate" };
        await tx.put("guild_members", uid, m);
        if (await purgeExpired(tx, uid, now, opts)) { count++; purgedUids.push(uid); }
      }
    }
    if (count) await tx.put("guilds", INDEX_ID, index);
    return count;
  });
  for (const uid of purgedUids) await runExternalPurge(db, uid, opts, now);
  // Thử lại purge ngoài còn pending (Appwrite Auth/provider) mỗi sweep.
  if (typeof opts.purgeExternal === "function") {
    const doc = await db.transaction(tx => tx.get("guilds", LEGAL_RETENTION_ID)).catch(() => null) || {};
    for (const [uid, r] of Object.entries(doc))
      if (r?.externalPurge?.state === "pending" && !purgedUids.includes(uid))
        await runExternalPurge(db, uid, opts, now);
  }
  return purged;
}
