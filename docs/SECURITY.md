# Security and privacy

## Google auth

Use Supabase Google OAuth via authorization code/PKCE and SSR cookie sessions. Google sign-in and sign-up use the same identity flow; first login creates profile via controlled trigger or idempotent server action. Request basic identity scopes only (openid/email/profile); no mailbox permissions or Google password collection. Guard pages and every API/RPC independently, verify session/user with supported Supabase server techniques, restrict redirect targets to relative allowlisted paths, protect state/CSRF and follow cookie/session guidance. Bootstrap admin membership from verified auth user ID using a trusted owner operation; never writable through user metadata. Logout, account deletion request, reauthentication for sensitive actions; revoke session on deletion and handle retained accounting data separately.

## Data protection

- All client-exposed tables RLS-deny by default; test anon, owner, other customer and admin roles directly. Never rely on hidden navigation.
- Use authenticated server action/RPC for every write affecting orders, payments, inventory, pricing and admin roles.
- Validate payloads, quantity/date limits, known options, persisted prices, positive amounts, authorization. Reject invalid state transitions, stale quotes, duplicate proof references and replay. Limit request sizes and rate-limit sensitive endpoints.
- Private proof bucket; upload allowlisted image types with size limit (proposed 5 MB), verify file signature/content, randomized names, no executable SVG/HTML, remove unnecessary metadata, short signed URLs, restrict storage paths and deletion policy.
- Never log full addresses, payment proofs, secrets or raw auth headers. Redact audit metadata. Secrets stay in local env or platform secret settings; no public prefixes for service role, Google client secret or payment keys. Rotate immediately if exposed.
- Use HTTPS in production; security headers and reasonable CSP compatible with auth/images; avoid open redirects and unsafe HTML. Don't store personal data in local cart or public service worker cache.
- Customer data minimization, deletion/account controls, privacy notice, terms and refund policy require owner review for Philippine requirements. Determine processing purpose, access, retention and incident plan with appropriate advice. Avoid claims of BIR compliance without verification.
- Separate development/test and production projects; synthetic seed data; back up database and private storage securely, practice recovery. Limit admin access, use MFA on provider accounts.
