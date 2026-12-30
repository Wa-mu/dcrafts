# Phase 07 — Manual payment verification

Suggested agent: Codex. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: PAYMENTS_POS.md, DATABASE.md, SECURITY.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 07 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Configure owner-supplied merchant QR data (mock only if absent), instructions, private validated proof upload, reference submission, pending and reject/resubmit, admin actual-payment verification, refund ledger and audit. No live gateway or real charges.

## Acceptance

Unauthorized proof access denied; no automatic screenshot approval; duplicates/mismatches/retries handled; payment status and order workflow consistent.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
