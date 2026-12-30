// Test G11 shop gate dormant — sale_open=false, không đường mua thật.
// Chạy: node test_shop_gate_g11.mjs (exit 0 = PASS hết)
// Fixture "fixture"/ngày 2099 chỉ là dữ liệu test, không phải phán/giá/Vé thật.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_SHOP_CONFIG, SHOP_GATE_KEYS, attemptPurchase, evaluateShopGate,
  publicShopPayload, shopConfigFromEnv,
} from "./shop_gate_g11.js";

let pass = 0;
const t = (name, fn) => { fn(); pass++; console.log(`PASS ${name}`); };
const clone = () => structuredClone(DEFAULT_SHOP_CONFIG);
const openFixture = () => {
  const c = clone(); c.sale_open = true; c.applied = true;
  SHOP_GATE_KEYS.forEach((k) => { c.gates[k] = true; });
  c.ticket.online_ticket_type = "fixture";
  c.season.starts_on = "2099-01-01"; c.season.ends_on = "2099-03-01";
  c.archive.prices = { fixture: 1 }; c.archive.publish_on = "2098-12-01";
  return c;
};

// --- Mặc định đóng cứng ---
t("mac-dinh-sale_open-false-buy-khoa", () => {
  const v = evaluateShopGate(DEFAULT_SHOP_CONFIG);
  assert.equal(DEFAULT_SHOP_CONFIG.sale_open, false);
  assert.equal(v.sale_open, false); assert.equal(v.buy_enabled, false);
  assert.equal(v.gate_logic_open, false); assert.equal(v.purchase_path_built, false);
});
t("mac-dinh-thieu-4-4-cong-khong-mau-thuan", () => {
  const v = evaluateShopGate(DEFAULT_SHOP_CONFIG);
  assert.equal(v.missing_gates.length, 4); assert.deepEqual(v.inconsistencies, []);
});
t("mac-dinh-ve-ngay-gia-luu-tru-null-catalogue-rong", () => {
  assert.equal(DEFAULT_SHOP_CONFIG.ticket.online_ticket_type, null);
  assert.equal(DEFAULT_SHOP_CONFIG.season.starts_on, null);
  assert.equal(DEFAULT_SHOP_CONFIG.season.ends_on, null);
  assert.equal(DEFAULT_SHOP_CONFIG.archive.prices, null);
  assert.equal(DEFAULT_SHOP_CONFIG.archive.publish_on, null);
  assert.deepEqual(DEFAULT_SHOP_CONFIG.catalogue, []);
  assert.equal(DEFAULT_SHOP_CONFIG.applied, false);
});
t("mac-dinh-dong-bang-khong-sua-len-duoc", () => {
  assert.throws(() => { DEFAULT_SHOP_CONFIG.sale_open = true; }, TypeError);
  assert.throws(() => { DEFAULT_SHOP_CONFIG.gates.ticket_type_decided = true; }, TypeError);
  assert.equal(DEFAULT_SHOP_CONFIG.sale_open, false);
});
t("env-khong-mo-duoc-shop", () => {
  for (const env of [{}, { SHOP_SALE_OPEN: "true" }, { SALE_OPEN: "1" },
      { SHOP_GATE_ALL: "true", NODE_ENV: "production" }, null, undefined]) {
    const cfg = shopConfigFromEnv(env);
    assert.equal(cfg.sale_open, false);
    assert.equal(evaluateShopGate(cfg).buy_enabled, false);
  }
});
t("payload-cong-khai-khong-lo-gia-ve-ngay", () => {
  const p = publicShopPayload(DEFAULT_SHOP_CONFIG);
  assert.deepEqual(p, { sale_open: false, buy_enabled: false, catalogue: [],
    missing_gate_count: 4, label: "Shop chua mo ban" });
  assert.ok(!/price|ticket|starts_on|ends_on|bac|kc/i.test(JSON.stringify(p)));
});
t("payload-fixture-mo-logic-van-khoa-mua", () => {
  const p = publicShopPayload(openFixture());
  assert.equal(p.sale_open, false); assert.equal(p.buy_enabled, false);
  assert.deepEqual(p.catalogue, []);
});
t("mua-mac-dinh-tu-choi-khong-tru-tien", () => {
  for (const cur of ["bac", "kc", "ve", undefined]) {
    const r = attemptPurchase(DEFAULT_SHOP_CONFIG, "bat-ky", cur);
    assert.equal(r.ok, false); assert.equal(r.charged, false);
    assert.equal(r.missing_gates.length, 4);
  }
});

// --- 16 tổ hợp cổng khi sale_open=false đều khóa ---
for (let mask = 0; mask < 16; mask++) {
  t(`mask=${mask}-sale_open-false-buy-khoa`, () => {
    const c = clone();
    SHOP_GATE_KEYS.forEach((k, i) => { c.gates[k] = !!(mask & (1 << i)); });
    if (c.gates.ticket_type_decided) c.ticket.online_ticket_type = "fixture";
    if (c.gates.season_dates_real) { c.season.starts_on = "2099-01-01"; c.season.ends_on = "2099-03-01"; }
    if (c.gates.archive_price_published) { c.archive.prices = { fixture: 1 }; c.archive.publish_on = "2098-12-01"; }
    if (c.gates.price_frame_approved) c.applied = true;
    const v = evaluateShopGate(c);
    assert.equal(v.gate_logic_open, false); assert.equal(v.buy_enabled, false);
    assert.equal(attemptPurchase(c, "x", "bac").charged, false);
  });
}
// --- sale_open=true mà thiếu bất kỳ 1/4 cổng vẫn khóa ---
for (const missingKey of SHOP_GATE_KEYS) {
  t(`sale_open-thieu-${missingKey}-khoa`, () => {
    const c = openFixture(); c.gates[missingKey] = false;
    if (missingKey === "ticket_type_decided") c.ticket.online_ticket_type = null;
    if (missingKey === "season_dates_real") { c.season.starts_on = null; c.season.ends_on = null; }
    if (missingKey === "archive_price_published") { c.archive.prices = null; c.archive.publish_on = null; }
    if (missingKey === "price_frame_approved") c.applied = false;
    const v = evaluateShopGate(c);
    assert.equal(v.gate_logic_open, false); assert.deepEqual(v.missing_gates, [missingKey]);
  });
}
// --- Gán lén trước phán bị bắt ---
t("gan-len-loai-ve-bi-bat", () => {
  const c = clone(); c.ticket.online_ticket_type = "fixture";
  assert.ok(evaluateShopGate(c).inconsistencies.includes("ticket_type_set_before_decision"));
});
t("gan-len-ngay-mua-bi-bat", () => {
  const c = clone(); c.season.starts_on = "2099-01-01";
  assert.ok(evaluateShopGate(c).inconsistencies.includes("season_dates_set_before_decision"));
});
t("gan-len-gia-luu-tru-bi-bat", () => {
  const c = clone(); c.archive.prices = { fixture: 1 };
  assert.ok(evaluateShopGate(c).inconsistencies.includes("archive_price_set_before_publication"));
});
t("ap-gia-truoc-duyet-bi-bat", () => {
  const c = clone(); c.applied = true;
  assert.ok(evaluateShopGate(c).inconsistencies.includes("price_applied_before_approval"));
});
t("doi-ve-truoc-phan-bi-bat", () => {
  const c = clone(); c.ticket.conversion_applied = true;
  assert.ok(evaluateShopGate(c).inconsistencies.includes("ticket_conversion_before_decision"));
});
// --- Truthy không phải true; cấu hình hỏng fail-closed không ném ---
t("truthy-khong-phai-true-van-khoa", () => {
  const c = openFixture();
  c.gates.ticket_type_decided = "true"; c.gates.price_frame_approved = 1;
  const v = evaluateShopGate(c);
  assert.equal(v.gate_logic_open, false); assert.equal(v.missing_gates.length, 2);
});
t("sale_open-truthy-khong-phai-true-van-dong", () => {
  const c = openFixture(); c.sale_open = "true";
  assert.equal(evaluateShopGate(c).sale_open, false);
  assert.equal(evaluateShopGate(c).gate_logic_open, false);
});
t("cau-hinh-hong-fail-closed", () => {
  for (const bad of [null, undefined, "mo", 1, [], { gates: "x" }, { sale_open: true }]) {
    const v = evaluateShopGate(bad);
    assert.equal(v.buy_enabled, false); assert.equal(v.gate_logic_open, false);
    assert.equal(attemptPurchase(bad, "x", "bac").charged, false);
    assert.equal(publicShopPayload(bad).buy_enabled, false);
  }
});
t("getter-nem-proxy-doc-fail-closed", () => {
  const evil = {};
  Object.defineProperty(evil, "sale_open", { get() { throw new Error("x"); } });
  Object.defineProperty(evil, "gates", { get() { throw new Error("x"); } });
  const v = evaluateShopGate(evil);
  assert.equal(v.sale_open, false); assert.equal(v.buy_enabled, false);
  assert.equal(v.missing_gates.length, 4);
});
// --- Fixture đủ 4/4: logic cổng mở nhưng KHÔNG có đường mua ---
t("fixture-4-4-logic-mo-nhung-mua-van-tu-choi", () => {
  const c = openFixture(); const v = evaluateShopGate(c);
  assert.equal(v.gate_logic_open, true); assert.equal(v.buy_enabled, false);
  assert.equal(v.reason, "purchase_path_not_built");
  const r = attemptPurchase(c, "fixture", "bac");
  assert.equal(r.ok, false); assert.equal(r.charged, false);
});
// --- Mã nguồn không chứa giá/Vé/ngày thật ---
t("ma-nguon-khong-chua-gia-ve-ngay-that", () => {
  const src = readFileSync(new URL("./shop_gate_g11.js", import.meta.url), "utf8");
  assert.ok(!/3500|7000|14000|62000|ve-tuong|ve-skin|2027-04/.test(src));
  assert.ok(/sale_open: false/.test(src));
});

t("nhan-khoa-noi-ro-sale_open-false", () => {
  assert.ok(evaluateShopGate(DEFAULT_SHOP_CONFIG).label.includes("sale_open=false"));
});
t("thu-tu-cong-thieu-on-dinh", () => {
  assert.deepEqual(evaluateShopGate(DEFAULT_SHOP_CONFIG).missing_gates, [...SHOP_GATE_KEYS]);
});
t("mua-mon-la-tien-la-van-tu-choi", () => {
  const r = attemptPurchase(openFixture(), null, null);
  assert.equal(r.ok, false); assert.equal(r.charged, false);
});

console.log(`\n${pass} PASS, 0 FAIL`);
