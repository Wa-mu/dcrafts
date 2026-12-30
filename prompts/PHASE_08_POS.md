# Phase 08 — Point of Sale and Instagram orders

Suggested agent: Codex + Antigravity sequentially. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: PAYMENTS_POS.md, DATABASE.md, DESIGN_SYSTEM.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 08 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Implement product search, basket, manual lines, discount, optional contact, cash received/change, verified QR entry, source selection, atomic sale transaction, history, printable summary and date/channel report. No offline writes.

## Acceptance

Concurrent stock and duplicate sale tests pass; cash/discount math accurate; inventory shared with web; no tax invoice claims; tablet/mobile layout.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
