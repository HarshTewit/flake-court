# Morning report: night of 2026-12-22

**2 flaky tests caught; no fix proven yet.** Details below.

Target: [simlock](https://github.com/callstackincubator/simlock) at `43671cedb`
Log spans: 2026-12-22 23:12 to 2026-12-22 23:57 (Asia/Kolkata)

## The night in numbers

- 156 rounds (156 trials, 0 retrials), 68,712 test runs, 44 minutes of testing
- 9652 distinct tests watched across 2 sittings
- 2 flaky, 0 failing every time

## Caught

- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: failed 1 of 6 runs (16.7%, 95% range 3.0% to 56.4%), 0 of them under load
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: failed 12 of 156 runs (7.7%, 95% range 4.5% to 13.0%), 11 of them under load

## Fixes and retrials

No fixes attempted.

## What went wrong

Nothing.

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [Night log](../night-shift.log)
