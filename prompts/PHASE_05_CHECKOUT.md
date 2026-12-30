# Phase 05 — Cart, checkout and order tracking

Suggested agent: Codex. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: ARCHITECTURE.md, DATABASE.md, PAYMENTS_POS.md, SECURITY.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 05 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Build guest persistent cart, sign-in handoff, validated address/delivery, authoritative quote, idempotent order transaction, stock reservations, requested/confirmed dates, order confirmation and customer order timeline. Add expiry/cancellation rules and safe owner transitions. Manual payment proof UI deferred to P07.

## Acceptance

Test price tampering, last-stock race, duplicate key, auth/ownership, status and stock release; total and snapshot accurate.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
