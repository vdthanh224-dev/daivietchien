// Lan07/20 G10 DD25/DD36 — wiring server (staging, chua push/ghi dich).
// Nguyen tac: mac dinh TAT het -> trySendState tra false, broadcastRoom chay
// duong cu (gzip-base64/legacy) NGUYEN VEN tung byte. Chi khi env bat tung
// nac + client khai caps tuong ung moi gui delta/binary, dong bo (sync) de
// giu thu tu goi tren socket. Kill-switch tung nac thang enabled, doc env
// moi luot gui nen gat kill co hieu ngay luot ke (khong can restart de tat).
// Baseline delta RIENG tung socket (state da sanitize theo ghe), reset khi:
// khai lai caps, doi ghe/room, cau hinh nac doi, snapshot/GET_STATE, loi gui.
import { configFromEnv, active, dormant, encodeTurn } from './dd25-dd36-egress.mjs';

export function createEgressWiring({ envGet, meter } = {}) {
  const baselines = new WeakMap(); // ws -> {seat, roomId, sig, state}
  const readCfg = () => configFromEnv({
    DD25_DELTA_ENABLED: envGet?.('DD25_DELTA_ENABLED'),
    DD25_DELTA_KILL: envGet?.('DD25_DELTA_KILL'),
    DD36_BINARY_ENABLED: envGet?.('DD36_BINARY_ENABLED'),
    DD36_BINARY_KILL: envGet?.('DD36_BINARY_KILL'),
    DD36_STRIP_STATIC_ENABLED: envGet?.('DD36_STRIP_STATIC_ENABLED'),
    DD36_STRIP_STATIC_KILL: envGet?.('DD36_STRIP_STATIC_KILL'),
  });
  const capsOf = (ws) => ({ delta: !!ws?.capsDelta, binary: !!ws?.capsBinary,
                            staticCatalog: !!ws?.capsStaticCatalog });
  const sigOf = (cfg) => ['delta', 'binary', 'stripStatic']
    .map((l) => (active(cfg, l) ? '1' : '0')).join('');

  function reset(ws) { if (ws) { baselines.delete(ws); } }

  // Gui 1 luot state cho 1 socket. Tra true = da xu ly (khong chay duong cu).
  // sanitized = state DA sanitize rieng ghe; messageObj = goi goc cua
  // broadcastRoom (type/action/delta=lastDelta/version).
  function trySendState(ws, seat, roomId, sanitized, messageObj = {}) {
    if (!ws || ws.readyState !== 1 || !sanitized) return false;
    const cfg = readCfg();
    const caps = capsOf(ws);
    const eligible = (active(cfg, 'delta') && caps.delta)
      || (active(cfg, 'binary') && caps.binary); // strip mot minh khong du dieu kien
    if (!eligible) {
      // Vua bi kill het nac giua tran: gui 1 full DONG BO de khong de goi
      // gzip async (duong cu) chen truoc/sau delta da gui truoc do.
      if (ws._egressWasActive) {
        ws._egressWasActive = false; reset(ws);
        try {
          const out = JSON.stringify({ ...messageObj, state: sanitized });
          ws.send(out); meter?.(ws, 'STATE_UPDATE', out);
          return true;
        } catch { return true; } // loi gui: client resync qua TIMER/GET_STATE
      }
      return false; // dormant/khong caps: duong cu nguyen ven
    }
    const sig = sigOf(cfg);
    let base = baselines.get(ws);
    if (!base || base.seat !== seat || base.roomId !== roomId || base.sig !== sig) {
      base = null; // doi ghe/room/nac -> khong co baseline tin duoc -> full
    }
    const forceFull = messageObj.type === 'STATE_SNAPSHOT' || !base;
    const r = encodeTurn(forceFull ? null : base.state, sanitized, cfg, caps,
      { type: messageObj.type, action: messageObj.action, delta: messageObj.delta ?? null });
    // r.kind legacy* (chong phinh / nac con lai khong dung duoc): gui full
    // DONG BO tai day thay vi roi ve gzip async, de giu thu tu goi.
    try {
      if (r.kind.startsWith('binary')) ws.send(new Uint8Array(r.buf));
      else ws.send(r.buf.toString());
      meter?.(ws, r.kind.toUpperCase().replaceAll('-', '_'), r.buf);
    } catch { reset(ws); ws._egressWasActive = true; return true; }
    baselines.set(ws, { seat, roomId, sig, state: structuredClone(sanitized) });
    ws._egressWasActive = true;
    return true;
  }

  // GET_STATE = full resync: khi dang bat nac + co caps thi gui full dong bo
  // qua day (binary-full neu nac binary, khong thi text snapshot) va dat lai
  // baseline = snapshot; dormant/khong caps tra false (duong cu nguyen ven).
  function trySendSnapshot(ws, seat, roomId, sanitized) {
    return trySendState(ws, seat, roomId, sanitized,
      { type: 'STATE_SNAPSHOT', action: 'GET_STATE', delta: null });
  }

  return { trySendState, trySendSnapshot, reset,
           _baselineOf: (ws) => baselines.get(ws) || null };
}
