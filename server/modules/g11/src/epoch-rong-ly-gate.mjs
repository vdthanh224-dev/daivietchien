// G11 epoch + rong Ly gate — DORMANT candidate (tang-toc23 lan11, 2026-12-31).
// Pure evaluator, no I/O, no activation/sale path, no hardcoded dates/prices.
// Chua biet ngay phat hanh: epoch lam tam, hoi lai Be ha khi phat hanh.
// Fail-closed: config thieu/hong/sai kieu => dormant. Chi khi du 4/4 cong
// + gate_open + sale_open + khong inconsistency moi "san sang" — va van can
// phan mo cong rieng; module nay khong tu kich hoat/ban du trong truong hop nao.
export const GATE_KEYS = Object.freeze([
  "release_date_decided",
  "epoch_anchor_approved",
  "rong_ly_asset_approved",
  "flag_ceremony_approved",
]);

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

export function evaluateEpochRongLy(rawCfg) {
  const cfg = isObj(rawCfg) ? rawCfg : {};
  const gates = isObj(cfg.gates) ? cfg.gates : {};
  const epoch = isObj(cfg.epoch) ? cfg.epoch : {};
  const rongLy = isObj(cfg.rong_ly) ? cfg.rong_ly : {};
  const ceremony = isObj(cfg.flag_ceremony) ? cfg.flag_ceremony : {};
  const missing = GATE_KEYS.filter((k) => gates[k] !== true);
  const inconsistencies = [];

  if (gates.release_date_decided !== true &&
      (epoch.release_date != null || epoch.epoch_start != null ||
       epoch.theme_week_anchor != null))
    inconsistencies.push("epoch_dates_set_before_release_date");
  if (gates.release_date_decided !== true && epoch.sample_dates_are_real === true)
    inconsistencies.push("sample_dates_marked_real");
  if (gates.rong_ly_asset_approved !== true &&
      (rongLy.asset_pack != null || rongLy.price != null ||
       rongLy.season_starts_on != null || rongLy.season_ends_on != null))
    inconsistencies.push("rong_ly_asset_price_or_season_set_before_approval");
  if (gates.rong_ly_asset_approved !== true && rongLy.sale_open === true)
    inconsistencies.push("rong_ly_sale_open_before_approval");
  if (gates.flag_ceremony_approved !== true &&
      (ceremony.enabled === true || ceremony.gate_open === true))
    inconsistencies.push("flag_ceremony_open_before_approval");
  if (cfg.applied === true && missing.length > 0)
    inconsistencies.push("applied_before_all_gates");

  const activation_enabled =
    ceremony.gate_open === true && rongLy.sale_open === true &&
    missing.length === 0 && inconsistencies.length === 0;
  return {
    activation_enabled,
    dormant: !activation_enabled,
    missing_gates: missing,
    inconsistencies,
    // Label khong bao gio chua gia tri ngay/gia (khong lo fixture ra client).
    label: activation_enabled
      ? "San sang kich hoat (du 4/4 cong + gate_open + sale_open) — van can phan mo cong rieng"
      : `Dormant: epoch/rong Ly/le doi co chua kich hoat, thieu ${missing.length}/4 cong`,
  };
}

// Ceremony / sale attempts always refuse in this module; never activates/charges.
export function attemptFlagCeremony(cfg) {
  const v = evaluateEpochRongLy(cfg);
  return { ok: false, activated: false, reason: v.activation_enabled ? "dormant_module_no_real_activation_path" : v.label, missing_gates: v.missing_gates };
}
export function attemptRongLySale(cfg) {
  const v = evaluateEpochRongLy(cfg);
  return { ok: false, charged: false, reason: v.activation_enabled ? "dormant_module_no_real_purchase_path" : v.label, missing_gates: v.missing_gates };
}
