// A tiny test runner that writes the same JSON report as Vitest and Jest, so the demo target needs
// nothing installed. Usage: node run-tests.mjs --outputFile=<report.json> tests/a.mjs ...
// Test files must be inside this folder, and the report goes inside it or the system temp folder.
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

function within(base, candidate) {
  const full = resolve(base, candidate);
  const rel = relative(resolve(base), full);
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel) ? full : null;
}

const here = process.cwd();
const outArg = process.argv.slice(2).find((a) => a.startsWith("--outputFile="));
const out = outArg ? (within(tmpdir(), outArg.slice("--outputFile=".length)) ?? within(here, outArg.slice("--outputFile=".length))) : null;
if (!out) {
  console.error("give --outputFile=<path> inside this folder or the temp folder");
  process.exit(2);
}
const files = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((f) => within(here, f));
if (files.includes(null)) {
  console.error("test files must be inside this folder");
  process.exit(2);
}

const testResults = [];
for (const name of files) {
  const { tests } = await import(pathToFileURL(name).href);
  const assertionResults = [];
  for (const [title, fn] of Object.entries(tests)) {
    try {
      await fn();
      assertionResults.push({ fullName: title, title, status: "passed", failureMessages: [] });
    } catch (error) {
      assertionResults.push({ fullName: title, title, status: "failed", failureMessages: [String(error?.stack ?? error)] });
    }
  }
  testResults.push({ name, status: assertionResults.some((a) => a.status === "failed") ? "failed" : "passed", assertionResults });
}
writeFileSync(out, JSON.stringify({ testResults }));
process.exitCode = testResults.some((t) => t.status === "failed") ? 1 : 0;
