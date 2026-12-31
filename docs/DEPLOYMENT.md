# GitHub, Supabase and Vercel

## Release candidate

The Vercel project is `washu3/dcrafts`. Install the [Vercel GitHub App](https://github.com/apps/vercel) for Wa-mu/dcrafts and connect it under Project Settings → Git. Check the production branch before enabling automatic deployments. Use a feature branch for previews.

With all four site and Supabase settings absent, a Vercel preview displays the studio photo and Instagram link. Partial settings and missing production configuration fail the build. Use `vercel deploy --environment preview --scope washu3` from a clean linked checkout for manual previews. The first upload can otherwise default to production.

Use Node 24, the repository root, `npm ci` and `npm run build`. The current plan targets Vercel. The existing Netlify configuration remains available if the owner chooses it. Use the npm build command on either host so the configuration checks run. Keep automatic deployments disconnected until approved. Review the exact commit and both [CI jobs](https://github.com/Wa-mu/dcrafts/actions/workflows/verify.yml) before promotion.

### Environment checks

Set each value in the host's environment for the intended scope. Use a stable HTTPS preview origin and a separate nonproduction Supabase project. Never expose production credentials to untrusted branches or forks.

| Setting | Required value |
| --- | --- |
| NEXT_PUBLIC_SITE_URL | App origin only, without a path, query or fragment. This drives Google return URLs and sitemap links. |
| NEXT_PUBLIC_SUPABASE_URL | HTTPS project API origin for this environment |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Publishable key or legacy anon key for that project |
| SUPABASE_SERVICE_ROLE_KEY | Server-only secret or legacy service role key for that project. Required for payment proof storage. |
| DCRAFTS_LOCAL_DEMO | Unset or false |
| DCRAFTS_CONTRIBUTION | Leave false until finance assumptions are approved |

Run `npm run check:deploy` with exported variables. It reads the process environment only and checks format without printing credentials. It runs automatically during the npm build with `VERCEL=1` or `NETLIFY=true`. Plain local builds and GitHub tests can run without hosted credentials. Confirm credentials by exercising preview login and a private proof upload. Verify the preview sends the noindex header and restrict preview access at the host. Check the production build separately after changing any public setting.

### Flower colors and preview

- Create one active variant per stocked shade with a distinct SKU, approved price, opening inventory and cost. Fill in the color field and include the shade in the variant label. Staff and customer order histories use that label.
- On the assembly product, create groups `wrap` and `ribbon`. Give each option a shade and material in its label, such as Blue paper or Pink satin. Enter the approved price delta and cost. For a made-to-order shop arrangement, add the `flower_color` group and include the stem count in the variant label, such as 7 stems. Review any saved carts before changing required groups.
- Check shade names against [the illustration palette](../src/lib/bouquet.ts). Unknown shades use a neutral fallback. The picture shows up to 25 representative stems and stays in the shopper's browser. Always fulfill from the recorded order items and options.

### Main flower rollout

1. Apply migration 01000 to the approved preview database before the new app. It replaces the quote function. Existing carts without a main selection and historical orders remain valid. There is no backfill.
2. Run [the read-only readiness report](../scripts/release-readiness.sql) in the intended database with an authorized administrator account. It returns names and booleans. Investigate false checks before launch. An empty CI stack and the local demo are expected to fail production catalog and policy checks. A passing report cannot verify merchant details, owner identity, backups or OAuth.
3. Add two shades of a flower, pick one as the main flower and check the preview. Remove that shade and check the replacement. Save, edit and review the bouquet. Confirm the same main variant in the server quote, buyer order and staff order. Check that the quantity and price do not change just from switching the main flower.
4. Promote only the tested commit after approval. An older database that omits the selection blocks review for affected carts. If rolling back the app, keep migration 01000 installed and check any pending orders in the current staff view before reverting. Older versions may hide the main flower marker.

### Data and recovery

1. Confirm project identity and record the previous deployment, migration versions and a restorable backup of database and storage. Check `npx --yes supabase@3.8.0 migration list --linked` only against the approved project. Stop on unexpected history.
2. The last development check reached 00500. Review 00600 finance, 00700 finance controls, 00800 reporting, 00900 bouquets and 01000 main flower in order. A fresh project needs all ten migrations. Inspect `npx --yes supabase@3.8.0 db push --linked --dry-run` before any separately approved migration. Never run the demo seed remotely.
3. Check that the reservation expiry job exists once. Configure the approved catalog, photos, costs, pickup and delivery rules, payment instructions and policies. For mixing, use active ready-made flowers in category `single-stems` with no option groups, plus an active made-to-order product `bouquet-finishing` with one active variant and the approved wrap and ribbon choices.
4. On preview, try one loose purchase and one mixed bouquet. Check stock limits, checkout return, the server quote, proof access with two different users, verification, cancellation, reservation release, staff totals and CSV. Use synthetic records only. Test the largest supported photo through the hosting layer. Verify the sitemap origin and confirm demo sign-in is absent.
5. If the release fails, suspend new orders, restore the previous compatible web deployment and verify login, shop and order access. Preserve new orders and proof files. Reconcile writes before any owner-approved database recovery. Reopen checkout only after stock and payment checks pass.

## Cost and deployment choices

- The owner selected the public [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) repository. Keep credentials, customer data and original photo files out of version control. Vercel Hobby is personal non-commercial; use approved Pro/commercial plan for live sales. Check current pricing, limits and overages. Configure spend alerts and confirm budget before production. Alternative if zero monthly hosting is essential: evaluate Cloudflare Workers/Pages + Supabase commercial eligibility and Next.js OpenNext compatibility, test OAuth and server handlers; owner approval required before changing stack.
- Supabase free tier may suit early projects; confirm limits, inactivity policies and backup availability before launch. Paid tier/backup may be required for reliability. Google basic OAuth does not require Gmail access. Manual merchant QR may incur merchant fees. PayMongo has variable transaction costs. Custom domain and app store memberships optional/future costs.
- No dedicated server. Managed database/backend and serverless functions still have usage limits. Review terms and pricing in REFERENCES.md.

## Environments

Use dev and production Supabase projects (staging where possible). Keep test data isolated. In development copy .env.example to .env.local and fill URL/publishable key from correct Supabase project; configure a separate server-only key for payment proof uploads. Google client secret goes in Supabase provider configuration. Never commit secrets. Vercel preview must use nonproduction credentials and exact allowlisted OAuth URLs. Use production HTTPS domain as NEXT_PUBLIC_SITE_URL.

## Google setup checklist

1. Create a development Supabase project and Google Cloud project; configure OAuth consent/branding, external audience as appropriate, test users if required. Publish consent setup before public sign-in and meet Google policy/verification requirements.
2. In Google Auth Platform create Web application OAuth client. Use the authorized JavaScript origins needed by your frontend per provider docs. Add the exact Supabase callback URL shown on its Google provider config (typically https://PROJECT_REF.supabase.co/auth/v1/callback) to Google's authorized redirect URIs.
3. Enable Google in Supabase Auth and set client ID and secret. Set Site URL. Add exact local app callback http://localhost:3000/auth/callback and production https://YOUR_DOMAIN/auth/callback to Supabase allowed redirects; avoid broad wildcards. Set redirectTo accordingly. Configure separate credentials and callbacks for production as needed.
4. Implement server callback with PKCE exchange using Supabase SSR and safe next path. Test first sign-up, returning login, cancellation, logout, expired session, guest cart continuity and unauthorized admin.
5. Owner signs in once; use trusted operation to grant admin to verified UUID. Remove test admins before launch.

## Deployment checklist

1. Authorize GitHub connection to Vercel; import the approved repository and choose Next.js, correct root and lockfile. Confirm environment variables for preview/production, set branch protection as appropriate.
2. Run tests and production build locally/CI. Review migration plan on dev, validate DB backup, apply production migrations only after owner authorization. Seed only approved content in production.
3. Set production OAuth callbacks/URLs, storage security policies, site metadata, canonical URLs, robots/sitemap and domain DNS. Configure log/uptime monitoring and budget thresholds.
4. Preview smoke test using test product, buyer, admin, order and proof. Never use real payment without explicit owner test approval. Check mobile install, authorization, stock transactions, payment workflow, account deletion and business policies.
5. Launch only when the owner approves commercial hosting, catalog, actual merchant account, delivery terms, privacy/refund policies and business requirements. Record deployment version and rollback instructions.
6. Rollback web release via previous known-good deployment; database backward-compatible migrations preferred; rollback data only using verified restore process if approved. Schedule stock expiry reconciliation, backups and monitoring; test recovery. Never apply destructive migrations automatically.

## Operational checklist

Periodically reconcile verified transactions and stock, review pending/expired orders, remove unnecessary proofs per retention policy, export authorized backups securely, rotate exposed keys, review logs and dependencies, monitor usage. Review actual production provider pricing periodically.
