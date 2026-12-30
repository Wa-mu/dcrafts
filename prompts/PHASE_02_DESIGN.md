# Phase 02 — Design system and layout shells

Suggested agent: Antigravity. This prompt can be used by any coding agent.

Read AGENTS.md, docs/TASKS.md, docs/HANDOFF.md and relevant sections of: DESIGN_SYSTEM.md, PROJECT.md. Check Git status. Confirm previous dependencies are complete or explicitly identify blockers. Work on Phase 02 when authorized. Split into smaller tasks if needed; preserve existing functionality.

## Implementation

Create design tokens, fonts, reusable shadcn/ui components as needed, responsive desktop/mobile nav, footer, admin shell, accessible form/button/card and loading/empty/error states. Use labeled placeholders. No DB changes.

## Acceptance

Verify 320–1440px, keyboard, contrast, reduced motion, no horizontal overflow, route shells usable.

Run relevant tests, linting, type checking and production build as applicable. Record evidence and unresolved external inputs in docs/TASKS.md and docs/HANDOFF.md; update docs/DECISIONS.md only for durable changes. Report changed files, actual tests and next task. Stop after this phase until instructed. Do not invent credentials, deploy without permission or claim tests that were not run.
