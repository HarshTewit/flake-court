// Flake Court: an Omega workflow that puts a project's tests on trial overnight.
//
//   docket     -> clone the target at a pinned commit, install it, pick tonight's test files
//   trials     -> run those files again and again, calm and under load, and record every result
//   evidence   -> fold the record into per-test numbers
//   indictment -> an analyst agent reads the evidence and names the flaky tests worth fixing
//   fix        -> Tirion fixes each one in the target's working copy; the court keeps the patch
//   retrial    -> each patch is put on trial again, under load, many more times
//   verdict    -> a clerk agent writes the judgement from the numbers
//   report     -> the morning report and the night log in runs/
//
// Every step's checkpoint is written to state/ before the next step starts, so a process killed at
// any point resumes at the step it was in. Long steps (trials, fix, retrial) also keep their own
// progress in the ledger, so a resumed step skips the rounds already on record.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  AgentWorkflowRunner,
  OmegaRuntime,
  ProviderRegistry,
  ToolRegistry,
  agentStep,
  createProviderFromModel,
  defineWorkflow,
  inputStep,
  outputStep,
  tool,
  toolStep
} from "@future-agi/omega-core";
import { functionModel } from "@future-agi/omega-core/testing";
import { Ledger, tally } from "./ledger.mjs";
import { NightLog, nightOf } from "./log.mjs";
import { inside, sittingNumber, withoutSecrets } from "./safety.mjs";
import { run } from "./proc.mjs";
import { classify, fisherImprovement, wilson } from "./stats.mjs";
import { applyPatch, askTirion, resetTarget, writeText } from "./tirion.mjs";
import { runRound } from "./trials.mjs";
import { renderSitting, renderMorningReport } from "./report.mjs";

const GIT = process.env.GIT_BIN ?? "/usr/bin/git";

export class Adjourned extends Error {
  constructor(step) {
    super(`ADJOURNED: the shift ended during ${step}; the next shift resumes here`);
    this.name = "Adjourned";
  }
}

/** Everything one shift needs: paths, config, the clock it must stop by, and the log. */
export function createCourt({ root = process.cwd(), config, deadline, log, model }) {
  const paths = {
    root,
    state: join(root, "state"),
    runs: join(root, "runs"),
    target: resolve(root, config.target.dir)
  };
  mkdirSync(paths.state, { recursive: true });
  const ledger = new Ledger(join(paths.state, "ledger.jsonl"));
  const nightLog = log ?? new NightLog(join(paths.runs, "night-shift.log"));
  const court = { root, config, deadline, paths, ledger, log: nightLog, night: nightOf() };
  court.timeLeft = () => deadline - Date.now();
  court.mustStop = (seconds = 0) => court.timeLeft() < seconds * 1000;
  court.model = model ?? pickModel(config);
  return court;
}

// ---------------------------------------------------------------------------------------------
// Models: Gemini when a key is set, otherwise a stand-in that reads the numbers and nothing else
// ---------------------------------------------------------------------------------------------

export function pickModel(config) {
  if (process.env.GEMINI_API_KEY) {
    return createProviderFromModel(config.model, { providerDefaults: false });
  }
  return functionModel({ id: "keyless-clerk", respond: keylessAnswer });
}

function lastUserText(request) {
  const message = request.messages.findLast((m) => m.role === "user");
  if (typeof message?.content === "string") return message.content;
  return (message?.content ?? []).map((part) => part.text ?? "").join("");
}

/** The keyless stand-in: decides from the evidence numbers alone and says so. */
export function keylessAnswer(request) {
  const text = lastUserText(request);
  const marker = text.indexOf("EVIDENCE:");
  if (marker >= 0) {
    const evidence = JSON.parse(text.slice(marker + "EVIDENCE:".length).trim());
    const cases = evidence.suspects.map((s) => ({
      n: s.n,
      testId: s.testId,
      verdict: s.class === "flaky" ? "flaky" : "broken",
      fixable: s.class === "flaky",
      hypothesis:
        s.failuresUnderLoad > s.failuresCalm
          ? "fails mostly under load: likely waits on time instead of on a condition"
          : "fails calm and under load: likely shared state or ordering between tests"
    }));
    return JSON.stringify({ cases });
  }
  return "Keyless run: the verdicts above come from the numbers alone, with no model reading the failures.";
}

// ---------------------------------------------------------------------------------------------
// The tools behind each step
// ---------------------------------------------------------------------------------------------

async function ensureTarget(court) {
  const { config, paths, log } = court;
  const marker = join(paths.state, `target-ready-${config.target.ref}`);
  if (existsSync(marker) && existsSync(join(paths.target, ".git"))) return;
  if (config.target.path) {
    // a local example project: copy it in and give it a git history so fixes can be diffed and undone
    log.write("docket", `copying the local target ${config.target.path}`);
    cpSync(resolve(paths.root, config.target.path), paths.target, { recursive: true });
    await run(GIT, ["init", "-q"], { cwd: paths.target });
    await run(GIT, ["add", "-A"], { cwd: paths.target });
    await run(GIT, ["-c", "user.name=flake-court", "-c", "user.email=court@localhost", "commit", "-qm", "target"], { cwd: paths.target });
    writeFileSync(marker, new Date().toISOString());
    return;
  }
  if (!existsSync(join(paths.target, ".git"))) {
    mkdirSync(paths.target, { recursive: true });
    log.write("docket", `cloning ${config.target.name} at ${config.target.ref.slice(0, 9)}`);
    await run(GIT, ["init", "-q"], { cwd: paths.target });
    await run(GIT, ["remote", "add", "origin", config.target.repo], { cwd: paths.target });
  }
  const fetched = await run(GIT, ["fetch", "-q", "--depth", "1", "origin", config.target.ref], { cwd: paths.target, timeoutMs: 900_000 });
  if (fetched.code !== 0) throw new Error(`could not fetch the target: ${fetched.stderr.slice(-400)}`);
  await run(GIT, ["checkout", "-q", "--force", "FETCH_HEAD"], { cwd: paths.target });
  if (config.install.length > 0) {
    log.write("docket", `installing ${config.target.name}'s dependencies`);
    const [command, ...args] = config.install;
    const installed = await run(command, args, { cwd: paths.target, timeoutMs: 1_800_000, env: { ...withoutSecrets(), COREPACK_ENABLE_DOWNLOAD_PROMPT: "0" } });
    if (installed.code !== 0) throw new Error(`install failed: ${installed.stderr.slice(-600)}`);
  }
  writeFileSync(marker, new Date().toISOString());
}

/**
 * The docket is a list of sitting plans that the court works through in turn: a wide sweep of the
 * whole suite, then a focused sitting that runs a few suspect files hundreds of times, and so on.
 */
export function sittingPlan(config, sitting) {
  const plans = config.docket.sittings;
  return plans[sitting % plans.length];
}

/** A plan names its files, or says where to find them: folders, a pattern to match and one to skip. */
export function resolveFiles(targetDir, plan) {
  if (!plan.find) return plan.files;
  const match = new RegExp(plan.find.match);
  const skip = plan.find.skip ? new RegExp(plan.find.skip) : null;
  return plan.find.dirs
    .filter((dir) => existsSync(join(targetDir, dir)))
    .flatMap((dir) => readdirSync(join(targetDir, dir), { recursive: true, encoding: "utf8" }).map((path) => `${dir}/${path.replaceAll("\\", "/")}`))
    .filter((file) => match.test(file) && !(skip?.test(file) ?? false) && !file.includes("/node_modules/"))
    .sort((a, b) => a.localeCompare(b));
}

/** This sitting's plan, with its files found in the target. Everything comes from the config. */
function planFor(court, sitting) {
  const chosen = sittingPlan(court.config, sittingNumber(sitting));
  return { ...chosen, files: resolveFiles(court.paths.target, chosen) };
}

async function docket(court, { sitting }) {
  await ensureTarget(court);
  const plan = planFor(court, sitting);
  court.log.write("docket", `night ${court.night}, sitting ${sitting} (${plan.name}): ${plan.files.length} test files, ${plan.rounds} rounds`);
  return { night: court.night, sitting: sittingNumber(sitting), files: plan.files.length, rounds: plan.rounds, name: plan.name };
}

async function trials(court, { sitting }) {
  const { config, ledger, log } = court;
  const { files, rounds: total } = planFor(court, sitting);
  const phase = `sitting-${sittingNumber(sitting)}:trials`;
  for (let round = 1; round <= total; round += 1) {
    if (ledger.hasRound(phase, round)) continue;
    if (court.mustStop(config.trials.stopMarginSeconds ?? 90)) throw new Adjourned(`trials round ${round}/${total}`);
    const condition = round % 2 === 0 ? "load" : "calm";
    const result = await runRound({ config, targetDir: court.paths.target, files, condition });
    ledger.record({ kind: "round", phase, round, condition, durationMs: result.durationMs, results: result.results, failures: result.failures });
    const failed = Object.entries(result.results).filter(([, status]) => status === "failed").map(([id]) => id);
    const passed = Object.keys(result.results).length - failed.length;
    const note = failed.length === 0 ? "all passed" : `${failed.length} failed: ${failed.slice(0, 4).map(shortName).join("; ")}`;
    log.write("trials", `round ${round}/${total} (${condition}) ${passed} passed in ${(result.durationMs / 1000).toFixed(0)}s, ${note}`);
  }
  return { rounds: total };
}

export function shortName(testId) {
  const [file, name = ""] = testId.split(" › ");
  const base = file.split("/").at(-1);
  const shown = name.length > 70 ? name.slice(0, 67) + "..." : name;
  return `${base} › ${shown}`;
}

export function buildEvidence(rounds, maxSuspects) {
  const outcomes = tally(rounds);
  const all = Object.entries(outcomes).map(([testId, o]) => {
    const runs = o.passes + o.failures;
    return { testId, runs, ...o, class: classify(o), interval: wilson(o.failures, runs) };
  });
  const suspects = all
    .filter((t) => t.class !== "steady")
    .sort((a, b) => b.failures / b.runs - a.failures / a.runs)
    .slice(0, maxSuspects);
  return { tests: all.length, steady: all.filter((t) => t.class === "steady").length, suspects };
}

/** Every trial round on record, from every sitting: evidence builds up over the night and across nights. */
export function trialRounds(ledger) {
  return ledger.entries().filter((e) => e.kind === "round" && e.phase.endsWith(":trials"));
}

async function evidence(court) {
  const rounds = trialRounds(court.ledger);
  const found = buildEvidence(rounds, court.config.fix.maxSuspects ?? 5);
  const flaky = found.suspects.filter((t) => t.class === "flaky");
  const broken = found.suspects.length - flaky.length;
  const charges = flaky.map((t) => `${shortName(t.testId)} failed ${t.failures}/${t.runs}`).join("; ");
  const summary = flaky.length === 0 ? "no test failed some rounds and passed others" : `${flaky.length} flaky: ${charges}`;
  court.log.write("evidence", `${found.tests} tests over ${rounds.length} rounds on record; ${summary}; ${broken} failing every round`);
  const brief = JSON.stringify({
    rounds: rounds.length,
    suspects: found.suspects.map(({ testId, runs, failures, failuresUnderLoad, failuresCalm, excerpts, class: c }, n) => ({
      n,
      testId,
      runs,
      failures,
      failuresUnderLoad,
      failuresCalm,
      class: c,
      excerpts: excerpts.map((e) => e.slice(0, 400))
    }))
  });
  return { ...found, brief };
}

/** Read the analyst's answer: the JSON object in it, or nothing if it gave none. */
export function readIndictment(text) {
  const start = typeof text === "string" ? text.indexOf("{") : -1;
  const end = typeof text === "string" ? text.lastIndexOf("}") : -1;
  if (start < 0 || end <= start) return [];
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    return Array.isArray(parsed.cases) ? parsed.cases : [];
  } catch {
    return [];
  }
}

function caseId(testId) {
  return testId.replaceAll(/[^a-zA-Z0-9]+/g, "-").replaceAll(/(^-|-$)/g, "").slice(0, 80).toLowerCase();
}

/** The fixes on record for a sitting. Later steps read them here, never from a model's answer. */
function fixesOnRecord(ledger, sitting) {
  return ledger.entries().filter((e) => e.kind === "fix" && e.sitting === sitting).map((e) => e.fix);
}

const isTrue = (value) => value === true || String(value).toLowerCase() === "true";

const squash = (text) => String(text ?? "").replaceAll(/\s+/g, " ").trim();

/** The analyst names a suspect by its number in the brief, or by its test id, possibly shortened. */
function sameSuspect(charge, suspect, allSuspects) {
  const n = Number(charge.n);
  if (Number.isInteger(n) && allSuspects[n]?.testId === suspect.testId) return true;
  const named = squash(charge.testId);
  return named !== "" && (named === squash(suspect.testId) || (named.length > 20 && squash(suspect.testId).includes(named)));
}

/**
 * Match the analyst's charges to tests the ledger knows. The analyst only chooses among real
 * suspects: names, paths and patch files all come from the record.
 */
function chargedSuspects(court, sitting, indictment) {
  const { config, ledger } = court;
  const all = buildEvidence(trialRounds(ledger), config.fix.maxSuspects ?? 5).suspects;
  const suspects = all.filter((s) => s.class === "flaky");
  // one attempt per test: a fix that failed is reported, not retried every sitting
  const fixedBefore = new Set(ledger.entries().filter((e) => e.kind === "fix" && e.sitting !== sitting).map((e) => e.fix.testId));
  const charges = readIndictment(indictment).filter((c) => isTrue(c.fixable) && String(c.verdict).toLowerCase() === "flaky");
  return suspects
    .filter((s) => !fixedBefore.has(s.testId))
    .flatMap((s) => {
      const charge = charges.find((c) => sameSuspect(c, s, all));
      return charge ? [{ ...s, hypothesis: String(charge.hypothesis ?? "").slice(0, 300) }] : [];
    })
    .slice(0, config.fix.maxCases);
}

async function fix(court, { sitting: given, indictment }) {
  const { config, ledger, log, paths } = court;
  const sitting = sittingNumber(given);
  const charged = chargedSuspects(court, sitting, indictment);
  const decided = readIndictment(indictment);
  log.write("indictment", decided.length === 0 ? "the analyst gave no verdicts" : decided.map((c) => `#${c.n ?? "?"} ${c.verdict}${isTrue(c.fixable) ? ", fixable" : ""}`).join("; "));
  for (const suspect of charged) {
    const id = caseId(suspect.testId);
    if (fixesOnRecord(ledger, sitting).some((f) => f.caseId === id)) continue;
    if (process.env.TIRION_BIN && court.mustStop(config.fix.timeoutSeconds + 60)) throw new Adjourned(`the fix for ${shortName(suspect.testId)}`);
    log.write("fix", `Tirion is working on ${shortName(suspect.testId)} (${suspect.hypothesis})`);
    const patchFile = join(paths.runs, court.night, "patches", `sitting-${sitting}-${id}.diff`);
    const answer = await askTirion({ suspect, targetDir: paths.target, patchFile, timeoutSeconds: config.fix.timeoutSeconds });
    const result = { caseId: id, testId: suspect.testId, hypothesis: suspect.hypothesis, ...answer, patchFile: answer.ok ? patchFile : null };
    ledger.record({ kind: "fix", sitting, caseId: id, fix: result });
    log.write("fix", answer.ok ? `Tirion changed ${answer.linesChanged} lines for ${shortName(suspect.testId)}` : `no fix for ${shortName(suspect.testId)}: ${answer.reason}`);
  }
  if (charged.length === 0) log.write("fix", "nothing to fix this sitting");
  return { fixes: fixesOnRecord(ledger, sitting) };
}

async function retrialRounds(court, { sitting, fix: f }) {
  const { config, ledger, log, paths } = court;
  const phase = `sitting-${sitting}:retrial:${f.caseId}`;
  const file = f.testId.split(" › ")[0];
  const total = config.retrial.rounds;
  const missing = Array.from({ length: total }, (_, i) => i + 1).filter((round) => !ledger.hasRound(phase, round));
  if (missing.length === 0) return true;
  await resetTarget(paths.target);
  if (!(await applyPatch(paths.target, inside(paths.runs, f.patchFile)))) {
    log.write("retrial", `the patch for ${shortName(f.testId)} no longer applies`);
    return false;
  }
  try {
    for (const round of missing) {
      if (court.mustStop(config.trials.stopMarginSeconds ?? 90)) throw new Adjourned(`retrial round ${round}/${total} of ${shortName(f.testId)}`);
      const condition = round % 2 === 0 ? "load" : "calm";
      const outcome = await runRound({ config, targetDir: paths.target, files: [file], condition });
      const status = outcome.results[f.testId] ?? "missing";
      ledger.record({ kind: "round", phase, round, condition, durationMs: outcome.durationMs, results: { [f.testId]: status }, failures: outcome.failures });
      if (round % 10 === 0 || status !== "passed") log.write("retrial", `${shortName(f.testId)} with the fix: round ${round}/${total} (${condition}) ${status}`);
    }
  } finally {
    await resetTarget(paths.target);
  }
  return true;
}

function beforeAndAfter(ledger, sitting, f) {
  const before = tally(trialRounds(ledger))[f.testId] ?? { passes: 0, failures: 0 };
  const after = tally(ledger.rounds(`sitting-${sitting}:retrial:${f.caseId}`))[f.testId] ?? { passes: 0, failures: 0 };
  const b = { failures: before.failures, runs: before.passes + before.failures };
  const a = { failures: after.failures, runs: after.passes + after.failures };
  return { caseId: f.caseId, testId: f.testId, before: b, after: a, p: fisherImprovement(b, a) };
}

async function retrialResults(court, sitting) {
  const results = [];
  for (const f of fixesOnRecord(court.ledger, sitting).filter((x) => x.ok)) {
    if (await retrialRounds(court, { sitting, fix: f })) results.push(beforeAndAfter(court.ledger, sitting, f));
  }
  return results;
}

async function retrial(court, { sitting }) {
  return { results: await retrialResults(court, sittingNumber(sitting)) };
}

async function report(court, { sitting: given, verdict }) {
  const { paths, log, night } = court;
  const sitting = sittingNumber(given);
  const plan = planFor(court, sitting);
  const rounds = trialRounds(court.ledger);
  const evidenceNow = { rounds: rounds.length, suspects: buildEvidence(rounds, court.config.fix.maxSuspects ?? 5).suspects };
  const retrials = fixesOnRecord(court.ledger, sitting)
    .filter((f) => f.ok)
    .map((f) => beforeAndAfter(court.ledger, sitting, f));
  const nightDir = join(paths.runs, night);
  writeText(join(nightDir, `sitting-${sitting}.md`), renderSitting({ night, sitting, files: plan.files, evidence: evidenceNow, fixes: fixesOnRecord(court.ledger, sitting), retrials, verdict: String(verdict ?? "") }));
  writeText(join(nightDir, "morning-report.md"), renderMorningReport({ night, ledger: court.ledger, runsDir: nightDir, config: court.config }));
  log.write("report", `sitting ${sitting} closed; morning report updated at runs/${night}/morning-report.md`);
  return { night, sitting };
}

// ---------------------------------------------------------------------------------------------
// The workflow
// ---------------------------------------------------------------------------------------------

function courtTools(court) {
  const wrap = (name, description, inputSchema, fn) => tool({ name, description, inputSchema, execute: (args) => fn(court, args) });
  const bySitting = { sitting: "number" };
  return [
    wrap("docket", "Prepare the target and pick this sitting's test files.", bySitting, docket),
    wrap("trials", "Run the docket's test files repeatedly, calm and under load.", bySitting, trials),
    wrap("evidence", "Fold the trial record into per-test numbers.", bySitting, evidence),
    wrap("fix", "Have Tirion fix each charged test.", { sitting: "number", indictment: "string" }, fix),
    wrap("retrial", "Put each fix on trial again.", bySitting, retrial),
    wrap("report", "Write the sitting's record and the morning report.", { sitting: "number", verdict: "string" }, report)
  ];
}

const ANALYST = (model) => ({
  id: "analyst",
  name: "Flake analyst",
  instructions: [
    "You read the evidence on tests that failed during repeated runs of a test suite.",
    "For each suspect decide: 'flaky' (fails some runs, passes others, from timing, ordering, shared state or a leaked resource),",
    "'broken' (fails every run: a real bug or a setup problem), or 'environment' (fails because of the machine, such as a missing tool).",
    "Mark fixable true for each flaky test that failed at least twice: the fixer reads the code itself, so the excerpt only has to point at the test.",
    "Give a one-sentence hypothesis for each, based only on the excerpts and the calm/load split.",
    'Answer with JSON only, one case per suspect, using its number n from the evidence:',
    '{"cases":[{"n":0,"testId":"...","verdict":"flaky|broken|environment","fixable":true,"hypothesis":"..."}]}'
  ].join(" "),
  model: model.id,
  tools: []
});

const CLERK = (model) => ({
  id: "clerk",
  name: "Court clerk",
  instructions:
    "Write the judgement for a night of flaky-test trials in at most five sentences of plain English. Use the numbers exactly. Say plainly what failed or could not be fixed. Do not claim a fix works unless its retrial numbers show it.",
  model: model.id,
  tools: []
});

export function courtWorkflow(model) {
  return defineWorkflow({
    id: "flake-court-sitting",
    name: "Flake Court sitting",
    steps: [
      inputStep(),
      toolStep("docket", "docket", { arguments: { sitting: "{{input.sitting}}" }, retry: { maxAttempts: 2, backoffMs: 5_000 } }),
      toolStep("trials", "trials", { arguments: { sitting: "{{input.sitting}}" } }),
      toolStep("evidence", "evidence", { arguments: { sitting: "{{input.sitting}}" } }),
      agentStep("indictment", ANALYST(model), {
        input: "Decide each suspect. EVIDENCE: {{nodes.evidence.content.brief}}"
      }),
      toolStep("fix", "fix", { arguments: { sitting: "{{input.sitting}}", indictment: "{{nodes.indictment.content}}" } }),
      toolStep("retrial", "retrial", { arguments: { sitting: "{{input.sitting}}" } }),
      agentStep("verdict", CLERK(model), {
        input:
          "Evidence: {{nodes.evidence.content.brief}}\nFixes by Tirion: {{nodes.fix.content.fixes}}\nRetrials (before and after the fix, p = chance the improvement is luck): {{nodes.retrial.content.results}}"
      }),
      toolStep("report", "report", { arguments: { sitting: "{{input.sitting}}", verdict: "{{nodes.verdict.content}}" } }),
      outputStep("final", { inputFrom: "nodes.report.content" })
    ]
  }).workflow;
}

// ---------------------------------------------------------------------------------------------
// Checkpoints on disk
// ---------------------------------------------------------------------------------------------

export function checkpointFile(court) {
  return join(court.paths.state, "checkpoint.json");
}

export function readCheckpoint(court) {
  const file = checkpointFile(court);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, "utf8"));
}

export function checkpointSaver(court) {
  const file = checkpointFile(court);
  return (event) => {
    if (event.kind !== "workflow.checkpointed") return;
    const { checkpoint } = event;
    writeFileSync(`${file}.tmp`, JSON.stringify({ workflowRunId: event.workflowRunId, savedAt: new Date().toISOString(), checkpoint }));
    renameSync(`${file}.tmp`, file);
    const done = checkpoint.completedNodeIds ?? [];
    court.log.write("checkpoint", `${checkpoint.phase} after ${done.at(-1) ?? "start"}; next: ${(checkpoint.nextNodeIds ?? []).join(", ") || "none"}`);
  };
}

export function createRunner(court) {
  const tools = new ToolRegistry();
  for (const definition of courtTools(court)) tools.register(definition);
  const runtime = new OmegaRuntime({ tools, providers: new ProviderRegistry().register(court.model) });
  return new AgentWorkflowRunner({ runtime, agents: [ANALYST(court.model), CLERK(court.model)], onEvent: checkpointSaver(court) });
}
