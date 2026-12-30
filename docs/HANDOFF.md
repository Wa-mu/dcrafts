# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Color customization

The [local demo](http://127.0.0.1:3000/shop/demo-daisy) has six shades per single flower. In [Build a bouquet](http://127.0.0.1:3000/custom-bouquet), switch shades and add more stems to mix colors. Eight wrap options and eight ribbons update the sample illustration. It stays with the cart through checkout and shows up to 25 representative flowers. Order records use variant labels and finish options. See [hosted catalog setup](DEPLOYMENT.md) and D15.

Production build, lint, TypeScript, 14 unit tests and the rollback-only SQL order test passed. Chrome verified color selection, builder handoff, a two-color daisy mix, preview persistence through cart edits, checkout pricing, mobile layout, staff finance and offline use without console errors. Only the local demo seed was updated. No migration required for colors.

## Before release

No remote database change or deployment was performed. Confirm the hosting plan and stable preview origin, authorize an isolated preview and review migrations 00600–00900 against the last verified development state. Back up first. Rotate the OAuth secret, verify Google login and checkout return, confirm owner identity before granting admin access and test private proof uploads. Obtain approved catalog, costs, payment details, policies and finance assumptions before live sales. See [open tasks](TASKS.md).
