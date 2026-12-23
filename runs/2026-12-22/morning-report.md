# Morning report: night of 2026-12-22

**1 flaky test fixed and proven, 3 caught in all.** Patches are in `patches/`, ready for a pull request.

Target: [simlock](https://github.com/callstackincubator/simlock) at `43671cedb`
Log spans: 2026-12-22 23:12 to 2026-12-23 06:44 (Asia/Kolkata)

## The night in numbers

- 1186 rounds (786 trials, 400 retrials), 401,872 test runs, 293 minutes of testing
- 9652 distinct tests watched across 11 sittings
- 3 flaky, 0 failing every time

## Caught

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: failed 6 of 36 runs (16.7%, 95% range 7.9% to 31.9%), 6 of them under load
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: failed 60 of 786 runs (7.6%, 95% range 6.0% to 9.7%), 58 of them under load
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: failed 1 of 36 runs (2.8%, 95% range 0.5% to 14.2%), 0 of them under load

## Fixes and retrials

- **fixed** `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: before 6/36, after 0/200, p = 0.0000
- **no fix** `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: Tirion changed nothing (exit 0)
- **not proven** `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: before 1/36, after 0/200, p = 0.1525

## What went wrong

- 6 shifts ended mid-step and the next one resumed it.
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: no fix (Tirion changed nothing (exit 0)).
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: not proven.

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [sitting-10.md](sitting-10.md)
- [sitting-2.md](sitting-2.md)
- [sitting-3.md](sitting-3.md)
- [sitting-4.md](sitting-4.md)
- [sitting-5.md](sitting-5.md)
- [sitting-6.md](sitting-6.md)
- [sitting-7.md](sitting-7.md)
- [sitting-8.md](sitting-8.md)
- [sitting-9.md](sitting-9.md)
- [Night log](../night-shift.log)
