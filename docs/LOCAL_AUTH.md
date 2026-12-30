# Local database and sign-in

Use Docker Desktop and the Supabase CLI from the project root. Start the local stack with `npx supabase start` and apply pending migrations with `npx supabase migration up --local`. Use the development project named dcrafts. The web server uses the API URL and publishable key in ignored .env.local. It needs only NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Use http://127.0.0.1:3000 consistently for local sign-in.

## Google test client

Follow the Google checklist in DEPLOYMENT.md. Register http://127.0.0.1:54321/auth/v1/callback as the OAuth client's local redirect URI. Set SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID and SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET in the local CLI environment. Enable auth.external.google in supabase/config.jsonc and restart the local stack with `npx supabase stop` and `npx supabase start`. The application callback is http://127.0.0.1:3000/auth/callback. Test first login, returning login, cancellation and logout with an authorized Google test user. The Google secret belongs only to Supabase.

## Admin membership and deletion requests

Verify the signed-in owner's UUID against their confirmed Google identity in Supabase Auth. Through a trusted SQL administrator session, parameterize and execute `insert into public.admin_memberships(user_id) values ($1) on conflict do nothing` with that UUID. Revoke membership by deleting the corresponding membership row. The site checks membership on each admin request.

The account page records one deletion request per authenticated user. The owner reviews the request, reconfirms identity and handles records under the approved retention policy before using Supabase Auth administration to revoke sessions and delete the identity. Existing orders can restrict deletion pending accounting review. Profile and request rows cascade after identity deletion.

## Verify the migration locally

Run the following from PowerShell. Fixtures roll back after the assertions.

```powershell
Get-Content -Raw supabase/tests/access.sql | docker exec -i supabase_db_dcrafts psql -U postgres -d postgres -v ON_ERROR_STOP=1
```

Regenerate src/lib/supabase/database.types.ts using `npx supabase gen types typescript --local --schema public` after schema changes. Payment proof uploads are reserved for the validated payment handler in Phase 07. Approved catalog photos use the public product-photos bucket.
