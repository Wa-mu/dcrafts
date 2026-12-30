# Phase 04 — Customer storefront

Suggested agent: Antigravity. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: IMPLEMENTATION_PLAN.md, DESIGN_SYSTEM.md, DATABASE.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 04 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Build home, public catalog, search/filters/sorting, categories, detail gallery, variants, lead times, favorites and information pages. Use actual owner data if provided, otherwise labeled synthetic fixtures. Guest browse and add-to-cart affordances; preserve API contracts.

## Acceptance

Catalog and product details rendered responsively; filters, error/empty and unavailable states work; protected favorites; no invented real claims.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
