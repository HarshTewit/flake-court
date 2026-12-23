# Sitting 10, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 786

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 6/36 | 6 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 60/786 | 58 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/36 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over the course of 786 rounds of flaky-test trials, three suspect tests exhibited recurring failures under load and calm conditions. Specifically, the repository structure test failed 6 times out of 36 runs, the lease files test failed 60 times out of 786 runs, and the dispatcher usage test failed 1 time out of 36 runs. No fixes were provided by Tirion for these failing tests, meaning nothing was successfully retried or repaired. Consequently, all three tests failed and could not be fixed during the session.
