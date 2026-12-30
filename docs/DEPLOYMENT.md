# GitHub, Supabase and Vercel

## Cost and deployment choices

- The owner selected the public [Wa-mu/dcrafts](https://github.com/Wa-mu/dcrafts) repository. Keep credentials, customer data and original photo files out of version control. Vercel Hobby is personal non-commercial; use approved Pro/commercial plan for live sales. Check current pricing, limits and overages. Configure spend alerts and confirm budget before production. Alternative if zero monthly hosting is essential: evaluate Cloudflare Workers/Pages + Supabase commercial eligibility and Next.js OpenNext compatibility, test OAuth and server handlers; owner approval required before changing stack.
- Supabase free tier may suit early projects; confirm limits, inactivity policies and backup availability before launch. Paid tier/backup may be required for reliability. Google basic OAuth does not require Gmail access. Manual merchant QR may incur merchant fees. PayMongo has variable transaction costs. Custom domain and app store memberships optional/future costs.
- No dedicated server. Managed database/backend and serverless functions still have usage limits. Review terms and pricing in REFERENCES.md.

## Environments

Use dev and production Supabase projects (staging where possible). Keep test data isolated. In development copy .env.example to .env.local and fill URL/publishable key from correct Supabase project; service role only if vetted operation needs it. Google client secret goes in Supabase provider configuration. Never commit secrets. Vercel preview must use nonproduction credentials and exact allowlisted OAuth URLs. Use production HTTPS domain as NEXT_PUBLIC_SITE_URL.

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
