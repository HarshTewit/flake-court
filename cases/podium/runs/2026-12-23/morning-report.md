# Morning report: night of 2026-12-23

**1 flaky test fixed and proven, 5 caught in all.** Patches are in `patches/`, ready for a pull request.

Target: [podium](https://github.com/eengelking/podium) at `4a8b9fa6d`
Log spans: 2026-12-23 11:11 to 2026-12-23 13:19 (Asia/Kolkata)

## The night in numbers

- 124 rounds (64 trials, 60 retrials), 12,996 test runs, 124 minutes of testing
- 2589 distinct tests watched across 2 sittings
- 5 flaky, 17 failing every time

## Caught

- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens: failed 7 of 64 runs (10.9%, 95% range 5.4% to 20.9%), 7 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link text then a long url run: failed 6 of 64 runs (9.4%, 95% range 4.4% to 19.0%), 6 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link url nested parens: failed 3 of 64 runs (4.7%, 95% range 1.6% to 12.9%), 3 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link text then closers: failed 2 of 64 runs (3.1%, 95% range 0.9% to 10.7%), 2 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) many dash lines: failed 1 of 64 runs (1.6%, 95% range 0.3% to 8.3%), 1 of them under load

## Fixes and retrials

- **fixed** `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens: before 7/64, after 0/60, p = 0.0083

## What went wrong

- 2 shifts ended mid-step and the next one resumed it.
- 17 tests failed every round, so they are broken here, not flaky: `activityContrast.test.ts` › (file failed to load), `boardStrip.test.ts` › (file failed to load), `boardWallHeight.test.ts` › (file failed to load), `chartsFill.test.ts` › (file failed to load), `chatEditDelete.test.tsx` › the menu on your own message marks the row with no class that a general .podium rule in fleet.css also matches, so its text keeps its size (#1326), `edgeTabSize.test.ts` › (file failed to load), `gpuLoad.test.tsx` › (file failed to load), `modelChipFit.test.tsx` › (file failed to load), `orchestratorPage.test.tsx` › (file failed to load), `outcomeInfoClash.test.ts` › (file failed to load), `people.ui.test.tsx` › people view a person's or group's band has its own class, apart from the card's status band, `primaryButton.test.ts` › (file failed to load), `topBarTabGap.test.ts` › (file failed to load), `wall.test.tsx` › (file failed to load), `reportChart.test.tsx` › ReportChart gives its bars a class that fleet.css does not size, `TopBar.test.tsx` › TopBar leaves 16 px after Signed in as, before the next button, `activityHeader.test.tsx` › (file failed to load).

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [Night log](../night-shift.log)
