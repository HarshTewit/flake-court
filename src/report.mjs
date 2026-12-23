// The morning report: what the court did overnight, what it found, what it fixed, and what went
// wrong, written for someone with a coffee and two minutes.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { tally } from "./ledger.mjs";
import { classify, fisherImprovement, wilson } from "./stats.mjs";

const percent = (x) => `${(x * 100).toFixed(1)}%`;

function shortName(testId) {
  const [file, name = ""] = testId.split(" › ");
  return "`" + file.split("/").at(-1) + "` › " + name;
}

export function renderSitting({ night, sitting, files, evidence, fixes, retrials, verdict }) {
  const docketList = files.length > 12 ? `${files.length} test files` : files.map((f) => "`" + f + "`").join(", ");
  const lines = [`# Sitting ${sitting}, night of ${night}`, "", `Docket: ${docketList}`, "", `Trial rounds on record: ${evidence.rounds}`, ""];
  if (evidence.suspects.length === 0) {
    lines.push("Every test passed every round. No one was charged.");
  } else {
    lines.push("| Test | Failed | Under load | Class |", "|---|---|---|---|");
    for (const s of evidence.suspects) lines.push(`| ${shortName(s.testId)} | ${s.failures}/${s.runs} | ${s.failuresUnderLoad} | ${s.class} |`);
  }
  lines.push("", "## Fixes", "");
  if ((fixes ?? []).length === 0) lines.push("None attempted.");
  for (const f of fixes ?? []) {
    const what = f.ok ? "patch `" + f.patchFile?.split("/runs/").at(-1) + "`" : `no fix (${f.reason})`;
    lines.push(`- ${shortName(f.testId)}: ${what}`);
  }
  lines.push("", "## Retrials", "", "Before is every trial round on record for the test; after is the retrial with the fix.", "");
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
/**
 * A patch that only gives the test more time is not a fix: the test still races, it just has
 * longer to win. Strip the numbers and timeout words from the changed lines; if the removed and
 * added lines then read the same, the patch did nothing but move a time limit.
 */
export function isTimeLimitOnly(diff) {
  if (!diff) return false;
  const changed = diff.split("\n").filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  if (changed.length === 0) return false;
  const squash = (l) => l.slice(1).replace(/\b(test|hook)?timeout\b/gi, "").replace(/[\d_,\s]/g, "");
  const removed = changed.filter((l) => l.startsWith("-")).map(squash).filter(Boolean).sort();
  const added = changed.filter((l) => l.startsWith("+")).map(squash).filter(Boolean).sort();
  const touchesTime = changed.some((l) => l.startsWith("+") && (/\d{4,}/.test(l.replace(/_/g, "")) || /timeout/i.test(l)));
  return touchesTime && removed.join("\n") === added.join("\n");
}

export function nightSummary(entries, readPatch = () => null) {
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
    const before = outcomes[f.testId];
    const after = tally(rounds.filter((e) => e.phase === `sitting-${f.sitting}:retrial:${f.caseId}`))[f.testId];
    if (!before || !after) return { ...f, outcome: "retrial pending" };
    const b = { failures: before.failures, runs: before.passes + before.failures };
    const a = { failures: after.failures, runs: after.passes + after.failures };
    const p = fisherImprovement(b, a);
    let outcome = "not proven";
    if (a.failures === 0 && p < 0.05) outcome = isTimeLimitOnly(readPatch(f.patchFile)) ? "time limit raised" : "fixed";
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

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function headline(s) {
  const fixed = s.verdicts.filter((v) => v.outcome === "fixed").length;
  const timeOnly = s.verdicts.filter((v) => v.outcome === "time limit raised").length;
  if (fixed === 0 && timeOnly > 0) {
    const patches = timeOnly === 1 ? "One patch" : plural(timeOnly, "patch").replace(/patchs$/, "patches");
    return `**${plural(s.flaky.length, "flaky test")} caught; no real fix yet.** ${patches} only raised a time limit, which hides a flaky test rather than fixing it.`;
  }
  if (fixed > 0) return `**${plural(fixed, "flaky test")} fixed and proven, ${s.flaky.length} caught in all.** Patches are in \`patches/\`, ready for a pull request.`;
  if (s.flaky.length > 0) return `**${plural(s.flaky.length, "flaky test")} caught; no fix proven yet.** Details below.`;
  return "**Quiet night: no flaky tests caught.** Every test passed every round.";
}

function verdictLine(v) {
  let numbers = "";
  if (v.before) numbers = `: before ${v.before.failures}/${v.before.runs}, after ${v.after.failures}/${v.after.runs}, p = ${v.p.toFixed(4)}`;
  else if (v.detail) numbers = `: ${v.detail}`;
  return `- **${v.outcome}** ${shortName(v.testId)}${numbers}`;
}

function problems(entries, s) {
  const found = [];
  const adjourned = entries.filter((e) => e.kind === "session" && e.event === "adjourned").length;
  const crashed = entries.filter((e) => e.kind === "session" && e.event === "resumed-after-crash").length;
  if (adjourned > 0) found.push(`${plural(adjourned, "shift")} ended mid-step and the next one resumed it.`);
  if (crashed > 0) found.push(`${plural(crashed, "restart")} after the process was killed; work resumed from the last checkpoint.`);
  for (const v of s.verdicts.filter((x) => x.outcome !== "fixed")) {
    const detail = v.detail ? ` (${v.detail})` : "";
    found.push(`${shortName(v.testId)}: ${v.outcome}${detail}.`);
  }
  if (s.broken.length > 0) found.push(`${plural(s.broken.length, "test")} failed every round, so they are broken here, not flaky: ${s.broken.map(shortName).join(", ")}.`);
  return found;
}

function targetLine(config) {
  const ref = "`" + config.target.ref.slice(0, 9) + "`";
  const where = config.target.repo ? `[${config.target.name}](${config.target.repo.replace(/\.git$/, "")})` : "`" + config.target.name + "`";
  return `Target: ${where} at ${ref}`;
}

export function renderMorningReport({ night, ledger, runsDir, config }) {
  const entries = ledger.entries();
  const readPatch = (file) => {
    if (!file) return null;
    const local = join(runsDir, "patches", basename(file));
    return existsSync(local) ? readFileSync(local, "utf8") : null;
  };
  const s = nightSummary(entries, readPatch);
  const span = shiftSpan(join(runsDir, "..", "night-shift.log"));
  const lines = [`# Morning report: night of ${night}`, "", headline(s), "", targetLine(config)];
  if (span) lines.push(`Log spans: ${span.first} to ${span.last} (${process.env.COURT_TIME_ZONE ?? "Asia/Kolkata"})`);
  lines.push(
    "",
    "## The night in numbers",
    "",
    `- ${s.rounds} rounds (${s.trialRounds} trials, ${s.rounds - s.trialRounds} retrials), ${s.testRuns.toLocaleString("en-US")} test runs, ${s.minutes.toFixed(0)} minutes of testing`,
    `- ${s.tests} distinct tests watched across ${plural(s.sittings.length, "sitting")}`,
    `- ${s.flaky.length} flaky, ${s.broken.length} failing every time`,
    "",
    "## Caught",
    ""
  );
  if (s.flaky.length === 0) lines.push("No test failed some runs and passed others.");
  for (const f of s.flaky) {
    const ci = wilson(f.failures, f.runs);
    lines.push(`- ${shortName(f.testId)}: failed ${f.failures} of ${f.runs} runs (${percent(ci.rate)}, 95% range ${percent(ci.low)} to ${percent(ci.high)}), ${f.failuresUnderLoad} of them under load`);
  }
  lines.push("", "## Fixes and retrials", "");
  if (s.verdicts.length === 0) lines.push("No fixes attempted.");
  lines.push(...s.verdicts.map(verdictLine), "", "## What went wrong", "");
  const found = problems(entries, s);
  lines.push(...(found.length === 0 ? ["Nothing."] : found.map((p) => `- ${p}`)));
  const sittingFiles = existsSync(runsDir) ? readdirSync(runsDir).filter((f) => /^sitting-\d+\.md$/.test(f)).sort((a, b) => a.localeCompare(b)) : [];
  lines.push("", "## Records", "", ...sittingFiles.map((f) => `- [${f}](${f})`), "- [Night log](../night-shift.log)", "");
  return lines.join("\n");
}
