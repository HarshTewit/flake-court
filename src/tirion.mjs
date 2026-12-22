// Tirion is the court's fixer. For each convicted test, Omega hands Tirion the evidence and Tirion
// changes the target's code in its own working copy. The court keeps the diff as a patch and puts
// the working copy back, so every fix is judged on its own.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { run } from "./proc.mjs";

const GIT = process.env.GIT_BIN ?? "/usr/bin/git";

export function fixPrompt(suspect) {
  const excerpts = suspect.excerpts.map((excerpt, index) => `Failure ${index + 1}:\n${excerpt}`).join("\n\n");
  return [
    `A test in this repository is flaky. Find the root cause and fix it.`,
    ``,
    `Test: ${suspect.testId}`,
    `Evidence: it failed ${suspect.failures} times in ${suspect.runs} runs (${suspect.failuresUnderLoad} of the failures were with every CPU core busy).`,
    `Suspected cause from the court's analyst: ${suspect.hypothesis}`,
    ``,
    excerpts,
    ``,
    `Rules for the fix:`,
    `- Fix the cause: a race, a wait on time instead of on a condition, shared state, ordering, or a leaked resource.`,
    `- Do not add retries, do not skip or delete the test, and do not only raise a timeout.`,
    `- Keep the change as small as possible. You may change the test or the code under test.`,
    `- Do not commit. Leave the change in the working tree.`,
    `- End with two or three sentences: the cause you found and what you changed.`
  ].join("\n");
}

export async function askTirion({ suspect, targetDir, patchFile, timeoutSeconds }) {
  const bin = process.env.TIRION_BIN;
  if (!bin) {
    return { ok: false, reason: "Tirion is not installed in this environment (TIRION_BIN is not set)" };
  }
  const result = await run(
    bin,
    ["--prompt", fixPrompt(suspect), "--cd", targetDir, "--format", "result-json", "--timeout", String(timeoutSeconds)],
    { cwd: targetDir, timeoutMs: (timeoutSeconds + 60) * 1000 }
  );
  let answer = {};
  try {
    answer = JSON.parse(result.stdout.trim().split("\n").at(-1) ?? "{}");
  } catch {
    answer = { final_text: result.stdout.slice(-2000) };
  }
  const diff = await run(GIT, ["diff", "--no-color"], { cwd: targetDir });
  await run(GIT, ["checkout", "--", "."], { cwd: targetDir });
  await run(GIT, ["clean", "-fdq"], { cwd: targetDir });
  if (diff.stdout.trim() === "") {
    return { ok: false, reason: `Tirion changed nothing (exit ${result.code})`, explanation: answer.final_text ?? "", usage: answer.usage };
  }
  mkdirSync(dirname(patchFile), { recursive: true });
  writeFileSync(patchFile, diff.stdout);
  return {
    ok: true,
    patchFile,
    explanation: answer.final_text ?? "",
    outcome: answer.outcome,
    usage: answer.usage,
    linesChanged: diff.stdout.split("\n").filter((line) => /^[+-][^+-]/.test(line)).length
  };
}

export async function applyPatch(targetDir, patchFile) {
  const result = await run(GIT, ["apply", "--whitespace=nowarn", patchFile], { cwd: targetDir });
  return result.code === 0;
}

export async function resetTarget(targetDir) {
  await run(GIT, ["checkout", "--", "."], { cwd: targetDir });
  await run(GIT, ["clean", "-fdq"], { cwd: targetDir });
}

export function writeText(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}
