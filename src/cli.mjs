#!/usr/bin/env node
// Flake Court from the command line.
//
//   node src/cli.mjs shift [--minutes 25] [--config court.config.json]
//       Work until the shift ends: resume the sitting in state/checkpoint.json if one is open,
//       otherwise open the next sitting. Safe to kill at any moment; the next shift resumes.
//   node src/cli.mjs status
//       Print where the court stands.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { courtWorkflow, createCourt, createRunner, readCheckpoint } from "./court.mjs";
import { nightOf } from "./log.mjs";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    minutes: { type: "string", default: "25" },
    config: { type: "string", default: "court.config.json" },
    root: { type: "string", default: process.cwd() }
  }
});

const root = resolve(values.root);
const config = JSON.parse(readFileSync(resolve(root, values.config), "utf8"));
const command = positionals[0] ?? "shift";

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

async function shift(minutes) {
  const deadline = Date.now() + minutes * 60_000;
  const court = createCourt({ root, config, deadline });
  const { log, ledger } = court;

  // Pull the plug: the checkpoint and the ledger are already on disk, so just say so and stop.
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      log.write("system", `${signal} received: plug pulled mid-step; the next shift resumes from the last checkpoint`);
      process.exit(signal === "SIGINT" ? 130 : 143);
    });
  }

  log.write("system", `shift starts: ${minutes} minutes, model ${court.model.id}, Tirion ${process.env.TIRION_BIN ? "ready" : "not installed"}`);
  const runner = createRunner(court);
  const workflow = courtWorkflow(court.model);

  while (!court.mustStop(120)) {
    const saved = readCheckpoint(court);
    const state = courtState(court);
    let result;
    if (isOpen(saved)) {
      const { input } = saved.checkpoint.state;
      const key = `sitting-${input.sitting}`;
      const interrupted = saved.checkpoint.phase !== "failed";
      if (interrupted) ledger.record({ kind: "session", event: "resumed-after-crash", sitting: input.sitting });
      log.write("system", `resuming sitting ${input.sitting} at ${saved.checkpoint.nextNodeIds?.join(", ") || "the step that stopped"} (${interrupted ? "process was killed" : "last shift adjourned"})`);
      result = await runner.resume(workflow, { input }, { checkpoint: saved.checkpoint });
      state.failures[key] = result.status === "failed" ? (state.failures[key] ?? 0) + 1 : 0;
    } else {
      const sitting = state.nextSitting;
      state.nextSitting = sitting + 1;
      saveCourtState(court, state);
      result = await runner.run(workflow, { input: { night: nightOf(), sitting } });
    }

    if (result.status === "succeeded") {
      log.write("system", `sitting finished in ${result.supersteps} steps`);
      saveCourtState(court, state);
      continue;
    }
    const failedStep = result.steps.find((s) => s.status === "failed");
    const error = failedStep?.error;
    const reason = typeof error === "string" ? error : (error?.message ?? JSON.stringify(failedStep?.output ?? error ?? {}).slice(0, 300));
    if (String(reason).includes("ADJOURNED")) {
      ledger.record({ kind: "session", event: "adjourned", step: failedStep?.nodeId });
      log.write("system", `adjourned during ${failedStep?.nodeId}; the next shift picks it up`);
      saveCourtState(court, state);
      break;
    }
    const saved2 = readCheckpoint(court);
    const key = `sitting-${saved2?.checkpoint.state.input.sitting}`;
    log.write("system", `step ${failedStep?.nodeId} failed: ${String(reason).slice(0, 300)}`);
    if ((state.failures[key] ?? 0) >= 2) {
      log.write("system", `${key} failed three times; setting it aside and opening the next sitting`);
      writeFileSync(join(court.paths.state, "checkpoint.json"), JSON.stringify({ checkpoint: { phase: "finished", nextNodeIds: [] }, setAside: key }));
    } else {
      state.failures[key] = (state.failures[key] ?? 0) + 1;
    }
    saveCourtState(court, state);
  }
  log.write("system", `shift ends; ${Math.max(0, Math.round(court.timeLeft() / 60_000))} minutes were left`);
}

function status() {
  const court = createCourt({ root, config, deadline: Date.now() });
  const saved = readCheckpoint(court);
  const state = courtState(court);
  console.log(`next sitting: ${state.nextSitting}`);
  console.log(saved ? `checkpoint: ${saved.checkpoint.phase}, next ${saved.checkpoint.nextNodeIds?.join(", ") || "none"}` : "checkpoint: none");
  console.log(`ledger entries: ${court.ledger.entries().length}`);
}

if (command === "shift") await shift(Number(values.minutes));
else if (command === "status") status();
else {
  console.error(`unknown command: ${command}`);
  process.exit(2);
}
// keep the process from waiting on idle handles once the shift is over
process.exit(0);
