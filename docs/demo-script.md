# Demo video script (3 minutes)

The rules ask for three things on screen: Tirion, the agents running, and the pull-the-plug test. Times are targets; the whole video must stay under 3:00.

## Before recording

- Clone the repo and run `npm ci --ignore-scripts` (Node.js 22.18 or later).
- Open three browser tabs: the repo's `runs/<night>/morning-report.md`, the Actions run of one night shift with the "Work the shift" step expanded at a `fix` line, and the SonarQube Cloud project page.
- Open a terminal in the repo, font large.
- Optional, for the Tirion shot: Tirion Desktop or CLI on your laptop, opened in a copy of the target with the patch applied.

## Script

**0:00 to 0:15 · The hook** (face or title card)
> "Every team has a test that fails one run in twenty. Nobody can catch it in the afternoon. So I built a court that tries flaky tests overnight, while I sleep."

**0:15 to 0:40 · How it works** (README diagram)
> "Omega runs the night as one workflow. The trials run the tests again and again, half of them on a machine with every core busy. An analyst agent charges the flaky ones, Tirion fixes them, and the fix goes back on trial until the numbers prove it."

**0:40 to 1:20 · Last night** (morning report, then `runs/night-shift.log`)
- Scroll the morning report: what was caught, the failure rates, the fixed-and-proven line, "What went wrong".
- Switch to the night log and scroll fast from the first line to the last, so the timestamps show the hours.
> "That's last night: 1,096 trial rounds, 519,992 test runs, shifts running on their own from 2 to 9 AM."

**1:20 to 1:55 · Tirion** (Actions log, then the patch)
- Show the Actions step where the log says "Tirion is working on …" and then "Tirion changed N lines".
- Open the patch in `runs/<night>/patches/`.
- Optional: in Tirion, ask "review this change for a flaky-test fix: does it fix the cause or hide it?"
> "Tirion gets the evidence: the failure messages, how often, how much under load. Its rules: no retries, no skips, no bigger timeouts. Fix the cause."

**1:55 to 2:40 · Pull the plug** (terminal)
```sh
npm run shift -- --minutes 20 --config examples/demo.config.json
```
- Let about five trial rounds scroll by, then press Ctrl-C.
> "I'm pulling the plug in the middle of the trials."
```sh
npm run shift -- --minutes 20 --config examples/demo.config.json
```
- Point at the line `resuming sitting 0 at trials (process was killed)` and the next round number.
> "It picks up at the next round. Every step's checkpoint is on disk before the next one starts, and every round is in the ledger, so nothing runs twice."

**2:40 to 2:55 · SonarQube** (SonarQube Cloud page)
> "And SonarQube Cloud keeps the court's own code honest: quality gate passing on main."

**2:55 to 3:00 · Close**
> "Flake Court. Your flaky tests, tried overnight."

## Recording tips

- Record at 1080p; upload to YouTube as unlisted and use that link in the submission.
- Cut the waiting: the trials scroll fast, but the install and model calls don't need to be on screen.
