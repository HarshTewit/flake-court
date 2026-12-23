---
marp: true
theme: default
paginate: false
---

# Flake Court

### A night crew of AI agents that puts flaky tests on trial while you sleep

WeMakeDevs Night Shift · built with Tirion, Omega and SonarQube Cloud

---

## The problem

- A flaky test passes and fails on the same code.
- It fails one run in twenty, on a busy CI runner, never while you watch.
- Teams add a retry, then a skip, then forget it. The cause stays in the code.
- Finding a flake takes hundreds of runs. Proving a fix takes hundreds more.

**That's a night's work, and nobody wants it.**

---

## The idea

Give the night to a court.

| Step | Who | What happens |
|---|---|---|
| Trials | Omega tool step | Run the tests again and again, calm and under load |
| Evidence | Omega tool step | Failure counts and a 95% range for every test |
| Indictment | Analyst agent | Charge the flaky ones, with a hypothesis each |
| Fix | **Tirion** | Fix the cause in the code |
| Retrial | Omega tool step | Put the fix on trial again, under load |
| Verdict | Clerk agent | Judge from the numbers, say what failed |

---

## Why it needs the night

- A 5% flake needs about 60 clean runs before "never failed" means anything.
- A fix needs a few hundred runs under load to be proven.
- On a laptop at 3 PM that's an afternoon gone. At 3 AM it's free.

The 6-hour run log is the work itself.

---

## The pressure chamber

Most flakes only fail on a loaded machine: a test waits 25 ms for work that takes 30 when the CPU is busy.

The court alternates rounds:

- **calm**: the machine as it is
- **load**: three busy threads per core, like a crowded CI runner

The report says how many failures came under load, which is usually the first clue to the cause.

---

## How the tools work together

- **Omega** runs the night as one durable workflow: a checkpoint after every step, resume after a crash, agent steps with no tools so they can't run anything.
- **Tirion** is the fixer. Omega hands it the evidence, Tirion changes the code, and the court keeps the diff as a patch.
- **SonarQube Cloud** keeps the court's own code clean: the quality gate must pass on `main`.
- **Gemini** (free tier) is the model behind the analyst, the clerk and Tirion.

---

## Pull the plug

- Every step's checkpoint is on disk before the next step starts.
- Long steps keep their own progress in an append-only ledger.
- Kill the process mid-trial and restart it: it resumes at the next round, and no round runs twice.
- The test suite does exactly that with `SIGKILL`.

---

## Honest by design

- A fix counts as **proven** only with zero failures in retrial and p < 0.05 (Fisher exact test).
- Retries, skips and timeout-only changes are against the fixer's rules. When Tirion raised a time limit anyway, the report called it "time limit raised", not "fixed".
- The morning report is built from the ledger, and always has a "What went wrong" section.
- Nothing goes upstream without a person: the court writes patches, a maintainer opens the PR.

---

## Tonight's target: simlock

- Callstack's open-source control plane for iOS simulators and Android emulators.
- Its maintainers have open reports of tests that fail only on loaded runners, including one in `lease-files.test.ts` on Linux.
- Pinned to commit `43671ce`, the day before the maintainers' fix.

**Night of Dec 22:** 1,096 trial rounds, 519,992 test runs, 9,652 tests watched, shifts running on their own from 2:05 to 9:02 AM IST.

- `lease-files.test.ts`: failed **81 of 1,096** runs, 78 of them under load.
- `structure.repo.test.ts`: timed out 8 of 46 runs, all under load.
- Then the court put the maintainers' own fix (`f8e3db4`) on trial under the same load: **0 of 356** runs failed (p < 0.0001).

---

## Beyond one project

- **podium:** its Markdown speed test, reported flaky on Dec 23, failed **18 of 30** load runs and **0 of 30** calm runs.
- **Google's gemini-cli:** 6,274 core tests over 8 rounds, no flaky test found. A quiet night is a result too.
- Each project is a folder under `cases/` with its own config, ledger and log.

---

## Would a real team leave it running?

- Runs on GitHub Actions in shifts that start each other, one secret to set up.
- Costs nothing on Gemini's free tier; the trials need no model at all.
- Points at any project whose test runner writes a Jest or Vitest JSON report.
- Gives back a two-minute read and ready patches, not another dashboard.

---

## What's next

- Run across nights and keep a flake history per test.
- More runners: pytest, Go, JUnit XML.
- Open a draft PR per proven fix, for a maintainer to review.
- Bisect: find the commit that made a test flaky.

---

# Flake Court

**Your flaky tests, tried overnight. Verdicts with your coffee.**

github.com/HarshTewit/flake-court
