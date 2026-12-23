// The court record: an append-only file of every trial round. Rounds are keyed by phase and
// number, so a session that restarts after a crash skips the rounds already on record.
//
// The record grows by about 15 MB a night, and GitHub refuses any file over 100 MB, so once the
// open file passes ROTATE_BYTES it is gzipped into a numbered archive beside it and a fresh file
// is started. Reading the record reads every archive in order, then the open file.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const ROTATE_BYTES = Number(process.env.COURT_LEDGER_ROTATE_BYTES ?? 40 * 1024 * 1024);

function parseLines(text) {
  return text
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

export class Ledger {
  constructor(file) {
    this.file = file;
    this.dir = dirname(file);
    this.stem = basename(file).replace(/\.jsonl$/, "");
    mkdirSync(this.dir, { recursive: true });
    this.cache = null;
  }

  archives() {
    const pattern = new RegExp(`^${this.stem}-(\\d{4})\\.jsonl\\.gz$`);
    return readdirSync(this.dir)
      .filter((name) => pattern.test(name))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => join(this.dir, name));
  }

  entries() {
    const size = existsSync(this.file) ? statSync(this.file).size : 0;
    const archives = this.archives();
    const key = `${archives.length}:${size}`;
    if (this.cache?.key === key) return this.cache.entries;
    const archived = archives.flatMap((path) => parseLines(gunzipSync(readFileSync(path)).toString("utf8")));
    const open = size > 0 ? parseLines(readFileSync(this.file, "utf8")) : [];
    const entries = [...archived, ...open];
    this.cache = { key, entries };
    return entries;
  }

  rounds(phase) {
    return this.entries().filter((entry) => entry.kind === "round" && entry.phase === phase);
  }

  hasRound(phase, round) {
    return this.rounds(phase).some((entry) => entry.round === round);
  }

  record(entry) {
    appendFileSync(this.file, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
    if (statSync(this.file).size >= ROTATE_BYTES) this.rotate();
  }

  /** Gzip the open file into the next numbered archive and start a fresh one. */
  rotate() {
    if (!existsSync(this.file) || statSync(this.file).size === 0) return;
    const next = String(this.archives().length + 1).padStart(4, "0");
    const archive = join(this.dir, `${this.stem}-${next}.jsonl.gz`);
    writeFileSync(`${archive}.tmp`, gzipSync(readFileSync(this.file)));
    writeFileSync(archive, readFileSync(`${archive}.tmp`));
    unlinkSync(`${archive}.tmp`);
    writeFileSync(this.file, "");
    this.cache = null;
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
