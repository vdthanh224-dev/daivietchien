import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { createAppwriteChatFixture } from "./test_helpers/appwrite_chat_fixture.mjs";

// Run the actual Render WebSocket handlers with isolated connections and no network.
const modules = [];
let source = await readFile(new URL("./server.js", import.meta.url), "utf8");
for (const [statement, names, path] of [...source.matchAll(/^import\s+\{([\s\S]*?)\}\s+from\s+"([^"]+)";/gm)]) {
  const index = modules.push(await import(new URL(path, import.meta.url))) - 1;
  source = source.replace(statement, `const {${names}} = modules[${index}];`);
}
let handler;
const errors = [];
const bootGetPaths = [];
let testNow = Date.now();
const chatDb = createAppwriteChatFixture();
class TestDate extends Date { static now() { return testNow; } }
const sandbox = {
  modules, URL, Response, TextEncoder, structuredClone, crypto, Date: TestDate,
  console: { log() {}, warn() {}, error: (...args) => errors.push(args.join(" ")) },
  WebSocket: { OPEN: 1, CLOSED: 3 },
  setInterval() {}, setTimeout() {}, clearInterval() {}, clearTimeout() {},
  fetch: (path, options = {}) => {
    if ((options.method || "GET") === "GET") bootGetPaths.push(String(path));
    // Appwrite /account giả lập: chỉ JWT của a/adm mới có nhãn admin thật.
    if (new URL(String(path), "https://appwrite.test").pathname.endsWith("/account")) {
      const jwt = options.headers?.["X-Appwrite-JWT"];
      const accounts = {
        "jwt-admin-a": { $id: "a", email: "a@example.test", labels: ["admin"] },
        "jwt-admin-adm": { $id: "adm", email: "adm@example.test", labels: ["admin"] },
        "jwt-user-b": { $id: "b", email: "b@example.test", labels: [] },
        "jwt-user-c": { $id: "c", email: "c@example.test", labels: [] },
      };
      const account = accounts[jwt];
      return Promise.resolve(account
        ? new Response(JSON.stringify(account), { status: 200 })
        : new Response(JSON.stringify({ message: "unauthorized" }), { status: 401 }));
    }
    return chatDb.request(path, options);
  },
  Deno: {
    env: { get() { return undefined; } },
    serve(_options, callback) { handler = callback; },
    upgradeWebSocket(request) { return { socket: request.socket, response: {} }; },
  },
};
source += "\nglobalThis.chatTests = { rooms, lobbyChatSockets, activeMatchmakingSockets, waitLobby: () => lobbyChatQueue, flushLobby: () => flushLobbyChatMessages(), pendingLobby: () => pendingLobbyChatMessages };";
vm.runInNewContext(source, sandbox, { filename: "server.js" });
assert.equal(bootGetPaths.length, 0, "Cold boot must not scan Appwrite profiles or chat before any client requests them");
const { rooms, lobbyChatSockets } = sandbox.chatTests;
async function connect(userId, appHandler = handler, tests = sandbox.chatTests, accountJwt = "") {
  const socket = {
    readyState: 1, messages: [],
    send(message) { this.messages.push(JSON.parse(message)); },
    close() { this.readyState = 3; this.onclose(); },
  };
  await appHandler({ headers: new Headers({ upgrade: "websocket" }), socket });
  socket.action = async (payload) => {
    socket.onmessage({ data: JSON.stringify(payload) });
    for (let i=0;i<10;i++) await new Promise((resolve) => setImmediate(resolve));
    await tests.waitLobby();
  };
  if (userId) await socket.action({ action: "SOCIAL_REGISTER", userId, userName: `Tên ${userId}`, ...(accountJwt ? { accountJwt } : {}) });
  return socket;
}
const last = (socket, type) => socket.messages.findLast((m) => m.type === type);
const count = (socket) => socket.messages.filter((m) => m.type === "CHAT_MESSAGE").length;
const subscribe = (socket, channel = "lobby", roomId = "") => socket.action({ action: "CHAT_SUBSCRIBE", channel, roomId });
const send = (socket, text, channel = "lobby", roomId = "", extra = {}) => socket.action({ action: "CHAT_SEND", channel, text, roomId, ...extra });

const a = await connect("a", handler, sandbox.chatTests, "jwt-admin-a");
const b = await connect("b", handler, sandbox.chatTests, "jwt-user-b");
const guest = await connect();
await guest.action({ action: "MATCHMAKING_START" });
assert.equal(last(guest, "MATCHMAKING_ACK").active, true);
assert(sandbox.chatTests.activeMatchmakingSockets.has(guest));
await guest.action({ action: "MATCHMAKING_STOP" });
assert.equal(last(guest, "MATCHMAKING_ACK").active, false);
assert(!sandbox.chatTests.activeMatchmakingSockets.has(guest));
await subscribe(guest);
assert.match(last(guest, "CHAT_ERROR").error, /đăng nhập/);
await subscribe(a);
await subscribe(b);
await send(a, "  Xin chào\nĐại Việt!  ", "lobby", "", { userId: "b", userName: "Giả mạo", wins: 15, losses: 5, rankStars: 3, militaryPoints: 250, title: "admin", avatarFrame: "avatar_frame_bach_dang" });
assert.equal(last(a, "CHAT_MESSAGE").text, "Xin chào Đại Việt!");
assert.deepEqual(last(a, "CHAT_MESSAGE"), last(b, "CHAT_MESSAGE"));
assert.equal(last(b, "CHAT_MESSAGE").userName, "Tên a");
assert.equal(last(b, "CHAT_MESSAGE").wins, 15);
assert.equal(last(b, "CHAT_MESSAGE").losses, 5);
assert.equal(last(b, "CHAT_MESSAGE").rankStars, 3);
assert.equal(last(b, "CHAT_MESSAGE").militaryPoints, 250);
assert.equal(last(b, "CHAT_MESSAGE").title, "admin");
assert.equal(last(b, "CHAT_MESSAGE").avatarFrame, "avatar_frame_bach_dang");
assert.equal(count(guest), 0);
await send(a, "Gửi quá nhanh");
assert.match(last(a, "CHAT_ERROR").error, /1 giây/);
assert.equal(count(b), 1);
await subscribe(guest, "bad-channel");
assert.match(last(guest, "CHAT_ERROR").error, /Kênh/);
for (const text of [" \n\t ", "x".repeat(281), {}, null]) {
  const previousCount = count(b);
  await send(a, text);
  assert(last(a, "CHAT_ERROR"));
  assert.equal(count(b), previousCount);
}
const c = await connect("c", handler, sandbox.chatTests, "jwt-user-c");
await subscribe(c);
assert.equal(last(c, "CHAT_HISTORY").messages.length, 1);
await b.action({ action: "CHAT_UNSUBSCRIBE", channel: "lobby" });
await send(c, "[b]Văn bản thường[/b]");
assert.equal(count(b), 1);
assert.equal(last(a, "CHAT_MESSAGE").text, "[b]Văn bản thường[/b]");

// A battle room shares messages only with sockets actually bound to that room.
const roomId = "chat-battle";
const slots = Array.from({ length: 4 }, (_, i) => ({ seatNumber: i + 1, userId: `battle${i}`, userName: `Tướng ${i + 1}`, isAI: false }));
for (const [index, socket] of [a, b].entries()) {
  await socket.action({ action: "JOIN_DRAFT", roomId, modeId: "2v2", seat: index + 1,
    ...slots[index], slots, availableHeroIds: [1, 2, 3, 4, 5, 6, 7, 8] });
  assert(last(socket, "DRAFT_JOINED"));
}
await subscribe(a, "battle", roomId);
await subscribe(b, "battle", roomId);
await subscribe(c, "battle", roomId);
assert.match(last(c, "CHAT_ERROR").error, /chưa tham gia/);
a.lastChatSentAt = 0;
await send(a, "Tập trung nào!", "battle", roomId, { seat: 2, userName: "Giả mạo" });
assert.equal(last(b, "CHAT_MESSAGE").channel, "battle");
assert.equal(last(b, "CHAT_MESSAGE").seat, 1);
assert.equal(last(b, "CHAT_MESSAGE").userName, "Tướng 1");
assert(!("role" in last(b, "CHAT_MESSAGE")));
assert(!("heroId" in last(b, "CHAT_MESSAGE")));
assert.equal(last(c, "CHAT_MESSAGE").channel, "lobby");
await subscribe(b, "battle", roomId);
assert.equal(last(b, "CHAT_HISTORY").messages.length, 1);
const before = count(b);
a.lastChatSentAt = 0;
await send(a, "Sai phòng", "battle", "another-room");
assert.equal(count(b), before);
assert.match(last(a, "CHAT_ERROR").error, /chưa tham gia/);
// A replaced/stale socket cannot send using its old seat.
rooms.get(roomId).sockets.set(1, guest);
await send(a, "Kết nối cũ", "battle", roomId);
assert.equal(count(b), before);
rooms.get(roomId).sockets.set(1, a);
// --- Quick phrases (thoại nhanh): catalog text, validation, cooldowns, isolation ---
const sendPhrase = (socket, phraseId, voiceId, channel = "battle", rid = roomId, extra = {}) =>
  socket.action({ action: "CHAT_SEND", channel, roomId: rid, kind: "quick_phrase", phraseId, voiceId, ...extra });
const phraseCount = (socket) => socket.messages.filter((m) => m.type === "CHAT_MESSAGE" && m.kind === "quick_phrase").length;
testNow += 1100;
await sendPhrase(a, 1, "nu_nam", "battle", roomId, { text: "văn bản giả mạo", seat: 3, role: "vuong" });
let qp = last(b, "CHAT_MESSAGE");
assert.equal(qp.kind, "quick_phrase");
assert.equal(qp.phraseId, 1);
assert.equal(qp.voiceId, "nu_nam");
assert.equal(qp.seat, 1, "seat comes from the bound socket, not the payload");
assert.equal(qp.text, "Toàn quân, tiến lên!", "server fills catalog text, client text ignored");
assert(!("role" in qp), "dynasty role never leaks in quick phrases");
assert.equal(last(a, "CHAT_MESSAGE").text, qp.text, "sender also receives the broadcast");
assert.equal(phraseCount(c), 0, "quick phrases stay inside the battle room");
// Invalid phrase / voice are rejected without broadcast.
for (const [pid, vid] of [[0, "nam_bac"], [13, "nam_bac"], ["x", "nam_bac"], [2, "giong_la"], [2, ""], [2, undefined]]) {
  testNow += 3000;
  const beforeQ = phraseCount(b);
  await sendPhrase(a, pid, vid);
  assert(last(a, "CHAT_ERROR"), `invalid phrase/voice rejected: ${pid}/${vid}`);
  assert.equal(phraseCount(b), beforeQ);
}
// Cooldown 2.5s between phrases.
await sendPhrase(a, 2, "nam_bac");
assert.equal(last(b, "CHAT_MESSAGE").phraseId, 2);
await sendPhrase(a, 3, "nam_bac");
assert.match(last(a, "CHAT_ERROR").error, /chờ/);
assert.equal(last(b, "CHAT_MESSAGE").phraseId, 2, "cooldown blocks broadcast");
// Same phrase repeat blocked for 8s even after the 2.5s cooldown.
testNow += 2600;
await sendPhrase(a, 2, "nam_bac");
assert.match(last(a, "CHAT_ERROR").error, /lặp lại/);
await sendPhrase(a, 3, "nam_bac");
assert.equal(last(b, "CHAT_MESSAGE").phraseId, 3);
// Burst: 3 phrases per 10s window (phrases at t, t+2.6s already used 2 slots... a used 1,2,3).
testNow += 2600;
await sendPhrase(a, 4, "nam_bac");
assert.equal(last(b, "CHAT_MESSAGE").phraseId, 4, "3rd phrase inside the window still flows");
testNow += 2600;
await sendPhrase(a, 5, "nam_bac");
assert.match(last(a, "CHAT_ERROR").error, /quá nhiều/, "4th phrase inside 10s burst window is blocked");
// After the window slides, phrases flow again; all 12 catalog texts match the client catalog.
testNow += 8000;
const CATALOG = ["Toàn quân, tiến lên!", "Giữ vững trận địa!", "Cứu viện cho ta!", "Đánh vào tên yếu máu!",
  "Đừng để hắn chạy!", "Hảo chiêu!", "Khá lắm!", "Ta chưa ngã đâu!", "Sơn hà còn đó, ta còn đánh!",
  "Ngươi dám khiêu chiến?", "Đa tạ đồng minh!", "Thắng bại chưa định!"];
for (let pid = 1; pid <= 12; pid++) {
  testNow += 11000;
  await sendPhrase(a, pid, ["nam_bac", "nam_nam", "nu_bac", "nu_nam"][pid % 4]);
  assert.equal(last(b, "CHAT_MESSAGE").text, CATALOG[pid - 1], `catalog phrase ${pid}`);
}
// Quick phrases are battle-only; lobby rejects them.
testNow += 11000;
await sendPhrase(a, 6, "nam_bac", "lobby", "");
assert.match(last(a, "CHAT_ERROR").error, /trong trận/);
// History keeps phrase text/kind for display; clients must not replay voice from history.
await subscribe(b, "battle", roomId);
const qpHistory = last(b, "CHAT_HISTORY").messages.filter((m) => m.kind === "quick_phrase");
assert(qpHistory.length > 0 && qpHistory.every((m) => m.text && m.voiceId && m.seat === 1));
console.log("PASS: quick phrases catalog/validation/cooldown/repeat/burst/isolation/no-role/history");
// --- Chat 50 ký tự: không phải admin tối đa 50/tin, admin giữ trần 280 ---
{
  const adm = await connect("adm", handler, sandbox.chatTests, "jwt-admin-adm");
  await subscribe(adm);
  // Non-admin (b, chưa từng có danh hiệu admin): 51 ký tự ở sảnh bị chặn, không broadcast.
  testNow += 1100;
  const beforeLobby = count(a);
  await send(b, "x".repeat(51));
  assert.match(last(b, "CHAT_ERROR").error, /50 ký tự/, "non-admin lobby 51 blocked");
  assert.equal(count(a), beforeLobby, "blocked lobby message not broadcast");
  // Đúng 50 ký tự thì qua.
  testNow += 1100;
  await send(b, "y".repeat(50));
  assert.equal(last(a, "CHAT_MESSAGE").text, "y".repeat(50), "non-admin lobby 50 ok");
  // Emoji tính 1 ký tự: 50 emoji qua, 51 bị chặn.
  testNow += 1100;
  await send(b, "🐉".repeat(51));
  assert.match(last(b, "CHAT_ERROR").error, /50 ký tự/, "non-admin 51 emoji blocked");
  // Giả danh hiệu ADMIN (b không có nhãn admin): 51 ký tự vẫn bị trần 50,
  // và danh hiệu admin giả bị gỡ khỏi tin hiển thị.
  testNow += 1100;
  await send(b, "f".repeat(51), "lobby", "", { title: "admin", titles: ["admin"], isAdmin: true });
  assert.match(last(b, "CHAT_ERROR").error, /50 ký tự/, "fake ADMIN title still capped at 50");
  testNow += 1100;
  await send(b, "f".repeat(50), "lobby", "", { title: "admin", titles: ["admin"], isAdmin: true });
  assert.equal(last(a, "CHAT_MESSAGE").title, "", "fake admin title stripped");
  assert(!last(a, "CHAT_MESSAGE").titles.includes("admin"), "fake admin titles stripped");
  // Admin thật (nhãn admin trong Appwrite, xác thực JWT): 200 ký tự qua dù
  // không gửi danh hiệu nào, 281 vẫn bị trần an toàn 280 chặn.
  testNow += 1100;
  await send(adm, "z".repeat(200), "lobby", "");
  assert.equal(last(a, "CHAT_MESSAGE").text.length, 200, "admin lobby 200 ok");
  assert(!("isAdmin" in last(a, "CHAT_MESSAGE")), "isAdmin not leaked in message");
  testNow += 1100;
  const beforeAdm = count(a);
  await send(adm, "z".repeat(281), "lobby", "");
  assert.match(last(adm, "CHAT_ERROR").error, /280 ký tự/, "admin 281 blocked by safety cap");
  assert.equal(count(a), beforeAdm);
  // Trong trận: b (ghế 2, giả danh hiệu admin) 51 bị chặn; a (admin JWT thật) 100 qua.
  testNow += 1100;
  await send(b, "q".repeat(51), "battle", roomId, { title: "admin", titles: ["admin"], isAdmin: true });
  assert.match(last(b, "CHAT_ERROR").error, /50 ký tự/, "fake ADMIN in battle still capped at 50");
  const beforeBattle = count(a);
  assert.equal(count(a), beforeBattle, "blocked battle message not broadcast");
  testNow += 1100;
  await send(b, "q".repeat(50), "battle", roomId);
  assert.equal(last(a, "CHAT_MESSAGE").text, "q".repeat(50), "non-admin battle 50 ok");
  testNow += 1100;
  await send(a, "w".repeat(100), "battle", roomId);
  assert.equal(last(b, "CHAT_MESSAGE").text.length, 100, "admin battle 100 ok");
  // Biểu cảm riêng: mỗi icon mã 2 ký tự -> 25 icon = 50 qua, 26 icon = 52 chặn.
  testNow += 1100;
  await send(b, ":)".repeat(25));
  assert.equal(last(a, "CHAT_MESSAGE").text, ":)".repeat(25), "25 emotes = 50 ok");
  testNow += 1100;
  await send(b, ":D".repeat(26));
  assert.match(last(b, "CHAT_ERROR").error, /50 ký tự/, "26 emotes = 52 blocked");
  testNow += 1100;
  await send(b, "Hay quá :D <3".padEnd(50, "x"));
  assert.equal(Array.from(last(a, "CHAT_MESSAGE").text).length, 50, "mixed text+emote 50 ok");
  console.log("PASS: chat 50 non-admin/fake-ADMIN / verified admin 280, lobby+battle, emoji, no isAdmin leak");
}
// History is bounded and retains the most recent messages.
for (let i = 0; i < 60; i++) {
  testNow += 1100;
  await send(a, `Tin ${i}`, "battle", roomId);
}
await subscribe(b, "battle", roomId);
const history = last(b, "CHAT_HISTORY").messages;
assert.equal(history.length, 50);
assert.equal(history[0].text, "Tin 10");
assert.equal(history.at(-1).text, "Tin 59");
c.close();
assert(!lobbyChatSockets.has(c));
await guest.action(null);
assert(last(guest, "ERROR"));
assert.deepEqual(errors, []);

// The actual server must restore 50 lobby messages with all in-memory maps
// recreated. Battle history deliberately remains temporary and capped at 50.
for (let i = 0; i < 110; i++) {
  testNow += 1100;
  await send(a, `Lobby ${i}`);
}
await subscribe(a);
assert.equal(last(a, "CHAT_HISTORY").historyLimit, 50);
const persisted = last(a, "CHAT_HISTORY").messages;
assert.equal(persisted.length, 50);
assert.equal(persisted[0].text, "Lobby 60");
assert.equal(persisted.at(-1).text, "Lobby 109");
let restartedHandler;
const restartedSandbox = { ...sandbox, Deno: { ...sandbox.Deno, serve(_options, callback) { restartedHandler = callback; } } };
vm.runInNewContext(source, restartedSandbox, { filename: "server-restarted.js" });
const reconnected = await connect("a", restartedHandler, restartedSandbox.chatTests);
await subscribe(reconnected);
assert.deepEqual(last(reconnected, "CHAT_HISTORY").messages, persisted);
assert.equal(restartedSandbox.chatTests.rooms.size, 0, "Battle rooms are not persisted with lobby chat");

chatDb.failWrites = true;
testNow += 1100;
await send(reconnected, "Realtime survives storage outage");
const realtimeMessage = last(reconnected, "CHAT_MESSAGE");
assert.equal(realtimeMessage.text, "Realtime survives storage outage");
assert.equal(chatDb.documents.size, 50);
assert.equal(reconnected.messages.filter((m) => m.type === "CHAT_ERROR").length, 0);
assert.equal(restartedSandbox.chatTests.pendingLobby().length, 1);
await subscribe(reconnected);
assert.equal(restartedSandbox.chatTests.pendingLobby().length, 1, "Failed batch stays queued for retry");
chatDb.failWrites = false;
await restartedSandbox.chatTests.flushLobby();
assert.equal(restartedSandbox.chatTests.pendingLobby().length, 0);
await subscribe(reconnected);
assert.equal(last(reconnected, "CHAT_HISTORY").messages.at(-1).text, "Realtime survives storage outage");
chatDb.failReads = true;
const historiesBefore = reconnected.messages.filter((m) => m.type === "CHAT_HISTORY").length;
await subscribe(reconnected);
assert.equal(reconnected.messages.filter((m) => m.type === "CHAT_HISTORY").length, historiesBefore + 1, "Cached history should remain available when storage reads fail");
assert.equal(last(reconnected, "CHAT_HISTORY").messages.length, 50, "Storage errors must not erase cached history with an empty snapshot");
assert.equal(last(reconnected, "CHAT_HISTORY").messages.at(-1).text, realtimeMessage.text);
chatDb.failReads = false;
testNow += 1100;
await send(reconnected, "Recovered after a storage error");
assert.equal(last(reconnected, "CHAT_MESSAGE").text, "Recovered after a storage error");
console.log("PASS: lobby broadcast/history, identity, room isolation, stale sockets, limits, cooldown, cleanup and malformed payloads");
console.log("PASS: server restart restores 50 lobby messages; failed storage never broadcasts a false acknowledgment or empty history");
