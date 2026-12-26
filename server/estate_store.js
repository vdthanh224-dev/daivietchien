import { playerId, campaignPlayer, accrueEstateRice } from "./campaign_store.js";

import {campaignAttributes, ricePolitics, estateRiceCap, estateWoodCap, estateStorageHours, estateRicePerDay, estateWoodPerDay, estateVillaBonus} from "./campaign_rules.js";
import { recordGuildTaskEvent } from "./guild_store.js";

const fail = message => { throw Error(message); };
const parse = value => {
  if (typeof value === "string") { try { value = JSON.parse(value); } catch { return {}; } }
  return value && typeof value === "object" ? value : {};
};
const integer = value => Number.isSafeInteger(value) ? value : 0;
const vacant = () => ({ level: 0 });
const BUILD_SECONDS = [2, 60, 300, 900, 1800, 3600, 7200, 14400, 28800, 43200, 64800, 86400, 172800, 259200, 432000];
// Bốn ô Xưởng Gỗ, mỗi ô sản xuất Mộc Liệu bằng nửa thang một ruộng lúa:
// (25 + 3*(cấp-1)) * 12 Mộc Liệu/ngày ở Chính trị 75, nhân theo Chính trị.
// Mỗi ô cấp 1: 300/ngày, cấp 15: 804/ngày; đủ bốn ô gấp đôi xưởng cũ một ô.
export const woodPerDay = estateWoodPerDay;
// Giá nâng cấp phương án B: hoàn vốn 14 ngày Lv2 -> 45 ngày Lv15, gồm vật liệu.
export const estatePaybackDays = level => 14 + (level - 2) * 31 / 13;
export function estateUpgradeCost(kind, level) {
  if (level <= 1) return { silver: kind === "villa" ? 5000 : kind === "woodshop" ? 4000 : 2500, rice: 0, wood: 0 };
  let deltaValue;
  if (kind === "field") deltaValue = (estateRicePerDay(level) - estateRicePerDay(level - 1)) * 0.5;
  else if (kind === "woodshop") deltaValue = (estateWoodPerDay(level) - estateWoodPerDay(level - 1)) * 1;
  else deltaValue = 0.005 * (4 * estateRicePerDay(level - 1) * 0.5 + 4 * estateWoodPerDay(level - 1) * 1) * estateVillaBonus(level - 1);
  const total = deltaValue * estatePaybackDays(level), silver = Math.round(total / 1.5);
  if (kind === "field") return { silver, rice: 0, wood: Math.round(silver * 0.5) };
  if (kind === "woodshop") return { silver, rice: Math.round(silver), wood: 0 };
  return { silver, rice: Math.round(silver * 0.5), wood: Math.round(silver * 0.25) };
}
export function estateBuildSeconds(kind, level) {
  if (kind !== "villa" || level <= 1) return BUILD_SECONDS[level - 1];
  const anchors = [[2, 2], [5, 12], [10, 48], [15, 120]];
  for (let i = 1; i < anchors.length; i++) if (level <= anchors[i][0]) {
    const [l0, h0] = anchors[i - 1], [l1, h1] = anchors[i];
    return Math.round(Math.exp(Math.log(h0) + (Math.log(h1) - Math.log(h0)) * (level - l0) / (l1 - l0)) * 3600);
  }
  return 120 * 3600;
}
export function accrueEstateWood(estate, now, politics = 75) {
  normalizeWoodshops(estate);
  let total = { changed: false, produced: 0 };
  for (const shop of estate.woodshops) {
    const result = accrueOneWoodshop(shop, now, politics, estate.villa?.level);
    total.changed ||= result.changed;
    total.produced += result.produced;
  }
  return total;
}
// Bốn ô Xưởng Gỗ như bốn thửa ruộng; dữ liệu cũ một xưởng chuyển thành ô số 1.
export function normalizeWoodshops(estate) {
  if (!Array.isArray(estate.woodshops)) {
    estate.woodshops = [estate.woodshop || vacant(), vacant(), vacant(), vacant()];
  }
  while (estate.woodshops.length < 4) estate.woodshops.push(vacant());
  estate.woodshops = estate.woodshops.slice(0, 4);
  estate.woodshop = estate.woodshops[0];
  return estate.woodshops;
}
function accrueOneWoodshop(shop, now, politics = 75, villaLevel = 1) {
  if (!shop) return { changed: false, produced: 0 };
  if (!shop.level) {
    if (shop.job && shop.job.finishAt <= now) {
      shop.level = shop.job.level;
      shop.woodAt = shop.job.finishAt;
      delete shop.job;
      return { changed: true, produced: 0 };
    }
    return { changed: false, produced: 0 };
  }
  if (!Number.isSafeInteger(shop.woodAt)) { shop.woodAt = now; return { changed: true, produced: 0 }; }
  const settle = (until, force = false) => {
    const elapsed = Math.max(0, until - shop.woodAt);
    if (!elapsed) return 0;
    const units = (shop.woodRemainderB || 0) + elapsed / 86400000 * woodPerDay(shop.level) * politics / 75 * estateVillaBonus(villaLevel);
    const wood = Math.floor(units);
    const cap = estateWoodCap(shop.level, politics);
    const before = shop.storedWood || 0;
    const stored = before >= cap ? before : Math.min(cap, before + wood);
    if (!Number.isFinite(units) || units < 0 || wood < 0) throw Error("Số gỗ trong xưởng không hợp lệ.");
    if (!wood && !force && stored < cap) return 0;
    shop.storedWood = stored;
    shop.woodRemainderB = stored >= cap ? 0 : units - wood; delete shop.woodRemainder;
    shop.woodAt = until;
    return stored - before;
  };
  let produced = 0, changed = false;
  if (shop.job && shop.job.finishAt <= now) {
    produced += settle(shop.job.finishAt, true);
    shop.level = shop.job.level;
    shop.woodAt = shop.job.finishAt;
    delete shop.job;
    changed = true;
  }
  const settled = settle(now);
  produced += settled;
  if (settled || changed) changed = true;
  return { changed, produced };
}

// Buildings use server deadlines; viewing/finishing construction never needs a ticking DB job.
export async function estateAction(db, user, input, now = Date.now()) {
  const uid = user?.$id;
  if (typeof uid !== "string" || !uid || uid.length > 100 || !["estate_view", "estate_build", "estate_harvest", "estate_harvest_wood", "estate_reminder_ack"].includes(input?.action)) fail("Thao tác Dinh Thự không hợp lệ.");
  const pid = await playerId(uid), id = "e" + pid.slice(1);
  return db.transaction(async tx => {
    const [saved, member, savedPlayer] = await Promise.all([tx.get("guilds", id), tx.get("guild_members", uid), tx.get("guilds", pid)]);
    const estate = saved || { villa: vacant(), fields: Array.from({ length: 4 }, vacant) };
    normalizeWoodshops(estate);
    const player = campaignPlayer(savedPlayer);
    const wallet = member || { name: String(user.name || "").slice(0, 40), silver: 0, shards: {}, bossPoints: 0 };
    const prefs = user.prefs || {}, applied = parse(parse(prefs.workshop).guildWallet);
    let availableSilver = Math.max(0, integer(wallet.silver)); // Phương án B chỉ delta
    const rice = accrueEstateRice(estate, now, ricePolitics(player));
    const wood = accrueEstateWood(estate, now, ricePolitics(player));
    let changed = rice.changed || wood.changed;
    let harvestedKg = 0, harvestedFields = [], harvestedWood = 0;
    if (estate.villa.job && estate.villa.job.finishAt <= now) {
      estate.villa.level = estate.villa.job.level;
      delete estate.villa.job;
      changed = true;
    }
    if (input.action === "estate_harvest") {
      if (!Number.isInteger(input.fieldIndex) || input.fieldIndex < -1 || input.fieldIndex > 3) fail("Thửa ruộng không hợp lệ.");
      if (typeof input.requestId !== "string" || !/^[a-zA-Z0-9_-]{8,64}$/.test(input.requestId)) fail("Thiếu mã giao dịch thu hoạch.");
      if (!(estate.harvestReceipts || []).includes(input.requestId)) {
        for (const [index, field] of estate.fields.entries()) {
          if (input.fieldIndex !== -1 && index !== input.fieldIndex) continue;
          const kg = field.level > 0 ? field.storedKg || 0 : 0;
          if (kg) { harvestedKg += kg; harvestedFields.push(index); field.storedKg = 0; field.riceAt = now; field.riceRemainder75 = 0; }
        }
        if (!harvestedKg) fail("Chưa có lúa để thu hoạch.");
        const food = (player.foodKg || 0) + harvestedKg;
        if (!Number.isSafeInteger(food) || food < 0) fail("Số lương thảo không hợp lệ.");
        player.foodKg = food;
        estate.harvestReceipts = [...(estate.harvestReceipts || []).slice(-63), input.requestId];
        changed = true;
      }
    } else if (input.action === "estate_harvest_wood") {
      if (typeof input.requestId !== "string" || !/^[a-zA-Z0-9_-]{8,64}$/.test(input.requestId)) fail("Thiếu mã giao dịch thu gỗ.");
      estate.woodReceipts ||= {};
      if (Object.hasOwn(estate.woodReceipts, input.requestId)) {
        harvestedWood = estate.woodReceipts[input.requestId];
      } else {
        const woodIndex = Number.isInteger(input.woodshopIndex) ? input.woodshopIndex : -1;
        if (woodIndex < -1 || woodIndex > 3) fail("Ô Xưởng Gỗ không hợp lệ.");
        for (const [index, shop] of estate.woodshops.entries()) {
          if (woodIndex !== -1 && index !== woodIndex) continue;
          harvestedWood += shop.level > 0 ? shop.storedWood || 0 : 0;
          shop.storedWood = 0; shop.woodAt = now; shop.woodRemainder = 0;
        }
        if (!harvestedWood) fail("Xưởng Gỗ chưa có Mộc Liệu để thu.");
        // Mộc Liệu trữ phía server trong hồ sơ chiến dịch, dùng xây tỉnh thành.
        const timber = (Number.isSafeInteger(player.timber) ? player.timber : 0) + harvestedWood;
        if (!Number.isSafeInteger(timber) || timber < 0) fail("Số Mộc Liệu không hợp lệ.");
        player.timber = timber;
        estate.woodReceipts[input.requestId] = harvestedWood;
        const receiptIds = Object.keys(estate.woodReceipts);
        for (const oldId of receiptIds.slice(0, Math.max(0, receiptIds.length - 64))) delete estate.woodReceipts[oldId];
        changed = true;
      }
    } else if (input.action === "estate_build") {
      if (!["villa", "field", "woodshop"].includes(input.building) || (input.building === "field" && (!Number.isInteger(input.fieldIndex) || input.fieldIndex < 0 || input.fieldIndex > 3)) || (input.building === "woodshop" && input.woodshopIndex !== undefined && (!Number.isInteger(input.woodshopIndex) || input.woodshopIndex < 0 || input.woodshopIndex > 3))) fail("Công trình không hợp lệ.");
      if (typeof input.requestId !== "string" || !/^[a-zA-Z0-9_-]{8,64}$/.test(input.requestId)) fail("Thiếu mã giao dịch xây dựng.");
      const building = input.building === "villa" ? estate.villa : input.building === "woodshop" ? estate.woodshops[input.woodshopIndex || 0] : estate.fields[input.fieldIndex];
      if (building.lastRequestId !== input.requestId) {
        if (building.job) fail("Công trình đang thi công.");
        if (!Number.isSafeInteger(input.expectedLevel) || input.expectedLevel !== building.level) fail("Cấp công trình đã thay đổi. Hãy tải lại Dinh Thự.");
        if (input.building !== "villa" && estate.villa.level < 1) fail(input.building === "woodshop" ? "Cần xây xong Biệt Viện Lv.1 để mở Xưởng Gỗ." : "Cần xây xong Biệt Viện Lv.1 để mở thửa ruộng.");
        if (building.level >= 15) fail("Công trình đã đạt cấp tối đa Lv.15.");
        const level = building.level + 1, price = estateUpgradeCost(input.building, level), cost = price.silver;
        if (input.building !== "villa" && level > estate.villa.level) fail("Cần Biệt Viện Lv." + level + (input.building === "woodshop" ? " để nâng cấp Xưởng Gỗ." : " để nâng cấp ruộng."));
        if (!Number.isSafeInteger(cost) || cost > 1000000000) fail("Cấp công trình không hợp lệ.");
        if (availableSilver < cost) fail("Không đủ Bạc: cần " + cost.toLocaleString("vi-VN") + " Bạc.");
        if ((player.foodKg || 0) < price.rice) fail("Không đủ lúa: cần " + price.rice.toLocaleString("vi-VN") + " kg.");
        if ((player.timber || 0) < price.wood) fail("Không đủ Mộc Liệu: cần " + price.wood.toLocaleString("vi-VN") + ".");
        player.foodKg = (player.foodKg || 0) - price.rice; player.timber = (player.timber || 0) - price.wood;
        if (integer(wallet.silver) - cost < -1000000000) fail("Vui lòng đồng bộ ví Bạc trước khi xây tiếp.");
        wallet.silver = integer(wallet.silver) - cost;
        availableSilver -= cost;
        building.job = { level, startedAt: now, finishAt: now + estateBuildSeconds(input.building, level) * 1000, cost, price };
        building.lastRequestId = input.requestId;
        await tx.put("guild_members", uid, wallet);
        await tx.put("guilds", pid, player);
        changed = true;
      }
    }
    if (estate.refundB && !estate.refundB2) {
      const oldCost = (base, lv) => base * lv * (lv + 1) / 2;
      const newCost = (kind, lv) => { let t = 0; for (let l = 1; l <= lv; l++) { const p = estateUpgradeCost(kind, l); t += p.silver + p.rice * 0.5 + p.wood; } return t; };
      const eff = b => Math.max(b.level || 0,
        (b.job && b.job.startedAt && b.job.startedAt < estate.refundB.at) ? b.job.level || 0 : 0);
      const levels = { villa: eff(estate.villa), fields: estate.fields.map(eff), woodshops: estate.woodshops.map(eff) };
      const prev = estate.refundB.levels || { villa: 0, fields: [], woodshops: [] };
      const missing = levels.villa > (prev.villa || 0)
        || levels.fields.some((lv, i) => lv > (prev.fields?.[i] || 0))
        || levels.woodshops.some((lv, i) => lv > (prev.woodshops?.[i] || 0));
      if (missing) {
        const oldTotal = oldCost(5000, levels.villa) + levels.fields.reduce((a, lv) => a + oldCost(2500, lv), 0) + levels.woodshops.reduce((a, lv) => a + oldCost(4000, lv), 0);
        const newTotal = newCost("villa", levels.villa) + levels.fields.reduce((a, lv) => a + newCost("field", lv), 0) + levels.woodshops.reduce((a, lv) => a + newCost("woodshop", lv), 0);
        const entitled = Math.min(30000, Math.max(0, Math.round(oldTotal - newTotal)));
        const amount = Math.max(0, entitled - (estate.refundB.amount || 0));
        estate.refundB2 = { amount, at: now, levels, entitled };
        if (amount) { wallet.silver = integer(wallet.silver) + amount; availableSilver += amount; await tx.put("guild_members", uid, wallet); }
        changed = true;
      } else {
        estate.refundB2 = { amount: 0, at: now, levels, entitled: estate.refundB.amount || 0 };
        changed = true;
      }
    }
    if (!estate.refundB) {
      const oldCost = (base, lv) => base * lv * (lv + 1) / 2;
      const newCost = (kind, lv) => { let t = 0; for (let l = 1; l <= lv; l++) { const p = estateUpgradeCost(kind, l); t += p.silver + p.rice * 0.5 + p.wood; } return t; };
      const eff = b => Math.max(b.level || 0, b.job?.level || 0);
      const levels = { villa: eff(estate.villa), fields: estate.fields.map(eff), woodshops: estate.woodshops.map(eff) };
      const oldTotal = oldCost(5000, levels.villa) + levels.fields.reduce((a, lv) => a + oldCost(2500, lv), 0) + levels.woodshops.reduce((a, lv) => a + oldCost(4000, lv), 0);
      const newTotal = newCost("villa", levels.villa) + levels.fields.reduce((a, lv) => a + newCost("field", lv), 0) + levels.woodshops.reduce((a, lv) => a + newCost("woodshop", lv), 0);
      const amount = Math.min(30000, Math.max(0, Math.round(oldTotal - newTotal)));
      estate.refundB = { amount, at: now, levels, oldTotal, newTotal: Math.round(newTotal) };
      if (amount) { wallet.silver = integer(wallet.silver) + amount; availableSilver += amount; await tx.put("guild_members", uid, wallet); }
      changed = true;
    }
    if (changed) await tx.put("guilds", id, estate);
    if (harvestedKg || harvestedWood) {
      recordGuildTaskEvent(wallet, "estate_campaign", now);
      await tx.put("guild_members", uid, wallet);
      await tx.put("guilds", pid, player);
    }
    if (input.action === "estate_reminder_ack") {
      estate.reminderAck = { ...(estate.reminderAck || {}),
        [input.kind === "wood" ? "wood" : "rice"]: String(input.cycleId || "").slice(0, 80) };
      await tx.put("guilds", id, estate);
    }
    const {harvestReceipts, woodReceipts, ...publicEstate} = estate;
    { const politics = ricePolitics(player);
      const cell = (level, stored, cap, perHour) => ({ level, stored, cap, perHour,
        storageHours: estateStorageHours(level), full: cap > 0 && stored >= cap,
        fullAt: cap <= 0 ? 0 : stored >= cap ? now : now + Math.ceil((cap - stored) / perHour * 3600000) });
      const fields = estate.fields.map(f => cell(f.level, f.storedKg || 0, estateRiceCap(f.level, politics),
        f.level ? estateRicePerDay(f.level) / 24 * politics / 75 * estateVillaBonus(estate.villa.level) : 0));
      const woodshops = estate.woodshops.map(w => cell(w.level, w.storedWood || 0, estateWoodCap(w.level, politics),
        w.level ? estateWoodPerDay(w.level) / 24 * politics / 75 * estateVillaBonus(estate.villa.level) : 0));
      const total = cells => { const stored = cells.reduce((a,c)=>a+c.stored,0), cap = cells.reduce((a,c)=>a+c.cap,0),
          perHour = cells.reduce((a,c)=>a+c.perHour,0);
        return { stored, cap, perHour, full: cap > 0 && stored >= cap,
          hoursToFull: cap <= 0 ? null : stored >= cap ? 0 : perHour > 0 ? (cap - stored) / perHour : null,
          percent: cap > 0 ? Math.min(100, stored / cap * 100) : 0,
          errorCode: cap <= 0 ? "CAP_INVALID" : null }; };
      const rice = total(fields), wood = total(woodshops);
      const plots = [...fields.map((c,i)=>({kind:"rice",index:i,state:c.level?"active":"empty",...c,
          hoursToFull: c.cap<=0?null:c.stored>=c.cap?0:c.perHour>0?(c.cap-c.stored)/c.perHour:null})),
        ...woodshops.map((c,i)=>({kind:"wood",index:i,state:c.level?"active":"empty",...c,
          hoursToFull: c.cap<=0?null:c.stored>=c.cap?0:c.perHour>0?(c.cap-c.stored)/c.perHour:null}))];
      const reminderFor = (kind, t, cells) => { const cycleId = kind + ":" +
          Math.floor(Math.min(...cells.filter(c=>c.full).map(c=>c.fullAt), now) / 3600000);
        return { show: t.full && estate.reminderAck?.[kind] !== cycleId, cycleId, kind }; };
      const reminders = [reminderFor("rice", rice, fields), reminderFor("wood", wood, woodshops)];
      publicEstate.nextCosts = { villa: estate.villa.level < 15 ? estateUpgradeCost("villa", estate.villa.level + 1) : null,
        field: estateUpgradeCost("field", Math.min(15, (estate.fields[0]?.level || 0) + 1)),
        woodshop: estateUpgradeCost("woodshop", Math.min(15, (estate.woodshops[0]?.level || 0) + 1)),
        villaBonusPercent: (estateVillaBonus(estate.villa.level) - 1) * 100 };
      publicEstate.storage = { fields, woodshops, politics, rice, wood, plots,
        riceStored: rice.stored, riceCap: rice.cap, woodStored: wood.stored, woodCap: wood.cap,
        reminder: reminders.find(r => r.show) || { show: false, cycleId: "", kind: "" }, reminders,
        redDot: rice.percent >= 90 || wood.percent >= 90 }; }
    return { attributes:campaignAttributes(player), estate: publicEstate, buildSeconds: BUILD_SECONDS, villaBuildSeconds: Array.from({length:15},(_,i)=>estateBuildSeconds("villa",i+1)), harvestedKg, harvestedFields, harvestedWood, harvest: { riceKg: harvestedKg, wood: harvestedWood }, timber: Number.isSafeInteger(player.timber) ? player.timber : 0, foodKg: player.foodKg || 0, availableSilver, serverTime: now, wallet: { silver: wallet.silver, shards: wallet.shards || {}, gold: Number.isSafeInteger(wallet.gold) ? wallet.gold : 0, tickets: Number.isSafeInteger(wallet.tickets) ? wallet.tickets : 0 }, bossPoints: wallet.bossPoints || 0 };
  });
}
