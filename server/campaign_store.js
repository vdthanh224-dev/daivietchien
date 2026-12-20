import geography from "./map_geography.json" with { type: "json" };

const WORLD_ID = "campaign_world";
const SIDES = { trinh: "Hà Nội", nguyen: "TP. Hồ Chí Minh" };
const validProvince = name => Object.hasOwn(geography.centers, name);
const freshWorld = () => ({ owners: { "Hà Nội": "trinh", "TP. Hồ Chí Minh": "nguyen" }, players: {}, sides: { trinh: 0, nguyen: 0 }, moves: {} });
async function playerId(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(uid));
  return "p" + Array.from(new Uint8Array(digest).slice(0, 15), byte => byte.toString(16).padStart(2, "0")).join("");
}
const fail = message => { throw new Error(message); };

export function travelSeconds(from, to) {
  if (!validProvince(from) || !validProvince(to)) fail("Tỉnh không hợp lệ.");
  const [ax, ay] = geography.centers[from], [bx, by] = geography.centers[to];
  return Math.max(1, Math.ceil(Math.hypot(ax - bx, ay - by) / 2));
}

export function canOccupy(world, side, target) {
  return validProvince(target) && world.owners[target] !== side &&
    geography.neighbors[target].some(name => world.owners[name] === side);
}

export async function campaignAction(db, user, input, now = Date.now()) {
  const uid = String(user?.$id || "");
  if (!uid || uid.length > 100 || !["campaign_view", "campaign_join", "campaign_move"].includes(input?.action)) fail("Thao tác không hợp lệ.");
  return db.transaction(async tx => {
    const world = await tx.get("guilds", WORLD_ID) || freshWorld();
    const id = await playerId(uid);
    const player = await tx.get("guilds", id) || { side: "", province: "", travel: null };
    let changed = false, bonus = 0;
    for (const [movingUid, trip] of Object.entries(world.moves)) {
      if (trip.arriveAt > now) continue;
      const otherId = await playerId(movingUid);
      const other = movingUid === uid ? player : await tx.get("guilds", otherId);
      if (other?.travel?.arriveAt === trip.arriveAt) {
        other.province = trip.target;
        other.travel = null;
        world.players[trip.target] = (world.players[trip.target] || 0) + 1;
        if (trip.occupation) world.owners[trip.target] = trip.side;
        if (movingUid !== uid) await tx.put("guilds", otherId, other);
      }
      delete world.moves[movingUid];
      changed = true;
    }
    if (input.action === "campaign_join") {
      const side = input.side;
      if (!Object.hasOwn(SIDES, side) || player.side) fail("Đã chọn phe hoặc phe không hợp lệ.");
      const other = side === "trinh" ? "nguyen" : "trinh";
      if (world.sides[side] < world.sides[other]) {
        const member = await tx.get("guild_members", uid) || { name: String(user.name || "").slice(0, 40), guild: "", role: "", week: -1, points: 0, bossPoints: 0, day: -1, asked: 0, received: 0, claimed: [], silver: 0, shards: {} };
        member.silver = (member.silver || 0) + 3000;
        await tx.put("guild_members", uid, member);
        bonus = 3000;
      }
      player.side = side;
      player.province = SIDES[side];
      world.players[player.province] = (world.players[player.province] || 0) + 1;
      world.sides[side]++;
      changed = true;
    } else if (input.action === "campaign_move") {
      const target = input.target;
      if (!player.side || player.travel) fail("Cần chọn phe hoặc chờ hành quân xong.");
      if (!validProvince(target) || target === player.province) fail("Điểm đến không hợp lệ.");
      const occupation = world.owners[target] !== player.side;
      if (occupation && !canOccupy(world, player.side, target)) fail("Chỉ có thể chiếm tỉnh giáp đất phe mình.");
      // ponytail: one world document handles up to 50 simultaneous marches; shard by region when population grows.
      if (Object.keys(world.moves).length >= 50) fail("Đường hành quân đang quá tải, thử lại sau.");
      const trip = { origin: player.province, target, side: player.side, occupation, departAt: now, arriveAt: now + travelSeconds(player.province, target) * 1000 };
      world.players[player.province] = Math.max(0, (world.players[player.province] || 0) - 1);
      world.moves[uid] = trip;
      player.travel = trip;
      changed = true;
    }
    if (changed) {
      await tx.put("guilds", WORLD_ID, world);
      if (player.side) await tx.put("guilds", id, player);
    }
    const provinces = Object.fromEntries(Object.keys(geography.centers).map(name => [name, { owner: world.owners[name] || "", soldiers: 0, players: world.players[name] || 0, neighbors: geography.neighbors[name] }]));
    const member = await tx.get("guild_members", uid);
    return { sides: world.sides, provinces, player, bonus, ...(member ? { wallet: { silver: member.silver, shards: member.shards || {} }, bossPoints: member.bossPoints || 0 } : {}), serverTime: now };
  });
}
