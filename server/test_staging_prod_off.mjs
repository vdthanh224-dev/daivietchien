// Test thẻ #38 (cần DENO_BIN): production không có đường tắt staging.
// 1) Không DVC_STAGING_TEST: token staging_* bị chặn, health không staging.
// 2) DVC_STAGING_TEST=1 kèm dấu Render: server từ chối khởi động.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mintStagingToken } from "./staging_test.js";

const deno = process.env.DENO_BIN || "deno";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function boot(env, port) {
  const p = spawn(deno, ["run", "--allow-env", "--allow-net", "--allow-read", "main.ts"],
    { cwd: new URL(".", import.meta.url).pathname,
      env: { ...process.env, PORT: String(port), APPWRITE_CHAT_ENABLED: "false",
        APPWRITE_GUILD_KEY: "", RENDER: "", RENDER_GIT_COMMIT: "", RENDER_EXTERNAL_URL: "", ...env },
      stdio: ["ignore", "pipe", "pipe"] });
  let log = ""; p.stdout.on("data", (d) => { log += d; }); p.stderr.on("data", (d) => { log += d; });
  return { p, log: () => log };
}
async function waitHealth(port) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/`); if (r.ok) return r.json(); } catch {}
    await sleep(250);
  }
  throw new Error("health timeout");
}

const a = boot({ BIND_HOST: "127.0.0.1" }, 18083);
try {
  const h = await waitHealth(18083);
  assert.equal(h.stagingTest, undefined, "health production không có stagingTest");
  const tok = await mintStagingToken("staging-load-secret-0123456789", "staging_u1");
  const res = await fetch("http://127.0.0.1:18083/expedition", { method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
    body: JSON.stringify({ action: "mm_poll", roomId: "x" }) });
  assert.ok([401, 503].includes(res.status), `token staging bị chặn ở production, nhận ${res.status}`);
} finally { a.p.kill("SIGTERM"); }
await sleep(500);

const b = boot({ BIND_HOST: "127.0.0.1", DVC_STAGING_TEST: "1",
  DVC_STAGING_TEST_SECRET: "0123456789abcdef", RENDER: "true" }, 18084);
await sleep(4000);
try {
  assert.notEqual(b.p.exitCode, null, "staging kèm RENDER phải thoát");
  assert.ok(b.log().includes("Từ chối khởi động"), "log nêu lý do từ chối");
} finally { b.p.kill("SIGTERM"); }

console.log("test_staging_prod_off: PASS");
