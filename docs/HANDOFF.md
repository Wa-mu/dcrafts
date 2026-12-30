# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Main flower and release preparation

The [local builder](http://127.0.0.1:3000/custom-bouquet) lets shoppers pick a selected stem and shade as the main flower. Review the preview, edit the cart and check the server quote. See D17 and the [deployment sequence](DEPLOYMENT.md). The Windows launcher is `Start Dcrafts.cmd`.

Applied 01000 locally only. Restarting the local database restored its Windows port. Auth briefly returned an error after restart, so the launcher now retries the user lookup on server errors. Production demo build, lint, type checks, 17 unit tests, Chrome smoke tests and rollback-only order SQL passed. The production dependency audit found no vulnerabilities.

## Before release

The [release report](../scripts/release-readiness.sql) flagged the expected demo records, missing production stem category stock and absent policy text locally. No hosted change or deployment was performed. Confirm the host and preview origin, review 00600–01000 against the last verified hosted state and back up before approved migration. Verify Google and payment proof flows, rotate OAuth credentials and confirm the admin identity, catalog, merchant details, policies and finance assumptions. See [future updates](TESTING.md) and [remaining tasks](TASKS.md).
