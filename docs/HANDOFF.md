# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Release candidate

The [demo shop](http://127.0.0.1:3000/shop) runs locally with sample data. The [release guide](DEPLOYMENT.md) covers host variables, migration review, preview checks and recovery. See D14 for the build guard and finishing configuration.

Lint, TypeScript, 11 tests and production builds passed. A simulated preview with synthetic settings included noindex and kept the server fixture out of static assets. A local URL and missing credentials correctly blocked a simulated hosted build. Chrome covered 12 routes at mobile and desktop widths, shop sizes, mixed checkout review, staff finance and offline behavior without console errors. The production dependency audit reported zero vulnerabilities.

## Before release

No remote database change or deployment was performed. Confirm the hosting plan and stable preview origin, authorize an isolated preview and review migrations 00600–00900 against the last verified development state. Back up first. Rotate the OAuth secret, verify Google login and checkout return, confirm owner identity before granting admin access and test private proof uploads. Obtain approved catalog, costs, payment details, policies and finance assumptions before live sales. See [open tasks](TASKS.md).
