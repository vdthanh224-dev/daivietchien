// G04 lan15 tang-toc21: DD66 gate + DD78 the V1 + DD212 import/envelope.
// Import ESM truc tiep (ban CJS lan30 se vo o day — DD212).
import { ENABLED, SOCIAL_SURFACES, classify, socialGate, sanitizeEntry, sanitizeList,
  actorFromUid, filterSocialUids, npcFirstCardDecision, npcFirstCardAction } from "./npc_social_gate.js";
import { MERIT_TOTAL_MAX_SILVER, MERIT_REWARD_TIERS, meritBoardView } from "./war_merit_store.js";
// leaderboard_store envelope kiem bang grep/node --check (cay day du o dich), khong keo cay phu thuoc vao staging
let pass = 0, fail = 0;
const eq = (n, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++; console.log((ok ? "PASS " : "FAIL ") + n + " got=" + JSON.stringify(got)); };
const human = { actor_kind: "human", uid: "u_1", display_name: "NPC_bot_An" };
const npc = { actor_kind: "npc", uid: "npc_1", presence: "online", lastSeen: 1, can_chat: true };
const unknown = { uid: "u_2", isAI: false };
eq("DD66 co bat o ban noi that", ENABLED, true);
eq("22 be mat xa hoi", SOCIAL_SURFACES.size, 22);
eq("human ten giong NPC chat duoc", socialGate(human, "dm_chat", "send_chat").allow, true);
for (const s of SOCIAL_SURFACES) eq("NPC cam " + s, socialGate(npc, s).allow, false);
for (const s of SOCIAL_SURFACES) eq("unknown cam " + s, socialGate(unknown, s).allow, false);
eq("NPC ghe tran co nhan", socialGate(npc, "matchmaking_seat").allow, true);
eq("unknown bang cach ly", socialGate(unknown, "leaderboard").allow, false);
eq("be mat la fail-closed", socialGate(human, "be_mat_moi").allow, false);
eq("human uid bot_ mau thuan", classify({ actor_kind: "human", uid: "bot_9" }).kind, "unknown");
eq("co rac fail-closed", classify({ actor_kind: "human", uid: "u_3", isAI: "false" }).kind, "unknown");
eq("takeover khong presence", socialGate({ actor_kind: "human", uid: "u_4", takeover: true }, "presence_list").allow, false);
const san = sanitizeEntry(npc, "role_card");
eq("the vai NPC xoa truong xa hoi", ("presence" in san) || ("lastSeen" in san) || ("can_chat" in san), false);
eq("the vai NPC huy hieu", san.npc_label, "NPC");
eq("dem lai sau loc", sanitizeList([human, npc, unknown], "friend_list").count, 1);
// Wiring uid-list (ban be/tim kiem/moi): nguoi that giu, bot_/npc_ loai
eq("filterSocialUids", filterSocialUids(["u_1", "bot_9", "npc_2", "u_5"], "friend_list"), ["u_1", "u_5"]);
eq("actorFromUid npc", actorFromUid("npc_7").actor_kind, "npc");
// DD78 decision + action ben phia server (db gia lap mau guildDb)
eq("chua xem hien moi", npcFirstCardDecision({}, {}).variant, "new");
eq("nguoi cu ban Tu nay", npcFirstCardDecision({ account_created_before_npc_label: true }, {}).variant, "old");
eq("da xem khong hien", npcFirstCardDecision({ npc_first_card_seen: true }, {}).show, false);
eq("giua tran khong hien", npcFirstCardDecision({}, { in_battle: true }).show, false);
const store = new Map();
const db = { transaction: async (fn) => fn({
  get: async (c, id) => store.get(c + ":" + id) || null,
  put: async (c, id, v) => store.set(c + ":" + id, v) }) };
const acc = { $id: "u_100" };
let r = await npcFirstCardAction(db, acc, { action: "npc_first_card_view" });
eq("view lan dau show+chu", [r.show, r.title, r.body.includes("chỉ xếp người thật")], [true, "Tướng NPC giữ ghế trống", true]);
r = await npcFirstCardAction(db, acc, { action: "npc_first_card_mark_seen" });
eq("mark seen", r.ok, true);
r = await npcFirstCardAction(db, acc, { action: "npc_first_card_view" });
eq("view sau mark khong hien lai", [r.show, r.reason], [false, "already_seen_server_flag"]);
r = await npcFirstCardAction(db, { $id: "npc_1" }, { action: "npc_first_card_view" });
eq("NPC khong co the V1", r.ok, false);
// DD212: import DD54 envelope + dong bo DD97/DD117 theo DD206 (suat A 14.050)
eq("DD206 tong suat A", MERIT_TOTAL_MAX_SILVER, 14050);
eq("DD206 cong thang suat", MERIT_REWARD_TIERS.reduce((a, t) => a + t.silver * (t.den - t.tu + 1), 0), 14050);
const board = meritBoardView({ entries: {
  u_1: { name: "An", points: 500, actor_kind: "human" },
  npc_1: { name: "NPC", points: 9999, actor_kind: "npc" },
  u_2: { name: "Binh", points: 300 } } }); // thieu actor_kind -> loc fail-closed
eq("DD54 envelope human-only", [board.leaderboard_human_only, board.bot_ladder_enabled], [true, false]);
eq("bang chi nguoi that", [board.total_human, board.npc_filtered_count, board.entries[0].name], [1, 2, "An"]);
eq("human_rank lien tuc", board.entries.map((e) => e.human_rank), [1]);
console.log(`G04-LAN15 ${pass} PASS ${fail} FAIL`);
process.exit(fail ? 1 : 0);
