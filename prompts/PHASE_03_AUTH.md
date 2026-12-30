# Phase 03 — Database, RLS and Google authentication

Suggested agent: Codex. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: DATABASE.md, SECURITY.md, DEPLOYMENT.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 03 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Create reviewed versioned migrations, generated types, RLS policies, private/public buckets; implement Google sign-in/up, callbacks, profile creation, logout, session/role guards, account deletion workflow. Set up isolated development Supabase. Avoid fake credentials and never grant admin via client. Document setup blockers.

## Acceptance

RLS denial tests and profile ownership verified; no secret leakage; actual OAuth tested if credentials supplied or marked blocked; admin provisioning documented.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
