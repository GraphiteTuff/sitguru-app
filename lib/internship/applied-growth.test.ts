import assert from "node:assert/strict";
import { test } from "node:test";
import { campaignMetrics, rotations, lenses } from "./applied-growth";
import { CAPSTONE_WEEK_PLAN } from "./final-project";
test("every rotation has a report destination and a why and how", () => {
  assert.equal(lenses.length, 4);
  assert.equal(rotations.length, 15);
  rotations.forEach(([topic, q, method], i) =>
    assert.ok(topic && q && method && CAPSTONE_WEEK_PLAN[i].section),
  );
});
test("costs use paying customers and contact conversion uses visitors", () => {
  assert.deepEqual(campaignMetrics(300, 50, 12, 10, 12), {
    acquisition: "$30.00",
    conversion: "24.0%",
    payback: "2.5 months",
  });
  assert.equal(campaignMetrics(10, 50, 0, 0, 0)?.conversion, "0.0%");
  assert.equal(campaignMetrics(10, 0, 0, 0, 0)?.conversion, "Unknown");
  assert.equal(campaignMetrics(10, 5, 8, 0, 0), null);
  assert.equal(campaignMetrics(10, 5, 2, 3, 0), null);
  assert.equal(campaignMetrics(10, 5, 2, 1, -1)?.payback, "Unestablished");
});
