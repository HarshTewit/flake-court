# Flake Court: product requirements

## Problem

A flaky test passes and fails on the same code. Teams lose time to it three ways:

- **Trust.** Once red builds are "probably the flake", real failures get rerun and merged too.
- **Time.** Every flaky failure costs a rerun, a CI queue slot and someone's attention.
- **Diagnosis.** A test that fails one run in twenty rarely fails while someone is watching. Reproducing it takes hundreds of runs, usually on a loaded machine, and proving a fix takes hundreds more.

The usual answers are retries and quarantine. Both hide the flake and keep the cause.

## Who it's for

- **Maintainers of open-source projects** whose CI runs on shared, busy runners. Simlock, tonight's target, has open issues for tests that fail only on loaded Linux and Windows runners.
- **Engineering teams with a "known flaky" list** that never gets shorter.
- **The engineer on call for CI**, who needs a list of real flakes with evidence in the morning, not a dashboard of red.

## Goals

1. Find flaky tests with evidence a maintainer will accept: how many runs, how many failures, under what conditions.
2. Fix the cause, never the symptom.
3. Prove each fix with a retrial, and say plainly when a fix is unproven or failed.
4. Run unattended all night and survive being killed at any point.
5. Hand a person a short morning report and ready patches.

## Non-goals

- Opening pull requests or issues upstream by itself. A person reviews the patch and opens the PR.
- Retrying or quarantining tests.
- Replacing CI. The court runs beside it, on time CI doesn't use.

## User stories

- As a maintainer, I point the court at my repository and a list of test files, and in the morning I know which tests are flaky and how flaky.
- As a maintainer, I get a patch per flaky test, with the numbers before and after, so I can review and send it.
- As the person running the court, I can stop it, restart it or lose the machine, and no night's work is lost.
- As a skeptic, I can read the ledger and check every number in the report.

## Requirements

| # | Requirement | How Flake Court meets it |
|---|---|---|
| R1 | Run chosen tests repeatedly, calm and under CPU load | `trials` step; the pressure chamber keeps 3 busy threads per core |
| R2 | Record every test result per round | `state/ledger.jsonl`, append-only |
| R3 | Separate flaky from broken | `classify`: failed some runs and passed others, or failed every run |
| R4 | Explain each suspect | Analyst agent, one hypothesis per test from the failure excerpts |
| R5 | Fix the cause | Tirion, with rules against retries, skips and timeout-only changes |
| R6 | Prove the fix | Retrial under load; Fisher exact test against the trial record |
| R7 | Survive a crash | Omega checkpoint after every step; ledger makes long steps resumable |
| R8 | Run all night unattended | Hourly GitHub Actions shifts, each resuming the last |
| R9 | Report honestly | Morning report built from the ledger; a "what went wrong" section is always there |
| R10 | Keep its own code clean | SonarQube Cloud quality gate on `main` |

## Success metrics

- **Caught:** flaky tests found per night, with a 95% range on each failure rate.
- **Proven fixes:** fixes with zero retrial failures and p < 0.05.
- **Precision:** share of the court's flaky verdicts that a maintainer agrees with.
- **Lost work after a crash:** at most one round.
- **Morning read time:** under two minutes.

## Risks

| Risk | What the court does about it |
|---|---|
| A flake too rare to catch in one night | Keeps the ledger across nights; the 95% range says how rare it could be |
| The fix hides the flake instead of fixing it | Fixer rules, plus a human review of every patch before it goes upstream |
| The model gets the cause wrong | The retrial decides, not the model |
| The free model tier is rate-limited | Few model calls per sitting (analyst, Tirion, clerk); trials need no model |
| The target's tests need a Mac or a device | Docket lists only the files that run on Linux |
