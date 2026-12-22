# Morning report: night of 2026-12-22

**1 flaky test fixed and proven, 3 caught in all.** Patches are in `patches/`, ready for a pull request.

Target: [simlock](https://github.com/callstackincubator/simlock) at `43671cedb`
Log spans: 2026-12-22 23:12 to 2026-12-23 03:14 (Asia/Kolkata)

## The night in numbers

- 362 rounds (162 trials, 200 retrials), 126,824 test runs, 109 minutes of testing
- 9652 distinct tests watched across 3 sittings
- 3 flaky, 0 failing every time

## Caught

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: failed 3 of 12 runs (25.0%, 95% range 8.9% to 53.2%), 3 of them under load
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: failed 1 of 12 runs (8.3%, 95% range 1.5% to 35.4%), 0 of them under load
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: failed 12 of 162 runs (7.4%, 95% range 4.3% to 12.5%), 11 of them under load

## Fixes and retrials

- **fixed** `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: before 3/12, after 0/200, p = 0.0001

## What went wrong

- 2 shifts ended mid-step and the next one resumed it.

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [sitting-2.md](sitting-2.md)
- [Night log](../night-shift.log)
