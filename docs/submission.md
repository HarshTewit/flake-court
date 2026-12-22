# Submission text

Text to paste into the WeMakeDevs project page. Fill in the bracketed numbers from the morning report before submitting.

**Project name:** Flake Court

**One line:** A night crew of AI agents that puts flaky tests on trial while you sleep.

**Chore:** Hunting and fixing flaky tests.

**What it does:**
Flake Court runs a project's tests again and again overnight, alternating a calm machine with one where every CPU core is busy, the way a crowded CI runner is. It records every result, finds the tests that pass some runs and fail others, and has an analyst agent charge the ones worth fixing. Tirion fixes the cause (the court's rules forbid retries, skips and timeout-only changes), and the fix goes back on trial for hundreds more runs. A fix counts as proven only when the drop in failures is very unlikely to be luck. In the morning there's a short report and a patch per fix.

**How Tirion and Omega work together:**
Omega runs the whole night as one durable workflow: tool steps for the trials and retrials, agent steps for the analyst and the clerk, and a checkpoint after every step. The fix step hands Tirion the evidence (failure messages, failure rate, how many failures came under load) and runs it headless in the target's working copy; the court keeps Tirion's diff as a patch and puts the working copy back. SonarQube Cloud guards Flake Court's own code with the quality gate on main.

**Last night:** [N] rounds, [N] test runs over [N] hours on Callstack's simlock ([N] tests); [N] flaky tests caught, [N] fixes proven. Full report: runs/[night]/morning-report.md

**Pull-the-plug:** every step's checkpoint is written before the next step starts, and every trial round goes into an append-only ledger. Kill the process at any point and the next shift resumes at the next round. test/pull-the-plug.test.mjs does this with SIGKILL.

**Links:**
- Repo: https://github.com/HarshTewit/flake-court
- SonarQube Cloud: [project link]
- Demo video: [YouTube link]
- Run log: https://github.com/HarshTewit/flake-court/blob/main/runs/night-shift.log

**Other AI tools:** Claude Code helped write the court's code and documents. Gemini is the model behind the agents and Tirion.
