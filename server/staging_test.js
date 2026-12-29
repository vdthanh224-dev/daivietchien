// Harness staging trận thật local (thẻ #38, phối Thái Phủ).
//
// AN TOÀN — đường tắt auth CHỈ tồn tại khi đủ mọi điều kiện:
//   1. DVC_STAGING_TEST=1 (rõ ràng, không suy từ NODE_ENV)
//   2. BIND_HOST là loopback (127.0.0.1 / localhost / ::1)
//   3. Không có dấu hiệu production: RENDER / RENDER_GIT_COMMIT /
//      RENDER_EXTERNAL_URL đều trống
//   4. DVC_STAGING_TEST_SECRET dài >= 16 ký tự (ký HMAC token test)
// Thiếu một điều kiện mà vẫn đặt DVC_STAGING_TEST=1 -> server TỪ CHỐI
// khởi động (fail-closed), không âm thầm chạy nửa vời.
// Khi staging bật: guildDb là kho RAM đếm writes, Appwrite production
// không bao giờ được gọi (server.js chặn fetch), token test không mang
// nhãn admin/email admin nên không leo quyền được.

const LOOPBACK = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

export function resolveStagingConfig(envGet) {
  const requested = envGet("DVC_STAGING_TEST") === "1";
  if (!requested) return { enabled: false, requested: false, errors: [] };
  const errors = [];
  const bindHost = String(envGet("BIND_HOST") || "");
  if (!LOOPBACK.has(bindHost)) errors.push(`BIND_HOST phải là loopback khi staging (nhận "${bindHost || "trống"}")`);
  for (const name of ["RENDER", "RENDER_GIT_COMMIT", "RENDER_EXTERNAL_URL"]) {
    if (envGet(name)) errors.push(`${name} đang đặt: dấu hiệu production, cấm staging`);
  }
  const secret = String(envGet("DVC_STAGING_TEST_SECRET") || "");
  if (secret.length < 16) errors.push("DVC_STAGING_TEST_SECRET phải dài >= 16 ký tự");
  return { enabled: errors.length === 0, requested: true, errors, secret, bindHost };
}

const b64url = (bytes) => Buffer.from(bytes).toString("base64url");
const b64urlJson = (obj) => b64url(new TextEncoder().encode(JSON.stringify(obj)));

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
}

// Token test dạng JWT HS256, sub bắt buộc tiền tố staging_ để không bao
// giờ trùng $id tài khoản Appwrite thật.
export async function mintStagingToken(secret, userId, ttlSec = 3600) {
  const sub = String(userId || "");
  if (!/^staging_[A-Za-z0-9_]{1,48}$/.test(sub)) throw new Error("userId test phải dạng staging_<tên>");
  const now = Math.floor(Date.now() / 1000);
  const head = b64urlJson({ alg: "HS256", typ: "JWT" });
  const body = b64urlJson({ sub, iat: now, exp: now + ttlSec, staging: true });
  const sig = b64url(await hmac(secret, `${head}.${body}`));
  return `${head}.${body}.${sig}`;
}

export async function verifyStagingToken(secret, jwt) {
  if (!secret || typeof jwt !== "string") return null;
  const parts = jwt.split(".");
  if (parts.length !== 3) return null;
  let payload;
  try {
    const head = JSON.parse(Buffer.from(parts[0], "base64url").toString());
    payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
    if (head?.alg !== "HS256" || payload?.staging !== true) return null;
  } catch { return null; }
  if (!/^staging_[A-Za-z0-9_]{1,48}$/.test(String(payload.sub || ""))) return null;
  if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) return null;
  const expected = await hmac(secret, `${parts[0]}.${parts[1]}`);
  const given = Buffer.from(parts[2], "base64url");
  if (given.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= given[i] ^ expected[i];
  if (diff !== 0) return null;
  return {
    $id: payload.sub,
    name: `Staging ${payload.sub.slice("staging_".length)}`,
    email: `${payload.sub}@staging.invalid`,
    emailVerification: true,
    labels: [],
    authIssuedAt: (payload.iat || 0) * 1000,
    staging: true,
  };
}

// Kho RAM thay Appwrite khi staging: cùng interface guildDb
// (get/put/remove/transaction/directory/listMembers/ranking),
// đếm reads/writes/bytes để Thái Phủ đo writes. Transaction có khóa
// tuần tự đơn giản + rollback bằng snapshot khi work ném lỗi.
export function createMemoryGuildDb() {
  const tables = new Map(); // collection -> Map(id -> value)
  const stats = { reads: 0, writes: 0, removes: 0, transactions: 0, writeBytes: 0, readBytes: 0, byCollection: {}, byId: {} };
  const bump=(kind,c,id)=>{const col=stats.byCollection[c]||={reads:0,writes:0};col[kind]++;const k=c+"/"+String(id).replace(/_[a-z0-9]$/,"_*");const row=stats.byId[k]||={reads:0,writes:0};row[kind]++;};
  const table = (c) => {
    if (!tables.has(c)) tables.set(c, new Map());
    return tables.get(c);
  };
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  let txChain = Promise.resolve();
  const api = {
    stats,
    get: async (c, id) => {
      stats.reads++; bump("reads",c,id);
      const v = table(c).get(String(id));
      if (v !== undefined) stats.readBytes += JSON.stringify(v).length;
      return v === undefined ? null : clone(v);
    },
    put: async (c, id, value) => {
      stats.writes++; bump("writes",c,id);
      stats.writeBytes += JSON.stringify(value).length;
      table(c).set(String(id), clone(value));
    },
    remove: async (c, id) => { stats.removes++; table(c).delete(String(id)); },
    transaction: (work) => {
      const run = async () => {
        stats.transactions++;
        const snapshot = new Map([...tables].map(([c, rows]) => [c, new Map(rows)]));
        try { return await work(api); }
        catch (e) { tables.clear(); for (const [c, rows] of snapshot) tables.set(c, rows); throw e; }
      };
      const out = txChain.then(run, run);
      txChain = out.catch(() => {});
      return out;
    },
    directory: async () => ({ guilds: [], nextCursor: "" }),
    listMembers: async () => [...table("guild_members")].map(([userId, member]) => ({ userId, member: clone(member) })),
    ranking: async () => [...table("guild_members")]
      .map(([, m]) => ({ name: m.displayName || m.name || "", points: m.bossPoints || 0 }))
      .filter((r) => r.points > 0).sort((a, b) => b.points - a.points).slice(0, 20),
  };
  return api;
}
