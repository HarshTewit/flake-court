# Flake Court

**A night crew of AI agents that puts flaky tests on trial while you sleep.**

Every team has a test that fails one run in twenty. Nobody can reproduce it in the afternoon, so it gets a retry, then a skip, then forgotten. Finding it takes hundreds of runs on a busy machine, and fixing it takes proof that the fix worked. Both need hours, and the night has hours to spare.

Flake Court works the night shift:

1. **Trials.** Runs your test files again and again, alternating a calm machine with a "pressure chamber" that keeps every CPU core busy, the way a crowded CI runner does. Every result goes on record.
2. **Evidence.** Folds the record into numbers per test: failed 7 of 40 runs, 6 of them under load, 95% range 7% to 32%.
3. **Indictment.** An analyst agent reads the failures and charges the flaky tests worth fixing, with a one-line hypothesis each.
4. **Fix.** Tirion, Sonar's coding agent, gets the evidence and fixes the cause. No retries, no skips, no bigger timeouts.
5. **Retrial.** The fix goes back on trial for many more rounds under load. A fix counts as proven only when the drop in failures is very unlikely to be luck (one-sided Fisher exact test, p < 0.05).
6. **Morning report.** What was caught, what was fixed and proven, and what went wrong, with patches ready for a pull request.

The whole night is an [Omega](https://github.com/future-agi/omega) workflow. Each step's checkpoint is on disk before the next one starts, so you can pull the plug at any moment and the next shift picks up where the last one died.

## How the pieces fit

```mermaid
flowchart LR
    subgraph Omega workflow, checkpointed after every step
      D[docket] --> T[trials] --> E[evidence] --> I[indictment<br/>analyst agent] --> F[fix<br/>Tirion] --> R[retrial] --> V[verdict<br/>clerk agent] --> M[morning report]
    end
    T -. every round .-> L[(ledger.jsonl)]
    R -. every round .-> L
    F -. patch .-> P[runs/&lt;night&gt;/patches]
    S[SonarQube Cloud] -. quality gate on this repo .-> Repo[(flake-court)]
```

| Tool | Its job here |
|---|---|
| **Omega** | Runs the crew as a durable workflow: tool steps for the trials, agent steps for the analyst and the clerk, a checkpoint after every step, resume after a crash. |
| **Tirion** | The fixer. The `fix` step calls `tirion --prompt` headless in the target's working copy with the evidence; the court keeps the diff as a patch and puts the working copy back. |
| **SonarQube Cloud** | Guards Flake Court's own code: the quality gate must pass on `main`. |
| **Gemini** | The model behind the analyst, the clerk and Tirion, on the free tier. |

## Try it in a minute

No key and nothing to install beyond Node.js 22.18 or later. The demo target in `examples/demo-target` has one test that waits on a timer instead of on the work it checks.

```sh
npm ci --ignore-scripts
npm run demo
cat runs/*/morning-report.md
```

Without a Gemini key, the analyst and the clerk are stand-ins that decide from the numbers alone, and without Tirion installed the fix step says so in the report. With both, the same run fixes the test.

## Pull the plug

```sh
npm run shift -- --minutes 20 --config examples/demo.config.json
# press Ctrl-C (or kill -9 the process) in the middle of the trials
npm run shift -- --minutes 20 --config examples/demo.config.json
```

The second shift logs `resuming sitting 0 at trials (process was killed)` and carries on from the next round. `test/pull-the-plug.test.mjs` does the same with `SIGKILL` and checks that no round ran twice.

## Results

**simlock, night of Dec 22** ([morning report](runs/2026-12-22/morning-report.md), [log](runs/night-shift.log)). Shifts ran on their own from 2:05 to 9:02 AM IST, after a first shift from 11:12 PM to midnight: 1,096 trial rounds, 519,992 test runs, 9,652 tests watched.

- `lease-files.test.ts`, the test simlock's maintainers had reported in [#2759](https://github.com/callstackincubator/simlock/issues/2759): failed 81 of 1,096 runs, 78 of them under load.
- `structure.repo.test.ts`: timed out 8 of 46 runs, all under load. Tirion's patch only raised the time limit, so the report says "time limit raised", not "fixed".
- `dispatcher-usage.test.ts`: failed once in 46 runs. Tirion changed real code and the retrial passed 200 of 200, but one failure before is too little to prove a fix: "not proven".
- The maintainers fixed lease-files the same day ([f8e3db4](https://github.com/callstackincubator/simlock/commit/f8e3db405116a649c684753e46d19d068f07aefd)). The court put that commit on trial under the same load: 0 failures in 356 runs (p < 0.0001). See [cases/simlock-after-fix](cases/simlock-after-fix).

**Other projects, Dec 23** (case hearings, read-only toward each project):

- [podium](https://github.com/eengelking/podium): the Markdown "stays linear on pathological input" test, reported flaky in podium's issue #1754 that morning, failed 18 of 30 load rounds and 0 of 30 calm ones. See [cases/podium](cases/podium).
- [gemini-cli](https://github.com/google-gemini/gemini-cli), core package: 6,274 tests over 8 rounds, no flaky test found. See [cases/gemini-cli](cases/gemini-cli).

What went wrong: GitHub's schedule never fired on time, so long runs now start each other shift by shift. The 7:30 to 8:16 AM shift's record was refused because the ledger passed GitHub's 100 MB file limit; its log lines are restored from GitHub's job log in [runs/2026-12-22](runs/2026-12-22/lost-shift-0730-from-github-job-log.txt), and the ledger now rotates into gzipped archives.

## The night shift on GitHub Actions

`.github/workflows/night-shift.yml` runs 50-minute shifts. Start it by hand with an end time (`until`) and each shift starts the next one until then; GitHub's own schedule can also start it once `night-shift.on` is in the repository, though last night GitHub delivered those hours late. Each shift resumes from the checkpoint the previous one committed to `state/`, and commits the night's record to `runs/`. It needs one repository secret, `GEMINI_API_KEY`.

`.github/workflows/case-hearing.yml` does the same for another project: each case is a folder under `cases/` with its own `court.config.json`, ledger and log.

Tonight's target is [simlock](https://github.com/callstackincubator/simlock), Callstack's open-source control plane for iOS simulators and Android emulators, pinned to one commit in `court.config.json`. Its maintainers have an open report of a test in `src/daemon/lease-files.test.ts` that fails on loaded Linux runners.

To point the court at your own project, edit `court.config.json`: the repository and commit, the install command, the test command (any runner that writes a Jest or Vitest JSON report), and the test files to try.

## What's in the record

| Path | What it holds |
|---|---|
| `runs/night-shift.log` | One numbered, timestamped line for every round, checkpoint, fix and restart |
| `runs/<night>/morning-report.md` | The report for the night |
| `runs/<night>/sitting-<n>.md` | Each sitting's evidence, fixes, retrials and the clerk's judgement |
| `runs/<night>/patches/` | Tirion's fixes, as diffs against the pinned commit |
| `state/checkpoint.json` | The last Omega checkpoint |
| `state/ledger.jsonl` | Every round's results, the court's source of truth; older rounds are gzipped into `ledger-0001.jsonl.gz` and on |

## Rules the court keeps

- A fix that adds a retry, skips a test or only raises a timeout is refused in the fixer's instructions.
- The report claims nothing the ledger doesn't show. A fix is "fixed" only with zero failures in retrial and p < 0.05.
- Commands come from `court.config.json`, never from a model's answer.
- Upstream pull requests are opened by a person, from the patches in `runs/`.

## Project documents

- [Product requirements (PRD)](docs/PRD.md)
- [Pitch deck](docs/pitch-deck.md)
- [Architecture](docs/architecture.md)
- [Demo video script](docs/demo-script.md)
- [Submission text](docs/submission.md)

## AI tools used

- **Tirion** fixes the flaky tests at run time, inside the night shift.
- **Gemini** (through Omega and Tirion) is the model for the analyst, the clerk and Tirion.
- **Claude Code** (Anthropic) helped write Flake Court's own code and these documents.

## License

MIT
