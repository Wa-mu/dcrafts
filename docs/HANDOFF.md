# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Shop sizes

Open [Blush Daisy](http://127.0.0.1:3000/shop/demo-daisy) in the [local demo](../README.md). All 20 individual flowers have priced presets for 1, 5 and 10 stems, a quantity stepper and a mixed bouquet link. The builder takes the selected flower and count. Choose wrapping, ribbon and gift message there. The five ready-designed arrangements retain their existing choices. See D13 for pricing and stock.

Production build, lint, TypeScript and seven unit tests passed. Chrome verified responsive sizes, the cart, the five-stem builder handoff, mixed bouquet edits, checkout review, finance and offline behavior. A separate local checkout review confirmed ₱1,200 for ten daisies. No new order was placed. Use [demo login](http://127.0.0.1:3000/login) for buyer and staff checks. See [finance walkthrough](FINANCE_DEMO.md) and [demo image provenance](../scripts/demo/flowers/README.md).

## Next work

1. Reconcile a representative day with the owner and confirm costs, labor, returns, damage and close practices. Contribution is enabled for the demo only by default.
2. Hosted development previously had migrations through 00500. No hosted migration or deployment was performed. Review the remaining migrations and back up data before any authorized rollout. Verify Google login, cancellation, logout, checkout return and the real owner identity before granting access. Rotate the Google OAuth secret before launch and configure the server-only credential for proof uploads.
3. Review [remaining owner inputs](PROJECT.md), hosted flow checks and launch approval in [the tracker](TASKS.md).
