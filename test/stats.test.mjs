import assert from "node:assert/strict";
import { test } from "node:test";
import { classify, fisherImprovement, runsToClear, wilson } from "../src/stats.mjs";

test("wilson gives a range around the observed rate", () => {
  const { rate, low, high } = wilson(7, 400);
  assert.equal(rate, 7 / 400);
  assert.ok(low > 0 && low < rate);
  assert.ok(high > rate && high < 0.04);
});

test("wilson with no runs knows nothing", () => {
  assert.deepEqual(wilson(0, 0), { rate: 0, low: 0, high: 1 });
});

test("fisher says a drop from 7/40 to 0/120 is not luck", () => {
  assert.ok(fisherImprovement({ failures: 7, runs: 40 }, { failures: 0, runs: 120 }) < 0.001);
});

test("fisher says the same rate before and after proves nothing", () => {
  assert.ok(fisherImprovement({ failures: 5, runs: 50 }, { failures: 5, runs: 50 }) > 0.5);
});

test("fisher with no failures anywhere is 1", () => {
  assert.equal(fisherImprovement({ failures: 0, runs: 10 }, { failures: 0, runs: 10 }), 1);
});

test("rule of three: about 300 clean runs clear a 1% flake", () => {
  assert.equal(runsToClear(0.01), 299);
});

test("classify sorts tests by their record", () => {
  assert.equal(classify({ passes: 10, failures: 0 }), "steady");
  assert.equal(classify({ passes: 0, failures: 3 }), "broken");
  assert.equal(classify({ passes: 9, failures: 1 }), "flaky");
});
