// A tiny test runner that writes the same JSON report as Vitest and Jest, so the demo target needs
// nothing installed. Usage: node run-tests.mjs --outputFile report.json tests/a.test.mjs ...
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const outIndex = args.findIndex((a) => a.startsWith("--outputFile"));
const out = args[outIndex].includes("=") ? args[outIndex].split("=")[1] : args[outIndex + 1];
const files = args.filter((a, i) => i !== outIndex && !(i === outIndex + 1 && !args[outIndex].includes("=")));

const testResults = [];
for (const file of files) {
  const name = resolve(file);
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
