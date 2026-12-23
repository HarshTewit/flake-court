# Sitting 11, night of 2026-12-22

Docket: `src/daemon/lease-files.test.ts`, `src/daemon/gateway-lease-files.test.ts`, `src/daemon/optional-modules.test.ts`, `src/report-guard.test.ts`, `src/agent-device/edge-allocate.test.ts`, `src/agent-device/gateway-handover.test.ts`

Trial rounds on record: 936

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 6/36 | 6 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 73/936 | 70 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/36 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Across 936 total rounds of trials, three flaky tests failed due to timeouts, assertion mismatches, and unexpected promise resolutions. Specifically, the test `src/structure.repo.test.ts › the repository's structure lets a driver load the driver model from driver-api and not from core` failed 6 times out of 36 runs. The test `src/daemon/lease-files.test.ts › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind` failed 73 times out of 936 runs. Finally, the test `src/daemon/dispatcher-usage.test.ts › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread` failed 1 time out of 36 runs. Because no retrial data or fixes were provided, none of these failures were fixed.
