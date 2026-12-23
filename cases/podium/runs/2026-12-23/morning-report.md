# Morning report: night of 2026-12-23

**1 flaky test fixed and proven, 7 caught in all.** Patches are in `patches/`, ready for a pull request.

Target: [podium](https://github.com/eengelking/podium) at `4a8b9fa6d`
Log spans: 2026-12-23 11:11 to 2026-12-23 14:27 (Asia/Kolkata)

## The night in numbers

- 188 rounds (128 trials, 60 retrials), 25,932 test runs, 190 minutes of testing
- 2589 distinct tests watched across 4 sittings
- 7 flaky, 17 failing every time

## Caught

- `chat.test.tsx` › message rows, one bubble, dividers and code blocks (#1232) the live region is a polite log of additions, and does not announce what loads with the conversation: failed 1 of 8 runs (12.5%, 95% range 2.2% to 47.1%), 1 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens: failed 10 of 128 runs (7.8%, 95% range 4.3% to 13.8%), 10 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link text then a long url run: failed 8 of 128 runs (6.3%, 95% range 3.2% to 11.8%), 8 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link url nested parens: failed 6 of 128 runs (4.7%, 95% range 2.2% to 9.8%), 6 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link text then closers: failed 4 of 128 runs (3.1%, 95% range 1.2% to 7.8%), 4 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) many dash lines: failed 2 of 128 runs (1.6%, 95% range 0.4% to 5.5%), 2 of them under load
- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link url parens: failed 1 of 128 runs (0.8%, 95% range 0.1% to 4.3%), 1 of them under load

## Fixes and retrials

- **fixed** `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens: before 10/128, after 0/60, p = 0.0190

## What went wrong

- 4 shifts ended mid-step and the next one resumed it.
- 17 tests failed every round, so they are broken here, not flaky: `activityContrast.test.ts` › (file failed to load), `boardStrip.test.ts` › (file failed to load), `boardWallHeight.test.ts` › (file failed to load), `chartsFill.test.ts` › (file failed to load), `chatEditDelete.test.tsx` › the menu on your own message marks the row with no class that a general .podium rule in fleet.css also matches, so its text keeps its size (#1326), `edgeTabSize.test.ts` › (file failed to load), `gpuLoad.test.tsx` › (file failed to load), `modelChipFit.test.tsx` › (file failed to load), `orchestratorPage.test.tsx` › (file failed to load), `outcomeInfoClash.test.ts` › (file failed to load), `people.ui.test.tsx` › people view a person's or group's band has its own class, apart from the card's status band, `primaryButton.test.ts` › (file failed to load), `topBarTabGap.test.ts` › (file failed to load), `wall.test.tsx` › (file failed to load), `reportChart.test.tsx` › ReportChart gives its bars a class that fleet.css does not size, `TopBar.test.tsx` › TopBar leaves 16 px after Signed in as, before the next button, `activityHeader.test.tsx` › (file failed to load).

## Records

- [sitting-0.md](sitting-0.md)
- [sitting-1.md](sitting-1.md)
- [sitting-2.md](sitting-2.md)
- [sitting-3.md](sitting-3.md)
- [Night log](../night-shift.log)
