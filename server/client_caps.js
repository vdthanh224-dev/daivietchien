// CLIENT_CAPS handshake + chính sách ép cập nhật MỀM (thẻ #28).
// Không bao giờ khóa/ngắt kết nối đột ngột vì phiên bản: server chỉ báo
// trạng thái trong ACK, client tự hiện nhắc cập nhật. Mặc định env trống
// = không yêu cầu gì (tương thích ngược client cũ không khai version).
const ver = v => { const n = Number(v); return Number.isSafeInteger(n) && n >= 0 ? n : null; };
export function clientCapsPolicy(payload = {}, env = {}) {
  const timer = payload.timer === true, gzipState = payload.gzipState === true, draftGzip = payload.draftGzip === true;
  // DD25/DD36 (lan07): client cu khong khai -> false -> duong cu nguyen ven.
  const delta = payload.delta === true, binary = payload.binary === true, staticCatalog = payload.staticCatalog === true;
  const clientVersion = ver(payload.clientVersion);
  const minVersion = ver(env.CLIENT_MIN_VERSION) ?? 0;
  const latestVersion = ver(env.CLIENT_LATEST_VERSION) ?? 0;
  const graceUntil = ver(env.CLIENT_UPDATE_GRACE_UNTIL) ?? 0; // epoch ms
  const now = ver(env.now) ?? Date.now();
  let status = "ok";
  if (clientVersion === null) status = minVersion > 0 ? "recommended" : "ok"; // client cũ: chỉ nhắc
  else if (minVersion > 0 && clientVersion < minVersion)
    status = graceUntil > now ? "recommended" : "required";
  else if (latestVersion > 0 && clientVersion < latestVersion) status = "recommended";
  return { type: "CLIENT_CAPS_ACK", timer, gzipState, draftGzip, delta, binary, staticCatalog, clientVersion,
    update: { status, minVersion, latestVersion, graceUntil: graceUntil || null,
      required: status === "required", message: status === "ok" ? ""
        : "Đã có bản cập nhật mới, hãy cập nhật khi tiện để chơi mượt hơn." } };
}
