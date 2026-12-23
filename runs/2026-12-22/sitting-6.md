# Sitting 6, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 474

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 4/24 | 4 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 37/474 | 36 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/24 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over 474 rounds of flaky-test trials, three suspect tests exhibited failures under various conditions. Specifically, test 0 failed 4 times out of 24 runs due to timeouts. Test 1 failed 37 times out of 474 runs due to assertion errors regarding leftover lease files. Test 2 failed 1 time out of 24 runs because a promise unexpectedly resolved instead of rejecting. No fixes were provided or tested during these trials, so nothing was fixed.
