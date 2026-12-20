import assert from "node:assert/strict";
import geography from "./map_geography.json" with { type: "json" };
import { campaignAction, canOccupy, travelSeconds } from "./campaign_store.js";

const records = new Map();
let queue = Promise.resolve();
const db = { transaction(work) {
  const next = queue.then(async () => {
    const staged = new Map([...records].map(([key, value]) => [key, structuredClone(value)]));
    const tx = {
      get: async (collection, id) => structuredClone(staged.get(collection + "/" + id) || null),
      put: async (collection, id, value) => staged.set(collection + "/" + id, structuredClone(value)),
    };
    const result = await work(tx);
    records.clear();
    for (const [key, value] of staged) records.set(key, value);
    return result;
  });
  queue = next.catch(() => {});
  return next;
} };
const user = id => ({ $id: id, name: id });
const run = (id, action, now = 1_000_000) => campaignAction(db, user(id), action, now);
const provinceNames = Object.keys(geography.centers);
assert.equal(provinceNames.length, 63);
assert.equal(Object.keys(geography.neighbors).length, 63);
for (const name of provinceNames) for (const neighbor of geography.neighbors[name]) {
  assert(geography.neighbors[neighbor].includes(name), name + " / " + neighbor);
}
assert(geography.neighbors["Hà Nội"].length > 0);
assert(geography.neighbors["TP. Hồ Chí Minh"].length > 0);
let view = await run("a", { action: "campaign_view" });
assert.equal(view.player.side, "");
assert.equal(view.provinces["Hà Nội"].owner, "trinh");
assert.equal(view.provinces["TP. Hồ Chí Minh"].owner, "nguyen");
view = await run("a", { action: "campaign_join", side: "trinh" });
assert.equal(view.player.province, "Hà Nội");
assert.equal(view.bonus, 0);
await assert.rejects(run("a", { action: "campaign_join", side: "nguyen" }));
records.set("guild_members/b", { name: "b", silver: 125, shards: { "47": 2 }, bossPoints: 42 });
view = await run("b", { action: "campaign_join", side: "nguyen" });
assert.equal(view.bonus, 3000);
assert.equal(view.wallet.silver, 3125);
assert.deepEqual(view.wallet.shards, { "47": 2 });
assert.equal(view.bossPoints, 42);
assert.equal((await run("b", { action: "campaign_view" })).wallet.silver, 3125);
assert.equal((await run("b", { action: "campaign_view" })).bonus, 0);
assert.equal(view.provinces["Hà Nội"].players, 1);
assert.equal(view.provinces["TP. Hồ Chí Minh"].players, 1);
const trinhTarget = geography.neighbors["Hà Nội"].find(name => !view.provinces[name].owner);
assert(trinhTarget);
assert(canOccupy({ owners: { "Hà Nội": "trinh" } }, "trinh", trinhTarget));
assert(!canOccupy({ owners: { "Hà Nội": "trinh" } }, "trinh", "Cà Mau"));
assert.equal(travelSeconds("Hà Nội", trinhTarget), Math.ceil(Math.hypot(
  geography.centers["Hà Nội"][0] - geography.centers[trinhTarget][0],
  geography.centers["Hà Nội"][1] - geography.centers[trinhTarget][1]) / 2));
await assert.rejects(run("a", { action: "campaign_move", target: "Cà Mau" }));
view = await run("a", { action: "campaign_move", target: trinhTarget });
const arrival = view.player.travel.arriveAt;
assert.equal(view.player.travel.occupation, true);
assert.equal(view.provinces["Hà Nội"].players, 0);
await assert.rejects(run("a", { action: "campaign_move", target: "Hà Nội" }));
assert.equal((await run("a", { action: "campaign_view" }, arrival - 1)).player.travel.target, trinhTarget);
view = await run("a", { action: "campaign_view" }, arrival);
assert.equal(view.player.travel, null);
assert.equal(view.player.province, trinhTarget);
assert.equal(view.provinces[trinhTarget].owner, "trinh");
assert.equal(view.provinces[trinhTarget].players, 1);
view = await run("a", { action: "campaign_move", target: "Hà Nội" }, arrival + 1);
assert.equal(view.player.travel.occupation, false);
assert.equal(view.player.travel.arriveAt - view.player.travel.departAt, travelSeconds(trinhTarget, "Hà Nội") * 1000);
console.log("test_campaign: PASS");
