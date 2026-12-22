// The court record: an append-only file of every trial round. Rounds are keyed by phase and
// number, so a session that restarts after a crash skips the rounds already on record.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

export class Ledger {
  constructor(file) {
    this.file = file;
    mkdirSync(dirname(file), { recursive: true });
  }

  entries() {
    if (!existsSync(this.file)) return [];
    return readFileSync(this.file, "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "")
      .flatMap((line) => {
        try {
          return [JSON.parse(line)];
        } catch {
          return []; // a line cut short by a crash mid-write is ignored, and that round runs again
        }
      });
  }

  rounds(phase) {
    return this.entries().filter((entry) => entry.kind === "round" && entry.phase === phase);
  }

  hasRound(phase, round) {
    return this.rounds(phase).some((entry) => entry.round === round);
  }

  record(entry) {
    appendFileSync(this.file, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
  }
}

function addOutcome(outcomes, round, testId, status) {
  outcomes[testId] ??= { passes: 0, failures: 0, failuresUnderLoad: 0, failuresCalm: 0, excerpts: [] };
  const outcome = outcomes[testId];
  if (status === "passed") {
    outcome.passes += 1;
    return;
  }
  if (status !== "failed") return;
  outcome.failures += 1;
  if (round.condition === "load") outcome.failuresUnderLoad += 1;
  else outcome.failuresCalm += 1;
  const excerpt = round.failures?.[testId];
  if (excerpt && outcome.excerpts.length < 3) outcome.excerpts.push(excerpt);
}

/** Fold rounds into per-test outcomes: { [testId]: { passes, failures, load, calm, excerpts } } */
export function tally(rounds) {
  const outcomes = {};
  for (const round of rounds) {
    for (const [testId, status] of Object.entries(round.results ?? {})) addOutcome(outcomes, round, testId, status);
  }
  return outcomes;
}
