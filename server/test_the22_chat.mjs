// Thẻ #22 hệ 2: chat/danh hiệu giả. Chạy: node server/test_the22_chat.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isFakeAdminTitle, stripFakeAdminTitle, filterServerTitles } from "./chat_title_guard.js";
import { serverChatProfile } from "./lobby_chat_store.js";
const fakes = ["admin","ADMINISTRATOR","Admin","GM","G.M","gamemaster","MOD","moderator",
  "QUẢN TRỊ","quan tri vien","аdmin","ＡＤＭＩＮ","a​dmin","a d m i n","adm1n","xadmin","admin123","sysop"];
for (const f of fakes) assert.equal(isFakeAdminTitle(f), true, "giả: " + f);
for (const ok of ["Độc Chiến","legend_3","season_title","Hồng Bàng",""]) assert.equal(isFakeAdminTitle(ok), false, "thật: " + ok);
let r = stripFakeAdminTitle("ADMINISTRATOR", ["admin","legend_3","GM","Độc Chiến"], false);
assert.equal(r.title, ""); assert.deepEqual(r.titles, ["legend_3","Độc Chiến"]);
r = stripFakeAdminTitle("admin", ["admin"], true);
assert.equal(r.title, "admin", "admin thật giữ");
// Hết hạn Top 3 (30 ngày) bị lọc, còn hạn giữ.
const now = Date.now();
assert.deepEqual(filterServerTitles([{name:"Top1",expiresAt:now-1},{name:"Top2",expiresAt:now+86400000},"legend_1"], false, now), ["Top2","legend_1"]);
// Sổ server: member ownedTitles giả/hết hạn bị lọc.
const sp = serverChatProfile({ accountExp: 0, title: "GM", ownedTitles: ["admin", {name:"Top1",expiresAt:now-1}, "Độc Chiến"] });
assert.deepEqual(sp.titles, ["Độc Chiến"]);
// Nguồn: payload title client bị bỏ, custom room isAdmin tự khai bị bỏ.
const server = readFileSync(new URL("./server.js", import.meta.url), "utf8");
assert.ok(!server.includes("profile.title = String(payload.title)"), "lobby payload title bỏ");
assert.ok(!/battleTitles = stripFakeAdminTitle\(\s*payload\.title/.test(server), "battle payload title bỏ");
const cr = readFileSync(new URL("./custom_room_store.js", import.meta.url), "utf8");
assert.ok(!cr.includes("isAdmin: raw.isAdmin"), "custom room isAdmin tự khai bỏ");
console.log("PASS the22 chat: strip ADMINISTRATOR/GM/homoglyph/zero-width, danh hieu server/han, admin mot nguon");
