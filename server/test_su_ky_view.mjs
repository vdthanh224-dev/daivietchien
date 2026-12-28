// Bác Sử Ký 5530f7d: view ghi sổ sạch, mốc tương lai (2026-12-28).
// Chạy: node server/test_su_ky_view.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeChronicleGold } from "./chronicle_store.js";
const now = Date.now();
assert.deepEqual(normalizeChronicleGold({ "01": now + 10 * 365 * 86400000 }, now), {}, "mốc tương lai xa bị bỏ");
assert.deepEqual(normalizeChronicleGold({ 1: now - 1000 }, now), { 1: now - 1000 });
const gs = readFileSync(new URL("./guild_store.js", import.meta.url), "utf8");
assert.match(gs, /normalizeChronicle\(m\); \/\/ view cũng ghi sổ sạch/, "view ghi sổ sạch");
console.log("PASS su ky view: ghi so sach, moc tuong lai bo");
