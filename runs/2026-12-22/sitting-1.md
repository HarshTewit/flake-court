# Sitting 1, night of 2026-12-22

Docket: `src/daemon/lease-files.test.ts`, `src/daemon/gateway-lease-files.test.ts`, `src/daemon/optional-modules.test.ts`, `src/report-guard.test.ts`, `src/agent-device/edge-allocate.test.ts`, `src/agent-device/gateway-handover.test.ts`

Trial rounds on record: 156

| Test | Failed | Under load | Class |
|---|---|---|---|
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/6 | 0 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 12/156 | 11 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over 156 rounds of flaky-test trials, Tirion attempted no fixes. Two tests failed intermittently: `src/daemon/dispatcher-usage.test.ts › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread` failed 1 time across 6 runs, and `src/daemon/lease-files.test.ts › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind` failed 12 times across 156 runs. Because no retrials were conducted, no fixes could be evaluated or confirmed. Both tests remain unfixed and continue to fail intermittently.
