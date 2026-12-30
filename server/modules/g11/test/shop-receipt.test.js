import { test } from "node:test";
import assert from "node:assert/strict";
import { createShopSimulator, missingGates, SHOP_GATES } from "../src/shop_receipt_store.js";

// Catalog FIXTURE test thuần — không phải giá thật, không áp DD122.
const catalog = { fixture_item: { price: { silver: 100, gold: 2 }, priceVersion: "fixture-v1", grant: { fixture: 1 } } };
const openConfig = { enabled: true, gates: Object.fromEntries(SHOP_GATES.map(g => [g, true])) };
const req = (over = {}) => ({ simulate: true, accountId: "nick-test-gia-lap", clientTxId: "tx-00000001",
  itemId: "fixture_item", currency: "silver", expectedAmount: 100, priceVersion: "fixture-v1", ...over });

test("cổng mặc định tắt: từ chối, không trừ, liệt kê đủ cổng thiếu", async () => {
  const shop = createShopSimulator({ catalog }); const wallet = { silver: 500, gold: 9 };
  const r = await shop.purchase(wallet, req());
  assert.equal(r.ok, false); assert.equal(r.error, "shop_closed");
  assert.deepEqual(r.missingGates, ["shopEnabled", ...SHOP_GATES]);
  assert.equal(wallet.silver, 500); assert.equal(shop.size(), 0);
});
test("thiếu 1/4 cổng vẫn đóng (fail-closed)", async () => {
  const cfg = structuredClone(openConfig); cfg.gates.archivePricePublished = false;
  assert.deepEqual(missingGates(cfg), ["archivePricePublished"]);
  const r = await createShopSimulator({ config: cfg, catalog }).purchase({ silver: 500 }, req());
  assert.equal(r.error, "shop_closed");
});
test("không cờ simulate / tiền thật đều bị từ chối cứng", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog });
  assert.equal((await shop.purchase({ silver: 500 }, req({ simulate: false }))).error, "simulation_only");
  assert.equal((await shop.purchase({ silver: 500 }, req({ currency: "vnd" }))).error, "real_payment_forbidden");
});
test("mua giả lập thành công: biên lai đủ trường, trừ đúng một lần, không PII", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog, now: () => 1700000000000 });
  const wallet = { silver: 500, gold: 9 }; const r = await shop.purchase(wallet, req());
  assert.equal(r.ok, true); assert.equal(wallet.silver, 400);
  assert.match(r.receipt.receiptId, /^SIM-/); assert.equal(r.receipt.status, "completed_simulated");
  assert.equal(r.receipt.balanceBefore, 500); assert.equal(r.receipt.balanceAfter, 400);
  assert.deepEqual(r.receipt.grant, { fixture: 1 }); assert.equal(r.receipt.simulated, true);
  assert.equal(r.receipt.realPayment, false); assert.ok(!JSON.stringify(r).includes("nick-test-gia-lap"));
});
test("gửi lại cùng mã: biên lai gốc replayed, không trừ/cấp lần hai", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog }); const wallet = { silver: 500 };
  const a = await shop.purchase(wallet, req()); const b = await shop.purchase(wallet, req());
  assert.equal(b.receipt.receiptId, a.receipt.receiptId); assert.equal(b.receipt.replayed, true);
  assert.equal(wallet.silver, 400); assert.equal(shop.size(), 1);
});
test("chạm đôi đồng thời cùng mã: chỉ một lần trừ", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog }); const wallet = { silver: 500 };
  const [a, b] = await Promise.all([shop.purchase(wallet, req()), shop.purchase(wallet, req())]);
  assert.equal(a.receipt.receiptId, b.receipt.receiptId); assert.equal(wallet.silver, 400);
});
test("cùng mã khác nội dung: xung đột, không trừ thêm", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog }); const wallet = { silver: 500, gold: 9 };
  await shop.purchase(wallet, req());
  const r = await shop.purchase(wallet, req({ currency: "gold", expectedAmount: 2 }));
  assert.equal(r.error, "tx_conflict"); assert.equal(wallet.silver, 400); assert.equal(wallet.gold, 9);
});
test("thiếu tiền: biên lai insufficient, không trừ, gửi lại vẫn kết quả cũ", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog }); const wallet = { silver: 50 };
  const a = await shop.purchase(wallet, req()); wallet.silver = 999; // nạp thêm sau vẫn không tự mua lại
  const b = await shop.purchase(wallet, req());
  assert.equal(a.receipt.status, "insufficient_simulated"); assert.equal(b.receipt.replayed, true);
  assert.equal(wallet.silver, 999);
});
test("giá đổi so với modal: price_changed, không trừ, không ghi biên lai", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog }); const wallet = { silver: 500 };
  const r = await shop.purchase(wallet, req({ expectedAmount: 90 }));
  assert.equal(r.error, "price_changed"); assert.equal(r.currentAmount, 100);
  assert.equal(wallet.silver, 500); assert.equal(shop.size(), 0);
});
test("tra cứu quá hạn theo mã + mã lạ + prune biên lai cũ", async () => {
  let t = 1000; const shop = createShopSimulator({ config: openConfig, catalog, now: () => t });
  await shop.purchase({ silver: 500 }, req());
  assert.equal(shop.lookup("nick-test-gia-lap", "tx-00000001").ok, true);
  assert.equal(shop.lookup("nick-test-gia-lap", "tx-khong-co").error, "receipt_not_found");
  assert.equal(shop.lookup("nick-khac", "tx-00000001").error, "receipt_not_found");
  t += 10000; assert.equal(shop.prune(5000), 1); assert.equal(shop.size(), 0);
});
test("mã giao dịch rác / vật phẩm lạ bị từ chối", async () => {
  const shop = createShopSimulator({ config: openConfig, catalog });
  assert.equal((await shop.purchase({ silver: 500 }, req({ clientTxId: "x" }))).error, "invalid_tx_id");
  assert.equal((await shop.purchase({ silver: 500 }, req({ itemId: "khong_co" }))).error, "unknown_item");
});
