# D’Crafts handoff · 2026-12-30

The owner selected the public [Wa-mu/dcrafts repository](https://github.com/Wa-mu/dcrafts). Continue from its main branch. Keep local settings, original JPEGs and real customer data out of Git.

## Local demo

Open [the shop](http://127.0.0.1:3000/shop) and [choose a demo role](http://127.0.0.1:3000/login). The production build runs on loopback against local Docker Supabase. Restart with `npm.cmd run demo -- --production` after starting the stack. [Setup and verification](../README.md) and [sample totals and photos](FINANCE_DEMO.md) are documented.

- Six local products use four studio photos and three reference photos. The demo keeps edits on restart. The sample day here is 2026-12-30. The drawer remains open. A reversal and corrected close on 2026-12-28 show how corrections work.
- Finance lives in `src/app/admin/reports`, `src/lib/finance.ts` and migrations 00600–00800. Reports and CSV share the same staff-only activity query. See [D10–D11](DECISIONS.md) for cost timing and demo isolation.
- Lint, typecheck, production build, six unit tests, production dependency audit, access/commerce/finance SQL suites and the two-buyer stock race passed. Chrome passed 12 public routes at desktop and mobile widths, guest cart, protected redirects, service worker and offline checks, both demo roles, finance at 320/768/1280px and CSV reconciliation. Tested a real local expense, reversal and adjusted close through the UI.

## Next work

The first GitHub Actions application job passed. A GitHub release lookup rate limit blocked Supabase setup, so the verification workflow and demo now use the same pinned CLI through npm. Check [the latest Verify run](https://github.com/Wa-mu/dcrafts/actions/workflows/verify.yml) for both jobs.

1. Reconcile a representative day with the owner and confirm costs, labor, returns, damage and close practices. Contribution is enabled for the demo only by default.
2. Hosted development previously had migrations through 00500. No hosted migration or deployment was performed. Review the remaining migrations and back up data before any authorized rollout. Verify Google login, cancellation, logout, checkout return and the real owner identity before granting access. Rotate the Google OAuth secret before launch and configure the server-only credential for proof uploads.
3. Review [remaining owner inputs](PROJECT.md), hosted flow checks and launch approval in [the tracker](TASKS.md).
