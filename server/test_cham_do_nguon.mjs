// Làn15 G05 — test nối nguồn thật (view thật của từng store) + fuzz rác.
import { collectHomeSignals, CHAM_DO_NGUON_ENABLED, ENABLED_SYSTEMS } from "./cham-do-nguon.mjs";
import { assertNoEmptyDots } from "./cham-do-adapter.mjs";
let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : (fail++, console.log("FAIL", name)); };
const NOW = 1_800_000_000_000;
const by = (p) => Object.fromEntries(p.systems.map((s) => [s.systemId, s]));
const viewsFull = () => ({
  checkin: { ok: true, serverDay: "2027-01-15", checkedToday: false,
    pendingMilestones: [{ month: "2027-01", days: 7, claimable: true }, { month: "2026-12", days: 14, claimable: false }],
    questProgress: { play1: 1, win1: 0, play3: 3, win3: 2, checkin: 0 }, questClaimed: ["play3"] },
  season: { ok: true, season: { level: 3, claimedTiers: [1], prevSeason: null,
    progress: { weekly: { week: "2027-01-11", brawlWins: 3, brawlItems: { item1: true, item3: false, item5: false } } },
    prevWeekly: null, prevBrawlItems: null } },
  online: { online: { day: "2027-01-15", seconds: 1800, claimed: [5],
    rewards: [{ minutes: 5 }, { minutes: 15 }, { minutes: 30 }, { minutes: 60 }] } },
  event: { mail: [{ id: "m1", claimed: false }, { id: "m2", claimed: true }, { id: "", claimed: false }],
    mySeals: [{ kind: "khanh", claimableGold: 15, active: true, expiresAt: NOW + 86400000 },
              { kind: "vuong-ca-nhan", claimableGold: 0, active: true }] },
  newbie7: { ok: true, newbie7: { days: [{ day: 1, ready: true }, { day: 2, ready: false }] } },
  mastery: { ok: true, mastery: { heroes: { 5: { claimableTiers: [2, 3] }, 9: { claimableTiers: [] } }, shardBoxes: 1 } },
  chronicle: { ok: true, chronicle: { chapters: [{ chapter: 1, tiers: { bronze: { claimable: true }, silver: { claimable: false } } }] } },
  guild: { ok: true, role: "MEMBER", tasks: { list: [{ id: "t1", done: true, claimed: false }, { id: "t2", done: false, claimed: false }],
      claimedToday: 0, maxClaim: 3, weekly: { done: 20, target: 20, claimed: false } },
    guild: { applications: [{ uid: "u9", at: NOW - 1000 }] } },
  room: { waiting: [{ userId: "u2", roomCode: "ABC", isNpc: false, online: true, inMatch: false, delivered: true, waitingSince: NOW - 5000 },
                    { userId: "npc1", roomCode: "ABC", isNpc: true, online: true, inMatch: false, delivered: true, waitingSince: NOW - 5000 },
                    { userId: "me", roomCode: "ABC", isNpc: false, online: true, inMatch: false, delivered: true, waitingSince: NOW }] },
});
const base = { now: NOW, selfId: "me", role: "MEMBER", sync: { connected: true, lastSyncAt: NOW },
  badgeCounts: { ban_be: 2, chat: 0 } };

let p = collectHomeSignals({ ...base, views: viewsFull() });
let s = by(p);
ok("co tat mac dinh", CHAM_DO_NGUON_ENABLED === false && ENABLED_SYSTEMS.length === 0 &&
  p.enabled === false && p.enabledSystems.length === 0 && Object.values(p.paintGate).every((v) => v === false));
ok("lich diem danh+moc", s.lich.count === 2 && s.lich.dot);
ok("nhiem vu play1 con, play3 da nhan", s.nhiem_vu.count === 1 && s.nhiem_vu.itemIds[0].endsWith(":play1"));
ok("chieu thu tier2,3", s.chieu_thu_mua.count === 2);
ok("hop qua 15+30", s.hop_qua.count === 2);
ok("tuan chu de epoch tat = 0", s.tuan_chu_de.count === 0 && !p.degradedSources.includes("tuan_chu_de"));
ok("thu mail+newbie7", s.thu.count === 2);
ok("an tach thu", s.an.count === 1 && s.an.itemIds[0] === "seal:khanh");
ok("cong huan vang", s.cong_huan.count === 3 && s.cong_huan.color === "yellow");
ok("su ky vang", s.su_ky.count === 1 && s.su_ky.color === "yellow");
ok("quan doan member khong cham don", s.quan_doan.count === 2);
ok("T0 nguoi that thang", s.ban_be_phong.count === 1 && p.nextAction.tier === 0);
ok("badge ban_be", p.badges.find((b) => b.badgeId === "ban_be").count === 2);
ok("emptyDots=0", p.measure.emptyDots === 0 && assertNoEmptyDots(p).length === 0);
ok("khong degraded", p.degradedSources.length === 0);

p = collectHomeSignals({ ...base, role: "LEADER", epochActive: true, views: viewsFull() });
s = by(p);
ok("leader cham don quan doan", s.quan_doan.count === 3);
ok("epoch bat moc loan dau 3", s.tuan_chu_de.count === 1 && s.tuan_chu_de.itemIds[0] === "brawl:2027-01-11:3");

p = collectHomeSignals({ ...base, views: {} });
ok("thieu view degraded tat ca, 0 cham", p.systems.every((x) => !x.dot) && p.degradedSources.length >= 10 && p.measure.emptyDots === 0);

const v = viewsFull(); v.checkin.checkedToday = true; v.checkin.pendingMilestones = [];
v.event.mail = []; v.newbie7.newbie7.days = []; v.room.waiting = [];
p = collectHomeSignals({ ...base, views: v }); s = by(p);
ok("xong viec tat dung he", !s.lich.dot && !s.thu.dot && !s.ban_be_phong.dot && s.hop_qua.dot && p.nextAction.tier === 1);

// Fuzz: view rác ngẫu nhiên -> không crash, cấm rỗng, cờ sơn vẫn tắt.
let seed = 20261230; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const junk = () => [null, undefined, 0, "x", [], {}, { ok: true }, { ok: false },
  { ok: true, serverDay: "2027-01-15", checkedToday: rnd() < .5, pendingMilestones: [null, { claimable: true, month: "2027-01", days: 7 }],
    questProgress: { play1: Math.floor(rnd() * 3) }, questClaimed: [] },
  { online: { day: "2027-01-15", seconds: Math.floor(rnd() * 4000), claimed: [], rewards: [{ minutes: 15 }, null, { minutes: "x" }] } },
  { mail: [{ id: "m" + Math.floor(rnd() * 3), claimed: rnd() < .5 }], mySeals: [{ kind: "khanh", claimableGold: Math.floor(rnd() * 20), active: true }] },
  { waiting: [{ userId: "u" + Math.floor(rnd() * 3), isNpc: rnd() < .5, online: rnd() < .9, inMatch: rnd() < .2, delivered: rnd() < .9, waitingSince: NOW - 1000 }] },
][Math.floor(rnd() * 12)];
let bad = 0, dots = 0;
for (let c = 0; c < 50000; c++) {
  const views = { checkin: junk(), season: junk(), online: junk(), event: junk(), newbie7: junk(),
    mastery: junk(), chronicle: junk(), guild: junk(), room: junk() };
  const q = collectHomeSignals({ ...base, role: ["LEADER", "MEMBER", ""][c % 3],
    epochActive: rnd() < .5, views, badgeCounts: { ban_be: Math.floor(rnd() * 4) - 1, chat: 1.5 } });
  if (assertNoEmptyDots(q).length || q.measure.emptyDots !== 0) bad++;
  if (q.enabledSystems.length || Object.values(q.paintGate).some(Boolean)) bad++;
  if (q.nextAction?.tier === 1 && by(q).ban_be_phong.dot && !q.snoozed) bad++;
  if (q.quiet && q.systems.some((x) => x.dot)) bad++;
  dots += q.systems.filter((x) => x.dot).length;
}
ok("fuzz 50000 bad=0", bad === 0);
console.log(`TEST pass=${pass} fail=${fail} fuzzCases=50000 fuzzBad=${bad} dotsSeen=${dots} enabled=${CHAM_DO_NGUON_ENABLED}`);
process.exit(fail ? 1 : 0);
