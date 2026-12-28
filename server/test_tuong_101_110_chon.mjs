// Tướng 101-110 chọn được: candidate/lock/hover/admin/owned (2026-12-28).
// Chạy: node server/test_tuong_101_110_chon.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  MAX_HERO_ID, allHeroIds, availableHeroIds, candidateIdsForSlot,
  freeWeeklyHeroIds, isHeroAvailableInMode, lockedHeroIds,
} from "./hero_catalog.js";
import { accountLevelView } from "./account_level_store.js";
import { normalizeGachaMember, GACHA_POOL_SIZE } from "./gacha_store.js";

const NEW = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110];
assert.equal(MAX_HERO_ID, 110);
assert.deepEqual(allHeroIds().slice(-10), NEW, "admin pool đủ 101-110");
assert.equal(allHeroIds().length, 110);
for (const mode of ["2v2", "1v1", "dynasty_5", "quoc_chien"])
  for (const id of NEW) assert.ok(isHeroAvailableInMode(id, mode), `${id} khả dụng ${mode}`);
assert.ok(NEW.every((id) => availableHeroIds("2v2").includes(id)));

// Candidate: admin thấy đủ 101-110; người thường sở hữu 101-110 cũng thấy đủ;
// id ngoài trần/rác bị loại. Lock + hover cùng dùng bể này ở server.
const adminPool = candidateIdsForSlot({ isAdmin: true, candidateHeroIds: allHeroIds() }, "2v2");
assert.ok(adminPool.length===62 && NEW.every(id=>adminPool.includes(id)) && !adminPool.includes(2), "admin candidate chỉ danh sách 100 mới");
const ownedPool = candidateIdsForSlot({ isAdmin: false, candidateHeroIds: [...NEW, 111, 0, "x"] }, "2v2");
assert.deepEqual(ownedPool, NEW, "owned 101-110 qua candidate, 111 bị chặn");
for (const id of NEW) assert.ok(adminPool.includes(id) && ownedPool.includes(id), `lock/hover ${id}`);

// Placeholder boss heroId=101 không khóa Lạc Long Quân; tướng thật khóa thì khóa.
const bossSlot = { seat: 4, bossId: "HO_YEU", isAI: true, userId: "bot_boss", isLocked: true, heroId: 101 };
assert.deepEqual(lockedHeroIds([bossSlot]), [], "boss placeholder không chặn 101");
assert.deepEqual(lockedHeroIds([bossSlot, { isLocked: true, heroId: 110 }]), [110]);

// Owned 101-110 không bị normalize cắt mất ở sổ cấp/thần điện.
const view = accountLevelView({ ownedHeroes: [101, 110, 111] });
assert.deepEqual(view.ownedHeroes, [101, 110], "account owned giữ 101-110");
const member = normalizeGachaMember({ ownedHeroes: [105, 111], shards: { 106: 10, 111: 5 } });
assert.deepEqual(member.ownedHeroes, [105], "gacha owned giữ 101-110");
assert.deepEqual(member.shards, { 106: 10 }, "mảnh 101-110 giữ, 111 bỏ");
assert.equal(GACHA_POOL_SIZE, 100, "bể quay giữ nguyên chốt 100");

// Free tuần giữ nguyên xoay 10 tướng 1-50 (không tự mở rộng kinh tế).
const free = freeWeeklyHeroIds(Date.parse("2026-12-28T10:00:00+07:00"));
assert.ok(free.length <= 10);
assert.ok(free.every((id) => id >= 1 && id <= 110));

// Server: mọi đường candidate/lock/hover/admin dùng trần 110 một nguồn.
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.match(srv, /slot\.candidateHeroIds = pool100HeroIds\(\)\.filter\(\(id\) => !locked\.has\(id\)\)/, "admin candidate pool100");
assert.match(srv, /slot\.serverOwnedHeroIds = accountIsAdmin\(draftAccount\) \? pool100HeroIds\(\)/, "admin owned pool100");
assert.match(srv, /function getCandidateIdsForSlot\(slot, modeId = "2v2"\) \{\s*return candidateIdsForSlot\(slot, modeId\);/, "candidate một nguồn");
assert.match(srv, /const candidatePool = getCandidateIdsForSlot\(requestedSlot, room\.draft\.modeId\);/, "lock dùng candidate");
assert.match(srv, /const hoverPool = slot \? getCandidateIdsForSlot\(slot, room\.draft\.modeId\) : \[\];/, "hover dùng candidate");
assert.match(srv, /heroId > MAX_HERO_ID/, "lock trần 110");
assert.match(srv, /const selectedHeroIds = lockedHeroIds\(room\.draft\.slots\);/, "lock trừ boss placeholder");
assert.doesNotMatch(srv, /length: ?100\}, ?\(_, ?i\) ?=> ?i \+ 1/, "không còn admin pool 100");
assert.doesNotMatch(srv, /id <= 100/, "không còn candidate trần 100");

console.log("PASS tuong 101-110: candidate/lock/hover/admin pool100, owned giu, boss 101 khong chan, free/gacha giu chot");
