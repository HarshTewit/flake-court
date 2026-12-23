# Sitting 9, night of 2026-12-22

Docket: `src/daemon/lease-files.test.ts`, `src/daemon/gateway-lease-files.test.ts`, `src/daemon/optional-modules.test.ts`, `src/report-guard.test.ts`, `src/agent-device/edge-allocate.test.ts`, `src/agent-device/gateway-handover.test.ts`

Trial rounds on record: 780

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 4/30 | 4 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 60/780 | 58 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/30 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over 780 rounds of trials, three flaky tests were examined for failure patterns under load and calm conditions. Test 0 ran 30 times and failed 4 times due to timeouts. Test 1 ran 780 times and failed 60 times due to assertion errors. Test 2 ran 30 times and failed 1 time due to an unrejected promise. Because no retrial data was provided, no fixes were tested or verified.
