import assert from "node:assert/strict";
import {selectRelics,RELICS} from "./functions/game-engine/src/bossRegistry.js";
assert.deepEqual(RELICS,{armor:0,herb:0,arrow:100,book:200,seal:300,drum:400});
assert.deepEqual(selectRelics(["drum","book"],0),[]);
assert.deepEqual(selectRelics(["armor","herb","drum"],0),["armor","herb"]);
assert.deepEqual(selectRelics(["drum","seal"],400),["drum","seal"]);
console.log("PASS thanh vat unlock order");
