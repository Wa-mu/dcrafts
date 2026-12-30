# D’Crafts handoff · 2026-12-30

The owner requests commits and pushes of completed project changes to [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) after each task. This repository is public. Keep secrets, customer data and original JPEGs local. Deployment and hosted database changes require separate approval.

## Landing page

Open [D’Crafts](http://127.0.0.1:3000/) or use `Start Dcrafts.cmd`. The homepage now includes the studio photo collection, in-stock stems, featured pieces, a main flower picker, gift filters and FAQs. The picker uses the existing builder's stem query parameter. See D18 for catalog behavior.

The production demo built locally. Lint, TypeScript and 17 unit tests passed. Chrome checked landing layout from 320 to 1440 pixels, section links, FAQs, occasion filtering and the handoff of a stem and shade into the builder. Database migrations through 01000 remain local. No schema or deployment changes were needed.

## Before release

The [release report](../scripts/release-readiness.sql) flagged the expected demo records, missing production stem category stock and absent policy text locally. No hosted change or deployment was performed. Confirm the host and preview origin, review 00600–01000 against the last verified hosted state and back up before approved migration. Verify Google and payment proof flows, rotate OAuth credentials and confirm the admin identity, catalog, merchant details, policies and finance assumptions. See [future updates](TESTING.md) and [remaining tasks](TASKS.md).
