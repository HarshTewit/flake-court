// One trial round: run the chosen test files once, calm or under load, and read each test's result
// from the test runner's JSON report (the format Vitest and Jest share).
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startPressure } from "./pressure.mjs";
import { run } from "./proc.mjs";
import { withoutSecrets } from "./safety.mjs";

const EXCERPT_CHARS = 600;

export function testId(file, fullName) {
  return `${file} › ${fullName}`;
}

/** Parse a Jest/Vitest JSON report into { results, failures } keyed by test id. */
export function parseReport(report, targetDir) {
  const results = {};
  const failures = {};
  for (const suite of report.testResults ?? []) {
    const file = suite.name.startsWith(targetDir) ? suite.name.slice(targetDir.length + 1) : suite.name;
    for (const assertion of suite.assertionResults ?? []) {
      if (assertion.status !== "passed" && assertion.status !== "failed") continue;
      const id = testId(file, assertion.fullName ?? assertion.title);
      results[id] = assertion.status;
      if (assertion.status === "failed") {
        failures[id] = (assertion.failureMessages ?? []).join("\n").slice(0, EXCERPT_CHARS);
      }
    }
    // a file that crashed before its tests ran is a failure of the whole file
    if ((suite.assertionResults ?? []).length === 0 && suite.status === "failed") {
      const id = testId(file, "(file failed to load)");
      results[id] = "failed";
      failures[id] = String(suite.message ?? "").slice(0, EXCERPT_CHARS);
    }
  }
  return { results, failures };
}

export function expandCommand(template, { files, out }) {
  return template.flatMap((part) => {
    if (part === "{files}") return files;
    return [part.replace("{out}", out)];
  });
}

export async function runRound({ config, targetDir, files, condition }) {
  const scratch = mkdtempSync(join(tmpdir(), "flake-court-"));
  const out = join(scratch, "report.json");
  const [command, ...args] = expandCommand(config.testCommand, { files, out });
  const stopPressure = condition === "load" ? startPressure() : null;
  try {
    const result = await run(command, args, {
      cwd: targetDir,
      env: { ...withoutSecrets(), CI: "1", FORCE_COLOR: "0" },
      timeoutMs: (config.trials.roundTimeoutSeconds ?? 600) * 1000
    });
    let parsed = { results: {}, failures: {} };
    try {
      parsed = parseReport(JSON.parse(readFileSync(out, "utf8")), targetDir);
    } catch {
      parsed.failures["(runner)"] = `${result.stderr}`.slice(-EXCERPT_CHARS);
      parsed.results["(runner)"] = "failed";
    }
    return { ...parsed, durationMs: result.durationMs, exitCode: result.code };
  } finally {
    if (stopPressure) await stopPressure();
    rmSync(scratch, { recursive: true, force: true });
  }
}
