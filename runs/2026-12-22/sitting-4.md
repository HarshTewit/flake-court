# Sitting 4, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 318

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 4/18 | 4 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 24/318 | 23 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/18 | 0 | flaky |

## Fixes

- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: patch `2026-12-22/patches/sitting-4-src-daemon-dispatcher-usage-test-ts-dispatcher-usage-get-usage-get-answers-inter.diff`

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

- `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread: before 1/18 failed, after 0/200 failed, p = 0.0826

## The clerk's judgement

Across 318 rounds of trials, suspect 0 failed 4 times out of 18 runs with timeout errors, suspect 1 failed 24 times out of 318 runs with assertion errors, and suspect 2 failed 1 time out of 18 runs due to an unexpected promise resolution. Tirion successfully fixed suspect 2 in `src/daemon/dispatcher-usage.test.ts`. After applying the patch, suspect 2 was retried 200 times and recorded 0 failures. Because no retrial numbers were provided for suspects 0 and 1, those failures could not be fixed.
