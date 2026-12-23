# Sitting 13, night of 2026-12-22

Docket: `src/daemon/lease-files.test.ts`, `src/daemon/gateway-lease-files.test.ts`, `src/daemon/optional-modules.test.ts`, `src/report-guard.test.ts`, `src/agent-device/edge-allocate.test.ts`, `src/agent-device/gateway-handover.test.ts`

Trial rounds on record: 1092

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 6/42 | 6 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 81/1092 | 78 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/42 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Across 1092 rounds of trials, three flaky tests failed under load and calm conditions. Specifically, the repository structure test ran 42 times with 6 failures, the lease files test ran 1092 times with 81 failures, and the dispatcher usage test ran 42 times with 1 failure. None of these failures could be fixed because no fixes were provided. Consequently, all three tests failed and remain unresolved.
