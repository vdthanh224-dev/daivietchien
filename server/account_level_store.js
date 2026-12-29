import { MAX_HERO_ID, isInHeroPool100 } from "./hero_catalog.js";
import { normalizeHeroLevels, normalizeEquippedSkins } from "./hero_level_store.js";
// Cấp tài khoản: Lv50 ~2 tháng, Lv80 ~5 tháng chơi đều (~80 EXP/ngày).
// Chi phí cấp 1→49 tăng dần, tổng tới Lv50 = 4.998 EXP; từ Lv50 mỗi cấp
// phẳng đúng 240 EXP (30 cấp = 7.200), tổng Lv80 = 12.198 EXP.
const int = v => Number.isSafeInteger(v) ? v : 0;
export const LEVEL_CAP = 80;
export function expCostForLevel(level) { // Hộ Bộ khóa: 40/60/120/175/270
  if (level < 1 || level >= LEVEL_CAP) return 0;
  if (level < 10) return 40;
  if (level < 20) return 60;
  if (level < 35) return 120;
  if (level < 50) return 175;
  return 270;
}
export function cumulativeExp(level) {
  let total = 0;
  for (let lv = 1; lv < Math.min(level, LEVEL_CAP); lv++) total += expCostForLevel(lv);
  return total;
}
export function levelForExp(exp) {
  let level = 1, rest = Math.max(0, int(exp));
  while (level < LEVEL_CAP && rest >= expCostForLevel(level)) { rest -= expCostForLevel(level); level++; }
  return { level, expIntoLevel: rest, expToNext: level >= LEVEL_CAP ? 0 : expCostForLevel(level) - rest };
}
export const MILESTONES = {
  10:{silver:2000,tickets:2},15:{silver:3000,pendingShards:10},20:{silver:5000,tickets:2,gold:10},
  25:{silver:7500,skinTickets:1},30:{silver:10000,tickets:3,gold:20,skinTickets:2},
  35:{silver:12500,pendingShards:20},40:{silver:15000,skinTickets:2,gold:30,pendingShards:20},
  45:{silver:20000,tickets:5},50:{silver:30000,skinTickets:5,gold:100,skin:"trieu_thi_trinh_dac_biet"},
  55:{silver:25000,tickets:5},60:{silver:30000,skinTickets:3,gold:50},65:{silver:35000,pendingShards:30},
  70:{silver:40000,tickets:8,gold:80},75:{silver:50000,skinTickets:5,pendingShards:50},
  80:{silver:60000,skinTickets:10,gold:100,skin:"thi_sach_dac_biet"},
};
export const HERO_CHOICES = {
  15:[{heroId:1,name:"Cao Lỗ"},{heroId:4,name:"Lê Chân"},{heroId:15,name:"Phùng Hưng"}],
  35:[{heroId:59,name:"Phạm Ngũ Lão"},{heroId:60,name:"Yết Kiêu"},{heroId:36,name:"Dương Vân Nga"}],
};
export const SKIN_HERO = { trieu_thi_trinh_dac_biet: 9, thi_sach_dac_biet: 3 };
function migrate(member) {
  member.accountExp = Math.max(0, int(member.accountExp));
  if (!member.accountExp && Number(member.accountLevel || member.level) > 1)
    member.accountExp = cumulativeExp(Math.min(LEVEL_CAP, Number(member.accountLevel || member.level)));
  if (!member.expCurveV2) member.expCurveV2 = Date.now(); // hồi tố giữ nguyên EXP đã có
  member.accountLevelClaimed = member.accountLevelClaimed && typeof member.accountLevelClaimed === "object" ? member.accountLevelClaimed : {};
  member.ownedHeroes = Array.isArray(member.ownedHeroes) ? [...new Set(member.ownedHeroes.map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(x=>Number.isInteger(x)&&x>=1&&x<=148))] : [];
  member.skins = Array.isArray(member.skins) ? [...new Set(member.skins.map(String))] : [];
  member.equippedSkins = member.equippedSkins && typeof member.equippedSkins === "object" ? member.equippedSkins : {};
  member.heroChoiceClaimed = member.heroChoiceClaimed && typeof member.heroChoiceClaimed === "object" ? member.heroChoiceClaimed : {};
  // Bù hồi tố: thưởng mốc cũ ghi walletDelta chết, chuyển vào ví chuẩn một lần.
  if (member.walletDelta && typeof member.walletDelta === "object" && !member.walletDeltaCompensated) {
    const wd = member.walletDelta;
    member.silver = int(member.silver) + Math.max(0, int(wd.silver));
    member.gold = int(member.gold) + Math.max(0, int(wd.gold));
    member.tickets = int(member.tickets) + Math.max(0, int(wd.tickets));
    member.skinTickets = int(member.skinTickets) + Math.max(0, int(wd.skinTickets));
    member.pendingShards = int(member.pendingShards) + Math.max(0, int(wd.shardChoice));
    member.walletDeltaCompensated = Date.now();
    delete member.walletDelta;
  }
  // Dọn biên lai EXP: giữ tối đa 500 khóa mới nhất, expDay giữ 7 ngày VN gần nhất.
  if (member.expReceipts && typeof member.expReceipts === "object") {
    const keys = Object.keys(member.expReceipts);
    if (keys.length > 500) for (const k of keys.slice(0, keys.length - 500)) delete member.expReceipts[k];
  }
  if (member.expDay && typeof member.expDay === "object") {
    const days = Object.keys(member.expDay).sort();
    if (days.length > 7) for (const d of days.slice(0, days.length - 7)) delete member.expDay[d];
  }
  // Bù claimed bản lỗi thiếu skin mốc 50/80.
  const claimed = member.accountLevelClaimed || {};
  member.skins = Array.isArray(member.skins) ? member.skins : [];
  if (claimed[50] && !member.skins.includes("trieu_thi_trinh_dac_biet")) member.skins.push("trieu_thi_trinh_dac_biet");
  if (claimed[80] && !member.skins.includes("thi_sach_dac_biet")) member.skins.push("thi_sach_dac_biet");
  return member;
}
export function accountLevelView(member) {
  migrate(member);
  const info = levelForExp(member.accountExp);
  return {
    ok: true, level: info.level, exp: member.accountExp,
    expIntoLevel: info.expIntoLevel, expToNext: info.expToNext,
    milestones: MILESTONES, claimed: member.accountLevelClaimed,
    heroChoices: HERO_CHOICES, heroChoiceClaimed: member.heroChoiceClaimed,
    ownedHeroes: [...new Set((Array.isArray(member.ownedHeroes)?member.ownedHeroes:[]).map(x=>typeof x==="number"||typeof x==="string"?Number(x):NaN).filter(x=>Number.isInteger(x)&&x>=1&&x<=148))], skins: [...new Set((member.skins||[]).filter(x=>typeof x==="string"&&/^[a-z0-9_]+$/.test(x)&&(["trieu_thi_trinh_dac_biet","thi_sach_dac_biet"].includes(x)||/^(?:skin_hero_(?:[1-9][0-9]?|1[0-3][0-9]|14[0-8])|skin_ltk_nhu_nguyet|skin_cao_lo|skin_dao_han|skin_ly_thuong_kiet)$/.test(x))))], equippedSkins: normalizeEquippedSkins(member.equippedSkins, member.skins, member.ownedHeroes), heroLevels: normalizeHeroLevels(member.heroLevels),
    wallet: { silver:int(member.silver), gold:int(member.gold), tickets:int(member.tickets),
      skinTickets:int(member.skinTickets), pendingShards:int(member.pendingShards), shards: member.shards||{} },
  };
}
export async function accountLevelAction(db, account, input, now = Date.now()) {
  const action = String(input.action || "");
  if (!["account_level_view","account_level_claim","account_level_hero_claim","account_level_skin_equip","account_level_shard_spend","hero_level_upgrade"].includes(action))
    return { error: "Thao tác cấp tài khoản không hợp lệ.", code: "invalid_action" };
  return db.transaction(async tx => {
    const m = migrate(await tx.get("guild_members", account.$id) || {});
    const { level } = levelForExp(m.accountExp);
    if (action === "account_level_claim") {
      const granted = { silver:0, gold:0, tickets:0, skinTickets:0, pendingShards:0, skins:[] };
      for (const [lv, r] of Object.entries(MILESTONES)) {
        if (level < Number(lv) || m.accountLevelClaimed[lv]) continue;
        m.accountLevelClaimed[lv] = now;
        for (const k of ["silver","gold","tickets","skinTickets","pendingShards"]) {
          m[k] = int(m[k]) + int(r[k]); granted[k] += int(r[k]);
        }
        if (r.skin && !m.skins.includes(r.skin)) { m.skins.push(r.skin); granted.skins.push(r.skin); }
      }
      await tx.put("guild_members", account.$id, m);
      return { ...accountLevelView(m), granted };
    }
    if (action === "account_level_hero_claim") {
      const tier = Number(input.tier), heroId = (typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN);
      const choices = HERO_CHOICES[tier];
      if (!choices || !choices.some(c => c.heroId === heroId)) return { error: "Lựa chọn tướng không hợp lệ." };
      if (level < tier) return { error: `Chưa đạt cấp ${tier}.`, code: "level_required" };
      if (m.heroChoiceClaimed[tier]) return { ...accountLevelView(m), duplicate: true, granted: {} };
      m.heroChoiceClaimed[tier] = { heroId, at: now };
      let granted;
      if (m.ownedHeroes.includes(heroId)) {
        m.shards = m.shards && typeof m.shards === "object" ? m.shards : {};
        m.shards[heroId] = int(m.shards[heroId]) + 30;
        m.tickets = int(m.tickets) + 2;
        granted = { shards: { [heroId]: 30 }, tickets: 2, converted: true };
      } else {
        m.ownedHeroes.push(heroId);
        granted = { heroId, converted: false };
      }
      await tx.put("guild_members", account.$id, m);
      return { ...accountLevelView(m), granted };
    }
    if (action === "account_level_skin_equip") {
      const skinId = String(input.skinId || "");
      const heroId = SKIN_HERO[skinId];
      if (!heroId) return { error: "Skin không thuộc thưởng cấp." };
      if (!m.skins.includes(skinId)) return { error: "Chưa sở hữu skin này.", code: "skin_not_owned" };
      if (!m.ownedHeroes.includes(heroId)) return { error: "Chưa sở hữu tướng này.", code: "hero_not_owned" };
      m.equippedSkins = normalizeEquippedSkins(m.equippedSkins, m.skins, m.ownedHeroes);
      m.equippedSkins[heroId] = skinId;
      await tx.put("guild_members", account.$id, m);
      return { ...accountLevelView(m), equipped: { heroId, skinId } };
    }
    if (action === "hero_level_upgrade") {
      const heroId = (typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN);
      if (!Number.isInteger(heroId) || heroId < 1 || heroId > 148) return { error: "Hãy chọn tướng." };
      m.heroLevels = normalizeHeroLevels(m.heroLevels);
      if (!m.ownedHeroes.includes(heroId)) return { error: "Chưa sở hữu tướng này.", code: "hero_not_owned" };
      if ((m.heroLevels[heroId] || 1) >= 2) { await tx.put("guild_members", account.$id, m); return { ...accountLevelView(m), duplicate: true }; }
      m.shards = m.shards && typeof m.shards === "object" ? m.shards : {};
      if (int(m.shards[heroId]) < 10) return { error: "Không đủ mảnh tướng.", code: "insufficient_shards" };
      m.shards[heroId] = int(m.shards[heroId]) - 10; m.heroLevels[heroId] = 2;
      await tx.put("guild_members", account.$id, m);
      return { ...accountLevelView(m), upgraded: { heroId, level: 2 } };
    }
    if (action === "account_level_shard_spend") {
      const heroId = (typeof input.heroId==="number"||typeof input.heroId==="string"?Number(input.heroId):NaN), amount = Number(input.amount);
      if (!Number.isInteger(heroId) || heroId < 1 || heroId > 148) return { error: "Hãy chọn tướng.", code: "invalid_hero" };
      // Mảnh tự chọn (pendingShards) chỉ tiêu cho tướng thuộc danh sách 100.
      if (!isInHeroPool100(heroId)) return { error: "Mảnh tự chọn chỉ dùng cho tướng thuộc danh sách 100.", code: "hero_not_in_pool" };
      if (!Number.isSafeInteger(amount) || amount <= 0) return { error: "Số mảnh không hợp lệ.", code: "invalid_amount" };
      const rid = String(input.requestId || "").slice(0, 80);
      m.shardSpendReceipts = m.shardSpendReceipts && typeof m.shardSpendReceipts === "object" && !Array.isArray(m.shardSpendReceipts) ? m.shardSpendReceipts : {};
      if (rid && Object.hasOwn(m.shardSpendReceipts, "r:" + rid)) {
        const prev = m.shardSpendReceipts["r:" + rid];
        if (prev && typeof prev === "object" && (prev.heroId !== heroId || prev.amount !== amount))
          return { error: "Mã yêu cầu đã dùng cho giao dịch khác.", code: "request_mismatch" };
        return { ...accountLevelView(m), duplicate: true, granted: {} };
      }
      const shardsOk = m.shards == null || (typeof m.shards === "object" && !Array.isArray(m.shards));
      if (!Number.isSafeInteger(m.pendingShards ?? 0) || (m.pendingShards ?? 0) < 0 || !shardsOk
          || !Number.isSafeInteger((m.shards || {})[heroId] ?? 0) || ((m.shards || {})[heroId] ?? 0) < 0)
        return { error: "Sổ mảnh không hợp lệ; hãy liên hệ hỗ trợ, mảnh chưa bị trừ.", code: "wallet_dirty" };
      if ((m.pendingShards ?? 0) < amount) return { error: "Không đủ mảnh tự chọn.", code: "insufficient_shards" };
      if (rid) m.shardSpendReceipts["r:" + rid] = { heroId, amount, at: now };
      m.pendingShards = (m.pendingShards ?? 0) - amount;
      m.shards = m.shards && typeof m.shards === "object" ? m.shards : {};
      m.shards[heroId] = (m.shards[heroId] ?? 0) + amount;
      await tx.put("guild_members", account.$id, m);
      return { ...accountLevelView(m), granted: { shards: { [heroId]: amount } } };
    }
    await tx.put("guild_members", account.$id, m); // lưu migrate hồi tố
    return accountLevelView(m);
  });
}
