# Sitting 3, night of 2026-12-23

Docket: 134 test files

Trial rounds on record: 128

| Test | Failed | Under load | Class |
|---|---|---|---|
| `activityContrast.test.ts` › (file failed to load) | 8/8 | 4 | broken |
| `boardStrip.test.ts` › (file failed to load) | 8/8 | 4 | broken |
| `boardWallHeight.test.ts` › (file failed to load) | 8/8 | 4 | broken |
| `chartsFill.test.ts` › (file failed to load) | 8/8 | 4 | broken |
| `chatEditDelete.test.tsx` › the menu on your own message marks the row with no class that a general .podium rule in fleet.css also matches, so its text keeps its size (#1326) | 8/8 | 4 | broken |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Across 128 rounds of trials, five test subjects failed due to missing files. Specifically, suspect 0 (`frontend/src/fleet/activityContrast.test.ts › (file failed to load)`), suspect 1 (`frontend/src/fleet/boardStrip.test.ts › (file failed to load)`), suspect 2 (`frontend/src/fleet/boardWallHeight.test.ts › (file failed to load)`), suspect 3 (`frontend/src/fleet/chartsFill.test.ts › (file failed to load)`), and suspect 4 (`frontend/src/fleet/chatEditDelete.test.tsx › the menu on your own message marks the row with no class that a general .podium rule in fleet.css also matches, so its text keeps its size (#1326)`) each accumulated 8 failures out of 8 runs, split evenly with 4 failures under load and 4 failures calm. All five tests failed because the system could not find or open `fleet.css`. No fixes were provided, and none of the failures could be fixed.
