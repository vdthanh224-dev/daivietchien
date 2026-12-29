// Harness staging trận thật local (thẻ #38) — Thái Phủ chạy lại:
//   DENO_BIN=~/workspace/thai-phu-tu/loadtest/deno \
//   node server/staging_load_harness.mjs --rooms 5 --seconds 20 --poll-ms 1000
// Tự spawn server Deno local (BIND_HOST=127.0.0.1, DVC_STAGING_TEST=1),
// mint token staging_*, chạy mm_enqueue/find/join/poll/update STARTED,
// JOIN_DRAFT/PICK_HERO vào trận thật, đo action/TIMER/byte/writes (kho RAM).
// Không bắn production, không ghi Appwrite. In một dòng JSON kết quả.
// Lưu ý: mm_poll qua HTTP bị expeditionIpLimiter 300/phút/IP chặn —
// harness đếm riêng http429 để Thái Phủ thấy trần này khi load lớn.
import { spawn } from "node:child_process";
import { mintStagingToken } from "./staging_test.js";
import { gunzipSync } from "node:zlib";

const args = Object.fromEntries(process.argv.slice(2).join(" ").split("--").filter(Boolean)
  .map((s) => { const [k, v] = s.trim().split(/\s+/); return [k, v]; }));
const ROOMS = Math.max(1, Number(args.rooms) || 2);
const SECONDS = Math.max(3, Number(args.seconds) || 10);
const POLL_MS = Math.max(200, Number(args["poll-ms"]) || 1000);
// Dựng phòng song song có trần: 25 phòng tuần tự từng timeout 170s vì
// mỗi phòng chờ trọn pha load. Nay dựng theo --setup-concurrency rồi
// load mọi phòng cùng lúc trong --seconds.
const SETUP_CONCURRENCY = Math.max(1, Math.min(50, Number(args["setup-concurrency"]) || 10));
// mm_poll qua HTTP trần 300/phút/IP: tổng poll/giây mặc định 4 (240/phút)
// luân phiên phòng, không dồn 429 khi 25-50 phòng.
const POLL_RPS = Math.max(1, Math.min(20, Number(args["poll-rps"]) || 4));
const PORT = Number(args.port) || 18082;
const SECRET = "staging-load-secret-0123456789";
const BASE = `http://127.0.0.1:${PORT}`;

const lat = { mm: [], ws: [] };
const count = { mmOk: 0, mmErr: 0, http429: 0, draftJoined: 0, picks: 0, battles: 0,
  timer: 0, state: 0, gz: 0, wsErr: 0, bytesIn: 0, actions: 0, bytesByType: {}, countByType: {} };
const q = (arr, p) => arr.length ? Math.round([...arr].sort((a, b) => a - b)[Math.min(arr.length - 1, Math.floor(p * arr.length))]) : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function expedition(token, body) {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/expedition`, { method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  lat.mm.push(Date.now() - t0);
  if (res.status === 429) count.http429++;
  if (res.ok && !data.error) count.mmOk++; else count.mmErr++;
  return { status: res.status, data };
}

async function waitHealth(deadlineMs = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < deadlineMs) {
    try { const r = await fetch(`${BASE}/`); if (r.ok) return await r.json(); } catch {}
    await sleep(250);
  }
  throw new Error("server staging không lên health");
}

function connectWs() {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/`);
    const c = { ws, msgs: [], waiters: [] };
    ws.onmessage = (e) => {
      const raw = String(e.data); count.bytesIn += raw.length;
      let m; try { m = JSON.parse(raw); } catch { return; }
      count.bytesByType[m.type]=(count.bytesByType[m.type]||0)+raw.length; count.countByType[m.type]=(count.countByType[m.type]||0)+1;
      if (m.gz) { try { m = JSON.parse(gunzipSync(Buffer.from(m.gz, "base64")).toString()); } catch { return; } }
      if (m.type === "TIMER") count.timer++;
      if (m.type === "STATE_UPDATE") count.state++;
      if (m.type === "STATE_UPDATE_GZ") count.gz++;
      if (m.type === "ERROR") count.wsErr++;
      c.msgs.push(m);
      c.waiters = c.waiters.filter((w) => !w(m));
    };
    ws.onerror = () => count.wsErr++;
    ws.onopen = () => resolve(c);
    setTimeout(() => reject(new Error("ws open timeout")), 10000);
  });
}
const waitMsg = (c, pred, ms = 15000) => new Promise((resolve, reject) => {
  const hit = c.msgs.find(pred); if (hit) return resolve(hit);
  const timer = setTimeout(() => reject(new Error("waitMsg timeout")), ms);
  c.waiters.push((m) => { if (pred(m)) { clearTimeout(timer); resolve(m); return true; } return false; });
});

const server = spawn(process.env.DENO_BIN || "deno",
  ["run", "--allow-env", "--allow-net", "--allow-read", "main.ts"],
  { cwd: new URL(".", import.meta.url).pathname,
    env: { ...process.env, PORT: String(PORT), BIND_HOST: "127.0.0.1",
      DVC_STAGING_TEST: "1", DVC_STAGING_TEST_SECRET: SECRET,
      APPWRITE_CHAT_ENABLED: "false", APPWRITE_GUILD_KEY: "",
      RENDER: "", RENDER_GIT_COMMIT: "", RENDER_EXTERNAL_URL: "" },
    stdio: ["ignore", "pipe", "pipe"] });
let serverLog = "";
server.stdout.on("data", (d) => { serverLog += d; });
server.stderr.on("data", (d) => { serverLog += d; });

try {
  const health0 = await waitHealth();
  if (!health0.stagingTest) throw new Error("health không báo stagingTest");
  const clients = [];
  const t0 = Date.now();
  async function setupRoom(r) {
    const roomId = `staging_room_${r}_${Date.now() % 100000}`;
    const users = [1, 2, 3, 4].map((s) => `staging_r${r}u${s}`);
    const tokens = await Promise.all(users.map((u) => mintStagingToken(SECRET, u)));
    const slots = users.map((u, i) => ({ seatNumber: i + 1, userId: i === 0 ? u : "empty",
      userName: i === 0 ? u : "", isEmpty: i !== 0, isAI: false }));
    await expedition(tokens[0], { action: "mm_enqueue",
      room: { roomId, modeId: "2v2", hostUserId: users[0], status: "WAITING", slots } });
    for (let s = 1; s < 4; s++) {
      await expedition(tokens[s], { action: "mm_find", modeId: "2v2", requiredSlots: 1 });
      await expedition(tokens[s], { action: "mm_join", roomId, desiredSeat: s + 1,
        partyMembers: [{ userId: users[s], userName: users[s] }] });
    }
    for (let s = 0; s < 4; s++) await expedition(tokens[s], { action: "mm_poll", roomId });
    const started = await expedition(tokens[0], { action: "mm_update",
      room: { roomId, status: "STARTED" } });
    if (started.data?.room?.status !== "STARTED") throw new Error(`mm_update không STARTED: ${JSON.stringify(started.data)}`);
    const roomClients = [];
    for (let s = 0; s < 4; s++) {
      const c = await connectWs(); clients.push(c); roomClients.push(c);
      c.ws.send(JSON.stringify({ action: "CLIENT_CAPS", timer: true, gzipState: true, draftGzip: true }));
      c.ws.send(JSON.stringify({ action: "JOIN_DRAFT", roomId, modeId: "2v2", seat: s + 1,
        userId: users[s], userName: users[s], accountJwt: tokens[s],
        slots: users.map((u, i) => ({ seatNumber: i + 1, userId: u, userName: u, isAI: false })) }));
      await waitMsg(c, (m) => m.type === "DRAFT_JOINED");
      count.draftJoined++;
    }
    for (let s = 0; s < 4; s++) {
      const upd = await waitMsg(roomClients[s], (m) => m.type === "DRAFT_STATE_UPDATE"
        && m.slots?.[s]?.candidateHeroIds?.length > 0 && !m.slots[s].isLocked);
      roomClients[s].ws.send(JSON.stringify({ action: "PICK_HERO", roomId, seat: s + 1,
        heroId: upd.slots[s].candidateHeroIds[0] }));
      count.picks++;
      await sleep(60);
    }
    await waitMsg(roomClients[0], (m) => m.type === "DRAFT_COMPLETED" || m.type === "STATE_UPDATE" || m.type === "STATE_UPDATE_GZ");
    count.battles++;
    return { roomId, tokens, roomClients };
  }
  const roomsSetup = new Array(ROOMS);
  let nextRoom = 0;
  await Promise.all(Array.from({ length: Math.min(SETUP_CONCURRENCY, ROOMS) }, async () => {
    while (nextRoom < ROOMS) { const r = nextRoom++; roomsSetup[r] = await setupRoom(r); }
  }));
  const setupMs = Date.now() - t0;
  const healthSetup = await (await fetch(`${BASE}/`)).json();
  // Load mọi phòng cùng lúc: GET_STATE mỗi ghế theo POLL_MS, mm_poll
  // luân phiên trần POLL_RPS để không tự gây 429 localhost.
  const end = Date.now() + SECONDS * 1000;
  let pollCursor = 0;
  const pollTimer = setInterval(() => {
    for (let i = 0; i < POLL_RPS; i++) {
      const room = roomsSetup[pollCursor++ % ROOMS];
      expedition(room.tokens[0], { action: "mm_poll", roomId: room.roomId }).catch(() => {});
    }
  }, 1000);
  while (Date.now() < end) {
    for (const room of roomsSetup) for (let s = 0; s < 4; s++) {
      room.roomClients[s].ws.send(JSON.stringify({ action: "GET_STATE", roomId: room.roomId, seat: s + 1 }));
      count.actions++;
    }
    await sleep(POLL_MS);
  }
  clearInterval(pollTimer);
  await sleep(300);
  const health1 = await (await fetch(`${BASE}/`)).json();
  for (const c of clients) try { c.ws.close(); } catch {}
  console.log(JSON.stringify({ rooms: ROOMS, seconds: SECONDS, setupMs, setupConcurrency: SETUP_CONCURRENCY, pollRps: POLL_RPS, wallMs: Date.now() - t0, setupDbStats: healthSetup.stagingDbStats,
    ...count, mm_p50: q(lat.mm, .5), mm_p95: q(lat.mm, .95), mm_p99: q(lat.mm, .99),
    stagingDbStats: health1.stagingDbStats, activeRooms: health1.activeRooms }));
} catch (e) {
  console.error("HARNESS FAIL:", e.message);
  console.error(serverLog.slice(-3000));
  process.exitCode = 1;
} finally {
  server.kill("SIGTERM");
}
