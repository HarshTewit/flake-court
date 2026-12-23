import assert from "node:assert/strict";
import { test } from "node:test";
import { nightSummary } from "../src/report.mjs";

const round = (phase, n, status) => ({ kind: "round", phase, round: n, condition: n % 2 ? "calm" : "load", results: { t: status }, failures: status === "failed" ? { t: "boom" } : {} });

function ledger({ trialFailures, trialRuns, retrialFailures, retrialRuns }) {
  const entries = [];
  for (let n = 1; n <= trialRuns; n += 1) entries.push(round("sitting-0:trials", n, n <= trialFailures ? "failed" : "passed"));
  entries.push({ kind: "fix", sitting: 0, caseId: "t", fix: { ok: true, caseId: "t", testId: "t", patchFile: "p.diff" } });
  for (let n = 1; n <= retrialRuns; n += 1) entries.push(round("sitting-0:retrial:t", n, n <= retrialFailures ? "failed" : "passed"));
  return entries;
}

test("a fix with no failures in a long retrial is fixed", () => {
  const s = nightSummary(ledger({ trialFailures: 6, trialRuns: 40, retrialFailures: 0, retrialRuns: 120 }));
  assert.equal(s.flaky.length, 1);
  assert.equal(s.verdicts[0].outcome, "fixed");
});

test("a short clean retrial is not proof", () => {
  const s = nightSummary(ledger({ trialFailures: 1, trialRuns: 40, retrialFailures: 0, retrialRuns: 10 }));
  assert.equal(s.verdicts[0].outcome, "not proven");
});

test("a fix that fails as often as before has failed", () => {
  const s = nightSummary(ledger({ trialFailures: 4, trialRuns: 40, retrialFailures: 12, retrialRuns: 100 }));
  assert.equal(s.verdicts[0].outcome, "fix failed");
});

test("a patch that only raises a time limit is not counted as a fix", async () => {
  const { isTimeLimitOnly } = await import("../src/report.mjs");
  const bump = "--- a/x.test.ts\n+++ b/x.test.ts\n@@ -1 +1 @@\n-  });\n+  }, 60000);\n";
  const config = "-    testTimeout: 5_000,\n+    testTimeout: 30_000,\n";
  const real = "-  await sleep(25);\n+  await until(() => cache.ready);\n";
  assert.equal(isTimeLimitOnly(bump), true);
  assert.equal(isTimeLimitOnly(config), true);
  assert.equal(isTimeLimitOnly(real), false);
  assert.equal(isTimeLimitOnly(""), false);
});
