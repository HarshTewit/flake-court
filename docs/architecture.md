# Architecture

## One sitting

A sitting is one run of the Omega workflow `flake-court-sitting` over one batch of test files.

| Step | Kind | Input | Output | Resumable how |
|---|---|---|---|---|
| `input` | input | `{ night, sitting }` | | |
| `docket` | tool | sitting | the batch of files | clones and installs once; a marker file skips it next time |
| `trials` | tool | files | round count | each round is in the ledger; a resumed step skips recorded rounds |
| `evidence` | tool | sitting | suspects, with excerpts | pure function of the ledger |
| `indictment` | agent, no tools | evidence | JSON: verdict, fixable, hypothesis per test | checkpointed after it answers |
| `fix` | tool | indictment | fixes, each with a patch file | each fix is in the ledger; a resumed step skips it |
| `retrial` | tool | fixes | before and after numbers, p | each round is in the ledger |
| `verdict` | agent, no tools | all of the above | the clerk's judgement | checkpointed after it answers |
| `report` | tool | all of the above | sitting record, morning report | rewrites both from the ledger |

`src/court.mjs` defines the workflow, the tools and the two agents.

## Durability

Two layers:

1. **Omega checkpoints.** `AgentWorkflowRunner` takes a checkpoint after every superstep and awaits the `onEvent` handler before it starts the next. The handler writes `state/checkpoint.json` through a temporary file and a rename, so a kill mid-write leaves the previous checkpoint whole. A new shift calls `runner.resume(workflow, { input }, { checkpoint })`.
2. **The ledger.** A checkpoint only exists between steps, and the trials step can run for an hour. Every round is appended to `state/ledger.jsonl` as it finishes, keyed by phase and round number. A resumed step reads the ledger and skips what's done. A line cut short by a crash is ignored, and that one round runs again.

A shift that runs out of time throws `Adjourned` inside the step it's in. The run ends with a `failed` checkpoint, and the next shift resumes it, which re-runs that step from the ledger.

## Shifts

`src/cli.mjs shift --minutes N` loops: resume the open sitting if there is one, otherwise open the next. It stops two minutes before its deadline. `SIGINT` and `SIGTERM` are logged as "plug pulled" and the process exits at once; nothing needs saving, because everything is already on disk.

On GitHub Actions, `night-shift.yml` runs a shift every hour overnight and commits `runs/` and `state/` after each one, so the next shift on a fresh runner resumes from the same place.

## Trials and the pressure chamber

`src/trials.mjs` runs the configured test command once, with the batch's files and a temporary report path, and reads the Jest or Vitest JSON report. Even rounds run under load: `src/pressure.mjs` starts three busy worker threads per CPU core for the length of the round.

## The fixer

`src/tirion.mjs` calls Tirion headless:

```
tirion --prompt "<evidence and rules>" --cd <target> --format result-json --timeout <seconds>
```

Then it saves `git diff` as the patch and resets the working copy with `git checkout -- .` and `git clean -fd`. The retrial applies the patch with `git apply`, runs the rounds, and resets again.

## Statistics

`src/stats.mjs`:

- **Wilson score interval** for each failure rate.
- **One-sided Fisher exact test** for "the fix lowered the failure rate": the chance of seeing this few failures after the fix if it changed nothing.
- **Rule of three, generalised:** how many clean runs it takes before "never failed" means the rate is below a given level.

## Models

With `GEMINI_API_KEY` set, the analyst and the clerk run on `google:gemini-3.5-flash-lite` through Omega's `createProviderFromModel`, with the vendor's extra billed defaults turned off, and Tirion runs on `gemini-3.1-flash-lite` with the same key through a provider profile, so the two draw on separate free-tier daily quotas. Without a key, Omega's `functionModel` plays both agents from the numbers alone, so the whole court can be tried offline.
