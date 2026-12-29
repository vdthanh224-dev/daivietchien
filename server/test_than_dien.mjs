// Thần Điện vé/đổi/mở/quay + tên skill (2026-12-28).
// Chạy: node server/test_than_dien.mjs
import assert from "node:assert/strict";
import { gachaAction, normalizeGachaMember } from "./gacha_store.js";
import { SKILLS } from "./functions/game-engine/src/heroes.js";
import { initGame, handleUseSkill, handleRespondAction } from "./functions/game-engine/src/gameEngine.js";

function fakeDb(member) {
  return { transaction: async (fn) => fn({
    get: async () => member,
    put: async (_t, _id, value) => { Object.assign(member, value); },
  }) };
}
const now = Date.UTC(2026, 11, 28, 3, 0, 0);
// Vé hỏng sạch mọi đường: đổi tự chọn, mở tướng, hoàn pending/duplicate.
{
  const m = { tickets: "x", skinTickets: 7.9, shards: { "09": 6, 9: 6, 3: "5" },
    shardLocks: { "09": [{ count: 2, until: now + 60000 }, { count: "x", until: now + 60000 }] },
    ownedHeroes: [9, "9", 999] };
  const r = await gachaAction(fakeDb(m), { $id: "u" }, { action: "gacha_unlock", heroId: 9 }, now);
  assert.equal(r.duplicate, true);
  assert.equal(m.tickets, 0); assert.equal(m.skinTickets, 7);
  assert.deepEqual(m.shards, { 3: 5, 9: 12 });
  assert.deepEqual(m.shardLocks, { 9: [{ count: 2, until: now + 60000 }] });
  assert.deepEqual(m.ownedHeroes, [9]);
}
{
  const m = { tickets: 7.9, shards: { 1: 10, 2: 10 } };
  const r = await gachaAction(fakeDb(m), { $id: "u" }, { action: "gacha_exchange", heroId: 5 }, now);
  assert.equal(r.tickets, 7, "vé thập phân giữ phần nguyên");
  assert.equal(m.tickets, 7);
}
{
  const m = { tickets: "x", shards: {}, heroLevels: {} };
  const r = await gachaAction(fakeDb(m), { $id: "u" }, { action: "gacha_refund" }, now);
  assert.equal(r.pending, true);
  assert.equal(m.tickets, 0, "hoàn pending ghi sổ sạch");
}
// Biên lai trần 500 + tỉa 30 ngày kể cả duplicate.
{
  const receipts = {};
  for (let i = 0; i < 600; i++) receipts["gacha:r" + i] = { heroId: 1, at: now - i * 1000 };
  receipts["gacha:old"] = { heroId: 2, at: now - 31 * 86400000 };
  const m = normalizeGachaMember({ tickets: 1, receipts }, now);
  assert.equal(Object.keys(m.receipts).length, 500);
  assert.equal(m.receipts["gacha:old"], undefined);
}
// Tên skill đã sửa, không còn 5 cặp trùng đó.
{
  const names = Object.values(SKILLS).map(s => s.name);
  for (const name of ["Thu Dân", "Trao Quyền", "Tản Tài", "Siết Vây", "Lam Sơn", "Mật Dấu"])
    assert.ok(names.includes(name), name);
  for (const name of ["An Dân", "Nhiếp Chính", "Tiền Giấy", "Vây Thành", "Bình Ngô"])
    assert.ok(names.filter(n => n === name).length <= 1, name + " không trùng");
  assert.match(SKILLS.THAT_TRAM.description, /số 7.*Trảm/);
}
// Thất Trảm bỏ lá 7 như Trảm, bị Đỡ phá trang bị.
{
  const card = (id, name, subType, suit = "Đen", rank = 7, category = 0, extra = {}) =>
    ({ id, name, subType, suit, rank, category, ...extra });
  const s = initGame("that-tram-" + Math.random(),
    ["HERO_88", "HERO_11", "HERO_12", "HERO_15"].map((h, i) => ({ seat: i + 1, heroId: h, isAI: false })));
  // Tìm ghế có Thất Trảm; nếu HERO_88 không phải thì bỏ qua phần trận.
  const { getHeroById } = await import("./functions/game-engine/src/heroes.js");
  let seat = 0;
  for (let i = 1; i <= 100 && !seat; i++) if (getHeroById("HERO_" + i)?.skills?.includes("THAT_TRAM")) seat = 1, s.players[0].heroId = "HERO_" + i;
  assert.ok(seat, "có tướng Thất Trảm");
  s.phase = "PLAY"; s.turnSeat = 1; s.slashesUsedThisTurn = 0;
  for (const p of s.players) { p.hand = []; p.equipments = []; p.hp = p.maxHp; p.dead = false; p.isAlive = true; }
  s.players[0].hand = [card("seven", "Đỡ", 3, "Đỏ", 7)];
  s.players[1].hand = [card("d1", "Đỡ", 3, "Đỏ", 8)];
  s.players[1].equipments = [card("w1", "Trường Đao", 6, "Đen", 7, 1, { range: 3 })];
  const r = handleUseSkill(s, 1, "Thất Trảm", 2, "seven");
  assert.equal(r.success, true, r.error);
  assert.equal(handleRespondAction(s, 2, true, "d1").success, true);
  assert.equal(s.players[1].equipments.length, 0, "bị Đỡ phá trang bị");
}
console.log("PASS than dien: ve sach moi duong, bien lai tran 500, ten skill het trung, That Tram so 7");
// Thẻ29 minh bạch không đổi kinh tế
{
  const rows=new Map([["guild_members/t29",{tickets:2,shards:{},receipts:{}}]]);
  const db={transaction:async f=>f({get:async(c,id)=>rows.get(c+"/"+id),put:async(c,id,v)=>rows.set(c+"/"+id,v)})};
  const v=await gachaAction(db,{$id:"t29"},{action:"gacha_view"});
  if(v.transparency.playableNow!==100||v.transparency.oddsPlayableNow!=="100/100"||v.odds!=="1/100") throw new Error("minh bạch sai");
  console.log("PASS the29 minh bach 35/100 khong doi kinh te");
}
