# D’Crafts handoff · 2026-12-31

## Release preparation

P12 remains open. Started from public main at a8e114e. No deployment, hosted configuration or remote database changes. Keep automatic deployments disconnected until approved. Commit and push completed work to Wa-mu/dcrafts without secrets, original photos or customer data.

Hosted origin validation now rejects invalid DNS labels and trailing dots, including localhost aliases. All four SQL fixtures passed and rolled back against local Supabase through 01000. The [readiness report](../scripts/release-readiness.sql) passed 10 of 13 locally. Demo records, missing production stem stock and missing policy text are expected here. Run it again on the approved target.

A clean Node 24 install and npm run verify passed lint, type checking, 17 tests and the production build without local credentials. npm reported ESLint peer warnings.

## Next step

Confirm hosting and an isolated preview origin. The shell lacks the four valid hosted settings required by npm run check:deploy. Configure them privately per the [release checklist](DEPLOYMENT.md). Review CI, verify project identity, backups and migration history (last hosted development check through 00500), then dry-run 00600–01000 before requesting migration and preview approval. Never copy demo data.

Rotate OAuth credentials, configure exact redirects and test sign-in, checkout, proof isolation, inventory and rollback in preview. Confirm commercial hosting, admin identity, merchant details, catalog, finance assumptions and policies before production approval.
