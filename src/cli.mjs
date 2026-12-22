#!/usr/bin/env node
// Flake Court from the command line.
//
//   node src/cli.mjs shift [--minutes 25] [--config court.config.json]
//       Work until the shift ends: resume the sitting in state/checkpoint.json if one is open,
//       otherwise open the next sitting. Safe to kill at any moment; the next shift resumes.
//   node src/cli.mjs status
//       Print where the court stands.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { courtWorkflow, createCourt, createRunner, readCheckpoint } from "./court.mjs";
import { nightOf } from "./log.mjs";
import { inside } from "./safety.mjs";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    minutes: { type: "string", default: "25" },
    config: { type: "string", default: "court.config.json" }
  }
});

// The court works in the folder it is started in, and reads its config only from inside it.
const root = process.cwd();
const config = JSON.parse(readFileSync(inside(root, values.config), "utf8"));
const command = positionals[0] ?? "shift";
const minutes = Number(values.minutes);
if (!Number.isFinite(minutes) || minutes <= 0 || minutes > 360) {
  console.error("--minutes must be a number from 1 to 360");
  process.exit(2);
}

function courtState(court) {
  const file = join(court.paths.state, "court.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { nextSitting: 0, failures: {} };
}

function saveCourtState(court, state) {
  writeFileSync(join(court.paths.state, "court.json"), `${JSON.stringify(state, null, 2)}\n`);
}

function isOpen(saved) {
  return saved && saved.checkpoint.phase !== "finished" && (saved.checkpoint.nextNodeIds?.length ?? 0) + (saved.checkpoint.phase === "failed" ? 1 : 0) > 0;
}

function onPlugPulled(log) {
  // Pull the plug: the checkpoint and the ledger are already on disk, so just say so and stop.
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      log.write("system", `${signal} received: plug pulled mid-step; the next shift resumes from the last checkpoint`);
      process.exit(signal === "SIGINT" ? 130 : 143);
    });
  }
}

/** Resume the open sitting, or open the next one. Returns the run and the sitting's key. */
async function sitOnce(court, runner, workflow, state) {
  const saved = readCheckpoint(court);
  if (!isOpen(saved)) {
    const sitting = state.nextSitting;
    state.nextSitting = sitting + 1;
    saveCourtState(court, state);
    return { key: `sitting-${sitting}`, result: await runner.run(workflow, { input: { night: nightOf(), sitting } }) };
  }
  const { input } = saved.checkpoint.state;
  const interrupted = saved.checkpoint.phase !== "failed";
  if (interrupted) court.ledger.record({ kind: "session", event: "resumed-after-crash", sitting: input.sitting });
  const where = saved.checkpoint.nextNodeIds?.join(", ") || "the step that stopped";
  const why = interrupted ? "process was killed" : "the last run stopped at this step";
  court.log.write("system", `resuming sitting ${input.sitting} at ${where} (${why})`);
  return { key: `sitting-${input.sitting}`, result: await runner.resume(workflow, { input }, { checkpoint: saved.checkpoint }) };
}

function failureReason(step) {
  const error = step?.error;
  if (typeof error === "string") return error;
  return error?.message ?? JSON.stringify(step?.output ?? error ?? {}).slice(0, 300);
}

/** Decide what a finished run means for the shift. Returns true when the shift should stop. */
function settle(court, state, { key, result }) {
  if (result.status === "succeeded") {
    state.failures[key] = 0;
    court.log.write("system", `sitting finished in ${result.supersteps} steps`);
    return false;
  }
  const failedStep = result.steps.find((step) => step.status === "failed");
  const reason = failureReason(failedStep);
  if (reason.includes("ADJOURNED")) {
    court.ledger.record({ kind: "session", event: "adjourned", step: failedStep?.nodeId });
    court.log.write("system", `adjourned during ${failedStep?.nodeId}; the next shift picks it up`);
    return true;
  }
  state.failures[key] = (state.failures[key] ?? 0) + 1;
  court.log.write("system", `step ${failedStep?.nodeId} failed: ${reason.slice(0, 300)}`);
  if (state.failures[key] < 3) return false;
  court.log.write("system", `${key} failed three times; setting it aside and ending this shift so a person can look`);
  writeFileSync(join(court.paths.state, "checkpoint.json"), JSON.stringify({ checkpoint: { phase: "finished", nextNodeIds: [] }, setAside: key }));
  return true;
}

async function shift(minutes) {
  const court = createCourt({ root, config, deadline: Date.now() + minutes * 60_000 });
  onPlugPulled(court.log);
  court.log.write("system", `shift starts: ${minutes} minutes, model ${court.model.id}, Tirion ${process.env.TIRION_BIN ? "ready" : "not installed"}`);
  const runner = createRunner(court);
  const workflow = courtWorkflow(court.model);
  let stop = false;
  while (!stop && !court.mustStop(120)) {
    const state = courtState(court);
    stop = settle(court, state, await sitOnce(court, runner, workflow, state));
    saveCourtState(court, state);
  }
  court.log.write("system", `shift ends; ${Math.max(0, Math.round(court.timeLeft() / 60_000))} minutes were left`);
}

function status() {
  const court = createCourt({ root, config, deadline: Date.now() });
  const saved = readCheckpoint(court);
  const state = courtState(court);
  console.log(`next sitting: ${state.nextSitting}`);
  console.log(saved ? `checkpoint: ${saved.checkpoint.phase}, next ${saved.checkpoint.nextNodeIds?.join(", ") || "none"}` : "checkpoint: none");
  console.log(`ledger entries: ${court.ledger.entries().length}`);
}

if (command === "shift") await shift(minutes);
else if (command === "status") status();
else {
  console.error("unknown command: use shift or status");
  process.exit(2);
}
// keep the process from waiting on idle handles once the shift is over
process.exit(0);
