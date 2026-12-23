# Sitting 12, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 942

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 6/42 | 6 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 73/942 | 70 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/42 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over 942 rounds of trials, three flaky tests were investigated. Test 0 ran 42 times and failed 6 times due to timeouts. Test 1 ran 942 times and failed 73 times due to leftover files asserting incorrectly. Test 2 ran 42 times and failed 1 time due to an unrejected promise. No fixes were provided or tested during these trials, so all identified failures remain unresolved.
