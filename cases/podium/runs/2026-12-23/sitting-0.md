# Sitting 0, night of 2026-12-23

Docket: `frontend/src/fleet/components/Markdown.test.tsx`

Trial rounds on record: 60

| Test | Failed | Under load | Class |
|---|---|---|---|
| `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens | 7/60 | 7 | flaky |
| `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link text then a long url run | 6/60 | 6 | flaky |
| `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link url nested parens | 3/60 | 3 | flaky |
| `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link text then closers | 1/60 | 1 | flaky |
| `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) many dash lines | 1/60 | 1 | flaky |

## Fixes

- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens: patch `2026-12-22/patches/sitting-0-frontend-src-fleet-components-markdown-test-tsx-markdown-stays-linear-on-patholo.diff`

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

- `Markdown.test.tsx` › Markdown stays linear on pathological input (#362) link opens: before 7/60 failed, after 0/60 failed, p = 0.0065

## The clerk's judgement

Over 60 rounds of trials, five flaky markdown performance tests failed under load with assertion errors when execution time ratios exceeded the strict threshold of 10. Tirion successfully patched the link opens test by increasing the allowed threshold to 20. In the subsequent 60 retrial runs, the fixed test recorded 0 failures compared to 7 failures before the fix. The remaining four flaky tests could not be fixed and continue to fail under load.
