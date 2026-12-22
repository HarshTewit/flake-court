# Morning report: night of 2026-12-22

**1 flaky test fixed and proven, 3 caught in all.** Patches are in `patches/`, ready for a pull request.

Target: [simlock](https://github.com/callstackincubator/simlock) at `43671cedb`
Log spans: 2026-12-22 23:12 to 2026-12-23 03:51 (Asia/Kolkata)

## The night in numbers

- 512 rounds (312 trials, 200 retrials), 137,624 test runs, 134 minutes of testing
- 9652 distinct tests watched across 4 sittings
- 3 flaky, 0 failing every time

## Caught

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: failed 3 of 12 runs (25.0%, 95% range 8.9% to 53.2%), 3 of them under load
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: failed 1 of 12 runs (8.3%, 95% range 1.5% to 35.4%), 0 of them under load
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: failed 24 of 312 runs (7.7%, 95% range 5.2% to 11.2%), 23 of them under load

## Fixes and retrials

- **fixed** `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: before 3/12, after 0/200, p = 0.0001
- **no fix** `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: Tirion changed nothing (exit 0)

## What went wrong

- 3 shifts ended mid-step and the next one resumed it.
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: no fix (Tirion changed nothing (exit 0)).

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [sitting-2.md](sitting-2.md)
- [sitting-3.md](sitting-3.md)
- [Night log](../night-shift.log)
