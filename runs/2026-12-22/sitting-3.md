# Sitting 3, night of 2026-12-22

Docket: `src/daemon/lease-files.test.ts`, `src/daemon/gateway-lease-files.test.ts`, `src/daemon/optional-modules.test.ts`, `src/report-guard.test.ts`, `src/agent-device/edge-allocate.test.ts`, `src/agent-device/gateway-handover.test.ts`

Trial rounds on record: 312

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 3/12 | 3 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/12 | 0 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 24/312 | 23 | flaky |

## Fixes

- `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind: no fix (Tirion changed nothing (exit 0))

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

During the 312 rounds of flaky-test trials, 3 suspect tests failed across multiple runs. Specifically, suspect 0 failed 3 times due to test timeouts, suspect 1 failed 1 time due to a promise resolution instead of a rejection, and suspect 2 failed 24 times due to unexpected residual lease files. Tirion attempted to fix suspect 2 by re-ordering the logic in the lease-files store, but changed nothing and left the fix uncommitted due to sandbox network restrictions. Because no retrial numbers were provided after the fix, the fix cannot be claimed to work.
