# Phase 11 — Testing, security and optimization

Suggested agent: Codex. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: TESTING.md, SECURITY.md, DATABASE.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 11 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Execute unit, integration, RLS, concurrency, e2e and responsive checks; fix defects scoped to release. Audit secret exposure, uploads, policies, price/order transitions, dependency risk, backups and performance.

## Acceptance

Release checklist with actual results, no unresolved critical issues, lint/typecheck/build pass; external account/legal blockers tracked.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
