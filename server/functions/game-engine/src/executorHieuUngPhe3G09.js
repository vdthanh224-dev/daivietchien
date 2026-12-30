// G09 lan03 tang-toc24 (candidate kho, co mac dinh TAT, allowlist RONG,
// thi hanh THAT 0/200; thay ban lan14B tang-toc23): executor hieu ung
// phe3 Dong A tren nen ke hoach kho hop nhat so goc (40/50 sach: mo 10
// khoa TAN_CONG thuan thang, 10 khoa CO_LO giu chan). Phan 2026-12-31:
// TAN_CONG giu SO GOC text khong nhan 2,5, ke ca gay=Võ/Tram cong phan
// Võ (x2,5 chi Vo khi Tram o engine); giam phang giu nguyen. Bat trong
// test: op tuc thi ro rang ap
// NGUYEN TU tren BAN SAO state (hoi mau kep maxHp, rut/bo la theo
// handCount, mat mau tu tra, binh linh tang); moi op con lai — gom ca
// gay/tram-cong sat thuong TAN_CONG, giam sat thuong, trang bi, deck,
// khoang cach, huy/doi Tram, dau so — chi ghi hieuUngCho cho engine tieu
// thu voi giaTri=so goc tu ke hoach hop nhat, KHONG tu tru mau dich.
// Nhanh dieu kien (dieuKien policy) can fact server cap boolean tuong
// minh theo dung chuoi dieuKien: thieu/sai kieu -> chan ca khoa, false ->
// bo nhanh co ghi boQua. Rieng nhanh luaChon (nhanh hoi/rut, doi-muc-tieu/
// huy-tram) suy xac dinh tu luaChon server da kiem o lop ke hoach.
// So chi tu plan.hieuUng[].dich (policy server); op khong tenSo ma text
// ghi "(1 la, nguyen van)"/bo 1 la mac dinh 1 theo bang tuong minh duoi,
// cam parse so tu chuoi. Khoa chan khong bao gio vao allowlist; co bat ma
// goi khoa chan -> CHAN (khong nhuong im lang). KHONG noi gameEngine/
// server, khong doi luat/can bang/kinh te, khong push/CT trong lan nay.
import {
  KHOA_HOP_NHAT_PHE3_G09, chanConLaiPhe3G09, tongKetHopNhatPhe3G09,
  configureHopNhatPhe3G09, keHoachHopNhatPhe3G09,
} from "./executorHopNhatPhe3G09.js";
import { findPhe3Policy } from "./handlerPhe3.js";
import { BANG_SONG_LON_PHE3_G09 } from "./executorPolicyPhe3SongLonG09.js";

const dongBangSau = (v) => {
  if (v && typeof v === "object" && !Object.isFrozen(v)) {
    for (const x of Object.values(v)) dongBangSau(x);
    Object.freeze(v);
  }
  return v;
};

// Op ap truc tiep tren ban sao. Moi op khac trong 30 khoa sach = ghi-cho.
export const OP_AP_BAN_SAO_PHE3_G09 = dongBangSau([
  "hoi-mau", "rut-la", "actor-rut-la", "ke-tram-rut-la",
  "bo-la", "bo-la-den", "mat-mau-tu-tra", "mat-mau-sau-khi-dung",
  "binh-linh-tang-nguoi",
]);
const OP_AP = new Set(OP_AP_BAN_SAO_PHE3_G09);
// Op sat thuong TAN_CONG trong 40 khoa sach: chi ghi-cho so goc, cam ap
// mau truc tiep (engine tinh giam Tri/gioi han roi moi tru).
export const OP_TAN_CONG_GHI_CHO_PHE3_G09 = dongBangSau([
  "gay-sat-thuong", "tram-cong-sat-thuong", "tram-cong-sat-thuong-luot-ke",
  "binh-linh-cong-sat-thuong", "ep-bo-la-hoac-mat-mau", "mat-mau-truc-tiep",
]);
const SAN_SANG = new Set(KHOA_HOP_NHAT_PHE3_G09);
const CHAN_SET = new Map(BANG_SONG_LON_PHE3_G09
  .filter((r) => chanConLaiPhe3G09(r).length)
  .map((r) => [r.key, chanConLaiPhe3G09(r)]));

export function tongKetHieuUngPhe3G09() {
  const tk = tongKetHopNhatPhe3G09();
  let opAp = 0; let opGhiCho = 0; let opDieuKien = 0; let opTanCong = 0;
  for (const k of KHOA_HOP_NHAT_PHE3_G09) {
    for (const h of findPhe3Policy(k).hieuUng) {
      if (OP_AP.has(h.op)) opAp++; else opGhiCho++;
      if (h.dieuKien) opDieuKien++;
      if (OP_TAN_CONG_GHI_CHO_PHE3_G09.includes(h.op)) opTanCong++;
    }
  }
  return {
    kyNangPhe3: tk.kyNangPhe3,
    sanSangKho: tk.sanSangKeHoachKho,
    chanFailClosed: tk.chanFailClosed,
    chanTheoMa: tk.chanTheoMa,
    khoaTanCongThuanDaMo: tk.khoaTanCongThuanDaMo,
    op: tk.op, so: tk.so, opApBanSao: opAp, opGhiCho,
    opDieuKien, opTanCongGhiCho: opTanCong, thiHanhThat: 0,
  };
}

// Tu kiem phan loai: moi op khoa sach hoac ap hoac ghi-cho, TAN_CONG
// khong nam trong tap ap, khoa chan khong giao khoa sach.
export function kiemHieuUngPhe3G09() {
  const loi = [];
  if (OP_TAN_CONG_GHI_CHO_PHE3_G09.some((op) => OP_AP.has(op))) {
    loi.push("TAN_CONG_TRONG_OP_AP");
  }
  for (const k of CHAN_SET.keys()) if (SAN_SANG.has(k)) loi.push(`GIAO:${k}`);
  const tk = tongKetHieuUngPhe3G09();
  if (tk.sanSangKho !== 40 || tk.chanFailClosed !== 10
    || tk.khoaTanCongThuanDaMo !== 10) loi.push("DEM_SACH_SO_GOC_LECH_40_10");
  for (const k of KHOA_HOP_NHAT_PHE3_G09) {
    const p = findPhe3Policy(k);
    if (!p) { loi.push(`THIEU_POLICY:${k}`); continue; }
    if (p.lo.length) loi.push(`SACH_CO_LO:${k}`);
    for (const h of p.hieuUng) {
      if (typeof h.op !== "string" || !h.op) loi.push(`OP_RAC:${k}`);
    }
    // Moi so TAN_CONG phai di qua op ghi-cho TAN_CONG (khong ap mau).
    for (const x of p.so) {
      if (x.loai !== "TAN_CONG") continue;
      const h = p.hieuUng.find((y) => y.tenSo === x.ten);
      if (!h || !OP_TAN_CONG_GHI_CHO_PHE3_G09.includes(h.op)) {
        loi.push(`TAN_CONG_KHONG_GHI_CHO:${k}:${x.ten}`);
      }
    }
  }
  return dongBangSau({ ok: loi.length === 0, loi });
}

let config = { enabled: false, allowlist: new Set() };
const laObjectSach = (v) => Boolean(v) && typeof v === "object"
  && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype
    || Object.getPrototypeOf(v) === null);
const idHopLe = (v) => (typeof v === "string" && v.length > 0)
  || (typeof v === "number" && Number.isFinite(v));
const khoaNguoi = (id) => `${typeof id}:${String(id)}`;

// Configure ca hai cong (lop hieu ung + lop ke hoach hop nhat) cung mot
// trang thai de khong lech co; enabled phai === true, khoa chan/la/sai
// kieu bi loc khoi allowlist.
export function configureHieuUngPhe3G09(input = {}) {
  const src = laObjectSach(input) ? input : {};
  const raw = Array.isArray(src.skills) ? src.skills
    : typeof src.skills === "string" ? src.skills.split(/[\s,;]+/) : [];
  const allowlist = new Set();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const key = item.trim().toUpperCase();
    if (key && SAN_SANG.has(key)) allowlist.add(key);
  }
  config = { enabled: src.enabled === true, allowlist };
  configureHopNhatPhe3G09({ enabled: config.enabled, skills: [...allowlist] });
  return hieuUngPhe3ConfigSummaryG09();
}
export function hieuUngPhe3ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

const TRUONG_INPUT = new Set(["skillId", "descriptor", "serverContext",
  "actor", "targets", "context", "options", "state", "facts"]);
const TRUONG_NGUOI = new Set(["id", "team", "alive", "hp", "maxHp",
  "handCount", "binhLinh", "baiTru"]);

// Thi hanh kho tren ban sao. Co tat/ngoai allowlist -> NHUONG_LEGACY,
// state tra nguyen tham chieu. Bat trong test + dat -> THI_HANH_KHO voi
// state ban sao dong bang; moi sai lech -> CHAN_FAIL_CLOSED nguyen tu.
export function thiHanhHieuUngPhe3G09(input = {}) {
  // Chi dong bang vo ngoai: state goc tra nguyen tham chieu, cam dong bang.
  const nhuong = () => Object.freeze({
    quyetDinh: "NHUONG_LEGACY", code: null,
    thiHanhThat: false, dotBienGoc: false,
    state: laObjectSach(input) ? (input.state ?? null) : null,
  });
  try {
    if (!laObjectSach(input) || typeof input.skillId !== "string") {
      return nhuong();
    }
    const key = input.skillId.trim().toUpperCase();
    if (!config.enabled) return nhuong();
    const chan = (code, extra = {}) => Object.freeze({
      quyetDinh: "CHAN_FAIL_CLOSED", code, handlerKey: key,
      thiHanhThat: false, dotBienGoc: false,
      state: input.state ?? null, ...extra,
    });
    if (CHAN_SET.has(key)) {
      return chan("KHOA_DANG_CHAN_FAIL_CLOSED", { chan: [...CHAN_SET.get(key)] });
    }
    if (!config.allowlist.has(key)) return nhuong();
    for (const k of Object.keys(input)) {
      if (!TRUONG_INPUT.has(k)) return chan("EXECUTOR_TRUONG_LA", { truong: k });
    }

    // Lop ke hoach hop nhat kiem toan bo actor/targets/context/options/
    // descriptor/prompt/phia/luaChon + thang DA_RO truoc moi dot bien.
    const plan = keHoachHopNhatPhe3G09({
      skillId: key, descriptor: input.descriptor,
      serverContext: input.serverContext, actor: input.actor,
      targets: input.targets, context: input.context,
      options: input.options,
    });
    if (plan.quyetDinh !== "KE_HOACH_KHO") {
      return chan(plan.code ?? "KE_HOACH_KHO_KHONG_DAT");
    }
    const policy = findPhe3Policy(key);

    // State chat: chi players + hieuUngCho; nguoi chi truong da khai.
    const state = input.state;
    if (!laObjectSach(state)) return chan("STATE_RAC");
    for (const k of Object.keys(state)) {
      if (k !== "players" && k !== "hieuUngCho") {
        return chan("STATE_TRUONG_LA", { truong: k });
      }
    }
    if (!Array.isArray(state.players) || state.players.length === 0) {
      return chan("STATE_RAC");
    }
    if (state.hieuUngCho !== undefined && !Array.isArray(state.hieuUngCho)) {
      return chan("STATE_RAC");
    }
    const theoId = new Map();
    for (const p of state.players) {
      if (!laObjectSach(p)) return chan("STATE_NGUOI_RAC");
      for (const k of Object.keys(p)) {
        if (!TRUONG_NGUOI.has(k)) return chan("STATE_TRUONG_LA", { truong: k });
      }
      if (!idHopLe(p.id) || !idHopLe(p.team)
          || typeof p.alive !== "boolean"
          || typeof p.hp !== "number" || !Number.isFinite(p.hp)
          || typeof p.maxHp !== "number" || !Number.isFinite(p.maxHp)
          || p.maxHp <= 0 || p.hp < 0 || p.hp > p.maxHp
          || !Number.isInteger(p.handCount) || p.handCount < 0
          || (p.binhLinh !== undefined
            && (!Number.isInteger(p.binhLinh) || p.binhLinh < 0))
          || (p.baiTru !== undefined
            && (!Number.isInteger(p.baiTru) || p.baiTru < 0))) {
        return chan("STATE_NGUOI_RAC");
      }
      const kk = khoaNguoi(p.id);
      if (theoId.has(kk)) return chan("STATE_TRUNG_NGUOI");
      theoId.set(kk, p);
    }
    // Actor/targets phai khop state (id+team cung kieu, so lieu khong lech).
    const khopNguoi = (snap) => {
      const p = theoId.get(khoaNguoi(snap.id));
      if (!p || typeof p.team !== typeof snap.team || p.team !== snap.team) {
        return null;
      }
      if (snap.alive !== undefined && snap.alive !== p.alive) return null;
      if (snap.hp !== undefined && snap.hp !== p.hp) return null;
      if (snap.maxHp !== undefined && snap.maxHp !== p.maxHp) return null;
      if (snap.handCount !== undefined && snap.handCount !== p.handCount) {
        return null;
      }
      return p;
    };
    if (!khopNguoi(input.actor)) return chan("STATE_LECH_ACTOR");
    for (const v of policy.vaiTro) {
      if (!khopNguoi(input.targets[v.role])) {
        return chan("STATE_LECH_MUC_TIEU", { role: v.role });
      }
    }

    // Facts dieu kien chat: chi khoa dieuKien cua chinh policy, boolean.
    const facts = input.facts ?? {};
    if (!laObjectSach(facts)) return chan("FACTS_RAC");
    for (const k of Object.keys(facts)) {
      if (k !== "dieuKien") return chan("FACTS_TRUONG_LA", { truong: k });
    }
    const factDk = facts.dieuKien ?? {};
    if (!laObjectSach(factDk)) return chan("FACTS_RAC");
    const dkChoPhep = new Set(policy.hieuUng.map((h) => h.dieuKien).filter(Boolean));
    for (const [k, v] of Object.entries(factDk)) {
      if (!dkChoPhep.has(k)) return chan("FACT_DIEU_KIEN_LA", { dieuKien: k });
      if (typeof v !== "boolean") return chan("FACT_DIEU_KIEN_RAC", { dieuKien: k });
    }
    const nhanh = input.options?.luaChon?.nhanh;
    const dieuKienDat = (dk) => {
      if (!dk) return true;
      if (dk.startsWith("nhánh ")) {
        return nhanh === dk.slice("nhánh ".length).split(" ")[0];
      }
      if (dk === "nếu chọn hồi máu") return nhanh === "hoi";
      if (!Object.hasOwn(factDk, dk)) return null; // thieu fact -> chan
      return factDk[dk];
    };

    // Ap nguyen tu tren ban sao sau; loi giua chung -> bo ban sao.
    const banSao = structuredClone(state);
    banSao.hieuUngCho = banSao.hieuUngCho ?? [];
    const nguoiBanSao = new Map(banSao.players.map((p) => [khoaNguoi(p.id), p]));
    const daAp = []; const ghiCho = []; const boQua = [];
    for (const h of plan.hieuUng) {
      const dat = dieuKienDat(h.dieuKien);
      if (dat === null) {
        return chan("THIEU_FACT_DIEU_KIEN", { dieuKien: h.dieuKien, op: h.op });
      }
      if (!dat) { boQua.push({ op: h.op, role: h.role, dieuKien: h.dieuKien }); continue; }
      const nguoi = nguoiBanSao.get(khoaNguoi(h.targetId));
      if (!nguoi) return chan("STATE_THIEU_NGUOI", { role: h.role });
      // dich null chi o op text "(1 la, nguyen van)"/bo 1 la: mac dinh 1.
      const giaTri = h.dich ?? 1;
      if (typeof giaTri !== "number" || !Number.isFinite(giaTri) || giaTri < 0) {
        return chan("SO_POLICY_RAC", { op: h.op });
      }
      if (!OP_AP.has(h.op)) {
        const muc = {
          loai: h.op, role: h.role, targetId: h.targetId,
          giaTri, dieuKien: h.dieuKien, nguon: key,
        };
        banSao.hieuUngCho.push(muc); ghiCho.push(muc); continue;
      }
      if (giaTri <= 0) return chan("SO_POLICY_RAC", { op: h.op });
      if (h.op === "hoi-mau") {
        nguoi.hp = Math.min(nguoi.maxHp, nguoi.hp + giaTri);
      } else if (h.op === "rut-la" || h.op === "actor-rut-la"
          || h.op === "ke-tram-rut-la") {
        if (!Number.isInteger(giaTri)) return chan("SO_POLICY_RAC", { op: h.op });
        nguoi.handCount += giaTri;
      } else if (h.op === "bo-la" || h.op === "bo-la-den") {
        if (!Number.isInteger(giaTri)) return chan("SO_POLICY_RAC", { op: h.op });
        if (nguoi.handCount < giaTri) {
          return chan("THIEU_LA_TAY_DE_BO", { role: h.role });
        }
        nguoi.handCount -= giaTri;
      } else if (h.op === "mat-mau-tu-tra" || h.op === "mat-mau-sau-khi-dung") {
        // Fail-closed: khong tu giet actor o lop kho khi mau khong du tra.
        if (nguoi.hp <= giaTri) return chan("MAU_KHONG_DU_DE_TRA", { role: h.role });
        nguoi.hp -= giaTri;
      } else if (h.op === "binh-linh-tang-nguoi") {
        if (!Number.isInteger(giaTri)) return chan("SO_POLICY_RAC", { op: h.op });
        nguoi.binhLinh = (nguoi.binhLinh ?? 0) + giaTri;
      }
      daAp.push({ op: h.op, role: h.role, targetId: h.targetId, giaTri });
    }
    const tenSoDaDung = new Set(policy.hieuUng.map((h) => h.tenSo));
    const soPhu = plan.so.filter((x) => !tenSoDaDung.has(x.ten))
      .map((x) => ({ ten: x.ten, loai: x.loai, giaTri: x.dich }));
    return dongBangSau({
      quyetDinh: "THI_HANH_KHO", code: "DAT", handlerKey: key,
      thiHanhThat: false, thiHanhTrenBanSao: true, dotBienGoc: false,
      state: banSao, daAp, ghiCho, boQua, soPhu,
    });
  } catch {
    // Fail-closed: loi bat ngo khong nem ra engine, khong dot bien goc.
    return Object.freeze({
      quyetDinh: "CHAN_FAIL_CLOSED", code: "LOI_BAT_NGO_FAIL_CLOSED",
      thiHanhThat: false, dotBienGoc: false,
      state: laObjectSach(input) ? (input.state ?? null) : null,
    });
  }
}
