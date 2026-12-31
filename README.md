# D'Crafts

D'Crafts is a Filipino handmade flower shop built with Next.js App Router, TypeScript, Tailwind CSS and Supabase.

[View the studio preview on Vercel](https://dcrafts-lw2ipzy4m-washu3.vercel.app) · [Build checks](https://github.com/Wa-mu/dcrafts/actions/workflows/verify.yml)

The preview shows the studio and links to Instagram. Vercel may require sign-in. Online orders are closed. To explore the catalog, checkout and staff tools with fictional data, use the local demo below.

## Try the local demo

Install Node.js 24 LTS and Docker Desktop. On Windows, double-click **Start Dcrafts.cmd** in the project folder. Keep its window open while using the app. Wait for the server to be ready and visit [the shop](http://127.0.0.1:3000/shop). Run the launcher again if the shop stops loading after Docker restarts.

Alternatively, in PowerShell from the project root, run the following. The install step is needed on first setup or after dependency changes.

```powershell
npm.cmd ci
npm.cmd run demo -- --production
```

Open the [flower shop](http://127.0.0.1:3000/shop), [build a bouquet from 20 stems](http://127.0.0.1:3000/custom-bouquet) or [choose a demo account](http://127.0.0.1:3000/login). The launcher checks Docker, starts missing local Supabase services, applies pending local migrations and checks the API from the host. It can restart the project's gateway if the port is unresponsive. A running demo is reused. To switch to live reload, stop the existing server first and use `npm.cmd run demo`. The demo connects to local Docker Supabase for that process, leaving `.env.local` unchanged. Restarting preserves edits and orders. Keep demo mode on loopback and use fictional details only.

The [finance walkthrough](docs/FINANCE_DEMO.md) lists sample totals, sample image details and checks. Normal development uses the configured Supabase project and Google sign-in. See [local authentication](docs/LOCAL_AUTH.md) for setup.

## Preparing a release

For future feature changes see the [update and testing workflow](docs/TESTING.md). Run `npm run verify` in a clean checkout. Run `npm run smoke:demo` against a running local production demo with the original sample data.

Follow the [deployment checklist](docs/DEPLOYMENT.md) for separate preview and production settings, migration order, trial orders and rollback. Use Node 24 and `npm run build`. With hosted variables exported in the shell, `npm run check:deploy` checks their format without contacting Supabase. Keep demo data local.

## Local development

With Node.js 24 LTS and npm installed, run these commands from the project root.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000. To verify a change, run the following commands.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Database, concurrency, and browser verification commands (local Docker Supabase must be running):

```powershell
Get-Content -Raw supabase/tests/access.sql | docker exec -i supabase_db_dcrafts psql -v ON_ERROR_STOP=1 -U postgres -d postgres
Get-Content -Raw supabase/tests/commerce.sql | docker exec -i supabase_db_dcrafts psql -v ON_ERROR_STOP=1 -U postgres -d postgres
Get-Content -Raw supabase/tests/finance.sql | docker exec -i supabase_db_dcrafts psql -v ON_ERROR_STOP=1 -U postgres -d postgres
Get-Content -Raw supabase/tests/bouquet.sql | docker exec -i supabase_db_dcrafts psql -v ON_ERROR_STOP=1 -U postgres -d postgres
# Populate SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET from `npx supabase status -o env`
node supabase/tests/concurrency.mjs
# Run against a built server (`npx next start -p 3006`)
node tests/browser-smoke.mjs
```

See [Windows setup](docs/WINDOWS_SETUP.md) for workstation setup and [the task tracker](docs/TASKS.md) for the current phase.

## Documentation map

| File | Read when |
|---|---|
| docs/PROJECT.md | Business purpose, scope, owner decisions |
| docs/IMPLEMENTATION_PLAN.md | Features, routes, roadmap |
| docs/ARCHITECTURE.md | Technical structure and contracts |
| docs/DATABASE.md | Schema, transactions and invariants |
| docs/DESIGN_SYSTEM.md | Responsive UI/UX |
| docs/SECURITY.md | Auth, RLS, privacy and testing |
| docs/PAYMENTS_POS.md | Payments, POS, order workflow |
| docs/DEPLOYMENT.md | Setup, hosting, costs, operations |
| docs/MOBILE_ROADMAP.md | PWA and native release |
| docs/TESTING.md | Release gates and verification |
| docs/AI_WORKFLOW.md | CLI context and token management |
| docs/TASKS.md and docs/HANDOFF.md | At the start and end of each task |
| docs/DECISIONS.md | Architecture and owner decisions |
| docs/REFERENCES.md | Official documentation to revisit |
| prompts/ | One scoped prompt per phase |

The canonical instructions live in AGENTS.md. Other agent-specific files point to it. Keep detailed specifications on disk and load relevant sections on demand.

## Defaults

Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase Postgres/Auth/Storage, Google OAuth, GitHub, Vercel, and later PWA / Expo. Manual merchant QR payments initially. Vercel Hobby is limited to personal non-commercial use; plan commercial hosting before launching. The repository includes optimized studio photos. Real prices, payment details and deployment settings require owner approval.

See [local database and sign-in setup](docs/LOCAL_AUTH.md) for Phase 03 development.
