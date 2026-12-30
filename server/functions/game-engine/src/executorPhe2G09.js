// G09 lan12 staging — executor/policy SONG LON phe2 Thang Long (25 tuong x 2).
// Co mac dinh TAT + allowlist RONG -> NHUONG_LEGACY, khong dot bien.
// Song = 47/50 khoa plan DAT (policy_phe2 da chuan, hash nguyen ban CT0010-sau
// lan02 = lan01 staging). 3 khoa pham vi 'chua-chot' (Le Nhac Trieu / Chua
// Trinh Dau / Thai Tong Thinh) NAM NGOAI song: ke ca khi co bat + dua vao
// allowlist cung bi bo, goi truc tiep -> CHAN_FAIL_CLOSED cho phan, khong doan
// pham vi thay Be ha.
// Executor KHO (dry-run): chi tra ke hoach buoc + so DA THANG tu policy server,
// thiHanhHieuUng=false/dotBien=false cung. Chuoi hieuUng chua so GOC trong text
// (vd 'dich-mat-mau:30' trong khi TAN_CONG da thang 75) — engine song sau PHAI
// lay so tu keHoach.so[].dich, CAM parse so tu chuoi buoc.
// Input thua truong (so/context client tiem) -> fail-closed khi da bat+allowlist.
// facts/players/targets chi nhan khi serverContext===true (server tu dung).
import {
  REGISTRY_PHE2, findPolicyPhe2, planPhe2, kiemPolicyPhe2, summaryPhe2,
} from "./policy_phe2.js";

const dongBangSau = (v) => {
  if (v && typeof v === "object") { for (const k of Object.keys(v)) dongBangSau(v[k]); Object.freeze(v); }
  return v;
};
const chuaChot = (r) => r.vaiTro.some((v) => v.side === "chua-chot");

export const SONG_EXECUTOR_PHE2_G09 = dongBangSau(
  REGISTRY_PHE2.filter((r) => !chuaChot(r)).map((r) => r.key));
export const NGOAI_SONG_CHO_PHAN_PHE2_G09 = dongBangSau(
  REGISTRY_PHE2.filter(chuaChot).map((r) => ({ key: r.key, skill: r.skill, heroCode: r.heroCode })));
const SONG_SET = new Set(SONG_EXECUTOR_PHE2_G09);
const NGOAI_SET = new Set(NGOAI_SONG_CHO_PHAN_PHE2_G09.map((r) => r.key));

export const TRUONG_EXECUTOR_PHE2_G09 = dongBangSau([
  "skillId", "serverContext", "actor", "targets", "players",
  "luaChonNguoiChoi", "daDung", "facts",
]);
const FIELD_SET = new Set(TRUONG_EXECUTOR_PHE2_G09);

let config = { enabled: false, allowlist: new Set() };
export function configureExecutorPhe2G09(input = {}) {
  const { enabled = false, skills = null } =
    (input && typeof input === "object" && !Array.isArray(input)) ? input : {};
  const raw = Array.isArray(skills) ? skills : String(skills ?? "").split(/[\s,;]+/);
  const allowlist = new Set();
  for (const item of raw) {
    const r = findPolicyPhe2(item); // alias legacy -> khoa chuan
    if (r && SONG_SET.has(r.key)) allowlist.add(r.key); // ngoai song/la: bo
  }
  config = { enabled: enabled === true, allowlist };
  return executorPhe2ConfigSummaryG09();
}
export function executorPhe2ConfigSummaryG09() {
  return { enabled: config.enabled, allowlist: [...config.allowlist].sort() };
}

export function executorPhe2SummaryG09() {
  const song = REGISTRY_PHE2.filter((r) => SONG_SET.has(r.key));
  const dem = (f) => song.filter(f).length;
  const theo = (keyFn) => Object.fromEntries(
    [...song.reduce((m, r) => m.set(keyFn(r), (m.get(keyFn(r)) ?? 0) + 1), new Map())].sort());
  return {
    tong: REGISTRY_PHE2.length, song: song.length,
    ngoaiSongChoPhan: NGOAI_SONG_CHO_PHAN_PHE2_G09.length,
    tuongSong: new Set(song.map((r) => r.heroCode)).size,
    slot1: dem((r) => r.slot === 1), slot2: dem((r) => r.slot === 2), slot3: dem((r) => r.slot > 2),
    theoNhom: theo((r) => r.nhom), theoTrigger: theo((r) => r.trigger.code),
    cucTri: dem((r) => r.cucTri), hoiNguoiChoi: dem((r) => r.hoiNguoiChoi),
    coGioiHan: dem((r) => r.gioiHan), canCtx: dem((r) => r.canCtx.length),
    coLo: dem((r) => r.lo.length),
    buocHieuUng: song.reduce((n, r) => n + r.hieuUng.length, 0),
    soDaThang: song.reduce((n, r) => n + r.so.length, 0),
    canSuaLegacy: dem((r) => r.thangTrangThai === "LEGACY_CHUA_THANG"),
    policy: summaryPhe2(),
  };
}

export function kiemExecutorPhe2G09() {
  const loi = [];
  const k = kiemPolicyPhe2();
  if (!k.ok) loi.push(...k.loi);
  if (SONG_EXECUTOR_PHE2_G09.length + NGOAI_SONG_CHO_PHAN_PHE2_G09.length !== 50)
    loi.push("SONG_CONG_NGOAI_KHAC_50");
  if (SONG_SET.size !== SONG_EXECUTOR_PHE2_G09.length) loi.push("TRUNG_KHOA_SONG");
  for (const key of NGOAI_SET) if (SONG_SET.has(key)) loi.push(`CHONG_SONG:${key}`);
  for (const r of REGISTRY_PHE2) {
    if (chuaChot(r) !== NGOAI_SET.has(r.key)) loi.push(`PHAN_LOAI_LECH:${r.key}`);
    if (SONG_SET.has(r.key) && !r.hieuUng.length) loi.push(`THIEU_BUOC:${r.key}`);
  }
  return { ok: loi.length === 0, loi, summary: executorPhe2SummaryG09() };
}

// Tra ke hoach kho. Khong nhan state, khong dot bien gi.
export function lapKeHoachPhe2G09(input = {}) {
  const nhuong = { quyetDinh: "NHUONG_LEGACY", code: null, thiHanhHieuUng: false, dotBien: false, keHoach: null };
  if (!input || typeof input !== "object" || Array.isArray(input)) return nhuong;
  const r = findPolicyPhe2(input.skillId);
  if (!r) return nhuong; // khoa la: nhuong legacy xu ly, khong tu chan tran
  if (!config.enabled || !config.allowlist.has(r.key)) {
    // Ngoai song ma co da bat: chan ro rang thay vi nhuong im lang (tranh
    // legacy chay nham pham vi chua chot khi song sau mo co).
    if (config.enabled && NGOAI_SET.has(r.key))
      return { quyetDinh: "CHAN_FAIL_CLOSED", code: "CHO_PHAN_PHAM_VI_PHE2",
        handlerKey: r.key, skill: r.skill, thiHanhHieuUng: false, dotBien: false, keHoach: null };
    return nhuong;
  }
  const chan = (code, extra = {}) => ({ quyetDinh: "CHAN_FAIL_CLOSED", code,
    handlerKey: r.key, skill: r.skill, thiHanhHieuUng: false, dotBien: false, keHoach: null, ...extra });
  for (const k of Object.keys(input)) if (!FIELD_SET.has(k)) return chan("INPUT_TRUONG_LA", { truongLa: k });
  if (input.serverContext !== true) return chan("THIEU_SERVER_CONTEXT_EXECUTOR");
  const plan = planPhe2(r.key, {
    actor: input.actor, targets: input.targets, players: input.players,
    luaChonNguoiChoi: input.luaChonNguoiChoi, daDung: input.daDung, facts: input.facts,
  });
  if (!plan.ok) return chan(plan.code, { chiTiet: plan });
  const khoaChongTrung = [r.key, String(input.actor.id),
    ...plan.vaiTro.map((v) => `${v.role}=${v.targetId}`)].join("|");
  return {
    quyetDinh: "KE_HOACH_DAT", code: null, handlerKey: r.key, skill: r.skill,
    thiHanhHieuUng: false, dotBien: false, dryRun: true,
    keHoach: {
      key: plan.key, legacyKey: plan.legacyKey, nhom: plan.nhom,
      heroCode: plan.heroCode, slot: plan.slot, trigger: plan.trigger,
      vaiTro: plan.vaiTro, cucTri: plan.cucTri,
      // So duy nhat engine duoc dung: da thang, tu policy server.
      so: plan.so,
      // Buoc chi la thu tu/nhan; so trong chuoi la so goc text, CAM parse.
      buoc: plan.hieuUng.map((buoc, i) => ({ thuTu: i + 1, buoc, soTrongChuoiLaSoGoc: true })),
      prompt: plan.prompt, gioiHan: plan.gioiHan,
      canSuaLegacy: plan.canSuaLegacy, lo: plan.lo, khoaChongTrung,
    },
  };
}
