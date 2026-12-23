import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Ledger, tally } from "../src/ledger.mjs";

test("the ledger keeps rounds by phase and skips a line cut short by a crash", () => {
  const file = join(mkdtempSync(join(tmpdir(), "ledger-")), "ledger.jsonl");
  const ledger = new Ledger(file);
  ledger.record({ kind: "round", phase: "sitting-0:trials", round: 1, condition: "calm", results: { a: "passed" } });
  ledger.record({ kind: "round", phase: "sitting-0:trials", round: 2, condition: "load", results: { a: "failed" }, failures: { a: "boom" } });
  appendFileSync(file, '{"kind":"round","phase":"sitting-0:tri');
  assert.equal(ledger.rounds("sitting-0:trials").length, 2);
  assert.ok(ledger.hasRound("sitting-0:trials", 2));
  assert.ok(!ledger.hasRound("sitting-0:trials", 3));
});

test("tally splits failures into calm and under load", () => {
  const outcomes = tally([
    { condition: "calm", results: { a: "passed", b: "failed" }, failures: { b: "x" } },
    { condition: "load", results: { a: "failed", b: "failed" }, failures: { a: "y", b: "z" } }
  ]);
  assert.deepEqual(
    { passes: outcomes.a.passes, failures: outcomes.a.failures, underLoad: outcomes.a.failuresUnderLoad },
    { passes: 1, failures: 1, underLoad: 1 }
  );
  assert.equal(outcomes.b.failuresCalm, 1);
  assert.deepEqual(outcomes.b.excerpts, ["x", "z"]);
});

test("a large ledger is gzipped into an archive and still reads back whole", async () => {
  const { mkdtempSync, readdirSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { Ledger } = await import("../src/ledger.mjs");
  const dir = mkdtempSync(join(tmpdir(), "ledger-rotate-"));
  const ledger = new Ledger(join(dir, "ledger.jsonl"));
  for (let i = 1; i <= 5; i++) ledger.record({ kind: "round", phase: "p", round: i });
  ledger.rotate();
  ledger.record({ kind: "round", phase: "p", round: 6 });
  assert.deepEqual(readdirSync(dir).sort(), ["ledger-0001.jsonl.gz", "ledger.jsonl"]);
  assert.equal(ledger.rounds("p").length, 6);
  assert.equal(ledger.hasRound("p", 3), true);
});
