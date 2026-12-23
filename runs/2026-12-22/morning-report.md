# Morning report: night of 2026-12-22

**3 flaky tests caught; no real fix yet.** One patch only raised a time limit, which hides a flaky test rather than fixing it.

Target: [simlock](https://github.com/callstackincubator/simlock) at `43671cedb`
Log spans: 2026-12-22 23:12 to 2026-12-23 09:02 (Asia/Kolkata)

## The night in numbers

- 1496 rounds (1096 trials, 400 retrials), 519,992 test runs, 379 minutes of testing
- 9652 distinct tests watched across 15 sittings
- 3 flaky, 0 failing every time

## Caught

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: failed 8 of 46 runs (17.4%, 95% range 9.1% to 30.7%), 8 of them under load
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: failed 81 of 1096 runs (7.4%, 95% range 6.0% to 9.1%), 78 of them under load
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: failed 1 of 46 runs (2.2%, 95% range 0.4% to 11.3%), 0 of them under load

## Fixes and retrials

- **time limit raised** `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: before 8/46, after 0/200, p = 0.0000
- **no fix** `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: Tirion changed nothing (exit 0)
- **not proven** `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: before 1/46, after 0/200, p = 0.1870

## What went wrong

- 9 shifts ended mid-step and the next one resumed it.
- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: time limit raised.
- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: no fix (Tirion changed nothing (exit 0)).
- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: not proven.

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [sitting-10.md](sitting-10.md)
- [sitting-11.md](sitting-11.md)
- [sitting-12.md](sitting-12.md)
- [sitting-13.md](sitting-13.md)
- [sitting-2.md](sitting-2.md)
- [sitting-3.md](sitting-3.md)
- [sitting-4.md](sitting-4.md)
- [sitting-5.md](sitting-5.md)
- [sitting-6.md](sitting-6.md)
- [sitting-7.md](sitting-7.md)
- [sitting-8.md](sitting-8.md)
- [sitting-9.md](sitting-9.md)
- [Night log](../night-shift.log)
