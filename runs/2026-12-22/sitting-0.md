# Sitting 0, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 6

| Test | Failed | Under load | Class |
|---|---|---|---|
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/6 | 0 | flaky |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

After 6 rounds of flaky-test trials, the test for `src/daemon/dispatcher-usage.test.ts` suffered 1 failure and could not be fixed. Because Tirion provided no retrial numbers, there is no evidence that any fix was applied or works. The test continues to fail unpredictably when a promise resolves instead of rejecting.
