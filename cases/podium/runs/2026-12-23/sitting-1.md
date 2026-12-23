# Sitting 1, night of 2026-12-23

Docket: 134 test files

Trial rounds on record: 64

| Test | Failed | Under load | Class |
|---|---|---|---|
| `activityContrast.test.ts` › (file failed to load) | 4/4 | 2 | broken |
| `boardStrip.test.ts` › (file failed to load) | 4/4 | 2 | broken |
| `boardWallHeight.test.ts` › (file failed to load) | 4/4 | 2 | broken |
| `chartsFill.test.ts` › (file failed to load) | 4/4 | 2 | broken |
| `chatEditDelete.test.tsx` › the menu on your own message marks the row with no class that a general .podium rule in fleet.css also matches, so its text keeps its size (#1326) | 4/4 | 2 | broken |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over 64 rounds of trials, 5 suspect tests were investigated. Every suspect failed consistently across its 4 runs, split evenly with 2 failures under load and 2 failures calm. The root cause for all failures was a missing file error (`ENOENT`) for `src/fleet/fleet.css`. Because Tirion provided no fixes and no retrial data, nothing could be fixed.
