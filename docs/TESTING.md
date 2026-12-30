# Verification and release gates

Use Node 24 and an isolated local database with synthetic data. Keep hosted credentials and customer records out of CI.

## Future feature updates

1. Record the shopper or staff action to support, expected result, and a failure case. Review the affected database policies, catalog assumptions and saved carts. Add a regression test before shipping a fix.
2. Add a new timestamped migration for schema or RPC changes. Preserve previously applied migration files. Verify the current app still works against the upgraded database, then test the new app with older carts and orders. Keep monetary calculations in the server quote.
3. Run `npm run verify` in a clean checkout after `npm ci`. It runs lint, type checking, unit tests and the production build. Stop any local production server sharing that checkout before building. The [Verify workflow](../.github/workflows/verify.yml) also runs each SQL fixture in a fresh local Supabase stack and executes the read-only release report. It can be rerun manually and never publishes the app.
4. Start the [production demo](../README.md) with fresh synthetic data and run `npm run smoke:demo` in another terminal. Set `CHROME_PATH` if needed. This command targets loopback and checks sample prices, the seeded day's reports and account flows. Use a disposable checkout and database if existing sample data has changed. Preserve the existing local orders.
5. Record test evidence, any environment or migration changes, and recovery steps in the [change checklist](../.github/pull_request_template.md) or handoff. For a release record the commit, previous working commit, migration versions and outstanding approvals. Follow [deployment and rollback](DEPLOYMENT.md) for the target environment.

| Area | Minimum tests |
|---|---|
| Auth | Google signup/login/cancel/logout, session expiry, cart restoration, open redirect denial, customer/admin isolation, role escalation denial |
| Catalog/UI | search/filter/sort, unavailable item, variant selection, keyboard/contrast, loading/empty/error, narrow viewport and slow network |
| Cart/quote | persistence, quantity bounds, tampered price/options ignored, changed price conflict, integer centavos, fulfillment fee/date restrictions |
| Checkout | auth required, duplicate request returns same result, reused key different payload rejected, concurrent last-stock buyer race, made-to-order rules |
| RLS/storage | anonymous vs user A/user B/admin, forbidden update/status/role, guessed order IDs, proof uploads wrong type/oversize/path, private signed URL |
| Payments | false screenshot not paid, duplicate reference, mismatched amount, admin verify/reject, cancellation/expiry race, audit, refund/revenue |
| POS | cash insufficient/change, discount limit, custom line, one transaction on retry, stock shared with web, history/print, no offline writes |
| Bouquet | Flower, shade, main variant, quantity, wrap, ribbon, date, server pricing, cart edits and historical order snapshots |
| PWA | manifest/icons/install, offline fallback, private data excluded, network recovery |
| Deployment | environment separation, no secrets in bundle or Git, migration dry-run and recovery, production build, preview smoke tests |

Write acceptance checks with deterministic fixtures. Integration tests should exercise actual transaction/RLS behavior; mocked unit tests are insufficient for those claims. E2E OAuth may require controlled manual testing with an owner/test Google account; report untested flows explicitly. Test both malicious and ordinary inputs. A phase is completed when its acceptance checks pass, relevant lint/types/build pass and handoff records evidence. Any blocker remains open; no fake test claims.
