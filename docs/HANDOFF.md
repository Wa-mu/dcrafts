# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Current demo

- [Build a bouquet](http://127.0.0.1:3000/custom-bouquet) mixes 20 individual pipe-cleaner stems. The [shop](http://127.0.0.1:3000/shop) also has five arrangements. Four optimized studio photos are preserved. The [22 generated sample images and prompts](../scripts/demo/flowers/README.md) are for the demo.
- Use [demo login](http://127.0.0.1:3000/login) for shopper and staff sessions. The sample day is 2026-12-30. Existing orders and stock survive restarts. See [setup](../README.md) and [finance and bouquet checks](FINANCE_DEMO.md).
- The local stack has migrations 00100–00900. Apply missing migrations with `npx.cmd --yes supabase@3.8.0 migration up --local` before running `npm.cmd run demo -- --production`. See [D12](DECISIONS.md) for grouped checkout and inventory handling.

## Verified locally

Production build, lint, TypeScript, six unit tests and SQL access, commerce, finance and bouquet tests passed. Chrome checked desktop and mobile routes, all 20 stem images, a ₱455 bouquet edited to ₱335 through checkout review, finance, redirects and offline behavior with no console errors. SQL verified grouped order placement, reservations and release on cancellation. Check the [latest GitHub run](https://github.com/Wa-mu/dcrafts/actions/workflows/verify.yml) for CI.

## Next work

1. Reconcile a representative day with the owner and confirm costs, labor, returns, damage and close practices. Contribution is enabled for the demo only by default.
2. Hosted development previously had migrations through 00500. No hosted migration or deployment was performed. Review the remaining migrations and back up data before any authorized rollout. Verify Google login, cancellation, logout, checkout return and the real owner identity before granting access. Rotate the Google OAuth secret before launch and configure the server-only credential for proof uploads.
3. Review [remaining owner inputs](PROJECT.md), hosted flow checks and launch approval in [the tracker](TASKS.md).
