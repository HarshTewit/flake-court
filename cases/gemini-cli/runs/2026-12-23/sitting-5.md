# Sitting 5, night of 2026-12-23

Docket: 428 test files

Trial rounds on record: 36

| Test | Failed | Under load | Class |
|---|---|---|---|
| `event-translator.test.ts` › (file failed to load) | 36/36 | 18 | broken |
| `legacy-agent-session.test.ts` › (file failed to load) | 36/36 | 18 | broken |
| `agent-tool.test.ts` › (file failed to load) | 36/36 | 18 | broken |
| `agentLoader.test.ts` › (file failed to load) | 36/36 | 18 | broken |
| `codebase-investigator.test.ts` › (file failed to load) | 36/36 | 18 | broken |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Over the course of 36 rounds of trials, five test files failed to load in every single run. Specifically, `packages/core/src/agent/event-translator.test.ts`, `packages/core/src/agent/legacy-agent-session.test.ts`, `packages/core/src/agents/agent-tool.test.ts`, `packages/core/src/agents/agentLoader.test.ts`, and `packages/core/src/agents/codebase-investigator.test.ts` each logged 36 total failures, split evenly into 18 failures under load and 18 failures while calm. Every failure was caused by a missing module error for `../../generated/git-commit.js` imported by `clearcut-logger.ts`. Because no fixes were provided, these broken tests could not be fixed.
