import assert from "node:assert/strict";
import { HERO_POOL_100 } from "./hero_pool_100.js";
import { HEROES } from "./functions/game-engine/src/heroes.js";
const pool = HERO_POOL_100.find(e => e.heroId === 52);
assert.equal(pool.name, "Trần Nhân Tông");
assert.equal(HEROES.HERO_52.name, pool.name, "pool name == HEROES name cho 52");
console.log("PASS ten Tran Nhan Tong: pool == heroes == Trần Nhân Tông");
