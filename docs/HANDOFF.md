# D’Crafts handoff · 2026-12-31

Vercel **Production** (`washu3/dcrafts`) is **Ready** at [dcrafts-iota.vercel.app](https://dcrafts-iota.vercel.app) (`dpl_H6veQvqnFYq2PM4Vg5sDZhvUTcFz`, 37s). The duplicate `_dcrafts` project is gone. Migrations `00600`–`01000` are applied to `dcrafts-development` (`pndvmwvnjmevlwnydxqj`), and all four required Production environment variables are set (`SUPABASE_SERVICE_ROLE_KEY` stored as Secret).

The hosted `dcrafts-development` catalog now has 26 uploaded sample WebP photos (`product-photos/sample/`), 3 active categories (`bouquets`, `single-stems`, `custom-bouquets`), 26 active products (including `bouquet-finishing`), 139 priced variants, 58 customization options, and a ₱95 sample delivery fee — with no demo auth users, fake admin memberships, or fake orders.

P12 remains open. Verify `NEXT_PUBLIC_SITE_URL` matches `https://dcrafts-iota.vercel.app` and allowlist `/auth/callback` in Supabase Auth. Rotate legacy Supabase API keys if desired. Before real customer sales, use a dedicated production Supabase project, confirm commercial hosting plans, replace all sample catalog/prices/photos with approved studio inventory, and run [release-readiness.sql](../scripts/release-readiness.sql).
