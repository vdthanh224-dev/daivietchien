// LUONG_QUOC thang V2: trữ = 1+floor(maxHp/100)+1, khóa ca 501 lá.
// Chạy: node server/test_luong_quoc_v2.mjs
import assert from "node:assert/strict";
import { getHandLimit } from "./functions/game-engine/src/gameEngine.js";
import { SKILLS } from "./functions/game-engine/src/heroes.js";

const luong = { hp: 500, maxHp: 500, skills: ["LUONG_QUOC"], hand: [] };
assert.equal(getHandLimit(luong), 7, "maxHp500 trữ 7, không 501");
assert.equal(getHandLimit({ ...luong, hp: 50 }), 7, "hp thấp vẫn tính theo maxHp");
assert.equal(getHandLimit({ hp: 500, maxHp: 500, skills: [], hand: [] }), 6, "thường hp500 trữ 6");
assert.equal(getHandLimit({ hp: 396, maxHp: 396, skills: ["LUONG_QUOC"], hand: [] }), 5);
assert.equal(getHandLimit({ hp: 3, maxHp: 3, skills: ["LUONG_QUOC"], hand: [] }), 4, "legacy maxHp nhỏ giữ maxHp+1");
assert.match(SKILLS.LUONG_QUOC.description, /1 \+ \(máu tối đa chia 100/);
console.log("PASS luong quoc v2: maxHp500 tru 7, hp thap van 7, thuong 6");
