// The pull-the-plug test: start a shift on the demo target, kill it with SIGKILL in the middle of
// the trials, start another shift, and check that it resumes where the first one died: no round
// runs twice, the fix is made, and the retrial proves it.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const REPO = fileURLToPath(new URL("..", import.meta.url));
const CLI = join(REPO, "src", "cli.mjs");
const STAND_IN = join(REPO, "test", "fixtures", "stand-in-tirion.mjs");

function shift(root, minutes) {
  const env = { ...process.env, TIRION_BIN: STAND_IN };
  delete env.GEMINI_API_KEY; // keyless: the analyst and the clerk are stand-ins too
  return spawn(process.execPath, [CLI, "shift", "--minutes", String(minutes), "--config", "examples/demo.config.json", "--root", root], { env, stdio: "ignore" });
}

const rounds = (root) =>
  existsSync(join(root, "state", "ledger.jsonl"))
    ? readFileSync(join(root, "state", "ledger.jsonl"), "utf8")
        .split("\n")
        .filter((line) => line.includes('"kind":"round"'))
        .map((line) => JSON.parse(line))
    : [];

test("a shift killed mid-trials resumes from its checkpoint", { timeout: 240_000 }, async () => {
  const root = mkdtempSync(join(tmpdir(), "flake-court-plug-"));
  cpSync(join(REPO, "examples"), join(root, "examples"), { recursive: true });

  const first = shift(root, 3);
  const exited = new Promise((resolve) => first.once("exit", (code, signal) => resolve(signal)));
  for (const started = Date.now(); rounds(root).length < 5; ) {
    assert.ok(Date.now() - started < 60_000, "the first shift never got going");
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  first.kill("SIGKILL");
  assert.equal(await exited, "SIGKILL");
  const beforeResume = rounds(root).length;
  assert.ok(beforeResume < 20, "the kill came mid-trials");

  const second = shift(root, 5);
  await new Promise((resolve) => second.once("exit", resolve));

  const log = readFileSync(join(root, "runs", "night-shift.log"), "utf8");
  assert.match(log, /resuming sitting 0 at trials \(process was killed\)/);
  const trialRounds = rounds(root).filter((r) => r.phase === "sitting-0:trials").map((r) => r.round);
  assert.equal(new Set(trialRounds).size, trialRounds.length, "no round ran twice");
  assert.equal(trialRounds.length, 20);
  const nights = readFileSync(join(root, "state", "ledger.jsonl"), "utf8");
  assert.match(nights, /"kind":"fix"/);
  assert.match(nights, /"phase":"sitting-0:retrial:/);
});
