# Phase 09 — Basic custom bouquet builder

Suggested agent: Antigravity + Codex sequentially. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: IMPLEMENTATION_PLAN.md, DATABASE.md, DESIGN_SYSTEM.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 09 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Build one flower type/color/stem count, wrapping/ribbon/message/date with estimated price. Define owner-configurable options and server quote validation, save snapshots in cart/order; made-to-order lead times and capacity.

## Acceptance

Invalid options/quantity/date/tampered totals rejected; accurate cart/order snapshots; mobile touch targets; no advanced rendering required.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
