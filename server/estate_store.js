import { playerId, campaignPlayer, accrueEstateRice } from "./campaign_store.js";

import {campaignAttributes, ricePolitics} from "./campaign_rules.js";

const fail = message => { throw Error(message); };
const parse = value => {
  if (typeof value === "string") { try { value = JSON.parse(value); } catch { return {}; } }
  return value && typeof value === "object" ? value : {};
};
const integer = value => Number.isSafeInteger(value) ? value : 0;
const vacant = () => ({ level: 0 });
const BUILD_SECONDS = [2, 60, 300, 900, 1800, 3600, 7200, 14400, 28800, 43200, 64800, 86400, 172800, 259200, 432000];

// Buildings use server deadlines; viewing/finishing construction never needs a ticking DB job.
export async function estateAction(db, user, input, now = Date.now()) {
  const uid = user?.$id;
  if (typeof uid !== "string" || !uid || uid.length > 100 || !["estate_view", "estate_build", "estate_harvest"].includes(input?.action)) fail("Thao tác Dinh Thự không hợp lệ.");
  const pid = await playerId(uid), id = "e" + pid.slice(1);
  return db.transaction(async tx => {
    const [saved, member, savedPlayer] = await Promise.all([tx.get("guilds", id), tx.get("guild_members", uid), tx.get("guilds", pid)]);
    const estate = saved || { villa: vacant(), fields: Array.from({ length: 4 }, vacant) };
    const player = campaignPlayer(savedPlayer);
    const wallet = member || { name: String(user.name || "").slice(0, 40), silver: 0, shards: {}, bossPoints: 0 };
    const prefs = user.prefs || {}, applied = parse(parse(prefs.workshop).guildWallet);
    let availableSilver = Math.max(0, integer(prefs.silver) + integer(wallet.silver) - integer(applied.silver));
    const rice = accrueEstateRice(estate, now, ricePolitics(player));
    let changed = rice.changed;
    let harvestedKg = 0, harvestedFields = [];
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
          if (kg) { harvestedKg += kg; harvestedFields.push(index); field.storedKg = 0; }
        }
        if (!harvestedKg) fail("Chưa có lúa để thu hoạch.");
        const food = (player.foodKg || 0) + harvestedKg;
        if (!Number.isSafeInteger(food) || food < 0) fail("Số lương thảo không hợp lệ.");
        player.foodKg = food;
        estate.harvestReceipts = [...(estate.harvestReceipts || []).slice(-63), input.requestId];
        changed = true;
      }
    } else if (input.action === "estate_build") {
      if (!["villa", "field"].includes(input.building) || (input.building === "field" && (!Number.isInteger(input.fieldIndex) || input.fieldIndex < 0 || input.fieldIndex > 3))) fail("Công trình không hợp lệ.");
      if (typeof input.requestId !== "string" || !/^[a-zA-Z0-9_-]{8,64}$/.test(input.requestId)) fail("Thiếu mã giao dịch xây dựng.");
      const building = input.building === "villa" ? estate.villa : estate.fields[input.fieldIndex];
      if (building.lastRequestId !== input.requestId) {
        if (building.job) fail("Công trình đang thi công.");
        if (!Number.isSafeInteger(input.expectedLevel) || input.expectedLevel !== building.level) fail("Cấp công trình đã thay đổi. Hãy tải lại Dinh Thự.");
        if (input.building === "field" && estate.villa.level < 1) fail("Cần xây xong Biệt Viện Lv.1 để mở thửa ruộng.");
        if (building.level >= 15) fail("Công trình đã đạt cấp tối đa Lv.15.");
        const level = building.level + 1, cost = (input.building === "villa" ? 5000 : 2500) * level;
        if (input.building === "field" && level > estate.villa.level) fail("Cần Biệt Viện Lv." + level + " để nâng cấp ruộng.");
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
    if (harvestedKg) await tx.put("guilds", pid, player);
    const {harvestReceipts, ...publicEstate} = estate;
    return { attributes:campaignAttributes(player), estate: publicEstate, buildSeconds: BUILD_SECONDS, harvestedKg, harvestedFields, foodKg: player.foodKg || 0, availableSilver, serverTime: now, wallet: { silver: wallet.silver, shards: wallet.shards || {} }, bossPoints: wallet.bossPoints || 0 };
  });
}
