# Phase 12 — Preview and production readiness

Suggested agent: Codex. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: DEPLOYMENT.md, MOBILE_ROADMAP.md, TESTING.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 12 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Prepare GitHub repository/CI, Vercel preview, isolated env, migrations, OAuth allowlists, metadata and recovery. Verify commercial hosting and owner policy/catalog/payment readiness. Deploy live only when authorized and prerequisites satisfied.

## Acceptance

Preview smoke tests and release checklist; rollback documented; production live only after owner approval; no credentials committed.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
