# D'Crafts shared agent instructions

- Read docs/TASKS.md and docs/HANDOFF.md on task start; check Git status. Read the named phase prompt and only relevant sections of other docs. docs/PROJECT.md and docs/DECISIONS.md establish scope and decisions.
- Complete the requested phase or task, preserving existing work. Avoid unrelated rewrites, blanket scans, new dependencies without benefit, and concurrent edits to the same files. Expand searches as needed for correctness.
- Use Next.js App Router, strict TypeScript, Tailwind, shared UI, and Supabase. Follow the architecture and design system.
- Server-authorize sensitive operations. Enforce RLS, validate inputs and recompute monetary totals from stored prices. Never expose secrets or real customer data. Never apply destructive production migrations or publish/deploy without owner authorization.
- Use relevant tests and report real results. Do not mark a task complete if it is unverified; distinguish blocked and partially complete work.
- Update docs/TASKS.md and replace docs/HANDOFF.md with a brief current summary. Add consequential decisions to docs/DECISIONS.md. Preserve uncommitted user changes.
- The owner requests that completed D’Crafts work be committed and pushed to GitHub after each task. Review the intended changes, check for secrets, and verify the push to Wa-mu/dcrafts. This does not authorize deployment or publishing customer data.
- Report changed files, tests, blockers, and next suggested task concisely. Do not start a new phase unless asked. Do not paste whole files into chat unnecessarily.
