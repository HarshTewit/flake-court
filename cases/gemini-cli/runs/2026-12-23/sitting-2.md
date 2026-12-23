# Sitting 2, night of 2026-12-23

Docket: 428 test files

Trial rounds on record: 18

| Test | Failed | Under load | Class |
|---|---|---|---|
| `event-translator.test.ts` › (file failed to load) | 18/18 | 9 | broken |
| `legacy-agent-session.test.ts` › (file failed to load) | 18/18 | 9 | broken |
| `agent-tool.test.ts` › (file failed to load) | 18/18 | 9 | broken |
| `agentLoader.test.ts` › (file failed to load) | 18/18 | 9 | broken |
| `codebase-investigator.test.ts` › (file failed to load) | 18/18 | 9 | broken |

## Fixes

None attempted.

## Retrials

Before is every trial round on record for the test; after is the retrial with the fix.

None.

## The clerk's judgement

Across 18 rounds of trials, 5 test files completely failed to load due to a missing module. Specifically, `packages/core/src/agent/event-translator.test.ts`, `packages/core/src/agent/legacy-agent-session.test.ts`, `packages/core/src/agents/agent-tool.test.ts`, `packages/core/src/agents/agentLoader.test.ts`, and `packages/core/src/agents/codebase-investigator.test.ts` each experienced 18 total failures, consisting of 9 failures under load and 9 failures calm. Every failure was caused by the inability to find the generated module `../../generated/git-commit.js` imported by `clearcut-logger.ts`. Because no fixes were provided by Tirion, these broken test files could not be fixed.
