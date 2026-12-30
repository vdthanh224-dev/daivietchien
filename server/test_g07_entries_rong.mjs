// G07: va entries rong/rong rac claim Chien Cong, khong tran, suat A giu nguyen.
// Chay: node server/test_g07_entries_rong.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import * as patched from "./war_merit_store.js";

const NOW = Date.UTC(2026, 11, 30, 5, 0, 0); // 12:00 Asia/Bangkok
const PREV = patched.meritPrevWeekKey(NOW);
let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); console.log("PASS", name); pass++; };

function mockDb(member, boardPrev) {
  const store = new Map();
  store.set("guild_members:u1", member);
  if (boardPrev !== undefined) store.set("guilds:merit_board_" + PREV, boardPrev);
  return {
    store,
    async transaction(fn) {
      const tx = {
        async get(c, id) { return store.get(c + ":" + id); },
        async put(c, id, v) { store.set(c + ":" + id, v); },
      };
      return fn(tx);
    },
  };
}
const playedMember = () => ({ silver: 5000, receipts: {},
  merit: { week: PREV, points: 500, rank: 1 } });
const claim = (mod, db, user = { $id: "u1", name: "U1" }) =>
  mod.meritAction(db, user, { action: "merit_claim" }, NOW);
const healthy = () => ({ entries: {
  u1: { points: 500, wins: 3, actor_kind: "human", name: "U1" },
  u2: { points: 100, wins: 1, actor_kind: "human", name: "U2" },
  "bot_x": { points: 999999, actor_kind: "human", name: "Bot" },
}});

// Ban va: moi dang bang hong + dau vet choi -> unavailable, khong bien lai,
// kho lanh claim lai nhan du 1000, claim doi duplicate 0.
for (const [ten, board] of [
  ["entries={}", { entries: {} }], ["entries='rac'", { entries: "rac" }],
  ["entries=[]", { entries: [] }], ["entries=null", { entries: null }],
  ["chi NPC", { entries: { x: { points: 9, actor_kind: "npc" } } }],
  ["thieu uid", { entries: { u2: { points: 9, actor_kind: "human" } } }],
  ["bang mat", undefined], ["board rac", "rac"],
]) {
  const m = playedMember(); const db = mockDb(m, board);
  const r = await claim(patched, db);
  ok(`va ${ten} unavailable khong bien lai khong cong`,
    r.ok === false && r.code === "merit_board_unavailable"
    && m.silver === 5000 && !m.receipts["merit:" + PREV]);
  db.store.set("guilds:merit_board_" + PREV, healthy());
  const r2 = await claim(patched, db);
  ok(`  kho lanh claim lai du 1000 (${ten})`,
    r2.ok === true && r2.walletDelta.silver === 1000 && m.silver === 6000);
  const r3 = await claim(patched, db);
  ok(`  claim doi duplicate 0 (${ten})`, r3.duplicate === true && m.silver === 6000);
}

// Khong dau vet / dau vet 0 diem: 0 + bien lai, khong treo vinh vien.
for (const [ten, member] of [
  ["khong dau vet", { silver: 10, receipts: {}, merit: { week: patched.meritWeekKey(NOW), points: 0 } }],
  ["tuan truoc 0 diem", { silver: 10, receipts: {}, merit: { week: PREV, points: 0, rank: 0 } }],
]) {
  const db = mockDb(member, { entries: {} });
  const r = await claim(patched, db);
  ok(`${ten} bang rong -> 0+bien lai`,
    r.ok === true && r.walletDelta.silver === 0 && !!member.receipts["merit:" + PREV]);
}

// Dau vet rac + bang rong: fail-closed unavailable, khong chay suat.
{
  const m = { silver: 10, receipts: {}, merit: { week: PREV, points: "rac", rank: 0 } };
  const r = await claim(patched, mockDb(m, { entries: {} }));
  ok("meritPrev points rac -> unavailable khong bien lai",
    r.ok === false && !m.receipts["merit:" + PREV]);
}

// Entry cua minh co mat nhung unknown/diem rac: fail-closed 0+bien lai.
for (const [ten, entry] of [
  ["unknown", { points: 500, actor_kind: "unknown" }],
  ["thieu actor_kind", { points: 500 }],
  ["points NaN", { points: NaN, actor_kind: "human" }],
  ["points am", { points: -5, actor_kind: "human" }],
  ["is_npc", { points: 500, actor_kind: "human", is_npc: true }],
]) {
  const m = playedMember();
  const r = await claim(patched, mockDb(m, { entries: { u1: entry } }));
  ok(`entry minh ${ten} -> 0+bien lai fail-closed`,
    r.ok === true && r.walletDelta.silver === 0 && m.silver === 5000
    && !!m.receipts["merit:" + PREV]);
}

// Suat A: tong Top100 = 14050, hang 100 = 75, 101 = 0; NPC khong suat.
{
  let tong = 0; for (let i = 1; i <= 100; i++) tong += patched.meritReward(i).silver;
  ok("tong suat A Top100=14050", tong === 14050 && patched.MERIT_TOTAL_MAX_SILVER === 14050);
  ok("hang100=75 hang101=0", patched.meritReward(100).silver === 75
    && patched.meritReward(101).silver === 0);
  const m = playedMember();
  const r = await patched.meritAction(mockDb(m, healthy()),
    { $id: "bot_1", name: "Bot" }, { action: "merit_claim" }, NOW);
  ok("bot claim 0 khong hang", r.npc === true && r.walletDelta.silver === 0 && r.human_rank === null);
  const { ladder, npc_filtered_count } = patched.buildMeritLadder(healthy().entries);
  ok("ladder chi nguoi that, bot bi loc", ladder.length === 2
    && ladder[0].userId === "u1" && npc_filtered_count === 1);
}

// uid dac biet khong lot qua prototype.
{
  const m = { silver: 0, receipts: {}, merit: { week: PREV, points: 5, rank: 1 } };
  const db = mockDb(m, { entries: {} });
  db.store.set("guild_members:__proto__", m);
  const r = await patched.meritAction(db, { $id: "__proto__", name: "X" },
    { action: "merit_claim" }, NOW);
  ok("uid __proto__ entries={} -> unavailable", r.ok === false
    && r.code === "merit_board_unavailable");
}

// Cong grep an toan tren ban va: khong duong cat tran tien te moi.
{
  const src = readFileSync(new URL("./war_merit_store.js", import.meta.url), "utf8");
  ok("grep: co merit_board_unavailable + hasOwnProperty",
    src.includes("merit_board_unavailable") && src.includes("hasOwnProperty"));
  ok("grep: khong payable/tran cat Bac moi",
    !/payable|silverCap|capSilver|tranBac/i.test(src));
}


// Doi soat tien bac: tong walletDelta = chenh so du, claim doi khong cong them.
{
  const m = playedMember(); const truoc = m.silver;
  const db = mockDb(m, healthy());
  const r1 = await claim(patched, db);
  const r2 = await claim(patched, db);
  const tongDelta = r1.walletDelta.silver + (r2.walletDelta?.silver || 0);
  ok("doi soat mint = chenh so du, chong cong doi",
    tongDelta === m.silver - truoc && m.silver === 6000 && r2.duplicate === true);
  ok("khong tran: so du lon cong du suat, khong cat",
    await (async () => { const mm = { silver: 999999999, receipts: {},
      merit: { week: PREV, points: 500, rank: 1 } };
      const rr = await claim(patched, mockDb(mm, healthy()));
      return rr.walletDelta.silver === 1000 && mm.silver === 1000000999; })());
}

console.log(`KET LUAN: ${pass}/${pass} PASS`);
