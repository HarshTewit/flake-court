import assert from "node:assert/strict";
import { test } from "node:test";
import { readIndictment, shortName, sittingPlan } from "../src/court.mjs";
import { expandCommand, parseReport } from "../src/trials.mjs";

test("parseReport reads a Vitest/Jest JSON report", () => {
  const report = {
    testResults: [
      {
        name: "/repo/src/a.test.ts",
        status: "failed",
        assertionResults: [
          { fullName: "a works", status: "passed", failureMessages: [] },
          { fullName: "a waits", status: "failed", failureMessages: ["AssertionError: expected [] to equal [ 1 ]"] },
          { fullName: "a later", status: "skipped", failureMessages: [] }
        ]
      },
      { name: "/repo/src/b.test.ts", status: "failed", message: "SyntaxError", assertionResults: [] }
    ]
  };
  const { results, failures } = parseReport(report, "/repo");
  assert.deepEqual(results, {
    "src/a.test.ts › a works": "passed",
    "src/a.test.ts › a waits": "failed",
    "src/b.test.ts › (file failed to load)": "failed"
  });
  assert.match(failures["src/a.test.ts › a waits"], /AssertionError/);
});

test("expandCommand puts the files and the report path in place", () => {
  assert.deepEqual(expandCommand(["node", "vitest", "--outputFile={out}", "{files}"], { files: ["a", "b"], out: "report.json" }), [
    "node",
    "vitest",
    "--outputFile=report.json",
    "a",
    "b"
  ]);
});

test("readIndictment finds the JSON in an answer, or nothing", () => {
  assert.deepEqual(readIndictment('Here you go:\n{"cases":[{"testId":"t","verdict":"flaky","fixable":true}]}'), [
    { testId: "t", verdict: "flaky", fixable: true }
  ]);
  assert.deepEqual(readIndictment("no json here"), []);
  assert.deepEqual(readIndictment("{not json}"), []);
});

test("sittings take turns through the docket's plans", () => {
  const config = { docket: { sittings: [{ name: "sweep", files: [], rounds: 12 }, { name: "focus", files: ["a"], rounds: 150 }] } };
  assert.equal(sittingPlan(config, 0).name, "sweep");
  assert.equal(sittingPlan(config, 1).name, "focus");
  assert.equal(sittingPlan(config, 4).name, "sweep");
});

test("shortName keeps the file's name and the test's", () => {
  assert.equal(shortName("src/daemon/lease-files.test.ts › leases end"), "lease-files.test.ts › leases end");
});
