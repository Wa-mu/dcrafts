# AI collaboration and context budget

Use Codex for architecture, database, backend, auth, security, test and deployment. Use Antigravity/Gemini for visual design, responsive UI, accessibility and small tasks; either may take a specifically assigned task. Use lighter models/reasoning for straightforward edits and stronger options for transactions/security/debugging. Check current usage in each tool; Codex /status is useful when supported. Planning in ordinary ChatGPT can save coding-agent usage according to plan.

| Agent | Entry file |
|---|---|
| Codex CLI | AGENTS.md |
| Gemini CLI | GEMINI.md |
| Antigravity | AGENTS.md, plus optional .agents/rules/frontend.md matching frontend files |
| Claude Code | CLAUDE.md |
| Cursor | .cursor/rules/dcrafts.mdc |
| GitHub Copilot | .github/copilot-instructions.md |
| Other CLI | explicitly ask it to read AGENTS.md |

Tool discovery may change with versions/config; if in doubt explicitly instruct the agent to read AGENTS.md. Gemini CLI /memory show can inspect loaded memory when supported. Avoid configuring duplicate always-on files that import all specs. Older Antigravity releases may require workspace rules configuration; use AGENTS.md explicitly. Detailed docs are reference material, not automatic context.

## Session routine

1. Work in repository root and inspect git status. Never overwrite user edits. Start by reading short AGENTS.md, TASKS.md and HANDOFF.md.
2. Provide a specific task ID, relevant files, acceptance requirements and constraints. Read only related source and docs. Expand inspection if needed for correctness; exclude unrelated node_modules, generated output, massive logs and .git internals. Never inspect secrets unless necessary and authorized; do not print them.
3. Implement only that task, using existing components. Run focused tests first, then appropriate lint/types/build; avoid repeated failed attempts. Summarize output instead of printing large files.
4. Update tracker and replace handoff with current state, keep notes brief. Record durable decisions once. Review diff and commit when requested. Switch agents after the current task is saved; don't run both on same files simultaneously.
5. Start fresh conversation for unrelated task or when context is bloated; resume from handoff. Agent conversations are independent. Repository docs and Git communicate state.

Example: "P05 checkout: implement idempotent order creation for authenticated customers. Read ARCHITECTURE/ DATABASE checkout sections. Validate stock and prices server-side, test retry and race. Preserve UI contracts. Update tracker and handoff." Reading files still consumes tokens; the savings come from limited context and fewer duplicated tasks. No guaranteed token savings.
