import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { CAMPAIGN_ENABLED, CAMPAIGN_DISABLED_CODE, campaignDisabledReply, isCampaignMode, isCampaignHttpAction, isCampaignWsAction } from "./campaign_gate.js";
import { MODE_IDS, ENABLED_MODE_IDS, DISABLED_MODE_IDS, getModeRules, isModeEnabled } from "./functions/game-engine/src/modeRegistry.js";
import { MM_MODES, createMatchmakingQueue } from "./matchmaking_queue_store.js";
import { MATCH_HISTORY_MODES, matchHistoryView } from "./match_history_store.js";
import { heroAvailabilityView } from "./hero_catalog.js";

let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log("PASS", m); };

ok(CAMPAIGN_ENABLED === false, "cờ Chiến Dịch tắt");
ok(campaignDisabledReply().code === CAMPAIGN_DISABLED_CODE && campaignDisabledReply().campaignEnabled === false, "contract lỗi campaign_disabled");
ok(isCampaignMode("campaign_1v1") && !isCampaignMode("2v2"), "nhận diện mode campaign");
ok(isCampaignHttpAction("campaign_view") && isCampaignHttpAction("campaign_begin") && !isCampaignHttpAction("estate_view"), "chặn mọi campaign_* HTTP");
ok(isCampaignWsAction("CAMPAIGN_SUBSCRIBE") && isCampaignWsAction("CAMPAIGN_ACTION") && !isCampaignWsAction("CAMPAIGN_UNSUBSCRIBE"), "chặn subscribe/action, unsubscribe dọn dẹp được");

// Catalog/mode ẩn nhưng luật + code giữ để khôi phục
ok(!ENABLED_MODE_IDS.includes("campaign_1v1") && DISABLED_MODE_IDS.includes("campaign_1v1"), "campaign ẩn khỏi danh mục mode đang mở");
ok(MODE_IDS.includes("campaign_1v1") && !!getModeRules("campaign_1v1"), "luật campaign_1v1 giữ nguyên để gắn lại sau");
ok(!isModeEnabled("campaign_1v1") && isModeEnabled("2v2"), "isModeEnabled đúng");
ok(!MM_MODES.has("campaign_1v1"), "không xếp trận campaign được");
ok(!MATCH_HISTORY_MODES.includes("campaign_1v1"), "lịch sử trận ẩn campaign khỏi catalog");
for (const f of ["campaign_store.js", "campaign_runtime.js", "campaign_rules.js", "campaign_renown.js"])
  ok(!existsSync(new URL("./" + f, import.meta.url)), `đã tách khỏi game ${f} (kho riêng)`);

// Hàng chờ từ chối enqueue campaign ngay ở store
const q = createMatchmakingQueue({});
const r = q.action({ $id: "u1" }, { action: "mm_enqueue", room: { roomId: "room123", modeId: "campaign_1v1", hostUserId: "u1", slots: [{ userId: "u1" }, { userId: "empty" }] } }, { name: "A", rank: 0 });
ok(r?.error, "mm_enqueue campaign bị từ chối");

// Dữ liệu lịch sử campaign cũ không mất, chỉ ẩn khỏi modes/summary
const view = matchHistoryView({ matchHistory: { campaign_1v1: [{ id: "m1:1", at: 1, mode: "campaign_1v1", result: "win" }] } });
ok(!view.modes.includes("campaign_1v1") && !view.summary.campaign_1v1, "view lịch sử không hiện campaign");
ok(Array.isArray(view.unknownBuckets.campaign_1v1) && view.unknownBuckets.campaign_1v1.length === 1, "dữ liệu campaign cũ giữ nguyên unknownBuckets");

// Catalog tướng không còn nhắc Chiến Dịch
ok(!JSON.stringify(heroAvailabilityView()).includes("Chiến Dịch"), "catalog tướng không nhắc Chiến Dịch");

// Server: runtime không khởi tạo, mọi cửa đều qua cổng
const srv = readFileSync(new URL("./server.js", import.meta.url), "utf8");
ok(srv.includes("const campaignRuntime = null;") && !srv.includes("createCampaignRuntime(guildDb)"), "không khởi tạo campaign runtime/tick");
ok(srv.includes("isCampaignHttpAction(input.action)"), "HTTP campaign_* qua cổng");
ok(srv.includes("isCampaignWsAction(action)"), "WS CAMPAIGN_* qua cổng");
ok(srv.includes("isCampaignMode(modeId)"), "mode campaign_1v1 qua cổng WS/HTTP");
ok(srv.includes("campaignEnabled: CAMPAIGN_ENABLED"), "health/catalog báo campaignEnabled:false cho client ẩn cửa");
ok(!srv.includes("campaignTransport") && !srv.includes("campaignRules:"), "health không quảng bá Chiến Dịch");

console.log(`\n${n}/${n} PASS test_tach_chien_dich`);
