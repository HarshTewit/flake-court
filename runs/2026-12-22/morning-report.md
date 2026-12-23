# Morning report: night of 2026-12-22

**1 flaky test fixed and proven, 3 caught in all.** Patches are in `patches/`, ready for a pull request.

Target: [simlock](https://github.com/callstackincubator/simlock) at `43671cedb`
Log spans: 2026-12-22 23:12 to 2026-12-23 05:52 (Asia/Kolkata)

## The night in numbers

- 1030 rounds (630 trials, 400 retrials), 333,160 test runs, 244 minutes of testing
- 9652 distinct tests watched across 9 sittings
- 3 flaky, 0 failing every time

## Caught

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: failed 4 of 30 runs (13.3%, 95% range 5.3% to 29.7%), 4 of them under load
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: failed 50 of 630 runs (7.9%, 95% range 6.1% to 10.3%), 49 of them under load
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: failed 1 of 30 runs (3.3%, 95% range 0.6% to 16.7%), 0 of them under load

## Fixes and retrials

- **fixed** `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: before 4/30, after 0/200, p = 0.0002
- **no fix** `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: Tirion changed nothing (exit 0)
- **not proven** `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: before 1/30, after 0/200, p = 0.1304

## What went wrong

- 5 shifts ended mid-step and the next one resumed it.
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: no fix (Tirion changed nothing (exit 0)).
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: not proven.

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [sitting-2.md](sitting-2.md)
- [sitting-3.md](sitting-3.md)
- [sitting-4.md](sitting-4.md)
- [sitting-5.md](sitting-5.md)
- [sitting-6.md](sitting-6.md)
- [sitting-7.md](sitting-7.md)
- [sitting-8.md](sitting-8.md)
- [Night log](../night-shift.log)
