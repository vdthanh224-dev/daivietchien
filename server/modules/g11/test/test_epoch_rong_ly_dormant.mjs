import { readFileSync } from "node:fs";
import { GATE_KEYS, evaluateEpochRongLy, attemptFlagCeremony, attemptRongLySale } from "../src/epoch-rong-ly-gate.mjs";
import { ceremonyRenderSpec, validateChipLayout } from "../src/ceremony-chip-spec.mjs";
const cfg = JSON.parse(readFileSync(new URL("../src/epoch-rong-ly-provisional.json", import.meta.url)));
let pass = 0, fail = 0;
const t = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? "PASS" : "FAIL"} ${name}`); };

const v = evaluateEpochRongLy(cfg);
t("dormant: activation_enabled=false", v.activation_enabled === false && v.dormant === true);
t("thieu 4/4 cong", v.missing_gates.length === 4);
t("khong inconsistency", v.inconsistencies.length === 0);
t("epoch dates null, sample khong phai ngay that", cfg.epoch.release_date === null && cfg.epoch.epoch_start === null && cfg.epoch.theme_week_anchor === null && cfg.epoch.sample_dates_are_real === false);
t("rong Ly asset/gia/mua null, sale tat", cfg.rong_ly.asset_pack === null && cfg.rong_ly.price === null && cfg.rong_ly.season_starts_on === null && cfg.rong_ly.sale_open === false);
t("le doi co tat", cfg.flag_ceremony.enabled === false && cfg.flag_ceremony.gate_open === false);
t("applied=false, ct=null", cfg.applied === false && cfg.ct_assigned === null);
t("thu le bi tu choi, khong kich hoat", attemptFlagCeremony(cfg).activated === false);
t("thu ban bi tu choi, khong tru tien", attemptRongLySale(cfg).charged === false);

// 16 to hop cong, gate/sale mo san: chi 1111 moi san sang, con lai dormant
let combosOk = true;
for (let mask = 0; mask < 16; mask++) {
  const c = structuredClone(cfg);
  GATE_KEYS.forEach((k, i) => { c.gates[k] = !!(mask & (1 << i)); });
  c.flag_ceremony.gate_open = true; c.rong_ly.sale_open = true;
  const r = evaluateEpochRongLy(c);
  if (r.activation_enabled !== (mask === 15)) combosOk = false;
}
t("16 to hop cong: chi du 4/4 moi san sang", combosOk);

// Mutations gan len truoc phan -> inconsistency + dormant
const mut = (fn) => { const c = structuredClone(cfg); fn(c); return evaluateEpochRongLy(c); };
t("dat ngay som bi chan", mut(c => c.epoch.release_date = "2027-04-01").inconsistencies.includes("epoch_dates_set_before_release_date"));
t("danh dau ngay mau la that bi chan", mut(c => c.epoch.sample_dates_are_real = true).inconsistencies.includes("sample_dates_marked_real"));
t("gan asset/gia som bi chan", mut(c => { c.rong_ly.asset_pack = "A"; c.rong_ly.price = 1; }).inconsistencies.includes("rong_ly_asset_price_or_season_set_before_approval"));
t("gan ngay mua som bi chan", mut(c => c.rong_ly.season_starts_on = "2027-04-01").inconsistencies.length > 0);
t("mo sale som bi chan", mut(c => c.rong_ly.sale_open = true).inconsistencies.includes("rong_ly_sale_open_before_approval"));
t("bat le som bi chan", mut(c => { c.flag_ceremony.enabled = true; c.flag_ceremony.gate_open = true; }).inconsistencies.includes("flag_ceremony_open_before_approval"));
t("applied som bi chan", mut(c => c.applied = true).inconsistencies.includes("applied_before_all_gates"));

// Config rac -> fail-closed dormant, khong nem loi
for (const bad of [null, undefined, 42, "x", [], { gates: "x" }, { epoch: 1, rong_ly: [], flag_ceremony: null }])
  t(`config rac dormant: ${JSON.stringify(bad)}`, evaluateEpochRongLy(bad).activation_enabled === false);

// Du cong van khong kich hoat/ban that qua module dormant
const full = structuredClone(cfg);
for (const k of GATE_KEYS) full.gates[k] = true;
full.flag_ceremony.gate_open = true; full.rong_ly.sale_open = true;
t("du cong van khong kich hoat that", attemptFlagCeremony(full).activated === false);
t("du cong van khong ban that", attemptRongLySale(full).charged === false);
t("label khong chua ngay/gia", !/\d{4}-\d{2}-\d{2}/.test(evaluateEpochRongLy(cfg).label));

// DD73 chip spec: provisional -> an tuyet doi; layout cham >=44px hai kho
const hidden = ceremonyRenderSpec({ ceremony: null, ceremonyDecision: { reason: "EPOCH_PROVISIONAL" } });
t("DD73 provisional an le+chip, khong cham do/teaser", hidden.visible === false && hidden.chips.length === 0 && !hidden.redDot && !hidden.teaser);
t("DD73 layout hai kho cham >=44px", validateChipLayout().every(l => l.touchOk));

console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
