import { playerId, campaignPlayer, accrueEstateRice } from "./campaign_store.js";

import {campaignAttributes, ricePolitics, estateRiceCap, estateWoodCap, estateStorageHours} from "./campaign_rules.js";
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
export const woodPerDay = level => level > 0 ? (25 + 3 * (level - 1)) * 12 : 0;
export function accrueEstateWood(estate, now, politics = 75) {
  normalizeWoodshops(estate);
  let total = { changed: false, produced: 0 };
  for (const shop of estate.woodshops) {
    const result = accrueOneWoodshop(shop, now, politics);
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
function accrueOneWoodshop(shop, now, politics = 75) {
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
    const units = (shop.woodRemainder || 0) + elapsed * woodPerDay(shop.level) * politics;
    const wood = Math.floor(units / (86400000 * 75));
    const cap = estateWoodCap(shop.level, politics);
    const before = shop.storedWood || 0;
    const stored = before >= cap ? before : Math.min(cap, before + wood);
    if (!Number.isSafeInteger(units) || wood < 0) throw Error("Số gỗ trong xưởng không hợp lệ.");
    if (!wood && !force && stored < cap) return 0;
    shop.storedWood = stored;
    shop.woodRemainder = stored >= cap ? 0 : units % (86400000 * 75);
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
    let availableSilver = wallet.walletBase?.seeded ? Math.max(0, integer(wallet.walletBase.silver) + integer(wallet.silver)) : Math.max(0, integer(prefs.silver) + integer(wallet.silver) - integer(applied.silver));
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
        const level = building.level + 1, cost = (input.building === "villa" ? 5000 : input.building === "woodshop" ? 4000 : 2500) * level;
        if (input.building !== "villa" && level > estate.villa.level) fail("Cần Biệt Viện Lv." + level + (input.building === "woodshop" ? " để nâng cấp Xưởng Gỗ." : " để nâng cấp ruộng."));
        if (!Number.isSafeInteger(cost) || cost > 1000000000) fail("Cấp công trình không hợp lệ.");
        if (availableSilver < cost) fail("Không đủ Bạc: cần " + cost.toLocaleString("vi-VN") + " Bạc.");
        if (integer(wallet.silver) - cost < -1000000000) fail("Vui lòng đồng bộ ví Bạc trước khi xây tiếp.");
        wallet.silver = integer(wallet.silver) - cost;
        availableSilver -= cost;
        building.job = { level, startedAt: now, finishAt: now + BUILD_SECONDS[level - 1] * 1000, cost };
        building.lastRequestId = input.requestId;
        await tx.put("guild_members", uid, wallet);
        changed = true;
      }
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
        f.level ? (25 + 3 * (f.level - 1)) * politics / 75 : 0));
      const woodshops = estate.woodshops.map(w => cell(w.level, w.storedWood || 0, estateWoodCap(w.level, politics),
        w.level ? (25 + 3 * (w.level - 1)) * politics / 150 : 0));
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
      publicEstate.storage = { fields, woodshops, politics, rice, wood, plots,
        riceStored: rice.stored, riceCap: rice.cap, woodStored: wood.stored, woodCap: wood.cap,
        reminder: reminders.find(r => r.show) || { show: false, cycleId: "", kind: "" }, reminders,
        redDot: rice.percent >= 90 || wood.percent >= 90 }; }
    return { attributes:campaignAttributes(player), estate: publicEstate, buildSeconds: BUILD_SECONDS, harvestedKg, harvestedFields, harvestedWood, harvest: { riceKg: harvestedKg, wood: harvestedWood }, timber: Number.isSafeInteger(player.timber) ? player.timber : 0, foodKg: player.foodKg || 0, availableSilver, serverTime: now, wallet: { silver: wallet.silver, shards: wallet.shards || {}, gold: Number.isSafeInteger(wallet.gold) ? wallet.gold : 0, tickets: Number.isSafeInteger(wallet.tickets) ? wallet.tickets : 0 }, bossPoints: wallet.bossPoints || 0 };
  });
}
