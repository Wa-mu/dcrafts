# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Local startup

Open the [shop](http://127.0.0.1:3000/shop) or double-click `Start Dcrafts.cmd` in the project folder to start or recover it. The [demo instructions](../README.md) cover setup. Docker reported a healthy gateway but Windows received empty replies on 54321. Restarting only `supabase_kong_dcrafts` restored the catalog. The new launcher checks the host port before reusing an existing demo. Bouquet controls wait for cart hydration.

Production demo start, warm Windows launcher, simulated empty-reply recovery, both local addresses, lint, TypeScript, 14 tests and Chrome smoke checks passed. Chrome covered the color builder, edits, server quote, staff finance and offline behavior. Starting Docker Desktop from a fully stopped state and fresh installation were not exercised. See D15 and D16 for color setup and local recovery.

## Before release

No remote database change or deployment was performed. Confirm the hosting plan and stable preview origin, authorize an isolated preview and review migrations 00600–00900 against the last verified development state. Back up first. Rotate the OAuth secret, verify Google login and checkout return, confirm owner identity before granting admin access and test private proof uploads. Obtain approved catalog, costs, payment details, policies and finance assumptions before live sales. See [open tasks](TASKS.md).
