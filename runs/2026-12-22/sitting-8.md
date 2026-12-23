# Sitting 8, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 630

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 4/30 | 4 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 50/630 | 49 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/30 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Across 630 rounds of trials, three flaky tests failed under various conditions. The test examining repository structure ran 30 times with 4 failures due to timeouts. The lease-files test ran 630 times with 50 failures due to uncleaned files. The dispatcher-usage test ran 30 times with 1 failure because a promise resolved instead of rejecting. No fixes were provided or tested during these trials.
