# Task tracker

Application code for phases 01–12 has been exercised locally. Migrations 00100–01000 are applied locally. The last hosted verification covered 00100–00500 only. See the handoff for current checks. Status legend: [ ] pending, [x] verified complete.

- [x] P01 — [Project initialization](../prompts/PHASE_01_SETUP.md) (Codex)
- [x] P02 — [Design system and layout shells](../prompts/PHASE_02_DESIGN.md) (Antigravity)
- [ ] P03 — [Database, RLS and Google authentication](../prompts/PHASE_03_AUTH.md) (Codex) — partial; DB/RLS/redirects verified and `google_enabled=True` on `dcrafts-development`; owner updated OAuth client ID & redirect URI; live login/logout/cancel check and admin UUID grant pending.
- [x] P04 — [Customer storefront](../prompts/PHASE_04_STOREFRONT.md) (Antigravity) — verified desktop/mobile/filter/null-description/empty-state checks and real owner bouquet photos on homepage/gallery (catalog products/prices pending owner input).
- [ ] P05 — [Cart, checkout and order tracking](../prompts/PHASE_05_CHECKOUT.md) (Codex) — partial; SQL, concurrency, guest cart, local authenticated checkout, price changes and duplicate-submit protection verified. Hosted Google sign-in and checkout remain open.
- [ ] P06 — [Administration dashboard](../prompts/PHASE_06_ADMIN.md) (Codex + Antigravity sequentially) — partial; local staff variant editing, confirmation prompts and order lookup verified. Hosted staff access requires Google sign-in and a verified admin grant.
- [ ] P07 — [Manual payment verification](../prompts/PHASE_07_PAYMENTS.md) (Codex) — partial; SQL proof/verify/reject/duplicate-ref/refund tests and signed-URL rendering fix verified; local refund and cancellation UI verified. Hosted proof upload requires Google sign-in and a server-only credential.
- [ ] P08 — [Point of Sale and Instagram orders](../prompts/PHASE_08_POS.md) (Codex + Antigravity sequentially) — partial; SQL POS cash/instant-completion, delivery toggle fix, live cash-change preview, offline guard, and receipt print button verified; local two-item sale, change, receipt and offline checks passed. Hosted staff sign-in and Instagram sale remain open.
- [x] P09 — [Basic custom bouquet builder](../prompts/PHASE_09_CUSTOMIZATION.md) (Antigravity + Codex sequentially) — verified SQL customization quote/required-group/capacity/snapshot tests, cart sync event, and desktop/mobile rendering.
- [x] P10 — [Installable web and UI refinement](../prompts/PHASE_10_PWA.md) (Antigravity) — verified manifest, icons, SW activation, cache allowlist (no private routes), and offline navigation fallback in headless Chrome.
- [x] P11 — [Testing, security and optimization](../prompts/PHASE_11_TESTING.md) (Codex) — verified lint, typecheck, build, `npm audit --omit=dev` (0 vulnerabilities), secret scan (0 literals), `access.sql`, `commerce.sql`, `concurrency.mjs`, and `tests/browser-smoke.mjs` (0 console errors/exceptions).
- [ ] P12 — [Preview and production readiness](../prompts/PHASE_12_DEPLOYMENT.md) (Codex) — partial; first five migrations synced to hosted development, `robots.txt` and `sitemap.xml` added, `netlify.toml` ready and GitHub CI verified. Preview and production deployment, OAuth allowlists and owner launch sign-off remain pending.

See [the project scope](PROJECT.md) for owner inputs and blockers.

## Follow-up work

- [x] Updated the [conversation handoff](HANDOFF.md) for the next session. Rechecked five local pages and both Instagram destinations on 2026-12-29.

- [x] Corrected the Instagram links on Contact and Custom Bouquet to [@__dcrafts](https://www.instagram.com/__dcrafts/). Verified both rendered URLs and the shared dropdown styling in the local production build, including rounded menus, open and close motion, long labels, reduced motion, touch and keyboard controls.
- [x] Verified the running local build at [localhost:3000](http://localhost:3000). Home and shop both returned HTTP 200 with page content.
- [x] Implemented all four [UI/UX improvements](UI_UX_IMPROVEMENT_PLAN.md) and verified them in Chrome and with isolated local Supabase fixtures. Shared controls, filters, product choices, checkout, staff editors and POS are covered in [the handoff](HANDOFF.md).
- [ ] Observe a shopper finding a bouquet within budget and the owner recording a sale. Record wrong turns and assistance. Check real phone keyboards, 200% browser zoom and the live Google checkout return.
- [x] [Finance implementation plan](FINANCE_IMPLEMENTATION_PLAN.md) drafted. The four increments are implemented and checked locally.
- [x] Verified staff finance, CSV, cash close and corrections, transfer matching, expenses, and fulfilled cost snapshots with SQL, unit and browser tests. See [local finance walkthrough](FINANCE_DEMO.md).
- [x] Expanded the sample catalog to 20 individual pipe-cleaner stems and five arrangements. Preserved the four owner images and existing orders. Replaced three stock references with generated demo images. Hosted data unchanged.
- [x] Rebuilt [Build a bouquet](../src/app/custom-bouquet/page.tsx) for mixed stems, per-stem quantities, one wrap and ribbon, a gift message and cart edits. Verified checkout pricing in Chrome and reservations, grouping, overbooking prevention and cancellation in [SQL](../supabase/tests/bouquet.sql).
- [x] Prepared the app, lockfile, Supabase migrations, tests, demo assets and verification workflow for [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts). Kept local credentials, original photos and build output out of Git.
- [x] Pushed the application to the owner's public main branch. Verified a clean application build without local credentials. [GitHub Actions passed both the application and database jobs](https://github.com/Wa-mu/dcrafts/actions/runs/52720352048) for `398e4c1` after pinning the Supabase CLI.
- [ ] Owner to confirm cost and return assumptions, closing practices and real merchant references. Reconcile a business day before any hosted rollout.
- [x] Added priced 1-, 5- and 10-stem choices, custom quantities and a mixed bouquet link on individual flowers. Verified prices, cart quantities and builder handoff in Chrome.
- [x] Prepared the [release checklist](DEPLOYMENT.md), hosted build configuration checks, preview indexing controls and storefront fallback for missing bouquet setup. Verified a simulated preview build, rejection of invalid settings, local production demo, Chrome smoke checks and 11 unit tests. Hosted checks under P12 remain pending.
- [x] Added flower color choices to the shop and mixed builder, wrap and ribbon colors, and a live illustration that follows the cart through checkout. Verified color options, mixed shades, edit restoration and server order snapshots with the [demo smoke test](../tests/finance-smoke.mjs) and [SQL fixture](../supabase/tests/bouquet.sql).
- [x] Restored local API access after the Windows port returned empty replies. Added [Start Dcrafts.cmd](../Start%20Dcrafts.cmd), startup checks, gateway recovery and cart readiness handling. Verified a fresh demo process, warm launcher, simulated gateway recovery and full browser checks. Docker Desktop was already running.
- [x] Added main flower selection by shade, a centered preview, fallback on removal, cart edit persistence and server validation. Verified the checkout marker in Chrome and the order snapshot and reservations in SQL. Applied migration 01000 locally only.
- [x] Added a [read-only release report](../scripts/release-readiness.sql), reusable verification commands, manual CI reruns, a PR checklist and [feature update instructions](TESTING.md). The local demo correctly flagged demo content, missing production stems and missing policies. Hosted preview and launch remain pending.
- [x] Built the long-scroll [landing page](../src/app/page.tsx) with four original studio photos, live single stems, studio picks, a main flower picker, occasion links and ordering FAQs. Chrome passed section navigation, responsive checks at six widths, gift filtering and stem handoff.
- [x] Rechecked release preparation on 2026-12-31. Hardened hosted origin validation. Clean install, lint, types, 17 tests, production build and four local SQL suites passed. See [remaining launch gates](HANDOFF.md). P12 remains open.
- [x] Deployed studio preview 2eb28e5 via Vercel CLI. Local build, lint, types, 18 tests and HTTP check passed. Vercel reported Ready. GitHub App connection and configured shop launch remain open under P12.
