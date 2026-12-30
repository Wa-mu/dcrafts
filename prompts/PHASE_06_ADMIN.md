# Phase 06 — Administration dashboard

Suggested agent: Codex + Antigravity sequentially. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: IMPLEMENTATION_PLAN.md, DATABASE.md, DESIGN_SYSTEM.md, SECURITY.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 06 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Implement admin routes and server guards, product/category/variant CRUD/archive, photo management, inventory adjustments, order and production queue, customer view, sales reports, settings. Split backend and UI tasks without concurrent edits.

## Acceptance

Nonadmins denied at server/DB; real metrics from recorded data; archive preserves history; audit stock changes; mobile admin works.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
