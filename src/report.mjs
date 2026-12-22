// The morning report: what the court did overnight, what it found, what it fixed, and what went
// wrong, written for someone with a coffee and two minutes.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tally } from "./ledger.mjs";
import { classify, fisherImprovement, wilson } from "./stats.mjs";

const percent = (x) => `${(x * 100).toFixed(1)}%`;

function shortName(testId) {
  const [file, name = ""] = testId.split(" › ");
  return `\`${file.split("/").at(-1)}\` › ${name}`;
}

export function renderSitting({ night, sitting, files, evidence, fixes, retrials, verdict }) {
  const lines = [`# Sitting ${sitting}, night of ${night}`, "", `Docket: ${files.map((f) => `\`${f}\``).join(", ")}`, "", `Rounds: ${evidence.rounds}`, ""];
  if (evidence.suspects.length === 0) {
    lines.push("Every test passed every round. No one was charged.");
  } else {
    lines.push("| Test | Failed | Under load | Class |", "|---|---|---|---|");
    for (const s of evidence.suspects) lines.push(`| ${shortName(s.testId)} | ${s.failures}/${s.runs} | ${s.failuresUnderLoad} | ${s.class} |`);
  }
  lines.push("", "## Fixes", "");
  if ((fixes ?? []).length === 0) lines.push("None attempted.");
  for (const f of fixes ?? []) {
    lines.push(`- ${shortName(f.testId)}: ${f.ok ? `patch \`${f.patchFile?.split("/runs/").at(-1)}\`` : `no fix (${f.reason})`}`);
  }
  lines.push("", "## Retrials", "");
  if ((retrials ?? []).length === 0) lines.push("None.");
  for (const r of retrials ?? []) {
    lines.push(`- ${shortName(r.testId)}: before ${r.before.failures}/${r.before.runs} failed, after ${r.after.failures}/${r.after.runs} failed, p = ${r.p.toFixed(4)}`);
  }
  lines.push("", "## The clerk's judgement", "", String(verdict ?? "").trim(), "");
  return lines.join("\n");
}

function sittingsOf(entries) {
  const sittings = new Set();
  for (const e of entries) {
    const match = /^sitting-(\d+):/.exec(e.phase ?? "");
    if (match) sittings.add(Number(match[1]));
    if (e.kind === "fix") sittings.add(e.sitting);
  }
  return [...sittings].sort((a, b) => a - b);
}

/** Build the night's numbers from the ledger alone, so the report never claims more than the record. */
export function nightSummary(entries) {
  const rounds = entries.filter((e) => e.kind === "round");
  const trialRounds = rounds.filter((e) => e.phase.endsWith(":trials"));
  const testRuns = rounds.reduce((n, e) => n + Object.keys(e.results ?? {}).length, 0);
  const outcomes = tally(trialRounds);
  const flaky = Object.entries(outcomes)
    .filter(([, o]) => classify(o) === "flaky")
    .map(([testId, o]) => ({ testId, ...o, runs: o.passes + o.failures }))
    .sort((a, b) => b.failures / b.runs - a.failures / a.runs);
  const broken = Object.entries(outcomes).filter(([, o]) => classify(o) === "broken").map(([testId]) => testId);
  const fixes = entries.filter((e) => e.kind === "fix").map((e) => ({ sitting: e.sitting, ...e.fix }));
  const verdicts = fixes.map((f) => {
    if (!f.ok) return { ...f, outcome: "no fix", detail: f.reason };
    const before = tally(trialRounds.filter((e) => e.phase === `sitting-${f.sitting}:trials`))[f.testId];
    const after = tally(rounds.filter((e) => e.phase === `sitting-${f.sitting}:retrial:${f.caseId}`))[f.testId];
    if (!before || !after) return { ...f, outcome: "retrial pending" };
    const b = { failures: before.failures, runs: before.passes + before.failures };
    const a = { failures: after.failures, runs: after.passes + after.failures };
    const p = fisherImprovement(b, a);
    let outcome = "not proven";
    if (a.failures === 0 && p < 0.05) outcome = "fixed";
    else if (a.failures > 0 && a.failures / a.runs >= b.failures / b.runs) outcome = "fix failed";
    return { ...f, before: b, after: a, p, outcome };
  });
  const minutes = rounds.reduce((n, e) => n + (e.durationMs ?? 0), 0) / 60_000;
  return { rounds: rounds.length, trialRounds: trialRounds.length, testRuns, tests: Object.keys(outcomes).length, flaky, broken, verdicts, minutes, sittings: sittingsOf(entries) };
}

function shiftSpan(logFile) {
  if (!existsSync(logFile)) return null;
  const stamps = readFileSync(logFile, "utf8")
    .split("\n")
    .map((line) => /^\[(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})\]/.exec(line))
    .filter(Boolean);
  if (stamps.length === 0) return null;
  const fmt = (m) => `${m[3]}-${m[2]}-${m[1]} ${m[4]}:${m[5]}`;
  return { first: fmt(stamps[0]), last: fmt(stamps.at(-1)) };
}

export function renderMorningReport({ night, ledger, runsDir, config }) {
  const entries = ledger.entries();
  const s = nightSummary(entries);
  const span = shiftSpan(join(runsDir, "..", "night-shift.log"));
  const fixed = s.verdicts.filter((v) => v.outcome === "fixed");
  const lines = [`# Morning report: night of ${night}`, ""];
  lines.push(
    fixed.length > 0
      ? `**${fixed.length} flaky test${fixed.length > 1 ? "s" : ""} fixed and proven, ${s.flaky.length} caught in all.** Patches are in \`patches/\`, ready for a pull request.`
      : s.flaky.length > 0
        ? `**${s.flaky.length} flaky test${s.flaky.length > 1 ? "s" : ""} caught; no fix proven yet.** Details below.`
        : `**Quiet night: no flaky tests caught.** Every test passed every round.`
  );
  const where = config.target.repo ? `[${config.target.name}](${config.target.repo.replace(/\.git$/, "")})` : `\`${config.target.name}\``;
  lines.push("", `Target: ${where} at \`${config.target.ref.slice(0, 9)}\``);
  if (span) lines.push(`Log spans: ${span.first} to ${span.last} (${process.env.COURT_TIME_ZONE ?? "Asia/Kolkata"})`);
  lines.push(
    "",
    "## The night in numbers",
    "",
    `- ${s.rounds} rounds (${s.trialRounds} trials, ${s.rounds - s.trialRounds} retrials), ${s.testRuns.toLocaleString("en-US")} test runs, ${s.minutes.toFixed(0)} minutes of testing`,
    `- ${s.tests} distinct tests watched across ${s.sittings.length} sitting${s.sittings.length === 1 ? "" : "s"}`,
    `- ${s.flaky.length} flaky, ${s.broken.length} failing every time`,
    ""
  );
  lines.push("## Caught", "");
  if (s.flaky.length === 0) lines.push("No test failed some runs and passed others.");
  for (const f of s.flaky) {
    const ci = wilson(f.failures, f.runs);
    lines.push(`- ${shortName(f.testId)}: failed ${f.failures} of ${f.runs} runs (${percent(ci.rate)}, 95% range ${percent(ci.low)} to ${percent(ci.high)}), ${f.failuresUnderLoad} of them under load`);
  }
  lines.push("", "## Fixes and retrials", "");
  if (s.verdicts.length === 0) lines.push("No fixes attempted.");
  for (const v of s.verdicts) {
    const numbers = v.before ? `: before ${v.before.failures}/${v.before.runs}, after ${v.after.failures}/${v.after.runs}, p = ${v.p.toFixed(4)}` : v.detail ? `: ${v.detail}` : "";
    lines.push(`- **${v.outcome}** ${shortName(v.testId)}${numbers}`);
  }
  lines.push("", "## What went wrong", "");
  const problems = [];
  const adjourned = entries.filter((e) => e.kind === "session" && e.event === "adjourned").length;
  const crashed = entries.filter((e) => e.kind === "session" && e.event === "resumed-after-crash").length;
  if (adjourned > 0) problems.push(`${adjourned} shift${adjourned > 1 ? "s" : ""} ended mid-step and the next one resumed it.`);
  if (crashed > 0) problems.push(`${crashed} restart${crashed > 1 ? "s" : ""} after the process was killed; work resumed from the last checkpoint.`);
  for (const v of s.verdicts.filter((x) => x.outcome !== "fixed")) problems.push(`${shortName(v.testId)}: ${v.outcome}${v.detail ? ` (${v.detail})` : ""}.`);
  if (s.broken.length > 0) problems.push(`${s.broken.length} test${s.broken.length > 1 ? "s" : ""} failed every round, so they are broken here, not flaky: ${s.broken.map(shortName).join(", ")}.`);
  lines.push(...(problems.length === 0 ? ["Nothing."] : problems.map((p) => `- ${p}`)));
  const sittingFiles = existsSync(runsDir) ? readdirSync(runsDir).filter((f) => /^sitting-\d+\.md$/.test(f)).sort() : [];
  lines.push("", "## Records", "", ...sittingFiles.map((f) => `- [${f}](${f})`), "- [Night log](../night-shift.log)", "");
  return lines.join("\n");
}
