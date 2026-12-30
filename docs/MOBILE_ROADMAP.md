# Mobile and store roadmap

## v1 web + PWA

Responsive layout on modern desktop/mobile browsers. Add manifest (name, short_name, start_url, scope, display standalone, theme/background colors, 192/512 and maskable icons), HTTPS, suitable install guidance, and tested service worker using versioned public assets and an offline fallback. Do not cache authenticated pages, private API responses, checkout, payment proof or admin data; network-only mutations with explicit offline state. Guest cart can persist non-sensitive product IDs/selections locally. No offline selling or offline payments. Test Android Chrome and iOS Safari home-screen experience; exact install UI varies.

## v2 native customer app

Use Expo/React Native with shared domain types, Zod schemas, reusable pure calculations and Supabase backend. Introduce a shared package only when needed. Reuse API contracts and Postgres/RLS; build app-native UI. Admin/POS remain responsive web. Native auth uses supported secure token storage, authorized native OAuth/deep links, platform app IDs and Apple sign-in or other compliant option if Apple rules require. Never embed service keys. Capacitor may be considered if web reuse is more important; verify Next.js server-dependent features and store review requirements; a thin web wrapper may be rejected.

Before store submission, implement app-specific benefits (e.g. native favorites, order tracking, useful notifications), accessibility, account deletion, privacy disclosures, testing, store screenshots/metadata/support URL, signed build and review. Physical goods payments ordinarily use external checkout rather than digital in-app billing; recheck current policies. Google Play registration currently US$25 one time; Apple Developer Program generally US$99/year (verify local costs and current requirements). Android account verification/testing requirements may apply; iOS requires appropriate build/signing infrastructure (e.g. Mac or cloud build). See REFERENCES.md. Native scope is later and no native projects are created by starter.
