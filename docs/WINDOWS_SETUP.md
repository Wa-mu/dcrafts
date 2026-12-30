# Windows beginner setup

## 1. Install tools

Use Node.js LTS from https://nodejs.org/ (choose a version supported by the current Next.js release), Git for Windows from https://git-scm.com/download/win, and VS Code from https://code.visualstudio.com/ or Antigravity from https://antigravity.google/. Open a new PowerShell window afterwards.

```powershell
node --version
npm --version
git --version
```

If PowerShell blocks npm.ps1, use npm.cmd (e.g. npm.cmd --version) or Command Prompt; don't disable execution policy globally. Make a folder C:\Projects\dcrafts (or your preferred location). Extract the ZIP there. The README and AGENTS.md must be in that folder itself. To open the workspace:

```powershell
Set-Location C:\Projects\dcrafts
Get-ChildItem -Force
code .
```

If code isn't on PATH, use VS Code File > Open Folder. Open Terminal > New Terminal.

## 2. AI tools

Install/sign in to your preferred tool using its official instructions (see REFERENCES.md). For Codex CLI and Gemini CLI, use the current documented installation method and confirm they run:

```powershell
codex --version
gemini --version
```

Only launch one agent at a time in the folder. Run `codex` or `gemini` after installing/authenticating. If a CLI requires WSL or another setup on your version, follow its Windows documentation. Antigravity: Open Folder > select dcrafts > start agent conversation. Claude Code, Cursor or Copilot can also open this same folder.

Read [the handoff](HANDOFF.md) and [task tracker](TASKS.md) before resuming development.

## 3. Run the app

The app is already initialized. Use [the README](../README.md) to start the Docker demo or configure a Supabase project for development. Use `npm.cmd ci` for the locked dependencies. Press Ctrl+C in the server terminal to stop it.

## 4. Git setup

To create a new working copy from PowerShell, run

```powershell
git clone https://github.com/Wa-mu/dcrafts.git
Set-Location dcrafts
git status
```

For an existing clone, use `git remote -v` and `git status` to confirm the destination and review local changes. This repository is public. Keep real environment files, keys, customer data and payment proofs out of commits.

## 5. Later account setup

Create Supabase and Google Cloud projects for Phase 03, Vercel for Phase 12. Environment variables go in .env.local and Vercel environment settings, never in public chat or Git. Use copy template: `Copy-Item .env.example .env.local` only if absent. Follow DEPLOYMENT.md. Laragon and HeidiSQL are unnecessary for this stack. For local Supabase CLI with a local database, Docker-compatible runtime is needed; otherwise use an isolated hosted development project.
