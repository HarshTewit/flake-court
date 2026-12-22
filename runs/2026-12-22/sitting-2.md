# Sitting 2, night of 2026-12-22

Docket: 784 test files

Trial rounds on record: 162

| Test | Failed | Under load | Class |
|---|---|---|---|
| `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core | 3/12 | 3 | flaky |
| `dispatcher-usage.test.ts` › Dispatcher: usage.get usage.get answers INTERNAL to a call in flight when the read thread exits, and answers the next call from a new thread | 1/12 | 0 | flaky |
| `lease-files.test.ts` › a lease's files at lease end an upload still running when its lease ends answers 404 UNKNOWN_LEASE and leaves nothing behind | 12/162 | 11 | flaky |

## Fixes

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: patch `2026-12-22/patches/sitting-2-src-structure-repo-test-ts-the-repository-s-structure-lets-a-driver-load-the-dri.diff`

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

- `structure.repo.test.ts` › the repository's structure lets a driver load the driver model from driver-api and not from core: before 3/12 failed, after 0/200 failed, p = 0.0001

## The clerk's judgement

Out of 162 total rounds, three flaky tests were investigated. Test 0 failed 3 times out of 12 runs, Test 1 failed 1 time out of 12 runs, and Test 2 failed 12 times out of 162 runs due to timeout, promise rejection mismatch, and assertion errors respectively. Tirion provided a fix for Test 0 by increasing its timeout limit. Following the patch, Test 0 was retried across 200 runs with 0 failures, successfully resolving the flakiness. Tests 1 and 2 received no fixes and could not be fixed.
