# Verification and release gates

Add scripts as dependencies become needed: npm run lint, npm run typecheck, npm run build, npm run test (unit/integration), npm run test:e2e (Playwright or equivalent). Document exact commands in README after implementation. Use isolated dev/test DB and synthetic fixture data; never use real customer data or production secrets in CI.

| Area | Minimum tests |
|---|---|
| Auth | Google signup/login/cancel/logout, session expiry, cart restoration, open redirect denial, customer/admin isolation, role escalation denial |
| Catalog/UI | search/filter/sort, unavailable item, variant selection, keyboard/contrast, loading/empty/error, narrow viewport and slow network |
| Cart/quote | persistence, quantity bounds, tampered price/options ignored, changed price conflict, integer centavos, fulfillment fee/date restrictions |
| Checkout | auth required, duplicate request returns same result, reused key different payload rejected, concurrent last-stock buyer race, made-to-order rules |
| RLS/storage | anonymous vs user A/user B/admin, forbidden update/status/role, guessed order IDs, proof uploads wrong type/oversize/path, private signed URL |
| Payments | false screenshot not paid, duplicate reference, mismatched amount, admin verify/reject, cancellation/expiry race, audit, refund/revenue |
| POS | cash insufficient/change, discount limit, custom line, one transaction on retry, stock shared with web, history/print, no offline writes |
| Bouquet | allowed flower/color/quantity/wrap/ribbon/date and server recomputation; snapshot preserved after price change |
| PWA | manifest/icons/install, offline fallback, private data excluded, network recovery |
| Deployment | environment separation, no secrets in bundle or Git, migration dry-run and recovery, production build, preview smoke tests |

Write acceptance checks with deterministic fixtures. Integration tests should exercise actual transaction/RLS behavior; mocked unit tests are insufficient for those claims. E2E OAuth may require controlled manual testing with an owner/test Google account; report untested flows explicitly. Test both malicious and ordinary inputs. A phase is completed when its acceptance checks pass, relevant lint/types/build pass and handoff records evidence. Any blocker remains open; no fake test claims.
