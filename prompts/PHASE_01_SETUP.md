# Phase 01 — Project initialization

Suggested agent: Codex. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: PROJECT.md, ARCHITECTURE.md, WINDOWS_SETUP.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 01 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Inspect root; scaffold stable Next.js with App Router, TypeScript, Tailwind, src directory and ESLint. If root is nonempty scaffold in temporary directory, merge safely and preserve docs. Initialize Git if needed; merge ignore rules; add lint/typecheck/build scripts, minimal layout and README run commands. No auth, DB or production deployment.

## Acceptance

Dev server serves minimal shell; lint/types/build pass; secrets excluded; docs retained.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
