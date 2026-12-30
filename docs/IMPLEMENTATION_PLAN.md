# Implementation plan

Read the current phase prompt; reference other documents on demand. All functionality is planned.

## Shopping journeys

Browse without login > product details/variants > cart > Google auth > delivery/contact details > review server-derived quote > submit order > payment instructions > proof submission > admin verification > production > ready/pickup/delivery > complete. Cash on pickup follows fulfillment policy. Preserve cart across login; require authentication for checkout and personal data. Use order IDs that cannot grant access by guessing.

Catalog: homepage hero, categories, featured/new/seasonal products, search, category/color/occasion/price filters and sorting, product media, variant availability, estimated lead time and gift message. Favorites require login. Display unavailable products clearly. Custom bouquet builder: one flower type, color, stems, wrap, optional ribbon, message, requested date. Display estimate; server validates selections and price. No 3D rendering.

## Pages

| Surface | Routes |
|---|---|
| Public | /, /shop, /shop/[slug], /custom-bouquet, /cart, /about, /contact, /faq |
| Policies | /privacy, /terms, /refund-policy |
| Auth | /login, /signup, /auth/callback |
| Customer | /checkout, /favorites, /account, /account/orders, /account/orders/[id], /account/addresses |
| Admin | /admin, /admin/products, /admin/categories, /admin/inventory, /admin/orders, /admin/production, /admin/payments, /admin/pos, /admin/customers, /admin/reports, /admin/settings |

Admin overview: net verified sales/refunds, sales by date/channel, orders and pending work, inventory alerts and best sellers. Product management supports archive instead of deleting histories. POS accepts cash and verified transfers, custom line items, discount, optional customer and printable summary. See PAYMENTS_POS.md.

## Priorities and phase boundaries

1. Setup and docs.
2. Design system and layout shells.
3. Supabase schema, RLS, Google OAuth and roles.
4. Storefront with authentic catalog when supplied.
5. Cart, checkout, order management and tracking.
6. Admin product, stock, queue, reports and settings.
7. Manual QR payments, verification and refunds.
8. POS and Instagram order recording.
9. Basic bouquet customization.
10. PWA, offline fallback, mobile UX refinement.
11. Testing, security and performance.
12. GitHub/Vercel deployment and launch checklist.

Phase prompts define dependencies and acceptance. All are required for v1 scope, but the owner can defer nonessential favorites/advanced filtering or reports at launch. Production is gated on security, policy, payments and hosting decisions. Native builds are future scope. See MOBILE_ROADMAP.md.

## Business acceptance

A first-time buyer can find an item, select a variant, sign in, place an order, submit payment details and track progress on mobile. A returning buyer can access only their own orders. Owner can add a real product, verify payment, track production, record a POS sale, reconcile stock and see accurate sales. Unpaid orders and cancelled orders follow the same transaction/stock rules across channels. No fake payment success or inaccessible controls.
