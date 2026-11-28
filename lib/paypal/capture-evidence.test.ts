import assert from "node:assert/strict";
import test from "node:test";
import { readPayPalCaptureCost } from "./capture-evidence";

const money = (value: string, currency_code = "USD") => ({ value, currency_code });
const capture = {
  id: "fixture-capture",
  status: "COMPLETED",
  amount: money("200.00"),
  seller_receivable_breakdown: {
    gross_amount: money("200.00"),
    paypal_fee: money("6.00"),
    net_amount: money("194.00"),
  },
};

test("reads exact minor units from a completed PayPal capture", () => {
  assert.deepEqual(readPayPalCaptureCost(capture, capture.id, 20000), {
    capture_id: capture.id,
    currency: "usd",
    gross_cents: 20000,
    processing_cost_cents: 600,
    net_cents: 19400,
  });
});

test("rejects mismatched, incomplete, or unsupported capture economics", () => {
  assert.equal(readPayPalCaptureCost(capture, "other-capture", 20000), null);
  assert.equal(readPayPalCaptureCost(capture, capture.id, 18000), null);
  assert.equal(readPayPalCaptureCost({ ...capture, status: "PENDING" }, capture.id, 20000), null);
  assert.equal(readPayPalCaptureCost({ ...capture, amount: money("200.00", "CAD") }, capture.id, 20000), null);
  assert.equal(readPayPalCaptureCost({
    ...capture,
    seller_receivable_breakdown: { ...capture.seller_receivable_breakdown, paypal_fee: undefined },
  }, capture.id, 20000), null);
  assert.equal(readPayPalCaptureCost({
    ...capture,
    seller_receivable_breakdown: { ...capture.seller_receivable_breakdown, net_amount: money("200.00") },
  }, capture.id, 20000), null);
});
