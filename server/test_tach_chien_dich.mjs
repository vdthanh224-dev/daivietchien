import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { initGame } from "./functions/game-engine/src/gameEngine.js";
import { MODE_IDS, getModeRules } from "./functions/game-engine/src/modeRegistry.js";
import { MM_MODES } from "./matchmaking_queue_store.js";
import { matchHistoryView } from "./match_history_store.js";

const mode = "campaign_1v1";
assert(!MODE_IDS.includes(mode) && !MM_MODES.has(mode));
assert.equal(getModeRules(mode), null);
assert.throws(() => initGame("removed", [], mode), /Chế độ chơi không hợp lệ/);
const history = matchHistoryView({ matchHistory: { [mode]: [{ id: "old:1", at: 1, mode, result: "win" }] } });
assert(!history.modes.includes(mode));
assert.equal(history.unknownBuckets[mode].length, 1);

const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert(!/CAMPAIGN_(?:SUBSCRIBE|ACTION)|campaignEnabled/.test(server));
for (const file of ["north_map", "campaign_hero_select", "campaign_renown", "estate"]) {
  assert(!existsSync(new URL(`../godot_client/scenes/${file}.tscn`, import.meta.url)));
}
console.log("PASS: removed campaign mode, transport and scenes; archived history preserved");
