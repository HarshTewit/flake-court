# Sitting 7, night of 2026-12-22

Docket: `src/daemon/lease-files.test.ts`, `src/daemon/gateway-lease-files.test.ts`, `src/daemon/optional-modules.test.ts`, `src/report-guard.test.ts`, `src/agent-device/edge-allocate.test.ts`, `src/agent-device/gateway-handover.test.ts`

Trial rounds on record: 624

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 4/24 | 4 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 50/624 | 49 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/24 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Across 624 rounds of trials, three flaky tests failed under various conditions. Suspect 0 ran 24 times with 4 failures due to timeouts. Suspect 1 ran 624 times with 50 failures due to assertion mismatches. Suspect 2 ran 24 times with 1 failure due to an unexpected promise resolution. No fixes were provided for any of these suspects, so none of the failures could be fixed.
